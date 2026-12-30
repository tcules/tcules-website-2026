/**
 * How long a sent form is remembered across reloads (docs/TRACKER.md F.1). Pure, so it is tested on
 * its own (tests/form-sent.test.mjs); the browser side is lib/form-store.
 *
 * - **Careers** for 30 days. There is no reply promise for applications yet.
 *
 * Sales enquiries are no longer remembered in the browser (Jatin's enquiry spec, 19 Dec 2026: no
 * personal data in persistent browser storage; a sent enquiry's receipt lives in memory for the tab,
 * lib/form-store). A sales record an older version wrote, with its name and email, reads as nothing
 * and is dropped at the next write. Privacy requests are not remembered.
 */

export type SentFormType = 'careers';

export type SentRecord = {
  /** When it was sent, ms since the epoch. The "already sent" prompt names this date. */
  sentAt: number;
  /** When it stops counting as sent, ms since the epoch. */
  until: number;
};

export type SentState = Partial<Record<SentFormType, SentRecord>>;

const CAREERS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** When a form of this type sent at `sentAt` stops counting as sent. */
export function sentUntil(_type: SentFormType, sentAt: number): number {
  return sentAt + CAREERS_DAYS * DAY_MS;
}

export function sentRecord(type: SentFormType, sentAt: number): SentRecord {
  return { sentAt, until: sentUntil(type, sentAt) };
}

function isRecord(value: unknown): value is SentRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as SentRecord).sentAt === 'number' &&
    typeof (value as SentRecord).until === 'number'
  );
}

/**
 * The stored state, read defensively and with every record that has run out dropped. Anything that
 * is not what this module wrote (an older shape, a hand edit) reads as nothing sent.
 */
export function parseSent(raw: string | null, now: number): SentState {
  if (!raw) return {};
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof value !== 'object' || value === null) return {};
  const state: SentState = {};
  for (const type of ['careers'] as const) {
    const record = (value as Record<string, unknown>)[type];
    if (isRecord(record) && record.until > now && record.sentAt <= now)
      state[type] = { sentAt: record.sentAt, until: record.until };
  }
  return state;
}
