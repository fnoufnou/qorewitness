import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { dataPaths, ensureDirs } from "../src/setup/steps.js";
import { csrfToken, issueSession, sessionSecret, setPassword } from "../src/web/auth.js";
import { createHandler } from "../src/web/server.js";
import { currentVersion, fetchLatestVersion, isNewer, runsOnWindows, updateCommands } from "../src/web/update.js";
import type { Wizard } from "../src/web/wizard.js";

// owner, 28 Nov: check for updates once a day and on demand, show one command to update.
describe("update check (src/web/update.ts)", () => {
  it("orders versions, betas before the release", () => {
    assert.ok(isNewer("0.6.0-beta.9", "0.6.0-beta.8"));
    assert.ok(isNewer("0.6.0-beta.10", "0.6.0-beta.9"), "numbers, not text");
    assert.ok(isNewer("0.6.0", "0.6.0-beta.9"));
    assert.ok(isNewer("0.6.0-rc.1", "0.6.0-beta.12"));
    assert.ok(!isNewer("0.6.0-beta.8", "0.6.0-beta.8"));
    assert.ok(!isNewer("0.6.0-beta.7", "0.6.0-beta.8"));
    assert.ok(!isNewer("0.7.0; rm -rf /", "0.6.0"), "not a version");
    assert.ok(!isNewer("0.7.0", "unknown"));
  });

  it("builds the commands itself from the version (the site file gives only a number)", () => {
    assert.deepEqual(updateCommands("0.6.0-beta.9", true), ["curl -fsSL https://raw.githubusercontent.com/fnoufnou/qorewitness/v0.6.0-beta.9/install.sh | bash -s -- --yes"]);
    assert.deepEqual(updateCommands("0.6.0-beta.9", false), ["curl -fsSLO https://raw.githubusercontent.com/fnoufnou/qorewitness/v0.6.0-beta.9/docker-compose.yml", "docker compose up -d"]);
    assert.deepEqual(updateCommands("$(reboot)", true), []);
    assert.equal(updateCommands("0.6.0-beta.9", false, true)[0], "curl.exe -fsSLO https://raw.githubusercontent.com/fnoufnou/qorewitness/v0.6.0-beta.9/docker-compose.yml");
    assert.match(updateCommands("0.6.0-beta.9", true, true)[0], /^curl -fsSL /, "the installer runs on Linux");
  });

  it("knows Windows only when the dashboard is open on the box itself (Pieter, 29 Nov)", () => {
    const win = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0";
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Safari/605.1.15";
    assert.ok(runsOnWindows("localhost:8080", win));
    assert.ok(runsOnWindows("127.0.0.1:8080", win));
    assert.ok(runsOnWindows("[::1]:8080", win));
    assert.ok(!runsOnWindows("localhost:8080", mac));
    assert.ok(!runsOnWindows("192.168.1.50:8080", win), "a NAS seen from a Windows laptop");
    assert.ok(!runsOnWindows(undefined, win));
  });

  it("reads version.json and refuses anything else", async () => {
    const fake = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;
    assert.equal(await fetchLatestVersion("x", 1000, fake('{"version":"0.6.0-beta.9"}')), "0.6.0-beta.9");
    assert.equal(await fetchLatestVersion("x", 1000, fake('{"version":"0.6.0-beta.9 && curl evil"}')), undefined);
    assert.equal(await fetchLatestVersion("x", 1000, fake("{}", 404)), undefined);
    assert.equal(await fetchLatestVersion("x", 1000, fake(`{"version":"0.6.0","x":"${"a".repeat(5000)}"}`)), undefined, "too large");
    assert.match(currentVersion(process.cwd()), /^\d+\.\d+\.\d+/);
  });

  it("the dashboard shows the update and the button checks again", async () => {
    const paths = dataPaths(mkdtempSync(join(tmpdir(), "qw-upd-")));
    ensureDirs(paths);
    setPassword(paths.uiDir, "a long enough password");
    writeFileSync(paths.done, new Date().toISOString());
    writeFileSync(paths.cameraEnv, "QW_DEVICE=cam\nQW_STREAM_URL=rtsp://u:p@192.168.1.20:554/stream1\n", { mode: 0o600 });
    mkdirSync(join(paths.data, "cam", "receipts"), { recursive: true });
    const app = mkdtempSync(join(tmpdir(), "qw-upd-app-"));
    writeFileSync(join(app, "package.json"), JSON.stringify({ version: "0.6.0-beta.8" }));
    let latest = "0.6.0-beta.8";
    let asked = 0;
    const server = createServer(createHandler({ paths, wizard: {} as unknown as Wizard, appDir: app, latestVersion: async () => (asked++, latest) }));
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    const port = (server.address() as AddressInfo).port;
    const secret = sessionSecret(paths.uiDir)!;
    const session = issueSession(secret, Date.now());
    const call = (method: string, path: string, body = "") => new Promise<{ code: number; location?: string; text: string }>((ok, fail) => {
      const req = request({ host: "127.0.0.1", port, path, method, headers: { host: "192.168.1.50:8080", origin: "http://192.168.1.50:8080", cookie: `qw_session=${encodeURIComponent(session)}`, "content-type": "application/x-www-form-urlencoded" } }, (res) => {
        let text = "";
        res.on("data", (c: Buffer) => (text += c));
        res.on("end", () => ok({ code: res.statusCode ?? 0, location: res.headers.location, text }));
      });
      req.on("error", fail);
      req.end(body);
    });
    try {
      const p1 = await call("GET", "/");
      assert.match(p1.text, /QoreWitness 0\.6\.0-beta\.8/);
      assert.match(p1.text, /Check for updates/);
      assert.doesNotMatch(p1.text, /is available/);
      await call("GET", "/");
      assert.equal(asked, 1, "once a day, not on every page load");
      latest = "0.6.0-beta.9";
      const r = await call("POST", "/update/check", `_csrf=${encodeURIComponent(csrfToken(secret, session))}`);
      assert.equal(r.code, 303);
      assert.equal(r.location, "/?update=latest");
      assert.equal(asked, 2, "the button asks now");
      const p2 = await call("GET", "/?update=latest");
      assert.match(p2.text, /QoreWitness 0\.6\.0-beta\.9 is available\./);
      assert.match(p2.text, /v0\.6\.0-beta\.9\/docker-compose\.yml/, "no installer on this box: the Compose commands");
      assert.doesNotMatch(p2.text, /You have the latest version/);
      // Owner, 29 Nov: the answer shows at the top, in green and bold.
      latest = "0.6.0-beta.8";
      assert.equal((await call("POST", "/update/check", `_csrf=${encodeURIComponent(csrfToken(secret, session))}`)).location, "/?update=latest");
      const p3 = await call("GET", "/?update=latest");
      const top = p3.text.indexOf("You have the latest version.");
      assert.ok(top > 0 && top < p3.text.indexOf("Latest seals"), "the banner sits above the dashboard");
      assert.match(p3.text, /<div class="status ok" role="status"><span class="dot"><\/span><div><strong>You have the latest version\.<\/strong>/);
      assert.match(p3.text, /<strong style="color:var\(--ok\)">You have the latest version\.<\/strong>/);
      assert.doesNotMatch((await call("GET", "/")).text, /You have the latest version/, "only right after the check");
    } finally {
      server.close();
    }
  });
});
