"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";

type IdeFileEntry = {
  path: string;
  name: string;
};

type PreviewState = {
  status: "idle" | "starting" | "running" | "error";
  url: string;
  port: number;
  pid: number | null;
  command: string;
  lastError: string | null;
  logs: string[];
  startedAt: number | null;
};

type WorkspacePayload = {
  files: IdeFileEntry[];
  preview: PreviewState;
  riskAssessment: {
    riskScore: number;
    riskReasons: string[];
    repairAttempts: number;
    buildStatus: "idle" | "passing" | "warning" | "failing";
    projectIntent: "prototype" | "internal" | "production" | "client";
    consultRecommendation:
      | "AI can proceed"
      | "AI can proceed with warnings"
      | "Human developer recommended"
      | "Human developer required for safe launch";
    productionReadiness: "low" | "medium" | "high";
    developerRescueEligible: boolean;
  };
  editor: {
    saveMode: string;
    roots: string[];
  };
};

type ConsultRequest = {
  id: string;
  createdAt: string;
  projectIntent: string;
  userGoal: string;
  riskScore: number;
  riskReasons: string[];
  consultRecommendation: string;
  recommendedOutcome: string;
  devRecommendation: {
    severity: string;
    recommendedNextSteps: string[];
    estimatedFixScope: string;
    liveDeveloperRecommended: boolean;
  };
};

type SaveState = "idle" | "saving" | "saved" | "error";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
});

export function WebIde() {
  const [files, setFiles] = useState<IdeFileEntry[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>("");
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savedDrafts, setSavedDrafts] = useState<Record<string, string>>({});
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(true);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [riskAssessment, setRiskAssessment] = useState<WorkspacePayload["riskAssessment"] | null>(
    null,
  );
  const [previewReloadToken, setPreviewReloadToken] = useState(0);
  const [showHandoff, setShowHandoff] = useState(false);
  const [consultRequest, setConsultRequest] = useState<ConsultRequest | null>(null);
  const [consultStatus, setConsultStatus] = useState("No developer rescue request submitted.");
  const [statusMessage, setStatusMessage] = useState("Loading workspace files...");
  const refreshTimer = useRef<number | null>(null);

  useEffect(() => {
    const globalWindow = window as typeof window & {
      __RUIY_IDE_TEST__?: {
        setDraft: (filePath: string, nextContent: string) => void;
      };
    };

    globalWindow.__RUIY_IDE_TEST__ = {
      setDraft: (filePath: string, nextContent: string) => {
        setDrafts((current) => ({
          ...current,
          [filePath]: nextContent,
        }));
        setSelectedPath(filePath);
        setOpenTabs((current) => (current.includes(filePath) ? current : [...current, filePath]));
      },
    };

    return () => {
      delete globalWindow.__RUIY_IDE_TEST__;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadWorkspace() {
      try {
        const response = await fetch("/api/ide/workspace");
        const data = (await response.json()) as Partial<WorkspacePayload> & { error?: string };

        if (!response.ok || !data.files || !data.preview || !data.riskAssessment) {
          throw new Error(data.error ?? "Unable to load IDE workspace.");
        }

        const loadedFiles = data.files;

        if (!active) {
          return;
        }

        setFiles(loadedFiles);
        setPreview(data.preview);
        setRiskAssessment(data.riskAssessment);
        setSelectedPath((current) => current || loadedFiles[0]?.path || "");
        setOpenTabs((current) =>
          current.length > 0 ? current : loadedFiles[0]?.path ? [loadedFiles[0].path] : [],
        );
        setStatusMessage("Workspace and preview state loaded.");
      } catch (error) {
        if (!active) {
          return;
        }

        setStatusMessage(error instanceof Error ? error.message : "Unable to load files.");
      } finally {
        if (active) {
          setIsLoadingWorkspace(false);
        }
      }
    }

    void loadWorkspace();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!preview || preview.status === "running") {
      return;
    }

    let active = true;

    async function startPreview() {
      try {
        const response = await fetch("/api/ide/preview/start", { method: "POST" });
        const data = (await response.json()) as { preview?: PreviewState; error?: string };

        if (!response.ok || !data.preview) {
          throw new Error(data.error ?? "Unable to start preview server.");
        }

        if (!active) {
          return;
        }

        setPreview(data.preview);
        setStatusMessage(
          data.preview.status === "running"
            ? `Preview ready on port ${data.preview.port}`
            : "Preview server is starting...",
        );
      } catch (error) {
        if (active) {
          setStatusMessage(
            error instanceof Error ? error.message : "Unable to start preview server.",
          );
        }
      }
    }

    void startPreview();

    return () => {
      active = false;
    };
  }, [preview]);

  useEffect(() => {
    if (!preview || preview.status !== "starting") {
      return;
    }

    async function refreshPreviewStatus() {
      const response = await fetch("/api/ide/preview", { cache: "no-store" });
      const data = (await response.json()) as { preview?: PreviewState };
      if (data.preview) {
        setPreview(data.preview);
      }
    }

    refreshTimer.current = window.setInterval(() => {
      void refreshPreviewStatus();
    }, 1500);

    return () => {
      if (refreshTimer.current !== null) {
        window.clearInterval(refreshTimer.current);
      }
    };
  }, [preview]);

  useEffect(() => {
    if (!selectedPath) {
      return;
    }

    let active = true;

    async function loadContent() {
      setIsLoadingContent(true);
      setSaveState("idle");

      try {
        const response = await fetch(`/api/ide/file?path=${encodeURIComponent(selectedPath)}`);
        const data = (await response.json()) as {
          content?: string;
          error?: string;
        };

        if (!response.ok || typeof data.content !== "string") {
          throw new Error(data.error ?? "Unable to load file content.");
        }

        if (!active) {
          return;
        }

        setDrafts((current) => ({
          ...current,
          [selectedPath]: current[selectedPath] ?? data.content ?? "",
        }));
        setSavedDrafts((current) => ({
          ...current,
          [selectedPath]: data.content ?? "",
        }));
        setStatusMessage(`Loaded ${selectedPath}`);
      } catch (error) {
        if (!active) {
          return;
        }

        setStatusMessage(
          error instanceof Error ? error.message : `Unable to load ${selectedPath}`,
        );
      } finally {
        if (active) {
          setIsLoadingContent(false);
        }
      }
    }

    void loadContent();

    return () => {
      active = false;
    };
  }, [selectedPath]);

  const content = drafts[selectedPath] ?? "";
  const savedContent = savedDrafts[selectedPath] ?? "";
  const hasChanges = selectedPath ? content !== savedContent : false;
  const lineCount = useMemo(() => content.split("\n").length, [content]);

  function handleSelectFile(path: string) {
    setSelectedPath(path);
    setOpenTabs((current) => (current.includes(path) ? current : [...current, path]));
  }

  function handleCloseTab(path: string) {
    setOpenTabs((current) => current.filter((entry) => entry !== path));
    if (selectedPath === path) {
      const remainingTabs = openTabs.filter((entry) => entry !== path);
      setSelectedPath(remainingTabs[remainingTabs.length - 1] ?? files[0]?.path ?? "");
    }
  }

  async function handleSave() {
    if (!selectedPath) {
      return;
    }

    setSaveState("saving");
    setStatusMessage(`Saving ${selectedPath}...`);

    try {
      const response = await fetch("/api/ide/file", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          path: selectedPath,
          content,
        }),
      });

      const data = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Unable to save file.");
      }

      setSavedDrafts((current) => ({
        ...current,
        [selectedPath]: content,
      }));
      setSaveState("saved");
      setStatusMessage(`Saved ${selectedPath}`);
      setPreviewReloadToken((current) => current + 1);
    } catch (error) {
      setSaveState("error");
      setStatusMessage(error instanceof Error ? error.message : "Unable to save file.");
    }
  }

  async function handleRestartPreview() {
    setStatusMessage("Restarting preview server...");
    const response = await fetch("/api/ide/preview/restart", { method: "POST" });
    const data = (await response.json()) as { preview?: PreviewState; error?: string };

    if (!response.ok || !data.preview) {
      setStatusMessage(data.error ?? "Unable to restart preview.");
      return;
    }

    setPreview(data.preview);
    setPreviewReloadToken((current) => current + 1);
  }

  async function handleConsultRequest() {
    if (!riskAssessment || !preview) {
      return;
    }

    setConsultStatus("Submitting developer rescue request...");

    const response = await fetch("/api/consult/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userGoal: "Production rescue for the generated app before launch",
        projectName: "AI App Builder Starter",
        filesCount: files.length,
        buildStatus: riskAssessment.buildStatus,
        repairAttempts: riskAssessment.repairAttempts,
        hasAuth: files.some((file) => file.path.includes("auth")),
        hasBilling: files.some(
          (file) => file.path.includes("billing") || file.path.includes("payment"),
        ),
        hasExternalIntegrations: files.some(
          (file) =>
            file.path.includes("supabase") ||
            file.path.includes("stripe") ||
            file.path.includes("integration"),
        ),
        hasMigrations: files.some(
          (file) => file.path.includes("prisma") || file.path.includes("migration"),
        ),
        previewStatus: preview.status,
        previewLogs: preview.logs,
        riskAssessment,
      }),
    });

    const data = (await response.json()) as {
      consultRequest?: ConsultRequest;
      error?: string;
    };

    if (!response.ok || !data.consultRequest) {
      setConsultStatus(data.error ?? "Unable to create developer rescue request.");
      return;
    }

    setConsultRequest(data.consultRequest);
    setConsultStatus(`Developer rescue request ${data.consultRequest.id} submitted.`);
  }

  const previewUrl =
    preview?.status === "running" ? `${preview.url}?preview=${previewReloadToken}` : "";
  const showConsultCta =
    riskAssessment?.developerRescueEligible ||
    riskAssessment?.consultRecommendation === "AI can proceed with warnings";

  return (
    <section className="grid min-h-[72vh] gap-5 xl:grid-cols-[280px_minmax(0,1fr)_38%]">
      <aside className="rounded-[28px] border border-white/10 bg-slate-950/70 p-4 shadow-2xl shadow-cyan-950/20 backdrop-blur">
        <div className="border-b border-white/10 px-2 pb-4">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Workspace</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Files</h2>
          <p className="mt-2 text-sm text-slate-400">
            Local project files exposed through a scoped API.
          </p>
        </div>

        <div
          className="mt-4 max-h-[62vh] space-y-1 overflow-auto pr-2"
          data-testid="workspace-file-list"
        >
          {isLoadingWorkspace ? (
            <p className="px-2 py-3 text-sm text-slate-400">Loading files...</p>
          ) : null}

          {!isLoadingWorkspace && files.length === 0 ? (
            <p className="px-2 py-3 text-sm text-slate-400">No editable files found.</p>
          ) : null}

          {files.map((file) => {
            const isSelected = file.path === selectedPath;

            return (
              <button
                key={file.path}
                data-testid={`workspace-file-${toTestId(file.path)}`}
                className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                  isSelected
                    ? "bg-cyan-400/12 text-white ring-1 ring-cyan-400/50"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
                onClick={() => handleSelectFile(file.path)}
                type="button"
              >
                <div className="font-medium">{file.name}</div>
                <div className="mt-1 text-xs text-slate-500">{file.path}</div>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="rounded-[28px] border border-white/10 bg-slate-950/70 shadow-2xl shadow-cyan-950/20 backdrop-blur">
        <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Web IDE</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {selectedPath || "Select a file"}
            </h2>
            <div className="mt-2 text-sm text-slate-400" data-testid="editor-active-file">
              {selectedPath || "No file selected"}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300">
              {lineCount} lines
            </div>
            <div
              className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300"
              data-testid="preview-status"
            >
              {preview?.status ?? "idle"} preview
            </div>
            <button
              data-testid="save-file-button"
              className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
              disabled={!selectedPath || isLoadingContent || !hasChanges || saveState === "saving"}
              onClick={() => void handleSave()}
              type="button"
            >
              {saveState === "saving" ? "Saving..." : "Save File"}
            </button>
            <button
              data-testid="restart-preview-button"
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-slate-100 transition hover:border-white/30"
              onClick={() => void handleRestartPreview()}
              type="button"
            >
              Restart Preview
            </button>
            {showConsultCta ? (
              <button
                className="rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-2 text-sm text-amber-100 transition hover:border-amber-300 hover:bg-amber-400/20"
                data-testid="consult-cta"
                onClick={() => setShowHandoff((current) => !current)}
                type="button"
              >
                Talk to a Real Developer
              </button>
            ) : null}
          </div>
        </div>

        <div className="border-b border-white/10 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            {openTabs.map((tabPath) => {
              const dirty = (drafts[tabPath] ?? "") !== (savedDrafts[tabPath] ?? "");
              const selected = tabPath === selectedPath;

              return (
                <div
                  key={tabPath}
                  className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm ${
                    selected
                      ? "border-cyan-400/50 bg-cyan-400/10 text-white"
                      : "border-white/10 bg-slate-900/80 text-slate-300"
                  }`}
                >
                  <button onClick={() => handleSelectFile(tabPath)} type="button">
                    {tabPath.split("/").pop()}
                    {dirty ? " *" : ""}
                  </button>
                  <button
                    className="text-slate-500 transition hover:text-white"
                    onClick={() => handleCloseTab(tabPath)}
                    type="button"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-3">
            <div data-testid="editor-surface">
            <MonacoEditor
              height="560px"
              language={languageForPath(selectedPath)}
              beforeMount={(monaco) => {
                (window as typeof window & { monaco?: typeof monaco }).monaco = monaco;
              }}
              onChange={(value) => {
                setDrafts((current) => ({
                  ...current,
                  [selectedPath]: value ?? "",
                }));
              }}
              options={{
                automaticLayout: true,
                fontSize: 13,
                minimap: { enabled: true },
                scrollBeyondLastLine: false,
                wordWrap: "on",
              }}
              path={selectedPath}
              theme="vs-dark"
              value={content}
            />
            </div>
            {isLoadingContent ? (
              <p className="px-2 pt-3 text-sm text-slate-400">Loading file content...</p>
            ) : null}
          </div>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Status</p>
              <p className="mt-3 text-sm text-slate-300">{statusMessage}</p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Save State</p>
              <p
                data-testid="save-state"
                className={`mt-3 text-sm ${
                  saveState === "error"
                    ? "text-rose-300"
                    : saveState === "saved"
                      ? "text-emerald-300"
                      : "text-slate-300"
                }`}
              >
                {hasChanges ? "Unsaved changes present." : "Buffer matches disk."}
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Preview</p>
              <p className="mt-3 text-sm text-slate-300">
                {preview?.status === "running"
                  ? `Live on ${preview.url}`
                  : preview?.status === "starting"
                    ? "Preview server is starting."
                    : preview?.lastError || "Preview not started yet."}
              </p>
              {preview?.pid ? (
                <p className="mt-2 text-xs text-slate-500">PID {preview.pid}</p>
              ) : null}
            </div>

            {riskAssessment ? (
              <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                  Production Readiness
                </p>
                <p className="mt-3 text-sm text-white">
                  {riskAssessment.consultRecommendation}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  Risk score {riskAssessment.riskScore} with {riskAssessment.repairAttempts} repair
                  attempt{riskAssessment.repairAttempts === 1 ? "" : "s"}.
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  Build state: {riskAssessment.buildStatus}. Readiness:{" "}
                  {riskAssessment.productionReadiness}.
                </p>
                {riskAssessment.riskReasons.length ? (
                  <ul className="mt-3 space-y-2 text-sm text-slate-400" data-testid="risk-reasons">
                    {riskAssessment.riskReasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Scope</p>
              <ul className="mt-3 space-y-3 text-sm text-slate-300">
                <li>Reads and writes are restricted to this workspace.</li>
                <li>Preview is managed on a dedicated local port and reused across saves.</li>
                <li>Current v1 supports editing existing files, not file creation yet.</li>
              </ul>
            </div>

            {preview?.logs?.length ? (
              <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                  Preview Logs
                </p>
                <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap text-xs leading-5 text-slate-400">
                  {preview.logs.join("\n")}
                </pre>
              </div>
            ) : null}
          </aside>
        </div>

        {showHandoff && riskAssessment ? (
          <div className="border-t border-white/10 px-5 py-5" data-testid="consult-handoff">
            <div className="rounded-3xl border border-amber-400/20 bg-amber-500/5 p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-amber-200">
                    Human Handoff
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-white">
                    Developer Rescue Summary
                  </h3>
                  <p className="mt-3 max-w-3xl text-sm text-slate-300">
                    This handoff packages the repo context, preview logs, risk score, and
                    project goal into a rescue request so a vetted developer can return a
                    concrete implementation plan.
                  </p>
                </div>
                <button
                  className="rounded-full bg-amber-300 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-amber-200"
                  data-testid="submit-consult-request"
                  onClick={() => void handleConsultRequest()}
                  type="button"
                >
                  Submit Rescue Request
                </button>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Shared</p>
                  <p className="mt-3 text-sm text-slate-300">
                    File count, preview state, risk reasons, build state, and rescue goal.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Outcome</p>
                  <p className="mt-3 text-sm text-slate-300">
                    Code rescue report plus implementation plan, not generic support.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Status</p>
                  <p className="mt-3 text-sm text-slate-300" data-testid="consult-status">
                    {consultStatus}
                  </p>
                </div>
              </div>

              {consultRequest ? (
                <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                    Recommendation
                  </p>
                  <p className="mt-3 text-sm text-white">
                    {consultRequest.consultRecommendation}
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-slate-300">
                    {consultRequest.devRecommendation.recommendedNextSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-[28px] border border-white/10 bg-slate-950/70 shadow-2xl shadow-cyan-950/20 backdrop-blur">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Live Preview</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">App Output</h2>
          </div>
          <div className="text-sm text-slate-400">{previewUrl || "preview unavailable"}</div>
        </div>

        <div className="h-[72vh] p-3">
          {preview?.status === "running" ? (
            <iframe
              className="h-full w-full rounded-[24px] border border-white/10 bg-white"
              src={previewUrl}
              title="Live app preview"
            />
          ) : (
            <div className="flex h-full items-center justify-center rounded-[24px] border border-dashed border-white/10 bg-slate-900/70 p-8 text-center text-slate-400">
              <div>
                <p className="text-lg text-white">
                  {preview?.status === "starting" ? "Starting preview..." : "Preview unavailable"}
                </p>
                <p className="mt-3 max-w-sm text-sm text-slate-400">
                  {preview?.lastError ||
                    "The editor will bring up a dedicated preview server and render it here."}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function toTestId(value: string) {
  return value.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function languageForPath(filePath: string) {
  if (filePath.endsWith(".tsx") || filePath.endsWith(".ts")) {
    return "typescript";
  }
  if (filePath.endsWith(".json")) {
    return "json";
  }
  if (filePath.endsWith(".md")) {
    return "markdown";
  }
  if (filePath.endsWith(".css")) {
    return "css";
  }
  if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) {
    return "javascript";
  }

  return "plaintext";
}
