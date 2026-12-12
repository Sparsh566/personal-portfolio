import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { siteConfig } from "@/data/site";
import { featuredProjects as staticFeatured, garageProjects as staticGarage } from "@/data/projects";
import { skillCategories as staticSkills } from "@/data/skills";
import {
  achievementsData as staticAchievements,
  internshipsData as staticInternships,
  leadershipData as staticLeadership,
} from "@/data/experience";
import {
  certificationCatalog as staticCerts,
  patentCatalog as staticPatents,
} from "@/data/certifications";
import { externalLinks } from "@/data/links";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  CertificationItem,
  ExperienceItem,
  FeaturedProject,
  GarageProject,
  PatentItem,
  PublicPortfolioData,
  SiteSettingsData,
  SkillCategory,
} from "@/types";

export function getStaticFallbackPortfolio(): PublicPortfolioData {
  return {
    settings: {
      siteName: siteConfig.name,
      siteTitle: siteConfig.title,
      siteDescription: siteConfig.description,
      location: siteConfig.location,
      availabilityStatus: siteConfig.currentMode,
      educationInstitute: siteConfig.educationInstitute,
      degree: siteConfig.degree,
      academicYear: siteConfig.academicYear,
      classOf: siteConfig.classOf,
      email: siteConfig.email,
      githubUrl: siteConfig.github,
      linkedinUrl: siteConfig.linkedin,
      repoUrl: siteConfig.repo,
      heroHeadline: siteConfig.callsign,
      heroSubtitle: "AI // SOFTWARE // SYSTEMS ENGINEERING",
      heroBio:
        "3rd Year Computer Science student building intelligent software, AI-powered systems, and experimental technology. Working across full stack web development, applied machine learning, hardware telemetry, and distributed architectures.",
      heroCtaLabel: "EXPLORE PROJECTS",
      heroCtaHref: "#featured",
      aboutStatement: "Building systems, not just projects.",
      stats: siteConfig.stats,
      navItems: siteConfig.navItems,
    },
    featuredProjects: staticFeatured,
    otherProjects: staticGarage,
    skillCategories: staticSkills,
    internships: staticInternships,
    leadership: staticLeadership,
    achievements: staticAchievements,
    patents: staticPatents,
    certifications: staticCerts,
    resumeUrl: externalLinks.resume,
    source: "static-fallback",
  };
}

export async function getPublicPortfolioData(): Promise<PublicPortfolioData> {
  "use cache";
  cacheTag("portfolio");
  cacheLife("minutes");

  const fallback = getStaticFallbackPortfolio();
  if (!isSupabaseConfigured()) {
    return fallback;
  }

  try {
    const { url, anonKey } = getSupabaseEnv();
    const supabase = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, { ...init, signal: AbortSignal.timeout(3500) }),
      },
    });

    const [settingsRes, projectsRes, skillsRes, expRes, credRes] = await Promise.all([
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      supabase
        .from("projects")
        .select("*")
        .eq("status", "published")
        .order("display_order", { ascending: true }),
      supabase
        .from("skill_categories")
        .select("*")
        .eq("status", "published")
        .order("display_order", { ascending: true }),
      supabase
        .from("experience")
        .select("*")
        .eq("status", "published")
        .order("display_order", { ascending: true }),
      supabase
        .from("credentials")
        .select("*")
        .eq("status", "published")
        .order("display_order", { ascending: true }),
    ]);

    if (
      settingsRes.error ||
      projectsRes.error ||
      skillsRes.error ||
      expRes.error ||
      credRes.error
    ) {
      return fallback;
    }

    const sRow = settingsRes.data;
    const settings: SiteSettingsData = sRow
      ? {
          siteName: sRow.site_name || fallback.settings.siteName,
          siteTitle: sRow.site_title || fallback.settings.siteTitle,
          siteDescription: sRow.site_description || fallback.settings.siteDescription,
          location: sRow.location || fallback.settings.location,
          availabilityStatus:
            sRow.availability_status || fallback.settings.availabilityStatus,
          educationInstitute:
            sRow.education_institute || fallback.settings.educationInstitute,
          degree: sRow.degree || fallback.settings.degree,
          academicYear: sRow.academic_year || fallback.settings.academicYear,
          classOf: sRow.class_of || fallback.settings.classOf,
          email: sRow.email || fallback.settings.email,
          githubUrl: sRow.github_url || fallback.settings.githubUrl,
          linkedinUrl: sRow.linkedin_url || fallback.settings.linkedinUrl,
          repoUrl: sRow.repo_url || fallback.settings.repoUrl,
          heroHeadline:
            sRow.hero_config?.headline || fallback.settings.heroHeadline,
          heroSubtitle:
            sRow.hero_config?.subtitle || fallback.settings.heroSubtitle,
          heroBio: sRow.hero_config?.bio || fallback.settings.heroBio,
          heroCtaLabel:
            sRow.hero_config?.primaryCtaLabel || fallback.settings.heroCtaLabel,
          heroCtaHref:
            sRow.hero_config?.primaryCtaHref || fallback.settings.heroCtaHref,
          aboutStatement:
            sRow.about_config?.statement || fallback.settings.aboutStatement,
          stats:
            sRow.stats && typeof sRow.stats === "object"
              ? { ...fallback.settings.stats, ...sRow.stats }
              : fallback.settings.stats,
          navItems:
            Array.isArray(sRow.nav_items) && sRow.nav_items.length > 0
              ? sRow.nav_items
              : fallback.settings.navItems,
        }
      : fallback.settings;

    const projRows = projectsRes.data || [];
    const featuredProjects: FeaturedProject[] =
      projRows.length > 0
        ? projRows
            .filter((p) => p.is_featured)
            .map((p, idx) => ({
              id: p.slug,
              callsign: `PROJECT 0${idx + 1}`,
              title: p.title,
              category: p.category,
              sector: `PROJECT 0${idx + 1}`,
              tagline: p.tagline,
              summary: p.summary,
              techStack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
              features: Array.isArray(p.features) ? p.features : [],
              achievement: p.achievement || undefined,
              links:
                p.links && typeof p.links === "object" ? p.links : {},
              metrics: Array.isArray(p.metrics) ? p.metrics : [],
            }))
        : fallback.featuredProjects;

    const otherProjects: GarageProject[] =
      projRows.length > 0
        ? projRows
            .filter((p) => !p.is_featured)
            .map((p) => ({
              id: p.slug,
              title: p.title,
              category: p.category,
              tagline: p.tagline,
              summary: p.summary,
              techStack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
              features: Array.isArray(p.features) ? p.features : [],
              patentId: p.patent_id || undefined,
              links:
                p.links && typeof p.links === "object" ? p.links : {},
              specialType:
                p.special_type === "f1-telemetry" || p.special_type === "patent"
                  ? p.special_type
                  : "standard",
            }))
        : fallback.otherProjects;

    const skillRows = skillsRes.data || [];
    const skillCategories: SkillCategory[] =
      skillRows.length > 0
        ? skillRows.map((c) => ({
            cluster: c.cluster,
            subsystem: c.subsystem,
            items: Array.isArray(c.items) ? c.items : [],
          }))
        : fallback.skillCategories;

    const expRows = expRes.data || [];
    const mapExp = (row: (typeof expRows)[number]): ExperienceItem => ({
      id: row.slug,
      role: row.role,
      organization: row.organization,
      period: row.period,
      type: row.entry_type,
      location: row.location,
      summary: row.summary,
      bullets: Array.isArray(row.bullets) ? row.bullets : [],
      tags: Array.isArray(row.tags) ? row.tags : [],
    });

    const internships =
      expRows.length > 0
        ? expRows.filter((e) => e.section_group === "internship").map(mapExp)
        : fallback.internships;
    const leadership =
      expRows.length > 0
        ? expRows.filter((e) => e.section_group === "leadership").map(mapExp)
        : fallback.leadership;
    const achievements =
      expRows.length > 0
        ? expRows.filter((e) => e.section_group === "achievement").map(mapExp)
        : fallback.achievements;

    const credRows = credRes.data || [];
    const patents: PatentItem[] =
      credRows.length > 0
        ? credRows
            .filter((c) => c.kind === "patent")
            .map((c) => ({
              id: c.slug,
              appNo: c.credential_id || "",
              title: c.title,
              filingDate: String(c.metadata?.filingDate || ""),
              publicationDate: c.issue_date,
              journal: c.issuer,
              applicant: String(c.metadata?.applicant || ""),
              inventors: Array.isArray(c.topics) ? c.topics : [],
              abstract: String(c.metadata?.abstract || ""),
              status: String(c.metadata?.status || "PUBLISHED"),
            }))
        : fallback.patents;

    const certifications: CertificationItem[] =
      credRows.length > 0
        ? credRows
            .filter((c) => c.kind === "certification")
            .map((c) => ({
              id: c.slug,
              title: c.title,
              issuer: c.issuer,
              issueDate: c.issue_date,
              issuedOnDetailed: c.metadata?.issuedOnDetailed
                ? String(c.metadata.issuedOnDetailed)
                : undefined,
              credentialId: c.credential_id || undefined,
              verifyUrl: c.verify_url || undefined,
              hours: c.metadata?.hours ? String(c.metadata.hours) : undefined,
              instructor: c.metadata?.instructor
                ? String(c.metadata.instructor)
                : undefined,
              institution: c.metadata?.institution
                ? String(c.metadata.institution)
                : undefined,
              signatory:
                c.metadata?.signatory && typeof c.metadata.signatory === "object"
                  ? (c.metadata.signatory as CertificationItem["signatory"])
                  : undefined,
              topics: Array.isArray(c.topics) ? c.topics : [],
              type:
                c.metadata?.type === "udemy" ||
                c.metadata?.type === "infosys" ||
                c.metadata?.type === "redhat"
                  ? c.metadata.type
                  : undefined,
            }))
        : fallback.certifications;

    return {
      settings,
      featuredProjects,
      otherProjects,
      skillCategories,
      internships,
      leadership,
      achievements,
      patents,
      certifications,
      resumeUrl: externalLinks.resume,
      source: sRow ? "supabase" : "static-fallback",
    };
  } catch {
    return fallback;
  }
}
