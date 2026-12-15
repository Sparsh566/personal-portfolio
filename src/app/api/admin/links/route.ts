import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthenticatedAdmin } from "@/lib/admin-auth";
import {
  addTrackedLink,
  deleteTrackedLink,
  updateTrackedLink,
} from "@/lib/telemetry-store";
import { TrackingSourceChannel } from "@/types";

const createLinkSchema = z.object({
  slug: z.string().trim().max(64).optional().default(""),
  label: z.string().trim().min(1).max(80),
  channel: z.enum([
    "linkedin",
    "resume",
    "github",
    "email",
    "twitter",
    "other",
    "direct",
  ]),
  campaign: z.string().trim().max(80).optional().default(""),
  company: z.string().trim().max(80).optional().default(""),
  medium: z.string().trim().max(60).optional().default("referral"),
  destination: z.string().trim().max(200).optional().default("/"),
  notes: z.string().trim().max(300).optional().default(""),
  expiresAt: z.string().datetime().nullable().optional(),
});

const patchLinkSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().trim().min(1).max(80).optional(),
  destination: z.string().trim().max(200).optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  company: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => ({}));
  const parsed = createLinkSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid link payload." },
      { status: 400 }
    );
  }

  const result = await addTrackedLink({
    slug: parsed.data.slug,
    label: parsed.data.label,
    channel: parsed.data.channel as TrackingSourceChannel,
    campaign: parsed.data.campaign,
    company: parsed.data.company,
    medium: parsed.data.medium,
    destination: parsed.data.destination,
    notes: parsed.data.notes,
    expiresAt: parsed.data.expiresAt ?? null,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ trackedLinks: result.trackedLinks });
}

export async function PATCH(request: Request) {
  if (!(await isAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => ({}));
  const parsed = patchLinkSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  const result = await updateTrackedLink(parsed.data.id, {
    label: parsed.data.label,
    destination: parsed.data.destination,
    isActive: parsed.data.isActive,
    expiresAt: parsed.data.expiresAt,
    company: parsed.data.company,
    notes: parsed.data.notes,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ trackedLinks: result.trackedLinks });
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
