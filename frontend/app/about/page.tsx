import React from "react";
import Link from "next/link";
import { ShieldCheck, Factory, Users, Globe2 } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F]">About Wellsun India</span>
        <h1 className="mt-2 font-heading text-3xl font-bold text-[#0F2D4A] sm:text-4xl">
          Committed to Clinical Quality &amp; Ethical Pharma Distribution
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#5B6570]">
          Wellsun India Pvt. Ltd. is an Indian pharmaceutical company dedicated to manufacturing and marketing reliable, affordable, and bioequivalent formulations across Gastro, Antibiotics, Cardiac &amp; Diabetic, Orthopedic, Pediatric, Respiratory, and Nutraceutical segments.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-6">
            <Factory className="h-7 w-7 text-[#0B6E4F]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#0F2D4A]">WHO-GMP Manufacturing</h2>
            <p className="mt-1.5 text-sm text-[#5B6570]">
              State-of-the-art automated tablet, capsule, liquid oral, and sterile injectable lines adhering to Schedule M and WHO-GMP protocols.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-6">
            <ShieldCheck className="h-7 w-7 text-[#0B6E4F]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#0F2D4A]">Batch-Level Quality Assurance</h2>
            <p className="mt-1.5 text-sm text-[#5B6570]">
              Every batch undergoes raw-material assay, in-process checks, stability testing, and Alu-Alu moisture-barrier packaging.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-6">
            <Users className="h-7 w-7 text-[#0B6E4F]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#0F2D4A]">Partner-First B2B Network</h2>
            <p className="mt-1.5 text-sm text-[#5B6570]">
              40+ district agency partners supported with monopoly territory protection, promotional kits, and transparent trade margins.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-6">
            <Globe2 className="h-7 w-7 text-[#0B6E4F]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#0F2D4A]">Pan-India Logistics</h2>
            <p className="mt-1.5 text-sm text-[#5B6570]">
              24-hour dispatch turnaround from central warehousing to medical agencies, hospitals, and institutional buyers.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/products" className="rounded-lg bg-[#0B6E4F] px-5 py-3 text-sm font-semibold text-white">
            Explore Product Catalog
          </Link>
          <Link href="/become-an-agency" className="rounded-lg border border-[#D4DDD9] px-5 py-3 text-sm font-semibold text-[#0F2D4A]">
            Partner With Us
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
