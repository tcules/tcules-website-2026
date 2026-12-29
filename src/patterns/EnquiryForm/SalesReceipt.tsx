'use client';

import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

import { Button, Chip, Cluster, Icon, Input, Layout, Tooltip } from '@/components';
import { track } from '@/lib/analytics';
import { cx } from '@/lib/cx';
import { FORMS_MOCKED } from '@/lib/form-mock';
import { type Receipt, updateReceipt } from '@/lib/form-store';
import { ENDPOINTS } from '@/lib/routes';

import styles from './EnquiryForm.module.css';
import { OverlaySplit } from './EnquiryOverlay';
import { type Flight, ReplyFlight, ReplyStill } from './ReplyDrawing';
import { type SalesCopy, withEmail } from './sales-copy';

/*
 * The receipt of a sent sales enquiry (Jatin's enquiry spec, docs/research/enquiry-spec-2026-12-19.md
 * § 3). It replaces the form where the form was, says the enquiry is in and when we reply, and offers
 * at most one optional step, which never gates anything: the enquiry is complete already.
 *
 *   review     no step in this release (booking comes later): the "no calendar" line.
 *   capacity   "When would you ideally like someone to start?": one tap saves it, a pen reopens it.
 *   quote      "Already have a brief?": a link field, saved, then a pen replaces and a bin removes.
 *   unsure     no step.
 *   NDA, or a message that mentions confidentiality: their own words and no step.
 *
 * The drawing says the message went and a reply is coming (ReplyDrawing): beside the words in the
 * popup, over them in the sheet and on the page. A step left alone is simply left: there is no Skip
 * (Devagya, 22 Dec 2026).
 *
 * A step is saved onto the same enquiry with the key the CMS handed back (lib/form-store holds it for
 * the tab), and its result is kept on the receipt, so reopening the intent shows what was saved. A
 * failed save keeps the step open and says the enquiry is safe.
 */

type Props = {
  className?: string;
  draftKey: string;
  receipt: Receipt;
  copy: SalesCopy;
  /** The form as it stood at the send, while the drawing plays from it. */
  flight?: Flight;
  onLanded?: () => void;
  /** The receipt has just replaced the form: focus moves to its heading. */
  justSent: boolean;
  /** The height the form had, which the page's card and the popup keep. */
  minBlock?: number;
  inSheet?: boolean;
  onDone?: () => void;
  onStartAnother?: () => void;
  /** The specimen's receipt: no enquiry behind it, so a step plays without posting. */
  preview?: boolean;
};

type Saving = 'idle' | 'saving' | 'failed';

/** A link to a brief: https, a host with a dot, no name or password in it. */
function briefUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (url.protocol !== 'https:' || url.username || url.password) return undefined;
    if (!url.hostname.includes('.') || url.hostname.endsWith('.')) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export function SalesReceipt({
  className,
  draftKey,
  receipt,
  copy,
  flight,
  onLanded,
  justSent,
  minBlock,
  inSheet = false,
  onDone,
  onStartAnother,
  preview = false,
}: Props) {
  const id = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (justSent) headingRef.current?.focus({ preventScroll: true });
  }, [justSent]);

  const words = receipt.nda
    ? { heading: copy.nda.receiptHeading, body: copy.nda.receiptBody }
    : receipt.neutral
      ? { heading: copy.neutral.receiptHeading, body: copy.neutral.receiptBody }
      : {
          heading: copy.intents[receipt.intent].receiptHeading,
          body: copy.intents[receipt.intent].receiptBody,
        };

  /* A step only where the spec offers one, and only with a way to save it. */
  const canSave = preview || Boolean(receipt.documentId && receipt.token);
  const step =
    receipt.nda || receipt.neutral || !canSave
      ? null
      : receipt.intent === 'capacity'
        ? 'capacity'
        : receipt.intent === 'quote'
          ? 'quote'
          : null;

  const [saving, setSaving] = useState<Saving>('idle');
  /* What the reader last asked to save, so a retry sends the same detail again (spec § 3: "Retry
     only the update"). */
  const pending = useRef<Record<string, string | boolean> | null>(null);

  async function save(detail: Record<string, string | boolean>, apply: Partial<Receipt>) {
    pending.current = detail;
    setSaving('saving');
    let ok = false;
    if (preview || FORMS_MOCKED) {
      console.info('[forms mock] optional detail', detail);
      ok = true;
    } else {
      try {
        const response = await fetch(ENDPOINTS.enquiryDetail, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            documentId: receipt.documentId,
            token: receipt.token,
            ...detail,
          }),
        });
        ok = response.ok;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      setSaving('failed');
      return false;
    }
    pending.current = null;
    setSaving('idle');
    updateReceipt(draftKey, apply);
    const cleared = detail.startWindow === '' || detail.clearBriefLink === true;
    if (!cleared)
      track('optional_detail_saved', {
        detail_type: 'startWindow' in detail ? 'start_window' : 'brief_link',
        intent: receipt.intent,
      });
    return true;
  }

  function retry() {
    const detail = pending.current;
    if (detail) void save(detail, detailToReceipt(detail));
  }

  const playing = Boolean(flight);
  const rise = (order: 1 | 2 | 3) =>
    playing ? { className: styles.rise, 'data-rise': String(order) } : {};

  const pane = (
    <div
      className={cx(styles.pane, !inSheet && styles.paneCard)}
      data-reply-pane=""
      data-playing={playing ? '' : undefined}
      data-sheet-cover=""
    >
      <div className={styles.paneArt}>
        <ReplyStill moment="sent" hidden={playing} />
      </div>
    </div>
  );
  const ask =
    step === 'capacity' ? (
      <CapacityStep
        receipt={receipt}
        copy={copy}
        saving={saving}
        onRetry={retry}
        onSave={(value) => save({ startWindow: value }, { startWindow: value || undefined })}
      />
    ) : step === 'quote' ? (
      <QuoteStep
        receipt={receipt}
        copy={copy}
        saving={saving}
        onSave={(link) =>
          link
            ? save({ briefLink: link }, { briefLink: link })
            : save({ clearBriefLink: true }, { briefLink: undefined })
        }
      />
    ) : null;

  const main = (
    <Layout rowGap="block" fillFirst align={inSheet ? 'center' : 'start'}>
      <Layout rowGap="block">
        <div {...rise(1)}>
          <Layout rowGap="tight">
            <h3
              className={styles.sentHeading}
              ref={headingRef}
              tabIndex={-1}
              id={`${id}-heading`}
              data-sheet-focus=""
            >
              {words.heading}
            </h3>
            {/* The address as text, never as markup (spec § 3). */}
            <p className={styles.sentBody}>{withEmail(words.body, receipt.email)}</p>
          </Layout>
        </div>
        {ask ? (
          <div {...rise(2)}>
            <div className={styles.sentAsk}>{ask}</div>
          </div>
        ) : null}
      </Layout>
      {onStartAnother || onDone ? (
        <div {...rise(3)}>
          {/* Done first for the keyboard and on a phone, where the two stack; beside each other the
              reset sits to its left (Devagya, 22 Dec 2026). */}
          <Layout
            columns={onDone ? { md: ['auto', 'auto'] } : undefined}
            reverse={onDone ? { md: true } : undefined}
            justify={onDone ? 'end' : 'start'}
            justifyItems={onDone ? undefined : 'start'}
            colGap="tight"
            rowGap="tight"
            className={inSheet ? styles.sheetEnd : undefined}
          >
            {onDone ? (
              <Button
                type="button"
                emphasis="solid"
                tone="primary"
                size="md"
                block="until-md"
                onClick={onDone}
              >
                Done
              </Button>
            ) : null}
            {onStartAnother ? (
              <Button
                type="button"
                emphasis="ghost"
                tone="neutral"
                size="md"
                block={onDone ? 'until-md' : undefined}
                onClick={onStartAnother}
              >
                {copy.startAnother}
              </Button>
            ) : null}
          </Layout>
        </div>
      ) : null}
    </Layout>
  );
  const move = flight ? <ReplyFlight flight={flight} onEnd={() => onLanded?.()} /> : null;

  return inSheet ? (
    <OverlaySplit grow="aside" minBlock={minBlock} aside={pane} over={move}>
      {main}
    </OverlaySplit>
  ) : (
    <div
      className={cx(styles.sentCard, className)}
      style={minBlock ? { minBlockSize: minBlock } : undefined}
    >
      <Layout rowGap="block" fillLast>
        {pane}
        {main}
      </Layout>
      {move}
    </div>
  );
}

function detailToReceipt(detail: Record<string, string | boolean>): Partial<Receipt> {
  if ('startWindow' in detail)
    return { startWindow: (detail.startWindow as string) || undefined };
  if (detail.clearBriefLink) return { briefLink: undefined };
  return { briefLink: detail.briefLink as string };
}

/** An answer already saved: what it is, and its icon controls at the row's end. */
function SavedRow({ line, value, children }: { line: string; value: string; children: ReactNode }) {
  return (
    <Layout rowGap="inline">
      <p className={styles.sentBody} role="status">
        {line}
      </p>
      <Cluster nowrap colGap="text" align="center" justify="between">
        <span className={styles.savedValue}>{value}</span>
        <Cluster nowrap colGap="inline">
          {children}
        </Cluster>
      </Cluster>
    </Layout>
  );
}

function IconAction({
  id,
  icon,
  label,
  disabled,
  onClick,
}: {
  id?: string;
  icon: 'pen' | 'trash-bin-trash';
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip label={label}>
      <Button
        type="button"
        id={id}
        iconOnly
        emphasis="ghost"
        {...(icon === 'trash-bin-trash'
          ? ({ tone: 'destructive' } as const)
          : ({ tone: 'neutral' } as const))}
        size="md"
        extendHitArea
        aria-label={label}
        disabled={disabled}
        icon={<Icon name={icon} />}
        onClick={onClick}
      />
    </Tooltip>
  );
}

/** A step's error, under it: the enquiry itself is safe. */
function StepError({ id, message }: { id?: string; message: string }) {
  return (
    <div className={styles.message} id={id} role="alert">
      <Cluster colGap="tight" align="start" nowrap>
        <Icon name="danger-triangle" />
        <span>{message}</span>
      </Cluster>
    </div>
  );
}

/** Keep the keyboard where the reader was working when one control replaces another. */
function useFocusAfter(id: string, when: unknown) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const root = document.getElementById(id);
    const target = root?.matches('input, button')
      ? root
      : (root?.querySelector<HTMLElement>('input:checked') ?? root?.querySelector<HTMLElement>('input'));
    target?.focus({ preventScroll: true });
  }, [id, when]);
}

/* ── Capacity: when should someone start ───────────────────────────────────────────────────── */

function CapacityStep({
  receipt,
  copy,
  saving,
  onRetry,
  onSave,
}: {
  receipt: Receipt;
  copy: SalesCopy;
  saving: Saving;
  onRetry: () => void;
  onSave: (value: string) => Promise<boolean>;
}) {
  const id = useId();
  const [open, setOpen] = useState(!receipt.startWindow);
  const chosen = copy.capacity.choices.find((choice) => choice.value === receipt.startWindow);
  useFocusAfter(id, open);
  if (!open && chosen) {
    return (
      <SavedRow line={copy.capacity.saved} value={chosen.label}>
        <IconAction id={id} icon="pen" label={copy.capacity.change} onClick={() => setOpen(true)} />
      </SavedRow>
    );
  }
  return (
    <fieldset
      id={id}
      className={styles.group}
      aria-labelledby={`${id}-q`}
      disabled={saving === 'saving'}
    >
      <Layout rowGap="text">
        <span id={`${id}-q`} className={styles.labelVisible}>
          {copy.capacity.question}
        </span>
        <Cluster colGap="tight" rowGap="tight">
          {copy.capacity.choices.map((choice) => (
            <Chip
              key={choice.value}
              type="radio"
              name={`${id}-start`}
              value={choice.value}
              checked={receipt.startWindow === choice.value}
              /* Saved on tap: no second submit (spec § 3). The one already saved closes the question. */
              onClick={() => {
                if (receipt.startWindow === choice.value) setOpen(false);
              }}
              onChange={async () => {
                if (await onSave(choice.value)) setOpen(false);
              }}
            >
              {choice.label}
            </Chip>
          ))}
        </Cluster>
        {saving === 'failed' ? (
          <Layout rowGap="tight" justifyItems="start">
            <StepError message={copy.errors.update} />
            <Button type="button" emphasis="outline" tone="primary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          </Layout>
        ) : null}
      </Layout>
    </fieldset>
  );
}

/* ── Quote: a link to the brief ────────────────────────────────────────────────────────────── */

function QuoteStep({
  receipt,
  copy,
  saving,
  onSave,
}: {
  receipt: Receipt;
  copy: SalesCopy;
  saving: Saving;
  onSave: (link: string | null) => Promise<boolean>;
}) {
  const id = useId();
  const [open, setOpen] = useState(!receipt.briefLink);
  const [message, setMessage] = useState('');
  useFocusAfter(id, open);
  const shown = (link: string) => link.replace(/^https?:\/\//i, '').replace(/\/$/, '');

  if (!open && receipt.briefLink) {
    return (
      <Layout rowGap="tight">
        <SavedRow line={copy.quote.saved} value={shown(receipt.briefLink)}>
          <IconAction id={id} icon="pen" label={copy.quote.replace} onClick={() => setOpen(true)} />
          <IconAction
            icon="trash-bin-trash"
            label={copy.quote.remove}
            disabled={saving === 'saving'}
            onClick={async () => {
              if (await onSave(null)) setOpen(true);
            }}
          />
        </SavedRow>
        {saving === 'failed' ? <StepError message={copy.errors.update} /> : null}
      </Layout>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem('brief');
    if (!(field instanceof HTMLInputElement)) return;
    const link = briefUrl(field.value);
    if (!link) {
      setMessage('Enter a link such as docs.example.com/brief');
      field.focus();
      return;
    }
    setMessage('');
    if (await onSave(link)) setOpen(false);
  }

  const failed = saving === 'failed' && !message;
  return (
    <form onSubmit={submit} noValidate>
      <Layout rowGap="tight">
        <label className={styles.labelVisible} htmlFor={id}>
          {copy.quote.question}
        </label>
        <Layout columns={{ base: [1, 'auto'] }} colGap="tight" align="center">
          <Input
            id={id}
            name="brief"
            type="text"
            affix="https://"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            appearance="fill"
            scale="md"
            defaultValue={receipt.briefLink ? shown(receipt.briefLink) : ''}
            invalid={Boolean(message)}
            disabled={saving === 'saving'}
            aria-describedby={message || failed ? `${id}-msg` : `${id}-hint`}
            onInput={(event) => {
              const control = event.currentTarget;
              if (/^\s*https?:\/\//i.test(control.value)) control.value = control.value.replace(/^\s*https?:\/\//i, '');
            }}
          />
          <Button type="submit" emphasis="outline" tone="primary" size="md" busy={saving === 'saving'}>
            {failed ? 'Try again' : copy.quote.add}
          </Button>
        </Layout>
        {/* The hint and the message share one line, as the form's fields do. */}
        {message || failed ? (
          <StepError id={`${id}-msg`} message={message || copy.errors.update} />
        ) : (
          <p className={styles.hint} id={`${id}-hint`}>
            {copy.quote.hint}
          </p>
        )}
      </Layout>
    </form>
  );
}
