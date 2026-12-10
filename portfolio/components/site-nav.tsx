"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import GlassSurface from "@/components/GlassSurface"
import { ThemeToggle } from "@/components/theme-toggle"

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/contact", label: "Contact" },
] as const

export function SiteNav() {
  const pathname = usePathname()

  return (
// `refraction={false}` uses the plain frosted backing instead of the SVG
    // displacement filter. The nav is `position: fixed`, so a refractive
    // backdrop-filter would re-evaluate its feImage + 3x feDisplacementMap +
    // feGaussianBlur chain on every scroll frame across the full viewport width.
    // Lighthouse attributed ~16s of unlabelled main-thread work ("Other") on the
    // homepage; two always-visible refractive surfaces were the main suspect.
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
            const active = pathname === href

            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "inline-flex items-center rounded-full px-3.5 py-2 text-sm transition-colors",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    active
                      ? "bg-foreground/10 font-medium text-foreground"
                      : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground",
                  ].join(" ")}
                >
                  {label}
                </Link>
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