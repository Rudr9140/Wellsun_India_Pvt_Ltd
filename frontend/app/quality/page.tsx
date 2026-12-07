import React from "react";
import { ShieldCheck, Award, FileCheck2, CheckCircle2 } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";

export default function QualityPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F]">Quality &amp; Regulatory</span>
        <h1 className="mt-2 font-heading text-3xl font-bold text-[#0F2D4A]">
          WHO-GMP, ISO 9001:2015 &amp; DCGI Compliance
        </h1>
        <p className="mt-3 text-base text-[#5B6570]">
          Patient safety and therapeutic efficacy begin with uncompromising quality control across raw materials, manufacturing, and stability-tested packaging.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            { icon: <ShieldCheck className="h-7 w-7 text-[#0B6E4F]" />, title: "WHO-GMP Certified", desc: "Good Manufacturing Practices compliant facilities with controlled HVAC and cleanroom zones." },
            { icon: <Award className="h-7 w-7 text-[#0B6E4F]" />, title: "ISO 9001:2015", desc: "Audited quality management systems ensuring batch-to-batch consistency and traceability." },
            { icon: <FileCheck2 className="h-7 w-7 text-[#0B6E4F]" />, title: "DCGI Approved", desc: "Formulations approved by the Drug Controller General of India and State FDAs." },
          ].map((c) => (
            <div key={c.title} className="rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-6">
              {c.icon}
              <h2 className="mt-3 font-heading text-lg font-bold text-[#0F2D4A]">{c.title}</h2>
              <p className="mt-1.5 text-sm text-[#5B6570]">{c.desc}</p>
            </div>
          ))}
        </div>

        <section className="mt-10 rounded-xl border border-[#E2E8E5] p-6">
          <h2 className="font-heading text-xl font-bold text-[#0F2D4A]">4-Stage Quality Assurance Protocol</h2>
          <ul className="mt-4 space-y-3 text-sm text-[#111827]">
            {[
              "API & Excipient Qualification: Pharmacopoeial testing (IP/BP/USP) before batch release.",
              "In-Process Quality Control (IPQC): Weight variation, hardness, friability, and dissolution monitoring.",
              "Alu-Alu & Blister Integrity: Leak-test and moisture-barrier validation for tropical stability.",
              "Certificate of Analysis (COA): Available on request for every dispatched batch.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
