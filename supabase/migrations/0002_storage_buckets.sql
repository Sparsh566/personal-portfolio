-- Supabase Storage Buckets & Owner Policies
-- Safe to rerun.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'resumes',
  'resumes',
  false,
  10485760,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Public read only on published portfolio-media bucket
DROP POLICY IF EXISTS "public_read_portfolio_media" ON storage.objects;
CREATE POLICY "public_read_portfolio_media"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'portfolio-media');

-- Owner-only upload/update/delete across portfolio-media and resumes
DROP POLICY IF EXISTS "admin_manage_storage" ON storage.objects;
CREATE POLICY "admin_manage_storage"
ON storage.objects FOR ALL
TO authenticated
USING (
  bucket_id IN ('portfolio-media', 'resumes')
  AND public.is_portfolio_admin()
)
WITH CHECK (
  bucket_id IN ('portfolio-media', 'resumes')
  AND public.is_portfolio_admin()
);
