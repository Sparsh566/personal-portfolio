import { NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { clearVisitorLogs, getTelemetryState } from "@/lib/telemetry-store";

export async function GET() {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { state, backend } = await getTelemetryState();
  return NextResponse.json({
    totalCount: state.totalCount,
    visitors: state.visitors,
    trackedLinks: state.trackedLinks,
    backend,
  });
}

export async function DELETE() {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await clearVisitorLogs();
  return NextResponse.json({ success: true });
}
