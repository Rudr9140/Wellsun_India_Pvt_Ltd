"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, Copy, Eye, EyeOff, Trash2, Edit, FileSpreadsheet } from "lucide-react";
import { apiFetch, MedicineCard, mediaUrl } from "@/lib/api";

export default function AdminMedicinesPage() {
  const [items, setItems] = useState<MedicineCard[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "50" });
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    try {
      const res = await apiFetch<{ items: MedicineCard[]; total: number }>(`/admin/medicines?${params.toString()}`);
      setItems(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    load();
  }, [load]);

  async function togglePublish(med: MedicineCard) {
    try {
      const endpoint = med.status === "published" ? "unpublish" : "publish";
      await apiFetch(`/admin/medicines/${med.id}/${endpoint}`, { method: "POST" });
      load();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Action failed");
    }
  }

  async function handleDuplicate(id: string) {
    await apiFetch(`/admin/medicines/${id}/duplicate`, { method: "POST" });
    load();
  }

  async function handleArchive(id: string, name: string) {
    if (!confirm(`Archive ${name}? It will be hidden from the public catalog.`)) return;
    await apiFetch(`/admin/medicines/${id}`, { method: "DELETE" });
    load();
  }

  async function handleBulk(action: string) {
    if (!selected.length) return;
    await apiFetch("/admin/medicines/bulk", {
      method: "POST",
      body: JSON.stringify({ ids: selected, action }),
    });
    setSelected([]);
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Medicines Inventory</h1>
          <p className="text-xs text-[#5B6570]">{total} total formulations</p>
        </div>
        <div className="flex gap-2.5">
          <Link
            href="/admin/medicines/import"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD9] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2D4A]"
          >
            <FileSpreadsheet className="h-4 w-4" /> Bulk Import
          </Link>
          <Link
            href="/admin/medicines/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#08583F]"
          >
            <Plus className="h-4 w-4" /> Post New Medicine
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8E5] bg-white p-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search brand or salt..."
          className="w-full max-w-xs rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
        </select>

        {selected.length > 0 && (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs font-semibold text-[#0F2D4A]">{selected.length} selected</span>
            <button type="button" onClick={() => handleBulk("unpublish")} className="rounded border border-[#D4DDD9] px-2.5 py-1 text-xs font-semibold">
              Unpublish
            </button>
            <button type="button" onClick={() => handleBulk("toggle_new_launch")} className="rounded border border-[#D4DDD9] px-2.5 py-1 text-xs font-semibold">
              Toggle New Launch
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8E5] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E2E8E5] bg-[#F4F7F6] text-xs font-semibold uppercase text-[#5B6570]">
            <tr>
              <th className="p-3 w-8">
                <input
                  type="checkbox"
                  checked={items.length > 0 && selected.length === items.length}
                  onChange={(e) => setSelected(e.target.checked ? items.map((i) => i.id) : [])}
                />
              </th>
              <th className="p-3">Brand</th>
              <th className="p-3">Composition</th>
              <th className="p-3">Segment</th>
              <th className="p-3">Form</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F4F2]">
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-xs text-[#5B6570]">Loading inventory...</td></tr>
            ) : items.map((m) => (
              <tr key={m.id} className="hover:bg-[#F4F7F6]/50">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(m.id)}
                    onChange={(e) =>
                      setSelected(e.target.checked ? [...selected, m.id] : selected.filter((id) => id !== m.id))
                    }
                  />
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    {m.primary_image ? (
                      <img src={mediaUrl(m.primary_image.url_webp_sm)} alt="" className="h-10 w-10 rounded object-cover border border-[#E2E8E5]" />
                    ) : (
                      <div className="h-10 w-10 rounded bg-[#F4F7F6]" />
                    )}
                    <div>
                      <Link href={`/admin/medicines/${m.id}/edit`} className="font-semibold text-[#0F2D4A] hover:text-[#0B6E4F]">
                        {m.brand_name}
                      </Link>
                      {m.is_new_launch && (
                        <span className="ml-1.5 rounded bg-[#F5A524]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">NEW</span>
                      )}
                      <p className="text-xs text-[#5B6570]">{m.pack_size}</p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-xs text-[#5B6570] max-w-xs truncate">{m.composition_summary}</td>
                <td className="p-3 text-xs">{m.category_name}</td>
                <td className="p-3 text-xs">{m.dosage_form_name}</td>
                <td className="p-3">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                    m.status === "published"
                      ? "bg-emerald-50 text-emerald-700"
                      : m.status === "draft"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-slate-100 text-slate-600"
                  }`}>
                    {m.status}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link href={`/admin/medicines/${m.id}/edit`} title="Edit" className="rounded p-1.5 text-[#0F2D4A] hover:bg-[#F4F7F6]">
                      <Edit className="h-4 w-4" />
                    </Link>
                    <button type="button" onClick={() => handleDuplicate(m.id)} title="Duplicate" className="rounded p-1.5 text-[#5B6570] hover:bg-[#F4F7F6]">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => togglePublish(m)} title={m.status === "published" ? "Unpublish" : "Publish"} className="rounded p-1.5 text-[#0B6E4F] hover:bg-[#F4F7F6]">
                      {m.status === "published" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button type="button" onClick={() => handleArchive(m.id, m.brand_name)} title="Archive" className="rounded p-1.5 text-[#DC2626] hover:bg-red-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
