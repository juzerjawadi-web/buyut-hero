/**
 * Buyut.com — Coordinated scroll-controlled hero component.
 *
 * Edit `TIMELINE` below to adjust:
 * - SCROLL_HEIGHT_VH: total pinned scroll duration on desktop >=768px (default 600)
 * - MOBILE_SCROLL_HEIGHT_VH: total pinned scroll duration on mobile <768px (default 600)
 * - irisStart / irisEnd: circular iris reveal interval
 * - sequenceStart / sequenceEnd: image-sequence playback interval
 * - captions: the three editorial statements and their enter/hold/exit intervals
 */
export const TIMELINE = {
  SCROLL_HEIGHT_VH: 600,
  MOBILE_SCROLL_HEIGHT_VH: 600,

  // 0%–7%: Black intro | 7%–22%: Circular iris reveal
  irisStart: 0.07,
  irisEnd: 0.22,
  centerFadeStart: 0.13,
  centerFadeEnd: 0.21,
  hintFadeStart: 0.07,
  hintFadeEnd: 0.13,

  // 22%–92%: Image sequence plays from first frame to last | 92%–100%: Hold final frame
  sequenceStart: 0.22,
  sequenceEnd: 0.92,

  // Editorial statements shown one at a time during the sequence
  captions: [
    {
      text: 'Every space begins with possibility.',
      inStart: 0.28,
      inEnd: 0.33,
      outStart: 0.41,
      outEnd: 0.46
    },
    {
      text: 'Your vision, taking shape.',
      inStart: 0.50,
      inEnd: 0.55,
      outStart: 0.63,
      outEnd: 0.68
    },
    {
      text: 'A place to call yours.',
      inStart: 0.72,
      inEnd: 0.77,
      outStart: 0.84,
      outEnd: 0.89
    }
  ]
};

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;

export class ScrollHero extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    root.innerHTML = `
<style>
  :host {
    display: block;
    background: #000000;
    color: #ffffff;
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
  }
  *, *::before, *::after { box-sizing: border-box; }
  button:focus-visible { outline: 2px solid #e6dcc8; outline-offset: 4px; }

  .track {
    height: ${TIMELINE.SCROLL_HEIGHT_VH}vh;
    background: #000000;
  }
  .stage {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100dvh;
    min-height: 100svh;
    overflow: hidden;
    background: #000000;
  }

  /* Canvas sits beneath typography and is clipped by the circular iris */
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    clip-path: circle(0px at 50% 50%);
    will-change: clip-path;
  }

  /* Subtle local contrast vignette for editorial captions */
  .caption-scrim {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(0deg, rgba(0, 0, 0, 0.42) 0%, transparent 45%);
    opacity: 0;
  }

  .wordmark {
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
    font-weight: 400;
    text-transform: uppercase;
    color: #ffffff;
    user-select: none;
    opacity: 0;
    transition: opacity 0.2s ease;
  }
  .fonts-ready .wordmark {
    opacity: 1;
  }

  /* Top-left persistent BUYUT wordmark */
  .logo-corner {
    position: absolute;
    top: max(40px, env(safe-area-inset-top));
    left: max(40px, env(safe-area-inset-left));
    z-index: 4;
    font-size: clamp(18px, 1.5vw, 24px);
    letter-spacing: 0.22em;
    line-height: 1;
    text-shadow: 0 2px 18px rgba(0, 0, 0, 0.55), 0 1px 4px rgba(0, 0, 0, 0.75);
    pointer-events: none;
  }

  /* Large centred opening BUYUT wordmark */
  .logo-center {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  .logo-center span {
    font-size: clamp(44px, 10vw, 148px);
    letter-spacing: 0.24em;
    padding-left: 0.24em;
    line-height: 1;
    white-space: nowrap;
    transform-origin: center center;
  }

  /* Editorial captions */
  .captions {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    display: flex;
    align-items: flex-end;
    justify-content: flex-start;
    padding: 0 max(48px, env(safe-area-inset-right)) max(56px, env(safe-area-inset-bottom)) max(48px, env(safe-area-inset-left));
  }
  .caption {
    position: absolute;
    left: max(48px, env(safe-area-inset-left));
    right: max(48px, env(safe-area-inset-right));
    bottom: max(58px, env(safe-area-inset-bottom));
    max-width: 680px;
    margin: 0;
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
    font-weight: 400;
    font-size: clamp(28px, 3.8vw, 56px);
    line-height: 1.12;
    letter-spacing: -0.01em;
    color: #faf7f0;
    text-shadow: 0 2px 24px rgba(0, 0, 0, 0.55), 0 1px 6px rgba(0, 0, 0, 0.65);
    opacity: 0;
    visibility: hidden;
    transform: translate3d(0, 60px, 0);
  }

  /* Bottom scroll hint */
  .hint {
    position: absolute;
    left: 50%;
    bottom: max(28px, env(safe-area-inset-bottom));
    transform: translateX(-50%);
    z-index: 3;
    font-family: Arial, sans-serif;
    font-size: 11px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.72);
    pointer-events: none;
    white-space: nowrap;
  }
  .hint[hidden] { display: none; }

  /* Minimal loading status on the black intro */
  .loading {
    position: absolute;
    left: 50%;
    bottom: max(28px, env(safe-area-inset-bottom));
    transform: translateX(-50%);
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    font-family: Arial, sans-serif;
    text-align: center;
  }
  .loading[hidden] { display: none; }
  .loading small {
    color: rgba(255, 255, 255, 0.68);
    font-size: 12px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  button {
    border: 1px solid rgba(255, 255, 255, 0.35);
    border-radius: 999px;
    padding: 11px 20px;
    min-height: 44px;
    background: rgba(255, 255, 255, 0.94);
    color: #0d0d0d;
    font-family: Arial, sans-serif;
    font-size: 13px;
    letter-spacing: 0.04em;
    cursor: pointer;
  }

  /* Reduced motion static state */
  .static .track { height: 100svh !important; }
  .static .hint { display: none; }
  .static .logo-center { display: none; }
  .motion-note {
    position: absolute;
    bottom: max(24px, env(safe-area-inset-bottom));
    left: max(20px, env(safe-area-inset-left));
    right: max(20px, env(safe-area-inset-right));
    margin: 0 auto;
    max-width: 560px;
    z-index: 4;
    background: rgba(14, 14, 14, 0.88);
    backdrop-filter: blur(8px);
    padding: 12px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 12px;
    font-family: Arial, sans-serif;
    font-size: 13px;
    color: #f4f1ea;
  }
  .motion-note[hidden] { display: none; }
  .motion-note button { flex-shrink: 0; }

  @media (max-width: 767px) {
    .logo-corner {
      top: max(20px, env(safe-area-inset-top));
      left: max(20px, env(safe-area-inset-left));
      font-size: 16px;
      letter-spacing: 0.2em;
    }
    .logo-center span {
      font-size: clamp(34px, 12.5vw, 64px);
      letter-spacing: 0.18em;
      padding-left: 0.18em;
    }
    .caption {
      left: max(20px, env(safe-area-inset-left));
      right: max(20px, env(safe-area-inset-right));
      bottom: max(44px, env(safe-area-inset-bottom));
      font-size: clamp(24px, 7.2vw, 36px);
    }
    .motion-note {
      flex-direction: column;
      align-items: start;
    }
  }
</style>

<div class="shell">
  <section class="track" aria-label="Buyut.com architectural transformation">
    <div class="stage">
      <canvas role="img" aria-label="An empty architectural space transforms into a furnished interior"></canvas>
      <div class="caption-scrim"></div>

      <div class="logo-corner wordmark" aria-label="BUYUT">BUYUT</div>
      <div class="logo-center wordmark" aria-hidden="true"><span>BUYUT</span></div>

      <div class="captions">
        ${TIMELINE.captions.map((c) => `<p class="caption">${c.text}</p>`).join('')}
      </div>

      <div class="hint" hidden>Scroll to explore</div>

      <div class="motion-note" hidden>
        <span>Reduced motion is active. Showing a static interior frame.</span>
        <button type="button">Enable scroll animation</button>
      </div>

      <div class="loading" role="status" aria-live="polite" hidden>
        <small></small>
        <button type="button" hidden>Retry</button>
      </div>
    </div>
  </section>
</div>`;

    const $ = (s) => root.querySelector(s);
    const $$ = (s) => Array.from(root.querySelectorAll(s));
    const shell = $('.shell');
    const track = $('.track');
    const stage = $('.stage');
    const canvas = $('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const scrimEl = $('.caption-scrim');
    const centerWrap = $('.logo-center');
    const centerWord = $('.logo-center span');
    const captionEls = $$('.caption');
    const hintEl = $('.hint');
    const loadingEl = $('.loading');
    const loadingText = $('.loading small');
    const retryBtn = $('.loading button');
    const motionNote = $('.motion-note');
    const motionBtn = $('.motion-note button');

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = matchMedia('(max-width: 767px)');
    let motionOverride = false;
    const isReduced = () => motion.matches && !motionOverride;

    const total = 240;
    const desktopBase = this.getAttribute('frames-path') || './frames-webp';
    const mobileBase = this.getAttribute('mobile-frames-path') || './frames-mobile-webp';
    const fallbackBase = this.getAttribute('fallback-path') || './frames';

    // Mobile (<768px) uses its own independent 121-frame portrait sequence (1, 3, 5, ..., 239, 240).
    // Desktop (>=768px) uses all 240 landscape frames (1..240).
    const getFrameIds = (isMobile, reduced) => {
      if (reduced) return [total];
      if (!isMobile) return Array.from({ length: total }, (_, i) => i + 1);
      const ids = [];
      for (let id = 1; id <= total; id += 2) ids.push(id);
      if (ids[ids.length - 1] !== total) ids.push(total);
      return ids;
    };

    const getTrackVh = (isMobile) => {
      const attr = isMobile ? this.getAttribute('mobile-scroll-vh') : this.getAttribute('scroll-vh');
      const fallback = isMobile ? TIMELINE.MOBILE_SCROLL_HEIGHT_VH : TIMELINE.SCROLL_HEIGHT_VH;
      return Math.max(150, Number(attr) || fallback);
    };

    const applyTrackHeight = () => {
      track.style.height = `${getTrackVh(mobile.matches)}vh`;
    };
    applyTrackHeight();

    const clamp01 = (v, fallback = 0.5) => {
      const n = Number(v);
      return Number.isFinite(n) ? clamp(n, 0, 1) : fallback;
    };

    let frames = [];
    let idsForRender = [];
    let ready = false;
    let raf = 0;
    let lastFrameIndex = -1;
    let lastProgress = -1;
    let maxRadius = 0;
    let generation = 0;
    let disposed = false;
    let resized = true;
    let controller;

    // Wait for display serif font before revealing BUYUT to prevent font swap
    Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 1200))
    ]).then(() => {
      if (!disposed) shell.classList.add('fonts-ready');
    });

    const updateMaxRadius = () => {
      const w = stage.clientWidth || window.innerWidth;
      const h = stage.clientHeight || window.innerHeight;
      maxRadius = Math.hypot(w, h) / 2 + 4;
    };
    updateMaxRadius();

    const closeFrames = () => {
      frames.forEach((f) => f?.close?.());
      frames = [];
    };

    const findNearestFrame = (targetIndex) => {
      if (frames[targetIndex]) return targetIndex;
      for (let offset = 1; offset < frames.length; offset++) {
        if (targetIndex - offset >= 0 && frames[targetIndex - offset]) return targetIndex - offset;
        if (targetIndex + offset < frames.length && frames[targetIndex + offset]) return targetIndex + offset;
      }
      return -1;
    };

    const drawCanvasFrame = (frameIndex) => {
      const resolvedIndex = findNearestFrame(frameIndex);
      if (resolvedIndex < 0) return;
      if (resolvedIndex === lastFrameIndex && !resized) return;
      const image = frames[resolvedIndex];
      if (!image) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;

      if (resized) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        updateMaxRadius();
        resized = false;
      }

      const ax = clamp01(
        mobile.matches ? (this.getAttribute('mobile-align-x') ?? this.getAttribute('align-x')) : this.getAttribute('align-x'),
        0.5
      );
      const ay = clamp01(
        mobile.matches ? (this.getAttribute('mobile-align-y') ?? this.getAttribute('align-y')) : this.getAttribute('align-y'),
        0.5
      );

      const iw = image.width || image.naturalWidth;
      const ih = image.height || image.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;

      ctx.drawImage(image, (w - drawW) * ax, (h - drawH) * ay, drawW, drawH);
      canvas.dataset.frame = String(idsForRender[resolvedIndex]);
      lastFrameIndex = resolvedIndex;
    };

    const updateOverlays = (p) => {
      if (isReduced()) {
        canvas.style.clipPath = `circle(${maxRadius}px at 50% 50%)`;
        centerWrap.style.opacity = '0';
        centerWrap.style.visibility = 'hidden';
        scrimEl.style.opacity = '0';
        captionEls.forEach((el) => {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
        });
        return;
      }

      // 1. Circular iris reveal (7% -> 22%)
      const irisP = clamp((p - TIMELINE.irisStart) / (TIMELINE.irisEnd - TIMELINE.irisStart));
      const radius = easeOutCubic(irisP) * maxRadius;
      canvas.style.clipPath = `circle(${radius.toFixed(1)}px at 50% 50%)`;

      // 2. Central BUYUT fade out & subtle scale (13% -> 21%)
      const centerFade = clamp((p - TIMELINE.centerFadeStart) / (TIMELINE.centerFadeEnd - TIMELINE.centerFadeStart));
      const centerOpacity = 1 - easeInCubic(centerFade);
      const centerScale = 1 + centerFade * 0.04;
      centerWrap.style.opacity = centerOpacity.toFixed(3);
      centerWrap.style.visibility = centerOpacity <= 0.001 ? 'hidden' : 'visible';
      centerWord.style.transform = `scale(${centerScale.toFixed(4)})`;

      // 3. Scroll hint fade out (7% -> 13%)
      const hintFade = clamp((p - TIMELINE.hintFadeStart) / (TIMELINE.hintFadeEnd - TIMELINE.hintFadeStart));
      const hintOpacity = 1 - hintFade;
      hintEl.style.opacity = hintOpacity.toFixed(3);
      hintEl.hidden = hintOpacity <= 0.001;

      // 4. Editorial captions (enter from +60px, hold at 0, exit to -60px)
      let maxCaptionOpacity = 0;
      TIMELINE.captions.forEach((cfg, idx) => {
        const el = captionEls[idx];
        if (!el) return;

        let opacity = 0;
        let y = 60;

        if (p >= cfg.inStart && p < cfg.inEnd) {
          const t = easeOutCubic(clamp((p - cfg.inStart) / (cfg.inEnd - cfg.inStart)));
          opacity = t;
          y = 60 * (1 - t);
        } else if (p >= cfg.inEnd && p <= cfg.outStart) {
          opacity = 1;
          y = 0;
        } else if (p > cfg.outStart && p <= cfg.outEnd) {
          const t = easeInCubic(clamp((p - cfg.outStart) / (cfg.outEnd - cfg.outStart)));
          opacity = 1 - t;
          y = -60 * t;
        }

        if (opacity > maxCaptionOpacity) maxCaptionOpacity = opacity;
        el.style.opacity = opacity.toFixed(3);
        el.style.visibility = opacity <= 0.001 ? 'hidden' : 'visible';
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });

      scrimEl.style.opacity = maxCaptionOpacity.toFixed(3);
    };

    const render = () => {
      raf = 0;
      if (!ready || disposed) return;

      const rect = track.getBoundingClientRect();
      const distance = -rect.top;
      const maxScroll = Math.max(1, track.offsetHeight - stage.offsetHeight);
      const p = isReduced() ? 1 : clamp(distance / maxScroll);

      // Sequence plays from 22% -> 92% of master progress; holds frame 0 before 22% and final frame after 92%
      const sequenceProgress = isReduced()
        ? 1
        : clamp((p - TIMELINE.sequenceStart) / (TIMELINE.sequenceEnd - TIMELINE.sequenceStart));
      const frameIndex = Math.min(
        frames.length - 1,
        Math.max(0, Math.round(sequenceProgress * (frames.length - 1)))
      );

      // Draw canvas only when frameIndex changes or canvas resizes
      drawCanvasFrame(frameIndex);

      // Update iris, wordmark, and caption styles whenever progress changes or resized
      if (p !== lastProgress || resized) {
        updateOverlays(p);
        lastProgress = p;
      }
    };

    const schedule = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(render);
    };

    const fetchFrame = async (id, isMobile, signal) => {
      const padded = String(id).padStart(3, '0');
      const primary = `${isMobile ? mobileBase : desktopBase}/ezgif-frame-${padded}.webp`;
      let response = await fetch(primary, { signal });
      if (!response.ok && !isMobile) {
        response = await fetch(`${fallbackBase}/ezgif-frame-${padded}.jpg`, { signal });
      }
      if (!response.ok) throw Error(`Frame ${id} failed to load`);
      const blob = await response.blob();
      try {
        return await createImageBitmap(blob);
      } catch {
        const url = URL.createObjectURL(blob);
        try {
          const img = new Image();
          img.src = url;
          await img.decode();
          return img;
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    };

    const load = async () => {
      const run = ++generation;
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;

      ready = false;
      lastFrameIndex = -1;
      lastProgress = -1;
      closeFrames();
      applyTrackHeight();

      shell.classList.toggle('static', isReduced());
      motionNote.hidden = !isReduced();
      hintEl.hidden = isReduced();
      loadingEl.hidden = true;
      retryBtn.hidden = true;

      const isMobile = mobile.matches;
      const ids = getFrameIds(isMobile, isReduced());

      idsForRender = ids;
      frames = new Array(ids.length);

      try {
        // Load first frame immediately and enable scroll right away (no loading % screen)
        const firstImage = await fetchFrame(ids[0], isMobile, signal);
        if (disposed || run !== generation || signal.aborted) {
          firstImage.close?.();
          return;
        }
        frames[0] = firstImage;
        ready = true;
        resized = true;
        schedule();

        // Stream remaining frames silently in the background
        let cursor = 1;
        await Promise.all(
          Array.from({ length: Math.min(8, Math.max(1, ids.length - 1)) }, async () => {
            while (cursor < ids.length) {
              const i = cursor++;
              const image = await fetchFrame(ids[i], isMobile, signal);
              if (disposed || run !== generation || signal.aborted) {
                image.close?.();
                return;
              }
              frames[i] = image;
              schedule();
            }
          })
        );
      } catch {
        if (run !== generation || disposed) return;
        controller.abort();
        closeFrames();
        loadingEl.hidden = false;
        loadingText.textContent = 'Connection error. Please retry.';
        retryBtn.hidden = false;
      }
    };

    const resize = () => {
      resized = true;
      updateMaxRadius();
      lastProgress = -1;
      schedule();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(stage);

    const onMotionOptIn = () => {
      motionOverride = true;
      load();
    };

    retryBtn.addEventListener('click', load);
    motionBtn.addEventListener('click', onMotionOptIn);
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    root.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', resize, { passive: true });
    window.visualViewport?.addEventListener('resize', resize, { passive: true });
    motion.addEventListener('change', load);
    mobile.addEventListener('change', load);

    this.cleanup = () => {
      disposed = true;
      generation++;
      controller?.abort();
      cancelAnimationFrame(raf);
      observer.disconnect();
      closeFrames();
      retryBtn.removeEventListener('click', load);
      motionBtn.removeEventListener('click', onMotionOptIn);
      window.removeEventListener('scroll', schedule, true);
      root.removeEventListener('scroll', schedule, true);
      window.visualViewport?.removeEventListener('resize', resize);
      window.removeEventListener('resize', resize);
      motion.removeEventListener('change', load);
      mobile.removeEventListener('change', load);
    };

    load();
  }

  disconnectedCallback() {
    this.cleanup?.();
  }
}

customElements.define('scroll-hero', ScrollHero);
