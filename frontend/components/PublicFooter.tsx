"use client";

import React from "react";
import Link from "next/link";
import { MessageCircle, AlertTriangle, Mail, Phone, MapPin } from "lucide-react";
import { whatsappUrl } from "@/lib/api";

export default function PublicFooter() {
  return (
    <>
      <footer className="mt-auto bg-[#0F2D4A] text-slate-200">
        {/* Statutory Disclaimer Banner */}
        <div className="border-b border-white/10 bg-[#0B2239] px-4 py-3">
          <div className="mx-auto flex max-w-7xl items-start gap-2.5 text-xs text-slate-300 sm:items-center sm:px-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A524] sm:mt-0" />
            <p>
              <strong>Statutory Disclaimer:</strong> Information provided on this platform is for educational and B2B reference for Registered Medical Practitioners, Hospitals, and Licensed Pharmacies only. Schedule H formulations are supplied strictly against valid drug licenses.
            </p>
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B6E4F] font-heading text-base font-bold text-white">
                W
              </div>
              <span className="font-heading text-lg font-bold text-white">Wellsun India Pvt. Ltd.</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Trusted Indian pharmaceutical manufacturer committed to WHO-GMP quality standards and ethical B2B agency partnerships nationwide.
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-slate-300">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5A524]" />
                Plot 42, Pharma Industrial Estate, Phase-II, Baddi / New Delhi, India
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#F5A524]" />
                info@wellsun.in
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#F5A524]" />
                +91-98765-43210
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Catalog &amp; Segments
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link href="/products" className="hover:text-white">All Formulations</Link></li>
              <li><Link href="/categories/gastro-ppi" className="hover:text-white">Gastro &amp; PPI</Link></li>
              <li><Link href="/categories/antibiotics" className="hover:text-white">Antibiotics</Link></li>
              <li><Link href="/categories/cardiac-diabetic" className="hover:text-white">Cardiac &amp; Diabetic</Link></li>
              <li><Link href="/categories/pain-ortho" className="hover:text-white">Pain &amp; Ortho</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Partnerships &amp; Quality
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link href="/become-an-agency" className="hover:text-white">Become an Agency Partner</Link></li>
              <li><Link href="/rate-list" className="hover:text-white">Download Master Rate List</Link></li>
              <li><Link href="/quality" className="hover:text-white">WHO-GMP &amp; ISO Quality</Link></li>
              <li><Link href="/about" className="hover:text-white">About Wellsun India</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Sales</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Compliance &amp; ADR
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/pharmacovigilance" className="font-medium text-[#F5A524] hover:underline">
                  Pharmacovigilance / Report ADR
                </Link>
              </li>
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy (DPDP 2023)</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms of Use</Link></li>
              <li><Link href="/disclaimer" className="hover:text-white">Medical &amp; Legal Disclaimer</Link></li>
              <li className="pt-2">
                <Link href="/admin/login" className="text-xs text-slate-400 hover:text-white">
                  Staff Admin Portal →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">
          © 2026 Wellsun India Pvt. Ltd. All rights reserved.
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={whatsappUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Wellsun India on WhatsApp"
        className="fixed bottom-5 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg transition hover:scale-105 hover:bg-[#15803D]"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </>
  );
}
