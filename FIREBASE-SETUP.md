# PMPiran Planning Poker

Two game versions: index.html (original offline V1) and online-v2.html (current Firebase online V2, formerly V5).

1. Firebase Spark project: https://console.firebase.google.com/project/pmpiran-learning-games/overview
2. Web app config is in firebase-config.js; Anonymous Authentication must be enabled.
3. Realtime Database: paste database.rules.json into Rules and Publish. The latest rules allow an optional group name.
4. GitHub Pages main/root: https://mehdimoein-max.github.io/poker/online-v2.html
5. Test create/join, reveal, consensus, PNG, comparison, cleanup. PNG includes team name, reference, consensus per fruit and total, not individual votes. Detailed votes remain in JSON/Firebase.

Existing database namespaces are intentionally retained, including activeRoomsV5, votingRecordsV5 and teamComparisonsV5, so existing results remain compatible. Older HTML entrypoints are retired. Do not delete Firebase data or publish admin credentials. Live tests required after rules updates.
