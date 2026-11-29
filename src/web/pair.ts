/**
 * `pair` command: creates the first-run pairing token and code (once) and prints
 * the setup link and the code for a person. With --machine (install.sh) it prints
 * two lines, token=... and code=... . After the owner has set a password it says
 * so and prints nothing secret ("claimed" with --machine).
 * Runs in the ui container: docker compose run --rm -T ui pair [--new-password] [--machine]
 */
import { rmSync } from "node:fs";
import { join } from "node:path";
import { dataPaths, ensureDirs } from "../setup/steps.js";
import { ensurePairing } from "./auth.js";
import { pairText } from "./pair-text.js";

const p = dataPaths();
ensureDirs(p);
// --new-password: forget the dashboard password (and every session). Camera, keys and account stay.
if (process.argv.includes("--new-password")) rmSync(join(p.uiDir, "auth.json"), { force: true });
const { pairing } = ensurePairing(p.uiDir);
process.stdout.write(pairText(pairing, process.argv.includes("--machine"), process.env.QW_UI_PUBLIC_URL));
