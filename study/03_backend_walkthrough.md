# 03 — جولة كاملة في كل ملفات الـ Backend والـ Architecture

## Top 10 Must-Know Points

1. `[CODE]` الـ Backend عبارة عن **ASP.NET Core Web API** على `.NET 10` (`backend/SecureFileApi.csproj`) بدون Database وبدون مكتبات تشفير خارجية؛ كل التشفير من `System.Security.Cryptography` والباكيدج الوحيد هو `Swashbuckle.AspNetCore` (`11.0.1`) عشان Swagger.
2. `[CODE]` هيكل الفولدرات متقسم بوضوح: `Controllers/`, `Interfaces/`, `Services/`, `Models/` (`Enums`, `Requests`, `Responses`), `Exceptions/`, `Middleware/`, `Options/` — ومفيش `Repositories/` لأن المشروع **stateless** (بيعالج الملف في الذاكرة ويرجعه فوراً بدون تخزين).
3. `[CODE]` في `Program.cs` (`backend/Program.cs`), بنسجل كل الخدمات كـ **Scoped** (`AddScoped`)، وبنسجل **اتنين implementation** لنفس الـ interface `ICryptoService`: `AesService` و `DesService`.
4. `[CODE]` كلاس `CryptoServiceResolver` (`backend/Services/CryptoServiceResolver.cs`) بياخد `IEnumerable<ICryptoService>` في الـ constructor وبيختار الخدمة المناسبة سواء من `AlgorithmType` (في التشفير) أو من أول بايت في الملف (في فك التشفير).
5. `[CODE]` إعدادات التشفير متخزنة في `appsettings.json` تحت قسم `"Crypto"` (`Pbkdf2Iterations: 100000`, `SaltSize: 16`, `MaxFileSizeMb: 50`) ومربوطة بكلاس `CryptoOptions` عن طريق **Options Pattern** (`IOptions<CryptoOptions>`).
6. `[CODE]` حد حجم الملف (`50 MB`) متطبق على 3 مستويات: في Kestrel (`MaxRequestBodySize`)، وفي `FormOptions` (`MultipartBodyLengthLimit`) جوه `Program.cs`، وكمان جوه `CryptoController.ValidateFile`.
7. `[CODE]` `CryptoController` (`backend/Controllers/CryptoController.cs`) **Thin Controller**: شغلته يستقبل `[FromForm]`، يعمل validation، يقرأ الملف في `byte[]`، ينادي الخدمة، ويرجع النتيجة — من غير أي منطق تشفير جواه.
8. `[CODE]` عندنا استثناءين مخصصين: `WrongPasswordException` (في `backend/Exceptions/WrongPasswordException.cs`) و `CorruptedFileException` (في `backend/Exceptions/CorruptedFileException.cs`).
9. `[CODE]` `GlobalExceptionHandler` (`backend/Middleware/GlobalExceptionHandler.cs`) بيطبق `IExceptionHandler` ويحول الاستثناءات لـ **RFC ProblemDetails JSON**: `400 Bad Request` لـ `WrongPasswordException`، و `422 Unprocessable Entity` لـ `CorruptedFileException`، و `500` لأي خطأ غير متوقع (بدون تسريب تفاصيل).
10. `[CODE]` `BenchmarkService` (`backend/Services/BenchmarkService.cs`) بيعمل **warm-up** بـ 4 بايت قبل ما يقيس الزمن بـ `Stopwatch.GetTimestamp()` عشان يقلل تأثير الـ JIT compilation على قياس السرعة.

---

> **دليل ألوان الرسومات (Colour Legend):**
> 🟦 **أزرق (`[CODE]`)** = كود مشروعنا | 🟩 **أخضر (`[THEORY]`)** = مفهوم نظري | 🟧 **برتقالي (`[LIBRARY]`)** = مكتبة `.NET System.Security.Cryptography`

---

## 1. خريطة الفولدرات والملفات في `backend/`

```text
backend/
├── Program.cs                          (تجميع التطبيق، DI، Kestrel، Swagger، CORS، Pipeline)
├── SecureFileApi.csproj                (إعدادات .NET 10 و Swashbuckle.AspNetCore)
├── appsettings.json                    (إعدادات Logging و CryptoOptions)
├── appsettings.Development.json        (إعدادات بيئة التطوير)
├── Properties/launchSettings.json      (بورتات التشغيل المحلي: http://localhost:5168)
├── Options/CryptoOptions.cs            (POCO لإعدادات التشفير)
├── Models/
│   ├── Enums/AlgorithmType.cs          (AES = 1, DES = 2)
│   ├── Requests/                       (EncryptRequest, DecryptRequest, CompareRequest, VerifyRequest)
│   └── Responses/                      (CompareResult + AlgorithmResult, VerifyResult)
├── Exceptions/
│   ├── WrongPasswordException.cs       (خطأ باسورد غلط أو تعديل ملف -> 400)
│   └── CorruptedFileException.cs       (خطأ ملف تالف أو قصير أو هيدر مجهول -> 422)
├── Middleware/GlobalExceptionHandler.cs (تحويل الاستثناءات إلى ProblemDetails)
├── Interfaces/
│   ├── ICryptoService.cs
│   ├── IKeyDerivationService.cs
│   ├── IHashService.cs
│   └── IBenchmarkService.cs
├── Services/
│   ├── HashService.cs
│   ├── KeyDerivationService.cs
│   ├── AesService.cs
│   ├── DesService.cs
│   ├── CryptoServiceResolver.cs
│   └── BenchmarkService.cs
└── Controllers/CryptoController.cs     (4 Endpoints تحت /api/crypto)
```

---

## 2. صورة الـ Dependency Injection (مين بياخد مين؟)

`[CODE]` كل الاعتمادات متسجلة في `backend/Program.cs` (lines 12, 28-36):

#### رسم توضيحي (Mermaid): شجرة الـ Dependency Injection
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart TD
    CFG["[CODE] appsettings.json ('Crypto') -> IOptions&lt;CryptoOptions&gt;"] --> KDF["[CODE] KeyDerivationService (IKeyDerivationService)"]
    CFG --> AES["[CODE] AesService (ICryptoService)"]
    CFG --> DES["[CODE] DesService (ICryptoService)"]
    CFG --> CTRL["[CODE] CryptoController"]
    KDF --> AES
    KDF --> DES
    AES --> ENUM["[CODE] IEnumerable&lt;ICryptoService&gt;"]
    DES --> ENUM
    ENUM --> RES["[CODE] CryptoServiceResolver"]
    RES --> BM["[CODE] BenchmarkService (IBenchmarkService)"]
    RES --> CTRL
    HS["[CODE] HashService (IHashService)"] --> BM
    HS --> CTRL
    BM --> CTRL
    KDF -.-> DOTNET["[LIBRARY] Rfc2898DeriveBytes.Pbkdf2"]
    AES -.-> DOTNET2["[LIBRARY] Aes.Create + HMACSHA256 + FixedTimeEquals"]
    DES -.-> DOTNET3["[LIBRARY] DES.Create + HMACSHA256 + FixedTimeEquals"]
    HS -.-> DOTNET4["[LIBRARY] SHA256.HashData"]
    LOG["[LIBRARY] ILogger + IProblemDetailsService"] --> GEH["[CODE] GlobalExceptionHandler (IExceptionHandler)"]
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class CFG,KDF,AES,DES,ENUM,RES,BM,HS,CTRL,GEH code;
    class DOTNET,DOTNET2,DOTNET3,DOTNET4,LOG library;
```

#### النسخة النصية (ASCII):

```text
CryptoOptions (from appsettings.json "Crypto")
   ├──> KeyDerivationService (IKeyDerivationService)
   ├──> AesService (ICryptoService) ── also takes IKeyDerivationService
   ├──> DesService (ICryptoService) ── also takes IKeyDerivationService
   └──> CryptoController (IOptions<CryptoOptions>)

HashService (IHashService)
   ├──> BenchmarkService (IBenchmarkService)
   └──> CryptoController

IEnumerable<ICryptoService> ([AesService, DesService])
   └──> CryptoServiceResolver
           ├──> BenchmarkService
           └──> CryptoController

GlobalExceptionHandler (IExceptionHandler)
   └──> ILogger<GlobalExceptionHandler> + IProblemDetailsService
```

مقتطف تسجيل الخدمات من `backend/Program.cs`:
```csharp
// backend/Program.cs (lines 31-36)
builder.Services.AddScoped<IHashService, HashService>();
builder.Services.AddScoped<IKeyDerivationService, KeyDerivationService>();
builder.Services.AddScoped<ICryptoService, AesService>();
builder.Services.AddScoped<ICryptoService, DesService>();
builder.Services.AddScoped<CryptoServiceResolver>();
builder.Services.AddScoped<IBenchmarkService, BenchmarkService>();
```
- سطر 31-32: تسجيل `HashService` و `KeyDerivationService` بـ Scoped lifetime (نسخة جديدة لكل HTTP Request).
- سطر 33-34: تسجيل كل من `AesService` و `DesService` تحت نفس الـ interface `ICryptoService`؛ لما حد يطلب `IEnumerable<ICryptoService>` (زي `CryptoServiceResolver`), الـ DI container بيديله الاتنين.
- سطر 35: تسجيل `CryptoServiceResolver` ككلاس مباشر (لأنه Strategy resolver مش محتاج interface تاني).
- سطر 36: تسجيل `BenchmarkService` لخدمة `/api/crypto/compare`.

---

## 3. شرح كل ملف في الـ Backend بالتفصيل

### أ) الإعدادات والتشغيل (`Program.cs`, `SecureFileApi.csproj`, `appsettings.json`, `Options`)

1. **`backend/SecureFileApi.csproj`**: `[CODE]` بيحدد `<TargetFramework>net10.0</TargetFramework>` مع `<Nullable>enable</Nullable>`، ومرجع واحد فقط: `Swashbuckle.AspNetCore` v11.0.1.
2. **`backend/appsettings.json`**: `[CODE]` فيه قسم `"Crypto"`: `Pbkdf2Iterations: 100000`, `SaltSize: 16`, `MaxFileSizeMb: 50`.
3. **`backend/appsettings.Development.json`**: `[CODE]` يحدد مستويات الـ Logging فقط في التطوير.
4. **`backend/Properties/launchSettings.json`**: `[CODE]` يحدد بورت التشغيل المحلي `http://localhost:5168` (و `https://localhost:7169`) مع `ASPNETCORE_ENVIRONMENT=Development`.
5. **`backend/Options/CryptoOptions.cs`**: `[CODE]` كلاس فيه 3 properties بنفس القيم الافتراضية (`100000`, `16`, `50`).
6. **`backend/Program.cs`**:
   - `[CODE]` يقرأ `CryptoOptions` بدري (lines 9-10) لحساب `maxFileSizeBytes = 50 * 1024 * 1024` وضبط `KestrelServerLimits.MaxRequestBodySize` و `FormOptions.MultipartBodyLengthLimit` (lines 14-22).
   - `[CODE]` يفعل `AddExceptionHandler<GlobalExceptionHandler>()` و `AddProblemDetails()` (lines 28-29) و `app.UseExceptionHandler()` (line 50).
   - `[CODE]` يعرّف سياسة CORS اسمها `"DevCors"` بتسمح بأي Origin / Header / Method (lines 38-46)، ويشغلها مع Swagger فقط لما `app.Environment.IsDevelopment()` (lines 52-57).

### ب) الـ Models و الـ Enums

7. **`backend/Models/Enums/AlgorithmType.cs`**: `[CODE]`
   - `AES = 1`, `DES = 2`. القيم الرقمية `1` و `2` مهمين جداً لأنهم بيتكتبوا في أول بايت (`byte[0]`) من الملف المشفر!
8. **Request Models (`backend/Models/Requests/`)**: `[CODE]`
   - `EncryptRequest.cs`: `IFormFile? File`, `string? Password`, `AlgorithmType Algorithm`.
   - `DecryptRequest.cs`: `IFormFile? File`, `string? Password`.
   - `CompareRequest.cs`: `IFormFile? File`, `string? Password`.
   - `VerifyRequest.cs`: `IFormFile? OriginalFile`, `IFormFile? DecryptedFile`.
9. **Response Models (`backend/Models/Responses/`)**: `[CODE]`
   - `CompareResult.cs`: يحتوي على كلاسين:
     - `AlgorithmResult`: `Algorithm` (`string`), `EncryptTimeMs` (`double`), `DecryptTimeMs` (`double`), `EncryptedSizeBytes` (`int`), `KeySizeBits` (`int`), `IntegrityOk` (`bool`).
     - `CompareResult`: `OriginalSizeBytes` (`int`), `Aes` (`AlgorithmResult`), `Des` (`AlgorithmResult`).
   - `VerifyResult.cs`: `OriginalSha256` (`string`), `DecryptedSha256` (`string`), `IsIdentical` (`bool`).

### ج) الـ Exceptions و الـ Middleware

10. **`backend/Exceptions/WrongPasswordException.cs`**: `[CODE]` يرث من `Exception`، بيترمي عند فشل مطابقة الـ HMAC.
11. **`backend/Exceptions/CorruptedFileException.cs`**: `[CODE]` يرث من `Exception`، بيترمي لو الملف فاضي، قصير عن الحد الأدنى، الهيدر مش `1` أو `2`، أو فشل فك التشفير (`CryptographicException`).
12. **`backend/Middleware/GlobalExceptionHandler.cs`**: `[CODE]`
    - ينفذ `IExceptionHandler.TryHandleAsync`.

```csharp
// backend/Middleware/GlobalExceptionHandler.cs (lines 25-30)
var (statusCode, title, detail) = exception switch
{
    WrongPasswordException ex => (StatusCodes.Status400BadRequest, "Wrong password", ex.Message),
    CorruptedFileException ex => (StatusCodes.Status422UnprocessableEntity, "Corrupted file", ex.Message),
    _ => (StatusCodes.Status500InternalServerError, "Server error", "An unexpected error occurred.")
};
```
- سطر 25-26: Pattern matching على نوع الـ Exception اللي حصل أثناء الـ Request.
- سطر 27: لو `WrongPasswordException` يرجع `400 Bad Request` وعنوان `"Wrong password"` والرسالة.
- سطر 28: لو `CorruptedFileException` يرجع `422 Unprocessable Entity` وعنوان `"Corrupted file"` والرسالة.
- سطر 29: أي خطأ تاني غير متوقع يرجع `500` برسالة عامة (ويسجله في الـ Logger في سطر 34) عشان ما يسربش Stack Trace للـ Client.

#### رسم توضيحي: معالجة الأخطاء في `GlobalExceptionHandler`
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart LR
    EX["[CODE] Unhandled Exception in Pipeline"] --> SW{"[CODE] GlobalExceptionHandler.TryHandleAsync"}
    SW -->|"WrongPasswordException"| R400["[CODE] HTTP 400 Bad Request ('Wrong password', detail)"]
    SW -->|"CorruptedFileException"| R422["[CODE] HTTP 422 Unprocessable Entity ('Corrupted file', detail)"]
    SW -->|"Any other Exception"| R500["[CODE] HTTP 500 ('Server error', generic msg + ILogger)"]
    R400 --> PD["[LIBRARY] IProblemDetailsService -> RFC 7807 JSON"]
    R422 --> PD
    R500 --> PD
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class EX,SW,R400,R422,R500 code;
    class PD library;
```

```text
Exception thrown in Service/Resolver
  |--> WrongPasswordException  --> 400 Bad Request          (ProblemDetails JSON)
  |--> CorruptedFileException  --> 422 Unprocessable Entity (ProblemDetails JSON)
  |--> Any other Exception     --> 500 Internal Server Err  (generic message, logged via ILogger)
```

### د) الـ Interfaces (`backend/Interfaces/`)

13. **`ICryptoService.cs`**: `[CODE]` يحدد `AlgorithmType Algorithm { get; }`, `byte[] Encrypt(byte[] data, string password)`, `byte[] Decrypt(byte[] encryptedData, string password)`.
14. **`IKeyDerivationService.cs`**: `[CODE]` يحدد `(byte[] EncryptionKey, byte[] HmacKey) DeriveKeys(string password, byte[] salt, int encryptionKeySize)`.
15. **`IHashService.cs`**: `[CODE]` يحدد `string ComputeSha256(byte[] data)`.
16. **`IBenchmarkService.cs`**: `[CODE]` يحدد `CompareResult Compare(byte[] data, string password)`.

### هـ) الـ Services (`backend/Services/`)

17. **`HashService.cs`**: `[CODE]` + `[LIBRARY]` ينادي `SHA256.HashData(data)` ويحول الناتج لـ lowercase hex (`64` حرف). بيتستخدم في `Verify` و `Compare`.
18. **`KeyDerivationService.cs`**: `[CODE]` + `[LIBRARY]` بياخد `IOptions<CryptoOptions>`، وينادي `Rfc2898DeriveBytes.Pbkdf2(password, salt, _options.Pbkdf2Iterations, HashAlgorithmName.SHA256, encryptionKeySize + 32)`. يرجع أول `encryptionKeySize` بايت لـ `EncryptionKey` وآخر `32` بايت لـ `HmacKey`.
19. **`AesService.cs`**: `[CODE]` + `[LIBRARY]`
    - الثوابت: `KeySize = 32` (256-bit), `IvSize = 16`, `BlockSize = 16`, `HmacSize = 32`. `Algorithm => AlgorithmType.AES`.
    - `Encrypt(data, password)`: يولد `salt` (16B) ← يشتق المفاتيح (`32+32 = 64B`) ← يولد `iv` (16B) ← `Aes.Create()` + `EncryptCbc(data, iv, PaddingMode.PKCS7)` ← يجمع `body` = `[1][salt][iv][ciphertext]` ← يحسب `HMACSHA256.HashData(hmacKey, body)` ← يرجع `body + hmac`.
    - `Decrypt(encryptedData, password)`: يفحص `minLength` (`1 + 16 + 16 + 16 + 32 = 81 bytes`) ← يفحص `encryptedData[0] == 1` ← يقص `salt`, `iv`, `ciphertext`, `storedHmac` ← يشتق المفاتيح ← يتحقق من الـ HMAC بـ `CryptographicOperations.FixedTimeEquals` (لو مختلف يرمي `WrongPasswordException`) ← يفك بـ `DecryptCbc` (لو رمى `CryptographicException` يحوله لـ `CorruptedFileException`).
20. **`DesService.cs`**: `[CODE]` + `[LIBRARY]`
    - نفس المنطق والهيكل تماماً، لكن الثوابت: `KeySize = 8` (64-bit اسمي / 56-bit فعلي), `IvSize = 8`, `BlockSize = 8`, `HmacSize = 32`. `Algorithm => AlgorithmType.DES`.
    - الحد الأدنى لطول الملف في `Decrypt`: `1 + 16 + 8 + 8 + 32 = 65 bytes`.
    - يستخدم `DES.Create()` و `des.EncryptCbc` / `des.DecryptCbc`.
21. **`CryptoServiceResolver.cs`**: `[CODE]`
    - `GetService(AlgorithmType)`: يلف على `_services` ويرجع اللي `service.Algorithm == algorithm`، وإلا يرمي `NotSupportedException`.
    - `GetServiceFromEncryptedFile(byte[] encryptedData)`: يفحص إن الملف مش فاضي، يقرأ `encryptedData[0]`، يتأكد إنه معرف في `AlgorithmType` (`Enum.IsDefined`) وإلا يرمي `CorruptedFileException`، وبعدين يرجع الـ `ICryptoService` المطابق.
22. **`BenchmarkService.cs`**: `[CODE]`
    - `Compare(byte[] data, string password)`: يحسب `originalHash`، يشغل `BenchmarkAlgorithm` لـ `AES` (`256` bit) ثم `DES` (`56` bit)، ويرجع `CompareResult`.
    - `BenchmarkAlgorithm`: يجيب الخدمة من `_resolver`، يعمل **warm-up** على `[1, 2, 3, 4]` (تشفير وفك تشفير من غير قياس وقت)، بعدين يقيس زمن `Encrypt` وزمن `Decrypt` بـ `Stopwatch.GetTimestamp()` و `Stopwatch.GetElapsedTime(...)`, ويحسب `SHA-256` للناتج المفكوك لمطابقته مع `originalHash` في `IntegrityOk`.

### و) الـ Controller (`backend/Controllers/CryptoController.cs`)

23. **`CryptoController`**: `[CODE]`
    - `[ApiController]`, `[Route("api/crypto")]`.
    - `Encrypt([FromForm] EncryptRequest)`: يتحقق من الملف والباسورد عبر `ValidateFileAndPassword`، يتحقق إن `Enum.IsDefined(request.Algorithm)`، يقرأ الملف في `byte[]`، يجيب الخدمة بـ `_resolver.GetService`، يشفر، ويرجع `File(encrypted, "application/octet-stream", "<name>.enc")`.
    - `Decrypt([FromForm] DecryptRequest)`: يتحقق من الملف والباسورد، يقرأ البايتات، يكتشف الخوارزمية بـ `_resolver.GetServiceFromEncryptedFile(encryptedData)`، يفك، يحذف `.enc` من الاسم أو يضيف `.dec`، ويرجع الملف.
    - `Compare([FromForm] CompareRequest)`: يتحقق، يقرأ الملف، ينادي `_benchmarkService.Compare`، ويرجع `Ok(result)`.
    - `Verify([FromForm] VerifyRequest)`: يتحقق من الملفين (`OriginalFile` و `DecryptedFile`) بـ `ValidateFile`، يحسب الـ SHA-256 لكل واحد بـ `_hashService.ComputeSha256`، ويقارنهما بـ `string.Equals(..., StringComparison.Ordinal)`.

---

## 4. ليه اختارنا قرارات التصميم دي؟ (Design Choices — أسئلة مضمونة في الشفوي)

| القرار | ليه اتعمل كده؟ |
|---|---|
| **وجود فولدر `Interfaces/`** | `[CODE]` لفصل الـ Contract عن التنفيذ (**Dependency Inversion Principle**)، وتسهيل الـ Unit Testing أو تبديل التنفيذ مستقبلاً، والسماح للـ DI إنه يسجل أكتر من `ICryptoService`. |
| **`CryptoServiceResolver` (Strategy + Resolver Pattern)** | `[CODE]` عشان `CryptoController` ما يكتبش `if (alg == AES) ... else if (alg == DES) ...`! الكنترولر بيسأل الـ Resolver بس، ولو ضفنا خوارزمية تالتة (مثلاً ChaCha20) بنضيف Service جديدة ونسجلها في `Program.cs` بدون تعديل الكنترولر (Open/Closed Principle). |
| **`Options` Pattern (`CryptoOptions`)** | `[CODE]` بدل ما نكتب أرقام سحرية (Hardcoded `100000` و `16` و `50`) في كل ملف، حطيناها في `appsettings.json` وبنحقنها عبر `IOptions<CryptoOptions>` عشان لو حبينا نغير عدد الـ iterations مستقبلاً يتغير من ملف الإعدادات فقط. |
| **`GlobalExceptionHandler` (`IExceptionHandler`)** | `[CODE]` عشان الـ Services والـ Controller ما يمتلوش `try/catch` مكررة. الخدمة ترمي استثناء معبر (`WrongPasswordException` أو `CorruptedFileException`)، والـ Handler في مكان واحد يحوله لـ HTTP status code + `ProblemDetails` JSON موحد. |
| **مفيش `Repository` ولا Database** | `[CODE]` لأن المشروع أداة تشفير فورية (**Stateless utility**): الملف بيترفع، يتشفر/يتفك في الذاكرة، ويرجع فوراً للمستخدم. مفيش مستخدمين ولا ملفات بتتخزن على السيرفر، فإضافة Database/Repository كانت هتكون تعقيد بدون داعي (YAGNI). |
| **ليه `AesService` و `DesService` فيهم شوية كود متكرر؟** | `[CODE]` ممكن كان يتعمل base class مشترك، لكن اتفضل إن كل Service تفضل واضحة ومستقلة وسهلة القراءة من غير تعقيد inheritance لملفين بس (`~100` سطر لكل ملف). *(نقطة حلوة لو الممتحن سألك عن code duplication: تعترف بيها وتقول إن استخراج helper مشترك للـ framing/HMAC هو تحسين كويس لاحقاً).* |

---

## 5. Self-Check Questions (اختبر نفسك)

1. إزاي ASP.NET Core بيخلي `CryptoServiceResolver` يلاقي `AesService` و `DesService` مع بعض؟
2. ليه ظبطنا الحد الأقصى `50 MB` في 3 أماكن (`Kestrel`, `FormOptions`, `CryptoController`) ومش في مكان واحد بس؟
3. إيه الفرق في HTTP status code اللي بيرجعه `GlobalExceptionHandler` بين `WrongPasswordException` و `CorruptedFileException`؟
4. إيه وظيفة الـ `warmupData = [1, 2, 3, 4]` في `BenchmarkService.BenchmarkAlgorithm`؟
5. لو حبينا نزود `Pbkdf2Iterations` من `100,000` لـ `600,000`، بنعدل في أي ملف؟ وهل ده يأثر على الملفات المشفرة قديماً؟

---

## Answers (الإجابات)

1. `[CODE]` في `Program.cs` سجلنا الاتنين تحت نفس الـ Interface: `AddScoped<ICryptoService, AesService>()` و `AddScoped<ICryptoService, DesService>()`. فلما `CryptoServiceResolver` يطلب `IEnumerable<ICryptoService>` في الـ constructor، الـ DI بيبعتله الاتنين.
2. `[CODE]` لأن `Kestrel` (`MaxRequestBodySize`) و `FormOptions` (`MultipartBodyLengthLimit`) بيمنعوا السيرفر يستقبل Payload أكبر من 50 MB في مستوى الشبكة والـ Multipart parser قبل ما يدخل للـ Controller أصلاً (حماية من استهلاك الذاكرة)، بينما `CryptoController.ValidateFile` بيفحص ويرجع رسالة خطأ لطيفة بصيغة `ProblemDetails`.
3. `[CODE]` في `GlobalExceptionHandler.cs`: `WrongPasswordException` ← `400 Bad Request`، و `CorruptedFileException` ← `422 Unprocessable Entity`، وأي خطأ تاني ← `500 Internal Server Error`.
4. `[CODE]` علشان يدفي الـ **JIT compiler** ويكيش الكود والـ crypto providers في أول تشغيل قبل ما نبدأ نحسب الزمن الحقيقي بـ `Stopwatch.GetTimestamp()`، لأن أول استدعاء في .NET دايماً أبطأ بسبب الـ JIT initialization.
5. `[CODE]` بنعدل في `backend/appsettings.json` تحت `"Crypto": { "Pbkdf2Iterations": 600000 }`. **ومهم جداً:** أي ملفات مشفرة قديماً بـ 100,000 iteration **مش هتتفك** بعد التغيير ده إلا لو رجعت العدد لـ 100,000 أو خزّنت عدد الـ iterations جوه هيدر الملف (ودي نقطة ضعف هنتكلم عنها في `07_security_and_limits.md`!).
