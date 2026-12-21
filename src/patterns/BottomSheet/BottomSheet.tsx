'use client';

import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';

import { Button, Icon } from '@/components';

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
   * What it holds closes on its own foot (the enquiry form's send, kept at the sheet's foot while the
   * fields scroll): the sheet then leaves out its own bottom inset, so the foot can carry it and keep
   * air under its button when a keyboard is up.
   */
  flushEnd?: boolean;
  /**
   * What it is from 768. `sheet` (default): a sheet at the bottom edge at every width. `dialog`: a
   * popup in the middle of the screen (the enquiry spec's contextual popup, 19 Dec 2026), the same
   * dialog with the same focus, Escape, Close and Back behaviour, only placed and moved differently.
   */
  laptop?: 'sheet' | 'dialog';
  children: ReactNode;
};

/** How far down the grab mark must be dragged before letting go closes the sheet. */
const SWIPE_CLOSE = 80;

/** How long a phone's keyboard takes to rise after a field takes focus. */
const KEYBOARD_SETTLE = 300;

/**
 * TIER 2 — BottomSheet, a sheet up from a phone's bottom edge over the dimmed page (F.5, the locked
 * bottom-sheet boards on the Enquiry Sent State canvas, 27 Nov 2026).
 *
 * A native `<dialog>` opened with `showModal()`: it sits in the top layer, the page behind is inert,
 * dimmed and held still, focus moves into it and goes back to whatever opened it when it closes.
 * Escape, a press on the dimmed page and a swipe down on the grab mark close it.
 *
 * It fits the screen the keyboard leaves: while a keyboard is up the sheet stands on it and gives up
 * height, and the field being typed in is scrolled into view inside it. What it holds scrolls inside
 * it, so a part of the content can stick to its foot (the form's send). When what it holds changes
 * height (the form becoming its sent view), the sheet eases to the new height: the one height change
 * the form system allows (owner, 27 Nov 2026).
 *
 * It opens only because the caller says so: never on arrival, on scroll or on exit intent.
 */
export function BottomSheet({
  open,
  onClose,
  label,
  busy = false,
  flushEnd = false,
  laptop = 'sheet',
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

  /* More below: while what it holds runs on under the sheet's foot, the dialog says so
     (`data-more-below`), so a foot that sticks there can draw a shadow above itself. */
  useEffect(() => {
    const dialog = ref.current;
    const scroll = scrollRef.current;
    if (!open || !dialog || !scroll) return;
    const check = () => {
      const more = scroll.scrollTop + scroll.clientHeight < scroll.scrollHeight - 1;
      dialog.toggleAttribute('data-more-below', more);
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

  /* The height follows what it holds, and eases there once the sheet has been shown. */
  useLayoutEffect(() => {
    const dialog = ref.current;
    const content = contentRef.current;
    if (!open || !dialog || !content || typeof ResizeObserver === 'undefined') return;
    let first = true;
    const follow = () => {
      dialog.style.setProperty('--bsh-height', `${Math.ceil(content.offsetHeight)}px`);
      if (first) {
        first = false;
        window.requestAnimationFrame(() => dialog.setAttribute('data-settled', ''));
      }
    };
    follow();
    const observer = new ResizeObserver(follow);
    observer.observe(content);
    return () => {
      observer.disconnect();
      dialog.removeAttribute('data-settled');
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={laptop === 'dialog' ? `${styles.sheet} ${styles.dialog}` : styles.sheet}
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
      <div className={styles.scroll} ref={scrollRef}>
        <div
          className={flushEnd ? `${styles.content} ${styles.flushEnd}` : styles.content}
          ref={contentRef}
        >
          {/* The grab mark, and the strip round it that takes a swipe down. Decoration to a screen
              reader: Escape and the page's dimmed edge close the sheet for everyone. */}
          <div
            className={styles.grab}
            aria-hidden="true"
            onPointerDown={(event) => {
              if (busy) return;
              swipe.current = { start: event.clientY, dy: 0 };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!swipe.current || !ref.current) return;
              const dy = Math.max(0, event.clientY - swipe.current.start);
              swipe.current.dy = dy;
              ref.current.style.setProperty('--bsh-drag', `${dy}px`);
            }}
            onPointerUp={() => {
              const dy = swipe.current?.dy ?? 0;
              swipe.current = null;
              ref.current?.style.removeProperty('--bsh-drag');
              if (dy > SWIPE_CLOSE) ref.current?.close();
            }}
            onPointerCancel={() => {
              swipe.current = null;
              ref.current?.style.removeProperty('--bsh-drag');
            }}
          >
            <span className={styles.handle} />
          </div>
          <span className={styles.close}>
            <Button
              type="button"
              iconOnly
              emphasis="ghost"
              tone="neutral"
              size="sm"
              aria-label="Close"
              disabled={busy}
              icon={<Icon name="chrome-close" />}
              onClick={() => ref.current?.close()}
            />
          </span>
          <div className={styles.body}>{children}</div>
        </div>
      </div>
    </dialog>
  );
}
