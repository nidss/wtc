/* =========================================================
   WTC 2027 - ห้องย่อย / วิทยากร / MOU / e-Catalog (หน้า Admin)
   - ห้องย่อย A - D: จำนวนผู้ลงทะเบียนเทียบที่นั่ง วิทยากร และไฟล์นำเสนอ
   - MOU / MOA: ใคร ลงนามกับใคร เงื่อนไขอะไร สถานะ และลำดับขึ้นเวที (เก็บที่ wtc27_mou)
   - e-Catalog: รวมข้อมูลบริษัทจากการลงทะเบียน + โปรไฟล์ Business Networking พิมพ์เป็น PDF
   ========================================================= */
const MOU_KEY = "wtc27_mou";
const Mous = {
  all() { return Store.get(MOU_KEY, []); },
  save(list) { Store.set(MOU_KEY, list); },
};
const sessionLabel = (id) => (id === "seminar" ? "สัมมนาวิชาการ (เวทีหลัก)" : id ? `ห้อง ${id}: ${(BREAKOUTS.find((b) => b.id === id) || { t: {} }).t.th || ""}` : "-");
const speakers = () => Store.regs().filter((r) => r.type === "speaker");

/* ---------- ห้องย่อยและวิทยากร ---------- */
function renderProgram() {
  const regs = Store.regs();
  const spk = speakers();
  const inRoom = (id) => regs.filter((r) => r.acts.includes("breakout") && r.room === id);
  const totalRoom = BREAKOUTS.reduce((n, b) => n + inRoom(b.id).length, 0);
  document.getElementById("pg-kpis").innerHTML = `
    <div class="kpi"><span>ผู้ลงทะเบียนห้องย่อย</span><b>${totalRoom}</b><small>จาก ${BREAKOUTS.reduce((n, b) => n + b.cap, 0)} ที่นั่ง (${BREAKOUTS.length} ห้อง)</small></div>
    <div class="kpi"><span>วิทยากร</span><b>${spk.length}</b><small>ลงทะเบียนผ่านแบบฟอร์ม</small></div>
    <div class="kpi"><span>ส่งไฟล์นำเสนอแล้ว</span><b>${spk.filter((r) => (r.files || []).some((f) => f.kind === "slides")).length}</b><small>ยังไม่ส่ง ${spk.filter((r) => !(r.files || []).some((f) => f.kind === "slides")).length} คน</small></div>
    <div class="kpi"><span>เช็กอินห้องย่อยแล้ว</span><b>${regs.filter((r) => Checkin.of(r).breakout).length}</b><small>สแกนที่หน้าห้อง</small></div>`;
  document.getElementById("pg-rooms").innerHTML = BREAKOUTS.map((b) => {
    const list = inRoom(b.id);
    const pct = Math.min(100, Math.round((list.length / b.cap) * 100));
    const sp = spk.filter((r) => r.session === b.id);
    return `<div class="room-card">
      <div class="room-h"><i>${b.id}</i><div><b>${esc(b.t.th)}</b><small>15 มี.ค. · ${esc(b.time)} · ${esc(VENUES[2].th)}</small></div></div>
      <p class="hint">${esc(b.d.th)}</p>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <p><b>${list.length}</b> / ${b.cap} ที่นั่ง <span class="hint">· เช็กอินแล้ว ${list.filter((r) => Checkin.of(r).breakout).length}</span></p>
      <p class="hint" style="margin-top:8px">วิทยากร</p>
      <ul>${(sp.length ? sp.map((r) => `<li>${esc(fullName(r))} <small class="hint">${esc(r.talk || "")}</small></li>`) : b.speakers.map((n) => `<li>${esc(n)} <small class="hint">(รอยืนยัน)</small></li>`)).join("")}</ul>
      <button class="btn btn-ghost btn-sm" data-room-list="${b.id}">ดูรายชื่อผู้เข้าห้อง</button>
    </div>`;
  }).join("");
  document.getElementById("pg-spk").innerHTML = spk.map((r) => {
    const f = (r.files || []).find((x) => x.kind === "slides");
    return `<tr><td><b>${esc(fullName(r))}</b><br><small class="hint">${esc(r.position)} · ${esc(r.org)}</small></td><td>${esc(r.country)}</td>
      <td>${esc(r.talk || "-")}</td><td>${esc(sessionLabel(r.session))}</td>
      <td>${f ? `<a data-file-link="${esc(f.id)}" target="_blank" rel="noopener">${lc("paperclip")} ${esc(f.name)}</a>` : '<span class="badge">ยังไม่ส่ง</span>'}</td>
      <td>${esc(r.email)}<br><small class="hint">${esc(r.phone)}</small></td></tr>`;
  }).join("") || `<tr><td colspan="6" class="hint" style="text-align:center;padding:30px">ยังไม่มีวิทยากรลงทะเบียน (เลือกประเภท "วิทยากร" ในหน้าลงทะเบียน)</td></tr>`;
  hydrateFiles(document.getElementById("pg-spk"));
}
function programExport() {
  return {
    name: "WTC2027_Breakout_Speakers",
    head: ["ห้อง", "หัวข้อห้อง", "รหัส", "ชื่อ - นามสกุล", "ประเภท", "หน่วยงาน", "ประเทศ", "หัวข้อบรรยาย", "อีเมล", "เช็กอินห้องย่อย"],
    rows: [
      ...speakers().map((r) => [r.session || "", sessionLabel(r.session), r.id, fullName(r), "วิทยากร", r.org, r.country, r.talk || "", r.email, Checkin.of(r).breakout || ""]),
      ...Store.regs().filter((r) => r.type !== "speaker" && r.acts.includes("breakout")).sort((a, b) => (a.room || "").localeCompare(b.room || ""))
        .map((r) => [r.room || "", sessionLabel(r.room), r.id, fullName(r), "ผู้เข้าร่วม", r.org, r.country, "", r.email, Checkin.of(r).breakout || ""]),
    ],
  };
}

/* ---------- MOU / MOA ---------- */
const MOU_FORM = [
  ["code", "เลขที่ / ลำดับ", "text"], ["type", "ประเภทเอกสาร", "select", MOU_TYPES], ["status", "สถานะ", "select", MOU_STATUS], ["order", "ลำดับขึ้นเวที", "number"],
  ["partyA", "ฝ่ายไทย (หน่วยงาน / บริษัท)", "text", "req"], ["signerA", "ผู้ลงนามฝ่ายไทย", "text"],
  ["partyB", "คู่ลงนาม (หน่วยงาน / บริษัท)", "text", "req"], ["signerB", "ผู้ลงนามคู่ลงนาม", "text"],
  ["country", "ประเทศคู่ลงนาม", "select", ["", ...COUNTRIES]], ["value", "มูลค่า / ปริมาณ (ถ้ามี)", "text"],
  ["topic", "เรื่อง / วัตถุประสงค์", "text", "req", "span2"], ["terms", "เงื่อนไขสำคัญ", "textarea", null, "span2"],
];
let mouEdit = null;
function renderMou() {
  const list = Mous.all().sort((a, b) => (+a.order || 999) - (+b.order || 999));
  const q = document.getElementById("mou-q").value.trim().toLowerCase();
  const st = document.getElementById("mou-st").value;
  const rows = list.filter((m) => (!st || m.status === st) && (!q || [m.code, m.partyA, m.partyB, m.country, m.topic, m.signerA, m.signerB].join(" ").toLowerCase().includes(q)));
  document.getElementById("mou-kpis").innerHTML = `
    <div class="kpi"><span>เอกสารทั้งหมด</span><b>${list.length}</b><small>${list.filter((m) => m.type === "mou").length} MOU · ${list.filter((m) => m.type === "moa").length} MOA · ${list.filter((m) => m.type === "contract").length} สัญญา/LOI</small></div>
    <div class="kpi"><span>ประเทศคู่ลงนาม</span><b>${new Set(list.map((m) => m.country).filter(Boolean)).size}</b><small>ประเทศ</small></div>
    <div class="kpi"><span>ตกลงแล้ว รอลงนาม</span><b>${list.filter((m) => m.status === "agreed").length}</b><small>ร่าง / เจรจา ${list.filter((m) => m.status === "draft").length}</small></div>
    <div class="kpi"><span>ลงนามแล้ว</span><b>${list.filter((m) => m.status === "signed").length}</b><small>พิธีลงนาม 15 มี.ค. 2570 · 09:45</small></div>`;
  document.getElementById("mou-count").textContent = `${rows.length} รายการ`;
  document.getElementById("mou-body").innerHTML = rows.map((m) => {
    const s = MOU_STATUS.find((x) => x.id === m.status) || MOU_STATUS[0];
    return `<tr><td><b>${esc(m.order || "-")}</b></td><td><b>${esc(m.code)}</b><br><span class="badge ${s.cls}">${esc(s.th)}</span></td>
      <td>${esc(optLabel(MOU_TYPES.find((x) => x.id === m.type) || { th: "-" }))}</td>
      <td>${esc(m.partyA)}<br><small class="hint">${esc(m.signerA || "")}</small></td>
      <td>${esc(m.partyB)}<br><small class="hint">${esc(m.signerB || "")}</small></td><td>${esc(m.country || "-")}</td>
      <td>${esc(m.topic)}${m.terms ? `<br><small class="hint">${esc(m.terms)}</small>` : ""}${m.value ? `<br><span class="badge g">${esc(m.value)}</span>` : ""}</td>
      <td class="no-print" style="white-space:nowrap"><button class="link-btn" data-mou-edit="${esc(m.id)}">แก้ไข</button>${m.status !== "signed" ? ` · <button class="link-btn" data-mou-sign="${esc(m.id)}">ลงนามแล้ว</button>` : ""}</td></tr>`;
  }).join("") || `<tr><td colspan="8" class="hint" style="text-align:center;padding:30px">ไม่มีข้อมูล</td></tr>`;
}
function openMou(id) {
  mouEdit = id ? Mous.all().find((m) => m.id === id) : null;
  const m = mouEdit || { status: "draft", type: "mou", order: Mous.all().length + 1, code: `MOU-${String(Mous.all().length + 1).padStart(2, "0")}` };
  document.getElementById("mou-title").textContent = mouEdit ? `แก้ไข ${m.code}` : "เพิ่ม MOU / MOA";
  document.getElementById("mou-fields").innerHTML = MOU_FORM.map(([k, label, type, opt, cls]) => {
    const v = esc(m[k] ?? "");
    const req = opt === "req" ? "required" : "";
    const ctl = type === "select" ? `<select name="${k}">${opt.map((o) => `<option value="${esc(optVal(o))}" ${optVal(o) === (m[k] ?? "") ? "selected" : ""}>${esc(optLabel(o) || "-")}</option>`).join("")}</select>`
      : type === "textarea" ? `<textarea name="${k}" style="min-height:80px">${v}</textarea>` : `<input name="${k}" type="${type}" value="${v}" ${req}>`;
    return `<div class="field ${cls === "span2" ? "span-2" : ""}"><label class="${req ? "req" : ""}">${esc(label)}</label>${ctl}</div>`;
  }).join("");
  document.getElementById("mou-del").style.display = mouEdit ? "" : "none";
  document.getElementById("mou-modal").classList.add("on");
}
function saveMou(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const d = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v).trim()]));
  if (!d.partyA || !d.partyB || !d.topic) { alert("กรุณากรอกฝ่ายไทย คู่ลงนาม และเรื่อง"); return; }
  const list = Mous.all();
  if (mouEdit) {
    Object.assign(list.find((m) => m.id === mouEdit.id), d, { updatedAt: new Date().toISOString() });
    Store.log(`[MOU] แก้ไข ${d.code} ${d.partyA} - ${d.partyB}`);
  } else {
    list.push({ ...d, id: uid("MOU"), createdAt: new Date().toISOString() });
    Store.log(`[MOU] เพิ่ม ${d.code} ${d.partyA} - ${d.partyB} (${d.country || "-"})`);
  }
  Mous.save(list);
  document.getElementById("mou-modal").classList.remove("on");
  renderMou();
}
function mouExport() {
  return {
    name: "WTC2027_MOU",
    head: ["ลำดับขึ้นเวที", "เลขที่", "ประเภท", "สถานะ", "ฝ่ายไทย", "ผู้ลงนามฝ่ายไทย", "คู่ลงนาม", "ผู้ลงนามคู่ลงนาม", "ประเทศ", "เรื่อง", "เงื่อนไข", "มูลค่า / ปริมาณ"],
    rows: Mous.all().sort((a, b) => (+a.order || 999) - (+b.order || 999)).map((m) => [m.order, m.code, optLabel(MOU_TYPES.find((x) => x.id === m.type) || { th: "" }),
      optLabel(MOU_STATUS.find((x) => x.id === m.status) || { th: "" }), m.partyA, m.signerA, m.partyB, m.signerB, m.country, m.topic, m.terms, m.value]),
  };
}
function seedMou() {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const TH = ["กรมการค้าต่างประเทศ", "สมาคมการค้ามันสำปะหลังไทย", "สมาคมแป้งมันสำปะหลังไทย", "สมาคมผู้ผลิตมันสำปะหลังภาคตะวันออกเฉียงเหนือ", "บริษัท สยามสตาร์ช จำกัด (Sample)", "บริษัท อีสานแป้งมัน จำกัด (Sample)"];
  const P = [["China", "China Chamber of Commerce of Foodstuffs (Sample)"], ["Japan", "Japan Starch Industry Association (Sample)"], ["Korea", "Korea Feed Association (Sample)"],
    ["Vietnam", "Vietnam Cassava Association (Sample)"], ["India", "Golden Agro Trading (Sample)"], ["Türkiye", "Anatolia Food Ingredients (Sample)"], ["Netherlands", "Green Bio Materials B.V. (Sample)"],
    ["United Arab Emirates", "Gulf Food Holdings (Sample)"], ["Indonesia", "Nusantara Starch (Sample)"], ["Brazil", "Brasil Mandioca Group (Sample)"], ["United States", "Pacific Ingredients Inc. (Sample)"], ["China", "Guangxi Bio-energy Co. (Sample)"]];
  const TOPIC = ["ความร่วมมือส่งเสริมการค้าและแลกเปลี่ยนข้อมูลตลาดมันสำปะหลัง", "ซื้อขายแป้งมันสำปะหลังดิบระยะยาว", "ความร่วมมือวิจัยพลาสติกชีวภาพจากแป้งมัน", "ซื้อขายมันเส้นเพื่ออาหารสัตว์และเอทานอล", "พัฒนามาตรฐานสินค้าและการรับรองคุณภาพร่วมกัน"];
  const list = P.map(([c, org], i) => {
    const type = i < 4 ? "mou" : i < 9 ? "moa" : "contract";
    return {
      id: uid("MOU"), code: `${type.toUpperCase().slice(0, 3)}-${String(i + 1).padStart(2, "0")}`, order: String(i + 1), type,
      status: i < 7 ? "agreed" : pick(["draft", "agreed"]), partyA: i < 4 ? TH[i] : pick(TH.slice(4)), signerA: i < 4 ? "อธิบดี / นายกสมาคม" : "กรรมการผู้จัดการ",
      partyB: org, signerB: "President / CEO", country: c, topic: pick(TOPIC),
      terms: type === "contract" ? "ส่งมอบรายเดือน ราคาอ้างอิงตลาด FOB กรุงเทพฯ ทบทวนทุกไตรมาส" : "ระยะเวลา 3 ปี ประชุมทบทวนปีละ 1 ครั้ง",
      value: type === "contract" ? `${pick([5, 10, 20, 30])},000 ตัน/ปี` : "", createdAt: new Date().toISOString(),
    };
  });
  Mous.save(Mous.all().concat(list));
}

/* ---------- e-Catalog / e-Booklet (PDF) ----------
   รวมข้อมูลบริษัทของผู้ประกอบการ: จากแบบฟอร์มลงทะเบียน (companyDesc) และโปรไฟล์ BN (desc) */
function catalogRows() {
  const bn = Store.bn();
  return Store.regs().filter((r) => (r.type || "").endsWith("biz")).map((r) => {
    const p = bn.find((x) => x.reg === r.id) || {};
    return { r, desc: r.companyDesc || p.desc || "", web: r.website || "" };
  }).filter((x) => x.desc).sort((a, b) => (a.r.country === "Thailand" ? 0 : 1) - (b.r.country === "Thailand" ? 0 : 1) || a.r.org.localeCompare(b.r.org));
}
function openCatalog() {
  const rows = catalogRows();
  if (!rows.length) { alert("ยังไม่มีข้อมูลบริษัทสำหรับ e-Catalog"); return; }
  const card = ({ r, desc, web }) => `<div class="c"><div class="o">${esc(r.org)}</div><div class="k">${esc(r.country)} · ${esc(LS(BIZ_ROLES, r.role))}</div>
    <p>${esc(desc)}</p><div class="t">${esc(LS(PRODUCTS, r.products))}</div><div class="f">${esc(fullName(r))} · ${esc(r.position)} · ${esc(r.email)}${web ? ` · ${esc(web)}` : ""}</div></div>`;
  const th = rows.filter((x) => x.r.country === "Thailand"), intl = rows.filter((x) => x.r.country !== "Thailand");
  const w = window.open("", "catalog");
  if (!w) { alert("เบราว์เซอร์บล็อกหน้าต่าง กรุณาอนุญาต Pop-up"); return; }
  w.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8"><title>WTC 2027 e-Catalog</title>
  <link href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;600;700&family=Anton&display=swap" rel="stylesheet">
  <style>@page{size:A4;margin:14mm}body{font-family:Anuphan,sans-serif;color:#1b2240;margin:0}
  .cover{height:250mm;display:flex;flex-direction:column;justify-content:center;padding:0 16mm;background:linear-gradient(135deg,#061440,#0d2568);color:#fff;page-break-after:always;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .cover h1{font-family:Anton,sans-serif;font-size:44pt;line-height:1;margin:0;letter-spacing:.02em}.cover h1 span{color:#dcb866}.cover p{font-size:14pt;color:#cfd8f7}
  h2{font-family:Anton,sans-serif;color:#0d2568;font-size:20pt;border-bottom:3px solid #dcb866;padding-bottom:4px;margin:0 0 10px}
  .g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px}.c{border:1px solid #dde2f0;border-radius:8px;padding:10px 12px;break-inside:avoid}
  .o{font-weight:700;color:#0d2568;font-size:12pt}.k{font-size:9pt;color:#a8802f;font-weight:600}.c p{font-size:9.5pt;margin:6px 0}.t{font-size:8.5pt;color:#555}.f{font-size:8pt;color:#777;margin-top:4px;border-top:1px dashed #dde2f0;padding-top:4px}
  .bar{position:sticky;top:0;background:#fff8e6;padding:10px;text-align:center;font-size:11pt}@media print{.bar{display:none}}</style></head><body>
  <div class="bar">e-Catalog ${rows.length} บริษัท · <button onclick="print()">บันทึกเป็น PDF / พิมพ์</button></div>
  <div class="cover"><p>WORLD TAPIOCA CONFERENCE 2027</p><h1>BUSINESS<br><span>E-CATALOG</span></h1><p>รายชื่อผู้ประกอบการและผู้นำเข้า · ${rows.length} บริษัท · ${new Set(rows.map((x) => x.r.country)).size} ประเทศ</p>
  <p style="font-size:10pt;margin-top:30mm">ข้อมูลตัวอย่างเพื่อการสาธิต · สร้างเมื่อ ${esc(new Date().toLocaleString("th-TH"))}</p></div>
  ${th.length ? `<h2>THAI SUPPLIERS · ผู้ประกอบการไทย (${th.length})</h2><div class="g">${th.map(card).join("")}</div>` : ""}
  ${intl.length ? `<h2>INTERNATIONAL BUYERS · ผู้นำเข้าต่างประเทศ (${intl.length})</h2><div class="g">${intl.map(card).join("")}</div>` : ""}
  </body></html>`);
  w.document.close();
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("mou-st").innerHTML = `<option value="">ทุกสถานะ</option>` + MOU_STATUS.map((s) => `<option value="${s.id}">${s.th}</option>`).join("");
  ["mou-q", "mou-st"].forEach((id) => document.getElementById(id).addEventListener("input", renderMou));
  document.getElementById("mou-add").addEventListener("click", () => openMou());
  document.getElementById("mou-form").addEventListener("submit", saveMou);
  document.getElementById("mou-body").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-mou-edit]");
    if (ed) openMou(ed.dataset.mouEdit);
    const sg = e.target.closest("[data-mou-sign]");
    if (sg) {
      const list = Mous.all();
      const m = list.find((x) => x.id === sg.dataset.mouSign);
      m.status = "signed"; m.signedAt = new Date().toISOString();
      Mous.save(list);
      Store.log(`[MOU] ลงนามแล้ว ${m.code} ${m.partyA} - ${m.partyB}`);
      renderMou();
    }
  });
  document.getElementById("mou-del").addEventListener("click", () => {
    if (!mouEdit || !confirm(`ลบ ${mouEdit.code}?`)) return;
    Mous.save(Mous.all().filter((m) => m.id !== mouEdit.id));
    Store.log(`[MOU] ลบ ${mouEdit.code}`);
    document.getElementById("mou-modal").classList.remove("on");
    renderMou();
  });
  const modal = document.getElementById("mou-modal");
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.classList.remove("on"); });
  document.getElementById("pg-rooms").addEventListener("click", (e) => {
    const b = e.target.closest("[data-room-list]");
    if (!b) return;
    view = "regs";
    document.getElementById("t-room").value = b.dataset.roomList;
    render();
  });
  document.getElementById("bn-catalog").addEventListener("click", openCatalog);
});
