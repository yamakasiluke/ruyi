# Lovable-Oriented Implementation Prompt

Build a developer-friendly AI app builder using the attached workspace as the control layer.

Use these inputs as source of truth:

- `project.spec.json`
- `execution.plan.json`
- `app_rules.md`
- `docs/architecture.md`

Execution style:

- work top-down from spec to plan to code
- do not generate from isolated sections
- create real files and keep them editable
- prefer React + TypeScript + Next.js patterns
- keep the generated system legible to developers
- verify after each milestone

Deliver a working project shell with:

- dashboard
- spec inspection page
- task plan page
- verification runs page
- reusable UI primitives
- placeholders for auth, database, and deployment integration
