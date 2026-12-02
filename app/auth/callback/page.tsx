// Trang đích sau khi đăng nhập bằng Google: Supabase trả về ?code=,
// supabase-js tự đổi code lấy session (detectSessionInUrl mặc định bật).
// Trang này chỉ chờ có session rồi chuyển về trang đích (?next=) hoặc /account.
"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { t, useLang } from "../../components/language";

export default function AuthCallbackPage() {
  const lang = useLang();
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      const params = new URLSearchParams(location.search);
      const error = params.get("error_description") || params.get("error");
      if (error) {
        if (active) setMessage(error);
        return;
      }
      const started = Date.now();
      let session = null as Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"];
      while (Date.now() - started < 10000) {
        const { data } = await supabase.auth.getSession();
        session = data.session;
        if (session) break;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      if (!active) return;
      if (!session) {
        setMessage(t(lang, "auth.loginFailed"));
        return;
      }
      const next = params.get("next");
      const destination = next ? new URL(next, location.origin) : null;
      const validNext = destination?.origin === location.origin ? destination.pathname + destination.search + destination.hash : null;
      if (validNext && !validNext.startsWith("/admin")) {
        location.assign(validNext);
        return;
      }
      const adminCheck = await fetch("/api/admin/session", {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: "no-store",
      });
      location.assign(adminCheck.ok ? "/admin" : "/account");
    })();
    return () => {
      active = false;
    };
  }, [lang]);

  return (
    <main className="grid min-h-[85vh] place-items-center px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <LoaderCircle size={28} className="animate-spin text-[var(--primary)]" />
        <p className="text-sm font-bold text-[var(--foreground)]">{message || t(lang, "auth.loggingIn")}</p>
      </div>
    </main>
  );
}
