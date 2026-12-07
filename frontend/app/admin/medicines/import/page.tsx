"use client";

import React, { useState } from "react";
import { FileDown, Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { API_URL, apiFetch } from "@/lib/api";

interface PreviewRow {
  row: number;
  brand_name: string;
  slug: string;
  errors: string[];
}

interface ImportPreview {
  id: string;
  total_rows: number;
  ok_rows: number;
  error_rows: number;
  rows: PreviewRow[];
}

export default function BulkImportPage() {
  const [mode, setMode] = useState("upsert");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [committed, setCommitted] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setCommitted(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", mode);
      const res = await apiFetch<ImportPreview>("/admin/imports", { method: "POST", body: fd });
      setPreview(res);
    } finally {
      setLoading(false);
    }
  }

  async function handleCommit() {
    if (!preview) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ imported: number }>(`/admin/imports/${preview.id}/commit`, { method: "POST" });
      setCommitted(res.imported);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Bulk CSV Catalog Importer</h1>
          <p className="text-xs text-[#5B6570]">Validate rows before committing to drafts.</p>
        </div>
        <a
          href={`${API_URL}/admin/imports/template`}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D4DDD9] bg-white px-4 py-2 text-xs font-semibold text-[#0F2D4A]"
        >
          <FileDown className="h-4 w-4 text-[#0B6E4F]" /> Download CSV Template
        </a>
      </div>

      <div className="rounded-xl border border-[#E2E8E5] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <select value={mode} onChange={(e) => setMode(e.target.value)} className="rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm">
            <option value="upsert">Update existing &amp; create new (match by slug)</option>
            <option value="create_only">Create new only (skip existing)</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2.5 text-xs font-semibold text-white">
            <Upload className="h-4 w-4" />
            {loading ? "Validating..." : "Upload CSV File"}
            <input type="file" accept=".csv" onChange={handleUpload} className="hidden" />
          </label>
        </div>

        {committed !== null && (
          <div className="rounded-lg bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
            Successfully imported {committed} medicines as drafts!
          </div>
        )}

        {preview && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F4F7F6] p-3 text-xs">
              <span>Total Rows: <strong>{preview.total_rows}</strong> · Valid: <strong className="text-[#16A34A]">{preview.ok_rows}</strong> · Errors: <strong className="text-[#DC2626]">{preview.error_rows}</strong></span>
              {preview.ok_rows > 0 && committed === null && (
                <button type="button" onClick={handleCommit} className="rounded-lg bg-[#0B6E4F] px-4 py-2 font-semibold text-white">
                  Commit {preview.ok_rows} Valid Rows
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto rounded-lg border border-[#E2E8E5]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4F7F6] text-[#5B6570]">
                  <tr>
                    <th className="p-2.5">Row</th>
                    <th className="p-2.5">Brand</th>
                    <th className="p-2.5">Slug</th>
                    <th className="p-2.5">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F2]">
                  {preview.rows.map((r) => (
                    <tr key={r.row}>
                      <td className="p-2.5">{r.row}</td>
                      <td className="p-2.5 font-semibold">{r.brand_name}</td>
                      <td className="p-2.5 text-[#5B6570]">{r.slug}</td>
                      <td className="p-2.5">
                        {r.errors.length === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#16A34A]"><CheckCircle2 className="h-3.5 w-3.5" /> Ready</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#DC2626]"><AlertCircle className="h-3.5 w-3.5" /> {r.errors.join(", ")}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
