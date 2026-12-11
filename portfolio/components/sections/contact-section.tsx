import { SectionCard, SectionHeading } from "@/components/section"

export function ContactSection() {
  return (
    <>
      {/* Fixed margins rather than `flex-1` centring.

          Home's heading gap is an emergent value: it centres itself in whatever
          space the welcome card leaves over, which on desktop works out to 288px.
          Copying that *mechanism* to Contact does not copy the *result* — Contact's
          card is shorter (178px vs 246px), so `flex-1` finds more leftover space
          and the gap grows to 322px. Same rule, visibly different spacing.

          So the gap is pinned explicitly to Home's measured value instead. `pt-72`
          /`pb-72` are 288px, matching Home on desktop; `pt-40`/`pb-40` are 160px,
          close to Home's 164px on mobile. Any space the shorter card leaves over
          is allowed to fall below the card, at the end of the page, rather than
          being folded back into the gap. */}
      <div className="flex items-center justify-center pt-40 pb-40 sm:pt-72 sm:pb-72">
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

      {/* Trailing space mirroring the gap above the heading, so the section is
          symmetric and the page can bottom out with the same breathing room
          beneath the card as above the title.

          This also keeps `#contact` reachable: without it the document ends too
          early for the heading to scroll up to the nav's anchor offset, and the
          Contact nav item would under-scroll by ~98px on a phone.

          `aria-hidden` and empty — pure spacing, nothing for a screen reader. */}
      <div aria-hidden="true" className="h-40 sm:h-72" />
    </>
  )
}