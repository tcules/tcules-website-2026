import type { ReactNode } from 'react';

import styles from './Tooltip.module.css';

export type TooltipProps = {
  /** The control's name in a word or two, the same words as its `aria-label`. */
  label: string;
  /** The one control it names: an icon-only Button. */
  children: ReactNode;
};

/**
 * Tooltip — an icon-only control's name, shown above it while a mouse rests on it or the keyboard is on
 * it. It says the name the control already has, so it is hidden from a screen reader (which hears the
 * `aria-label`), and nothing may be said ONLY here: a touch screen never shows it.
 *
 * CSS alone. It stays while the pointer is on the tooltip itself, and it is placed over the control's own
 * row edge, so it covers nothing a reader is using (WCAG 1.4.13).
 */
export function Tooltip({ label, children }: TooltipProps) {
  return (
    <span className={styles.anchor}>
      {children}
      <span className={styles.tip} aria-hidden="true">
        <span className={styles.label}>{label}</span>
      </span>
    </span>
  );
}
