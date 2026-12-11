import GlassSurface from "@/components/GlassSurface"

/**
 * A single block within the scrolling page.
 *
 * Three variants, because the page has three different jobs:
 *
 *   - `hero` (Home) fills the first viewport. It is a flex column so the heading
 *     can occupy all the space above the card while the card sits at the bottom
 *     edge — the heading then centres itself in that space (see `home-section`).
 *   - `flow` (Projects, About) is the ordinary case: even padding top and bottom.
 *   - `own` (Contact) adds no vertical padding at all: its content pins the
 *     spacing to explicit margins, so the section must not contribute any of its
 *     own or the two would stack.
 *
 * Spacing rule for the flow sections: the gap from one section's last card to
 * the next section's heading should equal the gap from a heading down to its own
 * cards. That inner gap is the cards' `mt-8` (32px), so each flow section takes
 * `py-4` — 16px bottom + 16px top = the same 32px. Every vertical interval in the
 * middle of the page is then 32px, which is what makes the scroll read as one
 * document instead of separate screens.
 *
 * `scroll-mt-28` clears the fixed header (72px tall at `top-4`, so ~88px of
 * occupied space). Without it, jumping to `#about` lands the section heading
 * underneath the nav pill.
 */
export function Section({
  id,
  labelledBy,
  variant = "flow",
  children,
}: {
  id: string
  labelledBy: string
  variant?: "hero" | "flow" | "own"
  children: React.ReactNode
}) {
  const layout = {
    hero: "flex min-h-svh flex-col px-6 pb-4",
    flow: "px-6 py-4",
    own: "px-6",
  }[variant]

  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`scroll-mt-28 ${layout}`}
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
      // Deliberately a step above the cards' `text-2xl` titles. Previously
      // `text-4xl`, which sat too close to a card title to read as a section
      // header — the jump from 24px to 36px was not enough separation. The
      // extra tracking is negative (tighter) because a display-size line needs
      // it, while the card titles keep their own spacing.
      className="text-center font-heading text-5xl leading-[1.05] font-bold tracking-tighter text-balance sm:text-6xl"
    >
      {children}
    </Tag>
  )
}

/**
 * Standard frosted content card. `refraction={false}` keeps the dot field from
 * competing with body copy for legibility.
 *
 * `className` defaults to `mt-8`, which is the 32px heading-to-card gap the rest
 * of the page's spacing is built from. Home overrides it to `""` because its
 * heading block already fills a full viewport, so the card should begin exactly
 * at the fold rather than 32px past it.
 */
export function SectionCard({ children, className = "mt-8" }: { children: React.ReactNode; className?: string }) {
  return (
    <GlassSurface
      width="100%"
      height="auto"
      borderRadius={24}
      refraction={false}
      backgroundOpacity={0.9}
      saturation={1.2}
      className={className}
    >
      {children}
    </GlassSurface>
  )
}