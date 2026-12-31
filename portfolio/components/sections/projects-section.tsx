"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { flushSync } from "react-dom"
import { gsap } from "gsap"

import AccordionGallery from "@/components/AccordionGallery"
import { SCROLL_RING_RECALCULATE_EVENT } from "@/components/scroll-ring"
import { SectionCard, SectionHeading } from "@/components/section"

import "./projects-section.css"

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
    title: "NOMAD-7 FAQ",
    company: "BA Labs",
    year: "2026",
    yearISO: "2026",
    description:
      "This was another class project; but instead this time using a sharpen.design prompt to create a single-page web app with a framework of our choice. I first went through and generated a prompt for myself, eventually settling on a 'FAQ page for a fictional robotic food delivery company that uses Futurist styling'. I immediately started prototyping with a super sci-fi feel and eventually polished my way to design that I was happy with. And Deploy! All in all, it was a great way to learn what different frameworks have to offer, and it was a breeze thanks to Fomantic's demos.",
    photosLabel: "Some screenshots:",
    liveUrl: "https://jefftherobot.netlify.app",
    photos: [
      { image: "/assets/nomad-home.png", label: "On Page Load" },
      { image: "/assets/nomad-highlight.png", label: "Highlight" },
      { image: "/assets/nomad-expanded.png", label: "Expanded" },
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

/**
 * Collapse / expand choreography.
 *
 * The heading puffs up 15% with a glowing edge and stays puffed while the
 * cards are sucked into its centre one after another (genie-style). Cards
 * further down the page fly faster, and each launches a beat after the one
 * above, so the header appears to eat them in sequence. A card fades out
 * quickly as its centre crosses an invisible horizontal line at the heading's
 * lower edge — keeping its rectangular silhouette all the way down. Once the
 * last card is gone the heading settles back to scale 1 and the glow goes out.
 * The list height collapses underneath the flying cards so the rest of the
 * page rises to fill the gap.
 */
const HEADING_PUFF_SCALE = 1.15
const PUFF_DURATION = 0.25
const SETTLE_DURATION = 0.3
const FLIGHT_DURATION = 0.52
const CARD_LAUNCH_AT = 0.1
const CARD_STAGGER = 0.3
// The list gap closes at half speed so About does not slide up underneath the
// cards while the last ones are still being swallowed.
const SECTION_CLOSE_MULTIPLIER = 2
const GENIE_SCALE_X = 0.11
const GENIE_SCALE_Y = 0.07
const CARD_RADIUS = 24
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

/**
 * Duration shrinks for cards further down the page (higher speed), and each
 * card starts one stagger interval after the previous one so they arrive one
 * by one rather than in a single clump.
 */
function flightTiming(index: number, total: number) {
  const depth = total > 1 ? index / (total - 1) : 0
  const duration = FLIGHT_DURATION * (1 - 0.25 * depth)
  const delay = index * CARD_STAGGER
  return { duration, delay, end: delay + duration }
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  )
}

function notifyScrollRing() {
  window.dispatchEvent(new Event(SCROLL_RING_RECALCULATE_EVENT))
}

// Matches AccordionGallery.css's mobile breakpoint (`max-width: 520px`). Mobile
// uses the gallery's default presets; desktop gets the tuned horizontal ones.
const GALLERY_DESKTOP_QUERY = "(min-width: 521px)"

function subscribeGalleryDesktop(onChange: () => void) {
  const query = window.matchMedia(GALLERY_DESKTOP_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function getGalleryDesktopSnapshot() {
  return window.matchMedia(GALLERY_DESKTOP_QUERY).matches
}

function getGalleryDesktopServerSnapshot() {
  return false
}

function useGalleryDesktop() {
  return useSyncExternalStore(
    subscribeGalleryDesktop,
    getGalleryDesktopSnapshot,
    getGalleryDesktopServerSnapshot
  )
}

export function ProjectsSection() {
  const [collapsed, setCollapsed] = useState(false)
  const [animating, setAnimating] = useState(false)
  const desktopGallery = useGalleryDesktop()
  const headingLabelRef = useRef<HTMLSpanElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const busyRef = useRef(false)

  useEffect(
    () => () => {
      timelineRef.current?.kill()
      timelineRef.current = null
    },
    []
  )

  const collapse = () => {
    const label = headingLabelRef.current
    const list = listRef.current
    const cards = cardRefs.current.filter(
      (el): el is HTMLDivElement => el !== null
    )
    if (!label || !list || !cards.length) {
      setCollapsed(true)
      return
    }

    busyRef.current = true
    setAnimating(true)

    const headingRect = label.getBoundingClientRect()
    const headingCenterX = headingRect.left + headingRect.width / 2
    const headingCenterY = headingRect.top + headingRect.height / 2
    const listRect = list.getBoundingClientRect()
    const listMarginTop = parseFloat(getComputedStyle(list).marginTop) || 0
    const rects = cards.map((card) => card.getBoundingClientRect())

    // Lock the list at its current height before lifting the cards out of
    // flow, so nothing jumps underneath while they fly.
    gsap.set(list, { height: listRect.height, marginTop: listMarginTop })
    cards.forEach((card, index) => {
      const rect = rects[index]
      gsap.set(card, {
        position: "fixed",
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        margin: 0,
        zIndex: 30,
        pointerEvents: "none",
        overflow: "hidden",
        borderRadius: CARD_RADIUS,
        transformOrigin: "50% 0%",
      })
    })

    // The invisible fade line sits at the heading's lower edge, with the ramp
    // starting a little below it and finishing at the heading's centre. A
    // card's top edge ends at the heading centre, so it is fully transparent
    // before arriving while its rectangular silhouette stays intact.
    const fadeEnd = headingCenterY
    const fadeStart = Math.max(
      fadeEnd + 1,
      headingRect.bottom + headingRect.height * 0.35
    )
    const fadeZone = fadeStart - fadeEnd
    const updateCardOpacity = () => {
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect()
        const opacity = Math.min(
          1,
          Math.max(0, (rect.top - fadeEnd) / fadeZone)
        )
        card.style.opacity = opacity.toFixed(3)
      })
    }
    updateCardOpacity()

    const arriveAt =
      CARD_LAUNCH_AT + flightTiming(cards.length - 1, cards.length).end
    const flightSpan = arriveAt - CARD_LAUNCH_AT

    const glow = { value: 0 }
    const applyGlow = () =>
      label.style.setProperty("--projects-glow", glow.value.toFixed(3))

    const tl = gsap.timeline({
      onUpdate: updateCardOpacity,
      onComplete: () => {
        // Commit the hidden state before clearing the flying styles, so the
        // cards never flash back into flow for a frame.
        flushSync(() => {
          setCollapsed(true)
          setAnimating(false)
        })
        gsap.set(cards, { clearProps: "all" })
        gsap.set(list, { clearProps: "all" })
        gsap.set(label, { clearProps: "all" })
        label.style.removeProperty("--projects-glow")
        timelineRef.current = null
        busyRef.current = false
        notifyScrollRing()
      },
    })
    timelineRef.current = tl

    tl.to(
      label,
      { scale: HEADING_PUFF_SCALE, duration: PUFF_DURATION, ease: "power2.out" },
      0
    )
    tl.to(
      glow,
      {
        value: 1,
        duration: PUFF_DURATION,
        ease: "power2.out",
        onUpdate: applyGlow,
      },
      0
    )
    tl.to(
      list,
      {
        height: 0,
        marginTop: 0,
        duration: flightSpan * SECTION_CLOSE_MULTIPLIER,
        ease: "power2.inOut",
      },
      CARD_LAUNCH_AT
    )
    cards.forEach((card, index) => {
      const rect = rects[index]
      const { duration, delay } = flightTiming(index, cards.length)
      const startAt = CARD_LAUNCH_AT + delay
      // Width pinches in early while the height trails behind, so mid-flight
      // the card reads as a narrow ribbon stretching back from the header.
      tl.to(
        card,
        {
          x: headingCenterX - (rect.left + rect.width / 2),
          y: headingCenterY - rect.top,
          scaleY: GENIE_SCALE_Y,
          duration,
          ease: "power2.in",
        },
        startAt
      )
      tl.to(
        card,
        {
          scaleX: GENIE_SCALE_X,
          duration: duration * 0.72,
          ease: "power2.out",
        },
        startAt
      )
    })
    tl.to(
      label,
      { scale: 1, duration: SETTLE_DURATION, ease: "power2.inOut" },
      arriveAt
    )
    tl.to(
      glow,
      {
        value: 0,
        duration: SETTLE_DURATION,
        ease: "power2.inOut",
        onUpdate: applyGlow,
      },
      arriveAt
    )
  }

  const expand = () => {
    const label = headingLabelRef.current
    if (!label) {
      setCollapsed(false)
      return
    }

    busyRef.current = true
    setAnimating(true)

    // Render the list in its natural open layout to measure each card's final
    // slot, then hide it again synchronously before the browser paints.
    flushSync(() => setCollapsed(false))

    const list = listRef.current
    const cards = cardRefs.current.filter(
      (el): el is HTMLDivElement => el !== null
    )
    if (!list || !cards.length) {
      busyRef.current = false
      setAnimating(false)
      return
    }

    const headingRect = label.getBoundingClientRect()
    const headingCenterX = headingRect.left + headingRect.width / 2
    const headingCenterY = headingRect.top + headingRect.height / 2
    const listRect = list.getBoundingClientRect()
    const listMarginTop = parseFloat(getComputedStyle(list).marginTop) || 0
    const rects = cards.map((card) => card.getBoundingClientRect())

    gsap.set(list, { height: 0, marginTop: 0 })
    cards.forEach((card, index) => {
      const rect = rects[index]
      gsap.set(card, {
        position: "fixed",
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        margin: 0,
        zIndex: 30,
        pointerEvents: "none",
        overflow: "hidden",
        borderRadius: CARD_RADIUS,
        transformOrigin: "50% 0%",
        x: headingCenterX - (rect.left + rect.width / 2),
        y: headingCenterY - rect.top,
        scaleX: GENIE_SCALE_X,
        scaleY: GENIE_SCALE_Y,
      })
    })

    // Same fade line as the collapse, read in reverse: cards emerge from the
    // transparent side of the ramp as they pass downward through it.
    const fadeEnd = headingCenterY
    const fadeStart = Math.max(
      fadeEnd + 1,
      headingRect.bottom + headingRect.height * 0.35
    )
    const fadeZone = fadeStart - fadeEnd
    const updateCardOpacity = () => {
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect()
        const opacity = Math.min(
          1,
          Math.max(0, (rect.top - fadeEnd) / fadeZone)
        )
        card.style.opacity = opacity.toFixed(3)
      })
    }
    updateCardOpacity()

    const arriveAt =
      CARD_LAUNCH_AT + flightTiming(cards.length - 1, cards.length).end
    const flightSpan = arriveAt - CARD_LAUNCH_AT

    const glow = { value: 0 }
    const applyGlow = () =>
      label.style.setProperty("--projects-glow", glow.value.toFixed(3))

    const tl = gsap.timeline({
      onUpdate: updateCardOpacity,
      onComplete: () => {
        gsap.set(cards, { clearProps: "all" })
        gsap.set(list, { clearProps: "all" })
        gsap.set(label, { clearProps: "all" })
        label.style.removeProperty("--projects-glow")
        timelineRef.current = null
        busyRef.current = false
        setAnimating(false)
        notifyScrollRing()
      },
    })
    timelineRef.current = tl

    tl.to(
      label,
      { scale: HEADING_PUFF_SCALE, duration: PUFF_DURATION, ease: "power2.out" },
      0
    )
    tl.to(
      glow,
      {
        value: 1,
        duration: PUFF_DURATION,
        ease: "power2.out",
        onUpdate: applyGlow,
      },
      0
    )
    tl.to(
      list,
      {
        height: listRect.height,
        marginTop: listMarginTop,
        duration: flightSpan,
        ease: "power2.inOut",
      },
      CARD_LAUNCH_AT
    )
    cards.forEach((card, index) => {
      const { duration, delay } = flightTiming(index, cards.length)
      const startAt = CARD_LAUNCH_AT + delay
      tl.to(
        card,
        {
          x: 0,
          y: 0,
          scaleY: 1,
          duration,
          ease: "power2.out",
        },
        startAt
      )
      tl.to(
        card,
        {
          scaleX: 1,
          duration,
          ease: "power2.in",
        },
        startAt
      )
    })
    tl.to(
      label,
      { scale: 1, duration: SETTLE_DURATION, ease: "power2.inOut" },
      arriveAt
    )
    tl.to(
      glow,
      {
        value: 0,
        duration: SETTLE_DURATION,
        ease: "power2.inOut",
        onUpdate: applyGlow,
      },
      arriveAt
    )
  }

  const toggle = () => {
    if (busyRef.current) return
    if (prefersReducedMotion()) {
      flushSync(() => setCollapsed((value) => !value))
      notifyScrollRing()
      return
    }
    if (collapsed) expand()
    else collapse()
  }

  return (
    <>
      <SectionHeading id="projects-heading">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-controls="projects-cards"
          aria-disabled={animating || undefined}
          title={collapsed ? "Expand projects" : "Collapse projects"}
          className="relative z-40 inline-block cursor-pointer rounded-lg select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-none"
        >
          <span
            ref={headingLabelRef}
            data-text="Projects"
            className="projects-heading-label"
          >
            Projects
          </span>
        </button>
      </SectionHeading>

      {/* The wrapper supplies the 32px gap below the heading; the cards
          themselves carry no top margin, so `gap-8` alone spaces them. Letting
          SectionCard keep its default `mt-8` would stack on top of this and
          double the heading gap to 64px — the one interval on the page that
          would not match the rest. */}
      <div
        ref={listRef}
        id="projects-cards"
        className={collapsed ? "hidden" : "mt-8 flex flex-col gap-8"}
      >
        {PROJECTS.map((project, index) => (
          <div
            key={project.title}
            ref={(el) => {
              cardRefs.current[index] = el
            }}
            className="projects-card"
          >
            <SectionCard className="">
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
                    height={desktopGallery ? 420 : undefined}
                    radius={16}
                    gap={desktopGallery ? 8 : undefined}
                    expandRatio={desktopGallery ? 0.55 : undefined}
                    duration={desktopGallery ? 0.5 : undefined}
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
          </div>
        ))}
      </div>
    </>
  )
}