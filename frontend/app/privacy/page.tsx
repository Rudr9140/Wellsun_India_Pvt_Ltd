import React from "react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-4 text-sm leading-relaxed text-[#5B6570]">
        <h1 className="font-heading text-3xl font-bold text-[#0F2D4A]">Privacy Policy (DPDP Act 2023 Aligned)</h1>
        <p>
          Wellsun India Pvt. Ltd. respects your privacy and processes business and professional contact information in compliance with the Digital Personal Data Protection (DPDP) Act, 2023.
        </p>
        <h2 className="font-heading text-lg font-bold text-[#0F2D4A]">1. Data We Collect</h2>
        <p>
          When you submit an agency application, wholesale quote request, rate-list download, or product review, we collect your name, firm name, phone number, city/state/district, and optional regulatory license numbers solely to fulfill your B2B request or verify professional reviews.
        </p>
        <h2 className="font-heading text-lg font-bold text-[#0F2D4A]">2. Retention &amp; Rights</h2>
        <p>
          We do not sell personal data. You may request access, correction, or deletion of your contact records at any time by writing to <a href="mailto:info@wellsun.in" className="text-[#0B6E4F] underline">info@wellsun.in</a>.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
