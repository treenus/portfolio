"use client"

import { useEffect, useRef, useState } from "react"

import GlassSurface from "@/components/GlassSurface"

/**
 * Duration of the open/close height animation, in ms. Shared between the CSS
 * transition and the timer that keeps the iframe mounted until it finishes, so
 * the two cannot drift apart.
 *
 * It has to be applied via the `duration-*` utility rather than an inline
 * `transitionDuration`, otherwise it outranks `motion-reduce:duration-0` and a
 * reduced-motion visitor would still sit through the full animation.
 */
const EXPAND_MS = 750

/**
 * Parses whatever you paste and returns the two things the card needs: a
 * `compact=1` embed URL (media only — no post text, no like/comment bar) and a
 * permalink back to the original post.
 *
 * Accepted inputs:
 *   1. A full <iframe …> snippet copied from LinkedIn's "Embed this post"
 *      dialog — the `src` is extracted and the wrapper discarded.
 *   2. The embed URL itself, with any of `compact`, `collapsed`, `theme`.
 *   3. Any URL containing `urn:li:ugcPost:<id>` or `urn:li:activity:<id>`.
 *   4. A share URL of the form `…-activity-7533893288571940864-AbCd`.
 *
 * `permalink` is derived from the urn so the card can always link back, even
 * when it was handed only an embed URL.
 *
 * Returns `null` when no id can be found, which the caller renders as a visible
 * "paste the src" message rather than a broken frame.
 */
export function parseLinkedInEmbed(input: string): {
  embedUrl: string
  permalink: string
} | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  // Pull `src` out of a pasted <iframe> snippet.
  const srcMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i)
  const url = srcMatch ? srcMatch[1] : trimmed

  // Already an embed URL. Rebuild the query so the frame is always media-only,
  // whatever the copied snippet happened to ask for.
  if (/linkedin\.com\/embed\//i.test(url)) {
    const id = url.match(/urn:li:(ugcPost|activity|share):(\d+)/i)
    if (!id) return null
    return {
      embedUrl: `https://www.linkedin.com/embed/feed/update/urn:li:${id[1]}:${id[2]}?compact=1`,
      permalink: `https://www.linkedin.com/feed/update/urn:li:${id[1]}:${id[2]}/`,
    }
  }

  // An explicit urn anywhere in the string.
  const urn = url.match(/urn:li:(ugcPost|activity|share):(\d+)/i)
  if (urn) {
    return {
      embedUrl: `https://www.linkedin.com/embed/feed/update/urn:li:${urn[1]}:${urn[2]}?compact=1`,
      permalink: `https://www.linkedin.com/feed/update/urn:li:${urn[1]}:${urn[2]}/`,
    }
  }

  // Share URLs carry the activity id as `-activity-<id>-<slug>`.
  const activity = url.match(/-activity-(\d{10,})/i)
  if (activity) {
    return {
      embedUrl: `https://www.linkedin.com/embed/feed/update/urn:li:activity:${activity[1]}?compact=1`,
      permalink: `https://www.linkedin.com/feed/update/urn:li:activity:${activity[1]}/`,
    }
  }

  return null
}

export type NewsItem = {
  /** Anything `parseLinkedInEmbed` understands. */
  embed: string
  /** Row label in the accordion. Also names the frame for assistive tech. */
  title: string
  /**
   * Width / height of the media box.
   *
   * Every LinkedIn post here is portrait, which is why they read like phone
   * screens. The box is deliberately narrow and height-capped so the media
   * looks like a contained panel rather than a full-bleed column on desktop.
   * `9 / 16` suits vertical video, `4 / 5` suits photos.
   */
  aspect?: number
  /** Hard ceiling on the media box height, in px. */
  maxHeight?: number
}

/**
 * "In the News" — one frosted card holding every post as a collapsible row.
 *
 * Only the expanded row renders an `<iframe>`. That matters twice over: the
 * embed drags its own runtime in (videojs, tracking, fonts), and three mounted
 * at once would be slow as well as visually overwhelming. Collapsed rows are
 * just markup.
 *
 * The card passes `height="auto"` to GlassSurface so it grows with the open
 * panel — opening a post pushes the card taller instead of clipping the media.
 *
 * Two rendering constraints worth remembering:
 *
 * 1. LinkedIn's embed hardcodes dark text on a fully transparent background and
 *    ignores `?theme=dark` — verified identical colours under
 *    `prefers-color-scheme: dark`. Embedded documents also inherit neither
 *    `color` nor custom properties. The white panel behind the frame is a
 *    legibility requirement, not a style choice.
 *
 * 2. The frame's width is derived from `maxHeight * aspect` so the media cannot
 *    overflow its cap and cannot be clipped.
 */
export function NewsCard({ items }: { items: readonly NewsItem[] }) {
  // Every row starts collapsed. The list only gets longer over time, so opening
  // a post by default would push the rest of the card further down the page and
  // make it harder to scan.
  const [open, setOpen] = useState<number | null>(null)
  // Index of the row that is currently collapsing. The frame is kept mounted
  // while it animates shut — unmounting immediately would leave an empty white
  // panel sliding out of view.
  const [closing, setClosing] = useState<number | null>(null)
  const closeTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  const toggle = (index: number) => {
    window.clearTimeout(closeTimer.current)

    if (open === index) {
      setOpen(null)
      setClosing(index)
      closeTimer.current = window.setTimeout(() => setClosing(null), EXPAND_MS)
      return
    }

    setClosing(null)
    setOpen(index)
  }

  return (
    <GlassSurface
      width="100%"
      height="auto"
      borderRadius={24}
      refraction={false}
      backgroundOpacity={0.9}
      saturation={1.2}
    >
      {/* No `divide-y` here. The row highlight is a 16px-radius rounded rect that
          is inset by the button's `px-5`, so a full-width border spans wider than
          the highlight and pokes past its rounded corners — which reads as the box
          being disjointed rather than as one list.

          The separator is therefore drawn per-row as an absolutely positioned
          rule matching the highlight's flat span exactly. That span starts one
          corner radius in from the highlight's own edge, and the highlight is
          inset by the content wrapper's 8px, so the rule needs 8 + 16 = 24px of
          inset from the card edge — `inset-x-4` inside this content box. */}
      <ul className="w-full">
        {items.map((item, index) => {
          const parsed = parseLinkedInEmbed(item.embed)
          const expanded = open === index
          const keepMounted = expanded || closing === index
          const panelId = `news-panel-${index}`
          const aspect = item.aspect ?? 9 / 16
          const maxHeight = item.maxHeight ?? 560

          return (
            <li key={item.embed} className="relative">
              {index > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-0 border-t border-foreground/10"
                />
              )}
              <h3>
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => toggle(index)}
                  // All four corners are rounded, not just the first and last
                  // row's outer pair. `GlassSurface` has a 24px radius and its
                  // content wrapper adds 8px of padding, so a 16px radius here
                  // is concentric with the card — which also means a first/last
                  // row's highlight can never poke past the card's curve without
                  // needing a per-row special case or `overflow-hidden`.
                  className="flex w-full items-center justify-between gap-4 rounded-[16px] px-5 py-4 text-left text-sm font-medium text-foreground/85 transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span>{item.title}</span>
                  <span
                    aria-hidden="true"
                    className={[
                      // Tailwind v4 emits `rotate-*` as the standalone `rotate`
                      // property, not a transform, so the transition has to name
                      // `rotate` explicitly — `transition-transform` would never
                      // fire.
                      "shrink-0 text-foreground/50 transition-[rotate] duration-300 ease-out motion-reduce:transition-none",
                      // Closed: the chevron points back at the label.
                      // Open: it points down the page, toward the revealed panel.
                      // A 90° turn, not a flip — 180° would read as a different
                      // icon rather than the same one rotating.
                      expanded ? "rotate-0" : "rotate-90",
                    ].join(" ")}
                  >
                    <ChevronIcon />
                  </span>
                </button>
              </h3>

              {/*
                Height animation via `grid-template-rows: 0fr -> 1fr`. This is
                the only way to transition to a content-derived height — `height:
                auto` is not animatable, and a `max-height` guess either clips a
                tall panel or eases too fast on a short one.

                The inner wrapper needs `overflow-hidden` for the 0fr track to
                actually hide the content.
              */}
              <div
                id={panelId}
                // `inert` keeps the collapsed panel's iframe and its internal
                // links out of the tab order without unmounting anything.
                inert={!expanded}
                className={[
                  "grid transition-[grid-template-rows,opacity] duration-750 ease-out",
                  "motion-reduce:duration-0 motion-reduce:ease-linear",
                  expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                ].join(" ")}
              >
                <div className="overflow-hidden">
                  <div className="px-5 pb-5">
                    {parsed ? (
                      <div className="flex flex-col items-center gap-3">
                        <div
                          className="w-full overflow-hidden rounded-[16px] bg-white"
                          style={{
                            aspectRatio: aspect,
                            maxHeight,
                            // Derived from the cap so the frame is never clipped.
                            maxWidth: maxHeight * aspect,
                          }}
                        >
                          {keepMounted && (
                            <iframe
                              src={parsed.embedUrl}
                              title={item.title}
                              width="100%"
                              height="100%"
                              loading="lazy"
                              // `allow="fullscreen"` supersedes the legacy
                              // `allowFullScreen` attribute, so only the former
                              // is set. LinkedIn's player needs storage access to
                              // start media, which a `sandbox` attribute would block.
                              allow="fullscreen"
                              className="block h-full w-full border-0"
                            />
                          )}
                        </div>

                        <a
                          href={parsed.permalink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-foreground/70 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          View original post on LinkedIn
                          <span aria-hidden="true">&rarr;</span>
                        </a>
                      </div>
                    ) : (
                      <p className="py-4 text-center text-sm text-foreground/70">
                        This embed link could not be parsed. Paste the{" "}
                        <code className="rounded bg-foreground/10 px-1 py-0.5 text-xs">
                          src
                        </code>{" "}
                        from LinkedIn&apos;s &ldquo;Embed this post&rdquo; dialog.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </GlassSurface>
  )
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}