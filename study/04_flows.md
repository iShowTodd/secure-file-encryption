# 04 — مسار كل عملية خطوة بخطوة (Flows + File Layout)

## Top 10 Must-Know Points

1. `[CODE]` هيكل الملف المشفر ثابت ومقسم 5 أجزاء بالبايت: `[1B Algorithm ID]` + `[16B Salt]` + `[IV: 16B AES / 8B DES]` + `[Ciphertext (مضاعف البلوك)]` + `[32B HMAC-SHA256]`.
2. `[CODE]` الـ `HMAC-SHA256` بيغطي أول 4 أجزاء مع بعض (`body` = `Algorithm ID + Salt + IV + Ciphertext`)، يعني أي تعديل في بايت الخوارزمية أو الـ Salt أو الـ IV أو الـ Ciphertext أو الـ HMAC نفسه بيتكشف فوراً.
3. `[CODE]` في `Decrypt`، ترتيب الفحوصات حاسم جداً: فحص صحة الطلب (400) ← فحص أن الملف مش فاضي وأول بايت `1` أو `2` في `CryptoServiceResolver` (422) ← فحص الحد الأدنى للطول في `AesService`/`DesService` (`81` أو `65` بايت، 422) ← مطابقة بايت الهيدر للخوارزمية (422) ← اشتقاق المفتاح ومقارنة HMAC بـ `FixedTimeEquals` (400) ← وأخيراً `DecryptCbc` (لو فشل -> 422).
4. `[CODE]` لما تدي `Decrypt` باسورد غلط **أو** ملف معدل في الـ Ciphertext/Salt/IV/HMAC، النتيجة بتكون واحدة: `WrongPasswordException` ← **HTTP 400** برسالة `"Wrong password or the file was modified"`.
5. `[CODE]` ليه الـ HMAC مش بيقدر يفرق بين "باسورد غلط" و"ملف معدل"؟ لأن الباسورد الغلط بتنتج `hmacKey` غلط، والتعديل في الملف بيغير بيانات الـ `body` أو الـ `storedHmac` — في الحالتين `computedHmac != storedHmac`!
6. `[CODE]` لما ترفع **ملف غير مشفر** (مثلاً `sample.txt`) لـ `Decrypt`: لو أول بايت مش `1` أو `2` (زي `'h' = 0x68`)، `CryptoServiceResolver.GetServiceFromEncryptedFile` بيرمي فوراً `CorruptedFileException("Unknown encryption algorithm in file header.")` ← **HTTP 422**.
7. `[CODE]` لو ملف غير مشفر بالصدفة أول بايت فيه `0x01` أو `0x02` وكان قصير (< 81 لـ AES أو < 65 لـ DES)، بيرمي `CorruptedFileException("The encrypted file is too short or corrupted.")` ← **HTTP 422**. ولو أطول، هيعدي للـ HMAC ويرفضه بـ **HTTP 400**.
8. `[CODE]` في `Compare` (`BenchmarkService.BenchmarkAlgorithm`)، بيعمل **warm-up** (تشفير وفك `[1, 2, 3, 4]`) قبل ما يقيس الوقت، والزمن المقاس (`EncryptTimeMs` و `DecryptTimeMs`) بيشمل **PBKDF2 + Encrypt/Decrypt + HMAC** (مش التشفير لوحده!).
9. `[CODE]` عشان كده في الملفات الصغيرة (زي 5 بايت)، وقت AES و DES بيكون متقارب جداً (~100 ms) لأن ~99% من الوقت رايح في الـ `100,000` iteration بتاعة `PBKDF2`. الفرق الحقيقي في سرعة AES-NI بيبان في الملفات الكبيرة.
10. `[CODE]` في `Verify` (`CryptoController.Verify`)، مفيش باسورد ولا فك تشفير؛ السيرفر بيحسب `SHA-256` للملف الأصلي والمفكوك ويرجع الهاشين و `IsIdentical`.

---

## 1. هيكل الملف المشفر بايت بايت (Encrypted File Layout)

`[CODE]` من `AesService.cs` (lines 44-56) و `DesService.cs` (lines 45-57):

```text
+---------------+----------------+----------------------+------------------------+----------------------+
| Algorithm ID  |     Salt       |          IV          |       Ciphertext       |     HMAC-SHA256      |
|    1 byte     |   16 bytes     | 16B (AES) / 8B (DES) |  N * BlockSize bytes   |       32 bytes       |
+---------------+----------------+----------------------+------------------------+----------------------+
| byte [0]      | bytes [1..16]  | AES: [17..32]        | AES: [33 .. len-33]    | [len-32 .. len-1]    |
| (1=AES,2=DES) | (random)       | DES: [17..24]        | DES: [25 .. len-33]    |                      |
+---------------+----------------+----------------------+------------------------+----------------------+
|<--------------------------- body (covered by HMAC) --------------------------->|
```

- **الحد الأدنى لحجم ملف مشفر سليم (أقل ملف = بلوك واحد ciphertext بسبب PKCS7):**
  - **AES:** `1 + 16 + 16 + 16 + 32 = 81 bytes` (`AesService.cs` line 61).
  - **DES:** `1 + 16 + 8 + 8 + 32 = 65 bytes` (`DesService.cs` line 62).

مقتطف بناء الـ `body` والـ `HMAC` من `backend/Services/AesService.cs`:
```csharp
// backend/Services/AesService.cs (lines 44-56)
byte[] body = new byte[1 + salt.Length + iv.Length + ciphertext.Length];
body[0] = (byte)Algorithm;
Buffer.BlockCopy(salt, 0, body, 1, salt.Length);
Buffer.BlockCopy(iv, 0, body, 1 + salt.Length, iv.Length);
Buffer.BlockCopy(ciphertext, 0, body, 1 + salt.Length + iv.Length, ciphertext.Length);

byte[] hmac = HMACSHA256.HashData(hmacKey, body);

byte[] result = new byte[body.Length + hmac.Length];
Buffer.BlockCopy(body, 0, result, 0, body.Length);
Buffer.BlockCopy(hmac, 0, result, body.Length, hmac.Length);
```
- سطر 44: حجز مصفوفة `body` بحجم الهيدر + النص المشفر.
- سطر 45: وضع رقم الخوارزمية (`1` لـ AES، أو `2` لـ DES في `DesService`) في أول بايت `body[0]`.
- سطر 46-48: نسخ الـ `salt`، ثم الـ `iv`، ثم الـ `ciphertext` بالترتيب.
- سطر 50: `[LIBRARY]` حساب `HMAC-SHA256` على `body` بالكامل باستخدام `hmacKey`. (مهم: الـ HMAC بيغطي الـ Algorithm ID والـ Salt والـ IV كمان، مش الـ ciphertext بس!).
- سطر 52-54: دمج `body` + `hmac` في مصفوفة الناتج النهائي `result`.

---

## 2. مسار التشفير (Encrypt Flow)

### Mermaid Sequence Diagram
```mermaid
sequenceDiagram
    participant U as User / React
    participant C as CryptoController
    participant R as CryptoServiceResolver
    participant S as AesService / DesService
    participant K as KeyDerivationService
    participant N as .NET Crypto Library

    U->>C: POST /api/crypto/encrypt (File, Password, Algorithm)
    C->>C: ValidateFileAndPassword + Enum.IsDefined
    C->>C: ReadFileBytesAsync -> byte[] data
    C->>R: GetService(request.Algorithm)
    R-->>C: ICryptoService (AES or DES)
    C->>S: Encrypt(data, password)
    S->>N: RandomNumberGenerator.GetBytes(16) -> salt
    S->>K: DeriveKeys(password, salt, KeySize)
    K->>N: Rfc2898DeriveBytes.Pbkdf2(100000, SHA256)
    K-->>S: (encryptionKey, hmacKey)
    S->>N: RandomNumberGenerator.GetBytes(IvSize) -> iv
    S->>N: Aes/DES.EncryptCbc(data, iv, PKCS7) -> ciphertext
    S->>S: Build body = [algo][salt][iv][ciphertext]
    S->>N: HMACSHA256.HashData(hmacKey, body) -> hmac
    S-->>C: body + hmac
    C-->>U: 200 OK (application/octet-stream, <name>.enc)
```

### Plain-Text Step-by-Step
1. `[CODE]` في `EncryptTab.jsx`: يتحقق من وجود الملف وحجمه `<= 50 MB` ومن عدم فراغ الباسورد، ثم يبعت `FormData` لـ `/api/crypto/encrypt`.
2. `[CODE]` في `CryptoController.Encrypt`: يتحقق عبر `ValidateFileAndPassword` (لو ناقص يرجع **HTTP 400**)، ويتأكد إن `Enum.IsDefined(request.Algorithm)` (لو غلط يرجع **HTTP 400**).
3. `[CODE]` يقرأ الملف كاملاً في الذاكرة `byte[] data`، ويطلب من `CryptoServiceResolver.GetService` الخدمة المناسبة (`AesService` لو `AES`، `DesService` لو `DES`).
4. `[CODE]` + `[LIBRARY]` داخل `Encrypt`: يولد `salt` (16B) عشوائي، يشتق `encryptionKey` (`32B` أو `8B`) و `hmacKey` (`32B`) بـ PBKDF2 (`100,000` iterations)، يولد `iv` عشوائي (`16B` أو `8B`)، يشفر بـ `EncryptCbc(..., PaddingMode.PKCS7)`، يجمع `body`، يحسب `HMACSHA256`، ويرجع `body + hmac`.
5. `[CODE]` يرجع `File(encrypted, "application/octet-stream", "<file>.enc")`.

---

## 3. مسار فك التشفير (Decrypt Flow + كل الفحوصات بالترتيب)

### Mermaid Flowchart (بكل الفحوصات والأخطاء)
```mermaid
flowchart TD
    A["POST /api/crypto/decrypt"] --> B{"ValidateFileAndPassword OK?"}
    B -- "No (empty file / >50MB / blank password)" --> E1["400 Bad Request (ProblemDetails)"]
    B -- Yes --> C{"Resolver: encryptedData.Length > 0 & byte[0] in {1,2}?"}
    C -- No --> E2["CorruptedFileException -> 422 Unprocessable Entity"]
    C -- Yes --> D{"Service.Decrypt: Length >= minLength (81 AES / 65 DES)?"}
    D -- No --> E3["CorruptedFileException -> 422 Unprocessable Entity"]
    D -- Yes --> F{"byte[0] == Service.Algorithm?"}
    F -- No --> E4["CorruptedFileException -> 422 Unprocessable Entity"]
    F -- Yes --> G["Split salt, iv, ciphertext, storedHmac & DeriveKeys(password, salt)"]
    G --> H["Compute HMACSHA256(hmacKey, body)"]
    H --> I{"FixedTimeEquals(computedHmac, storedHmac)?"}
    I -- No --> E5["WrongPasswordException -> 400 Bad Request"]
    I -- Yes --> J["Aes/DES.DecryptCbc(ciphertext, iv, PKCS7)"]
    J -- "CryptographicException" --> E6["CorruptedFileException -> 422 Unprocessable Entity"]
    J -- Success --> K["200 OK (decrypted bytes)"]
```

### جدول الفحوصات بالترتيب الصارم في الكود

| الترتيب | المكان في الكود | الفحص | الاستثناء / الإجراء لو فشل | HTTP Status |
|---|---|---|---|---|
| **1** | `[CODE]` `CryptoController.ValidateFileAndPassword` | الملف موجود و `Length > 0` و `<= 50 MB` والباسورد مش فاضي | `Problem(...)` | **400** |
| **2** | `[CODE]` `CryptoServiceResolver.GetServiceFromEncryptedFile` | `encryptedData.Length > 0` | `CorruptedFileException("The encrypted file is empty or corrupted.")` | **422** |
| **3** | `[CODE]` `CryptoServiceResolver.GetServiceFromEncryptedFile` | `byte[0]` موجود في `AlgorithmType` (`1` أو `2`) | `CorruptedFileException("Unknown encryption algorithm in file header.")` | **422** |
| **4** | `[CODE]` `AesService.Decrypt` / `DesService.Decrypt` | `Length >= minLength` (`81` لـ AES، `65` لـ DES) | `CorruptedFileException("The encrypted file is too short or corrupted.")` | **422** |
| **5** | `[CODE]` `AesService.Decrypt` / `DesService.Decrypt` | `encryptedData[0] == (byte)Algorithm` | `CorruptedFileException("File algorithm header does not match AES/DES.")` | **422** |
| **6** | `[CODE]` `AesService.Decrypt` / `DesService.Decrypt` | `FixedTimeEquals(computedHmac, storedHmac)` | `WrongPasswordException("Wrong password or the file was modified")` | **400** |
| **7** | `[CODE]` + `[LIBRARY]` `DecryptCbc` جوه `try/catch` | فك التشفير وفك الـ PKCS7 padding بدون أخطاء | `CorruptedFileException("The encrypted file is corrupted.")` | **422** |

---

## 4. الحالات التلاتة الخاصة: Wrong Password vs Tampered File vs Non-Encrypted File

1. **Wrong Password (باسورد غلط على ملف `.enc` سليم):**
   - `[CODE]` بيعدي خطوات `1 -> 5` بنجاح لأن الهيدر وطول الملف سليمين.
   - في خطوة `6`، `KeyDerivationService.DeriveKeys` بيستعمل الباسورد الغلط مع الـ `salt` اللي في الملف، فيطلع `hmacKey` **مختلف**.
   - `HMACSHA256.HashData` بيطلع `computedHmac` مختلف عن `storedHmac`.
   - `FixedTimeEquals` يرجع `false` ← يرمي `WrongPasswordException` ← `GlobalExceptionHandler` يرجع **HTTP 400** (`detail: "Wrong password or the file was modified"`).
   - **لاحظ:** `DecryptCbc` ما اتنداهش خالص!

2. **Tampered File (ملف `.enc` اتعدل فيه بايت واحد — حتى مع الباسورد الصح!):**
   - `[CODE]` لو التعديل حصل في `byte[0]` وبقى رقم مش `1` أو `2` → يترفض في خطوة `3` بـ `CorruptedFileException` (**422**).
   - لو التعديل حصل في أي بايت من `salt` أو `iv` أو `ciphertext` أو `storedHmac` (وطول الملف لسه سليم) → بيوصل لخطوة `6`، هنا `computedHmac` مش هيساوي `storedHmac` → يرمي `WrongPasswordException` ← **HTTP 400** (`"Wrong password or the file was modified"`).
   - ولو اتقص من الملف حتة وبقى أقصر من `81` (AES) أو `65` (DES) → يترفض في خطوة `4` بـ **HTTP 422**.

3. **Non-Encrypted File (ملف عادي زي `.txt` أو `.png`):**
   - `[CODE]` غالباً أول بايت فيه مش `1` ولا `2` (مثلاً نص `'h'` = `0x68`، أو PNG = `0x89`) → خطوة `3` في `CryptoServiceResolver` بترفضه فوراً بـ `CorruptedFileException("Unknown encryption algorithm in file header.")` ← **HTTP 422**.
   - حالة استثنائية: لو ملف عشوائي بالصدفة أول بايت فيه `0x01` أو `0x02`: لو قصير ← خطوة `4` (**422**)، ولو طويل ← خطوة `6` HMAC هيفشل (**400**).

---

## 5. مسار المقارنة (Compare Flow — مع الـ Warm-up)

### Mermaid Sequence Diagram
```mermaid
sequenceDiagram
    participant U as React CompareTab
    participant C as CryptoController
    participant B as BenchmarkService
    participant S as AesService / DesService

    U->>C: POST /api/crypto/compare (File, Password)
    C->>B: Compare(data, password)
    B->>B: originalHash = ComputeSha256(data)
    Note over B,S: AES Benchmark
    B->>S: Warmup: Encrypt([1,2,3,4]) + Decrypt(...)
    B->>S: Start Timer -> Encrypt(data) -> Stop Timer (EncryptTimeMs)
    B->>S: Start Timer -> Decrypt(encrypted) -> Stop Timer (DecryptTimeMs)
    B->>B: IntegrityOk = (originalHash == ComputeSha256(decrypted))
    Note over B,S: DES Benchmark (same steps)
    B-->>C: CompareResult { OriginalSizeBytes, Aes, Des }
    C-->>U: 200 OK JSON
```

### Plain-Text Step-by-Step + إيه اللي جوه الزمن المقاس؟
1. `[CODE]` في `CryptoController.Compare`: يتحقق من الملف والباسورد، يقرأ `data`، وينادي `BenchmarkService.Compare(data, password)`.
2. `[CODE]` في `BenchmarkService.Compare` (`backend/Services/BenchmarkService.cs`): يحسب `originalHash` مرة واحدة، وبعدين ينادي `BenchmarkAlgorithm` لـ `AES` (`256` bits) ثم لـ `DES` (`56` bits).
3. `[CODE]` جوه `BenchmarkAlgorithm`:
   - بيعمل **Warm-up**: يشفر ويفك مصفوفة `[1, 2, 3, 4]` باستخدام `service.Encrypt` و `service.Decrypt` بدون قياس زمن (علشان الـ JIT يترجم الكود ويجهزه).
   - يقيس `EncryptTimeMs` حول `service.Encrypt(data, password)` باستخدام `Stopwatch.GetTimestamp()` و `Stopwatch.GetElapsedTime(...)`.
   - يقيس `DecryptTimeMs` حول `service.Decrypt(encrypted, password)`.
   - يحسب `SHA-256` للناتج المفكوك ويقارنه بـ `originalHash` عشان يتأكد إن `IntegrityOk == true`.
4. **ملحوظة مهمة جداً للأورال:** الزمن المقاس (`EncryptTimeMs` و `DecryptTimeMs`) **مش زمن خوارزمية AES/DES لوحدها**! هو زمن الـ method بالكامل:
   `RandomNumberGenerator` + **`PBKDF2 (100,000 iterations)`** + `AES/DES CBC` + `HMACSHA256`.
   عشان كده في الملفات الصغيرة (مثلاً 5 bytes)، `AES` و `DES` بيطلعوا حوالي `~100 ms` قريبين جداً لأن `PBKDF2` لوحده بياخد ~100 ms!

---

## 6. مسار التحقق (Verify Flow)

### Mermaid Flowchart
```mermaid
flowchart LR
    A["POST /api/crypto/verify (OriginalFile, DecryptedFile)"] --> B["Validate OriginalFile & DecryptedFile (400 if empty/missing/>50MB)"]
    B --> C["Read bytes of both files"]
    C --> D["HashService.ComputeSha256(originalData)"]
    C --> E["HashService.ComputeSha256(decryptedData)"]
    D --> F["string.Equals(originalSha256, decryptedSha256, Ordinal)"]
    E --> F
    F --> G["200 OK VerifyResult { OriginalSha256, DecryptedSha256, IsIdentical }"]
```

### Plain-Text Step-by-Step
1. `[CODE]` في `CryptoController.Verify`: يتحقق من وجود كل من `OriginalFile` و `DecryptedFile` (غير فارغين و `<= 50 MB`)، وإلا يرجع **400**.
2. `[CODE]` يقرأ الملفين في الذاكرة (`originalData` و `decryptedData`).
3. `[CODE]` + `[LIBRARY]` ينادي `_hashService.ComputeSha256` مرتين (باستخدام `SHA256.HashData` من .NET).
4. `[CODE]` يقارن الـ 64 حرف Hex بتوع الملفين بـ `StringComparison.Ordinal`، ويرجع `VerifyResult` JSON فيها `originalSha256`, `decryptedSha256`, `isIdentical`.

---

## 7. Self-Check Questions (اختبر نفسك)

1. إيه الأجزاء اللي بيغطيها الـ `HMAC-SHA256` في الملف المشفر؟ ولو حد غيّر أول بايت من `0x01` لـ `0x02`، الـ HMAC بيكشفه ولا لأ؟
2. ليه لو ملف اتعدل فيه بايت من الـ `ciphertext` السيرفر بيرجع `400` (`"Wrong password or the file was modified"`) ومش `422` (`Corrupted file`)؟
3. إيه اللي يحصل لو بعت ملف نصي `notes.txt` أول حرف فيه `'A'` (`0x41`) لـ `POST /api/crypto/decrypt`؟ وأي كلاس بيرمي الاستثناء؟
4. في `BenchmarkService`، لو قارنا ملف حجمه 10 بايت، ليه غالباً وقت AES و وقت DES بيطلعوا شبه بعض (~100 ms)؟
5. إيه الفرق بين دور الـ **HMAC** في `Decrypt` ودور الـ **SHA-256** في `Verify`؟

---

## Answers (الإجابات)

1. `[CODE]` الـ HMAC بيغطي `[1B Algorithm ID] + [16B Salt] + [IV] + [Ciphertext]` (كل ما هو قبل آخر 32 بايت). لو حد غيّر أول بايت من `0x01` لـ `0x02`، أولاً هيروح لـ `DesService` (اللي هيعرف يشتغل بس لو الطول >= 65)، ولو وصل للـ HMAC، هيكشف التغيير لأن الـ `0x01`/`0x02` جزء من الـ `body` المحسوب عليه الـ HMAC! (وكمان الـ `keySize` مختلف).
2. `[CODE]` لأن فحص الـ HMAC بيحصل **قبل** `DecryptCbc`. ولما الـ HMAC يفشل (`!FixedTimeEquals`)، الكود بيرمي `WrongPasswordException` (اللي `GlobalExceptionHandler` بيحوله لـ **400**) لأن رياضياً المستحيل نميز بين باسورد غلط وتعديل في البيانات.
3. `[CODE]` `'A'` = `0x41` (`65`). `CryptoServiceResolver.GetServiceFromEncryptedFile` بيفحص `byte[0]` قبل ما يدخل `AesService` أو `DesService`، ويلاقي `65` مش موجود في `AlgorithmType` (`1` أو `2`)، فيرمي `CorruptedFileException("Unknown encryption algorithm in file header.")` ← **HTTP 422**.
4. `[CODE]` لأن الزمن المقاس بيشمل `PBKDF2` (`100,000` iteration)، وده بياخد ~100 ms ثابتة سواء الملف 10 بايت أو 1 MB، في حين تشفير 10 بايت نفسها بتاخد ميكروثواني!
5. `[THEORY]` + `[CODE]` الـ **HMAC** في `Decrypt` معتمد على مفتاح سري (`hmacKey`) وبيثبت **Authenticity + Integrity** ضد أي مهاجم (المهاجم ميقدرش يحسب HMAC جديد بدون الباسورد). أما **SHA-256** في `Verify` فده Hash بدون مفتاح عشان المستخدم بنفسه يقارن الملف الأصلي بالمفكوك ويتأكد إن التشفير وفك التشفير رجّعوا نفس الملف 100%.
