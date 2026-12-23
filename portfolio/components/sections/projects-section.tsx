import AccordionGallery from "@/components/AccordionGallery"
import { SectionCard, SectionHeading } from "@/components/section"

type Media = {
  image: string
  label: string
  /** Optional: 'video' is inferred from the file extension when omitted. */
  type?: "image" | "video" | "iframe"
  poster?: string
}

type Project = {
  title: string
  company: string
  year: string
  yearISO: string
  description: string
  photosLabel: string
  /**
   * Optional live demo URL. When present, a pill link renders under the
   * gallery, matching the "In the News" link style.
   */
  liveUrl?: string
  /**
   * Order here is the order shown in the accordion, left to right.
   * The first entry is the one expanded on load (see `defaultIndex` below).
   */
  photos: Media[]
}

const PROJECTS: Project[] = [
  {
    title: "Click2Chaos",
    company: "BA Labs",
    year: "2026",
    yearISO: "2026",
    description:
      "We had a class project that was meant to utilize Fetch to get data from an API; not super complicated right? Well I just couldn't resist the urge to make something silly. I made a single-page web app that makes five api calls (from a pool) per user interaction and picks random locations to spawn the results. To account for non-dedicated graphics, the objects on screen are culled as the count approaches 30 in FIFO order. It was a great way to learn about Fetch, and I had lots of fun making it.",
    photosLabel: "Some screenshots:",
    liveUrl: "https://click2chaos.netlify.app",
    photos: [
      { image: "/assets/IMG_3172.jpg", label: "On Page Load" },
      { image: "/assets/IMG_3173.jpg", label: "First Interaction" },
      { image: "/assets/IMG_3174.jpg", label: "Chaos" },
    ],
  },
  {
    title: "Check-in App",
    company: "Modal Motors",
    year: "2026",
    yearISO: "2026",
    description:
      "When I started at Modal, we had a paper sheet that had to be replaced daily, and our Chief of Staff Jen mentioned that it'd be nice to have a check-in tablet... so I did the logical thing and scoped it out. I met with the team to understand what we wanted to get from this, what kind of budget there was for the device, and that helped me form a pretty solid idea of what it'd look like. I designed the app in Android Studio, implemented it in Kotlin, emulated to see the font sizes and refine the design, and flashed the tablet! The app is now in use at Modal Motors, and it has been a great success. It's streamlined the check-in process, reduced the amount of paper waste, and improved the overall experience for our visitors.",
    photosLabel: "Before/After",
    photos: [
      { image: "/assets/IMG_2592.jpg", label: "Check-in Paper Sheet" },
      { image: "/assets/movement/IMG_2653.jpg", label: "Proof of Concept" },
      { image: "/assets/IMG_3213.jpg", label: "Font-Finding" },
      { image: "/assets/IMG_2689.jpg", label: "Check-in App Homepage" },
    ],
  },
  {
    title: "D600 Pro -> Duet6XD + 2x 1LC Conversion",
    company: "Modal Motors",
    year: "2025-26",
    yearISO: "2025-26",
    description:
      "This project involved converting a sometimes-functional D600 Pro 3D printer into a fully functional machine with a Duet6XD controller. The goal was to improve the printer's performance and reliability. Allowing for more complex, precise, and long-running prints since this printer encapsulates 600mm^3 of build volume. I designed and implemented a new hotend thermal solution, wiring harness, and mounting solution to bring it all together. While it isn't buttoned up nicely; it functions (better than before) and is a testament to the power of open-source hardware and software.",
    photosLabel: "Development Scrapbook:",
    photos: [
      { image: "/assets/movement/bot-photos/IMG_1880_2.jpg", label: "Factory Mainboard" },
      { image: "/assets/IMG_2567.jpg", label: "New Mainboard" },
      { image: "/assets/movement/bot-photos/IMG_2350.jpg", label: "New Toolhead Wiring" },
      { image: "/assets/movement/bot-photos/IMG_1988.jpg", label: "First Boot!" },
      { image: "/assets/movement/bot-photos/IMG_2365.jpg", label: "Initial Fan Duct Design" },
      { image: "/assets/movement/bot-photos/IMG_2378.jpg", label: "Section of Duct ~10" },
      { image: "/assets/movement/bot-photos/IMG_2464.jpg", label: "Near-Final Model" },
      { image: "/assets/IMG_2491.jpg", label: "Fan Duct Iterations" },
      { image: "/assets/IMG_2597.jpg", label: "Leveling with software (Revolutionary)" },
      { image: "/assets/IMG_2673.jpg", label: "Printing" },
      { image: "/assets/IMG_2670.jpg", label: "Better view of buildplate" },
      { image: "/assets/IMG_2690.jpg", label: "First Successful Print" },
      { image: "/assets/IMG_2671.mp4", label: "Printing in Motion", type: "video" },
    ],
  },
  {
    title: "FANUC SR3iA Custom EOAT Controller",
    company: "Modal Motors",
    year: "2026",
    yearISO: "2026",
    description:
      "I was enlisted to assist in the development of a 'bridge controller' to enable our robot to perform pick-and-place tasks. I implemented a STM32-based controller to interface with the robot and the EOAT's motor, enabling much faster cycling and precise control than the previous solution. The STM32 essentially owns a faster clock than the robot's controller, allowing it to handle the EOAT's motor control and feedback at much higher speeds. The robot's controller is then able to send high-level commands to the STM32 (go/stop), which handles the low-level motor control and feedback. This allows for much faster cycling and precise control of the EOAT's motor, enabling our robot to perform pick-and-place tasks with ease.",
    photosLabel: "Miscellaneous photos of the controller and its components",
    photos: [
      { image: "/assets/movement/st-photos/IMG_2552.jpg", label: "STM dev board" },
      { image: "/assets/movement/st-photos/IMG_2611.jpg", label: "Stepper Driver" },
      { image: "/assets/movement/st-photos/IMG_2612.jpg", label: "Diagram of STM32 interaction" },
      { image: "/assets/movement/st-photos/IMG_2625.jpg", label: "Alpha EOAT" },
    ],
  },
]

export function ProjectsSection() {
  return (
    <>
      <SectionHeading id="projects-heading">Projects</SectionHeading>

      {/* The wrapper supplies the 32px gap below the heading; the cards
          themselves carry no top margin, so `gap-8` alone spaces them. Letting
          SectionCard keep its default `mt-8` would stack on top of this and
          double the heading gap to 64px — the one interval on the page that
          would not match the rest. */}
      <div className="mt-8 flex flex-col gap-8">
        {PROJECTS.map((project) => (
          <SectionCard key={project.title} className="">
            <article className="w-full p-6 text-center text-base/snug text-foreground/80">
              <header className="space-y-1">
                <h3 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                  {project.title}
                </h3>
                <p className="text-sm text-foreground/70">At: {project.company}</p>
                {/* `/60`, not `/50`: at 12px this is small text needing 4.5:1,
                    and 50% ink over the pale eggshell backdrop measures 3.61:1
                    in light mode (dark mode was already 5.11:1). The darker
                    dots behind the cards are what tipped it under. */}
                <p className="text-xs text-foreground/60">
                  Year: <time dateTime={project.yearISO}>{project.year}</time>
                </p>
              </header>

              <p className="mt-4">{project.description}</p>

              <div className="mt-6">
                <p className="mb-3 text-xs tracking-wide text-foreground/60 uppercase">
                  {project.photosLabel}
                </p>

                {/* `defaultIndex={0}`: the gallery's stock default is 2, which lands
                    mid-set and implies a random "hero" photo. */}
                <AccordionGallery
                  items={project.photos}
                  defaultIndex={0}
                  height={420}
                  radius={16}
                  gap={8}
                  expandRatio={0.55}
                  duration={0.5}
                  showLabels
                  grayscale
                  accentColor="var(--color-accent, #930b24)"
                />
              </div>

              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  // Same pill treatment as the "In the News" links, so every
                  // section reads as one design language.
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-foreground/70 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  Check me out
                  <span aria-hidden="true">&rarr;</span>
                </a>
              )}
            </article>
          </SectionCard>
        ))}
      </div>
    </>
  )
}