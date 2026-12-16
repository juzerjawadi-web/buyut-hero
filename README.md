# Buyut.com — BUYUT Scroll-Controlled Hero

A zero-dependency, scroll-controlled architectural transformation hero for **Buyut.com**, built with a single native Web Component (`<scroll-hero>`), HTML5 Canvas, and optimized WebP image sequences.

## Experience Choreography

Everything is driven by a single master scroll progress value `p ∈ [0, 1]` across a `600vh` sticky section (`TIMELINE.SCROLL_HEIGHT_VH = 600`):

1. **0% – 7% · Opening Screen**: Pure `#000000` background with a centred white `BUYUT` wordmark (`Bodoni Moda`), a persistent top-left `BUYUT` logo, and a `Scroll to explore` hint.
2. **7% – 22% · Circular Iris Reveal**: A true circular `clip-path` expands from the viewport centre (`hypot(w, h) / 2 + 4`) to reveal Frame 1 behind the fading central wordmark.
3. **22% – 92% · Image Sequence & Editorial Statements**: Advances through 240 frames (120 frames on viewports `< 768px`, retaining frame 240) while three editorial statements slide in, hold, and exit one at a time without overlapping.
4. **92% – 100% · Final Interior Frame**: Holds the completed interior frame with the top-left `BUYUT` wordmark visible.

## Asset Optimization

Original 240 JPEG frames (`1280×720`) are preserved in `dist/frames/`. Repeatable WebP optimization via `ffmpeg` (`npm run optimize:frames`):

| Variant | Resolution | Frames | Total Size | Savings |
| :--- | :--- | :--- | :--- | :--- |
| Original JPEG (`dist/frames/`) | `1280×720` | 240 | 73.36 MB | — |
| Desktop WebP (`dist/frames-webp/`) | `1280×720` | 240 | 17.14 MB | **76.6% smaller** |
| Mobile WebP (`dist/frames-webp-mobile/`) | `640×360` | 120 | 2.82 MB | **96.2% smaller** |

## Configuration

Edit `TIMELINE` in [`dist/ScrollHero.js`](dist/ScrollHero.js) to customize:

- `SCROLL_HEIGHT_VH`: Total pinned scroll height (`600` = default, higher = slower, lower = faster)
- `irisStart` / `irisEnd`: Circular iris reveal interval
- `sequenceStart` / `sequenceEnd`: Image-sequence playback interval
- `captions`: Editorial statements and their `inStart` / `inEnd` / `outStart` / `outEnd` intervals

## Local Development

Requires Node.js `>= 20` and npm (zero third-party runtime dependencies).

```bash
npm install
npm run check
npm run dev
```

Open `http://localhost:3000` (or `PORT=3001 npm run dev` if port 3000 is in use).

## Performance & Accessibility

- Single `requestAnimationFrame` callback scheduled by passive scroll listeners; canvas repaints only on frame index change or resize.
- `devicePixelRatio` capped at `2` with `alpha: false` 2D context and `createImageBitmap` decoding (`Image.decode()` fallback).
- Bounded 6-worker preload queue with progress indicator and retry handling.
- `prefers-reduced-motion: reduce` defaults to the static final frame (`240`) with an explicit **Enable scroll animation** opt-in button.
- Production `Cache-Control: public, max-age=31536000, immutable` for frame assets via [`vercel.json`](vercel.json) and gzip compression in [`server.mjs`](server.mjs).

## Deployment

Configured for static deployment on **Vercel** (`outputDirectory: "dist"` in [`vercel.json`](vercel.json)).
