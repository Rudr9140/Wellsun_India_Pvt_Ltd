"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { FileDown, LayoutGrid, List, MessageCircle } from "lucide-react";
import { API_URL, apiFetch, whatsappUrl } from "@/lib/api";

interface LeadRow {
  id: string;
  source: string;
  status: string;
  name: string;
  firm_name?: string;
  phone: string;
  state?: string;
  district?: string;
  medicine_brand?: string;
  created_at: string;
}

const STAGES = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "samples_sent", label: "Samples Sent" },
  { id: "agency_appointed", label: "Agency Appointed" },
  { id: "closed_won", label: "Closed Won" },
  { id: "closed_lost", label: "Closed Lost" },
];

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [sourceFilter, setSourceFilter] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams({ limit: "100" });
    if (sourceFilter) params.set("source", sourceFilter);
    if (q) params.set("q", q);
    const res = await apiFetch<{ items: LeadRow[] }>(`/admin/leads?${params.toString()}`);
    setLeads(res.items);
  }, [sourceFilter, q]);

  useEffect(() => { load(); }, [load]);

  async function moveStatus(leadId: string, status: string) {
    await apiFetch(`/admin/leads/${leadId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Lead CRM Pipeline</h1>
          <p className="text-xs text-[#5B6570]">{leads.length} total leads</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[#D4DDD9] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setView("table")}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${view === "table" ? "bg-[#0F2D4A] text-white" : "text-[#5B6570]"}`}
            >
              <List className="inline h-3.5 w-3.5 mr-1" /> Table
            </button>
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${view === "kanban" ? "bg-[#0F2D4A] text-white" : "text-[#5B6570]"}`}
            >
              <LayoutGrid className="inline h-3.5 w-3.5 mr-1" /> Kanban
            </button>
          </div>
          <a
            href={`${API_URL}/admin/leads/export`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <FileDown className="h-4 w-4" /> Export CSV
          </a>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-[#E2E8E5] bg-white p-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, firm, phone, district..." className="w-full max-w-xs rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm">
          <option value="">All Sources</option>
          <option value="agency_application">Agency Application</option>
          <option value="product_quote">Product Quote</option>
          <option value="rate_list_download">Rate List Download</option>
          <option value="contact_form">Contact Form</option>
        </select>
      </div>

      {view === "table" ? (
        <div className="overflow-x-auto rounded-xl border border-[#E2E8E5] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2E8E5] bg-[#F4F7F6] text-xs font-semibold uppercase text-[#5B6570]">
              <tr>
                <th className="p-3">Contact / Firm</th>
                <th className="p-3">Source</th>
                <th className="p-3">Location</th>
                <th className="p-3">Stage</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F4F2]">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-[#F4F7F6]/50">
                  <td className="p-3">
                    <Link href={`/admin/leads/${l.id}`} className="font-semibold text-[#0F2D4A] hover:text-[#0B6E4F]">
                      {l.firm_name || l.name}
                    </Link>
                    <p className="text-xs text-[#5B6570]">{l.name} · {l.phone}</p>
                    {l.medicine_brand && <p className="text-[11px] text-[#0B6E4F]">Product: {l.medicine_brand}</p>}
                  </td>
                  <td className="p-3 text-xs capitalize">{l.source.replace(/_/g, " ")}</td>
                  <td className="p-3 text-xs text-[#5B6570]">{[l.district, l.state].filter(Boolean).join(", ") || "—"}</td>
                  <td className="p-3">
                    <select
                      value={l.status}
                      onChange={(e) => moveStatus(l.id, e.target.value)}
                      className="rounded-lg border border-[#D4DDD9] bg-white px-2.5 py-1 text-xs font-semibold"
                    >
                      {STAGES.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <a
                        href={whatsappUrl(l.phone, `Hello ${l.name}, following up on your Wellsun India enquiry.`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                      <Link href={`/admin/leads/${l.id}`} className="text-xs font-semibold text-[#0B6E4F] hover:underline">
                        Open
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 overflow-x-auto md:grid-cols-3 lg:grid-cols-6">
          {STAGES.map((st) => {
            const colLeads = leads.filter((l) => l.status === st.id);
            return (
              <div key={st.id} className="rounded-xl border border-[#E2E8E5] bg-[#F4F7F6] p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F2D4A]">{st.label}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold">{colLeads.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colLeads.map((l) => (
                    <Link key={l.id} href={`/admin/leads/${l.id}`} className="block rounded-lg border border-[#E2E8E5] bg-white p-3 shadow-xs hover:border-[#0B6E4F]">
                      <p className="text-xs font-bold text-[#0F2D4A]">{l.firm_name || l.name}</p>
                      <p className="text-[11px] text-[#5B6570]">{l.phone}</p>
                      <p className="mt-1 text-[10px] uppercase text-[#0B6E4F]">{l.source.replace(/_/g, " ")}</p>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
