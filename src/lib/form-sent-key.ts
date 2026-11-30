/*
 * The sent store's key, and the head script that reads it before the page paints (F.4). Its own
 * module, with no React in it, so the root layout (a server component) can import the script.
 * lib/form-store owns everything else about the store.
 */

export const SENT_KEY = 'tcules:forms:sent';

/**
 * Run in the page's head before it paints (the root layout): if this browser remembers a sales
 * enquiry that still counts, mark the document so the sales form waits invisibly, at its full
 * height, for the already-sent card that replaces it, rather than flashing empty first (F.4). The
 * form clears the mark once it knows. Read-only and best effort, like every storage read; when the
 * cookie banner arrives this reads through the same consent answer as lib/storage.
 */
export const SENT_EARLY_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  SENT_KEY,
)})||'{}').sales,n=Date.now();if(s&&s.until>n&&s.sentAt<=n)document.documentElement.setAttribute('data-sales-sent','')}catch(e){}})()`;
