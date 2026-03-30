import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  isAllowedRelativePath,
  listWorkspaceFilesFromRoot,
  resolveWorkspacePath,
} from "@/lib/ide";

describe("lib/ide", () => {
  it("allows whitelisted files and roots", () => {
    expect(isAllowedRelativePath("app/page.tsx")).toBe(true);
    expect(isAllowedRelativePath("README.md")).toBe(true);
    expect(isAllowedRelativePath("prompts/spec-agent.md")).toBe(true);
  });

  it("rejects traversal and unknown paths", () => {
    expect(isAllowedRelativePath("../secret.txt")).toBe(false);
    expect(isAllowedRelativePath("/tmp/secret.txt")).toBe(false);
    expect(isAllowedRelativePath("scripts/setup.sh")).toBe(false);
  });

  it("resolves workspace paths safely", () => {
    expect(resolveWorkspacePath("app/page.tsx")).toMatch(/app\/page\.tsx$/);
    expect(() => resolveWorkspacePath("../bad.ts")).toThrow(
      "Path is outside the editable workspace.",
    );
  });

  it("lists only allowed workspace files", async () => {
    const tempRoot = await mkdtemp(path.join(os.tmpdir(), "ruyi-ide-test-"));

    await mkdir(path.join(tempRoot, "app"), { recursive: true });
    await mkdir(path.join(tempRoot, "scripts"), { recursive: true });
    await writeFile(path.join(tempRoot, "README.md"), "# ok");
    await writeFile(path.join(tempRoot, "app", "page.tsx"), "export default function Page() {}");
    await writeFile(path.join(tempRoot, "scripts", "hidden.sh"), "echo nope");

    const files = await listWorkspaceFilesFromRoot(tempRoot);
    const paths = files.map((file) => file.path);

    expect(paths).toContain("README.md");
    expect(paths).toContain("app/page.tsx");
    expect(paths).not.toContain("scripts/hidden.sh");
  });
});
