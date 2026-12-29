'use client';

import { useSyncExternalStore } from 'react';

import type { EnquiryFormProps } from './EnquiryForm';

/*
 * The page's own sales form, for the phone's bottom sheet to hold the same form (F.5): the sheet and
 * the page's form are one form, so the sheet draws it with the page form's own props, and the shared
 * form store (lib/form-store) carries what is typed and whether it was sent between the two. A page
 * form registers itself while it is mounted; with none, or one without the card dress, the sheet draws
 * the standard enquiry.
 */

let current: EnquiryFormProps | undefined;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/** Register this placement as the page's sales form; returns the unregister. */
export function registerPageForm(props: EnquiryFormProps): () => void {
  current = props;
  emit();
  return () => {
    if (current === props) {
      current = undefined;
      emit();
    }
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The page's sales form's props, if the page has one. */
export function usePageForm(): EnquiryFormProps | undefined {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined,
  );
}
