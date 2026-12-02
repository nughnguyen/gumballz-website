-- Thong bao trong app (/chuong o topbar) — chay 1 lan tren Supabase that.
-- Cach chay: Supabase Dashboard -> SQL Editor -> dan toan bo file -> Run.
-- An toan chay lai (idempotent): CREATE TABLE IF NOT EXISTS, DROP POLICY
-- IF EXISTS truoc khi tao lai.
--
-- Bang notifications luu thong bao trong app cho tung user:
--   id uuid pk, user_id uuid (id Supabase Auth), title text, body text,
--   kind text (orders | messages | system), link text (duong dan mo khi
--   bam vao thong bao, vd /history), is_read boolean, created_at timestamptz.
-- App doc/ghi qua API route bang service-role (app/api/notifications) va
-- qua notifyUser (app/utils/notifyUser.ts) nen RLS chi la lop bao ve khi ai
-- do goi truc tiep bang anon key:
--   SELECT: chi doc tin cua chinh minh.
--   UPDATE: chi duoc doi is_read cua tin cua chinh minh.
--   INSERT/DELETE: khong mo cho anon/authenticated — chi service-role ghi.
-- Chuong o topbar poll GET /api/notifications moi 20 giay (khong dung
-- realtime) nen khong can them bang vao publication supabase_realtime.
BEGIN;

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'orders' CHECK (kind IN ('orders', 'messages', 'system')),
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON public.notifications (user_id, is_read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_own_read" ON public.notifications;
CREATE POLICY "notifications_update_own_read" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

COMMIT;
