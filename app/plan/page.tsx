import { ControlShell } from "@/components/control-shell";
import { PlanEditor } from "@/components/plan-editor";
import { readExecutionPlan } from "@/lib/control-plane";

export default async function PlanPage() {
  const plan = await readExecutionPlan();

  return (
    <ControlShell
      activePath="/plan"
      description="Review and lightly update the current execution plan so operators can track progress without pretending orchestration is fully automated."
      title="Plan"
    >
      <PlanEditor initialPlan={plan} />
    </ControlShell>
  );
}
