import { Suspense } from "react";
import StoreCatalog from "./StoreCatalog";

export default function StorePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10"><div className="mx-auto flex max-w-7xl flex-col gap-6"><div className="h-64 animate-pulse rounded-2xl bg-skeleton" /><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <div key={i} className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]"><div className="aspect-[16/10] animate-pulse bg-skeleton" /><div className="p-4"><div className="h-5 w-24 animate-pulse rounded-lg bg-skeleton" /><div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-skeleton" /><div className="mt-4 h-3 w-2/3 animate-pulse rounded-lg bg-skeleton" /></div></div>)}</div></div></div>}>
      <StoreCatalog />
    </Suspense>
  );
}
