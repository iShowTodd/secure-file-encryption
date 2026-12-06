# 06 — أرقام حقيقية وأمثلة عملية بالـ Hexdump (من تشغيل فعلي)

> **ملاحظة مهمة:** كل الأرقام والـ Hexdumps ونتائج الـ JSON في الملف ده جاية من **تشغيل حقيقي (Real Run)** للباك إند بتاع المشروع (`dotnet run` على `http://localhost:5168`) مع اختبارات فعلية بـ `curl` و `xxd`.

## Top 10 Must-Know Points

1. `[CODE]` معادلة حجم الملف المشفر في **AES** هي: `1 + 16 + 16 + padded(N, 16) + 32 = 65 + padded(N, 16)` بايت.
2. `[CODE]` معادلة حجم الملف المشفر في **DES** هي: `1 + 16 + 8 + padded(N, 8) + 32 = 57 + padded(N, 8)` بايت.
3. `[THEORY]` دالة `padded(N, B)` في **PKCS7** دايماً بتطلع من مضاعفات `B` وأكبر من `N` تماماً: $\text{padded}(N, B) = (\lfloor N / B \rfloor + 1) \times B$. يعني لو `N` أصلاً من مضاعفات `B` (زي 16 أو 1 MB)، بيتضاف **بلوك كامل زيادة**!
4. `[CODE]` من التشغيل الفعلي: ملف **5 بايت** (`"hello"`) ← **81 بايت** في AES، و **65 بايت** في DES (ده أقل حجم ممكن لأي ملف مشفر سليم!).
5. `[CODE]` من التشغيل الفعلي: ملف **16 بايت** ← **97 بايت** في AES (32B ciphertext)، و **81 بايت** في DES (24B ciphertext) — لأن `16` من مضاعفات الـ `16` والـ `8` معاً!
6. `[CODE]` من التشغيل الفعلي: ملف **21 بايت** ← برضه **97 بايت** في AES، و **81 بايت** في DES (نفس حجم الـ 16 بايت، لأن الاتنين بيحتاجوا بلوكين في AES و3 بلوكات في DES!).
7. `[CODE]` من التشغيل الفعلي: ملف **1 MB** (`1,048,576 bytes`) ← **`1,048,657 bytes`** في AES، و **`1,048,641 bytes`** في DES (لأن $1,048,576$ يقبل القسمة على 16 وعلى 8، فبيتضاف بلوك padding كامل + الهيدر والـ HMAC!).
8. `[CODE]` كمية البايتات المشتقة من `KeyDerivationService.DeriveKeys` عبر PBKDF2: في AES = `32 + 32 = 64 bytes` (`512 bits`)، وفي DES = `8 + 32 = 40 bytes` (`320 bits`).
9. `[CODE]` في تشغيل `Compare` الفعلي على ملف 5 بايت: AES أخد `101.76 ms` و DES أخد `100.37 ms` (شبه بعض لأن ~100 ms رايحة في PBKDF2 `100,000` iteration).
10. `[CODE]` في تشغيل `Compare` الفعلي على ملف 1 MB: AES أخد `105.97 ms` (تشفير) / `109.95 ms` (فك) مقابل DES اللي أخد `121.40 ms` / `124.39 ms` — يعني تشفير وفك AES أسرع بـ ~15 ms على الـ 1 MB بسبب دعم الهاردوير **AES-NI**.

---

> **دليل ألوان الرسومات (Colour Legend):**
> 🟦 **أزرق (`[CODE]`)** = كود مشروعنا | 🟩 **أخضر (`[THEORY]`)** = مفهوم نظري | 🟧 **برتقالي (`[LIBRARY]`)** = مكتبة `.NET System.Security.Cryptography`

---

## 1. جدول حساب الأحجام (مُتحقَّق منه بالتشغيل الفعلي)

| حجم الإدخال $N$ | الخوارزمية | Block | Padding المضاف | حجم Ciphertext | الهيدر + HMAC (`1+16+IV+32`) | **الإجمالي (حساب + تشغيل فعلي)** |
|---|---|---|---|---|---|---|
| **5 bytes** (`"hello"`) | **AES** | 16 | `11` بايت (`0x0B`) | `16` | `65` (`1+16+16+32`) | **81 bytes** |
| **5 bytes** (`"hello"`) | **DES** | 8 | `3` بايت (`0x03`) | `8` | `57` (`1+16+8+32`) | **65 bytes** |
| **16 bytes** | **AES** | 16 | `16` بايت (`0x10`) | `32` | `65` | **97 bytes** |
| **16 bytes** | **DES** | 8 | `8` بايت (`0x08`) | `24` | `57` | **81 bytes** |
| **21 bytes** | **AES** | 16 | `11` بايت (`0x0B`) | `32` | `65` | **97 bytes** |
| **21 bytes** | **DES** | 8 | `3` بايت (`0x03`) | `24` | `57` | **81 bytes** |
| **1,048,576 bytes (1 MB)** | **AES** | 16 | `16` بايت (`0x10`) | `1,048,592` | `65` | **1,048,657 bytes** |
| **1,048,576 bytes (1 MB)** | **DES** | 8 | `8` بايت (`0x08`) | `1,048,584` | `57` | **1,048,641 bytes** |

#### رسم توضيحي: مقارنة شريط الأحجام (5B vs 16B vs 1MB)
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart LR
    subgraph S5A["5B -> AES (81B total)"]
        A1["[CODE] 0x01 (1B)"] --- A2["[LIBRARY] Salt (16B)"] --- A3["[LIBRARY] IV (16B)"] --- A4["[LIBRARY] 5B+11B pad (16B)"] --- A5["[LIBRARY] HMAC (32B)"]
    end
    subgraph S5D["5B -> DES (65B total)"]
        D1["[CODE] 0x02 (1B)"] --- D2["[LIBRARY] Salt (16B)"] --- D3["[LIBRARY] IV (8B)"] --- D4["[LIBRARY] 5B+3B pad (8B)"] --- D5["[LIBRARY] HMAC (32B)"]
    end
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class A1,D1 code;
    class A2,A3,A4,A5,D2,D3,D4,D5 library;
```

```text
Byte-by-Byte Size Bars (Real Runs):
  5B  -> AES (81B) : [1B: 0x01][16B Salt][16B IV][5B data + 11B 0x0B = 16B][32B HMAC]
  5B  -> DES (65B) : [1B: 0x02][16B Salt][ 8B IV][5B data +  3B 0x03 =  8B][32B HMAC]
  16B -> AES (97B) : [1B: 0x01][16B Salt][16B IV][16B data + 16B 0x10 = 32B][32B HMAC]
  16B -> DES (81B) : [1B: 0x02][16B Salt][ 8B IV][16B data +  8B 0x08 = 24B][32B HMAC]
  1MB -> AES (1,048,657B): [1B][16B][16B][1,048,576B + 16B 0x10][32B]
  1MB -> DES (1,048,641B): [1B][16B][ 8B][1,048,576B +  8B 0x08][32B]
```

---

## 2. أطوال المفاتيح المشتقة من PBKDF2

`[CODE]` في `KeyDerivationService.DeriveKeys(password, salt, encryptionKeySize)` (`backend/Services/KeyDerivationService.cs`, line 27):
- بيطلب `encryptionKeySize + 32` بايت من `Rfc2898DeriveBytes.Pbkdf2` (بـ `SHA-256` و `100,000` iteration):
  - **AES:** `encryptionKeySize = 32` (`AesService.KeySize`) + `32` (`HMAC`) = **`64 bytes` (`512 bits`)**.
    - `[0..31]` ← `EncryptionKey` (256-bit AES key)
    - `[32..63]` ← `HmacKey` (256-bit HMAC key)
  - **DES:** `encryptionKeySize = 8` (`DesService.KeySize`) + `32` (`HMAC`) = **`40 bytes` (`320 bits`)**.
    - `[0..7]` ← `EncryptionKey` (64-bit nominal / 56-bit effective DES key)
    - `[8..39]` ← `HmacKey` (256-bit HMAC key)

---

## 3. تحليل الـ Hexdump الحقيقي بايت بايت

### مثال أ: ملف 5 بايت (`"hello"`) مشفر بـ AES → `81 bytes`

ده الناتج الفعلي من `xxd f5_AES.enc`:
```text
00000000: 01a0 8fd5 b461 f7c0 12e8 1c79 8d2d 38e0  .....a.....y.-8.
00000010: 67bd 2854 b286 b413 986f 80e3 232e 1b4e  g.(T.....o..#..N
00000020: c77c 7b6e 6c9b aa7a 7c21 0479 aad3 eacf  .|{nl..z|!.y....
00000030: e4ef 0f90 d485 9d57 c069 d7eb db58 9984  .......W.i...X..
00000040: c643 3bf6 6e0c e04c 0f20 3b3e 766e 39ba  .C;.n..L. ;>vn9.
00000050: 7c                                       |
```
تقسيم الـ 81 بايت بالملّي (من index `0x00` إلى `0x50`):
- **`[0x00]` (1 byte):** `01` ← `AlgorithmType.AES` (`1`).
- **`[0x01 .. 0x10]` (16 bytes):** `a0 8f d5 b4 61 f7 c0 12 e8 1c 79 8d 2d 38 e0 67` ← الـ **Salt** العشوائي.
- **`[0x11 .. 0x20]` (16 bytes):** `bd 28 54 b2 86 b4 13 98 6f 80 e3 23 2e 1b 4e c7` ← الـ **IV** العشوائي لـ AES.
- **`[0x21 .. 0x30]` (16 bytes):** `7c 7b 6e 6c 9b aa 7a 7c 21 04 79 aa d3 ea cf e4` ← الـ **Ciphertext** (بلوك واحد 16 بايت، أصلهم `"hello"` + 11 بايت `0x0B`).
- **`[0x31 .. 0x50]` (32 bytes):** `ef 0f 90 d4 ... 39 ba 7c` ← الـ **HMAC-SHA256** المحسوب على البايتات `[0x00 .. 0x30]` (أول `49` بايت).

### مثال ب: نفس الـ 5 بايت (`"hello"`) مشفر بـ DES → `65 bytes`

ده الناتج الفعلي من `xxd f5_DES.enc`:
```text
00000000: 0281 c364 46a3 e4a1 62d6 d4c0 c5e2 8144  ...dF...b......D
00000010: d932 9bb9 656d f905 70f8 7e6e 2595 d0ce  .2..em..p.~n%...
00000020: 3b2b c7c8 a4c1 9c32 4504 950d a0b3 6c55  ;+.....2E.....lU
00000030: 967e 8618 11e3 0e0b 9720 d450 fe3c 357b  .~....... .P.<5{
00000040: 6b                                       k
```
تقسيم الـ 65 بايت (من index `0x00` إلى `0x40`):
- **`[0x00]` (1 byte):** `02` ← `AlgorithmType.DES` (`2`).
- **`[0x01 .. 0x10]` (16 bytes):** `81 c3 64 46 a3 e4 a1 62 d6 d4 c0 c5 e2 81 44 d9` ← الـ **Salt**.
- **`[0x11 .. 0x18]` (8 bytes):** `32 9b b9 65 6d f9 05 70` ← الـ **IV** العشوائي لـ DES (8 بايت بس!).
- **`[0x19 .. 0x20]` (8 bytes):** `f8 7e 6e 25 95 d0 ce 3b` ← الـ **Ciphertext** (بلوك واحد 8 بايت: `"hello"` + 3 بايت `0x03`).
- **`[0x21 .. 0x40]` (32 bytes):** `2b c7 c8 a4 ... 3c 35 7b 6b` ← الـ **HMAC-SHA256** على أول `33` بايت (`[0x00 .. 0x20]`).

### مثال ج: ملف 16 بايت مشفر بـ AES (`97 bytes`) و بـ DES (`81 bytes`)

من التشغيل الفعلي (`f16_AES.enc` و `f16_DES.enc`):
- **`f16_AES.enc` (97 bytes):**
  - `[0x00]` (`01`) + `[0x01..0x10]` (Salt 16B) + `[0x11..0x20]` (IV 16B) + **`[0x21..0x40]` (Ciphertext 32B = بلوكين!)** + `[0x41..0x60]` (HMAC 32B).
  - *ليه بلوكين مش واحد؟* لأن الـ 16 بايت ملوا البلوك الأول بالكامل، فـ PKCS7 ضاف بلوك تاني كامل عبارة عن `16 × 0x10`.
- **`f16_DES.enc` (81 bytes):**
  - `[0x00]` (`02`) + `[0x01..0x10]` (Salt 16B) + `[0x11..0x18]` (IV 8B) + **`[0x19..0x30]` (Ciphertext 24B = 3 بلوكات!)** + `[0x31..0x50]` (HMAC 32B).
  - *ليه 3 بلوكات؟* 16 بايت ملوا أول بلوكين DES (8+8)، فـ PKCS7 ضاف بلوك تالت كامل `8 × 0x08`.

### مثال د: ملف 21 بايت مشفر بـ AES (`97 bytes`) و بـ DES (`81 bytes`)
- نفس إجمالي الأحجام بالظبط!
  - في AES: 21 بايت = بلوك 16 + 5 بايت في البلوك التاني + 11 بايت padding (`0x0B`) = `32 bytes` ciphertext ← إجمالي `97 bytes`.
  - في DES: 21 بايت = بلوكين 8+8 + 5 بايت في البلوك التالت + 3 بايت padding (`0x03`) = `24 bytes` ciphertext ← إجمالي `81 bytes`.

---

## 4. نتائج تشغيل حقيقية لـ Verify و Compare والأخطاء

### 1) Decrypt + Verify على `f5.bin` (`"hello"`)
```json
{
  "originalSha256": "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
  "decryptedSha256": "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
  "isIdentical": true
}
```

### 2) Wrong Password vs Tampered File (نفس الـ Response!)
- عند إرسال `WrongPass` لملف `f5_AES.enc` ← **HTTP 400**:
  `{"title":"Wrong password","status":400,"detail":"Wrong password or the file was modified",...}`
- عند تعديل بايت واحد في `f5_AES.enc` (قلبنا بايت رقم `35` جوه الـ ciphertext) مع الباسورد الصح ← **HTTP 400**:
  `{"title":"Wrong password","status":400,"detail":"Wrong password or the file was modified",...}`

### 3) Non-Encrypted File (`f5.bin`) لـ Decrypt
- أول بايت في `"hello"` هو `0x68` (`104`) ← **HTTP 422**:
  `{"title":"Corrupted file","status":422,"detail":"Unknown encryption algorithm in file header.",...}`

### 4) Compare الفعلي: ملف 5 بايت vs ملف 1 MB (`1,048,576` بايت)
- **على ملف 5 bytes:**
```json
{
  "originalSizeBytes": 5,
  "aes": { "algorithm": "AES", "encryptTimeMs": 101.7554, "decryptTimeMs": 112.8154, "encryptedSizeBytes": 81, "keySizeBits": 256, "integrityOk": true },
  "des": { "algorithm": "DES", "encryptTimeMs": 100.3692, "decryptTimeMs": 103.1427, "encryptedSizeBytes": 65, "keySizeBits": 56, "integrityOk": true }
}
```
- **على ملف 1 MB (`1,048,576` bytes):**
```json
{
  "originalSizeBytes": 1048576,
  "aes": { "algorithm": "AES", "encryptTimeMs": 105.9743, "decryptTimeMs": 109.9545, "encryptedSizeBytes": 1048657, "keySizeBits": 256, "integrityOk": true },
  "des": { "algorithm": "DES", "encryptTimeMs": 121.4018, "decryptTimeMs": 124.3892, "encryptedSizeBytes": 1048641, "keySizeBits": 56, "integrityOk": true }
}
```
**لاحظ الرقمين:**
- الـ 5 بايت أخدت ~100 ms، والـ 1 MB في AES أخدت `105.97 ms` — يعني تشفير ميجابايت كاملة بـ AES-NI ما زادش غير ~4 ms فوق زمن PBKDF2!
- بينما في DES الـ 1 MB زادت لـ `121.40 ms` (زمن التشفير الصافي لـ DES حوالي `~21 ms` مقابل `~4-5 ms` لـ AES، يعني AES هنا أسرع حوالي 4 أضعاف في التشفير الصافي!).

#### رسم توضيحي: أين يذهب الوقت في Compare (5B vs 1MB)
```text
Compare EncryptTimeMs Breakdown (from real run):
  5B  AES (101.76 ms): [================ PBKDF2 (~100 ms) ================][~0ms cipher]
  5B  DES (100.37 ms): [================ PBKDF2 (~100 ms) ================][~0ms cipher]
  1MB AES (105.97 ms): [================ PBKDF2 (~100 ms) ================][~5ms AES-NI]
  1MB DES (121.40 ms): [================ PBKDF2 (~100 ms) ================][==== ~21ms DES ====]
```

---

## 5. Self-Check Questions (اختبر نفسك)

1. لو عندنا ملف حجمه **32 بايت**، كام هيبقى حجمه بعد التشفير بـ **AES** وبـ **DES**؟
2. في الـ Hexdump `01 a0 8f ...` (أول 17 بايت)، البايت رقم `0` معناه إيه؟ والبايتات من `1` لـ `16` معناها إيه؟
3. ليه ملف حجمه 16 بايت وملف حجمه 21 بايت طلعوا نفس الحجم المشفر (`97` في AES و `81` في DES)؟
4. كام بايت بتطلعهم `KeyDerivationService.DeriveKeys` لـ DES، وإزاي بتقسمهم؟
5. في نتيجة الـ `Compare` الفعلية على ملف 5 بايت، ليه `aes.encryptTimeMs` (`101.76 ms`) و `des.encryptTimeMs` (`100.37 ms`) طلعوا تقريباً نفس الرقم؟

---

## Answers (الإجابات)

1. `[THEORY]` + `[CODE]`
   - **AES:** `32` من مضاعفات 16 ← PKCS7 يضيف 16 بايت padding ← ciphertext = `48 bytes`. الإجمالي = `1 + 16 + 16 + 48 + 32 = 113 bytes`.
   - **DES:** `32` من مضاعفات 8 ← PKCS7 يضيف 8 بايت padding ← ciphertext = `40 bytes`. الإجمالي = `1 + 16 + 8 + 40 + 32 = 97 bytes`.
2. `[CODE]` البايت `[0]` قيمته `0x01` يعني الخوارزمية **AES** (`AlgorithmType.AES`). والبايتات `[1..16]` (16 بايت) هي الـ **Salt** العشوائي.
3. `[THEORY]` لأن في AES (`Block = 16`) الـ 16 بايت بتاخد بلوك كامل + بلوك padding (`32B`)، والـ 21 بايت بتاخد بلوكين (`16 + 5` + `11` padding = `32B`). ونفس الفكرة في DES (`Block = 8`): الـ 16 بايت تاخد `16 + 8 = 24B`، والـ 21 بايت تاخد `8 + 8 + (5+3) = 24B`.
4. `[CODE]` بتطلع `8 + 32 = 40 bytes`: أول `8 bytes` هما `EncryptionKey` لـ DES، وآخر `32 bytes` هما `HmacKey` للـ `HMAC-SHA256`.
5. `[CODE]` لأن الزمن المقاس بيشمل `PBKDF2` بـ `100,000` iteration، وده بياخد ~100 ms ثابتة في الاتنين؛ بينما تشفير 5 بايت بس بياخد ميكروثواني، فزمن الـ PBKDF2 طغى على الفرق.
