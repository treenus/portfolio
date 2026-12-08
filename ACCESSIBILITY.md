Initial datas: ran pagespeedinsights, got 98 score.
slight point loss due to the hyperlink highlighting style being a pastel close to the background color, thankfully there is a backup color. 

had to also swap around the hamburger menu's background color to match the navbar, keeping it clean. 

actually got 96 on first try, used a web tool to guarantee better score.. lets see. 

on port to js, forgot to add title tags to pages got 96, added back 100 accessibility score.

---

## PageSpeed experiments (Next.js revamp)

### 2026-12-08 — TBT ~28,560ms on production, total ~62

**Symptom.** Accessibility / Best Practices / SEO were all fine, but Total
Blocking Time landed around 28.5s and Speed Index collapsed the score. The
duration looked suspiciously close to the printer video (22s), so the first
suspicion was that `IMG_2671.mp4` was loading on the homepage.

**That was wrong.** Verified:

- `IMG_2671.mp4` is referenced only in `app/projects/page.tsx`.
- `AccordionGallery` renders it with `preload="none"` and only assigns `src`
  through the `IntersectionObserver`, so a homepage visit never requests it.
- `app/layout.tsx` mounts no video. The homepage is text inside one `GlassSurface`.

**Actual cause: `DotField` never stops its render loop.**

In `components/site-background.tsx` the config passed `waveAmplitude: 4`. That
value reaches the vertex shader as `uWave`, and the frame loop has this gate:

```js
const animated = !reduced && s.speed > 0 && (s.wave > 0 || s.sparkle > 0);
const busy = focus < 1 || settling || animated;
if (busy && visible && pageVisible) raf = requestAnimationFrame(frame);
```

With `s.wave > 0`, `animated` is permanently true, so a new frame is scheduled
forever. The canvas is `position: fixed; inset: 0` on **every route**, so the
WebGL gradient, glow and wave are recomputed and redrawn continuously — even
with no pointer interaction, and even once the intro animation has finished.
That continuous main-thread + GPU work is what the trace attributed to
"blocking time", independent of any video.

The video length was a coincidence.

**Fix.** `waveAmplitude: 4` → `0`. A `waveAmplitude` of `0` makes
`s.wave === 0`, so `animated` is false and the loop parks itself
(`settling` goes false once the lens settles, `focus` reaches 1 after the
intro). The canvas then only repaints in response to pointer movement.

**Trade-off.** The subtle ambient drift of the dots is gone. The field still
reacts to the cursor, and `holdToZoom` still works. To reinstate ambient motion,
set `waveAmplitude` back above 0 and accept a permanently animating background —
if that is wanted, better to gate it behind `prefers-reduced-motion` and/or only
animate while the pointer is over the page.

**Notes / things ruled out.**

- `DotField` builds its instance buffer once per layout key
  (`PIXEL_BUDGET` / `MAX_DOTS` caps stay in place), so geometry is not rebuilt
  per frame. The cost is the redraw loop, not buffer generation.
- Image work was already addressed separately: galleries defer `src` via
  `IntersectionObserver` (+ `decoding="async"`), and `/assets/*` has a 30-day
  cache header.
- Lighthouse/Speed Index does not report whether the custom 404, the footer
  overlap, or the dev-only Next badge contributed; those were not measured.

**Follow-up ideas if the score is still low.**

1. Re-run PageSpeed after the `waveAmplitude` change and compare TBT.
2. Consider dropping `DotField` frame work entirely on small viewports, or
   swapping it for a static gradient under `prefers-reduced-motion`.
3. Re-check that the downscaled photos actually shipped (originals were up to
   4284px on the long edge).
4. Keep the 30-day asset cache; consider fingerprinting filenames so it can
   become `immutable` (larger win than `max-age` alone).