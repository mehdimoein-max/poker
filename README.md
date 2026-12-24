<div align="center">

# Planning Poker · PMPiran
### تخمین گروهی چابک و تمرین تعاملی سالاد میوه

[نسخه آنلاین / Online game](https://mehdimoein-max.github.io/poker/online-v2.html) · [تمرین محلی / Local exercise](https://mehdimoein-max.github.io/poker/) · [راهنمای آزمون / QA](docs/QA.md)

</div>

## درباره پروژه

این بازی برای مدیران پروژه، تیم‌های چابک و تسهیل‌گران طراحی شده است تا مفهوم **تخمین نسبی، اختلاف نظر و رسیدن به درک مشترک** را تجربه کنند. عدد استوری پوینت برابر ساعت نیست؛ تمرین از یک آیتم مرجع با اندازه ۱ شروع می‌شود.

| حالت | کاربرد |
| --- | --- |
| Quick | تمرین کوتاه ۲ تا ۴ میوه |
| Standard | تخمین گروهی، دورهای رأی‌گیری و تحلیل همگرایی |
| Advanced | تغییر شرایط و تمرین ظرفیت/Velocity |
| Team | آیتم‌های واقعی بک‌لاگ با پاک‌سازی دستی اتاق بعد از پایان |

بازیکنان با لینک یا کد دعوت وارد می‌شوند؛ میزبان می‌تواند رأی‌ها را نمایش دهد، Product Owner به سؤال‌ها پاسخ دهد و تیم به اجماع برسد. خروجی‌ها شامل PNG، CSV و JSON است. در حالت آموزشی، امکان مقایسه با تیم‌های دارای مرجع مشترک وجود دارد.

### Start here

- **Multiplayer:** [online-v2.html](https://mehdimoein-max.github.io/poker/online-v2.html), powered by Firebase Realtime Database and anonymous Firebase Authentication.
- **Local exercise:** [index.html](https://mehdimoein-max.github.io/poker/), single-browser exercise with local report storage. It still loads third-party assets; it is not guaranteed to run fully offline.
- The existing URLs, room IDs, database namespaces and Firebase configuration are intentionally preserved. See [Firebase setup](FIREBASE-SETUP.md).

## Privacy and security

This is a learning tool, not an enterprise-secure collaboration system. Use pseudonyms and non-confidential tasks. Invite links are not organizational authentication. Educational votes may remain stored; Team-mode data requires the host to clean up the room manually after finishing and saving the report. Never assume a room expired automatically. Read [security guidance](SECURITY.md) before connecting a real team's backlog.

## Run locally

Prerequisites: Python 3 and a modern browser. Node.js is needed for static checks.

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/ for the local exercise. For development, do **not** create or modify rooms in the existing production Firebase project from a local copy. Set up separate non-production Firebase configuration or intercept requests with a mock; see [Firebase setup](FIREBASE-SETUP.md). The local smoke test uses a mock and never connects to production.

```sh
python3 tests/check_project.py
node --test tests/local-regression.cjs
```

For browser smoke tests install Playwright in a virtual environment, then install Chromium:

```sh
python3 -m pip install playwright==1.62.0
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

## Repository map

- `index.html` – original local exercise (V1).
- `online-v2.html` – main online experience (V2).
- `firebase-config.js` – web client configuration; never add service-account credentials.
- `database.rules.json` – Firebase access rules (including historical namespaces).
- `FIREBASE-SETUP.md` – deployment prerequisites and compatibility.
- `tests/` – syntax, references and browser smoke checks.
- `docs/QA.md` – manual release checklist; `SECURITY.md` – security and privacy limits.
- `code.js` – historical sample script; not loaded by the current pages.

## Maintainer and project status

Mehdi Moein · [PMPiran](https://pmpiran.com/) · [LinkedIn](https://www.linkedin.com/in/mehdi-moein/)

This is a training-oriented project. Changes are reviewed in a branch before release; live multi-device acceptance and Firebase rules verification are separate gates. See [CHANGELOG](CHANGELOG.md).

**License:** No open-source license has been assigned yet. Public visibility does not grant unrestricted reuse. Obtain the maintainer's approval for reuse until licensing is decided.
