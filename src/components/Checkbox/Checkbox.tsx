import { type InputHTMLAttributes, useId } from 'react';

import styles from './Checkbox.module.css';

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'className' | 'children' | 'size' | 'style'
> & {
  /** The posted field name. */
  name: string;
  /** The label: the question, in sentence case as authored ("Need an NDA first?"). */
  children: string;
  /**
   * The line under the label, always shown: what ticking it means. It is the control's description
   * to a screen reader (`aria-describedby`). Not part of the click target.
   */
  description?: string;
};

/**
 * Checkbox — one yes-or-no question (owner, 21 Dec 2026; docs/specs/Checkbox.md).
 *
 * A real `<input type="checkbox">`, visually hidden over its box inside its own `<label>`, so the
 * browser owns checking, Space, form posting and the accessible name. The box carries the state:
 * an edge at rest, filled with a tick when checked. The label never changes and the description is
 * always there, so checking moves nothing.
 *
 * What it is NOT:
 *   · Chip — one choice in a SET, drawn as a pill. A set of answers is chips in a Cluster.
 *   · a switch — a switch acts at once (a setting); a checkbox is an answer sent with its form.
 *
 * It owns no distance outside itself. Uncontrolled by default (`defaultChecked`); `checked` and
 * `onChange` control it. Every other input attribute passes through, `aria-describedby` joined to
 * the description's own id.
 */
export function Checkbox({
  children,
  description,
  id,
  'aria-describedby': describedBy,
  ...input
}: CheckboxProps) {
  const own = useId();
  const inputId = id ?? `${own}-input`;
  const noteId = `${own}-note`;
  const describe = [description ? noteId : null, describedBy].filter(Boolean).join(' ');
  return (
    <span className={styles.checkbox}>
      <label className={styles.row} htmlFor={inputId}>
        <span className={styles.box}>
          <input
            {...input}
            id={inputId}
            type="checkbox"
            className={styles.input}
            aria-describedby={describe || undefined}
          />
          {/* The box's face and its tick: the control's own drawing, decoration to a screen reader. */}
          <span className={styles.face} aria-hidden="true">
            <svg className={styles.tick} viewBox="0 0 16 16" focusable="false">
              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
            </svg>
          </span>
        </span>
        <span className={styles.label}>{children}</span>
      </label>
      {description ? (
        <span className={styles.note} id={noteId}>
          {description}
        </span>
      ) : null}
    </span>
  );
}
