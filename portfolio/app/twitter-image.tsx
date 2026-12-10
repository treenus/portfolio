import { ImageResponse } from "next/og"

import {
  PIXEL_MARK,
  PIXEL_MARK_INK,
  PIXEL_MARK_PAPER,
} from "@/lib/pixel-mark"

// Twitter/X card. Same artwork as the Open Graph card — kept as a separate file
// because Next only auto-wires `twitter:image` from a `twitter-image` convention
// file. The bitmap itself is shared, so there is no chance of the two drifting.

export const alt = "Burak Arslan — BA monogram"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const CELL = 30

export default function TwitterImage() {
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