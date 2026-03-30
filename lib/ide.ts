import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const WORKSPACE_ROOT = process.cwd();

const ALLOWED_ROOTS = [
  "app",
  "components",
  "docs",
  "lib",
  "prisma",
  "prompts",
];

const ALLOWED_FILES = new Set([
  "README.md",
  "app_rules.md",
  "execution.plan.json",
  "package.json",
  "postcss.config.js",
  "project.spec.json",
  "tailwind.config.ts",
  "tsconfig.json",
  "next.config.ts",
  "next-env.d.ts",
  "eslint.config.mjs",
]);

export type IdeFileEntry = {
  path: string;
  name: string;
};

function isAllowedRelativePath(relativePath: string) {
  if (!relativePath || relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    return false;
  }

  if (ALLOWED_FILES.has(relativePath)) {
    return true;
  }

  return ALLOWED_ROOTS.some(
    (root) => relativePath === root || relativePath.startsWith(`${root}/`),
  );
}

export { isAllowedRelativePath };

export function resolveWorkspacePath(relativePath: string) {
  const normalized = relativePath.replace(/\\/g, "/");

  if (!isAllowedRelativePath(normalized)) {
    throw new Error("Path is outside the editable workspace.");
  }

  return path.join(WORKSPACE_ROOT, normalized);
}

async function collectFiles(dir: string, prefix = ""): Promise<IdeFileEntry[]> {
  const directoryEntries = await readdir(dir, { withFileTypes: true });
  const files: IdeFileEntry[] = [];

  for (const entry of directoryEntries) {
    if (entry.name.startsWith(".next") || entry.name === "node_modules") {
      continue;
    }

    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath, relativePath)));
      continue;
    }

    if (isAllowedRelativePath(relativePath)) {
      files.push({ path: relativePath, name: entry.name });
    }
  }

  return files;
}

export async function listWorkspaceFiles() {
  const fileEntries = await collectFiles(WORKSPACE_ROOT);
  return fileEntries.sort((a, b) => a.path.localeCompare(b.path));
}

export async function listWorkspaceFilesFromRoot(root: string) {
  const fileEntries = await collectFiles(root);
  return fileEntries.sort((a, b) => a.path.localeCompare(b.path));
}

export async function readWorkspaceFile(relativePath: string) {
  const filePath = resolveWorkspacePath(relativePath);
  return readFile(filePath, "utf8");
}

export async function writeWorkspaceFile(relativePath: string, content: string) {
  const filePath = resolveWorkspacePath(relativePath);
  await writeFile(filePath, content, "utf8");
}
