import { ImageResponse } from "next/og"

import {
  PIXEL_MARK,
  PIXEL_MARK_INK,
  PIXEL_MARK_PAPER,
} from "@/lib/pixel-mark"

// Share card for link previews (LinkedIn, Slack, iMessage, Discord…).
// Generated rather than checked in as a PNG so the mark can never drift out of
// sync with the favicon: both read the same bitmap from `lib/pixel-mark.ts`.

export const alt = "Burak Arslan — BA monogram"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

/**
 * Pixel size of one cell. 30 keeps the mark at 330x210 inside a 1200x630 canvas,
 * large enough to read at thumbnail size, and divisible without producing
 * half-pixel edges that would soften the blocky look.
 */
const CELL = 30

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: PIXEL_MARK_PAPER,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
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