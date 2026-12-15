"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { getAuthenticatedAdminUser } from "@/lib/admin-auth";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { seedPortfolioDatabase } from "@/lib/supabase/seed-portfolio";

function extractErr(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message;
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message: unknown }).message === "string"
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}

async function requireAdmin() {
  const admin = await getAuthenticatedAdminUser();
  if (!admin) throw new Error("Unauthorized");
  if (!isSupabaseAdminConfigured()) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  }
  return admin;
}

async function logAudit(
  adminId: string,
  action: string,
  entityType: string,
  summary: string,
  entityId?: string
) {
  if (adminId === "local-passphrase-admin") return;
  try {
    const supabase = createSupabaseAdminClient();
    await supabase.from("admin_audit_logs").insert({
      admin_uid: adminId,
      action,
      entity_type: entityType,
      entity_id: entityId || null,
      summary: summary.slice(0, 300),
    });
  } catch {
    // non-blocking
  }
}

function invalidatePortfolioCache() {
  revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/projects/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export async function runSeedPortfolioAction(): Promise<{
  ok: boolean;
  summary?: Record<string, number>;
  error?: string;
}> {
  try {
    const admin = await requireAdmin();
    const summary = await seedPortfolioDatabase();
    await logAudit(
      admin.id,
      "seed_database",
      "portfolio",
      `Idempotent seed completed: ${JSON.stringify(summary)}`
    );
    invalidatePortfolioCache();
    return { ok: true, summary };
  } catch (err) {
    return { ok: false, error: extractErr(err, "Database seed failed.") };
  }
}

export async function getAdminCmsSnapshotAction() {
  try {
    await requireAdmin();
    const supabase = createSupabaseAdminClient();
    const [
      settingsRes,
      projectsRes,
      skillsRes,
      expRes,
      credRes,
      resumesRes,
      mediaRes,
      messagesRes,
    ] = await Promise.all([
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("projects").select("*").order("display_order", { ascending: true }),
      supabase.from("skill_categories").select("*").order("display_order", { ascending: true }),
      supabase.from("experience").select("*").order("display_order", { ascending: true }),
      supabase.from("credentials").select("*").order("display_order", { ascending: true }),
      supabase.from("resume_versions").select("*").order("created_at", { ascending: false }),
      supabase.from("media_assets").select("*").order("created_at", { ascending: false }),
      supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
    ]);

    const mediaWithUrls = (mediaRes.data || []).map((item) => {
      const { data } = supabase.storage
        .from(item.bucket || "portfolio-media")
        .getPublicUrl(item.storage_path);
      return { ...item, public_url: data.publicUrl };
    });

    return {
      ok: true as const,
      settings: settingsRes.data || null,
      projects: projectsRes.data || [],
      skills: skillsRes.data || [],
      experience: expRes.data || [],
      credentials: credRes.data || [],
      resumes: resumesRes.data || [],
      media: mediaWithUrls,
      messages: messagesRes.data || [],
    };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to load CMS data.") };
  }
}

const siteSettingsSchema = z.object({
  site_name: z.string().trim().min(1).max(120),
  site_title: z.string().trim().min(1).max(200),
  site_description: z.string().trim().min(1).max(400),
  location: z.string().trim().min(1).max(120),
  availability_status: z.string().trim().min(1).max(60),
  education_institute: z.string().trim().min(1).max(200),
  degree: z.string().trim().min(1).max(200),
  academic_year: z.string().trim().min(1).max(60),
  class_of: z.string().trim().min(1).max(60),
  email: z.string().trim().email().max(200),
  github_url: z.string().trim().url().max(300),
  linkedin_url: z.string().trim().url().max(300),
  repo_url: z.string().trim().url().max(300),
  hero_headline: z.string().trim().min(1).max(120),
  hero_subtitle: z.string().trim().min(1).max(200),
  hero_bio: z.string().trim().min(1).max(1000),
  hero_cta_label: z.string().trim().min(1).max(60),
  hero_cta_href: z.string().trim().min(1).max(120),
  about_statement: z.string().trim().min(1).max(200),
  stats: z.object({
    projectsCount: z.string().trim().min(1).max(30),
    patentsCount: z.string().trim().min(1).max(30),
    internshipsCount: z.string().trim().min(1).max(30),
    hackathonFinalist: z.string().trim().min(1).max(40),
  }),
});

export async function saveSiteSettingsAction(input: z.infer<typeof siteSettingsSchema>) {
  try {
    const admin = await requireAdmin();
    const parsed = siteSettingsSchema.parse(input);
    const supabase = createSupabaseAdminClient();

    const { error } = await supabase.from("site_settings").upsert(
      {
        id: 1,
        site_name: parsed.site_name,
        site_title: parsed.site_title,
        site_description: parsed.site_description,
        location: parsed.location,
        availability_status: parsed.availability_status,
        education_institute: parsed.education_institute,
        degree: parsed.degree,
        academic_year: parsed.academic_year,
        class_of: parsed.class_of,
        email: parsed.email,
        github_url: parsed.github_url,
        linkedin_url: parsed.linkedin_url,
        repo_url: parsed.repo_url,
        hero_config: {
          headline: parsed.hero_headline,
          subtitle: parsed.hero_subtitle,
          bio: parsed.hero_bio,
          primaryCtaLabel: parsed.hero_cta_label,
          primaryCtaHref: parsed.hero_cta_href,
        },
        about_config: {
          statement: parsed.about_statement,
        },
        stats: parsed.stats,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) throw error;
    await logAudit(admin.id, "update", "site_settings", "Updated site settings & hero content", "1");
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to save site settings.") };
  }
}

const architectureNodeSchema = z.object({
  id: z.string().trim().min(1).max(40).regex(/^[a-zA-Z0-9_-]+$/),
  label: z.string().trim().min(1).max(60),
  layer: z.enum(["client", "api", "ai", "data", "infra", "external"]),
  summary: z.string().trim().min(1).max(300),
  tech: z.string().trim().max(60).optional(),
});

const architectureEdgeSchema = z.object({
  from: z.string().trim().min(1).max(40),
  to: z.string().trim().min(1).max(40),
  label: z.string().trim().max(60).optional(),
});

const projectSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(120),
  tagline: z.string().trim().min(1).max(300),
  summary: z.string().trim().min(1).max(2000),
  problem_statement: z.string().trim().max(2000).optional().default(""),
  solution_summary: z.string().trim().max(2000).optional().default(""),
  contribution: z.string().trim().max(2000).optional().default(""),
  architecture_diagram: z
    .object({
      nodes: z.array(architectureNodeSchema).max(20),
      edges: z.array(architectureEdgeSchema).max(40),
    })
    .optional(),
  screenshots: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(400),
        caption: z.string().trim().max(200).optional(),
      })
    )
    .max(12)
    .optional()
    .default([]),
  tech_stack: z.array(z.string().trim().min(1).max(60)).max(30),
  features: z.array(z.string().trim().min(1).max(300)).max(20),
  metrics: z.array(z.object({ label: z.string().trim().max(60), value: z.string().trim().max(80) })).max(6),
  github_url: z.string().trim().max(300).optional().default(""),
  demo_url: z.string().trim().max(300).optional().default(""),
  patent_id: z.string().trim().max(80).optional().default(""),
  achievement: z.string().trim().max(200).optional().default(""),
  special_type: z.enum(["standard", "patent", "f1-telemetry"]).default("standard"),
  project_status: z.enum(["prototype", "in_development", "deployed"]).default("deployed"),
  is_featured: z.boolean().default(false),
  display_order: z.number().int().min(0).max(9999).default(0),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export async function saveProjectAction(input: z.infer<typeof projectSchema>) {
  try {
    const admin = await requireAdmin();
    const parsed = projectSchema.parse(input);
    const supabase = createSupabaseAdminClient();

    const links: { github?: string; demo?: string } = {};
    if (parsed.github_url) links.github = parsed.github_url;
    if (parsed.demo_url) links.demo = parsed.demo_url;

    const payload = {
      slug: parsed.slug,
      title: parsed.title,
      category: parsed.category,
      tagline: parsed.tagline,
      summary: parsed.summary,
      problem_statement: parsed.problem_statement || null,
      solution_summary: parsed.solution_summary || null,
      contribution: parsed.contribution || null,
      architecture_diagram: parsed.architecture_diagram ?? { nodes: [], edges: [] },
      screenshots: parsed.screenshots ?? [],
      tech_stack: parsed.tech_stack,
      features: parsed.features,
      metrics: parsed.metrics,
      links,
      patent_id: parsed.patent_id || null,
      achievement: parsed.achievement || null,
      special_type: parsed.special_type,
      project_status: parsed.project_status,
      is_featured: parsed.is_featured,
      display_order: parsed.display_order,
      status: parsed.status,
      updated_at: new Date().toISOString(),
    };

    if (parsed.id) {
      const { error } = await supabase.from("projects").update(payload).eq("id", parsed.id);
      if (error) throw error;
      await logAudit(admin.id, "update", "project", `Updated project: ${parsed.title}`, parsed.id);
    } else {
      const { error } = await supabase.from("projects").insert(payload);
      if (error) throw error;
      await logAudit(admin.id, "create", "project", `Created project: ${parsed.title}`, parsed.slug);
    }

    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to save project.") };
  }
}

export async function deleteProjectAction(id: string) {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("projects").delete().eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "delete", "project", `Deleted project ${parsedId}`, parsedId);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to delete project.") };
  }
}

export async function swapProjectOrderAction(idA: string, orderA: number, idB: string, orderB: number) {
  try {
    const admin = await requireAdmin();
    const supabase = createSupabaseAdminClient();
    await Promise.all([
      supabase.from("projects").update({ display_order: orderB }).eq("id", idA),
      supabase.from("projects").update({ display_order: orderA }).eq("id", idB),
    ]);
    await logAudit(admin.id, "reorder", "project", `Reordered projects ${idA} and ${idB}`);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to reorder projects.") };
  }
}

const skillSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  cluster: z.string().trim().min(1).max(100),
  subsystem: z.string().trim().min(1).max(100),
  items: z.array(z.string().trim().min(1).max(60)).max(40),
  display_order: z.number().int().min(0).max(9999).default(0),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export async function saveSkillCategoryAction(input: z.infer<typeof skillSchema>) {
  try {
    const admin = await requireAdmin();
    const parsed = skillSchema.parse(input);
    const supabase = createSupabaseAdminClient();
    const payload = {
      slug: parsed.slug,
      cluster: parsed.cluster,
      subsystem: parsed.subsystem,
      items: parsed.items,
      display_order: parsed.display_order,
      status: parsed.status,
      updated_at: new Date().toISOString(),
    };

    if (parsed.id) {
      const { error } = await supabase.from("skill_categories").update(payload).eq("id", parsed.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("skill_categories").insert(payload);
      if (error) throw error;
    }

    await logAudit(admin.id, "upsert", "skill_category", `Saved skill category: ${parsed.cluster}`);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to save skill category.") };
  }
}

export async function deleteSkillCategoryAction(id: string) {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("skill_categories").delete().eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "delete", "skill_category", `Deleted skill category ${parsedId}`, parsedId);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to delete skill category.") };
  }
}

const experienceSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  section_group: z.enum(["internship", "leadership", "achievement"]),
  role: z.string().trim().min(1).max(120),
  organization: z.string().trim().min(1).max(160),
  period: z.string().trim().min(1).max(80),
  entry_type: z.string().trim().min(1).max(80),
  location: z.string().trim().min(1).max(100),
  summary: z.string().trim().min(1).max(600),
  bullets: z.array(z.string().trim().min(1).max(400)).max(15),
  tags: z.array(z.string().trim().min(1).max(60)).max(15),
  display_order: z.number().int().min(0).max(9999).default(0),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export async function saveExperienceAction(input: z.infer<typeof experienceSchema>) {
  try {
    const admin = await requireAdmin();
    const parsed = experienceSchema.parse(input);
    const supabase = createSupabaseAdminClient();
    const payload = {
      slug: parsed.slug,
      section_group: parsed.section_group,
      role: parsed.role,
      organization: parsed.organization,
      period: parsed.period,
      entry_type: parsed.entry_type,
      location: parsed.location,
      summary: parsed.summary,
      bullets: parsed.bullets,
      tags: parsed.tags,
      display_order: parsed.display_order,
      status: parsed.status,
      updated_at: new Date().toISOString(),
    };

    if (parsed.id) {
      const { error } = await supabase.from("experience").update(payload).eq("id", parsed.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("experience").insert(payload);
      if (error) throw error;
    }

    await logAudit(admin.id, "upsert", "experience", `Saved experience: ${parsed.role} @ ${parsed.organization}`);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to save experience entry.") };
  }
}

export async function deleteExperienceAction(id: string) {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("experience").delete().eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "delete", "experience", `Deleted experience ${parsedId}`, parsedId);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to delete experience entry.") };
  }
}

const credentialSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  kind: z.enum(["patent", "certification"]),
  title: z.string().trim().min(1).max(240),
  issuer: z.string().trim().min(1).max(160),
  issue_date: z.string().trim().min(1).max(80),
  credential_id: z.string().trim().max(120).optional().default(""),
  verify_url: z.string().trim().max(300).optional().default(""),
  topics: z.array(z.string().trim().min(1).max(160)).max(20),
  display_order: z.number().int().min(0).max(9999).default(0),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export async function saveCredentialAction(input: z.infer<typeof credentialSchema>) {
  try {
    const admin = await requireAdmin();
    const parsed = credentialSchema.parse(input);
    const supabase = createSupabaseAdminClient();
    const payload = {
      slug: parsed.slug,
      kind: parsed.kind,
      title: parsed.title,
      issuer: parsed.issuer,
      issue_date: parsed.issue_date,
      credential_id: parsed.credential_id || null,
      verify_url: parsed.verify_url || null,
      topics: parsed.topics,
      display_order: parsed.display_order,
      status: parsed.status,
      updated_at: new Date().toISOString(),
    };

    if (parsed.id) {
      const { error } = await supabase.from("credentials").update(payload).eq("id", parsed.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("credentials").insert(payload);
      if (error) throw error;
    }

    await logAudit(admin.id, "upsert", "credential", `Saved credential: ${parsed.title}`);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to save credential.") };
  }
}

export async function deleteCredentialAction(id: string) {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("credentials").delete().eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "delete", "credential", `Deleted credential ${parsedId}`, parsedId);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to delete credential.") };
  }
}

export async function setActiveResumeAction(id: string) {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();

    await supabase.from("resume_versions").update({ is_active: false }).neq("id", parsedId);
    const { error } = await supabase
      .from("resume_versions")
      .update({ is_active: true })
      .eq("id", parsedId);
    if (error) throw error;

    await logAudit(admin.id, "activate_resume", "resume", `Activated resume version ${parsedId}`, parsedId);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to activate resume.") };
  }
}

export async function deleteResumeAction(id: string, storagePath: string) {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    await supabase.storage.from("resumes").remove([storagePath]);
    const { error } = await supabase.from("resume_versions").delete().eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "delete", "resume", `Deleted resume ${parsedId}`, parsedId);
    invalidatePortfolioCache();
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to delete resume.") };
  }
}

export async function deleteMediaAssetAction(id: string, storagePath: string, bucket = "portfolio-media") {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    await supabase.storage.from(bucket).remove([storagePath]);
    const { error } = await supabase.from("media_assets").delete().eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "delete", "media", `Deleted media asset ${storagePath}`, parsedId);
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to delete media asset.") };
  }
}

export async function updateMessageStatusAction(id: string, status: "unread" | "read" | "archived") {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase
      .from("contact_messages")
      .update({ status })
      .eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "update", "contact_message", `Marked message ${parsedId} as ${status}`, parsedId);
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to update message status.") };
  }
}

export async function deleteMessageAction(id: string) {
  try {
    const admin = await requireAdmin();
    const parsedId = z.string().uuid().parse(id);
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("contact_messages").delete().eq("id", parsedId);
    if (error) throw error;
    await logAudit(admin.id, "delete", "contact_message", `Deleted message ${parsedId}`, parsedId);
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Failed to delete message.") };
  }
}

export async function exportPortfolioBackupAction() {
  try {
    await requireAdmin();
    const supabase = createSupabaseAdminClient();
    const [settingsRes, projectsRes, skillsRes, expRes, credRes, linksRes] =
      await Promise.all([
        supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("projects").select("*").order("display_order", { ascending: true }),
        supabase.from("skill_categories").select("*").order("display_order", { ascending: true }),
        supabase.from("experience").select("*").order("display_order", { ascending: true }),
        supabase.from("credentials").select("*").order("display_order", { ascending: true }),
        supabase.from("tracking_links").select("*").order("created_at", { ascending: false }),
      ]);

    return {
      ok: true as const,
      backup: {
        exportedAt: new Date().toISOString(),
        site_settings: settingsRes.data || null,
        projects: projectsRes.data || [],
        skill_categories: skillsRes.data || [],
        experience: expRes.data || [],
        credentials: credRes.data || [],
        tracking_links: linksRes.data || [],
      },
    };
  } catch (err) {
    return { ok: false as const, error: extractErr(err, "Backup export failed.") };
  }
}
