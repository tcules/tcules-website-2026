/*
 * "Your message, our reply": the sent animation of the commercial enquiry (Devagya, 22 Dec 2026, locked
 * from Round 11 of the Form Emails canvas). The fields fly off the form and make a message standing on a
 * plate; the send button turns into the reply. One drawing for three uses, so they cannot drift apart:
 *
 *   t = 0        the waiting drawing: an empty message with the places its parts will take
 *   0 < t < END  the move
 *   t >= END     the finished drawing
 *
 * It draws on a canvas while it moves, and on a recording pen for the two stills, which ReplyDrawing
 * renders as SVG. It is an illustration, so its colours live here, as in public/illustrations. The
 * timings, springs and geometry are the approved ones: do not tune them.
 */

export type Box = { x: number; y: number; w: number; h: number };
export type Camera = { x: number; y: number; s: number };
export type ReplyPart = 'name' | 'email' | 'url' | 'msg' | 'send';

/** Words as they stand in a field, for the moment they fade as the field lifts off. */
export type FieldWords = {
  lines: readonly { text: string; x: number; y: number }[];
  font: string;
  colour: string;
  /** A prefix's own ground at the field's start (`https://`). */
  segment?: { w: number; colour: string };
};

export type ReplyScene = {
  /** Where each part is on the form, in the drawing's own coordinates. */
  from: Record<ReplyPart, Box>;
  /** The camera at the start and at the end. */
  rest: Camera;
  stage: Camera;
  /** The waiting drawing was on show beside the form; without one the drawing fades in. */
  hadRest: boolean;
  /** The fields' own ground and corner as the send left them. */
  fieldGround: string;
  fieldRadius: number;
  words: Partial<Record<Exclude<ReplyPart, 'send'>, FieldWords>>;
  sendWords?: { text: string; font: string; letterSpacing: string };
};

export type Pen = Pick<
  CanvasRenderingContext2D,
  | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'arc' | 'roundRect' | 'fill' | 'stroke'
  | 'save' | 'restore' | 'transform' | 'setLineDash' | 'fillText'
  | 'globalAlpha' | 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'lineJoin'
  | 'font' | 'textAlign' | 'textBaseline' | 'letterSpacing'
>;

/** The move's length, in seconds. */
export const REPLY_END = 2.2;

const LINE_WIDTH = 1.5;
const BLUE = '#0048ff';
const [B50, B100, B200, B300, B400, B700] = [
  '#eef2ff', '#dbe4ff', '#b8c8ff', '#8aa5ff', '#4d78ff', '#0031b0',
];
const PERIDOT = '#d7f04a';
const WHITE = '#ffffff';

type Point = readonly [number, number];
type Faces = { face: string; left: string; right: string; stroke?: string };

/* ── Time ─────────────────────────────────────────────────────────────────────────────────── */

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t: number, from: number, length: number) => clamp((t - from) / length);
const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const out = (k: number) => 1 - Math.pow(1 - k, 4);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const spring = (t: number, hz: number, z: number) => {
  if (t <= 0) return 0;
  const w = 6.2832 * hz;
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t));
};
const knock = (t: number, amp: number, hz: number, decay: number) =>
  t <= 0 ? 0 : amp * Math.exp(-decay * t) * Math.sin(6.2832 * hz * t);

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const tint = (a: string, b: string, k: number) => {
  const to = channels(b);
  return `#${channels(a)
    .map((v, i) => Math.round(v + ((to[i] ?? v) - v) * clamp(k)).toString(16).padStart(2, '0'))
    .join('')}`;
};

const START: Record<ReplyPart, number> = { name: 0.02, email: 0.08, url: 0.14, msg: 0.2, send: 0.36 };
const FLIGHT = 0.6;
const landed = (part: ReplyPart) => START[part] + FLIGHT - 0.03;

/** Where each part sits on the message. */
const SLOTS: Record<Exclude<ReplyPart, 'send'>, readonly [number, number, number, number]> = {
  name: [14, 14, 96, 28],
  email: [118, 14, 60, 28],
  msg: [14, 50, 164, 46],
  url: [14, 103, 70, 15],
};
const FIELDS = ['name', 'email', 'msg', 'url'] as const;

/** A rounded rectangle as points, clockwise, with a speech tail on its foot when `tail` > 0. */
function outline(w: number, h: number, r: number, tail: number, at: number): Point[] {
  const p: Point[] = [];
  const arc = (cx: number, cy: number, a: number) => {
    for (let i = 0; i <= 8; i++) {
      const t = ((a + i * 11.25) * Math.PI) / 180;
      p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
  };
  arc(r, r, 180);
  arc(w - r, r, 270);
  arc(w - r, h - r, 0);
  if (tail > 0.2) {
    if (at > 0) p.push([at + 20, h], [at, h + tail], [at, h]);
    else p.push([w + at, h], [w + at, h + tail], [w + at - 20, h]);
  }
  arc(r, h - r, 90);
  return p;
}

/** Draw one moment. Isometric space: x runs down and right, y down and left, z up. */
export function drawReply(g: Pen, t: number, scene: ReplyScene) {
  const move = inOut(seg(t, 0, 0.75));
  const cam: Camera = {
    x: mix(scene.rest.x, scene.stage.x, move),
    y: mix(scene.rest.y, scene.stage.y, move),
    s: mix(scene.rest.s, scene.stage.s, move),
  };
  const s = cam.s;
  g.globalAlpha = scene.hadRest ? 1 : clamp(t / 0.25);

  const P = (x: number, y: number, z: number): Point => [
    cam.x + (x - y) * 0.866 * s,
    cam.y + (x + y) * 0.5 * s - z * s,
  ];
  const poly = (points: readonly Point[], fill?: string, stroke?: string, width = LINE_WIDTH) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.lineJoin = 'round';
      g.stroke();
    }
  };
  const bar = (x: number, y: number, w: number, h: number, fill: string) => {
    g.beginPath();
    g.roundRect(x, y, Math.max(w, 0.01), h, h / 2);
    g.fillStyle = fill;
    g.fill();
  };
  const dot = (x: number, y: number, r: number, fill: string) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = fill;
    g.fill();
  };

  /* A slab with any outline, standing or lying: `points` are its front face, O U V place it, E runs
     to its back. Side faces take the light colour where they look up and the dark where they look
     right, split mid-corner. */
  const solid = (points: Point[], O: Point, U: Point, V: Point, E: Point, c: Faces, ink: number) => {
    const n = points.length;
    const F = points.map(([x, y]): Point => [
      O[0] + U[0] * x + V[0] * y,
      O[1] + U[1] * x + V[1] * y,
    ]);
    const B = F.map(([x, y]): Point => [x + E[0], y + E[1]]);
    const line = c.stroke ?? BLUE;
    const a0 = g.globalAlpha;
    if (Math.abs(E[0]) + Math.abs(E[1]) > 0.6) {
      const side = F.map((f, i): 'top' | 'right' | null => {
        const j = (i + 1) % n;
        const dx = F[j]![0] - f[0];
        const dy = F[j]![1] - f[1];
        const lx = points[j]![0] - points[i]![0];
        const ly = points[j]![1] - points[i]![1];
        if (dy * E[0] - dx * E[1] <= 0.0001) return null;
        return Math.abs(lx) >= Math.abs(ly) ? 'top' : 'right';
      });
      for (const pass of ['stroke', 'fill'] as const) {
        side.forEach((face, i) => {
          if (!face) return;
          const j = (i + 1) % n;
          const colour = face === 'top' ? c.left : c.right;
          g.globalAlpha = a0 * (pass === 'stroke' ? ink : 1);
          const quad = [F[i]!, F[j]!, B[j]!, B[i]!];
          if (pass === 'fill') poly(quad, colour, colour, 0.6);
          else poly(quad, undefined, line, LINE_WIDTH * 2);
        });
      }
      g.globalAlpha = a0 * ink;
      g.strokeStyle = line;
      g.lineWidth = LINE_WIDTH;
      side.forEach((face, i) => {
        if (side[(i + n - 1) % n] === face) return;
        g.beginPath();
        g.moveTo(F[i]![0], F[i]![1]);
        g.lineTo(B[i]![0], B[i]![1]);
        g.stroke();
      });
      g.globalAlpha = a0;
    }
    poly(F, c.face);
    g.globalAlpha = a0 * ink;
    if (ink > 0) poly(F, undefined, line);
    g.globalAlpha = a0;
  };

  /* k: 0 on the form, 1 standing in the drawing. */
  const stand = (
    k: number,
    from: Box,
    to: { O: Point; w: number; h: number; r: number; d: number; tail?: number; at?: number },
    lift: number,
    c: Faces,
    paint: (w: number, h: number, k: number) => void,
  ) => {
    const O: Point = [
      mix(from.x, to.O[0], k),
      mix(from.y, to.O[1], k) - Math.sin(Math.PI * k) * lift,
    ];
    const U: Point = [mix(1, 0.866 * s, k), mix(0, 0.5 * s, k)];
    const V: Point = [0, mix(1, s, k)];
    const depth = to.d * s * clamp(k * 1.7);
    const w = mix(from.w, to.w, k);
    const h = mix(from.h, to.h, k);
    solid(
      outline(w, h, mix(scene.fieldRadius, to.r, k), (to.tail ?? 0) * clamp((k - 0.5) * 2), to.at ?? 0),
      O, U, V, [0.866 * depth, -0.5 * depth], c, clamp(k * 4),
    );
    g.save();
    g.transform(U[0], U[1], V[0], V[1], O[0], O[1]);
    paint(w, h, k);
    g.restore();
  };

  /* The knock of each part landing. */
  let sway = 0;
  for (const part of FIELDS)
    sway += knock(t - landed(part), part === 'msg' ? 3.4 : 1.8, 2.4, 5.5);
  sway += knock(t - landed('send'), 2.6, 2.2, 5);

  /* The plate. */
  const plate = (x: number, y: number, z: number) => P(-108 + x, -46 + y, z);
  poly([plate(0, 100, -8), plate(240, 100, -8), plate(240, 100, 0), plate(0, 100, 0)], B100, BLUE);
  poly([plate(240, 0, -8), plate(240, 100, -8), plate(240, 100, 0), plate(240, 0, 0)], B200, BLUE);
  poly([plate(0, 0, 0), plate(240, 0, 0), plate(240, 100, 0), plate(0, 100, 0)], B50, BLUE);
  const shade = (x: number, y: number, w: number, d: number, a: number) => {
    const a0 = g.globalAlpha;
    g.globalAlpha = a0 * a;
    poly([P(x, y, 0), P(x + w, y, 0), P(x + w, y + d, 0), P(x, y + d, 0)], B400);
    g.globalAlpha = a0;
  };
  shade(-92, -26, 184, 12, 0.34);

  /* The message, empty before sending, with the places its parts will take. */
  const O = P(-96 + sway * 0.4, -14 - sway, 146);
  const U: Point = [0.866 * s, 0.5 * s];
  const V: Point = [0, s];
  solid(outline(192, 126, 14, 13, 26), O, U, V, [0.866 * 12 * s, -0.5 * 12 * s], {
    face: B50, left: B100, right: B200,
  }, 1);
  const waiting = 1 - seg(t, 0.35, 0.35);
  if (waiting > 0) {
    g.save();
    g.globalAlpha *= waiting;
    g.transform(U[0], U[1], V[0], V[1], O[0], O[1]);
    g.setLineDash([4, 4]);
    g.lineWidth = 1.3 / Math.max(s, 0.75);
    g.strokeStyle = B300;
    for (const part of FIELDS) {
      const [x, y, w, h] = SLOTS[part];
      g.beginPath();
      g.roundRect(x, y, w, h, 5);
      g.stroke();
    }
    g.setLineDash([]);
    g.restore();
  }
  g.globalAlpha = 1;
  if (t <= 0) return;

  /* What was typed fades as its field lifts; the drawing's own marks come in. */
  const typed = (part: Exclude<ReplyPart, 'send'>, h: number, k: number) => {
    const words = scene.words[part];
    const a = 1 - clamp(k * 3);
    if (!words || a <= 0) return;
    g.globalAlpha = a;
    if (words.segment) {
      const r = scene.fieldRadius;
      g.fillStyle = words.segment.colour;
      g.beginPath();
      g.roundRect(0, 0, words.segment.w, h, [r, 0, 0, r]);
      g.fill();
    }
    g.fillStyle = words.colour;
    g.font = words.font;
    g.textBaseline = 'middle';
    for (const line of words.lines) g.fillText(line.text, line.x, line.y);
    g.globalAlpha = 1;
  };
  const marks: Record<Exclude<ReplyPart, 'send'>, (h: number) => void> = {
    name: (h) => {
      dot(15, h / 2, 8, PERIDOT);
      g.strokeStyle = BLUE;
      g.lineWidth = 1.2;
      g.stroke();
      bar(30, 8, 48, 5, BLUE);
      bar(30, 16.5, 32, 4, B200);
    },
    email: () => {
      bar(9, 8, 42, 4, B200);
      bar(9, 16.5, 28, 4, B200);
    },
    url: (h) => {
      dot(10, h / 2, 3, BLUE);
      bar(19, h / 2 - 2, 40, 4, B300);
    },
    msg: () => {
      ([[142, BLUE], [148, B300], [84, B300]] as const).forEach(([w, colour], i) => {
        const grow = out(seg(t, landed('msg') - 0.12 + i * 0.09, 0.4));
        if (grow > 0.02) bar(10, 9 + i * 12, w * grow, 5, colour);
      });
    },
  };
  const lifts = { name: 80, email: 100, url: 60, msg: 70 };
  [...FIELDS]
    .sort((a, b) => (t < landed(a) ? 1 : 0) - (t < landed(b) ? 1 : 0))
    .forEach((part) => {
      const [x, y, w, h] = SLOTS[part];
      const k = t < START[part] ? 0 : inOut(seg(t, START[part], FLIGHT));
      const d = 4;
      const off = d + Math.abs(knock(t - landed(part), 3, 2, 7));
      stand(k, scene.from[part], {
        O: [
          O[0] + U[0] * x - 0.866 * off * s,
          O[1] + U[1] * x + V[1] * y + 0.5 * off * s,
        ],
        w, h, r: part === 'url' ? 7 : 5, d,
      }, lifts[part], { face: tint(scene.fieldGround, WHITE, k * 2), left: B100, right: B200 },
      (_w, height, at) => {
        typed(part, height, at);
        g.globalAlpha = clamp((at - 0.5) * 2.4);
        marks[part](height);
        g.globalAlpha = 1;
      });
    });

  /* Our reply: the send button, turned to face them. */
  const k = t < START.send ? 0 : inOut(seg(t, START.send, FLIGHT));
  const bob = Math.abs(knock(t - landed('send'), 9, 1.6, 5));
  if (k > 0.55) shade(24, 28, 98, 11, 0.4 * clamp((k - 0.55) * 2.4));
  stand(k, scene.from.send, { O: P(20, 40, 71 + bob), w: 106, h: 56, r: 14, d: 11, tail: 12, at: -26 },
    scene.hadRest ? 46 : 30,
    { face: BLUE, left: B400, right: B700, stroke: tint(BLUE, B700, k) },
    (w, h) => {
      const a = 1 - clamp(k * 3);
      if (scene.sendWords && a > 0) {
        g.globalAlpha = a;
        g.fillStyle = WHITE;
        g.font = scene.sendWords.font;
        g.letterSpacing = scene.sendWords.letterSpacing;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(scene.sendWords.text, w / 2, h / 2);
        g.textAlign = 'left';
        g.letterSpacing = '0px';
        g.globalAlpha = 1;
      }
      [0, 1, 2].forEach((i) => {
        const q = t - landed('send') - 0.02 - i * 0.11;
        const size = spring(q, 2.4, 0.5);
        const hop = q > 0.34 ? Math.abs(knock(q - 0.34, 9, 1.35, 5.5)) : 0;
        if (size > 0.02) dot(w / 2 - 24 + i * 24, h / 2 - hop, 6.2 * size, WHITE);
      });
    });
}

/* ── The stills ───────────────────────────────────────────────────────────────────────────── */

export type StillPath = {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  dash?: string;
  opacity?: number;
  /** An outline drawn at the screen's width at any size, as the canvas draws it. */
  fixed?: boolean;
};

type Matrix = [number, number, number, number, number, number];

/** One moment as SVG paths: the same drawing through a recording pen. */
export function stillPaths(t: number, scale: number): StillPath[] {
  const paths: StillPath[] = [];
  const round = (v: number) => Number(v.toFixed(2));
  let m: Matrix = [1, 0, 0, 1, 0, 0];
  let subpaths: { points: Point[]; closed: boolean }[] = [];
  let dash: number[] = [];
  type State = { m: Matrix; alpha: number; lineWidth: number };
  const states: State[] = [];
  const at = (x: number, y: number): Point => [
    m[0] * x + m[2] * y + m[4],
    m[1] * x + m[3] * y + m[5],
  ];
  const d = () =>
    subpaths
      .map((sub) => `M${sub.points.map((p) => `${round(p[0])} ${round(p[1])}`).join('L')}${sub.closed ? 'Z' : ''}`)
      .join('');
  const shown = () => pen.globalAlpha > 0.004;
  const opacity = () => (pen.globalAlpha < 0.995 ? round(pen.globalAlpha) : undefined);
  const pen = {
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    beginPath() {
      subpaths = [];
    },
    moveTo(x: number, y: number) {
      subpaths.push({ points: [at(x, y)], closed: false });
    },
    lineTo(x: number, y: number) {
      subpaths.at(-1)?.points.push(at(x, y));
    },
    closePath() {
      const last = subpaths.at(-1);
      if (last) last.closed = true;
    },
    arc(x: number, y: number, r: number) {
      const points = Array.from({ length: 36 }, (_, i) =>
        at(x + r * Math.cos((i * Math.PI) / 18), y + r * Math.sin((i * Math.PI) / 18)));
      subpaths.push({ points, closed: true });
    },
    roundRect(x: number, y: number, w: number, h: number, radius: number) {
      const points = outline(w, h, Math.min(radius, w / 2, h / 2), 0, 0).map(([px, py]) =>
        at(x + px, y + py));
      subpaths.push({ points, closed: true });
    },
    fill() {
      if (shown()) paths.push({ d: d(), fill: pen.fillStyle, opacity: opacity() });
    },
    stroke() {
      if (!shown()) return;
      const zoom = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
      paths.push({
        d: d(),
        stroke: pen.strokeStyle,
        width: round(pen.lineWidth * zoom),
        dash: dash.length ? dash.map((v) => round(v * zoom)).join(' ') : undefined,
        opacity: opacity(),
        fixed: states.length === 0,
      });
    },
    save() {
      states.push({ m, alpha: pen.globalAlpha, lineWidth: pen.lineWidth });
    },
    restore() {
      const state = states.pop();
      if (!state) return;
      m = state.m;
      pen.globalAlpha = state.alpha;
      pen.lineWidth = state.lineWidth;
    },
    transform(a: number, b: number, c: number, e: number, x: number, y: number) {
      const [ox, oy] = at(x, y);
      m = [
        m[0] * a + m[2] * b, m[1] * a + m[3] * b,
        m[0] * c + m[2] * e, m[1] * c + m[3] * e,
        ox, oy,
      ];
    },
    setLineDash(value: number[]) {
      dash = value;
    },
    fillText() {},
  };
  const none: Box = { x: 0, y: 0, w: 10, h: 10 };
  const camera = { x: 0, y: 0, s: scale };
  drawReply(pen as unknown as Pen, t, {
    from: { name: none, email: none, url: none, msg: none, send: none },
    rest: camera,
    stage: camera,
    hadRest: true,
    fieldGround: WHITE,
    fieldRadius: 6,
    words: {},
  });
  return paths;
}
