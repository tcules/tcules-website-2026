'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useId, useState } from 'react';

import {
  BottomSheet,
  EnquiryForm,
  type EnquiryFormProps,
  EnquiryOverlayHead,
  usePageForm,
  useSalesCopy,
} from '@/patterns';
import type { Intent } from '@/lib/analytics';
import { SHEET_EVENT, type SheetEventDetail } from '@/lib/enquiry-entry';
import { ENDPOINTS } from '@/lib/routes';

/*
 * The enquiry overlay (Jatin's enquiry spec, docs/research/enquiry-spec-2026-12-19.md § 1), mounted
 * once in the root layout: a bottom sheet below 768, a popup in the middle of the screen from 768.
 * EnquiryLinks opens it (SHEET_EVENT) with the intent the pressed button's link names:
 *
 *   a review, on a page with its own form   that form, with its own props: the two are one form,
 *                                           one draft and one receipt (lib/form-store).
 *   any other intent, or no page form       the standard enquiry for that intent.
 *
 * It opens with the intent's heading, line and proof, and focus on the heading. Each opening draws
 * the form fresh; what was typed comes back from the intent's draft, and a sent intent shows its
 * receipt. The form stays mounted while the overlay leaves, so it never empties as it goes.
 */
function standardEnquiry(route: string, intent: Intent): EnquiryFormProps {
  return {
    variant: 'enquiry',
    action: ENDPOINTS.enquiry,
    intent,
    fieldScale: 'md',
    submit: 'inline',
    dress: { kind: 'card', name: true, emailLabel: 'Work email' },
    context: {
      originRoute: route,
      placement: 'overlay',
      family: 'overlay',
      serviceOrAudit: '',
      referrer: '',
      campaign: '',
    },
  };
}

/**
 * The page form's props, its analytics placement named as the overlay. A page form's own box and
 * head (Contact's `frame="outline"` and `head`) stay on the page: the overlay is the box.
 */
function inTheOverlay(props: EnquiryFormProps): EnquiryFormProps {
  const rest = { ...props, frame: undefined, head: undefined } as EnquiryFormProps;
  if ('context' in rest && rest.context)
    return { ...rest, context: { ...rest.context, placement: 'overlay' } } as EnquiryFormProps;
  return rest;
}

export function EnquirySheet() {
  const pathname = usePathname();
  const page = usePageForm();
  const copy = useSalesCopy();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [intent, setIntent] = useState<Intent>('review');
  const [phone, setPhone] = useState(false);
  /* Each opening a fresh form; zero until the first, so nothing is drawn before it is needed. */
  const [opened, setOpened] = useState(0);

  useEffect(() => {
    function onOpen(event: Event) {
      setIntent((event as CustomEvent<SheetEventDetail | undefined>).detail?.intent ?? 'review');
      setPhone(window.matchMedia('(max-width: 767px)').matches);
      setOpened((count) => count + 1);
      setOpen(true);
    }
    window.addEventListener(SHEET_EVENT, onOpen);
    return () => window.removeEventListener(SHEET_EVENT, onOpen);
  }, []);

  /* Inline and sheet share one review draft (spec § 1): a review takes the page's own sales form
     (only sales forms register, page-form.ts). */
  const props =
    intent === 'review' && page ? inTheOverlay(page) : standardEnquiry(pathname, intent);
  return (
    <BottomSheet
      open={open}
      onClose={() => setOpen(false)}
      label={copy?.intents[intent].heading ?? 'Send an enquiry'}
      busy={busy}
      flushEnd
      laptop="dialog"
    >
      {opened > 0 ? (
        <EnquiryOverlayHead headingId={headingId} intent={intent} copy={copy} compact={phone}>
          <EnquiryForm
            key={opened}
            {...props}
            intent={intent}
            surface={phone ? 'sheet' : 'popup'}
            inSheet
            onDone={() => setOpen(false)}
            onSendingChange={setBusy}
          />
        </EnquiryOverlayHead>
      ) : null}
    </BottomSheet>
  );
}
