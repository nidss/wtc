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
  if (ok) {
    sessionStorage.setItem("wtc27_admin", "1");
    // กลับไปหน้าที่ขอเข้าสู่ระบบ (เช่น หน้าสแกนเช็กอิน)
    const next = new URLSearchParams(location.search).get("next");
    if (next && /^[a-z-]+\.html$/.test(next)) { location.href = next; return; }
    openDash();
  }
}
function openDash() {
  document.getElementById("login").style.display = "none";
  document.getElementById("dash").style.display = "grid";
  autoSeed();
  migrateSamples();
  render();
}
/* เบราว์เซอร์ที่มีข้อมูลตัวอย่างชุดเก่า: เติมไฟล์ PDF ตัวอย่างและประวัติเช็กอินให้ครบ */
function migrateSamples() {
  const regs = Store.regs();
  const miss = Store.bn().filter((p) => p.file && !p.fileId && /\(Sample\)$/.test((regs.find((r) => r.id === p.reg) || {}).org || ""));
  if (miss.length && !seedingFiles) seedFiles(miss, regs);
  // ข้อมูลตัวอย่างชุดเก่า (ก่อนมีห้องย่อย / การเดินทาง / สิทธิ์งานเลี้ยง): เติมให้ครบ
  if (regs.some((r) => /\(Sample\)$/.test(r.org || "") && r.travel === undefined)) {
    regs.forEach((r) => { if (/\(Sample\)$/.test(r.org || "") && r.travel === undefined) enrichSample(r); });
    Store.saveRegs(regs);
    if (!Store.get("wtc27_mou", []).length) seedMou();
  }
  if (!localStorage.getItem("wtc27_ci")) {
    const h = regs.flatMap((r) => Object.entries(Checkin.of(r)).map(([act, at]) => ({ at, reg: r.id, act, method: "manual" })));
    Store.set("wtc27_ci", h.sort((x, y) => y.at.localeCompare(x.at)));
  }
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
  // ห้องย่อย A - D เทียบที่นั่ง
  const byRoom = countBy(regs.filter((r) => r.acts.includes("breakout") && r.room), (r) => r.room);
  bars("ch-room", BREAKOUTS.map((b) => [`ห้อง ${b.id}: ${b.t.th}`, byRoom[b.id] || 0, b.cap]));
  // อาหารพิเศษ (ใช้สั่งอาหารแต่ละงาน)
  const byDiet = countBy(regs.filter((r) => r.diet && r.diet !== "none"), (r) => r.diet);
  bars("ch-diet", Object.entries(byDiet).map(([k, v]) => [DIET_TH[k] || k, v]).sort((a, b) => b[1] - a[1]));
  // การเดินทาง: จำนวนผู้เดินทางถึงรายวัน + ผู้ติดตาม + พักโรงแรมหลัก
  const byArr = countBy(regs.filter((r) => r.arrAt), (r) => r.arrAt.slice(0, 10));
  bars("ch-arr", [
    ...Object.entries(byArr).sort().map(([d, v]) => [`ถึง ${new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short" })}`, v]),
    ["มีผู้ติดตาม / คู่สมรส", regs.filter((r) => r.companion === "yes").length],
    ["พัก Marriott Marquis", regs.filter((r) => r.hotel === "marriott").length],
  ]);
  // สิทธิ์งานเลี้ยง (เชิญโดยเจ้าหน้าที่)
  bars("ch-inv", ACTIVITIES.filter((a) => a.vip).map((a) => [actShort(a.id), regs.filter((r) => (r.invites || []).includes(a.id)).length + Vips.all().length, a.pax]));
}
const DIET_TH = { halal: "ฮาลาล", veg: "มังสวิรัติ", vegan: "วีแกน", nopork: "ไม่ทานหมู", nobeef: "ไม่ทานเนื้อวัว", allergy: "แพ้อาหาร", other: "อื่น ๆ" };

/* ---------- ตารางผู้ลงทะเบียน ---------- */
function filteredRegs() {
  const q = document.getElementById("t-q").value.trim().toLowerCase();
  const ty = document.getElementById("t-type").value;
  const ac = document.getElementById("t-act").value;
  const rm = document.getElementById("t-room").value;
  const ex = document.getElementById("t-extra").value;
  const EX = {
    flight: (r) => !!r.arrFlight, companion: (r) => r.companion === "yes", diet: (r) => r.diet && r.diet !== "none",
    invited: (r) => (r.invites || []).length > 0, files: (r) => (r.files || []).length > 0, notin: (r) => !r.checkedIn, reprint: (r) => r.badgePrints > 0,
  };
  return Store.regs().filter((r) => (!ty || r.type === ty) && (!ac || Checkin.allowed(r).includes(ac)) && (!rm || (r.room === rm && r.acts.includes("breakout"))) && (!ex || EX[ex](r)) &&
    (!q || [r.id, r.first, r.middle, r.last, r.email, r.org, r.country, r.phone].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function renderRegs() {
  const list = filteredRegs();
  document.getElementById("t-count").textContent = `${list.length} รายการ`;
  setTimeout(() => hydrateFiles(document.getElementById("t-body")));
  document.getElementById("t-body").innerHTML = list.map((r) => `<tr>
    <td><b>${esc(r.id)}</b>${r.updatedAt ? '<br><span class="badge g">แก้ไขแล้ว</span>' : ""}</td>
    <td>${esc(fullName(r))}<br><small class="hint">${esc(r.position)}</small></td>
    <td>${esc(r.org)}</td><td>${esc(r.country)}</td>
    <td><span class="badge">${esc(L(PARTICIPANT_TYPES, r.type))}</span></td>
    <td>${r.acts.map((a) => `<span class="badge g">${esc(actShort(a))}${a === "breakout" && r.room ? " " + esc(r.room) : ""}</span>`).join(" ")}
      <div class="inv-tg">${ACTIVITIES.filter((a) => a.vip).map((a) => `<button class="${(r.invites || []).includes(a.id) ? "on" : ""}" data-inv="${a.id}" data-reg="${esc(r.id)}" title="มอบ / ยกเลิกสิทธิ์ ${esc(actShort(a.id))}">${a.id === "gala" ? "Gala" : "Reception"}</button>`).join("")}</div></td>
    <td class="reg-extra">${extraCell(r)}</td>
    <td>${esc(r.email)}<br><small class="hint">${esc(r.phone)}</small></td>
    <td><small>${esc(fmtDate(r.createdAt))}</small></td>
    <td>${ciCell(r)}</td>
  </tr>`).join("") || `<tr><td colspan="10" class="hint" style="text-align:center;padding:30px">ไม่มีข้อมูล</td></tr>`;
}
const actShort = (id) => L(ACTIVITIES, id).replace(/\s*\(.*\)/, "");
// ข้อมูลเพิ่มเติมสำหรับการรับรอง: เที่ยวบิน ผู้ติดตาม อาหาร ไฟล์แนบ บัตรที่พิมพ์ซ้ำ
function extraCell(r) {
  const x = [];
  if (r.arrFlight || r.arrAt) x.push(`${lc("plane")} ${esc(r.arrFlight || "")} ${esc((r.arrAt || "").replace("T", " ").slice(5))}${r.depFlight ? ` / ${esc(r.depFlight)} ${esc((r.depAt || "").replace("T", " ").slice(5))}` : ""}`);
  if (r.hotel) x.push(`${lc("hotel")} ${esc(r.hotel === "marriott" ? "Marriott Marquis" : r.hotel === "other" ? r.hotelOther || "อื่น ๆ" : "ไม่พัก")}`);
  if (r.companion === "yes") x.push(`${lc("users")} ${esc(r.compName)}${r.compRel ? ` (${esc(r.compRel)})` : ""}`);
  if (r.diet && r.diet !== "none") x.push(`${lc("utensils")} ${esc(DIET_TH[r.diet] || r.diet)}${r.dietNote ? `: ${esc(r.dietNote)}` : ""}`);
  if (r.type === "speaker") x.push(`${lc("mic")} ${esc(r.talk || "")}`);
  (r.files || []).forEach((f) => x.push(`<a data-file-link="${esc(f.id)}" target="_blank" rel="noopener">${lc("paperclip")} ${esc(f.name)}</a>`));
  if (r.badgePrints) x.push(`${lc("printer")} พิมพ์บัตร ${r.badgePrints} ครั้ง`);
  return x.length ? x.map((v) => `<small>${v}</small>`).join("") : `<span class="hint">-</span>`;
}
// มอบ / ยกเลิกสิทธิ์งานที่ต้องได้รับเชิญ
function toggleInvite(id, act) {
  const list = Store.regs();
  const r = list.find((x) => x.id === id);
  if (!r) return;
  const has = (r.invites || []).includes(act);
  r.invites = has ? r.invites.filter((a) => a !== act) : [...(r.invites || []), act];
  Store.saveRegs(list);
  Store.log(`[INVITE] ${has ? "ยกเลิก" : "มอบ"}สิทธิ์ ${actShort(act)} ให้ ${r.id} ${fullName(r)}`);
  renderRegs();
}
function ciCell(r) {
  const cis = Checkin.of(r);
  const all = Checkin.allowed(r);
  const done = all.filter((a) => cis[a]);
  return done.length ? `<span class="badge ok">${done.length}/${all.length} กิจกรรม</span><br><small class="hint">${esc(done.map(actShort).join(", "))}</small>` : `<span class="hint">-</span>`;
}

/* ---------- เช็กอินหน้างาน (สรุปรายกิจกรรม อัปเดตเรียลไทม์) ---------- */
function renderCheckin() {
  const regs = Store.regs();
  const hist = Checkin.history();
  const any = regs.filter((r) => Object.keys(Checkin.of(r)).length).length;
  const today = new Date().toISOString().slice(0, 10);
  const total = regs.reduce((n, r) => n + Checkin.allowed(r).length, 0);
  const done = regs.reduce((n, r) => n + Checkin.allowed(r).filter((a) => Checkin.of(r)[a]).length, 0);
  document.getElementById("ci-kpis").innerHTML = `
    <div class="kpi"><span>ผู้เข้าร่วมที่มาแล้ว</span><b>${any}</b><small>จาก ${regs.length} คน</small></div>
    <div class="kpi"><span>เช็กอินรวมทุกกิจกรรม</span><b>${done}</b><small>จาก ${total} สิทธิ์ (${total ? Math.round((done / total) * 100) : 0}%)</small></div>
    <div class="kpi"><span>สแกนวันนี้</span><b>${hist.filter((h) => h.at.slice(0, 10) === today).length}</b><small>ครั้ง</small></div>
    <div class="kpi"><span>สแกนล่าสุด</span><b style="font-size:1.4rem">${hist[0] ? esc(new Date(hist[0].at).toLocaleTimeString("th-TH", { timeStyle: "short" })) : "-"}</b><small>${hist[0] ? esc(actShort(hist[0].act)) : "ยังไม่มีการสแกน"}</small></div>`;
  document.getElementById("ci-body").innerHTML = ACTIVITIES.map((a) => {
    const reg = regs.filter((r) => Checkin.allowed(r).includes(a.id));
    const ci = reg.filter((r) => Checkin.of(r)[a.id]).length;
    const pct = reg.length ? Math.round((ci / reg.length) * 100) : 0;
    return `<tr><td><b>${esc(actShort(a.id))}</b>${a.vip ? ' <span class="badge">เชิญ</span>' : ""}<br><small class="hint">${esc(VENUES[a.day].th)}</small></td><td>${esc(dayDate(a.day))}</td><td>${reg.length}</td><td><b>${ci}</b></td><td>${reg.length - ci}</td>
      <td><div class="bar"><i style="width:${pct}%"></i></div><small class="hint">${pct}%</small></td></tr>`;
  }).join("");
  document.getElementById("ci-live").textContent = `● อัปเดตล่าสุด ${new Date().toLocaleTimeString("th-TH")}`;
  const M = { qr: "สแกน QR", manual: "กรอกรหัส / ค้นหาชื่อ", force: "อนุญาตพิเศษ" };
  document.getElementById("ci-recent").innerHTML = hist.slice(0, 15).map((h) => {
    const r = regs.find((x) => x.id === h.reg) || {};
    return `<tr><td><small>${esc(fmtDate(h.at))}</small></td><td><b>${esc(h.reg)}</b></td><td>${esc(r.id ? fullName(r) : "-")}</td><td>${esc(r.org || "-")}</td><td><span class="badge g">${esc(actShort(h.act))}</span></td><td><small>${esc(M[h.method] || h.method)}</small></td></tr>`;
  }).join("") || `<tr><td colspan="6" class="hint" style="text-align:center;padding:30px">ยังไม่มีการเช็กอิน</td></tr>`;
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
    <td>${p.fileId ? `<a data-file-link="${esc(p.fileId)}" target="_blank" rel="noopener">${lc("paperclip")} ${esc(p.file)}</a>` : esc(p.file || "-")}</td><td><small>${esc(fmtDate(p.updatedAt))}</small></td></tr>`).join("")
    || `<tr><td colspan="8" class="hint" style="text-align:center;padding:30px">ไม่มีข้อมูล</td></tr>`;
  document.getElementById("meet-body").innerHTML = meets.slice().reverse().map((m) => `<tr>
    <td>${esc(m.from)}</td><td>${esc(m.toOrg)}</td><td>${esc(m.slot)}</td><td><small>${esc(fmtDate(m.at))}</small></td></tr>`).join("")
    || `<tr><td colspan="4" class="hint" style="text-align:center;padding:30px">ไม่มีข้อมูล</td></tr>`;
  hydrateFiles(document.getElementById("bn-body"));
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
  } else if (view === "mou") {
    ({ name, head, rows } = mouExport());
  } else if (view === "program") {
    ({ name, head, rows } = programExport());
  } else if (view === "bn") {
    name = "WTC2027_BusinessNetworking";
    head = ["รหัสโปรไฟล์", "รหัสผู้ลงทะเบียน", "บริษัท", "ประเทศ", "บทบาท", "สินค้า", "ภาษา", "ล่าม", "รายละเอียด", "ไฟล์แนบ", "อัปเดต"];
    rows = bnRows().map((p) => [p.id, p.reg, p.r.org, p.r.country, LS(BIZ_ROLES, p.r.role), LS(PRODUCTS, p.r.products), LS(LANGS_SPOKEN, p.langs), L(INTERPRETER, p.interp), p.desc, p.file, p.updatedAt]);
  } else {
    name = "WTC2027_Registrations";
    head = ["รหัส", "คำนำหน้า", "ชื่อ", "ชื่อกลาง", "นามสกุล", "ตำแหน่ง", "หน่วยงาน", "ประเทศ", "โทรศัพท์", "อีเมล", "ช่องทางอื่น", "ID", "ประเภท", "บทบาท", "สินค้า", "ธุรกิจปลายน้ำ", "กิจกรรม", "ห้องย่อย", "สิทธิ์ที่ได้รับเชิญ", "อาหาร", "รายละเอียดอาหาร", "การเดินทาง", "เที่ยวบินขาเข้า", "วันเวลาถึง", "เที่ยวบินขาออก", "วันเวลาออก", "ที่พัก", "ผู้ติดตาม", "ความสัมพันธ์", "สถานะตลาด", "ข้อมูลบริษัท", "เว็บไซต์", "หัวข้อบรรยาย", "เวที", "ไฟล์แนบ", "ทราบข่าวจาก", "PDPA", "ลงทะเบียน", "แก้ไขล่าสุด", "เช็กอิน", "พิมพ์บัตร (ครั้ง)"];
    rows = (view === "regs" ? filteredRegs() : Store.regs()).map((r) => [r.id, r.title, r.first, r.middle || "", r.last, r.position, r.org, r.country, r.phone, r.email, r.app, r.appid,
      L(PARTICIPANT_TYPES, r.type), LS(BIZ_ROLES, r.role), LS(PRODUCTS, r.products), LS(DOWNSTREAM, r.downstream), LS(ACTIVITIES, r.acts), r.room || "", LS(ACTIVITIES, r.invites),
      DIET_TH[r.diet] || "-", r.dietNote || "", L(TRAVEL_MODES, r.travel), r.arrFlight || "", r.arrAt || "", r.depFlight || "", r.depAt || "",
      r.hotel === "other" ? r.hotelOther : L(HOTELS, r.hotel), r.compName || "", r.compRel || "", L(MARKET_STATUS, r.market), r.companyDesc || "", r.website || "",
      r.talk || "", r.session || "", (r.files || []).map((f) => f.name).join(", "), L(SOURCES, r.source),
      r.pdpa ? "ยินยอม" : "-", r.createdAt, r.updatedAt || "", Checkin.allowed(r).filter((a) => Checkin.of(r)[a]).map(actShort).join(", "), r.badgePrints || 0]);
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
    };
    // เช็กอินตัวอย่าง: ราว 1 ใน 3 มาถึงงานแล้ว
    if (Math.random() < 0.35) {
      r.checkins = {};
      r.acts.forEach((a, k) => { if (k === 0 || Math.random() < 0.5) r.checkins[a] = new Date(Date.now() - Math.random() * 5 * 3600e3).toISOString(); });
      r.checkedIn = true;
    }
    if (!r.app) r.appid = "";
    enrichSample(r);
    fresh.push(r);
  }
  // วิทยากรตัวอย่าง: สัมมนาหลัก 2 คน และห้องย่อยห้องละ 2 คน
  const SPK = [["Dr. Somsak", "Kaewmanee", "Thailand", "seminar", "Global Tapioca Outlook 2027"], ["Prof. Lin", "Wei", "China", "seminar", "China Demand for Tapioca Starch"],
    ...BREAKOUTS.flatMap((bk, i) => [[`Speaker ${bk.id}1`, "(Sample)", i % 2 ? "Japan" : "Thailand", bk.id, `${bk.t.en}: Insight ${i + 1}`], [`Speaker ${bk.id}2`, "(Sample)", i % 2 ? "Thailand" : "Netherlands", bk.id, `${bk.t.en}: Case Study`]])];
  SPK.forEach(([f, l, c, session, talk]) => {
    rnd++;
    fresh.push({
      id: uid("WTC27"), token: token(), title: "dr", first: f, middle: "", last: l, position: "Keynote Speaker", org: `${c === "Thailand" ? "Kasetsart University" : "Global Starch Institute"} (Sample)`, country: c,
      phone: "+66 2 000 0000", email: `speaker${rnd}@example.com`, app: "", appid: "", type: "speaker", role: [], products: [], downstream: [], market: "",
      acts: session === "seminar" ? ["opening"] : ["opening", "breakout"], room: session === "seminar" ? "" : session, talk, session, bio: "Sample speaker profile for demonstration.",
      travel: c === "Thailand" ? "local" : "intl", hotel: c === "Thailand" ? "" : "marriott", companion: "no", diet: "none", source: "dft", pdpa: true,
      invites: ["reception", "gala"], createdAt: ago(Math.random() * 30), files: [],
    });
  });
  Store.saveRegs(list.concat(fresh));
  seedSpeakerFiles(fresh.filter((r) => r.type === "speaker"));
  seedMou();
  const ciNew = fresh.flatMap((r) => Object.entries(r.checkins || {}).map(([act, at]) => ({ at, reg: r.id, act, method: Math.random() < 0.9 ? "qr" : "manual" })));
  Store.set("wtc27_ci", ciNew.concat(Checkin.history()).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 1000));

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
  seedFiles(bnNew, fresh);

  /* คำขอนัดหมาย: ผู้นำเข้าต่างประเทศ -> ผู้ประกอบการไทย */
  const buyers = bnNew.map((p) => fresh.find((r) => r.id === p.reg)).filter((r) => r.country !== "Thailand");
  const sellers = bnNew.map((p) => fresh.find((r) => r.id === p.reg)).filter((r) => r.country === "Thailand");
  const SLOTS = ["13:30 - 14:00", "14:00 - 14:30", "14:30 - 15:00", "15:00 - 15:30", "15:30 - 16:00", "16:00 - 16:30"];
  const meets = Store.get("wtc27_meet", []);
  const mNew = [];
  // ไม่ให้ผู้ซื้อหรือผู้ขายมีนัดซ้อนในช่วงเวลาเดียวกัน
  const busy = new Set();
  if (sellers.length) buyers.forEach((b) => {
    for (let k = 0; k < 1 + Math.floor(Math.random() * 3); k++) {
      const sel = pick(sellers), slot = pick(SLOTS);
      if (busy.has(`${b.id}|${slot}`) || busy.has(`${sel.org}|${slot}`)) continue;
      busy.add(`${b.id}|${slot}`); busy.add(`${sel.org}|${slot}`);
      mNew.push({ from: b.id, to: "", toOrg: sel.org, slot, at: ago(Math.random() * 10) });
    }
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

/* ข้อมูลเพิ่มเติมตัวอย่าง: ห้องย่อย การเดินทาง ผู้ติดตาม อาหาร สิทธิ์งานเลี้ยง */
function enrichSample(r) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const th = r.country === "Thailand";
  const biz = (r.type || "").endsWith("biz");
  const type = r.type;
  if (r.acts.includes("breakout")) r.room = pick(BREAKOUTS).id;
  r.travel = th ? pick(["local", "local", "domestic"]) : "intl";
  if (!th) {
    const day = 12 + Math.floor(Math.random() * 3);
    r.arrFlight = `${pick(["TG", "CX", "JL", "KE", "EK", "SQ", "CZ"])} ${100 + Math.floor(Math.random() * 800)}`;
    r.arrAt = `2027-03-${day}T${String(6 + Math.floor(Math.random() * 16)).padStart(2, "0")}:${pick(["05", "20", "35", "50"])}`;
    r.depFlight = `${r.arrFlight.slice(0, 2)} ${100 + Math.floor(Math.random() * 800)}`;
    r.depAt = `2027-03-${16 + Math.floor(Math.random() * 3)}T${String(8 + Math.floor(Math.random() * 14)).padStart(2, "0")}:${pick(["10", "25", "40", "55"])}`;
    r.hotel = Math.random() < 0.75 ? "marriott" : "other";
    if (r.hotel === "other") r.hotelOther = pick(["Centara Grand (Sample)", "Hilton Sukhumvit (Sample)"]);
  } else if (r.travel === "domestic") r.hotel = pick(["marriott", "other", "none"]);
  if (Math.random() < 0.12) { r.companion = "yes"; r.compName = `${pick(["Anna", "Mei", "Somying", "David", "Yuki"])} ${r.last}`; r.compRel = pick(["คู่สมรส", "ผู้ช่วย", "Spouse"]); } else r.companion = "no";
  if (r.diet === "none" && Math.random() < 0.08) { r.diet = "allergy"; r.dietNote = pick(["Peanut", "Seafood", "Gluten"]); }
  r.market = biz ? pick(MARKET_STATUS).id : "";
  r.invites = !th && biz && Math.random() < 0.4 ? ["reception", "gala"] : type === "gov" && Math.random() < 0.5 ? ["gala"] : [];
  if (Math.random() < 0.05) r.badgePrints = 1;
}

/* ไฟล์ PDF ตัวอย่างของโปรไฟล์ BN ที่มีเอกสารแนบ (สร้าง PDF หน้าเดียวแบบง่าย เก็บใน FileStore) */
function samplePdf(lines) {
  const txt = lines.map((l, i) => `BT /F1 ${i ? 13 : 20} Tf 60 ${760 - i * 30} Td (${l.replace(/[()\\]/g, "").replace(/[^\x20-\x7e]/g, "")}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${txt.length} >>\nstream\n${txt}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n";
  const offs = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([out], { type: "application/pdf" });
}
// ไฟล์นำเสนอตัวอย่างของวิทยากร (PDF หน้าเดียว)
async function seedSpeakerFiles(spk) {
  try {
    const list = Store.regs();
    for (const sp of spk) {
      const name = `slides_${sp.id.slice(6)}.pdf`;
      const blob = samplePdf([sp.talk, `${sp.first} ${sp.last}`, sp.org, "Presentation slides (Sample document for demo)"]);
      const id = await FileStore.put(new File([blob], name, { type: "application/pdf" }), { source: "register", owner: `${sp.id} · ${sp.org}`, note: `ไฟล์นำเสนอวิทยากร: ${sp.talk}`, at: sp.createdAt });
      const rec = list.find((x) => x.id === sp.id);
      if (rec) rec.files = [{ id, kind: "slides", name, size: blob.size }];
    }
    Store.saveRegs(list);
    render();
  } catch { /* เบราว์เซอร์ไม่รองรับ IndexedDB */ }
}
let seedingFiles = false;
async function seedFiles(bnNew, fresh) {
  seedingFiles = true;
  try {
    const all = Store.bn();
    for (const p of bnNew.filter((b) => b.file)) {
      const r = fresh.find((x) => x.id === p.reg);
      const blob = samplePdf([r.org, "Company Profile (Sample document for demo)", `Country: ${r.country}`, p.desc.slice(0, 80), `Contact: ${r.email}`]);
      const id = await FileStore.put(new File([blob], p.file, { type: "application/pdf" }), { source: "networking", owner: `${r.id} · ${r.org}`, note: "เอกสารแนะนำบริษัท (ตัวอย่าง)", at: p.updatedAt });
      const rec = all.find((b) => b.id === p.id);
      if (rec) rec.fileId = id;
    }
    Store.saveBn(all);
    render();
  } catch { /* เบราว์เซอร์ไม่รองรับ IndexedDB */ }
  seedingFiles = false;
}

/* เปิด Dashboard ครั้งแรกในเบราว์เซอร์นี้: ใส่ข้อมูลตัวอย่างให้อัตโนมัติ (ล้างทิ้งได้ด้วยปุ่ม "ล้างข้อมูลทั้งหมด") */
function autoSeed() {
  if (localStorage.getItem("wtc27_seeded")) return;
  localStorage.setItem("wtc27_seeded", "1");
  if (!Store.regs().length && !Vips.all().length) seed();
}

/* ---------- แสดงผล ---------- */
const TITLES_V = { overview: "ภาพรวมการลงทะเบียน", regs: "ผู้ลงทะเบียน (หน้าเว็บ)", vip: "คณะผู้แทนต่างประเทศ (VIP)", program: "ห้องย่อยและวิทยากร", mou: "MOU / MOA", bn: "Business Networking", checkin: "เช็กอินหน้างาน", cms: "จัดการเนื้อหา (CMS)", files: "คลังไฟล์", log: "การแจ้งเตือน / การแก้ไขข้อมูล" };
function render() {
  document.querySelectorAll(".dash-side nav button[data-v]").forEach((b) => b.classList.toggle("on", b.dataset.v === view));
  document.querySelectorAll(".dash-view").forEach((s) => s.classList.toggle("on", s.id === "v-" + view));
  document.getElementById("dash-title").textContent = TITLES_V[view];
  if (view === "overview") renderOverview();
  if (view === "regs") renderRegs();
  if (view === "vip") renderVip();
  if (view === "bn") renderBn();
  if (view === "program") renderProgram();
  if (view === "mou") renderMou();
  if (view === "checkin") renderCheckin();
  if (view === "cms") renderCms();
  if (view === "files") renderFiles();
  if (view === "log") renderLog();
}

document.addEventListener("DOMContentLoaded", () => {
  const brand = `${leafLogo()}<span class="brand-text"><b>WTC 2027</b><small>STAFF DASHBOARD</small></span>`;
  document.getElementById("login-brand").innerHTML = brand;
  document.getElementById("side-brand").innerHTML = brand;
  document.getElementById("t-type").innerHTML = `<option value="">ทุกประเภท</option>` + PARTICIPANT_TYPES.map((o) => `<option value="${o.id}">${o.th}</option>`).join("");
  document.getElementById("t-act").innerHTML = `<option value="">ทุกกิจกรรม / สิทธิ์</option>` + ACTIVITIES.map((o) => `<option value="${o.id}">${o.th}</option>`).join("");
  document.getElementById("t-room").innerHTML = `<option value="">ทุกห้องย่อย</option>` + BREAKOUTS.map((b) => `<option value="${b.id}">ห้อง ${b.id}: ${b.t.th}</option>`).join("");
  document.getElementById("t-extra").innerHTML = `<option value="">ข้อมูลเพิ่มเติม: ทั้งหมด</option>` + [["flight", "มีเที่ยวบิน (arrival / departure)"], ["companion", "มีผู้ติดตาม / คู่สมรส"], ["diet", "อาหารพิเศษ / แพ้อาหาร"], ["invited", "ได้รับเชิญงานเลี้ยง"], ["files", "มีไฟล์แนบ"], ["notin", "ยังไม่เช็กอิน"], ["reprint", "พิมพ์บัตรซ้ำ"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
  document.getElementById("t-body").addEventListener("click", (e) => { const b = e.target.closest("[data-inv]"); if (b) toggleInvite(b.dataset.reg, b.dataset.inv); });

  document.getElementById("login-form").addEventListener("submit", login);
  if (sessionStorage.getItem("wtc27_admin")) openDash();
  document.querySelectorAll(".dash-side nav button[data-v]").forEach((b) => b.addEventListener("click", () => { view = b.dataset.v; render(); }));
  document.getElementById("logout").addEventListener("click", () => { sessionStorage.removeItem("wtc27_admin"); location.reload(); });
  ["t-q", "t-type", "t-act", "t-room", "t-extra"].forEach((id) => document.getElementById(id).addEventListener("input", renderRegs));
  document.getElementById("exp-xls").addEventListener("click", exportExcel);
  document.getElementById("seed").addEventListener("click", seed);
  document.getElementById("clear").addEventListener("click", () => {
    if (!confirm("ลบข้อมูลการลงทะเบียน การเช็กอิน และไฟล์ที่อัปโหลดทั้งหมดในเบราว์เซอร์นี้? (เนื้อหา CMS ยังอยู่)")) return;
    ["wtc27_regs", "wtc27_bn", "wtc27_meet", "wtc27_log", "wtc27_vips", "wtc27_ci", "wtc27_mou"].forEach((k) => localStorage.removeItem(k));
    FileStore.clear().catch(() => {}).finally(render);
  });
  // อัปเดตแบบเรียลไทม์เมื่อมีการลงทะเบียนจากแท็บอื่น
  window.addEventListener("storage", (e) => {
    if (!e.key || !e.key.startsWith("wtc27_")) return;
    if (view === "cms") return; // ไม่รีเฟรชระหว่างแก้ไขเนื้อหา
    render();
  });
});
