"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Pill, FlaskConical, FolderOpen, Clock, MessageCircle, X } from "lucide-react";
import { apiFetch, whatsappUrl } from "@/lib/api";

interface SuggestResponse {
  brands: { id: string; brand_name: string; slug: string; composition_summary: string; dosage_form: string }[];
  salts: { id: number; name: string; slug: string }[];
  categories: { id: number; name: string; slug: string }[];
}

export default function SearchAutocomplete({
  variant = "hero",
  placeholder = "Search by brand name, salt/molecule (e.g. Pantoprazole), or segment...",
}: {
  variant?: "hero" | "header";
  placeholder?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SuggestResponse | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("wellsun_recent_searches");
      if (saved) setRecent(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiFetch<SuggestResponse>(`/public/search/suggest?q=${encodeURIComponent(trimmed)}`);
        setResults(data);
      } catch {
        setResults({ brands: [], salts: [], categories: [] });
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  function saveRecent(term: string) {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecent(next);
    try {
      localStorage.setItem("wellsun_recent_searches", JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    saveRecent(query);
    setOpen(false);
    router.push(`/products?q=${encodeURIComponent(query.trim())}`);
  }

  const hasResults =
    results && (results.brands.length > 0 || results.salts.length > 0 || results.categories.length > 0);

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search
          className={`pointer-events-none absolute left-3.5 text-[#5B6570] ${
            variant === "hero" ? "h-5 w-5" : "h-4 w-4"
          }`}
        />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search medicines by brand or salt"
          className={`w-full rounded-lg border border-[#D4DDD9] bg-white text-[#111827] placeholder-[#5B6570] focus:border-[#0B6E4F] focus:outline-none focus:ring-2 focus:ring-[#0B6E4F]/20 ${
            variant === "hero"
              ? "h-13 pl-11 pr-24 text-base shadow-sm"
              : "h-9 pl-9 pr-14 text-sm"
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults(null);
            }}
            aria-label="Clear search"
            className={`absolute text-[#5B6570] hover:text-[#111827] ${
              variant === "hero" ? "right-22" : "right-2"
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {variant === "hero" && (
          <button
            type="submit"
            className="absolute right-1.5 rounded-md bg-[#0B6E4F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#08583F]"
          >
            Search
          </button>
        )}
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-96 overflow-y-auto rounded-lg border border-[#E2E8E5] bg-white p-2 shadow-xl">
          {!query.trim() && recent.length > 0 && (
            <div className="p-2">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5B6570]">
                <Clock className="h-3.5 w-3.5" /> Recent Searches
              </p>
              <div className="flex flex-wrap gap-1.5">
                {recent.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push(`/products?q=${encodeURIComponent(r)}`);
                    }}
                    className="rounded-full bg-[#F4F7F6] px-3 py-1 text-xs font-medium text-[#0F2D4A] hover:bg-[#E2E8E5]"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!query.trim() && recent.length === 0 && (
            <div className="p-3 text-xs text-[#5B6570]">
              Try searching for <span className="font-semibold text-[#0F2D4A]">Welpan-DSR</span>,{" "}
              <span className="font-semibold text-[#0F2D4A]">Pantoprazole</span>, or{" "}
              <span className="font-semibold text-[#0F2D4A]">Cefixime</span>.
            </div>
          )}

          {query.trim() && loading && (
            <div className="p-3 text-sm text-[#5B6570]">Searching catalog...</div>
          )}

          {query.trim() && !loading && results && !hasResults && (
            <div className="p-4 text-center">
              <p className="text-sm font-medium text-[#111827]">
                No exact match for &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#5B6570]">
                Need a custom formulation or molecule not listed yet?
              </p>
              <a
                href={whatsappUrl(undefined, `Hello Wellsun India, I am looking for: ${query}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#0B6E4F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#08583F]"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Ask us on WhatsApp
              </a>
            </div>
          )}

          {query.trim() && !loading && hasResults && (
            <div className="divide-y divide-[#F0F4F2]">
              {results.brands.length > 0 && (
                <div className="py-1.5">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5B6570]">
                    Brands
                  </p>
                  {results.brands.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        saveRecent(b.brand_name);
                        setOpen(false);
                        router.push(`/products/${b.slug}`);
                      }}
                      className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-[#F4F7F6]"
                    >
                      <Pill className="mt-0.5 h-4 w-4 shrink-0 text-[#0B6E4F]" />
                      <div>
                        <div className="text-sm font-semibold text-[#0F2D4A]">
                          {b.brand_name}{" "}
                          <span className="ml-1 text-xs font-normal text-[#5B6570]">({b.dosage_form})</span>
                        </div>
                        <div className="text-xs text-[#5B6570]">{b.composition_summary}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.salts.length > 0 && (
                <div className="py-1.5">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5B6570]">
                    Salts / Molecules
                  </p>
                  {results.salts.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        saveRecent(s.name);
                        setOpen(false);
                        router.push(`/products?salt=${encodeURIComponent(s.name)}`);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm text-[#111827] hover:bg-[#F4F7F6]"
                    >
                      <FlaskConical className="h-4 w-4 shrink-0 text-[#0B6E4F]" />
                      <span>{s.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.categories.length > 0 && (
                <div className="py-1.5">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5B6570]">
                    Therapeutic Segments
                  </p>
                  {results.categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        saveRecent(c.name);
                        setOpen(false);
                        router.push(`/categories/${c.slug}`);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm text-[#111827] hover:bg-[#F4F7F6]"
                    >
                      <FolderOpen className="h-4 w-4 shrink-0 text-[#0B6E4F]" />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
