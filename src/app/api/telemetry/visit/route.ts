import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { recordVisitorEntry } from "@/lib/telemetry-store";
import { escapeHtml, sanitizeHeaderValue } from "@/lib/sanitize";
import { getSiteHost, getSiteUrl } from "@/lib/site-url";
import { TelemetryEventType, TrackingSourceChannel, VisitorLogEntry } from "@/types";

const recentAlerts = new Map<string, number>();
const PAGEVIEW_COOLDOWN_MS = 15 * 60 * 1000;
const INTERACTION_COOLDOWN_MS = 3 * 60 * 1000;

function maskIp(ip: string): string {
  if (!ip || ip === "Unknown IP") return "Local / Masked Node";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.***.***`;
  }
  if (ip.includes(":")) {
    const parts = ip.split(":");
    return `${parts.slice(0, 2).join(":")}:****:****`;
  }
  return "Masked Node";
}

function cleanupCache() {
  const now = Date.now();
  for (const [key, timestamp] of recentAlerts.entries()) {
    if (now - timestamp > PAGEVIEW_COOLDOWN_MS) {
      recentAlerts.delete(key);
    }
  }
}

function parseUserAgent(ua: string) {
  let browser = "Unknown Browser";
  let os = "Unknown OS";
  let device = "Desktop";

  if (/iPhone|iPad|iPod/i.test(ua)) {
    device = /iPad/i.test(ua) ? "Tablet (iPad)" : "Mobile (iPhone)";
    os = "iOS";
  } else if (/Android/i.test(ua)) {
    device = "Mobile (Android)";
    os = "Android";
  } else if (/Windows NT 10/i.test(ua)) {
    os = "Windows 10/11";
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    os = "macOS";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  if (/Edg\//i.test(ua)) {
    browser = "Microsoft Edge";
  } else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) {
    browser = "Google Chrome";
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    browser = "Apple Safari";
  } else if (/Firefox\//i.test(ua)) {
    browser = "Mozilla Firefox";
  }

  return { browser, os, device };
}

function resolveAttribution(params: {
  src: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  rawReferer: string;
}): { channel: TrackingSourceChannel; label: string } {
  const explicit = (params.src || params.utmSource).toLowerCase().trim();
  const ref = params.rawReferer.toLowerCase();
  const campaignSuffix = params.utmCampaign ? ` [${params.utmCampaign}]` : "";

  if (explicit === "linkedin" || explicit === "li") {
    return { channel: "linkedin", label: `Tracked Link: LinkedIn${campaignSuffix}` };
  }
  if (explicit === "resume" || explicit === "cv" || explicit === "pdf") {
    return { channel: "resume", label: `Tracked Link: Resume PDF${campaignSuffix}` };
  }
  if (explicit === "github" || explicit === "gh") {
    return { channel: "github", label: `Tracked Link: GitHub${campaignSuffix}` };
  }
  if (explicit === "email" || explicit === "mail") {
    return { channel: "email", label: `Tracked Link: Email${campaignSuffix}` };
  }
  if (explicit === "twitter" || explicit === "x") {
    return { channel: "twitter", label: `Tracked Link: X / Twitter${campaignSuffix}` };
  }
  if (explicit) {
    return {
      channel: "other",
      label: `Tracked Link: ${params.src || params.utmSource}${campaignSuffix}`,
    };
  }

  if (ref.includes("linkedin.com") || ref.includes("lnkd.in")) {
    return { channel: "linkedin", label: "Referrer: LinkedIn" };
  }
  if (ref.includes("github.com")) {
    return { channel: "github", label: "Referrer: GitHub" };
  }
  if (ref.includes("t.co") || ref.includes("twitter.com") || ref.includes("x.com")) {
    return { channel: "twitter", label: "Referrer: X / Twitter" };
  }
  const siteHost = getSiteHost().toLowerCase();
  if (
    params.rawReferer &&
    params.rawReferer !== "Direct" &&
    !ref.includes("localhost") &&
    !ref.includes(siteHost)
  ) {
    return { channel: "other", label: `Referrer: ${params.rawReferer.slice(0, 80)}` };
  }

  return { channel: "direct", label: "Direct Visit" };
}

function normalizeEventType(raw: unknown): TelemetryEventType {
  if (raw === "resume_view" || raw === "cert_view" || raw === "contact") {
    return raw;
  }
  return "page_view";
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const eventType = normalizeEventType(body?.event);
    const detail = typeof body?.detail === "string" ? body.detail.slice(0, 180) : "";
    const clientReferrer = typeof body?.referrer === "string" ? body.referrer.slice(0, 300) : "";
    const clientScreen = typeof body?.screen === "string" ? body.screen.slice(0, 40) : "Unknown";
    const clientLanguage = typeof body?.language === "string" ? body.language.slice(0, 24) : "Unknown";
    const clientTimezone = typeof body?.timezone === "string" ? body.timezone.slice(0, 64) : "Unknown";
    const pageUrl = typeof body?.url === "string" ? body.url.slice(0, 400) : "";
    const src = typeof body?.src === "string" ? body.src.slice(0, 60) : "";
    const utmSource = typeof body?.utm_source === "string" ? body.utm_source.slice(0, 60) : "";
    const utmMedium = typeof body?.utm_medium === "string" ? body.utm_medium.slice(0, 60) : "";
    const utmCampaign = typeof body?.utm_campaign === "string" ? body.utm_campaign.slice(0, 80) : "";

    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp = forwardedFor ? forwardedFor.split(",")[0].trim() : "Unknown IP";
    const userAgent = request.headers.get("user-agent") || "Unknown Browser";
    const rawReferer = request.headers.get("referer") || clientReferrer || "Direct";

    let city = request.headers.get("x-vercel-ip-city");
    let country = request.headers.get("x-vercel-ip-country");
    let region = request.headers.get("x-vercel-ip-country-region");
    let isp = "";
    let org = "";

    if (city) {
      try {
        city = decodeURIComponent(city);
      } catch {
        // keep raw
      }
    }

    const isPublicIp =
      clientIp &&
      clientIp !== "Unknown IP" &&
      !clientIp.startsWith("127.") &&
      clientIp !== "::1" &&
      !clientIp.startsWith("192.168.") &&
      !clientIp.startsWith("10.");

    if (isPublicIp) {
      try {
        const geoRes = await fetch(
          `https://ipwho.is/${encodeURIComponent(clientIp)}`,
          { signal: AbortSignal.timeout(2500) }
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData?.success) {
            if (!city) city = geoData.city || "";
            if (!country) country = geoData.country || "";
            if (!region) region = geoData.region || "";
            isp = geoData.connection?.isp || "";
            org = geoData.connection?.org || "";
          }
        }
      } catch {
        // non-blocking fallback
      }
    }

    const locationString =
      city && country
        ? `${city}, ${region ? `${region}, ` : ""}${country}`
        : country || city || "Local / Unresolved Location";

    const attribution = resolveAttribution({
      src,
      utmSource,
      utmMedium,
      utmCampaign,
      rawReferer,
    });

    const clientDevice = parseUserAgent(userAgent);

    cleanupCache();
    const alertKey = `${clientIp}_${eventType}_${attribution.channel}`;
    const lastAlertTime = recentAlerts.get(alertKey);
    const now = Date.now();
    const cooldown =
      eventType === "page_view" ? PAGEVIEW_COOLDOWN_MS : INTERACTION_COOLDOWN_MS;

    if (lastAlertTime && now - lastAlertTime < cooldown) {
      return NextResponse.json({ success: true, status: "debounced" });
    }

    recentAlerts.set(alertKey, now);

    const isResume = eventType === "resume_view";
    const isCert = eventType === "cert_view";

    let subjectBadge = "[TELEMETRY]";
    let subject = `Visitor from ${locationString} via ${attribution.label}`;
    let themeColor = "#6366f1";
    let actionHeading = "Portfolio Visit Recorded";

    if (isResume) {
      subjectBadge = "[RESUME ALERT]";
      subject = `Resume opened from ${locationString} (${attribution.label})`;
      themeColor = "#10b981";
      actionHeading = "Candidate Resume Accessed";
    } else if (isCert) {
      subjectBadge = "[CREDENTIAL AUDIT]";
      subject = `Certificate checked from ${locationString}: ${detail || "Credential"}`;
      themeColor = "#818cf8";
      actionHeading = `Certificate Inspected: ${detail || "Credential"}`;
    }

    const timestampStr = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "full",
      timeStyle: "medium",
    });

    const mapsQuery = encodeURIComponent(
      locationString !== "Local / Unresolved Location" ? locationString : clientIp
    );
    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

    const newLogEntry: VisitorLogEntry = {
      id: `v-${now}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: now,
      formattedTime: `${timestampStr} (IST)`,
      actionHeading,
      location: locationString,
      city: city || "",
      country: country || "",
      org: org || isp || "",
      source: attribution.label,
      sourceChannel: attribution.channel,
      utmSource: src || utmSource || undefined,
      utmMedium: utmMedium || undefined,
      utmCampaign: utmCampaign || undefined,
      event: eventType,
      detail: detail || undefined,
      device: clientDevice.device,
      browser: clientDevice.browser,
      os: clientDevice.os,
      screen: clientScreen,
      timezone: `${clientTimezone} (${clientLanguage})`,
      pageUrl: pageUrl || getSiteUrl(),
      referrerUrl: rawReferer,
      maskedIp: maskIp(clientIp),
      mapsLink,
    };

    await recordVisitorEntry(newLogEntry);

    // Send private notification email if configured
    const gmailUser = process.env.GMAIL_USER || "1774.sparsh@gmail.com";
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

    if (gmailAppPassword) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: gmailUser,
            pass: gmailAppPassword,
          },
        });

        await transporter.sendMail({
          from: `"Nocturne Telemetry" <${gmailUser}>`,
          to: gmailUser,
          subject: sanitizeHeaderValue(`${subjectBadge} ${subject}`, 160),
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; border: 1px solid #1a1c2e; border-radius: 8px; background-color: #050508; color: #f8fafc;">
              <div style="border-bottom: 2px solid ${themeColor}; padding-bottom: 12px; margin-bottom: 20px;">
                <span style="background-color: ${themeColor}22; color: ${themeColor}; font-size: 11px; font-weight: bold; font-family: monospace; padding: 4px 8px; text-transform: uppercase; border: 1px solid ${themeColor}55;">
                  ${escapeHtml(eventType.toUpperCase())} EVENT
                </span>
                <h2 style="color: #f3f4f6; margin: 12px 0 0 0; font-size: 20px; font-weight: 800;">
                  ${escapeHtml(actionHeading)}
                </h2>
                <p style="color: #8f94a0; margin: 4px 0 0 0; font-size: 12px; font-family: monospace;">
                  ${escapeHtml(timestampStr)} (IST)
                </p>
              </div>

              <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; font-family: monospace;">
                <tr style="border-bottom: 1px solid #1a1d24;">
                  <td style="padding: 10px 0; color: #8f94a0; width: 140px; text-transform: uppercase;">Location:</td>
                  <td style="padding: 10px 0; font-weight: bold; color: #10b981;">
                    <a href="${mapsLink}" target="_blank" style="color: #10b981; text-decoration: none;">${escapeHtml(locationString)} (MAP)</a>
                  </td>
                </tr>
                <tr style="border-bottom: 1px solid #1a1d24;">
                  <td style="padding: 10px 0; color: #8f94a0; text-transform: uppercase;">Source:</td>
                  <td style="padding: 10px 0; color: #f3f4f6; font-weight: bold;">${escapeHtml(attribution.label)}</td>
                </tr>
                ${
                  org || isp
                    ? `<tr style="border-bottom: 1px solid #1a1d24;">
                        <td style="padding: 10px 0; color: #8f94a0; text-transform: uppercase;">Network / Org:</td>
                        <td style="padding: 10px 0; color: #f3f4f6;">${escapeHtml(org || isp)}</td>
                      </tr>`
                    : ""
                }
                <tr style="border-bottom: 1px solid #1a1d24;">
                  <td style="padding: 10px 0; color: #8f94a0; text-transform: uppercase;">Device & OS:</td>
                  <td style="padding: 10px 0; color: #f3f4f6;">${escapeHtml(clientDevice.device)} / ${escapeHtml(clientDevice.os)} / ${escapeHtml(clientDevice.browser)}</td>
                </tr>
                <tr style="border-bottom: 1px solid #1a1d24;">
                  <td style="padding: 10px 0; color: #8f94a0; text-transform: uppercase;">Page Path:</td>
                  <td style="padding: 10px 0; color: #8f94a0; word-break: break-all;">${escapeHtml(pageUrl || "/")}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 0; color: #8f94a0; text-transform: uppercase;">Referrer:</td>
                  <td style="padding: 10px 0; color: #8f94a0; word-break: break-all;">${escapeHtml(rawReferer)}</td>
                </tr>
              </table>

              <div style="padding-top: 16px; border-top: 1px solid #232730; font-size: 11px; color: #8f94a0; text-align: center; font-family: monospace;">
                Private Nocturne Telemetry // ${escapeHtml(getSiteHost())}
              </div>
            </div>
          `,
        });
      } catch (err) {
        console.warn("Visitor telemetry notification warning:", err);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Telemetry error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
