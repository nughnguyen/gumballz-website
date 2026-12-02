"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { KeyRound, LoaderCircle, ShieldCheck } from 'lucide-react';
import type { AppLicenseProductId } from '@/app/lib/app-license-catalog';

const machineIdPattern = /^GBZ-(WIN|MAC|LNX)-[A-F0-9]{4}(?:-[A-F0-9]{4}){3}$/i;
type CatalogProduct = { id: AppLicenseProductId; title: string; enabled: boolean; priceVnd: number };

export default function LicensesPage() {
  const router = useRouter();
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [productId, setProductId] = useState<AppLicenseProductId | ''>('');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [machineId, setMachineId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/app-licenses/catalog', { cache: 'no-store' })
      .then(async response => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.error || 'Khong tai duoc danh sach license.');
        return result.products as CatalogProduct[];
      })
      .then(items => {
        if (!active) return;
        const enabled = items.filter(item => item.enabled);
        setProducts(enabled);
        setProductId(enabled[0]?.id || '');
      })
      .catch(error => { if (active) setMessage(error instanceof Error ? error.message : 'Khong tai duoc danh sach license.'); })
      .finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, []);
  const selectedProduct = products.find(product => product.id === productId);

  async function buyLicense() {
    setMessage('');
    const normalizedMachineId = machineId.trim().toUpperCase();
    if (!selectedProduct) {
      setMessage('Hien khong co san pham license nao dang mo ban.');
      return;
    }
    if (!machineIdPattern.test(normalizedMachineId)) {
      setMessage('Machine ID khong dung dinh dang. Hay sao chep ma tu man hinh kich hoat.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/app-licenses/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, machineId: normalizedMachineId }),
        cache: 'no-store',
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || 'Khong tao duoc don mua license.');
      sessionStorage.setItem(`gbz-app-license:${result.id}`, result.activationToken);
      router.push(result.paymentUrl);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Co loi khi tao don.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="mx-auto min-h-screen max-w-3xl px-4 py-12 sm:px-6">
    <section className="hub-card p-6 sm:p-9">
      <div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]"><KeyRound size={24}/></span><div><p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">GumballZ License</p><h1 className="text-2xl font-black sm:text-3xl">Mua key kich hoat</h1></div></div>
      <Link href="/keys" className="mt-4 inline-flex text-sm font-bold text-[var(--primary)] underline">Quay lai danh muc key</Link>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-[var(--muted)]">Chon ung dung va nhap Machine ID tren man hinh kich hoat. Sau khi thanh toan duoc xac nhan, website cap key vinh vien cho may do.</p>

      <label className="mt-7 block text-sm font-bold">Ung dung
        <select value={productId} onChange={event => setProductId(event.target.value as AppLicenseProductId)} disabled={catalogLoading || products.length === 0} className="mt-2 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-sm">
          {catalogLoading && <option value="">Dang tai san pham...</option>}
          {!catalogLoading && products.length === 0 && <option value="">Khong co license dang mo ban</option>}
          {products.map(product => <option key={product.id} value={product.id}>{product.title} - {new Intl.NumberFormat('vi-VN').format(product.priceVnd)}d</option>)}
        </select>
      </label>
      {selectedProduct && <p className="mt-3 text-lg font-black text-[var(--primary)]">Gia: {new Intl.NumberFormat('vi-VN').format(selectedProduct.priceVnd)}d</p>}
      <label className="mt-5 block text-sm font-bold">Machine ID
        <input value={machineId} onChange={event => setMachineId(event.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="GBZ-WIN-XXXX-XXXX-XXXX-XXXX" className="mt-2 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 font-mono text-sm uppercase" />
      </label>
      <div className="mt-5 flex items-start gap-2 rounded-xl bg-[var(--surface-hover)] p-4 text-xs leading-5 text-[var(--muted)]"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-[var(--success)]"/><p>Key duoc ky rieng cho ung dung da chon va gan voi Machine ID. Giao dich duoc xac nhan tu dong qua webhook thanh toan cua website.</p></div>
      {message && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-700">{message}</p>}
      <button type="button" onClick={() => void buyLicense()} disabled={busy || catalogLoading || !selectedProduct} className="hub-btn hub-btn-lg mt-6 w-full">{busy ? <><LoaderCircle size={18} className="animate-spin"/> Dang tao don...</> : selectedProduct ? `Tiep tuc thanh toan - ${new Intl.NumberFormat('vi-VN').format(selectedProduct.priceVnd)}d` : 'San pham dang tam dung'}</button>
    </section>
  </main>;
}
