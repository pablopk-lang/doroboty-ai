/**
 * Glyph portrait: a classical head made of code characters (Ciepły terminal v1.34, rule-10 exception,
 * home page hero only). Source: "Antinous detail bust NAMAthens.jpg" by Jebulon, Wikimedia Commons, CC0;
 * cropped, mirrored (he looks at the hero text), greyscale, 515×640 (`assets/antinous-map.jpg`).
 *
 * - Chiaroscuro: glyph density, weight and opacity follow light; lit planes are dense and clear, shadows
 *   thin out and dim, the back of the head sinks into the page. The outline is feathered, the neck fades.
 * - The head is larger than the hero (it rises above it); it sits a little left of the hero's right edge
 *   and moves right on narrower screens so it keeps clear of the text.
 * - First load or reload only: glyphs surface from the depth of the page (small, faint, then sharper)
 *   and fly in from every side of the hero. A route change back to the home page shows the head at once.
 * - Under the mouse glyphs come loose slowly; most drift a little, a few wander far. They return one by one.
 * - Some glyphs change character now and then; single glyphs of changing size (5–10px) float across the
 *   hero background, fading in and out.
 * Colours come from text tokens only (no signal colour). Reduced motion: the head is drawn still.
 *
 * The canvas is wider and taller than the hero (viewport width, a band above and below), so glyphs can
 * start on the page background. All coordinates below are canvas coordinates.
 */
import headMapUrl from "./assets/antinous-map.jpg";

const SETS = [
  ".:,;'`",
  "-=+~*^",
  "/\\<>()[]{}|!",
  "abcdefhkmnorsuvxz0123456789",
  "#%@&$80B",
] as const;
const ALL = SETS.join("");
const CELL_W = 5;
const CELL_H = 9;
const FONT_PX = 9;
const FACE_ASPECT = 515 / 640;
/** The head rises this far above the hero (into the space under the app bar)… */
const FACE_LIFT = 56;
/** …and reaches this far below it (the neck has faded out by then). */
const FACE_DROP = 14;
/** Preferred distance of the head from the hero's right edge (share of hero width, capped). */
const SHIFT_SHARE = 0.07;
const SHIFT_MAX = 90;
/** Gap kept between the text and the face; the head may slide off the viewport edge by this share. */
const TEXT_GAP = 12;
const OFFSCREEN_SHARE = 0.25;
/** Where even that is not enough, the head shrinks, but not below this share of its full size. */
const MIN_SCALE = 0.7;
const EXTEND_UP = 140;
const EXTEND_DOWN = 220;
const INTRO_MIN_MS = 2400;
const INTRO_MAX_MS = 3800;
const STAGGER_MS = 1800;
const REPEL_R = 150;
/** How far a fully loose glyph drifts, times its own power (most 0.15–1.05, a few wanderers 2.2–3.6). */
const SCATTER = 55;
/** Spread of a glyph's own direction around "away from the mouse" (±100°). */
const SPREAD = 1.75;
const SPRING = 0.035;
const DAMP = 0.88;
const HEAT_UP = 0.03;
const HEAT_DOWN = 0.015;
const SWAP_EVERY_MS = 90;
const SWAPS = 8;
/** One background glyph per this many square pixels of hero. */
const AMBIENT_AREA = 4500;
const MOTE_MIN_PX = 5;
const MOTE_MAX_PX = 10;
const NARROW = "(max-width: 760px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

/** Head outline in map coordinates (0–1), mirrored image; feathered when drawn. */
const OUTLINE = [
  [0.946, 0.237],
  [0.866, 0.108],
  [0.687, 0.043],
  [0.536, 0.012],
  [0.357, 0.03],
  [0.187, 0.09],
  [0.06, 0.18],
  [0.02, 0.281],
  [0.04, 0.41],
  [0.06, 0.518],
  [0.09, 0.6],
  [0.155, 0.655],
  [0.165, 0.71],
  [0.215, 0.77],
  [0.23, 0.845],
  [0.27, 0.905],
  [0.36, 0.945],
  [0.36, 1],
  [0.86, 1],
  [0.89, 0.77],
  [0.945, 0.64],
  [0.99, 0.482],
  [0.99, 0.338],
] as const;

/** Played once per page load; a route change back to the home page skips it. */
let introPlayed = false;

type Tone = 0 | 1 | 2;
type Glyph = {
  tx: number;
  ty: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  vx: number;
  vy: number;
  delay: number;
  dur: number;
  /** Depth during the flight: 0.1 = deep (small, faint), 1 = near (full size). */
  z: number;
  /** Opacity in place: dim in shadow, clearer in light (never full, so the head stays quiet). */
  a: number;
  /** How far this glyph has come loose under the mouse (0 = in place, 1 = fully loose). */
  heat: number;
  dir: number;
  power: number;
  phase: number;
  set: string;
  home: string;
  ch: string;
  tone: Tone;
};
type Group = { tone: Tone; a: number; glyphs: Glyph[] };
type Mote = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dur: number;
  max: number;
  size: number;
  swing: number;
  cycles: number;
  phase: number;
  ch: string;
};

const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Turns the photo into a 0–1 brightness map: contrast stretched inside the head, shadows pushed down,
 * a light centred on the face that leaves the back of the head in the dark, a wide feathered outline
 * and a neck that fades out.
 */
function brightnessMap(img: HTMLImageElement, w: number, h: number): Float32Array {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  const out = new Float32Array(w * h);
  if (!g) return out;
  g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data;

  // feathered outline: the path is drawn off canvas and only its blurred shadow lands on it
  g.clearRect(0, 0, w, h);
  g.save();
  g.shadowColor = "#fff";
  g.shadowBlur = w * 0.09;
  g.shadowOffsetX = w * 3;
  g.beginPath();
  OUTLINE.forEach(([u, v], i) => (i ? g.lineTo : g.moveTo).call(g, u * w - w * 3, v * h));
  g.closePath();
  g.fillStyle = "#fff";
  g.fill();
  g.restore();
  const mask = g.getImageData(0, 0, w, h).data;

  const lum = new Float32Array(w * h);
  const inside: number[] = [];
  for (let i = 0; i < w * h; i++) {
    lum[i] = px[i * 4] / 255;
    if (mask[i * 4 + 3] > 200) inside.push(lum[i]);
  }
  inside.sort((a, b) => a - b);
  const lo = inside[Math.floor(inside.length * 0.03)] ?? 0;
  const hi = inside[Math.floor(inside.length * 0.985)] ?? 1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const m = (mask[i * 4 + 3] / 255) ** 1.4;
      if (m === 0) continue;
      const tone = clamp01((lum[i] - lo) / (hi - lo)) ** 1.15;
      const d = Math.hypot((x / w - 0.32) * 1.1, y / h - 0.44) / 0.8;
      const light = 0.25 + 0.75 * (1 - smooth(0.2, 1.05, d));
      const neck = 1 - smooth(0.78, 1, y / h);
      out[i] = m * tone * light * neck;
    }
  }
  return out;
}

function toGlyph(b: number, tx: number, ty: number): Glyph {
  const band = b < 0.18 ? 0 : b < 0.32 ? 1 : b < 0.48 ? 2 : b < 0.68 ? 3 : 4;
  const tone: Tone = band < 2 ? 0 : band < 4 ? 1 : 2;
  const set = SETS[band];
  const home = pick(set);
  const wanderer = Math.random() < 0.07;
  return {
    tx,
    ty,
    x: tx,
    y: ty,
    sx: tx,
    sy: ty,
    vx: 0,
    vy: 0,
    delay: 0,
    dur: INTRO_MIN_MS,
    z: 1,
    a: Math.round((0.36 + 0.46 * smooth(0, 0.8, b)) * 20) / 20,
    heat: 0,
    dir: 0,
    power: wanderer ? rand(2.2, 3.6) : 0.15 + Math.random() ** 2 * 0.9,
    phase: rand(0, Math.PI * 2),
    set,
    home,
    ch: home,
    tone,
  };
}

/** Builds the head glyphs in the box (x0, y0, faceW × faceH). */
function buildGlyphs(img: HTMLImageElement, x0: number, y0: number, faceH: number): Glyph[] {
  const cols = Math.floor((faceH * FACE_ASPECT) / CELL_W);
  const rows = Math.floor(faceH / CELL_H);
  const mw = cols * CELL_W;
  const mh = rows * CELL_H;
  const map = brightnessMap(img, mw, mh);

  const glyphs: Glyph[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * CELL_W + (CELL_W >> 1);
      const py = r * CELL_H + (CELL_H >> 1);
      const b = map[py * mw + px] + (Math.random() - 0.5) * 0.05;
      // density follows light: shadows keep only some of their glyphs, the soft outline thins out
      if (Math.random() > smooth(0.03, 0.3, b)) continue;
      glyphs.push(toGlyph(b, x0 + px, y0 + py));
    }
  }
  return glyphs;
}

function groupGlyphs(glyphs: Glyph[]): Group[] {
  const groups = new Map<string, Group>();
  for (const g of glyphs) {
    const key = `${g.tone}|${g.a}`;
    const group = groups.get(key);
    if (group) group.glyphs.push(g);
    else groups.set(key, { tone: g.tone, a: g.a, glyphs: [g] });
  }
  return [...groups.values()];
}

/** Right edge of the hero text (its actual line boxes, not the blocks' max-width). */
function textRight(host: HTMLElement, canvas: HTMLCanvasElement): number {
  let right = 0;
  const range = document.createRange();
  for (const el of host.children) {
    if (el === canvas) continue;
    range.selectNodeContents(el);
    right = Math.max(right, range.getBoundingClientRect().right);
  }
  return right;
}

export function startGlyphPortrait(canvas: HTMLCanvasElement): () => void {
  const host = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  const layer = document.createElement("canvas");
  const lctx = layer.getContext("2d");
  if (!host || !ctx || !lctx) return () => undefined;

  const reduced = window.matchMedia(REDUCED);
  const narrow = window.matchMedia(NARROW);
  let img: HTMLImageElement | null = null;
  let glyphs: Glyph[] = [];
  let groups: Group[] = [];
  let motes: Mote[] = [];
  let colors = ["", "", ""];
  let family = "";
  let cw = 0;
  let ch = 0;
  let hero = { x: 0, y: 0, w: 0, h: 0 };
  let phase: "waiting" | "intro" | "live" = introPlayed ? "live" : "waiting";
  let introStart = 0;
  let lastSwap = 0;
  let raf = 0;
  let visible = false;
  let faceDirty = true;
  let mouse: { x: number; y: number } | null = null;
  let disposed = false;

  const fontAt = (px: number) => `${px}px ${family}`;
  const readTokens = () => {
    const s = getComputedStyle(host);
    colors = ["--ct-text-muted", "--ct-text-body", "--ct-text-strong"].map((t) =>
      s.getPropertyValue(t).trim(),
    );
    family = s.getPropertyValue("--ct-font-mono").trim() || "ui-monospace, monospace";
  };

  /** Head glyphs go to their own layer, redrawn only when something in the head changed. */
  const drawFace = () => {
    lctx.clearRect(0, 0, cw, ch);
    lctx.textAlign = "center";
    lctx.textBaseline = "middle";
    if (phase === "intro") {
      // each glyph surfaces from the depth: it fades in small and faint, then sharpens as it lands
      // (glyphs are drawn in passes per rounded font size, so the font is set a handful of times)
      const now = performance.now() - introStart;
      const sizes = new Map<number, Glyph[]>();
      const alpha = new Map<Glyph, number>();
      for (const g of glyphs) {
        const t = clamp01((now - g.delay) / g.dur);
        if (t === 0) continue;
        const k = t * t;
        const start = 0.4 + 0.7 * g.z;
        const size = Math.round(FONT_PX * (start * (1 - k) + k));
        alpha.set(g, smooth(0, 0.3, t) * (0.25 + 0.5 * g.z + (0.75 - 0.5 * g.z) * k) * g.a);
        const list = sizes.get(size);
        if (list) list.push(g);
        else sizes.set(size, [g]);
      }
      for (const [size, list] of sizes) {
        lctx.font = fontAt(Math.max(4, size));
        for (const g of list) {
          lctx.globalAlpha = alpha.get(g) ?? 0;
          lctx.fillStyle = colors[g.tone];
          lctx.fillText(g.ch, g.x, g.y);
        }
      }
    } else {
      lctx.font = fontAt(FONT_PX);
      for (const group of groups) {
        lctx.globalAlpha = group.a;
        lctx.fillStyle = colors[group.tone];
        for (const g of group.glyphs) lctx.fillText(g.ch, g.x, g.y);
      }
    }
    lctx.globalAlpha = 1;
    faceDirty = false;
  };

  const draw = () => {
    if (faceDirty) drawFace();
    ctx.clearRect(0, 0, cw, ch);
    if (motes.length) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = colors[0];
      for (const m of motes) {
        const s = m.size + m.swing * Math.sin(m.phase + m.t * Math.PI * 2 * m.cycles);
        ctx.font = fontAt(Math.round(Math.min(MOTE_MAX_PX, Math.max(MOTE_MIN_PX, s))));
        ctx.globalAlpha = m.max * Math.sin(Math.PI * m.t);
        ctx.fillText(m.ch, m.x, m.y);
      }
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(layer, 0, 0, cw, ch);
  };

  /** Start point: mostly in a wide band around the hero's four edges, some on the page, a few off screen. */
  const spawn = (g: Glyph) => {
    const r = Math.random();
    if (r < 0.7) {
      const out = rand(-60, 60) + Math.random() ** 2 * 140;
      const side = Math.floor(Math.random() * 4);
      if (side === 0) [g.sx, g.sy] = [hero.x + Math.random() * hero.w, hero.y - out];
      else if (side === 1) [g.sx, g.sy] = [hero.x + hero.w + out, hero.y + Math.random() * hero.h];
      else if (side === 2) [g.sx, g.sy] = [hero.x + Math.random() * hero.w, hero.y + hero.h + out];
      else [g.sx, g.sy] = [hero.x - out, hero.y + Math.random() * hero.h];
    } else if (r < 0.9) {
      [g.sx, g.sy] = [Math.random() * cw, Math.random() * ch];
    } else {
      const a = Math.random() * Math.PI * 2;
      [g.sx, g.sy] = [cw / 2 + Math.cos(a) * cw * 0.7, ch / 2 + Math.sin(a) * ch * 0.9];
    }
    g.x = g.sx;
    g.y = g.sy;
    g.z = rand(0.1, 1);
    const dist = Math.hypot(g.tx - g.sx, g.ty - g.sy);
    g.dur = Math.min(INTRO_MAX_MS, INTRO_MIN_MS + dist * 1.1);
    g.delay = Math.random() * STAGGER_MS;
    g.ch = pick(ALL);
  };

  const newMote = (m?: Mote): Mote => {
    const a = Math.random() * Math.PI * 2;
    const speed = rand(0.05, 0.25);
    const next = m ?? ({} as Mote);
    Object.assign(next, {
      x: hero.x + Math.random() * hero.w,
      y: hero.y + Math.random() * hero.h,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      t: m ? 0 : Math.random(),
      dur: rand(4000, 10000),
      max: rand(0.12, 0.4),
      size: rand(MOTE_MIN_PX, MOTE_MAX_PX),
      swing: rand(0.5, 2.5),
      cycles: rand(0.5, 2),
      phase: rand(0, Math.PI * 2),
      ch: pick(ALL),
    });
    return next;
  };

  let lastSize = "";
  const layout = () => {
    if (!img) return;
    const rect = host.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const right = textRight(host, canvas);
    const size = [
      vw,
      rect.left,
      rect.width,
      rect.height,
      right,
      narrow.matches,
      reduced.matches,
    ].join();
    if (size === lastSize) return;
    lastSize = size;
    hero = { x: rect.left, y: EXTEND_UP, w: rect.width, h: rect.height };
    cw = vw;
    ch = rect.height + EXTEND_UP + EXTEND_DOWN;
    canvas.style.left = `${-rect.left}px`;
    canvas.style.top = `${-EXTEND_UP}px`;
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const [c, x] of [
      [canvas, ctx],
      [layer, lctx],
    ] as const) {
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    readTokens();

    // placement: a little in from the hero's right edge; on narrow screens pushed right (even partly
    // off the viewport, where the back of the head is in shadow anyway) so the face clears the text
    const room = cw - (right + TEXT_GAP);
    const fullH = hero.h + FACE_LIFT + FACE_DROP;
    const fitH = room / (FACE_ASPECT * (1 - OFFSCREEN_SHARE - 0.05));
    const faceH = Math.max(fullH * MIN_SCALE, Math.min(fullH, fitH));
    const faceW = faceH * FACE_ASPECT;
    const top = hero.y - FACE_LIFT + (fullH - faceH) * 0.4;
    const preferred = hero.x + hero.w - faceW - Math.min(SHIFT_MAX, hero.w * SHIFT_SHARE);
    const clear = right + TEXT_GAP - faceW * 0.05;
    const x0 = Math.min(Math.max(preferred, clear), cw - faceW * (1 - OFFSCREEN_SHARE));
    const off = narrow.matches || rect.width === 0;
    glyphs = off ? [] : buildGlyphs(img, x0, top, faceH);
    groups = groupGlyphs(glyphs);
    const moteCount = off || reduced.matches ? 0 : Math.round((hero.w * hero.h) / AMBIENT_AREA);
    motes = Array.from({ length: moteCount }, () => newMote());
    if (phase !== "live" && reduced.matches) phase = "live";
    // a resize during the flight restarts it from new start points instead of snapping into place
    if (phase !== "live") glyphs.forEach(spawn);
    if (phase === "intro") introStart = performance.now();
    faceDirty = true;
    if (phase === "waiting") ctx.clearRect(0, 0, cw, ch);
    else draw();
  };

  const stepIntro = (now: number) => {
    const elapsed = now - introStart;
    let moving = false;
    for (const g of glyphs) {
      const t = clamp01((elapsed - g.delay) / g.dur);
      const e = easeOut(t);
      g.x = g.sx + (g.tx - g.sx) * e;
      g.y = g.sy + (g.ty - g.sy) * e;
      if (t < 1) {
        moving = true;
        if (Math.random() < 0.1) g.ch = pick(ALL);
      } else g.ch = g.home;
    }
    if (!moving) phase = "live";
    faceDirty = true;
  };

  /**
   * Under the mouse each glyph heats up slowly (closer = sooner). When it starts to come loose it picks
   * its own direction (away from the mouse ±100°) and drifts out by its own reach: most only a little,
   * a few wanderers far. Away from the mouse the heat cools and glyphs drift back one by one.
   */
  const stepLive = (now: number) => {
    const R2 = REPEL_R * REPEL_R;
    const wob = now / 900;
    for (const g of glyphs) {
      let near = 0;
      if (mouse) {
        const dx = g.tx - mouse.x;
        const dy = g.ty - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          near = 1 - Math.sqrt(d2) / REPEL_R;
          if (g.heat === 0) g.dir = Math.atan2(dy, dx) + rand(-SPREAD, SPREAD);
        }
      }
      g.heat =
        near > 0 ? Math.min(1, g.heat + near ** 1.2 * HEAT_UP) : Math.max(0, g.heat - HEAT_DOWN);
      if (g.heat === 0 && g.vx === 0 && g.vy === 0 && g.x === g.tx && g.y === g.ty) continue;

      const reach = g.heat * g.power * SCATTER;
      const a = g.dir + Math.sin(wob + g.phase) * 0.2;
      const gx = g.tx + Math.cos(a) * reach;
      const gy = g.ty + Math.sin(a) * reach;
      g.vx = (g.vx + (gx - g.x) * SPRING) * DAMP;
      g.vy = (g.vy + (gy - g.y) * SPRING) * DAMP;
      g.x += g.vx;
      g.y += g.vy;
      const off = Math.abs(g.x - g.tx) + Math.abs(g.y - g.ty);
      if (off > 5) {
        if (Math.random() < 0.08) g.ch = pick(ALL);
      } else if (g.heat === 0 && off < 0.05 && Math.abs(g.vx) + Math.abs(g.vy) < 0.02) {
        g.x = g.tx;
        g.y = g.ty;
        g.vx = g.vy = 0;
        g.ch = g.home;
      } else g.ch = g.home;
      faceDirty = true;
    }
  };

  const shimmer = (now: number) => {
    if (now - lastSwap < SWAP_EVERY_MS || glyphs.length === 0) return;
    lastSwap = now;
    for (let i = 0; i < SWAPS; i++) {
      const g = glyphs[Math.floor(Math.random() * glyphs.length)];
      g.home = pick(g.set);
      if (g.x === g.tx && g.y === g.ty) g.ch = g.home;
    }
    faceDirty = true;
  };

  let lastFrame = 0;
  const stepMotes = (now: number) => {
    const dt = lastFrame ? Math.min(64, now - lastFrame) : 16;
    lastFrame = now;
    for (const m of motes) {
      m.t += dt / m.dur;
      m.x += m.vx * (dt / 16);
      m.y += m.vy * (dt / 16);
      if (m.t >= 1) newMote(m);
    }
  };

  const frame = (now: number) => {
    raf = 0;
    if (disposed || !visible) {
      lastFrame = 0;
      return;
    }
    if (phase === "waiting") {
      phase = "intro";
      introPlayed = true;
      introStart = now;
    }
    if (phase === "intro") stepIntro(now);
    else {
      stepLive(now);
      shimmer(now);
    }
    stepMotes(now);
    draw();
    raf = requestAnimationFrame(frame);
  };

  const run = () => {
    if (!raf && !reduced.matches && glyphs.length) raf = requestAnimationFrame(frame);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const rect = canvas.getBoundingClientRect();
    mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const onLeave = () => {
    mouse = null;
  };

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) run();
  });
  let resizeTimer = 0;
  const relayout = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      layout();
      run();
    }, 100);
  };
  const ro = new ResizeObserver(relayout);

  readTokens();
  void Promise.all([
    document.fonts.load(fontAt(FONT_PX)).catch(() => undefined),
    loadImage(headMapUrl),
  ])
    .then(([, image]) => {
      if (disposed) return;
      img = image;
      layout();
      io.observe(host);
      ro.observe(host);
      window.addEventListener("resize", relayout);
      if (!reduced.matches) {
        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerleave", onLeave);
      }
      narrow.addEventListener("change", relayout);
      reduced.addEventListener("change", relayout);
    })
    .catch(() => undefined);

  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    window.clearTimeout(resizeTimer);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("resize", relayout);
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
    narrow.removeEventListener("change", relayout);
    reduced.removeEventListener("change", relayout);
  };
}
