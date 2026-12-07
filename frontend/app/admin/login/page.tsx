"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { apiFetch, setStoredToken } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [requires2FA, setRequires2FA] = useState(false);
  const [tempToken, setTempToken] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ requires_2fa: boolean; temp_token?: string; access_token?: string }>("/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (res.requires_2fa && res.temp_token) {
        setTempToken(res.temp_token);
        setRequires2FA(true);
      } else {
        if (res.access_token) setStoredToken(res.access_token);
        router.replace("/admin");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function handle2FA(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ access_token?: string }>("/admin/auth/2fa/verify", {
        method: "POST",
        body: JSON.stringify({ temp_token: tempToken, code: totpCode }),
      });
      if (res.access_token) setStoredToken(res.access_token);
      router.replace("/admin");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid 2FA code");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("Wellsun@2026");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F7F6] px-4">
      <div className="card-shadow w-full max-w-md rounded-xl border border-[#E2E8E5] bg-white p-7">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B6E4F] font-heading text-lg font-bold text-white">
            W
          </div>
          <div>
            <h1 className="font-heading text-lg font-bold text-[#0F2D4A]">Wellsun Staff Portal</h1>
            <p className="text-xs text-[#5B6570]">Catalog CMS &amp; Lead CRM</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-medium text-[#DC2626]">
            {error}
          </div>
        )}

        {!requires2FA ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Staff Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@wellsun.in"
                className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F2D4A]">Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] py-3 text-sm font-semibold text-white hover:bg-[#08583F] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handle2FA} className="mt-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B6E4F]">
              <ShieldCheck className="h-4 w-4" /> Enter 6-digit Authenticator Code
            </div>
            <input
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder="000000"
              maxLength={6}
              className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2.5 text-center text-lg tracking-widest"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B6E4F] py-3 text-sm font-semibold text-white"
            >
              Verify 2FA
            </button>
          </form>
        )}

        {/* Quick Demo Role Switcher */}
        <div className="mt-6 border-t border-[#E2E8E5] pt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5B6570]">
            Demo Accounts (Password: Wellsun@2026)
          </p>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <button type="button" onClick={() => fillDemo("superadmin@wellsun.in")} className="rounded border border-[#D4DDD9] px-2 py-1.5 font-medium hover:bg-[#F4F7F6]">
              Super Admin
            </button>
            <button type="button" onClick={() => fillDemo("catalog@wellsun.in")} className="rounded border border-[#D4DDD9] px-2 py-1.5 font-medium hover:bg-[#F4F7F6]">
              Catalog Mgr
            </button>
            <button type="button" onClick={() => fillDemo("sales@wellsun.in")} className="rounded border border-[#D4DDD9] px-2 py-1.5 font-medium hover:bg-[#F4F7F6]">
              Sales Exec
            </button>
          </div>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-xs text-[#0B6E4F] hover:underline">
            ← Back to Public Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
