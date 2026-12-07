"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Pill, FileSpreadsheet, FolderTree, MessageSquareCheck,
  Users2, Image as ImageIcon, FileText, ShieldAlert, Settings, LogOut, ExternalLink
} from "lucide-react";
import { apiFetch, setStoredToken } from "@/lib/api";

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: "super_admin" | "catalog_manager" | "sales_executive";
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }
    apiFetch<AdminUser>("/admin/auth/me")
      .then((u) => setUser(u))
      .catch(() => router.replace("/admin/login"))
      .finally(() => setChecking(false));
  }, [isLoginPage, router]);

  async function handleLogout() {
    await apiFetch("/admin/auth/logout", { method: "POST" }).catch(() => {});
    setStoredToken(null);
    router.replace("/admin/login");
  }

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7F6] text-sm text-[#5B6570]">
        Verifying admin session...
      </div>
    );
  }

  if (!user) return null;

  const canCatalog = user.role === "super_admin" || user.role === "catalog_manager";
  const canSales = user.role === "super_admin" || user.role === "sales_executive";
  const isSuper = user.role === "super_admin";

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, show: true },
    { href: "/admin/medicines", label: "Medicines", icon: Pill, show: canCatalog },
    { href: "/admin/medicines/import", label: "Bulk Importer", icon: FileSpreadsheet, show: canCatalog },
    { href: "/admin/categories", label: "Master Data", icon: FolderTree, show: canCatalog },
    { href: "/admin/reviews", label: "Review Queue", icon: MessageSquareCheck, show: canSales },
    { href: "/admin/leads", label: "Lead CRM", icon: Users2, show: canSales },
    { href: "/admin/content/banners", label: "Content & PDFs", icon: ImageIcon, show: canCatalog },
    { href: "/admin/users", label: "Users & Roles", icon: ShieldAlert, show: isSuper },
    { href: "/admin/audit-log", label: "Audit Log", icon: FileText, show: isSuper },
    { href: "/admin/settings", label: "Settings", icon: Settings, show: isSuper },
  ].filter((i) => i.show);

  return (
    <div className="flex min-h-screen bg-[#F4F7F6]">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0F2D4A] text-slate-200 md:flex">
        <div className="border-b border-white/10 px-5 py-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B6E4F] font-heading text-base font-bold text-white">
              W
            </div>
            <div>
              <span className="block font-heading text-sm font-bold text-white">Wellsun Admin</span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                {user.role.replace("_", " ")}
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-[#0B6E4F] text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 text-xs text-slate-300 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View Public Portal
          </Link>
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{user.full_name}</p>
              <p className="truncate text-[11px] text-slate-400">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="flex items-center justify-between border-b border-[#E2E8E5] bg-white px-4 py-3 md:hidden">
          <span className="font-heading text-sm font-bold text-[#0F2D4A]">Wellsun Admin</span>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/admin" className="font-semibold text-[#0B6E4F]">Dashboard</Link>
            {canCatalog && <Link href="/admin/medicines">Meds</Link>}
            {canSales && <Link href="/admin/leads">Leads</Link>}
            <button type="button" onClick={handleLogout} className="text-[#DC2626]">Logout</button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
