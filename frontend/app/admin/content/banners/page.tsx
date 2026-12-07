"use client";

import React, { useEffect, useState } from "react";
import { Upload, Trash2, FileText } from "lucide-react";
import { apiFetch, mediaUrl } from "@/lib/api";

export default function AdminContentPage() {
  const [docs, setDocs] = useState<{ id: string; kind: string; title: string; file_url: string; version_label: string; is_current: boolean }[]>([]);
  const [banners, setBanners] = useState<{ id: string; title: string; subtitle: string; is_active: boolean }[]>([]);
  const [certs, setCerts] = useState<{ id: string; name: string; valid_until?: string }[]>([]);
  const [pdfTitle, setPdfTitle] = useState("Wellsun India Master B2B Rate List");
  const [pdfVer, setPdfVer] = useState("2026-Q4");
  const [uploading, setUploading] = useState(false);

  function loadAll() {
    apiFetch<typeof docs>("/admin/documents").then(setDocs).catch(() => {});
    apiFetch<typeof banners>("/admin/banners").then(setBanners).catch(() => {});
    apiFetch<typeof certs>("/admin/certifications").then(setCerts).catch(() => {});
  }

  useEffect(() => { loadAll(); }, []);

  async function uploadPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "rate_list");
      fd.append("title", pdfTitle);
      fd.append("version_label", pdfVer);
      fd.append("set_current", "true");
      await apiFetch("/admin/documents/upload", { method: "POST", body: fd });
      loadAll();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Content, Rate List PDF &amp; Certifications</h1>

      {/* Master Rate List PDF */}
      <div className="rounded-xl border border-[#E2E8E5] bg-white p-6 space-y-4">
        <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Master Rate List PDF Manager</h2>
        <div className="flex flex-wrap gap-3 items-center">
          <input value={pdfTitle} onChange={(e) => setPdfTitle(e.target.value)} placeholder="Document Title" className="rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
          <input value={pdfVer} onChange={(e) => setPdfVer(e.target.value)} placeholder="Version" className="w-32 rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white">
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading..." : "Upload New Rate List PDF"}
            <input type="file" accept="application/pdf" onChange={uploadPdf} className="hidden" />
          </label>
        </div>

        <div className="divide-y divide-[#F0F4F2]">
          {docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-2.5 text-sm">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-[#0B6E4F]" />
                <div>
                  <span className="font-semibold text-[#0F2D4A]">{d.title}</span>{" "}
                  <span className="text-xs text-[#5B6570]">({d.version_label})</span>
                  {d.is_current && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">ACTIVE</span>}
                </div>
              </div>
              <a href={mediaUrl(d.file_url)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#0B6E4F] hover:underline">
                View PDF
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Banners & Certifications */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Homepage Banners</h2>
          <ul className="mt-3 divide-y divide-[#F0F4F2] text-sm">
            {banners.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-[#0F2D4A]">{b.title}</p>
                  <p className="text-xs text-[#5B6570]">{b.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => { await apiFetch(`/admin/banners/${b.id}`, { method: "DELETE" }); loadAll(); }}
                  className="text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Active Certifications</h2>
          <ul className="mt-3 divide-y divide-[#F0F4F2] text-sm">
            {certs.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-[#0F2D4A]">{c.name}</p>
                  {c.valid_until && <p className="text-xs text-[#5B6570]">Valid until: {c.valid_until}</p>}
                </div>
                <button
                  type="button"
                  onClick={async () => { await apiFetch(`/admin/certifications/${c.id}`, { method: "DELETE" }); loadAll(); }}
                  className="text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
