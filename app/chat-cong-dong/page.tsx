"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, MessagesSquare, Send, Trash2 } from "lucide-react";
import { useSession } from "../components/useSession";
import { supabase } from "@/app/utils/supabaseClient";
import LoginGate from "../components/LoginGate";
import { t, tf, useLang } from "../components/language";

type ChatMessage = {
  id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
};

const MAX_BODY = 500;
const POLL_MS = 5000;

function relativeTime(lang: ReturnType<typeof useLang>, iso: string): string {
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 0) return t(lang, "cchat.justNow");
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return t(lang, "cchat.justNow");
  if (minutes < 60) return tf(lang, "cchat.minutesAgo", { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return tf(lang, "cchat.hoursAgo", { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return tf(lang, "cchat.daysAgo", { n: days });
  return new Date(iso).toLocaleDateString(lang === "en" ? "en-US" : "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function CommunityChatPage() {
  const lang = useLang();
  const { isAdmin, loggedIn } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [myUserId, setMyUserId] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);

  // Id user hien tai (de to tin cua minh): lay tu session Supabase.
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setMyUserId(data.session?.user?.id ?? "");
    });
    return () => { active = false; };
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/community-chat", { cache: "no-store" });
      const result = await res.json();
      if (result.success) {
        setMessages(Array.isArray(result.data) ? result.data : []);
        setTableMissing(!!result.tableMissing);
        if (!result.tableMissing) setNote("");
      } else {
        setNote(t(lang, "cchat.errLoad"));
      }
    } catch {
      setNote(t(lang, "cchat.errLoad"));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  // Tai lan dau + polling 5 giay (fallback khi Realtime chua bat / chua co bang).
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  // Realtime: tin moi / tin bi xoa day ngay lap tuc; polling van chay de phong.
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel("community-chat")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_chat_messages" }, (payload) => {
          const row = payload.new as ChatMessage;
          if (row?.id) setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "community_chat_messages" }, (payload) => {
          const id = (payload.old as { id?: string })?.id;
          if (id) setMessages((prev) => prev.filter((m) => m.id !== id));
        })
        .subscribe();
    } catch { /* Realtime loi thi polling 5s van giu chat chay */ }
    return () => {
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  // Tu cuon xuong cuoi khi co tin moi, chi khi dang xem o gan cuoi.
  useEffect(() => {
    if (nearBottomRef.current) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  function onListScroll() {
    const el = listRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending || tableMissing) return;
    setSending(true);
    setNote("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setNote(t(lang, "cchat.loginDesc"));
        return;
      }
      const res = await fetch("/api/community-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ body }),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        setNote(result.error || t(lang, "cchat.errSend"));
        return;
      }
      const row = result.data as ChatMessage;
      if (row?.id) setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
      setDraft("");
      nearBottomRef.current = true;
    } catch {
      setNote(t(lang, "cchat.errSend"));
    } finally {
      setSending(false);
    }
  }

  async function removeMessage(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      const res = await fetch(`/api/community-chat/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        setNote(result.error || t(lang, "cchat.errDelete"));
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch {
      setNote(t(lang, "cchat.errDelete"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-black text-[var(--foreground)]">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#0077B6] to-[#00B4D8] text-white shadow-[var(--elevation-card)]">
            <MessagesSquare size={20} />
          </span>
          {t(lang, "cchat.title")}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{t(lang, "cchat.subtitle")}</p>
      </header>

      {tableMissing && (
        <div role="status" className="mt-4 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm leading-6 text-amber-900 shadow-[var(--elevation-card)] dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100">
          <p className="font-black">{t(lang, "cchat.tableMissing")}</p>
          <p className="mt-1">{t(lang, "cchat.tableMissingHint")}</p>
        </div>
      )}

      <section aria-label={t(lang, "cchat.listLabel")} className="hub-card mt-4 flex flex-col overflow-hidden">
        <div ref={listRef} onScroll={onListScroll} className="flex h-[55dvh] min-h-[320px] flex-col gap-3 overflow-y-auto p-4 sm:p-5">
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--muted)]"><LoaderCircle size={16} className="animate-spin" /> {t(lang, "cchat.loading")}</p>
          ) : messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--muted)]">{t(lang, "cchat.empty")}</p>
          ) : (
            messages.map((m) => {
              const mine = !!myUserId && m.user_id === myUserId;
              const initial = (m.display_name || "?").trim().charAt(0).toUpperCase();
              return (
                <article key={m.id} className={`flex gap-3 ${mine ? "rounded-2xl border border-[var(--border-focus)] bg-[var(--primary-light)] p-3" : ""}`}>
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#0077B6] to-[#00B4D8] text-sm font-black text-white">
                    {initial}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <b className="text-[var(--foreground)]">{m.display_name || "Người dùng"}</b>
                      {mine && <span className="rounded-full bg-[var(--primary)] px-2 py-0.5 text-[10px] font-black uppercase text-white">{t(lang, "cchat.you")}</span>}
                      <time dateTime={m.created_at} className="text-xs text-[var(--muted)]">{relativeTime(lang, m.created_at)}</time>
                    </p>
                    <p className="mt-0.5 whitespace-pre-line break-words text-sm leading-6 text-[var(--foreground)]">{m.body}</p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void removeMessage(m.id)}
                      disabled={deletingId === m.id}
                      aria-label={t(lang, "cchat.delete")}
                      className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-[var(--muted)] transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:opacity-50 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                    >
                      {deletingId === m.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>

        <div className="border-t border-[var(--border-strong)] p-4 sm:p-5">
          {loggedIn ? (
            <form onSubmit={send}>
              <div className="flex items-end gap-2">
                <label className="min-w-0 flex-1">
                  <span className="sr-only">{t(lang, "cchat.placeholder")}</span>
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value.slice(0, MAX_BODY))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void send(e as unknown as React.FormEvent);
                      }
                    }}
                    rows={2}
                    maxLength={MAX_BODY}
                    disabled={sending || tableMissing}
                    placeholder={t(lang, "cchat.placeholder")}
                    className="w-full resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 py-2.5 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--border-focus)] disabled:opacity-50"
                  />
                </label>
                <button type="submit" disabled={!draft.trim() || sending || tableMissing} aria-label={t(lang, "cchat.sendAria")} className="hub-btn shrink-0 disabled:opacity-50">
                  {sending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
                  <span className="max-sm:hidden">{t(lang, "cchat.send")}</span>
                </button>
              </div>
              <p className="mt-1.5 text-right text-xs text-[var(--muted)]">{draft.length}/{MAX_BODY}</p>
            </form>
          ) : (
            <LoginGate icon={MessagesSquare} title={t(lang, "cchat.loginTitle")} description={t(lang, "cchat.loginDesc")} next="/chat-cong-dong" variant="inline" stacked />
          )}
          {note && <p role="status" className="mt-3 text-sm font-medium text-rose-700 dark:text-rose-300">{note}</p>}
        </div>
      </section>
    </main>
  );
}
