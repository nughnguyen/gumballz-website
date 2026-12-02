"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Wallet, Zap } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { GoogleIcon } from "../components/GoogleIcon";
import { t, useLang } from "../components/language";

const FEATURES = [
  { icon: Zap, key: "auth.loginFeatAuto" },
  { icon: Wallet, key: "auth.loginFeatWallet" },
  { icon: ShieldCheck, key: "auth.loginFeatSafe" },
] as const;

// Đã đăng nhập thì không bao giờ hiện khung đăng nhập nữa (user chốt 02/12):
// vào /login sẽ chuyển thẳng về trang đích (?next= hợp lệ) hoặc /account.
function validNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw === "/login" || raw === "/register" || raw.startsWith("/login?") || raw.startsWith("/register?")) return null;
  return raw;
}

export default function LoginPage() {
  const lang = useLang();
  const router = useRouter();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    function goHomeIfLoggedIn(session: unknown) {
      if (!active || !session) return;
      const next = validNext(new URLSearchParams(location.search).get("next"));
      router.replace(next || "/account");
    }
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) goHomeIfLoggedIn(data.session);
      else setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      goHomeIfLoggedIn(session);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  async function loginWithGoogle() {
    setGoogleBusy(true); setMessage("");
    const next = new URLSearchParams(location.search).get("next");
    const callback = new URL("/auth/callback", location.origin);
    if (next) callback.searchParams.set("next", next);
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
    if (error) { setGoogleBusy(false); setMessage(t(lang, "auth.googleFailed")); }
  }

  // Đang kiểm tra phiên thì chưa vẽ khung đăng nhập (tránh nháy form với
  // người đã đăng nhập); không có phiên mới hiện form.
  if (checking) return null;

  return (
    <main className="grid min-h-[85vh] place-items-center px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border-strong bg-surface shadow-[0_24px_60px_-12px_rgba(3,4,94,.35)] md:grid-cols-[1fr_1.1fr]">
        {/* Panel thương hiệu */}
        <aside className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(160deg,#03045E_0%,#023E8A_55%,#0077B6_100%)] p-7 text-white sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-[#48CAE4]/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-10 size-72 rounded-full bg-[#00B4D8]/25 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[.12] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]" />
          <div className="relative">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/logo.png" alt="GumballZ Hub" width={44} height={44} priority className="size-11 select-none rounded-xl bg-white/95 p-1 shadow-lg" />
              <span className="text-lg font-black tracking-tight">GUMBALLZ <span className="text-[#90E0EF]">HUB</span></span>
            </Link>
            <h1 className="mt-10 max-w-sm text-3xl font-black leading-[1.08] tracking-tight sm:text-4xl">
              {t(lang, "auth.loginHeroTitle")}
            </h1>
            <p className="mt-4 max-w-sm text-sm font-medium leading-6 text-white/80">
              {t(lang, "auth.loginHeroSub")}
            </p>
          </div>
          <ul className="relative mt-10 space-y-3">
            {FEATURES.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-3 text-sm font-bold">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15 text-[#ADE8F4] ring-1 ring-white/20">
                  <Icon size={17} />
                </span>
                {t(lang, key)}
              </li>
            ))}
          </ul>
        </aside>

        {/* Đăng nhập bằng Google */}
        <section className="flex flex-col justify-center p-6 sm:p-10">
          <div className="flex flex-col items-start">
            <h2 className="text-2xl font-black tracking-tight text-foreground">{t(lang, "auth.loginTitle")}</h2>
            <p className="mt-2 text-sm font-medium leading-6 text-muted">{t(lang, "auth.loginSub")}</p>
            {message && <p role="alert" className="mt-4 w-full rounded-xl bg-[#fef2f2] p-3 text-left text-sm text-[#c10007] dark:bg-[rgba(251,44,54,.1)] dark:text-[#ff6467]">{message}</p>}
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              disabled={googleBusy}
              className="mt-8 inline-flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-border-strong bg-white px-4 text-base font-bold text-[#1f1f1f] shadow-[0_10px_28px_-10px_rgba(3,4,94,.35)] transition hover:bg-[#f8fafc] active:scale-[0.99] disabled:opacity-60 dark:border-white/15 dark:bg-white dark:hover:bg-white/90"
            >
              <GoogleIcon size={22} />
              {googleBusy ? t(lang, "auth.loggingIn") : t(lang, "auth.googleButton")}
            </button>
            <p className="mt-5 text-center text-xs font-medium leading-5 text-muted">
              {t(lang, "auth.googleOnlyNote")}
            </p>
            <p className="mt-6 w-full border-t border-border-strong pt-5 text-center text-xs leading-5 text-muted">
              {t(lang, "auth.agreeTermsShort")}{" "}
              <Link href="/terms" target="_blank" className="font-bold text-primary underline">{t(lang, "purchase.termsLink")}</Link>
              {t(lang, "purchase.agreeTermsPost")}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
