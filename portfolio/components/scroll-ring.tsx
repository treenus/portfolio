"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"

/** Ring is inset this far so the stroke is not clipped by the host box. */
const INSET = 1

/**
 * Stroke widths, measured so the head can be sized against them rather than
 * against a magic number.
 *
 * `HEAD_W` is derived from `CORE_W`, and that relationship is the point. The
 * head used to be a fixed 22px regardless of the ring it sat on. That happened
 * to equal the wide trail stroke on the desktop pill, but the mobile hamburger
 * asks for `layers={1}` — which hides the trail and draws only the 2.2px core.
 * The head was therefore ten times the width of the line it was travelling
 * along, which is what read as a laser pointer rather than the lit end of a
 * ribbon.
 */
const CORE_W = 2.2
const TRAIL_W = 22
const SOFT_W = 11
const MID_W = 4.5

/**
 * Head radius. The head's *diameter* equals the core stroke width, so the light
 * is exactly as wide as the crisp line it terminates.
 *
 * The bug this replaces: the head was a fixed 22px regardless of the ring. That
 * coincidentally equalled the desktop trail stroke — but that stroke is a faint
 * bloom (`--ring-4` at 26% alpha), while the head's own circles are solid, so it
 * still read as a dot sitting on the ribbon. On mobile it was worse: `layers={1}`
 * hides the trail entirely, leaving only the 2.2px core, so the head was ten
 * times the width of its own line. That is the laser-pointer look.
 *
 * The 22px / 11px strokes are bloom, not line: they are what makes the edge glow.
 * The thing the eye reads as "the trail" is the core, so the head is matched to
 * that and inherits its proportions at every layer count.
 */
const HEAD_W = CORE_W / 2

/**
 * How much of the traced edge stays lit behind the head, as a fraction of the
 * full perimeter — the length of the smear, not a progress readout that grows
 * from zero.
 *
 * `1.3` wraps slightly past one full lap, so the ring is completely lit by the
 * time the page bottom is reached. It is long enough that a small control still
 * reads as a ring rather than a stray segment, and on the wide desktop pill the
 * overlap simply means the head catches up to its own tail.
 */
const TRAIL = 1.3

/**
 * Fired when content that changes the document height has settled (currently
 * the Projects collapse/expand). The ring recalculates its progress and eases
 * to the new value instead of snapping on the next scroll event.
 */
export const SCROLL_RING_RECALCULATE_EVENT = "portfolio:scroll-ring-recalculate"
const RECALCULATE_DURATION = 200
// How long after the last scroll event before a paused height adjustment resumes.
const SCROLL_IDLE_MS = 140

/**
 * A light source attached to the edge of the nav pill, tracing it as the page
 * scrolls.
 *
 * ## The clock mapping falls out of the shape
 *
 * Requested behaviour: 0% at bottom-centre, 25% at left (0900), 50% at top
 * (1200), 75% at right (1500), 100% back at bottom-centre. For a pill of width
 * `W` and height `H` the perimeter is `2(W − H) + πH`, so a quarter of it is
 * `(W − H)/2 + πH/4` — exactly the distance from bottom-centre leftward along
 * the bottom edge plus a quarter-turn of the end cap. The clock positions are a
 * property of walking a pill outline, not something to special-case. Granularity
 * is continuous because the progress is a float.
 *
 * ## Why three stacked dashes
 *
 * The visible light is a *trail*: the head is the hot centre and the stroke
 * behind it falls off. That is three paths sharing one offset, at decreasing
 * width and increasing brightness:
 *
 *   trail — 6px, the full `TRAIL` length, low opacity
 *   mid   — 3px, ~55% of that length
 *   core  — 1.4px, ~22% of that length, full opacity
 *
 * A gradient *along* a path would need per-frame recomputation; three dashes cost
 * three attribute writes and no geometry repaints.
 *
 * ## Why the DOM is written directly
 *
 * A scroll handler that called `setState` would re-render `SiteNav` — and every
 * `GlassSurface` inside it — on every frame. Instead the progress is written
 * straight to a few SVG attributes from a rAF-throttled listener, so React never
 * re-renders while scrolling.
 *
 * ## Why no blur filter
 *
 * A `filter: blur()` would be re-rasterised every time the dash offset changed,
 * i.e. every frame. Stacked strokes fake the same falloff for free.
 */
export function ScrollRing({
  /**
   * Corner radius in px. Defaults to half the height, i.e. a pill. Pass the
   * square's own radius (or 0) when tracing a non-pill shape.
   */
  cornerRadius,
  /**
   * How many brightness steps to draw, 1–4. A small control (the mobile
   * hamburger) has too little perimeter for four distinct shades to read, so it
   * asks for fewer rather than trying to show the full bloom in 6px of edge.
   */
  layers = 4,
  /**
   * Trail length as a fraction of the perimeter. Defaults to the comet length;
   * pass `1.3` for a ring that closes completely at the bottom of the page.
   */
  trail = TRAIL,
}: {
  cornerRadius?: number
  layers?: 1 | 2 | 3 | 4
  trail?: number
} = {}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const trailRef = useRef<SVGPathElement>(null)
  const softRef = useRef<SVGPathElement>(null)
  const midRef = useRef<SVGPathElement>(null)
  const coreRef = useRef<SVGPathElement>(null)
  const headRef = useRef<SVGGElement>(null)

  const [box, setBox] = useState({ w: 0, h: 0 })
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const haloId = `ring-halo-${uid}`

  // Measure the host box. This only changes on resize, so it is safe to keep in
  // state — it does not fire during scrolling.
  useEffect(() => {
    const el = svgRef.current
    if (!el) return

    const measure = () => {
      const r = el.getBoundingClientRect()
      setBox((prev) =>
        prev.w === Math.round(r.width) && prev.h === Math.round(r.height)
          ? prev
          : { w: Math.round(r.width), h: Math.round(r.height) }
      )
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /**
   * Pill outline, starting at bottom-centre and running clockwise (left along
   * the bottom, up the left cap, right along the top, down the right cap, back
   * to bottom-centre).
   *
   * Sweep flag 1 is clockwise in SVG's y-down coordinate system, which is what
   * carries the arc up the *left* end rather than the right.
   */
  const d = useMemo(() => {
    const { w, h } = box
    if (w <= 0 || h <= 0) return ""

    const W = w - INSET * 2
    const H = h - INSET * 2
    // Clamp so a large radius on a short box cannot produce overlapping arcs.
    const r = Math.min(cornerRadius ?? H / 2, W / 2, H / 2)
    const cx = W / 2

    return [
      // Clockwise from bottom-centre: left along the bottom edge, up the left
      // side, right across the top, down the right side, back to bottom-centre.
      //
      // With r = H/2 the corner arcs become the pill's semicircular caps, so this
      // single path serves both shapes. When r === 0 the two `A` segments that
      // span the full height degrade to a straight line, which SVG renders
      // harmlessly — no special case needed.
      `M ${cx} ${H}`,
      `L ${r} ${H}`,
      r > 0 ? `A ${r} ${r} 0 0 1 0 ${H - r}` : "",
      `L 0 ${r}`,
      r > 0 ? `A ${r} ${r} 0 0 1 ${r} 0` : "",
      `L ${W - r} 0`,
      r > 0 ? `A ${r} ${r} 0 0 1 ${W} ${r}` : "",
      `L ${W} ${H - r}`,
      r > 0 ? `A ${r} ${r} 0 0 1 ${W - r} ${H}` : "",
      `L ${cx} ${H}`,
    ]
      .filter(Boolean)
      .join(" ")
  }, [box, cornerRadius])

  useEffect(() => {
    const trailEl = trailRef.current
    const softEl = softRef.current
    const midEl = midRef.current
    const coreEl = coreRef.current
    const head = headRef.current
    if (!trailEl || !softEl || !midEl || !coreEl || !head || !d) return

    const len = coreEl.getTotalLength()
    if (!len) return

    // Each layer draws one dash of its own length, then the dash offset slides
    // that segment along the path. The gap after it is a full perimeter so the
    // segment never repeats.
    //
    // The core is deliberately short relative to the trail on the multi-layer
    // ring — it is the hot centre, not the whole smear. A single-layer ring has
    // no outer layers to carry the length, so its core takes the full trail, or
    // the ring could never close.
    const trailLen = len * trail
    const coreFactor = layers <= 1 ? 1 : 0.22
    trailEl.style.strokeDasharray = `${trailLen} ${len}`
    softEl.style.strokeDasharray = `${trailLen * 0.78} ${len}`
    midEl.style.strokeDasharray = `${trailLen * 0.55} ${len}`
    coreEl.style.strokeDasharray = `${trailLen * coreFactor} ${len}`

    let raf = 0
    let transitionRaf = 0
    let scrollIdleTimer = 0
    let last = -1
    let displayMax = 0
    let adjustment: {
      fromMax: number
      toMax: number
      remaining: number
      startedAt: number | null
    } | null = null

    const getScrollMax = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

    const progressFor = (max: number) => {
      const scrollY = window.scrollY
      return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0
    }

    const paint = (p: number) => {
      // A dash of length `dashLen` occupies path positions
      //   [-offset, dashLen - offset]
      // so aligning its *leading* end with the head means
      //   dashLen - offset = headLen  =>  offset = dashLen - headLen
      //
      // Each layer has its own dash length, so each needs its own offset — a
      // shared offset would only align the darkest layer and leave the shorter
      // ones stranded back at the path start.
      const headLen = len * p
      trailEl.style.strokeDashoffset = `${trailLen - headLen}`
      softEl.style.strokeDashoffset = `${trailLen * 0.78 - headLen}`
      midEl.style.strokeDashoffset = `${trailLen * 0.55 - headLen}`
      coreEl.style.strokeDashoffset = `${trailLen * coreFactor - headLen}`

      const pt = coreEl.getPointAtLength(headLen)
      head.style.transform = `translate(${pt.x}px, ${pt.y}px)`
    }

    // Progress is always `scrollY / max`. A document-height change eases `max`
    // from the pre-change value to the new one, so normal scrolling during the
    // ease still responds against the in-flight denominator rather than jumping.
    const renderAtMax = (max: number) => {
      displayMax = max
      const p = progressFor(max)
      // Skip sub-pixel churn; the difference is invisible but the DOM write is not.
      if (Math.abs(p - last) < 0.0002) return
      last = p
      paint(p)
    }

    const stopAdjustmentFrame = () => {
      if (transitionRaf) {
        cancelAnimationFrame(transitionRaf)
        transitionRaf = 0
      }
    }

    const stepAdjustment = (now: number) => {
      transitionRaf = 0
      if (!adjustment || adjustment.startedAt === null) return

      const duration = Math.max(1, adjustment.remaining)
      const t = Math.min(1, (now - adjustment.startedAt) / duration)
      const eased =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      const max =
        adjustment.fromMax + (adjustment.toMax - adjustment.fromMax) * eased
      renderAtMax(max)

      if (t < 1) {
        transitionRaf = requestAnimationFrame(stepAdjustment)
      } else {
        displayMax = adjustment.toMax
        adjustment = null
        renderAtMax(displayMax)
      }
    }

    const startAdjustmentFrame = () => {
      if (!adjustment || adjustment.startedAt !== null) return
      adjustment.toMax = getScrollMax()
      adjustment.fromMax = displayMax
      adjustment.startedAt = performance.now()
      transitionRaf = requestAnimationFrame(stepAdjustment)
    }

    const pauseAdjustment = () => {
      if (!adjustment || adjustment.startedAt === null) return
      stopAdjustmentFrame()
      const elapsed = performance.now() - adjustment.startedAt
      adjustment.remaining = Math.max(0, adjustment.remaining - elapsed)
      adjustment.fromMax = displayMax
      adjustment.startedAt = null
    }

    const clearScrollIdle = () => {
      if (scrollIdleTimer) {
        window.clearTimeout(scrollIdleTimer)
        scrollIdleTimer = 0
      }
    }

    const apply = () => {
      raf = 0
      if (adjustment) {
        renderAtMax(displayMax)
        return
      }
      renderAtMax(getScrollMax())
    }

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply)
    }

    const onScroll = () => {
      if (!adjustment) {
        schedule()
        return
      }

      // Pause the height adjustment while the user is scrolling, and keep the
      // ring tracking their scroll against the frozen denominator. Resume once
      // scrolling goes quiet.
      pauseAdjustment()
      clearScrollIdle()
      scrollIdleTimer = window.setTimeout(() => {
        scrollIdleTimer = 0
        if (adjustment) startAdjustmentFrame()
      }, SCROLL_IDLE_MS)
      schedule()
    }

    const onResize = () => {
      clearScrollIdle()
      stopAdjustmentFrame()
      adjustment = null
      schedule()
    }

    // Document height changed while scrollY did not (e.g. Projects closing).
    // Ease the scroll denominator to its new value instead of snapping.
    const recalculate = () => {
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
      clearScrollIdle()
      stopAdjustmentFrame()

      const nextMax = getScrollMax()
      if (last < 0) {
        renderAtMax(nextMax)
        return
      }

      adjustment = {
        fromMax: displayMax,
        toMax: nextMax,
        remaining: RECALCULATE_DURATION,
        startedAt: null,
      }
      if (Math.abs(nextMax - displayMax) < 1) {
        adjustment = null
        renderAtMax(nextMax)
        return
      }
      startAdjustmentFrame()
    }

    renderAtMax(getScrollMax())
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    window.addEventListener(SCROLL_RING_RECALCULATE_EVENT, recalculate)

    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
      window.removeEventListener(SCROLL_RING_RECALCULATE_EVENT, recalculate)
      clearScrollIdle()
      if (raf) cancelAnimationFrame(raf)
      stopAdjustmentFrame()
    }
  }, [d, trail, layers])

  // Layers are opt-in: a 1-layer ring is just the hot core plus the head.
  const showSoft = layers >= 4
  const showMid = layers >= 3
  const showTrail = layers >= 2

  return (
    <svg
      ref={svgRef}
      // Decorative: the scroll position is already conveyed by the page itself,
      // and a progressbar whose value changes 60x/second is hostile to AT.
      aria-hidden="true"
      // `overflow-visible` lets the halo bleed past the pill edge, which is what
      // makes it read as light rather than a drawn dot. `z-10` lifts the ring
      // above the glass pill: GlassSurface renders after this in the DOM and
      // carries a `backdrop-filter`, so without an explicit stacking order the
      // ring gets composited *into* the panel and visibly refracts.
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
    >
      <defs>
        {/* Four explicit brightness steps, one per layer. The alpha lives in the
            token (see globals.css) rather than in a per-layer `opacity`, because
            stacking opacity multiplied the faint outer steps away on the light
            background while the same maths still read on the dark field. */}
        <radialGradient id={haloId}>
          <stop offset="0%" stopColor="var(--ring-1)" />
          <stop offset="35%" stopColor="var(--ring-2)" />
          <stop offset="70%" stopColor="var(--ring-3)" />
          <stop offset="100%" stopColor="var(--ring-4)" stopOpacity="0" />
        </radialGradient>

        {/* No gradient on the trail paths: a `linearGradient` is laid out in the
            element's bounding box, so it would fade left-to-right across the
            whole pill instead of along the trail's length. The falloff comes
            from stacking decreasing-width dashes of decreasing brightness,
            which is correct at any scroll position. */}
      </defs>

      <g transform={`translate(${INSET} ${INSET})`}>
        {/* Four stacked strokes. Widths step down as brightness steps up, which
            is what reads as a bloom without a per-frame `blur()`. */}
        <path
          ref={trailRef}
          d={d}
          fill="none"
          stroke="var(--ring-4)"
          strokeWidth={TRAIL_W}
          strokeLinecap="round"
          visibility={showTrail ? undefined : "hidden"}
        />
        <path
          ref={softRef}
          d={d}
          fill="none"
          stroke="var(--ring-3)"
          strokeWidth={SOFT_W}
          strokeLinecap="round"
          visibility={showSoft ? undefined : "hidden"}
        />
        <path
          ref={midRef}
          d={d}
          fill="none"
          stroke="var(--ring-2)"
          strokeWidth={MID_W}
          strokeLinecap="round"
          visibility={showMid ? undefined : "hidden"}
        />
        <path
          ref={coreRef}
          d={d}
          fill="none"
          stroke="var(--ring-1)"
          strokeWidth={CORE_W}
          strokeLinecap="round"
        />

        {/* The travelling head. Moved with a transform, so it stays composited.

            Sized against `CORE_W`. The 22px and 11px strokes are *bloom* — the
            faint glow around the edge, at 26% and 52% alpha — while the thing the
            eye reads as the trail is the crisp core. The head used to be a fixed
            22px, which on the desktop pill coincidentally matched the bloom but
            still read as a solid dot parked on the ribbon; on mobile, where
            `layers={1}` hides the trail entirely and only the 2.2px core draws, it
            was ten times the width of its own line. That is the laser-pointer look.

            The outermost circle is 1.6x the core width, so the head reads as the
            line brightening and swelling slightly at its tip rather than a blob
            with its own diameter. At 22px it was 10x; at 3.5px it is close enough
            to the line that the two read as one object. */}
        <g ref={headRef}>
          <circle r={HEAD_W * 1.6} fill={`url(#${haloId})`} />
          <circle r={HEAD_W} fill="var(--ring-2)" />
          <circle r={HEAD_W * 0.5} fill="var(--ring-1)" />
        </g>
      </g>
    </svg>
  )
}