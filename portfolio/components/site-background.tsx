"use client"

import { useTheme } from "next-themes"

import Threads from "@/components/Threads"

// Shared tuning for both themes. Only the two thread colours change between
// light and dark; every geometric value stays identical so the two modes read as
// the same background rather than two different designs.
//
// These values are deliberately restrained. The brief was that the old dot
// matrix was "too busy" — a background should sit behind the work, not compete
// with it. Busyness here is a product of three things, all turned well down:
//
//   lineCount  90 → 44    fewer threads, so more empty space between them
//   speed      0.6 → 0.15 slow enough to read as "drifting", not "animating"
//   opacity    1.0 → 0.5  half strength, so text contrast is barely touched
//
// `fade` softens the edges so the pattern dissolves into the page instead of
// ending at a hard rectangle behind the fixed header.
const SHARED = {
  lineCount: 44,
  speed: 0.15,
  opacity: 0.5,
  fade: 0.3,
  // No pointer interaction: `parting` would drag the threads around the cursor,
  // which is exactly the kind of constant motion that made the old background
  // feel restless. It also lets the component skip the mouse-tracking work.
  enableMouseInteraction: false,
  parting: 0,
} as const

// Near-black threads with a softer grey for the outer ones. On the pale eggshell
// body this reads as fine ink lines rather than a dark mass.
const LIGHT_COLOR = "#0a0a0a"
const LIGHT_ACCENT = "#8a8a86"

// The inverse: a warm off-white core fading to mid-grey, over the near-black
// dark-mode body. Not pure #fff, which at these opacities looks like hairline
// scratches rather than threads.
const DARK_COLOR = "#fafafa"
const DARK_ACCENT = "#6b6b70"

export function SiteBackground() {
  // `resolvedTheme` is undefined during SSR and the first client render, so the
  // server and client agree (both default to the dark palette) and there is no
  // hydration mismatch.
  const { resolvedTheme } = useTheme()
  const light = resolvedTheme === "light"

  return (
    <div className="fixed inset-0" aria-hidden="true">
      {/* The canvas is transparent — Threads paints only the threads and leaves
          the page background (and the glass cards' backdrop-filter) intact. */}
      <Threads
        {...SHARED}
        color={light ? LIGHT_COLOR : DARK_COLOR}
        accentColor={light ? LIGHT_ACCENT : DARK_ACCENT}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  )
}