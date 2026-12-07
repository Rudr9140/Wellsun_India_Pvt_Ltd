import React from "react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-4 text-sm leading-relaxed text-[#5B6570]">
        <h1 className="font-heading text-3xl font-bold text-[#0F2D4A]">Terms of Use</h1>
        <p>
          This portal is operated by Wellsun India Pvt. Ltd. as an informational and B2B trade catalog for Registered Medical Practitioners, Hospitals, Licensed Chemists, and Authorized Distributors.
        </p>
        <p>
          No online checkout or direct-to-consumer sale of Schedule H prescription drugs is conducted on this website. All wholesale supplies are subject to verification of valid Drug License (Form 20B/21B) and GST registration.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
