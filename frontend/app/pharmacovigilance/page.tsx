import React from "react";
import { AlertTriangle, Mail, Phone } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function PharmacovigilancePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D97706]">
          <AlertTriangle className="h-4 w-4" /> Drug Safety &amp; ADR Reporting
        </div>
        <h1 className="mt-2 font-heading text-3xl font-bold text-[#0F2D4A]">
          Pharmacovigilance &amp; Adverse Drug Reaction (ADR) Contact
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5B6570]">
          Wellsun India Pvt. Ltd. is committed to continuous patient safety monitoring in accordance with the Pharmacovigilance Programme of India (PvPI) and CDSCO guidelines. Healthcare professionals, pharmacists, and patients can report any suspected Adverse Drug Reaction (ADR) or product quality complaint directly to our Drug Safety Officer.
        </p>

        <div className="mt-8 rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-6 space-y-3 text-sm">
          <p><strong className="text-[#0F2D4A]">Pharmacovigilance Officer:</strong> Dr. Ananya Sharma</p>
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#0B6E4F]" />
            <strong>Dedicated ADR Email:</strong> <a href="mailto:pv@wellsun.in" className="text-[#0B6E4F] underline">pv@wellsun.in</a>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-[#0B6E4F]" />
            <strong>24x7 Safety Helpline:</strong> +91-11-4000-2200
          </p>
        </div>

        <section className="mt-8 space-y-2 text-sm text-[#111827]">
          <h2 className="font-heading text-lg font-bold text-[#0F2D4A]">Information to Include When Reporting</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[#5B6570]">
            <li>Suspected Wellsun product name, batch number, and expiry date</li>
            <li>Description of the adverse event and onset date</li>
            <li>Patient initials, age, and gender (do not include full personal identifiers)</li>
            <li>Reporter contact details (Doctor / Pharmacist / Consumer) for follow-up</li>
          </ul>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
