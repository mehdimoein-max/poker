# PMPiran Planning Poker Online

1. Create a Firebase project on the Spark plan at https://console.firebase.google.com/ (Analytics optional).
2. Register a Web app. Copy its firebaseConfig values to firebase-config.js. Include the exact databaseURL from Realtime Database.
3. Authentication > Sign-in method > Anonymous > Enable.
4. Realtime Database > Create database > Locked mode. In Rules paste database.rules.json and Publish. Do not enable public read/write.
5. Enable GitHub Pages from main / root if needed. Visit online.html. The original index.html is unchanged.
6. Create a room, copy the invitation link, open it in a different browser/profile, join with another name, submit votes, reveal, retry, agree, export. Verify that before reveal another user's vote is denied by rules. Test access from Iran.

Firebase web config is public client configuration, not an admin credential. Never commit service account keys. Anonymous sessions are browser-session based; closing the host tab can lose host access. Room links act as invitations; don't publish them. This MVP has no central teacher dashboard, automatic cleanup, QR generator, or sprint simulation. Rules and live integration must be tested in a real Firebase project before classroom use. No billing upgrade is required for basic use within free quotas.
