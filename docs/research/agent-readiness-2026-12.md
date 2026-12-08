# Agent readiness: what it means, what Ora says, where tcules.com stands

**Status:** research, not a ruling. Written 7 Dec 2026 for tracker item C.3 (from the 3 Dec call,
`call-2026-12-03-hero-marquee-aeo.md`). Owner: Devagya. Nothing here is a decision until it goes through `/decide`.

**How it was gathered:** web research on the topic; Ora's public score page, docs, pricing and blog; Jatin's
Ora workspace (app.ora.ai), read only, with no setting changed and nothing connected or switched on; and a
direct audit of the live site (www.tcules.com) with plain HTTP requests as different agent user agents.
Measurements are from 7 Dec 2026.

---

## 1 · What "agent ready" means

A site now has two kinds of visitor: a person, and an AI agent acting for a person. Agent ready means an agent
can do four things without a browser or a person helping:

1. **Find** the site (search, robots.txt, sitemap, discovery files).
2. **Get in** (not blocked by bot defences or consent walls).
3. **Understand** what the business does, correctly and cheaply (text in the server HTML, structured data,
   llms.txt, a Markdown version).
4. **Act**: enquire, book or buy (forms that work without JavaScript, tools an agent can call).

The first three are mostly clean, open content. The fourth is new, and its standards are early.

### Key terms

| Term | Meaning |
|---|---|
| AX (agent experience) | UX for agents. Ora's framing: "AX is the new AEO". |
| AEO / GEO | Getting cited in AI answers. About being found, not about what an agent does once it arrives. |
| AI user agents in robots.txt | Training and search crawlers (GPTBot, ClaudeBot, PerplexityBot) are separate from agents acting for a user (ChatGPT-User, Claude-User, Perplexity-User). |
| llms.txt | A plain-text map at the site root: what the site is and where an agent should start. |
| Markdown negotiation | The agent sends `Accept: text/markdown` and gets a clean text version of the page. Cloudflare offers it as a per-zone setting, "Markdown for Agents" (launched Feb 2026; responses carry `Vary: accept` and an `x-markdown-tokens` estimate). |
| Content without JavaScript, text-to-markup ratio, token budget | How much real text an agent gets for what it downloads. |
| JSON-LD / schema.org | Structured facts about the business: Organization, Service, FAQPage, Offer. |
| MCP | A standard way to give agents tools to call. |
| WebMCP | MCP tools registered from inside a web page (`navigator.modelContext`). Chrome only, in an origin trial; no public signal from Firefox or Safari. Early. |
| NLWeb | An `/ask` endpoint that answers natural-language questions with schema.org-shaped results. |
| A2A agent card, ARD / ai-catalog.json | Manifests that let agents discover a site's tools or agents. Emerging; the ARD and ai-catalog sources disagree on file names. |
| x402, ACP, UCP, MPP | Agent payment and checkout protocols. Not relevant to a services studio. |
| Web Bot Auth | Signatures that let an agent prove which agent it is. |

---

## 2 · Ora: what it is and what it says about tcules.com

### The company

- Came out of stealth on 2 Dec 2026 with $75M (seed led by Sequoia and Index, Series A led by Bessemer),
  reported $435M post-money. Founders: Assaf Elovic (CEO; built GPT Researcher, co-founded Tavily) and
  Liad Yosef (co-created MCP Apps, previously agentic commerce at Shopify, on the MCP steering committee).
- **Ranker:** a free public score per domain (`ora.ai/score/<domain>`), also via `npx ax audit`.
- **Journey:** real agents run real tasks on the site, recorded.
- **Front:** an agent version of the site built from its own pages, a hosted MCP server with tools, and
  analytics on agent visits. Plans: Free (5 pages, 20 agent answers a month), Starter $99 (25 pages),
  Growth $499 (250 pages), Enterprise custom. At a plan's limit, agents get the normal site until the month resets.
- Ora co-wrote the AgentReady standard that the Ranker scores against. It is not a neutral judge.

### The score: 46/100, grade D (scan of 6 Dec 2026)

Layer scores: Discovery 17/20, Access 23/30, Usability 2/40, Payments N/A. Weights are Discovery 20,
Access 30, Usability 40, Pay 10.

| Goal | Score | What it found |
|---|---|---|
| Discover and trust | 86 | robots.txt, sitemap (306 entries) and brand search pass. No ARD / ai-catalog file. |
| Welcome agents | 100 | Not blocked; ChatGPT-User, OAI-SearchBot, Claude-User, PerplexityBot all reach the site. 404s are real 404s but have no Markdown body. |
| Understand who you are | 81 | llms.txt present and well formed, JSON-LD rich, trust pages present. Homepage text-to-markup ratio 3.6% against a 5% target; no agent "when to use" guidance; Organization lacks `contactPoint`; `sameAs` links only to LinkedIn; no A2A card. |
| Transact | 0 | "No pricing page or pricing data found" (checks `/pricing` and schema.org `Offer`). |
| Operate the site | 10 | No WebMCP (0 of 8, most of the Usability loss). Accessibility checks all pass: landmarks, one H1, 99% native controls, 100% named controls, labelled forms. |

**Ora's own Journey run (3 Dec)** asked an agent "What does tcules.com do and who is it for?". It succeeded
in 3 page fetches (home, /why-tcules, /how-we-work), answered 100% from our pages and quoted the pricing
($500 pilot, $2,500 a month). Gaps it noted: currency not stated, some services without prices.

### Jatin's workspace (app.ora.ai), as seen on 7 Dec

- A Front is already built at `tcules-com.ora.ax` (with `/mcp` and `/llms.txt`), scored 93. **It is not
  connected to tcules.com.**
- The agent page it serves is a fairly mechanical Markdown copy of our page; the client logos drop out.
- Two tools are prepared, `book_appointment` and `contact_sales`; the hosted MCP server is **off**.
- Traffic: 3 page requests and one intent ("book a free product review"), which looks like Ora's own test.
- Connecting offers two routes: point the domain at **Ora's managed CDN**, or **install a worker or
  middleware in our own stack**. These are the two options discussed on the 3 Dec call.

---

## 3 · Our own audit of tcules.com

### What is strong

- **Access is fully open.** robots.txt names every major AI agent and allows all but Bytespider and
  Amazonbot. Every user agent tried returned 200 with the full page: a browser, GPTBot, ClaudeBot,
  Claude-User, ChatGPT-User, PerplexityBot, python-requests and curl.
- **Content is in the server HTML.** About 9,000 to 13,000 characters of visible text per page without
  JavaScript, one H1, a clean heading order.
- **Structured data on every page type:** Organization, WebSite, WebPage, BreadcrumbList on all pages;
  Service on service pages; Article on case studies; FAQPage where there are FAQs; CollectionPage and
  ContactPage on listings and contact.
- **Forms work for agents.** The enquiry form is a native `<form action="/api/enquiry" method="post">` with
  labelled fields; the endpoint reads plain form data, so an agent can submit it without a browser.
- llms.txt (85 lines, services, audits, case studies, contact) and a 306-URL sitemap with `lastmod`.

### What is weak

- **Weight.** The homepage is about 770 KB of HTML for about 13,000 characters of text (1.7%); roughly
  420 KB of that is the Next.js data payload. Service page 646 KB (2.0%), a case study 330 KB (3.4%),
  /insights 437 KB (2.2%), /contact 268 KB (2.0%).
- **No Markdown version.** `Accept: text/markdown` returns HTML.
- **llms.txt is not in the repo.** It is answered by Cloudflare (no Railway headers), so it was set up
  outside git, probably in the Cloudflare account. The repo cannot keep it current. To confirm with Jatin.
- **No `Offer` markup** for the prices on /how-we-work; no `contactPoint`; few `sameAs` profiles.
- No WebMCP, A2A card or ARD file. These are emerging and score heavily in Ora's model only.

---

## 4 · Ora compared with our research

**Agree:** access is open; robots.txt, sitemap and llms.txt are good; JSON-LD is rich but lacks
`contactPoint` and `sameAs` breadth; page structure and forms are clean; pages are heavy for the text
they carry; WebMCP, Markdown, A2A and ARD are missing; an agent can understand Tcules from the site.

**Disagree:**

1. **"Thin content without JavaScript."** Ora's own detailed check says all 5 sampled inner pages have
   text without JavaScript, and we measured 9,000 to 13,000 characters per page. The issue is bloat around
   the text, not thin text.
2. **"No pricing found."** The prices are in plain text on /how-we-work and Ora's own Journey agent
   quoted them. What is missing is a `/pricing` URL and `Offer` markup.
3. **Usability 2/40.** Mostly WebMCP, which only Chrome runs, in a trial. The one task Ora ran succeeded,
   and our form accepts a plain post.
4. **The grade.** 40% of the score rests on Usability, which leans on standards Ora helped write. The score
   history moved between roughly 25 and 60 between 3 and 6 Dec with no change on our side.
5. **Front as the fix (46 to 93).** What Front serves is largely a Markdown conversion, which Cloudflare
   can do on the CDN we already use.
6. **Ora's headline numbers** (45 times fewer tokens, 170% more completions, share of sites agent ready)
   come from Ora's own research measured with Ora's own ranker; its site counts differ across its own pages
   (163,929, about 151,000, 240,652). Not independently verified.

---

## 5 · Answers to the C.3 questions

- **One-off job or ongoing tool?** Mostly a one-off job. The content, access and structured data are
  already in place. The ongoing parts of Ora are agent-visit analytics and hosted tools.
- **CDN or own middleware?** For the Markdown version, neither of Ora's routes is needed: Cloudflare's
  Markdown for Agents is a switch on the zone we already use (Jatin owns Cloudflare; check our plan
  includes it). If Front is ever connected, the worker in our own stack is the safer route, since the
  managed CDN puts a third party in front of all traffic.
- **How readable is the site to an agent today?** Readable. An agent can find, enter, understand and
  enquire. The gaps are weight, a Markdown version and a few structured-data fields.

### Recommended one-off work (proposal)

1. Turn on Cloudflare Markdown for Agents (Jatin's account).
2. Add `Offer` markup for the pilot and dedicated-team prices on /how-we-work, with the currency stated.
3. Add `contactPoint` and more `sameAs` profiles (Clutch, LinkedIn, others) to the Organization schema.
4. Move llms.txt into the repo, add a short "when to use Tcules" section for agents.
5. Optional: a Markdown body on the 404.
6. Keep using Ora's free Ranker as an outside check after the changes.

### For a call with Ora

Questions worth asking: what Front gives beyond Cloudflare's Markdown for Agents; where an enquiry sent
through `contact_sales` or `book_appointment` ends up (our endpoint, CRM and tracking, or Ora's inbox), and
what exactly runs in our stack on the worker route; why the Ranker says "no pricing" and "thin content"
when Ora's own Journey agent found both; how much of the 40% Usability weight rests on WebMCP; what the free
plan's 5 pages and 20 answers mean for a 306-page site.

---

## Sources

- Ora score for tcules.com: https://ora.ai/score/tcules.com
- Ora Journey run: https://journey.ora.ai/90a8a932-f2bd-4a44-9048-9cf56672f229
- Ora methodology: https://ora.ai/methodology · pricing: https://ora.ai/pricing · Front: https://ora.ai/front
- Ora founders' letter: https://ora.ai/blog/we-raised-75m · AX study: https://ora.ai/blog/ax-is-the-new-aeo
- TechCrunch on the raise: https://techcrunch.com/2026/12/02/sequoia-index-and-bessemer-back-oras-75m-bet-to-make-the-web-ready-for-ai-agents/
- AgentReady: https://agentready.org/
- Cloudflare Markdown for Agents: https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents
- Chromium WebMCP intent to experiment: https://groups.google.com/a/chromium.org/g/blink-dev/c/gmYffo5WOE8
- Practitioner checklists: https://suganthan.com/blog/how-to-make-website-agent-ready/ ·
  https://www.openhermit.com/blog/website-agent-readiness-audit-2026
