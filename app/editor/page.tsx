import Link from "next/link";

import { ControlShell } from "@/components/control-shell";
import { WebIde } from "@/components/web-ide";

export default function EditorPage() {
  return (
    <ControlShell
      activePath="/editor"
      description="Use the Monaco IDE for code changes while the rest of the control plane stays focused on project state, planning, runs, and rescue."
      title="Editor"
    >
      <div className="mb-5 flex justify-end">
        <Link
          className="rounded-full border border-white/15 px-5 py-3 text-sm text-slate-100 transition hover:border-white/30"
          href="/"
        >
          Back Home
        </Link>
      </div>

      <div className="mx-auto max-w-7xl">
        <WebIde />
      </div>
    </ControlShell>
  );
}
