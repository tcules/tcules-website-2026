---
title: "The shared system is read-only outside Devagya; a designer is never blocked, and every new idea reaches Devagya as a proposal"
date: 2026-12-10
status: active
area: [process]
source: "Devagya, 10 Dec 2026, Claude Code session designing the social system for more people (whiteboard \"Social system: roles, approvals and how the system stays clean\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: scripts/guard.mjs, scripts/check-drawings.mjs, src/lib/illustration/kit.mjs, .github/workflows/who-changed-what.yml
---

The system (the drawing kit, the explainer parts, templates, components, styles, rulings, CLAUDE.md, the
skills and the scripts) changes only when Devagya changes it. A designer may draw anything in their own
version: what the kit lacks goes in the version's `local.mjs` through `kit.local()`, and is logged as a
proposal. An attempt to edit the system is refused and saved as a request, with the attempted change.

**Why.** Devagya: "we don't want to limit the designer's ability to create something but it should live
within the visual system. ... changing the visual language itself shouldn't be allowed", and "a protected
file change shouldn't be allowed at all". The open question was "how the system gets maintained without
getting polluted".

**The mistake it prevents.** A session "fixing" the kit to make one picture work, which changes every
later drawing for everyone; or an idea that worked once spreading from post to post without anyone deciding.

**How to apply.** `kit.local('<name>', draw)` draws the new part; the kit's own check skips it, and
`npm run drawings:check` fails any local part without a proposal naming it. A version may start from
another person's version (recorded as `based_on` in its version.json, its parts pointing at the original
proposals), never from another post.
