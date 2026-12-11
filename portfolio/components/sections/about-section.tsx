import { NewsCard, type NewsItem } from "@/components/news-card"
import { SectionCard, SectionHeading } from "@/components/section"

/**
 * Posts shown in the "In the News" accordion. Each row renders media only
 * (`compact=1`) plus a link back to the original post.
 *
 * `embed` accepts any of:
 *   - the whole `<iframe …>` snippet from LinkedIn's "Embed this post" dialog
 *   - the embed URL on its own (any of `compact`, `collapsed`, `theme`)
 *   - a share URL containing `urn:li:ugcPost:<id>`, `urn:li:share:<id>`, or
 *     `-activity-<id>-`
 *
 * Every LinkedIn post below is portrait, which is why they read like phone
 * screens. `aspect`/`maxHeight` control the media box so it stays a contained
 * panel instead of a full-bleed column on desktop. Use `9 / 16` for vertical
 * video and `4 / 5` for photos; leave them out to take the defaults.
 *
 * All rows start collapsed — the list only grows over time, and an open row by
 * default would push the rest of the section down the page.
 */
const NEWS: readonly NewsItem[] = [
  {
    embed: "https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7533893197668794368",
    title: "Ownership at Modal Motors (video)",
    aspect: 9 / 16,
  },
  {
    embed: "https://www.linkedin.com/embed/feed/update/urn:li:share:7505277641306894337",
    title: "Engineering & robotics internship feature (photo)",
    // Measured: LinkedIn renders this one at 1000x625, i.e. 16:10 landscape.
    aspect: 16 / 10,
  },
  {
    embed: "https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7494030944773926912",
    title: "FANUC SR3iA pick & place milestone (video)",
    aspect: 9 / 16,
  },
]

export function AboutSection() {
  return (
    <>
      <SectionHeading id="about-heading">About</SectionHeading>

      <SectionCard>
        <div className="flex w-full flex-col gap-6 p-6 text-center text-base/snug text-foreground/80">
          {/* The headshot is a wide landscape crop, so it sits above the copy rather
              than competing for a column. `h-auto` keeps its ratio.

              Padding model: GlassSurface's `.glass-surface__content` contributes 8px,
              plus this wrapper's `p-6` (24px) = 32px total inset. Every card uses
              `p-6` so they all follow the same rule. The image keeps a 16px radius:
              since the inset (32px) exceeds the card radius (24px), the two corners are
              no longer concentric, so a softer inner radius reads better than clamping to 0. */}
          <figure className="flex flex-col items-center gap-2">
            <img
              src="/assets/headshotBA.jpg"
              alt="Profile photo of Burak Arslan"
              className="h-auto w-full rounded-[16px] object-cover"
            />
            <figcaption className="text-xs text-foreground/60">Photo of Me</figcaption>
          </figure>

          <div className="space-y-6 pb-4 text-center">
            <p>
              I&apos;m a software engineer with a few internships under my belt, and have
              experience with mobile development (e.g. Kotlin, Swift, React) as well as embedded
              systems like STM&apos;s cubeIDE and cubeMX. I&apos;ve also worked on ESP32-based
              projects focused on IoT applications, configured network cameras for livestreaming,
              and completed prototypes with functional if not aesthetically pleasing enclosures
              ready for production environments.
            </p>
            <p>
              I&apos;m most intrigued by the interaction between humans and my products; and I
              thrive in a project with a physical element that I can iteratively improve.
            </p>
            <p>In my free time, I enjoy tinkering with IoT devices and 3D printing furniture!</p>
            <p>
              My journey was first at Veolectra, where I evaluated various client prototypes,
              identifying pain points. After that, I joined Modal Motors, where I began my
              CreatBot conversion work. Then I moved on to another role in Modal Motors, working
              on the FANUC Educational Deployment in order to facilitate teach pendant-&gt;EOAT
              communication.
            </p>
          </div>
        </div>
      </SectionCard>

      {NEWS.length > 0 && (
        // Equal 48px above and below the heading, so "In the News" sits centred
        // between the two cards it belongs to rather than hugging the lower one.
        <div className="mt-12">
          <h2
            id="news-heading"
            className="text-center font-heading text-2xl leading-tight font-bold tracking-tight sm:text-3xl"
          >
            In the News
          </h2>

          <div className="mt-12">
            <NewsCard items={NEWS} />
          </div>
        </div>
      )}
    </>
  )
}