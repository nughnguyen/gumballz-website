import { Suspense } from "react";
import StoreCatalog from "./StoreCatalog";

export default function StorePage(){return <Suspense fallback={<div className="min-h-screen bg-[var(--background)] px-5 pb-16 pt-6"><div className="mx-auto max-w-7xl animate-pulse border border-[var(--border-strong)] bg-[var(--surface)] p-8 shadow-[var(--elevation-card)]"><div className="h-10 w-64 bg-[var(--primary-light)]"/><div className="mt-6 h-40 bg-[var(--secondary)]"/></div></div>}><StoreCatalog/></Suspense>}
