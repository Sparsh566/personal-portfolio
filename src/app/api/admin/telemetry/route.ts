import { NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { clearVisitorLogs, getTelemetryState } from "@/lib/telemetry-store";
import { AnalyticsRange } from "@/types";

function parseRange(raw: string | null): AnalyticsRange {
  if (raw === "today" || raw === "7d" || raw === "30d" || raw === "all") {
    return raw;
  }
  return "all";
}

export async function GET(request: Request) {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const range = parseRange(searchParams.get("range"));

  const { state, backend } = await getTelemetryState(range);
  return NextResponse.json(
    {
      totalCount: state.totalCount,
      visitors: state.visitors,
      trackedLinks: state.trackedLinks,
      summary: state.summary,
      backend,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const olderThanParam = searchParams.get("olderThanDays");
  const olderThanDays = olderThanParam ? Number(olderThanParam) : undefined;

  if (
    olderThanParam !== null &&
    (!Number.isFinite(olderThanDays) || (olderThanDays as number) < 1)
  ) {
    return NextResponse.json({ error: "Invalid olderThanDays." }, { status: 400 });
  }

  await clearVisitorLogs(olderThanDays);
  return NextResponse.json({ success: true });
}
