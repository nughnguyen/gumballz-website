"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Key, Check, Copy, AlertTriangle, ShieldCheck } from "lucide-react";
import { useLang, t } from "@/app/components/language";

function ReceiveKeyContent() {
  const lang = useLang();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyData, setKeyData] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!token) {
      setError(t(lang,"keys.receiveInvalid"));
      setLoading(false);
      return;
    }

    // Call API to claim key
    const verifyToken = async () => {
      try {
        const res = await fetch("/api/keys/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token })
        });
        const data = await res.json();

        if (data.success) {
          setKeyData(data.key);
        } else {
          setError(data.error || t(lang,"keys.receiveFail"));
        }
      } catch (err) {
        setError(t(lang,"keys.receiveConnErr"));
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [token]);

  const copyToClipboard = () => {
    if (keyData) {
      navigator.clipboard.writeText(keyData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--secondary)] flex items-center justify-center p-4">
      <div className="max-w-md w-full">
         <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[var(--surface)] rounded-[2rem] p-8 shadow-2xl border border-[var(--border-strong)] text-center"
         >
            {loading ? (
                <div className="py-12">
                    <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-[var(--muted)]">{t(lang,"keys.verifying")}</h2>
                    <p className="text-[var(--muted)] text-sm mt-2">{t(lang,"keys.waitMoment")}</p>
                </div>
            ) : error ? (
                <div className="py-8">
                    <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <AlertTriangle className="w-10 h-10 text-red-500" />
                    </div>
                    <h2 className="text-2xl font-black text-[var(--foreground)] mb-2">{t(lang,"keys.verifyFailed")}</h2>
                    <p className="text-red-500 font-medium mb-8 bg-[var(--error-bg)] p-3 rounded-xl border border-red-100">
                        {error}
                    </p>
                    <button onClick={() => router.push('/keys')} className="px-6 py-3 rounded-xl bg-[#0a2540] text-white font-bold hover:bg-slate-800 transition-colors">
                        {t(lang,"keys.backToKeys")}
                    </button>
                </div>
            ) : (
                <div className="py-4">
                     <div className="w-20 h-20 bg-[var(--success-bg)] rounded-full flex items-center justify-center mx-auto mb-6">
                        <ShieldCheck className="w-10 h-10 text-[var(--success)]" />
                    </div>
                    <h2 className="text-2xl font-black text-[var(--foreground)] mb-2">{t(lang,"keys.receiveSuccess")}</h2>
                    <p className="text-[var(--muted)] mb-8">{t(lang,"keys.receiveToday")}</p>

                    <div className="bg-[var(--secondary)] p-4 rounded-2xl border border-[var(--border-strong)] mb-8 relative group">
                        <p className="font-mono text-xl font-bold text-blue-600 break-all">{keyData}</p>
                        <button onClick={copyToClipboard} className="absolute top-2 right-2 p-2 rounded-lg hover:bg-[var(--surface)] transition-colors">
                            {copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5 text-[var(--muted)]" />}
                        </button>
                    </div>

                    <div className="flex flex-col gap-3">
                        <button onClick={copyToClipboard} className="w-full py-4 rounded-xl bg-blue-600 text-white font-black text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20">
                            {copied ? t(lang,"keys.copiedKeyUpper") : t(lang,"keys.copyKeyUpper")}
                        </button>
                        <button onClick={() => router.push('/keys')} className="w-full py-3 rounded-xl text-[var(--muted)] font-bold hover:bg-[var(--secondary)] transition-colors">
                            {t(lang,"keys.backHome")}
                        </button>
                    </div>
                </div>
            )}
         </motion.div>
         
         <p className="text-center text-[var(--muted)] text-xs mt-8 font-medium">
            Protected by GumballZ Security System
         </p>
      </div>
    </div>
  );
}

export default function ReceiveKeyPage() {
  const lang = useLang();
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--secondary)] flex items-center justify-center p-4">
        <div className="max-w-md w-full">
           <div className="bg-[var(--surface)] rounded-[2rem] p-12 shadow-2xl border border-[var(--border-strong)] text-center">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
              <h2 className="text-xl font-bold text-[var(--muted)]">{t(lang,"keys.loading")}</h2>
              <p className="text-[var(--muted)] text-sm mt-2">{t(lang,"keys.waitMoment")}</p>
           </div>
        </div>
      </div>
    }>
      <ReceiveKeyContent />
    </Suspense>
  );
}
