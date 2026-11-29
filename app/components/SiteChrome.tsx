"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { Footer } from "./Footer";
import FloatingActions from "./FloatingActions";
import WelcomeModal from "./WelcomeModal";
import TelegramBanner from "./TelegramBanner";
import AppBackground from "./AppBackground";

export default function SiteChrome({children}:{children:React.ReactNode}){
  const pathname = usePathname();
  const admin = pathname.startsWith("/admin");
  const [menuOpen, setMenuOpen] = useState(false);

  if (admin) return <>{children}</>;

  return (
    <div className="isolate min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <AppBackground />
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="relative z-[1] lg:pl-64">
        <Topbar onMenu={() => setMenuOpen(true)} />
        {/* pt-16 bù cho Topbar fixed (main gốc: "ml-0 pt-16 lg:ml-64").
            Không thêm p-4 sm:p-6 ở đây: các page GumballZ đã tự có px-4 py-4/5
            sm:px-6 (vd app/page.tsx, app/courses/page.tsx) — thêm nữa sẽ padding đôi. */}
        <div className="min-h-[calc(100vh-4rem)] pt-16">{children}</div>
        <Footer />
      </div>
      <FloatingActions />
      <WelcomeModal />
      <TelegramBanner />
    </div>
  );
}
