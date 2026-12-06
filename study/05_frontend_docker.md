# 05 — شرح الـ Frontend (React) والـ CORS والـ Docker

## Top 10 Must-Know Points

1. `[CODE]` الـ Frontend مبني بـ **React 19 + Vite 8 + Tailwind CSS v4** (`frontend/package.json`) بدون أي مكتبات خارجية إضافية (لا `axios`، لا `react-router`، لا `redux` — فقط `fetch` و `useState`).
2. `[CODE]` التطبيق شغال كـ Single-Page App في `frontend/src/App.jsx` بأربع تبويبات (`TABS = ['Encrypt', 'Decrypt', 'Compare', 'Verify']`) تتحكم فيها حالة `activeTab`.
3. `[CODE]` كل طلبات الـ API بتمر من ملف واحد هو `frontend/src/api/cryptoApi.js` باستخدام `FormData` و `fetch` (من غير ما نحدد `Content-Type` يدوي عشان المتصفح يضيف الـ `multipart/form-data` boundary لوحده).
4. `[CODE]` التحقق في المتصفح بيحصل **قبل** رفع الملف عبر `validateFile` (`frontend/src/api/cryptoApi.js`): يمنع عدم اختيار ملف، الملف الفاضي (`size === 0`)، والملف الأكبر من `50 MB` (`MAX_FILE_MB = 50`)، وكل Tab بيمنع الباسورد الفاضي (`!password.trim()`).
5. `[CODE]` أسماء الملفات اللي بتتحمل (`<name>.enc` أو حذف `.enc` أو إضافة `.dec`) بتتبني في الـ **Frontend** (`cryptoApi.js`) لأن المتصفح مش بيقدر يقرأ header الـ `Content-Disposition` عبر أصول مختلفة (**CORS**) بدون `ExposeHeaders`.
6. `[CODE]` التحميل الفعلي للملف في المتصفح بيتم عبر `downloadBlob` (`frontend/src/utils/downloadFile.js`): تحويل `response.blob()` لـ Object URL، إنشاء `<a>` مؤقت، عمل `click()`، ثم مسحه و `URL.revokeObjectURL(url)` لمنع تسريب الذاكرة.
7. `[CODE]` الـ Backend مفعل **CORS** بسياسة `"DevCors"` (`AllowAnyOrigin`, `AllowAnyHeader`, `AllowAnyMethod`) في `backend/Program.cs`، ومرتبطة بـ `if (app.Environment.IsDevelopment())`.
8. `[CODE]` الـ Docker بيستخدم **Multi-stage builds** في الـ Dockerfiles (`backend/Dockerfile` و `frontend/Dockerfile`) عشان الصورة النهائية تكون صغيرة وما فيهاش لا `.NET SDK` ولا `Node.js`.
9. `[CODE]` في `docker-compose.yml`، الـ `VITE_API_URL` بتتبعت كـ **Build Arg** (`args:`) مش `environment:` لأن Vite بيدمجها جوه كود الـ JavaScript الثابت وقت `npm run build` قبل ما يتنقل لـ `nginx:1-alpine`.
10. `[CODE]` في `docker-compose.yml` محطوط `ASPNETCORE_ENVIRONMENT=Development` لحاوية الـ backend عشان Swagger UI و `DevCors` يفضلوا شغالين جوه Docker.

---

> **دليل ألوان الرسومات (Colour Legend):**
> 🟦 **أزرق (`[CODE]`)** = كود مشروعنا | 🟩 **أخضر (`[THEORY]`)** = مفهوم نظري | 🟧 **برتقالي (`[LIBRARY]`)** = مكتبة `.NET` / المتصفح / Docker runtime

---

## 1. هيكل الـ Frontend وكيف يشتغل React Flow

```text
frontend/
├── index.html                      (<div id="root"> + تحميل /src/main.jsx)
├── vite.config.js                  (إضافة @vitejs/plugin-react و @tailwindcss/vite)
├── package.json                    (react 19, vite 8, tailwindcss v4)
├── Dockerfile                      (Multi-stage: node:26-alpine -> nginx:1-alpine)
└── src/
    ├── main.jsx                    (تشغيل <App /> جوه StrictMode)
    ├── index.css                   (@import "tailwindcss";)
    ├── App.jsx                     (التحكم في activeTab + البطاقة البيضاء max-w-2xl)
    ├── api/cryptoApi.js            (كل استدعاءات fetch + FormData + validateFile + extractErrorMessage)
    ├── utils/downloadFile.js       (downloadBlob لتحميل الملفات الثنائية)
    ├── components/
    │   ├── Header.jsx              (العنوان والوصف)
    │   ├── TabBar.jsx              (أزرار التبويبات الـ 4)
    │   ├── FileInput.jsx           (رفع الملف + عرض اسمه وحجمه بـ KB/MB)
    │   ├── PasswordInput.jsx       (حقل الباسورد + زرار Show/Hide)
    │   ├── Alert.jsx               (رسائل النجاح الخضراء والخطأ الحمراء)
    │   └── Spinner.jsx             (دائرة التحميل أثناء الطلب)
    └── tabs/
        ├── EncryptTab.jsx          (اختيار ملف + باسورد + AES/DES -> تحميل .enc)
        ├── DecryptTab.jsx          (اختيار .enc + باسورد -> تحميل المفكوك)
        ├── CompareTab.jsx          (جدول مقارنة AES vs DES مع تلوين الأسرع بالأخضر)
        └── VerifyTab.jsx           (ملف أصلي + مفكوك -> بانر التطابق + SHA-256)
```

### التفاصيل المهمة في الـ Components والـ Tabs
- **`App.jsx`**: `[CODE]` بيحتفظ بحالة `activeTab` (الافتراضي `'Encrypt'`) ويعرض `Header`, `TabBar`, والـ Tab النشط فقط (`{activeTab === 'Encrypt' && <EncryptTab />}` إلخ).
- **`PasswordInput.jsx`**: `[CODE]` بيحتفظ بحالة `showPassword` لتبديل `type` بين `'password'` و `'text'` بزرار `Show`/`Hide`. لاحظ إن الباسورد بيتخزن فقط في state محلي جوه الـ Tab وما بيتسجلش في `localStorage` ولا في `console.log`.
- **`CompareTab.jsx`**: `[CODE]` بعد ما يستلم JSON الـ `CompareResult` من الباك إند، بيقارن `result.aes.encryptTimeMs < result.des.encryptTimeMs` و `decryptTimeMs` عشان يدي الخانة الأسرع خلفية خضراء (`bg-green-50 font-semibold text-green-700`), ويعرض الملاحظة التعليمية: `"DES has only 56 effective key bits, so AES is preferred."`.
- **`VerifyTab.jsx`**: `[CODE]` بياخد ملفين (`Original file` و `Decrypted file`) ويعرض `Files are identical` (أخضر) أو `Files are different` (أحمر) بناءً على `result.isIdentical`، مع الـ 64 حرف بتوع `originalSha256` و `decryptedSha256`.

---

## 2. طبقة الـ API (`cryptoApi.js`) والتحميل (`downloadFile.js`)

### ليه بنستخدم `FormData` من غير Header؟
`[CODE]` في `frontend/src/api/cryptoApi.js`:
```javascript
// frontend/src/api/cryptoApi.js (lines 37-46)
async function postForm(path, formData) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }
```
- سطر 37-43: بيبعت `POST` لـ `${API_URL}${path}` والـ `body` هو `FormData`. لما `body` يكون `FormData`، المتصفح تلقائياً بيحط `Content-Type: multipart/form-data; boundary=...` (لو حطيته يدوي بدون `boundary` السيرفر هيفشل يقرأ الملف!).
- سطر 44-45: لو `fetch` نفسها فشلت (السيرفر مطفي أو مفيش شبكة)، بيرمي رسالة واضحة للمستخدم.

### قراءة رسائل الخطأ (ProblemDetails)
`[CODE]` في `extractErrorMessage` (`frontend/src/api/cryptoApi.js`, lines 18-35):
1. لو الـ JSON فيه `data.detail` (زي اللي بيرجعه `GlobalExceptionHandler` أو `Controller.Problem`) ← بيعرضه فوراً (مثلاً `"Wrong password or the file was modified"`).
2. لو مفيش `detail` بس فيه `data.errors` (أخطاء validation التلقائية بتاعة ASP.NET) ← بياخد أول رسالة في أول حقل.
3. لو فيه `data.title` ← بيعرضه.
4. غير كده ← `'Something went wrong'`.

### تحميل الـ Blob وبناء اسم الملف
`[CODE]` في `frontend/src/api/cryptoApi.js` (lines 61-85) و `frontend/src/utils/downloadFile.js` (lines 1-10):
- في `encryptFile`: يبني `${file.name}.enc`.
- في `decryptFile`: لو الاسم بينتهي بـ `.enc` (بأي حالة أحرف) بيشيل آخر 4 حروف (`file.name.slice(0, -4) || 'decrypted'`)، وإلا يضيف `.dec`.
- **ليه مش بناخد الاسم من الـ Backend؟** `[CODE]` في تعليق `cryptoApi.js` سطر 61: لأن المتصفح شغال على Origin (مثلاً `localhost:3000` أو `localhost:5173`) والـ API على Origin تاني (`localhost:8080` أو `localhost:5168`). سياسة **CORS** بتمنع JavaScript من قراءة header الـ `Content-Disposition` إلا لو السيرفر ضاف `WithExposedHeaders("Content-Disposition")`، فابسط وأضمن حل كان بناء الاسم في الـ Frontend (متطابق مع منطق `CryptoController`).
- في `downloadBlob`: بيعمل `URL.createObjectURL(blob)`، يركب `<a href={url} download={fileName}>`، يدوس عليه برمجياً، يمسحه، وينادي `URL.revokeObjectURL(url)` لتحرير الذاكرة.

#### رسم توضيحي: مسار الطلب في الـ Frontend (Form -> FormData -> fetch -> Response -> Blob -> Download)
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart LR
    F["[CODE] React Tab Form (File + Password + Algo)"] --> V["[CODE] validateFile (not empty, <= 50MB)"]
    V --> FD["[CODE] Build FormData (no manual Content-Type)"]
    FD --> FE["[CODE] fetch POST VITE_API_URL/api/crypto/..."]
    FE --> RES{"response.ok?"}
    RES -- No --> ERR["[CODE] extractErrorMessage (detail -> errors -> title) -> Red Alert"]
    RES -- Yes (file) --> BLOB["[LIBRARY] await response.blob()"]
    BLOB --> NAME["[CODE] Build filename client-side (.enc or strip .enc)"]
    NAME --> DL["[CODE] downloadBlob: createObjectURL -> &lt;a&gt;.click() -> revokeObjectURL"]
    RES -- Yes (JSON) --> UI["[CODE] Render Compare / Verify result"]
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class F,V,FD,FE,RES,ERR,NAME,DL,UI code;
    class BLOB library;
```

```text
Frontend Call Path:
  [React Tab Form] -> [validateFile <=50MB] -> [new FormData()] -> [fetch POST]
     |-- !response.ok --> parse ProblemDetails (detail/errors/title) -> Red <Alert />
     |-- response.ok (file) --> response.blob() -> client filename -> createObjectURL -> <a download>.click() -> revokeObjectURL
     '-- response.ok (JSON) --> CompareTab table / VerifyTab SHA-256 banner
```

---

## 3. الـ CORS في الـ Backend

`[THEORY]` + `[CODE]` المتصفح بيمنع أي موقع على `Origin` (بروتوكول + دومين + بورت، مثلاً `http://localhost:3000`) إنه يقرأ استجابة من `Origin` مختلف (`http://localhost:8080`) إلا لو السيرفر سمح بكده عبر **CORS** (Cross-Origin Resource Sharing) headers.
في `backend/Program.cs`:
```csharp
// backend/Program.cs (lines 38-46)
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
```
- سطر 40-44: تعريف سياسة `"DevCors"` بتسمح بأي Origin (`*`) وأي Header وأي HTTP Method.
- و في سطر 56: `app.UseCors("DevCors");` بتتفعل **فقط** جوه `if (app.Environment.IsDevelopment())`.

---

## 4. منظومة الـ Docker (Multi-stage Dockerfiles + docker-compose)

### أ) `backend/Dockerfile` (مرحتين)
1. **Stage 1 (`build`):** بيستخدم `mcr.microsoft.com/dotnet/sdk:10.0`. ينسخ `*.csproj` الأول ويعمل `dotnet restore` (علشان يستفيد من Docker layer caching لو الكود اتغير ومفيش باكيدج اتغيرت)، بعدين ينسخ باقي الكود ويعمل `dotnet publish -c Release -o /app/publish --no-restore`.
2. **Stage 2 (Runtime):** بيستخدم الصورة الخفيفة `mcr.microsoft.com/dotnet/aspnet:10.0` (بدون الـ SDK الكبير). ينسخ `/app/publish`، يظبط `ENV ASPNETCORE_URLS=http://+:8080` (مهم جداً عشان يسمع على كل الـ interfaces جوه الكونتينر مش `localhost` بس، وإلا Docker port mapping مش هيوصله!)، `EXPOSE 8080`، ويشغل `dotnet SecureFileApi.dll`.

### ب) `frontend/Dockerfile` (مرحتين)
1. **Stage 1 (`build`):** بيستخدم `node:26-alpine`. ينسخ `package*.json` ويشغل `npm ci`، ينسخ الكود، ياخد `ARG VITE_API_URL` ويحوله لـ `ENV VITE_API_URL=$VITE_API_URL`، ويشغل `npm run build` (Vite ينتج ملفات HTML/JS/CSS ثابتة في `/app/dist`).
2. **Stage 2 (Runtime):** بيستخدم `nginx:1-alpine` (ملهاش علاقة بـ Node). ينسخ `/app/dist` إلى `/usr/share/nginx/html` ويشغل Nginx على بورت `80`.

### ج) `docker-compose.yml` و `run.sh`

```yaml
# docker-compose.yml (lines 12-20)
  frontend:
    build:
      context: ./frontend
      args:
        VITE_API_URL: http://localhost:${BACKEND_PORT:-8080}
    ports:
      - "${FRONTEND_PORT:-3000}:80"
    depends_on:
      - backend
```
- سطر 15-16: **ليه `VITE_API_URL` موجودة تحت `args:` مش `environment:`؟** لأن React بعد الـ build بيتحول لملفات static بيشغلها المتصفح، والـ Nginx مش بيشغل Node! `import.meta.env.VITE_API_URL` بتتبدل بقيمتها الحرفية **وقت الـ Build** جوه ملفات الـ JS. ولو غيرت `BACKEND_PORT` لازم تعيد الـ build (`./run.sh start` بيعمل `docker compose up -d --build`).
- كمان لاحظ: `VITE_API_URL` قيمتها `http://localhost:8080` مش `http://backend:8080`! **ليه؟** لأن كود React بيتنفذ جوه **متصفح المستخدم على الجهاز المضيف (Host)** مش جوه حاوية Nginx، والمتصفح ما يعرفش اسم `backend` بتاع شبكة Docker الداخلية، لكنه يعرف `localhost:8080`.
- **`run.sh`**: سكربت bash بيتأكد إن Docker شغال، يشغل `docker compose up -d --build`، ويلف في loop (حد أقصى 60 ثانية) يفحص بـ `curl` إن `/swagger/index.html` على `BACKEND_PORT` (افتراضياً `8080`) والـ Frontend على `FRONTEND_PORT` (افتراضياً `3000`) الاتنين رجعوا HTTP `200`.

#### رسم توضيحي: بناء وتشغيل Docker (Multi-stage Build + Runtime Containers & Ports)
*Legend: 🟦 Blue = `[CODE]` | 🟩 Green = `[THEORY]` | 🟧 Orange = `[LIBRARY]`*

```mermaid
flowchart TD
    subgraph BUILD["Docker Multi-Stage Builds (docker compose up --build)"]
        F1["[CODE] frontend/Dockerfile Stage 1: node:26-alpine + ARG VITE_API_URL=http://localhost:8080 -> npm run build"] --> F2["[CODE] Stage 2: nginx:1-alpine (/usr/share/nginx/html, Port 80)"]
        B1["[CODE] backend/Dockerfile Stage 1: dotnet/sdk:10.0 -> dotnet publish"] --> B2["[CODE] Stage 2: dotnet/aspnet:10.0 (ASPNETCORE_URLS=http://+:8080)"]
    end
    subgraph RUN["Host & Running Containers (started by run.sh)"]
        BR["[THEORY] User Browser (on Host)"] -->|"GET http://localhost:3000"| FC["[CODE] Container: frontend (3000:80)"]
        BR -->|"POST http://localhost:8080/api/crypto/*"| BC["[CODE] Container: backend (8080:8080, Env=Development)"]
        FC -.->|"serves static JS bundle to"| BR
        BC -->|"calls"| NET["[LIBRARY] .NET System.Security.Cryptography"]
    end
    F2 --> FC
    B2 --> BC
    classDef code fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a,stroke-width:2px;
    classDef theory fill:#dcfce7,stroke:#15803d,color:#14532d,stroke-width:2px;
    classDef library fill:#ffedd5,stroke:#c2410c,color:#7c2d12,stroke-width:2px;
    class F1,F2,B1,B2,FC,BC code;
    class BR theory;
    class NET library;
```

```text
Docker Build & Run Picture:
  [Build Time]
    frontend/Dockerfile: node:26-alpine (ARG VITE_API_URL=http://localhost:8080) -> dist/ -> nginx:1-alpine
    backend/Dockerfile : dotnet/sdk:10.0 -> Release publish -> dotnet/aspnet:10.0 (http://+:8080)

  [Run Time via docker-compose.yml & ./run.sh]
    User Browser (Host)
       |-- http://localhost:3000 ---> [frontend container :80 (nginx static React JS)]
       '-- http://localhost:8080 ---> [backend container :8080 (ASP.NET Core + Swagger + DevCors)]
                                          '--> [.NET System.Security.Cryptography]
```

---

## 5. Self-Check Questions (اختبر نفسك)

1. ليه في `frontend/src/api/cryptoApi.js` مش بنحط header `Content-Type: multipart/form-data` يدوي مع `fetch`؟
2. ليه في `docker-compose.yml` عنوان الـ API للـ frontend هو `http://localhost:8080` ومش `http://backend:8080`؟
3. لو غيرت `BACKEND_PORT=8081` وعملت `docker compose up -d` من غير `--build`، إيه اللي هيبوظ؟ وليه؟
4. ليه `backend/Dockerfile` بيحط `ENV ASPNETCORE_URLS=http://+:8080`؟
5. في `frontend/src/utils/downloadFile.js`، ليه لازم ننادي `URL.revokeObjectURL(url)` بعد التحميل؟

---

## Answers (الإجابات)

1. `[CODE]` لأن المتصفح لما يلاقي الـ `body` من نوع `FormData` بيضيف `Content-Type: multipart/form-data; boundary=...` بالـ boundary الصح تلقائياً. لو كتبناه يدوي من غير boundary السيرفر مش هيقدر يفصل حقول الملف والباسورد.
2. `[CODE]` + `[THEORY]` لأن كود الـ React (بعد الـ build) بيتحمل ويتنفذ جوه **متصفح المستخدم** على جهازه (Host)، مش جوه حاوية Nginx. المتصفح بيتكلم مع البورت المكشوف على `localhost:8080`، ومش شايف DNS شبكة Docker الداخلية (`backend`).
3. `[CODE]` الـ Frontend هيفضل يبعت طلباته على البورت القديم `8080` ويفشل! لأن Vite بيدمج `VITE_API_URL` كقيمة ثابتة جوه ملفات الـ JS وقت الـ build (`npm run build`)، فلازم إعادة بناء الـ image (`--build`).
4. `[CODE]` علشان تطبيق ASP.NET Core يسمع على كل عناوين الشبكة (`0.0.0.0` / `+`) جوه الكونتينر مش على `127.0.0.1` الداخلي بس، فبالتالي ربط البورتات في Docker (`8080:8080`) يقدر يوصل للـ API من بره الكونتينر.
5. `[CODE]` لأن `URL.createObjectURL(blob)` بيحجز مرجع للـ Blob في ذاكرة المتصفح؛ استدعاء `URL.revokeObjectURL(url)` بيحرره فوراً بعد بدء التحميل عشان ما يحصلش Memory Leak لو المستخدم شفّر وفك ملفات كبيرة كتير.
