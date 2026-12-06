# 02 — خوارزميتي DES و AES على الورق وربطهم بالكود (Paper -> Program)

## Top 10 Must-Know Points

1. `[THEORY]` **DES** (Data Encryption Standard) هو **Feistel Cipher** ببلوك حجمه `64 bits` (`8 bytes`) و `16` جولة (rounds).
2. `[THEORY]` مفتاح DES اسمه `64 bits` (`8 bytes`)، لكن آخر bit في كل بايت (8 bits إجمالاً) هو **Parity bit** لاكتشاف الأخطاء، فالمفتاح الفعلي (**Effective key**) هو `56 bits` فقط!
3. `[THEORY]` في كل جولة من جولات DES الـ 16: النص بيتقسم نصين `32 + 32`؛ النص اليمين بيدخل دالة `F`: **Expansion** (`32 -> 48 bits`) ← `XOR` مع الـ subkey (`48 bits`) ← **8 S-boxes** (`48 -> 32 bits`, Confusion) ← **P-box** (Permutation, Diffusion).
4. `[THEORY]` **DES ضعيف ومكسور عملياً**: مفتاح `56 bits` ($2^{56}$ احتمال) اتكسر فعلاً في أقل من يوم بأجهزة مخصصة (زي EFF Deep Crack سنة 1998)، وبلوك `64 bits` بيعرضه لهجمات تصادم البلوكات (زي Sweet32 بعد ~$2^{32}$ بلوك).
5. `[THEORY]` **3DES (Triple DES)** بتطبق DES 3 مرات (`EDE`: Encrypt-Decrypt-Encrypt) عشان تعلي الأمان لـ `112` أو `168` bit، لكنها أبطأ بـ 3 مرات ولسه بلوكها `64 bits`، واتوقفت رسمياً لصالح AES.
6. `[THEORY]` **AES** (Advanced Encryption Standard — Rijndael) مش Feistel، هو **Substitution-Permutation Network (SPN)** ببلوك ثابت دايماً `128 bits` (`16 bytes`، مصفوفة `4×4` بايتات اسمها **State**).
7. `[THEORY]` مفاتيح AES ليها 3 أحجام: `128 bits` (`10` rounds)، `192 bits` (`12` rounds)، `256 bits` (`14` rounds). `[CODE]` مشروعنا بيستخدم **AES-256** (`KeySize = 32` بايت في `AesService.cs`) يعني `14` round.
8. `[THEORY]` كل round في AES فيه 4 خطوات: **SubBytes** (S-box، Confusion) ← **ShiftRows** (Diffusion أفقي) ← **MixColumns** (Diffusion رأسي، مش موجودة في الجولة الأخيرة!) ← **AddRoundKey** (`XOR` مع مفتاح الجولة).
9. `[CODE]` + `[LIBRARY]` **الصراحة الكاملة للجنة:** إحنا **ما كتبناش** جولات DES/AES ولا S-boxes ولا MixColumns ولا Key Schedule بإيدينا! الكود بتاعنا في `AesService` و `DesService` بينادي `Aes.Create()` و `DES.Create()` و `EncryptCbc` / `DecryptCbc` من مكتبة `System.Security.Cryptography` في .NET.
10. `[THEORY]` اختيار `.NET` library في مشروع حقيقي مش كسل — ده **Best Practice** أمنية ("Don't roll your own crypto") لأن تطبيق الخوارزمية يدوي ممكن يسيب ثغرات **Side-channel / Cache-timing**، ومكتبة .NET بتستغل تسريع الهاردوير (**AES-NI** في المعالج).

---

> **دليل ألوان الرسومات (Colour Legend):**
> 🟦 **أزرق (`[CODE]`)** = كود مشروعنا | 🟩 **أخضر (`[THEORY]`)** = مفهوم نظري | 🟧 **برتقالي (`[LIBRARY]`)** = مكتبة `.NET System.Security.Cryptography`

---

## 1. DES على الورق (Data Encryption Standard)

### المواصفات الأساسية
- `[THEORY]` اتصمم في IBM سنة السبعينات واعتمده NIST سنة 1977.
- **حجم البلوك:** `64 bits` (`8 bytes`).
- **حجم المفتاح:**
  - **Nominal key:** `64 bits` (`8 bytes`).
  - **Parity bits:** `8 bits` (الـ bit رقم 8، 16، 24... في كل بايت، يستخدم للتحقق من سلامة المفتاح فقط وليس للأمان).
  - **Effective key:** `64 - 8 = 56 bits`.
- **عدد الجولات:** `16 rounds`.
- **الهيكل:** **Feistel Network** (ميزة Feistel إن فك التشفير بيستخدم نفس الدائرة/الخطوات بالظبط بس بترتيب مفاتيح الجولات بالعكس `K_16` لـ `K_1`!).

### خطوات تشفير بلوك واحد في DES
1. `[THEORY]` **Initial Permutation (IP):** إعادة ترتيب للـ 64 bit بتاعة الـ plaintext (ملهاش أثر أمني كبير، كانت لتنظيم الإدخال للهاردوير قديماً).
2. `[THEORY]` نقسم الـ 64 bit لنصين: شمال $L_0$ (`32 bits`) ويمين $R_0$ (`32 bits`).
3. `[THEORY]` **16 Feistel Rounds** ($i = 1 \dots 16$):
   $$L_i = R_{i-1}$$
   $$R_i = L_{i-1} \oplus F(R_{i-1}, K_i)$$
4. `[THEORY]` **دالة $F(R_{i-1}, K_i)$** بتعمل 4 حاجات جوه كل جولة:
   - **Expansion (E-box):** توسّع $R_{i-1}$ من `32 bits` لـ `48 bits` بتكرار بعض الـ bits.
   - **Key Mixing:** تعمل `XOR` بين الـ `48 bits` دول ومفتاح الجولة $K_i$ (`48 bits`).
   - **Substitution (8 S-boxes):** تقسم الـ `48 bits` على 8 جداول (`S1..S8`)، كل جدول بياخد `6 bits` (أول وآخر bit بيحددوا الصف `0..3`، والـ 4 اللي في النص بيحددوا العمود `0..15`) ويطلع `4 bits` → المجموع `8 × 4 = 32 bits`. **دي خطوة الـ Confusion الوحيدة غير الخطية في DES!**
   - **Permutation (P-box):** تبدل أماكن الـ `32 bits` الناتجين عشان توزع أثر كل S-box على جولات جاية (**Diffusion**).
5. `[THEORY]` **Swap & Final Permutation ($IP^{-1}$):** بعد الجولة 16 بنعكس النصين ونطبق $IP^{-1}$ (عكس `IP`) فيطلع الـ `64-bit` ciphertext.

### الـ Key Schedule في DES (إزاي بنطلع 16 subkey طول كل واحد 48-bit)
- `[THEORY]` المفتاح `64 bits` بيدخل جدول **PC-1** (Permuted Choice 1): يشيل الـ 8 parity bits ويطلع `56 bits`.
- يتقسم نصين: $C_0$ (`28 bits`) و $D_0$ (`28 bits`).
- في كل جولة $i$، يتعمل **Left Circular Shift** لـ $C$ و $D$ بمقدار `1 bit` (في الجولات 1، 2، 9، 16) أو `2 bits` (في باقي الجولات).
- بعدين يدخلوا جدول **PC-2** اللي يختار `48 bits` يبقوا هما $K_i$.

#### رسم توضيحي: هيكل Feistel ودالة F وجدولة المفتاح في DES
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart TD
    P["[THEORY] 64-bit Plaintext"] --> IP["[THEORY] Initial Permutation (IP)"]
    IP --> SPLIT["L0 (32 bits) | R0 (32 bits)"]
    SPLIT --> RND["[THEORY] 16 Feistel Rounds (i = 1..16): Li = R(i-1), Ri = L(i-1) XOR F(R(i-1), Ki)"]
    RND --> FEXP["F: Expansion E (32->48b)"] --> FXOR["XOR with Ki (48b)"] --> FSBOX["8 S-boxes (48->32b, Confusion)"] --> FPBOX["P-box (32b, Diffusion)"]
    RND --> SWAP["Swap (R16 | L16)"] --> IPINV["[THEORY] Final Permutation (IP^-1) -> 64-bit Ciphertext"]
    K64["[CODE] 8-byte Key (64b)"] --> PC1["[LIBRARY] PC-1: drop 8 parity bits -> 56b (C0|D0)"]
    PC1 --> SH["Left Shifts (1 or 2 bits) -> PC-2 -> Ki (48b)"] -.-> FXOR
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef theory fill:#dcfce7,stroke:#15803d,color:#14532d,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class K64 code;
    class P,IP,SPLIT,RND,FEXP,FXOR,FSBOX,FPBOX,SWAP,IPINV,SH theory;
    class PC1 library;
```

```text
DES Block (64 bits) & Key (64b nominal -> 56b effective):
  Plaintext (64b) -> [IP] -> L0 (32b), R0 (32b)          Key (64b) -> [PC-1 (drops 8 parity)] -> C0, D0 (28b+28b)
     |                                                      |
     v  Round i = 1..16:                                    v  Left Shift (1 or 2) -> [PC-2] -> Ki (48b)
     L_i = R_{i-1}                                          |
     R_i = L_{i-1} XOR F(R_{i-1}, K_i) <--------------------+
         where F(R, K_i): R(32b)->[E-box 48b]->(XOR K_i)->[8 S-boxes 48->32b]->[P-box 32b]
     |
     v  After Round 16: Swap (R16, L16) -> [IP^-1] -> Ciphertext (64b)
```

### نقط ضعف DES و 3DES
- `[THEORY]` **نقط ضعف DES:**
  1. مفتاح `56 bits` صغير جداً على معالجات النهاردة.
  2. حجم بلوك `64 bits` صغير: بعد تشفير ~32 GB بنفس المفتاح بيبدأ يحصل تصادم بلوكات (**Birthday Paradox** عند $2^{32}$ blocks — هجوم Sweet32).
  3. وجود بعض الـ Weak / Semi-weak keys.
- `[THEORY]` **3DES (Triple DES):** حل مؤقت بتطبيق DES 3 مرات: $C = E_{K_3}(D_{K_2}(E_{K_1}(P)))$.
  - لو 3 مفاتيح مختلفة: قوة فعلية ~`112 bits` (بسبب هجوم Meet-in-the-Middle) رغم إن إجماليهم `168 bits`.
  - عيوبها: أبطأ 3 مرات من DES، ولسه البلوك `64 bits`، عشان كده NIST لغت استخدامها الجديد واتحولت لـ AES.

---

## 2. AES على الورق (Advanced Encryption Standard)

### المواصفات الأساسية
- `[THEORY]` مبني على خوارزمية **Rijndael** (صممها Joan Daemen و Vincent Rijmen سنة 1998، واعتمدها NIST سنة 2001).
- **حجم البلوك:** ثابت دايماً `128 bits` (`16 bytes`) متمثلين في مصفوفة `4×4` بايت اسمها **State** (بتتعبى عمود عمود).
- **حجم المفتاح وعدد الجولات:**
  - **AES-128** (`16 bytes`) ← `10 rounds`
  - **AES-192** (`24 bytes`) ← `12 rounds`
  - **AES-256** (`32 bytes`) ← `14 rounds` ← *(ده اللي مشروعنا بيستخدمه!)*

### خطوات تشفير بلوك واحد في AES (مثلاً AES-256: 14 rounds)
1. `[THEORY]` **Initial Step:** `AddRoundKey` — نعمل `XOR` بين مصفوفة الـ State وأول `RoundKey` (`16 bytes`).
2. `[THEORY]` **Main Rounds (الجولات 1 إلى 13 في AES-256):** كل جولة فيها 4 عمليات بالترتيب:
   - **SubBytes (Confusion):** كل بايت في الـ `4×4` بيتبدل ببايت تاني من جدول **S-box** واحد (`16×16` بايت، مبني على معادلات رياضية في حقل غالوا $GF(2^8)$). دي العملية الوحيدة غير الخطية.
   - **ShiftRows (Diffusion):** تدوير صفوف الـ `4×4` لليسار:
     - الصف 0: بدون تدوير (`0`).
     - الصف 1: تدوير `1 byte` لليسار.
     - الصف 2: تدوير `2 bytes` لليسار.
     - الصف 3: تدوير `3 bytes` لليسار.
   - **MixColumns (Diffusion):** ضرب كل عمود من 4 بايتات في مصفوفة ثابتة في $GF(2^8)$ عشان كل بايت في العمود يأثر على الـ 4 بايتات التانيين.
   - **AddRoundKey:** `XOR` بين الـ State ومفتاح الجولة الحالية $K_i$ (`16 bytes`).
3. `[THEORY]` **Final Round (الجولة 14 في AES-256):** نفس التلات خطوات الأولانيين **من غير MixColumns**:
   `SubBytes` ← `ShiftRows` ← `AddRoundKey`. *(ليه مفيش MixColumns في الأخيرة؟ عشان ما تزودش تعقيد بدون أمان إضافي ولأن فكها بيتلغي في أول خطوة عكسية).*

### الـ Key Expansion في AES
- `[THEORY]` بياخد المفتاح الأساسي (مثلاً `32 bytes` في AES-256) ويوسعه إلى `15` مفتاح جولة كل واحد `16 bytes` (`15 × 16 = 240 bytes` لـ 14 جولة + الجولة المبدئية) باستخدام دوال: `RotWord` (تدوير 4 بايت)، `SubWord` (استخدام نفس الـ S-box)، و `XOR` مع ثابت الجولة `Rcon`.

#### رسم توضيحي: مصفوفة State والجولات الـ 14 في AES-256
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart TD
    IN["[THEORY] 16-byte Block -> 4x4 State Matrix (column-major)"] --> INIT["[THEORY] Initial: AddRoundKey (State XOR K0)"]
    INIT --> LOOP["[THEORY] Rounds 1..13 (AES-256) / 1..9 (AES-128)"]
    LOOP --> SB["1. SubBytes (16x16 S-box, Confusion)"]
    SB --> SR["2. ShiftRows (row 0,1,2,3 left shift, Diffusion)"]
    SR --> MC["3. MixColumns (GF(2^8) column multiply, Diffusion)"]
    MC --> ARK["4. AddRoundKey (XOR RoundKey Ki)"]
    ARK -->|"Next round"| LOOP
    ARK -->|"Last round (14 in AES-256)"| FIN["[THEORY] Final Round: SubBytes -> ShiftRows -> AddRoundKey (NO MixColumns!)"]
    FIN --> OUT["[LIBRARY] 16-byte Ciphertext Block"]
    KEY["[CODE] 32B Key (AES-256)"] --> EXP["[LIBRARY] Key Expansion (RotWord, SubWord, Rcon) -> 15x16B keys"] -.-> ARK
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef theory fill:#dcfce7,stroke:#15803d,color:#14532d,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class KEY code;
    class IN,INIT,LOOP,SB,SR,MC,ARK,FIN theory;
    class OUT,EXP library;
```

```text
4x4 AES State (filled column by column):        AES-256 Flow (14 rounds):
  [ b0   b4   b8  b12 ]                            Plaintext (16B)
  [ b1   b5   b9  b13 ]                              -> AddRoundKey (K0)
  [ b2   b6  b10  b14 ]                              -> Rounds 1..13: SubBytes -> ShiftRows -> MixColumns -> AddRoundKey(Ki)
  [ b3   b7  b11  b15 ]                              -> Round 14:     SubBytes -> ShiftRows -> [NO MixColumns] -> AddRoundKey(K14)
                                                     -> Ciphertext (16B)
```

---

## 3. جدول المقارنة: DES vs AES (مع حسابات الـ Brute Force)

| وجه المقارنة | DES | AES (في مشروعنا: AES-256) |
|---|---|---|
| **السنة والمعيار** | 1977 (FIPS 46) — قديم ومكسور | 2001 (FIPS 197) — المعيار العالمي الحالي |
| **الهيكل** | Feistel Network | Substitution-Permutation Network (SPN) |
| **حجم البلوك** | `64 bits` (`8 bytes`) | `128 bits` (`16 bytes`) |
| **حجم المفتاح** | `64 bits` اسمياً ← **`56 bits` فعلياً** | `128`, `192`, أو **`256 bits`** (`32 bytes`) |
| **عدد الجولات** | `16` rounds | `10` (128-bit)، `12` (192-bit)، **`14` (256-bit)** |
| **الـ S-boxes** | 8 جداول مختلفة (`6 -> 4 bits`) | جدول واحد رياضي (`8 -> 8 bits`) |
| **عدد الاحتمالات (Keyspace)** | $2^{56} \approx 7.2 \times 10^{16}$ | $2^{256} \approx 1.15 \times 10^{77}$ |
| **زمن الـ Brute Force** | بتكلفة معقولة: لو جربنا $10^{12}$ مفتاح/ثانية (تريليون في الثانية، بأجهزة ASIC/GPU قوية): $\frac{7.2 \times 10^{16}}{2 \times 10^{12}} \approx 36,000$ ثانية ≈ **10 ساعات فقط!** | حتى لو جبنا أسرع سوبر كمبيوتر في العالم وجرب $10^{18}$ مفتاح/ثانية: $\frac{1.15 \times 10^{77}}{2 \times 10^{18}} \approx 5.7 \times 10^{58}$ ثانية ≈ **$1.8 \times 10^{51}$ سنة** (أكبر من عمر الكون بمليارات المليارات من المرات!) |
| **دعم الهاردوير** | مفيش تسريع حديث | مدعوم في المعالجات بـ **AES-NI** (سريع جداً على الملفات الكبيرة) |
| **الحكم الأمني** | **غير آمن** (للمقارنة التعليمية فقط) | **آمن جداً** ومعتمد عسكرياً وبنكياً |

---

## 4. Paper -> Program: من الورق للكود بتاعنا

الجدول ده بيوضح لك **بالظبط** كل خطوة على الورق بتحصل فين: هل هي في كودنا `[CODE]` ولا جوه مكتبة `.NET` `[LIBRARY]`؟

| المفهوم على الورق | بيحصل فين بالظبط؟ | التوضيح |
|---|---|---|
| **اختيار الخوارزمية** | `[CODE]` `AlgorithmType` (`AES = 1`, `DES = 2`) و `CryptoServiceResolver` | كودنا بيختار `AesService` أو `DesService` بناءً على اختيار المستخدم أو أول بايت في الملف. |
| **اشتقاق المفتاح من الباسورد (PBKDF2)** | `[CODE]` + `[LIBRARY]` `KeyDerivationService.DeriveKeys` ينادي `Rfc2898DeriveBytes.Pbkdf2` | كودنا بيحدد عدد الـ iterations (`100,000`), الـ salt, والطول (`32+32` أو `8+32`)؛ الحساب نفسه جوه .NET. |
| **حجم المفتاح (256-bit AES / 64->56-bit DES)** | `[CODE]` `KeySize = 32` في `AesService.cs`، و `KeySize = 8` في `DesService.cs` | كودنا بيحدد طول المصفوفة ويحطه في `aes.Key` أو `des.Key`. |
| **Parity bits بتاعة DES** | `[LIBRARY]` جوه `DES.Create()` / `.Key` | إحنا بنبعت 8 بايت عشوائية مشتقة من PBKDF2؛ مكتبة .NET بتتجاهل الـ 8 parity bits وتستخدم الـ `56` bit الفعليين (أو ترفض الـ weak keys). |
| **توليد الـ Salt و الـ IV العشوائي** | `[CODE]` + `[LIBRARY]` `RandomNumberGenerator.GetBytes` في `AesService` و `DesService` | كودنا بيطلب بايتات عشوائية آمنة تشفيرياً (CSPRNG) من نظام التشغيل عبر .NET. |
| **CBC Mode + PKCS7 Padding** | `[CODE]` + `[LIBRARY]` `aes.EncryptCbc(data, iv, PaddingMode.PKCS7)` و `des.EncryptCbc(...)` | كودنا بيمرر البيانات والـ IV ونوع الـ padding؛ الـ XOR والـ chaining والـ padding بيتعملوا جوه `.NET`. |
| **S-boxes, P-boxes, ShiftRows, MixColumns, 14/16 Rounds, Key Schedule** | `[LIBRARY]` بالكامل جوه `System.Security.Cryptography` (تحتها OpenSSL على Linux أو CNG على Windows) | **مش مكتوبين في كودنا نهائياً!** كودنا بيعمل orchestration حولهم. |
| **Encrypt-then-MAC (HMAC-SHA256)** | `[CODE]` + `[LIBRARY]` `HMACSHA256.HashData` و `CryptographicOperations.FixedTimeEquals` | كودنا صمم هيكل الملف `[1][16][IV][C][32]` وحدد إن الـ HMAC يغطي الكل ويتفحص قبل `DecryptCbc`. |

### إزاي تجاوب لو الممتحن سألك: "هو إنت كتبت خوارزمية AES أو DES بإيدك؟"
بصراحة وثقة علمية، قول كده بالظبط:
> "لا يا دكتور، في كود الـ production ما كتبناش الـ rounds ولا الـ S-boxes بإيدينا، إحنا استدعينا التنفيذ القياسي في `.NET` (`Aes.Create()` و `DES.Create()` مع `EncryptCbc` و `DecryptCbc`) من مكتبة `System.Security.Cryptography`.
> السبب الهندسي والأمني المعروف هو مبدأ **Don't roll your own crypto primitives**؛ لأن كتابة S-boxes أو حسابات $GF(2^8)$ يدوياً معرضة لأخطاء **Timing/Cache side-channel attacks**، في حين مكتبة `.NET` بتستدعي مكتبات النظام المعتمدة وبتستفيد من تعليمات المعالج زي **AES-NI**.
> دورنا الهندسي في المشروع كان **تصميم منظومة التشفير المتكاملة حولهم**: فصل المفاتيح عبر `PBKDF2` مع Random Salt، استخدام `CBC` مع Random IV، تصميم فورمات الملف، تطبيق `Encrypt-then-MAC` مع `FixedTimeEquals` لمنع الـ padding oracle والـ timing attacks، وبناء الـ API والمقارنة والتحقق."

شوف إزاي المثال من الكود:
```csharp
// backend/Services/DesService.cs (lines 38-43)
byte[] ciphertext;
using (var des = DES.Create())
{
    des.Key = encryptionKey;
    ciphertext = des.EncryptCbc(data, iv, PaddingMode.PKCS7);
}
```
- سطر 38: تعريف مصفوفة `ciphertext` لاستقبال الناتج.
- سطر 39: `[LIBRARY]` استدعاء `DES.Create()` من `.NET` داخل `using`.
- سطر 41: إعطاء المفتاح ذو الـ 8 بايت (الـ `.NET` بيستخدم 56 بت الفعليين).
- سطر 42: `[LIBRARY]` تنفيذ الـ 16 جولة + CBC + PKCS7 جوه المكتبة وإرجاع الـ ciphertext.

#### رسم توضيحي: حدود المسؤولية (Paper <-> Our Code <-> .NET Library)
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart LR
    subgraph OUR["[CODE] Our C# Services (AesService / DesService)"]
        A1["Choose KeySize (32B / 8B) & IvSize (16B / 8B)"]
        A2["Random Salt + PBKDF2 + Random IV"]
        A3["Build [Algo][Salt][IV][Ciphertext][HMAC]"]
    end
    subgraph LIB["[LIBRARY] .NET System.Security.Cryptography"]
        B1["PKCS7 Padding + CBC XOR Chaining"]
        B2["AES 14 rounds (S-box, ShiftRows, MixColumns) / DES 16 Feistel rounds"]
        B3["Hardware AES-NI / OS OpenSSL or CNG"]
    end
    A2 --> B1
    B1 --> B2 --> B3
    B3 --> A3
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class A1,A2,A3 code;
    class B1,B2,B3 library;
```

```text
[CODE: AesService / DesService]          [.NET LIBRARY: System.Security.Cryptography]
  - Random Salt & IV (CSPRNG)              - PKCS7 Padding + CBC XOR Chaining
  - PBKDF2 call -> EncryptionKey/HmacKey   - Key Expansion / DES Parity drop & PC-1/PC-2
  - File framing + HMAC-SHA256             - All 14 AES rounds / 16 DES Feistel rounds (AES-NI/OpenSSL)
```

---

## 5. Self-Check Questions (اختبر نفسك)

1. ليه مفتاح DES طوله 8 بايت (`64 bits`) لكن قوته الفعلية `56 bits` بس؟ الـ 8 bits الباقيين بيروحوا فين؟
2. في DES، إيه الخطوة اللي بتعمل **Confusion** وإيه الخطوة اللي بتعمل **Diffusion** جوه دالة `F`؟
3. ليه **3DES** مش بديل مثالي لـ **AES** رغم إن مفتاحه أقوى من DES العادي؟
4. في **AES-256**، كام round بيتعمل؟ وإيه الفرق بين الجولة الأخيرة وباقي الجولات؟
5. إيه بالظبط اللي بيحصل جوه كودنا وإيه اللي بيحصل جوه `.NET` في السطر `aes.EncryptCbc(data, iv, PaddingMode.PKCS7)`؟

---

## Answers (الإجابات)

1. `[THEORY]` كل بايت (8 bits) فيه `7 bits` للمفتاح و `1 bit` **Parity bit** (للكشف عن الأخطاء)، فبيفضل $8 \times 7 = 56$ bit فعليين. جدول `PC-1` في الـ key schedule بيشيل الـ 8 bits دول قبل توليد مفاتيح الجولات.
2. `[THEORY]` الـ **8 S-boxes** هي اللي بتعمل **Confusion** (استبدال غير خطي من 6 لـ 4 bits)، والـ **P-box** (مع الـ Expansion والـ Swap في Feistel) بتعمل **Diffusion**.
3. `[THEORY]` لأن 3DES أبطأ 3 مرات من DES، وحجم البلوك بتاعها لسه صغير (`64 bits`) مما يعرضها لهجمات تصادم البلوكات (زي Sweet32) لو اتشفرت بيانات ضخمة بنفس المفتاح.
4. `[THEORY]` في **AES-256** بيتعمل `14 rounds` (بعد `AddRoundKey` المبدئية). كل الجولات من 1 لـ 13 فيها `SubBytes -> ShiftRows -> MixColumns -> AddRoundKey`، أما الجولة الـ 14 الأخيرة فـ **مفيهاش MixColumns**.
5. `[CODE]` + `[LIBRARY]` كودنا (`AesService.Encrypt`) جهز `data` والـ `encryptionKey` (32 بايت من PBKDF2) والـ `iv` (16 بايت عشوائي) واختار وضع `CBC` مع `PKCS7`. أما تنفيذ الـ PKCS7 padding، والـ XOR في CBC، والـ 14 جولة (`SubBytes`, `ShiftRows`, `MixColumns`, `AddRoundKey`), وتوسيع المفتاح — كل ده بيحصل جوه مكتبة `.NET` (`System.Security.Cryptography`).
