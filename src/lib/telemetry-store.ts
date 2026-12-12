import fs from "node:fs/promises";
import path from "node:path";
import { TrackedLinkRecord, VisitorLogEntry } from "@/types";

export interface TelemetryState {
  totalCount: number;
  visitors: VisitorLogEntry[];
  trackedLinks: TrackedLinkRecord[];
}

export type StorageBackend = "upstash-kv" | "local-file" | "memory";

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

async function saveTelemetryState(state: TelemetryState): Promise<StorageBackend> {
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

export async function recordVisitorEntry(entry: VisitorLogEntry): Promise<boolean> {
  const { state } = await getTelemetryState();

  const isConsecutiveDuplicate =
    state.visitors.length > 0 &&
    state.visitors[0].maskedIp === entry.maskedIp &&
    state.visitors[0].event === entry.event &&
    Math.abs(entry.timestamp - state.visitors[0].timestamp) < 60_000;

  if (isConsecutiveDuplicate) {
    return false;
  }

  const updatedVisitors = [entry, ...state.visitors].slice(0, MAX_STORED_VISITORS);
  await saveTelemetryState({
    ...state,
    totalCount: state.totalCount + 1,
    visitors: updatedVisitors,
  });

  return true;
}

export async function clearVisitorLogs(): Promise<void> {
  const { state } = await getTelemetryState();
  await saveTelemetryState({
    ...state,
    totalCount: 0,
    visitors: [],
  });
}

export async function addTrackedLink(link: TrackedLinkRecord): Promise<TrackedLinkRecord[]> {
  const { state } = await getTelemetryState();
  const updatedLinks = [link, ...state.trackedLinks].slice(0, MAX_STORED_LINKS);
  await saveTelemetryState({
    ...state,
    trackedLinks: updatedLinks,
  });
  return updatedLinks;
}

export async function deleteTrackedLink(id: string): Promise<TrackedLinkRecord[]> {
  const { state } = await getTelemetryState();
  const updatedLinks = state.trackedLinks.filter((item) => item.id !== id);
  await saveTelemetryState({
    ...state,
    trackedLinks: updatedLinks,
  });
  return updatedLinks;
}
