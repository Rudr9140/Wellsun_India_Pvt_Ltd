"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Star, Upload, CheckCircle2, AlertCircle, ExternalLink } from "lucide-react";
import { apiFetch, MedicineDetail, MedicineImage, mediaUrl } from "@/lib/api";

interface CompDraft {
  salt_name: string;
  strength: string;
  unit: string;
}

export default function MedicineForm({ initialMed }: { initialMed?: MedicineDetail }) {
  const router = useRouter();
  const isEdit = !!initialMed;

  const [tab, setTab] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [medId, setMedId] = useState<string | undefined>(initialMed?.id);
  const [slug, setSlug] = useState(initialMed?.slug || "");
  const [brandName, setBrandName] = useState(initialMed?.brand_name || "");
  const [tagline, setTagline] = useState(initialMed?.tagline || "");
  const [categoryId, setCategoryId] = useState<number>(initialMed?.category_id || 1);
  const [dosageFormId, setDosageFormId] = useState<number>(initialMed?.dosage_form_id || 1);
  const [packagingTypeId, setPackagingTypeId] = useState<number | "">(initialMed?.packaging_type_id || "");
  const [packSize, setPackSize] = useState(initialMed?.pack_size || "10 x 10 Alu-Alu Strip");
  const [isFeatured, setIsFeatured] = useState(initialMed?.is_featured || false);
  const [isNewLaunch, setIsNewLaunch] = useState(initialMed?.is_new_launch || false);

  const [compositions, setCompositions] = useState<CompDraft[]>(
    initialMed?.compositions?.length
      ? initialMed.compositions.map((c) => ({ salt_name: c.salt_name, strength: String(c.strength), unit: c.unit }))
      : [{ salt_name: "", strength: "", unit: "mg" }]
  );

  const [keyProperties, setKeyProperties] = useState(initialMed?.key_properties || "");
  const [indications, setIndications] = useState(initialMed?.indications || "");
  const [moa, setMoa] = useState(initialMed?.mechanism_of_action || "");
  const [dosageAdmin, setDosageAdmin] = useState(initialMed?.dosage_administration || "");
  const [sideEffects, setSideEffects] = useState(initialMed?.side_effects || "");
  const [contraindications, setContraindications] = useState(initialMed?.contraindications || "");

  const [hsnCode, setHsnCode] = useState(initialMed?.hsn_code || "30049099");
  const [mrp, setMrp] = useState(initialMed?.mrp ? String(initialMed.mrp) : "");
  const [showMrpPublic, setShowMrpPublic] = useState(initialMed?.show_mrp_public || false);
  const [rxSchedule, setRxSchedule] = useState(initialMed?.rx_schedule || "rx_schedule_h");
  const [storage, setStorage] = useState(initialMed?.storage_conditions || "Store below 25°C in a dry place.");
  const [shelfLife, setShelfLife] = useState(initialMed?.shelf_life_months ? String(initialMed.shelf_life_months) : "24");
  const [regSignoff, setRegSignoff] = useState(initialMed?.regulatory_signoff || false);

  const [images, setImages] = useState<MedicineImage[]>(initialMed?.images || []);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [forms, setForms] = useState<{ id: number; name: string }[]>([]);
  const [packs, setPacks] = useState<{ id: number; name: string }[]>([]);
  const [salts, setSalts] = useState<{ id: number; name: string }[]>([]);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    apiFetch<{ id: number; name: string }[]>("/admin/categories").then(setCategories).catch(() => {});
    apiFetch<{ id: number; name: string }[]>("/admin/dosage-forms").then(setForms).catch(() => {});
    apiFetch<{ id: number; name: string }[]>("/admin/packaging-types").then(setPacks).catch(() => {});
    apiFetch<{ id: number; name: string }[]>("/admin/salts").then(setSalts).catch(() => {});
  }, []);

  async function saveDraft(): Promise<string | null> {
    setErr("");
    setMsg("");
    const validComps = compositions.filter((c) => c.salt_name.trim() && Number(c.strength) > 0);
    if (!brandName.trim()) {
      setErr("Brand name is required.");
      return null;
    }
    if (validComps.length === 0) {
      setErr("At least 1 valid composition row (salt + strength) is required.");
      return null;
    }

    setSaving(true);
    try {
      const payload = {
        brand_name: brandName,
        slug: slug || undefined,
        tagline: tagline || undefined,
        category_id: Number(categoryId),
        dosage_form_id: Number(dosageFormId),
        packaging_type_id: packagingTypeId ? Number(packagingTypeId) : undefined,
        pack_size: packSize,
        compositions: validComps.map((c, idx) => ({
          salt_name: c.salt_name.trim(),
          strength: Number(c.strength),
          unit: c.unit,
          sort_order: idx,
        })),
        key_properties: keyProperties || undefined,
        indications: indications || undefined,
        mechanism_of_action: moa || undefined,
        dosage_administration: dosageAdmin || undefined,
        side_effects: sideEffects || undefined,
        contraindications: contraindications || undefined,
        storage_conditions: storage || undefined,
        shelf_life_months: shelfLife ? Number(shelfLife) : undefined,
        rx_schedule: rxSchedule,
        hsn_code: hsnCode || undefined,
        mrp: mrp ? Number(mrp) : undefined,
        show_mrp_public: showMrpPublic,
        is_featured: isFeatured,
        is_new_launch: isNewLaunch,
        regulatory_signoff: regSignoff,
      };

      const res = medId
        ? await apiFetch<MedicineDetail>(`/admin/medicines/${medId}`, { method: "PUT", body: JSON.stringify(payload) })
        : await apiFetch<MedicineDetail>("/admin/medicines", { method: "POST", body: JSON.stringify(payload) });

      setMedId(res.id);
      setSlug(res.slug);
      setMsg("Draft saved.");
      return res.id;
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Save failed");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    const id = await saveDraft();
    if (!id) return;
    try {
      await apiFetch(`/admin/medicines/${id}/publish`, { method: "POST" });
      setMsg("Medicine published to live catalog!");
      router.push("/admin/medicines");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Publish blocked");
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    let targetId = medId;
    if (!targetId) {
      targetId = (await saveDraft()) || undefined;
      if (!targetId) return;
    }
    setUploading(true);
    setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("role", "carton");
      const img = await apiFetch<MedicineImage>(`/admin/medicines/${targetId}/images`, {
        method: "POST",
        body: fd,
      });
      setImages([...images, img]);
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function setPrimary(imgId: string) {
    if (!medId) return;
    await apiFetch(`/admin/medicines/${medId}/images/${imgId}/primary`, { method: "PATCH" });
    setImages(images.map((im) => ({ ...im, is_primary: im.id === imgId })));
  }

  async function deleteImg(imgId: string) {
    if (!medId) return;
    await apiFetch(`/admin/medicines/${medId}/images/${imgId}`, { method: "DELETE" });
    setImages(images.filter((im) => im.id !== imgId));
  }

  const checklist = [
    { label: "Brand name & category set", ok: !!brandName.trim() },
    { label: "At least 1 composition row", ok: compositions.some((c) => c.salt_name.trim() && Number(c.strength) > 0) },
    { label: "Indications provided", ok: !!indications.trim() },
    { label: "At least 1 packaging image uploaded", ok: images.length > 0 },
    { label: "Regulatory sign-off confirmed", ok: regSignoff },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">
          {isEdit ? `Edit: ${initialMed.brand_name}` : "Post New Medicine"}
        </h1>
        {slug && (
          <a
            href={`/products/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Preview Public Page
          </a>
        )}
      </div>

      {err && <div className="rounded-lg bg-red-50 p-3 text-xs font-medium text-[#DC2626]">{err}</div>}
      {msg && <div className="rounded-lg bg-emerald-50 p-3 text-xs font-medium text-emerald-800">{msg}</div>}

      {/* Tabs */}
      <div className="flex overflow-x-auto rounded-xl border border-[#E2E8E5] bg-white p-1.5 gap-1">
        {[
          { id: 1, label: "1. Identity" },
          { id: 2, label: "2. Composition" },
          { id: 3, label: "3. Clinical" },
          { id: 4, label: "4. Packaging & MRP" },
          { id: 5, label: `5. Images (${images.length}/5)` },
          { id: 6, label: "6. Review & Publish" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 1 | 2 | 3 | 4 | 5 | 6)}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === t.id ? "bg-[#0B6E4F] text-white" : "text-[#5B6570] hover:bg-[#F4F7F6]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[#E2E8E5] bg-white p-6">
        {tab === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Brand Name *</label>
              <input value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" placeholder="e.g. Welpan-DSR" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">URL Slug (auto if blank)</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" placeholder="welpan-dsr" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Tagline</label>
              <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" placeholder="Sustained-release dual action for GERD" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Therapeutic Category *</label>
              <select value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))} className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Dosage Form *</label>
              <select value={dosageFormId} onChange={(e) => setDosageFormId(Number(e.target.value))} className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm">
                {forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-6 pt-2 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Featured on Home
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={isNewLaunch} onChange={(e) => setIsNewLaunch(e.target.checked)} /> Mark as New Launch
              </label>
            </div>
          </div>
        )}

        {tab === 2 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-[#0F2D4A]">Active Pharmaceutical Ingredients (Salts)</h2>
              <button
                type="button"
                onClick={() => setCompositions([...compositions, { salt_name: "", strength: "", unit: "mg" }])}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B6E4F]/10 px-3 py-1.5 text-xs font-semibold text-[#0B6E4F]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Salt Row
              </button>
            </div>
            <datalist id="salt-suggestions">
              {salts.map((s) => <option key={s.id} value={s.name} />)}
            </datalist>
            {compositions.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 items-center">
                <input
                  list="salt-suggestions"
                  value={row.salt_name}
                  onChange={(e) => {
                    const next = [...compositions];
                    next[idx].salt_name = e.target.value;
                    setCompositions(next);
                  }}
                  placeholder="Salt name (e.g. Pantoprazole)"
                  className="col-span-6 rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="any"
                  value={row.strength}
                  onChange={(e) => {
                    const next = [...compositions];
                    next[idx].strength = e.target.value;
                    setCompositions(next);
                  }}
                  placeholder="40"
                  className="col-span-3 rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm"
                />
                <select
                  value={row.unit}
                  onChange={(e) => {
                    const next = [...compositions];
                    next[idx].unit = e.target.value;
                    setCompositions(next);
                  }}
                  className="col-span-2 rounded-lg border border-[#D4DDD9] bg-white px-2 py-2 text-sm"
                >
                  {["mg", "g", "mcg", "ml", "IU", "%", "mg/ml", "mg/5ml"].map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={compositions.length <= 1}
                  onClick={() => setCompositions(compositions.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-[#DC2626] disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 3 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Indications * (Required to publish)</label>
              <textarea rows={3} value={indications} onChange={(e) => setIndications(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Mechanism of Action</label>
              <textarea rows={3} value={moa} onChange={(e) => setMoa(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Dosage &amp; Administration</label>
                <textarea rows={3} value={dosageAdmin} onChange={(e) => setDosageAdmin(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Side Effects</label>
                <textarea rows={3} value={sideEffects} onChange={(e) => setSideEffects(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Key Properties / USP</label>
                <textarea rows={2} value={keyProperties} onChange={(e) => setKeyProperties(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Contraindications</label>
                <textarea rows={2} value={contraindications} onChange={(e) => setContraindications(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
              </div>
            </div>
          </div>
        )}

        {tab === 4 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Pack Size *</label>
              <input value={packSize} onChange={(e) => setPackSize(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Packaging Type</label>
              <select value={packagingTypeId} onChange={(e) => setPackagingTypeId(e.target.value ? Number(e.target.value) : "")} className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm">
                <option value="">Select packaging</option>
                {packs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Schedule Tag *</label>
              <select value={rxSchedule} onChange={(e) => setRxSchedule(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm">
                <option value="rx_schedule_h">Schedule H Rx</option>
                <option value="rx_other">Rx (Other)</option>
                <option value="otc">OTC</option>
                <option value="nutraceutical">Nutraceutical</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">HSN Code</label>
              <input value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">MRP (₹)</label>
              <input type="number" step="0.01" value={mrp} onChange={(e) => setMrp(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
              <label className="mt-2 flex items-center gap-2 text-xs text-[#5B6570]">
                <input type="checkbox" checked={showMrpPublic} onChange={(e) => setShowMrpPublic(e.target.checked)} />
                Show MRP on public PDP
              </label>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Shelf Life (Months)</label>
              <input type="number" value={shelfLife} onChange={(e) => setShelfLife(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Storage Conditions</label>
              <input value={storage} onChange={(e) => setStorage(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
            </div>
          </div>
        )}

        {tab === 5 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#5B6570]">Upload up to 5 packaging images (auto-converted to WebP in 3 sizes).</p>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white">
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Image"}
                <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading || images.length >= 5} className="hidden" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-5">
              {images.map((im) => (
                <div key={im.id} className="rounded-lg border border-[#E2E8E5] p-2">
                  <img src={mediaUrl(im.url_webp_sm)} alt="" className="aspect-square w-full rounded object-cover" />
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setPrimary(im.id)}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${im.is_primary ? "text-[#F5A524]" : "text-[#5B6570]"}`}
                    >
                      <Star className={`h-3.5 w-3.5 ${im.is_primary ? "fill-[#F5A524]" : ""}`} />
                      {im.is_primary ? "Primary" : "Set Primary"}
                    </button>
                    <button type="button" onClick={() => deleteImg(im.id)} className="text-[#DC2626]">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 6 && (
          <div className="space-y-5">
            <h2 className="font-heading text-base font-bold text-[#0F2D4A]">Pre-Publish Completion Checklist</h2>
            <div className="space-y-2">
              {checklist.map((c) => (
                <div key={c.label} className="flex items-center gap-2.5 text-sm">
                  {c.ok ? <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> : <AlertCircle className="h-4 w-4 text-[#D97706]" />}
                  <span className={c.ok ? "text-[#111827]" : "text-[#5B6570]"}>{c.label}</span>
                </div>
              ))}
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-[#0F2D4A]">
              <input type="checkbox" checked={regSignoff} onChange={(e) => setRegSignoff(e.target.checked)} className="mt-0.5" />
              <span>
                <strong>Regulatory Sign-Off:</strong> I confirm all clinical text is sourced from approved prescribing information and contains no unapproved cure/miracle claims (Drugs &amp; Magic Remedies Act).
              </span>
            </label>
          </div>
        )}
      </div>

      {/* Sticky Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[#E2E8E5] bg-white p-4">
        <button
          type="button"
          onClick={saveDraft}
          disabled={saving}
          className="rounded-lg border border-[#D4DDD9] px-5 py-2.5 text-sm font-semibold text-[#0F2D4A] hover:bg-[#F4F7F6]"
        >
          {saving ? "Saving..." : "Save Draft"}
        </button>
        <button
          type="button"
          onClick={handlePublish}
          disabled={saving}
          className="rounded-lg bg-[#0B6E4F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#08583F]"
        >
          Publish to Live Catalog
        </button>
      </div>
    </div>
  );
}
