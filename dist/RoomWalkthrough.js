/**
 * Buyut.com — Section 4: Immersive Room Walkthrough with Scroll-Synchronised Trust Messages.
 *
 * Edit `WALKTHROUGH_CONFIG` below to adjust:
 * - DESKTOP_SCROLL_HEIGHT_VH / MOBILE_SCROLL_HEIGHT_VH: pinned scroll distance
 * - messages: trust message copy and local scroll-progress intervals
 */
export const WALKTHROUGH_CONFIG = {
  DESKTOP_SCROLL_HEIGHT_VH: 420,
  MOBILE_SCROLL_HEIGHT_VH: 340,
  TOTAL_FRAMES: 600,
  MAX_CACHE: 24,
  MAX_CONCURRENT: 3,

  messages: [
    {
      title: 'Your home. Understood.',
      detail: 'Thoughtful interiors begin with understanding how you live.',
      stillFrame: 30,
      inStart: 0.03,
      inEnd: 0.09,
      outStart: 0.21,
      outEnd: 0.26
    },
    {
      title: 'Designed around your life.',
      detail: 'Your routines, your taste, your space—considered together.',
      stillFrame: 210,
      inStart: 0.28,
      inEnd: 0.34,
      outStart: 0.46,
      outEnd: 0.51
    },
    {
      title: 'Every detail has a purpose.',
      detail: 'Materials, lighting and layout brought together with care.',
      stillFrame: 380,
      inStart: 0.53,
      inEnd: 0.59,
      outStart: 0.71,
      outEnd: 0.76
    },
    {
      title: 'Feel at home in every detail.',
      detail: 'Discover a designer who shares your vision.',
      stillFrame: 560,
      inStart: 0.78,
      inEnd: 0.84,
      outStart: 0.94,
      outEnd: 0.99
    }
  ]
};

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;

export class RoomWalkthrough extends HTMLElement {
  connectedCallback() {
    this.attachShadowOnce();
    this.controller = new AbortController();
    this.cache = new Map();
    this.loading = new Set();
    this.failed = new Set();
    this.frameIds = [];
    this.targetPos = 0;
    this.drawnFrame = -1;
    this.lastProgress = -1;
    this.active = false;
    this.resized = true;
    this.motionOverride = false;
    this.raf = 0;
    this.generation = (this.generation || 0) + 1;

    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.mobile = matchMedia('(max-width: 767px)');
    this.root = this.shadowRoot;
    this.track = this.root.querySelector('.track');
    this.stage = this.root.querySelector('.stage');
    this.canvas = this.root.querySelector('canvas');
    this.context = this.canvas.getContext('2d', { alpha: false });
    this.scrim = this.root.querySelector('.shade');
    this.messageEls = Array.from(this.root.querySelectorAll('.message'));
    this.statusEl = this.root.querySelector('.status');
    this.retryBtn = this.root.querySelector('.retry');
    this.optInBtn = this.root.querySelector('.opt-in');
    this.progressBar = this.root.querySelector('.progress span');
    this.base = this.getAttribute('frames-path') || './frames-rooms';

    this.isReduced = () => this.motion.matches && !this.motionOverride;

    this.retryBtn.addEventListener(
      'click',
      () => {
        this.failed.clear();
        this.statusEl.textContent = 'Preparing walkthrough…';
        this.retryBtn.hidden = true;
        this.pump();
      },
      { signal: this.controller.signal }
    );

    this.optInBtn?.addEventListener(
      'click',
      () => {
        this.motionOverride = true;
        this.configure();
      },
      { signal: this.controller.signal }
    );

    this.schedule = () => {
      if (!this.raf && this.active && !this.isReduced() && !document.hidden) {
        this.raf = requestAnimationFrame(() => {
          this.raf = 0;
          this.update();
        });
      }
    };

    this.configure = () => {
      const reduced = this.isReduced();
      const isMobile = this.mobile.matches;
      this.toggleAttribute('static', reduced);

      // Desktop uses all 600 frames; mobile (<768px) uses every 2nd frame (0, 2, ..., 598, 599)
      const nextIds = isMobile
        ? Array.from({ length: Math.ceil(WALKTHROUGH_CONFIG.TOTAL_FRAMES / 2) }, (_, i) => i * 2)
        : Array.from({ length: WALKTHROUGH_CONFIG.TOTAL_FRAMES }, (_, i) => i);
      if (nextIds[nextIds.length - 1] !== WALKTHROUGH_CONFIG.TOTAL_FRAMES - 1) {
        nextIds.push(WALKTHROUGH_CONFIG.TOTAL_FRAMES - 1);
      }

      const idsChanged =
        nextIds.length !== this.frameIds.length || nextIds[1] !== this.frameIds[1];
      if (idsChanged) {
        this.generation++;
        this.loading.clear();
        this.failed.clear();
        this.cache.forEach((img) => img?.close?.());
        this.cache.clear();
        this.drawnFrame = -1;
        this.frameIds = nextIds;
      }

      const attrVh = isMobile
        ? Number(this.getAttribute('mobile-scroll-vh'))
        : Number(this.getAttribute('scroll-vh'));
      const fallbackVh = isMobile
        ? WALKTHROUGH_CONFIG.MOBILE_SCROLL_HEIGHT_VH
        : WALKTHROUGH_CONFIG.DESKTOP_SCROLL_HEIGHT_VH;
      this.style.setProperty('--scroll-height', `${attrVh > 120 ? attrVh : fallbackVh}vh`);

      if (reduced) {
        this.root.querySelectorAll('.still').forEach((img, idx) => {
          const msg = WALKTHROUGH_CONFIG.messages[idx];
          if (msg) img.src = this.url(msg.stillFrame);
        });
      } else {
        this.resize();
        this.update();
      }
    };

    this.resize = () => {
      this.resized = true;
      this.lastProgress = -1;
      this.schedule();
    };

    window.addEventListener('scroll', this.schedule, {
      passive: true,
      capture: true,
      signal: this.controller.signal
    });
    window.addEventListener('resize', this.resize, {
      passive: true,
      signal: this.controller.signal
    });
    window.visualViewport?.addEventListener('resize', this.resize, {
      passive: true,
      signal: this.controller.signal
    });
    document.addEventListener('visibilitychange', this.schedule, {
      signal: this.controller.signal
    });
    this.motion.addEventListener('change', this.configure, {
      signal: this.controller.signal
    });
    this.mobile.addEventListener('change', this.configure, {
      signal: this.controller.signal
    });

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(this.stage);

    this.intersection = new IntersectionObserver(
      (entries) => {
        this.active = entries[0].isIntersecting;
        if (this.active) this.schedule();
      },
      { rootMargin: '80% 0px' }
    );
    this.intersection.observe(this);

    this.configure();
  }

  url(frame) {
    return `${this.base}/${String(frame).padStart(4, '0')}.webp`;
  }

  update() {
    if (!this.isConnected || this.isReduced()) return;
    const distance = Math.max(1, this.track.offsetHeight - this.stage.offsetHeight);
    const progress = clamp(-this.track.getBoundingClientRect().top / distance);

    this.targetPos = Math.round(progress * (this.frameIds.length - 1));
    this.renderFrame();

    if (progress !== this.lastProgress || this.resized) {
      this.renderMessages(progress);
      this.lastProgress = progress;
    }

    this.pump();
  }

  findNearestCachedPos(targetPos) {
    const targetFrame = this.frameIds[targetPos];
    if (this.cache.has(targetFrame)) return targetPos;
    for (let offset = 1; offset < this.frameIds.length; offset++) {
      const prev = targetPos - offset;
      if (prev >= 0 && this.cache.has(this.frameIds[prev])) return prev;
      const next = targetPos + offset;
      if (next < this.frameIds.length && this.cache.has(this.frameIds[next])) return next;
    }
    return -1;
  }

  pump() {
    if (!this.isConnected || !this.active || this.isReduced() || document.hidden) return;

    // Prioritize the frame nearest the latest scroll position, plus adjacent lookahead
    const offsets = [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6];
    for (const offset of offsets) {
      if (this.loading.size >= WALKTHROUGH_CONFIG.MAX_CONCURRENT) break;
      const pos = clamp(this.targetPos + offset, 0, this.frameIds.length - 1);
      const frame = this.frameIds[pos];
      if (this.cache.has(frame) || this.loading.has(frame) || this.failed.has(frame)) continue;

      this.loading.add(frame);
      const generation = this.generation;
      const image = new Image();
      image.decoding = 'async';
      image.src = this.url(frame);

      image
        .decode()
        .then(() => {
          if (generation !== this.generation || !this.isConnected) return;
          this.cache.set(frame, image);

          const targetFrame = this.frameIds[this.targetPos] ?? 0;
          while (this.cache.size > WALKTHROUGH_CONFIG.MAX_CACHE) {
            let farthestKey = null;
            let maxDist = -1;
            for (const key of this.cache.keys()) {
              const d = Math.abs(key - targetFrame);
              if (d > maxDist) {
                maxDist = d;
                farthestKey = key;
              }
            }
            if (farthestKey === null) break;
            this.cache.delete(farthestKey);
          }

          this.schedule();
        })
        .catch(() => {
          if (generation === this.generation) this.failed.add(frame);
        })
        .finally(() => {
          if (generation !== this.generation) return;
          this.loading.delete(frame);
          const currentTargetFrame = this.frameIds[this.targetPos];
          const targetFailed = this.failed.has(currentTargetFrame) && this.cache.size === 0;
          this.retryBtn.hidden = !targetFailed;
          if (targetFailed) {
            this.statusEl.textContent = 'Frame failed to load.';
          }
          this.pump();
        });
    }
  }

  renderFrame() {
    const resolvedPos = this.findNearestCachedPos(this.targetPos);
    if (resolvedPos < 0) return;

    const frame = this.frameIds[resolvedPos];
    const image = this.cache.get(frame);
    if (!image) return;
    if (frame === this.drawnFrame && !this.resized) return;

    const rect = this.stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.resized) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.context.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.resized = false;
    }

    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    const scale = Math.max(w / iw, h / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;

    this.context.drawImage(image, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
    this.drawnFrame = frame;
    this.canvas.dataset.frame = String(frame);

    if (this.statusEl.textContent) {
      this.statusEl.textContent = '';
      this.retryBtn.hidden = true;
    }
  }

  renderMessages(progress) {
    this.progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;

    let maxOpacity = 0;
    WALKTHROUGH_CONFIG.messages.forEach((cfg, idx) => {
      const container = this.messageEls[idx];
      if (!container) return;
      const titleEl = container.querySelector('.msg-title');
      const detailEl = container.querySelector('.msg-detail');

      let titleOpacity = 0;
      let titleY = 20;
      let titleScale = 0.97;

      let detailOpacity = 0;
      let detailY = 14;

      if (progress >= cfg.inStart && progress < cfg.inEnd) {
        const local = clamp((progress - cfg.inStart) / (cfg.inEnd - cfg.inStart));
        const tEase = easeOutCubic(local);
        titleOpacity = tEase;
        titleY = 20 * (1 - tEase);
        titleScale = 0.97 + 0.03 * tEase;

        // Supporting line trails slightly after the title
        const dEase = easeOutCubic(clamp((local - 0.22) / 0.78));
        detailOpacity = dEase;
        detailY = 14 * (1 - dEase);
      } else if (progress >= cfg.inEnd && progress <= cfg.outStart) {
        titleOpacity = 1;
        titleY = 0;
        titleScale = 1;
        detailOpacity = 1;
        detailY = 0;
      } else if (progress > cfg.outStart && progress <= cfg.outEnd) {
        const outEase = easeInCubic(clamp((progress - cfg.outStart) / (cfg.outEnd - cfg.outStart)));
        titleOpacity = 1 - outEase;
        titleY = -12 * outEase;
        titleScale = 1;
        detailOpacity = 1 - outEase;
        detailY = -10 * outEase;
      }

      if (titleOpacity > maxOpacity) maxOpacity = titleOpacity;

      const visible = titleOpacity > 0.001;
      container.style.visibility = visible ? 'visible' : 'hidden';

      titleEl.style.opacity = titleOpacity.toFixed(3);
      titleEl.style.transform = `translate3d(0, ${titleY.toFixed(1)}px, 0) scale(${titleScale.toFixed(4)})`;

      detailEl.style.opacity = detailOpacity.toFixed(3);
      detailEl.style.transform = `translate3d(0, ${detailY.toFixed(1)}px, 0)`;
    });

    this.scrim.style.opacity = (0.35 + maxOpacity * 0.65).toFixed(3);
  }

  disconnectedCallback() {
    this.generation++;
    this.controller?.abort();
    this.resizeObserver?.disconnect();
    this.intersection?.disconnect();
    cancelAnimationFrame(this.raf);
    this.cache?.forEach((img) => img?.close?.());
    this.cache?.clear();
  }

  attachShadowOnce() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: 'open' }).innerHTML = `
<style>
  :host {
    display: block;
    background: #141712;
    color: #f4ead9;
    --scroll-height: ${WALKTHROUGH_CONFIG.DESKTOP_SCROLL_HEIGHT_VH}vh;
    font-family: Arial, sans-serif;
  }
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  button:focus-visible { outline: 2px solid #e6dcc8; outline-offset: 4px; }

  .track {
    height: var(--scroll-height);
    background: #141712;
  }
  .stage {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100dvh;
    min-height: 100svh;
    overflow: hidden;
    background: #141712;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .shade {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(0deg, rgba(10, 14, 10, 0.78) 0%, rgba(10, 14, 10, 0.3) 36%, transparent 64%);
  }

  .messages {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
  }
  .message {
    position: absolute;
    left: max(48px, env(safe-area-inset-left));
    right: max(48px, env(safe-area-inset-right));
    bottom: max(54px, env(safe-area-inset-bottom));
    max-width: 680px;
    visibility: hidden;
  }
  .msg-title {
    margin: 0 0 12px;
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
    font-weight: 400;
    font-size: clamp(34px, 4.8vw, 68px);
    line-height: 1.04;
    letter-spacing: -0.02em;
    color: #faf7f0;
    text-shadow: 0 2px 24px rgba(0, 0, 0, 0.52);
    transform-origin: left bottom;
    will-change: transform, opacity;
  }
  .msg-detail {
    margin: 0;
    font-family: Arial, sans-serif;
    font-size: clamp(15px, 1.25vw, 18px);
    line-height: 1.55;
    color: rgba(244, 234, 217, 0.9);
    max-width: 500px;
    text-shadow: 0 1px 14px rgba(0, 0, 0, 0.55);
    will-change: transform, opacity;
  }

  .progress {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: rgba(255, 255, 255, 0.14);
    z-index: 3;
    pointer-events: none;
  }
  .progress span {
    display: block;
    height: 100%;
    background: #d3ba82;
    transform: scaleX(0);
    transform-origin: left;
  }

  .feedback {
    position: absolute;
    top: max(24px, env(safe-area-inset-top));
    left: max(24px, env(safe-area-inset-left));
    z-index: 4;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .status:not(:empty) {
    background: rgba(18, 22, 16, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    padding: 8px 14px;
    font-size: 12px;
    letter-spacing: 0.08em;
    color: #e6d7ba;
  }
  button {
    border: 1px solid rgba(255, 255, 255, 0.35);
    border-radius: 999px;
    padding: 10px 18px;
    min-height: 44px;
    background: rgba(244, 234, 217, 0.95);
    color: #141712;
    font-size: 13px;
    cursor: pointer;
  }

  /* Reduced motion static gallery */
  .gallery {
    display: none;
    padding: clamp(48px, 6vw, 84px) max(24px, 6vw);
    gap: 44px;
    max-width: 1240px;
    margin: 0 auto;
  }
  .gallery-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(244, 234, 217, 0.16);
  }
  .gallery-note {
    font-size: 13px;
    color: rgba(244, 234, 217, 0.78);
  }
  .gallery-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 32px;
  }
  .gallery article h2 {
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
    font-weight: 400;
    font-size: clamp(26px, 3vw, 36px);
    line-height: 1.1;
    margin: 16px 0 10px;
  }
  .gallery article p {
    margin: 0;
    font-size: 15px;
    line-height: 1.55;
    color: rgba(244, 234, 217, 0.86);
  }
  .still {
    width: 100%;
    aspect-ratio: 848 / 478;
    object-fit: cover;
    border-radius: 12px;
    display: block;
    background: #1d2119;
  }

  :host([static]) .track { display: none; }
  :host([static]) .gallery { display: grid; }

  @media (max-width: 767px) {
    .message {
      left: max(20px, env(safe-area-inset-left));
      right: max(20px, env(safe-area-inset-right));
      bottom: max(36px, env(safe-area-inset-bottom));
    }
    .msg-title {
      font-size: clamp(30px, 9vw, 44px);
    }
    .msg-detail {
      font-size: 15px;
    }
  }
  @media (max-height: 550px) and (min-width: 768px) {
    .message { bottom: 32px; }
    .msg-title { font-size: 36px; }
  }
</style>

<section class="track" aria-label="Immersive room walkthrough">
  <div class="stage">
    <canvas role="img" aria-label="Architectural room walkthrough"></canvas>
    <div class="shade"></div>
    <div class="feedback">
      <span class="status" role="status" aria-live="polite">Preparing walkthrough…</span>
      <button type="button" class="retry" hidden>Retry</button>
    </div>
    <div class="messages">
      ${WALKTHROUGH_CONFIG.messages
        .map(
          (m) => `
        <div class="message">
          <h2 class="msg-title">${m.title}</h2>
          <p class="msg-detail">${m.detail}</p>
        </div>`
        )
        .join('')}
    </div>
    <div class="progress" aria-hidden="true"><span></span></div>
  </div>
</section>

<section class="gallery" aria-label="Room walkthrough summary">
  <div class="gallery-header">
    <span class="gallery-note">Reduced motion is active. Showing representative interior views.</span>
    <button type="button" class="opt-in">Enable scroll walkthrough</button>
  </div>
  <div class="gallery-grid">
    ${WALKTHROUGH_CONFIG.messages
      .map(
        (m) => `
      <article>
        <img class="still" loading="lazy" alt="${m.title} — ${m.detail}">
        <h2>${m.title}</h2>
        <p>${m.detail}</p>
      </article>`
      )
      .join('')}
  </div>
</section>`;
  }
}

if (!customElements.get('room-walkthrough')) {
  customElements.define('room-walkthrough', RoomWalkthrough);
}
