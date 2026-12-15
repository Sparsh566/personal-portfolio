import { NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { getSiteHost, getSiteUrl } from "@/lib/site-url";
import { recordVisitorEntry } from "@/lib/telemetry-store";
import {
  isBotUserAgent,
  normalizeTrackingSlug,
  parseClientDevice,
} from "@/lib/tracking-links";
import { TelemetryEventType, TrackingSourceChannel, VisitorLogEntry } from "@/types";

const recentAlerts = new Map<string, number>();
const PAGEVIEW_COOLDOWN_MS = 10 * 60 * 1000;
const INTERACTION_COOLDOWN_MS = 60 * 1000;

function cleanupCache() {
  const now = Date.now();
  for (const [key, timestamp] of recentAlerts.entries()) {
    if (now - timestamp > PAGEVIEW_COOLDOWN_MS) {
      recentAlerts.delete(key);
    }
  }
}

function extractReferrerHost(rawReferer: string): string {
  if (!rawReferer || rawReferer === "Direct") return "";
  try {
    const parsed = new URL(rawReferer);
    return parsed.hostname.toLowerCase();
  } catch {
    return "";
  }
}

function resolveAttribution(params: {
  src: string;
  utmSource: string;
  utmCampaign: string;
  referrerHost: string;
}): { channel: TrackingSourceChannel; label: string } {
  const explicit = (params.src || params.utmSource).toLowerCase().trim();
  const host = params.referrerHost;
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

  if (host.includes("linkedin.com") || host.includes("lnkd.in")) {
    return { channel: "linkedin", label: "Referrer: LinkedIn" };
  }
  if (host.includes("github.com")) {
    return { channel: "github", label: "Referrer: GitHub" };
  }
  if (host.includes("t.co") || host.includes("twitter.com") || host.includes("x.com")) {
    return { channel: "twitter", label: "Referrer: X / Twitter" };
  }

  const siteHost = getSiteHost().toLowerCase();
  if (host && host !== "localhost" && host !== "127.0.0.1" && host !== siteHost) {
    return { channel: "other", label: `Referrer: ${host}` };
  }

  return { channel: "direct", label: "Direct Visit" };
}

function normalizeEventType(raw: unknown): TelemetryEventType {
  if (
    raw === "resume_view" ||
    raw === "resume_download" ||
    raw === "project_view" ||
    raw === "cert_view" ||
    raw === "outbound_click" ||
    raw === "tracking_redirect" ||
    raw === "contact_submit" ||
    raw === "contact"
  ) {
    return raw;
  }
  return "page_view";
}

export async function POST(request: Request) {
  try {
    if (process.env.VERCEL_ENV === "preview") {
      return NextResponse.json({ success: true, status: "preview_skipped" });
    }

    if (await isAuthenticatedAdmin()) {
      return NextResponse.json({ success: true, status: "admin_excluded" });
    }

    const userAgent = request.headers.get("user-agent") || "";
    if (isBotUserAgent(userAgent)) {
      return NextResponse.json({ success: true, status: "bot_filtered" });
    }

    const body = await request.json().catch(() => ({}));
    const eventType = normalizeEventType(body?.event);
    const detail = typeof body?.detail === "string" ? body.detail.slice(0, 180) : "";
    const projectSlug =
      typeof body?.projectSlug === "string" ? body.projectSlug.slice(0, 80) : undefined;
    const rawTrackingSlug =
      typeof body?.trackingSlug === "string" ? body.trackingSlug : "";
    const trackingSlug = rawTrackingSlug
      ? normalizeTrackingSlug(rawTrackingSlug) || undefined
      : undefined;
    const sessionId =
      typeof body?.sessionId === "string" ? body.sessionId.slice(0, 80) : undefined;
    const clientReferrer =
      typeof body?.referrer === "string" ? body.referrer.slice(0, 300) : "";
    const pageUrl = typeof body?.url === "string" ? body.url.slice(0, 400) : "";
    const src = typeof body?.src === "string" ? body.src.slice(0, 60) : "";
    const utmSource =
      typeof body?.utm_source === "string" ? body.utm_source.slice(0, 60) : "";
    const utmMedium =
      typeof body?.utm_medium === "string" ? body.utm_medium.slice(0, 60) : "";
    const utmCampaign =
      typeof body?.utm_campaign === "string" ? body.utm_campaign.slice(0, 80) : "";

    const rawReferer = request.headers.get("referer") || clientReferrer || "Direct";
    const referrerHost = extractReferrerHost(rawReferer);
    const country = request.headers.get("x-vercel-ip-country")?.trim() || "";

    const attribution = resolveAttribution({
      src,
      utmSource,
      utmCampaign,
      referrerHost,
    });

    const clientDevice = parseClientDevice(userAgent);

    cleanupCache();
    const dedupKey = `${sessionId || clientDevice.browser}_${eventType}_${attribution.channel}_${detail}`;
    const lastAlertTime = recentAlerts.get(dedupKey);
    const now = Date.now();
    const cooldown =
      eventType === "page_view" ? PAGEVIEW_COOLDOWN_MS : INTERACTION_COOLDOWN_MS;

    if (lastAlertTime && now - lastAlertTime < cooldown) {
      return NextResponse.json({ success: true, status: "debounced" });
    }

    recentAlerts.set(dedupKey, now);

    const timestampStr = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });

    const newLogEntry: VisitorLogEntry = {
      id: `v-${now}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: now,
      formattedTime: `${timestampStr} (IST)`,
      location: country || "Unknown Country",
      country,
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
      pageUrl: pageUrl || getSiteUrl(),
      referrerUrl: referrerHost || "Direct",
      maskedIp: "Anonymized",
    };

    await recordVisitorEntry(newLogEntry, {
      sessionId,
      projectSlug,
      trackingSlug,
      referrerHost: referrerHost || undefined,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Telemetry error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
