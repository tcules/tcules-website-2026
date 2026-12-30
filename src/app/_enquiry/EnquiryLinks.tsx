'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { type Intent, noteCtaPress, track } from '@/lib/analytics';
import {
  PRESS_EVENT,
  type PressEventDetail,
  SHEET_EVENT,
  type SheetEventDetail,
  saveEntry,
} from '@/lib/enquiry-entry';
import { intentOfLink } from '@/lib/enquiry-intent';
import { enterPage } from '@/lib/form-store';
import { ANCHORS, anchorHref, ROUTES } from '@/lib/routes';

/*
 * What a press on an ask does (Jatin's enquiry spec, docs/research/enquiry-spec-2026-12-19.md § 1),
 * mounted once in the root layout. The ask's intent is in its link, never in its words:
 * `#enquiry` is this page's review, `/contact?intent=…` names one of the four.
 *
 *                              laptop (768 and up)          phone
 *   review, page has a form    scroll to the page's form    the sheet, holding the page's form
 *   review, no page form       the popup                    the sheet
 *   capacity, quote            the popup                    the sheet
 *   unsure (Contact's only)    Contact                      Contact
 *   an ask with no intent      Contact, as its link says    Contact
 *   the nav's and the footer's Contact item: always Contact, it names a page
 *   anything on /contact itself: the browser's, so the hero's form picks the link's intent up
 *
 * Every ask stays a real link, so a new tab, a modified click, a crawler or a page whose script never
 * ran still reaches a form with the intent picked. Every press is counted (`cta_click`, with its
 * intent), and the button is what attributes the enquiry.
 */

/** Where a link leads, if to an enquiry form: this page's own (`#enquiry`) or /contact. */
function formDestination(
  anchor: HTMLAnchorElement,
): { kind: 'inline' | 'contact'; url: URL } | null {
  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  const atForm = url.hash === anchorHref(ANCHORS.enquiry);
  if (url.pathname === window.location.pathname && atForm) return { kind: 'inline', url };
  /* Another anchor on this page that holds a form, such as /careers' `#apply`: counted as an ask.
     Only a sales form is scrolled to by hand; this one is left to the browser. */
  if (url.pathname === window.location.pathname && url.hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (target?.querySelector('form[data-form-type]')) return { kind: 'inline', url };
  }
  if (url.pathname === ROUTES.contact && (url.hash === '' || atForm))
    return { kind: 'contact', url };
  return null;
}

/**
 * Where on the page the link sits, readable in a report: an ask that names its own place
 * (`data-cta-placement`: the nav's and the footer's buttons) says so; a link in the header or the
 * footer that does not is one of their menus; in the page itself it is `hero` for the first band and
 * `band-N` for the Nth, counted down the page. The band's template code (`data-band`) is not sent: a
 * letter means nothing in a report, and `cta_id` already names the page.
 */
function placementOf(anchor: HTMLAnchorElement): string {
  const named = anchor.closest<HTMLElement>('[data-cta-placement]')?.dataset.ctaPlacement;
  if (named) return named;
  if (anchor.closest('header')) return 'nav-menu';
  if (anchor.closest('footer')) return 'footer-menu';
  const sections = Array.from(document.querySelectorAll('main section')).filter(
    (section) => !section.parentElement?.closest('main section'),
  );
  const index = sections.findIndex((section) => section.contains(anchor));
  return index === 0 || anchor.closest('[data-fold-hero]')
    ? 'hero'
    : index > 0
      ? `band-${index + 1}`
      : 'body';
}

/** This page's sales form: the one at the enquiry anchor, else the first on the page. */
function pageSalesForm(): HTMLFormElement | null {
  const selector = 'form[data-form-type="sales"]';
  return (
    document.getElementById(ANCHORS.enquiry)?.querySelector<HTMLFormElement>(selector) ??
    document.querySelector<HTMLFormElement>(`main ${selector}`)
  );
}

/**
 * Bring the form into view under the sticky header (reset.css's scroll padding) and put focus on its
 * band's heading, where a screen reader learns what the form is for, without opening a keyboard.
 */
function goToForm(form: HTMLFormElement) {
  const target = document.getElementById(ANCHORS.enquiry) ?? form;
  /* Glides or jumps by the site's one scroll setting (reset.css), reduced motion included. */
  target.scrollIntoView({ block: 'start' });
  try {
    window.history.pushState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}${anchorHref(ANCHORS.enquiry)}`,
    );
  } catch {
    /* History unavailable: the reader is at the form all the same. */
  }
  /* The band's heading takes focus, else the form itself: the next Tab still lands in a field. */
  window.requestAnimationFrame(() => {
    const heading = document.getElementById(ANCHORS.enquiry)?.querySelector<HTMLElement>('h2, h3');
    const focus = heading ?? form;
    if (!focus.hasAttribute('tabindex')) focus.setAttribute('tabindex', '-1');
    focus.focus({ preventScroll: true });
  });
}

export function EnquiryLinks() {
  /* Every navigation is a new page for the forms: drafts and once-per-page events start again
     (lib/form-store). */
  const pathname = usePathname();
  useEffect(() => {
    enterPage();
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const destination = formDestination(anchor);
      if (!destination) return;

      const page = window.location.pathname;
      const placement = placementOf(anchor);
      const ctaId = `${page}_${placement}`;
      const menu = placement === 'nav-menu' || placement === 'footer-menu';
      const intent: Intent | undefined = menu ? undefined : intentOfLink(destination.url, page);
      const phone = window.matchMedia('(max-width: 767px)').matches;
      const form = intent === 'review' && !phone ? pageSalesForm() : null;
      /* The overlay: an ask with an intent, anywhere but /contact (whose hero holds the form). "Not
         sure yet" is Contact's alone (spec § 1), so an ask that names it goes there. */
      const overlay =
        intent !== undefined && intent !== 'unsure' && !form && page !== ROUTES.contact;
      track('cta_click', {
        cta_id: ctaId,
        placement,
        destination: overlay ? (phone ? 'sheet' : 'popup') : form ? 'inline' : destination.kind,
        ...(intent ? { intent } : {}),
      });

      /* A press meant for another tab or window is the browser's to handle. */
      const plain =
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey &&
        (!anchor.target || anchor.target === '_self');
      if (!plain) return;

      if (overlay || form) {
        /* Before the framework's own link handling, so the page is not navigated. */
        event.preventDefault();
        event.stopPropagation();
        noteCtaPress(ctaId, intent);
        const detail: PressEventDetail = { ctaId, intent };
        window.dispatchEvent(new CustomEvent(PRESS_EVENT, { detail }));
        if (form) goToForm(form);
        else if (intent) {
          const open: SheetEventDetail = { intent };
          window.dispatchEvent(new CustomEvent(SHEET_EVENT, { detail: open }));
        }
        return;
      }
      if (destination.kind === 'contact') saveEntry({ from: page, ctaId });
    }
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);
  return null;
}
