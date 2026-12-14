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

// ใบมันขนาดใหญ่สำหรับ hero - 7 แฉก ไล่สีน้ำเงิน ขอบทอง พร้อมเส้นแสงพาดผ่าน
function heroLeaf() {
  const cfg = [
    { a: -78, len: 150, w: 44, c: ["#1b5fd8", "#0a2a7a"] },
    { a: -52, len: 205, w: 56, c: ["#2b7be8", "#0c2f8a"] },
    { a: -26, len: 250, w: 64, c: ["#3c8ff0", "#0f3596"] },
    { a: 0, len: 290, w: 70, c: ["#1fb5ff", "#0b2f8f"] },
    { a: 26, len: 250, w: 64, c: ["#3c8ff0", "#0f3596"] },
    { a: 52, len: 205, w: 56, c: ["#2b7be8", "#0c2f8a"] },
    { a: 78, len: 150, w: 44, c: ["#1b5fd8", "#0a2a7a"] },
  ];
  // ไอคอนเส้นในแต่ละแฉก: ราก, โดรน, ต้นกล้า, โรงงาน, หลอดทดลอง, มือจับ, เมล็ด
  const icons = [
    `<path d="M-10,-30 q10,-14 20,0 q-4,22 -10,30 q-6,-8 -10,-30z" />`,
    `<path d="M-16,-6 h32 M-12,-6 v-6 M12,-6 v-6 M-20,-12 h16 M4,-12 h16 M-4,-6 v8 h8 v-8" />`,
    `<path d="M0,10 v-26 M0,-6 q-14,-2 -16,-16 q14,0 16,16 M0,-12 q14,-2 16,-16 q-14,0 -16,16" />`,
    `<path d="M-18,10 v-16 l10,-6 v6 l10,-6 v6 l10,-6 v22z M10,-14 v-12 h5 v12" />`,
    `<path d="M-5,-22 h10 M-3,-22 v16 l-10,18 h26 l-10,-18 v-16 M-8,4 h16" />`,
    `<path d="M-20,0 l10,-10 l8,4 l8,-4 l14,10 l-10,8 l-12,-6 l-8,6z" />`,
    `<circle cx="0" cy="-8" r="6"/><circle cx="-10" cy="4" r="5"/><circle cx="10" cy="4" r="5"/>`,
  ];
  const defs = cfg
    .map((c, i) => `<linearGradient id="lobe${i}" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="${c.c[1]}"/><stop offset="1" stop-color="${c.c[0]}"/></linearGradient>`)
    .join("");
  const lobes = cfg
    .map((c, i) => `<g class="leaf-lobe" transform="rotate(${c.a})">
        <path d="${lobePath(c.len, c.w)}" fill="url(#lobe${i})" stroke="url(#goldStroke)" stroke-width="2.2"/>
        <path d="M0,0 L0,${-c.len * 0.92}" stroke="rgba(255,255,255,.25)" stroke-width="1.4"/>
        <g transform="translate(0,${-c.len * 0.6}) rotate(${-c.a})" fill="none" stroke="rgba(246,231,184,.85)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</g>
      </g>`)
    .join("");
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const x = Math.round(Math.cos(i * 1.7) * (120 + (i * 13) % 140));
    const y = Math.round(-150 + Math.sin(i * 2.3) * 140);
    const r = 1.5 + (i % 3);
    return `<circle class="spark" cx="${x}" cy="${y}" r="${r}" fill="#bfe9ff" style="animation-delay:${(i * 0.37).toFixed(2)}s"/>`;
  }).join("");
  return `<svg viewBox="-330 -360 660 660" role="img" aria-label="Cassava leaf - World Tapioca Conference 2027">
    <defs>
      ${defs}
      <linearGradient id="goldStroke" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f8e9b6"/><stop offset=".5" stop-color="#dcb866"/><stop offset="1" stop-color="#a8802f"/>
      </linearGradient>
      <linearGradient id="swirlGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#5fd3ff" stop-opacity="0"/><stop offset=".3" stop-color="#9fe6ff"/>
        <stop offset=".7" stop-color="#ffffff"/><stop offset="1" stop-color="#5fd3ff" stop-opacity="0"/>
      </linearGradient>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <radialGradient id="halo"><stop offset="0" stop-color="#2a63e6" stop-opacity=".55"/><stop offset="1" stop-color="#2a63e6" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="0" cy="-110" r="300" fill="url(#halo)"/>
    <g class="float">
      <g transform="translate(0,90)">
        ${lobes}
        <path d="M0,0 C-6,60 -30,110 -70,170" stroke="url(#goldStroke)" stroke-width="5" fill="none" stroke-linecap="round"/>
      </g>
      <path class="swirl" filter="url(#glow)" d="M-300,40 C-180,-40 -40,140 80,40 S260,-120 310,-40"
        stroke="url(#swirlGrad)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path class="swirl" d="M-280,80 C-160,10 -20,170 100,70 S250,-80 300,-10"
        stroke="url(#swirlGrad)" stroke-width="2" fill="none" opacity=".6" style="animation-delay:.9s"/>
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

/* ---------------- Header & Footer ---------------- */
function renderHeader(active, solid) {
  const el = document.getElementById("site-header");
  if (!el) return;
  const home = active === "home" ? "" : "index.html";
  el.className = "site-header" + (solid ? " solid" : "");
  el.innerHTML = `<div class="proto-bar" data-i18n="proto.bar">เว็บไซต์ต้นแบบ (Prototype) เพื่อการนำเสนอโครงการเท่านั้น ไม่ใช่เว็บไซต์ทางการของกรมการค้าต่างประเทศ · ข้อมูลที่กรอกเก็บไว้ในเบราว์เซอร์ของท่านเท่านั้น</div>
  <div class="container nav">
    <a class="brand" href="index.html" aria-label="WTC 2027 home">${leafLogo()}
      <span class="brand-text"><b>WTC 2027</b><small>WORLD TAPIOCA CONFERENCE</small></span></a>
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
        <a class="brand" href="index.html">${leafLogo(48)}<span class="brand-text" style="color:#fff"><b>WTC 2027</b><small>WORLD TAPIOCA CONFERENCE</small></span></a>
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
      <span>© 2027 World Tapioca Conference · <span data-i18n="foot.rights">สงวนลิขสิทธิ์</span></span>
      <span data-i18n="foot.proto">เว็บไซต์ต้นแบบ (Prototype) เพื่อการนำเสนอ</span>
    </div>
  </div>`;
}

/* ---------------- Utilities ---------------- */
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
  document.documentElement.lang = LANG;
  applyI18n();
  document.querySelectorAll(".lang-switch button").forEach((b) => b.classList.toggle("on", b.dataset.lang === LANG));
  revealOnScroll();
}
