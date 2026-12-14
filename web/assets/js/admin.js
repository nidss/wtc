/* =========================================================
   WTC 2027 - Dashboard Management System สำหรับเจ้าหน้าที่ (TOR 8.3.2 (2), 8.3.3 (3))
   หมายเหตุ: การล็อกอินนี้เป็นการสาธิตฝั่งเบราว์เซอร์เท่านั้น ระบบจริงต้องตรวจสิทธิ์ที่เซิร์ฟเวอร์
   ========================================================= */
LANG = "th"; // หน้าเจ้าหน้าที่ใช้ภาษาไทย
let view = "overview";

const L = (list, id) => (list.find((o) => o.id === id) || {}).th || id || "-";
const LS = (list, ids) => (ids || []).map((i) => L(list, i)).join(", ") || "-";

/* ---------- เข้าสู่ระบบ ---------- */
function login(e) {
  e.preventDefault();
  const ok = document.getElementById("u").value === "admin" && document.getElementById("p").value === "wtc2027";
  document.getElementById("login-err").style.display = ok ? "none" : "block";
  if (ok) { sessionStorage.setItem("wtc27_admin", "1"); openDash(); }
}
function openDash() {
  document.getElementById("login").style.display = "none";
  document.getElementById("dash").style.display = "grid";
  autoSeed();
  render();
}

/* ---------- กราฟแท่ง ---------- */
function bars(el, rows, max) {
  const m = max || Math.max(1, ...rows.map((r) => r[1]));
  document.getElementById(el).innerHTML = rows.length ? rows.map(([k, v, cap]) => `
    <div class="bar-row"><span>${esc(k)}${cap ? ` <small class="hint">/ ${cap}</small>` : ""}</span>
      <div class="bar"><i style="width:${(v / (cap || m)) * 100}%"></i></div><b>${v}</b></div>`).join("")
    : `<p class="hint">ยังไม่มีข้อมูล</p>`;
}
const countBy = (arr, fn) => arr.reduce((m, x) => { [].concat(fn(x)).forEach((k) => (m[k] = (m[k] || 0) + 1)); return m; }, {});

/* ---------- ภาพรวม ---------- */
function renderOverview() {
  const regs = Store.regs();
  const thai = regs.filter((r) => r.country === "Thailand").length;
  const countries = new Set(regs.map((r) => r.country)).size;
  const checked = regs.filter((r) => r.checkedIn).length;
  document.getElementById("kpis").innerHTML = `
    <div class="kpi"><span>ผู้ลงทะเบียนทั้งหมด</span><b>${regs.length}</b><small>เป้าหมายพิธีเปิด 600 คน</small></div>
    <div class="kpi"><span>ไทย / ต่างประเทศ</span><b>${thai} / ${regs.length - thai}</b><small>${countries} ประเทศ</small></div>
    <div class="kpi"><span>คณะผู้แทน (VIP)</span><b>${Vips.all().length}</b><small>${new Set(Vips.all().map((v) => v.delegation)).size} คณะ · ลงทะเบียนโดยเจ้าหน้าที่</small></div>
    <div class="kpi"><span>เช็กอินหน้างาน</span><b>${checked}</b><small>${regs.length ? Math.round((checked / regs.length) * 100) : 0}% ของผู้ลงทะเบียน</small></div>`;

  const byType = countBy(regs, (r) => r.type);
  bars("ch-type", PARTICIPANT_TYPES.map((o) => [o.th, byType[o.id] || 0]));
  const byAct = countBy(regs, (r) => r.acts);
  bars("ch-acts", PUBLIC_ACTS.map((a) => [a.th.replace(/\s*\(.*\)/, ""), byAct[a.id] || 0, a.pax]));
  const byC = Object.entries(countBy(regs, (r) => r.country)).sort((a, b) => b[1] - a[1]).slice(0, 10);
  bars("ch-country", byC);
  const byP = countBy(regs, (r) => r.products || []);
  bars("ch-prod", PRODUCTS.map((o) => [o.th, byP[o.id] || 0]));
}

/* ---------- ตารางผู้ลงทะเบียน ---------- */
function filteredRegs() {
  const q = document.getElementById("t-q").value.trim().toLowerCase();
  const ty = document.getElementById("t-type").value;
  const ac = document.getElementById("t-act").value;
  return Store.regs().filter((r) => (!ty || r.type === ty) && (!ac || r.acts.includes(ac)) &&
    (!q || [r.id, r.first, r.middle, r.last, r.email, r.org, r.country, r.phone].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function renderRegs() {
  const list = filteredRegs();
  document.getElementById("t-count").textContent = `${list.length} รายการ`;
  document.getElementById("t-body").innerHTML = list.map((r) => `<tr>
    <td><b>${esc(r.id)}</b>${r.updatedAt ? '<br><span class="badge g">แก้ไขแล้ว</span>' : ""}</td>
    <td>${esc(fullName(r))}<br><small class="hint">${esc(r.position)}</small></td>
    <td>${esc(r.org)}</td><td>${esc(r.country)}</td>
    <td><span class="badge">${esc(L(PARTICIPANT_TYPES, r.type))}</span></td>
    <td>${r.acts.map((a) => `<span class="badge g">${esc(L(ACTIVITIES, a).replace(/\s*\(.*\)/, ""))}</span>`).join(" ")}</td>
    <td>${esc(r.email)}<br><small class="hint">${esc(r.phone)}</small></td>
    <td><small>${esc(fmtDate(r.createdAt))}</small></td>
    <td><button class="btn btn-sm ${r.checkedIn ? "btn-gold" : "btn-ghost"}" data-ci="${r.id}">${r.checkedIn ? "เช็กอินแล้ว" : "เช็กอิน"}</button></td>
  </tr>`).join("") || `<tr><td colspan="9" class="hint" style="text-align:center;padding:30px">ไม่มีข้อมูล</td></tr>`;
  document.querySelectorAll("[data-ci]").forEach((b) => b.addEventListener("click", () => {
    const list2 = Store.regs();
    const r = list2.find((x) => x.id === b.dataset.ci);
    r.checkedIn = !r.checkedIn;
    Store.saveRegs(list2);
    Store.log(`[CHECK-IN] ${r.id} ${fullName(r)} = ${r.checkedIn ? "YES" : "NO"}`);
    renderRegs();
  }));
}

/* ---------- Business Networking ---------- */
function bnRows() {
  const regs = Store.regs();
  return Store.bn().map((p) => ({ ...p, r: regs.find((x) => x.id === p.reg) || {} }));
}
function renderBn() {
  const rows = bnRows();
  const meets = Store.get("wtc27_meet", []);
  const imp = rows.filter((p) => (p.r.role || []).includes("importer")).length;
  document.getElementById("bn-kpis").innerHTML = `
    <div class="kpi"><span>โปรไฟล์ทั้งหมด</span><b>${rows.length}</b></div>
    <div class="kpi"><span>ผู้นำเข้า</span><b>${imp}</b></div>
    <div class="kpi"><span>ต้องการล่าม</span><b>${rows.filter((p) => p.interp !== "none").length}</b></div>
    <div class="kpi"><span>คำขอนัดหมาย</span><b>${meets.length}</b></div>`;
  document.getElementById("bn-body").innerHTML = rows.map((p) => `<tr>
    <td><b>${esc(p.id)}</b><br><small class="hint">${esc(p.reg)}</small></td>
    <td>${esc(p.r.org)}</td><td>${esc(p.r.country)}</td>
    <td>${esc(LS(BIZ_ROLES, p.r.role))}</td><td>${esc(LS(PRODUCTS, p.r.products))}</td>
    <td>${esc(LS(LANGS_SPOKEN, p.langs))}<br><small class="hint">${esc(L(INTERPRETER, p.interp))}</small></td>
    <td>${esc(p.file || "-")}</td><td><small>${esc(fmtDate(p.updatedAt))}</small></td></tr>`).join("")
    || `<tr><td colspan="8" class="hint" style="text-align:center;padding:30px">ไม่มีข้อมูล</td></tr>`;
  document.getElementById("meet-body").innerHTML = meets.slice().reverse().map((m) => `<tr>
    <td>${esc(m.from)}</td><td>${esc(m.toOrg)}</td><td>${esc(m.slot)}</td><td><small>${esc(fmtDate(m.at))}</small></td></tr>`).join("")
    || `<tr><td colspan="4" class="hint" style="text-align:center;padding:30px">ไม่มีข้อมูล</td></tr>`;
}

function renderLog() {
  const logs = Store.get("wtc27_log", []);
  document.getElementById("log").innerHTML = logs.map((l) => `<div class="log-item"><time>${esc(fmtDate(l.at))}</time><span>${esc(l.msg)}</span></div>`).join("")
    || `<p class="hint">ยังไม่มีรายการ</p>`;
}

/* ---------- ส่งออก Excel (ไฟล์ .xls รูปแบบตาราง HTML เปิดได้ด้วย Excel) ---------- */
function exportExcel() {
  let head, rows, name;
  if (view === "vip") {
    ({ name, head, rows } = vipExport());
  } else if (view === "bn") {
    name = "WTC2027_BusinessNetworking";
    head = ["รหัสโปรไฟล์", "รหัสผู้ลงทะเบียน", "บริษัท", "ประเทศ", "บทบาท", "สินค้า", "ภาษา", "ล่าม", "รายละเอียด", "ไฟล์แนบ", "อัปเดต"];
    rows = bnRows().map((p) => [p.id, p.reg, p.r.org, p.r.country, LS(BIZ_ROLES, p.r.role), LS(PRODUCTS, p.r.products), LS(LANGS_SPOKEN, p.langs), L(INTERPRETER, p.interp), p.desc, p.file, p.updatedAt]);
  } else {
    name = "WTC2027_Registrations";
    head = ["รหัส", "คำนำหน้า", "ชื่อ", "ชื่อกลาง", "นามสกุล", "ตำแหน่ง", "หน่วยงาน", "ประเทศ", "โทรศัพท์", "อีเมล", "ช่องทางอื่น", "ID", "ประเภท", "บทบาท", "สินค้า", "ธุรกิจปลายน้ำ", "กิจกรรม", "อาหาร", "ทราบข่าวจาก", "PDPA", "ลงทะเบียน", "แก้ไขล่าสุด", "เช็กอิน"];
    rows = (view === "regs" ? filteredRegs() : Store.regs()).map((r) => [r.id, r.title, r.first, r.middle || "", r.last, r.position, r.org, r.country, r.phone, r.email, r.app, r.appid,
      L(PARTICIPANT_TYPES, r.type), LS(BIZ_ROLES, r.role), LS(PRODUCTS, r.products), LS(DOWNSTREAM, r.downstream), LS(ACTIVITIES, r.acts), r.diet, L(SOURCES, r.source),
      r.pdpa ? "ยินยอม" : "-", r.createdAt, r.updatedAt || "", r.checkedIn ? "Y" : ""]);
  }
  const html = `<html><head><meta charset="UTF-8"></head><body><table border="1">
    <tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>
    ${rows.map((r) => `<tr>${r.map((c) => `<td style="mso-number-format:'\\@'">${esc(c)}</td>`).join("")}</tr>`).join("")}
  </table></body></html>`;
  const blob = new Blob(["\ufeff" + html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name}_${new Date().toISOString().slice(0, 10)}.xls`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- ข้อมูลตัวอย่าง (mock data) ----------
   สร้างผู้ลงทะเบียน 80 ราย, โปรไฟล์ Business Networking, คำขอนัดหมาย, คณะผู้แทน VIP และบันทึกการแจ้งเตือน
   ข้อมูลทั้งหมดเป็นข้อมูลสมมติ (ชื่อหน่วยงานมีคำว่า Sample / อีเมล example.com) */
function seed() {
  let rnd = 0;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const some = (a, n = 2) => [...new Set(Array.from({ length: 1 + Math.floor(Math.random() * n) }, () => pick(a).id))];
  const ago = (days) => new Date(Date.now() - days * 864e5 - Math.random() * 864e5).toISOString();
  const PEOPLE = {
    Thailand: [["Somchai", "Srisuk"], ["Malee", "Wongsa"], ["Siriporn", "Thongdee"], ["Kittisak", "Rattana"], ["Anan", "Chaiyaporn"], ["Pimchanok", "Boonmee"], ["Wichai", "Saelim"], ["Nattaya", "Kaewkla"], ["Prasert", "Inthara"], ["Jiraporn", "Suksawat"]],
    China: [["Wei", "Zhang"], ["Li", "Chen"], ["Jun", "Wang"], ["Xiu", "Liu"], ["Hao", "Zhao"]],
    Japan: [["Hiroshi", "Tanaka"], ["Yuki", "Sato"], ["Kenji", "Suzuki"]],
    Korea: [["Ji-woo", "Park"], ["Min-jun", "Kim"]],
    Vietnam: [["Van Minh", "Nguyen"], ["Thi Lan", "Tran"]],
    Indonesia: [["Budi", "Santoso"], ["Siti", "Rahma"]],
    India: [["Priya", "Sharma"], ["Rahul", "Mehta"]],
    "Türkiye": [["Ahmet", "Yilmaz"]], Brazil: [["Carlos", "Silva"]], Netherlands: [["Anna", "de Vries"]],
    "United States": [["John", "Smith"]], "United Arab Emirates": [["Fatima", "Al-Hassan"]], Malaysia: [["Aisyah", "Ismail"]],
  };
  const W = [["Thailand", 46], ["China", 10], ["Japan", 4], ["Korea", 3], ["Vietnam", 4], ["Indonesia", 3], ["India", 3], ["Türkiye", 1], ["Brazil", 1], ["Netherlands", 2], ["United States", 1], ["United Arab Emirates", 1], ["Malaysia", 1]];
  const countryOf = () => { let r = Math.random() * 80; for (const [c, w] of W) { if ((r -= w) < 0) return c; } return "Thailand"; };
  const ORG_TH = ["สยามสตาร์ช", "อีสานแป้งมัน", "โคราชไบโอ", "เจริญผลมันสำปะหลัง", "ชลบุรีฟู้ดอินกรีเดียนท์", "สหกรณ์การเกษตรห้วยแถลง", "ไทยสาคู", "กาฬสินธุ์อะโกร"];
  const ORG_EN = ["Golden", "Pacific", "Global", "Green", "Royal", "Asia", "Prime", "Orient"];
  const ORG_EN2 = ["Starch", "Agro", "Trading", "Foods", "Bio Materials", "Ingredients", "Feed"];
  const POS = { th: ["กรรมการผู้จัดการ", "ผู้จัดการฝ่ายขาย", "ผู้จัดการฝ่ายส่งออก", "นักวิชาการ", "เจ้าหน้าที่"], en: ["CEO", "Purchasing Manager", "Director", "Sales Manager", "Researcher"] };

  const list = Store.regs();
  const fresh = [];
  for (let i = 0; i < 80; i++) {
    const c = countryOf();
    const th = c === "Thailand";
    const [f, l] = pick(PEOPLE[c]);
    const type = th ? pick(["th_biz", "th_biz", "th_biz", "farmer", "gov", "research", "media", "public"]) : pick(["intl_biz", "intl_biz", "intl_biz", "intl_biz", "research"]);
    const biz = type.endsWith("biz");
    const acts = ["opening", ...PUBLIC_ACTS.filter((a) => a.id !== "opening" && Math.random() < (a.id === "fieldtrip" ? 0.3 : a.id === "networking" ? (biz ? 0.75 : 0.1) : 0.55)).map((a) => a.id)];
    const org = th
      ? (type === "gov" ? pick(["กรมการค้าต่างประเทศ", "สำนักงานพาณิชย์จังหวัดนครราชสีมา", "กรมวิชาการเกษตร"]) : type === "research" ? pick(["มหาวิทยาลัยเกษตรศาสตร์", "สถาบันพัฒนามันสำปะหลังแห่งประเทศไทย", "มหาวิทยาลัยขอนแก่น"]) : type === "media" ? pick(["ไทยรัฐ", "ประชาชาติธุรกิจ", "Thai PBS"]) : `บริษัท ${pick(ORG_TH)} จำกัด`) + " (Sample)"
      : `${pick(ORG_EN)} ${pick(ORG_EN2)} ${pick(["Co., Ltd.", "Inc.", "Group", "LLC"])} (Sample)`;
    const created = ago(Math.random() * 45);
    const edited = Math.random() < 0.15;
    rnd++;
    const r = {
      id: uid("WTC27"), token: token(), title: pick(th ? ["mr", "mrs", "ms"] : ["mr", "ms", "dr"]), first: f, middle: "", last: l,
      position: pick(th ? POS.th : POS.en), org, country: c,
      phone: (th ? "+66 8" : "+00 ") + String(10000000 + Math.floor(Math.random() * 89999999)), email: `${f}.${l}${rnd}@example.com`.toLowerCase().replace(/\s+/g, ""),
      app: th ? "LINE" : pick(c === "China" ? ["WeChat"] : ["WhatsApp", ""]), appid: `${f.toLowerCase().replace(/\s+/g, "")}${rnd}`,
      type, role: biz ? (th ? some(BIZ_ROLES.filter((b) => b.id !== "importer"), 2) : ["importer"]) : [], products: biz ? some(PRODUCTS, 3) : [],
      downstream: type === "intl_biz" ? some(DOWNSTREAM) : [], acts,
      diet: pick(["none", "none", "none", "halal", "veg"]), source: pick(SOURCES).id, pdpa: true,
      createdAt: created, updatedAt: edited ? new Date(Math.min(Date.now(), Date.parse(created) + 3 * 864e5)).toISOString() : undefined,
      checkedIn: Math.random() < 0.15,
    };
    if (!r.app) r.appid = "";
    fresh.push(r);
  }
  Store.saveRegs(list.concat(fresh));

  /* โปรไฟล์ Business Networking จากผู้ประกอบการที่เลือกกิจกรรม networking */
  const DESC = {
    th: ["ผู้ผลิตแป้งมันสำปะหลังดิบและแป้งดัดแปร กำลังการผลิต 800 ตัน/วัน มาตรฐาน GMP / HACCP / Halal", "ผู้ส่งออกมันเส้นและมันอัดเม็ด ส่งออกจีนและยุโรป ทั้งแบบ bulk และตู้คอนเทนเนอร์", "ผู้ผลิตสาคูและไข่มุกมันสำปะหลังสำหรับธุรกิจชานมไข่มุก", "ผู้ผลิตแป้งดัดแปรสำหรับอุตสาหกรรมกระดาษและสิ่งทอ"],
    intl: ["Importer seeking long-term supply of native tapioca starch for food processing.", "Feed and ethanol raw material buyer, monthly import 10,000-30,000 t.", "Distributor of food ingredients looking for modified starch for dairy and bakery.", "Bioplastic manufacturer sourcing tapioca starch for compostable packaging."],
  };
  const bn = Store.bn();
  const bnNew = fresh.filter((r) => r.type.endsWith("biz") && r.acts.includes("networking")).map((r) => ({
    id: uid("BN27"), reg: r.id, desc: pick(r.country === "Thailand" ? DESC.th : DESC.intl),
    langs: r.country === "Thailand" ? ["th", "en"] : r.country === "China" ? ["zh"] : ["en"],
    interp: r.country === "Thailand" ? "none" : r.country === "China" ? "th-zh" : "th-en",
    file: Math.random() < 0.5 ? `company_profile_${r.id.slice(6)}.pdf` : "", updatedAt: ago(Math.random() * 20),
  }));
  Store.saveBn(bn.concat(bnNew));

  /* คำขอนัดหมาย: ผู้นำเข้าต่างประเทศ -> ผู้ประกอบการไทย */
  const buyers = bnNew.map((p) => fresh.find((r) => r.id === p.reg)).filter((r) => r.country !== "Thailand");
  const sellers = bnNew.map((p) => fresh.find((r) => r.id === p.reg)).filter((r) => r.country === "Thailand");
  const SLOTS = ["13:30 - 14:00", "14:00 - 14:30", "14:30 - 15:00", "15:00 - 15:30", "15:30 - 16:00", "16:00 - 16:30"];
  const meets = Store.get("wtc27_meet", []);
  const mNew = [];
  if (sellers.length) buyers.forEach((b) => {
    for (let k = 0; k < 1 + Math.floor(Math.random() * 3); k++) mNew.push({ from: b.id, to: "", toOrg: pick(sellers).org, slot: pick(SLOTS), at: ago(Math.random() * 10) });
  });
  Store.set("wtc27_meet", meets.concat(mNew));

  /* บันทึกการแจ้งเตือนย้อนหลัง เรียงตามเวลา */
  const logs = [
    ...fresh.map((r) => ({ at: r.createdAt, msg: `[NEW] ${r.id} ${fullName(r)} (${r.org}, ${r.country})` })),
    ...fresh.filter((r) => r.updatedAt).map((r) => ({ at: r.updatedAt, msg: `[EDIT] ${r.id} ${fullName(r)} แก้ไขข้อมูลการลงทะเบียน` })),
    ...bnNew.map((p) => ({ at: p.updatedAt, msg: `[BN-NEW] ${p.id} ${fresh.find((r) => r.id === p.reg).org}` })),
    ...mNew.map((m) => ({ at: m.at, msg: `[MEETING] ${m.from} -> ${m.toOrg} @ ${m.slot}` })),
  ];
  Store.set("wtc27_log", logs.concat(Store.get("wtc27_log", [])).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 300));
  Store.log(`[SYSTEM] สร้างข้อมูลตัวอย่าง: ผู้ลงทะเบียน ${fresh.length} ราย, BN ${bnNew.length} โปรไฟล์, นัดหมาย ${mNew.length} รายการ`);
  seedVips();
  render();
}

/* เปิด Dashboard ครั้งแรกในเบราว์เซอร์นี้: ใส่ข้อมูลตัวอย่างให้อัตโนมัติ (ล้างทิ้งได้ด้วยปุ่ม "ล้างข้อมูลทั้งหมด") */
function autoSeed() {
  if (localStorage.getItem("wtc27_seeded")) return;
  localStorage.setItem("wtc27_seeded", "1");
  if (!Store.regs().length && !Vips.all().length) seed();
}

/* ---------- แสดงผล ---------- */
const TITLES_V = { overview: "ภาพรวมการลงทะเบียน", regs: "ผู้ลงทะเบียน (หน้าเว็บ)", vip: "คณะผู้แทนต่างประเทศ (VIP)", bn: "Business Networking", log: "การแจ้งเตือน / การแก้ไขข้อมูล" };
function render() {
  document.querySelectorAll(".dash-side nav button[data-v]").forEach((b) => b.classList.toggle("on", b.dataset.v === view));
  document.querySelectorAll(".dash-view").forEach((s) => s.classList.toggle("on", s.id === "v-" + view));
  document.getElementById("dash-title").textContent = TITLES_V[view];
  if (view === "overview") renderOverview();
  if (view === "regs") renderRegs();
  if (view === "vip") renderVip();
  if (view === "bn") renderBn();
  if (view === "log") renderLog();
}

document.addEventListener("DOMContentLoaded", () => {
  const brand = `${leafLogo()}<span class="brand-text"><b>WTC 2027</b><small>STAFF DASHBOARD</small></span>`;
  document.getElementById("login-brand").innerHTML = brand;
  document.getElementById("side-brand").innerHTML = brand;
  document.getElementById("t-type").innerHTML = `<option value="">ทุกประเภท</option>` + PARTICIPANT_TYPES.map((o) => `<option value="${o.id}">${o.th}</option>`).join("");
  document.getElementById("t-act").innerHTML = `<option value="">ทุกกิจกรรม</option>` + PUBLIC_ACTS.map((o) => `<option value="${o.id}">${o.th}</option>`).join("");

  document.getElementById("login-form").addEventListener("submit", login);
  if (sessionStorage.getItem("wtc27_admin")) openDash();
  document.querySelectorAll(".dash-side nav button[data-v]").forEach((b) => b.addEventListener("click", () => { view = b.dataset.v; render(); }));
  document.getElementById("logout").addEventListener("click", () => { sessionStorage.removeItem("wtc27_admin"); location.reload(); });
  ["t-q", "t-type", "t-act"].forEach((id) => document.getElementById(id).addEventListener("input", renderRegs));
  document.getElementById("exp-xls").addEventListener("click", exportExcel);
  document.getElementById("seed").addEventListener("click", seed);
  document.getElementById("clear").addEventListener("click", () => {
    if (!confirm("ลบข้อมูลการลงทะเบียนทั้งหมดในเบราว์เซอร์นี้?")) return;
    ["wtc27_regs", "wtc27_bn", "wtc27_meet", "wtc27_log", "wtc27_vips"].forEach((k) => localStorage.removeItem(k));
    render();
  });
  // อัปเดตแบบเรียลไทม์เมื่อมีการลงทะเบียนจากแท็บอื่น
  window.addEventListener("storage", (e) => { if (e.key && e.key.startsWith("wtc27_")) render(); });
});
