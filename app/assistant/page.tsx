"use client";

import { useState } from "react";
import { Bot, MessageSquarePlus, PanelLeft, Send, Trash2 } from "lucide-react";
import { useSession } from "../components/useSession";
import LoginGate from "../components/LoginGate";
import { useToast } from "../components/Toast";
import { t, useLang } from "../components/language";

const SUGGESTIONS = ["asst.sugBuy", "asst.sugKey", "asst.sugCoiz", "asst.sugAccounts", "asst.sugOrders", "asst.sugContact"];

export default function AssistantPage() {
  const lang = useLang();
  const { loggedIn } = useSession();
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const send = () => {
    if (!loggedIn || !input.trim()) return;
    setInput("");
    toast(t(lang, "asst.comingTitle"), { kind: "info", message: t(lang, "asst.comingBody") });
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <section aria-label={t(lang, "asst.pageLabel")} className="chocode-card flex h-[calc(100dvh-11rem)] min-h-[560px] flex-col overflow-hidden">
        <header className="flex items-center gap-2 border-b border-[var(--border-strong)] p-3 sm:p-4">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-label={t(lang, "asst.showHistoryLabel")}
            aria-pressed={showHistory}
            className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
          >
            <PanelLeft size={19} />
          </button>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
            <Bot size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-black text-[var(--foreground)] sm:text-base">{t(lang, "asst.title")}</h1>
            <p className="truncate text-xs text-[var(--muted)]">{t(lang, "asst.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={() => setInput("")}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]"
          >
            <Trash2 size={14} /> {t(lang, "asst.clearChat")}
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          {showHistory && (
            <aside aria-label={t(lang, "asst.historyLabel")} className="flex w-64 shrink-0 flex-col border-r border-[var(--border-strong)] p-3">
              <button
                type="button"
                onClick={() => { setInput(""); toast(t(lang, "asst.newChatTitle"), { kind: "info", message: t(lang, "asst.newChatBody") }); }}
                className="neo-button h-10 justify-center !text-xs"
              >
                <MessageSquarePlus size={16} /> {t(lang, "asst.newChat")}
              </button>
              <p className="mt-4 text-sm text-[var(--muted)]">{t(lang, "asst.noChats")}</p>
            </aside>
          )}

          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="grid size-20 place-items-center rounded-3xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
              <Bot size={40} />
            </span>
            <h2 className="text-xl font-black text-[var(--foreground)]">{t(lang, "asst.greeting")}</h2>
            <p className="max-w-md text-sm leading-6 text-[var(--muted)]">
              {t(lang, "asst.greetingSub")}
            </p>
            <div className="mt-2 flex max-w-2xl flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setInput(t(lang, s))}
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                >
                  {t(lang, s)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <footer className="border-t border-[var(--border-strong)] p-3 sm:p-4">
          {!loggedIn ? (
            <LoginGate
              variant="inline"
              icon={Bot}
              title={t(lang, "asst.loginTitle")}
              description={t(lang, "asst.loginDesc")}
              next="/assistant"
            />
          ) : (
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") send(); }}
                type="text"
                placeholder={t(lang, "asst.askPlaceholder")}
                aria-label={t(lang, "asst.askLabel")}
                className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
              />
              <button
                type="button"
                onClick={send}
                disabled={!input.trim()}
                aria-label={t(lang, "asst.sendLabel")}
                className="neo-button h-11 w-11 shrink-0 justify-center !px-0 disabled:opacity-40"
              >
                <Send size={17} />
              </button>
            </div>
          )}
        </footer>
      </section>
    </main>
  );
}
