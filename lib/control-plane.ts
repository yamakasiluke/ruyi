import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { assessProjectRisk, getConsultRequest } from "@/lib/consult";
import { listWorkspaceFiles, readWorkspaceFile, writeWorkspaceFile } from "@/lib/ide";
import { getPreviewState } from "@/lib/preview";

const SPEC_PATH = path.join(process.cwd(), "project.spec.json");
const PLAN_PATH = path.join(process.cwd(), "execution.plan.json");
const CONTROL_STATE_PATH = path.join(process.cwd(), "control_state.json");

type PlanItem = {
  type: string;
  title: string;
  status: "pending" | "in_progress" | "completed";
  notes?: string;
};

type ControlState = {
  runs: Array<{
    id: string;
    type: string;
    status: string;
    summary: string;
    timestamp: string;
  }>;
  rescue: {
    notes: string;
    lastConsultRequestId: string | null;
    updatedAt: string;
  };
};

export async function readProjectSpec() {
  const raw = await readFile(SPEC_PATH, "utf8");
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function writeProjectSpec(nextSpec: Record<string, unknown>) {
  await atomicWriteJson(SPEC_PATH, nextSpec);
}

export async function readExecutionPlan() {
  const raw = await readFile(PLAN_PATH, "utf8");
  return JSON.parse(raw) as PlanItem[];
}

export async function writeExecutionPlan(nextPlan: PlanItem[]) {
  await atomicWriteJson(PLAN_PATH, nextPlan);
}

export async function readControlState() {
  const raw = await readFile(CONTROL_STATE_PATH, "utf8");
  return JSON.parse(raw) as ControlState;
}

export async function writeControlState(nextState: ControlState) {
  await atomicWriteJson(CONTROL_STATE_PATH, nextState);
}

export async function buildDashboardSummary() {
  const [spec, plan, preview, files, controlState] = await Promise.all([
    readProjectSpec(),
    readExecutionPlan(),
    getPreviewState(),
    listWorkspaceFiles(),
    readControlState(),
  ]);

  const hasAuth = files.some((file) => file.path.includes("auth"));
  const hasBilling = files.some(
    (file) => file.path.includes("billing") || file.path.includes("payment"),
  );
  const hasExternalIntegrations = files.some(
    (file) =>
      file.path.includes("supabase") ||
      file.path.includes("stripe") ||
      file.path.includes("integration"),
  );
  const hasMigrations = files.some(
    (file) => file.path.includes("prisma") || file.path.includes("migration"),
  );

  const completedSteps = plan.filter((item) => item.status === "completed").length;
  const inProgressSteps = plan.filter((item) => item.status === "in_progress").length;
  const riskAssessment = assessProjectRisk({
    projectIntent: "production",
    buildStatus: preview.status === "error" ? "failing" : "passing",
    repairAttempts: controlState.runs.filter((run) => run.type === "repair").length,
    hasAuth,
    hasBilling,
    hasExternalIntegrations,
    hasMigrations,
    previewStatus: preview.status,
  });

  const lastConsultRequest = controlState.rescue.lastConsultRequestId
    ? getConsultRequest(controlState.rescue.lastConsultRequestId)
    : null;

  return {
    spec,
    plan,
    preview,
    filesCount: files.length,
    completedSteps,
    inProgressSteps,
    riskAssessment,
    controlState,
    lastConsultRequest,
    nextAction: riskAssessment.developerRescueEligible
      ? "Review rescue handoff and talk to a real developer."
      : inProgressSteps > 0
        ? "Continue the current plan step and verify progress."
        : "Complete the next pending plan step.",
  };
}

export async function updateSpecFields(input: {
  name?: string;
  description?: string;
  humanRescueEnabled?: boolean;
  humanRescueTriggerMode?: string;
}) {
  const spec = await readProjectSpec();
  const nextSpec = structuredClone(spec);

  if (typeof input.name === "string") {
    nextSpec.name = input.name;
  }
  if (typeof input.description === "string") {
    nextSpec.description = input.description;
  }

  const humanRescue = (nextSpec.humanRescue ?? {}) as Record<string, unknown>;
  if (typeof input.humanRescueEnabled === "boolean") {
    humanRescue.enabled = input.humanRescueEnabled;
  }
  if (typeof input.humanRescueTriggerMode === "string") {
    humanRescue.triggerMode = input.humanRescueTriggerMode;
  }
  nextSpec.humanRescue = humanRescue;

  await writeProjectSpec(nextSpec);
  return nextSpec;
}

export async function updatePlanItem(input: {
  type: string;
  status?: PlanItem["status"];
  notes?: string;
}) {
  const plan = await readExecutionPlan();
  const nextPlan = plan.map((item) =>
    item.type === input.type
      ? {
          ...item,
          status: input.status ?? item.status,
          notes: input.notes ?? item.notes,
        }
      : item,
  );

  await writeExecutionPlan(nextPlan);
  return nextPlan;
}

export async function updateRescueNotes(input: { notes: string; lastConsultRequestId?: string | null }) {
  const controlState = await readControlState();
  const nextState: ControlState = {
    ...controlState,
    rescue: {
      notes: input.notes,
      lastConsultRequestId:
        input.lastConsultRequestId === undefined
          ? controlState.rescue.lastConsultRequestId
          : input.lastConsultRequestId,
      updatedAt: new Date().toISOString(),
    },
  };

  await writeControlState(nextState);
  return nextState;
}

export async function loadSpecEditorDraft() {
  return readWorkspaceFile("project.spec.json");
}

export async function saveSpecEditorDraft(content: string) {
  await writeWorkspaceFile("project.spec.json", `${content.trimEnd()}\n`);
}

async function atomicWriteJson(filePath: string, value: unknown) {
  const tempPath = `${filePath}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(tempPath, filePath);
}
