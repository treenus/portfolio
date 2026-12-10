import type { MetadataRoute } from "next"

// A single-page site, so the only thing worth disallowing is Next's own build
// output. `/_next/static` holds hashed CSS/JS and crawled fine anyway, but
// keeping it out of the index avoids the "blocked by robots.txt" noise in
// Search Console when a stylesheet is discovered as a URL.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/_next/"],
      },
    ],
    sitemap: "https://barslan.netlify.app/sitemap.xml",
    host: "https://barslan.netlify.app",
  }
}