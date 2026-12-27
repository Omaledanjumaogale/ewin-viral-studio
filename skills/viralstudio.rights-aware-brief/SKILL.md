---
name: viralstudio.rights-aware-brief
description: Plan a short-form clip with purpose, audience, hook, consent checks, source rights and platform cut-downs. Use when a viralstudio member or agent asks for "prepare a rights-aware content brief".
version: 1.0.0
owner: Omale Danjuma Ogale
updated: 2026-12-27
triggers: ["viralstudio", "prepare a rights-aware content brief", "rights aware brief"]
tools: [read_template, write_draft]
platform: viralstudio
---

# Prepare a rights-aware content brief

Plan a short-form clip with purpose, audience, hook, consent checks, source rights and platform cut-downs. This pack is guidance only: it drafts and checks content for human review inside the viralstudio repository. It never executes scripts, calls external services or moves money.

## When to use
- A member or agent needs this platform outcome: plan a short-form clip with purpose, audience, hook, consent checks, source rights and platform cut-downs.
- The request matches the triggers for `viralstudio.rights-aware-brief` and the needed inputs are available.
- The member asks for "prepare a rights-aware content brief" or the request names the `viralstudio.rights-aware-brief` capability.

## When not to use
- The request needs a regulated decision, emergency response or binding professional advice — escalate to a qualified human.
- Required inputs, source evidence or consent are missing — ask for them before drafting.
- Another platform owns the task — route it to that platform skill instead of stretching this one.

## Reuse first
- Start from `templates/rights-aware-brief.template.md`; do not invent a new template when the bundled one fits.
- Keep the reusable checklist in `references/checklist.md` and the worked example in `examples/example.md` as the reference pattern.
- Reuse the evidence the owner already supplied instead of searching for new private data.

## Steps
1. Confirm the request matches `viralstudio.rights-aware-brief`. Collect the objective, audience, constraints, deadline and the evidence the owner supplied. Stop and list gaps if a required input is missing.
2. Open `templates/rights-aware-brief.template.md` and fill every section in order. Mark unknown facts as `[needs confirmation]` instead of guessing.
3. Draft the deliverable for the viralstudio context. Keep source evidence separate from recommendations and label assumptions clearly.
4. Run the self-check below against the draft. Fix failing items, remove invented facts and record open questions in the handover note.
5. Deliver the draft with the open questions and the next owner decision. Do not send, publish, pay or change live records from this skill.

## Templates and scripts
- Template: `templates/rights-aware-brief.template.md` — the required structure for the deliverable.
- Reference: `references/checklist.md` — review checklist for the owner.
- Example: `examples/example.md` — one finished worked example.
- Scripts: none. This pack must not execute code; any future script needs a separate security review and permission declaration.

## Example
A founder clip becomes a brief with three cut-downs, asset rights statuses and a consent checklist.

Open questions in the example are kept visible so the reviewer can see what still needs confirmation.

## Self-check before you show anything
- [ ] Every factual claim is supplied by the owner or clearly marked as an assumption or open question.
- [ ] The output follows the template sections and is short enough for a human to review in one pass.
- [ ] Specific check: every third-party asset has a rights status or is excluded.
- [ ] Specific check: consent is recorded for any identifiable person.
- [ ] No secret, credential or unapproved personal data appears in the output.
- [ ] Nothing was sent, published, executed or paid automatically.

## Definition of done
- [ ] The template is fully completed with no unexplained blank sections.
- [ ] Every self-check item passes and open questions are listed for the owner.
- [ ] The draft is ready for human review and no live action was taken.
