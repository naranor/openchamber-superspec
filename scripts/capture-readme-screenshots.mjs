/**
 * Capture README marketing screenshots for SuperSpec (checkout-api demo).
 * Usage: node scripts/capture-readme-screenshots.mjs
 */
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { launchLoopbackBrowser } from "../test/helpers/loopback-browser.mjs";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(rootDir, "docs", "images");

const theme = {
  mode: "dark",
  tokens: {
    background: "#15191c",
    elevated: "#1d2226",
    foreground: "#e3e7ea",
    muted: "#a0a9b1",
    subtle: "#737b83",
    border: "#30363c",
    hover: "#252b30",
    selection: "#253b35",
    focus: "#75b6a0",
    primary: "#253b35",
    mutedSurface: "#20262a",
    elevatedForeground: "#e3e7ea",
    active: "#304f45",
    selectionForeground: "#e3e7ea",
    primaryForeground: "#e3e7ea",
    primaryText: "#c2e1d7",
    successText: "#9ed9b9",
    warningText: "#e4c775",
    errorText: "#e3a1a1",
    infoText: "#9bc2e5",
    success: "#276749",
    warning: "#805d1b",
    error: "#8b3434",
    info: "#285e8e",
    font: "system-ui, sans-serif",
    mono: "ui-monospace, monospace",
    radius: "8px",
  },
};

const directory = "/tmp/checkout-api";
const planningRoot = `${directory}/openspec`;

const proposalMarkdown = `# Rate-limit middleware

## Why

Checkout bursts were saturating upstream payment calls during flash sales.

## What changes

- Add a failing integration test for burst traffic
- Enforce a token-bucket limiter on \`/checkout\`
- Return \`429\` with \`Retry-After\` when the bucket is empty

## Impact

Protects payment capacity without changing the happy-path response body.
`;

function hostPage(logoDataUri) {
  const ready = {
    directory,
    theme,
    locale: "en-US",
    session: { id: "demo-session", title: "Checkout" },
    surface: "panel",
    features: { deviceStorage: true },
    connection: { connected: true, account: "" },
    settings: {},
    item: null,
  };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>SuperSpec screenshots</title>
  <style>
    html, body { margin: 0; height: 100%; background: #0d1012; }
    body.board-shot { background: #0d1012; }
    body.detail-shot {
      background: linear-gradient(145deg, #3a1d3a 0%, #7a3a2a 45%, #c45a28 100%);
      display: grid;
      place-items: center;
      padding: 32px;
      box-sizing: border-box;
    }
    .chrome {
      display: grid;
      grid-template-rows: 40px 1fr;
      width: 920px;
      height: 760px;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 24px 64px rgba(0,0,0,.45);
      border: 1px solid #30363c;
      background: #15191c;
    }
    .titlebar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 14px;
      background: #1a1f23;
      border-bottom: 1px solid #30363c;
      color: #e3e7ea;
      font: 600 13px system-ui, sans-serif;
    }
    .brand { display: inline-flex; align-items: center; gap: 8px; }
    .brand img { width: 18px; height: 18px; }
    .traffic { display: inline-flex; gap: 7px; }
    .traffic span {
      width: 11px; height: 11px; border-radius: 50%;
      background: #3a424a;
    }
    iframe { width: 100%; height: 100%; border: 0; background: #15191c; }
  </style>
</head>
<body class="board-shot">
  <div class="chrome">
    <div class="titlebar">
      <div class="brand">
        <img src="${logoDataUri}" alt="" />
        <span>SuperSpec</span>
      </div>
      <div class="traffic"><span></span><span></span><span></span></div>
    </div>
    <iframe id="panel" title="SuperSpec board" src="/panel/index.html"></iframe>
  </div>
  <script>
    const directory = ${JSON.stringify(directory)};
    const currentRoot = ${JSON.stringify(planningRoot)};
    const currentPlanning = "fixture-planning";
    const theme = ${JSON.stringify(theme)};
    const ready = ${JSON.stringify(ready)};
    const guests = new Set();
    const subscriptions = new Map();
    let projects = [{ id: "checkout", name: "checkout-api", directory }];
    let sessions = [{
      id: "demo-session", title: "Checkout", projectId: "checkout", directory,
      parentId: null, createdAt: 1, updatedAt: 1, archivedAt: null, worktree: null,
      activity: "idle", outcome: null, items: []
    }];
    const skills = [
      "openspec-propose", "openspec-explore", "openspec-apply-change",
      "openspec-update-change", "openspec-sync-specs", "openspec-verify-change",
      "openspec-continue-change", "openspec-archive-change"
    ];
    const profile = {
      name: "custom",
      workflows: ["propose", "explore", "apply", "update", "sync", "archive", "verify", "continue"]
    };
    const changes = [
      { id: "cart-validation", goal: "Tighten cart line validation", completedTasks: 0, totalTasks: 0, affectedAreas: ["cart"] },
      { id: "webhook-retries", goal: "Retry failed payment webhooks", completedTasks: 0, totalTasks: 3, affectedAreas: ["payments"] },
      { id: "rate-limit-middleware", goal: "Cap checkout API bursts", completedTasks: 2, totalTasks: 5, affectedAreas: ["api", "security"] },
      { id: "stock-reservation", goal: "Reserve stock during checkout", completedTasks: 1, totalTasks: 4, affectedAreas: ["inventory"] },
      { id: "receipt-pdf-export", goal: "Export receipts as PDF", completedTasks: 4, totalTasks: 4, affectedAreas: ["billing", "docs"] },
      { id: "address-autocomplete", goal: "Ship address autocomplete", completedTasks: 3, totalTasks: 3, affectedAreas: ["ux"] }
    ];
    const stageById = {
      "cart-validation": "planning",
      "webhook-retries": "ready",
      "rate-limit-middleware": "progress",
      "stock-reservation": "progress",
      "receipt-pdf-export": "complete",
      "address-autocomplete": "complete"
    };
    const proposal = ${JSON.stringify(proposalMarkdown)};
    const documents = { "proposal.md": proposal, "plan.md": "# Plan\\n\\n1. Add limiter.\\n2. Wire middleware.\\n3. Verify under load.\\n" };
    const tasks = [
      { id: "1", description: "1.1 Add failing burst test", done: true },
      { id: "2", description: "1.2 Implement token bucket", done: true },
      { id: "3", description: "1.3 Return Retry-After", done: false },
      { id: "4", description: "1.4 Document limits", done: false },
      { id: "5", description: "1.5 Verify under load", done: false }
    ];
    window.__requests = [];
    window.__completed = [];

    function artifactsFor(stage) {
      const done = stage === "planning" ? "ready" : "done";
      return [
        { id: "brainstorm", status: done, outputPath: "brainstorm.md", requires: [] },
        { id: "proposal", status: done, outputPath: "proposal.md", requires: ["brainstorm"] },
        { id: "specs", status: done, outputPath: "specs/**/*.md", requires: ["proposal"] },
        { id: "tasks", status: done, outputPath: "tasks.md", requires: ["specs"] },
        { id: "plan", status: done, outputPath: "plan.md", requires: ["tasks"] },
        { id: "apply", status: stage === "complete" || stage === "progress" ? "done" : "ready", outputPath: "apply.md", requires: ["plan"] },
        { id: "verify", status: stage === "complete" ? "done" : "ready", outputPath: "verify.md", requires: ["apply"] },
        { id: "finalize", status: stage === "complete" ? "done" : "ready", outputPath: "finalize.md", requires: ["verify"] }
      ];
    }

    function documentsFor(stage) {
      if (stage === "planning") return [];
      return [
        { artifactId: "proposal", selector: "proposal.md", label: "Proposal" },
        { artifactId: "plan", selector: "plan.md", label: "Plan" },
        { artifactId: "tasks", selector: "tasks.md", label: "Tasks" }
      ];
    }

    function reply(source, id, payload) {
      source.postMessage({ channel: "openchamber.sdk", v: 1, type: "result", id, ok: true, payload }, "*");
    }

    addEventListener("message", (event) => {
      const message = event.data;
      if (!message || message.channel !== "openchamber.sdk" || message.v !== 1) return;
      const source = event.source;
      if (!source) return;
      if (message.type === "hello") {
        guests.add(source);
        source.postMessage({ channel: "openchamber.sdk", v: 1, type: "ready", payload: ready }, "*");
        return;
      }
      if (message.type === "workspace-read") {
        const query = message.payload;
        const value = query.kind === "projects"
          ? { kind: "projects", state: "ready", projects }
          : query.kind === "worktrees"
            ? { kind: "worktrees", projectId: query.projectId, state: "ready", worktrees: [] }
            : {
                kind: "sessions",
                projectId: query.projectId,
                state: "ready",
                coverage: [{ directory, state: "ready" }],
                sessions
              };
        reply(source, message.id, value);
        return;
      }
      if (message.type === "workspace-subscribe") {
        subscriptions.set(message.payload.subscriptionId, source);
        reply(source, message.id, {});
        return;
      }
      if (message.type === "workspace-unsubscribe") {
        subscriptions.delete(message.payload.subscriptionId);
        reply(source, message.id, {});
        return;
      }
      if (message.type === "storage") {
        const { op, key, value } = message.payload;
        if (op === "get") reply(source, message.id, { storage: true, op, found: false });
        else reply(source, message.id, { storage: true, op });
        return;
      }
      if (message.type === "resize") {
        reply(source, message.id, {});
        return;
      }
      if (message.type === "compose" || message.type === "prompt" || message.type === "toast"
        || message.type === "clipboard-write" || message.type === "open-url"
        || message.type === "ui" || message.type === "theme") {
        window.__requests.push({ path: message.type, body: message.payload });
        reply(source, message.id, message.type === "prompt" ? { sent: "skipped" } : undefined);
        return;
      }
      if (message.type !== "service-request") return;
      const path = message.payload.path;
      const body = JSON.parse(message.payload.body || "{}");
      window.__requests.push({ path, body });
      const send = (value, status = 200) => reply(source, message.id, {
        status,
        body: JSON.stringify({ planning: currentPlanning, planningRoot: currentRoot, ...value })
      });
      if (path === "/board-request/claim") { send({ request: null }); return; }
      if (path === "/project/skills") {
        send({ location: "project", skills, profile });
        return;
      }
      if (path === "/project/skills-check") {
        send({ projectFiles: 0, global: false });
        return;
      }
      if (path === "/archived") { send({ changes: [] }); return; }
      if (path === "/changes") {
        send({
          directory,
          root: currentRoot,
          changes: changes.map(({ id, completedTasks, totalTasks }) => ({ id, completedTasks, totalTasks }))
        });
        return;
      }
      if (path === "/summaries") {
        send({
          root: currentRoot,
          changes: changes.map((item) => {
            const stage = stageById[item.id] || "progress";
            const arts = artifactsFor(stage);
            // Planning: pending proposal chain → planning stage.
            // Ready: artifacts settled, zero completed tasks.
            // Progress/complete: settled applyRequires with task counts.
            const applyRequires = stage === "planning" ? ["plan"] : ["tasks"];
            return {
              id: item.id,
              summary: {
                id: item.id,
                root: currentRoot,
                goal: item.goal,
                affectedAreas: item.affectedAreas || [],
                artifacts: arts,
                applyRequires,
                documents: documentsFor(stage)
              }
            };
          })
        });
        return;
      }
      if (path === "/tasks") {
        send({ tasks: body.change === "rate-limit-middleware" ? tasks : [] });
        return;
      }
      if (path === "/document") {
        send({
          artifactId: body.artifactId,
          selector: body.selector,
          content: documents[body.selector] || ("# " + body.selector + "\\n")
        });
        return;
      }
      if (path === "/metadata") {
        const item = changes.find((c) => c.id === body.change);
        send({ goal: item?.goal ?? null, affectedAreas: item?.affectedAreas ?? [] });
        return;
      }
      send({ error: { code: "UNEXPECTED", message: path } }, 500);
    });
  </script>
</body>
</html>`;
}

async function listen(server) {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const [html, js, logoSvg] = await Promise.all([
    readFile(join(rootDir, "panel", "index.html"), "utf8"),
    readFile(join(rootDir, "panel", "main.js"), "utf8"),
    readFile(join(rootDir, "assets", "superspec-logo.svg"), "utf8"),
  ]);
  const logoDataUri = `data:image/svg+xml;base64,${Buffer.from(logoSvg).toString("base64")}`;
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, "http://127.0.0.1").pathname;
    if (path === "/") {
      response.setHeader("content-type", "text/html");
      response.end(hostPage(logoDataUri));
    } else if (path === "/panel/index.html") {
      response.setHeader("content-type", "text/html");
      response.end(html);
    } else if (path === "/panel/main.js") {
      response.setHeader("content-type", "text/javascript");
      response.end(js);
    } else {
      response.statusCode = 404;
      response.end();
    }
  });
  const url = await listen(server);
  const browser = await launchLoopbackBrowser(chromium);
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 900 },
      deviceScaleFactor: 2,
    });
    await page.goto(url);
    const panel = page.frameLocator("iframe");
    await panel.getByRole("button", { name: "rate-limit-middleware", exact: true }).waitFor();
    // Keep Planning/Ready collapsed; expand In progress + Complete for the board shot.
    for (const label of ["Planning", "Ready"]) {
      const toggle = panel.getByRole("button", { name: new RegExp(`^${label} \\d+$`) });
      if ((await toggle.getAttribute("aria-expanded")) === "true") await toggle.click();
    }
    for (const label of ["In progress", "Complete"]) {
      const toggle = panel.getByRole("button", { name: new RegExp(`^${label} \\d+$`) });
      if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
    }
    await panel.getByRole("button", { name: "receipt-pdf-export", exact: true }).waitFor();
    await page.waitForTimeout(300);
    const boardJpeg = await page.locator(".chrome").screenshot({ type: "jpeg", quality: 92 });
    await writeFile(join(outDir, "board-view.jpg"), boardJpeg);

    await page.evaluate(() => {
      document.body.className = "detail-shot";
    });
    await panel.getByRole("button", { name: "rate-limit-middleware", exact: true }).click();
    await panel.getByRole("tab", { name: /Proposal/ }).waitFor();
    await panel.getByRole("heading", { name: "Why" }).waitFor();
    await page.waitForTimeout(400);
    const changeJpeg = await page.locator(".chrome").screenshot({ type: "jpeg", quality: 92 });
    await writeFile(join(outDir, "change-view.jpg"), changeJpeg);
    console.log(`Wrote ${join(outDir, "board-view.jpg")}`);
    console.log(`Wrote ${join(outDir, "change-view.jpg")}`);
  } finally {
    await browser.close();
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
