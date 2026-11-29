"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { Footer } from "./Footer";
import FloatingActions from "./FloatingActions";
import WelcomePopup from "./WelcomePopup";

export default function SiteChrome({children}:{children:React.ReactNode}){
  const pathname = usePathname();
  const admin = pathname.startsWith("/admin");
  const [menuOpen, setMenuOpen] = useState(false);

  if (admin) return <>{children}</>;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-[250px]">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <div className="min-h-[calc(100vh-4rem)]">{children}</div>
        <Footer />
      </div>
      <FloatingActions />
      <WelcomePopup />
    </div>
  );
}
