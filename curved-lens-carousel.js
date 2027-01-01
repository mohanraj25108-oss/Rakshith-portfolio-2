/**
 * CurvedLensCarousel — Vanilla ES Module port of 3d-curved-carousel.tsx
 * A photo carousel seen through a curved WebGL lens. The middle card reads flat,
 * and outer cards grow taller and bend with a subtle chromatic rim fringe.
 * Supports multiple completely independent instances on the same page.
 */

// #region motion
/** Wraps any index into 0..n-1. */
export function wrap(i, n) {
  return n > 0 ? ((i % n) + n) % n : 0;
}

/** Signed distance of slide i from the scroll position, taking the short way round a loop of n. */
export function offsetOf(i, pos, n) {
  if (n <= 0) return 0;
  return wrap(i - pos + n / 2, n) - n / 2;
}

/** Where a flick comes to rest: the nearest whole slide past the release, at most `max` away. */
export function restFor(pos, velocity, max = 3) {
  const throwTo = pos + Math.max(-max, Math.min(max, velocity * 0.18));
  return Math.round(throwTo);
}

/** One step of a critically damped spring (slides, slides/s, seconds). */
export function springStep(pos, vel, target, dt, omega = 11) {
  const a = (target - pos) * omega * omega - vel * 2 * omega;
  const v = vel + a * dt;
  return [pos + v * dt, v];
}

/** Card size in px for a stage of w × h: portrait cards, smaller share of a wide stage. */
export function cardSize(w, h) {
  const cw = Math.min(w < 640 ? w * 0.54 : w * 0.24, h * 0.42);
  return [Math.round(cw), Math.round(cw * 1.25)];
}

/** "01" style counter. */
export function pad2(n) {
  return n < 10 ? "0" + n : String(n);
}
// #endregion

const VERT =
  "attribute vec2 aPos;" +
  "uniform vec2 uRes;uniform vec2 uSize;uniform float uX;uniform float uBend;uniform float uVel;uniform float uIntro;uniform float uLift;" +
  "varying vec2 vUv;varying float vX;" +
  "void main(){" +
  "vec2 p=vec2(uX+(aPos.x-.5)*uSize.x,(aPos.y-.5)*uSize.y);" +
  "p.y-=(1.-uIntro)*uSize.y*.9;" +
  "vec2 n=p/(uRes*.5);" +
  "float x=clamp(n.x,-1.4,1.4);" +
  "n.y*=1.+uBend*x*x;" +
  "n.y+=uVel*.05*sin(aPos.x*3.14159)*(aPos.y-.5);" +
  "n.x*=1.-.06*uBend*x*x;n.y+=uLift;" +
  "vUv=aPos;vX=x;" +
  "gl_Position=vec4(n,0.,1.);}";

const FRAG =
  "precision highp float;" +
  "uniform sampler2D uTex;uniform vec2 uSize;uniform float uAspect;uniform float uVel;uniform float uIntro;uniform float uShift;uniform float uReady;" +
  "varying vec2 vUv;varying float vX;" +
  "float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
  "void main(){" +
  "float a=uSize.x/uSize.y;vec2 uv=vUv-.5;" +
  "if(uAspect>a)uv.x*=a/uAspect;else uv.y*=uAspect/a;" +
  "float zoom=1.+abs(uShift)*2.2;uv=uv/zoom+.5;uv.x+=uShift;" +
  "float ca=(.0012+.0045*vX*vX)*(1.+abs(uVel)*1.2);" +
  "vec3 c=vec3(texture2D(uTex,uv+vec2(ca,0.)).r,texture2D(uTex,uv).g,texture2D(uTex,uv-vec2(ca,0.)).b);" +
  "c=mix(vec3(.11,.11,.12),c,uReady);" +
  "c*=1.-.42*min(1.,vX*vX);" +
  "float d=box((vUv-.5)*uSize,uSize*.5,14.);" +
  "float rim=smoothstep(-5.,0.,d);" +
  "c+=rim*.10;" +
  "c+=.07*smoothstep(.55,1.,vUv.y)*(1.-abs(vX));" +
  "float al=smoothstep(.75,-.75,d)*uIntro;" +
  "gl_FragColor=vec4(c*al,al);}";

const CLC_STYLES = `
.clc-root{position:relative;width:100%;overflow:hidden;isolation:isolate;outline:none;user-select:none;-webkit-user-select:none;font-family:"Plus Jakarta Sans",ui-sans-serif,system-ui,sans-serif}
.clc-root:focus-visible{box-shadow:inset 0 0 0 2px var(--clc-ink)}
.clc-glow{position:absolute;inset:-20%;background:radial-gradient(50% 42% at 50% 44%,rgba(255,244,230,.09),transparent 70%);pointer-events:none}
.clc-grain{position:absolute;inset:0;opacity:.07;mix-blend-mode:overlay;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.clc-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y}
.clc-canvas:active{cursor:grabbing}
.clc-top{position:absolute;left:clamp(20px,4vw,48px);right:clamp(20px,4vw,48px);top:clamp(18px,3.2vw,34px);display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--clc-ink);opacity:.64;pointer-events:none}
.clc-top b{font-weight:600;letter-spacing:.14em}
.clc-copy{position:absolute;left:clamp(20px,4vw,48px);bottom:clamp(22px,3.8vw,42px);max-width:min(620px,68%);color:var(--clc-ink);pointer-events:none}
.clc-kicker{display:block;font-size:11px;letter-spacing:.24em;text-transform:uppercase;opacity:.58;margin-bottom:10px}
.clc-title{font-family:var(--clc-font);font-weight:400;font-size:clamp(34px,5.4vw,76px);line-height:.94;letter-spacing:-.02em;margin:0;display:block}
.clc-ch{display:inline-block;transform:translateY(105%) rotate(6deg);opacity:0;transition:transform .9s cubic-bezier(.2,.9,.1,1),opacity .6s ease}
.clc-line{display:block;overflow:hidden;padding-bottom:.08em}
.clc-in .clc-ch{transform:none;opacity:1}
.clc-cap{display:block;margin-top:12px;font-size:14px;line-height:1.5;opacity:0;transform:translateY(10px);transition:opacity .7s ease .25s,transform .7s cubic-bezier(.2,.9,.1,1) .25s;max-width:40ch}
.clc-in .clc-cap{opacity:.68;transform:none}
.clc-ctl{position:absolute;right:clamp(20px,4vw,48px);bottom:clamp(22px,3.8vw,42px);display:flex;flex-direction:column;align-items:flex-end;gap:14px;color:var(--clc-ink)}
.clc-count{font-size:12px;letter-spacing:.18em;font-variant-numeric:tabular-nums;opacity:.82}
.clc-count i{font-style:normal;opacity:.45}
.clc-bar{width:132px;height:2px;border-radius:2px;background:color-mix(in srgb,var(--clc-ink) 18%,transparent);overflow:hidden}
.clc-bar>span{display:block;height:100%;width:100%;background:var(--clc-ink);transform-origin:0 50%;transition:transform .7s cubic-bezier(.2,.9,.1,1)}
.clc-btns{display:flex;gap:10px}
.clc-btn{width:46px;height:46px;border-radius:999px;display:grid;place-items:center;color:var(--clc-ink);cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 10px 30px -10px rgba(0,0,0,.7);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .35s cubic-bezier(.3,1.6,.5,1),background .3s ease,border-color .3s ease}
.clc-btn:hover{transform:translateY(-2px) scale(1.06);background:linear-gradient(180deg,rgba(255,255,255,.24),rgba(255,255,255,.07));border-color:rgba(255,255,255,.32)}
.clc-btn:active{transform:scale(.94)}
.clc-btn:focus-visible{outline:2px solid var(--clc-ink);outline-offset:3px}
.clc-btn svg{width:18px;height:18px}
.clc-view-btn{height:46px;padding:0 18px;border-radius:999px;display:inline-flex;align-items:center;gap:8px;color:var(--clc-ink);font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.24),0 10px 30px -10px rgba(0,0,0,.7);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .35s cubic-bezier(.3,1.6,.5,1),background .3s ease,border-color .3s ease}
.clc-view-btn:hover{transform:translateY(-2px) scale(1.04);background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,.08));border-color:rgba(255,255,255,.36)}
.clc-view-btn:active{transform:scale(.95)}
.clc-view-btn:focus-visible{outline:2px solid var(--clc-ink);outline-offset:3px}
.clc-view-btn svg{width:14px;height:14px}
@media (max-width:640px){.clc-view-btn{height:46px;padding:0 14px}.clc-view-btn span{display:none}}
@media (max-width:480px){.clc-bar{display:none}.clc-btn{width:40px;height:40px}.clc-view-btn{height:40px;padding:0 12px}.clc-btns{gap:8px}}
.clc-fallback{position:absolute;left:50%;top:46%;width:min(62vw,340px);aspect-ratio:4/5;transform:translate(-50%,-50%);object-fit:cover;border-radius:14px;max-width:none;box-shadow:0 24px 60px -20px rgba(0,0,0,.75)}
@media (max-width:640px){.clc-copy{max-width:calc(100% - 40px);bottom:92px}.clc-title{font-size:clamp(30px,8vw,44px)}.clc-ctl{flex-direction:row;align-items:center;left:20px;right:20px;justify-content:space-between}.clc-bar{width:88px}.clc-top span{display:none}}
@media (prefers-reduced-motion:reduce){.clc-ch,.clc-cap,.clc-bar>span,.clc-btn{transition:opacity .2s ease}.clc-ch{transform:none}.clc-cap{transform:none}}
`;

function ensureStyles() {
  if (document.getElementById("clc-styles")) return;
  const style = document.createElement("style");
  style.id = "clc-styles";
  style.textContent = CLC_STYLES;
  document.head.appendChild(style);
}

function createShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn("curved-lens-carousel shader error:", gl.getShaderInfoLog(s));
  }
  return s;
}

/** A (segX × segY) grid of quads as triangles, positions 0..1. */
function grid(segX, segY) {
  const out = [];
  for (let y = 0; y < segY; y++) {
    for (let x = 0; x < segX; x++) {
      const x0 = x / segX;
      const x1 = (x + 1) / segX;
      const y0 = y / segY;
      const y1 = (y + 1) / segY;
      out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }
  return new Float32Array(out);
}

function buildCharsMarkup(text, base = 60) {
  const words = String(text || "").split(" ");
  let charOffset = 0;
  return words
    .map((word, w) => {
      const letters = word
        .split("")
        .map((ch, i) => {
          const delay = base + (charOffset + i) * 24;
          const safe = ch
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
          return `<span class="clc-ch" style="transition-delay:${delay}ms">${safe}</span>`;
        })
        .join("");
      charOffset += word.length + 1;
      return `<span style="display:inline-block;white-space:nowrap">${letters}</span>${w < words.length - 1 ? " " : ""}`;
    })
    .join("");
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Mounts an independent CurvedLensCarousel instance inside `container`.
 */
export function initCurvedLensCarousel(container, options = {}) {
  if (!container) return null;
  const slides = Array.isArray(options.slides) ? options.slides : [];
  const n = slides.length;
  if (n === 0) return null;

  ensureStyles();

  const label = options.label || "Portfolio Showcase";
  const bend = typeof options.bend === "number" ? options.bend : 0.55;
  const background = options.background || "#0e0e10";
  const ink = options.ink || "#f3ede4";
  const height = options.height || "min(82svh, 680px)";
  const dragHint = options.hint || "Drag to wander";
  const onChange = typeof options.onChange === "function" ? options.onChange : null;
  const onSelect = typeof options.onSelect === "function" ? options.onSelect : null;

  // Build isolated DOM for this instance
  container.innerHTML = "";
  const root = document.createElement("div");
  root.className = "clc-root" + (options.className ? " " + options.className : "");
  root.style.height = height;
  root.style.minHeight = "480px";
  root.style.background = background;
  root.style.setProperty("--clc-ink", ink);
  root.style.setProperty("--clc-font", 'ui-serif, Georgia, "Times New Roman", serif');
  root.tabIndex = 0;
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "carousel");
  root.setAttribute("aria-label", label);

  const glow = document.createElement("div");
  glow.className = "clc-glow";
  glow.setAttribute("aria-hidden", "true");

  const canvas = document.createElement("canvas");
  canvas.className = "clc-canvas";
  canvas.setAttribute("aria-hidden", "true");

  const fallbackImg = document.createElement("img");
  fallbackImg.className = "clc-fallback";
  fallbackImg.style.display = "none";

  const grain = document.createElement("div");
  grain.className = "clc-grain";
  grain.setAttribute("aria-hidden", "true");

  const topBar = document.createElement("div");
  topBar.className = "clc-top";
  topBar.innerHTML = `<b>${escapeHtml(label)}</b><span>${escapeHtml(dragHint)}</span>`;

  let copyEl = document.createElement("div");
  copyEl.className = "clc-copy";
  copyEl.setAttribute("aria-live", "polite");

  const ctl = document.createElement("div");
  ctl.className = "clc-ctl";
  ctl.innerHTML = `
    <span class="clc-count">01 <i>/ ${pad2(n)}</i></span>
    <span class="clc-bar" aria-hidden="true"><span style="transform:scaleX(${1 / n})"></span></span>
    <div class="clc-btns">
      ${onSelect ? `<button type="button" class="clc-view-btn" data-action="view" aria-label="View full design">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
        <span>View</span>
      </button>` : ""}
      <button type="button" class="clc-btn" data-dir="-1" aria-label="Previous slide">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <button type="button" class="clc-btn" data-dir="1" aria-label="Next slide">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  `;

  const countEl = ctl.querySelector(".clc-count");
  const barSpan = ctl.querySelector(".clc-bar > span");
  const prevBtn = ctl.querySelector('[data-dir="-1"]');
  const nextBtn = ctl.querySelector('[data-dir="1"]');
  const viewBtn = ctl.querySelector('[data-action="view"]');

  root.appendChild(glow);
  root.appendChild(canvas);
  root.appendChild(fallbackImg);
  root.appendChild(grain);
  root.appendChild(topBar);
  root.appendChild(copyEl);
  root.appendChild(ctl);
  container.appendChild(root);

  let shown = false;
  let useFallback = false;
  let currentIndex = 0;

  function renderCopy(idx, animate = true) {
    const slide = slides[idx] || slides[0];
    if (!slide) return;

    const nextCopy = document.createElement("div");
    nextCopy.className = "clc-copy";
    nextCopy.setAttribute("aria-live", "polite");

    const kickerHtml = slide.kicker
      ? `<span class="clc-kicker">${escapeHtml(slide.kicker)}</span>`
      : "";
    const titleHtml = `<h3 class="clc-title"><span class="clc-line">${buildCharsMarkup(slide.title, 60)}</span></h3>`;
    const capHtml = slide.caption
      ? `<span class="clc-cap">${escapeHtml(slide.caption)}</span>`
      : "";

    nextCopy.innerHTML = kickerHtml + titleHtml + capHtml;
    root.replaceChild(nextCopy, copyEl);
    copyEl = nextCopy;

    countEl.innerHTML = `${pad2(idx + 1)} <i>/ ${pad2(n)}</i>`;
    barSpan.style.transform = `scaleX(${(idx + 1) / n})`;

    if (useFallback) {
      fallbackImg.src = slide.image;
      fallbackImg.alt = slide.alt || slide.title;
      fallbackImg.style.display = "block";
      canvas.style.display = "none";
    }

    if (shown) {
      if (animate) {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (copyEl === nextCopy) nextCopy.classList.add("clc-in");
          }),
        );
      } else {
        nextCopy.classList.add("clc-in");
      }
    }
  }

  renderCopy(0, false);

  // WebGL Setup
  let gl = null;
  try {
    gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      antialias: true,
      alpha: true,
    });
  } catch (_) {
    gl = null;
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Fallback mode controller (keeps independent navigation even without WebGL)
  if (!gl) {
    useFallback = true;
    shown = true;
    renderCopy(0, true);
    const goFallback = (dir) => {
      currentIndex = wrap(currentIndex + dir, n);
      renderCopy(currentIndex, true);
      onChange?.(currentIndex, slides[currentIndex]);
    };
    prevBtn.addEventListener("click", () => goFallback(-1));
    nextBtn.addEventListener("click", () => goFallback(1));
    viewBtn?.addEventListener("click", () => onSelect?.(currentIndex, slides[currentIndex]));
    if (onSelect) {
      fallbackImg.style.cursor = "zoom-in";
      fallbackImg.addEventListener("click", () => onSelect(currentIndex, slides[currentIndex]));
    }
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goFallback(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goFallback(-1);
      }
    });
    return {
      go: goFallback,
      goToIndex: (idx) => {
        currentIndex = wrap(idx, n);
        renderCopy(currentIndex, true);
        onChange?.(currentIndex, slides[currentIndex]);
      },
      next: () => goFallback(1),
      prev: () => goFallback(-1),
      getIndex: () => currentIndex,
      destroy: () => {
        container.innerHTML = "";
      },
    };
  }

  const prog = gl.createProgram();
  const vs = createShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("curved-lens-carousel link error:", gl.getProgramInfoLog(prog));
    useFallback = true;
    shown = true;
    renderCopy(0, true);
    return null;
  }

  gl.useProgram(prog);
  const mesh = grid(36, 12);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = {};
  for (const k of [
    "uRes",
    "uSize",
    "uX",
    "uBend",
    "uVel",
    "uIntro",
    "uTex",
    "uAspect",
    "uShift",
    "uReady",
    "uLift",
  ]) {
    u[k] = gl.getUniformLocation(prog, k);
  }

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  let disposed = false;
  let W = 1,
    H = 1,
    dpr = 1,
    cw = 1,
    ch = 1,
    gap = 1;
  let pos = 0,
    vel = 0,
    target = 0;
  let intro = reduced.matches ? 1 : 0;
  let introStart = -1;
  let dragging = false,
    dragX = 0,
    dragPos = 0,
    lastX = 0,
    lastT = 0,
    flick = 0;
  let raf = 0,
    last = 0,
    visible = true;

  function kick() {
    if (!raf && visible && !disposed) {
      raf = requestAnimationFrame(frame);
    }
  }

  const tex = slides.map((s) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([28, 28, 30, 255]),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const entry = { t, aspect: 0.8, ready: false };
    const img = new Image();
    if (s.image && !s.image.startsWith("data:") && /^https?:/i.test(s.image)) {
      img.crossOrigin = "anonymous";
    }
    img.decoding = "async";
    img.onload = () => {
      if (disposed) return;
      try {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        const nw = img.naturalWidth || 800;
        const nh = img.naturalHeight || 1000;
        entry.aspect = nw / nh;
        entry.ready = true;
        kick();
      } catch (err) {
        console.warn("curved-lens-carousel texture upload failed:", s.image, err);
      }
    };
    img.onerror = () => {
      if (!disposed) {
        console.warn("curved-lens-carousel image failed to load:", s.image);
      }
    };
    img.src = s.image;
    return entry;
  });

  function resize(w, h) {
    W = Math.max(1, w);
    H = Math.max(1, h);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    [cw, ch] = cardSize(W, H);
    gap = cw * 0.14;
    gl.viewport(0, 0, canvas.width, canvas.height);
    kick();
  }

  function draw() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform2f(u.uSize, cw, ch);
    gl.uniform1f(u.uBend, bend);
    gl.uniform1f(u.uVel, reduced.matches ? 0 : Math.max(-1, Math.min(1, vel * 0.12)));
    gl.uniform1f(u.uLift, W < 640 ? 0.3 : 0.16);
    const step = cw + gap;

    for (let i = 0; i < n; i++) {
      const d = offsetOf(i, pos, n);
      const x = d * step;
      if (Math.abs(x) > W * 0.5 + step * 1.5) continue;
      const order = Math.abs(d);
      const t = Math.max(0, Math.min(1, (intro - order * 0.12) / 0.6));
      const e = 1 - Math.pow(1 - t, 3);
      gl.bindTexture(gl.TEXTURE_2D, tex[i].t);
      gl.uniform1f(u.uX, x);
      gl.uniform1f(u.uIntro, e);
      gl.uniform1f(u.uAspect, tex[i].aspect);
      gl.uniform1f(u.uReady, tex[i].ready ? 1 : 0);
      gl.uniform1f(u.uShift, Math.max(-0.03, Math.min(0.03, -d * 0.02)));
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 2);
    }
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;

    if (intro < 1) {
      if (introStart < 0) introStart = now;
      intro = Math.min(1.5, (now - introStart) / 1100);
      if (intro >= 1.5) intro = 1;
    }

    if (!dragging) {
      if (reduced.matches) {
        pos = target;
        vel = 0;
      } else {
        [pos, vel] = springStep(pos, vel, target, dt);
      }
    }

    const idx = wrap(Math.round(pos), n);
    if (idx !== currentIndex) {
      currentIndex = idx;
      renderCopy(idx, true);
      onChange?.(idx, slides[idx]);
    }

    draw();
    const settled =
      !dragging &&
      Math.abs(target - pos) < 0.0005 &&
      Math.abs(vel) < 0.001 &&
      (intro >= 1 || reduced.matches);

    if (settled) {
      pos = target;
      draw();
      last = 0;
    } else if (visible) {
      raf = requestAnimationFrame(frame);
    }
  }

  function go(dir) {
    target = Math.round(target) + dir;
    kick();
  }

  function goToIndex(idx) {
    const wrapped = wrap(idx, n);
    const d = offsetOf(wrapped, pos, n);
    target = Math.round(pos + d);
    kick();
  }

  function hitTestSlide(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return -1;
    const mx = ((clientX - r.left) / r.width) * 2 - 1;
    const my = -(((clientY - r.top) / r.height) * 2 - 1);
    const lift = W < 640 ? 0.3 : 0.16;
    const step = cw + gap;

    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const d = offsetOf(i, pos, n);
      const cx = d * step;
      if (Math.abs(cx) > W * 0.5 + step * 1.5) continue;
      const centerNdcX = cx / (W * 0.5);
      const xClamp = Math.max(-1.4, Math.min(1.4, centerNdcX));
      const stretchY = 1 + bend * xClamp * xClamp;
      const shrinkX = 1 - 0.06 * bend * xClamp * xClamp;
      const halfW = (cw / W) * shrinkX;
      const halfH = (ch / H) * stretchY;
      const cardCx = centerNdcX * shrinkX;
      if (Math.abs(mx - cardCx) <= halfW && Math.abs(my - lift) <= halfH) {
        const dist = Math.abs(d);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
    }
    return best;
  }

  let dragY = 0;
  let moved = false;

  const onDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true;
    moved = false;
    dragX = lastX = e.clientX;
    dragY = e.clientY;
    lastT = e.timeStamp;
    dragPos = pos;
    flick = 0;
    canvas.style.cursor = "grabbing";
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
    kick();
  };

  const onMove = (e) => {
    if (!dragging) {
      const hit = hitTestSlide(e.clientX, e.clientY);
      if (hit === currentIndex && onSelect) {
        canvas.style.cursor = "zoom-in";
      } else if (hit >= 0) {
        canvas.style.cursor = "pointer";
      } else {
        canvas.style.cursor = "grab";
      }
      return;
    }
    if (Math.hypot(e.clientX - dragX, e.clientY - dragY) > 12) {
      moved = true;
    }
    const step = cw + gap;
    const p = dragPos - (e.clientX - dragX) / step;
    const dts = Math.max(1, e.timeStamp - lastT) / 1000;
    flick = flick * 0.6 + (-(e.clientX - lastX) / step / dts) * 0.4;
    vel = flick;
    lastX = e.clientX;
    lastT = e.timeStamp;
    pos = p;
    kick();
  };

  const onUp = (e) => {
    if (!dragging) return;
    dragging = false;
    try {
      if (e && canvas.hasPointerCapture?.(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}
    if (!moved && e && e.type === "pointerup") {
      pos = dragPos;
      vel = 0;
      const hit = hitTestSlide(e.clientX, e.clientY);
      if (hit === currentIndex && onSelect) {
        canvas.style.cursor = "zoom-in";
        onSelect(currentIndex, slides[currentIndex]);
        kick();
        return;
      }
      if (hit >= 0 && hit !== currentIndex) {
        goToIndex(hit);
        canvas.style.cursor = "pointer";
        return;
      }
    }
    canvas.style.cursor = "grab";
    target = restFor(pos, flick);
    vel = flick;
    kick();
  };

  const onKey = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  };

  const onMotion = () => kick();
  const onPrevClick = () => go(-1);
  const onNextClick = () => go(1);
  const onViewClick = () => onSelect?.(currentIndex, slides[currentIndex]);

  prevBtn.addEventListener("click", onPrevClick);
  nextBtn.addEventListener("click", onNextClick);
  viewBtn?.addEventListener("click", onViewClick);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  root.addEventListener("keydown", onKey);
  reduced.addEventListener("change", onMotion);

  const ro = new ResizeObserver((entries) => {
    if (!entries[0]) return;
    const r = entries[0].contentRect;
    resize(r.width, r.height);
  });
  ro.observe(root);

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries[0]) return;
      visible = entries[0].isIntersecting;
      if (visible) {
        if (!shown) {
          shown = true;
          requestAnimationFrame(() =>
            requestAnimationFrame(() => copyEl.classList.add("clc-in")),
          );
        }
        kick();
      }
    },
    { threshold: 0.05 },
  );
  io.observe(root);

  // Initial measure so canvas is ready immediately even before first observer tick
  const rect = root.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    resize(rect.width, rect.height);
  }

  return {
    go,
    goToIndex,
    next: () => go(1),
    prev: () => go(-1),
    getIndex: () => currentIndex,
    destroy: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      prevBtn.removeEventListener("click", onPrevClick);
      nextBtn.removeEventListener("click", onNextClick);
      viewBtn?.removeEventListener("click", onViewClick);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      root.removeEventListener("keydown", onKey);
      reduced.removeEventListener("change", onMotion);
      for (const t of tex) gl.deleteTexture(t.t);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      container.innerHTML = "";
    },
  };
}
