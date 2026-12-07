"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ChevronRight, Star, ShieldCheck, Package, MessageCircle,
  ZoomIn, X, CheckCircle2, AlertTriangle, BadgeCheck
} from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import MedicineCard from "@/components/MedicineCard";
import QuoteDrawer from "@/components/QuoteDrawer";
import { apiFetch, MedicineDetail, RX_LABELS, mediaUrl, whatsappUrl } from "@/lib/api";

export default function MedicineDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [med, setMed] = useState<MedicineDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"spec" | "indications" | "moa" | "dosage" | "side_effects">("spec");
  const [reviewTab, setReviewTab] = useState<"all" | "doctors" | "partners">("all");
  const [quoteOpen, setQuoteOpen] = useState(false);

  // Review modal state
  const [revModalOpen, setRevModalOpen] = useState(false);
  const [revName, setRevName] = useState("");
  const [revRole, setRevRole] = useState("doctor");
  const [revCity, setRevCity] = useState("");
  const [revLicense, setRevLicense] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revSent, setRevSent] = useState(false);
  const [revError, setRevError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiFetch<MedicineDetail>(`/public/medicines/${slug}`)
      .then((d) => {
        setMed(d);
        setSelectedIdx(0);
      })
      .catch(() => setMed(null))
      .finally(() => setLoading(false));
  }, [slug]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!med) return;
    setRevError("");
    try {
      await apiFetch("/public/reviews", {
        method: "POST",
        body: JSON.stringify({
          medicine_id: med.id,
          reviewer_name: revName,
          reviewer_role: revRole,
          city: revCity,
          license_ref: revLicense || undefined,
          rating: revRating,
          title: revTitle || undefined,
          comment: revComment,
        }),
      });
      setRevSent(true);
    } catch (err: unknown) {
      setRevError(err instanceof Error ? err.message : "Failed to submit review");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <PublicHeader />
        <div className="mx-auto w-full max-w-7xl p-8">
          <div className="h-96 animate-pulse rounded-xl bg-[#F4F7F6]" />
        </div>
        <PublicFooter />
      </div>
    );
  }

  if (!med) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <PublicHeader />
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Medicine Not Found</h1>
          <p className="mt-2 text-sm text-[#5B6570]">This formulation may have been archived or moved.</p>
          <Link href="/products" className="mt-6 inline-block rounded-lg bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white">
            Browse Catalog
          </Link>
        </div>
        <PublicFooter />
      </div>
    );
  }

  const rx = RX_LABELS[med.rx_schedule] || RX_LABELS.rx_schedule_h;
  const activeImg = med.images[selectedIdx] || med.images[0];
  const filteredReviews = med.reviews.filter((r) => {
    if (reviewTab === "doctors") return r.reviewer_role === "doctor";
    if (reviewTab === "partners") return r.reviewer_role === "chemist" || r.reviewer_role === "distributor";
    return true;
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: med.brand_name,
    description: med.tagline || med.composition_summary,
    brand: { "@type": "Organization", name: "Wellsun India Pvt. Ltd." },
    image: activeImg ? mediaUrl(activeImg.url_webp_lg) : undefined,
    ...(med.review_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: med.avg_rating,
            reviewCount: med.review_count,
          },
        }
      : {}),
  };

  return (
    <div className="flex min-h-screen flex-col bg-white pb-16 md:pb-0">
      <PublicHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {/* Breadcrumb */}
        <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-[#5B6570]">
          <Link href="/" className="hover:text-[#0B6E4F]">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href={`/categories/${med.category_slug}`} className="hover:text-[#0B6E4F]">
            {med.category_name}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-[#0F2D4A]">{med.brand_name}</span>
        </nav>

        {/* Top PDP Grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Gallery */}
          <div className="lg:col-span-5">
            <div
              onClick={() => activeImg && setLightboxOpen(true)}
              className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-xl border border-[#E2E8E5] bg-[#F4F7F6]"
            >
              {activeImg ? (
                <>
                  <img
                    src={mediaUrl(activeImg.url_webp_lg)}
                    alt={activeImg.alt_text || med.brand_name}
                    className="h-full w-full object-contain p-4 transition duration-300 group-hover:scale-103"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-[#0F2D4A] shadow">
                    <ZoomIn className="h-3.5 w-3.5" /> Zoom
                  </span>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-[#5B6570]">
                  <Package className="h-16 w-16 opacity-30" />
                </div>
              )}
            </div>

            {med.images.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                {med.images.map((im, idx) => (
                  <button
                    key={im.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-[#F4F7F6] ${
                      idx === selectedIdx ? "border-[#0B6E4F]" : "border-transparent"
                    }`}
                  >
                    <img src={mediaUrl(im.url_webp_sm)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Summary & CTA */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${rx.cls}`}>
                {rx.label}
              </span>
              {med.is_new_launch && (
                <span className="rounded-full bg-[#F5A524] px-2.5 py-0.5 text-xs font-bold text-[#0F2D4A]">
                  New Launch
                </span>
              )}
              <span className="rounded-full bg-[#F4F7F6] px-2.5 py-0.5 text-xs font-medium text-[#0B6E4F]">
                {med.category_name}
              </span>
            </div>

            <h1 className="mt-3 font-heading text-3xl font-bold text-[#0F2D4A]">{med.brand_name}</h1>
            {med.tagline && <p className="mt-1 text-base text-[#5B6570]">{med.tagline}</p>}

            {med.review_count > 0 && (
              <div className="mt-3 flex items-center gap-2 text-sm">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(med.avg_rating) ? "fill-[#F5A524] text-[#F5A524]" : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold text-[#111827]">{med.avg_rating.toFixed(1)}</span>
                <span className="text-[#5B6570]">({med.review_count} verified reviews)</span>
              </div>
            )}

            {/* Composition Box */}
            <div className="mt-5 rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5B6570]">
                Active Composition
              </h2>
              <p className="mt-1 font-heading text-base font-bold text-[#0F2D4A]">
                {med.composition_summary}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E2E8E5] pt-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-[#5B6570]">Dosage Form</span>
                  <strong className="text-[#111827]">{med.dosage_form_name}</strong>
                </div>
                <div>
                  <span className="block text-[#5B6570]">Pack Size</span>
                  <strong className="text-[#111827]">{med.pack_size}</strong>
                </div>
                {med.packaging_type_name && (
                  <div>
                    <span className="block text-[#5B6570]">Packaging</span>
                    <strong className="text-[#111827]">{med.packaging_type_name}</strong>
                  </div>
                )}
              </div>
            </div>

            {med.show_mrp_public && med.mrp && (
              <div className="mt-4 text-sm text-[#111827]">
                Indicative MRP: <strong className="text-lg text-[#0F2D4A]">₹{med.mrp.toFixed(2)}</strong>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setQuoteOpen(true)}
                className="flex-1 rounded-lg bg-[#0B6E4F] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#08583F] sm:flex-none"
              >
                Request Wholesale Quote / Sample
              </button>
              <a
                href={whatsappUrl(undefined, `Hello Wellsun India, I need B2B PTR/PTS pricing for ${med.brand_name} (${med.pack_size}).`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#16A34A] px-5 py-3.5 text-sm font-semibold text-[#15803D] transition hover:bg-emerald-50"
              >
                <MessageCircle className="h-4 w-4" /> Enquire on WhatsApp
              </a>
            </div>

            <p className="mt-4 flex items-center gap-2 text-xs text-[#5B6570]">
              <ShieldCheck className="h-4 w-4 text-[#0B6E4F]" />
              Supplied strictly to licensed pharmacies, hospitals, and registered medical practitioners.
            </p>
          </div>
        </div>

        {/* Clinical Tabs */}
        <section className="mt-12 rounded-xl border border-[#E2E8E5] bg-white">
          <div className="flex overflow-x-auto border-b border-[#E2E8E5]">
            {[
              { id: "spec", label: "Specification" },
              { id: "indications", label: "Indications" },
              { id: "moa", label: "Mechanism of Action" },
              { id: "dosage", label: "Dosage & Storage" },
              { id: "side_effects", label: "Side Effects & Contraindications" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`whitespace-nowrap border-b-2 px-5 py-3.5 text-sm font-semibold transition ${
                  activeTab === t.id
                    ? "border-[#0B6E4F] text-[#0B6E4F]"
                    : "border-transparent text-[#5B6570] hover:text-[#0F2D4A]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6 text-sm leading-relaxed text-[#111827]">
            {activeTab === "spec" && (
              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-[#F4F7F6] p-3.5">
                  <dt className="text-xs font-semibold uppercase text-[#5B6570]">Brand Name</dt>
                  <dd className="mt-1 font-semibold text-[#0F2D4A]">{med.brand_name}</dd>
                </div>
                <div className="rounded-lg bg-[#F4F7F6] p-3.5">
                  <dt className="text-xs font-semibold uppercase text-[#5B6570]">Composition</dt>
                  <dd className="mt-1 font-semibold text-[#0F2D4A]">{med.composition_summary}</dd>
                </div>
                <div className="rounded-lg bg-[#F4F7F6] p-3.5">
                  <dt className="text-xs font-semibold uppercase text-[#5B6570]">Dosage Form &amp; Pack</dt>
                  <dd className="mt-1">{med.dosage_form_name} · {med.pack_size}</dd>
                </div>
                <div className="rounded-lg bg-[#F4F7F6] p-3.5">
                  <dt className="text-xs font-semibold uppercase text-[#5B6570]">HSN Code &amp; Shelf Life</dt>
                  <dd className="mt-1">HSN: {med.hsn_code || "30049099"} · {med.shelf_life_months || 24} Months</dd>
                </div>
              </dl>
            )}
            {activeTab === "indications" && (
              <div dangerouslySetInnerHTML={{ __html: med.indications || "<p>Refer to prescribing information.</p>" }} />
            )}
            {activeTab === "moa" && (
              <div dangerouslySetInnerHTML={{ __html: med.mechanism_of_action || "<p>Refer to prescribing information.</p>" }} />
            )}
            {activeTab === "dosage" && (
              <div className="space-y-4">
                <div dangerouslySetInnerHTML={{ __html: med.dosage_administration || "<p>As directed by the physician.</p>" }} />
                {med.storage_conditions && (
                  <p className="rounded-lg bg-[#F4F7F6] p-3 text-xs font-medium text-[#0F2D4A]">
                    <strong>Storage:</strong> {med.storage_conditions}
                  </p>
                )}
              </div>
            )}
            {activeTab === "side_effects" && (
              <div className="space-y-3">
                <div dangerouslySetInnerHTML={{ __html: med.side_effects || "<p>Generally well tolerated at recommended doses.</p>" }} />
                {med.contraindications && (
                  <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Contraindications:</strong>{" "}
                    <span dangerouslySetInnerHTML={{ __html: med.contraindications }} />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Reviews Section */}
        <section className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#0F2D4A]">
                Clinical &amp; Partner Feedback
              </h2>
              <p className="text-xs text-[#5B6570]">All reviews are moderated prior to publication.</p>
            </div>
            <button
              type="button"
              onClick={() => { setRevSent(false); setRevModalOpen(true); }}
              className="rounded-lg border border-[#0B6E4F] px-4 py-2 text-sm font-semibold text-[#0B6E4F] hover:bg-[#0B6E4F]/5"
            >
              Write a Review
            </button>
          </div>

          <div className="mt-4 flex gap-2 border-b border-[#E2E8E5] pb-3">
            {[
              { id: "all", label: `All (${med.reviews.length})` },
              { id: "doctors", label: `Doctors (${med.reviews.filter((r) => r.reviewer_role === "doctor").length})` },
              { id: "partners", label: `Agencies & Chemists (${med.reviews.filter((r) => r.reviewer_role !== "doctor").length})` },
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setReviewTab(tb.id as typeof reviewTab)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                  reviewTab === tb.id ? "bg-[#0F2D4A] text-white" : "bg-[#F4F7F6] text-[#5B6570]"
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {filteredReviews.length === 0 ? (
            <p className="mt-6 text-sm text-[#5B6570]">No approved reviews in this category yet.</p>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {filteredReviews.map((r) => (
                <div key={r.id} className="rounded-lg border border-[#E2E8E5] bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-sm font-bold text-[#0F2D4A]">{r.reviewer_name}</span>
                        {r.verification !== "none" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            <BadgeCheck className="h-3 w-3" />
                            {r.verification === "verified_doctor" ? "Verified Doctor" : "Verified Partner"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs capitalize text-[#5B6570]">
                        {r.reviewer_role} · {r.city}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${i < r.rating ? "fill-[#F5A524] text-[#F5A524]" : "text-slate-300"}`}
                        />
                      ))}
                    </div>
                  </div>
                  {r.title && <h4 className="mt-2 text-sm font-semibold text-[#111827]">{r.title}</h4>}
                  <p className="mt-1 text-xs leading-relaxed text-[#5B6570]">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related Medicines */}
        {med.related.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-xl font-bold text-[#0F2D4A]">
              More in {med.category_name}
            </h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {med.related.map((rm) => (
                <MedicineCard key={rm.id} medicine={rm} />
              ))}
            </div>
          </section>
        )}

        {/* PDP Statutory Disclaimer */}
        <div className="mt-12 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/60 p-4 text-xs text-[#0F2D4A]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <p>
            <strong>Disclaimer:</strong> Information provided is for educational and B2B reference for Registered Medical Practitioners, Hospitals, and Licensed Pharmacies only. Not intended for direct patient self-medication.
          </p>
        </div>
      </main>

      {/* Mobile Sticky CTA Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex gap-2 border-t border-[#E2E8E5] bg-white p-3 md:hidden">
        <button
          type="button"
          onClick={() => setQuoteOpen(true)}
          className="flex-1 rounded-lg bg-[#0B6E4F] py-2.5 text-xs font-semibold text-white"
        >
          Request Quote
        </button>
        <a
          href={whatsappUrl(undefined, `Hello Wellsun India, enquiry for ${med.brand_name}`)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 rounded-lg border border-[#16A34A] py-2.5 text-center text-xs font-semibold text-[#15803D]"
        >
          WhatsApp
        </a>
      </div>

      {/* Lightbox */}
      {lightboxOpen && activeImg && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-5 top-5 rounded-full bg-white p-2 text-[#0F2D4A]"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={mediaUrl(activeImg.url_webp_lg)}
            alt={med.brand_name}
            className="max-h-[85vh] max-w-full rounded-lg bg-white p-2"
          />
        </div>
      )}

      {/* Write Review Modal */}
      {revModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8E5] pb-3">
              <h3 className="font-heading text-lg font-bold text-[#0F2D4A]">Write a Review</h3>
              <button type="button" onClick={() => setRevModalOpen(false)}>
                <X className="h-5 w-5 text-[#5B6570]" />
              </button>
            </div>
            {revSent ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
                <p className="mt-3 font-semibold text-[#0F2D4A]">Submitted for Verification</p>
                <p className="mt-1 text-xs text-[#5B6570]">
                  Thank you! Your feedback will appear once reviewed by our moderation team.
                </p>
                <button
                  type="button"
                  onClick={() => setRevModalOpen(false)}
                  className="mt-4 rounded-lg bg-[#0B6E4F] px-5 py-2 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitReview} className="mt-4 space-y-3">
                {revError && <p className="text-xs text-[#DC2626]">{revError}</p>}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Role *</label>
                    <select
                      value={revRole}
                      onChange={(e) => setRevRole(e.target.value)}
                      className="w-full rounded-lg border border-[#D4DDD9] px-2.5 py-2 text-xs"
                    >
                      <option value="doctor">Doctor / HCP</option>
                      <option value="chemist">Chemist</option>
                      <option value="distributor">Agency / Distributor</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Rating *</label>
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#D4DDD9] px-2.5 py-2 text-xs"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} Stars</option>
                      ))}
                    </select>
                  </div>
                </div>
                <input
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Your Name / Firm *"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={revCity}
                    onChange={(e) => setRevCity(e.target.value)}
                    placeholder="City *"
                    className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                  />
                  <input
                    value={revLicense}
                    onChange={(e) => setRevLicense(e.target.value)}
                    placeholder="Reg. / License No. (optional)"
                    className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                  />
                </div>
                <input
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Headline (optional)"
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                />
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share clinical or supply experience (min 10 chars)..."
                  className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#0B6E4F] py-2.5 text-xs font-semibold text-white"
                >
                  Submit Review
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <QuoteDrawer medicine={med} open={quoteOpen} onClose={() => setQuoteOpen(false)} />
      <PublicFooter />
    </div>
  );
}
