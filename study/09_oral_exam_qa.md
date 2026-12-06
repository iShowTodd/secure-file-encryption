# 09 — بنك أسئلة الامتحان الشفوي (55+ سؤال وجواب بصوت الطالب)

## Top 10 Must-Know Points

1. في الشفوي، جاوب دايماً بجملة مركزة ومباشرة الأول، وبعدين ادعمها باسم الملف أو الميثود في الكود.
2. لما تتسأل "هل كتبت الخوارزمية بإيدك؟"، قول بصراحة: لأ، استعملنا `Aes.Create()` و `DES.Create()` من `.NET` (`System.Security.Cryptography`)، ودورنا كان تصميم المنظومة الأمنية حولهم (`PBKDF2`, `CBC`, `Encrypt-then-MAC`, `FixedTimeEquals`, API, UI, Docker).
3. لما تتسأل "إيه مساهمتك في المشروع؟"، التزم باللي موجود فعلاً في الكود وتاريخ المشروع: تصميم معمارية الـ ASP.NET Core (6 مراحل في `backend/`) والـ React UI (`frontend/`)، ودمجهم بـ Docker (`docker-compose.yml` + `run.sh`).
4. فرق جوهري بيوقع ناس كتير: `DES` مفتاحه `8 bytes` (`64 bits`) بس الفعلي `56 bits` لأن كل بايت فيه `1 parity bit`.
5. الـ `HMAC` مش بيقدر يفرق بين "باسورد غلط" و"ملف متلاعب فيه"؛ في الحالتين `computedHmac != storedHmac` فبيرجع `400` (`"Wrong password or the file was modified"`).
6. في `Compare`، زمن التشفير الصغير (~100 ms) في الملفات الصغيرة متشابه بين AES و DES لأن الـ `PBKDF2` (`100,000` iteration) واخد أغلب الوقت؛ الفرق بيبان على الملفات الأكبر (زي 1 MB).
7. حجم الملف المشفر لملف من مضاعفات البلوك (زي `16 bytes`) بياخد **بلوك padding كامل زيادة** في PKCS7 (`32 bytes` ciphertext في AES، `24 bytes` في DES).
8. فحص الـ HMAC لازم يحصل **قبل** `DecryptCbc` لمنع ثغرة **Padding Oracle Attack**، ولازم يتقارن بـ `FixedTimeEquals` لمنع **Timing Attack**.
9. الـ Frontend بيبني اسم الملف المحمّل بنفسه عشان قيود **CORS** على قراءة `Content-Disposition`.
10. أسئلة **Nmap** جاية من المنهج مش من الكود، واربطها بذكاء بالبورتين المفتوحين في Docker (`3000` و `8080`) وبأهمية قفل `Swagger` واستخدام HTTPS في الإنتاج.

---

## المجموعة 1: الخوارزميات (DES vs AES)

**س1: إيه الفرق الأساسي بين AES و DES في المشروع؟**
> `[CODE]` + `[THEORY]` في مشروعنا، `AesService` بيشتغل بـ **AES-256** (بلوك `128 bits = 16 bytes`، مفتاح `256 bits = 32 bytes`، `14` round)، أما `DesService` فبيشتغل بـ **DES** (بلوك `64 bits = 8 bytes`، مفتاح اسمي `64 bits` بس فعلي `56 bits`، `16` Feistel rounds). AES آمن جداً ومستعمل عالمياً ومعه تسريع هاردوير **AES-NI**، أما DES مكسور عملياً ومحطوط للمقارنة التعليمية فقط.

**س2: ليه AES أقوى بكتير من DES؟**
> `[THEORY]` لسببين أساسيين: أولاً مساحة المفتاح (**Keyspace**)، DES فيه $2^{56}$ احتمال وده بيتكسر بـ brute force في ساعات بأجهزة متخصصة، بينما AES-256 فيه $2^{256}$ احتمال وده مستحيل كسره تقليدياً. ثانياً حجم البلوك في AES (`128-bit`) ضعف DES (`64-bit`)، فبيحمي من هجمات تصادم البلوكات زي Sweet32.

**س3: اشرحلي خطوات الجولة الواحدة في AES على الورق.**
> `[THEORY]` بعد `AddRoundKey` المبدئية، كل جولة رئيسية بتعمل 4 خطوات على مصفوفة الـ `4×4` بايت (**State**): **SubBytes** (S-box للـ Confusion)، **ShiftRows** (تدوير الصفوف للـ Diffusion)، **MixColumns** (ضرب الأعمدة في $GF(2^8)$ للـ Diffusion)، و **AddRoundKey** (`XOR` مع مفتاح الجولة). والجولة الأخيرة (رقم 14 في AES-256) بتشيل **MixColumns**.

**س4: اشرحلي فكرة Feistel Network في DES وإيه ميزتها.**
> `[THEORY]` في Feistel، البلوك (`64 bits`) بيتقسم نصين $L$ و $R$ (`32 + 32`). في كل جولة من الـ 16: $L_i = R_{i-1}$ و $R_i = L_{i-1} \oplus F(R_{i-1}, K_i)$. ميزتها إن دالة $F$ مش محتاجة تكون قابلة للعكس (عشان فيها S-boxes و Expansion)، وفك التشفير بيستخدم نفس خطوات التشفير بالظبط بس بترتيب مفاتيح الجولات بالعكس ($K_{16} \dots K_1$).

**س5: إيه اللي بيحصل جوه دالة $F$ في DES؟**
> `[THEORY]` بتاخد $R_{i-1}$ (`32 bits`): تعملها **Expansion** لـ `48 bits`، بعدين `XOR` مع مفتاح الجولة $K_i$ (`48 bits`)، بعدين تدخلها على **8 S-boxes** (كل واحد يحول 6 bits لـ 4 bits → `32 bits`، ودي خطوة الـ **Confusion**)، وأخيراً **P-box** لإعادة ترتيب الـ `32 bits` (**Diffusion**).

**س6: يعني إيه 3DES وليه ما استعملناهاش بدل DES أو AES؟**
> `[THEORY]` **3DES** بتطبق DES تلات مرات (`Encrypt-Decrypt-Encrypt`) عشان ترفع القوة لـ `112` أو `168` bit. ما استعملناهاش لأنها أبطأ 3 مرات ولسه بلوكها `64 bits` واتوقفت رسمياً، ومشروعنا هدفه مقارنة الـ legacy المكسور (`DES`) بالمعيار الحديث (`AES-256`).

**س7: إيه هما Confusion و Diffusion وبيحصلوا فين في AES و DES؟**
> `[THEORY]` **Confusion** هو تعقيد العلاقة بين المفتاح والـ ciphertext عشان المهاجم ما يستنتجش المفتاح (بيحصل بالـ **S-boxes** في DES و **SubBytes** في AES). **Diffusion** هو نشر تأثير تغيير bit واحد على النص المشفر كله (بيحصل بالـ **P-box** و Feistel swap في DES، وبـ **ShiftRows + MixColumns** في AES).

---

## المجموعة 2: مفاهيم التشفير في المشروع (Crypto Concepts)

**س8: ليه استخدمتم Encryption Symmetric ومش Asymmetric زي RSA؟**
> `[THEORY]` لأننا بنشفر ملفات ممكن توصل لـ `50 MB`. خوارزميات الـ Symmetric (AES/DES) سريعة جداً وبتقدر تشفر أي حجم من البيانات، عكس RSA اللي أبطأ بآلاف المرات ومقيد بحجم أقل من حجم المفتاح نفسه.

**س9: ليه استخدمتم CBC mode ومش ECB؟**
> `[THEORY]` + `[CODE]` في **ECB** كل بلوك بيتشفر لوحده، فلو بلوكين في الملف زي بعض هيطلعوا نفس الـ ciphertext ويسيبوا أنماط واضحة (زي صورة البطريق الشهيرة). في **CBC** (`EncryptCbc` في `AesService.cs` و `DesService.cs`) كل بلوك بيتعمله `XOR` مع البلوك المشفر اللي قبله، وأول بلوك بيتعمله `XOR` مع **IV عشوائي**، فبتختفي أي أنماط متكررة.

**س10: إيه الفرق بين Salt و IV عندكم في الكود؟**
> `[CODE]` الاتنين قيم عشوائية غير سرية بتتولد بـ `RandomNumberGenerator.GetBytes` في `AesService.Encrypt` و `DesService.Encrypt`. الـ **Salt** (`16 bytes` دايماً) بيدخل في **PBKDF2** عشان نفس الباسورد يطلع مفاتيح مختلفة لكل ملف؛ أما الـ **IV** (`16 bytes` في AES، `8 bytes` في DES) بيدخل في **CBC mode** عشان نفس البلوك الأول ما يطلعش نفس الـ ciphertext.

**س11: ليه بنستخدم PBKDF2 ومش بناخد هاش الباسورد (SHA-256 مرة واحدة) كمفتاح؟**
> `[THEORY]` + `[CODE]` الـ SHA-256 العادي سريع جداً (المهاجم يجرب مليارات الباسوردات في الثانية بالـ GPU). **PBKDF2** في `KeyDerivationService.DeriveKeys` بيعمل `100,000` iteration بـ SHA-256 مع Salt عشان يبطّأ كل محاولة brute force 100 ألف مرة، وكمان يولد لنا الطول المطلوب (`encryptionKeySize + 32` بايت).

**س12: ليه `DeriveKeys` بتشتق مفتاحين (`EncryptionKey` و `HmacKey`) بدل مفتاح واحد؟**
> `[CODE]` + `[THEORY]` مبدأ **Key Separation**: استخدام نفس المفتاح للتشفير وللمصادقة (HMAC) غلط أمنياً وممكن يفتح ثغرات رياضية. فبنشتق `64` بايت لـ AES (`32` تشفير + `32` HMAC) و `40` بايت لـ DES (`8` تشفير + `32` HMAC).

**س13: إيه هو PKCS7 Padding وليه بنحتاجه؟**
> `[THEORY]` + `[CODE]` لأن Block cipher زي AES/DES لازم يدخله مضاعفات حجم البلوك (`16` أو `8` بايت). في `PaddingMode.PKCS7`، لو ناقص `N` بايت بنضيف `N` بايت قيمتهم `N` (ولو الملف أصلاً من مضاعفات البلوك بنضيف بلوك كامل قيمته `16` أو `8`).

**س14: إيه الفرق بين SHA-256 في `Verify` و HMAC-SHA256 في `Encrypt/Decrypt`؟**
> `[CODE]` + `[THEORY]` الـ `SHA-256` في `HashService.ComputeSha256` دالة hash بدون مفتاح، هدفها مقارنة الملف الأصلي بالمفكوك في `VerifyTab`. أما `HMACSHA256.HashData` في `AesService`/`DesService` فبيعتمد على `hmacKey` السري، فمش بس بيكشف العطل، ده بيمنع أي مهاجم يعدل الملف ويحسبله بصمة جديدة لأنه معندوش `hmacKey`.

**س15: ليه بنقارن الـ HMAC بـ `CryptographicOperations.FixedTimeEquals` ومش `==` أو `SequenceEqual`؟**
> `[CODE]` + `[THEORY]` لأن `SequenceEqual` بتوقف عند أول بايت مختلف، وده بيسرّب معلومات بالزمن (**Timing Attack**). `FixedTimeEquals` بتاخد نفس الوقت بالظبط أياً كان مكان الاختلاف.

---

## المجموعة 3: الكود وقرارات التصميم والمساهمة الشخصية

**س16: هل إنت كتبت كود الـ AES والـ DES rounds والـ S-boxes بنفسك؟**
> `[CODE]` + `[LIBRARY]` لأ يا دكتور، في المشروع استخدمنا مكتبة `.NET` الرسمية `System.Security.Cryptography` (`Aes.Create()`, `DES.Create()`, `EncryptCbc`, `DecryptCbc`) جوه `AesService` و `DesService`. وده تطبيق لمبدأ **"Don't roll your own crypto"** عشان نتفادى ثغرات الـ side-channel ونستفيد من تسريع المعالج **AES-NI**. شغلنا كان بناء النظام الكامل حولها: اشتقاق المفاتيح، فورمات الملف، الـ HMAC، الـ API، والمقارنة والواجهة.

**س17: إيه بالظبط مساهمتك / الشغل اللي اتعمل في المشروع ده؟ (سؤال "What was your own contribution?")**
> `[CODE]` (إجابة صادقة 100% مبنية على المشروع الفعلي وتاريخه في `git log` و `CONTEXT.md`):
> - صممنا وبنينا **Backend ASP.NET Core Web API (.NET 10)** على مراحل: إعداد الخيارات (`CryptoOptions`) والاستثناءات (`GlobalExceptionHandler`)، خدمات التجزئة واشتقاق المفاتيح (`HashService`, `KeyDerivationService`)، خدمات التشفير وفورمات الملف المشفر (`AesService`, `DesService`, `CryptoServiceResolver`)، خدمة القياس والمقارنة مع warm-up (`BenchmarkService`)، والـ 4 endpoints في `CryptoController`.
> - صممنا وبنينا **Frontend React (Vite + Tailwind CSS v4)** بأربع تبويبات (`EncryptTab`, `DecryptTab`, `CompareTab`, `VerifyTab`) مع فحص الحجم وطبقة `cryptoApi.js`.
> - دمجنا النظام بـ **Docker** (`backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, `run.sh`) عشان يشتغل بأمر واحد على أي جهاز.

**س18: ليه عملت فولدر `Interfaces/` طالما كل interface ليها كلاس واحد تقريباً (غير `ICryptoService`)؟**
> `[CODE]` عشان نفصل العقد (Contract) عن التنفيذ (**Dependency Inversion**)، فـ `CryptoController` و `BenchmarkService` مش معتمدين على الكلاسات الملموسة، وده بيسهل عمل Mock/Unit Testing وتبديل أي خدمة في `Program.cs`.

**س19: اشرحلي فكرة `CryptoServiceResolver` وليه ما عملتش `switch` في الـ Controller؟**
> `[CODE]` الـ `CryptoServiceResolver` بياخد `IEnumerable<ICryptoService>` من الـ DI container (اللي فيه `AesService` و `DesService`). كده `CryptoController` بيبقى Thin ومفيهوش `if/switch` على الخوارزميات، ولو ضفنا خوارزمية جديدة بنضيف كلاس `ICryptoService` جديد ونسجله في `Program.cs` بدون لمس الكنترولر.

**س20: ليه مفيش Database ولا فولدر `Repositories/` في المشروع؟**
> `[CODE]` لأن التطبيق **Stateless**: المستخدم بيرفع الملف، يتشفر أو يتفك في الذاكرة ويرجعله فوراً بدون تخزين ملفات أو حسابات مستخدمين على السيرفر. إضافة DB كانت هتكون تعقيد غير مبرر وهتزود مخاطر تخزين بيانات حساسة على السيرفر.

**س21: ليه استخدمت `IOptions<CryptoOptions>` بدل كتابة `100000` و `50` جوه الكود؟**
> `[CODE]` علشان القيم (`Pbkdf2Iterations`, `SaltSize`, `MaxFileSizeMb`) تتقري من `appsettings.json` في مكان مركزي وممكن تتعدل بدون إعادة كتابة الكود (ولو إن تغيير `Pbkdf2Iterations` له أثر على الملفات القديمة زي ما هنوضح).

**س22: إزاي `GlobalExceptionHandler` بيشتغل وليه ما حطيناش `try/catch` في الـ Controller؟**
> `[CODE]` `GlobalExceptionHandler` بيطبق `IExceptionHandler` ومتسجل في `Program.cs`. أي `WrongPasswordException` بتطلع من أي مكان بتتحول تلقائياً لـ `400 Bad Request` (`ProblemDetails`)، وأي `CorruptedFileException` بتتحول لـ `422 Unprocessable Entity`، وأي خطأ غير متوقع لـ `500` برسالة عامة. ده بيخلي الكنترولر نظيف وموحد في شكل أخطائه.

**س23: ليه حد الـ `50 MB` متكرر في `Program.cs` و `CryptoController` و `cryptoApi.js`؟**
> `[CODE]` ده دفاع متعدد الطبقات (**Defense in Depth** + تجربة مستخدم): `cryptoApi.js` بيمنع رفع ملف أكبر من 50 MB من المتصفح فوراً قبل ضياع الوقت، `Kestrel` و `FormOptions` في `Program.cs` بيرفضوا الطلب في مستوى السيرفر قبل ما يتقرأ في الذاكرة، و `CryptoController.ValidateFile` يرجع رسالة `ProblemDetails` واضحة.

---

## المجموعة 4: مسارات العمليات وهيكل الملف (Flows & Layout)

**س24: اشرحلي هيكل الملف المشفر `.enc` بايت بايت.**
> `[CODE]` من الأول للآخر: بايت `0` = `Algorithm ID` (`1` AES أو `2` DES)، بايت `1..16` = `Salt` (16 بايت)، بعدها `IV` (`16` بايت لـ AES أو `8` بايت لـ DES)، بعدها `Ciphertext` (مضاعف حجم البلوك)، وآخر `32` بايت = `HMAC-SHA256`.

**س25: الـ HMAC بيتحسب على إيه بالظبط؟ وليه غطينا الهيدر كمان مش الـ ciphertext بس؟**
> `[CODE]` `HMACSHA256.HashData(hmacKey, body)` في `AesService.cs` بتغطي الـ `body` كله: `Algorithm ID + Salt + IV + Ciphertext`. لو ما غطيناش الـ `IV` مثلاً، مهاجم يقدر يعدل في الـ `IV` فيغيّر بايتات أول بلوك في الـ plaintext بعد فك التشفير (**IV malleability**) بدون ما يتكشف!

**س26: قول لي كل الخطوات اللي بتحصل في `Decrypt` بالترتيب.**
> `[CODE]`
> 1) `CryptoController`: فحص الملف والباسورد (`400`).
> 2) `CryptoServiceResolver`: فحص الملف مش فاضي وأول بايت `1` أو `2` (`422`).
> 3) `AesService`/`DesService`: فحص الحد الأدنى للطول (`81` AES / `65` DES -> `422`).
> 4) فحص مطابقة بايت الهيدر للخوارزمية (`422`).
> 5) قص `salt`, `iv`, `ciphertext`, `storedHmac` واشتقاق المفتاحين بـ `PBKDF2`.
> 6) حساب الـ HMAC ومقارنته بـ `FixedTimeEquals` (`400` لو فشل).
> 7) وأخيراً `DecryptCbc` (`422` لو رمى `CryptographicException`).

**س27: إيه اللي يحصل لو ادينا لـ `Decrypt` ملف `.txt` عادي مش مشفر؟**
> `[CODE]` في الغالب أول حرف في الملف مش `0x01` ولا `0x02` (مثلاً `'h'` = `0x68`)، فـ `CryptoServiceResolver.GetServiceFromEncryptedFile` هيرفضه فوراً بـ `CorruptedFileException` ويرجع **HTTP 422** (`"Unknown encryption algorithm in file header."`).

**س28: في `Compare`، إيه اللي بيحصل جوه `BenchmarkService` وإيه اللي داخل في الزمن المحسوب؟**
> `[CODE]` بيحسب `originalHash` مرة واحدة، وبعدين لكل خوارزمية (`AES` و `DES`) بيعمل **warm-up** على 4 بايت `[1, 2, 3, 4]` (تشفير وفك) لتسخين الـ JIT، وبعدين بيقيس بـ `Stopwatch.GetTimestamp()` زمن `service.Encrypt` وزمن `service.Decrypt`. الزمن المقاس شامل: توليد العشوائيات + **PBKDF2 (100,000 iterations)** + التشفير/فك التشفير + HMAC.

**س29: إيه فايدة `Verify` طالما الـ `Decrypt` أصلاً فيه `HMAC`؟**
> `[CODE]` + `[THEORY]` الـ HMAC بيضمنلك إن الملف المشفر ما اتعدلش من ساعة ما اتشفر؛ أما `Verify` فدي أداة بصرية للمستخدم (أو في الديمو) تقارن الملف **الأصلي** قبل التشفير بالملف **المفكوك** بعد التحميل بـ `SHA-256` عشان تتأكد إن دورة التشفير وفك التشفير رجّعت الملف الأصلي 100% من غير فقدان بايت واحد.

---

## المجموعة 5: الـ Frontend و CORS

**س30: إزاي React بيبعت الملف والبيانات للـ Backend؟**
> `[CODE]` عبر `FormData` و `fetch` في `frontend/src/api/cryptoApi.js` (دالة `postForm`). بنضيف حقول `file`, `password`, `algorithm` للـ `FormData` وبنسيب المتصفح يضبط `Content-Type: multipart/form-data` بالـ `boundary` تلقائياً.

**س31: إزاي React بينزل الملف المشفر أو المفكوك من الـ API؟**
> `[CODE]` الـ API بيرجع بايتات ثنائية (`application/octet-stream`). في `cryptoApi.js` بنستقبلها بـ `await response.blob()`، وننادي `downloadBlob(blob, fileName)` في `downloadFile.js` اللي بيعمل `URL.createObjectURL(blob)`، وينشئ `<a download>` مؤقت، ويدوس عليه، وبعدين يعمل `URL.revokeObjectURL(url)`.

**س32: ليه الـ Frontend هو اللي بيكوّن اسم الملف (`.enc` أو حذفها)؟**
> `[CODE]` لأن المتصفح شغال على Origin مختلف عن الـ Backend، وقيود **CORS** بتمنع JavaScript من قراءة header الـ `Content-Disposition` إلا لو اتعمله expose صراحة من السيرفر، فبنبنيه مباشرة في `cryptoApi.js`.

**س33: إيه هي سياسة الـ CORS في مشروعنا وإمتى بتشتغل؟**
> `[CODE]` في `backend/Program.cs` اسمها `"DevCors"` وفيها `AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()`، ومش بتشتغل غير جوه `if (app.Environment.IsDevelopment())`.

**س34: إيه اللي يحصل في React لو السيرفر كان مقفول وقت الضغط على Encrypt؟**
> `[CODE]` دالة `postForm` في `cryptoApi.js` بتمسك فشل `fetch` في `catch` وترمي `'Cannot reach the server. Is the backend running?'`، والـ Tab بيعرضها في `<Alert type="error" />` باللون الأحمر.

---

## المجموعة 6: الـ Docker

**س35: اشرحلي ليه استخدمنا Multi-stage build في `backend/Dockerfile` و `frontend/Dockerfile`؟**
> `[CODE]` عشان نخلي الـ production image صغيرة وآمنة: في الـ Backend بنبني بـ `dotnet/sdk:10.0` في مرحلة، وننسخ ناتج الـ publish بس لـ `dotnet/aspnet:10.0` (من غير الـ SDK). وفي الـ Frontend بنبني بـ `node:26-alpine`، وننسخ مجلد `/app/dist` بس لـ `nginx:1-alpine` (من غير Node ولا `node_modules`).

**س36: ليه `VITE_API_URL` بتتبعت كـ `ARG` في `frontend/Dockerfile` ومش `environment:` وقت التشغيل؟**
> `[CODE]` لأن Vite بيدمج `import.meta.env.VITE_API_URL` كقيمة ثابتة جوه ملفات الـ JS وقت `npm run build`. في مرحلة التشغيل اللي شغال هو `nginx` وده بيخدم ملفات static بس، ملوش دعوة بمتغيرات البيئة.

**س37: ليه `VITE_API_URL` في `docker-compose.yml` قيمتها `http://localhost:8080` ومش `http://backend:8080`؟**
> `[CODE]` لأن React بيتنفذ في **متصفح المستخدم على الجهاز الحقيقي (Host)** مش جوه حاوية Nginx، والمتصفح ما يعرفش اسم `backend` بتاع شبكة Docker الداخلية، إنما بيوصل للـ Backend عبر البورت المكشوف `localhost:8080`.

**س38: إيه وظيفة السطر `ENV ASPNETCORE_URLS=http://+:8080` في `backend/Dockerfile`؟**
> `[CODE]` عشان Kestrel يسمع على كل الـ network interfaces جوه الكونتينر (`+` يعني `0.0.0.0`) على بورت `8080`، فبالتالي port mapping بتاع Docker (`8080:8080`) يقدر يدخل الترافيك للكونتينر.

**س39: إيه اللي بيعمله سكربت `./run.sh start`؟**
> `[CODE]` بيتأكد إن Docker شغال (`docker info`)، يشغل `docker compose up -d --build` لبناء وتشغيل الحاويتين، ويفحص بـ `curl` لحد 60 ثانية إن `/swagger/index.html` على بورت `8080` والواجهة على بورت `3000` رجعوا HTTP `200`.

---

## المجموعة 7: الأمان والعيوب والتحسينات

**س40: إيه أكبر قيد تقني في معالجة الملفات عندكم؟**
> `[CODE]` إن `CryptoController.ReadFileBytesAsync` بيقرأ الملف كله في `MemoryStream` ثم `byte[]`، والـ Services بتحجز مصفوفات إضافية في الذاكرة؛ عشان كده حطينا حد `50 MB`. الحل لتطويره هو استخدام **Streaming** بـ `CryptoStream` و `IncrementalHash`.

**س41: هل رقم `100,000` iteration في PBKDF2 كافي حالياً؟**
> `[CODE]` + `[THEORY]` في `appsettings.json` حاطين `100,000`؛ ده مقبول لمشروع جامعي وعشان السرعة، لكن توصية OWASP الحالية لـ PBKDF2-SHA256 هي **`600,000` iterations** أو الانتقال لـ **Argon2id**. وكمان عيب تصميمي إن عدد الـ iterations مش متخزن في هيدر الملف فلو غيرناه الملفات القديمة مش هتتفك.

**س42: إيه المشكلة الأمنية في وضع `ASPNETCORE_ENVIRONMENT=Development` جوه `docker-compose.yml`؟**
> `[CODE]` إنه بيخلي `Swagger UI` شغال ومكشوف على `/swagger`، وبيشغل سياسة `DevCors` المفتوحة لأي Origin (`AllowAnyOrigin`). في الإنتاج لازم يكون `Production` مع تقييد CORS.

**س43: لو شغلت المشروع ده على شبكة الجامعة بالـ HTTP، هل تشفير الملفات كافي؟**
> `[THEORY]` + `[CODE]` لأ! لأن التشفير بيحصل في الـ **Backend**، فالمتصفح بيبعت الملف الأصلي والباسورد في `FormData` عبر الشبكة؛ على HTTP صريح أي Sniffer يقدر يسرق الباسورد والملف قبل التشفير. لازم **HTTPS (TLS)** في أي نشر فعلي.

**س44: ليه بنعتبر `/api/crypto/compare` نقطة ضعف محتملة للـ DoS؟**
> `[CODE]` لأن كل طلب `/compare` واحد بينفذ `PBKDF2` (`100,000` iteration) **8 مرات** (warm-up encrypt/decrypt + timed encrypt/decrypt لكل من AES و DES)، ومفيش Rate Limiting ولا Authentication في المشروع.

**س45: لو هتحول المشروع لـ Production، إيه أول 3 حاجات هتغيرهم؟**
> `[CODE]` + `[THEORY]` (1) إلغاء DES واستخدام **AES-GCM** (AEAD) مع Streaming (`CryptoStream`) بدل تحميل الملف في الرام؛ (2) تفعيل **HTTPS**، إيقاف `Development` و `AllowAnyOrigin`، وإضافة Rate Limiting؛ (3) الترقية لـ **Argon2id** أو `600k` PBKDF2 مع حفظ إعدادات الاشتقاق في هيدر الملف ومسح المفاتيح بـ `CryptographicOperations.ZeroMemory`.

---

## المجموعة 8: أسئلة Nmap (خارج المشروع — منهج Network Security)

**س46: لو شغلت Nmap على السيرفر، إيه الفرق بين بورت `open` و `closed` و `filtered`؟**
> `[THEORY]` **`open`** يعني في خدمة سامعة وردت بـ `SYN/ACK`؛ **`closed`** يعني الجهاز صاحي ورد بـ `RST` بس مفيش خدمة على البورت؛ **`filtered`** يعني Firewall منع الوصول ومفيش رد (Timeout) أو رد بـ ICMP unreachable.

**س47: إيه الفرق بين `-sS` (SYN Scan) و `-sT` (Connect Scan)؟**
> `[THEORY]` `-sS` (Half-open) بيبعت `SYN`، ولو رد `SYN/ACK` بيبعت `RST` فوراً ومش بيكمل الـ 3-way handshake (أسرع وأخف في اللوج بس محتاج `root`). `-sT` بيكمل الاتصال عبر نظام التشغيل ومش محتاج `root` بس أبطأ وبيبان في لوجات الخدمة.

**س48: إيه لازمة `-sV` و `-O` في Nmap؟**
> `[THEORY]` `-sV` بيعرف اسم وإصدار الخدمة (Banner Grabbing / Probes) عشان ندور على ثغراتها (**CVEs**)، و `-O` بيعرف نظام التشغيل بـ **TCP/IP Stack Fingerprinting** (من TTL, Window size, TCP options).

**س49: لو عملنا Nmap scan على مشروعنا وهو شغال Docker، إيه البورتات المفتوحة وإزاي نقلل المخاطر؟**
> `[CODE]` + `[THEORY]` هيظهر `3000` (Nginx) و `8080` (Kestrel API + Swagger). لتقليل الـ **Attack Surface**: نقفل Swagger في الإنتاج، نستخدم Reverse Proxy على HTTPS (`443`) فقط، ونخلي الـ Backend على شبكة داخلية مش مكشوف بره.

---

## المجموعة 9: المصائد والأسئلة الفخاخ (Tricky Traps!)

**س50 (فخ!): DES مفتاحه `8 bytes` يعني `64 bits` — ليه الكود عندكم كاتب `KeySizeBits = 56`؟**
> `[THEORY]` + `[CODE]` لأن كل بايت من الـ 8 بايت فيها `7 bits` فعلية للمفتاح و `1 bit` للـ **Parity** (كشف الأخطاء)؛ فـ $8 \times 7 = 56$ bit فعليين فقط. `BenchmarkService.cs` (line 25) بيمرر `56` عشان يعبر عن القوة الأمنية الحقيقية، مع إن مصفوفة المفتاح اللي بنمررها لـ `DES.Create()` طولها `8 bytes`.

**س51 (فخ!): ليه الـ HMAC مش بيقولي إذا كان الباسورد غلط ولا الملف اتعدل؟**
> `[CODE]` + `[THEORY]` لأن الكود بيحسب `hmacKey = PBKDF2(password, salt)` وبعدين يحسب `HMAC(hmacKey, body)`. لو الباسورد غلط ← `hmacKey` غلط ← `computedHmac` مختلف. ولو الملف اتعدل ← `body` أو `storedHmac` اتغير ← `computedHmac` برضه مختلف. في الحالتين النتيجة واحدة (`FixedTimeEquals == false`) ومستحيل التمييز، فالكود بيرجع `"Wrong password or the file was modified"` (`400`).

**س52 (فخ!): ليه في الـ `Compare` على ملف صغير، `AES` و `DES` طالعين تقريباً نفس الوقت (~100 ms)؟ ده مش معناه إن DES مش أبطأ؟**
> `[CODE]` ده لأننا بنقيس وقت الدالة كلها، وأغلب الـ `100 ms` رايح في `PBKDF2` (`100,000` iteration) اللي بتشتغل في الاتنين! لما بنجرب ملف أكبر زي `1 MB`، فرق الخوارزمية بيبان: من تشغيلنا الفعلي، الـ 1 MB أخد `105.97 ms` في AES مقابل `121.40 ms` في DES (يعني التشفير الصافي لـ AES أسرع بكتير بسبب `AES-NI`).

**س53 (فخ!): لو عندي ملف حجمه `16 bytes` بالظبط، هل PKCS7 بيضيف 0 بايت padding؟**
> `[THEORY]` لأ! لو ما ضافش حاجة، عند فك التشفير مش هيعرف آخر بايت في الملف أصلي ولا padding! عشان كده PKCS7 في حالة مضاعفات البلوك لازم يضيف **بلوك كامل زيادة** (`16` بايت قيمتهم `0x10` في AES، أو `8` بايت قيمتهم `0x08` في DES). فملف `16 bytes` بيطلع `97 bytes` في AES و `81 bytes` في DES.

**س54 (فخ!): إيه اللي يحصل لو عملنا MAC-then-Encrypt بدل Encrypt-then-MAC؟**
> `[THEORY]` لو حطينا الـ MAC جوه التشفير، هنضطر نفك التشفير (`DecryptCbc` + إزالة PKCS7 padding) **قبل** ما نتحقق من الـ MAC! فلو مهاجم لعب في الـ ciphertext، خطأ فك التشفير (`Padding error`) هيحصل قبل فحص الـ MAC وده بيفتح ثغرة **Padding Oracle Attack** تخلّيه يفك التشفير من غير المفتاح. مع **Encrypt-then-MAC**، بنرفض أي تعديل قبل ما نلمس `DecryptCbc` أصلاً.

**س55 (فخ!): لو شفّرت نفس الملف بنفس الباسورد مرتين ورا بعض، هل ملفين `.enc` هيطلعوا متطابقين؟**
> `[CODE]` لأ، هيطلعوا مختلفين في كل بايت تقريباً (ما عدا بايت `0` بتاع الخوارزمية)! لأن كل مرة `Encrypt` بتولد `Salt` عشوائي جديد (يغيّر `encryptionKey` و `hmacKey`) و `IV` عشوائي جديد (يغيّر أول بلوك ciphertext وبالتالي كل البلوكات اللي بعده في CBC، وكمان يغيّر الـ HMAC).

---

## المجموعة 10: تدريبات "Explain This Line" (اشرح الكود ده سطر سطر)

### تمرين 1 (`backend/Services/KeyDerivationService.cs`, lines 22-30)
```csharp
byte[] derived = Rfc2898DeriveBytes.Pbkdf2(
    password,
    salt,
    _options.Pbkdf2Iterations,
    HashAlgorithmName.SHA256,
    encryptionKeySize + 32);

byte[] encryptionKey = derived[..encryptionKeySize];
byte[] hmacKey = derived[encryptionKeySize..];
```
**الإجابة الشفوية:**
- `[LIBRARY]` بنادي `Rfc2898DeriveBytes.Pbkdf2` من `.NET` عشان يحول الـ `password` و الـ `salt` (16B) لـ بايتات عشوائية قوية بتكرار `100,000` مرة باستخدام `SHA256`.
- `[CODE]` بطلب طول `encryptionKeySize + 32` (`64` لـ AES أو `40` لـ DES).
- `[CODE]` بقسم الناتج بالمقطعين: أول `encryptionKeySize` بايت لمفتاح التشفير، وآخر `32` بايت لمفتاح الـ HMAC.

### تمرين 2 (`backend/Services/AesService.cs`, lines 85-89)
```csharp
byte[] computedHmac = HMACSHA256.HashData(hmacKey, encryptedData[..hmacOffset]);
if (!CryptographicOperations.FixedTimeEquals(computedHmac, storedHmac))
{
    throw new WrongPasswordException("Wrong password or the file was modified");
}
```
**الإجابة الشفوية:**
- `[CODE]` + `[LIBRARY]` بنحسب `HMAC-SHA256` من `encryptedData[..hmacOffset]` (يعني من أول بايت الهيدر لحد نهاية الـ ciphertext، بدون الـ 32 بايت الأخيرة) باستخدام `hmacKey` المشتق.
- `[CODE]` + `[LIBRARY]` بنقارن الـ HMAC المحسوب مع المخزن في الملف بدالة ثابتة الزمن `FixedTimeEquals` لمنع Timing Attacks.
- `[CODE]` لو ما اتطابقوش، بنرمي `WrongPasswordException` (اللي `GlobalExceptionHandler` يحولها لـ HTTP 400) **قبل** ما ندخل `DecryptCbc`.

### تمرين 3 (`backend/Services/CryptoServiceResolver.cs`, lines 36-42)
```csharp
byte algorithmId = encryptedData[0];
if (!Enum.IsDefined(typeof(AlgorithmType), (int)algorithmId))
{
    throw new CorruptedFileException("Unknown encryption algorithm in file header.");
}

var algorithm = (AlgorithmType)algorithmId;
```
**الإجابة الشفوية:**
- `[CODE]` بنقرأ أول بايت في الملف (`encryptedData[0]`) اللي بيحدد الخوارزمية.
- `[CODE]` بنتأكد بـ `Enum.IsDefined` إن الرقم موجود في `AlgorithmType` (`1` = AES أو `2` = DES)؛ لو ملف غير مشفر أو هيدر بايظ بنرمي `CorruptedFileException` (HTTP 422).
- `[CODE]` لو الرقم سليم بنحوله لـ `AlgorithmType` عشان نرجع الخدمة المطابقة من `_services`.

### تمرين 4 (`frontend/src/api/cryptoApi.js`, lines 78-82)
```javascript
const response = await postForm('/api/crypto/decrypt', formData)
const blob = await response.blob()
const fileName = file.name.toLowerCase().endsWith('.enc')
  ? file.name.slice(0, -4) || 'decrypted'
  : `${file.name}.dec`
```
**الإجابة الشفوية:**
- `[CODE]` بنبعت `formData` (الملف والباسورد) لـ `/api/crypto/decrypt` ونقرأ البايتات المفكوكة كـ `Blob`.
- `[CODE]` بنبني اسم التحميل في الـ Frontend (عشان CORS بيمنع قراءة `Content-Disposition`): لو الاسم بينتهي بـ `.enc` بنشيل آخر 4 حروف (ولو بقى فاضي بنسميه `'decrypted'`)، وإلا بنزود `.dec`.

---

## Self-Check Questions (اختبر نفسك من غير ما تبص!)

1. لو الدكتور سألك: "إيه دور `PaddingMode.PKCS7` لو ملفك طوله `32 bytes` في AES؟"
2. لو الدكتور سألك: "ما دام عندكم `Aes.Create()` جاهزة، إيه القيمة الهندسية اللي أنتم عملتوها في `AesService`؟"
3. لو الدكتور سألك: "ليه الـ Backend بتاعكم في `docker-compose.yml` بيسمح بـ `Swagger` و `DevCors`؟ وهل ده صح في الإنتاج؟"
4. لو الدكتور سألك: "جربتوا تفكوا ملف نصي `.txt` في تاب `Decrypt`، إيه الكلاس اللي هيرمي الـ Exception وإيه الـ HTTP status؟"
5. لو الدكتور سألك: "لو عملت `nmap -sS` على سيرفر ولقيت بورت `filtered`، ده معناه إيه؟"

---

## Answers (الإجابات)

1. `[THEORY]` لأن `32` من مضاعفات حجم بلوك AES (`16`)، PKCS7 هيضيف **بلوك كامل زيادة** (`16` بايت قيمتهم `0x10`) عشان يقدر يميز آخر بايت في البيانات عن الـ padding عند فك التشفير.
2. `[CODE]` عملنا المنظومة الأمنية المحيطة بالخوارزمية: اشتقاق مفتاحين مستقلين بـ PBKDF2 (`100,000` iterations + random 16B Salt)، توليد random IV، تصميم فورمات الملف `[algo][salt][iv][ciphertext][hmac]`، وتطبيق **Encrypt-then-MAC** بمقارنة ثابتة الزمن `FixedTimeEquals` قبل `DecryptCbc`.
3. `[CODE]` لأن `docker-compose.yml` حاطط `ASPNETCORE_ENVIRONMENT=Development` عشان الديمو والاختبار المحلي، وده غلط في الإنتاج الحقيقي — لازم يتغير لـ `Production` ويتقفل Swagger ويتقيد CORS.
4. `[CODE]` غالباً أول بايت مش `1` ولا `2` ← `CryptoServiceResolver.GetServiceFromEncryptedFile` يرمي `CorruptedFileException` ← `GlobalExceptionHandler` يرجع **HTTP 422**. (ولو صدفة أول بايت `1` أو `2` وكان قصير برضه `422` من `AesService`/`DesService`؛ ولو طويل هيرفضه فحص الـ HMAC بـ `400`).
5. `[THEORY]` معناه إن Firewall أو فلتر شبكة مانع النماب يعرف حالة البورت (ما رجعش لا `SYN/ACK` ولا `RST` — إما Timeout أو ICMP Unreachable).
