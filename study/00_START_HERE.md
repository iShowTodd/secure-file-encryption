# 00 — ابدأ هنا (Start Here): خريطة المذاكرة وخطة الامتحان الشفوي

## Top 10 Must-Know Points (أهم 10 نقط لازم تكون عارفهم قبل ما تبدأ)

1. `[CODE]` المشروع اسمه **Secure File Encryption System**: عبارة عن **ASP.NET Core Web API** (`backend/`, .NET 10) + **React SPA** (`frontend/`, Vite + Tailwind CSS v4) + **Docker** (`docker-compose.yml`).
2. `[CODE]` المشروع بيقدم 4 وظائف أساسية في `CryptoController` (`backend/Controllers/CryptoController.cs`): **Encrypt**, **Decrypt**, **Compare**, **Verify**.
3. `[CODE]` التشفير بيدعم خوارزميتين (`AlgorithmType` في `backend/Models/Enums/AlgorithmType.cs`): **AES** (`AES = 1`, مفتاح 256-bit) و **DES** (`DES = 2`, مفتاح 56-bit effective من 64-bit).
4. `[CODE]` + `[LIBRARY]` إحنا مش بنكتب الـ rounds ولا الـ S-boxes بإيدينا؛ الكود بتاعنا بينادي `Aes.Create()` و `DES.Create()` و `EncryptCbc` / `DecryptCbc` من مكتبة .NET (`System.Security.Cryptography`) جوه `AesService` و `DesService`.
5. `[CODE]` بنحمي الباسورد عن طريق **PBKDF2** (`KeyDerivationService.DeriveKeys`) باستخدام `SHA-256` و `100,000` iteration و **Salt** عشوائي 16 بايت لكل ملف، علشان نطلع مفتاحين مستقلين: مفتاح تشفير ومفتاح `HMAC-SHA256` (32 بايت).
6. `[CODE]` بنشتغل بنمط **Encrypt-then-MAC**: بنحسب `HMACSHA256` على كل الهيدر + النص المشفر `[1B algo][16B salt][IV][ciphertext]`، وعند فك التشفير بنتحقق من الـ HMAC الأول بـ `CryptographicOperations.FixedTimeEquals` قبل ما نفك التشفير.
7. `[CODE]` حجم الملف المشفر معروف بالملّي: في AES هو `1 + 16 + 16 + padded_ciphertext + 32`، وفي DES هو `1 + 16 + 8 + padded_ciphertext + 32`.
8. `[CODE]` الفلتر الأمامي (`frontend/src/api/cryptoApi.js`) بيبني اسم الملف اللي هيتحمل بنفسه لأن المتصفح مش بيقدر يقرأ `Content-Disposition` عبر **CORS**، وبيفحص حجم الملف (حد أقصى `50 MB`) قبل ما يرفع.
9. `[THEORY]` في الامتحان الشفوي، المقارنة بين **DES** و **AES** هي قلب الموضوع: DES بلوك 64-bit ومفتاح فعلي 56-bit (ممكن يتكسر بـ brute force)، بينما AES بلوك 128-bit ومفتاح 256-bit (آمن وسريع).
10. `[THEORY]` مادة **Network Security** بتشمل كمان **Nmap** (فحص البورتات والخدمات والـ OS)، لازم تكون فاهم علاقته بتأمين السيرفر اللي مشغل الـ API بتاعنا (ملف `08_nmap_primer.md`).

---

## 1. الـ 60-Second Pitch (تقول إيه للدكتور في أول دقيقة لو قالك: "احكيلي عن مشروعك")

> "مشروعنا هو **Secure File Encryption System** — تطبيق ويب لتشفير وفك تشفير الملفات ومقارنة الأداء والأمان بين **AES-256** و **DES** والتحقق من سلامة الملفات بـ **SHA-256**.
>
> الـ Backend مبني بـ **ASP.NET Core (.NET 10)** والـ Frontend بـ **React (Vite + Tailwind CSS)**، والاتنين شغالين في **Docker** عبر `docker-compose.yml`.
>
> بدل ما نستخدم الباسورد مباشرة كمفتاح، بنشتق منها مفتاحين مستقلين باستخدام **PBKDF2-HMAC-SHA256** مع `100,000` iteration و **Random Salt** 16 بايت لكل ملف: مفتاح للتشفير ومفتاح للـ **HMAC-SHA256**.
>
> التشفير شغال بـ **CBC mode** مع **Random IV** و **PKCS7 padding** عبر مكتبة `System.Security.Cryptography` في .NET (`Aes.Create` و `DES.Create`). وبنتبع نمط **Encrypt-then-MAC**: بنحفظ بايت في أول الملف يحدد الخوارزمية (`1` لـ AES أو `2` لـ DES)، وبعده الـ Salt، والـ IV، والنص المشفر، وفي الآخر 32 بايت `HMAC`. عند فك التشفير، الكود بيكتشف الخوارزمية أوتوماتيك من أول بايت، ويتحقق من الـ `HMAC` في زمن ثابت (`FixedTimeEquals`) **قبل** ما يحاول يفك التشفير، علشان نرفض أي باسورد غلط أو ملف متلاعب فيه فوراً من غير تسريب معلومات عن الـ padding.
>
> كمان عملنا Tab للـ **Compare** بيقيس سرعة التشفير وفك التشفير وحجم الملف الناتج بين AES و DES بعد warm-up run، وTab للـ **Verify** بيقارن **SHA-256** للملف الأصلي والمفكوك عشان نتأكد إن الملف رجع مطابق 100%."

---

## 2. ترتيب القراءة الصح (Reading Order)

اقرأ الملفات بالترتيب ده علشان كل ملف بيبني على اللي قبله:

1. `00_START_HERE.md` *(أنت هنا)* — الصورة الكبيرة وخطة الوقت.
2. `01_concepts.md` — أساسيات التشفير من الصفر + مكان كل مفهوم في الكود.
3. `02_des_aes_paper.md` — خوارزميات DES و AES على الورق + ربط الورق بالكود والمكتبة.
4. `03_backend_walkthrough.md` — شرح كل ملف في الـ Backend والـ DI وقرارات التصميم.
5. `04_flows.md` — خطوات كل عملية (Encrypt, Decrypt, Wrong Password, Tampered, Compare, Verify) + هيكل الملف المشفر بايت بايت.
6. `05_frontend_docker.md` — الـ React UI، الـ FormData، الـ CORS، والـ Dockerfiles.
7. `06_numbers_and_examples.md` — أرقام حقيقية من تشغيل فعلي + Hexdump وتحليل كل بايت.
8. `07_security_and_limits.md` — نقط القوة والضعف والمخاطر الأمنية وإيه اللي ممكن نحسّنه.
9. `08_nmap_primer.md` — ملخص **Nmap** للامتحان (موضوع خارج الكود بس أساسي في المادة).
10. `MINDMAP.md` — خريطة ذهنية للمراجعة البصرية السريعة.
11. `09_oral_exam_qa.md` — أكتر من 50 سؤال وجواب للامتحان الشفوي + مصائد الدكاترة.
12. `10_CHEAT_SHEET.md` — ورقة الإنقاذ (صفحتين) لليلة الامتحان والصبح بدري.

---

## 3. خطة المذاكرة بالوقت (Time-Boxed Plan)

### الليلة (حوالي 4 ساعات)

| الوقت | المدة | الملفات | الهدف |
|---|---|---|---|
| **الساعة 1** | 60 دقيقة | `01_concepts.md` + `02_des_aes_paper.md` | تفهم كل مصطلح تشفير (Salt, IV, CBC, PKCS7, PBKDF2, HMAC) وتعرف تشرح DES و AES على الورق وإيه اللي بيحصل جوه `.NET`. |
| **الساعة 2** | 60 دقيقة | `03_backend_walkthrough.md` + `04_flows.md` | تحفظ هيكل الملف المشفر `[1][16][IV][C][32]`، وتعرف ترتيب فحوصات `Decrypt`، وإزاي `CryptoServiceResolver` و `GlobalExceptionHandler` شغالين. |
| **الساعة 3** | 60 دقيقة | `05_frontend_docker.md` + `06_numbers_and_examples.md` + `07_security_and_limits.md` | تفهم مسار الريكويست من React لـ ASP.NET Core، تقرأ أرقام الـ Hexdump (ليه 5 بايت بتبقى 81 في AES و 65 في DES)، وتعرف عيوب المشروع بصراحة. |
| **الساعة 4** | 60 دقيقة | `08_nmap_primer.md` + `09_oral_exam_qa.md` | تراجع أساسيات Nmap، وتختبر نفسك في الأسئلة الشفوية (خصوصاً الأسئلة الفخاخ و"explain this line"). |

### بكرة الصبح قبل الامتحان (30 دقيقة)

| المدة | الملف | هتعمل إيه؟ |
|---|---|---|
| **15 دقيقة** | `MINDMAP.md` + `10_CHEAT_SHEET.md` | راجع الـ Cheat Sheet، اسمع لنفسك الـ 60-Second Pitch، راجع جدول المقارنة بين DES و AES ومعادلات الأحجام. |
| **15 دقيقة** | `09_oral_exam_qa.md` (أصعب 10 أسئلة) | راجع أسئلة الـ Traps (زي: ليه DES مفتاحه 56 بت مش 64؟ وليه الـ HMAC مش بيفرق بين الباسورد الغلط والملف المتعدل؟). |

---

## 4. Self-Check Questions (اختبر نفسك بعد ما تبدأ)

1. إيه هما الأربع endpoints الموجودين في `CryptoController`؟
2. هل الكود بتاعنا بيكتب S-boxes بتاعة AES أو DES بإيده؟ إيه اسم الكلاسات في `.NET` اللي بتنفذ التشفير؟
3. إيه هي الخمس أجزاء المكونة للملف المشفر (`.enc`) بالترتيب؟
4. لو معاك باسورد واحد وشفرت بيه نفس الملف مرتين، هل الملفين المشفرين هيطلعوا زي بعض؟ ليه؟
5. ليه React هو اللي بيكوّن اسم الملف عند التحميل (زي `.enc` أو حذفها) بدل ما يأخده من الـ Backend؟

---

## Answers (الإجابات)

1. `[CODE]` في `backend/Controllers/CryptoController.cs`:
   - `POST /api/crypto/encrypt`
   - `POST /api/crypto/decrypt`
   - `POST /api/crypto/compare`
   - `POST /api/crypto/verify`
2. `[CODE]` + `[LIBRARY]` لأ، الكود بتاعنا مش بيكتب S-boxes ولا rounds. خدماتنا (`AesService` و `DesService`) بتنادي `Aes.Create()` و `DES.Create()` ثم `EncryptCbc` و `DecryptCbc` من مكتبة `System.Security.Cryptography`.
3. `[CODE]` بالترتيب: `[1 byte Algorithm ID]` + `[16 bytes Salt]` + `[IV (16B AES / 8B DES)]` + `[Ciphertext (padded)]` + `[32 bytes HMAC-SHA256]`.
4. `[CODE]` لأ، هيطلعوا مختلفين تماماً في كل مرة، لأن `AesService.Encrypt` و `DesService.Encrypt` بيولدوا **Salt** عشوائي جديد (16 بايت) و **IV** عشوائي جديد باستخدام `RandomNumberGenerator.GetBytes` في كل عملية تشفير.
5. `[CODE]` زي ما مكتوب في تعليق `frontend/src/api/cryptoApi.js`: المتصفحات مش بتقدر تقرأ header الـ `Content-Disposition` عبر أصول مختلفة (**CORS**) إلا لو اتعمله expose مخصوص، فالتطبيق بيبني الاسم في الـ Frontend (`${file.name}.enc` أو يشيل `.enc`).
