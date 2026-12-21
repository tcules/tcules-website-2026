import { useSyncExternalStore } from 'react';

import type { Intent } from './analytics';
import {
  parseSent,
  sentRecord,
  type SentFormType,
  type SentRecord,
  type SentState,
} from './form-sent';
import { SENT_KEY } from './form-sent-key';
import { readStorage, writeStorage } from './storage';

/*
 * The shared form store (docs/TRACKER.md F.1, reshaped by Jatin's enquiry spec of 19 Dec 2026, § 1).
 * What every placement of a form shares, whichever surface draws it (the page's own form, the
 * phone's bottom sheet, the laptop's popup):
 *
 *   draft     What the reader has typed or picked, per draft key: one per sales intent
 *             (`sales:review`, `sales:quote` …), Contact's own (`sales:contact`), careers, privacy.
 *             In memory only, never in storage, and kept through the tab's client-side navigation,
 *             so reopening the same intent resumes it; a full reload clears it.
 *   receipt   A sent sales enquiry, per draft key: what its receipt shows and the key that lets it
 *             add an optional detail. In memory for the tab only, so reopening the same intent shows
 *             its receipt until "Start another enquiry".
 *   request   The request key of the draft's next send (`requestKey`): made on the first send, kept
 *             through a retry so the CMS answers a repeat with the same enquiry, and replaced only
 *             once a send is confirmed.
 *   sent      Whether an application was sent, kept across reloads for 30 days (lib/form-sent).
 *   tracked   Which once-per-page events have fired, so two placements of one form count one view
 *             and one start between them. `enterPage` (the root layout, on every navigation) clears
 *             this, and only this.
 */

/* ------------------------------------------------------------------------------------------------
   Sent
   --------------------------------------------------------------------------------------------- */

const sentListeners = new Set<() => void>();
/* The state as last read, so a render reads one stable object until something changes. Storage
   blocked: the same state lives here for the page's lifetime. */
let sentState: SentState = {};
let sentRead = false;

function nextExpiry(state: SentState): number | undefined {
  const times = Object.values(state).map((record) => record.until);
  return times.length > 0 ? Math.min(...times) : undefined;
}

function refreshSent(raw = readStorage('local', SENT_KEY)) {
  const now = Date.now();
  sentState =
    raw === null && sentRead ? parseSent(JSON.stringify(sentState), now) : parseSent(raw, now);
  sentRead = true;
}

function emitSent() {
  for (const listener of sentListeners) listener();
}

function saveSent(next: SentState) {
  sentState = next;
  sentRead = true;
  writeStorage('local', SENT_KEY, JSON.stringify(next));
  emitSent();
}

/** Record that a form of this type was sent just now. */
export function markSent(type: SentFormType, now = Date.now()) {
  if (!sentRead) refreshSent();
  saveSent({ ...sentState, [type]: sentRecord(type, now) });
}

function subscribeSent(listener: () => void) {
  sentListeners.add(listener);
  /* Another tab sent or cleared one. */
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SENT_KEY && event.key !== null) return;
    refreshSent(event.newValue);
    emitSent();
  };
  window.addEventListener('storage', onStorage);
  /* A record running out while the page is open: re-read at the moment it does. */
  let timer: number | undefined;
  const arm = () => {
    window.clearTimeout(timer);
    const at = nextExpiry(sentState);
    if (at === undefined) return;
    /* setTimeout overflows past ~24.8 days; a careers record re-arms on the way. */
    timer = window.setTimeout(
      () => {
        refreshSent();
        emitSent();
      },
      Math.min(Math.max(at - Date.now(), 0) + 50, 2 ** 31 - 1),
    );
  };
  sentListeners.add(arm);
  arm();
  return () => {
    sentListeners.delete(listener);
    sentListeners.delete(arm);
    window.removeEventListener('storage', onStorage);
    window.clearTimeout(timer);
  };
}

function sentSnapshot(): SentState {
  if (!sentRead) refreshSent();
  const at = nextExpiry(sentState);
  if (at !== undefined && at <= Date.now()) refreshSent();
  return sentState;
}

const NOTHING_SENT: SentState = {};

/**
 * When a form of this type was sent, if it still counts. Undefined on the server and through
 * hydration, so the page renders the unsent form first and the browser then says otherwise.
 */
export function useSent(type: SentFormType): SentRecord | undefined {
  return useSyncExternalStore(subscribeSent, sentSnapshot, () => NOTHING_SENT)[type];
}

/* ------------------------------------------------------------------------------------------------
   Drafts and once-per-page events
   --------------------------------------------------------------------------------------------- */

/** A form's values by field name; a checkbox group holds every checked value. */
export type Draft = Record<string, string[]>;
type DraftListener = (draft: Draft | undefined) => void;

const drafts = new Map<string, Draft>();
const draftListeners = new Map<string, Map<string, DraftListener>>();
const tracked = new Set<string>();

/** A new page: its once-per-page events may fire again. Drafts stay for the tab (spec § 1). */
export function enterPage() {
  tracked.clear();
}

export function readDraft(key: string): Draft | undefined {
  return drafts.get(key);
}

/**
 * Keep a placement's values and hand them to every other placement of the same form. `source` is
 * the writer's own id, so it is not told about its own typing.
 */
export function writeDraft(key: string, draft: Draft, source: string) {
  if (Object.keys(draft).length === 0) drafts.delete(key);
  else drafts.set(key, draft);
  for (const [id, listener] of draftListeners.get(key) ?? [])
    if (id !== source) listener(drafts.get(key));
}

export function clearDraft(key: string) {
  drafts.delete(key);
  for (const listener of draftListeners.get(key)?.values() ?? []) listener(undefined);
}

/** Hear the other placements' typing. Returns the unsubscribe. */
export function subscribeDraft(key: string, id: string, listener: DraftListener) {
  const listeners = draftListeners.get(key) ?? new Map<string, DraftListener>();
  listeners.set(id, listener);
  draftListeners.set(key, listeners);
  return () => {
    listeners.delete(id);
    if (listeners.size === 0) draftListeners.delete(key);
  };
}

/** True the first time `event` is asked about on this page, false every time after. */
export function firstOnPage(event: string): boolean {
  if (tracked.has(event)) return false;
  tracked.add(event);
  return true;
}

/* ------------------------------------------------------------------------------------------------
   Receipts and request keys (sales)
   --------------------------------------------------------------------------------------------- */

/** A sent sales enquiry, as its receipt needs it. In memory for the tab only. */
export type Receipt = {
  intent: Intent;
  /** The address it was sent from, shown back as text on the receipt. */
  email: string;
  /** The NDA was asked for: the receipt offers no optional step. */
  nda: boolean;
  /** The message mentions confidentiality: the neutral receipt, no optional step. */
  neutral: boolean;
  /** The CMS's reference and the key that lets this tab add the optional detail. */
  documentId?: string;
  token?: string;
  /** The optional detail saved so far. */
  startWindow?: string;
  briefLink?: string;
};

const receipts = new Map<string, Receipt>();
const receiptListeners = new Set<() => void>();
const requestKeys = new Map<string, string>();

function emitReceipts() {
  for (const listener of receiptListeners) listener();
}

export function setReceipt(key: string, receipt: Receipt | undefined) {
  if (receipt) receipts.set(key, receipt);
  else receipts.delete(key);
  emitReceipts();
}

export function updateReceipt(key: string, change: Partial<Receipt>) {
  const current = receipts.get(key);
  if (!current) return;
  receipts.set(key, { ...current, ...change });
  emitReceipts();
}

function subscribeReceipts(listener: () => void) {
  receiptListeners.add(listener);
  return () => receiptListeners.delete(listener);
}

/** The receipt of a sent enquiry for this draft key, if this tab sent one. */
export function useReceipt(key: string): Receipt | undefined {
  return useSyncExternalStore(
    subscribeReceipts,
    () => receipts.get(key),
    () => undefined,
  );
}

function newKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** The request key of this draft's next send: the same one until a send is confirmed. */
export function requestKeyFor(key: string): string {
  let value = requestKeys.get(key);
  if (!value) {
    value = newKey();
    requestKeys.set(key, value);
  }
  return value;
}

/** A send was confirmed: the next one from this draft is a new enquiry with a new key. */
export function retireRequestKey(key: string) {
  requestKeys.delete(key);
}
