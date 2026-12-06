# 10 — ورقة الإنقاذ ليلة الامتحان (2-Page Cheat Sheet)

## Top 10 Must-Know Points (الخلاصة المطلقة)

1. `[CODE]` المشروع: **ASP.NET Core Web API (.NET 10)** + **React (Vite + Tailwind v4)** + **Docker** (`3000` UI, `8080` API/Swagger).
2. `[CODE]` + `[LIBRARY]` لا نكتب rounds/S-boxes يدوياً؛ نستدعي `Aes.Create()`, `DES.Create()`, `EncryptCbc`, `DecryptCbc` من `System.Security.Cryptography`.
3. `[CODE]` هيكل `.enc`: `[1B Algo ID (1/2)] [16B Salt] [IV (16B AES / 8B DES)] [Ciphertext] [32B HMAC-SHA256]`.
4. `[CODE]` الـ HMAC يغطي `[Algo + Salt + IV + Ciphertext]` ويُفحص بـ `FixedTimeEquals` **قبل** `DecryptCbc` (Encrypt-then-MAC).
5. `[CODE]` `PBKDF2` بـ `SHA-256` و `100,000` iteration يشتق `64B` لـ AES (`32+32`) و `40B` لـ DES (`8+32`).
6. `[CODE]` أي باسورد غلط أو تعديل في الملف ← `WrongPasswordException` (**400**). ملف فاضي/قصير/هيدر غلط ← `CorruptedFileException` (**422**).
7. `[THEORY]` **DES**: بلوك `64-bit`, مفتاح فعلي `56-bit` (8 parity bits), `16` Feistel rounds (مكسور). **AES-256**: بلوك `128-bit`, مفتاح `256-bit`, `14` SPN rounds (آمن).
8. `[CODE]` في `Compare`: `BenchmarkService` بيعمل warm-up بـ 4 بايت، والزمن يشمل PBKDF2 (~100ms)، عشان كده الفرق يبان في الملفات الكبيرة (1 MB).
9. `[CODE]` `cryptoApi.js` يبني اسم التحميل في React بسبب CORS، و `VITE_API_URL` بتندمج وقت Docker build (`ARG`).
10. `[THEORY]` **Nmap** (خارج الكود): `-sS` (SYN/Half-open), `-sT` (Connect), `-sV` (Version), `-O` (OS), حالات البورت: `open`, `closed`, `filtered`.

---

## 1. المعادلات والأحجام (Formulas & Verified Real Sizes)

- **Padding PKCS7:** $\text{padded}(N, B) = (\lfloor N / B \rfloor + 1) \times B$
  *(لو $N$ مضاعف لـ $B$، بيتضاف بلوك كامل $B$ زيادة!)*
- **حجم AES الكلي:** `1 + 16 + 16 + padded(N, 16) + 32 = 65 + padded(N, 16)` (الحد الأدنى = `81 B`)
- **حجم DES الكلي:** `1 + 16 + 8 + padded(N, 8) + 32 = 57 + padded(N, 8)` (الحد الأدنى = `65 B`)
- **مشتق PBKDF2:** `AES = 32 (Enc) + 32 (HMAC) = 64 bytes` | `DES = 8 (Enc) + 32 (HMAC) = 40 bytes`

| Input $N$ | AES Ciphertext | **AES Total (Real Run)** | DES Ciphertext | **DES Total (Real Run)** |
|---|---|---|---|---|
| **5 bytes** (`"hello"`) | 16 B (`+11×0x0B`) | **81 bytes** | 8 B (`+3×0x03`) | **65 bytes** |
| **16 bytes** | 32 B (`+16×0x10`) | **97 bytes** | 24 B (`+8×0x08`) | **81 bytes** |
| **21 bytes** | 32 B (`+11×0x0B`) | **97 bytes** | 24 B (`+3×0x03`) | **81 bytes** |
| **1,048,576 B (1 MB)** | 1,048,592 B (`+16`) | **1,048,657 bytes** | 1,048,584 B (`+8`) | **1,048,641 bytes** |

---

## 2. هيكل الملف المشفر (File Layout)

```text
+--------+------------+----------------------+-------------------+------------------+
| AlgoID |    Salt    |          IV          |    Ciphertext     |   HMAC-SHA256    |
|  1 B   |    16 B    |  16B (AES) / 8B (DES)|  N * BlockSize B  |       32 B       |
+--------+------------+----------------------+-------------------+------------------+
|<------------------ body (covered by HMACSHA256) -------------->|
```

---

## 3. خطوات Encrypt و Decrypt بالترتيب

### Encrypt (`CryptoController.Encrypt` → `AesService`/`DesService.Encrypt`)
1. Validate file (`>0`, `<=50 MB`), password (`!IsNullOrWhiteSpace`), `Enum.IsDefined(Algorithm)` → else **400**.
2. Read `byte[] data` → `_resolver.GetService(Algorithm)`.
3. Generate `salt` (`16B` CSPRNG) → `DeriveKeys(password, salt, KeySize)` via PBKDF2 (`100k`, SHA-256).
4. Generate `iv` (`16B` AES / `8B` DES) → `EncryptCbc(data, iv, PaddingMode.PKCS7)`.
5. Assemble `body = [algo][salt][iv][ciphertext]` → `hmac = HMACSHA256.HashData(hmacKey, body)`.
6. Return `body + hmac` as `<name>.enc`.

### Decrypt (`CryptoController.Decrypt` → `Resolver` → `AesService`/`DesService.Decrypt`)
1. Validate file & password (`ValidateFileAndPassword`) → else **400**.
2. `Resolver.GetServiceFromEncryptedFile`: empty OR `byte[0]` not in `{1, 2}` → `CorruptedFileException` (**422**).
3. Check `Length >= minLength` (`81` AES / `65` DES) → else `CorruptedFileException` (**422**).
4. Check `byte[0] == (byte)Algorithm` → else `CorruptedFileException` (**422**).
5. Split `salt, iv, ciphertext, storedHmac` → `DeriveKeys(password, salt, KeySize)`.
6. Compute `HMACSHA256(hmacKey, body)` and compare via `FixedTimeEquals` → mismatch throws `WrongPasswordException` (**400**).
7. `DecryptCbc(ciphertext, iv, PaddingMode.PKCS7)` (on `CryptographicException` → `CorruptedFileException` **422**).
8. Strip `.enc` (or append `.dec`) and download.

---

## 4. جدول المقارنة DES vs AES

| الخاصية | DES | AES-256 (في المشروع) |
|---|---|---|
| **الهيكل** | Feistel Network | SPN (4×4 State) |
| **حجم البلوك** | `64 bits` (`8 bytes`) | `128 bits` (`16 bytes`) |
| **طول المفتاح** | `64-bit` اسمي / **`56-bit` فعلي** | **`256 bits`** (`32 bytes`) |
| **عدد الجولات** | `16` rounds | `14` rounds (الـ14 بدون MixColumns) |
| **Brute Force** | $2^{56} \approx 7.2\times 10^{16}$ (ساعات!) | $2^{256} \approx 1.15\times 10^{77}$ (مستحيل!) |
| **الأمان والأداء** | ضعيف ومكسور، أبطأ على 1 MB (`121.4ms`) | آمن جداً، أسرع بـ **AES-NI** (`106.0ms` على 1 MB) |

---

## 5. 15 One-Line Answers (إجابات في سطر واحد)

1. **هل كتبت الخوارزمية بإيدك؟** لأ، استعملنا `.NET` (`Aes.Create`, `DES.Create`, `EncryptCbc`) تطبيقاً لـ *Don't roll your own crypto*، وصممنا المنظومة الأمنية حولها.
2. **ليه DES مفتاحه 56 بت مش 64؟** لأن كل بايت من الـ 8 بايت فيه 1 `parity bit` فبيفضل $8 \times 7 = 56$ بت للمفتاح.
3. **إيه الفرق بين Salt و IV؟** الـ Salt (`16B`) لـ `PBKDF2` لمنع تشابه مفاتيح الباسورد المتكرر، والـ IV (`16B`/`8B`) لـ `CBC` لمنع تشابه أول بلوك مشفر.
4. **ليه CBC مش ECB؟** ECB بيشفر البلوكات المتشابهة بنفس الناتج ويكشف الأنماط؛ CBC بيعمل XOR مع البلوك السابق والـ IV.
5. **ليه بنفحص HMAC قبل DecryptCbc؟** لمنع التلاعب وهجوم **Padding Oracle Attack**.
6. **ليه FixedTimeEquals مش ==؟** عشان مقارنة بايت ببايت بتكشف مكان الخطأ بالوقت (**Timing Attack**).
7. **ليه HMAC مش بيفرق بين باسورد غلط وملف معدل؟** لأن الحالتين بينتجوا `computedHmac != storedHmac`.
8. **ليه `Compare` بتعمل warm-up؟** لتسخين الـ JIT قبل قياس الوقت بـ `Stopwatch.GetTimestamp()`.
9. **ليه أوقات الملفات الصغيرة متقاربة في Compare؟** لأن ~100 ms رايحة في `PBKDF2` (`100,000` iteration) للاتنين.
10. **ليه ملف 16 بايت بيكبر لـ 97 في AES؟** لأنه مضاعف للبلوك (16) فـ PKCS7 بيضيف بلوك كامل زيادة (`16B`) + `65B` هيدر وHMAC.
11. **ليه React بيبني اسم الملف بنفسه؟** لأن CORS بيمنع قراءة `Content-Disposition` من الـ Backend.
12. **ليه `VITE_API_URL` في Docker `ARG`؟** لأن Vite بيدمجها وقت الـ `npm run build` في ملفات الـ JS الثابتة اللي بيخدمها Nginx.
13. **أكبر قيد في Backend؟** قراءة الملف كله في الرام (`byte[]`) مع حد `50 MB` بدل Streaming (`CryptoStream`).
14. **أهم 3 تحسينات للـ Production؟** AES-GCM + Streaming، قفل `Development`/Swagger وتفعيل HTTPS + Rate Limit، ورفع PBKDF2 أو Argon2id مع حفظه في الهيدر.
15. **إيه الفرق بين `closed` و `filtered` في Nmap؟** `closed` الجهاز رد بـ `RST` (مفيش خدمة)؛ `filtered` الـ Firewall منع الرد (مفيش جواب).

---

## Self-Check Questions (5 أسئلة سريعة قبل النوم)

1. ملف `21 bytes` هيبقى كام بايت في AES وكام بايت في DES؟
2. إيه اللي في ملف `.enc` بيتغطى بالـ HMAC؟
3. إيه الـ HTTP status لو الباسورد غلط؟ وإيه لو رفعت `.txt`؟
4. كام مرة `PBKDF2` بتتنده في طلب واحد لـ `/api/crypto/compare`؟
5. في Docker، بورت الـ Frontend كام وبورت الـ Backend كام؟

## Answers (الإجابات)
1. `[CODE]` `97 bytes` في AES، و `81 bytes` في DES.
2. `[CODE]` `[Algorithm ID (1B) + Salt (16B) + IV (16B/8B) + Ciphertext]`.
3. `[CODE]` باسورد غلط = **400** (`WrongPasswordException`). ملف `.txt` = غالباً **422** (`CorruptedFileException` من الـ Resolver).
4. `[CODE]` **8 مرات** (warm-up encrypt/decrypt + timed encrypt/decrypt لكل من AES و DES).
5. `[CODE]` Frontend على `3000` (جوه الحاوية `80`) و Backend على `8080` (جوه الحاوية `8080`).
