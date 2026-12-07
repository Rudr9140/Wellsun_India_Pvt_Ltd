import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "", "/products", "/become-an-agency", "/rate-list", "/about", "/quality",
    "/contact", "/pharmacovigilance", "/privacy", "/terms", "/disclaimer",
  ].map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: new Date(),
  }));

  try {
    const res = await fetch(`${API_URL}/public/medicines?limit=50`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const data = await res.json();
      const medRoutes = (data.items || []).map((m: { slug: string; updated_at: string }) => ({
        url: `${SITE_URL}/products/${m.slug}`,
        lastModified: new Date(m.updated_at),
      }));
      return [...staticRoutes, ...medRoutes];
    }
  } catch {
    // fallback if backend is offline during build
  }
  return staticRoutes;
}
