"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Clapperboard, KeyRound, Laptop, LoaderCircle, ShieldCheck } from 'lucide-react';
import type { AppLicenseProductId } from '@/app/lib/app-license-catalog';

const machineIdPattern = /^GBZ-(WIN|MAC|LNX)-[A-F0-9]{4}(?:-[A-F0-9]{4}){3}$/i;
type CatalogProduct = { id: AppLicenseProductId; title: string; enabled: boolean; priceVnd: number };
const formatPrice = (n: number) => `${new Intl.NumberFormat('vi-VN').format(n)}₫`;
const productIcon = (id: AppLicenseProductId) => (id === 'gumballz-tiktok-shop-manager' ? Clapperboard : Laptop);

const STEPS = [
  { n: 1, title: 'Chọn ứng dụng', desc: 'AI Studio hoặc TikTok Shop Manager.' },
  { n: 2, title: 'Nhập Machine ID', desc: 'Sao chép mã từ màn hình kích hoạt trên máy tính.' },
  { n: 3, title: 'Thanh toán & nhận key', desc: 'Key vĩnh viễn hiện ngay sau khi giao dịch được xác nhận.' },
];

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

  return <main className="min-h-screen bg-[var(--background)] px-4 pb-16 pt-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
    {/* Hero mua license: nền trời sao như các trang key khác; KHÔNG còn
        breadcrumb trong trang (Topbar đã hiện "Trang chủ > Key > …"). */}
    <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
      <span aria-hidden className="meteor" style={{ right: "22%", animationDelay: "1s" }} />
      <span aria-hidden className="meteor" style={{ right: "54%", animationDelay: "2.7s" }} />
      <span aria-hidden className="fx-star" style={{ top: "18%", right: "9%", fontSize: 13, animationDelay: ".4s" }} />
      <span aria-hidden className="fx-star" style={{ top: "66%", right: "32%", fontSize: 9, animationDelay: "1.3s" }} />
      <div className="stagger relative flex flex-col gap-4 p-6 sm:p-8">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><KeyRound size={13} /> GumballZ License</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl"><span className="fx-shimmer">Mua key kích hoạt</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">Chọn ứng dụng và nhập Machine ID trên màn hình kích hoạt. Sau khi thanh toán được xác nhận, website cấp key vĩnh viễn cho máy đó.</p>
        </div>
        <Link href="/keys" className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-white/90 underline-offset-2 hover:underline">← Quay lại danh mục key</Link>
      </div>
    </header>

    <div className="stagger mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="hub-card flex flex-col overflow-hidden">
        <div aria-hidden className="h-1.5 shrink-0 bg-[#a855f7]" />
        <div className="flex flex-1 flex-col p-5 sm:p-7">
          <fieldset>
            <legend className="text-sm font-semibold">Ứng dụng</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Ứng dụng">
              {catalogLoading && [0, 1].map(i => (
                <div key={i} aria-hidden className="animate-pulse rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4">
                  <div className="size-11 rounded-2xl bg-[var(--surface-hover)]" />
                  <div className="mt-3 h-4 w-3/4 rounded bg-[var(--surface-hover)]" />
                  <div className="mt-2 h-4 w-1/2 rounded bg-[var(--surface-hover)]" />
                </div>
              ))}
              {!catalogLoading && products.length === 0 && (
                <p className="rounded-xl bg-[var(--surface-hover)] px-4 py-3 text-sm font-medium text-[var(--muted)] sm:col-span-2">Không có license đang mở bán</p>
              )}
              {!catalogLoading && products.map(product => {
                const active = productId === product.id;
                const Icon = productIcon(product.id);
                return (
                  <button key={product.id} type="button" role="radio" aria-checked={active} onClick={() => setProductId(product.id)} className={`rounded-2xl border p-4 text-left transition-all ${active ? "border-[var(--border-focus)] bg-[var(--primary-light)] ring-2 ring-[var(--ring-focus)]" : "border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--border-focus)]"}`}>
                    <span className={`grid size-11 place-items-center rounded-2xl ${active ? "bg-[var(--primary)] text-white" : "bg-[var(--primary-light)] text-[var(--primary)]"}`}><Icon size={21} /></span>
                    <span className="mt-3 block text-sm font-bold leading-5">{product.title}</span>
                    <span className="mt-1 block text-lg font-black text-[var(--primary)]">{formatPrice(product.priceVnd)}</span>
                    <span className="mt-2 inline-flex rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-[11px] font-black text-[var(--primary)]">Vĩnh viễn · 1 máy</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {selectedProduct && (
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-[var(--surface-hover)] px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Tổng thanh toán</p>
                <p className="mt-1 text-3xl font-black tracking-tight">{formatPrice(selectedProduct.priceVnd)}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#a855f7] px-3 py-1 text-xs font-black text-white">Vĩnh viễn</span>
            </div>
          )}

          <label className="mt-6 block text-sm font-semibold">Machine ID
            <input value={machineId} onChange={event => setMachineId(event.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="GBZ-WIN-XXXX-XXXX-XXXX-XXXX" className="mt-2 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3.5 font-mono text-base font-bold uppercase tracking-wider placeholder:font-medium placeholder:normal-case placeholder:tracking-normal focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)]" />
          </label>
          <p className="mt-2 text-xs leading-5 text-[var(--muted)]">Mở ứng dụng trên máy tính — màn hình kích hoạt sẽ hiện Machine ID của bạn. Sao chép rồi dán vào đây.</p>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-[var(--surface-hover)] p-4 text-xs leading-5 text-[var(--muted)]"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-[var(--success)]"/><p>Key được ký riêng cho ứng dụng đã chọn và gắn với Machine ID. Giao dịch được xác nhận tự động qua webhook thanh toán của website.</p></div>
          {message && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-700">{message}</p>}
          <button type="button" onClick={() => void buyLicense()} disabled={busy || catalogLoading || !selectedProduct} className="hub-btn hub-btn-lg mt-6 w-full">{busy ? <><LoaderCircle size={18} className="animate-spin"/> Đang tạo đơn...</> : selectedProduct ? <>Tiếp tục thanh toán - {new Intl.NumberFormat('vi-VN').format(selectedProduct.priceVnd)}đ <ArrowRight size={17}/></> : 'Sản phẩm đang tạm dừng'}</button>
        </div>
      </section>

      <aside className="hub-card h-fit p-5 sm:p-6" aria-label="Cách mua license">
        <h2 className="text-base font-bold">Mua license như thế nào?</h2>
        <ol className="mt-4 space-y-4">
          {STEPS.map(step => (
            <li key={step.n} className="flex gap-3">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-sm font-black text-white">{step.n}</span>
              <div>
                <p className="text-sm font-bold">{step.title}</p>
                <p className="mt-0.5 text-sm leading-5 text-[var(--muted)]">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5 rounded-xl bg-[var(--surface-hover)] p-4 text-xs leading-5 text-[var(--muted)]">
          <p className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-[var(--success)]" /><span>Mỗi key chỉ dùng cho đúng máy đã nhập Machine ID. Giữ key cẩn thận, đừng chia sẻ công khai.</span></p>
        </div>
      </aside>
    </div>
  </div></main>;
}
