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
