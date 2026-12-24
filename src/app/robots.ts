import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    // Signed-in pages carry personal data; keep crawlers on the public ones.
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/passes", "/booking", "/verify", "/reset", "/auth"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
