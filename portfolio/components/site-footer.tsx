"use client"

import GlassSurface from "@/components/GlassSurface"

/**
 * Footer pinned to the bottom-left corner. Uses the same GlassSurface settings
 * as the navbar (refractive, not the frosted fallback) so the two bookend the
 * viewport with one visual language.
 */
export function SiteFooter() {
// Same reasoning as the nav: this is `position: fixed`, so avoid the SVG
  // displacement path and use the plain frosted fallback.
  return (
    <GlassSurface
      width="auto"
      height="auto"
      borderRadius={999}
      blur={14}
      opacity={0.9}
      saturation={1.5}
      // See `site-nav.tsx`: refraction is stated explicitly so neither surface
      // can drift back to the frosted fallback unnoticed.
      refraction
      backgroundOpacity={0.06}
      className="shadow-lg"
    >
      <p className="px-4 py-2 text-xs text-foreground/70">
        &copy; 2026 Burak Arslan. All rights reserved.
      </p>
    </GlassSurface>
  )
}