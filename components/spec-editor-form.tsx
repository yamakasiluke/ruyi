"use client";

import { useState } from "react";

export function SpecEditorForm({
  initialName,
  initialDescription,
  rescueEnabled,
  triggerMode,
}: {
  initialName: string;
  initialDescription: string;
  rescueEnabled: boolean;
  triggerMode: string;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [enabled, setEnabled] = useState(rescueEnabled);
  const [mode, setMode] = useState(triggerMode);
  const [status, setStatus] = useState("No spec updates yet.");

  async function handleSubmit() {
    setStatus("Saving spec updates...");

    const response = await fetch("/api/control/spec", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        description,
        humanRescueEnabled: enabled,
        humanRescueTriggerMode: mode,
      }),
    });

    const data = (await response.json()) as { error?: string };
    setStatus(response.ok ? "Spec updated." : data.error ?? "Unable to update spec.");
  }

  return (
    <section className="rounded-[28px] border border-white/10 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
      <div className="grid gap-5 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm text-slate-300">Project Name</span>
          <input
            className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-cyan-400"
            onChange={(event) => setName(event.target.value)}
            value={name}
          />
        </label>

        <label className="space-y-2">
          <span className="text-sm text-slate-300">Rescue Trigger Mode</span>
          <input
            className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-cyan-400"
            onChange={(event) => setMode(event.target.value)}
            value={mode}
          />
        </label>
      </div>

      <label className="mt-5 block space-y-2">
        <span className="text-sm text-slate-300">Description</span>
        <textarea
          className="min-h-36 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-cyan-400"
          onChange={(event) => setDescription(event.target.value)}
          value={description}
        />
      </label>

      <label className="mt-5 flex items-center gap-3 text-sm text-slate-200">
        <input checked={enabled} onChange={(event) => setEnabled(event.target.checked)} type="checkbox" />
        Enable human rescue in the control plane
      </label>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-300"
          onClick={() => void handleSubmit()}
          type="button"
        >
          Save Spec Settings
        </button>
        <p className="text-sm text-slate-400">{status}</p>
      </div>
    </section>
  );
}
