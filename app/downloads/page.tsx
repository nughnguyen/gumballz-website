"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Download, HardDrive, Tag, Package, LockKeyhole } from "lucide-react";
import { useLang, t } from "@/app/components/language";

interface DownloadItem {
  id: number;
  title: string;
  description: string;
  image_url: string;
  version: string;
  file_size: string;
}

export default function DownloadsPage() {
  const lang = useLang();
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/downloads")
      .then(res => res.json())
      .then(data => {
        if (data.success) setItems(data.data);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[var(--background)]">
       <div className="container mx-auto max-w-6xl px-6 pt-6 pb-20">
         <div className="text-center mb-16 space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-100 border border-[var(--border-strong)] rounded-full shadow-[var(--elevation-card)] font-bold text-sm"
            >
              <Package className="w-4 h-4 text-orange-600" />
              <span className="text-[var(--foreground)]">Download Center</span>
            </motion.div>

            <h1 className="text-4xl md:text-5xl font-black text-[var(--foreground)] mb-4">
              {t(lang,"downloads.titleA")} <span className="text-[var(--primary)]">{t(lang,"downloads.titleB")}</span>
            </h1>
            <p className="text-[var(--muted)] text-lg max-w-2xl mx-auto font-medium">
              {t(lang,"downloads.subtitle")}
            </p>
         </div>

         {loading ? (
           <div className="text-center">
              <div className="clay-card inline-flex items-center gap-3 px-8 py-4">
                <div className="w-6 h-6 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
                <span className="text-[var(--muted)] font-bold">{t(lang,"downloads.loading")}</span>
              </div>
           </div>
         ) : items.length === 0 ? (
           <div className="text-center">
              <div className="clay-card inline-block px-12 py-8">
                <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-[var(--muted)] italic font-medium">{t(lang,"downloads.empty")}</p>
              </div>
           </div>
         ) : (
           <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
             {items.map((item, idx) => (
               <motion.div
                 key={item.id}
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 transition={{ delay: idx * 0.1 }}
                 whileHover={{ y: -4 }}
                 className="clay-card p-6 flex flex-col"
               >
                 <div className="flex items-start gap-4 mb-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[var(--border-strong)] shadow-[var(--elevation-card)] bg-[var(--secondary)] shrink-0">
                      <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-bold text-[var(--foreground)] line-clamp-1">{item.title}</h3>
                        <div className="flex items-center gap-2 text-xs font-bold text-[var(--muted)] mt-1 flex-wrap">
                            {item.version && (
                                <span className="flex items-center gap-1 bg-cyan-100 text-[var(--primary)] px-2 py-1 rounded-lg border-2 border-cyan-300">
                                    <Tag className="w-3 h-3" /> {item.version}
                                </span>
                            )}
                             {item.file_size && (
                                <span className="flex items-center gap-1 bg-[var(--secondary)] border-2 border-[var(--border-strong)] px-2 py-1 rounded-lg">
                                    <HardDrive className="w-3 h-3" /> {item.file_size}
                                </span>
                            )}
                        </div>
                    </div>
                 </div>
                 
                 <p className="text-[var(--muted)] text-sm mb-6 line-clamp-2 grow font-medium">
                    {item.description}
                 </p>

                 <a 
                    href="/tools"
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full bg-[var(--primary)] text-white font-bold py-3 rounded-xl border border-[var(--border-strong)] shadow-[var(--elevation-card)] hover:shadow-[var(--elevation-card)] hover:translate-x-px hover:translate-y-px flex items-center justify-center gap-2 transition-all"
                 >
                    <Download className="w-4 h-4" /> {t(lang,"downloads.download")}
                 </a>
               </motion.div>
             ))}
           </div>
         )}
       </div>
    </div>
  );
}
