import fs from "node:fs/promises";
import path from "node:path";
import { getSiteUrl } from "@/lib/site-url";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import {
  isValidTrackingSlug,
  normalizeTrackingSlug,
  validateInternalDestination,
} from "@/lib/tracking-links";
import {
  AnalyticsRange,
  AnalyticsSummary,
  TelemetryEventType,
  TrackedLinkRecord,
  TrackingSourceChannel,
  VisitorLogEntry,
} from "@/types";

export interface TelemetryState {
  totalCount: number;
  visitors: VisitorLogEntry[];
  trackedLinks: TrackedLinkRecord[];
  summary: AnalyticsSummary;
}

export type StorageBackend = "supabase" | "upstash-kv" | "local-file" | "memory";

const MAX_STORED_VISITORS = 250;
const MAX_STORED_LINKS = 150;
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "telemetry.json");
const KV_STATE_KEY = "nocturne:portfolio:telemetry:v1";

interface FallbackState {
  totalCount: number;
  visitors: VisitorLogEntry[];
  trackedLinks: TrackedLinkRecord[];
}

const memoryState: FallbackState = {
  totalCount: 0,
  visitors: [],
  trackedLinks: [],
};

function getKvConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token =
    process.env.KV_REST_API_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) return { url: url.replace(/\/+$/, ""), token };
  return null;
}

function formatEventHeading(event: TelemetryEventType, detail?: string): string {
  if (event === "tracking_redirect") {
    return `Tracking Link Opened: ${detail || "Short Link"}`;
  }
  if (event === "resume_view" || event === "resume_download") {
    return event === "resume_download"
      ? "Resume PDF Downloaded"
      : "Candidate Resume Previewed";
  }
  if (event === "cert_view") {
    return `Credential Inspected: ${detail || "Certificate"}`;
  }
  if (event === "project_view") {
    return `Project Viewed: ${detail || "Project"}`;
  }
  if (event === "contact_submit" || event === "contact") {
    return "Contact Form Submitted";
  }
  return "Portfolio Visit Recorded";
}

function formatSourceLabel(
  channel: string,
  campaign?: string | null,
  referrerHost?: string | null,
  trackingSlug?: string | null
): string {
  const parts: string[] = [];
  if (channel === "linkedin") parts.push("LinkedIn");
  else if (channel === "resume") parts.push("Resume PDF");
  else if (channel === "github") parts.push("GitHub");
  else if (channel === "email") parts.push("Email");
  else if (channel === "twitter") parts.push("X / Twitter");
  else if (channel === "other") {
    parts.push(referrerHost ? `Referrer: ${referrerHost}` : "Custom / Other");
  } else {
    parts.push(referrerHost ? `Referrer: ${referrerHost}` : "Direct Visit");
  }

  if (trackingSlug) parts.push(`/r/${trackingSlug}`);
  if (campaign) parts.push(`[${campaign}]`);
  return parts.join(" ");
}

function getRangeBounds(range: AnalyticsRange): {
  currentStart: number;
  prevStart: number | null;
  prevEnd: number | null;
} {
  const now = Date.now();
  if (range === "today") {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const currentStart = startOfToday.getTime();
    return {
      currentStart,
      prevStart: currentStart - 24 * 60 * 60 * 1000,
      prevEnd: currentStart,
    };
  }
  if (range === "7d") {
    const windowMs = 7 * 24 * 60 * 60 * 1000;
    return {
      currentStart: now - windowMs,
      prevStart: now - 2 * windowMs,
      prevEnd: now - windowMs,
    };
  }
  if (range === "30d") {
    const windowMs = 30 * 24 * 60 * 60 * 1000;
    return {
      currentStart: now - windowMs,
      prevStart: now - 2 * windowMs,
      prevEnd: now - windowMs,
    };
  }
  return { currentStart: 0, prevStart: null, prevEnd: null };
}

function calcDeltaPct(current: number, previous: number | null): number | null {
  if (previous === null) return null;
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

interface RawAnalyticsRow {
  id: string;
  event_type: string;
  session_id: string | null;
  page_path: string | null;
  project_slug: string | null;
  tracking_slug: string | null;
  source_channel: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer_host: string | null;
  country: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  detail: string | null;
  created_at: string;
}

function buildAnalyticsSummary(
  rows: RawAnalyticsRow[],
  range: AnalyticsRange
): AnalyticsSummary {
  const { currentStart, prevStart, prevEnd } = getRangeBounds(range);

  const inCurrent = rows.filter((r) => new Date(r.created_at).getTime() >= currentStart);
  const inPrev =
    prevStart !== null && prevEnd !== null
      ? rows.filter((r) => {
          const t = new Date(r.created_at).getTime();
          return t >= prevStart && t < prevEnd;
        })
      : null;

  const countMetrics = (subset: RawAnalyticsRow[]) => {
    const pageViews = subset.filter((r) => r.event_type === "page_view").length;
    const sessionSet = new Set(
      subset.map((r) => r.session_id).filter((id): id is string => Boolean(id))
    );
    const redirectClicks = subset.filter((r) => r.event_type === "tracking_redirect").length;
    const resumeInteractions = subset.filter(
      (r) => r.event_type === "resume_view" || r.event_type === "resume_download"
    ).length;
    const projectViews = subset.filter((r) => r.event_type === "project_view").length;
    const contactSubmissions = subset.filter(
      (r) => r.event_type === "contact_submit" || r.event_type === "contact"
    ).length;
    return {
      pageViews,
      uniqueSessions: sessionSet.size,
      redirectClicks,
      resumeInteractions,
      projectViews,
      contactSubmissions,
    };
  };

  const curr = countMetrics(inCurrent);
  const prev = inPrev ? countMetrics(inPrev) : null;

  const sourceMap = new Map<string, number>();
  const countryMap = new Map<string, number>();
  const projectMap = new Map<string, number>();

  for (const r of inCurrent) {
    if (r.event_type === "page_view" || r.event_type === "tracking_redirect") {
      const ch = r.source_channel || "direct";
      sourceMap.set(ch, (sourceMap.get(ch) || 0) + 1);
      if (r.country) {
        countryMap.set(r.country, (countryMap.get(r.country) || 0) + 1);
      }
    }
    if (r.event_type === "project_view") {
      const name = r.detail || r.project_slug || "Unknown Project";
      projectMap.set(name, (projectMap.get(name) || 0) + 1);
    }
  }

  const sortDesc = <K extends string>(m: Map<K, number>) =>
    Array.from(m.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

  return {
    range,
    pageViews: curr.pageViews,
    pageViewsDeltaPct: calcDeltaPct(curr.pageViews, prev?.pageViews ?? null),
    uniqueSessions: curr.uniqueSessions,
    uniqueSessionsDeltaPct: calcDeltaPct(curr.uniqueSessions, prev?.uniqueSessions ?? null),
    redirectClicks: curr.redirectClicks,
    redirectClicksDeltaPct: calcDeltaPct(curr.redirectClicks, prev?.redirectClicks ?? null),
    resumeInteractions: curr.resumeInteractions,
    resumeInteractionsDeltaPct: calcDeltaPct(
      curr.resumeInteractions,
      prev?.resumeInteractions ?? null
    ),
    projectViews: curr.projectViews,
    contactSubmissions: curr.contactSubmissions,
    funnel: {
      visits: curr.pageViews,
      projectViews: curr.projectViews,
      resumeInteractions: curr.resumeInteractions,
      contacts: curr.contactSubmissions,
    },
    topSources: sortDesc(sourceMap).map(([channel, count]) => ({ channel, count })),
    topCountries: sortDesc(countryMap).map(([country, count]) => ({ country, count })),
    topProjects: sortDesc(projectMap).map(([name, count]) => ({ name, count })),
  };
}

async function readFromSupabase(range: AnalyticsRange): Promise<TelemetryState | null> {
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const supabase = createSupabaseAdminClient();
    const [eventsRes, countRes, linksRes] = await Promise.all([
      supabase
        .from("analytics_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase
        .from("analytics_events")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("tracking_links")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(MAX_STORED_LINKS),
    ]);

    if (eventsRes.error || linksRes.error) return null;

    const allRows = (eventsRes.data || []) as RawAnalyticsRow[];
    const baseSiteUrl = getSiteUrl();
    const summary = buildAnalyticsSummary(allRows, range);

    const { currentStart } = getRangeBounds(range);
    const filteredRows = allRows.filter(
      (row) => new Date(row.created_at).getTime() >= currentStart
    );

    const visitors: VisitorLogEntry[] = filteredRows
      .slice(0, MAX_STORED_VISITORS)
      .map((row) => {
        const ts = new Date(row.created_at).getTime();
        const event = (row.event_type as TelemetryEventType) || "page_view";
        const channel = (row.source_channel as TrackingSourceChannel) || "direct";
        const location = row.country || "Unknown Country";
        return {
          id: row.id,
          timestamp: ts,
          formattedTime: `${new Date(ts).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "short",
          })} (IST)`,
          actionHeading: formatEventHeading(
            event,
            row.detail || row.project_slug || row.tracking_slug || undefined
          ),
          location,
          country: row.country || "",
          source: formatSourceLabel(
            channel,
            row.utm_campaign,
            row.referrer_host,
            row.tracking_slug
          ),
          sourceChannel: channel,
          utmSource: row.utm_source || undefined,
          utmMedium: row.utm_medium || undefined,
          utmCampaign: row.utm_campaign || undefined,
          event,
          detail: row.detail || row.project_slug || undefined,
          device: row.device_type || "Desktop",
          browser: row.browser || "Browser",
          os: row.os || "OS",
          pageUrl: row.page_path || "/",
          referrerUrl: row.referrer_host || "Direct",
          maskedIp: "Anonymized",
          mapsLink: row.country
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(row.country)}`
            : undefined,
        };
      });

    const trackedLinks: TrackedLinkRecord[] = (linksRes.data || []).map((row) => {
      const params = new URLSearchParams();
      params.set("src", row.channel || "other");
      params.set("utm_source", row.channel || "other");
      params.set("utm_medium", row.medium || "referral");
      if (row.campaign) params.set("utm_campaign", row.campaign);
      params.set("tl", row.slug);
      const destination = validateInternalDestination(row.destination || "/") || "/";
      const section = destination.startsWith("/#") ? destination.slice(1) : "";

      const matched = allRows.filter((ev) => {
        if (ev.tracking_slug && ev.tracking_slug === row.slug) return true;
        if (row.campaign && ev.source_channel === row.channel && ev.utm_campaign === row.campaign) {
          return true;
        }
        return false;
      });

      const clicks = matched.filter(
        (ev) => ev.event_type === "tracking_redirect" || ev.event_type === "page_view"
      ).length;
      const sessions = new Set(
        matched.map((ev) => ev.session_id).filter((id): id is string => Boolean(id))
      ).size;
      const resumeInteractions = matched.filter(
        (ev) => ev.event_type === "resume_view" || ev.event_type === "resume_download"
      ).length;
      const contacts = matched.filter(
        (ev) => ev.event_type === "contact_submit" || ev.event_type === "contact"
      ).length;
      const timestamps = matched.map((ev) => new Date(ev.created_at).getTime());

      return {
        id: row.id,
        slug: row.slug,
        label: row.label,
        channel: (row.channel as TrackingSourceChannel) || "other",
        campaign: row.campaign || "",
        company: row.company || "",
        medium: row.medium || "referral",
        section,
        destination,
        shortUrl: `${baseSiteUrl}/r/${row.slug}`,
        url: destination.startsWith("/api/resume")
          ? `${baseSiteUrl}/r/${row.slug}`
          : `${baseSiteUrl}${destination.split("#")[0]}?${params.toString()}${section}`,
        isActive: row.is_active,
        expiresAt: row.expires_at,
        notes: row.notes || "",
        createdAt: new Date(row.created_at).getTime(),
        clicks,
        sessions,
        resumeInteractions,
        contacts,
        firstSeen: timestamps.length > 0 ? Math.min(...timestamps) : null,
        lastSeen: timestamps.length > 0 ? Math.max(...timestamps) : null,
      };
    });

    return {
      totalCount: countRes.count ?? filteredRows.length,
      visitors,
      trackedLinks,
      summary,
    };
  } catch {
    return null;
  }
}

async function readFromKv(kv: { url: string; token: string }): Promise<FallbackState | null> {
  try {
    const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_STATE_KEY)}`, {
      headers: { Authorization: `Bearer ${kv.token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json?.result) return { totalCount: 0, visitors: [], trackedLinks: [] };
    const parsed = JSON.parse(json.result) as Partial<FallbackState>;
    return {
      totalCount: typeof parsed.totalCount === "number" ? parsed.totalCount : 0,
      visitors: Array.isArray(parsed.visitors) ? parsed.visitors : [],
      trackedLinks: Array.isArray(parsed.trackedLinks) ? parsed.trackedLinks : [],
    };
  } catch {
    return null;
  }
}

async function writeToKv(
  kv: { url: string; token: string },
  state: FallbackState
): Promise<boolean> {
  try {
    const res = await fetch(`${kv.url}/set/${encodeURIComponent(KV_STATE_KEY)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${kv.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(JSON.stringify(state)),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function readFromFile(): Promise<FallbackState | null> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<FallbackState>;
    return {
      totalCount: typeof parsed.totalCount === "number" ? parsed.totalCount : 0,
      visitors: Array.isArray(parsed.visitors) ? parsed.visitors : [],
      trackedLinks: Array.isArray(parsed.trackedLinks) ? parsed.trackedLinks : [],
    };
  } catch {
    return null;
  }
}

async function writeToFile(state: FallbackState): Promise<boolean> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

function emptySummary(range: AnalyticsRange): AnalyticsSummary {
  return {
    range,
    pageViews: 0,
    pageViewsDeltaPct: null,
    uniqueSessions: 0,
    uniqueSessionsDeltaPct: null,
    redirectClicks: 0,
    redirectClicksDeltaPct: null,
    resumeInteractions: 0,
    resumeInteractionsDeltaPct: null,
    projectViews: 0,
    contactSubmissions: 0,
    funnel: { visits: 0, projectViews: 0, resumeInteractions: 0, contacts: 0 },
    topSources: [],
    topCountries: [],
    topProjects: [],
  };
}

export async function getTelemetryState(range: AnalyticsRange = "all"): Promise<{
  state: TelemetryState;
  backend: StorageBackend;
}> {
  const supabaseState = await readFromSupabase(range);
  if (supabaseState) {
    return { state: supabaseState, backend: "supabase" };
  }

  const kv = getKvConfig();
  if (kv) {
    const kvState = await readFromKv(kv);
    if (kvState) {
      return {
        state: { ...kvState, summary: emptySummary(range) },
        backend: "upstash-kv",
      };
    }
  }

  const fileState = await readFromFile();
  if (fileState) {
    memoryState.totalCount = fileState.totalCount;
    memoryState.visitors = fileState.visitors;
    memoryState.trackedLinks = fileState.trackedLinks;
    return {
      state: { ...fileState, summary: emptySummary(range) },
      backend: "local-file",
    };
  }

  return {
    state: {
      totalCount: memoryState.totalCount,
      visitors: [...memoryState.visitors],
      trackedLinks: [...memoryState.trackedLinks],
      summary: emptySummary(range),
    },
    backend: "memory",
  };
}

async function saveFallbackState(state: FallbackState): Promise<StorageBackend> {
  memoryState.totalCount = state.totalCount;
  memoryState.visitors = state.visitors;
  memoryState.trackedLinks = state.trackedLinks;

  const kv = getKvConfig();
  if (kv && (await writeToKv(kv, state))) return "upstash-kv";
  if (await writeToFile(state)) return "local-file";
  return "memory";
}

export async function recordVisitorEntry(
  entry: VisitorLogEntry,
  extra?: {
    sessionId?: string;
    projectSlug?: string;
    trackingSlug?: string;
    referrerHost?: string;
  }
): Promise<boolean> {
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      const eventType =
        entry.event === "contact" ? "contact_submit" : entry.event;

      let pagePath = "/";
      if (entry.pageUrl) {
        try {
          const u = new URL(entry.pageUrl);
          pagePath = `${u.pathname}${u.hash || ""}` || "/";
        } catch {
          pagePath = entry.pageUrl.startsWith("/") ? entry.pageUrl : "/";
        }
      }

      // Verify trackingSlug exists to satisfy FK constraint cleanly
      let verifiedSlug: string | null = null;
      if (extra?.trackingSlug) {
        const { data: linkRow } = await supabase
          .from("tracking_links")
          .select("slug")
          .eq("slug", extra.trackingSlug)
          .maybeSingle();
        if (linkRow?.slug) verifiedSlug = linkRow.slug;
      }

      const { error } = await supabase.from("analytics_events").insert({
        event_type: eventType,
        session_id: extra?.sessionId || null,
        page_path: pagePath.slice(0, 200),
        project_slug: extra?.projectSlug || null,
        tracking_slug: verifiedSlug,
        source_channel: entry.sourceChannel || "direct",
        utm_source: entry.utmSource || null,
        utm_medium: entry.utmMedium || null,
        utm_campaign: entry.utmCampaign || null,
        referrer_host: extra?.referrerHost || null,
        country: entry.country || null,
        device_type: entry.device || null,
        browser: entry.browser || null,
        os: entry.os || null,
        detail: entry.detail || null,
      });

      if (!error) return true;
    } catch {
      // fall through to fallback
    }
  }

  const { state } = await getTelemetryState("all");
  const isConsecutiveDuplicate =
    state.visitors.length > 0 &&
    state.visitors[0].maskedIp === entry.maskedIp &&
    state.visitors[0].event === entry.event &&
    Math.abs(entry.timestamp - state.visitors[0].timestamp) < 60_000;

  if (isConsecutiveDuplicate) return false;

  const updatedVisitors = [entry, ...state.visitors].slice(0, MAX_STORED_VISITORS);
  await saveFallbackState({
    totalCount: state.totalCount + 1,
    visitors: updatedVisitors,
    trackedLinks: state.trackedLinks,
  });

  return true;
}

export async function clearVisitorLogs(olderThanDays?: number): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      if (olderThanDays && olderThanDays > 0) {
        const cutoff = new Date(
          Date.now() - olderThanDays * 24 * 60 * 60 * 1000
        ).toISOString();
        const { error } = await supabase
          .from("analytics_events")
          .delete()
          .lt("created_at", cutoff);
        if (!error) return;
      } else {
        const { error } = await supabase
          .from("analytics_events")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000");
        if (!error) return;
      }
    } catch {
      // fall through
    }
  }

  const { state } = await getTelemetryState("all");
  await saveFallbackState({
    totalCount: 0,
    visitors: [],
    trackedLinks: state.trackedLinks,
  });
}

export async function addTrackedLink(input: {
  slug?: string;
  label: string;
  channel: TrackingSourceChannel;
  campaign?: string;
  company?: string;
  medium?: string;
  destination?: string;
  notes?: string;
  expiresAt?: string | null;
}): Promise<{ ok: true; trackedLinks: TrackedLinkRecord[] } | { ok: false; error: string; status: number }> {
  const safeDest = validateInternalDestination(input.destination || "/");
  if (!safeDest) {
    return {
      ok: false,
      error: "Invalid destination. Only relative internal paths (e.g. /, /#featured, /api/resume) are permitted.",
      status: 400,
    };
  }

  const rawSlug = input.slug?.trim()
    ? normalizeTrackingSlug(input.slug)
    : normalizeTrackingSlug(
        `${input.channel}-${input.campaign || Date.now().toString(36)}`
      );

  if (!isValidTrackingSlug(rawSlug)) {
    return {
      ok: false,
      error: "Invalid slug. Use 2-64 lowercase letters, numbers, or hyphens (avoid reserved routes).",
      status: 400,
    };
  }

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data: existing } = await supabase
      .from("tracking_links")
      .select("id")
      .eq("slug", rawSlug)
      .maybeSingle();

    if (existing) {
      return {
        ok: false,
        error: `Slug "/r/${rawSlug}" already exists. Choose a unique slug.`,
        status: 409,
      };
    }

    const { error } = await supabase.from("tracking_links").insert({
      slug: rawSlug,
      label: input.label,
      channel: input.channel,
      campaign: input.campaign || "",
      company: input.company || "",
      medium: input.medium || "referral",
      destination: safeDest,
      notes: input.notes || "",
      is_active: true,
      expires_at: input.expiresAt || null,
    });

    if (error) {
      return { ok: false, error: error.message, status: 500 };
    }

    const refreshed = await readFromSupabase("all");
    return { ok: true, trackedLinks: refreshed?.trackedLinks || [] };
  }

  const { state } = await getTelemetryState("all");
  const baseUrl = getSiteUrl();
  const record: TrackedLinkRecord = {
    id: `lnk-${Date.now()}`,
    slug: rawSlug,
    label: input.label,
    channel: input.channel,
    campaign: input.campaign || "",
    company: input.company || "",
    medium: input.medium || "referral",
    section: safeDest.startsWith("/#") ? safeDest.slice(1) : "",
    destination: safeDest,
    shortUrl: `${baseUrl}/r/${rawSlug}`,
    url: `${baseUrl}/r/${rawSlug}`,
    isActive: true,
    expiresAt: input.expiresAt || null,
    notes: input.notes || "",
    createdAt: Date.now(),
  };

  const updatedLinks = [record, ...state.trackedLinks].slice(0, MAX_STORED_LINKS);
  await saveFallbackState({
    totalCount: state.totalCount,
    visitors: state.visitors,
    trackedLinks: updatedLinks,
  });
  return { ok: true, trackedLinks: updatedLinks };
}

export async function updateTrackedLink(
  id: string,
  patch: {
    label?: string;
    destination?: string;
    isActive?: boolean;
    expiresAt?: string | null;
    company?: string;
    notes?: string;
  }
): Promise<{ ok: true; trackedLinks: TrackedLinkRecord[] } | { ok: false; error: string; status: number }> {
  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof patch.label === "string") updatePayload.label = patch.label.trim().slice(0, 80);
  if (typeof patch.company === "string") updatePayload.company = patch.company.trim().slice(0, 80);
  if (typeof patch.notes === "string") updatePayload.notes = patch.notes.trim().slice(0, 300);
  if (typeof patch.isActive === "boolean") updatePayload.is_active = patch.isActive;
  if (patch.expiresAt !== undefined) updatePayload.expires_at = patch.expiresAt;

  if (typeof patch.destination === "string") {
    const safeDest = validateInternalDestination(patch.destination);
    if (!safeDest) {
      return {
        ok: false,
        error: "Invalid destination path.",
        status: 400,
      };
    }
    updatePayload.destination = safeDest;
  }

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase
      .from("tracking_links")
      .update(updatePayload)
      .eq("id", id);

    if (error) {
      return { ok: false, error: error.message, status: 500 };
    }
    const refreshed = await readFromSupabase("all");
    return { ok: true, trackedLinks: refreshed?.trackedLinks || [] };
  }

  return { ok: false, error: "Supabase not configured.", status: 503 };
}

export async function deleteTrackedLink(id: string): Promise<TrackedLinkRecord[]> {
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      const { error } = await supabase.from("tracking_links").delete().eq("id", id);
      if (!error) {
        const refreshed = await readFromSupabase("all");
        if (refreshed) return refreshed.trackedLinks;
      }
    } catch {
      // fall through
    }
  }

  const { state } = await getTelemetryState("all");
  const updatedLinks = state.trackedLinks.filter((item) => item.id !== id);
  await saveFallbackState({
    totalCount: state.totalCount,
    visitors: state.visitors,
    trackedLinks: updatedLinks,
  });
  return updatedLinks;
}
