# أكريلي - Ekrilidz

منصة إعلانات ذكية للجزائر. مبنية بـ HTML/CSS/JS + Firebase (Auth + Firestore + Storage).

## البنية الكاملة

```
ekrili_clean/
├── index.html              # الرئيسية + عرض الإعلانات المميزة
├── login.html              # تسجيل الدخول
├── register.html           # إنشاء حساب جديد
├── listings.html           # تصفح + فلاتر + pagination + بحث
├── listings-map.html       # عرض الإعلانات على الخريطة (Leaflet)
├── listing-detail.html     # تفاصيل + خريطة + تواصل + مفضلة + مشاركة
├── create-listing.html     # إضافة إعلان (Storage + GPS + كاميرا)
├── Owner.html              # لوحة تحكم المُعلن (إعلاناتي + إحصائيات)
├── messages.html           # صندوق الوارد + الرسائل المرسلة
├── profile.html            # بروفايل المستخدم + تعديل البيانات
├── favorites.html          # قائمة المفضلة
│
├── css/
│   ├── theme.css           # الثيم الموحّد (CSS variables + components)
│   └── animations.css      # انتقالات + skeletons + ripple + toast
│
├── js/
│   ├── firebase-init.js    # تهيئة Firebase + App Check + requireAuth + logout
│   ├── sanitize.js         # esc() + el() للحماية من XSS
│   └── ux-helpers.js       # toast + confirmDialog + ripple + skeleton + stagger
│
├── pwa/
│   ├── sw.js               # Service Worker (network-first + cache fallback)
│   └── pwa-register.js     # SW registration + install banner + offline indicator
│
├── manifest.webmanifest    # PWA manifest (RTL, theme color, shortcuts)
│
├── icons/                  # 8 PWA icons (72, 96, 128, 144, 152, 192, 384, 512)
│
├── tests/
│   └── security.test.js    # 33 اختبار أمان (XSS, auth, rules, PWA, a11y)
│
├── firestore.rules         # Security Rules لـ Firestore
├── storage.rules           # Security Rules لـ Storage
├── package.json            # npm scripts (test, serve, dev)
├── .gitignore
└── README.md
```

## الصفحات (9 صفحات كاملة)

| الصفحة | الوظيفة |
|--------|---------|
| `index.html` | الرئيسية، عرض الأقسام + إعلانات مميزة |
| `login.html` | تسجيل دخول + وضع زائر |
| `register.html` | إنشاء حساب مع password strength meter |
| `listings.html` | تصفح + فلاتر بالقسم + 4 طرق فرز + pagination |
| `listing-detail.html` | تفاصيل + صور + مفضلة + مشاركة + إرسال رسالة |
| `create-listing.html` | نموذج نشر + GPS + كاميرا + رفع Storage |
| `Owner.html` | لوحة تحكم: إعلاناتي، إحصائيات، حذف |
| `messages.html` | صندوق وارد + مرسلة + اتصال + عرض إعلان |
| `profile.html` | بروفايل + إحصائيات + تعديل + logout |
| `favorites.html` | المفضلة مع إمكانية الإزالة |

## النظام الأمني

| الطبقة | الحماية |
|--------|---------|
| **Auth** | Firebase Auth (Email/Password) + redirect guard |
| **Firestore Rules** | قراءة عامة، كتابة للمالك، quota، validation، favorites subcollection |
| **Storage Rules** | رفع للمالك، حد 5MB، نوع image فقط |
| **App Check** | reCAPTCHA v3 (لمنع bots) |
| **XSS** | `esc()` + DOM API (`textContent`, `createElement`) - لا `innerHTML` مع بيانات |
| **URL Safety** | الصور تُتحقق بـ regex (http/https فقط) |
| **Auth State** | `auth.currentUser` كمصدر حقيقة (مو localStorage) |
| **CSRF** | Firebase tokens (ما نحتاج CSRF إضافي) |
| **Quota** | Server-side check قبل الرفع + Rules enforcement |

## نظام الـ VIP

- **حساب عادي**: 2 إعلانات فقط (يُفرض في Rules + UI)
- **ترقية VIP**: صورة من الكاميرا + GPS = VIP مجاني
  - ظهور في صدارة البحث
  - نشر غير محدود
  - شارة "موثق بعدسة المنصة 📸"
  - +50 نقطة وفاء
- **العداد**: `users/{uid}.listingsCount` (يُحدّث بـ `increment()`)
- **المفضلة**: `users/{uid}/favorites/{listingId}` (subcollection)

## Firebase Schema

```
listings/{listingId}
  - hostId, title, type, city, price, paymentType
  - description, image (URL), lat, lng
  - isVerified (VIP flag), searchTerms
  - createdAt

users/{userId}
  - name, email, phone
  - listingsCount, vip, verified
  - createdAt, updatedAt
  └── favorites/{listingId}
       - createdAt

messages/{messageId}
  - senderId, senderName, senderPhone
  - recipientId, listingId, listingTitle
  - message, read, createdAt
```

## خطوات النشر

### 1. Firebase Console
1. أنشئ مشروع في [Firebase Console](https://console.firebase.google.com/)
2. فعّل **Authentication → Email/Password**
3. أنشئ **Firestore Database** (production mode)
4. فعّل **Storage**

### 2. قيّد API Key (حرج!)
في [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials):
- اضغط على Web API Key
- **Application restrictions**: HTTP referrers → أضف نطاقك
- **API restrictions**: Restrict to → Firebase APIs فقط

### 3. ارفع Security Rules
```bash
firebase deploy --only firestore:rules,storage
```

أو يدوياً من Console → الصق محتوى `firestore.rules` و `storage.rules`.

### 4. فعّل App Check
1. Firebase Console → App Check → reCAPTCHA v3
2. سجّل نطاقك واحصل على Site Key
3. ضع المفتاح في `js/firebase-init.js` مكان `YOUR_RECAPTCHA_SITE_KEY_HERE`
4. فعّل enforcement على Firestore و Storage

### 5. حدّث config
في `js/firebase-init.js` ضع `firebaseConfig` مشروعك.

### 6. شغّل محلياً
```bash
npx serve .  # أو: python3 -m http.server 5500
```

## اختبار سريع

- ✅ تسجيل حساب جديد
- ✅ إضافة إعلان + GPS + صورة
- ✅ ترقية VIP تلقائية
- ✅ تصفح + فلترة
- ✅ مفضلة + إزالة
- ✅ إرسال رسالة + استلامها
- ✅ تعديل بروفايل
- ✅ لوحة تحكم المُعلن
- ✅ حذف إعلان (مع الصورة من Storage)

## اختبارات الأمان (تلقائي)

```bash
npm test
```

**33 اختبار** يغطون:
- 🔐 تسريب API Keys في HTML
- 🔐 تكرار Firebase config
- 🔐 XSS (innerHTML, eval, document.write)
- 🔐 Firestore Rules (ownership, quota, validation)
- 🔐 Storage Rules (size, type, ownership)
- 🔐 Auth guards على الصفحات المحمية
- 🔐 PWA (manifest, SW, theme-color)
- 🔐 Accessibility (lang, dir, viewport, title)

آخر نتيجة: **33/33 ✅**

## اختبارات الأمان (يدوي)

- محاولة تعديل إعلان مستخدم آخر → Permission Denied
- رفع صورة >5MB → Permission Denied
- رفع ملف PDF (مش image) → Permission Denied
- 3rd إعلان لحساب عادي → Permission Denied
- حقن `<script>` في عنوان → يُعرض كنص (لا ينفذ)

## TODO (مستقبلي)

- [ ] PWA manifest + service worker (offline)
- [ ] اختبارات Vitest + Playwright
- [ ] CI/CD (GitHub Actions)
- [ ] Multi-language (ar/fr)
- [ ] Pagination بـ cursor (أفضل من offset)
- [ ] Push notifications
- [ ] خريطة تفاعلية للبحث بالموقع
- [ ] نظام تقييم ومراجعات
- [ ] لوحة admin للإشراف
