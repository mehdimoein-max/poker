# Quality gates

## Automated (run before review)

- [ ] `python3 tests/check_project.py` verifies HTML IDs, references, entry links, script syntax and database-rule JSON structure.
- [ ] `node --test tests/local-regression.cjs` verifies actual V1 script behavior with a deterministic DOM mock: navigation, vote totals, saving, changing selection, report rendering and CSV escaping.
- [ ] `python3 tests/browser_smoke.py` runs real Chromium against a local HTTP server with external resources blocked or mocked. Covers the local fruit-selection/voting/report-save journey, changing fruit and rebuilding the grid, stored report rendering, CSV injection regression, multiplayer entry form and mobile entry layout.
- [ ] Review changed files and confirm `firebase-config.js` and `database.rules.json` are unchanged unless a migration is explicitly planned.

A mock is not Firebase. These checks do not certify cloud permissions, real-time synchronization, third-party asset loading or export behavior dependent on CDNs.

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
| QA12 | Responsive / accessibility | Mobile and desktop, keyboard navigation, readable RTL Persian text and sensible focus behavior |

Release only after documenting environment, browser/device, date, outcomes, known limitations and the maintainer's approval. Preserve the current public URLs and historical data unless migration is agreed and separately tested.
