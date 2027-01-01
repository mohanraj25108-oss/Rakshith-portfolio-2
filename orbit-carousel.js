/**
 * OrbitCarousel — Vanilla ES Module port of avara-orbit-carousel.tsx
 * A ring of photographs standing in a circle in 3D. Each step turns the ring
 * one card, so the next artwork swings round to the front while the rest keep
 * orbiting behind it. Click a card on the ring, drag/swipe, use arrow keys, or
 * click the Previous / Next buttons.
 */

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const REVEAL_EASE = "cubic-bezier(0.215, 0.61, 0.355, 1)";
const SOFT_CURVE = "cubic-bezier(0.22, 1, 0.36, 1)";

const CARD_W = 156;
const CARD_H = 212;
const MIN_CARDS = 8;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches;

function blurIn(parts, stagger = 55, delay = 0) {
  if (prefersReducedMotion()) return;
  parts.forEach((part, i) => {
    if (!part || typeof part.animate !== "function") return;
    part.animate(
      [
        { opacity: 0, transform: "translateY(14px)", filter: "blur(10px)" },
        { opacity: 1, transform: "translateY(0)", filter: "blur(0px)" },
      ],
      {
        duration: 450,
        delay: delay + i * stagger,
        easing: REVEAL_EASE,
        fill: "backwards",
      },
    );
  });
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ORBIT_STYLES = `
.orbit-tray{position:relative;display:flex;flex-direction:column;align-items:center;overflow:hidden;border-radius:1.75rem;padding:2rem 1rem 2.25rem;background:#FFFFFF;box-shadow:0 0 0 1px #E8E8E6,0 1px 2px rgba(0,0,0,0.04),0 18px 40px -24px rgba(0,0,0,0.18);user-select:none;-webkit-user-select:none;outline:none}
.orbit-tray:focus-visible{box-shadow:0 0 0 2px #171717,0 18px 40px -24px rgba(0,0,0,0.18)}
.orbit-top{position:absolute;left:clamp(20px,3.6vw,44px);right:clamp(20px,3.6vw,44px);top:clamp(16px,2.2vw,24px);display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#737373;pointer-events:none;z-index:5}
.orbit-top b{font-weight:600;letter-spacing:0.14em;color:#262626}
.orbit-stage{position:relative;width:100%;height:33.5rem;perspective:1780px;cursor:grab;touch-action:pan-y;display:flex;align-items:center;justify-content:center;isolation:isolate;z-index:2;margin-top:0.75rem}
.orbit-stage:active{cursor:grabbing}
.orbit-ring{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;pointer-events:none;transition:transform 900ms ${SOFT_CURVE};will-change:transform}
.orbit-ring.is-dragging{transition:none}
.orbit-card{position:absolute;left:0;top:0;padding:0;border:0;background:#F3F2EE;cursor:pointer;pointer-events:auto;overflow:hidden;border-radius:1rem;transition:opacity 700ms ${SOFT_CURVE},box-shadow 700ms ${SOFT_CURVE};box-shadow:0 1px 2px rgba(0,0,0,0.04),0 12px 32px -16px rgba(0,0,0,0.2);outline:none}
.orbit-card.is-front{cursor:zoom-in;box-shadow:0 26px 56px -22px rgba(0,0,0,0.36),0 0 0 1px rgba(0,0,0,0.08)}
.orbit-card:focus-visible{outline:2px solid #171717;outline-offset:3px}
.orbit-card img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;transition:transform 550ms ${SOFT_CURVE}}
.orbit-card.is-front:hover img{transform:scale(1.018)}
.orbit-expand-badge{position:absolute;right:12px;bottom:12px;width:36px;height:36px;border-radius:9999px;display:grid;place-items:center;background:rgba(17,17,17,0.78);color:#FFFFFF;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.22);opacity:0;transform:translateY(4px) scale(0.92);transition:opacity 260ms ease,transform 320ms ${SOFT_CURVE};pointer-events:none}
.orbit-expand-badge svg{width:15px;height:15px}
.orbit-card.is-front:hover .orbit-expand-badge,.orbit-card.is-front:focus-visible .orbit-expand-badge{opacity:1;transform:translateY(0) scale(1)}
.orbit-caption{position:relative;z-index:10;margin-top:0.75rem;text-align:center;min-height:3.75rem;padding:0 1rem}
.orbit-title{margin:0;font-size:clamp(1.15rem,1.5vw,1.4rem);line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:#141414}
.orbit-subtitle{margin:0.2rem 0 0;font-size:0.875rem;line-height:1.4;color:#666666}
.orbit-controls{position:relative;z-index:20;margin-top:0.9rem;display:flex;align-items:center;gap:0.75rem}
.orbit-btn{display:grid;place-items:center;width:2.65rem;height:2.65rem;flex-shrink:0;cursor:pointer;border:1px solid #EAEAE8;border-radius:9999px;background:#FFFFFF;color:#171717;box-shadow:0 1px 2px rgba(0,0,0,0.04),0 12px 32px -16px rgba(0,0,0,0.18);transition:background-color 350ms ${SOFT_CURVE},transform 250ms ${SOFT_CURVE},border-color 250ms ease}
.orbit-btn:hover{background:#F5F5F3;border-color:#CFCFCC}
.orbit-btn:active{transform:scale(0.95)}
.orbit-btn:focus-visible{outline:2px solid #171717;outline-offset:2px}
.orbit-btn svg{width:16px;height:16px;transition:transform 450ms ${SOFT_CURVE}}
.orbit-btn[data-dir="-1"]:hover svg{transform:translateX(-2px)}
.orbit-btn[data-dir="1"]:hover svg{transform:translateX(2px)}
.orbit-view-btn{display:inline-flex;align-items:center;gap:0.45rem;height:2.65rem;padding:0 1.1rem;cursor:pointer;border:1px solid #171717;border-radius:9999px;background:#171717;color:#FFFFFF;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;box-shadow:0 8px 22px -10px rgba(0,0,0,0.45);transition:background-color 280ms ease,transform 240ms ${SOFT_CURVE}}
.orbit-view-btn:hover{background:#000000;transform:translateY(-1px)}
.orbit-view-btn:active{transform:scale(0.96)}
.orbit-view-btn:focus-visible{outline:2px solid #171717;outline-offset:2px}
.orbit-view-btn svg{width:13px;height:13px}
.orbit-meta{font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:0.16em;color:#737373;min-width:4.5rem;text-align:center}
@media (max-width:1023px){.orbit-stage{height:27.5rem}}
@media (max-width:640px){.orbit-stage{height:21rem}.orbit-tray{padding:2.25rem 0.75rem 1.75rem}.orbit-top span{display:none}.orbit-view-btn{padding:0 0.85rem;font-size:10px}}
@media (max-width:420px){.orbit-controls{gap:0.5rem}.orbit-btn{width:2.35rem;height:2.35rem}.orbit-view-btn{height:2.35rem;padding:0 0.75rem}.orbit-meta{min-width:3.5rem}}
@media (prefers-reduced-motion:reduce){.orbit-ring,.orbit-card,.orbit-card img,.orbit-expand-badge,.orbit-btn,.orbit-view-btn,.orbit-btn svg{transition:none !important}}
`;

function ensureStyles() {
  if (document.getElementById("orbit-carousel-styles")) return;
  const style = document.createElement("style");
  style.id = "orbit-carousel-styles";
  style.textContent = ORBIT_STYLES;
  document.head.appendChild(style);
}

/**
 * Mounts an independent OrbitCarousel instance inside `container`.
 */
export function initOrbitCarousel(container, options = {}) {
  if (!container) return null;
  const items = Array.isArray(options.items) ? options.items : [];
  const base = items.length;
  if (base === 0) return null;

  ensureStyles();

  const interval = typeof options.interval === "number" ? options.interval : 4000;
  const label = options.label || "Magazine designs ring";
  const hint = options.hint || "Click front cover to inspect";
  const onChange = typeof options.onChange === "function" ? options.onChange : null;
  const onSelect = typeof options.onSelect === "function" ? options.onSelect : null;

  // Short lists repeat until the ring closes; `base` keeps the real item count.
  const cards = Array.from(
    { length: Math.max(1, Math.ceil(MIN_CARDS / base)) },
    () => items,
  ).flat();
  const n = cards.length;
  const step = 360 / n;

  let radius = 500;

  let turn = 0;
  let dragOffsetDeg = 0;
  let paused = false;
  let externalPause = false;
  let disposed = false;
  let lastActive = 0;
  let autoId = null;

  container.innerHTML = "";
  const section = document.createElement("section");
  section.className = "orbit-tray";
  section.tabIndex = 0;
  section.setAttribute("role", "region");
  section.setAttribute("aria-roledescription", "carousel");
  section.setAttribute("aria-label", label);

  const topBar = document.createElement("div");
  topBar.className = "orbit-top";
  topBar.innerHTML = `<b>${escapeHtml(label)}</b><span>${escapeHtml(hint)}</span>`;

  const stage = document.createElement("div");
  stage.className = "orbit-stage";

  const ring = document.createElement("div");
  ring.className = "orbit-ring";

  const cardAspects = cards.map((card) =>
    typeof card.aspect === "number" && card.aspect > 0 ? card.aspect : CARD_W / CARD_H,
  );

  const cardButtons = cards.map((card, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "orbit-card";
    btn.setAttribute("aria-label", card.alt || card.title);
    const img = document.createElement("img");
    img.src = card.image;
    img.alt = "";
    img.draggable = false;
    if (!(typeof card.aspect === "number" && card.aspect > 0)) {
      img.addEventListener("load", () => {
        if (!disposed && img.naturalWidth > 0 && img.naturalHeight > 0) {
          cardAspects[i] = img.naturalWidth / img.naturalHeight;
          updateSizing();
        }
      });
    }
    btn.appendChild(img);
    if (onSelect) {
      const badge = document.createElement("span");
      badge.className = "orbit-expand-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>`;
      btn.appendChild(badge);
    }
    btn.addEventListener("click", (e) => {
      if (performance.now() < suppressClickUntil || dragDistance > 14) {
        e.preventDefault();
        return;
      }
      const active = ((turn % n) + n) % n;
      if (i === active) {
        onSelect?.(active % base, items[active % base]);
      } else {
        bring(i);
      }
    });
    ring.appendChild(btn);
    return btn;
  });

  stage.appendChild(ring);

  const caption = document.createElement("div");
  caption.className = "orbit-caption";
  caption.setAttribute("aria-live", "polite");
  const titleEl = document.createElement("h3");
  titleEl.className = "orbit-title";
  const subtitleEl = document.createElement("p");
  subtitleEl.className = "orbit-subtitle";
  caption.appendChild(titleEl);
  caption.appendChild(subtitleEl);

  const controls = document.createElement("div");
  controls.className = "orbit-controls";
  controls.innerHTML = `
    <button type="button" class="orbit-btn" data-dir="-1" aria-label="Previous design">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
    </button>
    <span class="orbit-meta">01 / ${String(base).padStart(2, "0")}</span>
    <button type="button" class="orbit-btn" data-dir="1" aria-label="Next design">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
    </button>
    ${onSelect ? `<button type="button" class="orbit-view-btn" data-action="view" aria-label="View full design">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
      <span>View</span>
    </button>` : ""}
  `;
  const prevBtn = controls.querySelector('[data-dir="-1"]');
  const nextBtn = controls.querySelector('[data-dir="1"]');
  const viewBtn = controls.querySelector('[data-action="view"]');
  const metaEl = controls.querySelector(".orbit-meta");

  section.appendChild(topBar);
  section.appendChild(stage);
  section.appendChild(caption);
  section.appendChild(controls);
  container.appendChild(section);

  function sizeForAspect(aspect, scale) {
    if (aspect > 1.05) {
      const w = Math.round(456 * scale);
      const h = Math.round(w / aspect);
      return { w, h };
    }
    const h = Math.round(364 * scale);
    const w = Math.round(h * aspect);
    return { w, h };
  }

  function updateSizing() {
    const stageW = stage.clientWidth || 1000;
    const compact = stageW < 640;
    const scale = compact ? 0.58 : stageW < 1024 ? 0.82 : Math.min(1, stageW / 1250);
    const sizes = cardAspects.map((a) => sizeForAspect(a, scale));
    const gap = compact ? 14 : Math.round(25 * scale);

    // Derive radius from the widest adjacent pair so mixed portrait/landscape cards never clip.
    let maxChord = 0;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const chord = (sizes[i].w + sizes[next].w) / 2 + gap;
      if (chord > maxChord) maxChord = chord;
    }

    const baseRadius = n > 2 ? Math.round(maxChord / 2 / Math.tan(Math.PI / n)) : 0;
    radius = compact ? Math.min(baseRadius, Math.round(stageW * 0.82)) : baseRadius;

    ring.style.width = "0px";
    ring.style.height = "0px";
    ring.style.marginLeft = "0px";
    ring.style.marginTop = "0px";

    cardButtons.forEach((btn, i) => {
      const { w, h } = sizes[i];
      btn.style.width = `${w}px`;
      btn.style.height = `${h}px`;
      btn.style.marginLeft = `${-w / 2}px`;
      btn.style.marginTop = `${-h / 2}px`;
      btn.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`;
    });
    renderRing(false);
  }

  function renderRing(animateCaption = true) {
    const active = ((turn % n) + n) % n;
    ring.style.transform = `translateZ(${-radius}px) rotateX(-7deg) rotateY(${-turn * step + dragOffsetDeg}deg)`;

    cardButtons.forEach((btn, i) => {
      const rel = (i - active + n) % n;
      const d = Math.min(rel, n - rel);
      const isFront = d === 0;
      const card = cards[i];
      btn.classList.toggle("is-front", isFront);
      btn.setAttribute("aria-current", isFront ? "true" : "false");
      btn.setAttribute(
        "aria-label",
        isFront && onSelect
          ? `View ${card.title} in full size`
          : card.alt || card.title,
      );
      btn.tabIndex = d <= 1 ? 0 : -1;
      btn.style.pointerEvents = d <= 2 ? "auto" : "none";
      btn.style.opacity = isFront ? "1" : d === 1 ? "0.86" : d === 2 ? "0.6" : "0.35";
    });

    const current = cards[active];
    titleEl.textContent = current.title;
    subtitleEl.textContent = current.subtitle || "";
    subtitleEl.style.display = current.subtitle ? "block" : "none";
    metaEl.textContent = `${String((active % base) + 1).padStart(2, "0")} / ${String(base).padStart(2, "0")}`;

    if (animateCaption && active !== lastActive) {
      lastActive = active;
      blurIn([titleEl, subtitleEl], 55, 0);
      onChange?.(active % base, items[active % base]);
    } else if (active !== lastActive) {
      lastActive = active;
    }
  }

  function restartAutoplay() {
    if (autoId) {
      clearInterval(autoId);
      autoId = null;
    }
    if (disposed || interval <= 0 || n < 2 || paused || externalPause || prefersReducedMotion()) return;
    autoId = setInterval(() => go(1), interval);
  }

  function go(delta) {
    turn += delta;
    renderRing(true);
    restartAutoplay();
  }

  // Click a card on the ring: turn the short way round to bring it forward.
  function bring(index) {
    const active = ((turn % n) + n) % n;
    let diff = index - active;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    if (diff !== 0) go(diff);
  }

  // Pointer drag / swipe interaction on the stage
  let dragging = false;
  let startX = 0;
  let dragDistance = 0;
  let downCardIdx = -1;
  let suppressClickUntil = 0;

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true;
    startX = e.clientX;
    dragDistance = 0;
    dragOffsetDeg = 0;
    const hitBtn = e.target.closest?.(".orbit-card");
    downCardIdx = hitBtn ? cardButtons.indexOf(hitBtn) : -1;
    paused = true;
    restartAutoplay();
    ring.classList.add("is-dragging");
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    dragDistance = Math.max(dragDistance, Math.abs(dx));
    dragOffsetDeg = dx * 0.35;
    ring.style.transform = `translateZ(${-radius}px) rotateX(-7deg) rotateY(${-turn * step + dragOffsetDeg}deg)`;
  };

  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    ring.classList.remove("is-dragging");
    const wasClick = dragDistance <= 14;
    const clickedIdx = downCardIdx;
    downCardIdx = -1;
    const steps = Math.round(-dragOffsetDeg / step);
    dragOffsetDeg = 0;
    paused = section.matches(":hover");

    if (wasClick) {
      if (clickedIdx >= 0) {
        suppressClickUntil = performance.now() + 400;
        const active = ((turn % n) + n) % n;
        if (clickedIdx === active) {
          onSelect?.(active % base, items[active % base]);
        } else {
          bring(clickedIdx);
        }
      } else {
        renderRing(false);
        restartAutoplay();
      }
      return;
    }

    suppressClickUntil = performance.now() + 250;
    if (steps !== 0) {
      go(steps);
    } else {
      renderRing(false);
      restartAutoplay();
    }
  };

  const onEnter = () => {
    paused = true;
    restartAutoplay();
  };
  const onLeave = () => {
    if (!dragging) {
      paused = false;
      restartAutoplay();
    }
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  };
  const onPrevClick = () => go(-1);
  const onNextClick = () => go(1);
  const onViewClick = () => {
    const active = ((turn % n) + n) % n;
    onSelect?.(active % base, items[active % base]);
  };

  prevBtn.addEventListener("click", onPrevClick);
  nextBtn.addEventListener("click", onNextClick);
  viewBtn?.addEventListener("click", onViewClick);
  section.addEventListener("mouseenter", onEnter);
  section.addEventListener("mouseleave", onLeave);
  section.addEventListener("keydown", onKeyDown);
  stage.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  const ro = new ResizeObserver(updateSizing);
  ro.observe(stage);

  // Subtle blur entrance when scrolled into view (once)
  const io = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        blurIn([section, controls], 80, 0);
        io.disconnect();
      }
    },
    { threshold: 0.1 },
  );
  io.observe(section);

  updateSizing();
  renderRing(false);
  restartAutoplay();

  return {
    go,
    bring,
    goToItem: (itemIdx) => {
      const normalized = ((itemIdx % base) + base) % base;
      const active = ((turn % n) + n) % n;
      let bestIdx = normalized;
      let bestDist = Infinity;
      for (let i = normalized; i < n; i += base) {
        let diff = i - active;
        if (diff > n / 2) diff -= n;
        if (diff < -n / 2) diff += n;
        if (Math.abs(diff) < Math.abs(bestDist)) {
          bestDist = diff;
          bestIdx = i;
        }
      }
      bring(bestIdx);
    },
    setExternalPause: (flag) => {
      externalPause = Boolean(flag);
      restartAutoplay();
    },
    next: () => go(1),
    prev: () => go(-1),
    getIndex: () => ((turn % n) + n) % n % base,
    destroy: () => {
      disposed = true;
      if (autoId) clearInterval(autoId);
      ro.disconnect();
      io.disconnect();
      prevBtn.removeEventListener("click", onPrevClick);
      nextBtn.removeEventListener("click", onNextClick);
      viewBtn?.removeEventListener("click", onViewClick);
      section.removeEventListener("mouseenter", onEnter);
      section.removeEventListener("mouseleave", onLeave);
      section.removeEventListener("keydown", onKeyDown);
      stage.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      container.innerHTML = "";
    },
  };
}
