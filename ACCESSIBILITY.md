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

### 2026-12-08 (later) — TBT ~7,000ms desktop / better on mobile

Setting `waveAmplitude: 0` dropped blocking time from ~28.5s to ~7s. Mobile
improved noticeably; desktop score did not move as much. Remaining Lighthouse
findings on desktop:

| Insight | Detail |
| --- | --- |
| Minimize main-thread work | 9.9s total — **9,497ms categorised as "Other"** |
| Reduce unused JavaScript | ~53 KiB estimated savings |
| Avoid long main-thread tasks | 20 long tasks |
| Network dependency tree | CSS chain: html 81ms → `1_5bt8i9eada6.css` 150ms → `080jard5buwv-.css` 124ms |

**Key observation: "Other" at 9.5s is the important number.** Lighthouse files
JS parse/compile (53ms), script evaluation (256ms), style & layout (33ms), and
rendering (13ms) separately. "Other" is leftover main-thread time that it cannot
attribute to any of those — typically work inside a framework/internal task that
does not match a known category. It is *not* script evaluation, so it is not
plain business logic running.

**What "Other" most likely is here.**

1. **The dev-tools overlay.** Every measurement so far was taken against
   `next dev`. Next 16 injects `next-devtools` + a React dev overlay, and the
   component tree is unwrapped (no minification, no prod React). This is a large,
   browser-side cost that does not exist in `next build` output. **Any number
   measured on `next dev` overstates production cost.** Re-measure with
   `npm run build && npm start` before drawing conclusions.
2. **`GlassSurface`'s SVG displacement filter.** The nav bar and every card use
   `.glass-surface--svg`, which applies
   `backdrop-filter: url(#glass-filter) saturate(...)`. A `feImage` +
   three `feDisplacementMap` + `feGaussianBlur` chain is re-evaluated by the
   compositor/GPU, and complex backdrop filters are a known source of expensive,
   hard-to-attribute compositing work — a good candidate for "Other", especially
   because the nav is `position: fixed` and repaints over scrolling content.
3. **`DotField`'s WebGL canvas.** Now parked when idle (see previous entry), but
   the intro animation and any pointer movement still trigger full-screen
   fragment/vertex work on a fixed, full-viewport canvas.

**Verification attempted and its limits.** A headless browser was used to
instrument `requestAnimationFrame`, `HTMLCanvasElement.getContext`, and
`PerformanceObserver` long tasks on `/`. Results were **not trustworthy**:
`document.visibilityState` reports `"hidden"` in this headless context, so
`DotField`'s `wake()` guard (`if (raf || lost || !visible || !pageVisible) return`)
never runs and the canvas never initialises or animates. Local measurement of
DotField behaviour requires a visible tab.

The control-flow gate was instead verified by evaluating the expression across
states:

| state | engaged | animated | busy |
| --- | --- | --- | --- |
| idle, pointer away | false | false | **false** (parks) |
| hovering | true | true | true |
| after intro, pointer left | false | false | **false** (parks) |
| `animateWhenIdle: true` | true | true | true |
| `prefers-reduced-motion` | true | false | false |

**Change made — hover-gated wave (keeps the animation, removes idle cost).**

`components/DotField.jsx` gained an `animateWhenIdle` prop (default `false`) and
the gate became:

```js
const engaged = s.animateWhenIdle || tracking;
const animated = !reduced && s.speed > 0 && engaged && (s.wave > 0 || s.sparkle > 0);
const busy = focus < 1 || settling || animated;
```

`tracking` is `s.interactive && pointer.inside`, so the wave now plays while the
pointer is over the page and parks shortly after it leaves, instead of running
forever. `waveAmplitude` was restored to `4` in `site-background.tsx` so the
motion is back, but now bounded. Existing protections already in place:
`visibilitychange` pauses when the tab is hidden, and `IntersectionObserver`
pauses when the canvas scrolls out of view.

**Next steps, in priority order.**

1. **Measure production, not dev.** `npm run build && npm start`, then run
   Lighthouse against `localhost:3000`. This is the single most important step —
   several of the numbers above may simply be dev overhead.
2. If "Other" is still high on a production build, test the nav/cards with
   `refraction={false}` (plain frosted blur) to see whether the SVG displacement
   filter is the cost. It is a one-prop change per component.
3. The CSS request chain (~150ms critical path) can be shortened; two stylesheet
   requests before first paint.
4. Unused JS (~53 KiB) is likely a shadcn/base-ui dependency that is installed but
   unimported — worth pruning `@base-ui/react`, `class-variance-authority`,
   `cn`, `lucide-react` if nothing imports them.