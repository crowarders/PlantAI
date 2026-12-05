#!/usr/bin/env node
/**
 * plantai-drive — launch, check, and drive the local PlantAI web app.
 * Invocation and flags are specified in ../SKILL.md.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(SCRIPT_DIR, "..");
const REPO_ROOT = path.resolve(SKILL_DIR, "../../..");
const APP_DIR = path.join(REPO_ROOT, "plantai-deploy");
const ARTIFACTS = path.join(SKILL_DIR, "artifacts");

const TITLE = "PlantAI - Ургамлын өвчин оношлогоо";
const VIEWPORT = { width: 1280, height: 900 };
const ACTION_TIMEOUT = 8000;

function die(message, code = 1) {
  console.error(message);
  process.exit(code);
}

function env(name) {
  const value = process.env[name];
  if (!value) {
    die(
      `missing ${name}\n` +
        "Export the variables from the Launch section of .cursor/skills/verify-plantai/SKILL.md before running this command."
    );
  }
  return value;
}

function config() {
  const port = env("PLANT_PORT");
  const cdp = env("PLANT_CDP_PORT");
  const url = env("PLANT_URL");
  const state = env("PLANT_VERIFY_DIR");
  if (!/^\d+$/.test(port) || !/^\d+$/.test(cdp)) die("PLANT_PORT and PLANT_CDP_PORT must be integers");
  const expected = `http://127.0.0.1:${port}`;
  if (url !== expected) {
    die(`PLANT_URL must be ${expected} (this harness only drives the local vite instance)`);
  }
  if (port === cdp) die("PLANT_CDP_PORT must differ from PLANT_PORT");
  return { port: Number(port), cdp: Number(cdp), url, state };
}

function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith("--")) die(`unexpected argument ${arg}`);
    const key = arg.slice(2);
    const value = args[i + 1];
    if (value === undefined) die(`missing value for ${arg}`);
    flags[key] = value;
    i++;
  }
  return flags;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function parentPid(pid) {
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
    const match = stat.match(/\)\s+\S+\s+(\d+)/);
    return match ? Number(match[1]) : 0;
  } catch {
    return 0;
  }
}

function isDescendant(ancestor, pid) {
  const seen = new Set();
  let current = Number(pid);
  while (current > 1 && !seen.has(current)) {
    if (current === ancestor) return true;
    seen.add(current);
    current = parentPid(current);
  }
  return false;
}

function listeningPids(port) {
  const hexPort = Number(port).toString(16).toUpperCase().padStart(4, "0");
  const inodes = new Set();
  for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    let text = "";
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const line of text.split("\n")) {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 10 || !parts[1]?.includes(":")) continue;
      const [, portHex] = parts[1].split(":");
      if (portHex.toUpperCase() !== hexPort || parts[3] !== "0A") continue;
      inodes.add(parts[9]);
    }
  }
  if (inodes.size === 0) return [];
  const pids = [];
  for (const name of fs.readdirSync("/proc")) {
    if (!/^\d+$/.test(name)) continue;
    let fds = [];
    try {
      fds = fs.readdirSync(`/proc/${name}/fd`);
    } catch {
      continue;
    }
    for (const fd of fds) {
      try {
        const target = fs.readlinkSync(`/proc/${name}/fd/${fd}`);
        const match = target.match(/^socket:\[(\d+)\]$/);
        if (match && inodes.has(match[1])) {
          pids.push(Number(name));
          break;
        }
      } catch {
        /* fd closed while scanning */
      }
    }
  }
  return pids;
}

function pidsWithArg(needle) {
  const pids = [];
  for (const name of fs.readdirSync("/proc")) {
    if (!/^\d+$/.test(name)) continue;
    try {
      const cmd = fs.readFileSync(`/proc/${name}/cmdline`);
      if (cmd.includes(needle)) pids.push(Number(name));
    } catch {
      /* process exited while scanning */
    }
  }
  return pids;
}

function chromeBin() {
  const candidates = [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/local/bin/google-chrome",
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) die("google-chrome is not installed; the harness drives the system Chrome binary");
  return found;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function vitePid(state) {
  const file = path.join(state, "vite.pid");
  if (!fs.existsSync(file)) return null;
  const pid = Number(fs.readFileSync(file, "utf8").trim());
  return Number.isInteger(pid) ? pid : null;
}

async function waitForHttp(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let last = "no response";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      const html = await response.text();
      if (response.ok && html.includes(`<title>${TITLE}</title>`)) return html;
      last = `HTTP ${response.status}`;
    } catch (error) {
      last = error.message;
    }
    await sleep(250);
  }
  throw new Error(`vite did not become ready at ${url} within ${timeoutMs}ms (${last}). See ${path.join(env("PLANT_VERIFY_DIR"), "vite.log")}`);
}

async function dump(page) {
  const buttons = await page.getByRole("button").allInnerTexts().catch(() => []);
  const headings = await page.getByRole("heading").allInnerTexts().catch(() => []);
  console.error("visible buttons: " + JSON.stringify(buttons));
  console.error("visible headings: " + JSON.stringify(headings));
}

async function withPage(browser, fn) {
  const context = browser.contexts()[0] || (await browser.newContext({ viewport: VIEWPORT }));
  const pages = context.pages();
  const page = pages.find((item) => item.url().startsWith(env("PLANT_URL"))) || pages[0] || (await context.newPage());
  page.setDefaultTimeout(ACTION_TIMEOUT);
  await page.setViewportSize(VIEWPORT);
  try {
    return await fn(page);
  } catch (error) {
    await dump(page);
    throw error;
  }
}

async function launchTemp(url) {
  const browser = await chromium.launch({
    executablePath: chromeBin(),
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--no-first-run"],
  });
  const page = await browser.newPage({ viewport: VIEWPORT });
  page.setDefaultTimeout(ACTION_TIMEOUT);
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "PlantAI", level: 1 }).waitFor();
    await page.getByRole("button", { name: "📚 Лавлах", exact: true }).waitFor();
    return { browser, page };
  } catch (error) {
    await dump(page).catch(() => {});
    await browser.close().catch(() => {});
    throw error;
  }
}

function assertOwnedPort(port, ancestor) {
  const listeners = listeningPids(port);
  if (listeners.length === 0) throw new Error(`nothing is listening on 127.0.0.1:${port}`);
  const owned = listeners.some((pid) => pid === ancestor || isDescendant(ancestor, pid));
  if (!owned) {
    throw new Error(
      `port ${port} is owned by pid ${listeners.join(",")}, not by the vite process recorded for this run (${ancestor}). ` +
        "Refusing to drive an instance this verification run did not start."
    );
  }
  return listeners;
}

async function cmdLaunch() {
  const { port, url, state } = config();
  fs.mkdirSync(state, { recursive: true });
  const existing = vitePid(state);
  if (existing && alive(existing)) {
    die(`vite pid ${existing} is already running for ${state}. Run cleanup, or choose a new RUN_ID and ports.`);
  }
  const listeners = listeningPids(port);
  if (listeners.length) die(`port ${port} is already in use by pid ${listeners.join(",")}`);

  const logPath = path.join(state, "vite.log");
  const logFd = fs.openSync(logPath, "a");
  const child = spawn(
    "npm",
    ["run", "dev", "--", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
    { cwd: APP_DIR, detached: true, stdio: ["ignore", logFd, logFd] }
  );
  child.unref();
  fs.closeSync(logFd);
  fs.writeFileSync(path.join(state, "vite.pid"), String(child.pid));

  try {
    await waitForHttp(url, 30000);
    assertOwnedPort(port, child.pid);
    const { browser } = await launchTemp(url);
    await browser.close();
  } catch (error) {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      /* already gone */
    }
    die(error.message || String(error));
  }
  console.log(`status=ready`);
  console.log(`url=${url}`);
  console.log(`pid=${child.pid}`);
  console.log(`port=${port}`);
  console.log(`log=${logPath}`);
  console.log(`heading=PlantAI`);
}

async function cmdDoctor() {
  const { port, url, state } = config();
  const pid = vitePid(state);
  if (!pid || !alive(pid)) die(`vite is not running for ${state}. Launch this run before doctor.`);
  try {
    assertOwnedPort(port, pid);
  } catch (error) {
    die(error.message);
  }
  const response = await fetch(url);
  const html = await response.text();
  if (!response.ok || !html.includes(`<title>${TITLE}</title>`)) {
    die(`GET ${url} did not return the PlantAI document (HTTP ${response.status})`);
  }
  const { browser, page } = await launchTemp(url);
  const heading = await page.getByRole("heading", { name: "PlantAI", level: 1 }).innerText();
  await browser.close();
  console.log("status=ok");
  console.log(`url=${url}`);
  console.log(`port=${port}`);
  console.log(`pid=${pid}`);
  console.log(`title=${TITLE}`);
  console.log(`heading=${heading.trim()}`);
  console.log(`state=${state}`);
}

async function waitForCdp(cdp, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let last = "closed";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${cdp}/json/version`);
      if (response.ok) return;
      last = `HTTP ${response.status}`;
    } catch (error) {
      last = error.message;
    }
    await sleep(200);
  }
  die(`Chrome remote debugging did not open on 127.0.0.1:${cdp} (${last})`);
}

async function connectDrive() {
  const { cdp, state } = config();
  const profile = path.join(state, "chrome-profile");
  const version = await fetch(`http://127.0.0.1:${cdp}/json/version`).catch(() => null);
  if (!version || !version.ok) {
    die("drive browser is not up. Run: node .cursor/skills/verify-plantai/scripts/drive.mjs open");
  }
  const listeners = new Set(listeningPids(cdp));
  const profilePids = pidsWithArg(profile);
  if (profilePids.length === 0 || !profilePids.some((pid) => listeners.has(pid))) {
    die(`CDP port ${cdp} is not the Chrome profile for ${state}. Refusing to drive another browser.`);
  }
  return chromium.connectOverCDP(`http://127.0.0.1:${cdp}`);
}

function locator(page, flags) {
  if (flags.selector) {
    let loc = page.locator(flags.selector);
    if (flags.nth !== undefined) loc = loc.nth(Number(flags.nth));
    return loc;
  }
  if (flags.text !== undefined && !flags.role) {
    let loc = page.getByText(flags.text, { exact: flags.exact !== "false" });
    if (flags.nth !== undefined) loc = loc.nth(Number(flags.nth));
    return loc;
  }
  if (!flags.role || flags.name === undefined) die("pass --role and --name, --text, or --selector");
  const options = { name: flags.name, exact: flags.exact !== "false" };
  let loc = page.getByRole(flags.role, options);
  if (flags.nth !== undefined) loc = loc.nth(Number(flags.nth));
  return loc;
}

async function resolveOne(page, flags) {
  if (flags.selector && flags.nth !== undefined) return locator(page, flags);
  const baseFlags = { ...flags };
  delete baseFlags.nth;
  const all = locator(page, baseFlags);
  const count = await all.count();
  if (count === 0) die(`no match for ${JSON.stringify(flags)}`);
  if (flags.nth !== undefined) {
    if (Number(flags.nth) >= count) die(`--nth ${flags.nth} is out of range (${count} matches)`);
    return all.nth(Number(flags.nth));
  }
  if (count > 1) die(`${count} matches for ${JSON.stringify(flags)}; pass --nth`);
  return all.first();
}

async function ensureOpenPage(reload) {
  const { cdp, state, url } = config();
  const profile = path.join(state, "chrome-profile");
  fs.mkdirSync(profile, { recursive: true });
  const up = await fetch(`http://127.0.0.1:${cdp}/json/version`).then((response) => response.ok).catch(() => false);
  if (!up) {
    const listeners = listeningPids(cdp);
    if (listeners.length) die(`CDP port ${cdp} is already in use by pid ${listeners.join(",")}`);
    const child = spawn(
      chromeBin(),
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--no-first-run",
        "--no-default-browser-check",
        `--remote-debugging-port=${cdp}`,
        `--user-data-dir=${profile}`,
        "--window-size=1280,900",
        "about:blank",
      ],
      { detached: true, stdio: "ignore" }
    );
    child.unref();
    await waitForCdp(cdp, 20000);
    fs.writeFileSync(path.join(state, "chrome.pid"), String(child.pid));
  }
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${cdp}`);
  const context = browser.contexts()[0] || (await browser.newContext({ viewport: VIEWPORT }));
  let page = context.pages()[0];
  if (!page) page = await context.newPage();
  page.setDefaultTimeout(ACTION_TIMEOUT);
  await page.setViewportSize(VIEWPORT);
  if (reload || !page.url().startsWith(url)) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "PlantAI", level: 1 }).waitFor();
  }
  return { browser, page };
}

async function cmdOpen() {
  const { port, state } = config();
  const pid = vitePid(state);
  if (!pid || !alive(pid)) die("vite is not running. Launch before open.");
  assertOwnedPort(port, pid);
  const { browser, page } = await ensureOpenPage(true);
  const heading = await page.getByRole("heading", { name: "PlantAI", level: 1 }).innerText();
  console.log("status=open");
  console.log(`url=${page.url()}`);
  console.log(`heading=${heading.trim()}`);
  console.log("guest=cleared-local-storage");
  void browser;
}

function killPid(pid, signal) {
  if (!pid || !alive(pid)) return;
  try {
    process.kill(-pid, signal);
  } catch {
    try {
      process.kill(pid, signal);
    } catch {
      /* already exited */
    }
  }
}

async function cmdClose() {
  const { state } = config();
  const profile = path.join(state, "chrome-profile");
  for (const pid of pidsWithArg(profile)) killPid(pid, "SIGTERM");
  await sleep(400);
  for (const pid of pidsWithArg(profile)) killPid(pid, "SIGKILL");
  console.log("status=closed");
  console.log(`profile=${profile}`);
}

async function cmdCleanup() {
  const { state } = config();
  const pid = vitePid(state);
  const profile = path.join(state, "chrome-profile");
  if (fs.existsSync(profile)) {
    for (const chromePid of pidsWithArg(profile)) killPid(chromePid, "SIGTERM");
  }
  killPid(pid, "SIGTERM");
  await sleep(500);
  if (fs.existsSync(profile)) {
    for (const chromePid of pidsWithArg(profile)) killPid(chromePid, "SIGKILL");
  }
  killPid(pid, "SIGKILL");
  fs.rmSync(state, { recursive: true, force: true });
  console.log("status=cleaned");
  console.log(`removed=${state}`);
  console.log(`artifacts=${ARTIFACTS}`);
}

async function drive(fn) {
  const browser = await connectDrive();
  try {
    return await withPage(browser, fn);
  } finally {
    // Do not call browser.close(): on a CDP connection that sends Browser.close
    // and kills the session. The process exits after the command so the socket drops.
    void browser;
  }
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);
  if (!command || command === "help") {
    die(
      "usage: drive.mjs <launch|doctor|open|click|fill|press|upload|expect|expect-absent|expect-role|expect-absent-role|expect-style|screenshot|snapshot|close|cleanup> [flags]",
      command ? 0 : 1
    );
  }
  if (command === "launch") return cmdLaunch();
  if (command === "doctor") return cmdDoctor();
  if (command === "open") return cmdOpen();
  if (command === "close") return cmdClose();
  if (command === "cleanup") return cmdCleanup();

  if (command === "click") {
    await drive(async (page) => {
      const loc = await resolveOne(page, flags);
      if (flags.position) {
        const [x, y] = flags.position.split(",").map((part) => Number(part.trim()));
        if (!Number.isFinite(x) || !Number.isFinite(y)) die("--position must be x,y");
        await loc.click({ position: { x, y } });
      } else {
        await loc.click();
      }
    });
    console.log("status=clicked");
    return;
  }
  if (command === "fill") {
    await drive(async (page) => {
      let loc;
      if (flags.placeholder !== undefined) {
        loc = page.getByPlaceholder(flags.placeholder, { exact: flags.exact !== "false" });
        const count = await loc.count();
        if (count !== 1) die(`${count} placeholders match ${JSON.stringify(flags.placeholder)}`);
      } else {
        loc = await resolveOne(page, flags);
      }
      if (flags.value === undefined) die("fill requires --value");
      await loc.fill(flags.value);
    });
    console.log(`status=filled`);
    return;
  }
  if (command === "press") {
    if (!flags.key) die("press requires --key");
    await drive(async (page) => {
      await page.keyboard.press(flags.key);
    });
    console.log(`status=pressed key=${flags.key}`);
    return;
  }
  if (command === "upload") {
    if (!flags.file) die("upload requires --file");
    const file = path.resolve(flags.file);
    if (!fs.existsSync(file)) die(`file not found: ${file}`);
    await drive(async (page) => {
      const input = page.locator('input[type="file"][accept="image/*"]:not([capture])');
      const count = await input.count();
      if (count !== 1) die(`${count} file inputs match the active tab; open one scan tab first`);
      await input.setInputFiles(file);
    });
    console.log(`status=uploaded file=${file}`);
    return;
  }
  if (command === "expect") {
    if (flags.text === undefined) die("expect requires --text");
    await drive(async (page) => {
      await page.getByText(flags.text, { exact: flags.exact !== "false" }).first().waitFor();
    });
    console.log(`status=visible text=${JSON.stringify(flags.text)}`);
    return;
  }
  if (command === "expect-absent") {
    if (flags.text === undefined) die("expect-absent requires --text");
    await drive(async (page) => {
      const count = await page.getByText(flags.text, { exact: flags.exact !== "false" }).count();
      if (count !== 0) die(`expected ${JSON.stringify(flags.text)} to be absent, found ${count}`);
    });
    console.log(`status=absent text=${JSON.stringify(flags.text)}`);
    return;
  }
  if (command === "expect-role") {
    await drive(async (page) => {
      await (await resolveOne(page, flags)).waitFor();
    });
    console.log(`status=visible role=${flags.role} name=${JSON.stringify(flags.name)}`);
    return;
  }
  if (command === "expect-absent-role") {
    if (!flags.role || flags.name === undefined) die("expect-absent-role requires --role and --name");
    await drive(async (page) => {
      const count = await page.getByRole(flags.role, { name: flags.name, exact: flags.exact !== "false" }).count();
      if (count !== 0) die(`expected role ${flags.role} ${JSON.stringify(flags.name)} to be absent, found ${count}`);
    });
    console.log(`status=absent role=${flags.role} name=${JSON.stringify(flags.name)}`);
    return;
  }
  if (command === "expect-style") {
    if (!flags.prop || flags.value === undefined) die("expect-style requires --prop and --value");
    await drive(async (page) => {
      const loc = await resolveOne(page, flags);
      const actual = await loc.evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), flags.prop);
      if (actual.trim() !== flags.value) die(`style ${flags.prop}=${JSON.stringify(actual.trim())}, expected ${JSON.stringify(flags.value)}`);
      console.log(`status=style ${flags.prop}=${actual.trim()}`);
    });
    return;
  }
  if (command === "screenshot") {
    if (!flags.path) die("screenshot requires --path");
    const dest = path.resolve(flags.path);
    if (!dest.startsWith(ARTIFACTS + path.sep)) die(`screenshot path must be under ${ARTIFACTS}`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await drive(async (page) => {
      await page.screenshot({ path: dest });
    });
    console.log(`status=screenshot path=${dest} bytes=${fs.statSync(dest).size}`);
    return;
  }
  if (command === "snapshot") {
    if (!flags.path) die("snapshot requires --path");
    const dest = path.resolve(flags.path);
    if (!dest.startsWith(ARTIFACTS + path.sep)) die(`snapshot path must be under ${ARTIFACTS}`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await drive(async (page) => {
      let snap = "";
      if (typeof page.locator("body").ariaSnapshot === "function") {
        snap = await page.locator("body").ariaSnapshot();
      } else {
        snap = await page.locator("body").innerText();
      }
      fs.writeFileSync(dest, snap);
    });
    console.log(`status=snapshot path=${dest} bytes=${fs.statSync(dest).size}`);
    return;
  }
  die(`unknown command ${command}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => die(error.stack || error.message || String(error)));
