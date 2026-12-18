// Starts the built VS Code's own web server with a throwaway profile, opens it in headless
// Chrome, switches side bar views by clicking the activity bar and resizes the side bar by
// dragging its edge, with real mouse events, and measures the side bar. The workbench is the
// same code as in the desktop app.
//
//   node view-widths.mjs stock     without the settings, the side bar keeps one width for all views  (guard)
//   node view-widths.mjs widths    workbench.sideBar.viewWidths: a width per view and a default      (proof)
//   node view-widths.mjs remember  workbench.sideBar.rememberWidthPerView: each view keeps its width (proof)
//   node view-widths.mjs secondary workbench.secondarySideBar.viewWidths: the secondary side bar starts at its width (proof)
//
// The default width in the checks (340px) differs from VS Code's own (300px), so that it shows.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "widths", "remember", "secondary"].includes(mode)) {
  console.error("usage: node view-widths.mjs stock|widths|remember|secondary");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "vw-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "vw-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
const work = path.join(dir, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "hello.txt"), "hello from the editor\n");
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true,
  // shows in the page title once the settings, which come from the server, have arrived
  "window.title": "view-widths-check ${activeEditorShort}",
};
const MORE = {
  stock: {},
  widths: { "workbench.sideBar.viewWidths": { "default": 340, "workbench.view.scm": 520 } },
  remember: { "workbench.sideBar.rememberWidthPerView": true },
  // the secondary side bar, where the chat opens, shown when the window starts
  secondary: { "workbench.secondarySideBar.defaultVisibility": "visible", "chat.disableAIFeatures": false, "workbench.secondarySideBar.viewWidths": { "default": 560 } },
}[mode];
const write = (more = {}) => fs.writeFileSync(settings, JSON.stringify({ ...base, ...more }));
write(MORE);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "hello.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");


const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const sidebar = () => box(`document.querySelector(".part.sidebar")`);
const width = async () => Math.round((await sidebar())?.w ?? 0);
const title = () => js(`document.querySelector(".part.sidebar .composite.title h2")?.textContent?.trim() ?? ""`);
const mouse = async (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
const click = async (b) => { const x = b.x + b.w / 2, y = b.y + b.h / 2; await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
/** opens a side bar view by clicking its activity bar icon */
const open = async (label, heading) => {
  // clicking the icon of the view that is already showing would hide the side bar
  if ((await width()) > 0 && (await title()).toUpperCase().startsWith(heading)) return;
  const b = await until(`no activity bar item "${label}"`, 30, () => box(`[...document.querySelectorAll(".part.activitybar .action-item a, .part.activitybar .action-item")].find(e => (e.getAttribute("aria-label") || "").startsWith(${JSON.stringify(label)}))`));
  await click(b);
  await until(`clicking "${label}" did not open it`, 20, async () => (await title()).toUpperCase().startsWith(heading));
  await sleep(700);
};
/** drags the side bar's edge to the given width */
const drag = async (to) => {
  const s = await sidebar();
  const edge = await until("no side bar edge to drag", 10, () => box(`[...document.querySelectorAll(".monaco-sash.vertical")].find(e => { const r = e.getBoundingClientRect(); return r.height > 200 && Math.abs(r.left + r.width / 2 - ${s.x + s.w}) < 6; })`));
  const x = edge.x + edge.w / 2, y = edge.y + edge.h / 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await mouse("mousePressed", x, y);
  for (let i = 1; i <= 10; i++) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + ((to - s.w) * i) / 10, y, button: "left", buttons: 1 });
  await mouse("mouseReleased", x + (to - s.w), y);
  await sleep(500);
};
const near = (a, b) => Math.abs(a - b) <= 3;
const expect = async (what, want) => {
  const got = await until(`${what}: the side bar should be ${want}px wide, it is ${await width()}px`, 10, async () => { const w = await width(); return near(w, want) && w; });
  console.log(`ok: ${what}: ${got}px`);
};

await until("the workbench did not finish loading", 90, async () => (await width()) > 100 && (await title()).length > 0);
await until("the settings did not arrive", 60, async () => (await js("document.title")).startsWith("view-widths-check"));

if (mode === "secondary") {
  // its cell in the layout: the part itself is drawn a few pixels inside it
  const aux = async () => Math.round((await box(`document.querySelector(".part.auxiliarybar")?.closest(".split-view-view")`))?.w ?? 0);
  const got = await until(`the secondary side bar should start 560px wide, it is ${await aux()}px`, 20, async () => { const w = await aux(); return near(w, 560) && w; });
  console.log(`ok: the secondary side bar starts at its configured width: ${got}px`);
  console.log("OK: workbench.secondarySideBar.viewWidths sets the width of the secondary side bar");
  await end(0);
}
await open("Explorer", "EXPLORER");

if (mode === "stock") {
  await drag(410);
  const w = await width();
  if (!near(w, 410)) await fail(`dragging the edge should make the side bar 410px wide, it is ${w}px`);
  console.log(`ok: dragging the edge sets the side bar to ${w}px`);
  await open("Search", "SEARCH");
  await expect("Search keeps the same width", w);
  await open("Source Control", "SOURCE CONTROL");
  await expect("Source Control keeps the same width", w);
  await open("Explorer", "EXPLORER");
  await expect("back in the Explorer, still the same width", w);
  console.log("OK: without the settings, the side bar keeps one width for every view");
  await end(0);
}

if (mode === "widths") {
  await expect("the window starts with the default width", 340);
  await open("Source Control", "SOURCE CONTROL");
  await expect("Source Control opens at its own width", 520);
  await open("Search", "SEARCH");
  await expect("Search has no entry, so it gets the default", 340);
  await open("Source Control", "SOURCE CONTROL");
  await expect("Source Control again", 520);
  if (process.env.SHOT) { await sleep(800); fs.writeFileSync(process.env.SHOT, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")); }
  await open("Explorer", "EXPLORER");
  await expect("the Explorer gets the default", 340);
  write({ "workbench.sideBar.viewWidths": { "default": 340, "workbench.view.scm": 520, "workbench.view.search": 640 } });
  await sleep(1500);
  await open("Search", "SEARCH");
  await expect("a width added to the settings applies without a restart", 640);
  console.log("OK: workbench.sideBar.viewWidths gives each view its own width, with a default");
  await end(0);
}

// remember
await drag(420);
await expect("the Explorer dragged", 420);
await open("Search", "SEARCH");
await expect("Search has no width of its own yet, so it keeps the current one", 420);
await drag(620);
await expect("Search dragged", 620);
await open("Explorer", "EXPLORER");
await expect("the Explorer comes back at the width it was dragged to", 420);
await open("Search", "SEARCH");
await expect("Search comes back at its own width", 620);
await open("Explorer", "EXPLORER");
await drag(360);
await open("Search", "SEARCH");
await expect("Search keeps its width after the Explorer changes", 620);
await open("Explorer", "EXPLORER");
await expect("the Explorer remembers its new width", 360);
console.log("OK: with workbench.sideBar.rememberWidthPerView, each view keeps the width it was dragged to");
await end(0);
