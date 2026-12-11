# Burak Arslan's Portfolio

Personal portfolio site: a single scrolling page presenting my projects, about me, 
and contact details. I wanted my work to take center stage; so the background and react components are tuned to sit behind the content and really make it pop. 

## Structure

- `portfolio/` — the Next.js app (App Router, TypeScript, Tailwind v4)
- `ACCESSIBILITY.md` — performance and accessibility investigation notes
- `netlify.toml` — deployment configuration

Implementation details live in [`portfolio/README.md`](portfolio/README.md): asset
caching, gallery media loading, the theme palette, and the experiments folder.

## Deployment

Hosted on Netlify. `netlify.toml` sets the base directory and the Next.js plugin;
so pushes to the main branch deploy without manual steps.

## Running locally

```bash
cd portfolio
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Notes

The site began as hand-written HTML and CSS, which is still visible in places —
notably the colour palette, simplified from Sanzo Wada's *A Dictionary of Color
Combinations* with some accents added for contrast. The current build is a Next.js
rewrite; the old pages now redirect into the corresponding section of the single
page.

Components come from [reactbits.dev](https://reactbits.dev): Glass Surface, Threads
(background), and Accordion Gallery. The original dot-matrix background is kept in
`portfolio/experiments/` as reference.

Written in collaboration with Kimi K3, Qwen 3.8-Max, and DeepSeek 4.1 Flash.
