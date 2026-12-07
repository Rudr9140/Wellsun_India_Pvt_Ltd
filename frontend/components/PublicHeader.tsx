"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, FileDown, ShieldCheck } from "lucide-react";
import SearchAutocomplete from "./SearchAutocomplete";

const NAV_LINKS = [
  { href: "/products", label: "Products" },
  { href: "/become-an-agency", label: "Agency" },
  { href: "/quality", label: "Quality" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8E5] bg-white/95 backdrop-blur">
      {/* Top compliance micro-bar */}
      <div className="bg-[#0F2D4A] px-4 py-1.5 text-center text-[11px] text-slate-200">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#F5A524]" />
          WHO-GMP &amp; ISO 9001:2015 Certified Formulations · B2B Reference for Registered Medical Practitioners &amp; Licensed Pharmacies
        </span>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B6E4F] font-heading text-lg font-bold text-white">
            W
          </div>
          <div>
            <span className="block font-heading text-base font-bold leading-tight text-[#0F2D4A]">
              Wellsun India
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wider text-[#5B6570]">
              Pharmaceuticals Pvt. Ltd.
            </span>
          </div>
        </Link>

        {/* Compact header search (desktop) */}
        <div className="hidden max-w-xs flex-1 lg:block">
          <SearchAutocomplete variant="header" placeholder="Search brand or salt..." />
        </div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-[#111827] transition hover:text-[#0B6E4F]"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/rate-list"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#08583F]"
          >
            <FileDown className="h-4 w-4" />
            Rate List
          </Link>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8E5] text-[#0F2D4A] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2E8E5] bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="mb-3">
            <SearchAutocomplete variant="header" placeholder="Search brand or salt..." />
          </div>
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F4F7F6]"
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/rate-list"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <FileDown className="h-4 w-4" /> Download Master Rate List
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
