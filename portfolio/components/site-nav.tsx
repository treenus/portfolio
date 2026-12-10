"use client"

import { useEffect, useState } from "react"

import GlassSurface from "@/components/GlassSurface"
import { ScrollRing } from "@/components/scroll-ring"
import { ThemeToggle } from "@/components/theme-toggle"

const LINKS = [
  // Absolute `/#id` rather than bare `#id`: the nav also renders on the 404
  // page, where none of these sections exist, so a fragment-only link would
  // resolve to a missing element and appear to do nothing. Absolute hrefs
  // navigate back to the one-page site first.
  { href: "/#home", label: "Home" },
  { href: "/#projects", label: "Projects" },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact" },
] as const

export function SiteNav() {
  // Scroll-spy. `rootMargin` trims the top by the header's occupied height so a
  // section only counts as current once it clears the glass pill, and trims the
  // bottom by 45% so the *upper* half of the viewport decides — matching where a
  // reader actually looks. Whichever section has the largest visible ratio wins.
  const [active, setActive] = useState<string>("home")

  useEffect(() => {
    const sections = LINKS.map(({ href }) => document.getElementById(href.slice(1))).filter(
      (el): el is HTMLElement => Boolean(el)
    )
    if (!sections.length || typeof IntersectionObserver === "undefined") return

    const ratios = new Map<string, number>()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0)
        }

        let bestId: string | null = null
        let bestRatio = 0
        for (const [id, ratio] of ratios) {
          if (ratio > bestRatio) {
            bestRatio = ratio
            bestId = id
          }
        }

        // Nothing intersecting (mid-scroll between tall sections): keep the
        // previous value rather than snapping back to Home.
        if (bestId) setActive(bestId)
      },
      { rootMargin: "-88px 0px -45% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] }
    )

    sections.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    // `relative` gives ScrollRing a positioning context that matches the pill's
    // border box exactly, so the trace follows the rounded edge rather than the
    // viewport.
    <div className="relative">
      <ScrollRing trail={1.3} />
      <GlassSurface
      width="auto"
      height="auto"
      borderRadius={999}
      blur={14}
      opacity={0.9}
      saturation={1.5}
      // Clear glass, not the frosted fallback. `refraction` defaults to `true`,
      // but it is stated here so the intent survives future edits — dropping it
      // silently switches the surface to `--fallback`, which reads as a blurry
      // white blob instead of a refractive pane.
      refraction
      // Matches the frost value the refractive path was tuned against. The
      // fallback path derives its alpha differently, so raising this makes a
      // reverted-to-fallback nav look wrong in a way that is easy to spot.
      backgroundOpacity={0.06}
      className="shadow-lg"
    >
      <nav aria-label="Main navigation" className="flex items-center gap-1 px-1.5 py-0.5">
        <ul className="flex items-center gap-0.5">
          {LINKS.map(({ href, label }) => {
            // Scroll-spy decides the active pill, so the indicator tracks where
            // the reader is rather than what they last clicked.
            const isActive = href === `/#${active}`

            return (
              <li key={href}>
                <a
                  href={href}
                  // `location` is the ARIA value for an in-page anchor;
                  // `page` would claim each nav item is a separate document.
                  aria-current={isActive ? "location" : undefined}
                  className={[
                    "inline-flex items-center rounded-full px-3.5 py-2 text-sm transition-colors",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isActive
                      ? "bg-foreground/10 font-medium text-foreground"
                      : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground",
                  ].join(" ")}
                >
                  {label}
                </a>
              </li>
            )
          })}
        </ul>

        <span aria-hidden="true" className="mx-1 h-5 w-px bg-foreground/15" />

        <ThemeToggle />
      </nav>
      </GlassSurface>
    </div>
  )
}