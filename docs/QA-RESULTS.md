# P0 browser QA results / نتایج کنترل کیفیت مرورگر P0

**Tested:** 2026-12-25, Windows Chrome 159.0.8154.113 (headless, fresh temporary profile). App source commit `75d102c6b7bf531f7e134074291375e59ff1ffe2`; tree `d6a58988a132cd7d1ca69911952a0103e9f1ea30`. No personal browser session or production Firebase used.

## English

| Scenario | Outcome |
| --- | --- |
| Local exercise, both languages | PASS: two entry choices, RTL/LTR, report labels/details, literal stored text, formula-safe CSV |
| V1 voting and saving | PASS: ten fruits, votes preserved when language switches, total 20, report and canonical fruit keys saved |
| Online host/guest (two browser contexts, shared local memory stub) | PASS: create, code invite, join, connection gating and reconnect, reload and session resume |
| PO clarification / voting | PASS: English/Persian in one room, question modal and PO draft preserved, retry, hidden votes in UI until reveal, consensus total 6 |
| Export and mobile | PASS: JSON display language and canonical fields; 390 px result layout without horizontal overflowing |
| Browser errors / network | PASS: 0 page errors, 12 external resource requests intercepted/blocked, 554 local mock requests and 31 in-memory writes; **0 production Firebase access** |

Four screenshots (FA/EN start, mobile voting/result) were reviewed visually. External CDNs were intentionally blocked, so the final hosted fonts/styles and CDN-dependent PNG export are not established. Two contexts are not two real devices, and the local memory stub does not verify actual Firebase rule enforcement, network recovery mid-vote, or real deployment.

## فارسی

| سناریو | نتیجه |
| --- | --- |
| تمرین محلی در دو زبان | پاس: انتخاب دو مسیر، جهت RTL/LTR، جزئیات گزارش، نمایش امن متن و خروجی CSV |
| رأی‌گیری و ذخیره V1 | پاس: انتخاب ۱۰ میوه، حفظ رأی در سوییچ زبان، مجموع ۲۰ و ذخیره کلیدهای اصلی میوه |
| میزبان/مهمان آنلاین (دو نشست مرورگر با شبیه‌ساز حافظه مشترک) | پاس: ساخت، ورود با کد، شرط اتصال و وصل مجدد، بارگذاری مجدد و بازگشت به اتاق |
| سؤال PO و رأی‌گیری | پاس: فارسی/انگلیسی در یک اتاق، حفظ متن سؤال و پیش‌نویس پاسخ، دور دوباره، نمایش‌نیافتن رأی در رابط تا زمان reveal، مجموع توافق ۶ |
| خروجی و موبایل | پاس: JSON با برچسب زبان و فیلدهای ثابت، صفحه نتیجه موبایل ۳۹۰ پیکسل بدون اسکرول افقی |
| خطا/شبکه | پاس: صفر خطای صفحه، ۱۲ درخواست خارجی مسدود، ۵۵۴ درخواست mock و ۳۱ نوشتن در حافظه؛ **صفر دسترسی به Firebase واقعی** |

چهار تصویر از صفحه شروع فارسی/انگلیسی و رأی/نتیجه موبایل بازبینی شدند. چون منابع CDN عمداً مسدود شدند، فونت و ظاهر نهایی تولید و خروجی PNG وابسته به CDN تأیید نشده‌اند. دو نشست مرورگر جایگزین دو دستگاه واقعی نیست و شبیه‌ساز حافظه، قوانین امنیتی، بازیابی واقعی قطع اتصال هنگام رأی‌گیری یا استقرار را اثبات نمی‌کند.

For reproduction / برای تکرار: [QA](QA.md) · [کنترل کیفیت فارسی](QA.fa.md).


## Realtime Database rules emulator / آزمون واقعی قواعد Firebase

**Verified** Firebase CLI 13.35.1, Database Emulator 4.11.2, Java 17, Rules Unit Testing 4.0.1 / Firebase SDK 11.10.0. Test project **demo-poker-qa-local**, loopback only; the checked-in rules from the tested app tree were loaded, not the production deployment. Emulator terminated successfully; no production access.

### English conclusions

**21 expected permission checks passed**: unauthenticated metadata denied; hidden votes denied to host and other members; self-vote allowed; impersonation and non-member writes denied; non-owner metadata/reveal denied; authorized host reveal and member read allowed; changing revealed vote denied; designated PO reply allowed and other member reply denied; question blocks reveal; unauthorized deletion denied; permitted finished-room owner cleanup works.

**Four release-gating risks were confirmed by the actual rules:**

1. An authenticated non-member who knows a room code can read metadata.
2. A known-code user can self-join even after the room reaches done.
3. This late member can then read already revealed educational vote history.
4. Team-mode metadata exposes task text to an authenticated non-member who knows the code.

**Retention:** Manual finished-room owner cleanup removes Team-mode room/private votes; educational votes remain stored after room cleanup. An abandoned lobby seeded with an old timestamp remained present; the owner cannot delete it under current rules. There is no TTL or automatic expiry in the tested rules.

**Decision before production:** Treat current invite-code flow as non-confidential educational mode only. To claim private real-team use, approve explicit membership/access design, lobby-only joining or owner invitation approval, separation of protected task details from join metadata, role-based historical access, and a retention and authorized deletion/expiry policy. Re-test changes using the emulator, then staging. Do not publish security rule changes or delete real records without approval.

### جمع‌بندی فارسی

**۲۱ آزمون مجوز مورد انتظار پاس شدند:** رد خواندن رأی مخفی برای میزبان/عضو دیگر، مجاز بودن رأی و خواندن رأی شخصی، رد جعل رأی و نوشتن غیرعضو، رد تغییر متادیتا و reveal غیرمالک، مجاز بودن نمایش توسط میزبان و خواندن رأی‌های نمایش‌داده‌شده برای اعضا، رد تغییر رأی پس از نمایش، پاسخ PO مجاز و پاسخ فرد غیرمجاز مسدود، سؤال مانع نمایش، حذف فرد غیرمجاز رد و پاک‌سازی دستی اتاق پایان‌یافته توسط مالک مجاز است.

**چهار ریسک واقعی و مانع انتشار:**
۱. غیرعضو احرازشده که کد اتاق را بداند متادیتا را می‌خواند.
۲. دارنده کد حتی پس از پایان می‌تواند خود را عضو کند.
۳. عضو دیرهنگام سپس رأی تاریخی آموزشیِ نمایش‌داده‌شده را می‌خواند.
۴. غیرعضو دارای کد اتاق Team می‌تواند متن کارهای بک‌لاگ در متادیتا را بخواند.

**نگهداری داده:** پاک‌سازی دستی اتاق پایان‌یافته Team، رأی خصوصی و اتاق را حذف می‌کند؛ سوابق آموزشی پس از پاک‌سازی باقی می‌مانند. اتاق رهاشده با تاریخ قدیمی باقی بود و مالک طبق قاعده فعلی امکان حذف آن را ندارد. TTL و انقضای خودکار در قواعد فعلی پیاده نشده‌اند.

**تصمیم پیش از استقرار:** فعلاً کاربرد آموزشیِ غیرمحرمانه. برای استفاده واقعی تیم‌ها لازم است طراحی عضویت صریح (ورود در lobby یا تأیید مالک)، جداکردن متن بک‌لاگ از متادیتای قابل خواندن، کنترل دسترسی تاریخچه و سیاست نگهداری/انقضا و حذف مجاز تأیید شود. پس از اصلاح، آزمون مجدد Emulator و Staging لازم است؛ تغییر قواعد یا حذف داده واقعی بدون تأیید انجام نشود.
