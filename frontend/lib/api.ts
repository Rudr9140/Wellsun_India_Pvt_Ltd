function normalizeApiUrl(raw?: string): string {
  const base = (raw || "http://localhost:8000/api/v1").trim().replace(/\/+$/, "");
  if (base.endsWith("/api/v1")) return base;
  return `${base}/api/v1`;
}

export const API_URL = normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL);
export const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || API_URL.replace(/\/api\/v1$/, "")).trim().replace(/\/+$/, "");
export const DEFAULT_WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";

export function mediaUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${MEDIA_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function whatsappUrl(number?: string, text?: string): string {
  const num = (number || DEFAULT_WHATSAPP).replace(/[^0-9]/g, "");
  const msg = encodeURIComponent(text || "Hello Wellsun India team, I would like to enquire about your pharmaceutical products.");
  return `https://wa.me/${num}?text=${msg}`;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem("wellsun_token");
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) sessionStorage.setItem("wellsun_token", token);
    else sessionStorage.removeItem("wellsun_token");
  } catch {
    // ignore
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json();
}

export interface MedicineImage {
  id: string;
  url_original: string;
  url_webp_lg: string;
  url_webp_md: string;
  url_webp_sm: string;
  alt_text?: string;
  role: string;
  is_primary: boolean;
  sort_order: number;
}

export interface MedicineCard {
  id: string;
  brand_name: string;
  slug: string;
  tagline?: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  dosage_form_id: number;
  dosage_form_name: string;
  packaging_type_name?: string;
  pack_size: string;
  composition_summary: string;
  rx_schedule: string;
  mrp?: number | null;
  show_mrp_public: boolean;
  is_featured: boolean;
  is_new_launch: boolean;
  status: string;
  avg_rating: number;
  review_count: number;
  primary_image?: MedicineImage | null;
  updated_at: string;
}

export interface CompositionRow {
  id: string;
  salt_id: number;
  salt_name: string;
  strength: number;
  unit: string;
  sort_order: number;
}

export interface ReviewItem {
  id: string;
  reviewer_name: string;
  reviewer_role: string;
  city: string;
  rating: number;
  title?: string;
  comment: string;
  verification: string;
  created_at: string;
}

export interface MedicineDetail extends MedicineCard {
  packaging_type_id?: number;
  hsn_code?: string;
  key_properties?: string;
  indications?: string;
  mechanism_of_action?: string;
  dosage_administration?: string;
  side_effects?: string;
  contraindications?: string;
  storage_conditions?: string;
  shelf_life_months?: number;
  regulatory_signoff: boolean;
  seo_title?: string;
  seo_description?: string;
  published_at?: string;
  compositions: CompositionRow[];
  images: MedicineImage[];
  reviews: ReviewItem[];
  related: MedicineCard[];
}

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  icon?: string;
  description?: string;
  sort_order: number;
  medicine_count: number;
}

export const RX_LABELS: Record<string, { label: string; cls: string }> = {
  rx_schedule_h: { label: "Schedule H Rx", cls: "bg-slate-100 text-[#0F2D4A] border-slate-200" },
  rx_other: { label: "Rx", cls: "bg-blue-50 text-blue-800 border-blue-200" },
  otc: { label: "OTC", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  nutraceutical: { label: "Nutraceutical", cls: "bg-amber-50 text-amber-800 border-amber-200" },
};

export const INDIAN_STATES: Record<string, string[]> = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Tirupati", "Kurnool"],
  "Bihar": ["Patna", "Gaya", "Muzaffarpur", "Bhagalpur", "Darbhanga"],
  "Delhi": ["New Delhi", "North Delhi", "South Delhi", "East Delhi", "West Delhi"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar"],
  "Haryana": ["Gurugram", "Faridabad", "Ambala", "Panipat", "Hisar"],
  "Himachal Pradesh": ["Solan / Baddi", "Shimla", "Kangra", "Mandi"],
  "Karnataka": ["Bengaluru", "Mysuru", "Hubballi", "Mangaluru", "Belagavi"],
  "Kerala": ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur"],
  "Madhya Pradesh": ["Indore", "Bhopal", "Jabalpur", "Gwalior", "Ujjain"],
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad"],
  "Punjab": ["Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Mohali"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"],
  "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar"],
  "Uttar Pradesh": ["Lucknow", "Kanpur", "Varanasi", "Agra", "Noida", "Prayagraj"],
  "West Bengal": ["Kolkata", "Siliguri", "Howrah", "Durgapur", "Asansol"],
};
