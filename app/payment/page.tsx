"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  Clock,
  Key,
  ExternalLink,
  CreditCard,
  AlertCircle,
  Download
} from "lucide-react";
import Link from 'next/link';
import { supabase } from "@/app/utils/supabaseClient";
import PurchaseSuccessDialog from "@/app/components/PurchaseSuccessDialog";
import { extractPayosQrContent } from "@/app/utils/payosQrContent";
import { useLang, t } from "@/app/components/language";

const BANK_1 = {
  id: "",
  account: "",
  name: "",
  icon: "🏦"
};

const BANK_2 = {
  id: "",
  account: "",
  name: "",
  icon: "🏦"
};

const BANKS = [BANK_1];
if (BANK_2.id && BANK_2.account) {
  BANKS.push(BANK_2 as typeof BANK_1);
}

const MOMO_PHONE = "";

function PaymentCard() {
  const lang = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const amount = searchParams.get("amount") || "0";
  const content = searchParams.get("content") || "UNKNOWN";
  const method = searchParams.get("method") || "Banking";
  const expiryParam = searchParams.get("expiry");
  const txId = searchParams.get("txId");

  const [copied, setCopied] = useState("");
  const [status, setStatus] = useState("pending");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [selectedBank, setSelectedBank] = useState({ ...BANK_1, note: "", automatic: true });
  const [banks, setBanks] = useState<Array<typeof BANK_1 & { note?: string; automatic?: boolean }>>(BANKS);
  const [momoPhone, setMomoPhone] = useState(MOMO_PHONE);
  const [manualReviewRequested, setManualReviewRequested] = useState(false);
  const [manualReviewBusy, setManualReviewBusy] = useState(false);
  const [manualReviewMessage, setManualReviewMessage] = useState("");
  const [payosCheckoutUrl, setPayosCheckoutUrl] = useState("");
  const [payosQrCode, setPayosQrCode] = useState("");
  const [payosLoading, setPayosLoading] = useState(false);
  const [payosError, setPayosError] = useState("");
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [dialogDownloadable, setDialogDownloadable] = useState(false);
  const [dialogFulfillment, setDialogFulfillment] = useState<string | null>(null);

  useEffect(() => {
    if (!txId) return;
    fetch(`/api/payment-details?id=${encodeURIComponent(txId)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) return;
        const available = data.banks.map((bank: { id: string; account: string; name: string; note?: string; automatic?: boolean }) => ({ ...bank, icon: "🏦" }));
        setBanks(available);
        if (available[0]) setSelectedBank({ ...available[0], note: available[0].note || "", automatic: available[0].automatic !== false });
        setMomoPhone(data.momoPhone || "");
      }).catch(() => undefined);
  }, [txId]);

  useEffect(() => {
    if (!txId || !selectedBank.account) return;
    void fetch("/api/payment-details", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: txId, content, bankId: selectedBank.id, account: selectedBank.account, name: selectedBank.name, note: selectedBank.note || "", automatic: selectedBank.automatic !== false }) });
  }, [txId, content, selectedBank]);

  // PayOS link is created ONLY when the buyer explicitly clicks the PayOS
  // button below — never automatically on page open, so opening the payment
  // page (and paying with the normal bank-transfer QR) does not consume
  // any PayOS quota.
  const requestPayosLink = async () => {
    if (!txId || method !== "Banking" || payosLoading || payosCheckoutUrl) return;
    setPayosLoading(true);
    setPayosError("");
    try {
      const response = await fetch("/api/payment/create-payos-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: txId, content }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || t(lang, "pay.errPayosPayment"));
      if (data.payable && typeof data.checkoutUrl === "string") {
        setPayosCheckoutUrl(data.checkoutUrl);
        if (typeof data.qrCode === "string") setPayosQrCode(data.qrCode);
      }
    } catch (error: unknown) {
      setPayosError(error instanceof Error ? error.message : t(lang, "pay.payosNotReady"));
    } finally {
      setPayosLoading(false);
    }
  };

  // License ung dung (AI Studio / TikTok Shop Manager): key lay qua
  // /api/app-licenses/status bang activation token luu o sessionStorage
  // luc tao don — ke ca khi mua khong dang nhap (check-transaction chi
  // tra key cho chu don da dang nhap).
  const resolveAppLicenseKey = useCallback(async (transactionId: string, existingKey?: string) => {
    if (existingKey) return existingKey;
    const token = sessionStorage.getItem(`gbz-app-license:${transactionId}`);
    if (!token) return null;
    try {
      const response = await fetch(`/api/app-licenses/status?id=${encodeURIComponent(transactionId)}`, {
        headers: { 'x-activation-token': token },
        cache: 'no-store',
      });
      const result = await response.json();
      if (response.ok && result.success && typeof result.key === 'string') {
        sessionStorage.removeItem(`gbz-app-license:${transactionId}`);
        return result.key as string;
      }
    } catch { /* app license can be polled again after payment settles */ }
    return null;
  }, []);

  // Persistence check on mount
  useEffect(() => {
    async function checkInitialStatus() {
        if (!txId && !content) return;
        try {
            const queryParam = txId ? `id=${txId}` : `content=${content}`;
            const { data: sessionData } = await supabase.auth.getSession();
            const headers = new Headers();
            if (sessionData.session) headers.set("Authorization", `Bearer ${sessionData.session.access_token}`);
            const res = await fetch(`/api/check-transaction?${queryParam}`, { headers, cache: "no-store" });
            const data = await res.json();
            if (data.success) {
                setStatus("success");
                if (typeof data.type === "string") {
                    // Giong luong poll: don san pham / acc game / acc ngoai thi mo hop
                    // thoai thanh cong (Tai ngay / Ve trang da mua / Tiep tuc mua sam).
                    if (["product", "game_account", "game_account_offer_purchase", "external_game_account"].includes(data.type)) setShowSuccessDialog(true);
                }
                if (typeof data.fulfillment === "string") setDialogFulfillment(data.fulfillment);
                if (data.downloadable === true) setDialogDownloadable(true);
                if (data.key) setGeneratedKey(data.key);
                else if (data.type === 'app_license' && txId) {
                    const key = await resolveAppLicenseKey(txId);
                    if (key) setGeneratedKey(key);
                }
            } else if (data.status === 'expired') {
                setIsExpired(true);
            }
            if (data.manualReviewRequested) setManualReviewRequested(true);
        } catch (e) {
            console.error("Initial check error:", e);
        }
    }
    checkInitialStatus();
  }, [txId, content, resolveAppLicenseKey]);

  useEffect(() => {
    const providerParam = searchParams.get("provider");
    if (providerParam === "sepay" && banks.length > 1) {
        setSelectedBank({ ...banks[1], note: banks[1].note || "", automatic: banks[1].automatic !== false });
    }
  }, [searchParams, banks]);

  const amountNum = parseInt(amount);
  const formattedAmount = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amountNum);

  const qrUrl =
    payosQrCode && selectedBank.automatic !== false
      ? `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(payosQrCode)}`
      : method === "Momo"
      ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=2|99|${momoPhone}|${selectedBank.name}|0|0|0|${amountNum}|${content}|transfer_myqr`
      : `https://img.vietqr.io/image/${selectedBank.id.toLowerCase()}-${selectedBank.account}-payos.png?amount=${amount}&addInfo=${content}&accountName=${encodeURIComponent(selectedBank.name)}`;

  // While the PayOS link is active, the content the buyer must type is the
  // FULL PayOS content from the QR (PayOS prepends its own matching
  // reference, e.g. "CS88RAYXYO6 GZ...") — not the plain site code.
  const displayContent = payosQrCode ? (extractPayosQrContent(payosQrCode) ?? content) : content;

  // Sau khi thanh toan xong KHONG tu nhay trang nua (ke ca key / nap tien):
  // trang thanh cong da co san nut Ve trang da mua / Tiep tuc mua sam de
  // khach tu chon — tu nhay sau 1.2s lam khach khong kip bam nut.

  async function downloadFromPayment() {
    if (!txId) return;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const response = await fetch(`/api/product-download?transactionId=${encodeURIComponent(txId)}`, { headers: { Authorization: `Bearer ${sessionData.session?.access_token || ""}` }, cache: "no-store" });
      const result = await response.json();
      if (result.success && result.url) window.location.assign(result.url);
    } catch { /* nút tải chỉ hiện khi có file nên lỗi ở đây rất hiếm */ }
  }

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopied(field);
    setTimeout(() => setCopied(""), 2000);
  };

  const handleDownloadQR = async () => {
    try {
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `QR-${content}-${amount}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  useEffect(() => {
    if (!expiryParam || status === "success") return;
    let expiryTime = parseInt(expiryParam);
    if (expiryTime < 10000000000) expiryTime *= 1000;

    const timer = setInterval(() => {
      const diff = expiryTime - Date.now();
      if (diff <= 0) {
        setTimeLeft(0);
        setIsExpired(true);
        clearInterval(timer);
      } else {
        setTimeLeft(Math.floor(diff / 1000));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expiryParam, status]);

  useEffect(() => {
    if ((!txId && (!content || content === "UNKNOWN")) || status === "success") return;
    const interval = setInterval(async () => {
      try {
        const queryParam = txId ? `id=${txId}` : `content=${content}`;
        const { data: sessionData } = await supabase.auth.getSession();
        const headers = new Headers();
        if (sessionData.session) headers.set("Authorization", `Bearer ${sessionData.session.access_token}`);
        const res = await fetch(`/api/check-transaction?${queryParam}`, { headers, cache: "no-store" });
        const data = await res.json();
        if (data.success) {
          setStatus("success");
          if (typeof data.type === "string") {
            if (["product", "game_account", "game_account_offer_purchase", "external_game_account"].includes(data.type)) setShowSuccessDialog(true);
          }
          if (typeof data.fulfillment === "string") setDialogFulfillment(data.fulfillment);
          if (data.downloadable === true) setDialogDownloadable(true);
          if (data.key) setGeneratedKey(data.key);
          else if (data.type === 'app_license' && txId) {
            const key = await resolveAppLicenseKey(txId);
            if (key) setGeneratedKey(key);
          }
          clearInterval(interval);
        } else if (data.manualReviewRequested) {
          setManualReviewRequested(true);
        }
      } catch (e) { console.error(e); }
    }, 5000);
    return () => clearInterval(interval);
  }, [content, txId, isExpired, status, resolveAppLicenseKey]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  async function requestManualReview() {
    if (!txId) return;
    setManualReviewBusy(true);
    setManualReviewMessage("");
    try {
      const response = await fetch("/api/payment/manual-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: txId, content }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "coiz.errReview"));
      setManualReviewRequested(true);
      setManualReviewMessage(t(lang, "pay.reviewSentMain"));
    } catch (error) {
      setManualReviewMessage(error instanceof Error ? error.message : t(lang, "pay.errReviewRetry"));
    } finally {
      setManualReviewBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] pt-6 pb-20 px-6">
      <div className="container mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Content Grid - 2 Columns: QR + Payment Info */}
          <div className="clay-card grid w-full min-w-0 gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(280px,0.75fr)_minmax(0,1.8fr)] lg:gap-8">
            {/* Left Column: QR + Download Button (khi thanh cong thi trai rong, can giua) */}
            <div className={status === "success" ? "mx-auto w-full max-w-2xl lg:col-span-2" : "min-w-0"}>
              {/* QR Code Card */}
              <div className="w-full min-w-0">
                {status === "success" ? (
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-6 text-center"
                  >
                    <div className="w-20 h-20 bg-[var(--success-bg)] border border-[var(--border-strong)] rounded-full flex items-center justify-center mx-auto shadow-[var(--elevation-card)]">
                      <Check className="w-10 h-10 text-[var(--success)]" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-[var(--foreground)] mb-2">{t(lang, "pay.success")}</h2>
                      <p className="text-[var(--muted)] font-medium">{t(lang, "pay.confirmed")}</p>
                    </div>

                    {generatedKey && (
                      <div className="rounded-2xl border-2 border-purple-300 bg-[var(--surface)] p-5 text-left shadow-[var(--elevation-card)] sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="flex items-center gap-2 font-black text-[#a855f7]">
                            <Key className="h-5 w-5" /> {t(lang, "pay.yourVipKey")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(generatedKey, "gen-key")}
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#a855f7] px-4 py-2 text-sm font-black text-white shadow-[var(--elevation-card)] transition hover:brightness-110"
                          >
                            {copied === "gen-key" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            {copied === "gen-key" ? t(lang, "keys.copied") : t(lang, "keys.copyKey")}
                          </button>
                        </div>
                        <p className="mt-4 break-all rounded-xl bg-[var(--background)] p-4 font-mono text-sm font-bold leading-6 text-[var(--foreground)] ring-1 ring-[var(--border-strong)]">
                          {generatedKey}
                        </p>
                        <p className="mt-3 text-xs font-bold text-[var(--muted)]">{t(lang, "pay.pasteToActivate")}</p>
                      </div>
                    )}
                    <Link href="/" className="clay-button w-full flex items-center justify-center gap-2">
                      {t(lang, "keys.home")} <ExternalLink className="w-5 h-5" />
                    </Link>
                    <Link href="/history" className="clay-button w-full flex items-center justify-center gap-2">
                      {t(lang, "purchase.goHistory")} <ExternalLink className="w-5 h-5" />
                    </Link>
                    <Link href="/store" className="clay-button w-full flex items-center justify-center gap-2">
                      {t(lang, "purchase.continueShopping")} <ExternalLink className="w-5 h-5" />
                    </Link>
                  </motion.div>
                ) : (
                  <div className="space-y-4">
                    <h3 className="font-black text-[var(--foreground)] text-lg text-center flex items-center justify-center gap-2">
                      <CreditCard className="w-5 h-5 text-[var(--primary)]" />
                      {t(lang, "pay.qrTitle")}
                    </h3>
                    <p className="text-center text-xs font-black uppercase tracking-wide text-[var(--primary)]">{payosQrCode && selectedBank.automatic !== false ? t(lang, "pay.qrPayos") : t(lang, "pay.qrBank")}</p>
                    <motion.div
                      className="relative"
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div
                        className={`p-4 bg-[var(--surface)] border border-[var(--border-strong)] rounded-2xl shadow-[var(--elevation-card)] hover:shadow-[var(--elevation-card)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all cursor-pointer ${isExpired ? "opacity-20 grayscale" : ""}`}
                      >
                        <img src={qrUrl} alt="QR" className="mx-auto aspect-square w-full max-w-[360px] object-contain" />
                      </div>
                      {isExpired && (
                        <motion.div
                          className="absolute inset-0 flex items-center justify-center"
                          initial={{ scale: 0, rotate: 0 }}
                          animate={{ scale: 1, rotate: -12 }}
                          transition={{ type: "spring", stiffness: 200 }}
                        >
                          <span className="bg-[var(--error-bg)] text-white font-black px-6 py-3 rounded-xl border border-[var(--border-strong)] shadow-[var(--elevation-card)] tracking-widest">{t(lang, "pay.expired")}</span>
                        </motion.div>
                      )}
                    </motion.div>

                    {/* Download QR Button */}
                    {!isExpired && (
                      <motion.button
                        onClick={handleDownloadQR}
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full py-3 bg-[var(--secondary)] border border-[var(--border-strong)] rounded-xl font-bold text-[var(--foreground)] shadow-[var(--elevation-card)] hover:shadow-[var(--elevation-card)] hover:translate-x-px hover:translate-y-px transition-all flex items-center justify-center gap-2"
                      >
                        <Download className="w-4 h-4" />
                        {t(lang, "pay.downloadQr2")}
                      </motion.button>
                    )}
                  </div>
                )}
              </div>
{status !== "success" && (
            <div className="grid min-w-0 gap-3 border-t-2 border-dashed border-slate-300 pt-4 sm:grid-cols-2 ">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wide text-[var(--muted)]">{t(lang, "pay.amountToPay")}</p>
                <p className="break-words text-xl font-black leading-tight text-[var(--primary)]">{formattedAmount}</p>
              </div>
              {timeLeft !== null && (
                <div className="flex min-w-0 items-center gap-2 sm:justify-self-end">
                  <Clock className={`h-4 w-4 ${timeLeft < 60 ? "animate-pulse text-[var(--error)]" : "text-[var(--primary)]"}`} />
                  <div><p className="text-[10px] font-bold text-[var(--muted)]">{t(lang, "pay.expiresInShort")}</p><p className="font-mono text-lg font-black leading-tight">{formatTime(timeLeft)}</p></div>
                </div>
              )}
                        </div>

              )}
            </div>
            {/* Right Column: Payment Details */}
            {status !== "success" && (
              <div className={`h-full min-w-0 space-y-5 break-words ${isExpired ? "opacity-30" : ""}`}>
                <h3 className="font-black text-[var(--foreground)] text-lg flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[var(--primary)]" />
                  {t(lang, "pay.bankInfoTitle")}
                </h3>

                {payosCheckoutUrl && selectedBank.automatic !== false && <div className="border border-[var(--border-strong)] bg-[var(--primary-light)] p-4 shadow-[var(--elevation-card)]"><p className="text-sm font-black">{t(lang, "pay.payosAuto")}</p><p className="mt-1 text-xs font-semibold">{t(lang, "pay.payosNapasTx")}</p><button type="button" onClick={() => location.assign(payosCheckoutUrl)} className="clay-button mt-3 w-full">{t(lang, "pay.openPayosPage")} <ExternalLink size={16}/></button></div>}
                {!payosCheckoutUrl && method === "Banking" && selectedBank.automatic !== false && <button type="button" onClick={() => void requestPayosLink()} disabled={payosLoading} className="clay-button w-full disabled:opacity-60">{payosLoading ? <>{t(lang, "pay.connectingPayos")} <Loader2 className="w-4 h-4 animate-spin" /></> : <>{t(lang, "pay.payViaPayos")} <ExternalLink size={16} /></>}</button>}
                {payosError && <p role="status" className="border-2 border-[var(--border-strong)] bg-[var(--background)] p-3 text-xs font-bold">{payosError}{t(lang, "pay.payosErrSuffix2")}</p>}

                <div className="min-w-0 space-y-4">
                  {banks.length > 1 && <select aria-label={t(lang, "pay.chooseAccount")} value={selectedBank.account} onChange={(event) => { const bank = banks.find((item) => item.account === event.target.value); if (bank) setSelectedBank({ ...bank, note: bank.note || "", automatic: bank.automatic !== false }); }} className="w-full border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-bold">{banks.map((bank) => <option key={`${bank.id}-${bank.account}`} value={bank.account}>{bank.id} · {bank.account} · {bank.name}</option>)}</select>}{selectedBank.note && <p className="border-2 border-cyan-300 bg-cyan-50 p-3 text-sm font-semibold">{selectedBank.note}</p>}<p className="text-xs font-black uppercase">{selectedBank.automatic === false ? t(lang, "pay.manualAccount") : t(lang, "pay.autoTx")}</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <div className="min-w-0 border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2"><DetailRow label={t(lang, "pay.bank")} value={selectedBank.id} stacked /></div>

                    <div className="min-w-0 border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2"><DetailRow label={t(lang, "pay.holder")} value={selectedBank.name} stacked /></div>
                  <div className="min-w-0 border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2"><DetailRow
                    label={t(lang, "pay.accountNo")}
                    value={selectedBank.account}
                    onCopy={() => handleCopy(selectedBank.account, "acc")}
                    copied={copied === "acc"}
                    isMono stacked /></div>
                  </div>
                  <div className="grid gap-3 border-t-2 border-dashed border-[var(--border-strong)] pt-4 xl:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)] xl:items-start">
                    <div className="min-w-0">
                    <DetailRow
                      label={t(lang, "pay.contentShort")}
                      value={displayContent}
                      highlight
                      onCopy={() => handleCopy(displayContent, "content")}
                      copied={copied === "content"}
                      isMono
                    />
                    {payosQrCode && selectedBank.automatic !== false && <p className="mt-2 text-xs font-semibold text-[var(--muted)]">{t(lang, "pay.payosCodeNote")}</p>}
                    </div><div className="p-3 bg-[var(--error-bg)] border-2 border-[var(--border-strong)] rounded-xl">
                      <p className="text-xs text-red-700 font-bold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        {t(lang, "pay.exactContentMain")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center pt-4">
                  <div className="inline-flex items-center gap-2 text-[var(--muted)] font-bold">
                    <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                    <span className="text-sm">{t(lang, "pay.waitingPayment")}</span>
                  </div>
                </div>

                {txId && method === "Banking" && !status.startsWith("success") && <div className="border-t-2 border-dashed border-slate-300 pt-4">
                  {manualReviewRequested ? <div role="status" aria-live="polite" className="border border-[var(--border-strong)] bg-[var(--background)] p-4 shadow-[var(--elevation-card)]"><p className="font-black">{t(lang, "pay.waitingAdminTitle")}</p><p className="mt-1 text-sm font-semibold">{t(lang, "pay.waitingAdminDesc")}</p></div> : <button type="button" disabled={manualReviewBusy} onClick={() => void requestManualReview()} className="clay-button mt-3 w-full disabled:opacity-60">{manualReviewBusy ? t(lang, "pay.sendingRequest") : t(lang, "pay.iPaidReview")}</button>}
                  {manualReviewMessage && <p role="status" className="mt-2 text-sm font-bold">{manualReviewMessage}</p>}
                  {manualReviewRequested && <Link href="/account" className="mt-3 inline-flex items-center gap-1 text-sm font-black underline">{t(lang, "pay.trackInAccount")} <ExternalLink size={14}/></Link>}
                </div>}
              </div>
            )}

          </div>

        </motion.div>

        {/* Footer Note */}
        <div className="mt-8 text-center">
          <div className="clay-card inline-block px-6 py-3">
            <p className="text-[var(--muted)] text-xs font-mono">
              Transaction ID: <span className="text-[var(--foreground)] font-bold">{content}</span>
            </p>
          </div>
        </div>
      </div>
      {showSuccessDialog && <PurchaseSuccessDialog open={showSuccessDialog} onClose={() => { setShowSuccessDialog(false); router.push("/store"); }} orderCode={content !== "UNKNOWN" ? content : undefined} amount={Number(amount) || undefined} pendingManual={dialogFulfillment === "manual"} download={dialogDownloadable && txId ? { label: t(lang, "purchase.downloadNow"), onDownload: () => void downloadFromPayment() } : null} />}
    </div>
  );
}

function DetailRow({ label, value, highlight = false, onCopy, copied, isMono = false, stacked = false }: {
  label: string;
  value: string;
  highlight?: boolean;
  onCopy?: () => void;
  copied?: boolean;
  isMono?: boolean;
  stacked?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className={`flex min-w-0 gap-2 ${stacked ? "flex-col items-start" : "items-center justify-between"}`}>
        <span className="shrink-0 text-[var(--muted)] text-xs font-bold uppercase">{label}</span>
        <div className={`flex min-w-0 items-center gap-2 ${stacked ? "w-full" : ""}`}>
          <span className={`min-w-0 break-all font-bold ${stacked ? "flex-1 text-left" : "text-right"} ${highlight ? "text-[var(--primary)]" : "text-[var(--foreground)]"} ${isMono ? "font-mono" : ""}`}>
            {value}
          </span>
          {onCopy && (
            <button
              onClick={onCopy}
              className="p-2 hover:bg-[var(--secondary)] rounded-lg transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-[var(--success)]" /> : <Copy className="w-4 h-4 text-[var(--muted)]" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  const lang = useLang();
  return <Suspense fallback={
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
      <div className="clay-card px-8 py-4">
        <div className="flex items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
          <span className="font-bold text-[var(--foreground)]">{t(lang, "pay.loading")}</span>
        </div>
      </div>
    </div>
  }><PaymentCard /></Suspense>;
}
