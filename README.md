# QoreWitness

QoreWitness seals the video of the cameras you already own, so that you can later prove a recording is authentic and when it was made.

[![test](https://github.com/fnoufnou/qorewitness/actions/workflows/test.yml/badge.svg)](https://github.com/fnoufnou/qorewitness/actions/workflows/test.yml)
[![release](https://img.shields.io/github/v/tag/fnoufnou/qorewitness?sort=semver&label=release)](https://github.com/fnoufnou/qorewitness/tags)
[![image](https://img.shields.io/badge/image-ghcr.io%2Ffnoufnou%2Fqorewitness-2496ED?logo=docker&logoColor=white)](https://github.com/fnoufnou/qorewitness/pkgs/container/qorewitness)
[![license](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
[![Built on QoreChain](https://build.qorechain.io/badge/qorewitness.svg)](https://build.qorechain.io/p/qorewitness)
![network](https://img.shields.io/badge/QoreChain-testnet%20diana-orange)

![QoreWitness: post-quantum seals for home camera footage](docs/assets/qorewitness-featured.png)

Video used to settle an argument. Now that anyone can edit or generate convincing footage in minutes, a clip on its own proves less and less. QoreWitness is a small open-source program that runs next to your camera and continuously seals what it records. It takes a digital fingerprint of the footage, signs it and timestamps it on [QoreChain](https://qorechain.io), a blockchain whose smart contracts can check quantum-resistant signatures. The video itself never leaves your home. When you need to show a recording to someone, they can check in their own browser that it is the untouched original, without having to trust you or us.

**Status:** beta. QoreWitness currently runs on the QoreChain test network (qorechain-diana) only. The test network can be reset, so please do not rely on it as your only evidence yet.

- Website and setup guide: https://qorewitness.fnoufnou.com
- Check a recording: [QoreWitness Verify](https://qorewitness.fnoufnou.com/verifier.html)
- The jury video (2:58, the product and the chain at work): https://youtu.be/R8tXUFyxyls
- A short film about the idea: https://youtu.be/RSHszgfsqm8

## How it works

A recorder on a small always-on computer (a Raspberry Pi, a NAS or a home server) reads the stream of your camera and cuts it into short clips. It fingerprints every clip as it is written and links each clip to the one before it, so that a missing, swapped or re-recorded clip always shows. At a regular interval the camera's own key signs the collected fingerprints, and a smart contract on QoreChain checks that signature and stores the result together with the time. Next to your recordings QoreWitness keeps a small receipt for each of those records.

To prove a recording, you share the clip together with its receipt, or one evidence file from the dashboard that holds both. The person who receives it opens QoreWitness Verify, which recomputes the fingerprints, follows them to the record on the blockchain and gives one plain answer: original, or changed after sealing.

The signatures use ML-DSA-87 ([NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)), an algorithm designed to stay secure when large quantum computers arrive. That matters here because evidence may be needed many years after it was recorded, and a seal is only worth something for as long as its signature cannot be forged.

The full design is in [docs/SPEC.md](docs/SPEC.md), and what a seal does and does not prove is in [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).

## Install

You need a camera that offers an RTSP or ONVIF stream ([which cameras work](docs/CAMERAS.md)) and a 64-bit Linux machine on your home network, for example a Raspberry Pi with Raspberry Pi OS Lite, or any machine with Debian or Ubuntu. Docker Desktop on Windows and macOS and Docker Compose on a NAS are described in the setup guide.

```bash
curl -fsSL https://raw.githubusercontent.com/fnoufnou/qorewitness/v0.6.0-beta.12/install.sh | bash
```

The installer sets up Docker when it is missing, starts QoreWitness and prints the address of your dashboard with a pairing code. Everything after that happens in the browser on your phone or laptop: you choose a password, QoreWitness finds the cameras on your network and shows you a picture so you know you picked the right one, and sealing starts. Keys and the blockchain account are created for you in the background, and during the beta the network fees are covered, so you need no wallet and no tokens. You are welcome to read [install.sh](install.sh) before you run it.

The step-by-step guide, other stream types and the settings for the dashboard port and for how long recordings are kept are in [docs/INSTALL.md](docs/INSTALL.md).

## Verify a recording

- In the browser: open [QoreWitness Verify](https://qorewitness.fnoufnou.com/verifier.html) and drop in the evidence file, or a clip together with its receipt. The page is a single HTML file that reads the blockchain directly, and you can build it yourself with `pnpm build:verifier`.
- On the command line: `pnpm tsx scripts/verify-receipt.ts <receipt> <file>`.
- Without any QoreWitness code: `python3 tools/verify_receipt.py <receipt> <file>` uses only the Python standard library.

## How QoreWitness compares

Proving that a file existed at a certain time is an old idea, known as [trusted timestamping](https://en.wikipedia.org/wiki/Trusted_timestamping). A few related projects are worth knowing, and QoreWitness builds on the same thinking.

- [OpenTimestamps](https://github.com/opentimestamps) anchors the fingerprint of a file in the Bitcoin blockchain. It proves that one file existed, one file at a time, and you have to remember to stamp it yourself.
- [C2PA](https://c2pa.org), the standard behind the [Content Authenticity Initiative](https://en.wikipedia.org/wiki/Content_Authenticity_Initiative), lets a camera or an app sign a photo or video at the moment of capture. It needs a camera or app that was built for it. [Truepic](https://www.truepic.com) offers this as a commercial service.

QoreWitness is made for continuous video from ordinary cameras. It works with the cameras people already own, it seals by itself around the clock, it links every clip to the one before so that gaps and swaps show, and its signatures are quantum-resistant and checked by the blockchain itself.

## Contract rules

- Anchors are immutable. There is no contract owner and no upgrade path.
- Devices belong to the account that registered them. Register: the owner key and the new device key sign (proof of possession). Revoke: the owner key signs. Revoke is final: a revoked device id cannot come back. Rotate: the old and the new device key sign. A nonce per owner stops replays.
- Anchor: only the owner account can send it, and the current device key must sign. Anchors from a revoked device or with an old key fail.
- Windows per (owner, device) must move forward and must not overlap. A later anchor cannot fill a gap in the past.
- Since v4, each window commits to the previous root of its camera, and each segment to the previous segment. A removed, replaced or re-recorded piece breaks the chain. Gaps are stored on chain.
- Since v4, the camera signs the hash of a recent block: the root was signed after that block and anchored before the anchor block.
- A window must end before the block time (120 s skew allowed).
- Every signed message is domain-separated: tag, chain ID, registry address, owner, device and the action data.
- `verifyAnchor(owner, device, windowStart, segmentHash, index, path)` gives a third party one answer: found, included, anchor time, signing key and version, device status now. It never reverts.
- `requirePossessionProof`: the owner key must have a proof of possession on chain.

Deployed addresses, measured costs and the security drills we ran on the testnet are in [docs/TESTNET.md](docs/TESTNET.md).

## Quick start for developers

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm test                 # 412 tests: 345 node tests and 67 Solidity fuzz, invariant and unit tests (precompile mocks)
pnpm test:fuzz            # deep profile: 4,096 runs per fuzz test, invariants 256 runs x depth 100
pnpm test:coverage        # line and statement coverage of the contracts
pnpm probe:pqc:fuzz       # 300 mutated inputs against the live pqcVerify, no key, no transaction
pnpm probe:registry       # gated on the real camera signature, then forged and replayed seals simulated against the live registry v4
pnpm typecheck
pnpm probe:pqc            # live ML-DSA-87 checks against the testnet precompile, no funds needed
```

The contract tests run on the Hardhat simulated chain, which has no QoreChain precompiles. So they use a mock of `pqcVerify` and `pqcKeyStatus` ([contracts/test/PqcMocks.sol](contracts/test/PqcMocks.sol)). The mock checks our logic and the exact signed message bytes. It does not check real ML-DSA-87. Real ML-DSA-87 checks run against the live precompile: `pnpm probe:pqc` (valid signatures pass, changed, short and wrong-message signatures fail), every live seal, and the forged-signature attacks of the Q-Day Drill dry run, which reverted on chain. Details: [contracts/README.md](contracts/README.md).

CI runs the install, the type check, the tests, a reproducible build of QoreWitness Verify and a site link check on every push and pull request ([.github/workflows/test.yml](.github/workflows/test.yml)). The image workflow publishes a release image only after the tests pass.

Deploy to testnet (needs a funded testnet account, see [.env.example](.env.example)):

```bash
pnpm window register      # once: register the ML-DSA-87 key
pnpm window open          # open an unscoped EVM window (deploys need one)
pnpm deploy:testnet
QORE_ALLOWED_TARGETS=<registry> QORE_WINDOW_TXS=20 pnpm window open   # scoped window
pnpm device keygen keys/front-door.key
QORE_REGISTRY=<registry> pnpm device register front-door
QORE_REGISTRY=<registry> pnpm tsx --env-file=.env scripts/anchor-files.ts front-door <file...>
```

Create the account with `scripts/new-account.ts` (mnemonic). Do not use the `PRIVATE_KEY` path for a real account. The SDK derives its ML-DSA key from the ECDSA key (see [docs/TESTNET_FINDINGS.md](docs/TESTNET_FINDINGS.md)).

## Repository

| Path | Content |
|---|---|
| [contracts/](contracts/) | `AnchorRegistry`, `DeviceRegistry`, `MerkleSha256`, `QorePqc` (safe precompile wrappers), test mocks. Which source runs at which address: [contracts/README.md](contracts/README.md) |
| [src/core/](src/core/) | Merkle tree, signed messages and receipt checks, shared by agent, CLI and browser verifier |
| [src/agent/](src/agent/) | Agent: segment watcher, windows, device key, ML-DSA signing, scoped EVM window renewal, receipts |
| [src/setup/](src/setup/) | Setup steps shared by the terminal and the browser setup (idempotent, chain access behind an interface) |
| [src/web/](src/web/) | Web server: pairing and auth, setup wizard, camera test, free beta fee sponsor client, dashboard, evidence file (`evidence.ts`, `certificate.ts`) |
| [services/sponsor/](services/sponsor/) | Free beta fee sponsor: tops up owner accounts with test QOR (testnet only) |
| [web/verifier/](web/verifier/) | QoreWitness Verify, the browser verifier (single HTML file after `pnpm build:verifier`, reproducible) |
| [web/site/](web/site/) | The generated website (see [web/site/README.md](web/site/README.md)) |
| [tools/](tools/) | Python verifier, standard library only |
| [deploy/](deploy/) | Docker entrypoint, recorder (ffmpeg) and agent systemd units, per-camera config, sponsor service |
| [ignition/](ignition/) | Hardhat Ignition deploy module for the registry |
| [scripts/](scripts/) | Device CLI, EVM window helper, anchor and verify CLIs, live precompile probes, drills, site and verifier builds |
| [test/](test/) | 412 tests. 345 node tests: contracts with precompile mocks, agent, setup, dashboard, sponsor, installer, verifier, live probe logic (Hardhat 3, node:test, viem). 67 Solidity tests in [test/solidity/](test/solidity/): 52 fuzz tests, 6 invariants, 9 unit tests |

### Docs

- [docs/SPEC.md](docs/SPEC.md): receipt format, signed messages and verification rules.
- [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md): claims, attackers, controls and residual risks.
- [docs/INSTALL.md](docs/INSTALL.md) and [docs/CAMERAS.md](docs/CAMERAS.md): install step by step, and which cameras work.
- [docs/TESTNET.md](docs/TESTNET.md): deployed contracts, accounts, costs and drills on the test network.
- [docs/TESTING.md](docs/TESTING.md) and [docs/LIVE_PROBES.md](docs/LIVE_PROBES.md): what the tests cover, and read-only checks against the live network.
- [docs/AUDIT.md](docs/AUDIT.md): four automated QCAI audit rounds, each finding mapped to a fix, a test or a reason. Reports in [docs/audit/](docs/audit/).
- [docs/TESTNET_FINDINGS.md](docs/TESTNET_FINDINGS.md) and [docs/CUSTODY_DRILL.md](docs/CUSTODY_DRILL.md): what we learned on the testnet, and attacks on the footage itself.
- [docs/SPONSOR.md](docs/SPONSOR.md) and [docs/AGENT_KEY.md](docs/AGENT_KEY.md): the fee sponsor of the beta, and the design for an offline owner key.
- [SECURITY.md](SECURITY.md): how to report a vulnerability. [CHANGELOG.md](CHANGELOG.md): every change. [AI_USAGE.md](AI_USAGE.md): how AI was used.
- QoreWitness started as an entry in the QoreChain Developer Fest of 2026. The guide for its jurors is [JUDGES.md](JUDGES.md).

## Legal limits

A blockchain anchor is not an eIDAS qualified timestamp. A court weighs it as ordinary evidence. It shows that a file existed at a time. It does not show who recorded it or that the camera told the truth. Keep the original files, the receipts and a record of how you handled them.

## Credits

- QoreChain kits: `@qorechain/pqc`, `@qorechain/sdk`, `@qorechain/evm`. The project started from the `create-qorechain-dapp` Hardhat template (0.12.0, `npx create-qorechain-dapp`). The Hardhat setup and the EVM window helper (`scripts/window.ts`, `pnpm window`) come from that template. The QCAI Contract Auditor ran the audit rounds.
- Open source in the code: viem, Hardhat 3 and its Nomic Foundation plugins, forge-std 1.16.2 (Solidity test helpers, MIT or Apache-2.0, tests only), `@noble/hashes`, `@noble/post-quantum` (through `@qorechain/pqc`), `@scure/base`, `@cosmjs/stargate`, esbuild (builds QoreWitness Verify), tsx and TypeScript.
- Open source in the Docker image: Node.js 22 (`node:22.21.1-bookworm-slim`, Debian bookworm), ffmpeg (the recorder), tini.
- Fonts: IBM Plex Sans and IBM Plex Mono (SIL Open Font License, [web/site/fonts/LICENSE-IBM-Plex.txt](web/site/fonts/LICENSE-IBM-Plex.txt)).
- Optional for the Python verifier: pycryptodome.

See [AI_USAGE.md](AI_USAGE.md) for how AI was used.

## Licence

Apache-2.0. See [LICENSE](LICENSE).
