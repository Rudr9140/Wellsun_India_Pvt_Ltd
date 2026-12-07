"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FileDown, CheckCircle2, AlertTriangle } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { apiFetch, mediaUrl } from "@/lib/api";

export default function RateListPage() {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [firmName, setFirmName] = useState("");
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloadData, setDownloadData] = useState<{ download_url: string; title: string; version_label: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10))) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ download_url: string; title: string; version_label: string }>("/public/leads/rate-list", {
        method: "POST",
        body: JSON.stringify({ name, city, phone, firm_name: firmName || undefined, consent_given: consent }),
      });
      setDownloadData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to unlock rate list");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7F6]">
      <PublicHeader />
      <main className="mx-auto w-full max-w-xl px-4 py-12 sm:px-6">
        <div className="card-shadow rounded-xl border border-[#E2E8E5] bg-white p-6 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F]">
            <FileDown className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F2D4A]">
            Download Master B2B Rate List
          </h1>
          <p className="mt-1.5 text-sm text-[#5B6570]">
            Access our complete wholesale PTR/PTS price list, pack sizes, and HSN codes in PDF format.
          </p>

          {downloadData ? (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
              <h2 className="mt-3 font-heading text-lg font-bold text-[#0F2D4A]">{downloadData.title}</h2>
              <p className="text-xs text-[#5B6570]">Version: {downloadData.version_label}</p>
              <a
                href={mediaUrl(downloadData.download_url)}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0B6E4F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#08583F]"
              >
                <FileDown className="h-4 w-4" /> Download PDF Now
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && <div className="rounded-lg bg-red-50 p-3 text-xs text-[#DC2626]">{error}</div>}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Your Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Firm / Pharmacy Name</label>
                <input
                  value={firmName}
                  onChange={(e) => setFirmName(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">City *</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Jaipur"
                    className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Mobile Number *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-start gap-2 text-xs text-[#5B6570]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  required
                  className="mt-0.5 rounded border-[#D4DDD9]"
                />
                <span>
                  I confirm I am a licensed chemist, distributor, or healthcare professional and accept the{" "}
                  <Link href="/privacy" className="underline text-[#0B6E4F]">Privacy Policy</Link>.
                </span>
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0B6E4F] py-3 text-sm font-semibold text-white hover:bg-[#08583F] disabled:opacity-60"
              >
                {loading ? "Preparing PDF..." : "Unlock & Download Rate List"}
              </button>
            </form>
          )}

          <div className="mt-6 flex items-start gap-2 rounded-lg bg-[#F4F7F6] p-3 text-[11px] text-[#5B6570]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
            <span>
              B2B trade reference only. Schedule H formulations are supplied exclusively against valid Drug License (Form 20B/21B).
            </span>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
