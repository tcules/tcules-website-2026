'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';

import { cx } from '@/lib/cx';

import styles from './EnquiryForm.module.css';
import {
  type Box,
  type Camera,
  drawReply,
  type FieldWords,
  REPLY_END,
  type ReplyPart,
  type ReplyScene,
  type StillPath,
  stillPaths,
} from './reply-drawing';

/*
 * The drawing on the page: two stills as SVG and the move between them on a canvas (reply-drawing.ts).
 * The move starts from the live form: `captureFlight` measures the fields, what was typed and the send
 * button the moment before the receipt takes the form's place, so they lift off from exactly where the
 * reader left them, at any width.
 */

/* Each still's scale and the frame round it. `rest` is centred on what the eye reads as the drawing's
   middle, between the plate's and the message's (22 Dec 2026: centred on the plate's box alone it
   leaned right). */
const STILLS = {
  rest: { t: 0, scale: 0.54, frame: { x: -79, y: -113, w: 168, h: 169 } },
  sent: { t: 9, scale: 1.08, frame: { x: -165, y: -223, w: 342, h: 338 } },
} as const;

type Moment = keyof typeof STILLS;

const drawn: Partial<Record<Moment, StillPath[]>> = {};
const pathsOf = (moment: Moment) =>
  (drawn[moment] ??= stillPaths(STILLS[moment].t, STILLS[moment].scale));

export function ReplyStill({ moment, hidden = false }: { moment: Moment; hidden?: boolean }) {
  const { x, y, w, h } = STILLS[moment].frame;
  return (
    <svg
      className={cx(styles.drawing, hidden && styles.drawingHidden)}
      viewBox={`${x} ${y} ${w} ${h}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
      data-reply={moment}
    >
      {pathsOf(moment).map((path, i) => (
        <path
          key={i}
          d={path.d}
          fill={path.fill ?? 'none'}
          stroke={path.stroke}
          strokeWidth={path.width}
          strokeDasharray={path.dash}
          strokeLinejoin="round"
          opacity={path.opacity}
          vectorEffect={path.fixed ? 'non-scaling-stroke' : undefined}
        />
      ))}
    </svg>
  );
}

/** The camera that draws a still where its SVG stands, in the stage's coordinates. */
function cameraOf(moment: Moment, box: Box): Camera {
  const { scale, frame } = STILLS[moment];
  const fit = Math.min(box.w / frame.w, box.h / frame.h);
  return {
    x: box.x + (box.w - frame.w * fit) / 2 - frame.x * fit,
    y: box.y + (box.h - frame.h * fit) / 2 - frame.y * fit,
    s: scale * fit,
  };
}

/* ── The moment before ────────────────────────────────────────────────────────────────────── */

export type Flight = {
  /** Everything here is in the window's coordinates; the player moves it to the stage's. */
  from: Record<ReplyPart, Box>;
  rest?: Box;
  words: ReplyScene['words'];
  sendWords: ReplyScene['sendWords'];
  fieldGround: string;
  fieldRadius: number;
  /** The form as it stood, its fields and button taken out, to fade where it was. */
  ghost: HTMLElement;
  ghostBox: Box;
};

const boxOf = (element: Element): Box => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left, y: top, w: width, h: height };
};

function toHex(colour: string): string {
  const [r, g, b] = (colour.match(/[\d.]+/g) ?? []).map(Number);
  if (r === undefined || g === undefined || b === undefined || !colour.startsWith('rgb'))
    return '#ffffff';
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

const fontOf = (css: CSSStyleDeclaration) => `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
const px = (value: string) => Number.parseFloat(value) || 0;

/** A field's value as it is laid out in its box: one line, or a message wrapped as it wraps there. */
function wordsOf(control: HTMLInputElement | HTMLTextAreaElement, box: Element): FieldWords {
  const css = getComputedStyle(control);
  const outer = box.getBoundingClientRect();
  const inner = control.getBoundingClientRect();
  const font = fontOf(css);
  const colour = css.color;
  const left = inner.left - outer.left + px(css.borderLeftWidth) + px(css.paddingLeft);
  if (control instanceof HTMLInputElement) {
    const y = outer.height / 2 + 1;
    const lines = [{ text: control.value, x: left, y }];
    /* The link's `https://`, which stands in the box beside the input. */
    const affix = box === control ? null : box.firstElementChild;
    if (affix && affix !== control)
      lines.unshift({
        text: affix.textContent ?? '',
        x: affix.getBoundingClientRect().left - outer.left + px(getComputedStyle(affix).paddingLeft),
        y,
      });
    const ground = affix && affix !== control ? getComputedStyle(affix).backgroundColor : '';
    const segment =
      affix && ground && !/, 0\)$|transparent/.test(ground)
        ? { w: affix.getBoundingClientRect().right - outer.left, colour: ground }
        : undefined;
    return { lines, font, colour, segment };
  }
  const measure = document.createElement('canvas').getContext('2d');
  const lineHeight = px(css.lineHeight) || px(css.fontSize) * 1.5;
  const room = control.clientWidth - px(css.paddingLeft) - px(css.paddingRight);
  const wrapped: string[] = [];
  if (measure) measure.font = font;
  for (const paragraph of control.value.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure && measure.measureText(next).width > room) {
        wrapped.push(line);
        line = word;
      } else line = next;
    }
    wrapped.push(line);
  }
  const top = px(css.borderTopWidth) + px(css.paddingTop) - control.scrollTop + lineHeight / 2;
  return {
    lines: wrapped
      .map((text, i) => ({ text, x: left, y: top + i * lineHeight }))
      .filter((line) => line.y > lineHeight / 2 && line.y < outer.height - lineHeight / 2),
    font,
    colour,
  };
}

const NAMES = {
  name: ['name'],
  email: ['email'],
  url: ['url'],
  msg: ['what_are_you_working_on'],
} as const;

/**
 * Take the form's picture as the send succeeds. Nothing when the reader asks for less motion, or when
 * a part is missing: the receipt then shows the finished drawing at once.
 */
export function captureFlight(stage: HTMLElement, form: HTMLFormElement): Flight | undefined {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
  const send = form.querySelector<HTMLElement>('button[type="submit"]');
  if (!send) return undefined;
  const from: Partial<Record<ReplyPart, Box>> = { send: boxOf(send) };
  const words: ReplyScene['words'] = {};
  const gone: Element[] = [send];
  let ground = '';
  let radius = 0;
  for (const part of ['name', 'email', 'url', 'msg'] as const) {
    const control = form.elements.namedItem(NAMES[part][0]);
    if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement))
      return undefined;
    /* The box is whichever of the two is painted: a field with a prefix wears it on its wrapper. */
    const bare = /, 0\)$|transparent/.test(getComputedStyle(control).backgroundColor);
    const box = bare && control.parentElement ? control.parentElement : control;
    from[part] = boxOf(box);
    words[part] = wordsOf(control, box);
    gone.push(box);
    if (!ground) {
      const css = getComputedStyle(box);
      ground = toHex(css.backgroundColor);
      radius = px(css.borderTopLeftRadius);
    }
  }
  const rest = stage.querySelector('[data-reply="rest"]');
  const restBox = rest?.getClientRects().length ? boxOf(rest) : undefined;
  if (rest) gone.push(rest);

  const ghost = stage.cloneNode(true) as HTMLElement;
  const originals = [stage, ...stage.querySelectorAll('*')];
  const copies = [ghost, ...ghost.querySelectorAll<HTMLElement>('*')];
  originals.forEach((original, i) => {
    const copy = copies[i];
    if (!copy) return;
    for (const attribute of ['id', 'name', 'for', 'role', 'aria-live', 'data-sheet-focus'])
      copy.removeAttribute(attribute);
    if (gone.includes(original)) copy.style.visibility = 'hidden';
  });
  /* A copied frame would load again. */
  ghost.querySelectorAll('iframe, script').forEach((element) => element.remove());
  ghost.inert = true;

  const sendCss = getComputedStyle(send);
  return {
    from: from as Record<ReplyPart, Box>,
    rest: restBox,
    words,
    sendWords: { text: 'SENDING…', font: fontOf(sendCss), letterSpacing: sendCss.letterSpacing },
    fieldGround: ground,
    fieldRadius: radius,
    ghost,
    ghostBox: boxOf(stage),
  };
}

/* ── The move ─────────────────────────────────────────────────────────────────────────────── */

/** How long the form takes to fade once its fields have lifted off. */
const GHOST_FADE = 200;

/**
 * The move, on a canvas over the whole receipt, played once from what `captureFlight` saw. It reads
 * the places it is going to from the page on every frame, so a phone's keyboard closing under it, or a
 * window resized, moves the target rather than breaking the move. `onEnd` hands over to the still.
 */
export function ReplyFlight({ flight, onEnd }: { flight: Flight; onEnd: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  }, [onEnd]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const holder = ghostRef.current;
    const stage = canvas?.parentElement;
    const target = stage?.querySelector('[data-reply="sent"]');
    const pane = stage?.querySelector('[data-reply-pane]');
    const g = canvas?.getContext('2d');
    if (!canvas || !holder || !stage || !target || !pane || !g) {
      end.current();
      return;
    }
    /* A form scrolled inside the sheet: the receipt is read from its top. */
    stage.closest('[data-sheet-scroll]')?.scrollTo({ top: 0 });

    const start = boxOf(stage);
    const shift = (box: Box): Box => ({ ...box, x: box.x - start.x, y: box.y - start.y });
    const from = Object.fromEntries(
      Object.entries(flight.from).map(([part, box]) => [part, shift(box)]),
    ) as Record<ReplyPart, Box>;
    const rest = flight.rest && cameraOf('rest', shift(flight.rest));

    const { ghost } = flight;
    const ghostAt = shift(flight.ghostBox);
    Object.assign(ghost.style, {
      position: 'absolute',
      insetInlineStart: `${ghostAt.x}px`,
      insetBlockStart: `${ghostAt.y}px`,
      inlineSize: `${ghostAt.w}px`,
      blockSize: `${ghostAt.h}px`,
    });
    holder.append(ghost);
    holder
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: GHOST_FADE, fill: 'forwards' })
      .finished.then(() => ghost.remove(), () => undefined);

    const css = getComputedStyle(pane);
    const paneGround = css.getPropertyValue('--enq-pane-ground').trim() || '#f3f1ea';
    const paneRadius = px(css.borderTopLeftRadius);
    const paint = (t: number) => {
      const size = boxOf(stage);
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(size.w * density);
      const height = Math.round(size.h * density);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const here = (element: Element): Box => {
        const box = boxOf(element);
        return { ...box, x: box.x - size.x, y: box.y - size.y };
      };
      g.setTransform(density, 0, 0, density, 0, 0);
      g.clearRect(0, 0, size.w, size.h);
      if (!rest) {
        /* No drawing was waiting beside the form: its ground comes down first. */
        const box = here(pane);
        const k = Math.min(1, t / 0.6);
        const eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        g.globalAlpha = 1;
        g.fillStyle = paneGround;
        g.beginPath();
        g.roundRect(box.x, box.y, box.w, box.h * eased, paneRadius);
        g.fill();
      }
      const to = cameraOf('sent', here(target));
      drawReply(g, Math.max(t, 0.001), {
        from,
        rest: rest ?? { ...to, s: to.s * 0.8 },
        stage: to,
        hadRest: Boolean(rest),
        fieldGround: flight.fieldGround,
        fieldRadius: flight.fieldRadius,
        words: flight.words,
        sendWords: flight.sendWords,
      });
    };

    paint(0);
    let began = 0;
    let frame = requestAnimationFrame(function step(now) {
      began ||= now;
      const t = (now - began) / 1000;
      paint(t);
      if (t < REPLY_END) frame = requestAnimationFrame(step);
      else end.current();
    });
    return () => {
      cancelAnimationFrame(frame);
      ghost.remove();
    };
  }, [flight]);

  return (
    <>
      <div className={styles.flightGhost} ref={ghostRef} aria-hidden="true" />
      <canvas className={styles.flight} ref={canvasRef} aria-hidden="true" />
    </>
  );
}
