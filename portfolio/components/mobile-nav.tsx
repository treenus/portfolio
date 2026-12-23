"use client"

import { useEffect, useId, useRef, useState } from "react"

import GlassSurface from "@/components/GlassSurface"
import { ScrollRing } from "@/components/scroll-ring"
import { ThemeToggle } from "@/components/theme-toggle"

const LINKS = [
  { id: "home", label: "Home" },
  { id: "projects", label: "Projects" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
] as const

type SectionId = (typeof LINKS)[number]["id"]

/**
 * Mobile navigation: a single glass square in the top-right corner that opens a
 * dropdown of section links.
 *
 * ## Why the desktop pill collapses rather than shrinks
 *
 * On a phone the four labels plus the theme toggle are wider than the viewport,
 * and a scrolling page makes a persistent bar redundant — the content is the
 * navigation. So the small screen gets one control.
 *
 * ## Scroll-spy differences from the pill
 *
 * Two things are deliberately simpler:
 *
 * 1. `layers={1}`. The ring's four brightness steps need perimeter to read; on
 *    a ~44px square they collapse into mush. One crisp core stroke plus the head
 *    keeps the "light travelling the edge" idea legible at that size.
 * 2. The active section is shown as a filled row in the dropdown instead of a
 *    tinted pill, because in a menu the indicator has room to be explicit
 *    rather than an ambient edge effect.
 */
export function MobileNav() {
  const [active, setActive] = useState<SectionId>("home")
  const [open, setOpen] = useState(false)
  const panelId = `mobile-nav-${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const rootRef = useRef<HTMLDivElement>(null)

  // Scroll-spy. `rootMargin` trims the top by the header's height so a section
  // only counts as current once it clears the glass square, and trims the bottom
  // by 45% so the *upper* half of the viewport decides — matching where a reader
  // actually looks. The last section to intersect wins.
  useEffect(() => {
    const sections = LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    )
    if (!sections.length || typeof IntersectionObserver === "undefined") return

    const visible = new Map<string, number>()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0)
        }

        let bestId: SectionId | null = null
        let bestRatio = 0
        for (const [id, ratio] of visible) {
          if (ratio > bestRatio) {
            bestRatio = ratio
            bestId = id as SectionId
          }
        }

        // Nothing intersecting (e.g. mid-scroll between tall sections): leave the
        // previous value alone rather than snapping back to Home.
        if (bestId) setActive(bestId)
      },
      { rootMargin: "-88px 0px -45% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] }
    )

    sections.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  // Close on outside click and on Escape. Both are expected of a disclosure
  // menu, and Escape returning focus to the trigger is the part that is usually
  // missed.
  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        rootRef.current?.querySelector("button")?.focus()
      }
    }

    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    // Anchored top-right by the parent in `layout.tsx`; `items-end` keeps the
    // dropdown flush with the trigger's right edge as it grows wider than it.
    <div ref={rootRef} className="relative flex flex-col items-end">
      {/* Sizing comes from GlassSurface, not from a fixed box on this wrapper.
          `GlassSurface` renders `44×60` for a `size-11` button because its
          content wrapper adds 8px of padding. Wrapping in `size-11` made the
          ring trace 44×44 while the glass painted 44×60, so the trace sat inside
          the real edge and read as a circle instead of following the button.
          A shrink-to-fit `relative` wrapper measures the surface's own box. */}
      {/* One continuous glass surface holding the trigger *and* the menu, so the
          panel reads as the button expanding rather than a detached card
          floating below it. The surface is 44px square when closed and grows to
          fit the open menu; `overflow-hidden` keeps the menu content from
          spilling while the height animates.

          Animating `grid-template-rows: 0fr -> 1fr` for the same reason as the
          news accordion: it transitions to a content-derived height, which
          `height: auto` cannot, and a `max-height` guess would either clip the
          menu or finish the ease early. */}
      <div className="relative">
        <ScrollRing cornerRadius={18} layers={1} trail={1.3} />
        <GlassSurface
          width="auto"
          height="auto"
          borderRadius={18}
          blur={14}
          opacity={0.9}
          saturation={1.5}
          // Same clear-glass intent as the desktop pill: refractive, not the
          // frosted fallback.
          refraction
          backgroundOpacity={0.06}
          className="shadow-lg"
        >
          <div
            className={[
              // The surface is the button when closed and the whole menu when
              // open, so BOTH axes have to morph. Width is transitioned
              // alongside the row height; `w-11` is the button's own 44px, which
              // GlassSurface's 8px content padding turns into the 60px square
              // the ring already traced.
              "flex flex-col items-end transition-[width] duration-[600ms] ease-out",
              "motion-reduce:duration-0 motion-reduce:ease-linear",
              open ? "w-40" : "w-11",
            ].join(" ")}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setOpen((v) => !v)}
              className="flex size-11 items-center justify-center rounded-[18px] text-foreground/80 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <HamburgerIcon open={open} />
            </button>

            <div
              id={panelId}
              // `inert` keeps the collapsed menu's links and theme toggle out of
              // the tab order without unmounting them, since the panel stays
              // rendered for the height animation.
              inert={!open}
              className={[
                "grid w-full transition-[grid-template-rows,opacity] duration-[600ms] ease-out",
                "motion-reduce:duration-0 motion-reduce:ease-linear",
                open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              ].join(" ")}
            >
              <div className="overflow-hidden">
                {/* Fixed width so labels do not re-wrap while the column is
                    still narrow — the parent clips the overflow instead. */}
                <nav aria-label="Sections" className="w-40 p-1.5 pt-0">
                  <ul className="flex flex-col">
                    {LINKS.map(({ id, label }) => {
                      const current = id === active

                      return (
                        <li key={id}>
                          <a
                            // Absolute `/#id` so the link works from the 404
                            // page too, where these sections do not exist and a
                            // fragment-only link would silently do nothing.
                            href={`/#${id}`}
                            // `location` is the ARIA value for an in-page anchor.
                            aria-current={current ? "location" : undefined}
                            onClick={() => setOpen(false)}
                            className={[
                              "flex items-center justify-between rounded-[13px] px-3 py-2.5 text-sm transition-colors",
                              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                              current
                                ? "bg-foreground/10 font-medium text-foreground"
                                : "text-foreground/75 hover:bg-foreground/5 hover:text-foreground",
                            ].join(" ")}
                          >
                            {label}
                            {current && (
                              <span aria-hidden="true" className="text-[0.6rem]">
                                &#9679;
                              </span>
                            )}
                          </a>
                        </li>
                      )
                    })}
                  </ul>

                  <div className="mt-1.5 flex items-center justify-between border-t border-foreground/10 px-2 pt-1.5">
                    {/* `/60` for the same reason as the project year labels:
                        50% ink at 12px is 3.6:1 on the light backdrop. */}
                    <span className="text-xs text-foreground/60">Theme</span>
                    <ThemeToggle />
                  </div>
                </nav>
              </div>
            </div>
          </div>
        </GlassSurface>
      </div>
    </div>
  )
}

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-5"
    >
      {/* The three bars fold into an X rather than swapping icons, so the state
          change reads as the same control transforming.

          `transform-box: fill-box` is what makes this symmetric. Without it the
          origin resolves against the SVG's own 24×24 viewBox — i.e. `12px 12px`
          — so every bar rotates about the centre of the *icon* rather than about
          its own middle. That drags both bars right and down and the resulting X
          is visibly lopsided. With `fill-box`, `transform-origin: center` means
          each bar's own bounding box, so the two bars cross exactly at the icon
          centre.

          `y` is offset by half the 10px gap between bars 1 and 3 so they meet at
          the middle bar's y=12, not at y=7 and y=17. */}
      <line
        x1="4"
        y1="7"
        x2="20"
        y2="7"
        className="transition-transform duration-200 motion-reduce:transition-none"
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          transform: open ? "translateY(5px) rotate(45deg)" : "none",
        }}
      />
      <line
        x1="4"
        y1="12"
        x2="20"
        y2="12"
        className="transition-opacity duration-150 motion-reduce:transition-none"
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          opacity: open ? 0 : 1,
        }}
      />
      <line
        x1="4"
        y1="17"
        x2="20"
        y2="17"
        className="transition-transform duration-200 motion-reduce:transition-none"
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          transform: open ? "translateY(-5px) rotate(-45deg)" : "none",
        }}
      />
    </svg>
  )
}