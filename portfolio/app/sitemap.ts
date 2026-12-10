import type { MetadataRoute } from "next"

// The site is a single document; each section is an in-page anchor rather than
// its own route, and the legacy /about, /projects, /contact paths redirect into
// those anchors. So the sitemap lists one URL — anything more would advertise
// fragments, which are not separate resources to a crawler.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://barslan.netlify.app",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
  ]
}