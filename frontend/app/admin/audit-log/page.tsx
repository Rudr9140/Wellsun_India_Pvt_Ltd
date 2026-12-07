"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface AuditRow {
  id: number;
  user_name: string;
  user_email?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  ip?: string;
  created_at: string;
}

export default function AdminAuditLogPage() {
  const [items, setItems] = useState<AuditRow[]>([]);

  useEffect(() => {
    apiFetch<{ items: AuditRow[] }>("/admin/audit-logs").then((r) => setItems(r.items)).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Audit Log</h1>
      <div className="overflow-x-auto rounded-xl border border-[#E2E8E5] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E2E8E5] bg-[#F4F7F6] font-semibold uppercase text-[#5B6570]">
            <tr>
              <th className="p-3">Timestamp</th>
              <th className="p-3">Staff User</th>
              <th className="p-3">Action</th>
              <th className="p-3">Entity</th>
              <th className="p-3">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F4F2]">
            {items.map((a) => (
              <tr key={a.id}>
                <td className="p-3 text-[#5B6570]">{new Date(a.created_at).toLocaleString()}</td>
                <td className="p-3 font-semibold text-[#0F2D4A]">{a.user_name}</td>
                <td className="p-3 font-mono text-[#0B6E4F]">{a.action}</td>
                <td className="p-3">{a.entity_type} {a.entity_id ? `(${a.entity_id.slice(0, 8)}...)` : ""}</td>
                <td className="p-3 text-[#5B6570]">{a.ip || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
