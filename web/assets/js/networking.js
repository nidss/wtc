/* =========================================================
   WTC 2027 - Business Networking (TOR 8.3.3)
   ========================================================= */

// SAMPLE_BN, PRODUCT_IMG, USE_IMG อยู่ใน data.js (ใช้ร่วมกับหน้า E-Catalog)
let editingBn = null;
let meetTarget = null;

const optList = (all, list, valKey = "id") => `<option value="">${esc(all)}</option>` +
  list.map((o) => `<option value="${esc(o[valKey] ?? o)}">${esc(typeof o === "string" ? o : tr(o))}</option>`).join("");

function allProfiles() {
  const regs = Store.regs();
  const mine = Store.bn().map((p) => {
    const r = regs.find((x) => x.id === p.reg) || {};
    return { ...p, org: r.org || "-", country: r.country || "-", roles: r.role || [], products: r.products || [], mine: !(r.org || "").endsWith(" (Sample)"),
      use: r.downstream || [], web: r.website || "", about: r.companyDesc || "", market: r.market || "", contact: r.first ? `${fullName(r)}${r.position ? " · " + r.position : ""}` : "" };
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

// ---------- รายชื่อคู่ค้าแบบตาราง (จัดกลุ่มตามตัวอักษรแรก) ----------
let zone = "";
const collator = new Intl.Collator(["th", "en"], { sensitivity: "base", numeric: true });
// ชื่อที่ใช้เรียง/จัดกลุ่ม: ตัดคำนำหน้านิติบุคคล และสระหน้าไทย (เ แ โ ใ ไ) ออก
const sortName = (org) => org.replace(/^(บริษัท|ห้างหุ้นส่วนจำกัด|หจก\.|สหกรณ์)\s*/, "").trim();
function groupLetter(org) {
  const n = sortName(org).replace(/^[เแโใไ]/, "");
  const c = n.charAt(0).toUpperCase();
  if (/[A-Z]/.test(c)) return c;
  if (/[ก-ฮ]/.test(c)) return c;
  return "#";
}
const labelsOf = (arr, ids) => (ids || []).map((i) => tr(arr.find((o) => o.id === i) || { th: i }));

function renderDir() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const fc = document.getElementById("fl-country").value;
  const fr = document.getElementById("fl-role").value;
  const fp = document.getElementById("fl-product").value;
  const fl = document.getElementById("fl-lang").value;
  const profiles = allProfiles();
  const logos = sampleLogos(profiles);
  const matches = profiles.filter((p) =>
    (!zone || (zone === "th") === (p.country === "Thailand")) &&
    (!fc || p.country === fc) && (!fr || p.roles.includes(fr)) && (!fp || p.products.includes(fp)) && (!fl || p.langs.includes(fl)) &&
    (!q || [p.org, p.desc, p.country, ...labelsOf(PRODUCTS, p.products)].join(" ").toLowerCase().includes(q)));

  // รวมเฉพาะรายการตัวอย่างที่ชื่อซ้ำหลังค้นหา เพื่อให้ยังค้นเจอข้อมูลของทุกโปรไฟล์
  const shown = new Set();
  const list = matches.filter((p) => {
    if (!logos.has(p.org)) return true;
    if (shown.has(p.org)) return false;
    shown.add(p.org);
    return true;
  }).sort((a, b) => {
    const la = groupLetter(a.org), lb = groupLetter(b.org);
    const ta = /[ก-ฮ]/.test(la), tb = /[ก-ฮ]/.test(lb);
    if (ta !== tb) return ta ? -1 : 1; // ชื่อไทยก่อน แล้วตามด้วย A-Z
    return collator.compare(sortName(a.org).replace(/^[เแโใไ]/, ""), sortName(b.org).replace(/^[เแโใไ]/, ""));
  });

  document.getElementById("dir-count").innerHTML = `${esc(tr(TXT.foundN))}: <b>${list.length}</b>`;
  document.getElementById("dir-note").textContent = t("bnp.sample", "* ข้อมูลบริษัทตัวอย่าง (สมมติ) เพื่อสาธิตระบบ");
  const filtered = q || fc || fr || fp || fl;
  document.getElementById("dl-clear").hidden = !filtered;
  document.querySelectorAll("#dl-zones button").forEach((b) => b.classList.toggle("on", b.dataset.zone === zone));

  const table = document.getElementById("dir");
  const index = document.getElementById("dl-index");
  if (!list.length) {
    table.innerHTML = `<tbody><tr><td class="empty">${esc(t("bnp.none", "ไม่พบคู่ค้าที่ตรงกับเงื่อนไข"))}</td></tr></tbody>`;
    index.innerHTML = "";
    return;
  }
  const letters = [];
  let body = "", last = null;
  list.forEach((p) => {
    const L1 = groupLetter(p.org);
    if (L1 !== last) {
      last = L1; letters.push(L1);
      body += `<tr class="dl-group" id="dl-g-${encodeURIComponent(L1)}"><th colspan="5" scope="rowgroup">${esc(L1)}</th></tr>`;
    }
    const prods = labelsOf(PRODUCTS, p.products);
    body += `<tr class="dl-row" data-biz="${esc(p.id)}" tabindex="0" aria-label="${esc(p.org)}">
      <td class="dl-name"><div><span class="dl-logo">${companyLogo(p, logos.get(p.org))}</span><span><b>${esc(p.org)}</b>${p.mine ? ` <span class="badge ok">${esc(t("bnp.you", "โปรไฟล์ของคุณ"))}</span>` : ""}</span></div></td>
      <td class="dl-prod" data-k="${esc(tr(TXT.colProd))}">${esc(prods.slice(0, 2).join(", "))}${prods.length > 2 ? ` <span class="dl-more">+${prods.length - 2}</span>` : ""}</td>
      <td class="dl-country" data-k="${esc(tr(TXT.colCountry))}">${esc(p.country)}</td>
      <td class="dl-role" data-k="${esc(tr(TXT.colRole))}">${esc(labelsOf(BIZ_ROLES, p.roles).join(", "))}</td>
      <td class="dl-act">${p.mine ? "" : `<button type="button" class="btn btn-ghost btn-sm" data-meet="${esc(p.id)}">${esc(tr(TXT.meetShort))}</button>`}${lc("chevron-right", "lc dl-go")}</td>
    </tr>`;
  });
  table.innerHTML = `<thead><tr><th scope="col">${esc(tr(TXT.colName))}</th><th scope="col">${esc(tr(TXT.colProd))}</th><th scope="col">${esc(tr(TXT.colCountry))}</th><th scope="col">${esc(tr(TXT.colRole))}</th><th scope="col"><span class="sr-only">${esc(tr(TXT.meetShort))}</span></th></tr></thead><tbody>${body}</tbody>`;
  index.innerHTML = letters.map((l) => `<a href="#dl-g-${encodeURIComponent(l)}" data-l="${esc(l)}">${esc(l)}</a>`).join("");

  table.querySelectorAll("[data-meet]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); openMeet(b.dataset.meet); }));
  table.querySelectorAll("[data-biz]").forEach((c) => {
    c.addEventListener("click", () => goCompany(c.dataset.biz));
    c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goCompany(c.dataset.biz); } });
  });
}
function clearFilters() {
  ["q", "fl-country", "fl-role", "fl-product", "fl-lang"].forEach((id) => (document.getElementById(id).value = ""));
  renderDir();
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
    document.getElementById("b-photos-name").textContent = (existing.photos || []).length ? `${existing.photos.length} ${tr(TXT.photosSaved)}` : "";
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
  // รูปสินค้า / โรงงาน (สูงสุด 6 รูป รูปละไม่เกิน 5 MB) อัปโหลดใหม่จะแทนชุดเดิม
  let photos = editingBn ? editingBn.photos || [] : [];
  const imgs = [...document.getElementById("b-photos").files].slice(0, 6);
  if (imgs.some((f) => f.size > 5 * 1024 * 1024 || !f.type.startsWith("image/"))) { alert(tr(TXT.photoErr)); return; }
  if (imgs.length) {
    try {
      const ids = [];
      for (const f of imgs) ids.push(await FileStore.put(f, { source: "networking", owner: `${r.id} · ${r.org}`, note: "รูปสินค้า / โรงงาน (Business Networking)" }));
      photos.forEach((id) => FileStore.remove(id));
      photos = ids;
    } catch { alert("Upload failed"); return; }
  }
  const list = Store.bn();
  const rec = {
    id: editingBn ? editingBn.id : uid("BN27"), reg: r.id, desc, langs,
    interp: (document.querySelector('input[name="interp"]:checked') || {}).value || "none",
    msg: document.getElementById("b-msg").value.trim(),
    file: file ? file.name : (editingBn ? editingBn.file : ""), fileId, photos,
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
  document.getElementById("v-company").style.display = "none";
  document.getElementById("bn-tabs").style.display = "";
  bizOpen = null;
  document.body.classList.remove("bn-company");
  document.querySelector(".page-hero .crumb").innerHTML = `<a href="index.html">WTC 2027</a> / Business Networking`;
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
  route();
  window.addEventListener("popstate", route);
  window.addEventListener("hashchange", route);

  document.querySelectorAll(".split-tabs button").forEach((b) => b.addEventListener("click", () => {
    history.replaceState(null, "", location.pathname + "#" + b.dataset.view);
    showView(b.dataset.view);
  }));
  ["q", "fl-country", "fl-role", "fl-product", "fl-lang"].forEach((id) =>
    document.getElementById(id).addEventListener("input", renderDir));
  document.getElementById("dl-clear").addEventListener("click", clearFilters);
  document.querySelectorAll("#dl-zones button").forEach((b) => b.addEventListener("click", () => { zone = b.dataset.zone; renderDir(); }));
  // ดัชนีตัวอักษร: เลื่อนไปกลุ่มนั้นโดยไม่เปลี่ยน hash (hash ใช้สลับหน้าค้นหา/สร้างโปรไฟล์)
  document.getElementById("dl-index").addEventListener("click", (e) => {
    const a = e.target.closest("a[data-l]");
    if (!a) return;
    e.preventDefault();
    document.getElementById("dl-g-" + encodeURIComponent(a.dataset.l)).scrollIntoView({ behavior: "smooth", block: "start" });
    document.querySelectorAll("#dl-index a").forEach((x) => x.classList.toggle("on", x === a));
  });
  document.getElementById("b-load").addEventListener("click", () => loadReg(false));
  document.getElementById("b-file").addEventListener("change", (e) => {
    document.getElementById("b-file-name").textContent = e.target.files[0] ? e.target.files[0].name : "";
  });
  document.getElementById("b-photos").addEventListener("change", (e) => {
    const n = e.target.files.length;
    document.getElementById("b-photos-name").textContent = n ? `${Math.min(n, 6)} ${tr(TXT.photosPicked)}${n > 6 ? " " + tr(TXT.photoMax) : ""}` : "";
  });
  document.getElementById("bn-form").addEventListener("submit", saveBn);
  document.getElementById("bn-view-dir").addEventListener("click", () => { history.replaceState(null, "", "#directory"); showView("directory"); });
  document.getElementById("bn-edit").addEventListener("click", (e) => { e.preventDefault(); showView("join"); });

  const modal = document.getElementById("meet-modal");
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.classList.remove("on"); });
  document.getElementById("m-send").addEventListener("click", sendMeet);
  document.getElementById("bd-back").addEventListener("click", backToDir);
  const lb = document.getElementById("biz-lightbox");
  lb.addEventListener("click", () => lb.classList.remove("on"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.classList.remove("on"); });

  onLang(() => { buildFilters(); renderDir(); buildJoin(); loadReg(true); if (bizOpen) openBiz(bizOpen, sampleLogos(allProfiles())); });
});

/* =========================================================
   รายละเอียดบริษัท (กดการ์ดในหน้าค้นหาคู่ค้า)
   ========================================================= */
const TXT = {
  more: { th: "ดูรายละเอียด", en: "View details", zh: "查看详情" },
  foundN: { th: "พบคู่ค้า", en: "Partners found", zh: "找到合作伙伴" },
  colName: { th: "ชื่อบริษัท", en: "Company", zh: "公司名称" },
  colProd: { th: "สินค้า", en: "Products", zh: "产品" },
  colCountry: { th: "ประเทศ", en: "Country", zh: "国家" },
  colRole: { th: "บทบาท", en: "Role", zh: "角色" },
  meetShort: { th: "ขอนัดหมาย", en: "Request meeting", zh: "预约洽谈" },
  meet: { th: "ขอนัดหมายเจรจาธุรกิจ", en: "Request a meeting", zh: "预约商务洽谈" },
  dl: { th: "ดาวน์โหลดโปรไฟล์ (PDF)", en: "Download profile (PDF)", zh: "下载企业简介 (PDF)" },
  doc: { th: "เอกสารแนะนำบริษัท", en: "Company brochure", zh: "公司资料" },
  about: { th: "เกี่ยวกับบริษัท", en: "About the company", zh: "公司简介" },
  facts: { th: "ข้อมูลบริษัท", en: "Company facts", zh: "企业信息" },
  gallery: { th: "รูปสินค้าและโรงงาน", en: "Products & facilities", zh: "产品与工厂" },
  products: { th: "สินค้าที่เกี่ยวข้อง", en: "Products", zh: "相关产品" },
  use: { th: "อุตสาหกรรมที่ใช้งาน", en: "End-use industries", zh: "应用行业" },
  founded: { th: "ก่อตั้ง", en: "Founded", zh: "成立" },
  staff: { th: "พนักงาน", en: "Employees", zh: "员工" },
  capSell: { th: "กำลังการผลิต / ส่งออก", en: "Capacity / export volume", zh: "产能 / 出口量" },
  capBuy: { th: "ปริมาณความต้องการซื้อ", en: "Purchase volume", zh: "采购量" },
  certs: { th: "มาตรฐานที่ได้รับ", en: "Certifications", zh: "认证" },
  markets: { th: "ตลาดหลัก", en: "Main markets", zh: "主要市场" },
  web: { th: "เว็บไซต์", en: "Website", zh: "网站" },
  contact: { th: "ผู้ติดต่อ", en: "Contact person", zh: "联系人" },
  market: { th: "สถานะทางการตลาด", en: "Market status", zh: "市场状态" },
  langs: { th: "ภาษาที่ใช้เจรจา", en: "Negotiation languages", zh: "洽谈语言" },
  interp: { th: "ล่ามแปลภาษา", en: "Interpreter", zh: "翻译" },
  slot: { th: "Business Networking · วันที่ 2", en: "Business Networking · Day 2", zh: "商务对接会 · 第二天" },
  own: { th: "นี่คือโปรไฟล์ของคุณ", en: "This is your profile", zh: "这是您的企业简介" },
  edit: { th: "แก้ไขโปรไฟล์", en: "Edit profile", zh: "编辑简介" },
  sample: { th: "* ข้อมูลและรูปภาพตัวอย่างเพื่อสาธิตระบบ", en: "* Sample data and images for demonstration", zh: "* 示例数据与图片，仅供演示" },
  photoErr: { th: "รองรับเฉพาะไฟล์รูปภาพ ไม่เกินรูปละ 5 MB", en: "Images only, max 5 MB each", zh: "仅支持图片，每张不超过 5 MB" },
  photosPicked: { th: "รูปที่เลือก", en: "photo(s) selected", zh: "张已选择" },
  photosSaved: { th: "รูปที่บันทึกไว้ (อัปโหลดใหม่จะแทนชุดเดิม)", en: "photo(s) saved (a new upload replaces them)", zh: "张已保存（重新上传将替换）" },
  photoMax: { th: "(ใช้ 6 รูปแรก)", en: "(first 6 used)", zh: "（仅使用前 6 张）" },
  generated: { th: "สร้างจากระบบ Business Networking", en: "Generated by WTC 2027 Business Networking", zh: "由 WTC 2027 商务对接系统生成" },
};

let bizOpen = null;
const L = (arr, id) => tr(arr.find((o) => o.id === id) || { th: id });

function bizGallery(p) {
  const items = [
    ...p.products.filter((x) => PRODUCT_IMG[x]).map((x) => ({ src: `assets/img/products/${PRODUCT_IMG[x]}.webp`, cap: L(PRODUCTS, x) })),
    ...(p.use || []).filter((x) => USE_IMG[x]).map((x) => ({ src: `assets/img/products/${USE_IMG[x]}.webp`, cap: L(DOWNSTREAM, x) })),
  ];
  const seen = new Set();
  return items.filter((i) => !seen.has(i.src) && seen.add(i.src)).slice(0, 6);
}

function bizFacts(p) {
  const imp = p.roles.includes("importer");
  return [
    p.founded && [tr(TXT.founded), String(p.founded)],
    p.staff && [tr(TXT.staff), p.staff],
    p.volume && [tr(imp ? TXT.capBuy : TXT.capSell), p.volume],
    p.certs && p.certs.length && [tr(TXT.certs), p.certs.join(" · ")],
    p.markets && [tr(TXT.markets), p.markets],
    p.market && [tr(TXT.market), L(MARKET_STATUS, p.market)],
    p.web && [tr(TXT.web), p.web],
    p.contact && [tr(TXT.contact), p.contact],
    [tr(TXT.langs), p.langs.map((l) => L(LANGS_SPOKEN, l)).join(", ")],
    p.interp && [tr(TXT.interp), L(INTERPRETER, p.interp)],
  ].filter(Boolean);
}

function openBiz(id, logos) {
  const p = allProfiles().find((x) => x.id === id);
  if (!p) return;
  bizOpen = id;
  const logo = logos && logos.get(p.org);
  const isImp = p.roles.includes("importer");
  const gal = bizGallery(p);
  const own = (p.photos || []).map((fid) => `<button type="button" class="bg-item photo" data-zoom><img data-file="${esc(fid)}" alt=""></button>`).join("");
  const tags = (arr, ids, cls = "") => ids.map((i) => `<span class="tag ${cls}">${esc(L(arr, i))}</span>`).join("");
  document.getElementById("biz-body").innerHTML = `
    <header class="bd-head ${isImp ? "imp" : ""}">
      <div class="bd-logo">${companyLogo(p, logo)}</div>
      <div>
        <h3 id="biz-title">${esc(p.org)}</h3>
        <div class="bd-country">${lc("map-pin")} ${esc(p.country)}</div>
        <div class="tags">${tags(BIZ_ROLES, p.roles, "g")}</div>
      </div>
    </header>
    <div class="bd-main">
      <div class="bd-col">
        <h4>${esc(tr(TXT.about))}</h4>
        <p class="bd-desc">${esc(p.desc)}</p>
        ${p.about && p.about !== p.desc ? `<p class="bd-desc">${esc(p.about)}</p>` : ""}
        ${p.msg ? `<blockquote class="bd-msg">“${esc(p.msg)}”</blockquote>` : ""}
        <h4>${esc(tr(TXT.products))}</h4>
        <div class="tags">${tags(PRODUCTS, p.products)}</div>
        ${(p.use || []).length ? `<h4>${esc(tr(TXT.use))}</h4><div class="tags">${tags(DOWNSTREAM, p.use)}</div>` : ""}
        ${own || gal.length ? `<h4>${esc(tr(TXT.gallery))}</h4>
        <div class="bd-gallery">${own}${gal.map((g) => `<button type="button" class="bg-item" data-zoom><img src="${g.src}" alt="${esc(g.cap)}" loading="lazy"><span>${esc(g.cap)}</span></button>`).join("")}</div>` : ""}
      </div>
      <aside class="bd-side">
        <h4>${esc(tr(TXT.facts))}</h4>
        <dl class="bd-facts">${bizFacts(p).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        ${p.mine ? "" : `<p class="hint bd-note">${esc(tr(TXT.sample))}</p>`}
      </aside>
    </div>
    <div class="bd-bar">
      <span class="bd-bar-info">${p.mine ? esc(tr(TXT.own)) : `${lc("calendar")} ${esc(tr(TXT.slot))} · 13:30 - 16:30`}</span>
      <div class="bd-actions">
        ${p.fileId ? `<a class="btn btn-ghost" data-file-link="${esc(p.fileId)}" target="_blank" rel="noopener">${lc("paperclip")} ${esc(tr(TXT.doc))}</a>` : ""}
        <button type="button" class="btn btn-ghost" id="bd-pdf">${lc("download")} ${esc(tr(TXT.dl))}</button>
        ${p.mine
          ? `<a class="btn btn-navy" href="networking.html?reg=${esc(p.reg)}#join">${esc(tr(TXT.edit))}</a>`
          : `<button type="button" class="btn btn-gold" id="bd-meet">${esc(tr(TXT.meet))}</button>`}
      </div>
    </div>`;
  const m = document.getElementById("v-company");
  document.getElementById("v-directory").style.display = "none";
  document.getElementById("v-join").style.display = "none";
  document.getElementById("bn-tabs").style.display = "none";
  m.style.display = "";
  document.title = `${p.org} | Business Networking | World Tapioca Conference 2027`;
  document.body.classList.add("bn-company");
  document.querySelector(".page-hero .crumb").innerHTML = `<a href="index.html">WTC 2027</a> / <a href="networking.html#directory">Business Networking</a> / ${esc(p.org)}`;
  hydrateFiles(m);
  const meet = document.getElementById("bd-meet");
  if (meet) meet.addEventListener("click", () => openMeet(p.id));
  document.getElementById("bd-pdf").addEventListener("click", () => bizPdf(p, logo));
  m.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => {
    const img = b.querySelector("img");
    const lb = document.getElementById("biz-lightbox");
    lb.querySelector("img").src = img.src;
    lb.querySelector("figcaption").textContent = img.alt || "";
    lb.classList.toggle("cutout", !b.classList.contains("photo"));
    lb.classList.add("on");
  }));
}

/* ---------- เส้นทาง: ?c=ID = หน้ารายละเอียดบริษัท, #join = ฟอร์มโปรไฟล์, อื่น ๆ = ค้นหาคู่ค้า ---------- */
const TITLE0 = document.title;
function route() {
  const cid = new URLSearchParams(location.search).get("c");
  if (cid && allProfiles().some((x) => x.id === cid)) {
    openBiz(cid, sampleLogos(allProfiles()));
    window.scrollTo({ top: 0 });
    return;
  }
  document.title = TITLE0;
  showView(location.hash === "#join" ? "join" : "directory");
}
let fromDir = false;
function goCompany(id) {
  fromDir = true;
  history.pushState({ c: id }, "", `networking.html?c=${encodeURIComponent(id)}`);
  route();
}
function backToDir() {
  if (fromDir) { history.back(); return; }
  history.pushState(null, "", "networking.html#directory");
  route();
}

/* โปรไฟล์บริษัท 1 หน้า A4 เปิดหน้าต่างพิมพ์ ให้บันทึกเป็น PDF */
async function bizPdf(p, logo) {
  const w = window.open("", "bizpdf");
  if (!w) return;
  const abs = (u) => new URL(u, location.href).href;
  const logoHtml = companyLogo(p, logo).replace(/src="([^"]+)"/, (_, u) => `src="${abs(u)}"`);
  const own = [];
  for (const fid of p.photos || []) { const u = await FileStore.url(fid); if (u) own.push(`<figure class="ph"><img src="${u}"></figure>`); }
  const gal = bizGallery(p).map((g) => `<figure><img src="${abs(g.src)}"><figcaption>${esc(g.cap)}</figcaption></figure>`).join("");
  const font = LANG === "zh" ? "'Noto Sans SC'" : "'Anuphan'";
  w.document.write(`<!DOCTYPE html><html lang="${LANG}"><head><meta charset="utf-8"><title>${esc(p.org)} - WTC 2027 Business Networking</title>
<link href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;600;700&family=Noto+Sans+SC:wght@400;700&display=swap" rel="stylesheet">
<style>
@page { size: A4; margin: 14mm; }
* { box-sizing: border-box; } body { margin: 0; font-family: ${font}, sans-serif; color: #0d1b45; font-size: 10.5pt; line-height: 1.55; }
.top { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #dcb866; padding-bottom: 8px; font-size: 9pt; color: #5a6788; }
.top b { color: #0d1b45; letter-spacing: .04em; }
.head { display: flex; gap: 16px; align-items: center; margin: 18px 0 10px; }
.head img, .head .avatar, .head .sample-wordmark { width: 64px; height: 64px; flex: none; }
.avatar { border-radius: 12px; background: #0d1b45; color: #dcb866; display: grid; place-items: center; font-weight: 700; font-size: 20pt; }
.sample-wordmark { display: grid; place-content: center; text-align: center; font-weight: 700; font-size: 15pt; } .sample-wordmark small { display: block; font-size: 8pt; color: #a8832f; }
h1 { margin: 0; font-size: 18pt; line-height: 1.25; } .ctry { color: #5a6788; }
.tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; } .tag { font-size: 8.5pt; padding: 2px 9px; border-radius: 99px; background: #eef2ff; } .tag.g { background: #fbf3dc; color: #7a5c17; }
h2 { font-size: 11.5pt; margin: 16px 0 6px; padding-left: 8px; border-left: 4px solid #dcb866; }
.grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px; }
dl { margin: 0; display: grid; gap: 6px; } dl div { display: grid; grid-template-columns: 38% 1fr; gap: 8px; border-bottom: 1px dashed #d7dcee; padding-bottom: 5px; } dt { color: #5a6788; } dd { margin: 0; font-weight: 600; }
.gal { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
figure { margin: 0; background: linear-gradient(160deg, #f2f4f9, #e3e8f5); border-radius: 10px; padding: 8px; text-align: center; break-inside: avoid; }
figure img { width: 100%; height: 90px; object-fit: contain; } figure.ph { padding: 0; overflow: hidden; } figure.ph img { height: 110px; object-fit: cover; }
figcaption { font-size: 8.5pt; color: #5a6788; margin-top: 4px; }
.foot { margin-top: 22px; padding-top: 8px; border-top: 1px solid #d7dcee; font-size: 8pt; color: #5a6788; display: flex; justify-content: space-between; }
</style></head><body>
<div class="top"><b>WORLD TAPIOCA CONFERENCE 2027 · BUSINESS NETWORKING</b><span>${esc(dayDate(2, true))} · Bangkok</span></div>
<div class="head">${logoHtml}<div><h1>${esc(p.org)}</h1><div class="ctry">${esc(p.country)}</div><div class="tags">${p.roles.map((r) => `<span class="tag g">${esc(L(BIZ_ROLES, r))}</span>`).join("")}${p.products.map((x) => `<span class="tag">${esc(L(PRODUCTS, x))}</span>`).join("")}</div></div></div>
<div class="grid"><div>
<h2>${esc(tr(TXT.about))}</h2><p>${esc(p.desc)}</p>${p.about && p.about !== p.desc ? `<p>${esc(p.about)}</p>` : ""}${p.msg ? `<p><i>“${esc(p.msg)}”</i></p>` : ""}
${(p.use || []).length ? `<h2>${esc(tr(TXT.use))}</h2><p>${esc(p.use.map((x) => L(DOWNSTREAM, x)).join(", "))}</p>` : ""}
</div><div><h2>${esc(tr(TXT.facts))}</h2><dl>${bizFacts(p).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div></div>
${own.length || gal ? `<h2>${esc(tr(TXT.gallery))}</h2><div class="gal">${own.join("")}${gal}</div>` : ""}
<div class="foot"><span>${esc(tr(TXT.generated))} · ${esc(location.origin + location.pathname)}?c=${esc(p.id)}</span><span>${p.mine ? "" : esc(tr(TXT.sample))}</span></div>
<script>document.fonts.ready.then(function(){var im=[].slice.call(document.images);Promise.all(im.map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;});})).then(function(){setTimeout(function(){window.print();},200);});});<\/script>
</body></html>`);
  w.document.close();
}
