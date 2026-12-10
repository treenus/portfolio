import type { Metadata } from "next"
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { SiteBackground } from "@/components/site-background"
import { SiteFooter } from "@/components/site-footer"
import { SiteNav } from "@/components/site-nav"
import { MobileNav } from "@/components/mobile-nav"
import { cn } from "@/lib/utils";

// Without a metadata export Next emits no <title> at all, which fails
// Lighthouse's "document does not have a title" accessibility audit.
export const metadata: Metadata = {
  title: "burak arslan portfolio website",
  description:
    "Portfolio of Burak Arslan, a software engineer focused on mobile development, embedded systems, and IoT.",
}

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        geist.variable,
        playfair.variable
      )}
    >
      <body className="relative min-h-svh">
        <SiteBackground />
        <ThemeProvider>
          <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
            {/* Desktop: the pill, centred. Mobile: a single glass square, pushed to
                the right edge. `sm` is the breakpoint because that is where the
                four labels plus the theme toggle stop fitting. */}
            <div className="hidden justify-center sm:flex">
              <SiteNav />
            </div>
            <div className="flex justify-end sm:hidden">
              <MobileNav />
            </div>
          </header>
          <div className="relative z-10">{children}</div>
          {/* The footer is in normal flow at the end of the document rather than
              pinned to the viewport. On a one-page site a `fixed` footer would
              float over every section and never scroll away. */}
          <div className="relative z-10 flex justify-start px-4 pb-4">
            <SiteFooter />
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
