"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"

// Matches the 500ms colour wash in `globals.css`. The temporary class is added
// to <html> before next-themes flips `.dark`, so all colour-bearing properties
// ease to the new theme together instead of snapping; removing it afterwards
// keeps normal hover transitions at their own shorter durations.
const THEME_TRANSITION_MS = 500
let themeTransitionTimer: number | undefined

export function setThemeWithTransition(setTheme: (theme: string) => void, theme: string) {
  if (typeof document !== "undefined") {
    const root = document.documentElement
    root.classList.add("theme-transition")
    window.clearTimeout(themeTransitionTimer)
    themeTransitionTimer = window.setTimeout(() => {
      root.classList.remove("theme-transition")
    }, THEME_TRANSITION_MS + 50)
  }
  setTheme(theme)
}

function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      // color-scheme is handled in globals.css (`only light` / `dark`) so
      // Safari 27.3+ Adaptive Dark Mode recognizes the light theme as an
      // explicit opt-out instead of repainting the page a dark green.
      enableColorScheme={false}
      {...props}
    >
      <ThemeHotkey />
      {children}
    </NextThemesProvider>
  )
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

function ThemeHotkey() {
  const { resolvedTheme, setTheme } = useTheme()

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (event.key.toLowerCase() !== "d") {
        return
      }

      if (isTypingTarget(event.target)) {
        return
      }

      setThemeWithTransition(setTheme, resolvedTheme === "dark" ? "light" : "dark")
    }

    window.addEventListener("keydown", onKeyDown)

    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [resolvedTheme, setTheme])

  return null
}

export { ThemeProvider }
