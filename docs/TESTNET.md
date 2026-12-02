# QoreWitness on the QoreChain testnet

Deployments, accounts, costs and drills on qorechain-diana (EVM chain ID 9800). The explorer links below open on Testnet (https://explore.qore.network/?network=testnet).

## Contracts and accounts

The QoreChain PQC precompiles (`pqcVerify`, `pqcKeyStatus`) are not active on mainnet yet, so QoreWitness runs on the testnet only.

| What | Address |
|---|---|
| Registry v4 (14 Nov, chained windows, time bound on both sides, live) | [0xa1378D6558B32e1f8d37b68cf90e3C93839Da365](https://explore.qore.network/address/0xa1378D6558B32e1f8d37b68cf90e3C93839Da365?network=testnet) |
| Registry v3 (12 Nov, audit fixes, Q-Day Drill) | [0x238A1D989c1f0561d4DD51d4B322C491A5cb1CD2](https://explore.qore.network/address/0x238A1D989c1f0561d4DD51d4B322C491A5cb1CD2?network=testnet) |
| Registry v2 (9 to 12 Nov, devices, rotation, `verifyAnchor`) | [0x1854EeE2A659F4f39A05d5832cceC405E8045336](https://explore.qore.network/address/0x1854EeE2A659F4f39A05d5832cceC405E8045336?network=testnet) |
| Registry v1 (9 Nov, anchors by account key) | [0xA73d4347b50C2A373533915d698Bf03a01c65aAF](https://explore.qore.network/address/0xA73d4347b50C2A373533915d698Bf03a01c65aAF?network=testnet) |
| Owner and agent account of the live camera | `qor16mrtm7l9v77wwvvsw7ycqqs9mu9h3jjj0785k7` ([0xD6C6bDfBE567BcE731907789800205Df0B78ca52](https://explore.qore.network/address/0xD6C6bDfBE567BcE731907789800205Df0B78ca52?network=testnet)) |
| Owner of the test camera (sample clip on the site) | `qor1j2shg2wadqw3eg8dafw0uh3env49y2qx7en2tl` ([0x92a17429Dd681d1CA0EDeA5Cfe5E399B2a522806](https://explore.qore.network/address/0x92a17429Dd681d1CA0EDeA5Cfe5E399B2a522806?network=testnet)) |
| Free beta fee sponsor | `qor10u3hsshqhe0w9sp39p2nar6qrv5dph9uc428gc` ([0x7f237842e0be5ee2c03128553e8f401b28d0dcbc](https://explore.qore.network/address/0x7f237842e0be5ee2c03128553e8f401b28d0dcbc?network=testnet)) |

- A home camera records 60-second segments. The agent anchors every 10-minute window. It used v2 from 9 Nov, v3 from 12 Nov and v4 since 14 Nov 2026.
- Source of the live v4: commit `6fccf05`, flattened in [docs/audit/AnchorRegistry.v4.flat.sol](audit/AnchorRegistry.v4.flat.sol). Its bytecode matches the live contract. `contracts/` on main has one later change in `QorePqc.keyStatus` that ships with the next deployment. Which source runs at which address: [contracts/README.md](../contracts/README.md).
- Threat model: what QoreWitness claims and does not claim, its design goal, attackers and controls: [docs/THREAT_MODEL.md](THREAT_MODEL.md).
- Audit: four QCAI audit rounds, each finding with its fix, test or reason, and a map of every PQC precompile call with its tests: [docs/AUDIT.md](AUDIT.md).
- Gas and tx hashes: [docs/TESTNET_FINDINGS.md](TESTNET_FINDINGS.md). One anchor costs about 0.0457 test QOR (about 406,000 gas). The owner account also opens an EVM window (0.1 test QOR) about every 7 hours. Explorers show about 0.104 QOR per anchor. That is the maximum fee. The chain charges less.
- Free beta: a sponsor service refills the test QOR that beta cameras use ("Free beta: we cover the network fees"). Test tokens only: [docs/SPONSOR.md](SPONSOR.md). A paid Hands-off plan (USD 10 or EUR 9 per camera per month) is planned for the QoreChain main network.
- Save evidence: the dashboard makes one ZIP for a time range (original clips, receipts, a printable `certificate.html`, `HOW-TO-CHECK.txt`). This ZIP is the "evidence file". Open [QoreWitness Verify](https://qorewitness.fnoufnou.com/verifier.html) (or the local copy `../web/verifier/dist/index.html`), press Choose files and pick it (or drop it). You get one plain verdict (green, orange or red), what it proves and cannot prove, and a print button.
- Verify a segment: open QoreWitness Verify and choose (or drop) the video and its receipt together. Or run `pnpm tsx scripts/verify-receipt.ts <receipt> <file>`. Without any QoreWitness code: `python3 tools/verify_receipt.py <receipt> <file>` (standard library only). Install `pycryptodome` (`pip install pycryptodome`) to also check the anchor id and the signature hash. The exact rules, and how to replay a check with third-party tools, are in [docs/SPEC.md](SPEC.md). The page has a tamper demo: it changes one byte in a copy in memory and checks again.

## Drills

- **Q-Day Drill dry run** (9 Nov 2026, self-run): 13 attacks with only the ECDSA key, 0 succeeded. [docs/TESTNET_FINDINGS.md](TESTNET_FINDINGS.md).
- **Official Q-Day Drill** (18 Nov 2026, run by the organisers): our normal transaction during the drill went through, and the organisers accepted our proof. It is a hybrid-signed (ECDSA + ML-DSA-87) native self-send of 1 uqor from the registered drill account `qor1q6hj6sl4qj9d7udnj47ju6cvgqnl3hqxc3pzh9` (EVM `0x06af2d43F5048AdF71b3957d2e6b0C4027F8dc06`), no EVM window, fee 0.025 QOR: [tx 9C52C39C…7AD16](https://explore.qore.network/tx/9C52C39CDA1BEE42AD4EA5000620C82D2B496BD0D767BB9DFEBACC965837AD16?network=testnet), block 10,301,720, 07:01:28 UTC. Set the explorer to Testnet first.
- **Custody drill** (input): 10 attacks on the footage itself. All 5 attacks after anchoring are rejected. 4 of 5 substitutions before hashing are flagged. A substitution with the camera's own settings is not caught. That is the trust boundary. [docs/CUSTODY_DRILL.md](CUSTODY_DRILL.md).
- **Recovery drill** (crash): the agent stops after the anchor tx is mined and before the receipt is written. After a restart, the receipt is rebuilt from public chain data and verifies. Every field equals the lost result (15 Nov 2026, block 10,133,808). [scripts/recovery-drill.ts](../scripts/recovery-drill.ts).
