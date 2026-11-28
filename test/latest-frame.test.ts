import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { dataPaths, ensureDirs } from "../src/setup/steps.js";
import { issueSession, sessionSecret, setPassword } from "../src/web/auth.js";
import { latestFrame } from "../src/web/camera.js";
import { createHandler } from "../src/web/server.js";
import type { Wizard } from "../src/web/wizard.js";

// Pieter, 28 Nov: show a still of the camera on the dashboard.
const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(200, 1)]);

function get(port: number, path: string, cookie: string) {
  return new Promise<{ code: number; type: string; body: Buffer }>((ok, fail) => {
    const req = request({ host: "127.0.0.1", port, path, headers: { host: "192.168.1.50:8080", cookie: `qw_session=${encodeURIComponent(cookie)}` } }, (res) => {
      const parts: Buffer[] = [];
      res.on("data", (c: Buffer) => parts.push(c));
      res.on("end", () => ok({ code: res.statusCode ?? 0, type: String(res.headers["content-type"]), body: Buffer.concat(parts) }));
    });
    req.on("error", fail);
    req.end();
  });
}

describe("dashboard: latest picture", () => {
  it("takes one JPEG from the newest finished clip, not the one being written", { skip: !hasFfmpeg && "no ffmpeg here" }, async () => {
    const dir = mkdtempSync(join(tmpdir(), "qw-frame-"));
    assert.equal(await latestFrame(dir), undefined, "no clips yet");
    const make = (name: string) => spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=size=320x240:rate=5", "-t", "1", "-c:v", "libx264", "-pix_fmt", "yuv420p", join(dir, name)]);
    make("seg_20261128T120000Z.mp4");
    assert.equal(await latestFrame(dir), undefined, "one clip is the one being written");
    make("seg_20261128T120100Z.mp4");
    writeFileSync(join(dir, "seg_20261128T120200Z.mp4"), "still being written");
    const jpeg = await latestFrame(dir);
    assert.ok(jpeg && jpeg[0] === 0xff && jpeg[1] === 0xd8, "a JPEG");
  });

  it("the dashboard shows it, and /latest.jpg needs a login", async () => {
    const paths = dataPaths(mkdtempSync(join(tmpdir(), "qw-frame-box-")));
    ensureDirs(paths);
    setPassword(paths.uiDir, "a long enough password");
    writeFileSync(paths.done, new Date().toISOString());
    writeFileSync(paths.cameraEnv, "QW_DEVICE=cam\nQW_STREAM_URL=rtsp://u:p@192.168.1.20:554/stream1\n", { mode: 0o600 });
    const seg = join(paths.data, "cam", "segments");
    mkdirSync(seg, { recursive: true });
    for (const m of ["00", "01", "02"]) writeFileSync(join(seg, `seg_20261128T12${m}00Z.mp4`), "x");
    const asked: string[] = [];
    const server = createServer(createHandler({ paths, wizard: {} as unknown as Wizard, appDir: process.cwd(), frame: async (d) => (asked.push(d), JPEG) }));
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    const port = (server.address() as AddressInfo).port;
    try {
      const cookie = issueSession(sessionSecret(paths.uiDir)!, Date.now());
      const page = await get(port, "/", cookie);
      assert.match(page.body.toString(), /<img class="snap" src="\/latest\.jpg" alt="Latest picture from your camera"/);
      const img = await get(port, "/latest.jpg", cookie);
      assert.equal(img.code, 200);
      assert.equal(img.type, "image/jpeg");
      assert.deepEqual(img.body, JPEG);
      assert.deepEqual(asked, [seg]);
      assert.notEqual((await get(port, "/latest.jpg", "")).code, 200, "no picture without a login");
    } finally {
      server.close();
    }
  });
});
