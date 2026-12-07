"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface StaffUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  last_login_at?: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("catalog_manager");
  const [error, setError] = useState("");

  function load() {
    apiFetch<StaffUser[]>("/admin/users").then(setUsers).catch(() => {});
  }

  useEffect(() => { load(); }, []);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/admin/users", {
        method: "POST",
        body: JSON.stringify({ email, full_name: fullName, password, role }),
      });
      setEmail("");
      setFullName("");
      setPassword("");
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    }
  }

  async function toggleActive(u: StaffUser) {
    await apiFetch(`/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !u.is_active }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Users &amp; Roles (Super Admin)</h1>

      <form onSubmit={createUser} className="rounded-xl border border-[#E2E8E5] bg-white p-5 space-y-3">
        <h2 className="font-heading text-sm font-bold text-[#0F2D4A]">Create Staff Account</h2>
        {error && <p className="text-xs text-[#DC2626]">{error}</p>}
        <div className="grid gap-3 sm:grid-cols-4">
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
          <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8)" className="rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-lg border border-[#D4DDD9] bg-white px-3 py-2 text-sm">
            <option value="catalog_manager">Catalog Manager</option>
            <option value="sales_executive">Sales Executive</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
        <button type="submit" className="rounded-lg bg-[#0B6E4F] px-4 py-2 text-xs font-semibold text-white">
          Add User
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8E5] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E2E8E5] bg-[#F4F7F6] text-xs font-semibold uppercase text-[#5B6570]">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F4F2]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3 font-semibold text-[#0F2D4A]">{u.full_name}</td>
                <td className="p-3 text-xs text-[#5B6570]">{u.email}</td>
                <td className="p-3 text-xs uppercase font-semibold">{u.role.replace("_", " ")}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                    {u.is_active ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button type="button" onClick={() => toggleActive(u)} className="text-xs font-semibold text-[#0B6E4F] hover:underline">
                    {u.is_active ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
