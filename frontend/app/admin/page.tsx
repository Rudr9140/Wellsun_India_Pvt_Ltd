"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pill, Users2, MessageSquareCheck, FileDown, Upload } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface DashboardData {
  kpis: {
    live_medicines: number;
    draft_medicines: number;
    new_leads: number;
    pending_reviews: number;
    pdf_downloads: number;
  };
  leads_trend: { date: string; count: number }[];
  recent_leads: { id: string; name: string; firm_name?: string; source: string; status: string; state?: string; created_at: string }[];
  pending_reviews_list: { id: string; medicine_brand: string; reviewer_name: string; reviewer_role: string; rating: number }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    apiFetch<DashboardData>("/admin/dashboard/kpis").then(setData).catch(() => {});
  }, []);

  const maxTrend = Math.max(1, ...(data?.leads_trend.map((t) => t.count) || [1]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Dashboard</h1>
          <p className="text-sm text-[#5B6570]">Overview of catalog health, incoming leads, and moderation queue.</p>
        </div>
        <div className="flex gap-2.5">
          <Link
            href="/admin/content/banners"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD9] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2D4A] hover:bg-[#F4F7F6]"
          >
            <Upload className="h-4 w-4" /> Upload Rate List
          </Link>
          <Link
            href="/admin/medicines/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#08583F]"
          >
            <Plus className="h-4 w-4" /> Post New Medicine
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Live Medicines", value: data?.kpis.live_medicines ?? "—", sub: `${data?.kpis.draft_medicines ?? 0} drafts`, icon: Pill, color: "text-[#0B6E4F]" },
          { label: "New Leads", value: data?.kpis.new_leads ?? "—", sub: "Awaiting follow-up", icon: Users2, color: "text-[#0F2D4A]" },
          { label: "Pending Reviews", value: data?.kpis.pending_reviews ?? "—", sub: "Moderation queue", icon: MessageSquareCheck, color: "text-[#D97706]" },
          { label: "Rate List Downloads", value: data?.kpis.pdf_downloads ?? "—", sub: "Master PDF leads", icon: FileDown, color: "text-[#0B6E4F]" },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-xl border border-[#E2E8E5] bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#5B6570]">{k.label}</span>
                <Icon className={`h-4 w-4 ${k.color}`} />
              </div>
              <p className="mt-2 font-heading text-3xl font-bold text-[#0F2D4A]">{k.value}</p>
              <p className="mt-1 text-xs text-[#5B6570]">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* 14-day Leads Sparkline */}
      {data && (
        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <h2 className="font-heading text-sm font-bold text-[#0F2D4A]">Lead Activity (Last 14 Days)</h2>
          <div className="mt-4 flex h-24 items-end gap-1.5">
            {data.leads_trend.map((t) => (
              <div key={t.date} className="group relative flex flex-1 flex-col items-center">
                <div
                  style={{ height: `${Math.max(8, (t.count / maxTrend) * 100)}%` }}
                  className="w-full rounded-t bg-[#0B6E4F]/80 transition group-hover:bg-[#0B6E4F]"
                  title={`${t.date}: ${t.count} leads`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Leads & Pending Reviews */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Recent Leads</h2>
            <Link href="/admin/leads" className="text-xs font-semibold text-[#0B6E4F] hover:underline">View all →</Link>
          </div>
          <div className="mt-3 divide-y divide-[#F0F4F2]">
            {data?.recent_leads.map((l) => (
              <Link key={l.id} href={`/admin/leads/${l.id}`} className="flex items-center justify-between py-2.5 text-sm hover:bg-[#F4F7F6] px-2 rounded">
                <div>
                  <p className="font-semibold text-[#0F2D4A]">{l.firm_name || l.name}</p>
                  <p className="text-xs text-[#5B6570]">{l.source.replace(/_/g, " ")} · {l.state || "India"}</p>
                </div>
                <span className="rounded-full bg-[#F4F7F6] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#0F2D4A]">
                  {l.status}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Pending Reviews</h2>
            <Link href="/admin/reviews" className="text-xs font-semibold text-[#0B6E4F] hover:underline">Moderate →</Link>
          </div>
          <div className="mt-3 divide-y divide-[#F0F4F2]">
            {data?.pending_reviews_list.length === 0 ? (
              <p className="py-4 text-xs text-[#5B6570]">No pending reviews in queue.</p>
            ) : (
              data?.pending_reviews_list.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-[#0F2D4A]">{r.medicine_brand}</p>
                    <p className="text-xs text-[#5B6570]">{r.reviewer_name} ({r.reviewer_role})</p>
                  </div>
                  <span className="text-xs font-bold text-[#D97706]">{r.rating} ★</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
