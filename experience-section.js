/**
 * ExperienceSection — "Where I've Been" (Work Journey)
 * Immersive Horizontal Spatial Canvas controlled by Vertical Scroll (Tablet & Desktop)
 * Seamless Stacked Editorial Chapters with Scroll Reveals (Mobile & Reduced Motion)
 * Powered by @fiddle-digital/string-tune runtime
 */

export async function initExperienceSection() {
  const section = document.getElementById('experience');
  if (!section) return;

  const stage = document.getElementById('exp-horizontal-stage');
  if (!stage) return;

  const panels = Array.from(stage.querySelectorAll('.exp-panel'));
  const tickerTop = document.getElementById('exp-ticker-top');
  const tickerBottom = document.getElementById('exp-ticker-bottom');
  const hudProgress = document.getElementById('exp-hud-progress');
  const hudPhase = document.getElementById('exp-hud-phase');
  const hudCounter = document.getElementById('exp-hud-counter');
  const bgEls = stage.querySelectorAll('.exp-date-bg');
  const jumpButtons = Array.from(section.querySelectorAll('.exp-jump-btn'));

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = window.matchMedia('(max-width: 767px)');

  function isStackedMode() {
    return reducedMotionQuery.matches || mobileQuery.matches;
  }

  // Resolve StringTune runtime from ES module or global UMD fallback
  let StringTuneClass = null;
  let StringProgress = null;
  let StringProgressPart = null;
  let StringParallax = null;
  let StringMagnetic = null;

  try {
    const mod = await import('./assets/string-tune.mjs');
    StringTuneClass = mod.StringTune || mod.default;
    StringProgress = mod.StringProgress;
    StringProgressPart = mod.StringProgressPart;
    StringParallax = mod.StringParallax;
    StringMagnetic = mod.StringMagnetic;
  } catch (err) {
    console.warn('[WorkJourney] Falling back to global window.StringTune:', err);
    const ST = window.StringTune?.StringTune || window.StringTune;
    if (ST) {
      StringTuneClass = ST;
      StringProgress = window.StringTune.StringProgress || ST.StringProgress;
      StringProgressPart = window.StringTune.StringProgressPart || ST.StringProgressPart;
      StringParallax = window.StringTune.StringParallax || ST.StringParallax;
      StringMagnetic = window.StringTune.StringMagnetic || ST.StringMagnetic;
    }
  }

  let stringTune = null;
  if (StringTuneClass) {
    stringTune = typeof StringTuneClass.getInstance === 'function'
      ? StringTuneClass.getInstance()
      : StringTuneClass;

    // Keep native browser scrolling 100% active and unblocked
    stringTune.scrollDesktopMode = 'default';
    stringTune.scrollMobileMode = 'default';

    if (StringProgress) stringTune.use(StringProgress);
    if (StringProgressPart) stringTune.use(StringProgressPart);
    if (StringParallax) stringTune.use(StringParallax);
    if (StringMagnetic) stringTune.use(StringMagnetic);

    try {
      stringTune.start(60);
    } catch (e) {
      // Runtime already active
    }

    stringTune.scrollDesktopMode = 'default';
    stringTune.scrollMobileMode = 'default';
  }

  // Helper to update HUD labels & active jump marker
  function setActiveChapter(index, progressValue) {
    const clampedIndex = Math.max(0, Math.min(panels.length - 1, index));
    const activePanel = panels[clampedIndex];

    panels.forEach((panel, i) => {
      if (i === clampedIndex) {
        panel.classList.add('is-active');
      } else if (!isStackedMode()) {
        panel.classList.remove('is-active');
      }
    });

    if (activePanel) {
      if (hudPhase) {
        hudPhase.textContent = activePanel.getAttribute('data-phase-label') || 'WORK JOURNEY';
      }
      if (hudCounter) {
        hudCounter.textContent = activePanel.getAttribute('data-counter-label') || `0${clampedIndex} / 03`;
      }
    }

    if (hudProgress && typeof progressValue === 'number') {
      hudProgress.style.width = `${(Math.max(0, Math.min(1, progressValue)) * 100).toFixed(1)}%`;
    }

    jumpButtons.forEach((btn, i) => {
      btn.classList.toggle('is-current', i === clampedIndex);
    });
  }

  // IntersectionObserver for smooth staggered reveals on mobile stacked layout
  let mobileObserver = null;
  function setupMobileObserver() {
    if (mobileObserver) {
      mobileObserver.disconnect();
      mobileObserver = null;
    }
    if (!mobileQuery.matches || reducedMotionQuery.matches) return;

    mobileObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const panel = entry.target;
          panel.classList.add('is-active');
          const idx = parseInt(panel.getAttribute('data-panel-index') || '0', 10);
          const prog = panels.length > 1 ? idx / (panels.length - 1) : 0;
          if (hudPhase) hudPhase.textContent = panel.getAttribute('data-phase-label') || 'WORK JOURNEY';
          if (hudCounter) hudCounter.textContent = panel.getAttribute('data-counter-label') || `0${idx} / 03`;
          if (hudProgress) hudProgress.style.width = `${(prog * 100).toFixed(1)}%`;
          jumpButtons.forEach((btn, i) => btn.classList.toggle('is-current', i === idx));
        }
      });
    }, { rootMargin: '-25% 0px -35% 0px', threshold: 0.1 });

    panels.forEach((panel) => mobileObserver.observe(panel));
  }

  // Camera & Interpolation Physics (Desktop / Tablet horizontal mode)
  let currentTranslateX = 0;
  let targetTranslateX = 0;
  let currentProgress = 0;
  let targetProgress = 0;
  let isTicking = false;

  function getDimensions() {
    const totalDist = section.offsetHeight - window.innerHeight;
    const stageWidth = stage.scrollWidth;
    const maxTranslate = Math.max(0, stageWidth - window.innerWidth);
    return { totalDist, maxTranslate };
  }

  let { totalDist, maxTranslate } = getDimensions();

  function handleLayoutChange() {
    ({ totalDist, maxTranslate } = getDimensions());
    if (isStackedMode()) {
      stage.style.transform = 'none';
      bgEls.forEach((el) => { el.style.transform = 'none'; });
      if (tickerTop) tickerTop.style.transform = 'none';
      if (tickerBottom) tickerBottom.style.transform = 'none';
      if (reducedMotionQuery.matches) {
        panels.forEach((p) => p.classList.add('is-active'));
      }
      setupMobileObserver();
    } else {
      if (mobileObserver) {
        mobileObserver.disconnect();
        mobileObserver = null;
      }
      onScroll();
    }
  }

  window.addEventListener('resize', handleLayoutChange, { passive: true });
  if (typeof mobileQuery.addEventListener === 'function') {
    mobileQuery.addEventListener('change', handleLayoutChange);
  }
  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', handleLayoutChange);
  }

  // Smooth 60/120 FPS camera interpolation loop
  function renderFrame() {
    isTicking = false;
    if (isStackedMode()) return;

    const ease = 0.085;
    currentProgress += (targetProgress - currentProgress) * ease;
    currentTranslateX += (targetTranslateX - currentTranslateX) * ease;

    // 1. Move Horizontal Stage
    stage.style.transform = `translate3d(${currentTranslateX.toFixed(2)}px, 0, 0)`;

    // 2. Parallax Drift for Oversized Background Typography
    bgEls.forEach((el) => {
      const factor = parseFloat(el.getAttribute('data-parallax-factor') || '0.12');
      const offset = -currentTranslateX * factor;
      el.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
    });

    // 3. Counter-drifting Ambient Tickers
    if (tickerTop) {
      tickerTop.style.transform = `translate3d(${(currentTranslateX * 0.28).toFixed(2)}px, 0, 0)`;
    }
    if (tickerBottom) {
      tickerBottom.style.transform = `translate3d(${(-currentTranslateX * 0.22).toFixed(2)}px, 0, 0)`;
    }

    // 4. Determine closest active chapter & trigger staggered reveal
    const lastIdx = Math.max(1, panels.length - 1);
    const activeIdx = Math.round(currentProgress * lastIdx);
    setActiveChapter(activeIdx, currentProgress);

    // Continue easing until settled
    if (
      Math.abs(targetTranslateX - currentTranslateX) > 0.1 ||
      Math.abs(targetProgress - currentProgress) > 0.001
    ) {
      isTicking = true;
      requestAnimationFrame(renderFrame);
    }
  }

  // Vertical scroll handler mapping section travel → normalized horizontal progress
  function onScroll() {
    if (isStackedMode()) return;

    if (totalDist <= 0 || maxTranslate <= 0) {
      ({ totalDist, maxTranslate } = getDimensions());
    }
    if (totalDist <= 0) return;

    const rect = section.getBoundingClientRect();
    const scrolled = -rect.top;
    const rawProgress = scrolled / totalDist;

    targetProgress = Math.min(Math.max(rawProgress, 0), 1);
    targetTranslateX = -targetProgress * maxTranslate;

    if (!isTicking) {
      isTicking = true;
      requestAnimationFrame(renderFrame);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  if (stringTune) {
    stringTune.on('scroll', onScroll);
  }

  // Interactive Chapter Jump Click Handlers
  jumpButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (isStackedMode()) {
        const panelId = btn.getAttribute('data-target-panel');
        const targetPanel = panelId ? document.getElementById(panelId) : null;
        if (targetPanel) {
          targetPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      const p = parseFloat(btn.getAttribute('data-target-progress') || '0');
      ({ totalDist, maxTranslate } = getDimensions());
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: sectionTop + p * totalDist,
        behavior: 'smooth'
      });
    });
  });

  // Boot initial state cleanly
  handleLayoutChange();
}

// Auto-boot upon DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initExperienceSection);
} else {
  initExperienceSection();
}
