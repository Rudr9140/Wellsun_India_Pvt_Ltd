"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { MessageCircle, ArrowLeft } from "lucide-react";
import { apiFetch, whatsappUrl } from "@/lib/api";

interface LeadDetail {
  id: string;
  source: string;
  status: string;
  name: string;
  firm_name?: string;
  phone: string;
  email?: string;
  state?: string;
  district?: string;
  city?: string;
  drug_license_status?: string;
  drug_license_no?: string;
  gst_status?: string;
  gst_no?: string;
  medicine_brand?: string;
  message?: string;
  created_at: string;
  notes: { id: string; note: string; author_name: string; created_at: string }[];
  history: { id: string; from_status?: string; to_status: string; changed_at: string }[];
}

export default function AdminLeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [noteText, setNoteText] = useState("");

  function load() {
    apiFetch<LeadDetail>(`/admin/leads/${id}`).then(setLead).catch(() => {});
  }

  useEffect(() => { load(); }, [id]);

  async function updateStatus(status: string) {
    await apiFetch(`/admin/leads/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    await apiFetch(`/admin/leads/${id}/notes`, { method: "POST", body: JSON.stringify({ note: noteText }) });
    setNoteText("");
    load();
  }

  if (!lead) return <div className="text-sm text-[#5B6570]">Loading lead...</div>;

  return (
    <div className="space-y-6">
      <Link href="/admin/leads" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Lead CRM
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-[#E2E8E5] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-[#F4F7F6] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#0B6E4F]">
                  {lead.source.replace(/_/g, " ")}
                </span>
                <h1 className="mt-2 font-heading text-2xl font-bold text-[#0F2D4A]">
                  {lead.firm_name || lead.name}
                </h1>
                <p className="text-sm text-[#5B6570]">{lead.name} · {lead.phone} {lead.email && `· ${lead.email}`}</p>
              </div>
              <a
                href={whatsappUrl(lead.phone, `Hello ${lead.name}, thank you for contacting Wellsun India regarding ${lead.medicine_brand || "your enquiry"}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" /> Reply on WhatsApp
              </a>
            </div>

            <dl className="mt-6 grid gap-4 border-t border-[#E2E8E5] pt-4 text-xs sm:grid-cols-2">
              <div><dt className="text-[#5B6570]">Location</dt><dd className="font-semibold">{[lead.city, lead.district, lead.state].filter(Boolean).join(", ") || "—"}</dd></div>
              <div><dt className="text-[#5B6570]">Medicine Interest</dt><dd className="font-semibold">{lead.medicine_brand || "General / Catalog"}</dd></div>
              <div><dt className="text-[#5B6570]">Drug License</dt><dd className="font-semibold">{lead.drug_license_no || lead.drug_license_status || "—"}</dd></div>
              <div><dt className="text-[#5B6570]">GSTIN</dt><dd className="font-semibold">{lead.gst_no || lead.gst_status || "—"}</dd></div>
            </dl>

            {lead.message && (
              <div className="mt-4 rounded-lg bg-[#F4F7F6] p-3 text-xs text-[#111827]">
                <strong>Message:</strong> {lead.message}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E2E8E5] bg-white p-6">
            <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Internal Follow-up Notes</h2>
            <form onSubmit={addNote} className="mt-3 flex gap-2">
              <input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add call summary or next action..." className="flex-1 rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
              <button type="submit" className="rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white">Add Note</button>
            </form>
            <div className="mt-4 space-y-3">
              {lead.notes.map((n) => (
                <div key={n.id} className="rounded-lg bg-[#F4F7F6] p-3 text-xs">
                  <div className="flex justify-between font-semibold text-[#0F2D4A]">
                    <span>{n.author_name}</span>
                    <span className="text-[#5B6570]">{new Date(n.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-[#111827]">{n.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
            <h2 className="font-heading text-sm font-bold text-[#0F2D4A]">Pipeline Stage</h2>
            <select
              value={lead.status}
              onChange={(e) => updateStatus(e.target.value)}
              className="mt-3 w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2.5 text-sm font-semibold"
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="samples_sent">Samples Sent</option>
              <option value="agency_appointed">Agency Appointed</option>
              <option value="closed_won">Closed Won</option>
              <option value="closed_lost">Closed Lost</option>
            </select>
          </div>

          <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
            <h2 className="font-heading text-sm font-bold text-[#0F2D4A]">Status History</h2>
            <ul className="mt-3 space-y-2 text-xs">
              {lead.history.map((h) => (
                <li key={h.id} className="border-l-2 border-[#0B6E4F] pl-3">
                  <p className="font-semibold text-[#0F2D4A]">{h.to_status.replace(/_/g, " ")}</p>
                  <p className="text-[#5B6570]">{new Date(h.changed_at).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
