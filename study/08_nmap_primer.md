# 08 — ملخص Nmap للامتحان الشفوي (خارج المشروع — تبع منهج Network Security)

> **تنبيه مهم جداً:** **Nmap مش جزء من كود مشروعنا!** الملف ده مراجعة سريعة لمنهج مادة **Network Security** لأن الممتحن غالباً هيسألك عن علاقة النماب بأمان السيرفر والبورتات المفتوحة في المشروع.

## Top 10 Must-Know Points

1. `[THEORY]` **Nmap (Network Mapper)** أداة **Network Discovery** و **Security Auditing** بتكتشف الأجهزة الشغالة على الشبكة، والبورتات المفتوحة، والخدمات وإصداراتها، ونظام التشغيل.
2. `[THEORY]` Nmap بيشتغل على مرحلتين رئيسيتين: **Host Discovery** (معرفة الأجهزة الحية زي Ping sweep `-sn`) ثم **Port Scanning** (إرسال Packets للبورتات وتحليل الردود).
3. `[THEORY]` أشهر 3 حالات للبورت في Nmap (من أصل 6): **`open`** (في برنامج سامع وبيقبل اتصال)، **`closed`** (الجهاز شغال وبيرد بـ `RST` بس مفيش برنامج سامع)، **`filtered`** (Firewall مانع الحزمة ومفيش رد أو بيرد ICMP unreachable).
4. `[THEORY]` أسرع وأشهر فحص هو **TCP SYN Scan (`-sS`)** أو **Half-Open Scan**: بيبعت `SYN`، لو جاله `SYN/ACK` يعرف إنه `open` ويبعت `RST` فوراً من غير ما يكمل الـ **3-way handshake** (بيحتاج `root`/Administrator).
5. `[THEORY]` لو معندكش صلاحيات Admin، Nmap بيستخدم **TCP Connect Scan (`-sT`)** اللي بيكمل الـ 3-way handshake (`SYN -> SYN/ACK -> ACK -> RST/FIN`) عبر نظام التشغيل، وده أبطأ وأسهل يتسجل في الـ Logs.
6. `[THEORY]` **UDP Scan (`-sU`)** أبطأ وأصعب من TCP لأن UDP **connectionless**؛ لو البورت `open` غالباً السيرفيس مش هترد، ولو `closed` بيرد `ICMP Port Unreachable` (لو الـ Firewall قافل ICMP يبان `open|filtered`).
7. `[THEORY]` فحص الخدمات والإصدارات **Version Detection (`-sV`)** بيعمل **Banner Grabbing** ويبعت Probes عشان يعرف البرنامج وإصداره بالظبط (مثلاً `nginx 1.x` أو `Kestrel`) عشان نعرف لو ليه ثغرات (**CVEs**).
8. `[THEORY]` فحص نظام التشغيل **OS Detection (`-O`)** بيعتمد على **TCP/IP Stack Fingerprinting** (بيحلل اختلافات زي TTL, Window Size, TCP Options في ردود الجهاز).
9. `[THEORY]` كل بورت `open` بيمثل جزء من الـ **Attack Surface** (سطح الهجوم): لو خدمة ملهاش لازمة مفتوحة أو عليها ثغرة أو واجهة إدارة مكشوفة، المهاجم يقدر يستغلها.
10. `[THEORY]` + `[CODE]` لو عملنا Nmap على جهاز مشغل مشروعنا بـ Docker (`docker-compose.yml`): هيشوف بورت **`3000`** (`open`, Nginx بيقدم React) وبورت **`8080`** (`open`, Kestrel ASP.NET Core API و Swagger).

---

## 1. إزاي Nmap بيشتغل؟ (How Nmap Works)

1. `[THEORY]` **Target Enumeration & DNS:** يحول الـ IP/CIDR/Hostname لعناوين IP (مثلاً `192.168.1.0/24`).
2. `[THEORY]` **Host Discovery (`-sn` للping بس):** يتأكد مين الأجهزة الشغالة (بـ ICMP Echo, TCP SYN على بورت 443/80, أو ARP في الشبكة المحلية).
3. `[THEORY]` **Port Scanning:** يبعت Packets لأشهر 1000 بورت (افتراضياً) ويستنى الردود عشان يحدد حالة كل بورت.
4. `[THEORY]` **Service/Version & OS Detection (`-sV`, `-O`, أو `-A`):** يتكلم مع البورتات المفتوحة عشان يقرأ الـ Banners ويعرف نوع السيرفر وإصداره ونظام التشغيل.
5. `[THEORY]` **NSE (Nmap Scripting Engine, `-sC`):** يشغل سكربتات جاهزة لفحص إعدادات الأمان أو الثغرات المعروفة.

---

## 2. حالات البورتات (Port States in Nmap)

| الحالة | معناها إيه؟ | إيه الرد اللي شافه Nmap (في TCP SYN Scan)؟ |
|---|---|---|
| **`open`** | في تطبيق سامع على البورت ومستعد يستقبل اتصالات. | استقبل `SYN/ACK`. |
| **`closed`** | الجهاز شغال وبيرد، بس مفيش تطبيق فاتح البورت ده دلوقتي. | استقبل `RST` (Reset). |
| **`filtered`** | Firewall أو Packet Filter مانع Nmap إنه يعرف البورت مفتوح ولا مقفول. | **Timeout** (مفيش رد خالص) أو `ICMP Type 3` (Unreachable). |
| **`unfiltered`** | البورت متشاف ومفيش Firewall مانعه، بس مش باين `open` ولا `closed` (بتظهر في **ACK Scan `-sA`** لقياس قواعد الـ Firewall). | استقبل `RST` في `-sA`. |
| **`open\|filtered`** | مش قادر يفرق بين مفتوح أو محجوب (شائعة في **UDP Scan** و **FIN/Xmas/Null Scans**). | مفيش رد نهائياً. |

---

## 3. أنواع الفحص الأساسية (Scan Types)

| النوع والـ Flag | إزاي بيشتغل؟ | مميزاته / عيوبه |
|---|---|---|
| **TCP SYN Scan (`-sS`)** | يبعت `SYN`. لو رد `SYN/ACK` ← `open` ويبعت `RST` فوراً (**Half-open**). لو `RST` ← `closed`. | الأسرع والأشهر (الافتراضي مع `root`)، ومش بيكمل الاتصال للتطبيق. |
| **TCP Connect Scan (`-sT`)** | يكمل الـ 3-way handshake بالكامل عبر دالة `connect()` في نظام التشغيل. | يشتغل بدون `root`، لكن أبطأ والتطبيقات بتسجله في الـ logs. |
| **UDP Scan (`-sU`)** | يبعت حزم UDP فاضية أو مخصصة لبورتات زي DNS (53), SNMP (161), DHCP (67). | بطيء جداً لأن رد `ICMP Port Unreachable` بيتعمله rate-limit في أنظمة كتير. |
| **ACK Scan (`-sA`)** | يبعت `ACK`؛ مش بيكتشف بورتات مفتوحة، بيكتشف هل الـ Firewall **Stateful** ولا **Stateless**. | لو رد `RST` يبقى `unfiltered`؛ لو مفيش رد يبقى `filtered`. |
| **Stealth / FIN / Null / Xmas (`-sF`, `-sN`, `-sX`)** | يبعت Flags غريبة (من غير `SYN`/`ACK`). على أنظمة RFC-compliant (زي Linux): المقفول يرد `RST` والمفتوح يطنش. | مش بيشتغل على Windows (اللي بيرد `RST` دايماً). |
| **Ping Sweep (`-sn`)** | يكتشف الأجهزة الحية من غير ما يعمل Port Scan. | سريع جداً لرسم خريطة الشبكة. |

---

## 4. Service/Version (`-sV`) و OS Detection (`-O`)

- `[THEORY]` **Service & Version Detection (`-sV`):**
  - البورت `80` أو `8080` مش شرط يكون Apache، ممكن يكون Kestrel أو Nginx أو خدمة مخصصة.
  - `-sV` بيفتح اتصال ويبعت طلبات معروفة ويقارن الرد بقاعدة بيانات `nmap-service-probes` عشان يعرف البرنامج ورقم الإصدار (مثلاً `nginx 1.27` أو `OpenSSH 8.9`).
  - **أهميته الأمنية:** معرفة رقم الإصدار هي الخطوة الأولى للبحث عن ثغرات معروفة (**CVEs**).
- `[THEORY]` **OS Detection (`-O`):**
  - Nmap بيبعت حزم TCP/UDP/ICMP مصممة بعناية ويقيس بصمة نظام التشغيل (**TCP/IP Stack Fingerprinting**): قيمة **TTL** الافتراضية (Linux غالباً `64`، Windows غالباً `128`)، حجم الـ **TCP Window**، ترتيب الـ **TCP Options**، وسلوك الـ **IP ID**.
- `[THEORY]` **Aggressive Scan (`-A`):** اختصار بيشغل `-O` + `-sV` + `-sC` (default scripts) + `--traceroute` مع بعض (صاخب جداً وسهل اكتشافه في IDS/Firewall).

---

## 5. علاقة البورتات المفتوحة بالمخاطر الأمنية (ومشروعنا كمثال)

- `[THEORY]` **مبدأ Least Privilege / Minimal Attack Surface:** كل بورت مفتوح هو باب لخدمة بتستقبل بيانات من الشبكة. لو البورت مفتوح من غير ما تحتاجه:
  1. ممكن الخدمة يكون فيها ثغرة برمجية (Buffer Overflow, RCE, Path Traversal).
  2. ممكن الخدمة تكشف معلومات حساسة (Information Disclosure) زي صفحات Debug أو Swagger.
  3. ممكن يتعمل عليها Brute Force أو DoS.
- `[THEORY]` + `[CODE]` **تطبيق عملي على مشروعنا:**
  - في `docker-compose.yml`، إحنا كاشفين بورتين بس: **`3000`** (Frontend Nginx) و **`8080`** (Backend ASP.NET Core API).
  - **ملاحظة أمنية ذكية في الامتحان:** في `docker-compose.yml`، الـ Backend شغال بـ `ASPNETCORE_ENVIRONMENT=Development`، فلو حد عمل Nmap وشاف بورت `8080` مفتوح وفتحه، هيلاقي **`/swagger` شغال** وبيكشفله كل الـ endpoints والـ schemas! في الإنتاج الصح المفروض نقفل Swagger، ونستخدم Reverse Proxy (زي Nginx) على بورت `443` (HTTPS) بس، ونقفل الوصول المباشر لبورت الـ Backend من بره أو نحط Firewall يسمح بس باللي نحتاجه.

---

## 6. Self-Check Questions (اختبر نفسك)

1. إيه الفرق بين حالة البورت **`closed`** وحالة **`filtered`** في نتيجة Nmap؟
2. ليه **TCP SYN Scan (`-sS`)** بيتسمى **Half-open scan**؟ وإمتى Nmap بيضطر يستخدم **`-sT`** بداله؟
3. ليه ممتحن مادة Network Security بيهتم بـ **`-sV`** (Version Detection) أكتر من مجرد معرفة إن البورت `8080` مفتوح؟
4. إزاي **OS Detection (`-O`)** بيعرف هل السيرفر اللي قدامك Linux ولا Windows؟
5. لو عملت `nmap -sV localhost` ومشروعنا شغال بـ `./run.sh start`، إيه البورتين المتوقع ظهورهم في حالتهم الطبيعية؟ وإيه الخطر في واحد منهم؟

---

## Answers (الإجابات)

1. `[THEORY]` في **`closed`** الحزمة وصلت للجهاز المستهدف ومافيش برنامج سامع على البورت، فنظام التشغيل رد بـ `RST`. أما في **`filtered`** فـ Firewall أو فلتر شبكة منع الحزمة أو منع الرد، فـ Nmap مش عارف البورت مفتوح ولا مقفول (Timeout أو ICMP Unreachable).
2. `[THEORY]` لأن Nmap بيبعت `SYN`، ولما يستقبل `SYN/ACK` بيبعت `RST` فوراً ومش بيبعت `ACK` الأخيرة اللي بتكمل الـ 3-way handshake. بيضطر يستخدم `-sT` لو المستخدم معندوش صلاحيات `root`/Admin لتكوين raw packets.
3. `[THEORY]` لأن معرفة إن البورت مفتوح لوحده مش كفاية؛ معرفة اسم الخدمة ورقم الإصدار (`-sV`) هي اللي بتخلي المدافع (أو المهاجم) يعرف هل النسخة دي قديمة وليها ثغرات معروفة (**CVEs**) محتاجة تحديث.
4. `[THEORY]` عن طريق **TCP/IP Stack Fingerprinting**: تحليل اختلافات تطبيق شبكة نظام التشغيل في الردود زي الـ **TTL** (64 في Linux مقابل 128 في Windows)، و **Window Size**، وترتيب الـ **TCP Options**.
5. `[CODE]` + `[THEORY]` متوقع يظهر بورت **`3000`** (`open`, Nginx للـ React UI) وبورت **`8080`** (`open`, ASP.NET Core / Kestrel). الخطر في بورت `8080` إنه شغال في وضع `Development` فبيكشف `/swagger` للجميع، وكمان شغال HTTP من غير HTTPS ومفهوش Rate Limiting.
