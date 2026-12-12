import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const download = searchParams.get("download") === "1";
  const disposition = download
    ? 'attachment; filename="Sparsh_Goswami_Resume.pdf"'
    : 'inline; filename="Sparsh_Goswami_Resume.pdf"';

  // 1. Check active resume uploaded to Supabase private `resumes` bucket
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      const { data: activeResume } = await supabase
        .from("resume_versions")
        .select("storage_path")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (activeResume?.storage_path) {
        const { data: fileBlob, error: dlErr } = await supabase.storage
          .from("resumes")
          .download(activeResume.storage_path);

        if (!dlErr && fileBlob) {
          const arrayBuffer = await fileBlob.arrayBuffer();
          return new NextResponse(arrayBuffer, {
            status: 200,
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": disposition,
              "Cache-Control": "public, max-age=300",
            },
          });
        }
      }
    } catch {
      // fall back to static public/resume.pdf
    }
  }

  // 2. Fallback to bundled public/resume.pdf
  try {
    const filePath = path.join(process.cwd(), "public", "resume.pdf");
    const pdfBuffer = await fs.readFile(filePath);
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": disposition,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }
}
