# Quality gates

[فارسی](QA.fa.md) · [Roadmap](ROADMAP.md)

## Automated (run before review)

- [ ] `python3 tests/check_i18n.py` audits built-in Persian static text and attribute coverage.
- [ ] `node --test tests/i18n-regression.cjs` verifies FA/EN state, directions, persistence and room-link preservation.
- [ ] `node --test tests/online-regression.cjs` exercises actual online module with deterministic Firebase/DOM adapters: create and join, connection gate, resume, vote/reveal/consensus, PO clarification/retry, and bilingual exports without production access.
- [ ] `python3 tests/check_project.py` verifies HTML IDs, references, entry links, script syntax and database-rule JSON structure.
- [ ] `node --test tests/local-regression.cjs` verifies actual V1 script behavior with a deterministic DOM mock: navigation, vote totals, saving, changing selection, report rendering and CSV escaping.
- [ ] `python3 tests/browser_smoke.py` runs real Chromium against a local HTTP server with external resources blocked or mocked. Covers the local fruit-selection/voting/report-save journey, changing fruit and rebuilding the grid, stored report rendering, CSV injection regression, multiplayer entry form and mobile entry layout.
- [ ] Review changed files and confirm `firebase-config.js` and `database.rules.json` are unchanged unless a migration is explicitly planned.

A mock is not Firebase. These checks do not certify cloud permissions, real-time synchronization, third-party asset loading or export behavior dependent on CDNs.

## Optional real-browser two-context integration

The additional test uses official Playwright, actual Chrome/Chromium, two independent browser contexts, a local loopback HTTP server, and an in-memory multi-client Firebase stub. It intercepts and blocks external page requests and serves a synthetic config. It is not authorization-rule testing.

```sh
npm install --prefix tests --no-save --no-package-lock --ignore-scripts playwright@1.62.0
npm exec --prefix tests -- playwright install chromium
node tests/browser-two-context.cjs
```

To use a locally installed Chrome, set `POKER_CHROME_EXECUTABLE` to its executable path instead of downloading Chromium. Playwright uses a fresh temporary profile; no signed-in browser is required. Screenshots and local artifacts are under ignored `test-results/two-context/`.

Evidence and limitations: [P0 QA results](QA-RESULTS.md).

## Official Realtime Database rule emulator

Use a demo project and loopback only. The tested local-compatible setup is CLI 13.35.1 / Rules Unit Testing 4.0.1 / Firebase SDK 11.10.0 with Java 17. For this optional test, use a supported Node runtime (e.g. Node 22). Newer CLI versions may require a newer Java runtime. No Firebase login or deployment is needed.

```sh
npm install --prefix tests --no-save --no-package-lock --ignore-scripts firebase-tools@13.35.1 @firebase/rules-unit-testing@4.0.1 firebase@11.10.0
./tests/node_modules/.bin/firebase emulators:exec --only database --project demo-poker-qa-local --config firebase.emulator.json --non-interactive "node tests/emulator-rules.cjs"
```

On Windows PowerShell, invoke `./tests/node_modules/.bin/firebase.cmd` instead. The test refuses non-loopback emulator hosts and non-demo project IDs. Its confirmed risks are release gates, not accepted product behavior. See [QA results](QA-RESULTS.md).

## Acceptance — staging Firebase only

Use an isolated test Firebase project with the production-equivalent rules. Never add test records to the live database without approval. Two distinct browser sessions should use synthetic names.

| ID | Scenario | Pass condition |
| --- | --- | --- |
| QA01 | Host creates; second player joins with code and URL | Both see the same room and membership |
| QA02 | Quick / Standard / Advanced / Team | Correct item limits, controls, and mode-specific progression |
| QA03 | Vote secrecy | Before reveal, another player cannot read hidden vote; after reveal, authorized members can |
| QA04 | Question and PO reply | Voting pauses; only authorized host/PO can reply, then start a clean round |
| QA05 | Retry, agreement and next item | Consensus counts once; correct item/round progression; no stale votes |
| QA06 | Reconnect and resume | Valid session resumes; invalid room shows a clear error |
| QA07 | PNG, JSON, CSV | All download; Persian text displays correctly; no formula-like user text executes |
| QA08 | Educational comparisons | Only comparable reference groups; correct team totals; no confidential information |
| QA09 | Advanced capacity / velocity | Only completed work contributes to actual velocity |
| QA10 | Team cleanup / learning cleanup | Correct data removed or retained; export-before-delete works |
| QA11 | Firebase rules with unauthorized/nonmember clients | Cross-room and role violations denied; blind votes remain secret; direct writes constrained |
| QA12 | Responsive / accessibility | Mobile (390 px) and desktop, keyboard navigation, fullscreen, RTL/LTR text and sensible focus behavior |
| QA13 | Mixed-language room | Host uses Persian; participant English. Switch during setup, voting, PO question, consensus, and results; preserve input/votes/room data. User text stays literal; labels localize, canonical JSON remains compatible |
| QA14 | Disconnect and recovery | Disconnect during create/join and voting, reconnect; clear status, no duplicate/unexpected votes, valid resume behavior |
| QA15 | Known-code / late join | Attempt join before/after end and direct room metadata/revealed vote reads. Current rules permit authenticated known-code metadata and self-joining; decide membership approval and retention before production use |

Release only after documenting environment, browser/device, date, outcomes, known limitations and the maintainer's approval. Preserve the current public URLs and historical data unless migration is agreed and separately tested.
