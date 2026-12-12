import fs from "node:fs/promises";
import path from "node:path";
import { getSiteUrl } from "@/lib/site-url";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import {
  TelemetryEventType,
  TrackedLinkRecord,
  TrackingSourceChannel,
  VisitorLogEntry,
} from "@/types";

export interface TelemetryState {
  totalCount: number;
  visitors: VisitorLogEntry[];
  trackedLinks: TrackedLinkRecord[];
}

export type StorageBackend = "supabase" | "upstash-kv" | "local-file" | "memory";

const MAX_STORED_VISITORS = 200;
const MAX_STORED_LINKS = 100;
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "telemetry.json");
const KV_STATE_KEY = "nocturne:portfolio:telemetry:v1";

const memoryState: TelemetryState = {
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
  if (event === "resume_view" || event === "resume_download") {
    return "Candidate Resume Accessed";
  }
  if (event === "cert_view") {
    return `Credential Inspected: ${detail || "Certificate"}`;
  }
  if (event === "project_view") {
    return `Project Inspected: ${detail || "Project"}`;
  }
  if (event === "contact_submit" || event === "contact") {
    return "Contact Form Submitted";
  }
  return "Portfolio Visit Recorded";
}

function formatSourceLabel(
  channel: string,
  campaign?: string | null,
  referrerHost?: string | null
): string {
  const suffix = campaign ? ` [${campaign}]` : "";
  if (channel === "linkedin") return `LinkedIn${suffix}`;
  if (channel === "resume") return `Resume PDF${suffix}`;
  if (channel === "github") return `GitHub${suffix}`;
  if (channel === "email") return `Email${suffix}`;
  if (channel === "twitter") return `X / Twitter${suffix}`;
  if (channel === "other") {
    return referrerHost
      ? `Referrer: ${referrerHost}${suffix}`
      : `Campaign / Custom${suffix}`;
  }
  return referrerHost ? `Referrer: ${referrerHost}` : "Direct Visit";
}

async function readFromSupabase(): Promise<TelemetryState | null> {
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const supabase = createSupabaseAdminClient();
    const [eventsRes, countRes, linksRes] = await Promise.all([
      supabase
        .from("analytics_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(MAX_STORED_VISITORS),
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

    const baseSiteUrl = getSiteUrl();

    const visitors: VisitorLogEntry[] = (eventsRes.data || []).map((row) => {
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
        actionHeading: formatEventHeading(event, row.detail || row.project_slug),
        location,
        country: row.country || "",
        source: formatSourceLabel(channel, row.utm_campaign, row.referrer_host),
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
      const section =
        typeof row.destination === "string" && row.destination.startsWith("/#")
          ? row.destination.slice(1)
          : "";

      return {
        id: row.id,
        slug: row.slug,
        label: row.label,
        channel: (row.channel as TrackingSourceChannel) || "other",
        campaign: row.campaign || "",
        company: row.company || "",
        medium: row.medium || "referral",
        section,
        url: `${baseSiteUrl}/?${params.toString()}${section}`,
        isActive: row.is_active,
        expiresAt: row.expires_at,
        notes: row.notes || "",
        createdAt: new Date(row.created_at).getTime(),
      };
    });

    return {
      totalCount: countRes.count ?? visitors.length,
      visitors,
      trackedLinks,
    };
  } catch {
    return null;
  }
}

async function readFromKv(kv: { url: string; token: string }): Promise<TelemetryState | null> {
  try {
    const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_STATE_KEY)}`, {
      headers: { Authorization: `Bearer ${kv.token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json?.result) return { totalCount: 0, visitors: [], trackedLinks: [] };
    const parsed = JSON.parse(json.result) as Partial<TelemetryState>;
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
  state: TelemetryState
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

async function readFromFile(): Promise<TelemetryState | null> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<TelemetryState>;
    return {
      totalCount: typeof parsed.totalCount === "number" ? parsed.totalCount : 0,
      visitors: Array.isArray(parsed.visitors) ? parsed.visitors : [],
      trackedLinks: Array.isArray(parsed.trackedLinks) ? parsed.trackedLinks : [],
    };
  } catch {
    return null;
  }
}

async function writeToFile(state: TelemetryState): Promise<boolean> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

export async function getTelemetryState(): Promise<{
  state: TelemetryState;
  backend: StorageBackend;
}> {
  const supabaseState = await readFromSupabase();
  if (supabaseState) {
    return { state: supabaseState, backend: "supabase" };
  }

  const kv = getKvConfig();
  if (kv) {
    const kvState = await readFromKv(kv);
    if (kvState) {
      return { state: kvState, backend: "upstash-kv" };
    }
  }

  const fileState = await readFromFile();
  if (fileState) {
    memoryState.totalCount = fileState.totalCount;
    memoryState.visitors = fileState.visitors;
    memoryState.trackedLinks = fileState.trackedLinks;
    return { state: fileState, backend: "local-file" };
  }

  return {
    state: {
      totalCount: memoryState.totalCount,
      visitors: [...memoryState.visitors],
      trackedLinks: [...memoryState.trackedLinks],
    },
    backend: "memory",
  };
}

async function saveFallbackState(state: TelemetryState): Promise<StorageBackend> {
  memoryState.totalCount = state.totalCount;
  memoryState.visitors = state.visitors;
  memoryState.trackedLinks = state.trackedLinks;

  const kv = getKvConfig();
  if (kv && (await writeToKv(kv, state))) {
    return "upstash-kv";
  }

  if (await writeToFile(state)) {
    return "local-file";
  }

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

      const { error } = await supabase.from("analytics_events").insert({
        event_type: eventType,
        session_id: extra?.sessionId || null,
        page_path: pagePath.slice(0, 200),
        project_slug: extra?.projectSlug || null,
        tracking_slug: extra?.trackingSlug || null,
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

  const { state } = await getTelemetryState();
  const isConsecutiveDuplicate =
    state.visitors.length > 0 &&
    state.visitors[0].maskedIp === entry.maskedIp &&
    state.visitors[0].event === entry.event &&
    Math.abs(entry.timestamp - state.visitors[0].timestamp) < 60_000;

  if (isConsecutiveDuplicate) return false;

  const updatedVisitors = [entry, ...state.visitors].slice(0, MAX_STORED_VISITORS);
  await saveFallbackState({
    ...state,
    totalCount: state.totalCount + 1,
    visitors: updatedVisitors,
  });

  return true;
}

export async function clearVisitorLogs(): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      const { error } = await supabase
        .from("analytics_events")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (!error) return;
    } catch {
      // fall through
    }
  }

  const { state } = await getTelemetryState();
  await saveFallbackState({
    ...state,
    totalCount: 0,
    visitors: [],
  });
}

export async function addTrackedLink(
  link: TrackedLinkRecord
): Promise<TrackedLinkRecord[]> {
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      const baseSlug = (
        link.slug ||
        `${link.channel}-${link.campaign || Date.now().toString(36)}`
      )
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);

      const uniqueSlug = `${baseSlug || "link"}-${Math.random().toString(36).slice(2, 6)}`;
      const destination = link.section ? `/${link.section}` : "/";

      const { error } = await supabase.from("tracking_links").insert({
        slug: uniqueSlug,
        label: link.label,
        channel: link.channel,
        campaign: link.campaign || "",
        company: link.company || "",
        medium: link.medium || "referral",
        destination,
        notes: link.notes || "",
        is_active: true,
      });

      if (!error) {
        const refreshed = await readFromSupabase();
        if (refreshed) return refreshed.trackedLinks;
      }
    } catch {
      // fall through
    }
  }

  const { state } = await getTelemetryState();
  const updatedLinks = [link, ...state.trackedLinks].slice(0, MAX_STORED_LINKS);
  await saveFallbackState({
    ...state,
    trackedLinks: updatedLinks,
  });
  return updatedLinks;
}

export async function deleteTrackedLink(id: string): Promise<TrackedLinkRecord[]> {
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      const { error } = await supabase.from("tracking_links").delete().eq("id", id);
      if (!error) {
        const refreshed = await readFromSupabase();
        if (refreshed) return refreshed.trackedLinks;
      }
    } catch {
      // fall through
    }
  }

  const { state } = await getTelemetryState();
  const updatedLinks = state.trackedLinks.filter((item) => item.id !== id);
  await saveFallbackState({
    ...state,
    trackedLinks: updatedLinks,
  });
  return updatedLinks;
}
