(function () {
  'use strict';

  const A = window.CryptoVisualAlgos;

  // ---------- Helpers ----------
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBytesHex(bytes) {
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join(' ');
  }

  function renderPaperProgram(paperItems, programItems) {
    return `
      <div class="paper-program">
        <div class="pp-col pp-paper">
          <h4>On Paper <span class="badge badge-theory">[THEORY]</span></h4>
          <ul>${paperItems.map(i => `<li>${i}</li>`).join('')}</ul>
        </div>
        <div class="pp-col pp-program">
          <h4>In Our Program / .NET <span class="badge badge-code">[CODE]</span> <span class="badge badge-lib">[LIBRARY]</span></h4>
          <ul>${programItems.map(i => `<li>${i}</li>`).join('')}</ul>
        </div>
      </div>
    `;
  }

  function renderQuiz(modId, q) {
    const picked = state.quizAnswers[modId];
    let feedbackHtml = '';
    if (picked !== undefined) {
      const ok = picked === q.correct;
      feedbackHtml = `
        <div class="quiz-feedback ${ok ? 'ok' : 'bad'}">
          ${ok ? 'Correct!' : 'Not quite.'} ${q.explain}
        </div>
      `;
    }
    return `
      <div class="quiz-box">
        <h4>Quick Exam Check (Quiz)</h4>
        <p style="margin:0 0 8px 0;font-weight:600;">${q.question}</p>
        <div class="quiz-options">
          ${q.options.map((opt, idx) => `
            <button type="button" class="quiz-opt" data-quiz-mod="${modId}" data-quiz-idx="${idx}"
              style="${picked === idx ? 'border-color:#0f172a;background:#e2e8f0;font-weight:700;' : ''}">
              ${String.fromCharCode(65 + idx)}. ${opt}
            </button>
          `).join('')}
        </div>
        ${feedbackHtml}
      </div>
    `;
  }

  function renderMatrix4x4(bytes16, title, highlightFn) {
    // Column-major 4x4 grid: row r (0..3), col c (0..3) -> bytes16[4*c + r]
    let cells = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = 4 * c + r;
        const hl = highlightFn && highlightFn(r, c, idx) ? ' hl' : '';
        cells += `<div class="matrix-cell${hl}" title="row ${r}, col ${c} (byte ${idx})">${bytes16[idx].toString(16).padStart(2, '0')}</div>`;
      }
    }
    return `
      <div>
        <div style="font-weight:700;font-size:0.85rem;margin-bottom:4px;">${esc(title)}</div>
        <div class="matrix-grid">${cells}</div>
      </div>
    `;
  }

  // ---------- Real Project Run Bytes (Captured from backend/Controllers/CryptoController.cs) ----------
  const REAL_AES_5B_HEX = '015683c4e771e5ed8f0d1fa67452ccbe7e9bb0db52a459bc11021bcd95c6c53820a872c24f16fcddf1c933aeee6e91cc141f6e2df06c97704721be03617008348da944a39800f884d2d962223397891a2c';
  const REAL_DES_5B_HEX = '02f654baa6f69556f4ee2fd5fbf06d8d288a2301b6c4eb76c120150e24bc77da6bf177dd8bea830cf189084c6cd66c0c98efa897d050fd57aa094e2a43833a4ac5';

  // ---------- Mindmap Tree (Matches MINDMAP.md) ----------
  const MINDMAP_TREE = {
    label: 'Secure File Encryption System',
    tag: 'code',
    children: [
      {
        label: 'Goal & Requirements (Encrypt, Decrypt, Compare, Verify, Stateless, Max 50 MB)',
        tag: 'code',
        children: [
          { label: 'POST /api/crypto/encrypt -> returns <file>.enc', tag: 'code' },
          { label: 'POST /api/crypto/decrypt -> auto-detects AES/DES from byte[0]', tag: 'code' },
          { label: 'POST /api/crypto/compare -> AES vs DES speed, size, key bits, integrity', tag: 'code' },
          { label: 'POST /api/crypto/verify -> SHA-256(Original) == SHA-256(Decrypted)', tag: 'code' }
        ]
      },
      {
        label: 'Crypto Concepts [THEORY]',
        tag: 'theory',
        children: [
          { label: 'Symmetric (AES/DES) vs Asymmetric (RSA)', tag: 'theory' },
          { label: 'Block Cipher (Padding + CBC) vs Stream Cipher', tag: 'theory' },
          { label: 'Confusion (S-boxes) & Diffusion (ShiftRows/MixColumns/P-box)', tag: 'theory' },
          { label: 'CBC + Random IV (vs ECB pattern leakage)', tag: 'theory' },
          { label: 'PKCS7 Padding (full extra block on exact multiples)', tag: 'theory' },
          { label: 'PBKDF2-SHA256 (100,000 iterations) + 16B Random Salt', tag: 'theory' },
          { label: 'Encrypt-then-MAC (HMAC-SHA256) + FixedTimeEquals', tag: 'theory' }
        ]
      },
      {
        label: 'AES-256 & DES on Paper [THEORY] vs .NET [LIBRARY]',
        tag: 'theory',
        children: [
          { label: 'AES-256: 128-bit block (4x4 State), 32B key, 14 rounds (final skips MixColumns)', tag: 'theory' },
          { label: 'DES: 64-bit block, 64b nominal / 56b effective key (8 parity), 16 Feistel rounds', tag: 'theory' },
          { label: '.NET System.Security.Cryptography executes rounds, S-boxes, CBC, PKCS7, PBKDF2', tag: 'lib' }
        ]
      },
      {
        label: 'Backend Architecture (ASP.NET Core .NET 10)',
        tag: 'code',
        children: [
          { label: 'Program.cs: Scoped DI, Kestrel/FormOptions 50MB, Swagger, DevCors', tag: 'code' },
          { label: 'CryptoOptions + appsettings.json (100000, 16, 50)', tag: 'code' },
          { label: 'CryptoController -> CryptoServiceResolver (IEnumerable<ICryptoService>)', tag: 'code' },
          { label: 'AesService & DesService -> KeyDerivationService', tag: 'code' },
          { label: 'BenchmarkService (warmup [1,2,3,4] + Stopwatch) & HashService', tag: 'code' },
          { label: 'GlobalExceptionHandler: WrongPassword=400, Corrupted=422, Unexpected=500', tag: 'code' }
        ]
      },
      {
        label: 'Encrypted File Layout & Flows',
        tag: 'code',
        children: [
          { label: '[1B AlgoID][16B Salt][IV 16B/8B][Ciphertext][32B HMAC-SHA256]', tag: 'code' },
          { label: 'Real sizes: 5B -> 81B/65B | 16B & 21B -> 97B/81B | 1MB -> 1,048,657B/1,048,641B', tag: 'code' },
          { label: 'Decrypt order: Validate -> byte[0] -> minLength -> header match -> HMAC -> DecryptCbc', tag: 'code' }
        ]
      },
      {
        label: 'Frontend (React 19 + Vite + Tailwind v4) & Docker',
        tag: 'code',
        children: [
          { label: 'cryptoApi.js: FormData (no manual Content-Type), client filename (CORS), 50MB check', tag: 'code' },
          { label: 'downloadFile.js: createObjectURL -> <a download> -> revokeObjectURL', tag: 'code' },
          { label: 'frontend/Dockerfile: node:26-alpine (ARG VITE_API_URL) -> nginx:1-alpine (3000:80)', tag: 'code' },
          { label: 'backend/Dockerfile: dotnet/sdk:10.0 -> dotnet/aspnet:10.0 (8080:8080, Env=Development)', tag: 'code' }
        ]
      },
      {
        label: 'Security, Limits & Oral Exam Traps (+ Nmap)',
        tag: 'theory',
        children: [
          { label: 'Strengths: Encrypt-then-MAC, FixedTimeEquals, Key Separation, Fresh Salt & IV', tag: 'code' },
          { label: 'Limits: 50MB in-RAM byte[], DES included, 100k PBKDF2 not in header, 8x PBKDF2 on /compare', tag: 'code' },
          { label: 'Nmap (outside code): open/closed/filtered, -sS/-sT/-sU/-sV/-O on ports 3000 & 8080', tag: 'theory' }
        ]
      }
    ]
  };

  // ---------- Application State ----------
  const state = {
    activeModule: 1,
    quizAnswers: {},
    m1: { mode: 'encrypt', step: 0 },
    m2: { size: 5, step: 0 },
    m3: { variant: 'AES128_B', step: 0 },
    m4: { step: 0, showSchedule: false },
    m5: { variant: 'AES256', step: 0 },
    m6: { scenario: 'valid', step: 0 },
    m7: { ratePow: 12, step: 0 },
    m8: { collapsed: {}, step: 0 },
    m9: { algo: 'AES', step: 0, selectedByte: 0 }
  };

  const MODULES = [
    { id: 1, title: '1. System Flow' },
    { id: 2, title: '2. .enc Explorer' },
    { id: 3, title: '3. AES Step-by-Step' },
    { id: 4, title: '4. DES Step-by-Step' },
    { id: 5, title: '5. CBC vs ECB' },
    { id: 6, title: '6. HMAC & Tamper' },
    { id: 7, title: '7. Brute-Force Chart' },
    { id: 8, title: '8. Mind Map' },
    { id: 9, title: '9. Real 5B Example' }
  ];

  // ---------- MODULE 1: Whole-System Animation ----------
  const M1_FLOWS = {
    encrypt: [
      { box: 'browser', title: '1. React UI (EncryptTab.jsx)', tag: 'CODE', ar: 'المستخدم يختار الملف والباسورد والخوارزمية (AES أو DES) ويدوس Encrypt. دالة validateFile بتتأكد إن الملف مش فاضي وحجمه أقل من 50 MB.' },
      { box: 'api', title: '2. cryptoApi.js (FormData + fetch)', tag: 'CODE', ar: 'المتصفح يبني FormData ويبعت POST /api/crypto/encrypt على بورت 8080 من غير ما يكتب Content-Type يدوي عشان الـ boundary.' },
      { box: 'controller', title: '3. CryptoController.Encrypt', tag: 'CODE', ar: 'ASP.NET Core يستقبل الطلب (بحد 50 MB في Kestrel و FormOptions)، ويقرأ الملف في byte[] data، وينادي CryptoServiceResolver.GetService(Algorithm).' },
      { box: 'service', title: '4. AesService / DesService + KeyDerivationService', tag: 'CODE', ar: 'الخدمة تولد Salt عشوائي 16 بايت، وتنادي KeyDerivationService.DeriveKeys اللي بيشتق EncryptionKey و HmacKey.' },
      { box: 'dotnet', title: '5. .NET System.Security.Cryptography', tag: 'LIBRARY', ar: 'مكتبة .NET بتنفذ PBKDF2 (100,000 iteration)، تولد IV عشوائي، تشفر بـ EncryptCbc + PKCS7، وتحسب HMACSHA256 على [Algo|Salt|IV|Ciphertext].' },
      { box: 'download', title: '6. Response -> Blob -> Download', tag: 'CODE', ar: 'السيرفر يرجع 200 OK بالبايتات. المتصفح يبني اسم الملف (<name>.enc) محلياً بسبب CORS ويحمل الملف عبر downloadBlob.' }
    ],
    decrypt: [
      { box: 'browser', title: '1. React UI (DecryptTab.jsx)', tag: 'CODE', ar: 'المستخدم يرفع ملف .enc ويكتب الباسورد. الـ Frontend يفحص الحجم (<= 50 MB) قبل الإرسال.' },
      { box: 'api', title: '2. cryptoApi.js (FormData + fetch)', tag: 'CODE', ar: 'يرسل POST /api/crypto/decrypt عبر CORS إلى حاوية الباك إند (8080).' },
      { box: 'controller', title: '3. CryptoController + CryptoServiceResolver', tag: 'CODE', ar: 'CryptoController يقرأ الملف في byte[]، و CryptoServiceResolver.GetServiceFromEncryptedFile يقرأ byte[0] (1=AES أو 2=DES). لو مش 1 أو 2 يرمي CorruptedFileException (422).' },
      { box: 'service', title: '4. Service Header & Length Checks', tag: 'CODE', ar: 'AesService/DesService يتأكد إن الطول >= 81 (AES) أو >= 65 (DES)، ويفصل Salt و IV و Ciphertext و StoredHMAC، ويشتق المفاتيح بـ PBKDF2.' },
      { box: 'dotnet', title: '5. HMAC FixedTimeEquals -> DecryptCbc', tag: 'LIBRARY', ar: 'يتحقق أولاً من HMAC بـ CryptographicOperations.FixedTimeEquals! لو غلط يرمي WrongPasswordException (400). لو صح، ينادي DecryptCbc لفك التشفير وإزالة PKCS7.' },
      { box: 'download', title: '6. 200 OK (or GlobalExceptionHandler 400/422)', tag: 'CODE', ar: 'لو سليم يرجع الملف المفكوك والـ Frontend يشيل .enc من الاسم ويحمله. لو فيه خطأ، GlobalExceptionHandler يرجع ProblemDetails JSON.' }
    ]
  };

  function renderModule1() {
    const flow = M1_FLOWS[state.m1.mode];
    const step = state.m1.step;
    const cur = flow[step];

    const boxes = [
      { id: 'browser', label: 'React UI\n(:3000)', cls: '#dbeafe', stroke: '#1d4ed8' },
      { id: 'api', label: 'cryptoApi.js\nFormData', cls: '#dbeafe', stroke: '#1d4ed8' },
      { id: 'controller', label: 'CryptoController\n+ Resolver (:8080)', cls: '#dbeafe', stroke: '#1d4ed8' },
      { id: 'service', label: 'AesService / DesService\n+ KDF', cls: '#dbeafe', stroke: '#1d4ed8' },
      { id: 'dotnet', label: '.NET Crypto Lib\nPBKDF2 / CBC / HMAC', cls: '#ffedd5', stroke: '#c2410c' },
      { id: 'download', label: 'Response\nBlob / Error', cls: '#dcfce7', stroke: '#15803d' }
    ];

    const svgBoxes = boxes.map((b, i) => {
      const x = 10 + i * 162;
      const active = b.id === cur.box;
      const sw = active ? 4 : 2;
      const fill = active ? '#fde047' : b.cls;
      const lines = b.label.split('\n');
      return `
        <g>
          <rect x="${x}" y="26" width="144" height="74" rx="8" fill="${fill}" stroke="${b.stroke}" stroke-width="${sw}" />
          <text x="${x + 72}" y="56" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${esc(lines[0])}</text>
          <text x="${x + 72}" y="76" text-anchor="middle" font-size="11" fill="#334155">${esc(lines[1] || '')}</text>
          ${i < boxes.length - 1 ? `<line x1="${x + 144}" y1="63" x2="${x + 162}" y2="63" stroke="#0f172a" stroke-width="2" marker-end="url(#arr)" />` : ''}
        </g>
      `;
    }).join('');

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 1: Whole-System Request Animation</h2>
          <span class="badge badge-code">[CODE] + [LIBRARY]</span>
        </div>

        <div class="controls-row">
          <button type="button" class="btn ${state.m1.mode === 'encrypt' ? 'btn-primary' : 'btn-secondary'}" data-m1-mode="encrypt">Encrypt Flow</button>
          <button type="button" class="btn ${state.m1.mode === 'decrypt' ? 'btn-primary' : 'btn-secondary'}" data-m1-mode="decrypt">Decrypt Flow</button>
          <span style="flex:1;"></span>
          <button type="button" class="btn btn-secondary" data-step="m1:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Step ${step + 1} / ${flow.length}</span>
          <button type="button" class="btn btn-primary" data-step="m1:1" ${step === flow.length - 1 ? 'disabled' : ''}>Next</button>
        </div>

        <div class="visual-stage">
          <svg viewBox="0 0 980 125" width="980" height="125" role="img" aria-label="Whole system architecture animation">
            <defs>
              <marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" fill="#0f172a" />
              </marker>
            </defs>
            ${svgBoxes}
          </svg>
          <div style="margin-top:8px;padding:8px 10px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;">
            <strong>${esc(cur.title)}</strong> <span class="badge ${cur.tag === 'LIBRARY' ? 'badge-lib' : 'badge-code'}">[${cur.tag}]</span>
          </div>
        </div>

        <p class="ar-explain" dir="rtl">${cur.ar}</p>

        ${renderPaperProgram(
          [
            'Client sends plaintext + password -> KDF derives key -> Block cipher encrypts in CBC mode -> HMAC authenticates ciphertext (Encrypt-then-MAC).',
            'On decryption, MAC verification runs BEFORE decryption to stop Padding Oracle attacks.'
          ],
          [
            '<code>frontend/src/api/cryptoApi.js</code> sends <code>FormData</code> via <code>fetch</code>.',
            '<code>CryptoController</code> -> <code>CryptoServiceResolver</code> -> <code>AesService</code>/<code>DesService</code> -> <code>KeyDerivationService</code>.',
            '<code>System.Security.Cryptography</code> executes PBKDF2, RNG, EncryptCbc/DecryptCbc, HMACSHA256, FixedTimeEquals.'
          ]
        )}

        ${renderQuiz('m1', {
          question: 'In Decrypt mode, which component inspects byte[0] to pick AesService or DesService?',
          options: [
            'frontend/src/api/cryptoApi.js',
            'CryptoServiceResolver.GetServiceFromEncryptedFile',
            'KeyDerivationService.DeriveKeys'
          ],
          correct: 1,
          explain: 'CryptoServiceResolver.GetServiceFromEncryptedFile reads encryptedData[0] (1=AES, 2=DES) before AesService/DesService runs.'
        })}
      </div>
    `;
  }

  // ---------- MODULE 2: .enc File Explorer ----------
  const M2_STEPS = [
    { seg: 'all', title: 'Full .enc Layout Overview', ar: 'الملف المشفر بيتكون من 5 أجزاء بالترتيب: Algorithm ID (1 byte) + Salt (16 bytes) + IV (16B لـ AES أو 8B لـ DES) + Ciphertext (مضاعفات البلوك) + HMAC (32 bytes).' },
    { seg: 'algo', title: 'Part 1: Algorithm ID (1 byte)', ar: 'أول بايت [0] فيه رقم الخوارزمية: 0x01 يعني AES و 0x02 يعني DES. عشان كده Decrypt مش بيحتاج يسأل المستخدم عن الخوارزمية!' },
    { seg: 'salt', title: 'Part 2: Random Salt (16 bytes)', ar: 'بايت [1..16] هو الـ Salt العشوائي (من CryptoOptions.SaltSize = 16). بيتولد جديد كل مرة ويدخل مع الباسورد في PBKDF2.' },
    { seg: 'iv', title: 'Part 3: Random IV (16B AES / 8B DES)', ar: 'الـ IV طوله نفس حجم البلوك: 16 بايت في AES و 8 بايت في DES. بيتعمله XOR مع أول بلوك في CBC mode.' },
    { seg: 'cipher', title: 'Part 4: Ciphertext + PKCS7 Padding', ar: 'طول الـ Ciphertext دايماً من مضاعفات البلوك. لو حجم الملف الأصلي يقبل القسمة على 16 (أو 8)، PKCS7 بيضيف بلوك كامل زيادة!' },
    { seg: 'hmac', title: 'Part 5: HMAC-SHA256 (32 bytes)', ar: 'آخر 32 بايت هما بصمة HMACSHA256 محسوبة على أول 4 أجزاء مع بعض (body). أي تغيير في أي بايت بيكشفه فوراً.' }
  ];

  function renderModule2() {
    const n = state.m2.size;
    const aes = A.calcEncLayout(n, 'AES');
    const des = A.calcEncLayout(n, 'DES');
    const step = state.m2.step;
    const cur = M2_STEPS[step];

    function renderBar(info) {
      const hl = (s) => (cur.seg === 'all' || cur.seg === s) ? 'outline:3px solid #0f172a;' : 'opacity:0.55;';
      return `
        <div style="margin-bottom:10px;">
          <div style="font-weight:700;margin-bottom:4px;">${info.algo} (Total: <span class="mono">${info.totalBytes.toLocaleString()}</span> bytes)</div>
          <div class="byte-bar">
            <div class="byte-seg seg-algo" style="${hl('algo')}">Algo ID<br>${info.algoBytes}B (0x0${info.algo === 'AES' ? '1' : '2'})</div>
            <div class="byte-seg seg-salt" style="${hl('salt')}">Salt<br>${info.saltBytes}B</div>
            <div class="byte-seg seg-iv" style="${hl('iv')}">IV<br>${info.ivBytes}B</div>
            <div class="byte-seg seg-data" style="${hl('cipher')}">Plain Data<br>${info.inputBytes.toLocaleString()}B</div>
            <div class="byte-seg seg-pad" style="${hl('cipher')}">PKCS7 Pad<br>${info.padBytes}B (${info.padValueHex})</div>
            <div class="byte-seg seg-hmac" style="${hl('hmac')}">HMAC-SHA256<br>${info.hmacBytes}B</div>
          </div>
          <div style="font-size:0.88rem;color:#334155;">
            Formula: <code>1 + 16 + ${info.ivBytes} + (${info.inputBytes.toLocaleString()} + ${info.padBytes} = ${info.ciphertextBytes.toLocaleString()}) + 32 = ${info.totalBytes.toLocaleString()} bytes</code>
            ${info.isFullExtraBlock ? '<span class="pill-box pill-ok" style="margin-left:6px;">Exact multiple -> FULL extra padding block!</span>' : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 2: .enc File Explorer &amp; PKCS7 Padding Calculator</h2>
          <span class="badge badge-code">[CODE]</span>
        </div>

        <div class="controls-row">
          <label for="m2-slider" style="font-weight:700;">File size (0–100 B):</label>
          <input type="range" id="m2-slider" min="0" max="100" value="${Math.min(100, n)}" />
          <label for="m2-num" style="font-weight:700;">Exact bytes:</label>
          <input type="number" id="m2-num" min="0" max="52428800" value="${n}" style="width:130px;" />
        </div>
        <div class="controls-row">
          <span style="font-weight:600;font-size:0.9rem;">Presets (verified against real backend runs):</span>
          <button type="button" class="btn btn-secondary" data-m2-preset="5">5 B ("hello")</button>
          <button type="button" class="btn btn-secondary" data-m2-preset="16">16 B (Exact block)</button>
          <button type="button" class="btn btn-secondary" data-m2-preset="21">21 B</button>
          <button type="button" class="btn btn-secondary" data-m2-preset="1048576">1 MB (1,048,576 B)</button>
        </div>

        <div class="controls-row">
          <button type="button" class="btn btn-secondary" data-step="m2:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Section ${step + 1} / ${M2_STEPS.length}: ${esc(cur.title)}</span>
          <button type="button" class="btn btn-primary" data-step="m2:1" ${step === M2_STEPS.length - 1 ? 'disabled' : ''}>Next</button>
        </div>

        <div class="visual-stage">
          ${renderBar(aes)}
          ${renderBar(des)}
        </div>

        <p class="ar-explain" dir="rtl">${cur.ar}</p>

        ${renderPaperProgram(
          [
            'PKCS#7 padding adds <code>pad = B - (N mod B)</code> bytes, each with value <code>pad</code>. When <code>N</code> is an exact multiple of <code>B</code>, a full extra block of <code>B</code> bytes is appended.',
            'Minimum ciphertext = 1 full block (16B AES / 8B DES).'
          ],
          [
            '<code>AesService.cs</code> (<code>IvSize=16, BlockSize=16</code>) &rarr; min encrypted size = <code>81 bytes</code>.',
            '<code>DesService.cs</code> (<code>IvSize=8, BlockSize=8</code>) &rarr; min encrypted size = <code>65 bytes</code>.',
            'Both call <code>EncryptCbc(data, iv, PaddingMode.PKCS7)</code> in .NET.'
          ]
        )}

        ${renderQuiz('m2', {
          question: 'If you encrypt a 1,048,576-byte (1 MB) file with AES, how many PKCS7 padding bytes are added?',
          options: ['0 bytes (already a multiple of 16)', '16 bytes (value 0x10 each)', '32 bytes'],
          correct: 1,
          explain: '1,048,576 mod 16 = 0, so PKCS7 adds a full 16-byte block of 0x10. Total = 1 + 16 + 16 + 1,048,592 + 32 = 1,048,657 bytes!'
        })}
      </div>
    `;
  }

  // ---------- MODULE 3: AES Step-Through ----------
  const M3_VARIANTS = {
    AES128_B: {
      label: 'AES-128 (FIPS-197 Appendix B, 10 rounds)',
      keyHex: '2b7e151628aed2a6abf7158809cf4f3c',
      ptHex: '3243f6a8885a308d313198a2e0370734',
      expectedHex: '3925841d02dc09fbdc118597196a0b32'
    },
    AES128_C1: {
      label: 'AES-128 (FIPS-197 Appendix C.1, 10 rounds)',
      keyHex: '000102030405060708090a0b0c0d0e0f',
      ptHex: '00112233445566778899aabbccddeeff',
      expectedHex: '69c4e0d86a7b0430d8cdb78070b4c55a'
    },
    AES256_C3: {
      label: 'AES-256 (FIPS-197 Appendix C.3, 14 rounds — Project Variant!)',
      keyHex: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
      ptHex: '00112233445566778899aabbccddeeff',
      expectedHex: '8ea2b7ca516745bfeafc49904b496089'
    }
  };

  function getAesStepArabic(op) {
    if (op.includes('Input State')) return 'البلوك (16 بايت) بيترتب في مصفوفة 4x4 اسمها State (عمود عمود).';
    if (op.includes('Initial AddRoundKey')) return 'الخطوة المبدئية: بنعمل XOR بين الـ State وأول RoundKey (K0).';
    if (op.includes('SubBytes')) return 'SubBytes (Confusion): كل بايت بيتبدل من جدول S-box (16x16) بشكل غير خطي.';
    if (op.includes('ShiftRows')) return 'ShiftRows (Diffusion أفقي): الصف 0 ثابت، الصف 1 بيتلف 1 بايت، الصف 2 بيتلف 2، الصف 3 بيتلف 3 لليسار.';
    if (op.includes('MixColumns')) return 'MixColumns (Diffusion رأسي): كل عمود بيتضرب في مصفوفة ثابتة جوه GF(2^8) عشان كل بايت يأثر على العمود كله.';
    if (op.includes('NO MixColumns')) return 'الجولة الأخيرة: مفيش MixColumns! فقط SubBytes ثم ShiftRows ثم AddRoundKey الأخير.';
    return 'AddRoundKey: بنعمل XOR بين الـ State ومفتاح الجولة الحالية Ki (المشتق من Key Expansion).';
  }

  function renderModule3() {
    const v = M3_VARIANTS[state.m3.variant];
    const trace = A.aesEncryptBlockWithTrace(A.hexToBytes(v.ptHex), A.hexToBytes(v.keyHex));
    const maxStep = trace.steps.length - 1;
    const stepIdx = Math.min(state.m3.step, maxStep);
    const cur = trace.steps[stepIdx];
    const prev = stepIdx > 0 ? trace.steps[stepIdx - 1] : null;
    const cipherHex = A.bytesToHex(trace.ciphertext);

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 3: AES Step-Through (Real 4&times;4 State &amp; Key Expansion)</h2>
          <span class="badge badge-theory">[THEORY]</span>
        </div>

        <div class="controls-row">
          <label for="m3-variant" style="font-weight:700;">Test Vector:</label>
          <select id="m3-variant">
            ${Object.entries(M3_VARIANTS).map(([k, val]) => `<option value="${k}" ${state.m3.variant === k ? 'selected' : ''}>${esc(val.label)}</option>`).join('')}
          </select>
          <span class="pill-box pill-ok">Rounds: ${trace.Nr} (Nk=${trace.Nk})</span>
        </div>

        <div class="controls-row">
          <button type="button" class="btn btn-secondary" data-step="m3:-1" ${stepIdx === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Step ${stepIdx + 1} / ${trace.steps.length} — ${esc(cur.op)}</span>
          <button type="button" class="btn btn-primary" data-step="m3:1" ${stepIdx === maxStep ? 'disabled' : ''}>Next</button>
          <button type="button" class="btn btn-secondary" data-m3-jump="0">Start</button>
          <button type="button" class="btn btn-secondary" data-m3-jump="${maxStep}">Final Output</button>
        </div>

        <div class="visual-stage">
          <div style="font-size:0.86rem;margin-bottom:10px;">
            <div><strong>Key (${v.keyHex.length * 4}-bit):</strong> <code>${v.keyHex}</code></div>
            <div><strong>Plaintext:</strong> <code>${v.ptHex}</code> &rarr; <strong>Final Ciphertext:</strong> <code>${cipherHex}</code>
              ${cipherHex === v.expectedHex ? '<span class="pill-box pill-ok">FIPS-197 Match!</span>' : ''}
            </div>
          </div>

          <div class="flex-wrap-gap">
            ${prev ? renderMatrix4x4(prev.state, `Before (${prev.op})`) : ''}
            ${renderMatrix4x4(cur.state, `Current State (${cur.op})`, (r, c, idx) => prev && prev.state[idx] !== cur.state[idx])}
            ${renderMatrix4x4(cur.roundKey, `RoundKey K${cur.round}`)}
          </div>

          <details style="margin-top:12px;">
            <summary style="cursor:pointer;font-weight:700;">Key Expansion Preview (First &amp; Round-Boundary Words via RotWord / SubWord / Rcon)</summary>
            <table class="data-table">
              <thead><tr><th>Word w[i]</th><th>Operation</th><th>Hex Value</th></tr></thead>
              <tbody>
                ${trace.keyScheduleSteps.slice(0, 12).map(ks => `<tr><td>w[${ks.wordIndex}]</td><td>${esc(ks.op)}</td><td><code>${ks.wordHex}</code></td></tr>`).join('')}
              </tbody>
            </table>
          </details>
        </div>

        <p class="ar-explain" dir="rtl">${getAesStepArabic(cur.op)} لاحظ إن في AES-128 فيه 10 rounds، وفي AES-256 (المستخدم في مشروعنا) فيه 14 rounds.</p>

        ${renderPaperProgram(
          [
            'AES operates on a 4&times;4 column-major <code>State</code> matrix.',
            'Main rounds do <code>SubBytes</code> &rarr; <code>ShiftRows</code> &rarr; <code>MixColumns</code> &rarr; <code>AddRoundKey</code>; the final round omits <code>MixColumns</code>.',
            'AES-128 = 10 rounds; AES-256 = 14 rounds (15 round keys).'
          ],
          [
            'Our project uses <strong>AES-256</strong> (<code>KeySize = 32</code> bytes in <code>AesService.cs</code>).',
            'We do NOT write S-box, ShiftRows, MixColumns, or Key Expansion; <code>Aes.Create()</code> and <code>aes.EncryptCbc(data, iv, PaddingMode.PKCS7)</code> run them inside <code>System.Security.Cryptography</code> (using AES-NI when available).'
          ]
        )}

        ${renderQuiz('m3', {
          question: 'Which step is omitted in the final round of AES (Round 10 in AES-128, Round 14 in AES-256)?',
          options: ['SubBytes', 'MixColumns', 'AddRoundKey'],
          correct: 1,
          explain: 'The final round executes SubBytes -> ShiftRows -> AddRoundKey and skips MixColumns.'
        })}
      </div>
    `;
  }

  // ---------- MODULE 4: DES Step-Through ----------
  function renderModule4() {
    const keyHex = '133457799BBCDFF1';
    const ptHex = '0123456789ABCDEF';
    const trace = A.desEncryptBlockWithTrace(A.hexToBytes(ptHex), A.hexToBytes(keyHex));
    const totalSteps = 18; // 0 = IP, 1..16 = rounds, 17 = Swap + FP
    const step = state.m4.step;
    const finalHex = A.bytesToHex(trace.ciphertext).toUpperCase();

    let bodyHtml = '';
    let arText = '';
    if (step === 0) {
      arText = 'أول خطوة في DES هي Initial Permutation (IP): بنعيد ترتيب الـ 64 bit بتوع البلوك الأصلي، ونقسمهم لنصين L0 (32-bit شمال) و R0 (32-bit يمين).';
      bodyHtml = `
        <div><strong>Step 0: Initial Permutation (IP)</strong></div>
        <div style="margin-top:8px;">Plaintext: <code>${ptHex}</code> &rarr; After IP: <code>${trace.initial.ipHex.toUpperCase()}</code></div>
        <div style="margin-top:6px;">
          <span class="badge badge-theory">L0 (32 bits): <code>${trace.initial.L0.toUpperCase()}</code></span>
          <span class="badge badge-code">R0 (32 bits): <code>${trace.initial.R0.toUpperCase()}</code></span>
        </div>
      `;
    } else if (step >= 1 && step <= 16) {
      const r = trace.rounds[step - 1];
      arText = `الجولة ${r.round} من 16 (Feistel): L الجديد = R القديم. أما R الجديد = L القديم XOR ناتج دالة F(R القديم, K${r.round}). جوه دالة F: E-box يوسع 32->48 بت، XOR مع مفتاح الجولة K${r.round}، 8 S-boxes تضغط 48->32 بت (Confusion)، و P-box تبدل الأماكن (Diffusion).`;
      bodyHtml = `
        <div><strong>Round ${r.round} / 16 (Feistel + F-function)</strong></div>
        <table class="data-table" style="margin-top:8px;">
          <tr><th>Input Halves</th><td><code>L${r.round - 1} = ${r.L_in.toUpperCase()}</code> &nbsp;|&nbsp; <code>R${r.round - 1} = ${r.R_in.toUpperCase()}</code></td></tr>
          <tr><th>1. Expansion E(R${r.round - 1}) (32&rarr;48b)</th><td><code>${r.expanded48.toUpperCase()}</code></td></tr>
          <tr><th>2. Subkey K${r.round} (48b) &amp; XOR</th><td><code>K${r.round} = ${r.K_hex.toUpperCase()}</code> &rarr; XOR = <code>${r.xor48.toUpperCase()}</code></td></tr>
          <tr><th>3. 8 S-boxes (48&rarr;32b, Confusion)</th><td><code>${r.sbox32.toUpperCase()}</code></td></tr>
          <tr><th>4. P-box (32b, Diffusion) = F(...)</th><td><code>${r.pbox32.toUpperCase()}</code></td></tr>
          <tr><th>Output Halves</th><td><code>L${r.round} = R${r.round - 1} = ${r.L_out.toUpperCase()}</code> &nbsp;|&nbsp; <code>R${r.round} = L${r.round - 1} ^ F = ${r.R_out.toUpperCase()}</code></td></tr>
        </table>
      `;
    } else {
      arText = 'بعد الجولة 16، بنعكس النصين (Swap: R16 قبل L16) ونطبق Final Permutation (IP^-1)، فيطلع الناتج النهائي 85E813540F0AB405 المطابق للمعيار القياسي!';
      bodyHtml = `
        <div><strong>Step 17: 32-bit Swap &amp; Final Permutation (IP<sup>-1</sup>)</strong></div>
        <div style="margin-top:8px;">Pre-output (R16 || L16): <code>${trace.preOutputHex.toUpperCase()}</code></div>
        <div style="margin-top:6px;">Final Ciphertext: <code>${finalHex}</code>
          ${finalHex === '85E813540F0AB405' ? '<span class="pill-box pill-ok">Standard DES Vector Match!</span>' : ''}
        </div>
      `;
    }

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 4: DES Step-Through (16 Feistel Rounds, F-Function &amp; Key Schedule)</h2>
          <span class="badge badge-theory">[THEORY]</span>
        </div>

        <div class="controls-row">
          <button type="button" class="btn btn-secondary" data-step="m4:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Step ${step} / ${totalSteps - 1} (${step === 0 ? 'IP' : step <= 16 ? 'Round ' + step : 'Final Perm'})</span>
          <button type="button" class="btn btn-primary" data-step="m4:1" ${step === totalSteps - 1 ? 'disabled' : ''}>Next</button>
          <button type="button" class="btn btn-secondary" data-m4-jump="0">IP</button>
          <button type="button" class="btn btn-secondary" data-m4-jump="1">Round 1</button>
          <button type="button" class="btn btn-secondary" data-m4-jump="16">Round 16</button>
          <button type="button" class="btn btn-secondary" data-m4-jump="17">FP</button>
        </div>

        <div class="visual-stage">
          <div style="font-size:0.86rem;margin-bottom:8px;">
            <strong>Key (64b nominal / 56b effective):</strong> <code>${keyHex}</code> &nbsp;|&nbsp;
            <strong>Plaintext:</strong> <code>${ptHex}</code> &nbsp;|&nbsp;
            <strong>Output:</strong> <code>${finalHex}</code>
          </div>
          ${bodyHtml}
          <details style="margin-top:10px;">
            <summary style="cursor:pointer;font-weight:700;">DES Key Schedule (PC-1 drops 8 parity bits &rarr; C/D Left Shifts &rarr; PC-2 gives 48-bit K1..K16)</summary>
            <table class="data-table">
              <thead><tr><th>Round</th><th>Shift</th><th>C (28b)</th><th>D (28b)</th><th>K_i (48b)</th></tr></thead>
              <tbody>
                ${trace.scheduleInfo.map(s => `<tr><td>${s.round}</td><td>${s.shift}</td><td><code>${s.C_hex}</code></td><td><code>${s.D_hex}</code></td><td><code>${s.K_hex.toUpperCase()}</code></td></tr>`).join('')}
              </tbody>
            </table>
          </details>
        </div>

        <p class="ar-explain" dir="rtl">${arText}</p>

        ${renderPaperProgram(
          [
            '64-bit block, 16 Feistel rounds, F-function (E-box + XOR + 8 S-boxes + P-box).',
            'Nominal key = 64 bits (8 bytes); 8 parity bits are discarded by <code>PC-1</code> leaving <strong>56 effective bits</strong>.'
          ],
          [
            '<code>DesService.cs</code> sets <code>KeySize = 8</code> (64-bit array), <code>IvSize = 8</code>, <code>BlockSize = 8</code>.',
            '<code>DES.Create()</code> + <code>des.EncryptCbc(data, iv, PaddingMode.PKCS7)</code> executes PC-1, parity drop, all 16 Feistel rounds inside .NET.',
            '<code>BenchmarkService.cs</code> reports <code>KeySizeBits = 56</code> for DES.'
          ]
        )}

        ${renderQuiz('m4', {
          question: 'Inside DES F(R, K), which component provides non-linear Confusion?',
          options: ['Expansion (E-box)', 'The 8 S-boxes (48 -> 32 bits)', 'Initial Permutation (IP)'],
          correct: 1,
          explain: 'The 8 S-boxes perform non-linear 6-to-4 bit substitution, which is the core Confusion step in DES.'
        })}
      </div>
    `;
  }

  // ---------- MODULE 5: CBC vs ECB Side by Side ----------
  function renderModule5() {
    // 3-block message: Block 1 == Block 2 ("SECURE_BLOCK_01!") and Block 3 ("END_MESSAGE" + 5x 0x05) = 48 bytes = 3 exact AES blocks
    const pStr = 'SECURE_BLOCK_01!SECURE_BLOCK_01!END_MESSAGE';
    const data = new TextEncoder().encode(pStr); // 43 bytes -> PKCS7 pads 5 bytes (0x05) -> 48 bytes = 3 blocks!
    const keyHex = state.m5.variant === 'AES256'
      ? '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'
      : '2b7e151628aed2a6abf7158809cf4f3c';
    const ivHex = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
    const key = A.hexToBytes(keyHex);
    const iv = A.hexToBytes(ivHex);

    const cbc = A.cbcEncryptWithTrace(data, key, iv, 16, A.aesEncryptBlock);
    const ecb = A.ecbEncryptWithTrace(data, key, 16, A.aesEncryptBlock);
    const step = state.m5.step; // 0..2 (3 blocks)
    const blkCbc = cbc.blocks[step];
    const blkEcb = ecb.blocks[step];

    const ecbEqual = A.bytesToHex(ecb.blocks[0].cipher) === A.bytesToHex(ecb.blocks[1].cipher);
    const cbcDiff = A.bytesToHex(cbc.blocks[0].cipher) !== A.bytesToHex(cbc.blocks[1].cipher);

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 5: CBC Chaining vs ECB (Real AES on a 3-Block Message)</h2>
          <span class="badge badge-theory">[THEORY] + [LIBRARY]</span>
        </div>

        <div class="controls-row">
          <button type="button" class="btn ${state.m5.variant === 'AES256' ? 'btn-primary' : 'btn-secondary'}" data-m5-var="AES256">AES-256 (Project Default)</button>
          <button type="button" class="btn ${state.m5.variant === 'AES128' ? 'btn-primary' : 'btn-secondary'}" data-m5-var="AES128">AES-128</button>
          <span style="flex:1;"></span>
          <button type="button" class="btn btn-secondary" data-step="m5:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Block ${step + 1} / 3</span>
          <button type="button" class="btn btn-primary" data-step="m5:1" ${step === 2 ? 'disabled' : ''}>Next</button>
        </div>

        <div class="visual-stage">
          <div style="font-size:0.86rem;margin-bottom:8px;">
            <div><strong>3-Block Padded Input (43B + 5B PKCS7 <code>0x05</code> = 48B):</strong></div>
            <div>Block 1 = <code>"SECURE_BLOCK_01!"</code> &nbsp;|&nbsp; Block 2 = <code>"SECURE_BLOCK_01!"</code> (IDENTICAL!) &nbsp;|&nbsp; Block 3 = <code>"END_MESSAGE" + 5x 0x05</code></div>
            <div><strong>Random IV:</strong> <code>${ivHex}</code></div>
          </div>

          <div class="paper-program">
            <div class="pp-col" style="background:#fef2f2;border-color:#b91c1c;">
              <h4>ECB Mode (WEAK — Leaks Repeated Blocks)</h4>
              ${ecb.blocks.map((b, i) => `
                <div style="padding:6px;margin-bottom:6px;border-radius:6px;border:2px solid ${i === step ? '#0f172a' : '#cbd5e1'};background:#fff;">
                  <strong>Block ${b.index}:</strong> P${b.index} = <code>${A.bytesToHex(b.plain).slice(0, 16)}...</code><br>
                  &rarr; C${b.index} = <code style="color:#b91c1c;font-weight:700;">${A.bytesToHex(b.cipher)}</code>
                </div>
              `).join('')}
              <div class="pill-box pill-bad">C1 === C2? ${ecbEqual ? 'YES (Pattern leaked!)' : 'No'}</div>
            </div>

            <div class="pp-col" style="background:#f0fdf4;border-color:#15803d;">
              <h4>CBC Mode (SECURE — Used in AesService &amp; DesService)</h4>
              ${cbc.blocks.map((b, i) => `
                <div style="padding:6px;margin-bottom:6px;border-radius:6px;border:2px solid ${i === step ? '#0f172a' : '#cbd5e1'};background:#fff;">
                  <strong>Block ${b.index}:</strong> P${b.index} XOR ${i === 0 ? 'IV' : 'C' + i} = <code>${A.bytesToHex(b.xored).slice(0, 16)}...</code><br>
                  &rarr; C${b.index} = <code style="color:#15803d;font-weight:700;">${A.bytesToHex(b.cipher)}</code>
                </div>
              `).join('')}
              <div class="pill-box pill-ok">C1 !== C2? ${cbcDiff ? 'YES (Completely different!)' : 'No'}</div>
            </div>
          </div>

          <div style="margin-top:8px;padding:8px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;font-size:0.86rem;">
            <strong>Highlighted Block ${step + 1}:</strong>
            CBC computes <code>E_K(P${step + 1} XOR ${step === 0 ? 'IV' : 'C' + step}) = ${A.bytesToHex(blkCbc.cipher)}</code>,
            whereas ECB computes <code>E_K(P${step + 1}) = ${A.bytesToHex(blkEcb.cipher)}</code>.
          </div>
        </div>

        <p class="ar-explain" dir="rtl">البلوك الأول والبلوك التاني متطابقين تماماً (<code>SECURE_BLOCK_01!</code>). في وضع <strong>ECB</strong> طلعوا نفس الـ Ciphertext بالظبط! أما في وضع <strong>CBC</strong> (اللي مشروعنا بيستخدمه)، أول بلوك اتعمله XOR مع الـ IV العشوائي، وتاني بلوك اتعمله XOR مع C1، فطلعوا مختلفين تماماً ومفيش أي نمط اتسرب.</p>

        ${renderPaperProgram(
          [
            'ECB: <code>C_i = E_K(P_i)</code> — identical plaintext blocks yield identical ciphertext blocks.',
            'CBC: <code>C_1 = E_K(P_1 &oplus; IV)</code>, <code>C_i = E_K(P_i &oplus; C_{i-1})</code> — hides all block repetition.'
          ],
          [
            '<code>AesService.cs</code> &amp; <code>DesService.cs</code> generate a fresh random <code>iv</code> via <code>RandomNumberGenerator.GetBytes</code>.',
            'Then they call <code>EncryptCbc(data, iv, PaddingMode.PKCS7)</code> — never ECB.'
          ]
        )}

        ${renderQuiz('m5', {
          question: 'In CBC mode, what is XORed with Plaintext Block 2 (P2) before encryption?',
          options: ['The same IV used for Block 1', 'Ciphertext Block 1 (C1)', 'Plaintext Block 1 (P1)'],
          correct: 1,
          explain: 'In CBC, each block Pi is XORed with the previous ciphertext block C_{i-1} (only P1 uses the IV).'
        })}
      </div>
    `;
  }

  // ---------- MODULE 6: HMAC Verification & Bit Tampering ----------
  const M6_STEPS = [
    { title: '1. Receive .enc File & Password', ar: 'المستخدم بيبعت ملف الـ .enc (مثلاً 81 بايت لملف 5 بايت AES) مع كلمة السر.' },
    { title: '2. Header & Length Check (Resolver + Service)', ar: 'أولاً بنتأكد من byte[0] (1 أو 2) والطول (>= 81 لـ AES أو >= 65 لـ DES). لو باظوا بنرمي CorruptedFileException (HTTP 422).' },
    { title: '3. Derive Keys via PBKDF2 + Compute HMAC', ar: 'بنستخرج الـ Salt من الملف ونشتق HmacKey من الباسورد، ونحسب HMACSHA256 على الـ body = [Algo][Salt][IV][Ciphertext].' },
    { title: '4. FixedTimeEquals Check & Outcome', ar: 'بنقارن computedHmac مع storedHmac في زمن ثابت (FixedTimeEquals) قبل فك التشفير!' }
  ];

  function renderModule6() {
    const baseEnc = A.hexToBytes(REAL_AES_5B_HEX); // 81 bytes
    const bodyLen = baseEnc.length - 32; // 49 bytes
    // Real derived hmacKey for password "TestPass123" and salt baseEnc[1..17] (precomputed from real run)
    // We compute a real JS simulation key via sha256("TestPass123"+salt) vs sha256("WrongPass"+salt) OR for real bytes show real comparison!
    // Even better: let's use real HMAC-SHA256 with a demo hmacKey = sha256("TestPass123|" + hex(salt)) on a live 81-byte packet so tamper/wrongpass both recompute REAL HMACs!
    const encDemo = new Uint8Array(baseEnc);
    const salt = encDemo.slice(1, 17);
    const rightHmacKey = A.sha256(new TextEncoder().encode('TestPass123:' + A.bytesToHex(salt)));
    const validMac = A.hmacSha256(rightHmacKey, encDemo.slice(0, bodyLen));
    encDemo.set(validMac, bodyLen);

    let usedHmacKey = rightHmacKey;
    let outcome = { status: '200 OK', ex: 'None (DecryptCbc runs!)', cls: 'pill-ok', match: true };
    if (state.m6.scenario === 'tamper_ct') {
      encDemo[35] ^= 0x01; // flip 1 bit in ciphertext!
      outcome = { status: 'HTTP 400 Bad Request', ex: 'WrongPasswordException("Wrong password or the file was modified")', cls: 'pill-bad', match: false };
    } else if (state.m6.scenario === 'wrong_pw') {
      usedHmacKey = A.sha256(new TextEncoder().encode('WrongPass:' + A.bytesToHex(salt)));
      outcome = { status: 'HTTP 400 Bad Request', ex: 'WrongPasswordException("Wrong password or the file was modified")', cls: 'pill-bad', match: false };
    } else if (state.m6.scenario === 'tamper_hdr') {
      encDemo[0] = 0x68; // 'h' -> unknown algorithm byte
      outcome = { status: 'HTTP 422 Unprocessable Entity', ex: 'CorruptedFileException("Unknown encryption algorithm in file header.")', cls: 'pill-bad', match: false };
    }

    const computedMac = A.hmacSha256(usedHmacKey, encDemo.slice(0, bodyLen));
    const storedMac = encDemo.slice(bodyLen);
    const eq = state.m6.scenario !== 'tamper_hdr' && A.fixedTimeEquals(computedMac, storedMac);
    const step = state.m6.step;

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 6: HMAC Verification &amp; Bit-Tamper Simulator</h2>
          <span class="badge badge-code">[CODE] + [LIBRARY]</span>
        </div>

        <div class="controls-row">
          <button type="button" class="btn ${state.m6.scenario === 'valid' ? 'btn-primary' : 'btn-secondary'}" data-m6-sc="valid">Valid Password &amp; File</button>
          <button type="button" class="btn ${state.m6.scenario === 'tamper_ct' ? 'btn-danger' : 'btn-secondary'}" data-m6-sc="tamper_ct">Flip 1 Bit in Ciphertext</button>
          <button type="button" class="btn ${state.m6.scenario === 'wrong_pw' ? 'btn-danger' : 'btn-secondary'}" data-m6-sc="wrong_pw">Wrong Password</button>
          <button type="button" class="btn ${state.m6.scenario === 'tamper_hdr' ? 'btn-danger' : 'btn-secondary'}" data-m6-sc="tamper_hdr">Corrupt byte[0] Header</button>
        </div>

        <div class="controls-row">
          <button type="button" class="btn btn-secondary" data-step="m6:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Step ${step + 1} / ${M6_STEPS.length}: ${esc(M6_STEPS[step].title)}</span>
          <button type="button" class="btn btn-primary" data-step="m6:1" ${step === M6_STEPS.length - 1 ? 'disabled' : ''}>Next</button>
        </div>

        <div class="visual-stage">
          <table class="data-table">
            <tr><th>Header byte[0]</th><td><code>0x${encDemo[0].toString(16).padStart(2, '0')}</code> ${state.m6.scenario === 'tamper_hdr' ? '<span class="pill-box pill-bad">Invalid! Not 1 or 2 -> Stops at Step 2 (422)</span>' : '<span class="pill-box pill-ok">Valid (AES = 0x01)</span>'}</td></tr>
            <tr><th>Body[35] (Ciphertext byte)</th><td><code>0x${encDemo[35].toString(16).padStart(2, '0')}</code> ${state.m6.scenario === 'tamper_ct' ? '<span class="pill-box pill-bad">1 bit flipped!</span>' : ''}</td></tr>
            <tr><th>Stored HMAC (32B)</th><td><code>${A.bytesToHex(storedMac)}</code></td></tr>
            <tr><th>Computed HMAC (32B)</th><td><code>${state.m6.scenario === 'tamper_hdr' ? '(Not reached — rejected by Resolver)' : A.bytesToHex(computedMac)}</code></td></tr>
            <tr><th>FixedTimeEquals Result</th><td>${step >= 3 ? `<span class="pill-box ${outcome.cls}">${eq ? 'TRUE -> DecryptCbc runs' : 'FALSE -> DecryptCbc NEVER called!'}</span>` : '<em>Step through to Step 4 to see comparison...</em>'}</td></tr>
            <tr><th>HTTP Response &amp; Exception</th><td>${step >= 3 ? `<strong>${esc(outcome.status)}</strong> — <code>${esc(outcome.ex)}</code>` : '<em>Pending...</em>'}</td></tr>
          </table>
        </div>

        <p class="ar-explain" dir="rtl">${M6_STEPS[step].ar}</p>

        ${renderPaperProgram(
          [
            'Encrypt-then-MAC verifies <code>HMAC(HmacKey, Header || Ciphertext)</code> before decrypting.',
            'A wrong password yields a different <code>HmacKey</code>; a modified file changes the input bytes. Both fail MAC verification identically, preventing Padding Oracle attacks.'
          ],
          [
            '<code>CryptoServiceResolver</code> throws <code>CorruptedFileException</code> (HTTP <code>422</code>) if <code>byte[0]</code> is not <code>1</code> or <code>2</code>.',
            '<code>AesService.Decrypt</code> / <code>DesService.Decrypt</code> checks <code>CryptographicOperations.FixedTimeEquals(computedHmac, storedHmac)</code> and throws <code>WrongPasswordException</code> (HTTP <code>400</code>) BEFORE <code>DecryptCbc</code>.'
          ]
        )}

        ${renderQuiz('m6', {
          question: 'If an attacker flips 1 bit inside the ciphertext of a valid .enc file, what HTTP status and exception does our API return?',
          options: ['422 CorruptedFileException', '400 WrongPasswordException ("Wrong password or the file was modified")', '500 Internal Server Error'],
          correct: 1,
          explain: 'The header and length are still valid, so it reaches FixedTimeEquals, which fails and throws WrongPasswordException -> HTTP 400.'
        })}
      </div>
    `;
  }

  // ---------- MODULE 7: Brute-Force Chart (Log Scale) ----------
  const M7_STEPS = [
    { title: '1. Exponential Keyspace (2^N)', ar: 'كل بت زيادة في المفتاح بيضاعف عدد الاحتمالات x2! الفرق بين 56 بت و 256 بت مش x4.5 — ده فرق فلكي على مقياس لوغاريتمي (Log Scale).' },
    { title: '2. DES (56-bit) — Broken in Hours', ar: 'مفتاح DES الفعلي 56 بت يعني 7.2 × 10^16 احتمال. لو مهاجم عنده ASIC بيجرب 10^12 مفتاح/ثانية، بيكسره في ~10 ساعات بس!' },
    { title: '3. AES-128 & AES-256 — Unbreakable', ar: 'حتى لو جبت أسرع سوبر كمبيوتر وجرب 10^18 مفتاح/ثانية، كسر AES-256 (المستخدم في مشروعنا) هياخد ~10^51 سنة — أطول من عمر الكون بمليارات المليارات من المرات!' }
  ];

  function renderModule7() {
    const rate = Math.pow(10, state.m7.ratePow);
    const des = A.calcBruteForce(56, rate);
    const aes128 = A.calcBruteForce(128, rate);
    const aes256 = A.calcBruteForce(256, rate);
    const rows = [
      { label: 'DES (56-bit)', bits: 56, res: des, color: '#b91c1c', status: 'INSECURE' },
      { label: 'AES-128 (128-bit)', bits: 128, res: aes128, color: '#15803d', status: 'SECURE' },
      { label: 'AES-256 (256-bit, Project)', bits: 256, res: aes256, color: '#1d4ed8', status: 'SECURE (Project)' }
    ];
    const maxLog = 80; // > log10(2^256) ~= 77.1
    const step = state.m7.step;

    const barsSvg = rows.map((r, i) => {
      const y = 24 + i * 56;
      const w = Math.max(12, (r.res.log10Total / maxLog) * 580);
      return `
        <g>
          <text x="10" y="${y + 18}" font-size="13" font-weight="700" fill="#0f172a">${esc(r.label)}</text>
          <rect x="200" y="${y}" width="${w.toFixed(1)}" height="28" rx="5" fill="${r.color}" />
          <text x="${208 + w}" y="${y + 19}" font-size="12" font-weight="700" fill="#0f172a">2^${r.bits} (${r.res.totalKeysLabel})</text>
        </g>
      `;
    }).join('');

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 7: Brute-Force Resistance (Log Scale: 2<sup>56</sup> vs 2<sup>128</sup> vs 2<sup>256</sup>)</h2>
          <span class="badge badge-theory">[THEORY]</span>
        </div>

        <div class="controls-row">
          <label for="m7-rate" style="font-weight:700;">Assumed attacker speed:</label>
          <select id="m7-rate">
            <option value="9" ${state.m7.ratePow === 9 ? 'selected' : ''}>10^9 keys/sec (1 billion/sec — fast GPU)</option>
            <option value="12" ${state.m7.ratePow === 12 ? 'selected' : ''}>10^12 keys/sec (1 trillion/sec — custom ASIC rig)</option>
            <option value="18" ${state.m7.ratePow === 18 ? 'selected' : ''}>10^18 keys/sec (1 quintillion/sec — hypothetical mega-cluster)</option>
          </select>
          <span style="flex:1;"></span>
          <button type="button" class="btn btn-secondary" data-step="m7:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Step ${step + 1} / ${M7_STEPS.length}</span>
          <button type="button" class="btn btn-primary" data-step="m7:1" ${step === M7_STEPS.length - 1 ? 'disabled' : ''}>Next</button>
        </div>

        <div class="visual-stage">
          <div style="font-size:0.88rem;margin-bottom:6px;">
            <strong>Assumed rate:</strong> <code>10^${state.m7.ratePow}</code> guesses/sec &bull;
            <strong>Scale:</strong> Log<sub>10</sub>(Keyspace) (each +10 on axis = 10,000,000,000&times; more keys!)
          </div>
          <svg viewBox="0 0 920 205" width="920" height="205" role="img" aria-label="Log-scale brute-force comparison">
            ${barsSvg}
            <line x1="200" y1="185" x2="780" y2="185" stroke="#475569" stroke-width="1.5" />
            <text x="200" y="200" font-size="11" fill="#475569">10^0</text>
            <text x="345" y="200" font-size="11" fill="#475569">10^20</text>
            <text x="490" y="200" font-size="11" fill="#475569">10^40</text>
            <text x="635" y="200" font-size="11" fill="#475569">10^60</text>
            <text x="765" y="200" font-size="11" fill="#475569">10^80</text>
          </svg>

          <table class="data-table">
            <thead><tr><th>Cipher</th><th>Keyspace (2^N)</th><th>Avg Guesses (2^(N-1))</th><th>Avg Time @ 10^${state.m7.ratePow}/s</th><th>Security Verdict</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr><td>${esc(r.label)}</td><td><code>2^${r.bits}</code> (${r.res.totalKeysLabel})</td><td><code>2^${r.bits - 1}</code></td><td><strong>${esc(r.res.durationLabel)}</strong></td><td>${esc(r.status)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>

        <p class="ar-explain" dir="rtl">${M7_STEPS[step].ar}</p>

        ${renderPaperProgram(
          [
            'Brute-force average cost is <code>2^(k-1) / guesses_per_second</code>.',
            'DES (56 effective bits) has only <code>7.2 &times; 10^16</code> keys; AES-256 has <code>1.15 &times; 10^77</code>.'
          ],
          [
            '<code>BenchmarkService.cs</code> returns <code>KeySizeBits = 256</code> for AES and <code>56</code> for DES.',
            '<code>frontend/src/tabs/CompareTab.jsx</code> shows: <em>"DES has only 56 effective key bits, so AES is preferred."</em>'
          ]
        )}

        ${renderQuiz('m7', {
          question: 'At 10^12 guesses/sec, roughly how long does an average brute-force attack take against DES (56-bit)?',
          options: ['~10 hours', '~10,000 years', '~10^51 years'],
          correct: 0,
          explain: '2^55 / 10^12 ~= 3.6 x 10^16 / 10^12 = 36,000 seconds ~= 10 hours!'
        })}
      </div>
    `;
  }

  // ---------- MODULE 8: Collapsible Mind Map ----------
  function renderTreeNode(node, path) {
    const hasKids = node.children && node.children.length > 0;
    const isCollapsed = !!state.m8.collapsed[path];
    const badgeCls = node.tag === 'theory' ? 'badge-theory' : node.tag === 'lib' ? 'badge-lib' : 'badge-code';
    const tagTxt = node.tag === 'theory' ? '[THEORY]' : node.tag === 'lib' ? '[LIBRARY]' : '[CODE]';
    const hl = state.m8.step > 0 && path.startsWith('0.' + (state.m8.step - 1));
    return `
      <li class="tree-node">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;${hl ? 'background:#fef08a;padding:3px 6px;border-radius:6px;' : ''}">
          ${hasKids ? `<button type="button" class="tree-toggle" data-tree-toggle="${path}">${isCollapsed ? '+' : '&minus;'}</button>` : '<span style="display:inline-block;width:24px;text-align:center;">&bull;</span>'}
          <span style="font-weight:${hasKids ? '700' : '500'};">${esc(node.label)}</span>
          <span class="badge ${badgeCls}" style="padding:1px 6px;font-size:0.75rem;">${tagTxt}</span>
        </div>
        ${hasKids && !isCollapsed ? `<ul>${node.children.map((c, idx) => renderTreeNode(c, `${path}.${idx}`)).join('')}</ul>` : ''}
      </li>
    `;
  }

  function renderModule8() {
    const branchCount = MINDMAP_TREE.children.length;
    const step = state.m8.step;
    const branchNames = ['All Branches', ...MINDMAP_TREE.children.map(c => c.label)];
    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 8: Interactive Collapsible Project Mind Map</h2>
          <span class="badge badge-code">[CODE] + [THEORY] + [LIBRARY]</span>
        </div>

        <div class="controls-row">
          <button type="button" class="btn btn-secondary" id="m8-expand">Expand All</button>
          <button type="button" class="btn btn-secondary" id="m8-collapse">Collapse All</button>
          <span style="flex:1;"></span>
          <button type="button" class="btn btn-secondary" data-step="m8:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Focus ${step + 1} / ${branchCount + 1}: ${esc(branchNames[step].slice(0, 32))}</span>
          <button type="button" class="btn btn-primary" data-step="m8:1" ${step === branchCount ? 'disabled' : ''}>Next</button>
        </div>

        <div class="visual-stage tree-root">
          <ul style="list-style:none;padding-left:0;border-left:0;margin:0;">
            ${renderTreeNode(MINDMAP_TREE, '0')}
          </ul>
        </div>

        <p class="ar-explain" dir="rtl">دي نفس شجرة <code>MINDMAP.md</code> بس تفاعلية. اضغط <code>+</code> أو <code>&minus;</code> لفتح أو قفل أي فرع، أو استخدم Next/Back للمرور على الـ 7 فروع الرئيسية للمشروع قبل الامتحان.</p>

        ${renderPaperProgram(
          [
            'Links Theory (CBC, PKCS7, PBKDF2, HMAC, AES-256 vs DES, Brute Force, Nmap) with Engineering.',
            'Shows clearly what lives in theory vs implementation.'
          ],
          [
            'Mirrors <code>study/MINDMAP.md</code> across all layers: React SPA, <code>CryptoController</code>, Services, <code>.NET</code> library, Docker, and real test runs.'
          ]
        )}

        ${renderQuiz('m8', {
          question: 'Why does the mind map mention "8x PBKDF2 on /compare"?',
          options: [
            'Compare runs PBKDF2 8 times per block',
            'BenchmarkService runs warm-up (Encrypt+Decrypt) + timed (Encrypt+Decrypt) for BOTH AES and DES = 8 calls',
            'DES requires 8 iterations of PBKDF2'
          ],
          correct: 1,
          explain: '4 operations for AES (warmup enc/dec + timed enc/dec) + 4 for DES = 8 PBKDF2 calls per /compare request.'
        })}
      </div>
    `;
  }

  // ---------- MODULE 9: Real 5-Byte Example Annotated ----------
  function renderModule9() {
    const isAes = state.m9.algo === 'AES';
    const hex = isAes ? REAL_AES_5B_HEX : REAL_DES_5B_HEX;
    const bytes = A.hexToBytes(hex);
    const ivLen = isAes ? 16 : 8;
    const ctLen = isAes ? 16 : 8;

    const ranges = [
      { id: 'algo', name: 'Algorithm ID', start: 0, end: 0, cls: 'seg-algo', desc: `0x0${isAes ? '1' : '2'} = AlgorithmType.${isAes ? 'AES' : 'DES'} (1 byte)` },
      { id: 'salt', name: 'Random Salt', start: 1, end: 16, cls: 'seg-salt', desc: '16 random bytes passed to PBKDF2 (100,000 iterations, SHA-256)' },
      { id: 'iv', name: 'Random IV', start: 17, end: 16 + ivLen, cls: 'seg-iv', desc: `${ivLen} random bytes used for CBC XOR on Block 1` },
      { id: 'ct', name: 'Ciphertext', start: 17 + ivLen, end: 16 + ivLen + ctLen, cls: 'seg-data', desc: `${ctLen} bytes encrypting "hello" (5B) + PKCS7 pad (${ctLen - 5}x 0x0${(ctLen - 5).toString(16).toUpperCase()})` },
      { id: 'hmac', name: 'HMAC-SHA256', start: 17 + ivLen + ctLen, end: bytes.length - 1, cls: 'seg-hmac', desc: `32 bytes computed over bytes [0..${16 + ivLen + ctLen}]` }
    ];

    const step = state.m9.step; // 0..4 matches ranges
    const activeRange = ranges[step];

    function getByteClass(idx) {
      for (const r of ranges) {
        if (idx >= r.start && idx <= r.end) return r;
      }
      return ranges[0];
    }

    const hexGrid = Array.from(bytes, (b, idx) => {
      const r = getByteClass(idx);
      const isFocused = r.id === activeRange.id;
      return `<span class="hex-byte ${r.cls}" data-m9-byte="${idx}" style="${isFocused ? 'outline:2.5px solid #0f172a;font-weight:700;' : 'opacity:0.6;'}">${b.toString(16).padStart(2, '0')}</span>`;
    }).join('');

    return `
      <div class="module-card">
        <div class="module-header">
          <h2>Module 9: Real 5-Byte File Run (<code>"hello"</code>) — Byte-by-Byte Annotated</h2>
          <span class="pill-box pill-ok">FROM A REAL RUN</span>
        </div>

        <div class="controls-row">
          <button type="button" class="btn ${isAes ? 'btn-primary' : 'btn-secondary'}" data-m9-algo="AES">Real AES Run (81 bytes)</button>
          <button type="button" class="btn ${!isAes ? 'btn-primary' : 'btn-secondary'}" data-m9-algo="DES">Real DES Run (65 bytes)</button>
          <span style="flex:1;"></span>
          <button type="button" class="btn btn-secondary" data-step="m9:-1" ${step === 0 ? 'disabled' : ''}>Back</button>
          <span class="step-indicator">Region ${step + 1} / ${ranges.length}: ${esc(activeRange.name)}</span>
          <button type="button" class="btn btn-primary" data-step="m9:1" ${step === ranges.length - 1 ? 'disabled' : ''}>Next</button>
        </div>

        <div class="visual-stage">
          <div style="margin-bottom:8px;font-size:0.88rem;font-weight:600;color:#92400e;">
            Captured from a real run of <code>POST /api/crypto/encrypt</code> with <code>"hello"</code> (5 bytes: <code>68 65 6c 6c 6f</code>).
            <em>Note: Salt and IV change on every single run!</em>
          </div>

          <div class="hex-dump">${hexGrid}</div>

          <div style="margin-top:12px;padding:10px;background:#fff;border:2px solid #0f172a;border-radius:6px;">
            <strong>${esc(activeRange.name)} (bytes [${activeRange.start}..${activeRange.end}]):</strong>
            ${esc(activeRange.desc)}<br>
            <code>${formatBytesHex(bytes.slice(activeRange.start, activeRange.end + 1))}</code>
          </div>
        </div>

        <p class="ar-explain" dir="rtl">البايتات دي حقيقية 100% (<strong>from a real run</strong>) من تشفير ملف <code>"hello"</code> (5 بايت) بـ ${isAes ? 'AES (81 بايت)' : 'DES (65 بايت)'}. تقدر تدوس على أي بايت أو تستخدم Next/Back عشان تشوف مكانه ووظيفته. ولو شغلت المشروع تاني بنفس الملف ونفس الباسورد، أول بايت (<code>0x0${isAes ? '1' : '2'}</code>) هيفضل ثابت لكن الـ Salt والـ IV (وبالتالي الـ Ciphertext والـ HMAC) هيتغيروا بالكامل!</p>

        ${renderPaperProgram(
          [
            'Plaintext <code>"hello"</code> = 5 bytes &rarr; PKCS7 adds 11 bytes of <code>0x0B</code> (AES) or 3 bytes of <code>0x03</code> (DES).',
            'Fresh Salt + IV guarantee semantic security (different ciphertext on every encryption).'
          ],
          [
            '<code>AesService.Encrypt</code> produced <code>81 bytes</code>; <code>DesService.Encrypt</code> produced <code>65 bytes</code>.',
            'Click any byte above to inspect offsets matching <code>AesService.cs</code> lines 72–80.'
          ]
        )}

        ${renderQuiz('m9', {
          question: 'If you encrypt the exact same 5-byte "hello" file again with the exact same password, which bytes stay identical?',
          options: [
            'All 81 bytes stay identical',
            'Only byte[0] (Algorithm ID = 0x01 or 0x02) stays the same; Salt, IV, Ciphertext, and HMAC all change',
            'Salt stays the same while IV changes'
          ],
          correct: 1,
          explain: 'Both Salt and IV are freshly generated with RandomNumberGenerator.GetBytes on every call, so bytes [1..end] all change.'
        })}
      </div>
    `;
  }

  // ---------- Render & Event Wiring ----------
  const RENDERERS = {
    1: renderModule1,
    2: renderModule2,
    3: renderModule3,
    4: renderModule4,
    5: renderModule5,
    6: renderModule6,
    7: renderModule7,
    8: renderModule8,
    9: renderModule9
  };

  const MAX_STEPS = {
    m1: () => M1_FLOWS[state.m1.mode].length - 1,
    m2: () => M2_STEPS.length - 1,
    m3: () => {
      const v = M3_VARIANTS[state.m3.variant];
      return A.aesEncryptBlockWithTrace(A.hexToBytes(v.ptHex), A.hexToBytes(v.keyHex)).steps.length - 1;
    },
    m4: () => 17,
    m5: () => 2,
    m6: () => M6_STEPS.length - 1,
    m7: () => M7_STEPS.length - 1,
    m8: () => MINDMAP_TREE.children.length,
    m9: () => 4
  };

  function renderNav() {
    const nav = document.getElementById('module-nav');
    nav.innerHTML = MODULES.map(m => `
      <button type="button" class="nav-btn ${state.activeModule === m.id ? 'active' : ''}" data-mod="${m.id}">
        ${esc(m.title)}
      </button>
    `).join('');
  }

  function renderApp() {
    renderNav();
    const root = document.getElementById('app-root');
    root.innerHTML = RENDERERS[state.activeModule]();
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-m9-byte]');
    if (!t) return;

    if (t.id === 'print-btn') {
      window.print();
      return;
    }

    if (t.dataset.mod) {
      state.activeModule = Number(t.dataset.mod);
      renderApp();
      return;
    }

    if (t.dataset.step) {
      const [m, delta] = t.dataset.step.split(':');
      const max = MAX_STEPS[m]();
      state[m].step = Math.max(0, Math.min(max, state[m].step + Number(delta)));
      renderApp();
      return;
    }

    if (t.dataset.m1Mode) {
      state.m1.mode = t.dataset.m1Mode;
      state.m1.step = 0;
      renderApp();
      return;
    }

    if (t.dataset.m2Preset !== undefined) {
      state.m2.size = Number(t.dataset.m2Preset);
      renderApp();
      return;
    }

    if (t.dataset.m3Jump !== undefined) {
      state.m3.step = Number(t.dataset.m3Jump);
      renderApp();
      return;
    }

    if (t.dataset.m4Jump !== undefined) {
      state.m4.step = Number(t.dataset.m4Jump);
      renderApp();
      return;
    }

    if (t.dataset.m5Var) {
      state.m5.variant = t.dataset.m5Var;
      renderApp();
      return;
    }

    if (t.dataset.m6Sc) {
      state.m6.scenario = t.dataset.m6Sc;
      state.m6.step = 3;
      renderApp();
      return;
    }

    if (t.dataset.treeToggle) {
      const p = t.dataset.treeToggle;
      state.m8.collapsed[p] = !state.m8.collapsed[p];
      renderApp();
      return;
    }

    if (t.id === 'm8-expand') {
      state.m8.collapsed = {};
      renderApp();
      return;
    }

    if (t.id === 'm8-collapse') {
      state.m8.collapsed['0'] = true;
      MINDMAP_TREE.children.forEach((_, idx) => { state.m8.collapsed[`0.${idx}`] = true; });
      renderApp();
      return;
    }

    if (t.dataset.m9Algo) {
      state.m9.algo = t.dataset.m9Algo;
      state.m9.step = 0;
      renderApp();
      return;
    }

    if (t.dataset.m9Byte !== undefined) {
      const idx = Number(t.dataset.m9Byte);
      const isAes = state.m9.algo === 'AES';
      const ivLen = isAes ? 16 : 8;
      const ctLen = isAes ? 16 : 8;
      if (idx === 0) state.m9.step = 0;
      else if (idx <= 16) state.m9.step = 1;
      else if (idx <= 16 + ivLen) state.m9.step = 2;
      else if (idx <= 16 + ivLen + ctLen) state.m9.step = 3;
      else state.m9.step = 4;
      renderApp();
      return;
    }

    if (t.dataset.quizMod) {
      state.quizAnswers[t.dataset.quizMod] = Number(t.dataset.quizIdx);
      renderApp();
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'm2-slider' || t.id === 'm2-num') {
      const val = Math.max(0, Math.min(52428800, Math.floor(Number(t.value) || 0)));
      state.m2.size = val;
      renderApp();
      const focusEl = document.getElementById(t.id);
      if (focusEl && t.id === 'm2-num') {
        focusEl.focus();
      }
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'm3-variant') {
      state.m3.variant = t.value;
      state.m3.step = 0;
      renderApp();
    } else if (t.id === 'm7-rate') {
      state.m7.ratePow = Number(t.value);
      renderApp();
    }
  });

  renderApp();
})();
