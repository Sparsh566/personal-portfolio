const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "r",
  "privacy",
  "projects",
  "icon",
  "opengraph-image",
  "robots",
  "sitemap",
]);

export const BOT_USER_AGENT_PATTERN =
  /bot|crawl|spider|slurp|facebookexternalhit|linkedinbot|twitterbot|whatsapp|discordbot|slackbot|telegrambot|preview|headless|lighthouse|pingdom|uptime|curl|wget|python-requests/i;

export function isBotUserAgent(ua: string): boolean {
  if (!ua || ua.trim().length < 8) return true;
  return BOT_USER_AGENT_PATTERN.test(ua);
}

export function normalizeTrackingSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function isValidTrackingSlug(slug: string): boolean {
  if (slug.length < 2 || slug.length > 64) return false;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return false;
  if (RESERVED_SLUGS.has(slug)) return false;
  return true;
}

/**
 * Strictly permits validated relative internal paths only to prevent open redirects.
 */
export function validateInternalDestination(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "/";

  // Must start with a single forward slash, never // or /\ or a scheme
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (/[\r\n\0]/.test(trimmed)) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return null;

  // Never allow redirects to private admin or internal telemetry endpoints
  if (trimmed.startsWith("/admin") || trimmed.startsWith("/api/admin")) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, "https://internal.local");
    if (parsed.origin !== "https://internal.local") return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function buildRedirectTargetUrl(
  siteOrigin: string,
  destination: string,
  params: {
    slug: string;
    channel: string;
    medium?: string;
    campaign?: string;
    isTest?: boolean;
  }
): string {
  const safeDest = validateInternalDestination(destination) || "/";
  const cleanOrigin = siteOrigin.replace(/\/+$/, "");

  // Direct PDF / binary endpoints shouldn't get UTM HTML query params unless needed
  if (safeDest.startsWith("/api/resume")) {
    return `${cleanOrigin}${safeDest}`;
  }

  const url = new URL(`${cleanOrigin}${safeDest}`);
  url.searchParams.set("src", params.channel || "other");
  url.searchParams.set("utm_source", params.channel || "other");
  url.searchParams.set("utm_medium", params.medium || "referral");
  if (params.campaign) {
    url.searchParams.set("utm_campaign", params.campaign);
  }
  url.searchParams.set("tl", params.slug);
  if (params.isTest) {
    url.searchParams.set("test", "1");
  }
  return url.toString();
}

export function parseClientDevice(ua: string) {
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
