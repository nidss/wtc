/* =========================================================
   WTC 2027 - ฟังก์ชันส่วนกลาง (ภาษา, header/footer, กราฟิกใบมัน, storage)
   หมายเหตุ: เว็บนี้เป็นต้นแบบ (prototype) ข้อมูลเก็บใน localStorage ของเบราว์เซอร์
   ========================================================= */

// ค่าตั้งต้นของงาน - แก้ไขได้เมื่อกรมฯ ยืนยันวันและสถานที่
const WTC_CONFIG = {
  // วันเริ่มงาน (ตัวอย่าง) - TOR กำหนดช่วง ก.พ. - เม.ย. 2570
  eventStart: "2027-03-10T18:00:00+07:00",
  fieldTripQuota: 100,          // TOR 8.4.7 ผู้ร่วม Field Trip ไม่น้อยกว่า 100 คน
  phone: "0 2547 5123",
  fax: "0 2547 5122",
  email: "tapiocadft1@gmail.com",
  hotline: "1385",
};

/* ---------------- Storage ---------------- */
const Store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },
  regs() { return this.get("wtc27_regs", []); },
  saveRegs(list) { this.set("wtc27_regs", list); },
  bn() { return this.get("wtc27_bn", []); },
  saveBn(list) { this.set("wtc27_bn", list); },
  log(msg) {
    // บันทึกการแจ้งเตือนไปยังเจ้าหน้าที่ (TOR 8.3.2: แจ้งเตือนเมื่อมีการแก้ไขข้อมูล)
    const logs = this.get("wtc27_log", []);
    logs.unshift({ at: new Date().toISOString(), msg });
    this.set("wtc27_log", logs.slice(0, 300));
  },
};

/* ---------------- ภาษา ---------------- */
const I18N = window.I18N || { en: {}, zh: {} };
const LANGS = ["th", "en", "zh"];
let LANG = localStorage.getItem("wtc27_lang") || "th";
if (!LANGS.includes(LANG)) LANG = "th";
const langListeners = [];

// แปลข้อความจาก object {th, en, zh}
function tr(obj) {
  if (obj == null) return "";
  if (typeof obj === "string") return obj;
  return obj[LANG] ?? obj.en ?? obj.th ?? "";
}
// แปลจาก key ในพจนานุกรม (ใช้กับข้อความที่สร้างจาก JS)
function t(key, thText) {
  if (LANG === "th") return thText ?? key;
  return (I18N[LANG] && I18N[LANG][key]) || thText || key;
}

function applyI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    if (el.dataset.th === undefined) el.dataset.th = el.innerHTML;
    const key = el.dataset.i18n;
    el.innerHTML = LANG === "th" ? el.dataset.th : (I18N[LANG]?.[key] ?? el.dataset.th);
  });
  root.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    if (el.dataset.thPh === undefined) el.dataset.thPh = el.getAttribute("placeholder") || "";
    const key = el.dataset.i18nPh;
    el.setAttribute("placeholder", LANG === "th" ? el.dataset.thPh : (I18N[LANG]?.[key] ?? el.dataset.thPh));
  });
}

function setLang(l) {
  LANG = l;
  localStorage.setItem("wtc27_lang", l);
  document.documentElement.lang = l;
  applyI18n();
  document.querySelectorAll(".lang-switch button").forEach((b) => b.classList.toggle("on", b.dataset.lang === l));
  langListeners.forEach((fn) => fn(l));
}
function onLang(fn) { langListeners.push(fn); }

/* ---------------- กราฟิกใบมันสำปะหลัง ---------------- */
// สร้าง path ของแฉกใบ (ฐานอยู่ที่จุด 0,0 ปลายชี้ขึ้น)
function lobePath(len, w) {
  return `M0,0 C${w},${-len * 0.28} ${w * 0.9},${-len * 0.8} 0,${-len} C${-w * 0.9},${-len * 0.8} ${-w},${-len * 0.28} 0,0 Z`;
}

// โลโก้เล็กใน header
let leafSeq = 0;
function leafLogo(size = 42) {
  const gid = `lg-gold-${++leafSeq}`; // id ไม่ซ้ำกัน ป้องกัน gradient หายเมื่อมีโลโก้หลายจุด
  const lobes = [-62, -31, 0, 31, 62]
    .map((a, i) => {
      const len = [30, 38, 44, 38, 30][i];
      return `<path d="${lobePath(len, 9)}" transform="rotate(${a})" fill="url(#${gid})" opacity="${0.75 + (i === 2 ? 0.25 : 0)}"/>`;
    })
    .join("");
  return `<svg viewBox="-50 -52 100 100" width="${size}" height="${size}" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f8e9b6"/><stop offset=".5" stop-color="#dcb866"/><stop offset="1" stop-color="#a8802f"/>
    </linearGradient></defs>
    <g transform="translate(0,22)">${lobes}<path d="M0,0 L0,22" stroke="#dcb866" stroke-width="3" stroke-linecap="round"/></g>
  </svg>`;
}

// ภาพใบมันสำหรับ hero (ไฟล์ภาพ) พร้อมเอฟเฟกต์แสงลอย และเส้นแสงเหมือนลมพัดผ่าน
/* ใบไม้ใน hero + เอฟเฟกต์เทคโนโลยี:
   เส้นวงจร (circuit) แตกออกจากลูกโลกไปตามแฉกใบ มีแสงวิ่งไปตามเส้นวนซ้ำ */
const LEAF_TRACES = [
  /* [path, ระยะเวลา (วินาที), หน่วงเริ่ม, สี] จุดศูนย์กลางลูกโลกประมาณ (-6,-26) */
  ["M-6,-92 V-200 L20,-226 V-300", 3.4, 0, "c"],
  ["M-52,-72 L-110,-130 H-150 L-196,-176 V-250", 3.8, 1.1, "c"],
  ["M40,-72 L100,-132 H140 L186,-178 V-236", 3.6, 2.0, "g"],
  ["M-71,-26 H-150 L-180,-56 H-282", 3.2, 0.6, "c"],
  ["M59,-26 H140 L170,4 H286", 3.5, 1.6, "c"],
  ["M-50,22 L-110,82 V118 L-150,158 H-222", 3.9, 2.6, "g"],
  ["M38,22 L100,84 H150 L190,124 V182", 3.3, 0.3, "c"],
  ["M-6,39 V120 L-32,146 V238", 4.2, 1.9, "c"],
  ["M-110,-130 V-190 L-130,-210", 2.6, 3.0, "c"],
  ["M140,-132 V-60 L160,-40", 2.8, 0.9, "g"],
  ["M-150,-26 V40 L-180,70 H-250", 3.0, 2.3, "c"],
  ["M150,84 V30 L180,0", 2.7, 1.4, "c"],
];
function heroLeaf() {
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const x = Math.round(Math.cos(i * 1.7) * (120 + (i * 13) % 140));
    const y = Math.round(-150 + Math.sin(i * 2.3) * 140);
    const r = 1.5 + (i % 3);
    return `<circle class="spark" cx="${x}" cy="${y}" r="${r}" fill="#bfe9ff" style="animation-delay:${(i * 0.37).toFixed(2)}s"/>`;
  }).join("");
  const traces = LEAF_TRACES.map(([d, dur, delay, col]) => {
    /* หาจุดปลายเส้นเพื่อวางจุดเชื่อม (via) */
    let x = 0, y = 0;
    d.replace(/([MLHV])\s*(-?\d+(?:\.\d+)?)(?:,(-?\d+(?:\.\d+)?))?/g, (_, c, a, b) => {
      if (c === "H") x = +a; else if (c === "V") y = +a; else { x = +a; y = +b; }
    });
    const stroke = col === "g" ? "url(#pulseGold)" : "url(#pulseCyan)";
    return `<path class="trace" d="${d}"/>
      <path class="trace-pulse" d="${d}" pathLength="100" stroke="${stroke}" style="animation-duration:${dur}s;animation-delay:${delay}s"/>
      <circle class="via" cx="${x}" cy="${y}" r="4" style="animation-delay:${(delay + dur * 0.6).toFixed(2)}s;animation-duration:${dur}s"/>`;
  }).join("");
  return `<svg viewBox="-330 -360 660 660" role="img" aria-label="Cassava leaf - World Tapioca Conference 2027">
    <defs>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="leafShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="0" stdDeviation="14" flood-color="#5fd3ff" flood-opacity=".35"/>
      </filter>
      <radialGradient id="halo"><stop offset="0" stop-color="#2a63e6" stop-opacity=".4"/><stop offset="1" stop-color="#2a63e6" stop-opacity="0"/></radialGradient>
      <linearGradient id="pulseCyan" gradientUnits="userSpaceOnUse" x1="-300" y1="-300" x2="300" y2="300">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#7fe3ff"/>
      </linearGradient>
      <linearGradient id="pulseGold" gradientUnits="userSpaceOnUse" x1="-300" y1="-300" x2="300" y2="300">
        <stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#f1d98f"/>
      </linearGradient>
    </defs>
    <circle cx="0" cy="-60" r="300" fill="url(#halo)"/>
    <g class="float">
      <image href="assets/img/hero-leaf.webp" x="-290" y="-345" width="580" height="580" filter="url(#leafShadow)"/>
      <g class="circuit" aria-hidden="true">
        ${traces}
        <circle class="core-ring" cx="-6" cy="-26" r="70"/>
      </g>
    </g>
    ${sparks}
  </svg>`;
}

/* ---------------- ไอคอนเส้น ---------------- */
const ICONS = {
  glass: '<path d="M8 2h8l-1 8a3 3 0 0 1-6 0zM12 13v7M8 22h8"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
  booth: '<path d="M3 21V9l9-6 9 6v12M3 21h18M9 21v-6h6v6"/>',
  group: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3 3-5 6-5s6 2 6 5M10 20c0-3 3-5 6-5s6 2 6 5"/>',
  shake: '<path d="M2 12l5-5 5 3 5-3 5 5-6 6-4-3-4 3z"/>',
  star: '<path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/>',
  bus: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M3 11h18M7 20v-3M17 20v-3"/><circle cx="7.5" cy="14" r="1"/><circle cx="16.5" cy="14" r="1"/>',
  plane: '<path d="M2 16l8-3V5a2 2 0 0 1 4 0v8l8 3v2l-8-2v4l3 2v1l-5-1-5 1v-1l3-2v-4l-8 2z"/>',
  hotel: '<path d="M3 21V4h12v17M15 9h6v12M7 8h4M7 12h4M7 16h4"/>',
  pin: '<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  leaf: '<path d="M4 20c0-9 6-15 16-16-1 10-7 16-16 16zM4 20l9-9"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ""}</svg>`;
}

/* ---------------- ปุ่มลอย: สื่อประชาสัมพันธ์ (Infographic / Motion / PowerPoint) ---------------- */
const MEDIA_ICONS = {
  media: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M10 8.5v5l4.5-2.5z"/><path d="M8 21h8"/>',
  info: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 7h6M9 11h6M9 15h3"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
  deck: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M7 12l3-3 2 2 4-4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const mIcon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MEDIA_ICONS[k]}</svg>`;
function renderMediaDock() {
  if (document.getElementById("media-dock")) return;
  const items = [
    { k: "info", href: () => `infographic/?lang=${LANG}`, t: "Infographic", d: ["md.info", "ภาพสรุปข้อมูลงาน 3 ภาษา"] },
    { k: "play", href: () => `motion/?lang=${LANG}`, t: "Motion Graphics", d: ["md.motion", "วิดีโอแนะนำงาน 30 วินาที"] },
    { k: "deck", href: () => "presentation/wtc2027-presentation-th.pptx", t: "PowerPoint", d: ["md.deck", "สไลด์นำเสนอ 10 หน้า (ภาษาไทย)"], dl: true },
  ];
  const el = document.createElement("div");
  el.id = "media-dock";
  el.className = "media-dock no-print";
  el.innerHTML = `
    <div class="md-panel" id="md-panel" role="menu" aria-labelledby="md-toggle">
      <div class="md-head" data-i18n="md.title">สื่อประชาสัมพันธ์</div>
      ${items.map((i, n) => `
        <a class="md-item" role="menuitem" data-n="${n}" href="${i.href()}" ${i.dl ? "download" : 'target="_blank" rel="noopener"'}>
          <span class="md-ic">${mIcon(i.k)}</span>
          <span class="md-txt"><b>${i.t}</b><small data-i18n="${i.d[0]}">${i.d[1]}</small></span>
        </a>`).join("")}
    </div>
    <button class="md-toggle" id="md-toggle" type="button" aria-expanded="false" aria-controls="md-panel">
      <span class="md-open">${mIcon("media")}</span><span class="md-x">${mIcon("close")}</span>
      <span class="md-label" data-i18n="md.title">สื่อประชาสัมพันธ์</span>
    </button>`;
  document.body.appendChild(el);
  const btn = el.querySelector(".md-toggle");
  const set = (open) => { el.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); set(!el.classList.contains("open")); });
  document.addEventListener("click", (e) => { if (!el.contains(e.target)) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  // ลิงก์ infographic / motion เปิดตามภาษาที่เลือกอยู่
  onLang(() => el.querySelectorAll(".md-item").forEach((a) => (a.href = items[a.dataset.n].href())));
}

/* ---------------- Header & Footer ---------------- */
function renderHeader(active, solid) {
  const el = document.getElementById("site-header");
  if (!el) return;
  const home = active === "home" ? "" : "index.html";
  el.className = "site-header" + (solid ? " solid" : "");
  el.innerHTML = `<div class="container nav">
    <a class="brand brand-wordmark" href="index.html" aria-label="World Tapioca Conference 2027 home">
      <img src="assets/img/wordmark.svg" alt="World Tapioca Conference 2027" width="647" height="194"></a>
    <ul class="nav-links">
      <li><a href="${home}#about" data-i18n="nav.about">เกี่ยวกับงาน</a></li>
      <li><a href="${home}#agenda" data-i18n="nav.agenda">กำหนดการ</a></li>
      <li><a href="${home}#exhibition" data-i18n="nav.exhibition">นิทรรศการ</a></li>
      <li><a href="networking.html" class="${active === "bn" ? "active" : ""}" data-i18n="nav.bn">Business Networking</a></li>
      <li><a href="${home}#news" data-i18n="nav.news">ข่าวสาร</a></li>
      <li><a href="${home}#travel" data-i18n="nav.travel">การเดินทาง</a></li>
    </ul>
    <div class="lang-switch" role="group" aria-label="Language">
      <button data-lang="th">TH</button><button data-lang="en">EN</button><button data-lang="zh">中文</button>
    </div>
    <a class="btn btn-gold btn-sm nav-cta" href="register.html" data-i18n="nav.register">ลงทะเบียน</a>
    <button class="menu-toggle" aria-label="Menu"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button>
  </div>`;
  el.querySelectorAll(".lang-switch button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  el.querySelector(".menu-toggle").addEventListener("click", () => el.classList.toggle("open"));
  el.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => el.classList.remove("open")));
  if (!solid) {
    const onScroll = () => el.classList.toggle("scrolled", window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
}

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  el.className = "site-footer";
  el.innerHTML = `<div class="container">
    <div class="foot-grid">
      <div>
        <a class="brand brand-wordmark foot-wordmark" href="index.html" aria-label="World Tapioca Conference 2027 home"><img src="assets/img/wordmark.svg" alt="World Tapioca Conference 2027" width="647" height="194"></a>
        <p style="margin-top:16px" data-i18n="foot.about">การประชุมสัมมนามันสำปะหลังโลก ครั้งที่ 8 จัดโดยกรมการค้าต่างประเทศ กระทรวงพาณิชย์ ร่วมกับภาครัฐ ภาคเอกชน และภาคเกษตรกร</p>
      </div>
      <div>
        <h5 data-i18n="foot.links">ลิงก์ด่วน</h5>
        <ul>
          <li><a href="register.html" data-i18n="nav.register">ลงทะเบียน</a></li>
          <li><a href="networking.html" data-i18n="nav.bn">Business Networking</a></li>
          <li><a href="index.html#agenda" data-i18n="nav.agenda">กำหนดการ</a></li>
          <li><a href="index.html#exhibition" data-i18n="nav.exhibition">นิทรรศการ</a></li>
          <li><a href="admin.html" data-i18n="foot.staff">สำหรับเจ้าหน้าที่</a></li>
        </ul>
      </div>
      <div>
        <h5 data-i18n="foot.contact">ติดต่อสอบถาม</h5>
        <ul>
          <li data-i18n="foot.org">กองบริหารการค้าสินค้าทั่วไป กรมการค้าต่างประเทศ</li>
          <li data-i18n="foot.addr">563 ถนนนนทบุรี ตำบลบางกระสอ อำเภอเมืองนนทบุรี จังหวัดนนทบุรี 11000</li>
          <li><span data-i18n="foot.tel">โทร</span> ${WTC_CONFIG.phone} · <span data-i18n="foot.fax">โทรสาร</span> ${WTC_CONFIG.fax}</li>
          <li><a href="mailto:${WTC_CONFIG.email}">${WTC_CONFIG.email}</a></li>
        </ul>
      </div>
    </div>
    <div class="foot-bottom">
      <span>© 2027 NidSs · <span data-i18n="foot.rights">สงวนลิขสิทธิ์</span></span>
      <span data-i18n="foot.proto">เว็บไซต์ต้นแบบ (Prototype) เพื่อการนำเสนอ</span>
    </div>
  </div>`;
}

/* ---------------- Utilities ---------------- */
/* ชื่อเต็ม: ชื่อ ชื่อกลาง (ถ้ามี) นามสกุล */
function fullName(r) {
  return [r.first, r.middle, r.last].filter(Boolean).join(" ");
}

function revealOnScroll() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function uid(prefix) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${s}`;
}
function token() { return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }

// วาด QR code (ใช้ไลบรารี qrcode-generator ถ้าโหลดได้ ไม่เช่นนั้นแสดงรหัสแทน)
function drawQR(container, text) {
  container.innerHTML = "";
  if (typeof window.qrcode === "function") {
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    container.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } else {
    container.innerHTML = `<div style="font-family:monospace;font-size:12px;text-align:center;color:#0a1f5c;word-break:break-all">${esc(text)}</div>`;
  }
}

function fmtDate(iso) {
  const d = new Date(iso);
  const loc = LANG === "th" ? "th-TH" : LANG === "zh" ? "zh-CN" : "en-GB";
  return d.toLocaleString(loc, { dateStyle: "medium", timeStyle: "short" });
}

// เริ่มต้นทุกหน้า
function initPage({ active = "", solid = false } = {}) {
  renderHeader(active, solid);
  renderFooter();
  renderMediaDock();
  document.documentElement.lang = LANG;
  applyI18n();
  document.querySelectorAll(".lang-switch button").forEach((b) => b.classList.toggle("on", b.dataset.lang === LANG));
  revealOnScroll();
}
