export interface ProjectLink {
  label: string;
  url: string;
}

export type ArchitectureLayer =
  | "client"
  | "api"
  | "ai"
  | "data"
  | "infra"
  | "external";

export interface ArchitectureNode {
  id: string;
  label: string;
  layer: ArchitectureLayer;
  summary: string;
  tech?: string;
}

export interface ArchitectureEdge {
  from: string;
  to: string;
  label?: string;
}

export interface ArchitectureDiagramData {
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
}

export interface ProjectScreenshot {
  url: string;
  caption?: string;
}

export interface FeaturedProject {
  id: string;
  callsign: string;
  title: string;
  category: string;
  sector: string;
  tagline: string;
  summary: string;
  problemStatement?: string;
  solutionSummary?: string;
  contribution?: string;
  architectureDiagram?: ArchitectureDiagramData;
  screenshots?: ProjectScreenshot[];
  projectStatus?: "prototype" | "in_development" | "deployed";
  techStack: string[];
  features: string[];
  achievement?: string;
  links: {
    demo?: string;
    github?: string;
  };
  metrics: {
    label: string;
    value: string;
  }[];
}

export interface GarageProject {
  id: string;
  title: string;
  category: string;
  tagline: string;
  summary: string;
  problemStatement?: string;
  solutionSummary?: string;
  contribution?: string;
  architectureDiagram?: ArchitectureDiagramData;
  screenshots?: ProjectScreenshot[];
  projectStatus?: "prototype" | "in_development" | "deployed";
  techStack: string[];
  features?: string[];
  patentId?: string;
  links: {
    demo?: string;
    github?: string;
  };
  specialType?: "f1-telemetry" | "patent" | "standard";
}

export interface ProjectCaseStudy {
  slug: string;
  title: string;
  category: string;
  tagline: string;
  summary: string;
  problemStatement?: string;
  solutionSummary?: string;
  contribution?: string;
  techStack: string[];
  features: string[];
  metrics: { label: string; value: string }[];
  architectureDiagram: ArchitectureDiagramData;
  screenshots: ProjectScreenshot[];
  links: { demo?: string; github?: string };
  patentId?: string;
  achievement?: string;
  specialType: "f1-telemetry" | "patent" | "standard";
  projectStatus: "prototype" | "in_development" | "deployed";
  isFeatured: boolean;
  updatedAt?: string;
}

export interface SkillCategory {
  cluster: string;
  subsystem: string;
  items: string[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  period: string;
  type: string;
  location: string;
  summary: string;
  bullets: string[];
  tags: string[];
}

export interface PatentItem {
  id: string;
  appNo: string;
  title: string;
  filingDate: string;
  publicationDate: string;
  journal: string;
  applicant: string;
  inventors: string[];
  abstract: string;
  status: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  issuedOnDetailed?: string;
  credentialId?: string;
  verifyUrl?: string;
  hours?: string;
  instructor?: string;
  institution?: string;
  signatory?: {
    name: string;
    title: string;
    organization: string;
  };
  topics: string[];
  type?: "udemy" | "infosys" | "redhat";
}

export type TelemetryEventType =
  | "page_view"
  | "resume_view"
  | "resume_download"
  | "project_view"
  | "cert_view"
  | "outbound_click"
  | "tracking_redirect"
  | "contact_submit"
  | "contact";

export type TrackingSourceChannel =
  | "linkedin"
  | "resume"
  | "github"
  | "email"
  | "twitter"
  | "other"
  | "direct";

export interface VisitorLogEntry {
  id: string;
  timestamp: number;
  formattedTime?: string;
  actionHeading?: string;
  location: string;
  city?: string;
  country?: string;
  org?: string;
  source: string;
  sourceChannel?: TrackingSourceChannel;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  event: TelemetryEventType;
  detail?: string;
  device: string;
  browser: string;
  os?: string;
  screen?: string;
  timezone?: string;
  pageUrl?: string;
  referrerUrl?: string;
  maskedIp: string;
  mapsLink?: string;
}

export interface TrackedLinkRecord {
  id: string;
  slug?: string;
  label: string;
  channel: TrackingSourceChannel;
  campaign: string;
  company?: string;
  medium?: string;
  section: string;
  destination?: string;
  shortUrl?: string;
  url: string;
  isActive?: boolean;
  expiresAt?: string | null;
  notes?: string;
  createdAt: number;
  clicks?: number;
  sessions?: number;
  resumeInteractions?: number;
  contacts?: number;
  firstSeen?: number | null;
  lastSeen?: number | null;
}

export type AnalyticsRange = "today" | "7d" | "30d" | "all";

export interface AnalyticsSummary {
  range: AnalyticsRange;
  pageViews: number;
  pageViewsDeltaPct: number | null;
  uniqueSessions: number;
  uniqueSessionsDeltaPct: number | null;
  redirectClicks: number;
  redirectClicksDeltaPct: number | null;
  resumeInteractions: number;
  resumeInteractionsDeltaPct: number | null;
  projectViews: number;
  contactSubmissions: number;
  funnel: {
    visits: number;
    projectViews: number;
    resumeInteractions: number;
    contacts: number;
  };
  topSources: { channel: string; count: number }[];
  topCountries: { country: string; count: number }[];
  topProjects: { name: string; count: number }[];
}

export interface SiteSettingsData {
  siteName: string;
  siteTitle: string;
  siteDescription: string;
  location: string;
  availabilityStatus: string;
  educationInstitute: string;
  degree: string;
  academicYear: string;
  classOf: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  repoUrl: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroBio: string;
  heroCtaLabel: string;
  heroCtaHref: string;
  aboutStatement: string;
  stats: {
    projectsCount: string;
    patentsCount: string;
    internshipsCount: string;
    hackathonFinalist: string;
  };
  navItems: { label: string; href: string; hint: string }[];
}

export interface PublicPortfolioData {
  settings: SiteSettingsData;
  featuredProjects: FeaturedProject[];
  otherProjects: GarageProject[];
  skillCategories: SkillCategory[];
  internships: ExperienceItem[];
  leadership: ExperienceItem[];
  achievements: ExperienceItem[];
  patents: PatentItem[];
  certifications: CertificationItem[];
  resumeUrl: string;
  source: "supabase" | "static-fallback";
}

export interface CmsProjectRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  tagline: string;
  summary: string;
  problem_statement?: string | null;
  solution_summary?: string | null;
  contribution?: string | null;
  tech_stack: string[];
  features: string[];
  metrics: { label: string; value: string }[];
  architecture_diagram?: ArchitectureDiagramData | null;
  screenshots?: ProjectScreenshot[] | null;
  links: { demo?: string; github?: string };
  patent_id: string | null;
  achievement: string | null;
  special_type: "f1-telemetry" | "patent" | "standard";
  project_status: "prototype" | "in_development" | "deployed";
  is_featured: boolean;
  display_order: number;
  status: "draft" | "published" | "archived";
  updated_at: string;
}

export interface CmsSkillRecord {
  id: string;
  slug: string;
  cluster: string;
  subsystem: string;
  items: string[];
  display_order: number;
  status: "draft" | "published" | "archived";
}

export interface CmsExperienceRecord {
  id: string;
  slug: string;
  section_group: "internship" | "leadership" | "achievement";
  role: string;
  organization: string;
  period: string;
  entry_type: string;
  location: string;
  summary: string;
  bullets: string[];
  tags: string[];
  display_order: number;
  status: "draft" | "published" | "archived";
}

export interface CmsCredentialRecord {
  id: string;
  slug: string;
  kind: "patent" | "certification";
  title: string;
  issuer: string;
  issue_date: string;
  credential_id: string | null;
  verify_url: string | null;
  topics: string[];
  metadata: Record<string, unknown>;
  display_order: number;
  status: "draft" | "published" | "archived";
}

export interface ResumeVersionRecord {
  id: string;
  label: string;
  variant: string;
  storage_path: string;
  file_size_bytes: number | null;
  is_active: boolean;
  created_at: string;
}

export interface MediaAssetRecord {
  id: string;
  filename: string;
  bucket: string;
  storage_path: string;
  category: string;
  alt_text: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  public_url?: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "unread" | "read" | "archived";
  created_at: string;
}
