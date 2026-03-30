import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen px-6 py-16 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-8 rounded-[32px] border border-white/10 bg-slate-950/55 p-8 shadow-2xl shadow-cyan-950/20 backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-400">
                AI App Builder Starter
              </p>
              <h1 className="mt-6 max-w-4xl text-5xl font-semibold tracking-tight text-white md:text-6xl">
                Faster app generation with realistic production rescue.
              </h1>
              <p className="mt-6 max-w-2xl text-lg text-slate-300">
                Generate apps quickly, verify them rigorously, and escalate risky projects
                to vetted developers before fake confidence turns into production mistakes.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                className="rounded-full bg-cyan-400 px-5 py-3 text-sm font-medium text-slate-950 transition hover:bg-cyan-300"
                href="/editor"
              >
                Open Editor
              </Link>
              <Link
                className="rounded-full border border-white/15 px-5 py-3 text-sm text-slate-100 transition hover:border-white/30"
                href="/"
              >
                Overview
              </Link>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
              <h2 className="text-xl font-medium text-white">Control State</h2>
              <p className="mt-3 text-slate-300">
                Use <code>project.spec.json</code> and <code>execution.plan.json</code> as
                the stable source of truth for generation.
              </p>
            </section>
            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
              <h2 className="text-xl font-medium text-white">Execution Loop</h2>
              <p className="mt-3 text-slate-300">
                Generate code, verify the result, and repair failures with minimal
                patches rather than broad rewrites.
              </p>
            </section>
            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
              <h2 className="text-xl font-medium text-white">Developer Rescue</h2>
              <p className="mt-3 text-slate-300">
                When build risk or launch intent crosses the line, package the repo for a
                real developer review and implementation plan.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
