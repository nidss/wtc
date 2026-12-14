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
  bars("ch-acts", ACTIVITIES.map((a) => [a.th.replace(/\s*\(.*\)/, ""), byAct[a.id] || 0, a.pax]));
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

/* ---------- ข้อมูลตัวอย่าง ---------- */
function seed() {
  const first = ["Somchai", "Malee", "Wei", "Li", "Ahmet", "Ji-woo", "Carlos", "Priya", "Anna", "Nguyen", "Budi", "Fatima", "John", "Siriporn", "Kittisak"];
  const last = ["Srisuk", "Wongsa", "Zhang", "Chen", "Yilmaz", "Park", "Silva", "Sharma", "Muller", "Van Anh", "Santoso", "Al-Hassan", "Smith", "Thongdee", "Rattana"];
  const ctry = ["Thailand", "Thailand", "Thailand", "Thailand", "China", "China", "Korea", "Türkiye", "Brazil", "India", "Vietnam", "Indonesia", "United Arab Emirates", "Netherlands", "United States", "Japan"];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const some = (a, n = 2) => [...new Set(Array.from({ length: 1 + Math.floor(Math.random() * n) }, () => pick(a).id))];
  const list = Store.regs();
  for (let i = 0; i < 60; i++) {
    const c = pick(ctry);
    const type = c === "Thailand" ? pick(["th_biz", "th_biz", "farmer", "gov", "research", "media", "public"]) : pick(["intl_biz", "intl_biz", "intl_biz", "research"]);
    const biz = type.endsWith("biz");
    const f = pick(first), l = pick(last);
    let acts = some(ACTIVITIES, 4);
    if (!acts.includes("opening")) acts.push("opening");
    list.push({
      id: uid("WTC27"), token: token(), title: pick(["mr", "mrs", "ms", "dr"]), first: f, last: l, position: pick(["Manager", "Director", "CEO", "Officer", "Researcher"]),
      org: `${pick(["Golden", "Siam", "Global", "Pacific", "Green", "Royal", "Asia"])} ${pick(["Starch", "Agro", "Trading", "Foods", "Bio"])} (Sample)`,
      country: c, phone: "+66 81 234 " + String(1000 + i), email: `${f}.${l}${i}@example.com`.toLowerCase(), app: pick(CONTACT_APPS), appid: `${f.toLowerCase()}${i}`,
      type, role: biz ? some(BIZ_ROLES) : [], products: biz ? some(PRODUCTS, 3) : [], downstream: type === "intl_biz" ? some(DOWNSTREAM) : [],
      acts, diet: pick(["none", "none", "halal", "veg"]), source: pick(SOURCES).id, pdpa: true,
      createdAt: new Date(Date.now() - Math.random() * 30 * 864e5).toISOString(), checkedIn: Math.random() < 0.2,
    });
  }
  Store.saveRegs(list);
  Store.log("[SYSTEM] สร้างข้อมูลตัวอย่าง 60 รายการ");
  seedVips();
  render();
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
  document.getElementById("t-act").innerHTML = `<option value="">ทุกกิจกรรม</option>` + ACTIVITIES.map((o) => `<option value="${o.id}">${o.th}</option>`).join("");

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
