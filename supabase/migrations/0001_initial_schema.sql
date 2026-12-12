-- Nocturne Portfolio Lean Schema (11 Tables + Owner RLS)
-- Safe to rerun: uses IF NOT EXISTS and idempotent policy replacement.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Single-owner administrator registry
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT NOT NULL DEFAULT 'Sparsh Goswami',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed authorized owner UID (idempotent)
INSERT INTO public.admin_profiles (id, display_name)
SELECT id, 'Sparsh Goswami'
FROM auth.users
WHERE id = '868a8a14-0409-4f32-a32d-ca5042a5afaf'::uuid
ON CONFLICT (id) DO NOTHING;

-- Helper function for RLS checks
CREATE OR REPLACE FUNCTION public.is_portfolio_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE id = auth.uid()
  );
$$;

-- 2. Site Settings & Hero Configuration (Single Row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name TEXT NOT NULL,
  site_title TEXT NOT NULL,
  site_description TEXT NOT NULL,
  location TEXT NOT NULL,
  availability_status TEXT NOT NULL DEFAULT 'BUILDING',
  education_institute TEXT NOT NULL,
  degree TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  class_of TEXT NOT NULL,
  email TEXT NOT NULL,
  github_url TEXT NOT NULL,
  linkedin_url TEXT NOT NULL,
  repo_url TEXT NOT NULL,
  hero_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  about_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  nav_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Portfolio Projects (Featured + Secondary)
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  tagline TEXT NOT NULL,
  summary TEXT NOT NULL,
  problem_statement TEXT,
  solution_summary TEXT,
  contribution TEXT,
  tech_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  architecture_diagram JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}'::jsonb,
  screenshots JSONB NOT NULL DEFAULT '[]'::jsonb,
  links JSONB NOT NULL DEFAULT '{}'::jsonb,
  patent_id TEXT,
  achievement TEXT,
  special_type TEXT NOT NULL DEFAULT 'standard',
  project_status TEXT NOT NULL DEFAULT 'deployed' CHECK (project_status IN ('prototype', 'in_development', 'deployed')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_status_order ON public.projects (status, is_featured, display_order);

-- 4. Technical Skill Categories
CREATE TABLE IF NOT EXISTS public.skill_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  cluster TEXT NOT NULL,
  subsystem TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Experience, Leadership & Achievements
CREATE TABLE IF NOT EXISTS public.experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  section_group TEXT NOT NULL CHECK (section_group IN ('internship', 'leadership', 'achievement')),
  role TEXT NOT NULL,
  organization TEXT NOT NULL,
  period TEXT NOT NULL,
  entry_type TEXT NOT NULL,
  location TEXT NOT NULL,
  summary TEXT NOT NULL,
  bullets JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Credentials (Patents & Certifications)
CREATE TABLE IF NOT EXISTS public.credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('patent', 'certification')),
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  credential_id TEXT,
  verify_url TEXT,
  topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Resume Versions (Managed in Supabase Storage; active version served publicly)
CREATE TABLE IF NOT EXISTS public.resume_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  variant TEXT NOT NULL DEFAULT 'general',
  storage_path TEXT NOT NULL,
  file_size_bytes INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Media Library Assets
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  bucket TEXT NOT NULL DEFAULT 'portfolio-media',
  storage_path TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'general',
  alt_text TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Custom Tracking Links (/r/[slug] & UTM links)
CREATE TABLE IF NOT EXISTS public.tracking_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  channel TEXT NOT NULL,
  campaign TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  medium TEXT NOT NULL DEFAULT 'referral',
  destination TEXT NOT NULL DEFAULT '/',
  notes TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tracking_links_slug ON public.tracking_links (slug);

-- 10. Privacy-Conscious Analytics Events (No raw IPs, no ISP/org fingerprinting)
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('page_view', 'resume_view', 'resume_download', 'project_view', 'cert_view', 'outbound_click', 'tracking_redirect', 'contact_submit')),
  session_id TEXT,
  page_path TEXT NOT NULL DEFAULT '/',
  project_slug TEXT,
  tracking_slug TEXT REFERENCES public.tracking_links(slug) ON DELETE SET NULL,
  source_channel TEXT NOT NULL DEFAULT 'direct',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  referrer_host TEXT,
  country TEXT,
  device_type TEXT,
  browser TEXT,
  os TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_source ON public.analytics_events (source_channel, tracking_slug);

-- 11. Contact Form Submissions
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'General Inquiry',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON public.contact_messages (status, created_at DESC);

-- 12. Admin Audit Logs
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security on ALL tables
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Explicit Grants (because auto-grant is OFF)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.site_settings, public.projects, public.skill_categories, public.experience, public.credentials, public.resume_versions TO anon, authenticated;
GRANT ALL ON public.admin_profiles, public.site_settings, public.projects, public.skill_categories, public.experience, public.credentials, public.resume_versions, public.media_assets, public.tracking_links, public.analytics_events, public.contact_messages, public.admin_audit_logs TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

-- Public Read Policies (Published / Active rows ONLY)
DROP POLICY IF EXISTS "public_read_site_settings" ON public.site_settings;
CREATE POLICY "public_read_site_settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_published_projects" ON public.projects;
CREATE POLICY "public_read_published_projects" ON public.projects FOR SELECT TO anon, authenticated USING (status = 'published');

DROP POLICY IF EXISTS "public_read_published_skills" ON public.skill_categories;
CREATE POLICY "public_read_published_skills" ON public.skill_categories FOR SELECT TO anon, authenticated USING (status = 'published');

DROP POLICY IF EXISTS "public_read_published_experience" ON public.experience;
CREATE POLICY "public_read_published_experience" ON public.experience FOR SELECT TO anon, authenticated USING (status = 'published');

DROP POLICY IF EXISTS "public_read_published_credentials" ON public.credentials;
CREATE POLICY "public_read_published_credentials" ON public.credentials FOR SELECT TO anon, authenticated USING (status = 'published');

DROP POLICY IF EXISTS "public_read_active_resume" ON public.resume_versions;
CREATE POLICY "public_read_active_resume" ON public.resume_versions FOR SELECT TO anon, authenticated USING (is_active = true);

-- Owner-only Admin Policies across ALL tables
DROP POLICY IF EXISTS "admin_all_admin_profiles" ON public.admin_profiles;
CREATE POLICY "admin_all_admin_profiles" ON public.admin_profiles FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "admin_all_site_settings" ON public.site_settings;
CREATE POLICY "admin_all_site_settings" ON public.site_settings FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_projects" ON public.projects;
CREATE POLICY "admin_all_projects" ON public.projects FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_skills" ON public.skill_categories;
CREATE POLICY "admin_all_skills" ON public.skill_categories FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_experience" ON public.experience;
CREATE POLICY "admin_all_experience" ON public.experience FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_credentials" ON public.credentials;
CREATE POLICY "admin_all_credentials" ON public.credentials FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_resumes" ON public.resume_versions;
CREATE POLICY "admin_all_resumes" ON public.resume_versions FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_media" ON public.media_assets;
CREATE POLICY "admin_all_media" ON public.media_assets FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_tracking_links" ON public.tracking_links;
CREATE POLICY "admin_all_tracking_links" ON public.tracking_links FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_analytics" ON public.analytics_events;
CREATE POLICY "admin_all_analytics" ON public.analytics_events FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_messages" ON public.contact_messages;
CREATE POLICY "admin_all_messages" ON public.contact_messages FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "admin_all_audit_logs" ON public.admin_audit_logs;
CREATE POLICY "admin_all_audit_logs" ON public.admin_audit_logs FOR ALL TO authenticated USING (public.is_portfolio_admin()) WITH CHECK (public.is_portfolio_admin());
