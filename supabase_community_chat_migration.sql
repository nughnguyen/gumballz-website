-- Chat cong dong (/chat-cong-dong) — chay 1 lan tren Supabase that.
-- Cach chay: Supabase Dashboard -> SQL Editor -> dan toan bo file -> Run.
-- An toan chay lai (idempotent): CREATE TABLE IF NOT EXISTS, DROP POLICY
-- IF EXISTS truoc khi tao lai, chi them bang vao publication realtime khi
-- chua co.
--
-- Bang community_chat_messages luu tin nhan chat cong dong:
--   id uuid pk, user_id text (id Supabase Auth cua nguoi gui),
--   display_name text (ten hien thi, server tu suy ra tu email),
--   body text (1..500 ky tu), created_at timestamptz.
-- App doc/ghi qua API route bang service-role (app/api/community-chat) nen
-- RLS chi la lop bao ve khi ai do goi truc tiep bang anon key:
--   SELECT: ai cung doc duoc (chat cong khai, ke ca chua dang nhap).
--   INSERT: chi tai khoan da dang nhap, va chi duoc ghi dung user_id cua minh.
--   DELETE: chi duoc xoa tin cua chinh minh; admin xoa tin cua nguoi khac
--   qua API route (service-role, kiem tra ADMIN_EMAILS) nen khong can mo
--   rong policy DELETE.
-- Realtime: bang duoc them vao publication supabase_realtime de trang web
-- nhan tin moi ngay lap tuc; neu realtime chua bat thi trang tu dong
-- polling moi 5 giay nen van chay duoc.
BEGIN;

CREATE TABLE IF NOT EXISTS public.community_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  display_name text NOT NULL DEFAULT '',
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS community_chat_messages_created_at_idx
  ON public.community_chat_messages (created_at DESC);

ALTER TABLE public.community_chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "community_chat_select_public" ON public.community_chat_messages;
CREATE POLICY "community_chat_select_public" ON public.community_chat_messages
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "community_chat_insert_own" ON public.community_chat_messages;
CREATE POLICY "community_chat_insert_own" ON public.community_chat_messages
  FOR INSERT TO authenticated WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "community_chat_delete_own" ON public.community_chat_messages;
CREATE POLICY "community_chat_delete_own" ON public.community_chat_messages
  FOR DELETE TO authenticated USING (auth.uid()::text = user_id);

GRANT SELECT ON public.community_chat_messages TO anon, authenticated;
GRANT INSERT, DELETE ON public.community_chat_messages TO authenticated;

-- Cho phep Supabase Realtime day su kien INSERT/DELETE cua bang nay.
-- Neu publication khong ton tai (moi truong la) thi bo qua, khong lam
-- hong ca migration — trang van chay duoc nho polling 5 giay.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'community_chat_messages'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_chat_messages;
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Khong them duoc bang vao publication supabase_realtime (realtime se dung polling): %', SQLERRM;
END $$;

COMMIT;
