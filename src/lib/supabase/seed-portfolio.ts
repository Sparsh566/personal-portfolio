import { siteConfig } from "@/data/site";
import { featuredProjects, garageProjects } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import {
  achievementsData,
  internshipsData,
  leadershipData,
} from "@/data/experience";
import { certificationCatalog, patentCatalog } from "@/data/certifications";
import { PROJECT_CASE_STUDY_DEFAULTS } from "@/data/project-case-studies";
import { createSupabaseAdminClient } from "./admin";
import { getSupabaseEnv } from "./config";

export async function seedPortfolioDatabase() {
  const supabase = createSupabaseAdminClient();
  const { adminUid } = getSupabaseEnv();
  const summary: Record<string, number> = {};

  if (adminUid) {
    await supabase
      .from("admin_profiles")
      .upsert(
        { id: adminUid, display_name: siteConfig.name },
        { onConflict: "id", ignoreDuplicates: true }
      );
  }

  // 1. Site Settings (idempotent: ignoreDuplicates preserves later CMS edits)
  const { error: settingsErr } = await supabase.from("site_settings").upsert(
    {
      id: 1,
      site_name: siteConfig.name,
      site_title: siteConfig.title,
      site_description: siteConfig.description,
      location: siteConfig.location,
      availability_status: siteConfig.currentMode,
      education_institute: siteConfig.educationInstitute,
      degree: siteConfig.degree,
      academic_year: siteConfig.academicYear,
      class_of: siteConfig.classOf,
      email: siteConfig.email,
      github_url: siteConfig.github,
      linkedin_url: siteConfig.linkedin,
      repo_url: siteConfig.repo,
      hero_config: {
        headline: siteConfig.callsign,
        subtitle: "AI // SOFTWARE // SYSTEMS ENGINEERING",
        bio: "3rd Year Computer Science student building intelligent software, AI-powered systems, and experimental technology. Working across full stack web development, applied machine learning, hardware telemetry, and distributed architectures.",
        primaryCtaLabel: "EXPLORE PROJECTS",
        primaryCtaHref: "#featured",
      },
      about_config: {
        statement: "Building systems, not just projects.",
      },
      stats: siteConfig.stats,
      nav_items: siteConfig.navItems,
    },
    { onConflict: "id", ignoreDuplicates: true }
  );
  if (settingsErr) throw settingsErr;
  summary.site_settings = 1;

  // 2. Projects (Featured + Secondary)
  const projectRows = [
    ...featuredProjects.map((p, idx) => ({
      slug: p.id,
      title: p.title,
      category: p.category,
      tagline: p.tagline,
      summary: p.summary,
      problem_statement: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.problemStatement || null,
      solution_summary: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.solutionSummary || null,
      contribution: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.contribution || null,
      architecture_diagram: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.architectureDiagram || {
        nodes: [],
        edges: [],
      },
      tech_stack: p.techStack,
      features: p.features,
      metrics: p.metrics,
      links: p.links,
      achievement: p.achievement || null,
      special_type: "standard",
      project_status: "deployed",
      is_featured: true,
      display_order: idx,
      status: "published",
    })),
    ...garageProjects.map((p, idx) => ({
      slug: p.id,
      title: p.title,
      category: p.category,
      tagline: p.tagline,
      summary: p.summary,
      problem_statement: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.problemStatement || null,
      solution_summary: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.solutionSummary || null,
      contribution: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.contribution || null,
      architecture_diagram: PROJECT_CASE_STUDY_DEFAULTS[p.id]?.architectureDiagram || {
        nodes: [],
        edges: [],
      },
      tech_stack: p.techStack,
      features: p.features || [],
      metrics: [],
      links: p.links,
      patent_id: p.patentId || null,
      special_type: p.specialType || "standard",
      project_status: "deployed",
      is_featured: false,
      display_order: featuredProjects.length + idx,
      status: "published",
    })),
  ];

  const { error: projErr } = await supabase
    .from("projects")
    .upsert(projectRows, { onConflict: "slug", ignoreDuplicates: true });
  if (projErr) throw projErr;
  summary.projects = projectRows.length;

  // 3. Skill Categories
  const skillRows = skillCategories.map((cat, idx) => ({
    slug: cat.cluster.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    cluster: cat.cluster,
    subsystem: cat.subsystem,
    items: cat.items,
    display_order: idx,
    status: "published",
  }));
  const { error: skillErr } = await supabase
    .from("skill_categories")
    .upsert(skillRows, { onConflict: "slug", ignoreDuplicates: true });
  if (skillErr) throw skillErr;
  summary.skill_categories = skillRows.length;

  // 4. Experience
  const expRows = [
    ...internshipsData.map((item, idx) => ({
      slug: item.id,
      section_group: "internship",
      role: item.role,
      organization: item.organization,
      period: item.period,
      entry_type: item.type,
      location: item.location,
      summary: item.summary,
      bullets: item.bullets,
      tags: item.tags,
      display_order: idx,
      status: "published",
    })),
    ...leadershipData.map((item, idx) => ({
      slug: item.id,
      section_group: "leadership",
      role: item.role,
      organization: item.organization,
      period: item.period,
      entry_type: item.type,
      location: item.location,
      summary: item.summary,
      bullets: item.bullets,
      tags: item.tags,
      display_order: 100 + idx,
      status: "published",
    })),
    ...achievementsData.map((item, idx) => ({
      slug: item.id,
      section_group: "achievement",
      role: item.role,
      organization: item.organization,
      period: item.period,
      entry_type: item.type,
      location: item.location,
      summary: item.summary,
      bullets: item.bullets,
      tags: item.tags,
      display_order: 200 + idx,
      status: "published",
    })),
  ];
  const { error: expErr } = await supabase
    .from("experience")
    .upsert(expRows, { onConflict: "slug", ignoreDuplicates: true });
  if (expErr) throw expErr;
  summary.experience = expRows.length;

  // 5. Credentials (Patents + Certifications)
  const credRows = [
    ...patentCatalog.map((p, idx) => ({
      slug: p.id,
      kind: "patent",
      title: p.title,
      issuer: p.journal,
      issue_date: p.publicationDate,
      credential_id: p.appNo,
      verify_url: null,
      topics: p.inventors,
      metadata: {
        filingDate: p.filingDate,
        applicant: p.applicant,
        abstract: p.abstract,
        status: p.status,
      },
      display_order: idx,
      status: "published",
    })),
    ...certificationCatalog.map((c, idx) => ({
      slug: c.id,
      kind: "certification",
      title: c.title,
      issuer: c.issuer,
      issue_date: c.issueDate,
      credential_id: c.credentialId || null,
      verify_url: c.verifyUrl || null,
      topics: c.topics,
      metadata: {
        type: c.type || null,
        hours: c.hours || null,
        instructor: c.instructor || null,
        institution: c.institution || null,
        issuedOnDetailed: c.issuedOnDetailed || null,
        signatory: c.signatory || null,
      },
      display_order: 100 + idx,
      status: "published",
    })),
  ];
  const { error: credErr } = await supabase
    .from("credentials")
    .upsert(credRows, { onConflict: "slug", ignoreDuplicates: true });
  if (credErr) throw credErr;
  summary.credentials = credRows.length;

  return summary;
}
