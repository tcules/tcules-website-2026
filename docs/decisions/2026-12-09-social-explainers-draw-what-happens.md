---
title: "An explainer draws what happens, as a flow of the people, systems and actions involved, in one parts set, in any format"
date: 2026-12-09
status: active
area: [imagery, content]
source: "Devagya, 9 Dec 2026, review of the article explainer frames (Design canvas \"Article explainer frames\", rounds 1 to 6), Claude Code session on the social system"
supersedes: [2026-12-08-social-explainer-frames]
dbf: ["ch10 §B"]
dbf_status: pending
enforced_by: review
---

An explainer, in a post, a carousel frame or an article, shows what happens rather than restating the
paragraph as text in boxes: "think of this as a visual design problem". It abstracts the information
without removing it: fewer elements, never at the cost of a clear message.

- **Flows, not tables.** People and systems are circles with a short name; an action is an arrow,
  its command a tag above it; a refusal is a stop bar; a lock or a trash mark sits on what it affects.
  Steps that must be compared line up in columns across rows.
- **Each element looks like what it is** (decisions/2026-12-09-elements-look-like-what-they-are): the
  site's chat bubble, Switch and Tag; agent rules as a mono box; an email as a plain email box.
- **Moments apart are drawn apart.** When one thing happens and the next comes later elsewhere in the
  flow, a dashed line with 8px above and below separates them, with no word on it (Devagya's own edit,
  round 4).
- **One language per kind of graphic.** Explainers never borrow the illustration's colours or objects,
  and use no outlined blue boxes.
- **Reference:** round 6, built as parts in tcules-social (src/lib/explainer/, docs/explainers/).

**Why.** "The rectangles are tall for no good reason"; "think of this as a visual design problem";
"the first set shows as a single flow whereas in reality the user to agent chat is different"; "perhaps
we can show it as a flow"; "it is 3 different actions with 3 different outcomes and tradeoffs".

**The mistake it prevents.** Round 1: tables, tiles and text panels from the carousel's inner frames,
which restated the paragraph; round 2's single flow that put a chat and a later delete in one line.

**How to apply.** Start every explainer from the parts in tcules-social; name the actors, the action and
the outcome in words first, then draw only those.
