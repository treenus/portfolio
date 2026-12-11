import { Section } from "@/components/section"
import { AboutSection } from "@/components/sections/about-section"
import { ContactSection } from "@/components/sections/contact-section"
import { HomeSection } from "@/components/sections/home-section"
import { ProjectsSection } from "@/components/sections/projects-section"

/**
 * The whole site as one scrolling page.
 *
 * Section ids double as the nav's anchor targets. `#home` is the top of the
 * document, so the Home nav item scrolls to it rather than back to `#`.
 *
 * Order puts Projects immediately after the welcome card — the work is the point
 * of the site — with About and Contact grouped at the end as the closing pair.
 * The nav lists them in document order so the scroll-spy indicator and the
 * reading order agree.
 *
 * Max width is applied per section rather than on a shared wrapper because
 * Projects is wider (`max-w-4xl`) than Home and Contact (`max-w-3xl`).
 */
export default function Page() {
  return (
    <main>
      <Section id="home" labelledBy="home-heading" variant="hero">
        {/* `flex flex-1 flex-col` so this width wrapper participates in the hero's
            column layout. Without it the wrapper is a plain block, the heading's
            `flex-1` has no flex parent to grow inside, and the heading collapses
            to the top of the viewport instead of centring in the space above the
            card. */}
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
          <HomeSection />
        </div>
      </Section>

      <Section id="projects" labelledBy="projects-heading">
        <div className="mx-auto w-full max-w-4xl">
          <ProjectsSection />
        </div>
      </Section>

      <Section id="about" labelledBy="about-heading">
        <div className="mx-auto w-full max-w-4xl">
          <AboutSection />
        </div>
      </Section>

      <Section id="contact" labelledBy="contact-heading" variant="own">
        <div className="mx-auto w-full max-w-3xl">
          <ContactSection />
        </div>
      </Section>
    </main>
  )
}