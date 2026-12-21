'use client';

import { type CSSProperties, type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

import { Button, Chip, Cluster, Icon, Input, Layout } from '@/components';
import { track } from '@/lib/analytics';
import { cx } from '@/lib/cx';
import { FORMS_MOCKED } from '@/lib/form-mock';
import { type Receipt, updateReceipt } from '@/lib/form-store';
import { ENDPOINTS } from '@/lib/routes';

import styles from './EnquiryForm.module.css';
import { type SalesCopy, withEmail } from './sales-copy';

/*
 * The receipt of a sent sales enquiry (Jatin's enquiry spec, docs/research/enquiry-spec-2026-12-19.md
 * § 3). It replaces the form where the form was, says the enquiry is in and when we reply, and offers
 * at most one optional step, which never gates anything: the enquiry is complete already.
 *
 *   review     no step in this release (booking comes later): the "no calendar" line.
 *   capacity   "When would you ideally like someone to start?": one tap saves it, "Change" reopens.
 *   quote      "Already have a brief?": a link field, saved, then Replace or Remove.
 *   unsure     no step.
 *   NDA, or a message that mentions confidentiality: their own words and no step.
 *
 * A step is saved onto the same enquiry with the key the CMS handed back (lib/form-store holds it for
 * the tab), and its result is kept on the receipt, so reopening the intent shows what was saved. A
 * failed save keeps the step open and says the enquiry is safe.
 */

type Props = {
  className: string;
  draftKey: string;
  receipt: Receipt;
  copy: SalesCopy;
  art: ReactNode;
  /** The receipt has just replaced the form: focus moves to its heading. */
  justSent: boolean;
  /** The form's height, which the page's card keeps. */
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
  art,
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

  const failure =
    saving === 'failed' ? (
      <Layout rowGap="tight" justifyItems="center">
        <p className={cx(styles.dressLine, styles.statusError)} role="alert">
          {copy.errors.update}
        </p>
        <Button
          type="button"
          emphasis="outline"
          tone="primary"
          size="sm"
          onClick={() => {
            const detail = pending.current;
            if (detail) void save(detail, detailToReceipt(detail));
          }}
        >
          Try again
        </Button>
      </Layout>
    ) : null;

  return (
    <div
      className={className}
      style={minBlock ? ({ '--enq-sent-block': `${minBlock}px` } as CSSProperties) : undefined}
    >
      <Layout rowGap="block" fillFirst align="center" className={styles.sentStack}>
        <Layout rowGap="block" justifyItems="center">
          <span className={styles.sentArt} aria-hidden="true">
            {art}
          </span>
          <Layout rowGap="tight" justifyItems="center">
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
        </Layout>
        {step === 'capacity' ? (
          <div className={styles.sentAsk}>
            <CapacityStep
              receipt={receipt}
              copy={copy}
              saving={saving}
              onSave={(value) =>
                save({ startWindow: value }, { startWindow: value || undefined })
              }
            />
            {failure}
          </div>
        ) : step === 'quote' ? (
          <div className={styles.sentAsk}>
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
            {failure}
          </div>
        ) : null}
        {onStartAnother || onDone ? (
          <div className={cx(styles.sentAsk, inSheet && styles.sheetEnd)}>
            <Cluster colGap="block" rowGap="text" justify="center" align="center">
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
                <Button type="button" emphasis="link" tone="neutral" size="md" onClick={onStartAnother}>
                  {copy.startAnother}
                </Button>
              ) : null}
            </Cluster>
          </div>
        ) : null}
      </Layout>
    </div>
  );
}

function detailToReceipt(detail: Record<string, string | boolean>): Partial<Receipt> {
  if ('startWindow' in detail)
    return { startWindow: (detail.startWindow as string) || undefined };
  if (detail.clearBriefLink) return { briefLink: undefined };
  return { briefLink: detail.briefLink as string };
}

/* ── Capacity: when should someone start ───────────────────────────────────────────────────── */

function CapacityStep({
  receipt,
  copy,
  saving,
  onSave,
}: {
  receipt: Receipt;
  copy: SalesCopy;
  saving: Saving;
  onSave: (value: string) => Promise<boolean>;
}) {
  const id = useId();
  const [open, setOpen] = useState(!receipt.startWindow);
  const [skipped, setSkipped] = useState(false);
  const chosen = copy.capacity.choices.find((choice) => choice.value === receipt.startWindow);
  if (skipped && !receipt.startWindow) return null;
  if (!open && chosen) {
    return (
      <Layout rowGap="tight" justifyItems="center">
        <p className={styles.sentBody} role="status">
          {copy.capacity.saved}
        </p>
        <Cluster colGap="text" align="baseline" justify="center">
          <span className={styles.labelVisible}>{chosen.label}</span>
          <Button type="button" emphasis="link" tone="primary" size="sm" onClick={() => setOpen(true)}>
            {copy.capacity.change}
          </Button>
        </Cluster>
      </Layout>
    );
  }
  return (
    <fieldset className={styles.group} aria-labelledby={`${id}-q`} disabled={saving === 'saving'}>
      <Layout rowGap="text" justifyItems="center">
        <span id={`${id}-q`} className={styles.labelVisible}>
          {copy.capacity.question}
        </span>
        <Cluster colGap="tight" rowGap="tight" justify="center">
          {copy.capacity.choices.map((choice) => (
            <Chip
              key={choice.value}
              type="radio"
              name={`${id}-start`}
              value={choice.value}
              checked={receipt.startWindow === choice.value}
              onChange={async () => {
                /* Saved on tap: no second submit (spec § 3). */
                if (await onSave(choice.value)) setOpen(false);
              }}
            >
              {choice.label}
            </Chip>
          ))}
          <Button
            type="button"
            emphasis="link"
            tone="neutral"
            size="sm"
            onClick={async () => {
              /* Skip leaves the date unset, clearing one saved before. */
              if (receipt.startWindow && !(await onSave(''))) return;
              setSkipped(true);
            }}
          >
            {copy.capacity.skip}
          </Button>
        </Cluster>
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
  const [mode, setMode] = useState<'ask' | 'field' | 'later'>('ask');
  const [message, setMessage] = useState('');
  /* Input takes no ref: the field is found by its id. */
  const field = () => {
    const control = document.getElementById(`${id}-link`);
    return control instanceof HTMLInputElement ? control : null;
  };
  useEffect(() => {
    if (mode === 'field') field()?.focus();
    // `field` reads the DOM by a stable id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  if (mode === 'later') return null;

  if (receipt.briefLink && mode !== 'field') {
    return (
      <Layout rowGap="tight" justifyItems="center">
        <p className={styles.sentBody} role="status">
          {copy.quote.saved}
        </p>
        <Cluster colGap="block" justify="center">
          <Button type="button" emphasis="link" tone="primary" size="sm" onClick={() => setMode('field')}>
            {copy.quote.replace}
          </Button>
          <Button
            type="button"
            emphasis="link"
            tone="neutral"
            size="sm"
            disabled={saving === 'saving'}
            onClick={() => void onSave(null)}
          >
            {copy.quote.remove}
          </Button>
        </Cluster>
      </Layout>
    );
  }

  if (mode === 'ask') {
    return (
      <Layout rowGap="text" justifyItems="center">
        <span className={styles.labelVisible}>{copy.quote.question}</span>
        <Cluster colGap="block" rowGap="tight" justify="center" align="center">
          <Button type="button" emphasis="outline" tone="primary" size="sm" onClick={() => setMode('field')}>
            {copy.quote.share}
          </Button>
          <Button type="button" emphasis="link" tone="neutral" size="sm" onClick={() => setMode('later')}>
            {copy.quote.later}
          </Button>
        </Cluster>
      </Layout>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = field()?.value ?? '';
    const link = briefUrl(value);
    if (!link) {
      setMessage('Enter a link that starts with https://');
      field()?.focus();
      return;
    }
    setMessage('');
    if (await onSave(link)) setMode('ask');
  }

  return (
    <form onSubmit={submit} noValidate className={styles.receiptLink}>
      <Layout rowGap="tight">
        <label className={styles.labelVisible} htmlFor={`${id}-link`}>
          {copy.quote.fieldLabel}
        </label>
        <Cluster colGap="tight" rowGap="tight" nowrap align="center">
          <Input
            id={`${id}-link`}
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            appearance="fill"
            scale="md"
            defaultValue={receipt.briefLink ?? ''}
            invalid={Boolean(message)}
            disabled={saving === 'saving'}
            aria-describedby={`${id}-hint ${id}-msg`}
          />
          <Button type="submit" emphasis="solid" tone="primary" size="md" busy={saving === 'saving'}>
            {copy.quote.add}
          </Button>
        </Cluster>
        {/* The hint and the message share one line, as the form's fields do. */}
        <div>
          <p className={styles.hint} id={`${id}-hint`} hidden={Boolean(message)}>
            {copy.quote.hint}
          </p>
          <div className={styles.message} id={`${id}-msg`} aria-live="polite">
            {message ? (
              <Cluster colGap="tight" align="center" nowrap>
                <Icon name="close-circle" />
                <span>{message}</span>
              </Cluster>
            ) : null}
          </div>
        </div>
      </Layout>
    </form>
  );
}
