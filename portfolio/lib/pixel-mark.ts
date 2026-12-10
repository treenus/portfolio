// An 8-bit "BA" monogram, defined as a bitmap rather than as a font or vector
// outline. Each entry is one row of a glyph; `1` is an inked pixel.
//
// The grid is deliberately tiny, which is what gives it the low-resolution,
// blocky character. Everything that renders this mark — the share card, the
// favicon — scales those few pixels up rather than drawing at a larger size, so
// no matter the output resolution the shapes stay on the same coarse grid.
//
// Six cells wide rather than the five of a classic 8-bit font: at five cells the
// B's bowls have to share their right edge with the waist, and it ends up reading
// as a backwards E at favicon size. The extra column lets the top and bottom bars
// close fully while the middle bar stops one cell short, which is the notch that
// distinguishes B from 8.

const B = [
  "111111",
  "100001",
  "100001",
  "111110",
  "100001",
  "100001",
  "111111",
] as const

const A = [
  "011110",
  "100001",
  "100001",
  "111111",
  "100001",
  "100001",
  "100001",
] as const

/** One blank column between the two letters. */
const GAP = "0"

/**
 * The combined bitmap: 7 rows of 11 pixels.
 *
 * Exported as rows of booleans so consumers can render with whatever primitive
 * suits them (flex divs for the generated share card, `<rect>` for the SVG
 * favicon) without re-parsing strings.
 */
export const PIXEL_MARK: readonly (readonly boolean[])[] = B.map((row, i) => {
  const combined = row + GAP + A[i]
  return [...combined].map((cell) => cell === "1")
})

export const PIXEL_MARK_COLS = PIXEL_MARK[0].length
export const PIXEL_MARK_ROWS = PIXEL_MARK.length

// Palette. Explicit black on white rather than the site's theme tokens: a share
// card is rendered by third-party crawlers with no CSS, no dark mode, and no
// access to our custom properties.
export const PIXEL_MARK_INK = "#000000"
export const PIXEL_MARK_PAPER = "#ffffff"