import { SectionCard, SectionHeading } from "@/components/section"

export function ContactSection() {
  return (
    <>
      {/* Both gaps are the same viewport-proportional value, and that single fact
          satisfies both constraints at once.

          At bottom-out the browser shows the last screenful, so anything at
          distance `D` from the end of the document appears at `viewportHeight - D`.
          Writing `D` for the distance from the heading's top to the document end,
          and `K` for everything the heading does not control (its own height +
          card + trailing spacer + footer), the news card sits at:

              newsBottom = v - (2 * pb + K)

          So `pt = pb` does two things simultaneously:

            1. **Centres the heading between the two glass surfaces.** The gap
               above it (news card → heading) is `D - K - headingH`, and the gap
               below (heading → card) is exactly `pb`. They are equal precisely
               when `pt = pb`.
            2. **Puts the news card flush under the nav.** With `pb = v/2 - C`,
               `newsBottom` resolves to `v - (v - 2C + K) = 2C - K`, a constant
               independent of viewport height. Choosing `C` so that constant equals
               the nav's bottom edge means the card lands flush at every size, not
               just the one height it was tuned at.

          `C` therefore absorbs `(K + navHeight) / 2`, which differs per breakpoint
          because the card, spacer, footer and nav all change size at `sm`:

              291 / 275  mobile    (K = 474, nav 76)
              236 / 220  desktop   (K = 368, nav 72)

          The top constant is 16px larger than the bottom one. That 16 is not a
          fudge: it is the two 8px `glass-surface__content` insets, one on the news
          card and one on the contact card, which sit between the measured edges
          and the boxes `K` was computed from. Folding it in is what makes the two
          gaps equal *and* lands the news card flush under the nav at the same
          time — measured, the card ends 1px below the nav's bottom edge.

          `max(2rem, …)` floors each value so a very short window cannot produce
          negative padding. `svh` rather than `vh` so a mobile browser's collapsing
          toolbar cannot shift the target mid-scroll. */}
      <div className="flex items-center justify-center pt-[max(2rem,calc(50svh_-_291px))] pb-[max(2rem,calc(50svh_-_275px))] sm:pt-[max(2rem,calc(50svh_-_236px))] sm:pb-[max(2rem,calc(50svh_-_220px))]">
        <SectionHeading id="contact-heading">Contact Me</SectionHeading>
      </div>

      <SectionCard className="">
        <div className="space-y-6 p-6 text-center text-base/snug text-foreground/80">
          <p>Feel free to reach out to me through linkedin or email!</p>
          <p>
            Email:{" "}
            <a
              href="mailto:barslan008@gmail.com"
              className="font-medium text-foreground underline decoration-from-font underline-offset-4 transition-opacity hover:opacity-70"
            >
              barslan008@gmail.com
            </a>
          </p>
          <p>
            <a
              href="https://www.linkedin.com/in/burakarslan1/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline decoration-from-font underline-offset-4 transition-opacity hover:opacity-70"
            >
              Connect with me on LinkedIn!
            </a>
          </p>
        </div>
      </SectionCard>

      {/* Trailing space, and the one place where the two breakpoints genuinely
          need different values.

          Two constraints pull in opposite directions:

            - The bottom-out position pushes the heading UP as trailing space
              grows, so short desktop windows need it SMALL.
            - `#contact` needs the document long enough to scroll the heading up
              to the nav's anchor offset, which needs it LARGER.

          Desktop resolves in favour of the first: 64px, so the heading clears the
          nav down to a ~600px viewport.
          Mobile resolves in favour of the second: 160px, because at 844px tall
          the page would otherwise be too short to reach `#contact` at all.

          At very tall desktop viewports the anchor target is still out of reach
          (the page simply is not that long), but that is harmless — the whole
          contact section is already on screen by then, so the link scrolls to the
          bottom with the heading comfortably placed.

      {/* Trailing space, now sized to clear the previous section entirely.

          Adding height here translates the whole contact block upward at
          bottom-out without disturbing the centring above it: both gaps are
          unchanged, so the heading stays exactly midway between the two glass
          surfaces, and the "In the News" card simply scrolls further out of view.

          Both breakpoints add 72px over the values that centred the heading
          (160 → 232 mobile, 64 → 136 desktop), which is enough to push the news
          card's bottom edge past the top of the viewport — so by the time the
          page is bottomed out, Contact opens against the nav with nothing
          bleeding down from the section before it.

          `aria-hidden` and empty — pure spacing, nothing for a screen reader. */}
      <div aria-hidden="true" className="h-[232px] sm:h-[136px]" />
    </>
  )
}