# AGENTS.md — Railway Study Library (`Railway-library-`)

## Project Overview

* Static GitHub Pages web app (`https://youssefelsaman2006-ux.github.io/Railway-library-/`) for 3rd-year Railway Technology students (October Technological University).

* \$0/free-only stack: HTML/CSS/Vanilla JS + Firebase Auth & Firestore + Cloudflare Worker (`GEMINI_API_KEY` secret only on Worker, never in frontend).

## Current Cache Version

* **Service Worker Cache:** `rsl-shell-v66` / `rsl-files-v66` (`service-worker.js`)

* Always bump `SHELL_CACHE` and `FILES_CACHE` in `service-worker.js` and update this version line whenever shipping frontend edits.

## Key Files & Conventions

* `index.html`: Home hero, 3D bookshelf, dynamic countdown (`#cd-label` initializes to `جاري التحميل…`).

* `assets/css/fonts.css`: Embedded offline `Lyon Arabic Display` WOFF2 — **do not overwrite**.

* `assets/css/styles.css`: English font combo (`IBM Plex Sans` + `Plus Jakarta Sans` + `JetBrains Mono`) layered in front of `Lyon Arabic Display`, keyboard `:focus-visible`, mobile icon-only FABs (`46×46px`), mobile topbar anti-clipping, and `.aca-more-menu` styles.

* `assets/js/app.js`: Branch filtering (`electrical`/`mechanical`/`all`), countdown, eval panel, `(شعبة أخرى)` peek pill, and automatic update banner (`SKIP_WAITING` + `Ctrl+Shift+R` tip).

* `assets/js/data.js`: Question banks (538 questions, cleaned of leaked PDF headers/recording sheets).

* `assets/js/academy.js` & `assets/js/academy-data.js`: Railway Academy (mobile `المزيد ▾` menu, 12 canonical `formulaDrills`, safe `esc()` in `data-fm-ch`, `formulasDone` progress key).

* `assets/js/assistant.js`: Floating AI assistant (icon-only circular FAB on mobile, paperclip upload, real-time synced chats).

* `assets/js/firebase-sync.js`: Real-time Firestore sync scoped strictly to `users/{uid}` + inline circular account button + branch selector.

* `firestore.rules`: Owner-only read/write rules for `users/{userId}` with default deny.

* `worker-vision.js`: Cloudflare Worker proxy with per-IP sliding-window rate limiting (`20 req/min`, `120 req/hour`), 6 MB payload cap, and CORS origin whitelist.

## Mandatory Rules (قواعد إلزامية)

* **ممنوع تعديل ملفات البيانات بدون طلب صريح:** لا تعدّل `data.js` أو `glossary-data.js` أو `flashcards-data.js` أو `summaries-data.js` إلا إذا طلب المستخدم ذلك صراحةً.
* **لغة الرد:** الرد دائماً **بالعربي المصري** الواضح والمختصر.
* **ممنوع كسر الهوية البصرية:** حافظ على خط `Lyon Arabic Display` الأوفلاين (`fonts.css`)، أيقونات SVG المفرغة، لوحة الألوان الداكنة والذهبية، زر الحساب الدائري جوه الشريط العلوي، وعدم وجود إطار أصفر داخل مربع كتابة المساعد.
