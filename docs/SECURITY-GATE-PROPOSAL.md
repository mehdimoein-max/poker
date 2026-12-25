# P0 security release-gate proposal / پیشنهاد دروازه امنیتی P0

**Review only — not deployed.** Existing V5 room structure is retained. No live database, configuration, data migration or history was changed.

## Changes and boundaries
- A signed-in non-member knows only whether the supplied room code's phase exists and whether it is lobby/playing/done. All other room metadata, including Team backlog text, requires ownership or membership. The client now looks up phase first.
- Joining with a valid code during lobby or play is intentionally preserved. A completed room cannot admit new members. Previously authorized members with their original identity may resume and read revealed history. Hidden votes remain inaccessible even to hosts before reveal.
- Host can explicitly cancel an unstarted lobby only when there are no votes/private rounds, ready state, questions or history. No automatic deletion; no deletion of existing active or historical data.
- This proposal does not enforce expiry. Trusted scheduled backend cleanup needs a defined retention policy, activity timestamps, a safe grace period, and review before rollout. Legacy room namespaces need a separate audit.
- **Compatibility / release gate:** old V5 clients that read full metadata before joining cannot join under the new rules. Stage the new client and rules together, require reload/reopen of outdated clients, verify existing sessions with the original anonymous identity, and have a coordinated rollback plan. Do not deploy the rules alone. Room codes remain bearer invitations during active play; this is not invite-only identity verification.

## Verification
Node tests: 14/14. Official Realtime Database Emulator, synthetic demo project and loopback only: 41 permission/retention checks passed, zero previously open risk behaviors. Existing member/vote/reveal/PO authorization behavior preserved. The test explicitly installs the candidate rules in the isolated test namespace. An initial CLI automatic upload warning was followed by successful explicit test setup. Real Chrome 159 headless: offline and two independent online contexts passed, with local RAM mock only; 31 mock writes, zero page errors, external resources blocked. No production test was performed.

## فارسی
- فقط وضعیت مرحله برای فرد احراز هویت‌شده غیرعضو با کد اتاق قابل مشاهده است؛ اطلاعات تسک‌ها و جزئیات اتاق به عضو یا مالک محدود شد.
- ورود دیرهنگام به اتاق در حال اجرا حفظ شده؛ عضو جدید پس از پایان مجاز نیست، اما عضو قبلی با همان شناسه می‌تواند بازگردد و رای‌های آشکارشده را ببیند.
- لغو لابی خالی تنها با تأیید مالک و در نبود سوابق/رای/سؤال مجاز است. حذف خودکار وجود ندارد؛ زمان انقضا به سیاست نگهداری و اجرای سرور نیاز دارد.
- ساختار داده V5 حفظ شده؛ انتشار هماهنگ نسخه کلاینت و قواعد امنیتی با امکان بازگشت لازم است. نسخه قدیمی برای ورود عضو جدید سازگار نیست. انتشار قواعد به تنهایی توصیه نمی‌شود. اتاق‌های قدیمی‌تر نیازمند آزمون جداگانه‌اند.
- ۱۴ از ۱۴ آزمون Node و ۴۱ بررسی در شبیه‌ساز رسمی پایگاه داده محلی گذشت؛ هر چهار مشکل مشاهده‌شده قبلی در این نسخه بسته شد. محیط عملیاتی دست‌نخورده است.
