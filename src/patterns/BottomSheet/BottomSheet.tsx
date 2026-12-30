'use client';

import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';

import { Button, Icon } from '@/components';
import { cx } from '@/lib/cx';

import styles from './BottomSheet.module.css';

export type BottomSheetProps = {
  /** Shown or not. The caller holds the state; every way the sheet closes reaches `onClose`. */
  open: boolean;
  /**
   * Called whenever the sheet closes: Escape, a press on the dimmed page, a swipe down on its grab
   * mark, and the caller setting `open` false (the native close event fires either way). The caller
   * sets `open` false in answer, so a repeat call is harmless.
   */
  onClose: () => void;
  /** The sheet's accessible name ("Send an enquiry"): it has no visible title, as drawn. */
  label: string;
  /**
   * What it holds is busy (the form is sending): Escape, a press outside and a swipe do nothing until
   * it is done, so a send is never cut off halfway.
   */
  busy?: boolean;
  /**
   * What it holds runs to the edges and carries its own insets (the enquiry form: a tinted half, a
   * foot that stays put while the fields scroll). A part marked `data-sheet-cover` also runs up under
   * the phone's grab strip (the sent view's drawing). Without it the sheet insets what it holds.
   */
  flush?: boolean;
  /** From 1024 the popup takes two halves side by side (960) rather than one column (560). */
  wide?: boolean;
  children: ReactNode;
};

/** How far down the grab mark must be dragged before letting go closes the sheet. */
const SWIPE_CLOSE = 80;

/** How long a phone's keyboard takes to rise after a field takes focus. */
const KEYBOARD_SETTLE = 300;

/**
 * TIER 2 — BottomSheet: a sheet over the dimmed page on a phone, a popup in the middle of the screen
 * from 768 (F.5; Jatin's enquiry spec, 19 Dec 2026; the split popup and full-screen sheet, Devagya,
 * 22 Dec 2026).
 *
 * A native `<dialog>` opened with `showModal()`: it sits in the top layer, the page behind is inert,
 * dimmed and held still, focus moves into it and goes back to whatever opened it when it closes.
 * Escape, Back, Close, a press on the dimmed page and, on a phone, a swipe down on the strip at its
 * top close it.
 *
 * On a phone it is the height of the screen, the page showing only at its rounded top corners. While a
 * keyboard is up it stands on it and gives up height, and the field being typed in is scrolled into
 * view inside it. Its strip (the grab mark and Close) stays put while what it holds scrolls under it,
 * and draws a line and a soft shadow only while something is under it.
 *
 * It opens only because the caller says so: never on arrival, on scroll or on exit intent.
 */
export function BottomSheet({
  open,
  onClose,
  label,
  busy = false,
  flush = false,
  wide = false,
  children,
}: BottomSheetProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  /* Where the press began. A press that starts in a field and is released over the dimmed page (a
     text selection dragged too far) is not a press outside, and must not throw the typing away. */
  const pressedOutside = useRef(false);
  const swipe = useRef<{ start: number; dy: number } | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    /* The sheet takes focus itself, not its first field: focusing a field opens a phone's keyboard
       before the reader has chosen to type, and the page jumps under it. The next Tab reaches the
       first field. */
    dialog.setAttribute('autofocus', '');
    if (open && !dialog.open) {
      dialog.showModal();
      /* What it holds may name its heading (`data-sheet-focus`): focus moves to the first one shown,
         so a screen reader starts on what the sheet is for (enquiry spec § 2). */
      Array.from(dialog.querySelectorAll<HTMLElement>('[data-sheet-focus]'))
        .find((element) => element.getClientRects().length > 0)
        ?.focus({ preventScroll: true });
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  /* Back closes it (enquiry spec § 2: "The first Back action from a sheet should close it"): opening
     adds one history entry with the page's own state, so the framework still recognises it, and
     Back leaves that entry. Closed any other way, the entry is taken back off, so the history the
     reader had is the history they keep. */
  useEffect(() => {
    if (!open) return;
    const marked = { ...(window.history.state ?? {}), __bottomSheet: true };
    try {
      window.history.pushState(marked, '');
    } catch {
      return;
    }
    let left = false;
    const onPop = () => {
      left = true;
      ref.current?.close();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (!left && (window.history.state as { __bottomSheet?: boolean } | null)?.__bottomSheet)
        window.history.back();
    };
  }, [open]);

  /* The keyboard: the sheet stands on it and its ceiling is the room above it. */
  useEffect(() => {
    const dialog = ref.current;
    const viewport = window.visualViewport;
    if (!open || !dialog || !viewport) return;
    const fit = () => {
      const keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      dialog.style.setProperty('--bsh-keyboard', `${Math.round(keyboard)}px`);
      dialog.style.setProperty('--bsh-room', `${Math.round(viewport.height)}px`);
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
    };
  }, [open]);

  /* What is hidden past its edges: `data-more-above` while something has scrolled under the strip,
     `data-more-below` while what it holds runs on under its foot, so each edge can show it. */
  useEffect(() => {
    const dialog = ref.current;
    const scroll = scrollRef.current;
    if (!open || !dialog || !scroll) return;
    const check = () => {
      const more = scroll.scrollTop + scroll.clientHeight < scroll.scrollHeight - 1;
      dialog.toggleAttribute('data-more-below', more);
      dialog.toggleAttribute('data-more-above', scroll.scrollTop > 1);
    };
    check();
    scroll.addEventListener('scroll', check, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    observer?.observe(scroll);
    if (contentRef.current) observer?.observe(contentRef.current);
    return () => {
      scroll.removeEventListener('scroll', check);
      observer?.disconnect();
    };
  }, [open]);

  /* The popup's height is what it holds. */
  useLayoutEffect(() => {
    const dialog = ref.current;
    const content = contentRef.current;
    if (!open || !dialog || !content || typeof ResizeObserver === 'undefined') return;
    const follow = () =>
      dialog.style.setProperty('--bsh-height', `${Math.ceil(content.offsetHeight)}px`);
    follow();
    const observer = new ResizeObserver(follow);
    observer.observe(content);
    return () => observer.disconnect();
  }, [open]);

  const release = () => {
    swipe.current = null;
    ref.current?.style.removeProperty('--bsh-drag');
    ref.current?.removeAttribute('data-dragging');
  };

  return (
    <dialog
      ref={ref}
      className={cx(styles.sheet, wide && styles.wide)}
      aria-label={label}
      /* Escape, a press outside and a swipe all end in the native close event. */
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        /* The sheet's scroll fills the dialog's box, so the dialog itself is the target only on its
           backdrop: the dimmed page above the sheet. */
        if (!busy && pressedOutside.current && event.target === event.currentTarget) {
          event.currentTarget.close();
        }
        pressedOutside.current = false;
      }}
      /* The field a reader moves into comes into view above the keyboard, once the keyboard is up.
         How much room it takes round it (its label, air, clear of a sticky foot) is its own scroll
         margin, set by what the sheet holds. Already in view, it does not move; a scroll the reader
         makes afterwards is theirs. */
      onFocus={(event) => {
        const field = event.target;
        if (!(
          field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement ||
          field instanceof HTMLSelectElement
        ))
          return;
        window.setTimeout(() => {
          if (document.activeElement === field) field.scrollIntoView({ block: 'nearest' });
        }, KEYBOARD_SETTLE);
      }}
    >
      <div className={styles.scroll} ref={scrollRef} data-sheet-scroll="">
        <div className={cx(styles.content, flush && styles.flush)} ref={contentRef}>
          {children}
        </div>
      </div>
      {/* The strip along a phone's top edge: it takes the swipe, and what the sheet holds scrolls
          under it. After the content in the DOM, so Close is reached after what it closes; decoration
          to a screen reader apart from that button. */}
      <div className={styles.strip}>
        <div
          className={styles.grab}
          aria-hidden="true"
          onPointerDown={(event) => {
            if (busy) return;
            swipe.current = { start: event.clientY, dy: 0 };
            event.currentTarget.setPointerCapture(event.pointerId);
            ref.current?.setAttribute('data-dragging', '');
          }}
          onPointerMove={(event) => {
            if (!swipe.current || !ref.current) return;
            const dy = Math.max(0, event.clientY - swipe.current.start);
            swipe.current.dy = dy;
            ref.current.style.setProperty('--bsh-drag', `${dy}px`);
          }}
          onPointerUp={() => {
            const dy = swipe.current?.dy ?? 0;
            release();
            if (dy > SWIPE_CLOSE) ref.current?.close();
          }}
          onPointerCancel={release}
        >
          <span className={styles.handle} />
        </div>
        <span className={styles.close}>
          <Button
            type="button"
            iconOnly
            emphasis="ghost"
            tone="neutral"
            size="md"
            extendHitArea
            aria-label="Close"
            disabled={busy}
            icon={<Icon name="chrome-close" />}
            onClick={() => ref.current?.close()}
          />
        </span>
      </div>
    </dialog>
  );
}
