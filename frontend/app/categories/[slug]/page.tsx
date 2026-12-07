"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import MedicineCard from "@/components/MedicineCard";
import QuoteDrawer from "@/components/QuoteDrawer";
import { apiFetch, CategoryItem, MedicineCard as MedicineCardType } from "@/lib/api";

export default function CategoryLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [cat, setCat] = useState<CategoryItem | null>(null);
  const [items, setItems] = useState<MedicineCardType[]>([]);
  const [loading, setLoading] = useState(true);
  const [quoteMed, setQuoteMed] = useState<MedicineCardType | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch<CategoryItem[]>("/public/categories")
      .then((cats) => setCat(cats.find((c) => c.slug === slug) || null))
      .catch(() => {});
    apiFetch<{ items: MedicineCardType[] }>(`/public/medicines?category=${encodeURIComponent(slug)}&limit=50`)
      .then((res) => setItems(res.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-6 sm:p-8">
          <Link href="/products" className="text-xs font-semibold text-[#0B6E4F] hover:underline">
            ← All Therapeutic Segments
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-bold text-[#0F2D4A]">
            {cat?.name || slug.replace(/-/g, " ").toUpperCase()}
          </h1>
          {cat?.description && <p className="mt-2 max-w-2xl text-sm text-[#5B6570]">{cat.description}</p>}
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-lg bg-[#F4F7F6]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-[#5B6570]">No products currently listed in this segment.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((m) => (
              <MedicineCard key={m.id} medicine={m} onQuote={setQuoteMed} />
            ))}
          </div>
        )}
      </main>
      <QuoteDrawer medicine={quoteMed} open={!!quoteMed} onClose={() => setQuoteMed(null)} />
      <PublicFooter />
    </div>
  );
}
