import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Selects the upgrade policy used by `next upgrade --agent` and by the
  // reminders that `next dev`/`next build` surface. 'security' is also the
  // default, but stating it explicitly keeps this app on security advisories
  // rather than being nudged toward newer major/minor releases.
  experimental: {
    agentUpgrade: "security",
  },
  async headers() {
    return [
      {
        // Public media is served from /assets/... (see portfolio/public/assets).
        //
        // NOTE ON CACHING: these filenames are NOT content-hashed, so a
        // month-long `max-age` means a replaced photo can stay stale in a
        // visitor's cache for up to 30 days after you deploy a new version.
        // `stale-while-revalidate` lets the browser serve the cached copy
        // instantly while silently re-fetching, which bounds that staleness
        // without making repeat visits slow.
        //
        // To make this fully safe, fingerprint filenames when they change
        // (e.g. headshotBA.a1b2c3.jpg) and then raise `max-age` to a year with
        // `immutable`. See the "Asset caching" note in README.md.
        source: "/assets/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
    ]
  },
}

export default nextConfig
