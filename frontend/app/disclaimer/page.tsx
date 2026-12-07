import React from "react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function DisclaimerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-4 text-sm leading-relaxed text-[#5B6570]">
        <h1 className="font-heading text-3xl font-bold text-[#0F2D4A]">Medical &amp; Regulatory Disclaimer</h1>
        <p>
          Information provided on this platform is for educational and B2B reference for Registered Medical Practitioners, Hospitals, and Licensed Pharmacies only.
        </p>
        <p>
          Product compositions, indications, and clinical summaries are derived from approved prescribing information and do not constitute medical advice or a substitute for professional clinical judgment.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
