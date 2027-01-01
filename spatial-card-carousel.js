/**
 * SpatialCardCarousel — Vanilla ES Module port of spatial-card-carousel.tsx
 * (Reference: https://21st.dev/@abushaidislam7/components/spatial-card-carousel)
 *
 * A 3D orbital card constellation with damped-spring slot transitions,
 * GPU-accelerated pointer tilt parallax, isolated ambient float,
 * hover lift, drag/swipe navigation, horizontal/focused wheel scrubbing,
 * autoplay with hover pause, and full keyboard/screen-reader accessibility.
 */

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const ORBITAL_SLOTS = [
  // Slot 0: Hero focal center (z: 0 for razor-sharp 1:1 rendering)
  {
    xPct: 0,
    yPct: 0,
    zPx: 0,
    scale: 1,
    rotateX: 0,
    rotateY: 0,
    rotateZ: 0,
    opacity: 1,
    zIndex: 40,
    blur: 0,
  },
  // Slot 1: Upper-left mid-ground
  {
    xPct: -78,
    yPct: -44,
    zPx: -80,
    scale: 0.42,
    rotateX: 7,
    rotateY: 15,
    rotateZ: -4,
    opacity: 0.94,
    zIndex: 24,
    blur: 0,
  },
  // Slot 2: Lower-left satellite
  {
    xPct: -68,
    yPct: 48,
    zPx: -60,
    scale: 0.44,
    rotateX: -6,
    rotateY: 13,
    rotateZ: 4,
    opacity: 0.96,
    zIndex: 28,
    blur: 0,
  },
  // Slot 3: Mid-right satellite
  {
    xPct: 92,
    yPct: 8,
    zPx: -95,
    scale: 0.42,
    rotateX: 4,
    rotateY: -14,
    rotateZ: 3,
    opacity: 0.92,
    zIndex: 22,
    blur: 0,
  },
  // Slot 4: Upper-right satellite
  {
    xPct: 82,
    yPct: -46,
    zPx: -140,
    scale: 0.36,
    rotateX: 9,
    rotateY: -16,
    rotateZ: 5,
    opacity: 0.88,
    zIndex: 18,
    blur: 0.25,
  },
  // Slot 5: Far-left middle
  {
    xPct: -108,
    yPct: 6,
    zPx: -180,
    scale: 0.34,
    rotateX: -5,
    rotateY: 20,
    rotateZ: -5,
    opacity: 0.82,
    zIndex: 14,
    blur: 0.4,
  },
  // Slot 6: Lower-right satellite
  {
    xPct: 72,
    yPct: 50,
    zPx: -115,
    scale: 0.38,
    rotateX: -7,
    rotateY: -13,
    rotateZ: -3,
    opacity: 0.9,
    zIndex: 20,
    blur: 0.2,
  },
  // Slot 7: Deep upper-center-left
  {
    xPct: -22,
    yPct: -58,
    zPx: -240,
    scale: 0.28,
    rotateX: 11,
    rotateY: 8,
    rotateZ: -2,
    opacity: 0.72,
    zIndex: 10,
    blur: 0.7,
  },
  // Slot 8: Deep lower-center
  {
    xPct: 16,
    yPct: 58,
    zPx: -220,
    scale: 0.28,
    rotateX: -9,
    rotateY: -8,
    rotateZ: 3,
    opacity: 0.75,
    zIndex: 12,
    blur: 0.55,
  },
  // Slot 9: Deep right-back
  {
    xPct: 112,
    yPct: -16,
    zPx: -270,
    scale: 0.26,
    rotateX: 6,
    rotateY: -20,
    rotateZ: 7,
    opacity: 0.68,
    zIndex: 8,
    blur: 0.85,
  },
];

// Exact spring physics from SpatialCardCarousel source
const ORBITAL_SPRING = {
  stiffness: 118,
  damping: 25,
  mass: 1.02,
};

const TILT_SPRING = {
  stiffness: 120,
  damping: 24,
  mass: 1,
};

const HOVER_SPRING = {
  stiffness: 260,
  damping: 26,
  mass: 1,
};

function getOrbitalSlot(offset, total) {
  if (offset === 0) return ORBITAL_SLOTS[0];
  if (offset < ORBITAL_SLOTS.length) return ORBITAL_SLOTS[offset];

  const angle = (offset / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2;
  return {
    xPct: Math.cos(angle) * 102,
    yPct: Math.sin(angle) * 54,
    zPx: -240,
    scale: 0.28,
    rotateX: 6,
    rotateY: Math.cos(angle) * -18,
    rotateZ: Math.sin(angle) * 5,
    opacity: 0.7,
    zIndex: 6,
    blur: 0.75,
  };
}

function stepSpring(state, target, spring, dt) {
  const force = spring.stiffness * (target - state.value) - spring.damping * state.vel;
  const accel = force / spring.mass;
  state.vel += accel * dt;
  state.value += state.vel * dt;
}

function isSpringSettled(state, target, eps = 0.002) {
  return Math.abs(target - state.value) < eps && Math.abs(state.vel) < eps;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const SPATIAL_STYLES = `
.scc-root {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: clamp(640px, 78vh, 760px);
  overflow: hidden;
  border-radius: 1.75rem;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  touch-action: pan-y;
  outline: none;
  transition: background-color 700ms ease, color 700ms ease;
  font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
}
.scc-root:active {
  cursor: grabbing;
}
.scc-root:focus-visible {
  box-shadow: 0 0 0 2px #f5f5f4, 0 0 0 4px #111111;
}
.scc-root[data-theme="dark"] {
  background-color: #0B0B0C;
  color: #FFFFFF;
}
.scc-root[data-theme="light"] {
  background-color: #FFFFFF;
  color: #111111;
}
.scc-glow {
  position: absolute;
  inset: -15%;
  pointer-events: none;
  z-index: 0;
  background: radial-gradient(48% 42% at 50% 48%, rgba(255, 255, 255, 0.065), transparent 72%);
}
.scc-root[data-theme="light"] .scc-glow {
  background: radial-gradient(48% 42% at 50% 48%, rgba(0, 0, 0, 0.04), transparent 72%);
}
.scc-grain {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.055;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.scc-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.scc-top {
  position: absolute;
  left: clamp(20px, 3.6vw, 44px);
  right: clamp(20px, 3.6vw, 44px);
  top: clamp(18px, 2.8vw, 30px);
  z-index: 50;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  pointer-events: none;
  opacity: 0.62;
}
.scc-top b {
  font-weight: 600;
  letter-spacing: 0.14em;
}
.scc-stage-wrap {
  position: relative;
  flex: 1;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1500px;
  isolation: isolate;
  z-index: 2;
}
.scc-stage {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  transform-style: preserve-3d;
  pointer-events: none;
  will-change: transform;
}
.scc-card {
  position: absolute;
  aspect-ratio: 16 / 10;
  width: 420px;
  padding: 0;
  overflow: hidden;
  border-radius: 14px;
  background: #141416;
  cursor: pointer;
  pointer-events: auto;
  text-align: left;
  transform-style: preserve-3d;
  will-change: transform, opacity;
  outline: none;
  transition: box-shadow 500ms ease, border-color 400ms ease, filter 450ms ease;
}
.scc-root[data-theme="dark"] .scc-card {
  border: 1px solid rgba(255, 255, 255, 0.11);
  box-shadow: 0 26px 70px -14px rgba(0, 0, 0, 0.85);
}
.scc-root[data-theme="light"] .scc-card {
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 24px 60px -14px rgba(0, 0, 0, 0.18);
  background: #f4f4f5;
}
.scc-root[data-theme="dark"] .scc-card.is-hero {
  cursor: zoom-in;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.22), 0 36px 94px -16px rgba(0, 0, 0, 0.94);
}
.scc-root[data-theme="light"] .scc-card.is-hero {
  cursor: zoom-in;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.1), 0 32px 76px -16px rgba(0, 0, 0, 0.26);
}
.scc-expand-badge {
  position: absolute;
  right: 14px;
  bottom: 14px;
  width: 38px;
  height: 38px;
  border-radius: 9999px;
  display: grid;
  place-items: center;
  background: rgba(12, 12, 14, 0.78);
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  opacity: 0;
  transform: translateY(4px) scale(0.92);
  transition: opacity 250ms ease, transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
  z-index: 4;
}
.scc-expand-badge svg {
  width: 15px;
  height: 15px;
}
.scc-card.is-hero:hover .scc-expand-badge,
.scc-card.is-hero:focus-visible .scc-expand-badge {
  opacity: 1;
  transform: translateY(0) scale(1);
}
.scc-view-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  height: 42px;
  padding: 0 1rem;
  border-radius: 9999px;
  cursor: pointer;
  color: inherit;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), background-color 250ms ease, border-color 250ms ease;
}
.scc-view-btn svg {
  width: 13px;
  height: 13px;
}
.scc-root[data-theme="dark"] .scc-view-btn {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.24);
}
.scc-root[data-theme="dark"] .scc-view-btn:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: translateY(-1px);
}
.scc-root[data-theme="light"] .scc-view-btn {
  background: #111111;
  color: #FFFFFF;
  border: 1px solid #111111;
}
.scc-card:focus-visible {
  outline: 2px solid #FFFFFF;
  outline-offset: 3px;
}
.scc-root[data-theme="light"] .scc-card:focus-visible {
  outline-color: #111111;
}
.scc-card-float {
  width: 100%;
  height: 100%;
  pointer-events: none;
  will-change: transform;
}
.scc-card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}
.scc-card-fallback {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: 100%;
  height: 100%;
  padding: 1.25rem;
  background: #171717;
  color: #FFFFFF;
}
.scc-root[data-theme="light"] .scc-card-fallback {
  background: #F5F5F5;
  color: #171717;
}
.scc-card-fallback-title {
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.scc-card-fallback-sub {
  font-size: 0.75rem;
  margin-top: 0.25rem;
  opacity: 0.65;
}
.scc-hud {
  position: absolute;
  left: clamp(20px, 3.6vw, 44px);
  right: clamp(20px, 3.6vw, 44px);
  bottom: clamp(18px, 3vw, 30px);
  z-index: 50;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  pointer-events: none;
}
.scc-caption {
  min-width: 0;
  max-width: min(460px, 64%);
  transition: opacity 320ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
}
.scc-caption.is-swapping {
  opacity: 0;
  transform: translateY(6px);
}
.scc-caption-title {
  margin: 0;
  font-size: clamp(1rem, 1.4vw, 1.25rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
}
.scc-caption-sub {
  margin: 0.2rem 0 0;
  font-size: 0.8rem;
  line-height: 1.4;
  opacity: 0.62;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.scc-controls {
  position: relative;
  z-index: 60;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  pointer-events: auto;
  flex-shrink: 0;
}
.scc-counter {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  letter-spacing: 0.16em;
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
  min-width: 4.5rem;
  text-align: center;
}
.scc-counter i {
  font-style: normal;
  opacity: 0.48;
}
.scc-btn {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 9999px;
  cursor: pointer;
  color: inherit;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), background-color 250ms ease, border-color 250ms ease;
}
.scc-root[data-theme="dark"] .scc-btn {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.03));
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 10px 26px -10px rgba(0, 0, 0, 0.72);
}
.scc-root[data-theme="dark"] .scc-btn:hover {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.08));
  border-color: rgba(255, 255, 255, 0.34);
  transform: translateY(-1px) scale(1.05);
}
.scc-root[data-theme="light"] .scc-btn {
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(0, 0, 0, 0.14);
  box-shadow: 0 8px 20px -10px rgba(0, 0, 0, 0.18);
}
.scc-root[data-theme="light"] .scc-btn:hover {
  background: #F4F4F5;
  border-color: rgba(0, 0, 0, 0.28);
  transform: translateY(-1px) scale(1.05);
}
.scc-btn:active {
  transform: scale(0.94);
}
.scc-btn:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.scc-btn svg {
  width: 16px;
  height: 16px;
}
@media (max-width: 1023px) {
  .scc-root {
    height: 580px;
  }
  .scc-card {
    width: 400px;
  }
}
@media (max-width: 639px) {
  .scc-root {
    height: 460px;
  }
  .scc-card {
    width: 260px;
  }
  .scc-top span {
    display: none;
  }
  .scc-hud {
    align-items: center;
    gap: 0.5rem;
  }
  .scc-caption {
    max-width: 42%;
  }
  .scc-caption-title {
    font-size: 0.92rem;
  }
  .scc-caption-sub {
    display: none;
  }
  .scc-controls {
    gap: 0.45rem;
  }
  .scc-btn {
    width: 36px;
    height: 36px;
  }
  .scc-view-btn {
    height: 36px;
    padding: 0 0.65rem;
    font-size: 10px;
  }
  .scc-view-btn span {
    display: none;
  }
  .scc-counter {
    min-width: 3rem;
    font-size: 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .scc-root,
  .scc-card,
  .scc-caption,
  .scc-btn {
    transition: none !important;
  }
}
`;

function ensureStyles() {
  if (document.getElementById("spatial-card-carousel-styles")) return;
  const style = document.createElement("style");
  style.id = "spatial-card-carousel-styles";
  style.textContent = SPATIAL_STYLES;
  document.head.appendChild(style);
}

/**
 * Mounts an independent SpatialCardCarousel instance inside `container`.
 */
export function initSpatialCardCarousel(container, options = {}) {
  if (!container) return null;
  const items = Array.isArray(options.items) ? options.items : [];
  const total = items.length;
  if (total === 0) return null;

  ensureStyles();

  const resolvedTheme =
    options.theme === "light"
      ? "light"
      : options.theme === "dark"
        ? "dark"
        : window.matchMedia?.("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";

  const autoPlay = options.autoPlay !== undefined ? Boolean(options.autoPlay) : true;
  const interval = Math.max(
    900,
    typeof options.interval === "number" && Number.isFinite(options.interval)
      ? options.interval
      : 2400,
  );
  const pauseOnHover = options.pauseOnHover !== undefined ? Boolean(options.pauseOnHover) : true;
  const label = options.label || options.ariaLabel || "3D spatial card showcase";
  const hint = options.hint || "Click center to view · Drag or arrows";
  const captureWheel = options.captureWheel !== undefined ? Boolean(options.captureWheel) : false;
  const onActiveChange = typeof options.onActiveChange === "function" ? options.onActiveChange : null;
  const onSelect = typeof options.onSelect === "function" ? options.onSelect : null;

  const initialRaw = typeof options.initialIndex === "number" ? options.initialIndex : 0;
  let activeIndex = ((initialRaw % total) + total) % total;
  let isHovered = false;
  let isFocused = false;
  let externalPause = false;
  let isVisible = true;
  let disposed = false;
  let autoTimer = null;
  let captionSwapTimer = null;
  let rafId = 0;
  let lastTime = 0;

  const motionQuery = window.matchMedia?.(REDUCED_MOTION);
  let shouldReduceMotion = motionQuery ? motionQuery.matches : false;

  // Pointer & wheel interaction refs
  let dragStart = null;
  let downCardState = null;
  let didDrag = false;
  let suppressClickUntil = 0;
  let wheelAccumulator = 0;
  let wheelLockTime = 0;

  // GPU-accelerated pointer tilt springs (zero layout thrash)
  let rawPointerX = 0;
  let rawPointerY = 0;
  const smoothTiltY = { value: 0, vel: 0 };
  const smoothTiltX = { value: 0, vel: 0 };

  // Build DOM
  container.innerHTML = "";

  const root = document.createElement("div");
  root.className = "scc-root";
  root.dataset.theme = resolvedTheme;
  root.tabIndex = 0;
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "carousel");
  root.setAttribute("aria-label", label);

  const glow = document.createElement("div");
  glow.className = "scc-glow";
  glow.setAttribute("aria-hidden", "true");

  const grain = document.createElement("div");
  grain.className = "scc-grain";
  grain.setAttribute("aria-hidden", "true");

  const liveEl = document.createElement("div");
  liveEl.className = "scc-sr-only";
  liveEl.setAttribute("aria-live", "polite");

  const topBar = document.createElement("div");
  topBar.className = "scc-top";
  topBar.innerHTML = `<b>${escapeHtml(label)}</b><span>${escapeHtml(hint)}</span>`;

  const stageWrap = document.createElement("div");
  stageWrap.className = "scc-stage-wrap";

  const stage = document.createElement("div");
  stage.className = "scc-stage";

  let refW = 480;
  let refH = 295;

  function computeCardBox(item, stageW) {
    const scale = stageW < 640 ? 0.56 : stageW < 1024 ? 0.78 : Math.min(1, stageW / 1220);
    const aspect = typeof item.aspect === "number" && item.aspect > 0 ? item.aspect : 1.6;
    const base = { w: 480, h: 295 };

    let w;
    let h;
    if (aspect >= 2.2) {
      // Panoramic architectural sheet / elevation drawing
      w = 536;
      h = 216;
    } else if (aspect >= 1.45) {
      w = 496;
      h = Math.min(Math.round(w / aspect), 316);
    } else if (aspect >= 1.15) {
      h = 316;
      w = Math.round(h * aspect);
    } else {
      h = 316;
      w = Math.round(h * aspect);
    }
    return {
      w: Math.round(w * scale),
      h: Math.round(h * scale),
      refW: Math.round(base.w * scale),
      refH: Math.round(base.h * scale),
    };
  }

  // Per-card spring state (exact orbital slots)
  const cardStates = items.map((item, idx) => {
    const offset = (idx - activeIndex + total) % total;
    const initialSlot = getOrbitalSlot(offset, total);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "scc-card";
    if (item.bg) {
      btn.style.background = item.bg;
    }

    const floatWrap = document.createElement("div");
    floatWrap.className = "scc-card-float";
    if (item.pad) {
      floatWrap.style.padding = item.pad;
      floatWrap.style.boxSizing = "border-box";
    }

    if (typeof item.renderContent === "function") {
      const rendered = item.renderContent();
      if (rendered instanceof Node) {
        floatWrap.appendChild(rendered);
      } else if (typeof rendered === "string") {
        floatWrap.innerHTML = rendered;
      }
    } else if (item.image) {
      const img = document.createElement("img");
      img.className = "scc-card-img";
      img.src = item.image;
      img.alt = item.imageAlt || item.title || "";
      img.draggable = false;
      if (item.fit) {
        img.style.objectFit = item.fit;
      }
      if (item.pos) {
        img.style.objectPosition = item.pos;
      }
      floatWrap.appendChild(img);
    } else {
      floatWrap.innerHTML = `
        <div class="scc-card-fallback">
          <span class="scc-card-fallback-title">${escapeHtml(item.title)}</span>
          ${item.subtitle ? `<span class="scc-card-fallback-sub">${escapeHtml(item.subtitle)}</span>` : ""}
        </div>
      `;
    }

    btn.appendChild(floatWrap);
    if (onSelect) {
      const badge = document.createElement("span");
      badge.className = "scc-expand-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>`;
      btn.appendChild(badge);
    }
    stage.appendChild(btn);

    const state = {
      idx,
      item,
      btn,
      floatWrap,
      hovered: false,
      springs: {
        xPct: { value: initialSlot.xPct, vel: 0 },
        yPct: { value: initialSlot.yPct, vel: 0 },
        zPx: { value: shouldReduceMotion ? 0 : initialSlot.zPx, vel: 0 },
        scale: { value: initialSlot.scale, vel: 0 },
        rotateX: { value: shouldReduceMotion ? 0 : initialSlot.rotateX, vel: 0 },
        rotateY: { value: shouldReduceMotion ? 0 : initialSlot.rotateY, vel: 0 },
        rotateZ: { value: shouldReduceMotion ? 0 : initialSlot.rotateZ, vel: 0 },
        opacity: { value: initialSlot.opacity, vel: 0 },
      },
      hoverScale: { value: 1, vel: 0 },
      hoverOpacityBoost: { value: 0, vel: 0 },
      floatY: { value: 0, vel: 0 },
      floatPhase: idx * 1.15,
      floatDuration: 5 + (idx % 3) * 0.9,
      floatAmp: idx % 2 === 0 ? -5 : 5,
    };

    function activateCard() {
      if (state.idx === activeIndex) {
        if (onSelect) {
          onSelect(activeIndex, items[activeIndex]);
        } else {
          stepBy(1);
        }
      } else {
        selectIndex(state.idx);
      }
    }

    state.activate = activateCard;

    btn.addEventListener("click", (e) => {
      // Ignore synthetic click immediately following a handled pointerup or drag
      if (performance.now() < suppressClickUntil || didDrag) {
        e.preventDefault();
        return;
      }
      activateCard();
    });

    btn.addEventListener("pointerenter", () => {
      state.hovered = true;
      kick();
    });

    btn.addEventListener("pointerleave", () => {
      state.hovered = false;
      kick();
    });

    return state;
  });

  stageWrap.appendChild(stage);

  // Subtle bottom editorial HUD (active title/subtitle + counter + prev/next)
  const hud = document.createElement("div");
  hud.className = "scc-hud";
  hud.innerHTML = `
    <div class="scc-caption">
      <h4 class="scc-caption-title"></h4>
      <p class="scc-caption-sub"></p>
    </div>
    <div class="scc-controls">
      ${onSelect ? `<button type="button" class="scc-view-btn" data-action="view" aria-label="View full design">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
        <span>View</span>
      </button>` : ""}
      <button type="button" class="scc-btn" data-dir="-1" aria-label="Previous design">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
      </button>
      <span class="scc-counter">01 <i>/ ${pad2(total)}</i></span>
      <button type="button" class="scc-btn" data-dir="1" aria-label="Next design">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>
      </button>
    </div>
  `;

  const captionEl = hud.querySelector(".scc-caption");
  const titleEl = hud.querySelector(".scc-caption-title");
  const subtitleEl = hud.querySelector(".scc-caption-sub");
  const counterEl = hud.querySelector(".scc-counter");
  const prevBtn = hud.querySelector('[data-dir="-1"]');
  const nextBtn = hud.querySelector('[data-dir="1"]');
  const viewBtn = hud.querySelector('[data-action="view"]');

  root.appendChild(glow);
  root.appendChild(grain);
  root.appendChild(liveEl);
  root.appendChild(topBar);
  root.appendChild(stageWrap);
  root.appendChild(hud);
  container.appendChild(root);

  function syncCardMeta(animateCaption = true) {
    const activeItem = items[activeIndex];
    liveEl.textContent = `Showing ${activeItem.title} (${activeIndex + 1} of ${total})`;
    counterEl.innerHTML = `${pad2(activeIndex + 1)} <i>/ ${pad2(total)}</i>`;

    if (animateCaption && !shouldReduceMotion) {
      if (captionSwapTimer) clearTimeout(captionSwapTimer);
      captionEl.classList.add("is-swapping");
      captionSwapTimer = setTimeout(() => {
        titleEl.textContent = activeItem.title || "";
        subtitleEl.textContent = activeItem.subtitle || "";
        subtitleEl.style.display = activeItem.subtitle ? "block" : "none";
        captionEl.classList.remove("is-swapping");
      }, 150);
    } else {
      titleEl.textContent = activeItem.title || "";
      subtitleEl.textContent = activeItem.subtitle || "";
      subtitleEl.style.display = activeItem.subtitle ? "block" : "none";
      captionEl.classList.remove("is-swapping");
    }

    cardStates.forEach((st) => {
      const offset = (st.idx - activeIndex + total) % total;
      const isHero = offset === 0;
      const slot = getOrbitalSlot(offset, total);

      st.btn.classList.toggle("is-hero", isHero);
      st.btn.setAttribute(
        "aria-label",
        isHero
          ? onSelect
            ? `View ${st.item.title} in full size`
            : `${st.item.title} (active, click to advance)`
          : `Focus ${st.item.title}`,
      );
      if (isHero) {
        st.btn.setAttribute("aria-current", "true");
      } else {
        st.btn.removeAttribute("aria-current");
      }
      st.btn.style.zIndex = String(slot.zIndex);
      st.btn.style.filter =
        !shouldReduceMotion && slot.blur > 0 ? `blur(${slot.blur}px)` : "";
    });
  }

  function updateCardSizes() {
    const stageW = stageWrap.clientWidth || root.clientWidth || 1180;
    cardStates.forEach((st) => {
      const box = computeCardBox(st.item, stageW);
      refW = box.refW;
      refH = box.refH;
      st.btn.style.width = `${box.w}px`;
      st.btn.style.height = `${box.h}px`;
      st.btn.style.aspectRatio = "auto";
      applyCardTransform(st);
    });
  }

  function applyCardTransform(st) {
    const s = st.springs;
    const isHero = (st.idx - activeIndex + total) % total === 0;
    const scaleFinal = s.scale.value * st.hoverScale.value;
    const opacityTargetBoost = st.hoverOpacityBoost.value;
    const opacityFinal = Math.max(
      0,
      Math.min(1, s.opacity.value + opacityTargetBoost),
    );
    const tx = (refW * s.xPct.value) / 100;
    const ty = (refH * s.yPct.value) / 100;

    if (shouldReduceMotion) {
      st.btn.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) scale(${scaleFinal.toFixed(4)})`;
      st.btn.style.opacity = String(isHero ? 1 : opacityFinal * 0.85);
      st.floatWrap.style.transform = "translate3d(0, 0, 0)";
    } else {
      st.btn.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${s.zPx.value.toFixed(2)}px) rotateX(${s.rotateX.value.toFixed(3)}deg) rotateY(${s.rotateY.value.toFixed(3)}deg) rotateZ(${s.rotateZ.value.toFixed(3)}deg) scale(${scaleFinal.toFixed(4)})`;
      st.btn.style.opacity = opacityFinal.toFixed(4);
      st.floatWrap.style.transform = `translate3d(0, ${st.floatY.value.toFixed(3)}px, 0)`;
    }
  }

  function restartAutoplay() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    if (
      disposed ||
      !autoPlay ||
      total <= 1 ||
      !isVisible ||
      externalPause ||
      shouldReduceMotion ||
      (pauseOnHover && isHovered)
    ) {
      return;
    }
    autoTimer = setInterval(() => {
      activeIndex = (activeIndex + 1) % total;
      syncCardMeta(true);
      onActiveChange?.(activeIndex, items[activeIndex]);
      kick();
    }, interval);
  }

  function selectIndex(nextIdx) {
    const normalized = ((nextIdx % total) + total) % total;
    if (normalized !== activeIndex) {
      activeIndex = normalized;
      syncCardMeta(true);
      onActiveChange?.(activeIndex, items[activeIndex]);
    }
    restartAutoplay();
    kick();
  }

  function stepBy(delta) {
    selectIndex(activeIndex + delta);
  }

  function tick(now) {
    rafId = 0;
    if (disposed) return;

    const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
    lastTime = now;

    // Sub-step integration for silky spring stability
    const subSteps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / subSteps;

    // 1. Pointer tilt stage parallax
    const tiltTargetY = shouldReduceMotion ? 0 : rawPointerX;
    const tiltTargetX = shouldReduceMotion ? 0 : rawPointerY;
    for (let k = 0; k < subSteps; k++) {
      stepSpring(smoothTiltY, tiltTargetY, TILT_SPRING, h);
      stepSpring(smoothTiltX, tiltTargetX, TILT_SPRING, h);
    }

    const stageRotateY = smoothTiltY.value * 12; // [-0.5, 0.5] -> [-6, 6] deg
    const stageRotateX = smoothTiltX.value * -10; // [-0.5, 0.5] -> [5, -5] deg
    stage.style.transform = shouldReduceMotion
      ? "rotateX(0deg) rotateY(0deg)"
      : `rotateX(${stageRotateX.toFixed(3)}deg) rotateY(${stageRotateY.toFixed(3)}deg)`;

    let needsMore =
      !isSpringSettled(smoothTiltY, tiltTargetY, 0.0005) ||
      !isSpringSettled(smoothTiltX, tiltTargetX, 0.0005);

    // 2. Card orbital slots + hover lift + isolated ambient float
    const timeSec = now / 1000;
    for (let i = 0; i < cardStates.length; i++) {
      const st = cardStates[i];
      const offset = (st.idx - activeIndex + total) % total;
      const isHero = offset === 0;
      const slot = getOrbitalSlot(offset, total);

      const targetZ = shouldReduceMotion ? 0 : slot.zPx;
      const targetRX = shouldReduceMotion ? 0 : slot.rotateX;
      const targetRY = shouldReduceMotion ? 0 : slot.rotateY;
      const targetRZ = shouldReduceMotion ? 0 : slot.rotateZ;
      const targetHoverScale = !isHero && !shouldReduceMotion && st.hovered ? 1.1 : 1;
      const targetOpacityBoost =
        !isHero && !shouldReduceMotion && st.hovered ? 1 - slot.opacity : 0;

      for (let k = 0; k < subSteps; k++) {
        stepSpring(st.springs.xPct, slot.xPct, ORBITAL_SPRING, h);
        stepSpring(st.springs.yPct, slot.yPct, ORBITAL_SPRING, h);
        stepSpring(st.springs.zPx, targetZ, ORBITAL_SPRING, h);
        stepSpring(st.springs.scale, slot.scale, ORBITAL_SPRING, h);
        stepSpring(st.springs.rotateX, targetRX, ORBITAL_SPRING, h);
        stepSpring(st.springs.rotateY, targetRY, ORBITAL_SPRING, h);
        stepSpring(st.springs.rotateZ, targetRZ, ORBITAL_SPRING, h);
        stepSpring(st.springs.opacity, slot.opacity, ORBITAL_SPRING, h);
        stepSpring(st.hoverScale, targetHoverScale, HOVER_SPRING, h);
        stepSpring(st.hoverOpacityBoost, targetOpacityBoost, HOVER_SPRING, h);
      }

      // Isolated ambient float on inner wrapper
      if (shouldReduceMotion || isHero) {
        st.floatY.value += (0 - st.floatY.value) * Math.min(1, dt * 8);
        if (Math.abs(st.floatY.value) > 0.05) needsMore = true;
      } else {
        const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * (timeSec + st.floatPhase)) / st.floatDuration);
        st.floatY.value = wave * st.floatAmp;
        needsMore = true;
      }

      applyCardTransform(st);

      if (
        !isSpringSettled(st.springs.xPct, slot.xPct, 0.03) ||
        !isSpringSettled(st.springs.yPct, slot.yPct, 0.03) ||
        !isSpringSettled(st.springs.zPx, targetZ, 0.08) ||
        !isSpringSettled(st.springs.scale, slot.scale, 0.001) ||
        !isSpringSettled(st.springs.rotateX, targetRX, 0.02) ||
        !isSpringSettled(st.springs.rotateY, targetRY, 0.02) ||
        !isSpringSettled(st.springs.rotateZ, targetRZ, 0.02) ||
        !isSpringSettled(st.springs.opacity, slot.opacity, 0.002) ||
        !isSpringSettled(st.hoverScale, targetHoverScale, 0.001) ||
        !isSpringSettled(st.hoverOpacityBoost, targetOpacityBoost, 0.002)
      ) {
        needsMore = true;
      }
    }

    if (needsMore && isVisible && !disposed) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTime = 0;
    }
  }

  function kick() {
    if (!rafId && isVisible && !disposed) {
      rafId = requestAnimationFrame(tick);
    }
  }

  // Event Handlers
  const onWheel = (e) => {
    if (total <= 1) return;
    const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    // Avoid trapping normal vertical page scroll unless explicitly opted-in, shifted, or focused
    if (!isHorizontal && !captureWheel && !e.shiftKey && !isFocused) return;

    const dominantDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(dominantDelta) < 2) return;

    e.preventDefault();

    const now = performance.now();
    if (now - wheelLockTime < 260) return;

    wheelAccumulator += dominantDelta;
    if (Math.abs(wheelAccumulator) >= 36) {
      const direction = wheelAccumulator > 0 ? 1 : -1;
      wheelAccumulator = 0;
      wheelLockTime = now;
      stepBy(direction);
    }
  };

  const onPointerEnter = () => {
    isHovered = true;
    restartAutoplay();
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest?.(".scc-controls")) return;
    const hitBtn = e.target.closest?.(".scc-card");
    downCardState = hitBtn ? cardStates.find((st) => st.btn === hitBtn) || null : null;
    dragStart = { x: e.clientX, y: e.clientY };
    didDrag = false;
  };

  const onPointerMove = (e) => {
    if (dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 14) didDrag = true;
    }

    if (shouldReduceMotion) return;
    const rect = root.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    rawPointerX = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    rawPointerY = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
    kick();
  };

  const onPointerUp = (e) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    const wasCard = downCardState;
    const wasDrag = didDrag;
    dragStart = null;
    downCardState = null;

    if (!wasDrag && Math.hypot(dx, dy) <= 14) {
      didDrag = false;
      if (wasCard) {
        suppressClickUntil = performance.now() + 400;
        wasCard.activate();
      }
      return;
    }

    const primaryDelta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    if (Math.abs(primaryDelta) >= 42) {
      stepBy(primaryDelta < 0 ? 1 : -1);
    }
    suppressClickUntil = performance.now() + 250;
    setTimeout(() => {
      didDrag = false;
    }, 0);
  };

  const onPointerCancel = () => {
    dragStart = null;
    downCardState = null;
    didDrag = false;
  };

  const onPointerLeave = () => {
    isHovered = false;
    dragStart = null;
    didDrag = false;
    rawPointerX = 0;
    rawPointerY = 0;
    restartAutoplay();
    kick();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      stepBy(-1);
    }
  };

  const onFocusIn = () => {
    isFocused = true;
  };

  const onFocusOut = (e) => {
    if (!root.contains(e.relatedTarget)) {
      isFocused = false;
    }
  };

  const onPrevClick = (e) => {
    e.stopPropagation();
    stepBy(-1);
  };

  const onNextClick = (e) => {
    e.stopPropagation();
    stepBy(1);
  };

  const onViewClick = (e) => {
    e.stopPropagation();
    onSelect?.(activeIndex, items[activeIndex]);
  };

  const onMotionChange = (e) => {
    shouldReduceMotion = Boolean(e.matches);
    syncCardMeta(false);
    restartAutoplay();
    kick();
  };

  root.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("pointerenter", onPointerEnter);
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
  root.addEventListener("pointerleave", onPointerLeave);
  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("focusout", onFocusOut);
  prevBtn.addEventListener("click", onPrevClick);
  nextBtn.addEventListener("click", onNextClick);
  viewBtn?.addEventListener("click", onViewClick);
  motionQuery?.addEventListener("change", onMotionChange);

  const ro = new ResizeObserver(updateCardSizes);
  ro.observe(root);

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries[0]) return;
      isVisible = entries[0].isIntersecting;
      restartAutoplay();
      if (isVisible) kick();
    },
    { threshold: 0.05 },
  );
  io.observe(root);

  // Initial render
  syncCardMeta(false);
  updateCardSizes();
  restartAutoplay();
  kick();

  return {
    selectIndex,
    stepBy,
    setExternalPause: (flag) => {
      externalPause = Boolean(flag);
      restartAutoplay();
    },
    next: () => stepBy(1),
    prev: () => stepBy(-1),
    getIndex: () => activeIndex,
    destroy: () => {
      disposed = true;
      if (autoTimer) clearInterval(autoTimer);
      if (captionSwapTimer) clearTimeout(captionSwapTimer);
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerenter", onPointerEnter);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      prevBtn.removeEventListener("click", onPrevClick);
      nextBtn.removeEventListener("click", onNextClick);
      viewBtn?.removeEventListener("click", onViewClick);
      motionQuery?.removeEventListener("change", onMotionChange);
      container.innerHTML = "";
    },
  };
}

export default initSpatialCardCarousel;
