"use client"

import { useEffect, useState } from "react"

import GlassSurface from "@/components/GlassSurface"
import { ThemeToggle } from "@/components/theme-toggle"

const LINKS = [
  { href: "#home", label: "Home" },
  { href: "#about", label: "About" },
  { href: "#projects", label: "Projects" },
  { href: "#contact", label: "Contact" },
] as const

export function SiteNav() {
  // Tracks the URL hash so the active pill reflects the last jump. A proper
  // scroll-spy (IntersectionObserver over the sections) comes in a later pass;
  // this keeps stage 1 honest without pretending to know the scroll position.
  const [hash, setHash] = useState("home")

  useEffect(() => {
    const sync = () => setHash(window.location.hash.replace("#", "") || "home")
    sync()
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  }, [])

  return (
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
            // The nav now jumps within one page. Until the scroll-spy lands in a
            // later pass, the active pill tracks the URL hash rather than the
            // scroll position, so it stays honest about what was last clicked
            // instead of guessing.
            const active = href === `#${hash}`

            return (
              <li key={href}>
                <a
                  href={href}
                  // `location` is the ARIA value for an in-page anchor;
                  // `page` would claim each nav item is a separate document.
                  aria-current={active ? "location" : undefined}
                  className={[
                    "inline-flex items-center rounded-full px-3.5 py-2 text-sm transition-colors",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    active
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
  )
}