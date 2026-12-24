# Firebase setup — PMPiran Planning Poker

[فارسی](FIREBASE-SETUP.fa.md)

The public site keeps two stable entry points: `index.html` (local V1) and `online-v2.html` (multiplayer V2, formerly V5). The online production URL is https://mehdimoein-max.github.io/poker/online-v2.html.

## Development and staging first

1. Obtain authorization to create/use a separate Firebase development project.
2. Enable Anonymous Authentication, create a Realtime Database, and copy **that development web app configuration** to a separate development working copy of `firebase-config.js`. Do not commit production admin credentials or service account keys.
3. Test the checked-in `database.rules.json` with the Firebase Emulator Suite. Review whether all required actors can perform the allowed operations and prohibited writes/reads are rejected.
4. Apply the verified rules only to the authorized staging project. Use the [QA checklist](docs/QA.md) with synthetic data and multiple browser sessions.
5. Before production release, obtain maintainer approval, back up necessary settings/data, verify rule differences and existing sessions, and plan rollback.

The production Firebase project is `pmpiran-learning-games`. Do not publish rules or modify live data as part of local development. The web app configuration is not an authorization substitute.

## Compatibility and retention

The existing database namespaces (including `activeRoomsV5`, `votingRecordsV5`, `teamComparisonsV5` and historical namespaces) are intentionally retained. Existing results need to stay compatible. The PNG reports team/reference, consensus per item and total; it omits individual votes. JSON reports can contain participant names and detailed vote history.

Team-mode records remain in the active room until the host manually cleans up after the finished session. Educational votes and comparison records can persist. Do not delete existing Firebase records or introduce automatic deletion without an approved retention policy. See [security guidance](SECURITY.md).
