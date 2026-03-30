"use client";

import { useState } from "react";

export function RescueEditor({
  initialNotes,
  lastConsultRequestId,
}: {
  initialNotes: string;
  lastConsultRequestId: string | null;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [status, setStatus] = useState("No rescue-note updates yet.");

  async function handleSave() {
    setStatus("Saving rescue notes...");

    const response = await fetch("/api/control/rescue", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        notes,
        lastConsultRequestId,
      }),
    });

    const data = (await response.json()) as { error?: string };
    setStatus(response.ok ? "Rescue notes updated." : data.error ?? "Unable to update rescue notes.");
  }

  return (
    <section className="rounded-[28px] border border-white/10 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
      <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Rescue Notes</p>
      <textarea
        className="mt-4 min-h-44 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-cyan-400"
        onChange={(event) => setNotes(event.target.value)}
        value={notes}
      />
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-300"
          data-testid="save-rescue-notes-button"
          onClick={() => void handleSave()}
          type="button"
        >
          Save Rescue Notes
        </button>
        <p className="text-sm text-slate-400" data-testid="rescue-notes-status">
          {status}
        </p>
      </div>
    </section>
  );
}
