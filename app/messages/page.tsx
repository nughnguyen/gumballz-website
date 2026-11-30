"use client";

import { useState } from "react";
import Link from "next/link";
import { AtSign, MessageCircle, Paperclip, Plus, Search, Send, Smile, Users, X } from "lucide-react";
import { useSession } from "../components/useSession";
import LoginGate from "../components/LoginGate";
import { useToast } from "../components/Toast";
import { t, useLang } from "../components/language";

export default function MessagesPage() {
  const lang = useLang();
  const { loggedIn } = useSession();
  const { toast } = useToast();
  const [draft, setDraft] = useState("");
  const [view, setView] = useState<"channel" | "admin" | "empty">("channel");
  const [adminQuery, setAdminQuery] = useState("");

  const send = () => {
    if (!draft.trim()) return;
    setDraft("");
    toast(t(lang, "msg.chatSoonTitle"), { kind: "info", message: t(lang, "msg.chatSoonBody") });
  };

  const showAdmin = adminQuery.trim() === "" || "gumballz admin".includes(adminQuery.trim().toLowerCase()) || "contact.gumballz@gmail.com".includes(adminQuery.trim().toLowerCase());

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className="flex flex-col gap-4 lg:h-[calc(100dvh-11rem)] lg:min-h-[560px] lg:flex-row">
        <aside aria-label={t(lang, "msg.channelListLabel")} className="chocode-card flex w-full shrink-0 flex-col p-4 lg:w-[380px]">
          <h1 className="text-lg font-black text-[var(--foreground)]">{t(lang, "msg.title")}</h1>
          <button
            type="button"
            onClick={() => setView("channel")}
            className={`mt-4 flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left ${view === "channel" ? "border-[var(--primary)] bg-[var(--primary-light)]" : "border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)]"}`}
            aria-current={view === "channel" ? "true" : undefined}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
              <Users size={20} />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-black text-[var(--foreground)]">
                {t(lang, "msg.channelName")}
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                  <span className="size-1.5 rounded-full bg-white" /> Live
                </span>
              </span>
              <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">{t(lang, "msg.channelDesc")}</span>
            </span>
          </button>

          <div className="mt-6 flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-[var(--muted)]">{t(lang, "msg.dmTitle")}</h2>
            <button
              type="button"
              onClick={() => setView("admin")}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]"
            >
              <Plus size={14} /> {t(lang, "msg.messageAdmin")}
            </button>
          </div>
          <p className="mt-3 text-sm text-[var(--muted)]">{t(lang, "msg.noDm")}</p>
          <div className="mt-auto pt-6">
            <Link href="/contact" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--primary)] hover:underline">
              <MessageCircle size={16} /> {t(lang, "msg.contactSupport")}
            </Link>
          </div>
        </aside>

        {view === "admin" && (
          <section aria-label={t(lang, "msg.dmAdminTitle")} className="chocode-card flex min-h-[560px] flex-1 flex-col overflow-hidden lg:min-h-0">
            <header className="flex items-center gap-3 border-b border-[var(--border-strong)] p-4">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-black text-[var(--foreground)]">{t(lang, "msg.dmAdminTitle")}</h2>
                <p className="truncate text-xs text-[var(--muted)]">{t(lang, "msg.dmAdminSub")}</p>
              </div>
              <button
                type="button"
                onClick={() => setView("empty")}
                aria-label={t(lang, "msg.closeDmPanel")}
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]"
              >
                <X size={17} />
              </button>
            </header>
            <div className="p-4">
              <label className="relative block">
                <span className="sr-only">{t(lang, "msg.searchAdminLabel")}</span>
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  value={adminQuery}
                  onChange={(e) => setAdminQuery(e.target.value)}
                  type="search"
                  placeholder={t(lang, "msg.searchAdminPlaceholder")}
                  className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] pl-10 pr-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
              </label>
              {showAdmin ? (
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-sm font-black text-white">G</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black text-[var(--foreground)]">GumballZ Admin</span>
                    <span className="block truncate text-xs text-[var(--muted)]">contact.gumballz@gmail.com</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => toast(t(lang, "msg.dmSoonTitle"), { kind: "info", message: t(lang, "msg.dmSoonBody") })}
                    className="neo-button h-9 shrink-0 !px-3 !text-xs"
                  >
                    {t(lang, "msg.dmButton")}
                  </button>
                </div>
              ) : (
                <p className="mt-4 text-sm text-[var(--muted)]">{t(lang, "msg.noAdminFound")}</p>
              )}
            </div>
          </section>
        )}

        {view === "empty" && (
          <section aria-label={t(lang, "msg.noChatLabel")} className="chocode-card flex min-h-[560px] flex-1 flex-col items-center justify-center gap-2 p-6 text-center lg:min-h-0">
            <span className="grid size-14 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
              <MessageCircle size={26} />
            </span>
            <p className="text-sm font-bold text-[var(--foreground)]">{t(lang, "msg.pickChat")}</p>
            <p className="max-w-sm text-xs leading-5 text-[var(--muted)]">{t(lang, "msg.pickChatSub")}</p>
          </section>
        )}

        {view === "channel" && (
        <section aria-label={t(lang, "msg.chatFrameLabel")} className="chocode-card flex min-h-[560px] flex-1 flex-col overflow-hidden lg:min-h-0">
          <header className="flex items-center gap-3 border-b border-[var(--border-strong)] p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
              <Users size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="flex items-center gap-2 text-sm font-black text-[var(--foreground)]">
                {t(lang, "msg.channelName")}
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                  <span className="size-1.5 rounded-full bg-white" /> Live
                </span>
              </h2>
              <p className="truncate text-xs text-[var(--muted)]">{t(lang, "msg.channelDesc")}</p>
            </div>
            <button
              type="button"
              onClick={() => toast(t(lang, "msg.membersSoonTitle"), { kind: "info", message: t(lang, "msg.membersSoonBody") })}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]"
            >
              <Users size={15} /> {t(lang, "msg.viewMembers")}
            </button>
          </header>

          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
              <MessageCircle size={26} />
            </span>
            <p className="text-sm font-bold text-[var(--foreground)]">{t(lang, "msg.noChannelMsgs")}</p>
            <p className="max-w-sm text-xs leading-5 text-[var(--muted)]">
              {t(lang, "msg.channelEmptyHint")}
            </p>
          </div>

          <footer className="border-t border-[var(--border-strong)] p-3">
            {!loggedIn ? (
              <LoginGate
                variant="inline"
                icon={MessageCircle}
                title={t(lang, "msg.loginTitle")}
                description={t(lang, "msg.loginDesc")}
                next="/messages"
              />
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={t(lang, "msg.attachLabel")}
                  onClick={() => toast(t(lang, "msg.attachSoonTitle"), { kind: "info", message: t(lang, "msg.attachSoonBody") })}
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                >
                  <Paperclip size={18} />
                </button>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") send(); }}
                  type="text"
                  placeholder={t(lang, "msg.messagePlaceholder")}
                  aria-label={t(lang, "msg.messageLabel")}
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
                <button
                  type="button"
                  aria-label={t(lang, "msg.mentionLabel")}
                  onClick={() => toast(t(lang, "msg.mentionSoonTitle"), { kind: "info", message: t(lang, "msg.mentionSoonBody") })}
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                >
                  <AtSign size={18} />
                </button>
                <button
                  type="button"
                  aria-label={t(lang, "msg.emojiLabel")}
                  onClick={() => toast(t(lang, "msg.emojiSoonTitle"), { kind: "info", message: t(lang, "msg.emojiSoonBody") })}
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                >
                  <Smile size={18} />
                </button>
                <button
                  type="button"
                  onClick={send}
                  disabled={!draft.trim()}
                  aria-label={t(lang, "msg.sendLabel")}
                  className="neo-button h-11 w-11 shrink-0 justify-center !px-0 disabled:opacity-40"
                >
                  <Send size={17} />
                </button>
              </div>
            )}
          </footer>
        </section>
        )}
      </div>
    </main>
  );
}
