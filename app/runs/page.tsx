import { ControlShell } from "@/components/control-shell";
import { readControlState } from "@/lib/control-plane";

export default async function RunsPage() {
  const controlState = await readControlState();

  return (
    <ControlShell
      activePath="/runs"
      description="Inspect recent verification, preview, and risk events in a simple file-backed activity stream."
      title="Runs"
    >
      <div className="space-y-4">
        {controlState.runs.map((run) => (
          <section
            key={run.id}
            className="rounded-[28px] border border-white/10 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur"
          >
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">{run.type}</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">{run.status}</h2>
            <p className="mt-3 text-sm text-slate-300">{run.summary}</p>
            <p className="mt-4 text-xs text-slate-500">{run.timestamp}</p>
          </section>
        ))}
      </div>
    </ControlShell>
  );
}
