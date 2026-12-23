# Next.js template

This is a Next.js template with shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```

## Asset caching

`next.config.ts` sets a 30-day `Cache-Control` on everything under `/assets/`:

```
public, max-age=2592000, stale-while-revalidate=86400
```

**The catch:** those filenames are not content-hashed. If you replace
`IMG_2673.jpg` with a different photo and deploy, returning visitors may keep
seeing the *old* image for up to 30 days. `stale-while-revalidate` softens this
(the browser serves the cached copy, then re-fetches in the background, so the
second visit is correct) but it is not a guarantee.

### To make caching fully safe

Fingerprint filenames whenever their contents change:

| before | after |
| --- | --- |
| `IMG_2673.jpg` | `IMG_2673.9f2c1a.jpg` |
| `headshotBA.jpg` | `headshotBA.4d81be.jpg` |

Any short hash works — the point is that a changed file gets a new URL, so
cached copies can never go stale. Once every asset is fingerprinted, raise the
header to a year and mark it immutable:

```ts
value: "public, max-age=31536000, immutable"
```

**Workflow when swapping a photo:** rename the new file with a new suffix, update
the reference in `app/projects/page.tsx` (or `app/about/page.tsx`), then delete
the old file. Never reuse a filename for different content while long-lived
caching is on.

> Tip: photos are currently phone-camera originals (up to 4284x5712 and several
> MB each). Downscaling to ~1600px on the long edge before committing makes a far
> bigger difference to load time than caching does. On macOS:
> `sips -Z 1600 input.jpg --out output.jpg`

## Media loading in galleries

`components/AccordionGallery.jsx` defers off-screen media. Images and videos are
rendered without a `src` and given `data-ag-src` instead; an `IntersectionObserver`
with `rootMargin: "100% 0px"` assigns the real `src` about one viewport before the
panel is reached, and `unobserve`s it afterwards.

This exists because a 19-image gallery previously loaded and decoded every photo
at full resolution immediately, producing a multi-second blocking task. Images
also carry `decoding="async"` so decoding happens off the main thread where
supported.

If you add media elsewhere, follow the same pattern rather than a plain `<img src>`.

## `experiments/` — parked code, not built

`experiments/` holds code that is **not imported by the app and not part of the
bundle**. It is kept for reference, not for use.

| file | what it is |
| --- | --- |
| `DotField.jsx` | The original canvas dot-matrix background, replaced by `components/Threads.tsx` |
| `DotField.css` | Styles for the above |

**Why it's parked rather than deleted.** `DotField` carries real work worth
keeping: a pointer-lens distortion shader, and an `animateWhenIdle` prop that stops
the animation loop when nothing is moving. That one fix is what took Total Blocking
Time from 28,560ms to 7,590ms — see `../ACCESSIBILITY.md`. It suits a future
CAD-oriented site well.

**Why it costs nothing here.** Bundlers build from the entry graph, so unreferenced
files are never emitted. Verified: zero `DotField` network requests, no `.dot-field`
DOM node, absent from both the JS and CSS bundles. `tsconfig.json` only includes
`*.ts`/`*.tsx`, so the `.jsx` sits outside type-checking too.

**The one rule.** Do not import from this folder. If an editor or tool auto-imports
`DotField` while you're editing, that puts it back in the bundle and back on the
performance numbers.

## Page layout and the vertical rhythm

The whole site is one scrolling page (`app/page.tsx`) built from `Section`s, each
rendered by a component in `components/sections/`. Spacing is the fiddliest part
of the codebase, so this is the map.

### The three section variants

`components/section.tsx` exposes a `Section` with a `variant` prop:

| variant | classes | used by | behaviour |
| --- | --- | --- | --- |
| `hero` | `flex min-h-svh flex-col px-6 pb-4` | Home | heading fills the space above the card and centres itself in it |
| `flow` | `px-6 py-4` | Projects, About | plain stacking, even padding |
| `own` | `px-6` | Contact | no padding of its own; the content pins the spacing |

### One spacing unit in the middle

In the flow sections the gap from a section's last card to the next section's
heading equals the gap from a heading down to its own cards: both are the cards'
`mt-8` (32px). Each flow section takes `py-4`, so 16px bottom + 16px top = 32px.
Every interval between Home and Contact is therefore 32px, which is what makes
the scroll read as one document.

**Watch out:** `SectionCard` defaults to `className="mt-8"`. Any wrapper that
already supplies a top gap must pass `className=""` or the two stack and the gap
doubles. Projects' list and Home's card both rely on this.

### Home and Contact: heading position at bottom-out

Both bookends use the same trick, and it is worth understanding before touching
either.

When the page is scrolled to the bottom, the browser shows the **last screenful**.
So anything at distance `D` from the end of the document appears at
`viewportHeight − D`. This is why a *fixed* padding cannot centre a heading: it is
only centred at one window height. Any padding on these sections must be
viewport-proportional.

Home uses `flex-1` on the heading wrapper, so the height comes from leftover
space — inherently proportional. Contact cannot do that (its card is a different
height), so its padding is written out as a formula:

```
pt = calc(50svh − 291px)   mobile
pb = calc(50svh − 275px)   mobile
pt = calc(50svh − 236px)   desktop (sm:)
pb = calc(50svh − 220px)   desktop (sm:)
```

Setting `pt = pb` (up to a 16px correction, see the component comment) does two
things at once: it centres the heading between the two glass surfaces, **and** it
parks the "In the News" card flush under the nav at every viewport height. The
16px is the two 8px `glass-surface__content` insets, not a fudge factor.

Measured: centring delta is **0** at all sizes tested (390×844 through
1920×1080), and the news card sits 0–1px below the nav.

### The trailing spacers

Each bookend ends with an empty `aria-hidden` spacer that controls how much page
sits below the card:

| | mobile | desktop |
| --- | --- | --- |
| Home | n/a (page ends at Contact) | n/a |
| Contact | `h-[232px]` | `sm:h-[136px]` |

Adding height here translates the whole contact block **upward** at bottom-out
without disturbing the centring above it — both gaps are unchanged. It was raised
by 72px on both breakpoints specifically so the news card scrolls fully out of
view on desktop.

### Known trade-off, deliberately not fixed

On mobile the gaps around "Contact Me" are not perfectly even: measured at
390×844, **75px above and 147px below**.

This is a direct consequence of keeping the news card hidden. The two cannot both
hold: reducing the mobile trailing spacer by ~72px would even the gaps, but the
news card would return to the nav's bottom edge. The imbalance is only visible if
you measure it, so the card being fully clear was judged the better trade.

**If it is ever revisited:** the mobile spacer is `h-[232px]`. Lowering it near
`h-40` (160px) evens the gaps at the cost of the news card reappearing.

### Desktop vs mobile are independent

Every value above has a `sm:` split, and the `max(2rem, …)` floor stops a very
short window producing negative padding. Changing a mobile value cannot affect
desktop, and vice versa. Confirm with:

```bash
# both should report the same centring delta
npx playwright ... # or check in devtools at 390x844 and 1440x900, scrolled to bottom
```

## Glass surfaces: clear glass is the intent, frosted is the fallback

`components/GlassSurface.jsx` is adapted from
[reactbits.dev](https://reactbits.dev). It can render a surface three ways, chosen
at runtime:

| class | look | what it uses |
| --- | --- | --- |
| `glass-surface--svg` | **clear, refractive** — the intended look | an SVG `feDisplacementMap` filter as a `backdrop-filter` |
| `glass-surface--webgl` | refractive, via a shader | WebGL2, only chosen when a `backdrop` source is passed |
| `glass-surface--fallback` | **frosted** — a plain blur | `backdrop-filter: blur(12px) saturate(…)` |

### The design intent

**The intended look is the clear glass.** The svg/WebGL paths distort the edge so
the panel reads as a refractive surface rather than a grey rectangle, and that is
what the npm pill and the desktop cards are meant to look like.

The frosted fallback exists only for browsers where the SVG filter path is
unreliable, and it is what shipped for mobile on purpose.

### Why mobile is deliberately frosted everywhere

Upstream guards the refraction behind a **user-agent string test**:

```js
const isWebkit = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent)
const isFirefox = /Firefox/.test(navigator.userAgent)
if (isWebkit || isFirefox) return false
```

The consequence is broader than "Safari is frosted". Measured by rendering each
user agent against the app:

| browser | rendering |
| --- | --- |
| iOS Safari | frosted |
| **iOS Chrome** | **frosted** |
| iOS Firefox | frosted |
| desktop Safari | frosted |
| **desktop Chrome** | **clear** ✓ |
| desktop Firefox | frosted |

iOS Chrome's UA contains `CriOS`, not `Chrome`, so `/Chrome/` fails, `/Safari/`
matches, and it is classified as WebKit. Same story for iOS Firefox (`FxiOS`).
Since every browser on iOS is WebKit underneath, **no mobile browser shows clear
glass** — only desktop Chrome does.

### Why we left it that way

The UA guard is not arbitrary: SVG `backdrop-filter` support is genuinely
inconsistent across WebKit and Gecko, and the failure mode is worse than a plain
blur (a dropped or mis-rendered filter reads as a broken panel). So rather than
patch upstream's capability check to try to win clear glass on iOS:

- **Accepted trade-off:** mobile is uniformly frosted. It still reads as glass —
  it catches the background and blurs it — it just loses the edge distortion.
- **Don't "fix" this** without testing on a real iOS device. Changing
  `supportsSVGFilters()` to allow WebKit would put every mobile visitor on a path
  upstream deliberately avoids.

If clear glass on mobile is ever wanted, the safer route is the WebGL path (pass a
`backdrop` ref), not loosening the UA test.

## Node version and the `cn` engine mismatch

`netlify.toml` pins `NODE_VERSION = "20"`, but two installed packages declare a
higher engine floor:

| package | `engines.node` | source |
| --- | --- | --- |
| `cn@0.5.2` | `>=22` | `dependencies`, reachable from `layout.tsx` via `lib/utils.ts` |
| `cross-spawn@8.0.0` | `>=22.13.0` | devDependency tree only |

`cn` is the one that matters — it is a real runtime import, so it actually runs
on the Netlify build and in the deployed bundle.

**Current status: working.** Builds and deploys succeed, so npm is treating this
as a warning rather than an error. Nothing is broken.

**Why to keep this note.** The failure mode, if it ever changes, is a Netlify
build dying early with an `EBADENGINE` / `Unsupported engine` error naming `cn`,
usually right after Netlify bumps its default image. That would look like a
broken deploy with no code change to blame.

**Fix if that happens.** Raise the pin in `netlify.toml`:

```toml
[build.environment]
NODE_VERSION = "22"
```

Next.js 16 supports Node 22, so this is a safe bump. Alternatively, downgrade to
`cn@0.4.x` if a 22 runtime is not available — but check that the version still
exports `cn` from the package root, since `lib/utils.ts` re-exports it directly.

**Not a security concern.** `npm audit --omit=dev` reports 0 vulnerabilities. All
remaining audit findings are dev-only toolchain packages (`eslint`,
`@typescript-eslint/*`, `shadcn`, `ts-morph`), and the `cross-spawn` critical was
Windows-specific command injection in the CLI spawn shim — not reachable from
this project on macOS or on Netlify's Linux builders.

## Theme palette: why light mode is no longer pure Wada Sanzo

The light-mode page background (`--backsplash` in `app/globals.css`) started as
**Wada Sanzo No. 276**, the saturated yellow-green `#f6f7a3` carried over from the
pre-Next site.

It was lifted to `#fafbe8` — the same hue, most of the way to white. Two reasons,
both about legibility rather than taste:

1. **The light/dark pair was not an inversion.** The dark theme is a near-black
   field with pale content. A saturated mid-yellow is not the counterpart of that;
   at full saturation the light theme read as yolk, not eggshell, and the two modes
   looked like two unrelated designs rather than one design inverted.
2. **Contrast headroom.** Every foreground colour is composited against the
   backdrop. A lighter backdrop raises contrast for dark text, so muted text has
   more margin above the WCAG AA floor. Measured, `text-foreground/60` at 12px went
   from 5.09:1 to **5.19:1** against a card surface.

The Wada Sanzo lineage is preserved in the hue, not the saturation. If a future
change pushes the background back toward the saturated original, re-check the
contrast table in `ACCESSIBILITY.md` — the failure mode is 12px muted text
(`Year:` labels, the mobile menu's `Theme` label) dropping below 4.5:1.

## Codebase orientation (working notes)

A map for the next round of edits. The sections above explain *why* the tricky
parts are the way they are; this one is *where* everything lives.

### Routes

| path | what it does |
| --- | --- |
| `app/layout.tsx` | Mounts `SiteBackground`, `ThemeProvider`, the fixed header (desktop `SiteNav` at `sm+`, `MobileNav` below), and the in-flow footer. Also owns the shared metadata/OG/Twitter fields. |
| `app/page.tsx` | The whole site: `Home` → `Projects` → `About` → `Contact`, each wrapped in a `<Section>` with a matching `#id` anchor. |
| `app/projects`, `app/about`, `app/contact` | Legacy routes; each calls Next's `redirect()` to `/#projects`, `/#about`, `/#contact`. |
| `app/not-found.tsx` | Custom 404, reusing `GlassSurface` and linking back to `/#home`. |
| `app/sitemap.ts`, `app/robots.ts` | Single-URL sitemap and crawl rules; site URL is `https://barslan.netlify.app`. |
| `app/icon.tsx`, `app/opengraph-image.tsx`, `app/twitter-image.tsx` | Generated image routes; all three render the shared bitmap in `lib/pixel-mark.ts` so the favicon and share cards cannot drift apart. |

### Where content is edited

- **Projects** — `PROJECTS` in `components/sections/projects-section.tsx`.
  Each entry takes `title`, `company`, `year`/`yearISO`, `description`,
  `photosLabel`, optional `liveUrl`, and `photos[]` (`{ image, label, type?,
  poster? }`). Video is inferred from `.mp4`/`.webm`/`.mov`/`.m4v`/`.ogv`, or
  set `type: "video"`/`"iframe"` explicitly. The first photo is the one expanded
  on load (`defaultIndex={0}`).
- **In the News** — `NEWS` in `components/sections/about-section.tsx`. The
  `embed` field accepts a full LinkedIn `<iframe>` snippet, an embed URL, a
  `urn:li:ugcPost|share|activity:<id>` link, or a share URL containing
  `-activity-<id>-`. `aspect`/`maxHeight` size the media box.
- **Contact** — email and LinkedIn URLs are literal links in
  `components/sections/contact-section.tsx`.
- **Assets** — `public/assets/...`. Remember the non-hashed caching caveat
  above when replacing a file; prefer a new filename over overwriting one.
- **Metadata / site URL** — constants at the top of `app/layout.tsx`; the
  Netlify URL is also repeated in `sitemap.ts` and `robots.ts`.

### Components and behaviour

- **Page chrome** — `components/section.tsx` provides `Section`,
  `SectionHeading` and `SectionCard`; the spacing contract is documented in the
  "Page layout and the vertical rhythm" section above.
- **Navigation** — `site-nav.tsx` (desktop pill) and `mobile-nav.tsx`
  (dropdown below `sm`). Both scroll-spy with `IntersectionObserver` and render
  `components/scroll-ring.tsx`, which writes SVG dash offsets directly from a
  rAF-throttled scroll listener. Mobile's collapsed panel uses `inert` so its
  links/theme toggle stay out of the tab order while the height animates.
- **Theme** — `theme-provider.tsx` wraps `next-themes` with `attribute="class"`,
  defaults to system, and adds the `D` hotkey to toggle light/dark (ignored
  while typing in an input/textarea/select/contenteditable). `theme-toggle.tsx`
  defers theme-dependent markup until mount to avoid hydration mismatches.
- **Glass** — `components/GlassSurface.jsx` + `.css`. Cards use
  `refraction={false}` (frosted fallback). Nav/footer currently pass
  `refraction` explicitly, which selects the SVG `backdrop-filter` path on
  desktop Chrome and falls back to frosted on WebKit/Gecko — see the glass
  section above for why mobile is frosted everywhere.
- **Background** — `site-background.tsx` tunes `components/Threads.tsx`
  (WebGL2, transparent canvas, 44 lines, `speed: 0.15`, `opacity: 0.5`, no
  mouse interaction). It respects `prefers-reduced-motion: reduce`, pauses when
  the tab is hidden or the canvas is off-screen, and only repaints while moving
  or settling. `experiments/DotField.*` is reference-only, never import it.
- **Galleries** — `AccordionGallery.jsx` (GSAP) reads media from
  `data-ag-src` via `IntersectionObserver` with `rootMargin: "100% 0px"`,
  swaps to a stacked layout at `max-width: 520px`, and plays/pauses muted
  looping videos imperatively. Follow the `data-ag-src` pattern for any new
  gallery media; do not add eager `<img src>` panels.
- **News card** — `news-card.tsx` parses the LinkedIn URL via
  `parseLinkedInEmbed`, keeps only the open row's `<iframe>` mounted, and uses
  the shared `0fr → 1fr` grid-height accordion pattern with a `750ms` duration.
  The white panel behind the embed is intentional (LinkedIn forces dark text on
  a transparent background).

### Checks and known noise

From `portfolio/`:

```bash
npm run typecheck   # passes as of this note
npm run lint        # currently reports pre-existing errors/warnings
npm run build       # production build; required before judging performance
```

`eslint` currently fails on `react-hooks` rules in the vendored/adapted
components — `GlassSurface.jsx` (refs during render, set-state-in-effect,
function-used-before-declared), `Threads.tsx` (refs during render),
`theme-toggle.tsx` (set-state-in-effect) and `experiments/DotField.jsx` (it is
intentionally outside the bundle), plus two warnings in
`AccordionGallery.jsx`/`about-section.tsx` (`<img>` usage). Check whether a
lint error is new before attributing it to a change.

### Gotchas worth remembering

- **Next 16.4**: `AGENTS.md` warns that APIs/conventions may differ from older
  Next training data. Read the relevant guide under
  `node_modules/next/dist/docs/` before using an unfamiliar API; the
  `AGENTS.md` block is re-added by `next dev`.
- **`SectionCard` default margin**: it applies `mt-8` by default. Wrappers
  that already own the heading-to-card gap must pass `className=""` or the gap
  doubles.
- **Docs can drift**: some historical notes (notably in `ACCESSIBILITY.md`)
  describe nav/footer as frosted with `refraction={false}`, while current code
  passes `refraction`. Treat the code as the source of truth, and re-measure
  performance before quoting old numbers.
- **Legacy redirects** use `redirect()` (temporary 307 by default), even though
  some comments call them "permanent". If permanent 308s matter for SEO, switch
  them to `permanentRedirect()`.
- **`tsconfig.json`** only includes `*.ts`/`*.tsx`, so `.jsx` files
  (`AccordionGallery.jsx`, `GlassSurface.jsx`, `experiments/*.jsx`) are not
  type-checked.
- **Photo sizing**: originals are still large phone photos. Downscale new
  uploads to ~1600px on the long edge (`sips -Z 1600 in.jpg --out out.jpg`)
  before adding them to `public/assets/`.
