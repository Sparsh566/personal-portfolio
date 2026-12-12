"use server";

import { revalidatePath } from "next/cache";
import { getAuthenticatedAdminUser } from "@/lib/admin-auth";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { seedPortfolioDatabase } from "@/lib/supabase/seed-portfolio";

export async function runSeedPortfolioAction(): Promise<{
  ok: boolean;
  summary?: Record<string, number>;
  error?: string;
}> {
  const admin = await getAuthenticatedAdminUser();
  if (!admin) {
    return { ok: false, error: "Unauthorized" };
  }

  if (!isSupabaseAdminConfigured()) {
    return {
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY is missing in environment variables.",
    };
  }

  try {
    const summary = await seedPortfolioDatabase();

    // Record audit entry when admin UID is a valid UUID (Supabase Auth user)
    if (admin.id !== "local-passphrase-admin") {
      const supabase = createSupabaseAdminClient();
      await supabase.from("admin_audit_logs").insert({
        admin_uid: admin.id,
        action: "seed_database",
        entity_type: "portfolio",
        summary: `Idempotent seed completed: ${JSON.stringify(summary)}`,
      });
    }

    revalidatePath("/");
    return { ok: true, summary };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database seed failed.";
    return { ok: false, error: message };
  }
}
