"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Gamepad2, KeyRound, Laptop } from 'lucide-react';

const keyPages = [
  { href: '/keys/mod-menu', title: 'Key Mod Menu', description: 'Key thu nghiem va key premium cho Mod Menu.', icon: KeyRound },
  { href: '/keys/roblox', title: 'Key Roblox', description: 'Key thu nghiem va key premium cho Roblox.', icon: Gamepad2 },
  { href: '/keys/apps', title: 'Key kich hoat ung dung', description: 'Mua license gan voi may cho GumballZ AI Studio va TikTok Shop Manager.', icon: Laptop },
];

export default function KeysPage() {
  const router = useRouter();
  const [selected, setSelected] = useState('');
  return <main className="min-h-screen bg-[var(--background)] px-4 py-10 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <header className="neo-card p-6 sm:p-9">
        <p className="neo-badge"><KeyRound size={15}/> GUMBALLZ KEYS</p>
        <h1 className="mt-4 text-3xl font-black sm:text-4xl">Chon loai key</h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-[var(--muted)]">Moi loai key co trang ban hang rieng. Chon san pham trong danh sach de tiep tuc.</p>
        <label className="mt-6 block max-w-xl text-sm font-bold">Danh muc key
          <span className="relative mt-2 block"><select value={selected} onChange={event => { const path = event.target.value; setSelected(path); if (path) router.push(path); }} className="neo-field w-full appearance-none pr-10">
            <option value="">Chon Mod Menu, Roblox hoac license ung dung</option>
            {keyPages.map(page => <option value={page.href} key={page.href}>{page.title}</option>)}
          </select><ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"/></span>
        </label>
      </header>
      <section className="mt-6 grid gap-4 md:grid-cols-3" aria-label="Cac trang ban key">
        {keyPages.map(({ href, title, description, icon: Icon }) => <Link href={href} key={href} className="neo-card group flex min-h-48 flex-col p-5 transition-transform hover:-translate-y-1">
          <span className="grid size-11 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={22}/></span>
          <h2 className="mt-4 text-lg font-black">{title}</h2>
          <p className="mt-1 flex-1 text-sm font-semibold text-[var(--muted)]">{description}</p>
          <span className="mt-4 inline-flex items-center gap-2 text-sm font-black text-[var(--primary)]">Mo trang <ArrowRight size={15}/></span>
        </Link>)}
      </section>
    </div>
  </main>;
}
