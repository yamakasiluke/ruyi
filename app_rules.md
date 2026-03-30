# App Rules

- Use Next.js App Router for all generated web apps.
- Use TypeScript everywhere.
- Use Tailwind CSS for styling.
- Prefer server components unless client behavior is required.
- Use Prisma for database access and schema management.
- Prefer Supabase for auth, storage, and managed Postgres.
- Reuse existing components before creating new ones.
- Make minimal diffs and avoid rewriting unrelated files.
- Generate predictable folder structures and file names.
- Keep business logic in `lib/`, UI in `components/`, routes in `app/`.
- Verify after each major generation step with install, build, lint, and tests.
- On failure, patch the smallest possible surface area and retry up to 3 times.
- Do not add new dependencies unless required by the spec or task plan.
- Treat `project.spec.json` as the control state for the generated app.
