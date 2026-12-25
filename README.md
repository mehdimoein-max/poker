<div align="center">

# Planning Poker · PMPiran
**A bilingual interactive learning game for collaborative agile estimation**

[فارسی](README.fa.md) · [Start](https://mehdimoein-max.github.io/poker/) · [Online team session](https://mehdimoein-max.github.io/poker/online-v2.html)

</div>

## Choose your way to play

| Entry | Purpose |
| --- | --- |
| [Online team session (recommended)](https://mehdimoein-max.github.io/poker/online-v2.html) | Each participant joins on their own device via link/code; independent votes stay hidden until reveal, with Product Owner questions and team consensus. |
| [Single-device practice](https://mehdimoein-max.github.io/poker/) | One shared laptop for instructor-led practice; facilitator manually enters agreed estimates; reports stay in that browser. No Firebase dependency, but visual assets and image export may require internet. |

Both game interfaces offer **Persian / English**, with RTL/LTR layout and a browser-local language preference. Change language without reloading or switching rooms. An English user can join the same room as a Persian user. Existing results, room identifiers, query parameters and public URLs are retained. User-entered names, questions and tasks are never machine-translated.

Planning Poker teaches relative estimation and the value of discussing disagreements. Story points are not hours. In the exercise, one item is treated as a reference of 1 SP.

## Online modes

| Mode | Purpose |
| --- | --- |
| Quick | Short exercise with 2–4 fruit items |
| Standard | Estimation, voting rounds and convergence analysis |
| Advanced | Events, capacity and velocity exercise |
| Team | Real team backlog; manual room cleanup needed after finishing |

The host creates a room, participants join by link/code, vote independently, ask the Product Owner questions, reveal votes, discuss and agree. Reports include PNG, CSV and JSON.

## Privacy and security

This is an educational tool, not an enterprise-secure collaboration system. Use synthetic names and tasks. A room code is not secure organizational authentication; educational records may persist, and Team-mode data is removed only after the finished room is manually cleaned up. [Security guidance](SECURITY.md) · [راهنمای امنیت فارسی](SECURITY.fa.md).

## Run locally

Prerequisites: Python 3, Node.js and a modern browser.

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/ for the local exercise. The multiplayer page connects to Firebase. **Do not use the production project for development/testing.** Use a separately authorized staging Firebase project or the local test doubles.

The local exercise has no Firebase backend, but still loads third-party font/style/image-export assets; fully offline operation is not guaranteed.

```sh
python3 tests/check_project.py
python3 tests/check_i18n.py
node --test tests/*-regression.cjs
```

For browser smoke testing, install in a virtual environment:

```sh
python3 -m pip install playwright==1.62.0
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

The smoke suite runs against local HTML with Firebase stubs, never production. Live multi-device and Firebase authorization acceptance remain separate gates. The optional [real-browser two-context integration](docs/QA.md#optional-real-browser-two-context-integration) exercises a shared local stub without using production Firebase.

## Repository map

- `index.html` — unified start and original local exercise.
- `online-v2.html` — multiplayer experience, stable existing URL.
- `i18n.js`, `offline-i18n.js`, `online-i18n.js` — shared locale engine and page catalogs.
- `firebase-config.js`, `database.rules.json` — existing Firebase client settings/rules. No admin credentials.
- [Firebase setup](FIREBASE-SETUP.md) · [راه‌اندازی فارسی](FIREBASE-SETUP.fa.md).
- [QA and release checklist](docs/QA.md) · [چک‌لیست فارسی](docs/QA.fa.md).
- [Prioritized roadmap](docs/ROADMAP.md) · [نقشه راه فارسی](docs/ROADMAP.fa.md).
- [Change history](CHANGELOG.md) · [تغییرات فارسی](CHANGELOG.fa.md).

## Maintainer and license

Mehdi Moein · [PMPiran](https://pmpiran.com/) · [LinkedIn](https://www.linkedin.com/in/mehdi-moein/).

No open-source license has yet been assigned. Public visibility does not itself grant unrestricted reuse. Obtain maintainer approval until a license is chosen.
