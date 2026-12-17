/**
 * Buyut.com — Section 3: Warm brown kitchen design section with scroll-controlled stacking cards.
 *
 * Edit `SECTION3_CONFIG` below to customize:
 * - SCROLL_HEIGHT_VH: total scroll duration on desktop (default 340)
 * - MOBILE_CARD_SCROLL_VH: sticky card-stage scroll duration on mobile <768px (default 280)
 * - stackOffsetPx: vertical layered offset (px) for covered cards behind the active card
 * - cards: card content (note: `250+` is marked `isDemoMetric: true` as preview demo content)
 */
export const SECTION3_CONFIG = {
  SCROLL_HEIGHT_VH: 340,
  MOBILE_CARD_SCROLL_VH: 280,
  stackOffsetPx: 24,

  heading: 'Design that inspires',
  description: 'Discover the latest trends in interior design with our selection of creative and modern solutions.',
  ctaText: 'GET STARTED',
  ctaHref: '#enquiry',

  // Timeline intervals (local progress p in [0, 1])
  timeline: {
    c1InStart: 0.05,
    c1InEnd: 0.30,
    c2InStart: 0.30,
    c2InEnd: 0.55,
    c3InStart: 0.55,
    c3InEnd: 0.80
  },

  cards: [
    {
      id: 'experience',
      variant: 'brown',
      icon: 'check',
      heading: 'Excellent experience!',
      stars: 5,
      isDemoMetric: false
    },
    {
      id: 'aesthetics',
      variant: 'cream',
      icon: 'frame',
      heading: 'Modern aesthetics',
      description: 'Transform your space with a contemporary touch.',
      isDemoMetric: false
    },
    {
      id: 'projects',
      variant: 'brown',
      value: '250+',
      label: 'Projects completed',
      isDemoMetric: true // Preview demo figure; replace with verified data before production claims
    }
  ]
};

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

const ICONS = {
  check: `<svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
    <circle cx="21" cy="21" r="19" stroke="currentColor" stroke-width="2"/>
    <path d="M13.5 21.5L18.5 26.5L28.5 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  frame: `<svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
    <rect x="4" y="6" width="34" height="30" rx="5" stroke="currentColor" stroke-width="2"/>
    <rect x="9.5" y="11.5" width="23" height="19" rx="2" stroke="currentColor" stroke-width="1.6"/>
    <path d="M12.5 27L18 21.5L22 25.5L26 21L29.5 27" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="25" cy="16" r="1.8" fill="currentColor"/>
  </svg>`,
  star: `<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path d="M10 1.5L12.6 6.8L18.4 7.6L14.2 11.7L15.2 17.5L10 14.7L4.8 17.5L5.8 11.7L1.6 7.6L7.4 6.8L10 1.5Z"/>
  </svg>`
};

export class SectionThree extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const [c1, c2, c3] = SECTION3_CONFIG.cards;

    root.innerHTML = `
<style>
  :host {
    display: block;
    position: relative;
    background: #23140c;
    color: #f4ead9;
    font-family: Arial, sans-serif;
  }
  *, *::before, *::after { box-sizing: border-box; }
  a:focus-visible, button:focus-visible { outline: 2px solid #f4ead9; outline-offset: 4px; }

  .section-wrap {
    position: relative;
    background: #23140c;
  }

  /* Smooth blend from Section 2 pure black ending into warm kitchen */
  .top-seam {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 140px;
    background: linear-gradient(180deg, #000000 0%, rgba(0, 0, 0, 0) 100%);
    pointer-events: none;
    z-index: 2;
  }

  /* Desktop pinned track */
  .desktop-track {
    position: relative;
    height: ${SECTION3_CONFIG.SCROLL_HEIGHT_VH}vh;
  }
  .sticky-stage {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100dvh;
    min-height: 100svh;
    overflow: hidden;
    display: flex;
    align-items: center;
  }

  /* Clean kitchen background */
  .bg-media {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }
  .bg-media img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center center;
    display: block;
  }
  .bg-scrim {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    background: linear-gradient(90deg, rgba(20, 10, 5, 0.24) 0%, rgba(20, 10, 5, 0.06) 50%, transparent 100%);
  }

  /* Two-column desktop layout */
  .layout {
    position: relative;
    z-index: 3;
    width: 100%;
    max-width: 1320px;
    margin: 0 auto;
    padding: max(48px, env(safe-area-inset-top)) max(48px, env(safe-area-inset-right)) max(48px, env(safe-area-inset-bottom)) max(48px, env(safe-area-inset-left));
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    align-items: center;
    gap: clamp(32px, 5vw, 80px);
  }

  .intro {
    position: relative;
    z-index: 5;
    max-width: 520px;
  }
  h2 {
    margin: 0;
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
    font-weight: 400;
    font-size: clamp(42px, 5.2vw, 76px);
    line-height: 0.98;
    letter-spacing: -0.02em;
    color: #f4ead9;
    text-shadow: 0 2px 18px rgba(18, 9, 4, 0.35);
  }
  .desc {
    margin: 22px 0 32px;
    font-size: clamp(16px, 1.35vw, 19px);
    line-height: 1.55;
    color: rgba(244, 234, 217, 0.94);
    max-width: 440px;
    text-shadow: 0 1px 12px rgba(18, 9, 4, 0.35);
  }
  .cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 48px;
    padding: 13px 28px;
    border-radius: 999px;
    border: 1px solid rgba(244, 234, 217, 0.72);
    background: rgba(35, 20, 12, 0.45);
    backdrop-filter: blur(6px);
    color: #f4ead9;
    text-decoration: none;
    font-size: 13px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 0.2s ease, transform 0.15s ease, border-color 0.2s ease;
  }
  .cta:hover {
    background: rgba(244, 234, 217, 0.16);
    border-color: #f4ead9;
  }
  .cta:active {
    transform: scale(0.98);
  }

  /* Card stack container */
  .stack-col {
    position: relative;
    z-index: 4;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 290px;
  }
  .stack-deck {
    position: relative;
    width: 100%;
    max-width: 460px;
    height: 210px;
  }

  .card {
    position: absolute;
    inset: 0;
    border-radius: 22px;
    padding: 26px 28px;
    display: flex;
    align-items: center;
    gap: 22px;
    box-shadow: 0 22px 48px rgba(10, 5, 2, 0.45), 0 2px 10px rgba(10, 5, 2, 0.25);
    will-change: transform, opacity;
    pointer-events: none;
  }
  .card--brown {
    background: linear-gradient(145deg, #6b4832 0%, #583925 100%);
    color: #f5ebd9;
    border: 1px solid rgba(245, 235, 217, 0.14);
  }
  .card--cream {
    background: linear-gradient(145deg, #eee2d0 0%, #e4d4be 100%);
    color: #24160e;
    border: 1px solid rgba(36, 22, 14, 0.08);
  }

  .card--1 { z-index: 1; }
  .card--2 { z-index: 2; }
  .card--3 { z-index: 3; justify-content: center; text-align: center; }

  .card-icon {
    flex-shrink: 0;
    display: grid;
    place-items: center;
    width: 68px;
    padding-right: 20px;
    border-right: 1px solid currentColor;
    opacity: 0.9;
  }
  .card--brown .card-icon { border-right-color: rgba(245, 235, 217, 0.28); }
  .card--cream .card-icon { border-right-color: rgba(36, 22, 14, 0.22); }

  .card-body {
    min-width: 0;
  }
  .card-body h3 {
    margin: 0;
    font-size: clamp(20px, 2vw, 25px);
    font-weight: 600;
    line-height: 1.18;
  }
  .card-body p {
    margin: 8px 0 0;
    font-size: 14px;
    line-height: 1.45;
    opacity: 0.88;
  }
  .stars {
    display: flex;
    gap: 5px;
    margin-top: 10px;
    color: #e6d5b8;
  }
  .stat-value {
    font-family: 'Bodoni Moda', 'Bodoni MT', 'Didot', Georgia, serif;
    font-size: clamp(46px, 5vw, 62px);
    line-height: 1;
    font-weight: 500;
    letter-spacing: -0.02em;
  }
  .stat-label {
    margin-top: 8px;
    font-size: 16px;
    letter-spacing: 0.02em;
    opacity: 0.92;
  }

  /* Mobile layout: intro in normal flow + sticky card track below */
  .mobile-shell { display: none; }

  @media (max-width: 767px) {
    .desktop-track { display: none; }
    .mobile-shell {
      display: block;
      position: relative;
    }
    .mobile-bg {
      position: sticky;
      top: 0;
      height: 100vh;
      height: 100dvh;
      min-height: 100svh;
      z-index: 0;
      pointer-events: none;
      margin-bottom: -100vh;
      margin-bottom: -100dvh;
    }
    .mobile-bg img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center top;
      display: block;
    }
    .mobile-bg .bg-scrim {
      background: linear-gradient(180deg, rgba(20, 10, 5, 0.14) 0%, transparent 45%, rgba(20, 10, 5, 0.18) 100%);
    }
    .mobile-intro {
      position: relative;
      z-index: 3;
      padding: max(84px, env(safe-area-inset-top)) max(22px, env(safe-area-inset-right)) 36px max(22px, env(safe-area-inset-left));
    }
    .mobile-intro h2 {
      font-size: clamp(38px, 11vw, 52px);
    }
    .mobile-intro .desc {
      margin: 16px 0 24px;
      font-size: 16px;
    }
    .mobile-intro .cta {
      width: 100%;
    }
    .mobile-card-track {
      position: relative;
      height: ${SECTION3_CONFIG.MOBILE_CARD_SCROLL_VH}vh;
      z-index: 3;
    }
    .mobile-card-stage {
      position: sticky;
      top: 0;
      height: 100vh;
      height: 100dvh;
      min-height: 100svh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px max(20px, env(safe-area-inset-right)) 20px max(20px, env(safe-area-inset-left));
      overflow: hidden;
    }
    .mobile-card-stage .stack-deck {
      max-width: 100%;
      height: 190px;
    }
    .mobile-card-stage .card {
      padding: 20px 20px;
      gap: 16px;
    }
    .mobile-card-stage .card-icon {
      width: 54px;
      padding-right: 14px;
    }
  }
</style>

<section class="section-wrap" aria-label="Design that inspires">
  <div class="top-seam"></div>

  <!-- Desktop: two-column pinned section -->
  <div class="desktop-track">
    <div class="sticky-stage">
      <div class="bg-media">
        <picture>
          <source media="(max-width: 767px)" srcset="./assets/kitchen-bg-mobile.webp">
          <img src="./assets/kitchen-bg-desktop.webp" alt="" loading="lazy" decoding="async">
        </picture>
      </div>
      <div class="bg-scrim"></div>
      <div class="layout">
        <div class="intro">
          <h2>${SECTION3_CONFIG.heading}</h2>
          <p class="desc">${SECTION3_CONFIG.description}</p>
          <a class="cta" href="${SECTION3_CONFIG.ctaHref}">${SECTION3_CONFIG.ctaText} <span aria-hidden="true">→</span></a>
        </div>
        <div class="stack-col">
          <div class="stack-deck" data-deck="desktop">
            ${this.renderCardsMarkup(c1, c2, c3)}
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Mobile: intro in normal flow + sticky card stack below -->
  <div class="mobile-shell">
    <div class="mobile-bg">
      <img src="./assets/kitchen-bg-mobile.webp" alt="" loading="lazy" decoding="async">
      <div class="bg-scrim"></div>
    </div>
    <div class="mobile-intro">
      <h2>${SECTION3_CONFIG.heading}</h2>
      <p class="desc">${SECTION3_CONFIG.description}</p>
      <a class="cta" href="${SECTION3_CONFIG.ctaHref}">${SECTION3_CONFIG.ctaText} <span aria-hidden="true">→</span></a>
    </div>
    <div class="mobile-card-track">
      <div class="mobile-card-stage">
        <div class="stack-deck" data-deck="mobile">
          ${this.renderCardsMarkup(c1, c2, c3)}
        </div>
      </div>
    </div>
  </div>
</section>`;

    const desktopTrack = root.querySelector('.desktop-track');
    const desktopStage = root.querySelector('.sticky-stage');
    const mobileTrack = root.querySelector('.mobile-card-track');
    const mobileStage = root.querySelector('.mobile-card-stage');
    const desktopCards = Array.from(root.querySelectorAll('[data-deck="desktop"] .card'));
    const mobileCards = Array.from(root.querySelectorAll('[data-deck="mobile"] .card'));
    const mobileMq = matchMedia('(max-width: 767px)');

    let raf = 0;
    let disposed = false;
    let lastP = -1;

    const applyCardTransforms = (cards, p) => {
      const { c1InStart, c1InEnd, c2InStart, c2InEnd, c3InStart, c3InEnd } = SECTION3_CONFIG.timeline;
      const step = SECTION3_CONFIG.stackOffsetPx;

      const c1In = easeOutCubic(clamp((p - c1InStart) / (c1InEnd - c1InStart)));
      const c2In = easeOutCubic(clamp((p - c2InStart) / (c2InEnd - c2InStart)));
      const c3In = easeOutCubic(clamp((p - c3InStart) / (c3InEnd - c3InStart)));

      // Card 1: rises from +70px, then shifts up & scales down as Card 2 & 3 stack above it
      const c1Opacity = p < c1InStart ? 0 : c1In;
      const c1Y = (1 - c1In) * 70 - c2In * step - c3In * (step * 0.9);
      const c1Scale = 0.94 + c1In * 0.06 - c2In * 0.04 - c3In * 0.04;

      // Card 2: rises from +110px above Card 1, then shifts up & scales to 0.96 under Card 3
      const c2Opacity = c2In;
      const c2Y = (1 - c2In) * 110 - c3In * step;
      const c2Scale = 0.94 + c2In * 0.06 - c3In * 0.04;

      // Card 3: rises from +110px above Card 2
      const c3Opacity = c3In;
      const c3Y = (1 - c3In) * 110;
      const c3Scale = 0.94 + c3In * 0.06;

      const states = [
        { opacity: c1Opacity, y: c1Y, scale: c1Scale },
        { opacity: c2Opacity, y: c2Y, scale: c2Scale },
        { opacity: c3Opacity, y: c3Y, scale: c3Scale }
      ];

      cards.forEach((el, idx) => {
        const s = states[idx];
        el.style.opacity = s.opacity.toFixed(3);
        el.style.visibility = s.opacity <= 0.001 ? 'hidden' : 'visible';
        el.style.transform = `translate3d(0, ${s.y.toFixed(1)}px, 0) scale(${s.scale.toFixed(4)})`;
      });
    };

    const render = () => {
      raf = 0;
      if (disposed) return;

      const isMobile = mobileMq.matches;
      const track = isMobile ? mobileTrack : desktopTrack;
      const stage = isMobile ? mobileStage : desktopStage;
      const cards = isMobile ? mobileCards : desktopCards;

      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, track.offsetHeight - stage.offsetHeight);
      const p = clamp(-rect.top / maxScroll);

      if (p === lastP) return;
      lastP = p;
      applyCardTransforms(cards, p);
    };

    const schedule = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(render);
    };

    const onResize = () => {
      lastP = -1;
      schedule();
    };

    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });
    mobileMq.addEventListener('change', onResize);

    // Initial render
    schedule();

    this.cleanup = () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      mobileMq.removeEventListener('change', onResize);
    };
  }

  renderCardsMarkup(c1, c2, c3) {
    return `
      <article class="card card--${c1.variant} card--1">
        <div class="card-icon">${ICONS.check}</div>
        <div class="card-body">
          <h3>${c1.heading}</h3>
          <div class="stars" aria-hidden="true">${ICONS.star.repeat(c1.stars)}</div>
        </div>
      </article>
      <article class="card card--${c2.variant} card--2">
        <div class="card-icon">${ICONS.frame}</div>
        <div class="card-body">
          <h3>${c2.heading}</h3>
          <p>${c2.description}</p>
        </div>
      </article>
      <article class="card card--${c3.variant} card--3" data-demo-metric="${c3.isDemoMetric}">
        <div class="card-body">
          <div class="stat-value">${c3.value}</div>
          <div class="stat-label">${c3.label}</div>
        </div>
      </article>
    `;
  }

  disconnectedCallback() {
    this.cleanup?.();
  }
}

customElements.define('section-three', SectionThree);
