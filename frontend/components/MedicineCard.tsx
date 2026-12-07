"use client";

import React from "react";
import Link from "next/link";
import { Star, ArrowRight, Package } from "lucide-react";
import { MedicineCard as MedicineCardType, RX_LABELS, mediaUrl } from "@/lib/api";

export default function MedicineCard({
  medicine,
  onQuote,
}: {
  medicine: MedicineCardType;
  onQuote?: (med: MedicineCardType) => void;
}) {
  const rx = RX_LABELS[medicine.rx_schedule] || RX_LABELS.rx_schedule_h;
  const imgSrc = mediaUrl(medicine.primary_image?.url_webp_md || medicine.primary_image?.url_webp_sm);

  return (
    <div className="card-shadow group flex flex-col overflow-hidden rounded-lg border border-[#E2E8E5] bg-white transition hover:border-[#0B6E4F]/40">
      <Link href={`/products/${medicine.slug}`} className="relative block aspect-[4/3] w-full overflow-hidden bg-[#F4F7F6]">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={medicine.primary_image?.alt_text || `${medicine.brand_name} packaging`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-103"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#5B6570]">
            <Package className="h-10 w-10 opacity-40" />
          </div>
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {medicine.is_new_launch && (
            <span className="rounded-full bg-[#F5A524] px-2.5 py-0.5 text-[11px] font-bold text-[#0F2D4A]">
              New Launch
            </span>
          )}
          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${rx.cls}`}>
            {rx.label}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5B6570]">
          <span className="font-medium text-[#0B6E4F]">{medicine.category_name}</span>
          <span className="rounded bg-[#F4F7F6] px-2 py-0.5 font-medium text-[#0F2D4A]">
            {medicine.dosage_form_name}
          </span>
        </div>

        <Link href={`/products/${medicine.slug}`} className="mt-1.5 block">
          <h3 className="font-heading text-base font-bold text-[#0F2D4A] group-hover:text-[#0B6E4F]">
            {medicine.brand_name}
          </h3>
        </Link>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5B6570]">
          {medicine.composition_summary}
        </p>

        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between border-t border-[#F0F4F2] pt-2.5 text-xs text-[#5B6570]">
            <span>{medicine.pack_size}</span>
            {medicine.review_count > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-[#111827]">
                <Star className="h-3.5 w-3.5 fill-[#F5A524] text-[#F5A524]" />
                {medicine.avg_rating.toFixed(1)} ({medicine.review_count})
              </span>
            )}
          </div>

          <div className="mt-3 flex gap-2">
            <Link
              href={`/products/${medicine.slug}`}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs font-semibold text-[#0F2D4A] transition hover:bg-[#F4F7F6]"
            >
              Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {onQuote && (
              <button
                type="button"
                onClick={() => onQuote(medicine)}
                className="flex-1 rounded-lg bg-[#0B6E4F] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#08583F]"
              >
                Get Quote
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
