# 01 — مفاهيم التشفير من الصفر (Crypto Concepts)

## Top 10 Must-Know Points

1. `[THEORY]` الـ **Bit** هو أصغر وحدة بيانات (`0` أو `1`)، والـ **Byte** = `8 bits` (من `0` لـ `255`). الملفات كلها في الآخر عبارة عن array of bytes (`byte[]`).
2. `[THEORY]` الـ **Symmetric encryption** بيستخدم **نفس المفتاح** للتشفير وفك التشفير (زي AES و DES)، وهو أسرع بكتير من الـ **Asymmetric encryption** (زي RSA) ومناسب لتشفير الملفات.
3. `[THEORY]` الـ **Block cipher** بيشفر البيانات حتة بحتة بحجم ثابت (**Block**: `64 bits = 8 bytes` في DES، و `128 bits = 16 bytes` في AES).
4. `[THEORY]` مبدأا Claude Shannon للتشفير القوي: **Confusion** (تخبي العلاقة بين المفتاح والنص المشفر عن طريق substitution/S-boxes) و **Diffusion** (لو غيرت bit واحد في الـ plaintext يتغير نص الـ ciphertext تقريباً عن طريق permutation/mixing).
5. `[CODE]` + `[LIBRARY]` إحنا بنستخدم **CBC mode** (Cipher Block Chaining) بدل **ECB** لأن ECB بيشفر كل بلوك لوحده فبيسيب أنماط متشابهة باينة؛ CBC بيخلي كل بلوك يتعمله XOR مع البلوك المشفر اللي قبله، وأول بلوك بيتعمله XOR مع **IV** عشوائي (`AesService.Encrypt` و `DesService.Encrypt`).
6. `[CODE]` + `[LIBRARY]` علشان الـ Block cipher محتاج طول الملف يكون من مضاعفات حجم البلوك، بنستخدم **PKCS7 padding** (`PaddingMode.PKCS7` في `AesService` و `DesService`).
7. `[CODE]` + `[LIBRARY]` كلمة سر المستخدم مش بتنفع كمفتاح تشفير مباشرة، فبنمررها في **PBKDF2** (`KeyDerivationService.DeriveKeys`) مع **Salt** عشوائي 16 بايت و `100,000` iteration بـ `SHA-256` علشان نطلع `EncryptionKey` + `HmacKey` ونبطّأ الـ **Brute force**.
8. `[CODE]` + `[LIBRARY]` الـ **Hash function** (`SHA256.HashData` في `HashService.ComputeSha256`) دالة اتجاه واحد (one-way) بتطلع بصمة 32 بايت (64 حرف hex) علشان نتحقق إن الملف الأصلي والمفكوك متطابقين.
9. `[CODE]` بنستخدم **Encrypt-then-MAC** باستخدام **HMAC-SHA256** (`HMACSHA256.HashData` في `AesService` و `DesService`): بنحسب HMAC على `[algorithm + salt + IV + ciphertext]` بعد التشفير، وبنتحقق منه قبل فك التشفير.
10. `[CODE]` + `[LIBRARY]` مقارنة الـ HMAC بتحصل بدالة **Constant-time comparison** (`CryptographicOperations.FixedTimeEquals` في `AesService.Decrypt` و `DesService.Decrypt`) علشان نمنع **Timing attack**.

---

## 1. الوحدات الأساسية: Bit, Byte, Block, Plaintext, Ciphertext, Key

### Bit و Byte
- **التعريف:** `[THEORY]` الـ **Bit** (Binary Digit) هو خانة واحدة قيمتها يا `0` يا `1`. الـ **Byte** هو تجميعة من `8 bits`، ويقدر يمثل رقم من `0` لحد `255` (أو حرف زي `'h'` = `0x68` = `01101000`).
- **ليه موجودين:** الكمبيوتر بيخزن ويبعت كل الملفات (صور، نصوص، PDF) كسلسلة bytes.
- **مثال رقمي صغير:** كلمة `"hello"` = 5 حروف = `5 bytes` = `5 × 8 = 40 bits`. بالـ hex: `68 65 6c 6c 6f`.
- **في الكود:** `[CODE]` في `CryptoController.ReadFileBytesAsync` (`backend/Controllers/CryptoController.cs`)، الملف المرفوع بيتقرأ جوه `byte[]`.

### Plaintext, Ciphertext, Key
- **التعريف:** `[THEORY]`
  - **Plaintext:** البيانات الأصلية المفهومة قبل التشفير (مثلاً `data` في الكود).
  - **Ciphertext:** البيانات بعد التشفير اللي شكلها عشوائي ومحدش يفهمها بدون المفتاح.
  - **Key:** سرّ رقمي (سلسلة bytes بطول محدد) بيتحكم في عملية التشفير وفك التشفير.
- **ليه موجودين:** بدل ما نخبي طريقة الخوارزمية (Security through obscurity)، الخوارزمية معروفة للكل والأمان كله معتمد على سرية الـ **Key** (مبدأ Kerckhoffs).
- **مثال رقمي صغير:** لو الـ Plaintext بايت `0x41` (`'A'`) ومفتاح XOR بسيط `0x0F`، يبقى Ciphertext = `0x41 XOR 0x0F = 0x4E` (`'N'`).
- **في الكود:** `[CODE]` في `AesService.Encrypt(byte[] data, string password)` (`backend/Services/AesService.cs`)، `data` هو الـ Plaintext، و `encryptionKey` (طوله `32 bytes` = `256 bits` في AES، أو `8 bytes` = `64 bits` في DES) هو الـ Key، و `ciphertext` هو الناتج.

### Block
- **التعريف:** `[THEORY]` الـ **Block** هو قطعة بيانات بحجم ثابت بتدخل لخوارزمية التشفير مرة واحدة.
- **ليه موجود:** خوارزميات الـ Block cipher مصممة تشتغل على مصفوفة/حجم ثابت.
- **مثال رقمي صغير:** في DES حجم البلوك `8 bytes` (`64 bits`). في AES حجم البلوك `16 bytes` (`128 bits`). لو عندك ملف `21 bytes`:
  - في AES ده عبارة عن بلوك كامل (`16 bytes`) + `5 bytes` باقيين محتاجين padding عشان يكملوا بلوك تاني (`16 bytes`).
- **في الكود:** `[CODE]` ثابت `BlockSize = 16` في `AesService` (`backend/Services/AesService.cs`)، وثابت `BlockSize = 8` في `DesService` (`backend/Services/DesService.cs`).

---

## 2. Symmetric vs Asymmetric Encryption

- **التعريف:** `[THEORY]`
  - **Symmetric (متماثل):** نفس المفتاح السري يُستخدم للتشفير وفك التشفير (مثال: **AES**, **DES**).
  - **Asymmetric (غير متماثل):** مفتاحين مرتبطين رياضياً: **Public Key** للتشفير و **Private Key** لفك التشفير (مثال: **RSA**, **ECC**).
- **ليه الاتنين موجودين:** Symmetric سريع جداً على الملفات الكبيرة، بس مشكلته إزاي توصل المفتاح السري للطرف التاني بأمان. Asymmetric بيحل مشكلة تبادل المفتاح بس أبطأ بآلاف المرات وحجمه محدود.
- **مثال رقمي صغير:** مفتاح AES طوله `256 bits` (`32 bytes`) وبيشفر ميجابايت في أجزاء من الثانية؛ مفتاح RSA المعادل له في القوة محتاج `3072+ bits` وما ينفعش يشفر ملف 1 MB مباشرة بفعالية.
- **في الكود:** `[CODE]` مشروعنا كله **Symmetric** لأن هدفه تشفير الملفات بباسورد محلي/مشترك، وبيقارن بين `AES` و `DES` (`AlgorithmType` في `backend/Models/Enums/AlgorithmType.cs`).

---

## 3. Block Cipher vs Stream Cipher

- **التعريف:** `[THEORY]`
  - **Block Cipher:** يقسم البيانات إلى blocks بحجم ثابت ويشفر كل block (أمثلة: AES, DES).
  - **Stream Cipher:** يولد سلسلة عشوائية طويلة اسمها **keystream** ويعملها `XOR` مع البيانات bit بـ bit أو byte بـ byte بدون padding (أمثلة: ChaCha20, RC4).
- **ليه مهم نعرف الفرق:** الـ Block cipher لوحده محتاج **Mode of operation** (زي CBC) و **Padding** (زي PKCS7) علشان يقدر يشفر ملفات بأي طول.
- **مثال رقمي صغير:** ملف طوله `5 bytes`:
  - Stream cipher يطلع `5 bytes` ciphertext بالظبط.
  - Block cipher (AES, block = 16 bytes) يطلع `16 bytes` ciphertext بسبب الـ padding.
- **في الكود:** `[CODE]` + `[LIBRARY]` بنستخدم `Aes.Create()` و `DES.Create()` مع `EncryptCbc(..., PaddingMode.PKCS7)` جوه `AesService` و `DesService`. (معلومة زيادة: ممكن تحويل Block cipher لـ Stream cipher باستخدام modes زي CTR أو CFB، لكن مشروعنا اختار CBC).

---

## 4. Confusion and Diffusion

- **التعريف:** `[THEORY]` دول مبدأين حطهم العالم Claude Shannon سنة 1949:
  - **Confusion (الارتباك):** جعل العلاقة بين المفتاح والـ ciphertext معقدة وغير خطية قد الإمكان، بحيث لو عرفت جزء من الـ ciphertext ما تقدرش تستنتج bits من المفتاح. بتتحقق غالباً عن طريق **Substitution** (الـ **S-boxes**).
  - **Diffusion (الانتشار):** نشر تأثير كل bit في الـ plaintext والمفتاح على أكبر عدد من bits الـ ciphertext (**Avalanche effect**: تغيير 1 bit في الدخل يغير ~50% من bits الخرج). بتتحقق عن طريق **Permutation** و **Mixing** (زي P-boxes في DES، و ShiftRows + MixColumns في AES).
- **ليه موجودين:** بدون Confusion المهاجم يحل معادلات خطية ويجيب المفتاح؛ بدون Diffusion المهاجم يلاحظ تغييرات محلية في الملف المشفر ويستنتج مكان التغيير في الأصل.
- **مثال رقمي صغير:** في AES (128-bit)، لو غيرت آخر bit في `"hello"`، الـ 128 bit الناتجين بيتبدل منهم حوالي ~64 bits بشكل عشوائي تماماً.
- **في الكود:** `[LIBRARY]` الـ Confusion (S-boxes) والـ Diffusion (Permutations / MixColumns) بيحصلوا بالكامل جوه تنفيذ .NET لـ `Aes.EncryptCbc` و `DES.EncryptCbc` — مش مكتوبين في كودنا.

---

## 5. Hash Function & SHA-256

- **التعريف:** `[THEORY]` الـ **Cryptographic Hash Function** دالة بتاخد مدخلات بأي طول وبتطلع بصمة بطول ثابت (**Digest**). خصائصها:
  1. **Deterministic:** نفس المدخل يدي نفس البصمة دايماً.
  2. **Pre-image resistant (One-way):** مستحيل عملياً ترجع من الـ hash للأصل.
  3. **Collision resistant:** صعب جداً تلاقي ملفين مختلفين ليهم نفس الـ hash.
  4. **Avalanche effect:** تغيير حرف واحد يقلب الـ hash كله.
- **SHA-256:** بيطلع دايماً `256 bits` = `32 bytes` = `64` حرف Hexadecimal.
- **ليه موجودة في المشروع:** للتحقق من إن الملف المفكوك مطابق تماماً للملف الأصلي بايت ببايت (**Integrity verification**)، وكمان بتدخل جوه PBKDF2 و HMAC.
- **مثال رقمي حقيقي (من تشغيل مشروعنا):** كلمة `"hello"` (5 بايت) الـ SHA-256 بتاعها دايماً:
  `2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824` (64 حرف hex = 32 بايت).
- **في الكود:** `[CODE]` + `[LIBRARY]` في `backend/Services/HashService.cs`:

```csharp
// backend/Services/HashService.cs (lines 8-12)
public string ComputeSha256(byte[] data)
{
    byte[] hash = SHA256.HashData(data);
    return Convert.ToHexString(hash).ToLowerInvariant();
}
```
- سطر 8: الدالة بتاخد مصفوفة بايتات الملف `data`.
- سطر 10: `[LIBRARY]` بتنادي `SHA256.HashData(data)` من .NET لحساب الـ 32 بايت hash.
- سطر 11: بتحول الـ 32 بايت لنص Hex بحروف صغيرة (64 حرف) وترجعه. بيتستخدم في `CryptoController.Verify` وفي `BenchmarkService.Compare`.

---

## 6. Salt (الملح العشوائي)

- **التعريف:** `[THEORY]` قيمة عشوائية (غير سرية، بتتحفظ جنب الملف) بتضاف للباسورد قبل ما ندخلها على دالة اشتقاق المفتاح (PBKDF2).
- **ليه موجود:**
  1. يمنع الـ **Rainbow Tables** (جداول جاهزة لبسوردات معروفة).
  2. لو المستخدم شفّر ملفين بنفس الباسورد (أو مستخدمين اتنين اختاروا نفس الباسورد `"123456"`), كل ملف ياخد مفتاح تشفير ومفتاح HMAC مختلفين تماماً!
- **مثال رقمي صغير:** لو الباسورد `"TestPass123"`، في الملف الأول الـ Salt = `a0 8f d5 ...` يطلع Key #1، وفي الملف التاني Salt = `72 b9 9b ...` يطلع Key #2 مختلف تماماً.
- **في الكود:** `[CODE]` طول الـ Salt متحدد في `appsettings.json` (`"SaltSize": 16`) ومربوط بـ `CryptoOptions.SaltSize`. في `AesService.Encrypt` (`backend/Services/AesService.cs`, line 31) و `DesService.Encrypt` (`backend/Services/DesService.cs`, line 32) بيتولد بـ `RandomNumberGenerator.GetBytes(_options.SaltSize)` وبيتحفظ في بايت `1..16` من الملف المشفر.

---

## 7. IV (Initialization Vector)

- **التعريف:** `[THEORY]` قيمة عشوائية بطول **Block واحد** (`16 bytes` في AES، `8 bytes` في DES)، مش سرية، بتستخدم في أول بلوك في CBC mode علشان تشفير نفس البلوك الأول يطلع مختلف في كل مرة.
- **ليه موجود:** علشان لو عندك ملفين أول 16 بايت فيهم نفس الهيدر (مثلاً PDF أو ZIP)، التشفير ميطلعش نفس أول بلوك مشفر. عكس المفتاح، الـ IV مينفعش يتكرر مع نفس المفتاح، لكن ممكن يتبعت عادي في الهيدر بدون تشفير.
- **مثال رقمي صغير:** أول بلوك من الملف `P1` = `68 65 6c ...`. لو `IV = c7 7c 7b ...`، بنعمل `P1 XOR IV` الأول وبعدين نشفر بالمفتاح `K`.
- **في الكود:** `[CODE]` في `AesService.Encrypt` (`IvSize = 16`) و `DesService.Encrypt` (`IvSize = 8`) بيتولد بـ `RandomNumberGenerator.GetBytes(IvSize)`، ويتخزن مباشرة بعد الـ Salt في الملف المشفر.

---

## 8. Padding (PKCS7)

- **التعريف:** `[THEORY]` إضافة بايتات في آخر البلوك الأخير علشان طول الـ plaintext يبقى من مضاعفات حجم البلوك. في معيار **PKCS#7**: لو ناقصك `N` بايت عشان تكمل البلوك، بتضيف `N` بايت قيمة كل واحد منهم هي الرقم `N` نفسه! ولو الملف أصلاً طوله من مضاعفات البلوك، **بنضيف بلوك كامل زيادة** قيمته كلها = حجم البلوك (عشان عند فك التشفير نعرف نشيل الـ padding بدون التباس).
- **ليه موجود:** الـ Block cipher لازم يستقبل بلوكات كاملة، ومينفعش نسيب آخر بلوك ناقص، وكمان مينفعش نحط أصفار `00` بس لأن الملف الأصلي ممكن يكون آخره فعلاً `00`!
- **مثال رقمي صغير (مهم جداً للامتحان!):**
  - **AES (Block = 16 bytes):**
    - ملف `5 bytes` (`"hello"`): ناقص `11` بايت → نضيف `11` بايت قيمة كل واحد `0x0B` (`11`). الناتج = `16 bytes`.
    - ملف `16 bytes`: من مضاعفات 16 → نضيف بلوك كامل `16` بايت كل واحد `0x10` (`16`). الناتج = `32 bytes`!
    - ملف `21 bytes`: `16 + 5`، البلوك التاني فيه `5` بايت وناقص `11` → نضيف `11` بايت قيمة كل واحد `0x0B`. الناتج = `32 bytes`.
  - **DES (Block = 8 bytes):**
    - ملف `5 bytes`: ناقص `3` → نضيف `03 03 03`. الناتج = `8 bytes`.
    - ملف `16 bytes`: من مضاعفات 8 → نضيف بلوك كامل `8` بايت `08 08 08 08 08 08 08 08`. الناتج = `24 bytes`!
    - ملف `21 bytes`: `8 + 8 + 5`، ناقص `3` → نضيف `03 03 03`. الناتج = `24 bytes`.
- **في الكود:** `[CODE]` + `[LIBRARY]` بنمرر `PaddingMode.PKCS7` لدوال `aes.EncryptCbc(data, iv, PaddingMode.PKCS7)` و `des.EncryptCbc(data, iv, PaddingMode.PKCS7)`؛ مكتبة .NET هي اللي بتضيف وتشيل الـ padding.

---

## 9. CBC Mode (وليه مش ECB؟)

- **التعريف:** `[THEORY]`
  - **ECB (Electronic Codebook):** كل بلوك `Pi` بيتشفر بالمفتاح `K` لوحده: `Ci = E_K(Pi)`. عيبه القاتل: لو `P1 == P2` هيطلع `C1 == C2`! (مشهورة بصورة البطريق بتاعة Linux: في ECB لسه شكل البطريق باين!).
  - **CBC (Cipher Block Chaining):** كل بلوك بيتعمله `XOR` مع البلوك المشفر اللي قبله قبل التشفير:
    - التشفير: `C_1 = E_K(P_1 XOR IV)`، و `C_i = E_K(P_i XOR C_{i-1})`.
    - فك التشفير: `P_1 = D_K(C_1) XOR IV`، و `P_i = D_K(C_i) XOR C_{i-1}`.
- **ليه موجود:** بيخفي التكرار والأنماط في الملفات (حتى لو الملف كله أصفار، كل بلوك مشفر يطلع مختلف). لاحظ كمان إن التشفير في CBC تسلسلي (معتمد على البلوك السابق)، بينما فك التشفير ممكن يتعمل بالتوازي لو احتجنا.
- **مثال رقمي صغير:** لو بلوك1 = `"AAAAAAAAAAAAAAAA"` وبلوك2 = `"AAAAAAAAAAAAAAAA"`:
  - في ECB: `C1 == C2`.
  - في CBC: `P1 XOR IV` مختلف تماماً عن `P2 XOR C1` → `C1 != C2`.
- **في الكود:** `[CODE]` + `[LIBRARY]` في `AesService.cs` و `DesService.cs`:

```csharp
// backend/Services/AesService.cs (lines 38-42)
using (var aes = Aes.Create())
{
    aes.Key = encryptionKey;
    ciphertext = aes.EncryptCbc(data, iv, PaddingMode.PKCS7);
}
```
- سطر 38: إنشاء كائن `Aes` داخل `using` لضمان تحرير الذاكرة (`IDisposable`).
- سطر 40: إسناد مفتاح التشفير (`32 bytes`).
- سطر 41: `[LIBRARY]` استدعاء `EncryptCbc` لتنفيذ CBC + PKCS7 داخل مكتبة .NET.

---

## 10. PBKDF2 (Password-Based Key Derivation Function 2)

- **التعريف:** `[THEORY]` خوارزمية بتاخد **Password** (ممكن تكون قصيرة وسهلة التخمين) + **Salt** + عدد تكرارات (**Iterations**)، وتعمل عليها دوال Hash/HMAC آلاف المرات (**Key Stretching**) علشان تطلع مفتاح تشفير طويل وقوي.
- **ليه موجودة:** لو مخترق بيجرب باسوردات بالـ Brute force، بدل ما يجرب مليون باسورد في الثانية، الـ `100,000` iteration تخلي كل تخمينة تاخد وقت أطول بـ 100 ألف مرة! وكمان بنقدر نطلع منها أي طول بايتات عايزينه (مش بس طول هاش واحد).
- **مثال رقمي صغير:**
  - لـ AES: محتاجين `32` بايت للتشفير + `32` بايت للـ HMAC = **64 bytes** مشتقة.
  - لـ DES: محتاجين `8` بايت للتشفير + `32` بايت للـ HMAC = **40 bytes** مشتقة.
- **في الكود:** `[CODE]` + `[LIBRARY]` في `backend/Services/KeyDerivationService.cs` (مأخوذ من `CryptoOptions.Pbkdf2Iterations = 100000`):

```csharp
// backend/Services/KeyDerivationService.cs (lines 22-32)
byte[] derived = Rfc2898DeriveBytes.Pbkdf2(
    password,
    salt,
    _options.Pbkdf2Iterations,
    HashAlgorithmName.SHA256,
    encryptionKeySize + 32);

byte[] encryptionKey = derived[..encryptionKeySize];
byte[] hmacKey = derived[encryptionKeySize..];

return (encryptionKey, hmacKey);
```
- سطر 22-27: `[LIBRARY]` استدعاء `Rfc2898DeriveBytes.Pbkdf2` (RFC 2898) بـ SHA-256 و `100,000` iteration لتوليد `encryptionKeySize + 32` بايت.
- سطر 29: أخذ أول `encryptionKeySize` بايت كمفتاح تشفير (`32` لـ AES، `8` لـ DES).
- سطر 30: أخذ آخر `32` بايت كمفتاح مستقل للـ HMAC.
- سطر 32: إرجاع المفتاحين كـ Tuple. (ملاحظة: فصل المفتاحين مهم أمنياً عشان ما تستخدمش نفس المفتاح للتشفير والـ MAC!).

---

## 11. HMAC و Encrypt-then-MAC

- **التعريف:** `[THEORY]`
  - **HMAC (Hash-based Message Authentication Code):** بصمة بتعتمد على البيانات + **مفتاح سري** (`hmacKey`) باستخدام Hash زي SHA-256. أي شخص معاه الملف يقدر يشوف البيانات بس **ميقدرش** يزور الـ HMAC من غير `hmacKey`. الـ Hash العادي (SHA-256 لوحده) بيكشف التعديل العرضي، لكن المهاجم يقدر يغير الملف ويحسبله SHA-256 جديد! الـ HMAC بيحميك من المهاجم الخبيث (**Authenticity + Integrity**).
  - **Encrypt-then-MAC (EtM):** بنشفر الأول وبعدين نحسب الـ HMAC على الناتج المشفر (ومعاه الهيدر: algorithm + salt + IV). وعند فك التشفير، بنتحقق من الـ HMAC **قبل** فك التشفير.
- **ليه موجودة:** بتحمي من التلاعب بالملف ومن هجمات اسمها **Padding Oracle Attack** (لأننا بنرفض الملف الغلط أو الباسورد الغلط قبل ما نلمس `DecryptCbc` أو نكشف أي خطأ في الـ padding).
- **مثال رقمي صغير:** لو الملف المشفر طوله `81 bytes` (حالة AES لملف 5 بايت):
  - أول `49 bytes` (`1 + 16 + 16 + 16`) هي الـ `body`.
  - دالة `HMACSHA256.HashData(hmacKey, body)` بتطلع دايماً `32 bytes` يتحطوا في الآخر (`bytes 49..80`).
- **في الكود:** `[CODE]` في `AesService` (`backend/Services/AesService.cs`, lines 50 و 85) و `DesService` (`backend/Services/DesService.cs`, lines 51 و 86).

---

## 12. Constant-Time Comparison (المقارنة في زمن ثابت)

- **التعريف:** `[THEORY]` مقارنة مصفوفتي بايتات (`computedHmac` و `storedHmac`) بطريقة تاخد **نفس الوقت بالظبط** سواء الاختلاف في أول بايت أو آخر بايت.
- **ليه موجودة:** المقارنة العادية (`==` أو `SequenceEqual`) بتوقف عند أول بايت مختلف (**short-circuit**). المهاجم ممكن يقيس وقت استجابة السيرفر بدقة نانوثانية (**Timing Attack**) ويعرف كام بايت صح لحد ما يزور الـ HMAC!
- **مثال رقمي صغير:** مقارنة `[AA, BB, CC]` مع `[00, BB, CC]` في دالة عادية تقف عند index 0؛ في دالة ثابتة الزمن بتعمل XOR لكل البايتات وتجمع النتيجة بالـ OR وتفحص الناتج في الآخر، فتستغرق نفس الوقت دايماً.
- **في الكود:** `[CODE]` + `[LIBRARY]` في `AesService.Decrypt` (line 86) و `DesService.Decrypt` (line 87):
  `if (!CryptographicOperations.FixedTimeEquals(computedHmac, storedHmac))`

---

## 13. Brute Force Attack (هجوم القوة الغاشمة)

- **التعريف:** `[THEORY]` محاولة تخمين كل المفاتيح الممكنة (أو كل الباسوردات الممكنة) واحدة ورا التانية لحد ما واحدة تفتح التشفير.
- **ليه مهم:** كل ما زاد طول المفتاح بالـ bits، عدد الاحتمالات بيتضاعف أُسياً ($2^n$):
  - مفتاح DES الفعلي `56 bits` → $2^{56} \approx 7.2 \times 10^{16}$ احتمال (ممكن يتكسر بأجهزة متخصصة في ساعات أو أيام!).
  - مفتاح AES `256 bits` → $2^{256} \approx 1.15 \times 10^{77}$ احتمال (مستحيل بأي حاسوب تقليدي على وجه الأرض!).
- **في الكود:** `[CODE]` في `BenchmarkService.Compare` (`backend/Services/BenchmarkService.cs`, lines 24-25) بنعرض `KeySizeBits`: `256` لـ AES و `56` لـ DES، وفي `CompareTab.jsx` (line 159) بنظهر للمستخدم رسالة: `"DES has only 56 effective key bits, so AES is preferred."`

---

## 14. Self-Check Questions (اختبر نفسك)

1. إيه الفرق الجوهري بين **Salt** و **IV** في مشروعنا؟ وهل أي واحد فيهم سري؟
2. لو شفرنا ملف طوله `32 bytes` باستخدام AES مع `PaddingMode.PKCS7`، حجم الـ ciphertext بس هيبقى كام بايت؟ وليه؟
3. ليه في `KeyDerivationService.DeriveKeys` بنطلب `encryptionKeySize + 32` بايت ومش بنستخدم نفس المفتاح للتشفير وللـ HMAC؟
4. ليه استخدمنا **CBC** بدل **ECB**؟ وإيه المشكلة اللي بتحصل لو شفرنا صورة بـ ECB؟
5. ليه ما استعملناش `SequenceEqual` العادية لمقارنة الـ HMAC واستعملنا `CryptographicOperations.FixedTimeEquals`؟

---

## Answers (الإجابات)

1. `[CODE]` + `[THEORY]` الـ **Salt** (`16 bytes` في الحالتين) بيدخل في **PBKDF2** عشان نشتق مفاتيح مختلفة حتى لو الباسورد متكرر، والـ **IV** (`16 bytes` لـ AES و `8 bytes` لـ DES) بيدخل في **CBC mode** (XOR مع أول بلوك) عشان نفس البلوك الأول يطلع مختلف في كل مرة. الاتنين **مش سريين** وبيتحفظوا plaintext جوه الملف المشفر.
2. `[THEORY]` + `[CODE]` هيبقى `48 bytes` (`32 + 16`)! لأن `32` من مضاعفات حجم بلوك AES (`16`)، فـ PKCS7 بيضيف **بلوك كامل زيادة** (`16 bytes` كلهم `0x10`) عشان عند فك التشفير يعرف يشيل الـ padding من غير ما يغلط لو آخر بايت في البيانات الأصلية كان `0x01` أو شبهه.
3. `[CODE]` + `[THEORY]` علشان نطلع **مفتاحين مستقلين** (`EncryptionKey` بطول `32` أو `8` بايت، و `HmacKey` بطول `32` بايت). من قواعد علم التشفير الأساسية عدم استخدام نفس المفتاح لوظيفتين مختلفتين (Key Separation)، عشان لو اتسربت معلومة عن مفتاح ما تأثرش على التاني.
4. `[THEORY]` في **ECB** كل بلوك بيتشفر لوحده بنفس المفتاح، فلو بلوكين متطابقين في الأصل هيطلعوا متطابقين في التشفير وبيفضل شكل/هيكل البيانات باين (مثال صورة البطريق). في **CBC** كل بلوك بيتعمله XOR مع المشفر اللي قبله والـ IV في الأول، فبتختفي الأنماط تماماً.
5. `[CODE]` + `[THEORY]` لأن `SequenceEqual` بتوقف عند أول بايت مختلف (**short-circuit**)، وده يفتح ثغرة **Timing attack** تخلّي المهاجم يخمن الـ HMAC بايت ببايت بقياس الوقت. `CryptographicOperations.FixedTimeEquals` بتقارن كل البايتات في **زمن ثابت**.
