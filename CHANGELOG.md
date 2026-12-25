# Changelog

[فارسی](CHANGELOG.fa.md)

## Unreleased — P0 bilingual baseline

- Unified entry choices with existing local and online URLs retained.
- Added per-browser FA/EN language switching, RTL/LTR and localized static and dynamic interface text; user-entered strings and room data remain unchanged.
- Added catalog coverage and language-state regressions, bilingual documentation and an explicit P0–P2 roadmap.
- Clarified privacy and connection readiness. Staging authorization, real multi-device acceptance and browser review remain required.


## Unreleased — professional baseline

- Added bilingual repository documentation and clear access to the multiplayer and local versions.
- Added explicit privacy and retention guidance and a connection-timeout hint.
- Fixed the first click into voting, stale voting grid after changing fruits, and local result saving.
- Hardened local report rendering against HTML interpreted from stored data; report details now show readable plain text.
- Hardened CSV escaping for local reports and multiplayer export, including spreadsheet formula-like text.
- Added static checks, browser smoke tests and a non-deploying pull-request quality workflow.
- Preserved current live entry points, database configuration, and historical namespaces.

No version release or live deployment is performed by this branch. Firebase acceptance and security-rule testing are still required.
