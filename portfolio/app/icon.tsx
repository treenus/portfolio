import { ImageResponse } from "next/og"

import {
  PIXEL_MARK,
  PIXEL_MARK_INK,
  PIXEL_MARK_PAPER,
} from "@/lib/pixel-mark"

// Generated favicon, replacing the shadcn default. Uses `ImageResponse` rather
// than returning raw <svg> JSX: Next's `icon.tsx` convention only accepts an
// image response, so a component returning SVG markup 500s at request time.

export const alt = "BA monogram"
export const size = { width: 256, height: 256 }
export const contentType = "image/png"

// Integer cell size keeps every block edge on a whole pixel, which is what makes
// the mark read as 8-bit rather than as a blurry font. 18 gives a 198x126 glyph
// centred in the 256 canvas with integer offsets.
const CELL = 18

export default function Icon() {
  const cols = PIXEL_MARK[0].length
  const rows = PIXEL_MARK.length
  const offsetX = (size.width - cols * CELL) / 2
  const offsetY = (size.height - rows * CELL) / 2

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          backgroundColor: PIXEL_MARK_PAPER,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "absolute",
            left: offsetX,
            top: offsetY,
          }}
        >
          {PIXEL_MARK.map((row, y) => (
            <div key={y} style={{ display: "flex" }}>
              {row.map((inked, x) => (
                <div
                  key={x}
                  style={{
                    width: CELL,
                    height: CELL,
                    backgroundColor: inked ? PIXEL_MARK_INK : "transparent",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  )
}