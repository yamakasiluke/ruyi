import { ControlShell } from "@/components/control-shell";
import { SpecEditorForm } from "@/components/spec-editor-form";
import { readProjectSpec } from "@/lib/control-plane";

export default async function SpecPage() {
  const spec = await readProjectSpec();
  const humanRescue = (spec.humanRescue ?? {}) as {
    enabled?: boolean;
    triggerMode?: string;
  };

  return (
    <ControlShell
      activePath="/spec"
      description="Edit the structured project spec in focused fields without dropping into raw JSON-first workflows."
      title="Spec"
    >
      <SpecEditorForm
        initialDescription={String(spec.description ?? "")}
        initialName={String(spec.name ?? "")}
        rescueEnabled={Boolean(humanRescue.enabled)}
        triggerMode={String(humanRescue.triggerMode ?? "risk-based")}
      />
    </ControlShell>
  );
}
