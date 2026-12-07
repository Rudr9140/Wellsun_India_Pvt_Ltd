"use client";

import React, { useEffect, useState, use } from "react";
import MedicineForm from "@/components/admin/MedicineForm";
import { apiFetch, MedicineDetail } from "@/lib/api";

export default function EditMedicinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [med, setMed] = useState<MedicineDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<MedicineDetail>(`/admin/medicines/${id}`)
      .then(setMed)
      .catch(() => setMed(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-sm text-[#5B6570]">Loading medicine...</div>;
  if (!med) return <div className="text-sm text-[#DC2626]">Medicine not found.</div>;

  return <MedicineForm initialMed={med} />;
}
