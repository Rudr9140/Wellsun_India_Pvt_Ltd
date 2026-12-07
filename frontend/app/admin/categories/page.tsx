"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function AdminMasterDataPage() {
  const [cats, setCats] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [forms, setForms] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [packs, setPacks] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [newCat, setNewCat] = useState("");
  const [newForm, setNewForm] = useState("");
  const [newPack, setNewPack] = useState("");

  function loadAll() {
    apiFetch<{ id: number; name: string; slug: string }[]>("/admin/categories").then(setCats).catch(() => {});
    apiFetch<{ id: number; name: string; slug: string }[]>("/admin/dosage-forms").then(setForms).catch(() => {});
    apiFetch<{ id: number; name: string; slug: string }[]>("/admin/packaging-types").then(setPacks).catch(() => {});
  }

  useEffect(() => { loadAll(); }, []);

  async function addCat(e: React.FormEvent) {
    e.preventDefault();
    if (!newCat.trim()) return;
    await apiFetch("/admin/categories", { method: "POST", body: JSON.stringify({ name: newCat, slug: newCat }) });
    setNewCat("");
    loadAll();
  }

  async function addForm(e: React.FormEvent) {
    e.preventDefault();
    if (!newForm.trim()) return;
    await apiFetch("/admin/dosage-forms", { method: "POST", body: JSON.stringify({ name: newForm, slug: newForm }) });
    setNewForm("");
    loadAll();
  }

  async function addPack(e: React.FormEvent) {
    e.preventDefault();
    if (!newPack.trim()) return;
    await apiFetch("/admin/packaging-types", { method: "POST", body: JSON.stringify({ name: newPack, slug: newPack }) });
    setNewPack("");
    loadAll();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Master Data Management</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Therapeutic Categories</h2>
          <form onSubmit={addCat} className="mt-3 flex gap-2">
            <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category" className="flex-1 rounded-lg border border-[#D4DDD9] px-3 py-1.5 text-sm" />
            <button type="submit" className="rounded-lg bg-[#0B6E4F] px-3 py-1.5 text-xs font-semibold text-white">Add</button>
          </form>
          <ul className="mt-4 divide-y divide-[#F0F4F2] text-sm">
            {cats.map((c) => <li key={c.id} className="py-2 flex justify-between"><span>{c.name}</span><span className="text-xs text-[#5B6570]">{c.slug}</span></li>)}
          </ul>
        </div>

        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Dosage Forms</h2>
          <form onSubmit={addForm} className="mt-3 flex gap-2">
            <input value={newForm} onChange={(e) => setNewForm(e.target.value)} placeholder="New form" className="flex-1 rounded-lg border border-[#D4DDD9] px-3 py-1.5 text-sm" />
            <button type="submit" className="rounded-lg bg-[#0B6E4F] px-3 py-1.5 text-xs font-semibold text-white">Add</button>
          </form>
          <ul className="mt-4 divide-y divide-[#F0F4F2] text-sm">
            {forms.map((f) => <li key={f.id} className="py-2 flex justify-between"><span>{f.name}</span><span className="text-xs text-[#5B6570]">{f.slug}</span></li>)}
          </ul>
        </div>

        <div className="rounded-xl border border-[#E2E8E5] bg-white p-5">
          <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Packaging Types</h2>
          <form onSubmit={addPack} className="mt-3 flex gap-2">
            <input value={newPack} onChange={(e) => setNewPack(e.target.value)} placeholder="New packaging" className="flex-1 rounded-lg border border-[#D4DDD9] px-3 py-1.5 text-sm" />
            <button type="submit" className="rounded-lg bg-[#0B6E4F] px-3 py-1.5 text-xs font-semibold text-white">Add</button>
          </form>
          <ul className="mt-4 divide-y divide-[#F0F4F2] text-sm">
            {packs.map((p) => <li key={p.id} className="py-2 flex justify-between"><span>{p.name}</span><span className="text-xs text-[#5B6570]">{p.slug}</span></li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
