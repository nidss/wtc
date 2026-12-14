/* =========================================================
   WTC 2027 - ระบบลงทะเบียน (TOR 8.3.2)
   ========================================================= */
const TITLES = [
  { id: "mr", th: "นาย", en: "Mr.", zh: "先生" },
  { id: "mrs", th: "นาง", en: "Mrs.", zh: "女士" },
  { id: "ms", th: "นางสาว", en: "Ms.", zh: "小姐" },
  { id: "dr", th: "ดร.", en: "Dr.", zh: "博士" },
];
const DIETS = [
  { id: "none", th: "ไม่มี", en: "None", zh: "无" },
  { id: "halal", th: "ฮาลาล", en: "Halal", zh: "清真" },
  { id: "veg", th: "มังสวิรัติ", en: "Vegetarian", zh: "素食" },
  { id: "vegan", th: "วีแกน", en: "Vegan", zh: "纯素" },
  { id: "allergy", th: "แพ้อาหาร (โปรดแจ้งเจ้าหน้าที่)", en: "Food allergy (please inform staff)", zh: "食物过敏（请告知工作人员）" },
];

let step = 1;
let editing = null; // ข้อมูลที่กำลังแก้ไข (ถ้ามี)
const form = document.getElementById("reg-form");

/* ---------- สร้างตัวเลือก ---------- */
function chipHTML(name, list, type = "checkbox") {
  return list.map((o) => `<label class="chip"><input type="${type}" name="${name}" value="${o.id}"><span>${esc(tr(o))}</span></label>`).join("");
}
function optionHTML(list, withBlank = true) {
  return (withBlank ? `<option value="">${esc(tr({ th: "- เลือก -", en: "- Select -", zh: "- 请选择 -" }))}</option>` : "")
    + list.map((o) => `<option value="${o.id}">${esc(tr(o))}</option>`).join("");
}

function fieldTripCount() {
  return Store.regs().filter((r) => r.acts.includes("fieldtrip") && (!editing || r.id !== editing.id)).length;
}

function buildOptions() {
  const snap = collect(); // เก็บค่าปัจจุบันก่อน render ใหม่ (กรณีเปลี่ยนภาษา)
  document.getElementById("f-title").innerHTML = optionHTML(TITLES);
  document.getElementById("f-country").innerHTML = optionHTML(COUNTRIES.map((c) => ({ id: c, th: c })));
  document.getElementById("f-app").innerHTML = `<option value="">-</option>` + CONTACT_APPS.map((a) => `<option>${a}</option>`).join("");
  document.getElementById("f-app").addEventListener("change", toggleAppId);
  document.getElementById("f-diet").innerHTML = optionHTML(DIETS, false);
  document.getElementById("f-source").innerHTML = optionHTML(SOURCES);
  document.getElementById("c-type").innerHTML = chipHTML("type", PARTICIPANT_TYPES, "radio");
  document.getElementById("c-role").innerHTML = chipHTML("role", BIZ_ROLES);
  document.getElementById("c-products").innerHTML = chipHTML("products", PRODUCTS);
  document.getElementById("c-downstream").innerHTML = chipHTML("downstream", DOWNSTREAM);

  const full = fieldTripCount() >= WTC_CONFIG.fieldTripQuota;
  document.getElementById("c-acts").innerHTML = PUBLIC_ACTS.map((a) => {
    const dis = a.id === "fieldtrip" && full;
    const left = a.id === "fieldtrip" ? ` (${tr({ th: "เหลือ", en: "left", zh: "剩余" })} ${Math.max(0, WTC_CONFIG.fieldTripQuota - fieldTripCount())})` : "";
    return `<label class="chip"><input type="checkbox" name="acts" value="${a.id}" ${dis ? "disabled" : ""}><span>${esc(tr(a))}${left}</span></label>`;
  }).join("");
  fill(snap);
}

/* ช่อง ID แสดงเฉพาะเมื่อเลือกช่องทางติดต่ออื่นแล้ว ถ้าเลือก "-" จะซ่อนและล้างค่า */
function toggleAppId() {
  const on = !!document.getElementById("f-app").value;
  const box = document.getElementById("appid-field");
  box.hidden = !on;
  if (!on) document.getElementById("f-appid").value = "";
}

/* ---------- อ่าน / เติมค่า ---------- */
function collect() {
  const fd = new FormData(form);
  const v = (k) => (fd.get(k) || "").toString().trim();
  return {
    title: v("title"), first: v("first"), middle: v("middle"), last: v("last"), position: v("position"), org: v("org"),
    country: v("country"), phone: v("phone"), email: v("email"), app: v("app"), appid: v("app") ? v("appid") : "",
    type: v("type"), role: fd.getAll("role"), products: fd.getAll("products"), downstream: fd.getAll("downstream"),
    acts: fd.getAll("acts"), diet: v("diet") || "none", source: v("source"), pdpa: !!fd.get("pdpa"),
  };
}
function fill(d) {
  if (!d) return;
  ["title", "first", "middle", "last", "position", "org", "country", "phone", "email", "app", "appid", "diet", "source"].forEach((k) => {
    if (form.elements[k] && d[k]) form.elements[k].value = d[k];
  });
  toggleAppId();
  form.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach((i) => {
    const val = d[i.name];
    if (i.name === "pdpa") i.checked = !!d.pdpa;
    else if (Array.isArray(val)) i.checked = val.includes(i.value);
    else if (val) i.checked = val === i.value;
  });
  toggleConditional();
}

function isBiz(type) { return type === "th_biz" || type === "intl_biz"; }
function toggleConditional() {
  const type = (form.querySelector('input[name="type"]:checked') || {}).value;
  document.getElementById("cond-biz").classList.toggle("on", isBiz(type));
  document.getElementById("cond-intl").classList.toggle("on", type === "intl_biz");
}

/* ---------- ตรวจสอบข้อมูล ---------- */
function setErr(el, bad) { if (el) el.classList.toggle("invalid", bad); return !bad; }
function validate(s) {
  const d = collect();
  let ok = true;
  const req = (name, test = (x) => !!x) => {
    const f = form.elements[name].closest(".field");
    ok = setErr(f, !test(d[name])) && ok;
  };
  const pick = (key, need) => { ok = setErr(form.querySelector(`[data-err="${key}"]`), need) && ok; };
  if (s === 1) {
    ["title", "first", "last", "position", "org", "country"].forEach((n) => req(n));
    req("phone", (x) => /^[+0-9()\s-]{8,20}$/.test(x));
    req("email", (x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x));
  }
  if (s === 2) {
    pick("type", !d.type);
    if (isBiz(d.type)) { pick("role", !d.role.length); pick("products", !d.products.length); }
    else { pick("role", false); pick("products", false); }
  }
  if (s === 3) { pick("acts", !d.acts.length); req("source"); }
  if (s === 4) pick("pdpa", !d.pdpa);
  if (!ok) {
    const first = form.querySelector(`.fs[data-step="${s}"] .invalid, [data-err].invalid`);
    if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  return ok;
}

/* ---------- เปลี่ยนขั้นตอน ---------- */
function go(n) {
  step = n;
  form.querySelectorAll(".fs").forEach((f) => f.classList.toggle("on", +f.dataset.step === n));
  document.querySelectorAll("#stepper li").forEach((li, i) => {
    li.classList.toggle("on", i + 1 === n);
    li.classList.toggle("done", i + 1 < n);
  });
  document.getElementById("btn-prev").style.visibility = n === 1 ? "hidden" : "visible";
  document.getElementById("btn-next").style.display = n === 4 ? "none" : "";
  document.getElementById("btn-submit").style.display = n === 4 ? "" : "none";
  if (n === 4) renderReview();
  window.scrollTo({ top: document.getElementById("form-shell").offsetTop - 90, behavior: "smooth" });
}

const labelOf = (list, id) => tr(list.find((o) => o.id === id)) || "-";
const labelsOf = (list, ids) => (ids && ids.length ? ids.map((i) => labelOf(list, i)).join(", ") : "-");

function renderReview() {
  const d = collect();
  const rows = [
    [t("rv.name", "ชื่อ - นามสกุล"), `${labelOf(TITLES, d.title)} ${fullName(d)}`],
    [t("f.position", "ตำแหน่ง"), d.position],
    [t("f.org", "บริษัท / หน่วยงาน"), d.org],
    [t("f.country", "ประเทศ"), d.country],
    [t("f.phone", "หมายเลขโทรศัพท์"), d.phone],
    [t("f.email", "อีเมล"), d.email],
    [t("f.app", "ช่องทางติดต่ออื่น"), d.app ? `${d.app}: ${d.appid || "-"}` : "-"],
    [t("rv.type", "ประเภทผู้เข้าร่วม"), labelOf(PARTICIPANT_TYPES, d.type)],
  ];
  if (isBiz(d.type)) {
    rows.push([t("rv.role", "บทบาททางธุรกิจ"), labelsOf(BIZ_ROLES, d.role)]);
    rows.push([t("rv.products", "สินค้าที่เกี่ยวข้อง"), labelsOf(PRODUCTS, d.products)]);
  }
  if (d.type === "intl_biz") rows.push([t("rv.downstream", "ธุรกิจปลายน้ำ"), labelsOf(DOWNSTREAM, d.downstream)]);
  rows.push([t("f.acts", "กิจกรรม"), labelsOf(ACTIVITIES, d.acts)]);
  rows.push([t("f.diet", "ข้อจำกัดด้านอาหาร"), labelOf(DIETS, d.diet)]);
  rows.push([t("f.source", "ทราบข่าวจาก"), labelOf(SOURCES, d.source)]);
  document.getElementById("review").innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
    <p class="hint" style="margin-top:14px">${esc(t("rv.check", "โปรดตรวจสอบความถูกต้องก่อนยืนยัน สามารถกด \"ย้อนกลับ\" เพื่อแก้ไขได้"))}</p>`;
}

/* ---------- บันทึก ---------- */
function submit(e) {
  e.preventDefault();
  for (let s = 1; s <= 4; s++) {
    if (!validate(s)) { go(s); return; }
  }
  const d = collect();
  const list = Store.regs();
  let rec;
  if (editing) {
    const i = list.findIndex((r) => r.id === editing.id);
    const changed = Object.keys(d).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(editing[k]));
    rec = { ...editing, ...d, updatedAt: new Date().toISOString() };
    list[i] = rec;
    Store.log(`[EDIT] ${rec.id} ${fullName(rec)} - changed: ${changed.join(", ") || "none"}`);
  } else {
    if (list.some((r) => r.email.toLowerCase() === d.email.toLowerCase())) {
      alert(t("err.dup", "อีเมลนี้ลงทะเบียนแล้ว กรุณาใช้ลิงก์แก้ไขข้อมูลในอีเมลยืนยัน"));
      go(1); return;
    }
    rec = { ...d, id: uid("WTC27"), token: token(), createdAt: new Date().toISOString(), checkedIn: false };
    list.push(rec);
    Store.log(`[NEW] ${rec.id} ${fullName(rec)} (${rec.country})`);
  }
  Store.saveRegs(list);
  showDone(rec, !!editing);
}

function showDone(rec, wasEdit) {
  document.getElementById("form-shell").style.display = "none";
  const done = document.getElementById("done");
  done.style.display = "block";
  done.dataset.id = rec.id;
  const editUrl = `register.html?edit=${rec.id}&token=${rec.token}`;
  document.getElementById("done-msg").innerHTML = wasEdit
    ? t("done.edit", "บันทึกการแก้ไขเรียบร้อยแล้ว ระบบได้แจ้งเจ้าหน้าที่และส่งอีเมลยืนยันฉบับปรับปรุงให้ท่าน")
    : t("done.new", "ลงทะเบียนสำเร็จ! ระบบได้ส่งอีเมลยืนยันพร้อม E-Ticket ไปยังอีเมลของท่านแล้ว");
  document.getElementById("tk-name").textContent = `${labelOf(TITLES, rec.title)} ${fullName(rec)}`;
  document.getElementById("tk-meta").innerHTML = [
    [t("f.org", "บริษัท / หน่วยงาน"), rec.org],
    [t("f.country", "ประเทศ"), rec.country],
    [t("rv.type", "ประเภทผู้เข้าร่วม"), labelOf(PARTICIPANT_TYPES, rec.type)],
    [t("f.acts", "กิจกรรม"), labelsOf(ACTIVITIES, rec.acts)],
  ].map(([k, v]) => `<div><span>${esc(k)}</span>${esc(v)}</div>`).join("");
  document.getElementById("tk-id").textContent = rec.id;
  drawQR(document.getElementById("tk-qr"), `WTC2027|${rec.id}|${rec.token}`);
  document.getElementById("edit-link").href = editUrl;
  document.getElementById("bn-link").href = `networking.html?reg=${rec.id}#join`;
  document.getElementById("mail-to").textContent = rec.email;
  document.getElementById("mail-body").innerHTML = `
    <p>${esc(t("mail.dear", "เรียน"))} ${esc(labelOf(TITLES, rec.title))} ${esc(fullName(rec))},</p>
    <p>${esc(t("mail.p1", "ขอบคุณที่ลงทะเบียนเข้าร่วมงาน World Tapioca Conference 2027 รายละเอียดของท่าน:"))}</p>
    <p><b>1) ${esc(t("mail.info", "ข้อมูลการลงทะเบียน"))}:</b> ${esc(rec.id)} · ${esc(rec.org)} · ${esc(labelsOf(ACTIVITIES, rec.acts))}</p>
    <p><b>2) E-Ticket / QR Code:</b> ${esc(t("mail.qr", "แสดง QR Code ที่จุดลงทะเบียนหน้างาน"))}</p>
    <p><b>3) ${esc(t("mail.edit", "ลิงก์แก้ไขข้อมูลเฉพาะของท่าน"))}:</b> <a href="${editUrl}">${esc(location.origin + location.pathname.replace(/[^/]*$/, "") + editUrl)}</a></p>
    <p style="color:var(--muted)">World Tapioca Conference 2027 Secretariat</p>`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- โหมดแก้ไขจากลิงก์ ---------- */
function loadEdit() {
  const p = new URLSearchParams(location.search);
  const id = p.get("edit");
  if (!id) return;
  const rec = Store.regs().find((r) => r.id === id && r.token === p.get("token"));
  if (!rec) {
    document.getElementById("edit-banner").style.display = "block";
    document.getElementById("edit-banner").className = "alert alert-warn";
    document.getElementById("edit-banner").innerHTML = t("err.link", "ไม่พบข้อมูล หรือลิงก์แก้ไขไม่ถูกต้อง");
    return;
  }
  editing = rec;
  document.getElementById("edit-banner").style.display = "block";
  buildOptions();
  fill(rec);
}

/* ---------- เริ่มต้น ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initPage({ solid: true });
  document.querySelector(".page-hero").classList.add("no-print");
  buildOptions();
  loadEdit();
  go(1);
  form.addEventListener("change", (e) => {
    if (e.target.name === "type") toggleConditional();
    const f = e.target.closest(".field.invalid");
    if (f) f.classList.remove("invalid");
  });
  document.getElementById("btn-next").addEventListener("click", () => { if (validate(step)) go(step + 1); });
  document.getElementById("btn-prev").addEventListener("click", () => go(Math.max(1, step - 1)));
  form.addEventListener("submit", submit);

  const modal = document.getElementById("privacy-modal");
  document.getElementById("open-privacy").addEventListener("click", () => modal.classList.add("on"));
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.classList.remove("on"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("on"); });

  onLang(() => {
    buildOptions();
    if (step === 4) renderReview();
    const done = document.getElementById("done");
    if (done.style.display === "block") {
      const rec = Store.regs().find((r) => r.id === done.dataset.id);
      if (rec) showDone(rec, !!editing);
    }
  });
});
