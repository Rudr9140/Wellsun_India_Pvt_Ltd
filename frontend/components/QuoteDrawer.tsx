"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X, CheckCircle2, MessageCircle } from "lucide-react";
import { apiFetch, INDIAN_STATES, MedicineCard, whatsappUrl } from "@/lib/api";

export default function QuoteDrawer({
  medicine,
  open,
  onClose,
}: {
  medicine: MedicineCard | null;
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [firmName, setFirmName] = useState("");
  const [phone, setPhone] = useState("");
  const [stateVal, setStateVal] = useState("");
  const [district, setDistrict] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(true);
  const [honeypot, setHoneypot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (!open) return null;

  const districts = stateVal ? INDIAN_STATES[stateVal] || [] : [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10))) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/public/leads/quote", {
        method: "POST",
        body: JSON.stringify({
          name,
          firm_name: firmName || undefined,
          phone,
          state: stateVal || undefined,
          district: district || undefined,
          medicine_id: medicine?.id,
          message: message || `Wholesale quote / sample request for ${medicine?.brand_name || "catalog"}`,
          consent_given: consent,
          page_url: typeof window !== "undefined" ? window.location.href : undefined,
          honeypot,
        }),
      });
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit request");
    } finally {
      setLoading(false);
    }
  }

  function resetAndClose() {
    setDone(false);
    setError("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8E5] px-5 py-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0F2D4A]">
              Request Wholesale Quote / Sample
            </h2>
            {medicine && (
              <p className="text-xs font-medium text-[#0B6E4F]">
                Product: {medicine.brand_name} ({medicine.pack_size})
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#5B6570] hover:bg-[#F4F7F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {done ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" />
              <h3 className="mt-3 font-heading text-xl font-bold text-[#0F2D4A]">
                Quote Request Received
              </h3>
              <p className="mt-2 text-sm text-[#5B6570]">
                Our institutional &amp; wholesale sales team will share PTR/PTS rates and sample availability shortly.
              </p>
              <a
                href={whatsappUrl(
                  undefined,
                  `Hello Wellsun India, I just requested a wholesale quote for ${medicine?.brand_name || "your products"}. My name is ${name} (${phone}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" /> Fast-track on WhatsApp
              </a>
              <button
                type="button"
                onClick={resetAndClose}
                className="mt-3 w-full rounded-lg border border-[#D4DDD9] px-4 py-2.5 text-sm font-semibold text-[#0F2D4A]"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
              />
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-xs font-medium text-[#DC2626]">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Your Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dr. Rajesh Sharma / Suresh Medicos"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm focus:border-[#0B6E4F] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Firm / Clinic / Hospital</label>
                <input
                  value={firmName}
                  onChange={(e) => setFirmName(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm focus:border-[#0B6E4F] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Mobile / WhatsApp Number *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm focus:border-[#0B6E4F] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">State</label>
                  <select
                    value={stateVal}
                    onChange={(e) => {
                      setStateVal(e.target.value);
                      setDistrict("");
                    }}
                    className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2.5 text-sm focus:border-[#0B6E4F] focus:outline-none"
                  >
                    <option value="">Select state</option>
                    {Object.keys(INDIAN_STATES).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">District</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    disabled={!stateVal}
                    className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2.5 text-sm focus:border-[#0B6E4F] focus:outline-none disabled:bg-[#F4F7F6]"
                  >
                    <option value="">Select district</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Requirement / Quantity</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. Monthly box requirement or sample pack request"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm focus:border-[#0B6E4F] focus:outline-none"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-[#5B6570]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  required
                  className="mt-0.5 rounded border-[#D4DDD9] text-[#0B6E4F]"
                />
                <span>
                  I consent to Wellsun India contacting me regarding this B2B enquiry as per the{" "}
                  <Link href="/privacy" className="underline text-[#0B6E4F]">Privacy Policy</Link>.
                </span>
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0B6E4F] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#08583F] disabled:opacity-60"
              >
                {loading ? "Submitting..." : "Submit Quote Request"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
