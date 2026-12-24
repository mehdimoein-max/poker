# Changelog

## Unreleased — professional baseline

- Added bilingual repository documentation and clear access to the multiplayer and local versions.
- Added explicit privacy and retention guidance and a connection-timeout hint.
- Fixed the first click into voting, stale voting grid after changing fruits, and local result saving.
- Hardened local report rendering against HTML interpreted from stored data; report details now show readable plain text.
- Hardened CSV escaping for local reports and multiplayer export, including spreadsheet formula-like text.
- Added static checks, browser smoke tests and a non-deploying pull-request quality workflow.
- Preserved current live entry points, database configuration, and historical namespaces.

No version release or live deployment is performed by this branch. Firebase acceptance and security-rule testing are still required.
