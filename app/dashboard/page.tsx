import { ControlShell } from "@/components/control-shell";
import { buildDashboardSummary } from "@/lib/control-plane";

export default async function DashboardPage() {
  const summary = await buildDashboardSummary();

  return (
    <ControlShell
      activePath="/dashboard"
      description="Track project state, verification posture, and whether AI can keep going or should hand off to a real developer."
      title="Dashboard"
    >
      <div className="grid gap-5 lg:grid-cols-4">
        <MetricCard label="Files" value={String(summary.filesCount)} />
        <MetricCard label="Plan Completed" value={`${summary.completedSteps}/${summary.plan.length}`} />
        <MetricCard label="Preview" value={summary.preview.status} />
        <MetricCard label="Risk Score" value={String(summary.riskAssessment.riskScore)} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-[28px] border border-white/10 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Next Action</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">{summary.nextAction}</h2>
          <p className="mt-4 text-sm text-slate-300">
            Current recommendation: {summary.riskAssessment.consultRecommendation}
          </p>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Recent Activity</p>
          <ul className="mt-4 space-y-3 text-sm text-slate-300">
            {summary.controlState.runs.map((run) => (
              <li key={run.id}>
                <span className="text-white">{run.type}</span>: {run.summary}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </ControlShell>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-slate-950/60 p-5 shadow-2xl shadow-cyan-950/20 backdrop-blur">
      <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-white">{value}</p>
    </section>
  );
}
