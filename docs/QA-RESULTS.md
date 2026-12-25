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
