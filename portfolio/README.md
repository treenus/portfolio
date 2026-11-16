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
