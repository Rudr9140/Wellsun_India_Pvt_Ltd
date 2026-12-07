"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, MessageCircle } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import MedicineCard from "@/components/MedicineCard";
import QuoteDrawer from "@/components/QuoteDrawer";
import { apiFetch, CategoryItem, MedicineCard as MedicineCardType, whatsappUrl } from "@/lib/api";

interface CatalogResponse {
  items: MedicineCardType[];
  total: number;
  page: number;
  pages: number;
}

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [form, setForm] = useState(searchParams.get("form") || "");
  const [packaging, setPackaging] = useState(searchParams.get("packaging") || "");
  const [schedule, setSchedule] = useState(searchParams.get("schedule") || "");
  const [salt, setSalt] = useState(searchParams.get("salt") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "featured");
  const [page, setPage] = useState(Number(searchParams.get("page") || "1"));

  const [data, setData] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [forms, setForms] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [packs, setPacks] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quoteMed, setQuoteMed] = useState<MedicineCardType | null>(null);

  useEffect(() => {
    apiFetch<CategoryItem[]>("/public/categories").then(setCategories).catch(() => {});
    apiFetch<{ id: number; name: string; slug: string }[]>("/public/dosage-forms").then(setForms).catch(() => {});
    apiFetch<{ id: number; name: string; slug: string }[]>("/public/packaging-types").then(setPacks).catch(() => {});
  }, []);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (form) params.set("form", form);
    if (packaging) params.set("packaging", packaging);
    if (schedule) params.set("schedule", schedule);
    if (salt) params.set("salt", salt);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");

    try {
      const res = await apiFetch<CatalogResponse>(`/public/medicines?${params.toString()}`);
      setData(res);
    } catch {
      setData({ items: [], total: 0, page: 1, pages: 0 });
    } finally {
      setLoading(false);
    }
  }, [q, category, form, packaging, schedule, salt, sort, page]);

  useEffect(() => {
    loadMedicines();
  }, [loadMedicines]);

  function clearFilters() {
    setQ("");
    setCategory("");
    setForm("");
    setPackaging("");
    setSchedule("");
    setSalt("");
    setPage(1);
    router.replace("/products");
  }

  const FilterPanel = () => (
    <div className="space-y-6">
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6570]">
          Search Brand / Salt
        </label>
        <input
          type="text"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="e.g. Welpan, Cefixime..."
          className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm focus:border-[#0B6E4F] focus:outline-none"
        />
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5B6570]">
          Therapeutic Segment
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => { setCategory(""); setPage(1); }}
            className={`block w-full rounded-md px-2.5 py-1.5 text-left text-sm ${
              !category ? "bg-[#0B6E4F]/10 font-semibold text-[#0B6E4F]" : "text-[#111827] hover:bg-[#F4F7F6]"
            }`}
          >
            All Segments
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => { setCategory(c.slug); setPage(1); }}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm ${
                category === c.slug ? "bg-[#0B6E4F]/10 font-semibold text-[#0B6E4F]" : "text-[#111827] hover:bg-[#F4F7F6]"
              }`}
            >
              <span>{c.name}</span>
              <span className="text-xs text-[#5B6570]">{c.medicine_count}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5B6570]">
          Dosage Form
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {forms.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => { setForm(form === f.slug ? "" : f.slug); setPage(1); }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                form === f.slug
                  ? "border-[#0B6E4F] bg-[#0B6E4F] text-white"
                  : "border-[#D4DDD9] bg-white text-[#111827] hover:bg-[#F4F7F6]"
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5B6570]">
          Packaging Type
        </h3>
        <select
          value={packaging}
          onChange={(e) => { setPackaging(e.target.value); setPage(1); }}
          className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm"
        >
          <option value="">All Packaging</option>
          {packs.map((p) => (
            <option key={p.id} value={p.slug}>{p.name}</option>
          ))}
        </select>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5B6570]">
          Schedule
        </h3>
        <select
          value={schedule}
          onChange={(e) => { setSchedule(e.target.value); setPage(1); }}
          className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm"
        >
          <option value="">All Schedules</option>
          <option value="rx_schedule_h">Schedule H Rx</option>
          <option value="rx_other">Rx</option>
          <option value="otc">OTC</option>
          <option value="nutraceutical">Nutraceutical</option>
        </select>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs font-semibold text-[#0F2D4A] hover:bg-[#F4F7F6]"
      >
        Clear All Filters
      </button>
    </div>
  );

  const activeChips = [
    q && { label: `Search: ${q}`, clear: () => setQ("") },
    salt && { label: `Salt: ${salt}`, clear: () => setSalt("") },
    category && { label: `Segment: ${category}`, clear: () => setCategory("") },
    form && { label: `Form: ${form}`, clear: () => setForm("") },
    packaging && { label: `Pack: ${packaging}`, clear: () => setPackaging("") },
    schedule && { label: `Schedule: ${schedule}`, clear: () => setSchedule("") },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8E5] pb-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0F2D4A] sm:text-3xl">
            Product Catalog
          </h1>
          <p className="mt-1 text-sm text-[#5B6570]">
            {data ? `${data.total} formulation${data.total === 1 ? "" : "s"} found` : "Loading catalog..."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D4DDD9] px-3.5 py-2 text-sm font-semibold text-[#0F2D4A] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm font-medium text-[#0F2D4A]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest Launches</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="name_asc">Sort: Name (A–Z)</option>
            <option value="name_desc">Sort: Name (Z–A)</option>
          </select>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {activeChips.map((ch) => (
            <button
              key={ch.label}
              type="button"
              onClick={ch.clear}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6E4F]/10 px-3 py-1 text-xs font-semibold text-[#0B6E4F]"
            >
              {ch.label} <X className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-4">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-lg border border-[#E2E8E5] bg-white p-5">
            <FilterPanel />
          </div>
        </aside>

        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-lg bg-[#F4F7F6]" />
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((med) => (
                  <MedicineCard key={med.id} medicine={med} onQuote={setQuoteMed} />
                ))}
              </div>

              {data.pages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                    className="rounded-lg border border-[#D4DDD9] px-3.5 py-2 text-sm font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-sm text-[#5B6570]">
                    Page {page} of {data.pages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= data.pages}
                    onClick={() => setPage(page + 1)}
                    className="rounded-lg border border-[#D4DDD9] px-3.5 py-2 text-sm font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-lg border border-[#E2E8E5] bg-[#F4F7F6] p-10 text-center">
              <h3 className="font-heading text-lg font-bold text-[#0F2D4A]">No matching formulations found</h3>
              <p className="mt-1 text-sm text-[#5B6570]">
                Try clearing some filters or ask our sales team on WhatsApp for custom requirements.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-[#D4DDD9] bg-white px-4 py-2 text-sm font-semibold text-[#0F2D4A]"
                >
                  Clear Filters
                </button>
                <a
                  href={whatsappUrl(undefined, `Hello Wellsun India, I am looking for: ${q || salt || "a formulation"}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white"
                >
                  <MessageCircle className="h-4 w-4" /> Ask on WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 lg:hidden">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8E5] pb-3">
              <h2 className="font-heading text-lg font-bold text-[#0F2D4A]">Filters</h2>
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X className="h-5 w-5 text-[#5B6570]" />
              </button>
            </div>
            <FilterPanel />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-5 w-full rounded-lg bg-[#0B6E4F] py-3 text-sm font-semibold text-white"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}

      <QuoteDrawer medicine={quoteMed} open={!!quoteMed} onClose={() => setQuoteMed(null)} />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <Suspense fallback={<div className="mx-auto max-w-7xl p-8 text-sm text-[#5B6570]">Loading catalog...</div>}>
        <CatalogContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
