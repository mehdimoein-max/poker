# Prioritized roadmap / نقشه راه

[فارسی](ROADMAP.fa.md) · [QA](QA.md) · [Security](../SECURITY.md)

This roadmap is intentionally staged. A checkbox means implementation and acceptance evidence, not a claim that a future capability is already deployed.

## P0 — working baseline and reliability

| ID | Work | Acceptance / state |
| --- | --- | --- |
| P0.1 | Unified entry | Start page offers local/offline-style practice and online participation. Existing index and room URLs continue to work. |
| P0.2 | Complete bilingual interface | Persian/English switch without reload, saved per browser. Direction and interface-controlled text follow the language; room data and user text remain unchanged. Static catalog audit plus dynamic/UI test and manual language review. |
| P0.3 | Clear online failure/resume behavior | Connection readiness, invalid code/error and documented session recovery. Staging browser proof required. |
| P0.4 | Multiplayer acceptance | Two separate users and devices: create/join, secret vote, reveal, question/answer, retry, consensus, export and resume. Use only synthetic staging data. |
| P0.5 | Authorization and retention | Emulator/staging tests for member/host/PO roles, direct writes, leaked invite, late join and cleanup. Decide invite authorization, automatic expiry and retention policy before production rule changes. |
| P0.6 | Documentation | Bilingual README, QA, security, Firebase setup, changelog and roadmap. |
| P0.7 | Browser/mobile | Desktop and mobile at 390 px, both languages, keyboard and fullscreen. Actual browser acceptance required before release. |

## P1 — product modes and learning experience

1. Design distinct **Quick Game** (minimal steps, fast estimate) and **Facilitated Game** (scenario, PO, reference, feedback, discussion and convergence). Reuse current game engine; avoid duplicating two products.
2. Decide selectable estimate representations: Fibonacci numbers, T-shirt sizes and Fruit learning mode. Define mappings deliberately; do not fake numeric totals or velocity for ordinal T-shirt sizes.
3. Separate an educational report from a real-team report. Add language-aware labels and privacy-safe decisions; preserve canonical JSON data and import compatibility.
4. Improve mobile-first layout, keyboard interactions, visual hierarchy and PMPiran branding. Test the most-used vote and invite paths with real users.

## P2 — sustainable publication

1. Add purposeful screenshots, usage demo, support/about, explicit license decision and maintainer-reviewed release notes.
2. Expand automated browser tests with staging/emulator and CI gates; review accessibility and failure recovery.
3. Separate UI/state/storage code incrementally, audit dependencies and build reproducible assets. Add truly offline installation only after bundling/CDN replacement and verifying offline behavior.
4. Release a tagged version only after approval, staging acceptance and backup/rollback readiness.

## Release rule

No live Firebase writes, rule publication, deletion, migration or main-branch merge is part of a review branch. See the test matrix and decision checklist.
