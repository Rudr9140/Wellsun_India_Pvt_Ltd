"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function AdminSettingsPage() {
  const [whatsapp, setWhatsapp] = useState("919876543210");
  const [disclaimer, setDisclaimer] = useState("");
  const [adrEmail, setAdrEmail] = useState("pv@wellsun.in");
  const [adrPhone, setAdrPhone] = useState("+91-11-4000-2200");
  const [notifEmails, setNotifEmails] = useState("sales@wellsun.in");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch<Record<string, Record<string, unknown>>>("/admin/settings")
      .then((s) => {
        if (s.whatsapp_number?.number) setWhatsapp(String(s.whatsapp_number.number));
        if (s.disclaimer_text?.text) setDisclaimer(String(s.disclaimer_text.text));
        if (s.adr_contact?.email) setAdrEmail(String(s.adr_contact.email));
        if (s.adr_contact?.phone) setAdrPhone(String(s.adr_contact.phone));
        if (Array.isArray(s.notification_emails?.emails)) {
          setNotifEmails((s.notification_emails.emails as string[]).join(", "));
        }
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    await apiFetch("/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        settings: {
          whatsapp_number: { number: whatsapp },
          disclaimer_text: { text: disclaimer },
          adr_contact: { email: adrEmail, phone: adrPhone, officer: "Dr. Ananya Sharma (Pharmacovigilance Officer)" },
          notification_emails: { emails: notifEmails.split(",").map((x) => x.trim()).filter(Boolean) },
        },
      }),
    });
    setSaved(true);
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-heading text-2xl font-bold text-[#0F2D4A]">Site Settings</h1>
      <form onSubmit={handleSave} className="rounded-xl border border-[#E2E8E5] bg-white p-6 space-y-4">
        {saved && <div className="rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">Settings saved successfully!</div>}
        <div>
          <label className="mb-1 block text-xs font-semibold">WhatsApp Business Number (with country code)</label>
          <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Statutory Disclaimer Text</label>
          <textarea rows={3} value={disclaimer} onChange={(e) => setDisclaimer(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Pharmacovigilance / ADR Email</label>
            <input value={adrEmail} onChange={(e) => setAdrEmail(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">ADR Helpline Phone</label>
            <input value={adrPhone} onChange={(e) => setAdrPhone(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Lead Notification Emails (comma-separated)</label>
          <input value={notifEmails} onChange={(e) => setNotifEmails(e.target.value)} className="w-full rounded-lg border border-[#D4DDD9] px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="rounded-lg bg-[#0B6E4F] px-5 py-2.5 text-sm font-semibold text-white">
          Save Settings
        </button>
      </form>
    </div>
  );
}
