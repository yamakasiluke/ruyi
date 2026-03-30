# AI App Builder Starter

This workspace is a top-down starter for building a Lovable/Base44-style AI app builder
with production rescue.

It is organized around:

- a structured project spec
- an app rules file
- an execution plan
- prompt packs for orchestration agents
- a minimal codebase skeleton for a Next.js-based generated app

## Workspace Layout

```txt
app/
components/
docs/
lib/
prisma/
prompts/
project.spec.json
app_rules.md
execution.plan.json
```

## What This Implements

This starter does not pretend the system is `prompt -> JSON -> renderer`.

It assumes the real architecture is:

1. `Spec Agent` converts user intent into a structured project spec.
2. `Planner Agent` turns the spec into an ordered task list.
3. `Code Agent` edits real files using templates and minimal diffs.
4. `Verifier` runs install/build/lint/test.
5. `Repair Agent` reads failures, patches the code, and retries.

## Positioning Shift

This product is no longer only about generating software quickly. It is about making
AI-generated projects realistic enough to ship by combining:

- structured generation
- verification and repair loops
- risk scoring
- escalation to vetted human developers when the project crosses into production risk

The intended promise is: faster app generation with realistic production rescue.

## Recommended Stack

- Frontend: Next.js App Router
- UI: Tailwind CSS
- Backend/Auth/Storage: Supabase
- ORM: Prisma
- Testing: Playwright
- Deployment: Vercel
- Background jobs: Inngest or BullMQ

## Build Order

1. Finalize `project.spec.json`
2. Lock constraints in `app_rules.md`
3. Expand `execution.plan.json`
4. Use prompts from `prompts/`
5. Generate and patch files under `app/`, `components/`, `lib/`, and `prisma/`
6. Run verification and repair loops

## Notes

- Favor templates over freeform code generation.
- Favor small patches over full-file rewrites.
- Keep all generated behavior traceable back to the project spec.
