export interface ProjectLink {
  label: string;
  url: string;
}

export interface FeaturedProject {
  id: string;
  callsign: string;
  title: string;
  category: string;
  sector: string;
  tagline: string;
  summary: string;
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
  techStack: string[];
  features?: string[];
  patentId?: string;
  links: {
    demo?: string;
    github?: string;
  };
  specialType?: "f1-telemetry" | "patent" | "standard";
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

export type TelemetryEventType = "page_view" | "resume_view" | "cert_view" | "contact";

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
  label: string;
  channel: TrackingSourceChannel;
  campaign: string;
  section: string;
  url: string;
  createdAt: number;
}
