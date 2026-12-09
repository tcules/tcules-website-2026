---
title: "Yash's social research and content live in tcules-social, and a decision counts only once it is logged there"
date: 2026-12-08
status: active
area: [process]
source: "Devagya, 8 Dec 2026, Claude Code session reviewing the social system drift, on Yash's feedback (Slack, 8 Dec) and the article \"The user who can't be blamed\""
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

Yash does social research and content generation in `tcules-social`, so the decisions are logged in this
team's context system rather than Yash's own. The folder takes what is relevant from
`tcules-project-starter` (decision log, research and work folders, Claude's memory in git, working rules,
team identity), on one branch, and nothing that would "pollute the output". Content and channel decisions
are logged in `tcules-social`; visual rulings stay in this log and are copied there. Decisions made in other
agents count only once logged in `tcules-social`. No client names or details appear in posts or research.

**Why.** The owner: "because Yash uses multiple agents, the context gets diluted."

**The mistake it prevents.** `Design-Language.md` and the D-numbered visual decisions in Yash's vault, which
contradicted this log's rulings without anyone seeing it.

**How to apply.** At Yash's next session, Claude prompts Yash to bring in the relevant decisions from the
vault, only the social and LinkedIn ones, since the vault mixes other work. Supplements
`2026-11-24-social-posts-live-outside-the-website-repo`.
