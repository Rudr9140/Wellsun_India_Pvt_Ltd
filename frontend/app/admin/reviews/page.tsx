"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Check, BadgeCheck, X, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ReviewRow {
  id: string;
  medicine_brand: string;
  reviewer_name: string;
  reviewer_role: string;
  city: string;
  license_ref?: string;
  rating: number;
  title?: string;
  comment: string;
  status: string;
  verification: string;
  created_at: string;
}

export default function AdminReviewsPage() {
  const [tab, setTab] = useState("pending");
  const [items, setItems] = useState<ReviewRow[]>([]);
  const [selected, setSelected] = useState<ReviewRow | null>(null);
  const [editedComment, setEditedComment] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    const res = await apiFetch<{ items: ReviewRow[] }>(`/admin/reviews?status=${tab}`);
    setItems(res.items);
    setSelected(res.items[0] || null);
    if (res.items[0]) setEditedComment(res.items[0].comment);
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  async function approve(verification: string) {
    if (!selected) return;
    await apiFetch(`/admin/reviews/${selected.id}/approve`, {
      method: "POST",
      body: JSON.stringify({ verification, comment: editedComment }),
    });
    load();
  }

  async function reject() {
    if (!selected) return;
    await apiFetch(`/admin/reviews/${selected.id}/reject`, {
      method: "POST",
      body: JSON.stringify({ rejection_reason: rejectReason || "Did not meet moderation guidelines" }),
    });
    setRejectReason("");
    load();
  }

  async function remove() {
    if (!selected || !confirm("Delete this review permanently?")) return;
    await apiFetch(`/admin/reviews/${selected.id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Review Moderation Queue</h1>

      <div className="flex gap-2">
        {["pending", "approved", "rejected"].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setTab(s)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize ${
              tab === s ? "bg-[#0B6E4F] text-white" : "border border-[#D4DDD9] bg-white text-[#5B6570]"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          {items.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8E5] bg-white p-6 text-center text-xs text-[#5B6570]">
              No {tab} reviews.
            </div>
          ) : (
            items.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => { setSelected(r); setEditedComment(r.comment); }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  selected?.id === r.id ? "border-[#0B6E4F] bg-[#0B6E4F]/5" : "border-[#E2E8E5] bg-white hover:bg-[#F4F7F6]"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-[#0F2D4A]">{r.medicine_brand}</strong>
                  <span className="font-bold text-[#D97706]">{r.rating} ★</span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#111827]">{r.reviewer_name} · {r.reviewer_role}</p>
                <p className="mt-1 line-clamp-2 text-xs text-[#5B6570]">{r.comment}</p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="rounded-xl border border-[#E2E8E5] bg-white p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#0F2D4A]">{selected.medicine_brand}</h2>
                  <p className="text-xs text-[#5B6570]">
                    By <strong>{selected.reviewer_name}</strong> ({selected.reviewer_role}) · {selected.city}
                    {selected.license_ref && ` · Reg: ${selected.license_ref}`}
                  </p>
                </div>
                <button type="button" onClick={remove} className="rounded p-1.5 text-[#DC2626] hover:bg-red-50" title="Delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {selected.title && <p className="text-sm font-semibold text-[#111827]">{selected.title}</p>}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6570]">
                  Comment (editable to redact unapproved claims/PII before approval)
                </label>
                <textarea
                  rows={4}
                  value={editedComment}
                  onChange={(e) => setEditedComment(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DDD9] p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => approve("none")} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white">
                  <Check className="h-4 w-4" /> Approve
                </button>
                <button type="button" onClick={() => approve("verified_doctor")} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2D4A] px-3.5 py-2 text-xs font-semibold text-white">
                  <BadgeCheck className="h-4 w-4" /> Approve as Verified Doctor
                </button>
                <button type="button" onClick={() => approve("verified_partner")} className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-[#0B6E4F]">
                  <BadgeCheck className="h-4 w-4" /> Approve as Verified Partner
                </button>
              </div>

              <div className="flex gap-2 border-t border-[#E2E8E5] pt-4">
                <input
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Rejection reason..."
                  className="flex-1 rounded-lg border border-[#D4DDD9] px-3 py-2 text-xs"
                />
                <button type="button" onClick={reject} className="inline-flex items-center gap-1 rounded-lg border border-[#DC2626] px-3.5 py-2 text-xs font-semibold text-[#DC2626]">
                  <X className="h-4 w-4" /> Reject
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E2E8E5] bg-white p-10 text-center text-xs text-[#5B6570]">
              Select a review to moderate.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
