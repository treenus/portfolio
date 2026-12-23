"use client"

import * as React from "react"
import { useTheme } from "next-themes"

import { setThemeWithTransition } from "@/components/theme-provider"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  // next-themes cannot know the theme during SSR, so wait for mount before
  // rendering theme-dependent markup to avoid a hydration mismatch.
  React.useEffect(() => setMounted(true), [])

  const isDark = resolvedTheme !== "light"

  // Until mounted, `resolvedTheme` is unknown on the client AND on the server.
  // Every theme-dependent attribute must use the same value in both passes or
  // React reports a hydration mismatch.
  const label = mounted
    ? isDark
      ? "Switch to light mode"
      : "Switch to dark mode"
    : "Toggle theme"

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        if (!mounted) return
        setThemeWithTransition(setTheme, isDark ? "light" : "dark")
      }}
      className="inline-flex size-9 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {mounted ? (
        // Both icons stay mounted and swap via opacity + rotation, so the
        // change reads as the same glyph turning over rather than a hard swap.
        <span className="relative flex size-5 items-center justify-center">
          <SunIcon
            className={[
              "theme-swap-icon absolute inset-0 transition-[opacity,rotate,scale] duration-500 ease-out motion-reduce:transition-none",
              isDark ? "scale-100 rotate-0 opacity-100" : "scale-50 -rotate-90 opacity-0",
            ].join(" ")}
          />
          <MoonIcon
            className={[
              "theme-swap-icon absolute inset-0 transition-[opacity,rotate,scale] duration-500 ease-out motion-reduce:transition-none",
              isDark ? "scale-50 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100",
            ].join(" ")}
          />
        </span>
      ) : (
        // Reserve the icon's footprint so the button does not shift on mount.
        <span className="size-5" />
      )}
    </button>
  )
}

function SunIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`size-5 ${className}`}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}

function MoonIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`size-5 ${className}`}
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
    </svg>
  )
}