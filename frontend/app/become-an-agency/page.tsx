"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle, ShieldCheck, Truck, Award } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { apiFetch, INDIAN_STATES, whatsappUrl } from "@/lib/api";

export default function BecomeAgencyPage() {
  const [name, setName] = useState("");
  const [firmName, setFirmName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [stateVal, setStateVal] = useState("");
  const [district, setDistrict] = useState("");
  const [dlStatus, setDlStatus] = useState("have");
  const [dlNo, setDlNo] = useState("");
  const [gstStatus, setGstStatus] = useState("have");
  const [gstNo, setGstNo] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(true);
  const [honeypot, setHoneypot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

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
      await apiFetch("/public/leads/agency", {
        method: "POST",
        body: JSON.stringify({
          name,
          firm_name: firmName,
          phone,
          email: email || undefined,
          state: stateVal,
          district,
          drug_license_status: dlStatus,
          drug_license_no: dlNo || undefined,
          gst_status: gstStatus,
          gst_no: gstNo || undefined,
          message: message || undefined,
          consent_given: consent,
          page_url: typeof window !== "undefined" ? window.location.href : undefined,
          honeypot,
        }),
      });
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit application");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-block rounded-full bg-[#F5A524]/20 px-3 py-1 text-xs font-bold text-[#B45309]">
              PCD &amp; District Distributorship
            </span>
            <h1 className="mt-3 font-heading text-3xl font-bold text-[#0F2D4A]">
              Become an Authorized Wellsun Agency Partner
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5B6570]">
              Join 40+ active district distributors across India. We offer transparent monopoly territories, promotional support kits, and WHO-GMP certified formulations.
            </p>

            <div className="mt-6 space-y-4">
              <div className="flex gap-3 rounded-lg border border-[#E2E8E5] bg-[#F4F7F6] p-4">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#0B6E4F]" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F2D4A]">Exclusive Territory Rights</h3>
                  <p className="text-xs text-[#5B6570]">District-level monopoly protection with zero internal competition.</p>
                </div>
              </div>
              <div className="flex gap-3 rounded-lg border border-[#E2E8E5] bg-[#F4F7F6] p-4">
                <Award className="h-5 w-5 shrink-0 text-[#0B6E4F]" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F2D4A]">Complete Marketing Kit</h3>
                  <p className="text-xs text-[#5B6570]">Visual aids, MR bags, prescription pads, LBLs, and physician samples.</p>
                </div>
              </div>
              <div className="flex gap-3 rounded-lg border border-[#E2E8E5] bg-[#F4F7F6] p-4">
                <Truck className="h-5 w-5 shrink-0 text-[#0B6E4F]" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F2D4A]">24-Hour Dispatch</h3>
                  <p className="text-xs text-[#5B6570]">Consistent inventory availability across 250+ SKUs.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="card-shadow rounded-xl border border-[#E2E8E5] bg-white p-6 sm:p-8">
              {done ? (
                <div className="py-10 text-center">
                  <CheckCircle2 className="mx-auto h-14 w-14 text-[#16A34A]" />
                  <h2 className="mt-4 font-heading text-2xl font-bold text-[#0F2D4A]">
                    Application Submitted Successfully!
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[#5B6570]">
                    Thank you, <strong>{name}</strong>. Our Regional Sales Manager will verify territory availability for{" "}
                    <strong>{district}, {stateVal}</strong> and contact you shortly.
                  </p>
                  <a
                    href={whatsappUrl(
                      undefined,
                      `Hello Wellsun India, I just submitted an Agency Partner application for ${district}, ${stateVal} (Firm: ${firmName}, Phone: ${phone}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-4 w-4" /> Chat on WhatsApp Now
                  </a>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="font-heading text-xl font-bold text-[#0F2D4A]">Agency Application Form</h2>
                  <input type="text" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" tabIndex={-1} />
                  {error && <div className="rounded-lg bg-red-50 p-3 text-xs font-medium text-[#DC2626]">{error}</div>}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Firm / Agency Name *</label>
                      <input
                        required
                        value={firmName}
                        onChange={(e) => setFirmName(e.target.value)}
                        placeholder="e.g. Agrawal Pharma Distributors"
                        className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Contact Person *</label>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Mobile / WhatsApp *</label>
                      <input
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Email Address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Optional"
                        className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">State *</label>
                      <select
                        required
                        value={stateVal}
                        onChange={(e) => { setStateVal(e.target.value); setDistrict(""); }}
                        className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="">Select state</option>
                        {Object.keys(INDIAN_STATES).map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">District *</label>
                      <select
                        required
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        disabled={!stateVal}
                        className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2.5 text-sm disabled:bg-[#F4F7F6]"
                      >
                        <option value="">Select district</option>
                        {districts.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Drug License (20B/21B) *</label>
                      <select
                        value={dlStatus}
                        onChange={(e) => setDlStatus(e.target.value)}
                        className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="have">Active Drug License</option>
                        <option value="applied">Applied / In Process</option>
                        <option value="none">Not Yet</option>
                      </select>
                      {dlStatus === "have" && (
                        <input
                          value={dlNo}
                          onChange={(e) => setDlNo(e.target.value)}
                          placeholder="Drug License No. (optional)"
                          className="mt-2 w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                        />
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">GST Registration *</label>
                      <select
                        value={gstStatus}
                        onChange={(e) => setGstStatus(e.target.value)}
                        className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="have">Active GSTIN</option>
                        <option value="applied">Applied / In Process</option>
                        <option value="none">Not Yet</option>
                      </select>
                      {gstStatus === "have" && (
                        <input
                          value={gstNo}
                          onChange={(e) => setGstNo(e.target.value)}
                          placeholder="GSTIN (optional)"
                          className="mt-2 w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Preferred Therapeutic Segments / Notes</label>
                    <textarea
                      rows={2}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm"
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
                      I agree to Wellsun India processing my business contact details for distributorship evaluation per the{" "}
                      <Link href="/privacy" className="underline text-[#0B6E4F]">Privacy Policy</Link>.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-[#0B6E4F] py-3.5 text-sm font-semibold text-white transition hover:bg-[#08583F] disabled:opacity-60"
                  >
                    {loading ? "Submitting Application..." : "Submit Agency Application"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
