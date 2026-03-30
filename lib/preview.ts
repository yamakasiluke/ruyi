import { spawn, type ChildProcess } from "node:child_process";
import net from "node:net";

const PREVIEW_PORT = 3001;
const PREVIEW_URL = `http://127.0.0.1:${PREVIEW_PORT}`;
const LOG_LIMIT = 120;

type PreviewStatus = "idle" | "starting" | "running" | "error";

type PreviewState = {
  process: ChildProcess | null;
  status: PreviewStatus;
  port: number;
  url: string;
  pid: number | null;
  logs: string[];
  lastError: string | null;
  command: string;
  startedAt: number | null;
};

type GlobalPreviewState = typeof globalThis & {
  __ruyiPreviewState?: PreviewState;
};

function getState(): PreviewState {
  const globalState = globalThis as GlobalPreviewState;

  if (!globalState.__ruyiPreviewState) {
    globalState.__ruyiPreviewState = {
      process: null,
      status: "idle",
      port: PREVIEW_PORT,
      url: PREVIEW_URL,
      pid: null,
      logs: [],
      lastError: null,
      command: `npm run dev -- --hostname 127.0.0.1 --port ${PREVIEW_PORT}`,
      startedAt: null,
    };
  }

  return globalState.__ruyiPreviewState;
}

function pushLog(message: string) {
  const state = getState();
  state.logs.push(message);
  if (state.logs.length > LOG_LIMIT) {
    state.logs = state.logs.slice(-LOG_LIMIT);
  }
}

function checkPortOpen(port: number, host = "127.0.0.1") {
  return new Promise<boolean>((resolve) => {
    const socket = new net.Socket();

    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });

    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });

    socket.setTimeout(700, () => {
      socket.destroy();
      resolve(false);
    });

    socket.connect(port, host);
  });
}

async function isPreviewHealthy() {
  try {
    const response = await fetch(PREVIEW_URL, { cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}

async function syncPreviewState() {
  const state = getState();
  const portOpen = await checkPortOpen(state.port);

  if (portOpen && (await isPreviewHealthy())) {
    state.status = "running";
    return state;
  }

  if (state.process && state.process.exitCode === null) {
    state.status = "starting";
    return state;
  }

  if (state.status !== "error") {
    state.status = "idle";
  }

  state.pid = state.process?.pid ?? null;
  return state;
}

function attachProcess(process: ChildProcess) {
  const state = getState();

  process.stdout?.on("data", (chunk: Buffer | string) => {
    pushLog(String(chunk).trim());
  });

  process.stderr?.on("data", (chunk: Buffer | string) => {
    const message = String(chunk).trim();
    if (message) {
      state.lastError = message;
      pushLog(message);
    }
  });

  process.once("exit", (code, signal) => {
    state.process = null;
    state.pid = null;
    if (code === 0 || signal === "SIGTERM") {
      state.status = "idle";
      pushLog(`preview exited${code !== null ? ` with code ${code}` : ""}`);
      return;
    }

    state.status = "error";
    state.lastError = `preview exited with code ${code ?? "unknown"}${signal ? ` (${signal})` : ""}`;
    pushLog(state.lastError);
  });
}

export async function getPreviewState() {
  const state = await syncPreviewState();

  return {
    status: state.status,
    url: state.url,
    port: state.port,
    pid: state.pid,
    command: state.command,
    lastError: state.lastError,
    logs: state.logs.slice(-20),
    startedAt: state.startedAt,
  };
}

export async function ensurePreviewServer() {
  const state = getState();
  await syncPreviewState();

  if (state.status === "running" || state.status === "starting") {
    return getPreviewState();
  }

  state.status = "starting";
  state.lastError = null;
  state.startedAt = Date.now();
  pushLog(`starting preview on ${state.url}`);

  const child = spawn(
    "npm",
    ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", String(state.port)],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PORT: String(state.port),
        __RUIY_PREVIEW__: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
      detached: false,
    },
  );

  state.process = child;
  state.pid = child.pid ?? null;
  attachProcess(child);

  const startTime = Date.now();
  while (Date.now() - startTime < 15000) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const latestState = await syncPreviewState();
    if (latestState.status === "running") {
      pushLog(`preview ready at ${state.url}`);
      break;
    }
    if (latestState.status === "error") {
      break;
    }
  }

  const finalState = await syncPreviewState();

  if (finalState.status !== "running") {
    state.status = "error";
    state.lastError ??= "Preview did not become healthy in time.";
  }

  return getPreviewState();
}

export async function restartPreviewServer() {
  const state = getState();

  if (state.process && state.process.exitCode === null) {
    state.process.kill("SIGTERM");
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  state.process = null;
  state.pid = null;
  state.status = "idle";
  pushLog("preview restart requested");

  return ensurePreviewServer();
}
