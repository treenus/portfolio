import GlassSurface from "@/components/GlassSurface"

/**
 * A single screen-sized block within the scrolling page.
 *
 * `min-h-svh` (not `h-svh`) is deliberate: Projects holds four project cards and
 * runs roughly four viewports tall. Forcing an exact viewport height would clip
 * it, and paginating the galleries would be worse than the status quo. So each
 * section is *at least* one screen; longer sections simply run longer.
 *
 * `scroll-mt-28` clears the fixed header (72px tall at `top-4`, so ~88px of
 * occupied space). Without it, jumping to `#about` lands the section heading
 * underneath the nav pill.
 */
export function Section({
  id,
  labelledBy,
  children,
}: {
  id: string
  labelledBy: string
  children: React.ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className="flex min-h-svh scroll-mt-28 flex-col justify-center px-6 py-24"
    >
      {children}
    </section>
  )
}

/**
 * Shared heading treatment. Home renders the page's single `<h1>`; every other
 * section takes an `<h2>` so the document outline stays a single tree rather
 * than four competing top-level headings.
 */
export function SectionHeading({
  id,
  level = 2,
  children,
}: {
  id: string
  level?: 1 | 2
  children: React.ReactNode
}) {
  const Tag = level === 1 ? "h1" : "h2"

  return (
    <Tag
      id={id}
      className="text-center font-heading text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl"
    >
      {children}
    </Tag>
  )
}

/**
 * Standard frosted content card. `refraction={false}` keeps the dot field from
 * competing with body copy for legibility.
 */
export function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <GlassSurface
      width="100%"
      height="auto"
      borderRadius={24}
      refraction={false}
      backgroundOpacity={0.9}
      saturation={1.2}
      className="mt-8"
    >
      {children}
    </GlassSurface>
  )
}