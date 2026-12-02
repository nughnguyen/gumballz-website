"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Key, CheckCircle2, Copy, Download, AlertCircle } from "lucide-react";
import { useLang, t } from "@/app/components/language";
import { supabase } from "@/app/utils/supabaseClient";

function ClaimKeyContent() {
  const lang = useLang();
  const searchParams = useSearchParams();
  const [key, setKey] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const keyParam = searchParams.get("key");
    if (keyParam) {
      setKey(keyParam);
      return;
    }
    // Không có key trên URL (vd mua bằng ví mà lần lấy key đầu thất bại):
    // lấy lại theo mã đơn — server chỉ trả key cho đúng chủ đơn.
    const txIdParam = searchParams.get("txId");
    if (!txIdParam) {
      setError(t(lang,"keys.claimNoKey"));
      return;
    }
    setLoading(true);
    void (async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const res = await fetch(`/api/check-transaction?id=${encodeURIComponent(txIdParam)}`, {
          headers: { Authorization: `Bearer ${sessionData.session?.access_token || ""}` },
          cache: "no-store",
        });
        const data = await res.json();
        if (typeof data.key === "string" && data.key) setKey(data.key);
        else setError(t(lang,"keys.claimNoKey"));
      } catch {
        setError(t(lang,"keys.claimNoKey"));
      } finally {
        setLoading(false);
      }
    })();
  }, [searchParams]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadAsText = () => {
    const blob = new Blob([key], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gumballz-key.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#03045E] via-[#023E8A] to-[#03045E] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-w-2xl w-full"
      >
        {loading ? (
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8 text-center backdrop-blur-xl">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#0077B6]/20 border-t-[#0077B6]" />
            <p className="font-bold text-white">{t(lang,"pay.loading")}</p>
          </div>
        ) : error ? (
          <div className="bg-[var(--error-bg)] border border-red-500/20 rounded-2xl p-8 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">{t(lang,"keys.claimErrorTitle")}</h1>
            <p className="text-red-200">{error}</p>
          </div>
        ) : (
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8 md:p-12 backdrop-blur-xl">
            {/* Success Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#0077B6] to-[#00B4D8] flex items-center justify-center shadow-lg shadow-[#0077B6]/20">
                <CheckCircle2 className="w-10 h-10 text-white" />
              </div>
            </div>

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-black text-white text-center mb-3">
              {t(lang,"keys.claimPremiumTitle")}
            </h1>
            <p className="text-[var(--muted)] text-center mb-8">
              {t(lang,"keys.claimPremiumDesc")}
            </p>

            {/* Key Display */}
            <div className="bg-[#0a2540]/50 rounded-xl p-6 border border-slate-700/50 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Key className="w-5 h-5 text-blue-400" />
                <span className="text-sm font-semibold text-slate-300 uppercase tracking-wide">
                  Premium Key
                </span>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-4 mb-4">
                <code className="text-sm md:text-base font-mono text-blue-300 break-all leading-relaxed">
                  {key}
                </code>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={copyToClipboard}
                  className="flex-1 py-3 bg-[#0077B6] hover:bg-[#0096C7] text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      {t(lang,"keys.copied")}
                    </>
                  ) : (
                    <>
                      <Copy className="w-5 h-5" />
                      {t(lang,"keys.copyKey")}
                    </>
                  )}
                </button>
                <button
                  onClick={downloadAsText}
                  className="py-3 px-6 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  {t(lang,"keys.download")}
                </button>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-[#0077B6]/10 border border-[#0077B6]/20 rounded-xl p-6">
              <h3 className="font-bold text-white mb-3 flex items-center gap-2">
                <Key className="w-5 h-5 text-blue-400" />
                {t(lang,"keys.howToUse")}
              </h3>
              <ol className="space-y-2 text-sm text-slate-300 list-decimal list-inside">
                <li>{t(lang,"keys.claimStep1")}</li>
                <li>{t(lang,"keys.claimStep2")}</li>
                <li>{t(lang,"keys.claimStep3")}</li>
              </ol>
            </div>

            {/* Warning */}
            <div className="mt-6 bg-[var(--primary)]/10 border border-[#3BA7F2]/20 rounded-xl p-4">
              <p className="text-xs text-[var(--primary)]/80 leading-relaxed">
                ⚠️ <strong>{t(lang,"keys.claimNote")}</strong> {t(lang,"keys.claimWarn")}
              </p>
            </div>

            {/* Sau khi nhận key: bắt buộc có nút về mục Đã mua / mua tiếp */}
            <div className="mt-6 grid gap-2">
              <Link href="/history" className="w-full rounded-lg bg-[#0077B6] py-3 text-center font-semibold text-white transition-colors hover:bg-[#0096C7]">{t(lang,"purchase.goHistory")}</Link>
              <Link href="/store" className="w-full rounded-lg bg-slate-700 py-3 text-center font-semibold text-white transition-colors hover:bg-slate-600">{t(lang,"purchase.continueShopping")}</Link>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function ClaimKeyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-[#03045E] via-[#023E8A] to-[#03045E] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0077B6]/20 border-t-[#0077B6]"></div>
      </div>
    }>
      <ClaimKeyContent />
    </Suspense>
  );
}
