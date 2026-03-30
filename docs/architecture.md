# Architecture

## Core Model

The system is built as an orchestration loop around real code generation:

```txt
User Prompt
  -> Spec Agent
  -> Structured Spec
  -> Planner Agent
  -> Task List
  -> Code Agent
  -> File Edits
  -> Verifier
  -> Repair Agent
  -> Preview / Deploy
```

## Components

### Spec Agent

Responsibilities:

- convert user intent into a normalized machine-readable project spec
- identify entities, pages, roles, integrations, and theme constraints
- preserve stable control state between generations

Output:

- `project.spec.json`

### Planner Agent

Responsibilities:

- break the spec into sequential implementation tasks
- enforce template-first generation
- sequence verification and repair work

Output:

- `execution.plan.json`

### Code Agent

Responsibilities:

- generate and patch real files
- reuse templates and existing components
- avoid broad rewrites

Primary targets:

- `app/`
- `components/`
- `lib/`
- `prisma/`

### Verifier

Responsibilities:

- install dependencies
- build the project
- run lint and tests
- capture structured logs

### Repair Agent

Responsibilities:

- read failure output
- determine the minimal corrective patch
- retry with bounded attempts

## Design Principles

### Templates over raw generation

Use stable templates for:

- CRUD views
- dashboards
- layouts
- auth wrappers
- data tables

### Minimal diffs

Only patch the exact lines required to satisfy a task or repair a failure.

### Versioned state

Keep spec, rules, plans, and code in one project so every output can be traced to a known control state.

### Verification after each milestone

Do not defer verification to the end of the generation pipeline.
