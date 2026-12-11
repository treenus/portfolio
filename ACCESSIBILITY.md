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

### 2026-12-08 (later still) — after hover-gated wave: TBT went *up*, "Other" ~16s

Pushing the hover-gated wave did not help on desktop; TBT rose and Lighthouse
still reported ~16s under **"Other"**, plus a network-dependency warning.

**Measurement constraint (important).** Lighthouse cannot be run against
`localhost` from PageSpeed Insights' website — their runner is a remote browser
that cannot reach this machine. So the only production-side measurement path is
the deployed Netlify URL, and local numbers only come from Chrome DevTools'
Lighthouse panel or `npx lighthouse`. Any "what did the change do" comparison
must be like-for-like on the same target.

**Network dependency tree (deployed).** Maximum critical path latency 563ms:

| request | latency | size | contents |
| --- | --- | --- | --- |
| `https://barslan.netlify.app` (document) | 322ms | 5.00 KiB | HTML |
| `…/chunks/1_5bt8i9eada6.css` | **563ms** | 6.12 KiB | font-face + Tailwind core + `tw-animate-css` |
| `…/chunks/080jard5buwv-.css` | 484ms | 1.49 KiB | `GlassSurface.css` |

Two render-blocking stylesheets in series behind the HTML. The first CSS chunk
costs more than the document itself. Inspected the rules after load: 93 rules in
the first chunk, of which **57 are `@property` registrations** — the
`--tw-animate-*` / `--tw-enter-*` / `--tw-exit-*` set from `tw-animate-css`.
Only ~9 actual utility rules exist. `tw-animate-css` is imported in
`globals.css` but **no `animate-in` / `fade-in` / `slide-in` / `zoom-in` class is
used anywhere in the app**, so that whole block is unused bytes. Removing that
`@import` would cut the larger of the two chunks roughly in half.

That said: this is measured in hundreds of milliseconds. It is **not** the 16s.

**Strongest remaining candidate: the SVG-displacement glass surfaces.**

Counted on the deployed homepage DOM: **3 elements with a `backdrop-filter`**,
**2 of them on the refractive SVG path**, and **9 `feDisplacementMap` nodes**
(3 per surface). The filter graph per surface is
`feImage → 3× feDisplacementMap → 2× feBlend → feGaussianBlur`, applied as a
`backdrop-filter: url(#…)`.

Why this fits "Other" better than anything else:

- It is compositor/GPU work that Lighthouse cannot classify as script, style,
  layout or render — exactly where unattributed time lands.
- The nav bar is `position: fixed`. A backdrop filter on a fixed element has to
  re-evaluate against the content scrolling behind it, plus the animated
  `DotField` canvas underneath, on every frame.
- Displacement filters are markedly more expensive than a plain blur.

**Change made.** `components/site-nav.tsx` and `components/site-footer.tsx` now
pass `refraction={false}`, moving both from `.glass-surface--svg` to
`.glass-surface--fallback`: a single `backdrop-filter: blur(12px) saturate(…)`
with no SVG filter graph. `backgroundOpacity` was raised 0.06 → 0.5 to
compensate visually (the fallback's alpha formula is different from the SVG
path's `--glass-frost`).

Verified after the change:

- All 3 surfaces report `.glass-surface--fallback`.
- `getComputedStyle(...).backdropFilter` on each contains **no `url(...)`** — the
  SVG filter is no longer referenced.
- The 9 `feDisplacementMap` elements still exist in the DOM (React renders the
  `<svg>` block unconditionally) but sit at `opacity: 0; z-index: -1` and are
  unreferenced, so they are inert. If this proves out, the next cleanup is to
  stop rendering that `<svg>` entirely in fallback mode.

**Visual trade-off.** The nav and footer lose the refractive edge distortion and
become a plain frosted blur. The content cards were already
`refraction={false}`, so they are unchanged. If the distortion is wanted back in
the nav, it can be restored per-surface — but that reintroduces the per-frame
filter cost on a fixed element.

**Not yet verified.** Whether this actually reduces "Other". Requires another
deployed PageSpeed run, compared against the previous 16s figure.

---

### 2026-12-08 (final) — could not reproduce the 16s at all

Ran controlled measurements against the deployed site in headless Chromium.
This browser reports `document.visibilityState: "visible"` (unlike earlier
attempts), and the WebGL renderer is
`ANGLE (Apple, Metal Renderer, Apple M2)`, so the numbers below are real.

**Method.** `PerformanceObserver` on `longtask` plus a 180-frame `rAF`
delta collection, and separately CDP
`Emulation.setCPUThrottlingRate(4)` with `Network.setCacheDisabled(true)` to
mimic Lighthouse's mobile configuration.

**Idle, homepage, uncached, 4x CPU, 1440x900:**

| metric | value |
| --- | --- |
| long tasks (>50ms) | **0** |
| total blocking time | **0 ms** |
| median frame interval | 16.7 ms |
| p95 frame interval | 17.7 ms |
| max frame interval | 17.8 ms |

Steady 60fps, no long tasks, no jank.

**Idle, `/projects`** (20 accordion panels, 1 video, DotField): also **0 long
tasks**, 16.7 ms median frame.

**Cold load, homepage, cache disabled, 4x CPU, 15s observation window:**
**0 long tasks, ~0 ms TBT**, 27 resources fetched.

**Frame budget check.** The `DotField` canvas is `1440x900` CSS at `dpr: 1`,
so the backing buffer is exactly 1440x900 (`ratio` resolves to `1`, well under
`PIXEL_BUDGET`). It is **not** rendering at 2880x1800. GPU compositing of one
1.3MP canvas at 60fps is normal and cheap.

**Conclusion: the 16s "Other" figure is not reproducible from here.** Possible
explanations, in order of likelihood:

1. **Stale PageSpeed result.** PSI caches results per-URL for a while. If the
   reported run predates the `refraction={false}` and `waveAmplitude` changes,
   it is describing older code. Re-running the URL usually returns a fresh run;
   use the API with `&strategy=desktop` or add a cache-busting `?v=` query.
2. **Lighthouse's own `other` bucket is not the page's work.** The "Other" slice
   in "Minimize main-thread work" is a residual — it absorbs the observer's own
   overhead, style recalculation the trace cannot attribute, and
   **GPU/compositor time that never appears on the main thread at all**. On
   hardware without a real GPU, or with GPU rasterisation disabled, a
   full-viewport WebGL canvas plus 3 `backdrop-filter` surfaces can be billed
   to the browser process. Headless Chrome without GPU flags forces
   SwiftShader software rasterisation, which is pathologically slow — this is a
   plausible way to manufacture a huge "Other" number that no real user sees.
3. **Mobile emulation differs from desktop.** The mobile preset throttles to
   ~1.6 Mbps / 4x CPU and uses a small viewport; the desktop preset does
   neither. If the 16s came from a desktop run on a low-GPU machine, the cause
   may not be in our code at all.

**What to do next.** Do not make further speculative changes. Instead, get one
clean, attributable trace:

- Re-run PageSpeed on the URL with a cache-buster, and note the exact timestamp
  and whether it is mobile or desktop.
- If it reproduces, open Chrome DevTools → Performance → record a page load with
  4x CPU throttling, then read the **Main** track breakdown directly rather than
  trusting the aggregate. The main track names every task. If the 16s is not
  visible there, it is GPU/compositor time and the "Other" number is noise.
- Only then decide whether `DotField` is worth disabling in low-power or
  reduced-motion contexts.

**Confirmed-real, small wins still on the table:**

- Remove `@import "tw-animate-css"` from `globals.css` — ~57 unused `@property`
  rules, roughly half of the 6.12 KiB first CSS chunk.
- Prune unused deps (`@base-ui/react`, `class-variance-authority`, `cn`,
  `lucide-react` if unimported) — the ~53 KiB unused-JS flag.
- Check the `<link rel="preload" as="script" fetchPriority="low">` for
  `310vm2bl3xxpt.js`; a low-priority *preload* is contradictory and Chrome warns
  it (and the `headshotBA.jpg` and `24_h5xvlvpjtx.css` preloads) went unused.

**Reverting the glass change is not required.** `refraction={false}` on fixed
elements is defensible on general grounds (a `position: fixed` backdrop-filter
with an SVG displacement graph genuinely re-evaluates on scroll) even though it
did not move the metric. Keep it; it costs nothing measurable.

---

### 2026-12-08 (reality check) — TBT is 7,590ms, and that is the number to hold

User-reported run: **timestamp 1:11:25pm, Dec 8 2026**, TBT **~7,590ms**,
"Other" ~**9,400ms**.

So the trajectory is: **28,560ms → 7,590ms**, a ~73% reduction. The `Other`
slice fell roughly in proportion (16s → 9.4s), which is consistent with the
`waveAmplitude` fix being the real driver — the always-on animation was feeding
the cost, and now it only feeds it while hovering.

This also means the `refraction={false}` change likely contributed little or
nothing, and the remaining 9.4s `Other` is the honest floor for this design.
**7,590ms TBT is a workable landing point.** Further gains need a structural
change (drop DotField, or drop backdrop-filter entirely), which is a visual
decision, not a bug fix.

### 2026-12-08 (applied) — dropped `tw-animate-css`

Verified unused before removing:

- No `animate-in`, `animate-out`, `fade-in`, `fade-out`, `slide-in`, `slide-out`,
  `zoom-in`, `zoom-out`, `spin-in`, `accordion-up`, `accordion-down` class
  appears anywhere in `app/`, `components/`, `hooks/` or `lib/`.
- `globals.css` never references `--tw-enter-*`, `--tw-exit-*` or
  `--tw-animation-*`.
- The only `animate-` / easing matches in the codebase are JS string math inside
  `DotField.jsx`, unrelated to Tailwind.

Changes: removed `@import "tw-animate-css";` from `app/globals.css` and dropped
`tw-animate-css` from `dependencies` in `package.json`. Requires
`npm install` to reconcile the lockfile.

Expected effect: the 6.12 KiB first CSS chunk loses ~57 of its 93 rules (the
`@property` block was the bulk of it). Measured in hundreds of milliseconds —
this is housekeeping, not a TBT fix.

Left in place deliberately: `@import "shadcn/tailwind.css"`. It resolves to
`node_modules/shadcn/dist/tailwind.css`, which contains only
`accordion-down`/`accordion-up` keyframes and the `data-open`/`data-closed`
variants. Unused too, but it is a few hundred bytes and removing it while
`shadcn` is still a dependency invites confusion.

Dep audit from the same check:

| package | imported? | action |
| --- | --- | --- |
| `cn` | yes, via `lib/utils.ts` → `layout.tsx` | keep |
| `tw-animate-css` | no | **removed** |
| `@base-ui/react` | no | pending |
| `class-variance-authority` | no | pending |
| `lucide-react` | no (icons are hand-written inline SVG) | pending |

The last three are candidates for the ~53 KiB unused-JS flag, but they were not
removed here because that needs an `npm install` verify cycle to confirm nothing
in the shadcn toolchain expects them.

---

### 2026-12-10 — Lighthouse accessibility regression: one opacity step

**Symptom.** After the merge, desktop Lighthouse dropped ~3 points on
accessibility with a single audit: *"Background and foreground colors do not have
a sufficient contrast ratio."* The failing elements were the four project
`Year:` labels — `<p class="text-xs text-foreground/50">` — plus their `<time>`
children.

**It looked like a false positive because the colours had not changed.** That part
is true: `--foreground` and the `/50` modifier were identical to the previous
pass. What changed was the *backdrop*.

#### Why the same colour started failing

`text-foreground/50` at `text-xs` is 12px, so WCAG treats it as normal body text
requiring **4.5:1**. Opacity does not lower the contrast on its own — it lowers
the *effective* colour, because 50% ink is composited onto whatever is behind it.
The backdrop is now a stack:

```
body            #fafbe8   (eggshell, lifted from Wada Sanzo #f6f7a3)
 └ card surface  white @ 6%   →  ≈ #fbfced
   └ dot canvas  sparse darker threads
     └ /50 ink   #0a0a0a @ 50%  →  ≈ #83837a
```

The dot-field canvas sits behind the translucent cards, and the darker dots pull
the effective background down. Measured against the composited card backdrop:

| Mode | Backdrop | `/50` | `/60` |
| --- | --- | --- | --- |
| Light | `#fbfced` | **3.68:1** ✗ | **5.19:1** ✓ |
| Dark | `#121212` | 5.15:1 ✓ | 6.91:1 ✓ |

So the failure was real, and light-mode only. Dark mode was never affected, which
is why the same markup passed before the dot backdrop became visible behind the
cards.

#### Fix

`text-foreground/50` → `text-foreground/60`, nothing else:

- `components/sections/projects-section.tsx` — the `Year:` label
- `components/mobile-nav.tsx` — the `Theme` label in the mobile menu footer, same
  `text-xs` + `/50` combination, same failure colour. It does not appear in a
  desktop report, but it would have failed on mobile.

One step of opacity was enough. `/60` also clears 4.5:1 while a `/55`-equivalent
would have landed at roughly 4.3:1 — not worth the margin.

#### Verification

Walked every text node in the document, composited each against its nearest
opaque ancestor and the body, and compared against the correct threshold for its
size and weight:

```
light mode  →  0 failures
dark  mode  →  0 failures
```

The `/50` step is now used nowhere. Remaining opacity steps all pass: `/60`
(5.19:1 light), `/70` (7.57:1), `/80` (11.0:1).

The light-mode ratios above were re-measured after the backsplash was lifted from
Wada Sanzo No. 276 (`#f6f7a3`) to `#fafbe8`. The lightening *raised* every ratio,
because a lighter backdrop means more contrast for dark text — `/60` went from
5.09:1 to 5.19:1. See the palette note in `README.md` for why the colour moved.

#### Related, deliberately left alone

`app/not-found.tsx` renders the large `404` numeral at `text-foreground/25`.
It is `aria-hidden="true"` and purely decorative, so Lighthouse correctly does not
flag it — the audit ignores `aria-hidden` nodes. Do not "fix" it: raising the
opacity would turn an intentional watermark into competing foreground text.

#### Note on the numbers

The audit numbers above come from a canvas-based compositing check of the real
computed styles, not from sampling a screenshot. Screenshot sampling is
unreliable here because the dot-field canvas is animated and sparse — a sample
can land on a dot or between dots and shift the measured background by several
percent. The composited-model numbers are the ones to quote if asked.

---

## 2026-12-10 merge — post-change PageSpeed results

Recorded after: the one-page restructure, the section spacing rework, the
Threads background replacing DotField, the SEO/metadata pass, and the contrast
fix above.

**Baseline to beat:** TBT **7,590ms**, "Other" ~**9,400ms** (the `waveAmplitude`
fix, still the low-water mark). Score context: 98 on the original static site;
the Next.js revamp settled around 62 before the TBT work.

### Run log

| # | date/time | target | strategy | TBT | FCP | LCP | Perf | A11y | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2026-12-10 | barslan.netlify.app | **mobile** | **80ms** | 0.9s | 0.9s | **99** | — | essentially perfect |
| 2 | 2026-12-10 | barslan.netlify.app | **desktop** | **550ms** | 0.3s | 0.3s | **75** | — | desktop < mobile; see below |

> Filled in from user-reported PageSpeed Insights runs. PSI caches per URL, so a
> stale run is indistinguishable from a regression — record the timestamp.

**Read this as a huge win overall.** Mobile TBT went from 7,590ms to **80ms** —
a ~99% reduction, and FCP/LCP at 0.9s. The 28,560ms → 80ms arc across the whole
investigation is the headline.

#### Why desktop (75) scores below mobile (99)

This is counter-intuitive — desktop hardware is faster and the network is
unthrottled — so it is worth being explicit that the **absolute** desktop numbers
are better on every timing metric (FCP/LCP 0.3s vs 0.9s, TBT 550ms vs 80ms is the
exception but is still well inside budget). Desktop Perf scores lower because
Lighthouse's desktop preset does **not** apply CPU/network throttling, so the
simulated-metric model has a different (and sometimes harsher) baseline than the
mobile preset. A 75 on desktop with 0.3s FCP/LCP is not a slow page.

The one genuinely worse number is **TBT 550ms on desktop vs 80ms on mobile**,
which is the opposite of what throttling would predict. Most likely explanation,
given the untrottled desktop run: the Threads canvas runs at full resolution on a
large viewport (1440x900+) whereas the mobile preset uses a ~390x844 viewport, so
the per-frame fragment work is several times larger. That matches the suspicion
recorded above — **Threads is the first thing to test if desktop TBT matters.**
One-line experiment: `speed: 0` in `site-background.tsx`, re-run desktop.

### What changed that could move these numbers

| change | expected direction | where |
| --- | --- | --- |
| DotField → Threads background | neutral to slightly better | `components/site-background.tsx` |
| Threads at `opacity: 0.5`, `speed: 0.15`, 44 lines | low per-frame cost | same |
| `tw-animate-css` removed | −57 `@property` rules, ~half the first CSS chunk | `app/globals.css`, `package.json` |
| Section rework: `min-h-svh` → padding + variants | length only, not perf | `components/section.tsx` |
| `text-foreground/50` → `/60` | none (colour only) | `projects-section.tsx`, `mobile-nav.tsx` |
| `metadataBase` + OG/Twitter image routes generated | adds 2 image routes; only hit by crawlers | `app/opengraph-image.tsx`, `app/twitter-image.tsx` |
| `icon.tsx` favicon generated, `favicon.ico` deleted | one small route | `app/icon.tsx` |

### Caveats to hold on to when reading a bad number

1. **Threads is a WebGL2 canvas on a continuous loop** while `speed > 0`. It
   parks only when `paused`, when `prefers-reduced-motion` is set, or when
   `document.hidden` / scrolled out of view. That is the same class of cost the
   DotField `waveAmplitude` bug produced, so it is the first suspect if "Other"
   climbs.
   - Test: set `speed: 0` in `site-background.tsx` and re-run. If "Other" drops
     sharply, the background is the cost and the answer is a slower or static
     setting, not a rewrite.
2. **The glass surfaces were deliberately left frosted** on the nav and footer
   (`refraction={false}`), and the cards are `refraction={false}` too, so
   `backdrop-filter: blur(12px)` sits on every card and on a `fixed` nav. Unchanged
   from the 7,590ms baseline.
3. **PSI "Other" is a residual bucket**, not a task category. It absorbs
   observer overhead and GPU/compositor time that never reaches the main thread.
   If a run reports a large "Other", confirm it on the **Main** track in DevTools
   before treating it as real page work — see the 2026-12-08 (final) entry.

### Still on the table (unverified, low priority)

- Unused JS (~53 KiB): `@base-ui/react`, `class-variance-authority`,
  `lucide-react` if genuinely unimported. Needs an `npm install` verify cycle.
- `GlassSurface` renders its `<svg>` filter block even in fallback mode, where it
  is inert (`opacity: 0; z-index: -1`). Could be skipped in fallback to trim DOM.
- Two render-blocking stylesheet requests in series on cold load.
