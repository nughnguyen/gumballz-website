-- Site-wide display settings editable from /admin/settings.
-- Key/value store; only the service_role key can read/write it (admin APIs use
-- the service-role client after the requireAdmin() allowlist check).
-- Safe to re-run. The payment-details route reads `display_bank` with an env
-- fallback, so checkout keeps working even before this migration is applied.
BEGIN;

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_settings FROM anon, authenticated;
GRANT ALL ON public.site_settings TO service_role;
DROP POLICY IF EXISTS site_settings_service_role_all ON public.site_settings;
CREATE POLICY site_settings_service_role_all ON public.site_settings
  FOR ALL TO service_role USING (true) WITH CHECK (true);

INSERT INTO public.site_settings (key, value) VALUES
  ('announcement', jsonb_build_object('text', '')),
  ('support_email', jsonb_build_object('email', '')),
  ('discord_url', jsonb_build_object('url', '')),
  ('telegram_url', jsonb_build_object('url', '')),
  ('zalo_url', jsonb_build_object('url', ''))
ON CONFLICT (key) DO NOTHING;

COMMIT;

-- CMS (Admin CMS): chỉ seed chế độ hiển thị mặc định cho trang Đã mua.
-- KHÔNG seed cms_courses / cms_tools / cms_rent_apis: dữ liệu quá lớn và
-- code đã có CMS_DEFAULTS (app/lib/cms.ts) làm fallback khi chưa có dòng
-- trong site_settings, nên trang công khai vẫn hiển thị đúng.
BEGIN;

INSERT INTO public.site_settings (key, value) VALUES
  ('cms_purchases_mode', '{"mode":"list"}'::jsonb)
ON CONFLICT (key) DO NOTHING;

COMMIT;
