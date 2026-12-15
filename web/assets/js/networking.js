/* =========================================================
   WTC 2027 - Business Networking (TOR 8.3.3)
   ========================================================= */

// โปรไฟล์ตัวอย่าง (บริษัทสมมติ เพื่อสาธิตระบบค้นหา)
const SAMPLE_BN = [
  { id: "S1", logo: "golden-root.svg", org: "Golden Root Starch Co., Ltd.", country: "Thailand", roles: ["producer", "exporter"], products: ["native", "modified"], langs: ["th", "en", "zh"], interp: "none",
    desc: "Native and modified tapioca starch producer, 1,200 t/day capacity. FSSC 22000, Halal, Kosher certified." },
  { id: "S2", logo: "isan-tapioca.svg", org: "Isan Tapioca Export Co., Ltd.", country: "Thailand", roles: ["exporter"], products: ["chips", "pellets"], langs: ["th", "en"], interp: "th-zh",
    desc: "Tapioca chips and pellets exporter from Nakhon Ratchasima, shipping bulk and container to Asia and Europe." },
  { id: "S3", logo: "chao-phraya.svg", org: "Chao Phraya Sago Industry", country: "Thailand", roles: ["producer", "exporter"], products: ["sago", "native"], langs: ["th", "en"], interp: "none",
    desc: "Tapioca pearl and sago manufacturer for bubble tea and dessert brands worldwide." },
  { id: "S4", logo: "anatolia.svg", org: "Anatolia Food Ingredients", country: "Türkiye", roles: ["importer"], products: ["native", "modified"], langs: ["en"], interp: "th-en",
    desc: "Food ingredient distributor seeking modified starch for confectionery and dairy applications." },
  { id: "S5", logo: "guangxi-feed.svg", org: "Guangxi Feed Trading", country: "China", roles: ["importer"], products: ["chips", "pellets", "pulp"], langs: ["zh"], interp: "th-zh",
    desc: "Animal feed and ethanol raw material buyer, 30,000 t/month import volume." },
  { id: "S6", logo: "seoul-bio.svg", org: "Seoul Bio Materials", country: "Korea", roles: ["importer"], products: ["modified"], langs: ["en"], interp: "th-en",
    desc: "Bioplastic and packaging company looking for long-term starch supply partners." },
  { id: "S7", logo: "rio-paper.svg", org: "Rio Paper Solutions", country: "Brazil", roles: ["importer"], products: ["modified"], langs: ["en", "other"], interp: "th-en",
    desc: "Paper mill group sourcing cationic and oxidized tapioca starch." },
  { id: "S8", logo: "gulf-dessert.svg", org: "Gulf Dessert Trading LLC", country: "United Arab Emirates", roles: ["importer"], products: ["sago", "native"], langs: ["en"], interp: "th-en",
    desc: "Importer of tapioca pearls and starch for the Middle East food service market." },
  { id: "S9", logo: "mumbai-textile.svg", org: "Mumbai Textile Sizing", country: "India", roles: ["importer"], products: ["modified", "native"], langs: ["en"], interp: "th-en",
    desc: "Textile sizing agent manufacturer seeking consistent quality starch supply." },
];

let editingBn = null;
let meetTarget = null;

const optList = (all, list, valKey = "id") => `<option value="">${esc(all)}</option>` +
  list.map((o) => `<option value="${esc(o[valKey] ?? o)}">${esc(typeof o === "string" ? o : tr(o))}</option>`).join("");

function allProfiles() {
  const regs = Store.regs();
  const mine = Store.bn().map((p) => {
    const r = regs.find((x) => x.id === p.reg) || {};
    return { ...p, org: r.org || "-", country: r.country || "-", roles: r.role || [], products: r.products || [], mine: !(r.org || "").endsWith(" (Sample)") };
  });
  return [...mine, ...SAMPLE_BN];
}

function buildFilters() {
  const keep = ["fl-country", "fl-role", "fl-product", "fl-lang"].map((id) => document.getElementById(id).value);
  const countries = [...new Set(allProfiles().map((p) => p.country))].sort();
  document.getElementById("fl-country").innerHTML = optList(t("fl.country", "ทุกประเทศ"), countries.map((c) => ({ id: c, th: c })));
  document.getElementById("fl-role").innerHTML = optList(t("fl.role", "ทุกบทบาท"), BIZ_ROLES);
  document.getElementById("fl-product").innerHTML = optList(t("fl.product", "ทุกสินค้า"), PRODUCTS);
  document.getElementById("fl-lang").innerHTML = optList(t("fl.lang", "ทุกภาษา"), LANGS_SPOKEN);
  ["fl-country", "fl-role", "fl-product", "fl-lang"].forEach((id, i) => (document.getElementById(id).value = keep[i]));
}

// ชื่อบริษัทสมมติจาก seed() ใน admin.js เท่านั้น
const THAI_MARKS = new Map([
  ["สยามสตาร์ช", "siam"], ["อีสานแป้งมัน", "isan"], ["โคราชไบโอ", "korat"],
  ["เจริญผลมันสำปะหลัง", "charoen"], ["ชลบุรีฟู้ดอินกรีเดียนท์", "chonburi"],
  ["สหกรณ์การเกษตรห้วยแถลง", "huai-thalaeng"], ["ไทยสาคู", "sago"], ["กาฬสินธุ์อะโกร", "kalasin"],
]);
const SAMPLE_MARKS = [...THAI_MARKS.values()];
for (const brand of ["golden", "pacific", "global", "green", "royal", "asia", "prime", "orient"]) {
  for (const sector of ["starch", "agro", "trading", "foods", "bio-materials", "ingredients", "feed"]) {
    SAMPLE_MARKS.push(`${brand}-${sector}`);
  }
}

// จองรูปตามชื่อก่อนกรองรายการ กรณีต่างกันแค่ Inc., LLC ฯลฯ ให้ใช้รูปว่างคนละรูป
function sampleLogos(profiles) {
  const names = [...new Set(profiles.filter(p => p.org.endsWith(" (Sample)")).map(p => p.org))].sort();
  const available = new Set(SAMPLE_MARKS);
  const logos = new Map();
  for (const org of names) {
    const name = org.replace(/ \(Sample\)$/, "").replace(/^บริษัท | (จำกัด|Inc\.|LLC|Group|Co\., Ltd\.)$/g, "");
    const key = THAI_MARKS.get(name) || name.toLowerCase().replaceAll(" ", "-");
    if (available.delete(key)) logos.set(org, key);
  }
  const spare = available.values();
  for (const org of names) {
    if (!logos.has(org)) logos.set(org, spare.next().value);
  }
  return logos;
}

// เมื่อสร้างข้อมูลตัวอย่างหลายรอบจนเกินจำนวนรูป ให้แยกชื่อและประเภทนิติบุคคลด้วยอักษรย่อ
function sampleWordmark(org) {
  const words = org.replace(/ \(Sample\)$/, "").replace("Co., Ltd.", "Co").split(" ");
  const suffix = words.pop().replace(".", "");
  const mark = (words[0] || org).slice(0, 2) + (words[1] || "").slice(0, 2);
  return `<span class="sample-wordmark" aria-hidden="true">${esc(mark.toUpperCase())}<small>${esc(suffix)}</small></span>`;
}

function companyLogo(p, sampleLogo) {
  const file = sampleLogo ? `samples/${sampleLogo}.webp` : !p.mine && p.logo;
  if (file) {
    return `<img class="company-logo" src="assets/img/companies/${esc(file)}" width="52" height="52" alt="">`;
  }
  if (p.org.endsWith(" (Sample)")) return sampleWordmark(p.org);
  const initials = p.org.replace(/[^A-Za-z0-9฀-๿]/g, "").slice(0, 2).toUpperCase();
  return `<div class="avatar">${esc(initials)}</div>`;
}

function renderDir() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const fc = document.getElementById("fl-country").value;
  const fr = document.getElementById("fl-role").value;
  const fp = document.getElementById("fl-product").value;
  const fl = document.getElementById("fl-lang").value;
  const profiles = allProfiles();
  const logos = sampleLogos(profiles);
  const matches = profiles.filter((p) =>
    (!fc || p.country === fc) && (!fr || p.roles.includes(fr)) && (!fp || p.products.includes(fp)) && (!fl || p.langs.includes(fl)) &&
    (!q || [p.org, p.desc, p.country, ...p.products.map((x) => tr(PRODUCTS.find((o) => o.id === x)))].join(" ").toLowerCase().includes(q)));

  // รวมเฉพาะการ์ดตัวอย่างหลังค้นหา เพื่อให้ยังค้นเจอข้อมูลของทุกโปรไฟล์
  const shown = new Set();
  const list = matches.filter(p => {
    if (!logos.has(p.org)) return true;
    if (shown.has(p.org)) return false;
    shown.add(p.org);
    return true;
  });
  document.getElementById("dir-count").textContent = `${t("bnp.found", "พบ")} ${list.length} ${t("bnp.companies", "บริษัท")} · ${t("bnp.sample", "* ข้อมูลบริษัทตัวอย่าง (สมมติ) เพื่อสาธิตระบบ")}`;
  const lbl = (arr, ids) => ids.map((i) => `<span class="tag">${esc(tr(arr.find((o) => o.id === i)))}</span>`).join("");
  document.getElementById("dir").innerHTML = list.length ? list.map((p) => {
    const isImp = p.roles.includes("importer");
    return `<article class="biz ${isImp ? "imp" : ""}">
      <div class="biz-head">${companyLogo(p, logos.get(p.org))}
        <div><h4>${esc(p.org)} ${p.mine ? `<span class="badge ok">${esc(t("bnp.you", "โปรไฟล์ของคุณ"))}</span>` : ""}</h4><div class="country">${esc(p.country)}</div></div></div>
      <div class="tags">${p.roles.map((r) => `<span class="tag g">${esc(tr(BIZ_ROLES.find((o) => o.id === r)))}</span>`).join("")}${lbl(PRODUCTS, p.products)}</div>
      <p>${esc(p.desc)}</p>
      <div class="hint">${esc(t("bnp.langs", "ภาษาที่ใช้ในการเจรจา"))}: ${esc(p.langs.map((l) => tr(LANGS_SPOKEN.find((o) => o.id === l))).join(", "))}</div>
      ${p.fileId ? `<a class="biz-file" data-file-link="${esc(p.fileId)}" target="_blank" rel="noopener">📎 ${esc(t("bnp.viewFile", "ดูเอกสารแนะนำบริษัท"))}</a>` : ""}
      ${p.mine ? "" : `<button class="btn btn-navy btn-sm" data-meet="${p.id}">${esc(t("bnp.reqTitle", "ขอนัดหมายเจรจาธุรกิจ"))}</button>`}
    </article>`;
  }).join("") : `<div class="empty">${esc(t("bnp.none", "ไม่พบคู่ค้าที่ตรงกับเงื่อนไข"))}</div>`;

  document.querySelectorAll("[data-meet]").forEach((b) => b.addEventListener("click", () => openMeet(b.dataset.meet)));
  hydrateFiles(document.getElementById("dir"));
}

/* ---------- นัดหมาย ---------- */
function openMeet(id) {
  meetTarget = allProfiles().find((p) => p.id === id);
  document.getElementById("meet-with").innerHTML = `${companyLogo(meetTarget)}<span>${esc(meetTarget.org)} · ${esc(meetTarget.country)}</span>`;
  const last = Store.get("wtc27_lastReg", "");
  document.getElementById("m-reg").value = last;
  document.getElementById("meet-modal").classList.add("on");
}
function sendMeet() {
  const reg = document.getElementById("m-reg").value.trim().toUpperCase();
  const r = Store.regs().find((x) => x.id === reg);
  if (!r) { alert(t("bnp.regErr", "ไม่พบรหัสผู้ลงทะเบียน")); return; }
  const slot = document.getElementById("m-slot").value;
  const meets = Store.get("wtc27_meet", []);
  meets.push({ from: reg, to: meetTarget.id, toOrg: meetTarget.org, slot, at: new Date().toISOString() });
  Store.set("wtc27_meet", meets);
  Store.log(`[MEETING] ${reg} (${r.org}) -> ${meetTarget.org} @ ${slot}`);
  document.getElementById("meet-modal").classList.remove("on");
  alert(t("bnp.sent", "ส่งคำขอนัดหมายเรียบร้อย เจ้าหน้าที่จะยืนยันตารางและหมายเลขโต๊ะทางอีเมล"));
}

/* ---------- ฟอร์มโปรไฟล์ ---------- */
function buildJoin() {
  const keepL = [...document.querySelectorAll('input[name="langs"]:checked')].map((i) => i.value);
  const keepI = (document.querySelector('input[name="interp"]:checked') || {}).value || "none";
  document.getElementById("b-langs").innerHTML = LANGS_SPOKEN.map((o) => `<label class="chip"><input type="checkbox" name="langs" value="${o.id}" ${keepL.includes(o.id) ? "checked" : ""}><span>${esc(tr(o))}</span></label>`).join("");
  document.getElementById("b-interp").innerHTML = INTERPRETER.map((o) => `<label class="chip"><input type="radio" name="interp" value="${o.id}" ${keepI === o.id ? "checked" : ""}><span>${esc(tr(o))}</span></label>`).join("");
}

function loadReg(silent) {
  const input = document.getElementById("b-reg");
  const id = input.value.trim().toUpperCase();
  const r = Store.regs().find((x) => x.id === id);
  input.closest(".field").classList.toggle("invalid", !r && !silent);
  if (!r) { document.getElementById("b-summary").textContent = "-"; return null; }
  Store.set("wtc27_lastReg", id);
  const role = (r.role || []).map((x) => tr(BIZ_ROLES.find((o) => o.id === x))).join(", ") || "-";
  const prod = (r.products || []).map((x) => tr(PRODUCTS.find((o) => o.id === x))).join(", ") || "-";
  document.getElementById("b-summary").innerHTML = `<b>${esc(fullName(r))}</b> · ${esc(r.position)}<br>${esc(r.org)} · ${esc(r.country)}<br>${esc(role)} · ${esc(prod)}`;
  const existing = Store.bn().find((p) => p.reg === id);
  if (existing) {
    editingBn = existing;
    document.getElementById("b-desc").value = existing.desc;
    document.getElementById("b-msg").value = existing.msg || "";
    document.getElementById("b-file-name").textContent = existing.file || "";
    document.querySelectorAll('input[name="langs"]').forEach((i) => (i.checked = existing.langs.includes(i.value)));
    document.querySelectorAll('input[name="interp"]').forEach((i) => (i.checked = existing.interp === i.value));
  }
  return r;
}

async function saveBn(e) {
  e.preventDefault();
  const r = loadReg(false);
  const desc = document.getElementById("b-desc").value.trim();
  const langs = [...document.querySelectorAll('input[name="langs"]:checked')].map((i) => i.value);
  document.getElementById("b-desc").closest(".field").classList.toggle("invalid", !desc);
  document.querySelector('[data-err="langs"]').classList.toggle("invalid", !langs.length);
  if (!r || !desc || !langs.length) return;
  const file = document.getElementById("b-file").files[0];
  if (file && file.size > 5 * 1024 * 1024) { alert("Max 5 MB"); return; }
  // เก็บตัวไฟล์จริงไว้ใน FileStore (เจ้าหน้าที่เปิดดูและดาวน์โหลดได้จากหน้า Admin)
  let fileId = editingBn ? editingBn.fileId || "" : "";
  if (file) {
    try {
      const nid = await FileStore.put(file, { source: "networking", owner: `${r.id} · ${r.org}`, note: "เอกสารแนะนำบริษัท (Business Networking)" });
      if (fileId) FileStore.remove(fileId);
      fileId = nid;
    } catch { alert("Upload failed"); return; }
  }
  const list = Store.bn();
  const rec = {
    id: editingBn ? editingBn.id : uid("BN27"), reg: r.id, desc, langs,
    interp: (document.querySelector('input[name="interp"]:checked') || {}).value || "none",
    msg: document.getElementById("b-msg").value.trim(),
    file: file ? file.name : (editingBn ? editingBn.file : ""), fileId,
    updatedAt: new Date().toISOString(),
  };
  if (editingBn) {
    list[list.findIndex((p) => p.id === editingBn.id)] = rec;
    Store.log(`[BN-EDIT] ${rec.id} ${r.org}`);
  } else {
    list.push(rec);
    Store.log(`[BN-NEW] ${rec.id} ${r.org} (${r.country})`);
  }
  Store.saveBn(list);
  const wasEdit = !!editingBn;
  editingBn = rec;

  document.getElementById("bn-form").style.display = "none";
  document.getElementById("bn-done").style.display = "block";
  document.getElementById("bn-done-msg").textContent = wasEdit
    ? t("bnp.doneEdit", "บันทึกการแก้ไขโปรไฟล์เรียบร้อย ระบบได้แจ้งเจ้าหน้าที่แล้ว")
    : t("bnp.done", "สร้างโปรไฟล์ Business Networking สำเร็จ! ระบบส่งอีเมลยืนยันไปยังท่านแล้ว");
  const editUrl = `networking.html?reg=${r.id}#join`;
  document.getElementById("bn-mail-to").textContent = r.email;
  document.getElementById("bn-mail").innerHTML = `<p>${esc(t("mail.dear", "เรียน"))} ${esc(fullName(r))},</p>
    <p><b>1)</b> ${esc(t("bnp.mail1", "ข้อมูลการเข้าร่วมกิจกรรม Business Networking"))}: ${esc(rec.id)} · ${esc(r.org)}</p>
    <p><b>2)</b> ${esc(t("mail.edit", "ลิงก์แก้ไขข้อมูลเฉพาะของท่าน"))}: <a href="${editUrl}">${editUrl}</a></p>`;
  document.getElementById("bn-edit").href = editUrl;
}

/* ---------- สลับมุมมอง ---------- */
function showView(v) {
  document.querySelectorAll(".split-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.view === v));
  document.getElementById("v-directory").style.display = v === "directory" ? "" : "none";
  document.getElementById("v-join").style.display = v === "join" ? "" : "none";
  if (v === "directory") { buildFilters(); renderDir(); }
  if (v === "join") {
    document.getElementById("bn-form").style.display = "";
    document.getElementById("bn-done").style.display = "none";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initPage({ active: "bn", solid: true });
  buildFilters();
  buildJoin();
  const p = new URLSearchParams(location.search);
  const reg = p.get("reg") || Store.get("wtc27_lastReg", "");
  if (reg) { document.getElementById("b-reg").value = reg; loadReg(true); }
  showView(location.hash === "#join" ? "join" : "directory");
  window.addEventListener("hashchange", () => showView(location.hash === "#join" ? "join" : "directory"));

  document.querySelectorAll(".split-tabs button").forEach((b) => b.addEventListener("click", () => {
    history.replaceState(null, "", "#" + b.dataset.view);
    showView(b.dataset.view);
  }));
  ["q", "fl-country", "fl-role", "fl-product", "fl-lang"].forEach((id) =>
    document.getElementById(id).addEventListener("input", renderDir));
  document.getElementById("b-load").addEventListener("click", () => loadReg(false));
  document.getElementById("b-file").addEventListener("change", (e) => {
    document.getElementById("b-file-name").textContent = e.target.files[0] ? e.target.files[0].name : "";
  });
  document.getElementById("bn-form").addEventListener("submit", saveBn);
  document.getElementById("bn-view-dir").addEventListener("click", () => { history.replaceState(null, "", "#directory"); showView("directory"); });
  document.getElementById("bn-edit").addEventListener("click", (e) => { e.preventDefault(); showView("join"); });

  const modal = document.getElementById("meet-modal");
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.classList.remove("on"); });
  document.getElementById("m-send").addEventListener("click", sendMeet);

  onLang(() => { buildFilters(); renderDir(); buildJoin(); loadReg(true); });
});
