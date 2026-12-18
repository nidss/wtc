/* =========================================================
   WTC 2027 - ฟังก์ชันส่วนกลาง (ภาษา, header/footer, กราฟิกใบมัน, storage)
   หมายเหตุ: เว็บนี้เป็นต้นแบบ (prototype) ข้อมูลเก็บใน localStorage ของเบราว์เซอร์
   ========================================================= */

// ค่าตั้งต้นของงาน - แก้ไขได้เมื่อกรมฯ ยืนยันวันและสถานที่
const WTC_CONFIG = {
  // วันเริ่มงาน: 14 มี.ค. 2570 งานเลี้ยงต้อนรับ 18:30 (จัดงาน 14 - 16 มีนาคม 2570)
  eventStart: "2027-03-14T18:30:00+07:00",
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

/* ---------------- เช็กอินหน้างาน ----------------
   r.checkins = { [รหัสกิจกรรม]: เวลา ISO } และ r.checkedIn = true เมื่อเช็กอินอย่างน้อย 1 กิจกรรม
   ประวัติการสแกนเก็บที่ "wtc27_ci" (ใหม่สุดก่อน) ใช้แสดงรายการล่าสุดและยกเลิกรายการ */
const Checkin = {
  of(r) { return r.checkins || (r.checkedIn ? { opening: r.updatedAt || r.createdAt } : {}); },
  // สิทธิ์เข้าร่วม = กิจกรรมที่ลงทะเบียน + สิทธิ์ที่เจ้าหน้าที่มอบ (งานเลี้ยงต้อนรับ / กาล่า ฯลฯ)
  allowed(r) { return [...new Set([...(r.acts || []), ...(r.invites || [])])]; },
  history() { return Store.get("wtc27_ci", []); },
  // บันทึกการเช็กอิน คืนค่า { ok, code, r, at } code: ok | dup | notfound | badtoken | notreg
  mark({ id, tok, act, method = "qr", force = false }) {
    const list = Store.regs();
    const r = list.find((x) => x.id.toUpperCase() === String(id || "").trim().toUpperCase());
    if (!r) return { ok: false, code: "notfound" };
    if (tok != null && tok !== r.token) return { ok: false, code: "badtoken", r };
    const cis = this.of(r);
    if (cis[act]) return { ok: false, code: "dup", r, at: cis[act] };
    if (!this.allowed(r).includes(act) && !force) return { ok: false, code: "notreg", r };
    const at = new Date().toISOString();
    r.checkins = { ...cis, [act]: at };
    r.checkedIn = true;
    Store.saveRegs(list);
    const h = this.history();
    h.unshift({ at, reg: r.id, act, method: force ? "force" : method });
    Store.set("wtc27_ci", h.slice(0, 1000));
    Store.log(`[CHECK-IN] ${r.id} ${fullName(r)} @ ${act}${force ? " (อนุญาตพิเศษ)" : ""}`);
    return { ok: true, code: "ok", r, at };
  },
  undo(id, act) {
    const list = Store.regs();
    const r = list.find((x) => x.id === id);
    if (!r) return;
    const cis = { ...this.of(r) };
    delete cis[act];
    r.checkins = cis;
    r.checkedIn = Object.keys(cis).length > 0;
    Store.saveRegs(list);
    Store.set("wtc27_ci", this.history().filter((h) => !(h.reg === id && h.act === act)));
    Store.log(`[CHECK-IN] ยกเลิก ${r.id} ${fullName(r)} @ ${act}`);
  },
};

/* ---------------- ที่เก็บไฟล์อัปโหลด (IndexedDB) ----------------
   เก็บตัวไฟล์จริง (รูปภาพ / PDF) ไว้ในเบราว์เซอร์ เพราะ localStorage จุได้น้อยและเก็บไฟล์ไม่ได้
   แต่ละรายการ: { id, name, type, size, blob, source, owner, note, at }
   ระบบจริงต้องเก็บไฟล์บนเซิร์ฟเวอร์หรือ Cloud Storage */
const FileStore = {
  _db: null,
  open() {
    if (this._db) return this._db;
    this._db = new Promise((res, rej) => {
      const rq = indexedDB.open("wtc27_files", 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("files", { keyPath: "id" });
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
    return this._db;
  },
  async _tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const tx = db.transaction("files", mode);
      const out = fn(tx.objectStore("files"));
      tx.oncomplete = () => res(out && "result" in out ? out.result : out);
      tx.onerror = () => rej(tx.error);
    });
  },
  // บันทึกไฟล์ใหม่ คืนค่า id ของไฟล์
  async put(file, meta = {}) {
    const rec = { id: uid("FILE"), name: file.name || "file", type: file.type || "application/octet-stream", size: file.size, blob: file, at: new Date().toISOString(), ...meta };
    await this._tx("readwrite", (st) => st.put(rec));
    try { localStorage.setItem("wtc27_files_rev", Date.now()); } catch { /* แจ้งแท็บอื่นว่าไฟล์เปลี่ยน */ }
    return rec.id;
  },
  get(id) { return id ? this._tx("readonly", (st) => st.get(id)) : Promise.resolve(undefined); },
  async list() { return ((await this._tx("readonly", (st) => st.getAll())) || []).sort((a, b) => b.at.localeCompare(a.at)); },
  async remove(id) {
    await this._tx("readwrite", (st) => st.delete(id));
    try { localStorage.setItem("wtc27_files_rev", Date.now()); } catch { /* ไม่มีผล */ }
  },
  async url(id) { const f = await this.get(id); return f ? URL.createObjectURL(f.blob) : ""; },
  async clear() { await this._tx("readwrite", (st) => st.clear()); },
};
// ใส่รูปจาก FileStore ให้ <img data-file="FILE-xxx"> และลิงก์ <a data-file-link="FILE-xxx">
async function hydrateFiles(root = document) {
  for (const el of root.querySelectorAll("img[data-file]:not([data-ok])")) {
    el.dataset.ok = "1";
    const u = await FileStore.url(el.dataset.file);
    if (u) el.src = u;
  }
  for (const el of root.querySelectorAll("a[data-file-link]:not([data-ok])")) {
    el.dataset.ok = "1";
    const f = await FileStore.get(el.dataset.fileLink);
    if (f) { el.href = URL.createObjectURL(f.blob); el.download = f.name; } else el.removeAttribute("href");
  }
}
function fmtSize(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }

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
  /* [path, ระยะเวลา (วินาที), หน่วงเริ่ม, สี, แสดงจุดปลาย] เส้นกลางใบแต่ละแฉก วิ่งจากกลางใบออกไปปลายใบ
     พิกัดตาม hero-leaf-th.webp (วางที่ x=-290 y=-345 ขนาด 580) จุดกลางใบ (-17.8, 10.2) */
  ["M-17.8,10.2 C-17.0,5.5 -14.6,-9.3 -13.1,-18.1 C-11.6,-27.0 -10.6,-34.5 -9.0,-42.9 C-7.4,-51.3 -5.4,-60.2 -3.4,-68.7 C-1.4,-77.2 0.5,-85.5 2.8,-93.9 C5.1,-102.3 7.9,-110.8 10.6,-119.2 C13.3,-127.6 15.8,-136.1 18.8,-144.4 C21.8,-152.7 25.4,-161.0 28.6,-169.2 C31.8,-177.4 34.6,-185.3 37.9,-193.4 C41.2,-201.5 44.8,-209.7 48.2,-217.7 C51.6,-225.7 49.5,-224.5 58.5,-241.4 C67.5,-258.3 95.0,-306.2 102.3,-319.2", 3.0, 0.0, "c", true],
  ["M-17.8,10.2 C-17.0,5.5 -14.6,-9.3 -13.1,-18.1 C-11.6,-27.0 -10.6,-34.5 -9.0,-42.9 C-7.4,-51.3 -5.4,-60.2 -3.4,-68.7 C-1.4,-77.2 0.5,-85.5 2.8,-93.9 C5.1,-102.3 7.9,-110.8 10.6,-119.2 C13.3,-127.6 15.8,-136.1 18.8,-144.4 C21.8,-152.7 25.4,-161.0 28.6,-169.2 C31.8,-177.4 34.6,-185.3 37.9,-193.4 C41.2,-201.5 44.8,-209.7 48.2,-217.7 C51.6,-225.7 49.5,-224.5 58.5,-241.4 C67.5,-258.3 95.0,-306.2 102.3,-319.2", 3.0, 1.5, "c", false],
  ["M-17.8,10.2 C-13.9,8.0 -2.2,1.2 5.4,-2.7 C13.0,-6.6 20.2,-9.6 27.6,-13.0 C35.0,-16.4 42.6,-19.7 49.8,-23.3 C57.0,-26.9 63.8,-30.7 70.9,-34.6 C78.0,-38.5 85.4,-42.2 92.5,-46.5 C99.6,-50.8 107.0,-55.6 113.7,-60.4 C120.4,-65.2 126.4,-70.3 132.8,-75.4 C139.2,-80.5 145.8,-85.7 152.3,-90.8 C158.8,-95.9 153.0,-96.5 171.9,-105.8 C190.8,-115.1 250.2,-139.7 265.8,-146.5", 3.2, 0.5, "c", true],
  ["M-17.8,10.2 C-13.9,8.0 -2.2,1.2 5.4,-2.7 C13.0,-6.6 20.2,-9.6 27.6,-13.0 C35.0,-16.4 42.6,-19.7 49.8,-23.3 C57.0,-26.9 63.8,-30.7 70.9,-34.6 C78.0,-38.5 85.4,-42.2 92.5,-46.5 C99.6,-50.8 107.0,-55.6 113.7,-60.4 C120.4,-65.2 126.4,-70.3 132.8,-75.4 C139.2,-80.5 145.8,-85.7 152.3,-90.8 C158.8,-95.9 153.0,-96.5 171.9,-105.8 C190.8,-115.1 250.2,-139.7 265.8,-146.5", 3.2, 2.1, "c", false],
  ["M-17.8,10.2 C-14.6,11.3 -4.8,14.7 1.3,16.9 C7.4,19.1 12.9,21.3 18.8,23.6 C24.7,25.9 31.0,28.5 36.9,30.8 C42.8,33.1 48.4,35.4 54.4,37.5 C60.4,39.6 66.8,41.6 73.0,43.7 C79.2,45.8 85.3,48.0 91.5,49.9 C97.7,51.8 103.9,53.4 110.1,55.1 C116.3,56.8 122.4,58.5 128.6,60.2 C134.8,61.9 141.3,63.3 147.2,65.4 C153.1,67.5 152.9,64.5 164.2,72.6 C175.5,80.7 206.7,106.9 215.2,113.8", 3.1, 1.0, "g", true],
  ["M-17.8,10.2 C-14.6,11.3 -4.8,14.7 1.3,16.9 C7.4,19.1 12.9,21.3 18.8,23.6 C24.7,25.9 31.0,28.5 36.9,30.8 C42.8,33.1 48.4,35.4 54.4,37.5 C60.4,39.6 66.8,41.6 73.0,43.7 C79.2,45.8 85.3,48.0 91.5,49.9 C97.7,51.8 103.9,53.4 110.1,55.1 C116.3,56.8 122.4,58.5 128.6,60.2 C134.8,61.9 141.3,63.3 147.2,65.4 C153.1,67.5 152.9,64.5 164.2,72.6 C175.5,80.7 206.7,106.9 215.2,113.8", 3.1, 2.55, "c", false],
  ["M-17.8,10.2 C-19.9,12.4 -26.5,19.4 -30.7,23.6 C-34.9,27.8 -38.8,31.4 -43.0,35.5 C-47.2,39.5 -51.7,43.9 -55.9,47.9 C-60.1,51.9 -64.1,55.2 -68.3,59.2 C-72.5,63.2 -77.0,67.5 -81.2,71.6 C-85.4,75.7 -89.6,79.8 -93.6,83.9 C-97.6,88.0 -101.5,92.0 -105.4,96.3 C-109.3,100.6 -113.2,105.4 -116.8,109.7 C-120.4,114.0 -119.4,109.6 -127.1,122.1 C-134.8,134.6 -157.2,174.1 -163.2,184.5", 3.3, 1.5, "c", true],
  ["M-17.8,10.2 C-19.9,12.4 -26.5,19.4 -30.7,23.6 C-34.9,27.8 -38.8,31.4 -43.0,35.5 C-47.2,39.5 -51.7,43.9 -55.9,47.9 C-60.1,51.9 -64.1,55.2 -68.3,59.2 C-72.5,63.2 -77.0,67.5 -81.2,71.6 C-85.4,75.7 -89.6,79.8 -93.6,83.9 C-97.6,88.0 -101.5,92.0 -105.4,96.3 C-109.3,100.6 -113.2,105.4 -116.8,109.7 C-120.4,114.0 -119.4,109.6 -127.1,122.1 C-134.8,134.6 -157.2,174.1 -163.2,184.5", 3.3, 3.15, "c", false],
  ["M-17.8,10.2 C-24.5,9.5 -48.2,7.1 -58.0,6.1 C-67.8,5.1 -70.3,4.5 -76.6,4.0 C-82.9,3.5 -89.2,3.2 -95.6,3.0 C-101.9,2.8 -108.4,2.8 -114.7,3.0 C-121.0,3.2 -126.9,3.5 -133.3,4.0 C-139.8,4.5 -146.9,5.1 -153.4,6.1 C-159.9,7.0 -166.2,8.4 -172.5,9.7 C-178.8,11.0 -185.2,12.2 -191.5,13.8 C-197.8,15.4 -196.7,14.2 -210.1,19.5 C-223.5,24.8 -261.7,41.4 -272.0,45.8", 3.0, 2.0, "c", true],
  ["M-17.8,10.2 C-24.5,9.5 -48.2,7.1 -58.0,6.1 C-67.8,5.1 -70.3,4.5 -76.6,4.0 C-82.9,3.5 -89.2,3.2 -95.6,3.0 C-101.9,2.8 -108.4,2.8 -114.7,3.0 C-121.0,3.2 -126.9,3.5 -133.3,4.0 C-139.8,4.5 -146.9,5.1 -153.4,6.1 C-159.9,7.0 -166.2,8.4 -172.5,9.7 C-178.8,11.0 -185.2,12.2 -191.5,13.8 C-197.8,15.4 -196.7,14.2 -210.1,19.5 C-223.5,24.8 -261.7,41.4 -272.0,45.8", 3.0, 3.5, "c", false],
  ["M-17.8,10.2 C-20.4,7.5 -28.4,-0.7 -33.3,-5.8 C-38.2,-10.9 -42.7,-15.4 -47.2,-20.2 C-51.8,-25.0 -56.1,-29.6 -60.6,-34.6 C-65.1,-39.6 -69.5,-45.0 -74.0,-50.1 C-78.5,-55.2 -82.9,-60.0 -87.4,-65.1 C-91.9,-70.2 -96.3,-75.4 -100.8,-80.5 C-105.3,-85.6 -109.7,-90.5 -114.2,-95.5 C-118.8,-100.5 -123.4,-105.6 -128.1,-110.4 C-132.8,-115.2 -137.6,-119.6 -142.6,-124.3 C-147.6,-128.9 -146.3,-129.9 -158.0,-138.3 C-169.7,-146.7 -203.6,-168.8 -212.7,-174.9", 3.4, 2.5, "g", true],
  ["M-17.8,10.2 C-20.4,7.5 -28.4,-0.7 -33.3,-5.8 C-38.2,-10.9 -42.7,-15.4 -47.2,-20.2 C-51.8,-25.0 -56.1,-29.6 -60.6,-34.6 C-65.1,-39.6 -69.5,-45.0 -74.0,-50.1 C-78.5,-55.2 -82.9,-60.0 -87.4,-65.1 C-91.9,-70.2 -96.3,-75.4 -100.8,-80.5 C-105.3,-85.6 -109.7,-90.5 -114.2,-95.5 C-118.8,-100.5 -123.4,-105.6 -128.1,-110.4 C-132.8,-115.2 -137.6,-119.6 -142.6,-124.3 C-147.6,-128.9 -146.3,-129.9 -158.0,-138.3 C-169.7,-146.7 -203.6,-168.8 -212.7,-174.9", 3.4, 4.2, "c", false],
  /* ก้านใบ: วิ่งจากโคนก้านเข้าสู่กลางใบ */
  ["M-93.1,206.6 C-91.5,204.5 -86.8,198.1 -83.3,193.8 C-79.8,189.5 -75.4,185.2 -71.9,180.9 C-68.4,176.6 -65.4,172.3 -62.1,168.0 C-58.8,163.7 -55.4,159.4 -52.3,155.1 C-49.2,150.8 -46.3,146.5 -43.6,142.2 C-40.9,137.9 -38.6,133.6 -36.3,129.3 C-34.0,125.0 -31.7,120.7 -29.6,116.4 C-27.6,112.1 -25.6,107.8 -24.0,103.5 C-22.4,99.2 -21.1,94.9 -19.8,90.6 C-18.5,86.3 -16.9,82.1 -16.2,77.8 C-15.5,73.5 -15.9,69.2 -15.7,64.9 C-15.5,60.6 -14.7,56.3 -15.2,52.0 C-15.7,47.7 -17.8,43.4 -18.8,39.1 C-19.8,34.8 -21.6,31.0 -21.4,26.2 C-21.2,21.4 -18.4,12.9 -17.8,10.2", 2.6, 0.8, "g", false],
];
/* การ์ดรูปสินค้าลอยรอบใบมัน: วงใน = สินค้าแปรรูป, วงนอก = อุตสาหกรรมปลายน้ำ
   [ไฟล์, ชื่อ, มุม (องศา จากกลางใบ), รัศมี, ขนาด] วางในช่องว่างระหว่างแฉกใบ */
const LEAF_CARDS = [
  ["chips", "Tapioca Chips", -101, 218, 88], ["pellets", "Tapioca Pellets", -50, 222, 88],
  ["native-starch", "Native Starch", -2, 218, 88], ["modified-starch", "Modified Starch", 64, 212, 86],
  ["pulp", "Tapioca Pulp", 152, 214, 86], ["sago", "Sago", -160, 220, 86],
  ["bubble-tea", "Food & Beverage", -128, 330, 74], ["animal-feed", "Animal Feed", -76, 338, 74],
  ["paper", "Paper", -27, 335, 74], ["textile", "Textile", 25, 330, 74],
  ["bioethanol", "Bio-energy / Ethanol", 92, 318, 74], ["bioplastic", "Bioplastics / Packaging", 130, 330, 74],
  ["cosmetics", "Pharma / Cosmetics", 166, 290, 74],
];
function leafCards() {
  const cx = -17.8, cy = 10.2;
  return LEAF_CARDS.map(([f, name, deg, r, w], i) => {
    const a = (deg * Math.PI) / 180, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    return `<g class="pcard ${r > 300 ? "outer" : "inner"}" style="--d:${(i * 0.53) % 4}s;--i:${i}">
      <image href="assets/img/products/${f}.webp" x="${(x - w / 2).toFixed(1)}" y="${(y - w / 2).toFixed(1)}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid meet" filter="url(#cardShadow)"><title>${name}</title></image>
    </g>`;
  }).join("");
}

function heroLeaf() {
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const x = Math.round(Math.cos(i * 1.7) * (120 + (i * 13) % 140));
    const y = Math.round(-150 + Math.sin(i * 2.3) * 140);
    const r = 1.5 + (i % 3);
    return `<circle class="spark" cx="${x}" cy="${y}" r="${r}" fill="#bfe9ff" style="animation-delay:${(i * 0.37).toFixed(2)}s"/>`;
  }).join("");
  const traces = LEAF_TRACES.map(([d, dur, delay, col, via]) => {
    /* จุดปลายเส้น = คู่พิกัดสุดท้ายของ path ใช้วางจุดเชื่อม (via) ที่ปลายใบ */
    const nums = d.match(/-?\d+(?:\.\d+)?/g).map(Number);
    const [x, y] = nums.slice(-2);
    const stroke = col === "g" ? "url(#pulseGold)" : "url(#pulseCyan)";
    return `${via ? `<path class="trace" d="${d}"/>` : ""}
      <path class="trace-pulse" d="${d}" pathLength="100" stroke="${stroke}" style="animation-duration:${dur}s;animation-delay:${delay}s"/>
      ${via ? `<circle class="via" cx="${x}" cy="${y}" r="3.5" style="animation-delay:${(delay + dur * 0.6).toFixed(2)}s;animation-duration:${dur}s"/>` : ""}`;
  }).join("");
  return `<svg viewBox="-330 -360 660 660" role="img" aria-label="Cassava leaf - World Tapioca Conference 2027">
    <defs>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="leafShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="0" stdDeviation="14" flood-color="#5fd3ff" flood-opacity=".35"/>
      </filter>
      <filter id="cardShadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#020818" flood-opacity=".55"/>
      </filter>
      <radialGradient id="coreFadeG" gradientUnits="userSpaceOnUse" cx="-17.8" cy="10.2" r="90">
        <stop offset=".25" stop-color="#000"/><stop offset=".75" stop-color="#fff"/>
      </radialGradient>
      <mask id="coreFade" maskUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800"><rect x="-400" y="-400" width="800" height="800" fill="url(#coreFadeG)"/></mask>
      <radialGradient id="halo"><stop offset="0" stop-color="#2a63e6" stop-opacity=".4"/><stop offset="1" stop-color="#2a63e6" stop-opacity="0"/></radialGradient>
      <linearGradient id="pulseCyan" gradientUnits="userSpaceOnUse" x1="-300" y1="-300" x2="300" y2="300">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#7fe3ff"/>
      </linearGradient>
      <linearGradient id="pulseGold" gradientUnits="userSpaceOnUse" x1="-300" y1="-300" x2="300" y2="300">
        <stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#f1d98f"/>
      </linearGradient>
    </defs>
    <circle cx="-18" cy="0" r="300" fill="url(#halo)"/>
    <g class="orbits" aria-hidden="true">
      <circle cx="-17.8" cy="10.2" r="218"/><circle cx="-17.8" cy="10.2" r="330"/>
    </g>
    <g class="float">
      <image href="assets/img/hero-leaf-th.webp" x="-290" y="-345" width="580" height="580" filter="url(#leafShadow)"/>
      <g class="circuit" aria-hidden="true" mask="url(#coreFade)">
        ${traces}
        <circle class="core-ring" cx="-17.8" cy="10.2" r="30"/>
      </g>
    </g>
    ${sparks}
    <g class="pcards">${leafCards()}</g>
  </svg>`;
}

/* ---------------- ไอคอนเส้น: ชุด Lucide (https://lucide.dev/icons/ · ISC License) ---------------- */
const LUCIDE = {
  "wine": '<path d="M8 22h8"/><path d="M7 10h10"/><path d="M12 15v7"/><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5"/>',
  "mic": '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
  "store": '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
  "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  "handshake": '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  "star": '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
  "bus": '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  "plane": '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2"/>',
  "hotel": '<path d="M10 22v-6.57"/><path d="M12 11h.01"/><path d="M12 7h.01"/><path d="M14 15.43V22"/><path d="M15 16a5 5 0 0 0-6 0"/><path d="M16 11h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M8 7h.01"/><rect x="4" y="2" width="16" height="20" rx="2"/>',
  "map-pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  "leaf": '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
  "monitor-play": '<path d="M15.033 9.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56V7.648a.645.645 0 0 1 .967-.56z"/><path d="M12 17v4"/><path d="M8 21h8"/><rect x="2" y="3" width="20" height="14" rx="2"/>',
  "palette": '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
  "file-text": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  "circle-play": '<path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"/><circle cx="12" cy="12" r="10"/>',
  "presentation": '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
  "x": '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  "shield-user": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M6.376 18.91a6 6 0 0 1 11.249.003"/><circle cx="12" cy="11" r="4"/>',
  "check": '<path d="M20 6 9 17l-5-5"/>',
  "scan-line": '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  "circle-alert": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  "circle-help": '<circle cx="12" cy="12" r="10"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',
  "utensils": '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7"/>',
  "printer": '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  "paperclip": '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
  "arrow-up": '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  "arrow-down": '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  "arrow-left": '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  "calendar": '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>',
  "download": '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  "menu": '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
  "arrow-left-right": '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  "book-open": '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
  "zoom-in": '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>',
  "chevron-left": '<path d="m15 18-6-6 6-6"/>',
  "chevron-right": '<path d="m9 18 6-6-6-6"/>',
  "globe": '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  "mail": '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
  "phone": '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  "user": '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  "image-up": '<path d="M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21"/><path d="m14 19.5 3-3 3 3"/><path d="M17 22v-5.5"/><circle cx="9" cy="9" r="2"/>',
  "user-plus": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>'
};
/* lc("calendar") → <svg> ไอคอน Lucide ขนาดตามตัวอักษร (1em) สีตาม currentColor */
function lc(name, cls = "lc") {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LUCIDE[name] || ""}</svg>`;
}
/* ชื่อไอคอนกิจกรรม (ใช้ใน data.js) → ชื่อไอคอน Lucide */
const ICONS = { glass: "wine", mic: "mic", booth: "store", group: "users", shake: "handshake", star: "star", bus: "bus", plane: "plane", hotel: "hotel", pin: "map-pin", leaf: "leaf" };
function icon(name) {
  return lc(ICONS[name] || name, "lc-i");
}

/* ---------------- ปุ่มลอย: สื่อประชาสัมพันธ์ (Infographic / Motion / PowerPoint) ---------------- */
const MEDIA_ICONS = { media: "monitor-play", brand: "palette", info: "file-text", play: "circle-play", deck: "presentation", close: "x", admin: "shield-user" };
const mIcon = (k) => lc(MEDIA_ICONS[k], "lc-i");
function renderMediaDock() {
  if (document.getElementById("media-dock")) return;
  const items = [
    { k: "brand", href: () => "brand-infographic/", t: "Brand Infographic", d: ["md.brand", "แนวคิดการออกแบบ สี และฟอนต์"] },
    { k: "play", href: () => `motion/?lang=${LANG}`, t: "Motion Graphics", d: ["md.motion", "วิดีโอแนะนำงาน 30 วินาที"] },
    { k: "deck", href: () => "presentation/wtc2027-presentation-th.pptx", t: "PowerPoint", d: ["md.deck", "แนวคิดการออกแบบ 18 สไลด์ (ภาษาไทย)"], dl: true },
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
    <a class="md-fab md-admin" href="admin.html" aria-label="Admin">
      ${mIcon("admin")}<span class="md-tip" data-i18n="md.admin">สำหรับเจ้าหน้าที่ (Admin)</span>
    </a>
    <button class="md-fab md-toggle" id="md-toggle" type="button" aria-expanded="false" aria-controls="md-panel" aria-label="สื่อประชาสัมพันธ์">
      <span class="md-open">${mIcon("media")}</span><span class="md-x">${mIcon("close")}</span>
      <span class="md-tip" data-i18n="md.title">สื่อประชาสัมพันธ์</span>
    </button>`;
  document.body.appendChild(el);
  const btn = el.querySelector(".md-toggle");
  const set = (open) => { el.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); set(!el.classList.contains("open")); });
  document.addEventListener("click", (e) => { if (!el.contains(e.target)) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  // ลิงก์ infographic / motion เปิดตามภาษาที่เลือกอยู่
  onLang(() => el.querySelectorAll(".md-item").forEach((a) => (a.href = items[a.dataset.n].href())));
  // ปุ่มเป็นไอคอนอย่างเดียว ใช้ข้อความ tooltip เป็นชื่อสำหรับโปรแกรมอ่านหน้าจอ
  const lbl = () => el.querySelectorAll(".md-fab").forEach((b) => b.setAttribute("aria-label", b.querySelector(".md-tip").textContent));
  lbl(); onLang(lbl);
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
      <li><a href="${home}#exhibition" data-i18n="nav.exhibition">นิทรรศการ</a></li>
      <li><a href="${home}#agenda" data-i18n="nav.agenda">กำหนดการ</a></li>
      <li><a href="networking.html" class="${active === "bn" ? "active" : ""}" data-i18n="nav.bn">Business Networking</a></li>
      <li><a href="${home}#news" data-i18n="nav.news">ข่าวสาร</a></li>
      <li><a href="ticket.html" class="${active === "ticket" ? "active" : ""}" data-i18n="nav.ticket">บัตรเข้างาน</a></li>
    </ul>
    <div class="lang-switch" role="group" aria-label="Language">
      <button data-lang="th">TH</button><button data-lang="en">EN</button><button data-lang="zh">中文</button>
    </div>
    <a class="btn btn-gold btn-sm nav-cta" href="register.html" data-i18n="nav.register">ลงทะเบียน</a>
    <button class="menu-toggle" aria-label="Menu">${lc("menu", "lc-i lc-menu")}</button>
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
          <li><a href="ticket.html" data-i18n="nav.ticket">บัตรเข้างาน</a></li>
          <li><a href="networking.html" data-i18n="nav.bn">Business Networking</a></li>
          <li><a href="e-catalog.html">E-Catalog</a></li>
          <li><a href="index.html#agenda" data-i18n="nav.agenda">กำหนดการ</a></li>
          <li><a href="index.html#exhibition" data-i18n="nav.exhibition">นิทรรศการ</a></li>
          <li><a href="brand.html" data-i18n="foot.brand">แนวคิดการออกแบบ</a></li>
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
