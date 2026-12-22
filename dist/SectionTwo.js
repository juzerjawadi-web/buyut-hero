/**
 * Buyut.com — Section 2 scroll-controlled sequence component.
 *
 * Desktop (>= 768px): Renders the 240-frame 1280x720 WebP sequence derived from
 *   `gemini_generated_video_da2740dc.mp4` (chosen over direct <video>.currentTime
 *   scrubbing because the source MP4 has a single I-frame at t=0 and 239 delta
 *   frames, which causes reverse-scroll seeking lag).
 * Mobile (< 768px): Preserves the existing 121-frame 540x960 portrait sequence.
 *
 * Edit `SECTION2_TIMELINE` below to adjust scroll distances and closing transition.
 */
export const SECTION2_TIMELINE = {
  DESKTOP_SCROLL_HEIGHT_VH: 320,
  MOBILE_SCROLL_HEIGHT_VH: 600,
  sequenceEnd: 0.78,
  holdEnd: 0.84,
  transitionStart: 0.84,
  transitionEnd: 0.96
};

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class SectionTwo extends HTMLElement {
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
    height: ${SECTION2_TIMELINE.DESKTOP_SCROLL_HEIGHT_VH}vh;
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
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }

  /* Pure black overlay for closing transition (84% -> 96%) */
  .blackout {
    position: absolute;
    inset: 0;
    background: #000000;
    opacity: 0;
    pointer-events: none;
    z-index: 2;
  }

  /* Closing BUYUT INTERIORS wordmark (above black overlay) */
  .closing-brand {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: grid;
    place-items: center;
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    padding: max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
  }
  .closing-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    transform-origin: center center;
    will-change: transform, opacity;
  }
  .closing-title {
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
    font-weight: 400;
    font-size: clamp(42px, 8.5vw, 120px);
    letter-spacing: 0.24em;
    padding-left: 0.24em;
    line-height: 1;
    color: #ffffff;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .closing-sub {
    margin-top: clamp(10px, 1.4vw, 18px);
    font-family: Arial, sans-serif;
    font-weight: 400;
    font-size: clamp(11px, 1.3vw, 17px);
    letter-spacing: 0.52em;
    padding-left: 0.52em;
    line-height: 1;
    color: rgba(255, 255, 255, 0.88);
    text-transform: uppercase;
    white-space: nowrap;
  }

  .loading {
    position: absolute;
    left: 50%;
    bottom: max(28px, env(safe-area-inset-bottom));
    transform: translateX(-50%);
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 10px 18px;
    border-radius: 999px;
    background: rgba(12, 12, 12, 0.82);
    border: 1px solid rgba(255, 255, 255, 0.2);
    backdrop-filter: blur(6px);
    font-family: Arial, sans-serif;
    text-align: center;
  }
  .loading[hidden] { display: none; }
  .loading small {
    color: rgba(255, 255, 255, 0.8);
    font-size: 11px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  button {
    border: 1px solid rgba(255, 255, 255, 0.35);
    border-radius: 999px;
    padding: 10px 18px;
    min-height: 44px;
    background: rgba(255, 255, 255, 0.94);
    color: #0d0d0d;
    font-family: Arial, sans-serif;
    font-size: 13px;
    cursor: pointer;
  }

  .static .track { height: 100svh !important; }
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
    .closing-title {
      font-size: clamp(34px, 11vw, 56px);
      letter-spacing: 0.2em;
      padding-left: 0.2em;
    }
    .closing-sub {
      font-size: clamp(10px, 2.8vw, 13px);
      letter-spacing: 0.42em;
      padding-left: 0.42em;
    }
    .motion-note {
      flex-direction: column;
      align-items: start;
    }
  }
</style>

<div class="shell">
  <section class="track" aria-label="Buyut Interiors showcase">
    <div class="stage">
      <canvas role="img" aria-label="Buyut Interiors architectural dining space sequence"></canvas>
      <div class="blackout"></div>
      <div class="closing-brand" aria-label="BUYUT INTERIORS">
        <div class="closing-inner">
          <div class="closing-title">BUYUT</div>
          <div class="closing-sub">INTERIORS</div>
        </div>
      </div>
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
    const shell = $('.shell');
    const track = $('.track');
    const stage = $('.stage');
    const canvas = $('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const blackoutEl = $('.blackout');
    const closingWrap = $('.closing-brand');
    const closingInner = $('.closing-inner');
    const loadingEl = $('.loading');
    const loadingText = $('.loading small');
    const retryBtn = $('.loading button');
    const motionNote = $('.motion-note');
    const motionBtn = $('.motion-note button');

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = matchMedia('(max-width: 767px)');
    let motionOverride = true;
    const isReduced = () => motion.matches && !motionOverride;

    const desktopTotal = 240;
    const mobileTotal = 241;
    const desktopBase = this.getAttribute('frames-path') || './frames-section2-desktop-webp';
    const mobileBase = this.getAttribute('mobile-frames-path') || './frames-section2-mobile-webp';

    const getTrackVh = (isMobile) => {
      const attr = isMobile ? this.getAttribute('mobile-scroll-vh') : this.getAttribute('scroll-vh');
      const fallback = isMobile
        ? SECTION2_TIMELINE.MOBILE_SCROLL_HEIGHT_VH
        : SECTION2_TIMELINE.DESKTOP_SCROLL_HEIGHT_VH;
      return Math.max(150, Number(attr) || fallback);
    };

    const applyTrackHeight = () => {
      track.style.height = `${getTrackVh(mobile.matches)}vh`;
    };
    applyTrackHeight();

    const getFrameIds = (isMobile, reduced) => {
      if (reduced) return [isMobile ? mobileTotal : desktopTotal];
      if (!isMobile) return Array.from({ length: desktopTotal }, (_, i) => i + 1);
      // Mobile preserves the existing 121-frame portrait sequence: 1, 3, 5, ..., 241
      const ids = [];
      for (let id = 1; id <= mobileTotal; id += 2) ids.push(id);
      if (ids[ids.length - 1] !== mobileTotal) ids.push(mobileTotal);
      return ids;
    };

    let frames = [];
    let idsForRender = [];
    let ready = false;
    let loadStarted = false;
    let raf = 0;
    let lastFrameIndex = -1;
    let lastProgress = -1;
    let generation = 0;
    let disposed = false;
    let resized = true;
    let controller;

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
        resized = false;
      }

      const iw = image.width || image.naturalWidth;
      const ih = image.height || image.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;

      ctx.drawImage(image, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
      canvas.dataset.frame = String(idsForRender[resolvedIndex]);
      lastFrameIndex = resolvedIndex;
    };

    const updateClosingTransition = (p) => {
      if (isReduced()) {
        blackoutEl.style.opacity = '0';
        closingWrap.style.opacity = '0';
        closingWrap.style.visibility = 'hidden';
        return;
      }

      const { transitionStart, transitionEnd } = SECTION2_TIMELINE;
      if (p < transitionStart) {
        blackoutEl.style.opacity = '0';
        closingWrap.style.opacity = '0';
        closingWrap.style.visibility = 'hidden';
        return;
      }

      const raw = clamp((p - transitionStart) / (transitionEnd - transitionStart));
      const blackOpacity = easeInOutCubic(raw);
      const moveEase = easeOutCubic(raw);
      const scale = 0.52 + moveEase * 0.48;
      const w = stage.clientWidth || window.innerWidth;
      const h = stage.clientHeight || window.innerHeight;
      const startX = -w * 0.18;
      const startY = -h * 0.22;
      const tx = startX * (1 - moveEase);
      const ty = startY * (1 - moveEase);

      blackoutEl.style.opacity = blackOpacity.toFixed(3);
      closingWrap.style.opacity = blackOpacity.toFixed(3);
      closingWrap.style.visibility = blackOpacity <= 0.001 ? 'hidden' : 'visible';
      closingInner.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    };

    const render = () => {
      raf = 0;
      if (!ready || disposed) return;

      const rect = track.getBoundingClientRect();
      const distance = -rect.top;
      const maxScroll = Math.max(1, track.offsetHeight - stage.offsetHeight);
      const p = isReduced() ? 0 : clamp(distance / maxScroll);

      const seqP = isReduced() ? 1 : clamp(p / SECTION2_TIMELINE.sequenceEnd);
      const frameIndex = Math.min(frames.length - 1, Math.max(0, Math.round(seqP * (frames.length - 1))));

      drawCanvasFrame(frameIndex);

      if (p !== lastProgress || resized) {
        updateClosingTransition(p);
        lastProgress = p;
      }
    };

    const schedule = () => {
      if (!raf && !disposed && ready) raf = requestAnimationFrame(render);
    };

    const fetchFrame = async (id, isMobile, signal) => {
      const padded = String(id).padStart(3, '0');
      const url = `${isMobile ? mobileBase : desktopBase}/ezgif-frame-${padded}.webp`;
      const response = await fetch(url, { signal });
      if (!response.ok) throw Error(`Section 2 frame ${id} failed to load`);
      const blob = await response.blob();
      try {
        return await createImageBitmap(blob);
      } catch {
        const objUrl = URL.createObjectURL(blob);
        try {
          const img = new Image();
          img.src = objUrl;
          await img.decode();
          return img;
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      }
    };

    const load = async () => {
      loadStarted = true;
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
      loadingEl.hidden = true;
      retryBtn.hidden = true;

      const isMobile = mobile.matches;
      const ids = getFrameIds(isMobile, isReduced());

      idsForRender = ids;
      frames = new Array(ids.length);

      try {
        const firstImage = await fetchFrame(ids[0], isMobile, signal);
        if (disposed || run !== generation || signal.aborted) {
          firstImage.close?.();
          return;
        }
        frames[0] = firstImage;
        ready = true;
        resized = true;
        schedule();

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
      lastProgress = -1;
      schedule();
    };

    const approachObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !loadStarted && !disposed) {
          approachObserver.disconnect();
          load();
        }
      },
      { rootMargin: '120% 0px' }
    );
    approachObserver.observe(this);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);

    const onMotionOptIn = () => {
      motionOverride = true;
      load();
    };

    const onEnvChange = () => {
      if (loadStarted) load();
      else {
        applyTrackHeight();
        shell.classList.toggle('static', isReduced());
        motionNote.hidden = !isReduced();
      }
    };

    retryBtn.addEventListener('click', load);
    motionBtn.addEventListener('click', onMotionOptIn);
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    root.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', resize, { passive: true });
    window.visualViewport?.addEventListener('resize', resize, { passive: true });
    motion.addEventListener('change', onEnvChange);
    mobile.addEventListener('change', onEnvChange);

    this.cleanup = () => {
      disposed = true;
      generation++;
      controller?.abort();
      cancelAnimationFrame(raf);
      approachObserver.disconnect();
      resizeObserver.disconnect();
      closeFrames();
      retryBtn.removeEventListener('click', load);
      motionBtn.removeEventListener('click', onMotionOptIn);
      window.removeEventListener('scroll', schedule, true);
      root.removeEventListener('scroll', schedule, true);
      window.visualViewport?.removeEventListener('resize', resize);
      window.removeEventListener('resize', resize);
      motion.removeEventListener('change', onEnvChange);
      mobile.removeEventListener('change', onEnvChange);
    };
  }

  disconnectedCallback() {
    this.cleanup?.();
  }
}

customElements.define('section-two', SectionTwo);
