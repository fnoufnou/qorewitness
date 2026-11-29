/**
 * "Is there a newer QoreWitness?" The box reads one small file from the site
 * (version.json, written by scripts/build-site-preview.mjs) once a day, and when the
 * owner presses "Check for updates". Only the version number is taken from that
 * file. The update commands are built here from fixed templates, so the file can
 * never put its own command on the dashboard.
 *
 * The box does not update itself: that needs full Docker access (the same as root)
 * and is on the roadmap. The owner copies one command instead.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const UPDATE_URL = "https://qorewitness.fnoufnou.com/version.json";
export const UPDATE_EVERY_MS = 24 * 3600_000;
const REPO_RAW = "https://raw.githubusercontent.com/fnoufnou/qorewitness";

const VERSION = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})(?:-(alpha|beta|rc)\.(\d{1,4}))?$/;
const STAGE: Record<string, number> = { alpha: 0, beta: 1, rc: 2 };

/** Sort key: 0.6.0-beta.8 < 0.6.0-beta.10 < 0.6.0-rc.1 < 0.6.0. Undefined when not a version. */
function key(v: string): number[] | undefined {
  const m = VERSION.exec(v.trim());
  if (!m) return undefined;
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ? STAGE[m[4]] : 9, m[5] ? Number(m[5]) : 0];
}

/** True when `latest` is a newer version than `current`. False for anything that is not a version. */
export function isNewer(latest: string, current: string): boolean {
  const a = key(latest);
  const b = key(current);
  if (!a || !b) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

/** The version of this box, from its package.json. */
export function currentVersion(appDir: string): string {
  try {
    const v = String((JSON.parse(readFileSync(join(appDir, "package.json"), "utf8")) as { version?: string }).version ?? "");
    return key(v) ? v : "unknown";
  } catch {
    return "unknown";
  }
}

/** Reads the newest version from the site. Undefined when the site does not answer or the file is not right. */
export async function fetchLatestVersion(url = UPDATE_URL, timeoutMs = 5000, f: typeof fetch = fetch): Promise<string | undefined> {
  const res = await f(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: "application/json" } });
  if (!res.ok) return undefined;
  const text = await res.text();
  if (text.length > 4096) return undefined;
  const v = (JSON.parse(text) as { version?: unknown }).version;
  return typeof v === "string" && key(v) ? v : undefined;
}

/**
 * The commands for this kind of install. installer: set up with install.sh (Raspberry Pi, Linux,
 * home server), which writes QW_UI_PUBLIC_URL. Otherwise the Compose paste (NAS, Windows, Mac).
 * windows: the box runs on Windows, so PowerShell needs curl.exe (plain curl is another command there).
 */
export function updateCommands(version: string, installer: boolean, windows = false): string[] {
  if (!key(version)) return [];
  const tag = `v${version}`;
  if (installer) return [`curl -fsSL ${REPO_RAW}/${tag}/install.sh | bash -s -- --yes`];
  return [`${windows ? "curl.exe" : "curl"} -fsSLO ${REPO_RAW}/${tag}/docker-compose.yml`, `docker compose up -d`];
}

/**
 * True when the box runs on Windows, as far as we can tell from inside Docker: the
 * dashboard is open on this computer itself (localhost, which only Docker Desktop
 * setups use) in a Windows browser. A NAS opened from a Windows laptop is not Windows.
 */
export function runsOnWindows(host: string | undefined, userAgent: string | undefined): boolean {
  const name = (host ?? "").replace(/:\d+$/, "").replace(/^\[|\]$/g, "").toLowerCase();
  const local = name === "localhost" || name === "127.0.0.1" || name === "::1";
  return local && /\bWindows NT\b/.test(userAgent ?? "");
}

export interface UpdateView {
  current: string;
  latest?: string;
  checkedAt?: number;
  /** The on-demand check just ran: "latest" or "failed". */
  result?: "latest" | "failed";
  installer: boolean;
  /** Docker Desktop on Windows (see runsOnWindows): show curl.exe. */
  windows?: boolean;
}
