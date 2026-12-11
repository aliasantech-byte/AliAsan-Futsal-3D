# AliAsan Futsal 3D

نسخه آزمایشی اول بازی فوتسال سه‌بعدی اندروید.

## ویژگی‌ها
- زمین فوتسال سه‌بعدی ساخته‌شده با Three.js
- کنترل لمسی جوی‌استیک
- دکمه پاس و شوت
- دروازه‌بان ساده و گل‌شماری
- ساخت APK با GitHub Actions

## ساخت محلی نسخه وب
```bash
npm install
npm run dev
```

## ساخت APK
پروژه را در یک مخزن GitHub با نام `AliAsan-Futsal-3D` قرار بده و فایل‌ها را push کن.
از بخش **Actions** گردش‌کار `Build AliAsan Futsal 3D APK` را اجرا کن.
پس از پایان موفق، در بخش Artifacts فایل `AliAsan-Futsal-3D-debug` را دانلود و APK داخل ZIP را روی گوشی نصب کن.

این خروجی نسخه Debug برای آزمایش است؛ برای انتشار عمومی باید نسخه Release امضاشده تولید شود.
