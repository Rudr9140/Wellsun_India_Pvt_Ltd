"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, MessageCircle, CheckCircle2 } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import { apiFetch, whatsappUrl } from "@/lib/api";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiFetch("/public/leads/contact", {
        method: "POST",
        body: JSON.stringify({ name, phone, email: email || undefined, city: city || undefined, message, consent_given: consent }),
      });
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <h1 className="font-heading text-3xl font-bold text-[#0F2D4A]">Contact Wellsun India</h1>
        <p className="mt-2 text-sm text-[#5B6570]">
          Reach out for institutional supply, wholesale enquiries, or regulatory documentation.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-5 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#0B6E4F]" />
                <div>
                  <strong className="block text-[#0F2D4A]">Corporate &amp; Plant Address</strong>
                  <span className="text-[#5B6570]">Plot 42, Pharma Industrial Estate, Phase-II, Baddi / New Delhi, India</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-[#0B6E4F]" />
                <div>
                  <strong className="block text-[#0F2D4A]">Trade Helpline</strong>
                  <span className="text-[#5B6570]">+91-98765-43210</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-[#0B6E4F]" />
                <div>
                  <strong className="block text-[#0F2D4A]">Email</strong>
                  <span className="text-[#5B6570]">info@wellsun.in</span>
                </div>
              </div>
            </div>

            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-5 w-5" /> Chat Directly on WhatsApp
            </a>
          </div>

          <div className="lg:col-span-7">
            <div className="card-shadow rounded-xl border border-[#E2E8E5] bg-white p-6">
              {done ? (
                <div className="py-10 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A]" />
                  <h2 className="mt-3 font-heading text-xl font-bold text-[#0F2D4A]">Enquiry Received</h2>
                  <p className="mt-1 text-sm text-[#5B6570]">Our team will respond within 1 business day.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="font-heading text-lg font-bold text-[#0F2D4A]">Send an Enquiry</h2>
                  {error && <p className="text-xs text-[#DC2626]">{error}</p>}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name *" className="rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm" />
                    <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number *" className="rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm" />
                    <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (optional)" className="rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm" />
                  </div>
                  <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help you? *" className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
                  <label className="flex items-start gap-2 text-xs text-[#5B6570]">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5" />
                    <span>I consent to Wellsun India contacting me per the <Link href="/privacy" className="underline text-[#0B6E4F]">Privacy Policy</Link>.</span>
                  </label>
                  <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#0B6E4F] py-3 text-sm font-semibold text-white">
                    {loading ? "Sending..." : "Send Message"}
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
