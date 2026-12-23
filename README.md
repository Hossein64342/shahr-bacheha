# شهرهای بچه‌ها

## ۱. Firebase
1. در console.firebase.google.com پروژه بسازید.
2. Authentication > Sign-in method > **Anonymous** را فعال کنید.
3. Firestore Database > Create database (حالت Production).
4. محتوای `firestore.rules` را در تب Rules بگذارید و Publish کنید.
5. Project settings > Your apps > Web؛ مقادیر را در `firebase.js` بنویسید.

## ۲. انتشار (یکی از دو راه)
**GitHub Pages:** مخزن بسازید، همه فایل‌ها را آپلود کنید، سپس Settings > Pages > Branch: main.
دامنه: در همان صفحه Custom domain را وارد کنید و در DNS رکورد CNAME به `USERNAME.github.io` بسازید.

**Firebase Hosting:**
```
npm i -g firebase-tools
firebase login
firebase init hosting   # پوشه public را "." بگذارید؛ single-page: No؛ index.html بازنویسی نشود
firebase deploy
```
دامنه: Hosting > Add custom domain.

در Authentication > Settings > Authorized domains دامنه سایت را اضافه کنید.

## ۳. ربات (BotFather@)
1. `/newbot`، نام و یوزرنیم؛ Token را مخفی نگه دارید (این برنامه به آن نیاز ندارد و نباید در کد باشد).
2. `/setmenubutton`، انتخاب ربات، ارسال آدرس HTTPS سایت و عنوان دکمه.
3. `/mybots` > Bot Settings > Configure Mini App: همان آدرس.
4. `/setcommands`: `start - شروع`
5. `/setdomain` فقط برای Login Widget لازم است، نه این برنامه.
6. `/menu` فرمان BotFather نیست؛ دکمه منو با `/setmenubutton` تنظیم می‌شود.

## ۴. مدیر
برنامه را باز کنید، UID پایین صفحه را در `ADMIN_UIDS` (فایل firebase.js) و در تابع `admin()` قوانین بگذارید: `['UID']`.

## محدودیت امنیتی
هویت تلگرام سمت سرور تأیید نمی‌شود؛ فرد فنی می‌تواند با نام یا آیدی جعلی ثبت کند. رفع آن نیازمند سروری است که `initData` را با Token بررسی کند (مثلاً Cloud Functions در پلن Blaze).
ورود ناشناس به دستگاه وابسته است؛ اگر کاربر دستگاه عوض کرد، مدیر ثبت قبلی را حذف کند تا دوباره ثبت کند.

## داده شهرها
از github.com/sajaddp/list-of-cities-in-Iran (شرایط مجوز همان مخزن برقرار است).
