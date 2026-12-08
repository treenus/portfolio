"use client"

import { useTheme } from "next-themes"

import DotField from "@/components/DotField"

// Shared motion/geometry tuning. Colors are theme-dependent and set below.
const SHARED = {
  dotRadius: 1.5,
  dotSpacing: 14,
  // Lens radius: how far the pointer's influence reaches, in px.
  // Dots sit `dotRadius * 2 + dotSpacing` = 17px apart, so this is roughly
  // "how many dots get pulled": 110 covered ~6 in each direction (a wide bloom),
  // 34 covers ~2, which reads as individual dots lifting off the surface.
  // Clamped to a 20px minimum inside DotField.
  cursorRadius: 34,
  // Displacement strength. With a small lens this is what sells the "lift" —
  // the falloff is steeper, so nearby dots move noticeably while the rest stay
  // put. Raise toward 1 for a stronger pop, lower for a gentler swell.
  bulgeStrength: 0.75,
  glowRadius: 160,
  pattern: "grid",
  gradientAngle: 135,
  twist: 0,
  glowIntensity: 0.8,
  baseOpacity: 0.55,
  // `waveAmplitude` feeds the vertex shader's displacement, which advances with
  // `uTime`. This used to keep the rAF loop permanently busy, so the canvas
  // repainted forever and PageSpeed attributed tens of seconds of main-thread
  // work to it. DotField now only advances ambient motion while the pointer is
  // engaged (`animateWhenIdle` defaults to false), so the wave can stay on
  // without the idle cost — it moves while you interact, then parks.
  waveAmplitude: 4,
  speed: 1,
  sparkle: false,
  interactive: true,
  holdToZoom: true,
  intro: true,
} as const

// Light-mode dot ink: --color-secondary from the legacy Wada Sanzo No. 276 palette.
const LIGHT_INK = "#f37f94"

export function SiteBackground() {
  // `resolvedTheme` is undefined during SSR and the first client render, so the
  // server and client agree (both default to the dark palette) and there is no
  // hydration mismatch.
  const { resolvedTheme } = useTheme()
  const light = resolvedTheme === "light"

  return (
    <div className="fixed inset-0" aria-hidden="true">
      <DotField
        {...SHARED}
        style={{ width: "100%", height: "100%" }}
        gradientFrom={light ? LIGHT_INK : "#5227FF"}
        gradientTo={light ? LIGHT_INK : "#FF9FFC"}
        glowColor={light ? LIGHT_INK : "#ffffff"}
        lightMode={light}
      />
    </div>
  )
}