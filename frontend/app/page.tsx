"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck, Award, FileCheck2, ArrowRight, Pill, Stethoscope,
  HeartPulse, Activity, Wind, Baby, Sparkles, ShieldPlus, Handshake, FileDown
} from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import SearchAutocomplete from "@/components/SearchAutocomplete";
import MedicineCard from "@/components/MedicineCard";
import QuoteDrawer from "@/components/QuoteDrawer";
import { apiFetch, CategoryItem, MedicineCard as MedicineCardType } from "@/lib/api";

interface HomePayload {
  certifications: { id: string; name: string; valid_until?: string }[];
  new_launches: MedicineCardType[];
  featured: MedicineCardType[];
  stats: { formulations: number; divisions: number; distributors: number; live_catalog_count: number };
}

const CAT_ICONS: Record<string, React.ReactNode> = {
  Stethoscope: <Stethoscope className="h-6 w-6 text-[#0B6E4F]" />,
  ShieldPlus: <ShieldPlus className="h-6 w-6 text-[#0B6E4F]" />,
  HeartPulse: <HeartPulse className="h-6 w-6 text-[#0B6E4F]" />,
  Activity: <Activity className="h-6 w-6 text-[#0B6E4F]" />,
  Wind: <Wind className="h-6 w-6 text-[#0B6E4F]" />,
  Baby: <Baby className="h-6 w-6 text-[#0B6E4F]" />,
  Sparkles: <Sparkles className="h-6 w-6 text-[#0B6E4F]" />,
  Pill: <Pill className="h-6 w-6 text-[#0B6E4F]" />,
};

export default function HomePage() {
  const [home, setHome] = useState<HomePayload | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [dosageForms, setDosageForms] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [quoteMed, setQuoteMed] = useState<MedicineCardType | null>(null);

  useEffect(() => {
    apiFetch<HomePayload>("/public/home").then(setHome).catch(() => {});
    apiFetch<CategoryItem[]>("/public/categories").then(setCategories).catch(() => {});
    apiFetch<{ id: number; name: string; slug: string }[]>("/public/dosage-forms").then(setDosageForms).catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />

      {/* HERO */}
      <section className="relative border-b border-[#E2E8E5] bg-gradient-to-br from-[#F4F7F6] via-white to-[#EAF4F0] px-4 py-14 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-5xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0B6E4F]/20 bg-[#0B6E4F]/8 px-3.5 py-1 text-xs font-semibold text-[#0B6E4F]">
            <ShieldCheck className="h-3.5 w-3.5" /> WHO-GMP · ISO 9001:2015 · DCGI Approved
          </span>
          <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-[#0F2D4A] sm:text-5xl">
            Quality Medicines. Trusted Partnerships.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#5B6570] sm:text-lg">
            Clinical-grade formulations crafted for doctors, hospitals, and licensed pharmacies across India—backed by transparent B2B distributorship support.
          </p>

          <div className="mx-auto mt-7 max-w-2xl">
            <SearchAutocomplete variant="hero" />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/become-an-agency"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B6E4F] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#08583F]"
            >
              <Handshake className="h-4 w-4" /> Become an Agency Partner
            </Link>
            <Link
              href="/rate-list"
              className="inline-flex items-center gap-2 rounded-lg border border-[#D4DDD9] bg-white px-5 py-3 text-sm font-semibold text-[#0F2D4A] transition hover:bg-[#F4F7F6]"
            >
              <FileDown className="h-4 w-4 text-[#0B6E4F]" /> Download Master Rate List
            </Link>
          </div>
        </div>
      </section>

      {/* TRUST & COUNTERS BAR */}
      <section className="border-b border-[#E2E8E5] bg-white px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6 text-sm font-semibold text-[#0F2D4A]">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0B6E4F]" /> WHO-GMP Certified
            </span>
            <span className="inline-flex items-center gap-2">
              <Award className="h-5 w-5 text-[#0B6E4F]" /> ISO 9001:2015
            </span>
            <span className="inline-flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-[#0B6E4F]" /> DCGI Compliant
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-8">
            <div>
              <span className="block font-heading text-2xl font-bold text-[#0B6E4F]">
                {home?.stats.formulations || 250}+
              </span>
              <span className="text-xs font-medium text-[#5B6570]">Formulations</span>
            </div>
            <div>
              <span className="block font-heading text-2xl font-bold text-[#0F2D4A]">
                {home?.stats.divisions || 12}
              </span>
              <span className="text-xs font-medium text-[#5B6570]">Therapeutic Divisions</span>
            </div>
            <div>
              <span className="block font-heading text-2xl font-bold text-[#0F2D4A]">
                {home?.stats.distributors || 40}+
              </span>
              <span className="text-xs font-medium text-[#5B6570]">District Partners</span>
            </div>
          </div>
        </div>
      </section>

      {/* THERAPEUTIC SEGMENTS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[#0F2D4A]">Therapeutic Segments</h2>
            <p className="mt-1 text-sm text-[#5B6570]">Browse formulations by clinical specialty.</p>
          </div>
          <Link href="/products" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0B6E4F] hover:underline">
            View Full Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="card-shadow group rounded-lg border border-[#E2E8E5] bg-white p-5 transition hover:border-[#0B6E4F]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#F4F7F6] group-hover:bg-[#0B6E4F]/10">
                {CAT_ICONS[cat.icon || "Pill"] || <Pill className="h-6 w-6 text-[#0B6E4F]" />}
              </div>
              <h3 className="mt-3 font-heading text-base font-bold text-[#0F2D4A] group-hover:text-[#0B6E4F]">
                {cat.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-[#5B6570]">{cat.description}</p>
              <span className="mt-3 inline-block text-xs font-semibold text-[#0B6E4F]">
                {cat.medicine_count} Products →
              </span>
            </Link>
          ))}
        </div>

        {/* DOSAGE FORMS STRIP */}
        {dosageForms.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-2 rounded-lg border border-[#E2E8E5] bg-[#F4F7F6] px-4 py-3">
            <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-[#5B6570]">
              Dosage Forms:
            </span>
            {dosageForms.map((f) => (
              <Link
                key={f.id}
                href={`/products?form=${f.slug}`}
                className="rounded-full border border-[#D4DDD9] bg-white px-3.5 py-1 text-xs font-semibold text-[#0F2D4A] transition hover:border-[#0B6E4F] hover:text-[#0B6E4F]"
              >
                {f.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* NEW LAUNCHES */}
      {home && home.new_launches.length > 0 && (
        <section className="border-y border-[#E2E8E5] bg-[#F4F7F6] px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-7xl">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-[#F5A524]/20 px-3 py-0.5 text-xs font-bold text-[#B45309]">
                  Recently Introduced
                </span>
                <h2 className="mt-1 font-heading text-2xl font-bold text-[#0F2D4A]">New Launches</h2>
              </div>
              <Link href="/products?sort=newest" className="text-sm font-semibold text-[#0B6E4F] hover:underline">
                See all launches →
              </Link>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {home.new_launches.slice(0, 4).map((med) => (
                <MedicineCard key={med.id} medicine={med} onQuote={setQuoteMed} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FEATURED FORMULATIONS */}
      {home && home.featured.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#0F2D4A]">Featured Formulations</h2>
              <p className="mt-1 text-sm text-[#5B6570]">Most prescribed &amp; stocked SKUs across India.</p>
            </div>
            <Link href="/products" className="text-sm font-semibold text-[#0B6E4F] hover:underline">
              Browse all →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {home.featured.slice(0, 4).map((med) => (
              <MedicineCard key={med.id} medicine={med} onQuote={setQuoteMed} />
            ))}
          </div>
        </section>
      )}

      {/* AGENCY PARTNER SPOTLIGHT */}
      <section className="mx-auto mb-12 w-full max-w-7xl px-4 sm:px-6">
        <div className="rounded-xl bg-[#0F2D4A] p-8 text-white sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <span className="inline-block rounded-full bg-[#F5A524] px-3 py-0.5 text-xs font-bold text-[#0F2D4A]">
                B2B Distributorship &amp; PCD Franchise
              </span>
              <h2 className="mt-3 font-heading text-2xl font-bold sm:text-3xl">
                Partner with Wellsun India in Your District
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                Get exclusive district monopoly rights, promotional visual-aid kits, MR bags, timely dispatch from our WHO-GMP facility, and competitive PTR/PTS margins.
              </p>
              <div className="mt-5 grid gap-3 text-xs text-slate-200 sm:grid-cols-3">
                <div className="rounded-lg bg-white/10 p-3">
                  <strong className="block text-sm text-white">Monopoly Rights</strong>
                  Protected district-level distribution territory.
                </div>
                <div className="rounded-lg bg-white/10 p-3">
                  <strong className="block text-sm text-white">Promotional Kit</strong>
                  Visual aids, LBLs, reminder cards &amp; samples.
                </div>
                <div className="rounded-lg bg-white/10 p-3">
                  <strong className="block text-sm text-white">24-Hr Dispatch</strong>
                  Dedicated logistics &amp; cold-chain where needed.
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-3 lg:items-end">
              <Link
                href="/become-an-agency"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#08583F] lg:w-auto"
              >
                Apply for Agency Now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/rate-list"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/25 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 lg:w-auto"
              >
                View Master Rate List
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />

      <QuoteDrawer medicine={quoteMed} open={!!quoteMed} onClose={() => setQuoteMed(null)} />
    </div>
  );
}
