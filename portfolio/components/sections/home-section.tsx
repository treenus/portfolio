import Link from "next/link"

import { SectionCard, SectionHeading } from "@/components/section"

export function HomeSection() {
  return (
    <>
      <SectionHeading id="home-heading" level={1}>
        Welcome to Portfolio 2.0!
      </SectionHeading>

      <SectionCard>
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