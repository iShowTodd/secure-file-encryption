# MINDMAP — الخريطة الذهنية الكاملة للمشروع

## Top 10 Must-Know Points

1. `[CODE]` المشروع متكامل من 3 طبقات: **React UI** (متصفح) ← **ASP.NET Core API** (سيرفر) ← **.NET `System.Security.Cryptography`** (مكتبة التشفير).
2. `[CODE]` كل التبويبات الـ 4 (`Encrypt`, `Decrypt`, `Compare`, `Verify`) بتعدي على `cryptoApi.js` وتنادي `CryptoController`.
3. `[CODE]` `CryptoController` بيسلم المهمة لـ `CryptoServiceResolver` أو `BenchmarkService` أو `HashService`.
4. `[CODE]` `AesService` و `DesService` الاتنين بيعتمدوا على `KeyDerivationService` و `CryptoOptions`.
5. `[CODE]` + `[LIBRARY]` الفعلي للتشفير (rounds, S-boxes, CBC, PKCS7, PBKDF2, HMACSHA256) بيحصل جوه `.NET`.
6. `[THEORY]` على الورق: `DES` = 64-bit block, 56-bit effective key, 16 Feistel rounds; `AES-256` = 128-bit block, 256-bit key, 14 SPN rounds.
7. `[CODE]` فورمات `.enc`: `[1B Algo][16B Salt][IV][Ciphertext][32B HMAC]`.
8. `[CODE]` Docker بيشغل `nginx:1-alpine` على `3000` و `dotnet/aspnet:10.0` على `8080`.
9. `[CODE]` أرقام التشغيل الفعلية: 5 بايت ← `81 B` (AES) / `65 B` (DES)، و 1 MB ← `1,048,657 B` / `1,048,641 B`.
10. `[THEORY]` الأمان: Encrypt-then-MAC + FixedTimeEquals ممتازين، والتحسينات هي Streaming + AES-GCM + HTTPS + 600k/Argon2id + إغلاق Swagger.

---

## 1. Mermaid Mindmap

```mermaid
mindmap
  root(("Secure File Encryption System"))
    Goal and requirements
      Encrypt and Decrypt files
      Compare AES vs DES
      Verify integrity via SHA-256
      Stateless no DB max 50 MB
    Crypto concepts
      Symmetric vs Asymmetric
      Block vs Stream Cipher
      Confusion and Diffusion
      CBC vs ECB and Random IV
      PKCS7 Padding
      PBKDF2 100k SHA-256 and 16B Salt
      HMAC-SHA256 Encrypt-then-MAC
      FixedTimeEquals constant-time
    AES paper
      128-bit block 4x4 State
      AES-256 32B key 14 rounds
      SubBytes ShiftRows MixColumns AddRoundKey
      Final round skips MixColumns
      AES-NI hardware speed
    DES paper
      64-bit block 8B
      64-bit nominal 56-bit effective 8 parity
      16 Feistel rounds E-box 8 S-boxes P-box
      Vulnerable to 2^56 brute force
      3DES EDE slower still 64-bit block
    Backend files and roles
      Program.cs DI Kestrel Swagger DevCors
      CryptoOptions appsettings.json
      CryptoController thin 4 endpoints
      CryptoServiceResolver IEnumerable ICryptoService
      AesService and DesService
      KeyDerivationService HashService BenchmarkService
      GlobalExceptionHandler 400 and 422 ProblemDetails
    Flows
      File layout 1B Algo 16B Salt IV Ciphertext 32B HMAC
      Encrypt Salt PBKDF2 IV EncryptCbc HMAC
      Decrypt checks length header HMAC then DecryptCbc
      Compare warmup 4B then time AES and DES
      Verify SHA-256 Original vs Decrypted
    Frontend
      React 19 Vite Tailwind v4
      App.jsx 4 tabs Encrypt Decrypt Compare Verify
      cryptoApi.js FormData fetch error parsing
      Frontend filename build due to CORS
      downloadBlob ObjectURL revoke
    Docker
      backend Dockerfile sdk 10 to aspnet 10 port 8080
      frontend Dockerfile node 26 ARG VITE_API_URL to nginx 80
      docker-compose.yml 3000 to 80 and 8080 to 8080
      run.sh start stop status logs
    Security and limits
      Strengths EtM FixedTimeEquals KeySeparation
      Limits 50MB in-RAM DES 100k PBKDF2
      Risks Dev in Docker open CORS HTTP no Auth
      Improvements Streaming AES-GCM Argon2id HTTPS RateLimit
    Results and tests
      5B input 81B AES 65B DES
      16B and 21B inputs 97B AES 81B DES
      1MB input 1048657B AES 1048641B DES
      Compare 1MB 106ms AES vs 121ms DES
      WrongPass and Tamper 400 NonEnc 422
    Exam Q and A
      No custom S-boxes or rounds
      56-bit vs 64-bit DES trap
      HMAC cannot separate wrong pass vs tamper
      Nmap open closed filtered sS sT sV O
```

---

## 2. Mermaid System Architecture Flowchart (المعمارية الكاملة + Docker + .NET)

*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart LR
    U["[THEORY] User Browser (Host)"] -->|"GET :3000"| NX["[CODE] Frontend Container (nginx:1-alpine :80 -> 3000)"]
    NX -.->|"serves built React SPA"| U
    U -->|"POST :8080 multipart/form-data (cryptoApi.js)"| K["[CODE] Backend Container (aspnet:10.0 :8080) + Kestrel 50MB + DevCors"]
    K --> C["[CODE] CryptoController (/api/crypto/*)"]
    C -->|"Exceptions"| E["[CODE] GlobalExceptionHandler (400 / 422 / 500 ProblemDetails)"]
    C -->|"encrypt / decrypt"| RES["[CODE] CryptoServiceResolver"]
    C -->|"compare"| BM["[CODE] BenchmarkService (warmup + Stopwatch)"]
    C -->|"verify"| HS["[CODE] HashService"]
    BM --> RES
    BM --> HS
    RES -->|"Algo=1"| AES["[CODE] AesService (Key=32B, IV=16B)"]
    RES -->|"Algo=2"| DES["[CODE] DesService (Key=8B, IV=8B)"]
    AES --> KDF["[CODE] KeyDerivationService (PBKDF2 100k)"]
    DES --> KDF
    KDF -->|"Rfc2898DeriveBytes.Pbkdf2"| DOTNET["[LIBRARY] .NET System.Security.Cryptography"]
    AES -->|"Aes.Create / EncryptCbc / HMACSHA256 / FixedTimeEquals"| DOTNET
    DES -->|"DES.Create / EncryptCbc / HMACSHA256 / FixedTimeEquals"| DOTNET
    HS -->|"SHA256.HashData"| DOTNET
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef theory fill:#dcfce7,stroke:#15803d,color:#14532d,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class NX,K,C,E,RES,BM,HS,AES,DES,KDF code;
    class U theory;
    class DOTNET library;
```

### النسخة النصية للمعمارية الكاملة (ASCII System Architecture):
```text
+--------------------+     GET :3000     +--------------------------------------+
| [THEORY] Browser   | ----------------> | [CODE] frontend container            |
| (runs React SPA)   | <---------------- | nginx:1-alpine (Port 80 -> 3000)     |
+--------------------+   static JS/CSS   +--------------------------------------+
         |
         | POST http://localhost:8080/api/crypto/{encrypt,decrypt,compare,verify}
         v
+-------------------------------------------------------------------------------+
| [CODE] backend container: dotnet/aspnet:10.0 (Port 8080 -> 8080, Env=Dev)     |
|  Kestrel (50MB limit) + DevCors + GlobalExceptionHandler (400/422/500)        |
|    '--> CryptoController                                                      |
|           |-- encrypt/decrypt --> CryptoServiceResolver                       |
|           |                         |-- 1: AesService (32B key, 16B IV) --+   |
|           |                         '-- 2: DesService ( 8B key,  8B IV) --+   |
|           |-- compare ----------> BenchmarkService (warm-up + Stopwatch)  |   |
|           '-- verify -----------> HashService                             |   |
|                                       |                                   |   |
|                                       v                                   v   |
|                              KeyDerivationService (PBKDF2 100k, 16B Salt)     |
+---------------------------------------|---------------------------------------+
                                        | calls
                                        v
+-------------------------------------------------------------------------------+
| [LIBRARY] .NET System.Security.Cryptography (OpenSSL / CNG / AES-NI)          |
|  Aes.Create, DES.Create, EncryptCbc/DecryptCbc(PKCS7),                        |
|  Rfc2898DeriveBytes.Pbkdf2, RandomNumberGenerator, HMACSHA256,                |
|  CryptographicOperations.FixedTimeEquals, SHA256.HashData                     |
+-------------------------------------------------------------------------------+
```

---

## 3. نفس الخريطة الذهنية كشجرة نصية (Plain-Text Indented Tree)

```text
Secure File Encryption System
├── Goal and requirements
│   ├── Encrypt & Decrypt files via password
│   ├── Compare AES vs DES (speed, size, key strength, integrity)
│   ├── Verify file integrity using SHA-256
│   └── Stateless architecture (no DB, max 50 MB)
├── Crypto concepts
│   ├── Symmetric (AES/DES) vs Asymmetric (RSA)
│   ├── Block cipher (padding + mode) vs Stream cipher
│   ├── Confusion (S-boxes) & Diffusion (Permutation / ShiftRows + MixColumns)
│   ├── CBC mode + Random IV (vs ECB pattern leakage)
│   ├── PKCS7 Padding (full extra block on exact multiples)
│   ├── PBKDF2-SHA256 (100,000 iterations) + 16-byte random Salt
│   ├── HMAC-SHA256 + Encrypt-then-MAC (check before decrypt)
│   └── Constant-time comparison (CryptographicOperations.FixedTimeEquals)
├── AES (paper)
│   ├── 128-bit (16-byte) block = 4x4 State matrix
│   ├── Key sizes & rounds: 128 (10), 192 (12), 256 (14 rounds - used here)
│   ├── Round steps: SubBytes -> ShiftRows -> MixColumns -> AddRoundKey
│   ├── Final round omits MixColumns
│   └── Secure against brute force (2^256) + AES-NI acceleration
├── DES (paper)
│   ├── 64-bit (8-byte) block
│   ├── 64-bit nominal key = 56 effective bits + 8 parity bits
│   ├── 16 Feistel rounds: Expansion -> XOR subkey -> 8 S-boxes -> P-box
│   ├── Broken by brute force (2^56) & small block size (Sweet32)
│   └── 3DES (EDE): slower, still 64-bit block, deprecated
├── Backend (files and roles)
│   ├── Program.cs: DI (Scoped), Kestrel/FormOptions 50MB, Swagger, DevCors
│   ├── Options/CryptoOptions.cs + appsettings.json (100000, 16, 50)
│   ├── Controllers/CryptoController.cs (encrypt, decrypt, compare, verify)
│   ├── Services/CryptoServiceResolver.cs (selects AES/DES from enum or byte[0])
│   ├── Services/AesService.cs & DesService.cs (orchestrate layout, CBC, HMAC)
│   ├── Services/KeyDerivationService.cs, HashService.cs, BenchmarkService.cs
│   └── Middleware/GlobalExceptionHandler.cs (WrongPassword=400, Corrupted=422)
├── Flows
│   ├── Layout: [1B AlgoID][16B Salt][IV 16B/8B][Ciphertext][32B HMAC]
│   ├── Encrypt: Validate -> Salt -> PBKDF2 -> IV -> EncryptCbc -> Body -> HMAC
│   ├── Decrypt: Validate -> byte[0] -> minLength -> algo match -> PBKDF2 -> HMAC -> DecryptCbc
│   ├── Compare: Warmup [1,2,3,4] -> timed Encrypt/Decrypt AES & DES -> SHA-256 check
│   └── Verify: SHA-256(Original) == SHA-256(Decrypted)
├── Frontend (React 19 + Vite 8 + Tailwind v4)
│   ├── App.jsx & TabBar.jsx (Encrypt, Decrypt, Compare, Verify)
│   ├── api/cryptoApi.js (FormData, fetch, validateFile 50MB, ProblemDetails parser)
│   ├── Client-side download filename build (due to CORS hiding Content-Disposition)
│   └── utils/downloadFile.js (Blob -> ObjectURL -> <a download> -> revokeObjectURL)
├── Docker
│   ├── backend/Dockerfile: dotnet/sdk:10.0 -> dotnet/aspnet:10.0 (ASPNETCORE_URLS=http://+:8080)
│   ├── frontend/Dockerfile: node:26-alpine (ARG VITE_API_URL) -> nginx:1-alpine (port 80)
│   ├── docker-compose.yml: frontend 3000:80, backend 8080:8080 (Development env)
│   └── run.sh: build & start containers + poll HTTP 200
├── Security and limits
│   ├── Strengths: EtM, FixedTimeEquals, key separation, fresh Salt & IV, no custom crypto
│   ├── Limits: whole file in RAM (byte[], 50MB cap), DES included, 100k PBKDF2 not in header
│   ├── Risks: Development env in Docker, AllowAnyOrigin CORS, HTTP demo, no Auth/RateLimit (8x PBKDF2 on /compare)
│   └── Improvements: CryptoStream, AES-GCM, Argon2id/600k, HTTPS, Rate Limiting, ZeroMemory
├── Results and tests (Real Runs)
│   ├── 5 bytes ("hello") -> 81 B (AES), 65 B (DES)
│   ├── 16 bytes -> 97 B (AES), 81 B (DES) [extra full padding block]
│   ├── 21 bytes -> 97 B (AES), 81 B (DES)
│   ├── 1 MB (1,048,576 B) -> 1,048,657 B (AES), 1,048,641 B (DES)
│   └── Compare 1 MB: AES 105.97ms/109.95ms vs DES 121.40ms/124.39ms
└── Exam Q&A (+ Nmap primer)
    ├── Honest scope: System.Security.Cryptography does rounds/S-boxes
    ├── Traps: 56 vs 64 bits, HMAC ambiguity, Compare PBKDF2 baseline, PKCS7 full block
    └── Nmap (outside code): open/closed/filtered, -sS/-sT/-sU/-sV/-O, ports 3000 & 8080
```

---

## Self-Check Questions (اختبر نفسك من الخريطة)

1. إيه الخدمات التلاتة اللي بيتعامل معاهم `CryptoController` مباشرة حسب الـ Flowchart؟
2. إيه هي مكتبات `.NET` الفعلية اللي بتستخدمها الخدمات بتاعتنا؟
3. ليه في الشجرة مكتوب `8x PBKDF2 on /compare`؟
4. إيه المرحلتين بتوع كل Dockerfile في المشروع؟
5. سمّي الـ 4 أجزاء اللي بترجع في `CompareResult` لكل خوارزمية.

## Answers (الإجابات)
1. `[CODE]` `CryptoServiceResolver`, `IBenchmarkService` (`BenchmarkService`), و `IHashService` (`HashService`).
2. `[LIBRARY]` `Aes.Create()` / `DES.Create()` (`EncryptCbc`, `DecryptCbc`), `Rfc2898DeriveBytes.Pbkdf2`, `RandomNumberGenerator.GetBytes`, `HMACSHA256.HashData`, `CryptographicOperations.FixedTimeEquals`, `SHA256.HashData`.
3. `[CODE]` لأن `BenchmarkService.Compare` بتعمل warm-up (`Encrypt` + `Decrypt`) ثم timed (`Encrypt` + `Decrypt`) لـ `AES`، ونفس الأربع خطوات لـ `DES` — وكل `Encrypt` أو `Decrypt` بينادي `PBKDF2` مرة!
4. `[CODE]` Backend: `dotnet/sdk:10.0` (build) ← `dotnet/aspnet:10.0` (runtime). Frontend: `node:26-alpine` (build) ← `nginx:1-alpine` (static serve).
5. `[CODE]` من `AlgorithmResult` في `CompareResult.cs`: `Algorithm`, `EncryptTimeMs`, `DecryptTimeMs`, `EncryptedSizeBytes`, `KeySizeBits`, `IntegrityOk`.
