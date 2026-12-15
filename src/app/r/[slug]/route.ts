import { NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { escapeHtml } from "@/lib/sanitize";
import { getSiteUrl } from "@/lib/site-url";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import {
  buildRedirectTargetUrl,
  isBotUserAgent,
  normalizeTrackingSlug,
  parseClientDevice,
  validateInternalDestination,
} from "@/lib/tracking-links";

function renderUnavailablePage(title: string, message: string, homeUrl: string, status: number) {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; background: #000; color: #f8fafc; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
    .card { max-width: 460px; width: 100%; background: #050508; border: 1px solid #1a1c2e; padding: 28px; }
    .tag { color: #ff2238; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 700; }
    h1 { font-family: system-ui, sans-serif; font-size: 22px; margin: 10px 0 8px; }
    p { font-family: system-ui, sans-serif; font-size: 14px; color: #9496a8; line-height: 1.5; margin: 0 0 20px; }
    a { display: inline-block; padding: 10px 18px; background: #ff2238; color: #fff; text-decoration: none; font-size: 12px; font-weight: 700; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="card">
    <div class="tag">LINK STATUS // UNAVAILABLE</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <a href="${escapeHtml(homeUrl)}">Visit Portfolio &rarr;</a>
  </div>
</body>
</html>`;
  return new NextResponse(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await context.params;
  const slug = normalizeTrackingSlug(rawSlug || "");
  const requestUrl = new URL(request.url);
  const siteOrigin =
    requestUrl.origin && !requestUrl.origin.includes("null")
      ? requestUrl.origin
      : getSiteUrl();
  const isTest = requestUrl.searchParams.get("test") === "1";

  if (!slug || !isSupabaseAdminConfigured()) {
    return renderUnavailablePage(
      "Link Not Found",
      "This tracking link does not exist or is not configured.",
      `${siteOrigin}/`,
      404
    );
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data: link, error } = await supabase
      .from("tracking_links")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !link) {
      return renderUnavailablePage(
        "Link Not Found",
        "This tracking link is invalid or has been removed.",
        `${siteOrigin}/`,
        404
      );
    }

    if (!link.is_active) {
      return renderUnavailablePage(
        "Link Paused",
        "This link is currently inactive.",
        `${siteOrigin}/`,
        410
      );
    }

    if (link.expires_at && new Date(link.expires_at).getTime() < Date.now()) {
      return renderUnavailablePage(
        "Link Expired",
        "This shared tracking link has expired.",
        `${siteOrigin}/`,
        410
      );
    }

    const safeDest = validateInternalDestination(link.destination || "/");
    if (!safeDest) {
      return renderUnavailablePage(
        "Invalid Destination",
        "The configured redirect destination is not permitted.",
        `${siteOrigin}/`,
        400
      );
    }

    // Record redirect event unless in test mode, preview deploy, admin session, or bot preview
    const userAgent = request.headers.get("user-agent") || "";
    const shouldTrack =
      !isTest &&
      process.env.VERCEL_ENV !== "preview" &&
      !isBotUserAgent(userAgent) &&
      !(await isAuthenticatedAdmin());

    if (shouldTrack) {
      const country = request.headers.get("x-vercel-ip-country")?.trim() || null;
      const clientDevice = parseClientDevice(userAgent);
      await supabase.from("analytics_events").insert({
        event_type: "tracking_redirect",
        page_path: safeDest,
        tracking_slug: link.slug,
        source_channel: link.channel || "other",
        utm_source: link.channel || "other",
        utm_medium: link.medium || "referral",
        utm_campaign: link.campaign || null,
        country,
        device_type: clientDevice.device,
        browser: clientDevice.browser,
        os: clientDevice.os,
        detail: link.label || link.slug,
      });
    }

    const targetUrl = buildRedirectTargetUrl(siteOrigin, safeDest, {
      slug: link.slug,
      channel: link.channel || "other",
      medium: link.medium || "referral",
      campaign: link.campaign || "",
      isTest,
    });

    return NextResponse.redirect(targetUrl, {
      status: 307,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return renderUnavailablePage(
      "Redirect Unavailable",
      "Unable to resolve this link right now.",
      `${siteOrigin}/`,
      500
    );
  }
}
