'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { BottomSheet, EnquiryForm, type EnquiryFormProps, usePageForm } from '@/patterns';
import { track } from '@/lib/analytics';
import { SHEET_EVENT, type SheetEventDetail } from '@/lib/enquiry-entry';
import { ENDPOINTS } from '@/lib/routes';

/*
 * The phone's enquiry sheet (docs/TRACKER.md F.5), mounted once in the root layout. An ask pressed
 * below 768 opens it (EnquiryLinks sends SHEET_EVENT), whether or not the page has a form of its own.
 *
 *   A page with its own sales form   the sheet draws that form, with its own props: the two are one
 *                                    form, so what is typed and whether it was sent carry between
 *                                    them (lib/form-store), and a send in the sheet turns the page's
 *                                    form into its already-sent card behind it.
 *   A page without one               the standard enquiry, as the locked sheet boards draw it.
 *
 * Each opening starts the form fresh, so a reader who sent and comes back finds the already-sent card
 * (Journey 2). The form stays mounted while the sheet slides away, so it never empties as it leaves.
 *
 * Each opening and each closing is counted (F.11): `sheet_open` with the button pressed, and
 * `sheet_close` saying whether it ended on Done or was dismissed, and whether anything was sent.
 */
function standardEnquiry(route: string): EnquiryFormProps {
  return {
    variant: 'enquiry',
    action: ENDPOINTS.enquiry,
    urlLabel: 'Product website',
    fieldScale: 'md',
    submit: 'inline',
    submitLabel: 'Book a free product review',
    dress: {
      kind: 'card',
      name: true,
      emailLabel: 'Work email',
      reply: 'We reply within one business day to set a time.',
    },
    context: {
      originRoute: route,
      placement: 'sheet',
      family: 'sheet',
      serviceOrAudit: '',
      referrer: '',
      campaign: '',
    },
  };
}

/**
 * The page form's props, its analytics placement named as the sheet. A page form's own box and head
 * (Contact's `frame="outline"` and `head`, F.8) stay on the page: the sheet is the box, and its label
 * already names the form.
 */
function inTheSheet(props: EnquiryFormProps): EnquiryFormProps {
  const rest = { ...props, frame: undefined, head: undefined } as EnquiryFormProps;
  if ('context' in rest && rest.context)
    return { ...rest, context: { ...rest.context, placement: 'sheet' } } as EnquiryFormProps;
  return rest;
}

export function EnquirySheet() {
  const pathname = usePathname();
  const page = usePageForm();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  /* Each opening a fresh form; zero until the first, so nothing is drawn before it is needed. */
  const [opened, setOpened] = useState(0);
  /* This opening, for its closing event: open at all, sent anything, and closed by Done. */
  const visit = useRef({ open: false, sent: false, done: false });
  /* Whether the sheet draws the page's own form, read when an opening is counted. */
  const drawsPageForm = useRef(false);
  useEffect(() => {
    drawsPageForm.current = Boolean(page);
  }, [page]);

  useEffect(() => {
    function onOpen(event: Event) {
      const detail = (event as CustomEvent<SheetEventDetail | undefined>).detail;
      if (!visit.current.open)
        track('sheet_open', {
          page: window.location.pathname,
          cta_id: detail?.ctaId ?? '',
          form: drawsPageForm.current ? 'page' : 'standard',
        });
      visit.current = { open: true, sent: false, done: false };
      setOpened((count) => count + 1);
      setOpen(true);
    }
    window.addEventListener(SHEET_EVENT, onOpen);
    return () => window.removeEventListener(SHEET_EVENT, onOpen);
  }, []);

  /* Every way the sheet closes reaches here once (BottomSheet's native close event). */
  function onClose() {
    const { open: wasOpen, sent, done } = visit.current;
    visit.current = { open: false, sent: false, done: false };
    setOpen(false);
    if (!wasOpen) return;
    track('sheet_close', { page: window.location.pathname, how: done ? 'done' : 'dismiss', sent });
  }

  const props = page ? inTheSheet(page) : standardEnquiry(pathname);
  const pageSubmitted = props.onSubmitted;
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      label="Send an enquiry"
      busy={busy}
      flushEnd
    >
      {opened > 0 ? (
        <EnquiryForm
          key={opened}
          {...props}
          inSheet
          onSubmitted={() => {
            visit.current.sent = true;
            pageSubmitted?.();
          }}
          onDone={() => {
            visit.current.done = true;
            setOpen(false);
          }}
          onSendingChange={setBusy}
        />
      ) : null}
    </BottomSheet>
  );
}
