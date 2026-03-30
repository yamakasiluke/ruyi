"use client";

import { useState } from "react";

type PlanItem = {
  type: string;
  title: string;
  status: "pending" | "in_progress" | "completed";
  notes?: string;
};

export function PlanEditor({ initialPlan }: { initialPlan: PlanItem[] }) {
  const [plan, setPlan] = useState(initialPlan);
  const [status, setStatus] = useState("No plan updates yet.");

  async function updateItem(type: string, nextStatus: PlanItem["status"], notes?: string) {
    setStatus(`Saving ${type}...`);

    const response = await fetch("/api/control/plan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type,
        status: nextStatus,
        notes,
      }),
    });

    const data = (await response.json()) as { plan?: PlanItem[]; error?: string };

    if (!response.ok || !data.plan) {
      setStatus(data.error ?? "Unable to update plan item.");
      return;
    }

    setPlan(data.plan);
    setStatus(`Updated ${type}.`);
  }

  return (
    <section className="space-y-4">
      <p className="text-sm text-slate-400">{status}</p>
      {plan.map((item) => (
        <div
          key={item.type}
          className="rounded-[28px] border border-white/10 bg-slate-950/60 p-5 shadow-2xl shadow-cyan-950/20 backdrop-blur"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">{item.type}</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">{item.title}</h2>
              {item.notes ? <p className="mt-3 text-sm text-slate-400">{item.notes}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {(["pending", "in_progress", "completed"] as const).map((option) => (
                <button
                  key={option}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    item.status === option
                      ? "bg-cyan-400 text-slate-950"
                      : "border border-white/10 bg-slate-900/70 text-slate-200 hover:border-white/20"
                  }`}
                  onClick={() => void updateItem(item.type, option, item.notes)}
                  type="button"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
