import Link from "next/link"

import { SectionCard, SectionHeading } from "@/components/section"

export function HomeSection() {
  return (
    <>
      {/* The section is a `min-h-svh` flex column, so this wrapper grows to fill
          whatever space the card does not use and centres the heading inside it.
          The heading therefore sits in the middle of the gap between the top of
          the viewport and the top of the card, rather than being pinned just
          above it — the landing reads as "title, space, card" with even air on
          both sides of the title.

          `flex-1` (not `min-h-svh`): the height must come from the leftover
          space, otherwise the wrapper would claim a second full viewport and
          push the card off screen. */}
      <div className="flex flex-1 items-center justify-center">
        <SectionHeading id="home-heading" level={1}>
          Welcome to Portfolio 4.0!
        </SectionHeading>
      </div>

      <SectionCard className="">
        <div className="space-y-6 p-6 text-center text-base/snug text-foreground/80">
          <p>Somewhat accomplished SWE with a passion for creating innovative solutions.</p>
          <p>Explore my projects, learn about my journey, and feel free to reach out!</p>
          <p>
            I&apos;m most interested in small form-factor products and embedded systems, often
            utilizing 3D printing and IoT technologies to bring ideas to reality.
          </p>
          <p>
            Check out my{" "}
            <Link
              href="#projects"
              className="font-medium text-foreground underline decoration-from-font underline-offset-4 transition-opacity hover:opacity-70"
            >
              projects
            </Link>{" "}
            for some pretty pictures!
          </p>
        </div>
      </SectionCard>
    </>
  )
}