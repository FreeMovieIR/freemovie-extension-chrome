<div align="center">

<img src="icon128.png" alt="FreeMovie Logo" width="96" height="96" />

# 🎬 FreeMovie Chrome Extension

**افزونه رسمی مرورگر کروم فیری مووی — کشف سریع تازه‌های سینما و سریال + دریافت مستقیم لینک‌های دانلود از [freemovieir.github.io](https://freemovieir.github.io)**

![Manifest V3](https://img.shields.io/badge/Manifest-V3-3b82f6?style=for-the-badge)
![Version](https://img.shields.io/badge/Version-2.2.0-facc15?style=for-the-badge&labelColor=111827)
![Language](https://img.shields.io/badge/Language-فارسی%20%7C%20English-22c55e?style=for-the-badge)
![No External CDN](https://img.shields.io/badge/Zero%20External%20CDN-CSP%20Safe-6366f1?style=for-the-badge)

[امکانات](#-امکانات-کلیدی) • [نحوه کارکرد](#-اکستنشن-چطور-کار-میکند) • [نصب](#-نحوه-نصب-در-کروم) • [طراحی Stitch](https://stitch.google.com/projects/7017347033150250975) • [ساختار پروژه](#-ساختار-فایلها) • [مجوزها و حریم خصوصی](#-مجوزها-و-حریم-خصوصی)

</div>

---

## معرفی

**FreeMovie Chrome Extension (v2.2.0)** نسخه یکپارچه و بازطراحی‌شده دو پروژه قبلی (`freemovie-extension-chrome` و `freemovie-extension`) است که تمام قابلیت‌های کشف محتوا، جستجو و دریافت لینک دانلود را در یک افزونه سبک، سریع و سازگار با **Manifest V3** جمع می‌کند.

تمام لینک‌های دانلود این افزونه مستقیماً از منطق و سرویس پروژه اصلی **[FreeMovieIR/freemovieir.github.io](https://github.com/FreeMovieIR/freemovieir.github.io)** تأمین می‌شوند و تنظیمات پروکسی/API نیز به‌صورت خودکار با سایت اصلی همگام‌سازی می‌شود.

---

## ✨ امکانات کلیدی

- **🔗 دریافت مستقیم لینک‌های دانلود از `freemovieir.github.io`**
  - همگام‌سازی خودکار `proxyBaseUrl` و `tmdbApiKey` از `https://freemovieir.github.io/js/config.js` (با کش محلی ۶ ساعته).
  - دریافت لینک‌های مستقیم فیلم و سریال (با نمایش **کیفیت** مثل `1080p` / `720p` و **حجم فایل**) دقیقاً مشابه موتور `js/direct-links.js` سایت.
  - پشتیبانی از سرورهای کمکی **الماس مووی**:
    - فیلم‌ها: `berlin`، `tokyo` و `nairobi` روی `saymyname.website`
    - سریال‌ها: لینک فصل‌بندی‌شده و کیفیت‌های `Q1` تا `Q4` روی `subtitle.saymyname.website/DL/filmgir/`
  - لینک مستقیم دریافت **زیرنویس** از `subtitlestar.com`.
  - دکمه باز کردن مستقیم صفحه دانلود اثر در `freemovieir.github.io/movie/?id=...` یا `/series/?id=...`.
  - دکمه **گزارش خرابی لینک** که مستقیماً یک Issue آماده در ریپوی `FreeMovieIR/freemovieir.github.io` باز می‌کند.

- **🎯 تشخیص خودکار فیلم و سریال در ۵۱ سایت ایرانی و خارجی + دکمه شناور داخل صفحه (`content-sites.js`)**
  - به‌صورت خودکار فیلم یا سریال را (از طریق آدرس/لینک **IMDb ID**، **JSON-LD Schema.org**، `h1`، متاتگ‌های Open Graph و slug آدرس) تشخیص می‌دهد و یک دکمه شناور و ایزوله (با **Shadow DOM**) برای نمایش لینک‌های دانلود رایگان `freemovieir.github.io` در گوشه صفحه نشان می‌دهد.
  - در صفحه پاپ‌آپ افزونه هم دقیقاً همین اطلاعات تشخیص‌داده‌شده استفاده می‌شود.

  | دسته‌بندی | سایت‌های پشتیبانی‌شده |
  | :--- | :--- |
  | **سایت‌های اشتراکی و پولی ایرانی** | `filimo.com` (فیلیمو) • `namava.ir` (نماوا) • `filmnet.ir` (فیلم‌نت) • `sheyda.com` (شیدا) • `gapfilm.ir` (گپ‌فیلم) • `tamashakhoneh.ir` (تماشاخونه) • `lenz.ir` (لنز) • `telewebion.com` (تلوبیون) • `hashure.com` (هاشور) • `30nama.com` (۳۰نما) • `avamovie.shop` (آوامووی) • `almasmovie.com` (الماس مووی) • `mobomovies.com` (موبوموویز) • `valamovie.com` (والامووی) • `kingmovie.ir` (کینگ مووی) |
  | **سایت‌های دانلود فیلم و سریال ایرانی** | `zarfilm.com` • `zhomis.info` • `digimoviez.com` • `filmo.ir` • `filmparsi.ir` • `moviesho.com` • `movielandz.com` • `uptvs.com` • `film2movie.ws` • `film2movie.asia` • `bia2movies.com` • `donyayeserial.com` • `nightmovie.org` • `hexdownload.com` • `salamdl.com` • `moviekade.com` • `tinymoviez.com` • `fazfilm.com` • `filmban.com` • `takmovie.com` • `f2m.ir` |
  | **پلتفرم‌های اشتراکی و مرجع خارجی** | `imdb.com` • `themoviedb.org` • `letterboxd.com` • `rottentomatoes.com` • `metacritic.com` • `netflix.com` • `primevideo.com` • `disneyplus.com` • `max.com` • `hulu.com` • `tv.apple.com` • `paramountplus.com` • `peacocktv.com` • `crunchyroll.com` • `mubi.com` |

- **⚡ تشخیص و استخراج عنوان از تب فعال**
  - در سایر سایت‌ها (مثل IMDb، Rotten Tomatoes و Letterboxd)، عنوان صفحه در پاپ‌آپ به‌صورت خودکار تمیز می‌شود و با یک کلیک دکمه **«یافتن لینک»** جستجو انجام می‌شود.

- **🔍 جستجوی سریع و صفحه جزئیات کامل (`details.html`)**
  - جستجوی هم‌زمان فیلم و سریال از طریق TMDb (با fallback خودکار به پروکسی کلادفلر سایت و آینه `zxcode.ir`).
  - نمایش پوستر، سال انتشار، امتیاز IMDb/TMDb، ژانرها، خلاصه داستان، لینک‌های مستقیم، سرورهای کمکی و زیرنویس در یک صفحه تمیز و واکنش‌گرا.

- **🍿 صفحه تازه‌های سینما و سریال (`new_releases.html`)**
  - دسته‌بندی‌شده در سه بخش: **فیلم‌های جدید**، **سریال‌های جدید** و **انیمیشن‌های جدید**.

- **🖥️ صفحه تب جدید اختصاصی (`newtab.html`)**
  - ساعت دیجیتال، نوار جستجوی دوحالته (جستجو در **فیری مووی** یا **Google**) و گرید تازه‌های سینما و سریال.

- **🌍 دوزبانه و بدون وابستگی خارجی**
  - پشتیبانی کامل از **فارسی (RTL)** و **انگلیسی (LTR)** با انتخابگر زبان داخل پاپ‌آپ.
  - استفاده از فونت محلی `vazirmatn.woff2` و استایل داخلی `styles.css` (بدون هیچ CDN خارجی، سازگار کامل با CSP و قابل استفاده حتی با اینترنت محدود).

---

## 🧠 اکستنشن چطور کار می‌کند؟

```mermaid
flowchart LR
    A["تب فعال یا جستجوی کاربر"] --> B["popup.js / newtab.js"]
    B --> C["lib/freemovie-api.js"]
    C --> D["همگام‌سازی config.js از freemovieir.github.io"]
    C --> E["جستجو و جزئیات از TMDb (با پروکسی/آینه)"]
    E --> F["details.html?id=...&type=..."]
    F --> G["DirectLinks (از طریق پروکسی سایت)"]
    F --> H["سرورهای کمکی الماس مووی"]
    F --> I["زیرنویس (SubtitleStar)"]
    F --> J["صفحه رسمی در freemovieir.github.io"]
```

1. وقتی روی آیکون افزونه کلیک می‌کنید، `popup.js` عنوان تب فعال را پاک‌سازی کرده و در صورت نیاز با یک کلیک در TMDb جستجو می‌کند.
2. همچنین می‌توانید نام هر فیلم یا سریالی را دستی جستجو کنید یا از بخش **تازه‌ها** / **تب جدید** عنوان موردنظر را انتخاب کنید.
3. با کلیک روی هر کارت، صفحه `details.html` باز شده و اطلاعات کامل (شامل `imdb_id`، سال انتشار، تعداد فصل‌ها و عنوان اصلی) دریافت می‌شود.
4. سپس ماژول `lib/freemovie-api.js` به‌طور خودکار:
   - تنظیمات روز را از `freemovieir.github.io/js/config.js` بررسی می‌کند (کش ۶ ساعته).
   - لینک‌های مستقیم را مطابق `js/direct-links.js` از طریق پروکسی کلادفلر سایت واکشی می‌کند (و در صورت خطا مستقیماً تلاش می‌کند).
   - سرورهای کمکی الماس مووی، لینک زیرنویس و لینک صفحه اصلی سایت را تولید و نمایش می‌دهد.

---

## 🚀 نحوه نصب در کروم

این افزونه در حال حاضر به‌صورت دستی (**Developer Mode**) روی مرورگرهای مبتنی بر Chromium (Chrome، Brave، Edge، Arc و ...) نصب می‌شود:

1. ریپو را دانلود یا کلون کنید:
   ```bash
   git clone https://github.com/FreeMovieIR/freemovie-extension-chrome.git
   ```
2. در مرورگر به آدرس `chrome://extensions/` بروید.
3. گزینه **Developer mode** (بالا سمت راست) را فعال کنید.
4. روی **Load unpacked** کلیک کنید و پوشه `freemovie-extension-chrome` را انتخاب کنید.
5. آیکون **FreeMovie** به نوار ابزار مرورگر اضافه می‌شود. در اولین اجرا زبان دلخواه (**فارسی** یا **English**) را انتخاب کنید.

---

## 📁 ساختار فایل‌ها

```text
freemovie-extension-chrome/
├── manifest.json           # پیکربندی Manifest V3
├── background.js           # Service Worker (باز کردن صفحات و حل‌کننده لینک‌های دانلود)
├── content-sites.js        # تشخیص فیلم/سریال و ویجت شناور Shadow DOM در ۸ سایت پشتیبانی‌شده
├── lib/
│   └── freemovie-api.js    # هسته API: TMDb، همگام‌سازی config.js، DirectLinks و سرورهای کمکی
├── popup.html / popup.js   # پاپ‌آپ اصلی (تشخیص تب فعال، جستجو، تازه‌ها و تغییر زبان)
├── details.html / details.js # صفحه جزئیات و نمایش تمام لینک‌های دانلود و زیرنویس
├── new_releases.html / .js # صفحه تازه‌های فیلم، سریال و انیمیشن
├── newtab.html / newtab.js # صفحه تب جدید اختصاصی با ساعت و جستجوی دوگانه
├── styles.css              # استایل یکپارچه و تیره (بدون وابستگی به CDN خارجی)
├── vazirmatn.woff2         # فونت محلی فارسی
├── icon16.png / 48 / 128   # آیکون‌های افزونه
├── .gitignore
└── README.md
```

---

## 🔐 مجوزها و حریم خصوصی

| مجوز | دلیل استفاده |
| :--- | :--- |
| `activeTab` | خواندن عنوان تب فعال فقط وقتی کاربر پاپ‌آپ افزونه را باز می‌کند |
| `storage` | ذخیره زبان انتخاب‌شده (`userLang`) و کش موقت تنظیمات `config.js` |
| `scripting` | رزروشده برای سازگاری با اکشن‌های سمت تب فعال در MV3 |

- افزونه **هیچ اطلاعات شخصی، تاریخچه مرور یا کوکی** جمع‌آوری یا ارسال نمی‌کند.
- هیچ اسکریپتی به‌صورت خودکار روی همه وب‌سایت‌ها تزریق نمی‌شود.
- خروجی تمام عنوان‌ها و داده‌های API پیش از نمایش با `escapeHtml` ایمن‌سازی می‌شوند (مقاوم در برابر XSS).

---

## 🛠 عیب‌یابی سریع

- **لینک مستقیم باز نمی‌شود؟** لینک‌های مستقیم زمان‌دار هستند؛ صفحه `details.html` را Refresh کنید یا از سرورهای کمکی الماس مووی استفاده کنید.
- **نتیجه جستجو نمایش داده نمی‌شود؟** افزونه به‌صورت خودکار بین `api.themoviedb.org`، پروکسی کلادفلر `freemovieir.github.io` و آینه `zxcode.ir` جابه‌جا می‌شود؛ وضعیت اینترنت را بررسی کنید.
- **گزارش لینک خراب یا باگ:** از دکمه `!` کنار هر لینک استفاده کنید یا در [Issues ریپوی اصلی](https://github.com/FreeMovieIR/freemovieir.github.io/issues) گزارش ثبت کنید.

---

## 📄 پروژه‌های مرتبط

- وب‌سایت و منبع لینک‌های دانلود: [FreeMovieIR/freemovieir.github.io](https://github.com/FreeMovieIR/freemovieir.github.io)
- گزارش لینک خراب: [Issues](https://github.com/FreeMovieIR/freemovieir.github.io/issues)

<div align="center">

ساخته‌شده با ❤️ برای کاربران فارسی‌زبان **فیری مووی (FreeMovie)**

</div>
