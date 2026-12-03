---
title: A texture field fades to nothing inside its band; the Contact hero's sits behind the form
date: 2026-12-02
status: active
area: [components, layout]
source: "Devagya, Contact hero canvas (31w85m875qS5RnUS84VX1W), 1 and 2 Dec 2026 (\"B and C are outright bad. I think there's potential in A but the hard edge on the texture makes me cringe\"; \"the texture should still start from the right edge but shouldn't have a hard edge at the bottom of the section\"; \"I think A2 is good so far\"; \"we'll build A2\"; \"don't draw it at double strength\")"
supersedes: []
dbf: []
dbf_status: none
enforced_by: review
---

A texture field never meets a band's edge mid-fade. It may run off the band's end edge at full strength,
but it fades to nothing before the band's top and bottom, so no edge cuts it in a straight line. The
Contact hero (`PageHero texture="panel"`) draws the pixel grid at the spec's own strength through one
feathered ellipse behind the form. It runs off the end edge, fades toward the copy and before the band's
top and bottom, and the form's box stops it at its own edge.

A blue island holding the form, and a blue Contact hero, were tried and rejected.

**Why.** A band edge that cuts a feathered field leaves a hard line where nothing was drawn, which reads
as a mistake.

**The mistake it prevents.** A field whose blurred shape runs past the band's foot; the grid drawn at
double strength; a blue ground for Contact's hero.

**How to apply.** `Texture fade` for a field that must end inside a band however it reflows. The grid's
strength stays the spec's. The outline form box takes its band's ground (`--enq-outline-ground`) so a
field behind it stops at its edge. 2026-10-09-hero-textures-retired still holds: a hero with media
carries no texture.
