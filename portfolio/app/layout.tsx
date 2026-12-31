import type { Metadata, Viewport } from "next"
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
//
// `metadataBase` is what lets the relative image paths below resolve to absolute
// URLs. Crawlers reject relative `og:image` values, so without it the share card
// would silently not render.
const SITE_URL = "https://barslan.netlify.app"
const SITE_NAME = "Burak Arslan"
const SITE_TITLE = "Burak Arslan — Software Engineer"
const SITE_DESCRIPTION =
  "Portfolio of Burak Arslan, a software engineer working on mobile apps, embedded systems, and IoT — with a focus on small form-factor products built with 3D printing and microcontrollers."

// Declares native light+dark support before first paint so Safari 27.3+
// Adaptive Dark Mode leaves the site alone. Without this, Safari may apply its
// hue-preserving paint-time inversion to the manually chosen light theme — the
// yellow-green #fafbe8 backdrop turns into a dark green.
export const viewport: Viewport = {
  colorScheme: "light dark",
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  // The whole site is one document; every legacy route redirects to a fragment
  // of this page, so there is nothing else to index and nothing to canonicalise
  // against.
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    // `summary_large_image` rather than `summary`: the generated card is 1200x630,
    // and the small variant would crop it to a square and lose the monogram's
    // proportions.
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  // Let crawlers index and follow; there is no auth wall or duplicate content to
  // withhold.
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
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
          {/* `px-6` rather than `px-4`, so the mobile nav square shares the same
              inset as the cards (which sit in `px-6` sections). At `px-4` the
              button was 16px from the edge against the cards' 24px, so it never
              quite lined up with the cards it scrolled over.

              The desktop pill is centred, so this does not move it. */}
          <header className="fixed inset-x-0 top-0 z-50 px-6 pt-4">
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
