# قواعد العمل على مشروع Railway Library

## 1. الملفات المحمية
لا تلمس أو تعدّل الملفات التالية إلا إذا طلب المستخدم ذلك صراحةً:
- `assets/js/data.js`
- `assets/js/glossary-data.js`
- `assets/js/flashcards-data.js`
- `assets/js/summaries-data.js`

## 2. فحوصات ما قبل الرفع
قبل أي عملية رفع على GitHub:
- تأكد أنه لا توجد ملفات تحتوي على `(1)` في اسمها داخل المشروع (خارج `.git`).
- حدّث رقم الكاش في `service-worker.js` (`SHELL_CACHE` و `FILES_CACHE`) إذا كان هناك تعديل على ملفات التطبيق.
- شغّل `git status` واعرض التغييرات للمستخدم قبل الرفع.

## 3. الرفع بعد الموافقة
بعد موافقة المستخدم على التعديل، نفّذ مباشرةً:
1. `git add .`
2. `git commit -m "<وصف واضح للتعديل>"`
3. `git push origin main`
