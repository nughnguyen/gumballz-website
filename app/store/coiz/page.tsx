"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { 
  Coins, 
  ArrowRight, 
  Settings, 
  Loader2,
  CheckCircle2,
  HelpCircle,
  X,
  User,
  ExternalLink,
  Copy,
  Check,
  Star,
  Gamepad2,
  MessageSquare
} from "lucide-react";
import { extractPayosQrContent } from "@/app/utils/payosQrContent";
import { useLang, t, tf } from "@/app/components/language";

// ── Minecraft Constants ───────────────────────────────────────
const MC_PACKAGES = [
  { id: "20k", label: "20.000đ", vnd: 20000, xu: 20000, bonus: 0 },
  { id: "50k", label: "50.000đ", vnd: 50000, xu: 50000, bonus: 0 },
  { id: "100k", label: "100.000đ", vnd: 100000, xu: 110000, bonus: 10 },
  { id: "200k", label: "200.000đ", vnd: 200000, xu: 240000, bonus: 20 },
  { id: "500k", label: "500.000đ", vnd: 500000, xu: 650000, bonus: 30 },
];

const MC_AUTO_RANKS = [
  { vnd: 50000, rank: "VIP", color: "#f59e0b" },
  { vnd: 150000, rank: "VIP+", color: "#f97316" },
  { vnd: 350000, rank: "LEGEND", color: "#ef4444" },
  { vnd: 700000, rank: "GOD", color: "#a855f7" },
];

type McStep = "form" | "qr" | "done";

interface McOrderInfo {
  orderId: string;
  orderCode: string;
  amount: number;
  rewardXu: number;
  playerName: string;
  qrUrl: string;
  expiry: number;
  bankId: string;
  accountNo: string;
  accountName: string;
}

// ── Shared Components ─────────────────────────────────────────
function Row({ label, value, mono = false, highlight = false, onCopy, copied }: {
  label: string; value: string; mono?: boolean; highlight?: boolean;
  onCopy?: () => void; copied?: boolean;
}) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[var(--muted)] font-bold text-xs uppercase">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`font-bold ${mono ? "font-mono" : ""} ${highlight ? "text-[var(--primary)]" : "text-[var(--foreground)]"}`}>{value}</span>
        {onCopy && (
          <button onClick={onCopy} className="p-1.5 hover:bg-[var(--secondary)] rounded-lg transition-colors">
            {copied ? <Check className="w-4 h-4 text-[var(--success)]" /> : <Copy className="w-4 h-4 text-[var(--muted)]" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function StorePage() {
  const lang = useLang();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"discord" | "minecraft">("discord");
  const [loading, setLoading] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState("");

  // Discord State
  const [discordId, setDiscordId] = useState("");
  const [discordAmount, setDiscordAmount] = useState("");

  // Minecraft State
  const [mcPlayerName, setMcPlayerName] = useState("");
  const [mcSelectedPkg, setMcSelectedPkg] = useState<typeof MC_PACKAGES[0] | null>(null);
  const [mcCustomAmount, setMcCustomAmount] = useState("");
  const [mcUseCustom, setMcUseCustom] = useState(false);
  const [mcStep, setMcStep] = useState<McStep>("form");
  const [mcOrder, setMcOrder] = useState<McOrderInfo | null>(null);
  const [mcClaimCode, setMcClaimCode] = useState<string | null>(null);
  const [mcTimeLeft, setMcTimeLeft] = useState<number | null>(null);
  const [mcPollStatus, setMcPollStatus] = useState<"waiting" | "success" | "expired">("waiting");
  const [mcPayosUrl, setMcPayosUrl] = useState("");
  const [mcPayosQrCode, setMcPayosQrCode] = useState("");
  const [mcPayosLoading, setMcPayosLoading] = useState(false);
  const [mcPayosError, setMcPayosError] = useState("");
  const [mcReviewRequested, setMcReviewRequested] = useState(false);
  const [mcReviewBusy, setMcReviewBusy] = useState(false);
  const [mcReviewMessage, setMcReviewMessage] = useState("");

  const predefinedAmounts = [
    { label: "10k", value: "10000" },
    { label: "20k", value: "20000" },
    { label: "50k", value: "50000" },
    { label: "100k", value: "100000" },
  ];

  // ── Discord Logic ───────────────────────────────────────────
  const handleDiscordDeposit = async () => {
    const recipientId = discordId.trim();
    if (!/^\d{17,20}$/.test(recipientId)) {
      alert(t(lang, "coiz.invalidDiscordId"));
      return;
    }
    const amountNum = Number(discordAmount);
    if (!Number.isSafeInteger(amountNum) || amountNum < 1000 || amountNum > 10000000) {
      alert(t(lang, "coiz.amountRange"));
      return;
    }

    setLoading(true);
    try {
      const content = `GUMZ${recipientId}`;
      const res = await fetch("/api/create-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountNum,
          userId: recipientId,
          content: content,
          method: "Banking",
          metadata: { type: "deposit" }
        })
      });

      const data = await res.json();
      if (data.success) {
        const expiry = Math.floor(Date.now() / 1000) + 600;
        router.push(`/payment?amount=${amountNum}&content=${content}&method=Banking&expiry=${expiry}&txId=${data.id}`);
      } else {
        alert(`${t(lang, "keys.errorPrefix")} ${data.error}`);
      }
    } catch (error) {
      console.error("Deposit Error:", error);
      alert(t(lang, "coiz.connErrNoPeriod"));
    } finally {
      setLoading(false);
    }
  };

  // ── Minecraft Logic ─────────────────────────────────────────
  useEffect(() => {
    if (!mcOrder || mcStep !== "qr" || mcPollStatus !== "waiting") return;
    const tick = setInterval(() => {
      setMcTimeLeft(prev => {
        if (prev === null) return 600;
        if (prev <= 0) { setMcPollStatus("expired"); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [mcOrder, mcStep, mcPollStatus]);

  useEffect(() => {
    if (!mcOrder || mcStep !== "qr" || mcPollStatus !== "waiting") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/minecraft/claim-status?orderId=${mcOrder.orderId}`);
        const data = await res.json();
        
        // Sync timer with server
        if (data.createdAt && data.serverTime) {
          const expiryMs = data.createdAt + 10 * 60 * 1000;
          const diff = expiryMs - data.serverTime;
          if (diff <= 0) {
            setMcPollStatus("expired");
            setMcTimeLeft(0);
          } else {
            setMcTimeLeft(Math.floor(diff / 1000));
          }
        }

        if (data.success && data.status === "paid") {
          setMcClaimCode(data.claimCode);
          setMcPollStatus("success");
          setMcStep("done");
          clearInterval(interval);
        }
      } catch { /* ignore */ }
    }, 4000);
    return () => clearInterval(interval);
  }, [mcOrder, mcStep, mcPollStatus]);

  const getMcAmount = () => {
    if (mcUseCustom) return parseInt(mcCustomAmount) || 0;
    return mcSelectedPkg?.vnd || 0;
  };

  const getMcRewardXu = () => {
    if (mcUseCustom) return parseInt(mcCustomAmount) || 0;
    return mcSelectedPkg?.xu || 0;
  };

  const handleMcSubmit = async () => {
    if (!/^[A-Za-z0-9_]{3,16}$/.test(mcPlayerName.trim())) {
      alert(t(lang, "coiz.invalidMcName"));
      return;
    }
    const amt = getMcAmount();
    if (amt < 10000) {
      alert(t(lang, "coiz.minAmountShort"));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/minecraft/web-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName: mcPlayerName.trim(), amountVnd: amt, rewardXu: getMcRewardXu() })
      });
      const data = await res.json();
      if (data.success) {
        setMcOrder(data);
        setMcPayosUrl("");
        setMcPayosError("");
        setMcReviewRequested(false);
        setMcReviewMessage("");
        setMcStep("qr");
        setMcPollStatus("waiting");
      } else {
        alert(`${t(lang, "keys.errorPrefix")} ${data.error}`);
      }
    } catch {
      alert(t(lang, "coiz.connErrNoPeriod"));
    } finally {
      setLoading(false);
    }
  };

  // PayOS link is created ONLY when the buyer explicitly clicks the PayOS
  // button below — never automatically when the order is created, so paying
  // with the normal bank-transfer QR does not consume any PayOS quota.
  const requestMcPayosLink = async () => {
    if (!mcOrder || mcPayosLoading || mcPayosUrl) return;
    setMcPayosLoading(true);
    setMcPayosError("");
    try {
      const response = await fetch("/api/payment/create-payos-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: mcOrder.orderId, content: mcOrder.orderCode }),
      });
      const link = await response.json();
      if (response.ok && link.success && link.payable && typeof link.checkoutUrl === "string") {
        setMcPayosUrl(link.checkoutUrl);
        if (typeof link.qrCode === "string") setMcPayosQrCode(link.qrCode);
      }
      else if (!response.ok) setMcPayosError(link.error || t(lang, "pay.payosNotReady"));
    } catch {
      setMcPayosError(t(lang, "pay.payosConnErr"));
    } finally {
      setMcPayosLoading(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  };

  const requestMinecraftReview = async () => {
    if (!mcOrder) return;
    setMcReviewBusy(true);
    setMcReviewMessage("");
    try {
      const response = await fetch("/api/payment/manual-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: mcOrder.orderId, content: mcOrder.orderCode }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "coiz.errReview"));
      setMcReviewRequested(true);
      setMcReviewMessage(t(lang, "coiz.reviewSent"));
    } catch (error) {
      setMcReviewMessage(error instanceof Error ? error.message : t(lang, "coiz.errReview"));
    } finally {
      setMcReviewBusy(false);
    }
  };

  const handleDownloadQR = async () => {
    if (!mcOrder) return;
    try {
      const res = await fetch(mcOrder.qrUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `QR-${mcOrder.orderCode}.png`;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
    } catch { alert(t(lang, "coiz.errQrShort")); }
  };

  const fmtVnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  // While the PayOS link is active, the content the buyer must type is the
  // FULL PayOS content from the QR (PayOS prepends its own matching
  // reference, e.g. "CS88RAYXYO6 GZ...") — not the plain site code.
  const displayMcCode = mcOrder ? (mcPayosQrCode ? (extractPayosQrContent(mcPayosQrCode) ?? mcOrder.orderCode) : mcOrder.orderCode) : "";

  return (
    <div className="min-h-screen bg-[var(--background)]">

      {/* Guide Modal */}
      <AnimatePresence>
        {showGuide && (
          <div className="fixed inset-0 z-100 flex items-center justify-center p-4 md:p-6 z-50">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGuide(false)}
              className="absolute inset-0 bg-[#0a2540]/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl clay-card overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-[var(--border-strong)] flex items-center justify-between bg-[var(--primary-light)]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-[var(--primary)] border border-[var(--border-strong)] rounded-2xl flex items-center justify-center text-white shadow-[var(--elevation-card)]">
                    <HelpCircle className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-[var(--foreground)] leading-tight">{t(lang, "coiz.guideTitle")}</h2>
                    <p className="text-[var(--primary)] text-sm font-bold uppercase tracking-wider">Discord Identity Guide</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowGuide(false)}
                  className="p-3 hover:bg-[var(--surface)] rounded-2xl transition-all shadow-sm group"
                >
                  <X className="w-6 h-6 text-[var(--muted)] group-hover:text-[var(--primary)] transition-colors" />
                </button>
              </div>

              <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[var(--primary)] text-white font-black text-sm border-2 border-[var(--border-strong)]">1</span>
                    <h3 className="text-lg font-black text-[var(--foreground)] uppercase italic tracking-tighter">{t(lang, "coiz.guideMethod1")}</h3>
                  </div>
                  <div className="clay-card p-6 space-y-4">
                    <p className="text-[var(--muted)] leading-relaxed font-medium">{t(lang, "coiz.guideMethod1Desc")}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[var(--primary)] text-white font-black text-sm border-2 border-[var(--border-strong)]">2</span>
                    <h3 className="text-lg font-black text-[var(--foreground)] uppercase italic tracking-tighter">{t(lang, "coiz.guideMethod2")}</h3>
                  </div>
                  <p className="text-[var(--muted)] text-sm">{t(lang, "coiz.guideMethod2Desc")}</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="px-5 pb-20 pt-6 md:px-8">
        <div className="container mx-auto max-w-6xl">
          {/* Hero ocean breeze + chuyển tab nạp */}
          <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
            <span aria-hidden className="meteor" style={{ right: "24%", animationDelay: ".8s" }} />
            <span aria-hidden className="meteor" style={{ right: "52%", animationDelay: "2.6s" }} />
            <div className="relative px-6 py-10 text-center sm:px-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--primary)]">{t(lang, "coiz.fastNoLogin")}</span>
              <h1 className="mt-4 text-4xl font-black text-[var(--foreground)] sm:text-5xl">
                {t(lang, "coiz.heroTitleA")} <span className="text-[var(--primary)]">{t(lang, "coiz.heroTitleB")}</span>
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm font-semibold leading-6 text-[var(--muted)]">{t(lang, "coiz.heroDesc")}</p>

              <div className="mx-auto mt-7 flex w-full max-w-xl flex-col justify-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-[var(--elevation-card)] sm:w-fit sm:flex-row">
                <button
                  onClick={() => { setActiveTab("discord"); setMcStep("form"); }}
                  className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-3 text-center text-xs font-black transition-all sm:px-6 sm:text-sm ${
                    activeTab === "discord"
                    ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <MessageSquare className="w-4 h-4" /> {t(lang, "coiz.tabDiscord")}
                </button>
                <button
                  onClick={() => setActiveTab("minecraft")}
                  className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-3 text-center text-xs font-black transition-all sm:px-6 sm:text-sm ${
                    activeTab === "minecraft"
                    ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Gamepad2 className="w-4 h-4" /> {t(lang, "coiz.tabMinecraft")}
                </button>
              </div>
            </div>
          </header>

          <AnimatePresence mode="wait" initial={false}>
            {activeTab === "discord" ? (
              <motion.div 
                key="discord"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                layout
                className="grid min-h-[360px] items-start gap-6 lg:grid-cols-12 lg:gap-8"
              >
                {/* Existing Discord Content */}
                <div className="lg:col-span-8">
                  <div className="clay-card p-8 md:p-10">
                    <h2 className="text-2xl font-bold text-[var(--foreground)] mb-8 flex items-center gap-3">
                      <Settings className="w-6 h-6 text-[var(--primary)]" /> {t(lang, "coiz.discordTitle")}
                    </h2>
                    <p className="-mt-5 mb-6 text-sm font-semibold leading-6 text-[var(--muted)]">{t(lang, "coiz.discordDesc")}</p>
                    <div className="grid md:grid-cols-2 gap-8 text-left">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between ml-1">
                          <label className="text-sm font-bold text-[var(--muted)]">{t(lang, "coiz.discordIdLabel")}</label>
                          <button onClick={() => setShowGuide(true)} className="text-[10px] font-black uppercase text-[var(--primary)] flex items-center gap-1"><HelpCircle className="w-3 h-3" /> {t(lang, "coiz.guide")}</button>
                        </div>
                        <input type="text" inputMode="numeric" value={discordId} onChange={(e) => setDiscordId(e.target.value)} placeholder={t(lang, "coiz.discordIdPh")} className="w-full bg-[var(--secondary)] border border-[var(--border-strong)] rounded-2xl px-6 py-4 focus:border-[var(--primary)] outline-none text-[var(--foreground)] font-mono shadow-[var(--elevation-card)]" />
                      </div>
                      <div className="space-y-4">
                        <label className="text-sm font-bold text-[var(--muted)] ml-1">{t(lang, "coiz.amountLabel2")}</label>
                        <input type="number" value={discordAmount} onChange={(e) => setDiscordAmount(e.target.value)} placeholder={t(lang, "coiz.amountPh")} className="w-full bg-[var(--secondary)] border border-[var(--border-strong)] rounded-2xl px-6 py-4 focus:border-[var(--primary)] outline-none text-[var(--foreground)] font-bold shadow-[var(--elevation-card)]" />
                        <div className="grid grid-cols-4 gap-2">
                          {predefinedAmounts.map(item => (
                            <button key={item.value} onClick={() => setDiscordAmount(item.value)} className="py-2 rounded-xl border-2 border-[var(--border-strong)] text-xs font-bold hover:bg-cyan-50 transition-all">{item.label}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button onClick={handleDiscordDeposit} disabled={loading} className="clay-button w-full mt-10 !py-5 !text-xl flex items-center justify-center gap-3 disabled:opacity-50">
                      {loading ? <Loader2 className="animate-spin" /> : t(lang, "coiz.confirmUpper")} <ArrowRight className="w-6 h-6" />
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-4 space-y-6">
                  <div className="clay-card p-8">
                    <h3 className="font-bold mb-6 flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-[var(--primary)]" /> Discord Box</h3>
                    <p className="text-xs text-[var(--muted)] leading-relaxed">{t(lang, "coiz.boxDesc")}</p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="minecraft"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                layout
              >
                {/* Minecraft Step Controller */}
                {mcStep === "form" && (
                  <div className="grid lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-8 space-y-6">
                      <div className="clay-card p-8">
                        <h2 className="text-xl font-black flex items-center gap-2 mb-2"><User className="w-5 h-5 text-[var(--primary)]" /> {t(lang, "coiz.mcPlayerTitle")}</h2>
                        <p className="mb-5 text-sm font-semibold leading-6 text-[var(--muted)]">{t(lang, "coiz.mcPlayerDesc")}</p>
                        <input type="text" value={mcPlayerName} onChange={(e) => setMcPlayerName(e.target.value)} placeholder="Steve..." className="w-full bg-[var(--secondary)] border border-[var(--border-strong)] rounded-2xl px-6 py-4 focus:border-[var(--primary)] outline-none font-mono font-bold text-lg shadow-[var(--elevation-card)]" />
                      </div>
                      <div className="clay-card p-8">
                        <h2 className="text-xl font-black flex items-center gap-2 mb-6"><Coins className="w-5 h-5 text-[var(--primary)]" /> {t(lang, "coiz.mcPackagesTitle")}</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
                          {MC_PACKAGES.map(pkg => (
                            <button key={pkg.id} onClick={() => { setMcSelectedPkg(pkg); setMcUseCustom(false); }} className={`p-4 rounded-2xl border border-[var(--border-strong)] text-left transition-all ${!mcUseCustom && mcSelectedPkg?.id === pkg.id ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "bg-[var(--surface)] text-[var(--muted)] shadow-[var(--elevation-card)]"}`}>
                              <div className="font-black">{pkg.label}</div>
                              <div className="text-xs font-bold opacity-80">{pkg.xu.toLocaleString()} xu</div>
                            </button>
                          ))}
                          <button onClick={() => { setMcUseCustom(true); setMcSelectedPkg(null); }} className={`p-4 rounded-2xl border border-[var(--border-strong)] text-left transition-all ${mcUseCustom ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "bg-[var(--surface)] text-[var(--muted)] shadow-[var(--elevation-card)]"}`}>
                            <div className="font-black">{t(lang, "coiz.custom")}</div>
                          </button>
                        </div>
                        {mcUseCustom && <input type="number" value={mcCustomAmount} onChange={(e) => setMcCustomAmount(e.target.value)} placeholder={t(lang, "coiz.customVndPh")} className="w-full bg-[var(--secondary)] border border-[var(--border-strong)] rounded-2xl px-6 py-4 focus:border-[var(--primary)] outline-none font-bold text-xl shadow-[var(--elevation-card)]" />}
                        <button onClick={handleMcSubmit} disabled={loading} className="clay-button w-full mt-8 !py-5 !text-xl flex items-center justify-center gap-3">
                          {loading ? <Loader2 className="animate-spin" /> : t(lang, "coiz.continueUpper")} <ArrowRight className="w-6 h-6" />
                        </button>
                      </div>
                    </div>
                    <div className="lg:col-span-4 space-y-6">
                      <div className="clay-card p-6">
                        <h3 className="font-black text-sm uppercase flex items-center gap-2 mb-4"><Star className="w-5 h-5 text-[var(--primary)]" /> Auto-Rank</h3>
                        <div className="space-y-3">
                          {MC_AUTO_RANKS.map(r => (
                            <div key={r.rank} className="flex justify-between text-xs font-bold">
                              <span style={{ color: r.color }}>{r.rank}</span>
                              <span className="text-[var(--muted)]">{fmtVnd(r.vnd)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {mcStep === "qr" && mcOrder && (
                  <div className="max-w-2xl mx-auto space-y-6">
                    <div className="clay-card p-6 bg-[var(--primary)] text-white flex justify-between items-center shadow-[var(--elevation-card)]">
                      <div>
                        <div className="text-xs font-black opacity-80">{t(lang, "pay.paying")}</div>
                        <div className="text-3xl font-black">{fmtVnd(mcOrder.amount)}</div>
                      </div>
                      {mcTimeLeft !== null && <div className="font-mono font-black border-2 border-white/30 px-4 py-2 rounded-full">{fmtTime(mcTimeLeft)}</div>}
                    </div>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="clay-card p-6 space-y-4">
                        <img src={mcOrder.qrUrl} alt={t(lang, "coiz.qrAlt")} className="w-full border-2 border-[var(--border-strong)] rounded-xl" />
                        <button onClick={handleDownloadQR} className="w-full py-2 bg-[var(--secondary)] border-2 border-[var(--border-strong)] rounded-xl font-bold text-xs shadow-[var(--elevation-card)]">{t(lang, "pay.downloadQrUpper")}</button>
                      </div>
                      <div className="clay-card p-6 space-y-4">
                        <h3 className="font-black text-sm">{t(lang, "pay.bankInfoTitle")}</h3>
                        {mcPayosUrl && <div className="border border-[var(--border-strong)] bg-[var(--primary-light)] p-4 shadow-[var(--elevation-card)]"><p className="text-sm font-black">{t(lang, "pay.payosAuto")}</p><button type="button" onClick={() => location.assign(mcPayosUrl)} className="clay-button mt-3 w-full">{t(lang, "pay.openPayos")} <ExternalLink size={15}/></button></div>}
                        {!mcPayosUrl && <button type="button" onClick={() => void requestMcPayosLink()} disabled={mcPayosLoading} className="clay-button w-full disabled:opacity-60">{mcPayosLoading ? <>{t(lang, "pay.connectingPayos")} <Loader2 className="w-4 h-4 animate-spin" /></> : <>{t(lang, "pay.payViaPayos")} <ExternalLink size={15} /></>}</button>}
                        {mcPayosError && <p role="status" className="border-2 border-[var(--border-strong)] bg-[var(--background)] p-3 text-xs font-bold">{mcPayosError}</p>}
                        <div className="space-y-3">
                          <Row label={t(lang, "pay.bank")} value={mcOrder.bankId} />
                          <Row label={t(lang, "pay.accountNo")} value={mcOrder.accountNo} mono onCopy={() => handleCopy(mcOrder.accountNo, "acc")} copied={copied === "acc"} />
                          <Row label={t(lang, "pay.content")} value={displayMcCode} mono highlight onCopy={() => handleCopy(displayMcCode, "code")} copied={copied === "code"} />
                          {mcPayosQrCode && <p className="text-xs font-semibold text-[var(--muted)]">{t(lang, "pay.payosCodeNote")}</p>}
                        </div>
                        <div className="text-xs text-[var(--error)] font-bold bg-[var(--error-bg)] p-3 rounded-xl border-2 border-[var(--border-strong)]">{t(lang, "pay.exactContent")}</div>
                        {mcReviewRequested ? <p role="status" className="border border-[var(--border-strong)] bg-[var(--background)] p-3 text-sm font-bold">{t(lang, "pay.waitingAdmin")}</p> : <button type="button" disabled={mcReviewBusy} onClick={() => void requestMinecraftReview()} className="clay-button clay-button-wrap w-full disabled:opacity-60">{mcReviewBusy ? t(lang, "pay.sendingRequest") : t(lang, "pay.otherBankReview")}</button>}
                        {mcReviewMessage && <p role="status" className="text-xs font-bold">{mcReviewMessage}</p>}
                      </div>
                    </div>
                  </div>
                )}

                {mcStep === "done" && mcOrder && (
                   <div className="max-w-lg mx-auto clay-card p-10 text-center space-y-6">
                     <div className="w-20 h-20 bg-[var(--success-bg)] border border-[var(--border-strong)] rounded-full flex items-center justify-center mx-auto shadow-[var(--elevation-card)]"><CheckCircle2 className="w-10 h-10 text-[var(--success)]" /></div>
                     <h2 className="text-2xl font-black">{t(lang, "coiz.mcSuccess")}</h2>
                     <div className="bg-[#0a2540] p-6 rounded-2xl space-y-3">
                       <div className="text-cyan-400 text-xs font-black">{t(lang, "coiz.claimCodeUpper")}</div>
                       <div className="text-3xl font-black text-white tracking-widest font-mono">{mcClaimCode}</div>
                       <div className="text-xs text-cyan-300 font-mono">/napthe redeem {mcClaimCode}</div>
                     </div>
                     <button onClick={() => setMcStep("form")} className="clay-button w-full">{t(lang, "coiz.topupAgainUpper")}</button>
                   </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
