# Call, 3 Dec 2026: hero line, logo marquee, agent-readiness, form tracking

**Status:** context, not a ruling. A short in-person call (about 7 minutes) that Devagya recorded in Granola
("Design is becoming code: hero text and marquee refinement",
https://notes.granola.ai/t/61e118f5-f429-448e-88b5-a15bc884a10a-009c2hma). Nothing here is a ruling until it
goes through `/decide` (`decisions/2026-10-22-rulings-valid-once-devagya-logs-them`).

**About the transcript:** auto-transcribed, Hindi and English, one microphone, so no line is labelled with a
speaker. Devagya is the only named participant. The other person is not named in the recording; from the
topics (the hero copy, the Tag Manager container) it is most likely Jatin. **To confirm.** Where a line was
unclear, this note says so rather than guessing.

## 1 · Hero: "Design is becoming code"

- The idea on screen took a code angle. The suggestion was to apply it to design only: **design is becoming
  code**. The thought behind it: the line between design and software has blurred enough that design can
  happen directly in software, or in code.
- The home hero's title today is "Design for what software is becoming" (`docs/page-build/cms-templates/one-off.json`).
  "Design is becoming code" was discussed as the idea to play with, not as replacement copy.
- No strong opinion was voiced on the line itself. The open question was how it fits the current designs.
- **Next:** explore how the hero's text section can be designed around this idea, including ways to visualise
  the title line itself. Which hero is meant (home only, or more) is not said in the recording; the home hero
  is the one whose line matches. **To confirm.**

## 2 · Client-logo marquee: remove the eyebrow

- The context line above the client-logo ticker read as clutter. Both agreed to remove it.
- Where it lives: the ticker's `context` (in the hero, `recognition.title`, set in the CMS), rendered by
  `LogoGrid` with `arrangement="ticker"` (decisions/2026-11-23-client-logos-are-the-ticker). The ticker runs on
  Home, the service pages, the services hub, Why Tcules and the case-studies listing.
- **To decide before building:** this one instance (the home hero), or every ticker. If every ticker, it is a
  `LogoGrid` change and a `/decide` entry, and the context line stays as the band's accessible heading.

## 3 · Agent-readiness (AEO) tool: research

- A tool that recently came out of stealth (investors named in the call, partly unclear in the transcript) lets
  AI agents read a site and answer from it as it is. Its claim: within about two years, AEO as practised today
  is replaced by agents reading sites directly, so a site has two users, a person and an agent.
- Two ways to connect it: point the domain's CDN at their service (felt to be a bad idea), or install a worker
  or middleware in our own infrastructure.
- The question to answer: does this need a tool with continuous improvement, or is it a one-time job? If
  one-time, it may be doable without the tool. Wider question: how agent-ready is the site, i.e. can an AI
  read it as structured text rather than having to see buttons.
- **Not urgent**; somewhere in the next month. **Aim: a perspective within a week (by 10 Dec 2026).**
- A request was made for access to the tool's dashboard with our site's data, to explore it. Who asked whom is
  not clear from the transcript. **To confirm.**

## 4 · Contact form and Tag Manager

- The contact form designs are ready; they need the technical decisions, then implementation.
- Staging now tracks richer form events (form opened, filled, errors). Help is needed to set them up in the
  Tag Manager container for production. That work is already written up as F.17 in `docs/TRACKER.md`, with the
  steps in `docs/guides/tag-manager-forms-setup.md`.
