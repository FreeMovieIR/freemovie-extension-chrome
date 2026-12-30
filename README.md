# FreeMovie Chrome Extension

افزونه رسمی مرورگر کروم **فیری مووی (FreeMovie)** — نسخه ادغام‌شده از `freemovie-extension-chrome` و `freemovie-extension` با دریافت مستقیم لینک‌های دانلود از [freemovieir.github.io](https://freemovieir.github.io).

## امکانات

- **دریافت لینک‌های دانلود از `freemovieir.github.io`**:
  - همگام‌سازی خودکار تنظیمات پروکسی و API از `https://freemovieir.github.io/js/config.js`
  - دریافت لینک‌های مستقیم فیلم و سریال (با نمایش کیفیت و حجم فایل) همانند `js/direct-links.js`
  - سرورهای کمکی الماس مووی (`berlin/tokyo/nairobi.saymyname.website` برای فیلم‌ها و `subtitle.saymyname.website/DL/filmgir/` برای سریال‌ها)
  - لینک مستقیم دریافت زیرنویس (`subtitlestar.com`) و باز کردن صفحه اصلی دانلود در `freemovieir.github.io`
  - دکمه گزارش خرابی لینک مستقیم به گیت‌هاب `FreeMovieIR/freemovieir.github.io`
- **استخراج عنوان از تب فعال**: در پاپ‌آپ با یک کلیک عنوان صفحه فعلی (مثل IMDb) تمیز و جستجو می‌شود.
- **پاپ‌آپ جستجو و تازه‌ها**: جستجوی فیلم و سریال + نمایش جدیدترین فیلم‌ها.
- **صفحه تازه‌ها (`new_releases.html`)**: فیلم‌ها، سریال‌ها و انیمیشن‌های جدید.
- **صفحه تب جدید (`newtab.html`)**: ساعت، جستجوی مستقیم در فیری مووی یا گوگل و گرید تازه‌ها.
- **دوزبانه (فارسی / انگلیسی)** با فونت محلی `Vazirmatn` و بدون وابستگی به CDN خارجی (سازگار کامل با CSP در Manifest V3).

## نصب دستی (Developer Mode)

1. در کروم به آدرس `chrome://extensions/` بروید.
2. گزینه **Developer mode** را فعال کنید.
3. روی **Load unpacked** کلیک کرده و پوشه این ریپو را انتخاب کنید.

## ساختار فایل‌ها

- `manifest.json` — پیکربندی Manifest V3
- `lib/freemovie-api.js` — کلاینت مشترک TMDb، همگام‌سازی کانفیگ و موتور لینک‌های دانلود `freemovieir.github.io`
- `background.js` — Service Worker
- `popup.html` / `popup.js` — پاپ‌آپ اصلی (جستجو، استخراج عنوان تب و تازه‌ها)
- `details.html` / `details.js` — صفحه جزئیات و لینک‌های دانلود
- `new_releases.html` / `new_releases.js` — صفحه تازه‌های سینما، سریال و انیمیشن
- `newtab.html` / `newtab.js` — صفحه تب جدید
- `styles.css` & `vazirmatn.woff2` — استایل و فونت محلی
