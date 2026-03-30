import { ControlShell } from "@/components/control-shell";
import { RescueEditor } from "@/components/rescue-editor";
import { buildDashboardSummary } from "@/lib/control-plane";

export default async function RescuePage() {
  const summary = await buildDashboardSummary();

  return (
    <ControlShell
      activePath="/rescue"
      description="Review production-readiness, rescue context, and the latest human handoff status in one place."
      title="Rescue"
    >
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <section className="rounded-[28px] border border-white/10 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Recommendation</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            {summary.riskAssessment.consultRecommendation}
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-300">
            {summary.riskAssessment.riskReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          {summary.lastConsultRequest ? (
            <div className="mt-5 rounded-2xl border border-white/10 bg-slate-900/70 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Latest Request</p>
              <p className="mt-3 text-sm text-white">{summary.lastConsultRequest.id}</p>
              <p className="mt-2 text-sm text-slate-300">
                {summary.lastConsultRequest.devRecommendation.severity} severity,{" "}
                {summary.lastConsultRequest.devRecommendation.estimatedFixScope} scope.
              </p>
            </div>
          ) : null}
        </section>

        <RescueEditor
          initialNotes={summary.controlState.rescue.notes}
          lastConsultRequestId={summary.controlState.rescue.lastConsultRequestId}
        />
      </div>
    </ControlShell>
  );
}
