"use client";

import { motion } from "framer-motion";
import {
  BookOpen,
  Code2,
  Terminal,
  Key,
  Shield,
  Zap,
  Cpu,
  Download,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { useLang, t } from "@/app/components/language";

export default function RobloxPage() {
  const lang = useLang();
  return (
    <div className="min-h-screen relative overflow-hidden bg-[var(--secondary)]">
      {/* Background Decorations */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-20 right-10 w-96 h-96 bg-red-200 rounded-full blur-[150px] opacity-30" />
        <div className="absolute bottom-20 left-10 w-72 h-72 bg-blue-200 rounded-full blur-[150px] opacity-30" />
      </div>

      <main className="relative z-10 pt-6 pb-20 px-6">
        <div className="container mx-auto max-w-6xl">
          {/* Header */}
          <div className="text-center mb-16 space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 border-2 border-[var(--border-strong)] rounded-full font-bold text-[var(--error)] text-sm shadow-[var(--elevation-card)]"
            >
              <Terminal className="w-4 h-4" />
              <span>Roblox Scripting Hub</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl md:text-7xl font-black text-[var(--foreground)]"
            >
              GumballZ <span className="text-red-500">Roblox</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl text-[var(--muted)] max-w-2xl mx-auto font-medium"
            >
              {t(lang,"roblox.subtitle")}
            </motion.p>
          </div>

          {/* Quick Actions Grid */}
          <div className="grid lg:grid-cols-2 gap-8 mb-20">
            {/* Documentation Card */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="clay-card p-10 bg-[var(--surface)] group hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex justify-between items-start mb-8">
                <div className="w-16 h-16 bg-blue-100 border border-[var(--border-strong)] rounded-2xl flex items-center justify-center shadow-[var(--elevation-card)]">
                  <BookOpen className="w-8 h-8 text-blue-600" />
                </div>
                <div className="px-3 py-1 bg-blue-500 text-white text-xs font-bold border-2 border-[var(--border-strong)] rounded-full shadow-[var(--elevation-card)]">
                  LEARN
                </div>
              </div>

              <h3 className="text-3xl font-black text-[var(--foreground)] mb-4 group-hover:text-blue-600 transition-colors">
                Documentation
              </h3>
              <p className="text-[var(--muted)] font-medium mb-8 text-lg">
                {t(lang,"roblox.docsDesc")}
              </p>

              <Link
                href="/docs/roblox"
                className="inline-flex w-full items-center justify-center gap-2 px-6 py-4 bg-[#0a2540] text-white font-bold rounded-xl border border-[var(--border-strong)] shadow-[4px_4px_0px_0px_#94A3B8] hover:shadow-[2px_2px_0px_0px_#94A3B8] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
              >
                <span>{t(lang,"roblox.viewDocs")}</span>
                <ExternalLink className="w-5 h-5" />
              </Link>
            </motion.div>

            {/* Get Key Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="clay-card p-10 bg-[var(--surface)] group hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex justify-between items-start mb-8">
                <div className="w-16 h-16 bg-red-100 border border-[var(--border-strong)] rounded-2xl flex items-center justify-center shadow-[var(--elevation-card)]">
                  <Key className="w-8 h-8 text-[var(--error)]" />
                </div>
                <div className="px-3 py-1 bg-[var(--error-bg)] text-white text-xs font-bold border-2 border-[var(--border-strong)] rounded-full shadow-[var(--elevation-card)]">
                  REQUIRED
                </div>
              </div>

              <h3 className="text-3xl font-black text-[var(--foreground)] mb-4 group-hover:text-red-500 transition-colors">
                Get Script Key
              </h3>
              <p className="text-[var(--muted)] font-medium mb-8 text-lg">
                {t(lang,"roblox.keyDesc")}
              </p>

              <Link
                href="/keys?type=roblox"
                className="inline-flex w-full items-center justify-center gap-2 px-6 py-4 bg-[var(--error-bg)] text-white font-bold rounded-xl border border-[var(--border-strong)] shadow-[var(--elevation-card)] hover:shadow-[var(--elevation-card)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
              >
                <span>{t(lang,"roblox.getKeyNow")}</span>
                <Zap className="w-5 h-5 fill-current" />
              </Link>
            </motion.div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="clay-card p-6 bg-[var(--secondary)]">
              <Shield className="w-10 h-10 text-[var(--foreground)] mb-4" />
              <h4 className="text-xl font-black text-[var(--foreground)] mb-2">
                Secure Execution
              </h4>
              <p className="text-[var(--muted)] text-sm">
                {t(lang,"roblox.secureDesc")}
              </p>
            </div>

            <div className="clay-card p-6 bg-[var(--secondary)]">
              <Cpu className="w-10 h-10 text-[var(--foreground)] mb-4" />
              <h4 className="text-xl font-black text-[var(--foreground)] mb-2">
                Optimized Core
              </h4>
              <p className="text-[var(--muted)] text-sm">
                {t(lang,"roblox.optimizedDesc")}
              </p>
            </div>

            <div className="clay-card p-6 bg-[var(--secondary)]">
              <Code2 className="w-10 h-10 text-[var(--foreground)] mb-4" />
              <h4 className="text-xl font-black text-[var(--foreground)] mb-2">
                Easy API
              </h4>
              <p className="text-[var(--muted)] text-sm">
                {t(lang,"roblox.apiDesc")}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
