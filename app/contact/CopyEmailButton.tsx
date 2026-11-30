"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { t, useLang } from "@/app/components/language";

export default function CopyEmailButton({ email }: { email: string }) {
  const lang = useLang();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = email;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="neo-button-ghost inline-flex min-h-9 items-center gap-1.5 px-3 py-2 text-xs"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? t(lang, "contact.copiedEmail") : t(lang, "contact.copyEmail")}
    </button>
  );
}
