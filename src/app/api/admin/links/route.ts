import { NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import { addTrackedLink, deleteTrackedLink } from "@/lib/telemetry-store";
import { TrackedLinkRecord, TrackingSourceChannel } from "@/types";

const ALLOWED_CHANNELS = new Set<TrackingSourceChannel>([
  "linkedin",
  "resume",
  "github",
  "email",
  "twitter",
  "other",
  "direct",
]);

export async function POST(request: Request) {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const rawChannel = typeof body?.channel === "string" ? body.channel.toLowerCase() : "other";
  const channel: TrackingSourceChannel = ALLOWED_CHANNELS.has(
    rawChannel as TrackingSourceChannel
  )
    ? (rawChannel as TrackingSourceChannel)
    : "other";

  const label =
    typeof body?.label === "string" && body.label.trim()
      ? body.label.trim().slice(0, 80)
      : channel.toUpperCase();
  const campaign =
    typeof body?.campaign === "string" ? body.campaign.trim().slice(0, 80) : "";
  const section =
    typeof body?.section === "string" ? body.section.trim().slice(0, 40) : "";
  const url = typeof body?.url === "string" ? body.url.trim().slice(0, 500) : "";

  if (!url || (!url.startsWith("https://") && !url.startsWith("http://"))) {
    return NextResponse.json({ error: "Valid URL is required." }, { status: 400 });
  }

  const record: TrackedLinkRecord = {
    id: `lnk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    label,
    channel,
    campaign,
    section,
    url,
    createdAt: Date.now(),
  };

  const trackedLinks = await addTrackedLink(record);
  return NextResponse.json({ record, trackedLinks });
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Link id is required." }, { status: 400 });
  }

  const trackedLinks = await deleteTrackedLink(id);
  return NextResponse.json({ trackedLinks });
}
