import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAuthenticatedAdminUser } from "@/lib/admin-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function isValidPdfBytes(bytes: Uint8Array): boolean {
  // %PDF-
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

function detectImageMime(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  // GIF87a / GIF89a
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return "image/gif";
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "asset";
}

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is missing." },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const kind = String(formData.get("kind") || "media");
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const supabase = createSupabaseAdminClient();

    if (kind === "resume") {
      if (bytes.length > MAX_PDF_BYTES) {
        return NextResponse.json({ error: "PDF exceeds 10 MB limit." }, { status: 400 });
      }
      if (!isValidPdfBytes(bytes)) {
        return NextResponse.json(
          { error: "Invalid file signature. Only authentic PDF files are allowed." },
          { status: 400 }
        );
      }

      const label =
        String(formData.get("label") || "").trim().slice(0, 120) ||
        `Resume (${new Date().toISOString().slice(0, 10)})`;
      const variant =
        String(formData.get("variant") || "general").trim().slice(0, 40) || "general";
      const makeActive = String(formData.get("makeActive") || "true") === "true";

      const safeName = sanitizeFilename(file.name.replace(/\.pdf$/i, ""));
      const storagePath = `${Date.now()}-${safeName}.pdf`;

      const { error: uploadErr } = await supabase.storage
        .from("resumes")
        .upload(storagePath, bytes, {
          contentType: "application/pdf",
          upsert: false,
        });
      if (uploadErr) throw uploadErr;

      if (makeActive) {
        await supabase.from("resume_versions").update({ is_active: false }).neq("id", "00000000-0000-0000-0000-000000000000");
      }

      const { data: row, error: dbErr } = await supabase
        .from("resume_versions")
        .insert({
          label,
          variant,
          storage_path: storagePath,
          file_size_bytes: bytes.length,
          is_active: makeActive,
        })
        .select("*")
        .single();

      if (dbErr) throw dbErr;

      revalidateTag("portfolio", { expire: 0 });
      revalidatePath("/");
      return NextResponse.json({ ok: true, resume: row });
    }

    // Media image upload (no SVG allowed for security)
    if (bytes.length > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image exceeds 5 MB limit." }, { status: 400 });
    }
    const detectedMime = detectImageMime(bytes);
    if (!detectedMime) {
      return NextResponse.json(
        { error: "Unsupported or invalid image. Allowed: JPEG, PNG, WEBP, GIF." },
        { status: 400 }
      );
    }

    const category = String(formData.get("category") || "general").trim().slice(0, 40);
    const altText = String(formData.get("altText") || "").trim().slice(0, 200);
    const ext = detectedMime.split("/")[1].replace("jpeg", "jpg");
    const safeBase = sanitizeFilename(file.name.replace(/\.[^.]+$/, ""));
    const storagePath = `${category}/${Date.now()}-${safeBase}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from("portfolio-media")
      .upload(storagePath, bytes, {
        contentType: detectedMime,
        upsert: false,
      });
    if (uploadErr) throw uploadErr;

    const { data: row, error: dbErr } = await supabase
      .from("media_assets")
      .insert({
        filename: file.name.slice(0, 120),
        bucket: "portfolio-media",
        storage_path: storagePath,
        category,
        alt_text: altText,
        mime_type: detectedMime,
        size_bytes: bytes.length,
      })
      .select("*")
      .single();

    if (dbErr) throw dbErr;

    const { data: urlData } = supabase.storage
      .from("portfolio-media")
      .getPublicUrl(storagePath);

    return NextResponse.json({
      ok: true,
      asset: { ...row, public_url: urlData.publicUrl },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
