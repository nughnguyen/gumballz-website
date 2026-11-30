"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Copy, Check, ShieldCheck, Loader2, Clock, AlertCircle,
  CreditCard, Download, CheckCircle2, ArrowLeft, Coins, ExternalLink
} from "lucide-react";
import Link from "next/link";
import { extractPayosQrContent } from "@/app/utils/payosQrContent";
import { useLang, t } from "@/app/components/language";

const BANK = {
  id: "",
  account: "",
  name: "",
};

type ClaimStatusResponse = {
  createdAt?: number;
  serverTime?: number;
  status?: string;
  success?: boolean;
  claimCode?: string | null;
};

function DetailRow({ label, value, highlight = false, onCopy, copied, isMono = false }: {
  label: string; value: string; highlight?: boolean;
  onCopy?: () => void; copied?: boolean; isMono?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-[var(--muted)] text-xs font-bold uppercase">{label}</span>
        <div className="flex items-center gap-2">
          <span className={`font-bold ${highlight ? "text-[var(--primary)]" : "text-[var(--foreground)]"} ${isMono ? "font-mono" : ""}`}>
            {value}
          </span>
          {onCopy && (
            <button onClick={onCopy} className="p-2 hover:bg-[var(--secondary)] rounded-lg transition-colors">
              {copied ? <Check className="w-4 h-4 text-[var(--success)]" /> : <Copy className="w-4 h-4 text-[var(--muted)]" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PayContent() {
  const lang = useLang();
  const sp = useSearchParams();
  const orderId    = sp.get("orderId");
  const pluginCode = sp.get("code");
  const pluginAmount = sp.get("amount");

  const [timeLeft,   setTimeLeft]   = useState<number | null>(null);
  const [pollStatus, setPollStatus] = useState<"waiting" | "success" | "expired">("waiting");
  const [claimCode,  setClaimCode]  = useState<string | null>(null);
  const [copied,     setCopied]     = useState("");
  const [loadErr,    setLoadErr]    = useState("");
  const [firstFetchDone, setFirstFetchDone] = useState(false);
  const [bank, setBank] = useState(BANK);
  const [payosUrl, setPayosUrl] = useState("");
  const [payosQrCode, setPayosQrCode] = useState("");
  const [payosLoading, setPayosLoading] = useState(false);
  const [payosError, setPayosError] = useState("");

  // PayOS link is created ONLY when the buyer explicitly clicks the PayOS
  // button below — never automatically on page open, so opening the payment
  // page (and paying with the normal bank-transfer QR) does not consume
  // any PayOS quota.
  const requestPayosLink = async () => {
    if (!orderId || !pluginCode || payosLoading || payosUrl) return;
    setPayosLoading(true);
    setPayosError("");
    try {
      const response = await fetch("/api/payment/create-payos-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: orderId, content: pluginCode }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || t(lang, "pay.errPayosLink"));
      if (data.payable && typeof data.checkoutUrl === "string") {
        setPayosUrl(data.checkoutUrl);
        if (typeof data.qrCode === "string") setPayosQrCode(data.qrCode);
      }
    } catch (error: unknown) {
      setPayosError(error instanceof Error ? error.message : t(lang, "pay.payosNotReady"));
    } finally {
      setPayosLoading(false);
    }
  };
  const [manualReviewRequested, setManualReviewRequested] = useState(false);
  const [manualReviewBusy, setManualReviewBusy] = useState(false);
  const [manualReviewMessage, setManualReviewMessage] = useState("");

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/payment-details?orderId=${encodeURIComponent(orderId)}`, { cache: "no-store" })
      .then((res) => res.json()).then((data) => { if (data.success && data.banks[0]) setBank(data.banks[0]); })
      .catch(() => undefined);
  }, [orderId]);

  const amtNum = pluginAmount ? parseInt(pluginAmount) : 0;
  const formattedAmount = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amtNum);

  const qrUrl = pluginCode && pluginAmount
    ? `https://img.vietqr.io/image/${bank.id.toLowerCase()}-${bank.account}-payos.png?amount=${pluginAmount}&addInfo=${pluginCode}&accountName=${encodeURIComponent(bank.name)}`
    : null;

  // While the PayOS link is active, the content the buyer must type is the
  // FULL PayOS content from the QR (PayOS prepends its own matching
  // reference, e.g. "CS88RAYXYO6 GZ...") — not the plain site code.
  const displayCode = payosQrCode ? (extractPayosQrContent(payosQrCode) ?? pluginCode ?? "") : (pluginCode ?? "");

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  };

  const requestManualReview = async () => {
    if (!orderId || !pluginCode) return;
    setManualReviewBusy(true);
    setManualReviewMessage("");
    try {
      const response = await fetch("/api/payment/manual-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: orderId, content: pluginCode }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "coiz.errReview"));
      setManualReviewRequested(true);
      setManualReviewMessage(t(lang, "pay.reviewSentMc"));
    } catch (error) {
      setManualReviewMessage(error instanceof Error ? error.message : t(lang, "coiz.errReview"));
    } finally {
      setManualReviewBusy(false);
    }
  };
  const handleDownloadQR = async () => {
    if (!qrUrl) return;
    try {
      const blob = await fetch(qrUrl).then(r => r.blob());
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `QR-${pluginCode}-${pluginAmount}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  };

  // ── process API response ────────────────────────────────────────
  function processResponse(d: ClaimStatusResponse) {
    if (d.createdAt && d.serverTime) {
      const expiryMs = d.createdAt + 10 * 60 * 1000;
      const nowMs    = Date.now() + (d.serverTime - Date.now());
      const diff     = Math.max(0, expiryMs - nowMs);
      setTimeLeft(Math.floor(diff / 1000));
    }
    if (d.status === "expired") { setPollStatus("expired"); setTimeLeft(0); return; }
    if (d.success && d.status === "paid") {
      setClaimCode(d.claimCode ?? null);
      setPollStatus("success");
    }
  }

  // ── First fetch on mount (fixes F5 timer reset) ───────────────────
  useEffect(() => {
    if (!orderId && !pluginCode) return;
    const query = orderId ? `orderId=${orderId}` : `code=${pluginCode}`;
    fetch(`/api/minecraft/claim-status?${query}`)
      .then(r => r.json())
      .then(d => { processResponse(d); setFirstFetchDone(true); })
      .catch(() => { setFirstFetchDone(true); setLoadErr(t(lang, "pay.connErrShort")); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Countdown (only after first fetch) ───────────────────────────
  useEffect(() => {
    if (!firstFetchDone || pollStatus !== "waiting" || timeLeft === null || timeLeft <= 0) return;
    const t = setTimeout(() => setTimeLeft(p => (!p || p <= 1) ? (setPollStatus("expired"), 0) : p - 1), 1000);
    return () => clearTimeout(t);
  }, [firstFetchDone, timeLeft, pollStatus]);

  // ── Poll every 4 s ─────────────────────────────────────────────────
  useEffect(() => {
    if (!firstFetchDone || pollStatus !== "waiting") return;
    const query = orderId ? `orderId=${orderId}` : `code=${pluginCode}`;
    const iv = setInterval(async () => {
      try {
        const d = await fetch(`/api/minecraft/claim-status?${query}`).then(r => r.json());
        processResponse(d);
        if (d.status === "paid" || d.status === "expired") clearInterval(iv);
      } catch { /* ignore */ }
    }, 4000);
    return () => clearInterval(iv);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstFetchDone, pollStatus]);

  // ── No params ──────────────────────────────────────────────────────
  if (!orderId && !pluginCode) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center px-4">
        <div className="clay-card p-10 text-center max-w-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-black text-[var(--foreground)] mb-2">{t(lang, "pay.invalidPage")}</h2>
          <p className="text-[var(--muted)] mb-6">{t(lang, "pay.useNapthe")}</p>
          <Link href="/minecraft/store" className="clay-button flex items-center justify-center gap-2">
            <Coins className="w-4 h-4" /> {t(lang, "pay.goStore")}
          </Link>
        </div>
      </div>
    );
  }

  const isExpired = pollStatus === "expired";

  return (
    <div className="min-h-screen bg-[var(--background)] pt-6 pb-20 px-6">
      <div className="container mx-auto max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

          {/* ── Success State ─────────────────────────────────────── */}
          {pollStatus === "success" ? (
            <div className="max-w-[732px] mx-auto">
              <div className="clay-card p-10 text-center space-y-6">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="w-20 h-20 bg-[var(--success-bg)] border border-[var(--border-strong)] rounded-full flex items-center justify-center mx-auto shadow-[var(--elevation-card)]"
                >
                  <CheckCircle2 className="w-10 h-10 text-[var(--success)]" />
                </motion.div>
                <div>
                  <h2 className="text-2xl font-black text-[var(--foreground)] mb-2">{t(lang, "pay.success")}</h2>
                  <p className="text-[var(--muted)] font-medium">{t(lang, "pay.confirmed")}</p>
                </div>

                {claimCode && (
                  <div className="clay-card p-6 bg-gradient-to-br from-[var(--primary-light)] to-white space-y-4 text-left">
                    <div className="flex items-center gap-2 text-[var(--primary)] font-bold">
                      <Coins className="w-5 h-5" /> {t(lang, "pay.yourClaimCode")}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-grow bg-[var(--secondary)] border border-[var(--border-strong)] p-4 rounded-xl font-mono text-lg font-black text-[var(--foreground)] shadow-[var(--elevation-card)]">
                        {claimCode}
                      </div>
                      <button
                        onClick={() => handleCopy(claimCode, "c")}
                        className="p-4 bg-[var(--primary)] border border-[var(--border-strong)] rounded-xl text-white shadow-[var(--elevation-card)] hover:shadow-[var(--elevation-card)] hover:translate-x-px hover:translate-y-px transition-all"
                      >
                        {copied === "c" ? <Check /> : <Copy />}
                      </button>
                    </div>
                    <div className="bg-[#0a2540] rounded-xl p-3 text-center">
                      <code className="text-cyan-300 font-mono text-sm">
                        /napthe redeem <span className="text-[var(--primary)] font-black">{claimCode}</span>
                      </code>
                    </div>
                    <p className="text-xs text-[var(--muted)] font-bold text-center">{t(lang, "pay.enterCommand")}</p>
                  </div>
                )}

                {!claimCode && (
                  <div className="p-4 bg-[var(--success-bg)] border-2 border-[var(--border-strong)] rounded-xl">
                    <p className="text-[var(--success)] font-semibold text-sm">{t(lang, "pay.coinsCredited")}</p>
                  </div>
                )}

                <Link href="/store" className="clay-button flex items-center justify-center gap-2">
                  <ArrowLeft className="w-4 h-4" /> {t(lang, "pay.topupMore")}
                </Link>
              </div>
            </div>
          ) : (
            /* ── Waiting / Expired State ────────────────────────────── */
            <>
              {/* 2-column grid: QR left | Bank info right */}
              <div className="grid lg:grid-cols-2 gap-8 items-start max-w-[732px] mx-auto">

                {/* Left: QR Code */}
                <div className="space-y-4">
                  <div className="clay-card p-8 space-y-4">
                    <h3 className="font-black text-[var(--foreground)] text-lg text-center flex items-center justify-center gap-2">
                      <CreditCard className="w-5 h-5 text-[var(--primary)]" />
                      {t(lang, "pay.qrTitle")}
                    </h3>

                    {qrUrl ? (
                      <>
                        <motion.div
                          className="relative"
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.3 }}
                        >
                          <div className={`p-4 bg-[var(--surface)] border border-[var(--border-strong)] rounded-2xl shadow-[var(--elevation-card)] hover:shadow-[var(--elevation-card)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all cursor-pointer ${isExpired ? "opacity-20 grayscale" : ""}`}>
                            <img src={qrUrl} alt={t(lang, "pay.qrAlt")} className="w-full h-auto object-contain" />
                          </div>
                          {isExpired && (
                            <motion.div
                              className="absolute inset-0 flex items-center justify-center"
                              initial={{ scale: 0, rotate: 0 }}
                              animate={{ scale: 1, rotate: -12 }}
                              transition={{ type: "spring", stiffness: 200 }}
                            >
                              <span className="bg-[var(--error-bg)] text-white font-black px-6 py-3 rounded-xl border border-[var(--border-strong)] shadow-[var(--elevation-card)] tracking-widest">
                                {t(lang, "pay.expired")}
                              </span>
                            </motion.div>
                          )}
                        </motion.div>

                        {!isExpired && (
                          <motion.button
                            onClick={handleDownloadQR}
                            whileHover={{ scale: 1.02, y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            className="w-full py-3 bg-[var(--secondary)] border border-[var(--border-strong)] rounded-xl font-bold text-[var(--foreground)] shadow-[var(--elevation-card)] hover:shadow-[var(--elevation-card)] hover:translate-x-px hover:translate-y-px transition-all flex items-center justify-center gap-2"
                          >
                            <Download className="w-4 h-4" /> {t(lang, "pay.downloadQr2")}
                          </motion.button>
                        )}
                      </>
                    ) : (
                      <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Bank / Transfer Info */}
                <div className={`clay-card p-5 space-y-6 ${isExpired ? "opacity-30" : ""}`}>
                  <h3 className="font-black text-[var(--foreground)] text-lg flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[var(--primary)]" />
                    {t(lang, "pay.bankInfoTitle")}
                  </h3>

                  {payosUrl && <div className="border border-[var(--border-strong)] bg-[var(--primary-light)] p-4 shadow-[var(--elevation-card)]"><p className="text-sm font-black">{t(lang, "pay.payosAuto")}</p><p className="mt-1 text-xs font-semibold">{t(lang, "pay.payosNapas")}</p><button type="button" onClick={() => location.assign(payosUrl)} className="clay-button mt-3 w-full">{t(lang, "pay.openPayos")} <ExternalLink size={15}/></button></div>}
                  {!payosUrl && !isExpired && <button type="button" onClick={() => void requestPayosLink()} disabled={payosLoading} className="clay-button w-full disabled:opacity-60">{payosLoading ? <>{t(lang, "pay.connectingPayos")} <Loader2 className="w-4 h-4 animate-spin" /></> : <>{t(lang, "pay.payViaPayos")} <ExternalLink size={15} /></>}</button>}
                  {payosError && <p role="status" className="border-2 border-[var(--border-strong)] bg-[var(--background)] p-3 text-xs font-bold">{payosError}{t(lang, "pay.payosErrSuffix")}</p>}
                  <div className="space-y-4">
                    <DetailRow label={t(lang, "pay.bank")}     value={bank.id}      />
                    <DetailRow label={t(lang, "pay.holder")} value={bank.name}    />
                    <DetailRow
                      label={t(lang, "pay.accountNo")}
                      value={bank.account}
                      onCopy={() => handleCopy(bank.account, "acc")}
                      copied={copied === "acc"}
                      isMono
                    />

                    <div className="border-t-2 border-dashed border-[var(--border-strong)] pt-4">
                      <DetailRow
                        label={t(lang, "pay.contentShort")}
                        value={displayCode}
                        highlight
                        onCopy={() => handleCopy(displayCode, "code")}
                        copied={copied === "code"}
                        isMono
                      />
                      {payosQrCode && <p className="mt-2 text-xs font-semibold text-[var(--muted)]">{t(lang, "pay.payosCodeNote")}</p>}
                      <div className="mt-2 p-3 bg-[var(--error-bg)] border-2 border-[var(--border-strong)] rounded-xl">
                        <p className="text-xs text-red-700 font-bold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" />
                          {t(lang, "pay.exactContentMc")}
                        </p>
                      </div>
                    </div>

                    {manualReviewRequested ? <p role="status" className="border border-[var(--border-strong)] bg-[var(--background)] p-3 text-sm font-bold">{t(lang, "pay.waitingAdminMc")}</p> : <button type="button" disabled={manualReviewBusy} onClick={() => void requestManualReview()} className="clay-button clay-button-wrap w-full disabled:opacity-60">{manualReviewBusy ? t(lang, "pay.sendingRequest") : t(lang, "pay.otherBankReview")}</button>}
                    {manualReviewMessage && <p role="status" className="text-xs font-bold">{manualReviewMessage}</p>}
                  </div>

                  <div className="text-center pt-2">
                    {isExpired ? (
                      <div className="inline-flex items-center gap-2 text-[var(--error)] font-bold">
                        <AlertCircle className="w-5 h-5" />
                        <span className="text-sm">{t(lang, "pay.orderExpired")}</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-2 text-[var(--muted)] font-bold">
                        <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                        <span className="text-sm">{t(lang, "pay.waitingPayment")}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Amount Banner - Full width */}
              <div className="clay-card p-6 bg-linear-to-br from-[#48CAE4] to-[#0077B6] relative overflow-hidden max-w-[732px] mx-auto">
                <div className="relative z-10 flex items-center justify-center gap-8">
                  <div className="text-center">
                    <div className="text-[var(--foreground)]/60 text-xs font-black uppercase tracking-wider mb-1">{t(lang, "pay.amountToPay")}</div>
                    <div className="text-4xl md:text-5xl font-black text-[var(--foreground)]">{formattedAmount}</div>
                  </div>

                  {timeLeft !== null && (
                    <div className="flex items-center gap-2 bg-white/30 backdrop-blur-md px-4 py-3 rounded-full border-2 border-[var(--border-strong)]/10">
                      <Clock className={`w-4 h-4 ${timeLeft < 60 ? "text-[var(--error)] animate-pulse" : "text-[var(--foreground)]"}`} />
                      <span className="text-xs font-bold text-[var(--foreground)]/60">{t(lang, "pay.expiresIn")}</span>
                      <span className="font-mono font-black text-[var(--foreground)] text-lg">{formatTime(timeLeft)}</span>
                    </div>
                  )}
                </div>
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
              </div>
            </>
          )}
        </motion.div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <div className="clay-card inline-block px-6 py-3">
            <p className="text-[var(--muted)] text-xs font-mono">
              {t(lang, "pay.orderCode")}<span className="text-[var(--foreground)] font-bold">{pluginCode}</span>
            </p>
          </div>
        </div>

        {loadErr && (
          <p className="text-center text-sm text-red-500 mt-4 font-bold">{loadErr}</p>
        )}
      </div>
    </div>
  );
}

export default function MinecraftPayPage() {
  const lang = useLang();
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
        <div className="clay-card px-8 py-4">
          <div className="flex items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
            <span className="font-bold text-[var(--foreground)]">{t(lang, "pay.loading")}</span>
          </div>
        </div>
      </div>
    }>
      <PayContent />
    </Suspense>
  );
}
