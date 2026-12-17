/* =========================================================
   WTC 2027 - ระบบลงทะเบียน (TOR 8.3.2)
   5 ขั้นตอน: ประเภทผู้เข้าร่วม > ข้อมูลส่วนตัว (รวมข้อมูลตามประเภท) > กิจกรรม > การเดินทางและอาหาร > ยืนยัน
   - บันทึกร่างอัตโนมัติ (กลับมากรอกต่อได้ถ้าปิดหน้าไปก่อน)
   - ไฟล์แนบ (Company Profile / ไฟล์นำเสนอวิทยากร) เก็บใน FileStore (IndexedDB)
   ========================================================= */
const TITLES = [
  { id: "mr", th: "นาย", en: "Mr.", zh: "先生" },
  { id: "mrs", th: "นาง", en: "Mrs.", zh: "女士" },
  { id: "ms", th: "นางสาว", en: "Ms.", zh: "小姐" },
  { id: "dr", th: "ดร.", en: "Dr.", zh: "博士" },
  { id: "prof", th: "ศ. / Prof.", en: "Prof.", zh: "教授" },
];
const DIETS = [
  { id: "none", th: "ไม่มี", en: "None", zh: "无" },
  { id: "halal", th: "ฮาลาล", en: "Halal", zh: "清真" },
  { id: "veg", th: "มังสวิรัติ", en: "Vegetarian", zh: "素食" },
  { id: "vegan", th: "วีแกน", en: "Vegan", zh: "纯素" },
  { id: "nopork", th: "ไม่ทานหมู", en: "No pork", zh: "不吃猪肉" },
  { id: "nobeef", th: "ไม่ทานเนื้อวัว", en: "No beef", zh: "不吃牛肉" },
  { id: "allergy", th: "แพ้อาหาร (โปรดระบุ)", en: "Food allergy (please specify)", zh: "食物过敏（请注明）" },
  { id: "other", th: "อื่น ๆ (โปรดระบุ)", en: "Other (please specify)", zh: "其他（请注明）" },
];
const YESNO = [
  { id: "no", th: "ไม่มีผู้ติดตาม", en: "No companion", zh: "无随行人员" },
  { id: "yes", th: "มีผู้ติดตาม / คู่สมรส", en: "With companion / spouse", zh: "有随行人员 / 配偶" },
];
// เวทีที่วิทยากรบรรยายได้: สัมมนาหลัก + ห้องย่อย A - D
const SESSIONS = [
  { id: "seminar", th: "สัมมนาวิชาการ (เวทีหลัก วันที่ 2)", en: "Main seminar (Day 2)", zh: "主研讨会（第二天）" },
  ...BREAKOUTS.map((b) => ({ id: b.id, th: `ห้อง ${b.id}: ${b.t.th}`, en: `Room ${b.id}: ${b.t.en}`, zh: `${b.id} 会场：${b.t.zh}` })),
];
// คำอธิบายสั้นใต้การ์ดประเภทผู้เข้าร่วม (ขั้นที่ 1)
const TYPE_DESC = {
  th_biz: { th: "ผู้ผลิต ผู้ส่งออก ผู้แปรรูป ผู้ค้า", en: "Producers, exporters, processors, traders", zh: "生产商、出口商、加工商、贸易商" },
  intl_biz: { th: "ผู้นำเข้า ผู้ซื้อ ผู้จัดจำหน่ายจากต่างประเทศ", en: "Importers, buyers and distributors", zh: "进口商、采购商、分销商" },
  research: { th: "มหาวิทยาลัย สถาบันวิจัย", en: "Universities and research institutes", zh: "高校与研究机构" },
  speaker: { th: "ผู้บรรยายในเวทีสัมมนาหรือห้องย่อย", en: "Seminar or breakout presenters", zh: "研讨会或分会场演讲人" },
  vip: { th: "คณะผู้แทนจากรัฐบาลต่างประเทศ", en: "Foreign government delegations", zh: "外国政府代表团" },
  farmer: { th: "เกษตรกร สหกรณ์ วิสาหกิจชุมชน", en: "Farmers, cooperatives, community enterprises", zh: "农民、合作社、社区企业" },
  gov: { th: "ส่วนราชการ รัฐวิสาหกิจ", en: "Government agencies and state enterprises", zh: "政府机构与国有企业" },
  media: { th: "สื่อมวลชน ผู้สื่อข่าว", en: "Press and journalists", zh: "媒体与记者" },
  public: { th: "ผู้สนใจทั่วไป นักศึกษา", en: "Interested public and students", zh: "公众与学生" },
};
const STEPS = 5;
const DRAFT_KEY = "wtc27_draft";

let step = 1;
let maxStep = 1;      // ขั้นไกลสุดที่ไปถึง (กดเมนูด้านบนย้อนไปได้)
let editing = null;   // ข้อมูลที่กำลังแก้ไข (ถ้ามี)
const pendingFiles = {}; // { profile: File, slides: File } ที่เลือกไว้แต่ยังไม่บันทึก
const form = document.getElementById("reg-form");
const $ = (id) => document.getElementById(id);
const T = (th, en, zh) => tr({ th, en, zh });

/* ---------- สร้างตัวเลือก ---------- */
function chipHTML(name, list, type = "checkbox") {
  return list.map((o) => `<label class="chip"><input type="${type}" name="${name}" value="${o.id}"><span>${esc(tr(o))}</span></label>`).join("");
}
function optionHTML(list, withBlank = true) {
  return (withBlank ? `<option value="">${esc(T("- เลือก -", "- Select -", "- 请选择 -"))}</option>` : "")
    + list.map((o) => `<option value="${o.id}">${esc(tr(o))}</option>`).join("");
}
const others = () => Store.regs().filter((r) => !editing || r.id !== editing.id);
const fieldTripCount = () => others().filter((r) => r.acts.includes("fieldtrip")).length;
const roomCount = (id) => others().filter((r) => r.room === id && r.acts.includes("breakout")).length;

function buildOptions() {
  const snap = collect(); // เก็บค่าปัจจุบันก่อน render ใหม่ (กรณีเปลี่ยนภาษา)
  $("f-title").innerHTML = optionHTML(TITLES);
  $("f-country").innerHTML = optionHTML(COUNTRIES.map((c) => ({ id: c, th: c })));
  $("f-app").innerHTML = `<option value="">-</option>` + CONTACT_APPS.map((a) => `<option>${a}</option>`).join("");
  $("f-diet").innerHTML = optionHTML(DIETS, false);
  $("f-source").innerHTML = optionHTML(SOURCES);
  $("f-hotel").innerHTML = optionHTML(HOTELS);
  $("f-session").innerHTML = optionHTML(SESSIONS);
  $("c-type").innerHTML = PARTICIPANT_TYPES.map((o) => `<label class="type-opt"><input type="radio" name="type" value="${o.id}">
    <span><b>${esc(tr(o))}</b><small>${esc(tr(TYPE_DESC[o.id] || { th: "" }))}</small></span></label>`).join("");
  $("c-role").innerHTML = chipHTML("role", BIZ_ROLES);
  $("c-products").innerHTML = chipHTML("products", PRODUCTS);
  $("c-market").innerHTML = chipHTML("market", MARKET_STATUS, "radio");
  $("c-downstream").innerHTML = chipHTML("downstream", DOWNSTREAM);
  $("c-travel").innerHTML = chipHTML("travel", TRAVEL_MODES, "radio");
  $("c-companion").innerHTML = chipHTML("companion", YESNO, "radio");
  $("f-vipRole").innerHTML = optionHTML(DELEGATION_ROLES);
  $("f-arrAirport").innerHTML = optionHTML(AIRPORTS);
  $("c-pickup").innerHTML = chipHTML("pickup", PICKUP, "radio");
  $("c-vipCompanion").innerHTML = chipHTML("vipCompanion", YESNO, "radio");
  renderVc(snap ? snap.vipCompanions : []);

  // กิจกรรม: การ์ดพร้อมวัน สถานที่ และที่นั่งคงเหลือ
  const ftLeft = Math.max(0, WTC_CONFIG.fieldTripQuota - fieldTripCount());
  // งานเลี้ยงต้อนรับ / Gala Dinner แสดงเฉพาะเมื่อเลือกประเภท "คณะผู้แทนต่างประเทศ (VIP)"
  $("c-acts").innerHTML = ACTIVITIES.map((a) => {
    const dis = a.id === "fieldtrip" && ftLeft <= 0;
    const left = a.id === "fieldtrip" ? `<em>${esc(T("เหลือ", "Seats left", "剩余"))} ${ftLeft}</em>`
      : a.vip ? `<em class="vip">${esc(T("เฉพาะ VIP", "VIP only", "仅限 VIP"))}</em>` : "";
    return `<label class="act-opt ${a.vip ? "vip-only" : ""}"><input type="checkbox" name="acts" value="${a.id}" ${dis ? "disabled" : ""}>
      <span><b>${esc(tr(a))}</b><small>${esc(dayDate(a.day))} · ${esc(tr(VENUES[a.day]))}</small>${left}</span></label>`;
  }).join("");
  // ห้องย่อย: แสดงหัวข้อ วิทยากร และที่นั่งคงเหลือ
  $("c-room").innerHTML = BREAKOUTS.map((b) => {
    const left = Math.max(0, b.cap - roomCount(b.id));
    return `<label class="room-opt"><input type="radio" name="room" value="${b.id}" ${left <= 0 ? "disabled" : ""}>
      <span><i>${b.id}</i><b>${esc(tr(b.t))}</b><small>${esc(tr(b.d))}</small>
      <em>${esc(T("ที่นั่งเหลือ", "Seats left", "剩余座位"))} ${left}/${b.cap}</em></span></label>`;
  }).join("");
  fill(snap);
}

/* ---------- ผู้ติดตามของคณะผู้แทน (VIP): เพิ่มได้หลายคน สูงสุด 5 คน ---------- */
const VC_MAX = 5;
const VC_ROLES = DELEGATION_ROLES.filter((r) => r.id === "official" || r.id === "spouse");
function vcRow(c = {}) {
  return `<div class="vc-row">
    <div class="field"><label class="req">${esc(T("ชื่อ - นามสกุล", "Full name", "姓名"))}</label><input name="vc_name" value="${esc(c.name || "")}"></div>
    <div class="field"><label>${esc(T("ประเภท", "Type", "类别"))}</label><select name="vc_role">${VC_ROLES.map((r) => `<option value="${r.id}" ${c.role === r.id ? "selected" : ""}>${esc(tr(r))}</option>`).join("")}</select></div>
    <div class="field"><label>${esc(T("ตำแหน่ง / ความสัมพันธ์", "Position / relationship", "职务 / 关系"))}</label><input name="vc_rel" value="${esc(c.rel || "")}"></div>
    <div class="field"><label>${esc(T("เลขหนังสือเดินทาง", "Passport number", "护照号码"))}</label><input name="vc_passport" value="${esc(c.passport || "")}" autocomplete="off"></div>
    <button type="button" class="vc-del" aria-label="${esc(T("ลบ", "Remove", "删除"))}" title="${esc(T("ลบ", "Remove", "删除"))}">&times;</button>
  </div>`;
}
function renderVc(list) {
  const rows = list && list.length ? list : [{}];
  $("vc-list").innerHTML = rows.map(vcRow).join("");
  $("vc-add").hidden = rows.length >= VC_MAX;
}
function collectVc() {
  const fd = new FormData(form);
  const [n, r, l, p] = ["vc_name", "vc_role", "vc_rel", "vc_passport"].map((k) => fd.getAll(k).map((x) => x.toString().trim()));
  return n.map((name, i) => ({ name, role: r[i], rel: l[i], passport: p[i] }));
}

/* ---------- อ่าน / เติมค่า ---------- */
const TEXT_KEYS = ["title", "first", "middle", "last", "position", "org", "country", "phone", "email", "app", "appid", "diet", "dietNote", "source",
  "companyDesc", "website", "talk", "session", "bio", "arrFlight", "arrAt", "depFlight", "depAt", "hotel", "hotelOther", "compName", "compRel",
  "delegation", "vipRole", "nationality", "passport", "arrAirport", "medical"];
const VIP_ACTS = ACTIVITIES.filter((a) => a.vip).map((a) => a.id);
function collect() {
  const fd = new FormData(form);
  const v = (k) => (fd.get(k) || "").toString().trim();
  const d = {};
  TEXT_KEYS.forEach((k) => (d[k] = v(k)));
  Object.assign(d, {
    appid: v("app") ? v("appid") : "",
    type: v("type"), role: fd.getAll("role"), products: fd.getAll("products"), downstream: fd.getAll("downstream"), market: v("market"),
    acts: fd.getAll("acts"), room: fd.getAll("acts").includes("breakout") ? v("room") : "",
    travel: v("travel"), companion: v("companion") || "no", pickup: v("pickup"),
    vipCompanion: v("vipCompanion") || "no", vipCompanions: collectVc(),
    diet: v("diet") || "none", pdpa: !!fd.get("pdpa"),
  });
  if (!["allergy", "other"].includes(d.diet)) d.dietNote = "";
  if (d.travel !== "intl") ["arrFlight", "arrAt", "depFlight", "depAt"].forEach((k) => (d[k] = ""));
  if (d.hotel !== "other") d.hotelOther = "";
  if (d.companion !== "yes") { d.compName = ""; d.compRel = ""; }
  if (d.type !== "speaker") { d.talk = ""; d.session = ""; d.bio = ""; }
  if (!isBiz(d.type)) { d.role = []; d.products = []; d.market = ""; d.companyDesc = ""; d.website = ""; }
  if (d.type !== "intl_biz") d.downstream = [];
  if (d.type !== "vip") {
    ["delegation", "vipRole", "nationality", "passport", "arrAirport", "medical", "pickup"].forEach((k) => (d[k] = ""));
    d.acts = d.acts.filter((a) => !VIP_ACTS.includes(a));
    d.vipCompanion = "no";
  }
  if (d.vipCompanion !== "yes") d.vipCompanions = [];
  // VIP: ใช้ข้อมูลผู้ติดตามในคณะแทนส่วนผู้ติดตามทั่วไป (ให้ระบบเช็กอิน / Admin เห็นเหมือนกัน)
  if (d.type === "vip") {
    const named = d.vipCompanions.filter((c) => c.name);
    d.companion = named.length ? "yes" : "no";
    d.compName = named.map((c) => c.name).join(", ");
    d.compRel = named.map((c) => c.rel || tr(VC_ROLES.find((r) => r.id === c.role) || {})).join(", ");
  }
  return d;
}
function fill(d) {
  if (!d) return;
  if (d.vipCompanions) renderVc(d.vipCompanions);
  TEXT_KEYS.forEach((k) => { if (form.elements[k] && d[k]) form.elements[k].value = d[k]; });
  form.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach((i) => {
    const val = d[i.name];
    if (i.name === "pdpa") i.checked = !!d.pdpa;
    else if (Array.isArray(val)) i.checked = val.includes(i.value);
    else if (val) i.checked = val === i.value;
  });
  toggleConditional();
}

function isBiz(type) { return type === "th_biz" || type === "intl_biz"; }
const checked = (name) => (form.querySelector(`input[name="${name}"]:checked`) || {}).value;
function toggleConditional() {
  const type = checked("type");
  $("cond-biz").classList.toggle("on", isBiz(type));
  $("cond-intl").classList.toggle("on", type === "intl_biz");
  $("cond-speaker").classList.toggle("on", type === "speaker");
  const vip = type === "vip";
  $("cond-vip").classList.toggle("on", vip);
  $("cond-vip-travel").classList.toggle("on", vip);
  form.querySelectorAll(".vip-only").forEach((l) => {
    l.hidden = !vip;
    if (!vip) l.querySelector("input").checked = false;
  });
  form.querySelector(".vip-note").hidden = !vip;
  $("companion-sec").hidden = vip;
  $("cond-vipcomp").classList.toggle("on", vip && checked("vipCompanion") === "yes");
  form.querySelector(".invite-note").hidden = vip;
  $("cond-room").classList.toggle("on", !!form.querySelector('input[name="acts"][value="breakout"]:checked'));
  $("cond-flight").classList.toggle("on", checked("travel") === "intl");
  $("cond-companion").classList.toggle("on", checked("companion") === "yes");
  $("appid-field").hidden = !$("f-app").value;
  $("hotelOther-field").hidden = $("f-hotel").value !== "other";
  $("dietNote-field").hidden = !["allergy", "other"].includes($("f-diet").value);
  // ต่างชาติมักเดินทางด้วยเครื่องบิน: เลือกให้ก่อนถ้ายังไม่ได้เลือก
  const c = $("f-country").value;
  if (c && c !== "Thailand" && !checked("travel")) {
    const i = form.querySelector('input[name="travel"][value="intl"]');
    if (i) { i.checked = true; $("cond-flight").classList.add("on"); }
  }
}

/* ---------- ไฟล์แนบ ---------- */
function fileCurText() {
  const files = (editing && editing.files) || [];
  form.querySelectorAll(".file-cur").forEach((el) => {
    const k = el.dataset.cur;
    const cur = pendingFiles[k] ? { name: pendingFiles[k].name } : files.find((f) => f.kind === k);
    el.textContent = cur ? `${T("ไฟล์ปัจจุบัน", "Current file", "当前文件")}: ${cur.name}` : "";
  });
}
function onFile(e) {
  const inp = e.target;
  const f = inp.files[0];
  const field = inp.closest(".field");
  if (!f) return;
  const okType = inp.dataset.kind === "profile" ? /pdf|image/.test(f.type) : /\.(pdf|pptx?|key)$/i.test(f.name);
  const bad = f.size > +inp.dataset.max * 1048576 || !okType;
  field.classList.toggle("invalid", bad);
  if (bad) { inp.value = ""; return; }
  pendingFiles[inp.dataset.kind] = f;
  fileCurText();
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
  if (s === 1) pick("type", !d.type);
  if (s === 2) {
    ["title", "first", "last", "position", "org", "country"].forEach((n) => req(n));
    req("phone", (x) => /^[+0-9()\s-]{8,20}$/.test(x));
    req("email", (x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x));
    if (isBiz(d.type)) { pick("role", !d.role.length); pick("products", !d.products.length); }
    else { pick("role", false); pick("products", false); }
    if (d.type === "speaker") { req("talk"); req("session"); }
    if (d.type === "vip") {
      req("delegation"); req("vipRole"); req("passport");
      if (d.vipCompanion === "yes") {
        let bad = false;
        form.querySelectorAll('input[name="vc_name"]').forEach((i) => { const b = !i.value.trim(); i.closest(".field").classList.toggle("invalid", b); bad = bad || b; });
        pick("vc", bad);
      } else pick("vc", false);
    }
  }
  if (s === 3) {
    pick("acts", !d.acts.length);
    pick("room", d.acts.includes("breakout") && !d.room);
  }
  if (s === 4) {
    req("source");
    if (d.companion === "yes") req("compName");
    if (["allergy", "other"].includes(d.diet)) req("dietNote");
  }
  if (s === 5) pick("pdpa", !d.pdpa);
  if (!ok) {
    const first = form.querySelector(`.fs[data-step="${s}"] .invalid`);
    if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  return ok;
}

/* ---------- เปลี่ยนขั้นตอน ---------- */
function go(n, scroll = true) {
  step = n;
  maxStep = Math.max(maxStep, n);
  form.querySelectorAll(".fs").forEach((f) => f.classList.toggle("on", +f.dataset.step === n));
  document.querySelectorAll("#stepper li").forEach((li, i) => {
    li.classList.toggle("on", i + 1 === n);
    li.classList.toggle("done", i + 1 < n || (i + 1 <= maxStep && i + 1 !== n));
    li.querySelector("button").disabled = i + 1 > maxStep;
  });
  $("stepper-bar").style.width = ((n - 1) / (STEPS - 1)) * 100 + "%";
  $("step-n").textContent = `${T("ขั้นตอนที่", "Step", "第")} ${n} / ${STEPS}${LANG === "zh" ? " 步" : ""}`;
  $("btn-prev").style.visibility = n === 1 ? "hidden" : "visible";
  $("btn-next").style.display = n === STEPS ? "none" : "";
  $("btn-submit").style.display = n === STEPS ? "" : "none";
  if (n === STEPS) renderReview();
  if (scroll) window.scrollTo({ top: $("form-shell").offsetTop - 90, behavior: "smooth" });
  const firstInput = form.querySelector(`.fs[data-step="${n}"] input:not([type=hidden]), .fs[data-step="${n}"] select`);
  if (scroll && firstInput && matchMedia("(pointer:fine)").matches) setTimeout(() => firstInput.focus({ preventScroll: true }), 350);
}
// ไปขั้นที่ n ได้ต่อเมื่อขั้นก่อนหน้าผ่านการตรวจสอบทั้งหมด
function goTo(n) {
  if (n <= step) return go(n);
  for (let s = step; s < n; s++) if (!validate(s)) return go(s);
  go(n);
}

const labelOf = (list, id) => tr(list.find((o) => o.id === id)) || "-";
const labelsOf = (list, ids) => (ids && ids.length ? ids.map((i) => labelOf(list, i)).join(", ") : "-");
const dt = (v) => (v ? v.replace("T", " ") : "");

function reviewRows(d) {
  const S = (n, title, rows) => ({ n, title, rows: rows.filter(Boolean) });
  const travel = d.travel === "intl"
    ? `${labelOf(TRAVEL_MODES, d.travel)} · ${T("ขาเข้า", "Arrive", "抵达")} ${d.arrFlight || "-"} ${dt(d.arrAt)} · ${T("ขาออก", "Depart", "离开")} ${d.depFlight || "-"} ${dt(d.depAt)}`
    : labelOf(TRAVEL_MODES, d.travel);
  return [
    S(1, t("st2", "ประเภทผู้เข้าร่วม"), [[t("rv.type", "ประเภทผู้เข้าร่วม"), labelOf(PARTICIPANT_TYPES, d.type)]]),
    S(2, t("st1", "ข้อมูลส่วนตัว"), [
      [t("rv.name", "ชื่อ - นามสกุล"), `${labelOf(TITLES, d.title)} ${fullName(d)}`],
      [t("f.position", "ตำแหน่ง"), d.position], [t("f.org", "บริษัท / หน่วยงาน"), d.org], [t("f.country", "ประเทศ"), d.country],
      [t("f.phone", "หมายเลขโทรศัพท์"), d.phone], [t("f.email", "อีเมล"), d.email],
      d.app && [t("f.app", "ช่องทางติดต่ออื่น"), `${d.app}: ${d.appid || "-"}`],
    ]),
    S(2, T("ข้อมูลตามประเภทผู้เข้าร่วม", "Participant details", "参会类别信息"), [
      isBiz(d.type) && [t("rv.role", "บทบาททางธุรกิจ"), labelsOf(BIZ_ROLES, d.role)],
      isBiz(d.type) && [t("rv.products", "สินค้าที่เกี่ยวข้อง"), labelsOf(PRODUCTS, d.products)],
      d.market && [t("f.market", "สถานะทางการตลาด"), labelOf(MARKET_STATUS, d.market)],
      d.type === "intl_biz" && [t("rv.downstream", "ธุรกิจปลายน้ำ"), labelsOf(DOWNSTREAM, d.downstream)],
      d.companyDesc && [t("fs.company", "ข้อมูลบริษัท"), d.companyDesc],
      d.type === "speaker" && [t("f.talk", "หัวข้อการบรรยาย"), `${d.talk} (${labelOf(SESSIONS, d.session)})`],
      d.type === "vip" && [t("f.delegation", "ชื่อคณะผู้แทน"), `${d.delegation} · ${labelOf(DELEGATION_ROLES, d.vipRole)}`],
      d.type === "vip" && [t("f.passport", "เลขหนังสือเดินทาง"), `${d.passport}${d.nationality ? ` · ${d.nationality}` : ""}`],
      d.type === "vip" && [t("f.vipComp", "ผู้ติดตามในคณะ"), d.vipCompanions.length
        ? d.vipCompanions.map((c) => `${c.name} (${tr(VC_ROLES.find((r) => r.id === c.role) || {})}${c.rel ? " · " + c.rel : ""})`).join(", ")
        : labelOf(YESNO, "no")],
      (pendingFiles.profile || pendingFiles.slides) && [T("ไฟล์แนบ", "Attachments", "附件"), Object.values(pendingFiles).map((f) => f.name).join(", ")],
    ]),
    S(3, t("st3", "กิจกรรมที่สนใจ"), [
      [t("f.acts", "กิจกรรม"), labelsOf(ACTIVITIES, d.acts)],
      d.room && [T("ห้องย่อย", "Breakout room", "分组会场"), `${d.room}: ${labelOf(BREAKOUTS.map((b) => ({ id: b.id, ...b.t })), d.room)}`],
    ]),
    S(4, t("st4t", "การเดินทางและอาหาร"), [
      d.travel && [t("fs.travel", "การเดินทาง"), travel],
      d.type === "vip" && [t("f.pickup", "รถรับ-ส่งจากท่าอากาศยาน"), `${d.arrAirport ? labelOf(AIRPORTS, d.arrAirport) + " · " : ""}${d.pickup ? labelOf(PICKUP, d.pickup) : "-"}`],
      d.medical && [t("f.medical", "ข้อมูลสุขภาพ / ความต้องการพิเศษ"), d.medical],
      d.hotel && [t("f.hotel", "ที่พัก"), d.hotel === "other" ? d.hotelOther || labelOf(HOTELS, "other") : labelOf(HOTELS, d.hotel)],
      d.type !== "vip" && [t("fs.companion", "ผู้ติดตาม"), d.companion === "yes" ? `${d.compName}${d.compRel ? ` (${d.compRel})` : ""}` : labelOf(YESNO, "no")],
      [t("f.diet", "ข้อจำกัดด้านอาหาร"), labelOf(DIETS, d.diet) + (d.dietNote ? `: ${d.dietNote}` : "")],
      [t("f.source", "ทราบข่าวจาก"), labelOf(SOURCES, d.source)],
    ]),
  ];
}
function renderReview() {
  const d = collect();
  $("review").innerHTML = reviewRows(d).filter((x) => x.rows.length).map((s) => `<div class="rv-sec"><div class="rv-head"><b>${esc(s.title)}</b>
      <button type="button" class="link-btn" data-go="${s.n}">${esc(T("แก้ไข", "Edit", "修改"))}</button></div>
      <dl>${s.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>`).join("")
    + `<p class="hint" style="margin-top:14px">${esc(t("rv.check", "โปรดตรวจสอบความถูกต้องก่อนยืนยัน กด \"แก้ไข\" ที่หัวข้อเพื่อกลับไปแก้ไขได้"))}</p>`;
}

/* ---------- ร่างอัตโนมัติ ---------- */
let draftTimer;
function saveDraft() {
  if (editing) return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => Store.set(DRAFT_KEY, { ...collect(), _step: maxStep, _at: Date.now() }), 400);
}
function loadDraft() {
  const d = Store.get(DRAFT_KEY, null);
  if (!d || Date.now() - d._at > 14 * 864e5) return;
  fill(d);
  maxStep = Math.min(d._step || 1, STEPS);
  if (d.first || d.email) $("draft-bar").style.display = "flex";
}

/* ---------- บันทึก ---------- */
async function saveFiles(rec) {
  const files = (rec.files || []).slice();
  for (const [kind, f] of Object.entries(pendingFiles)) {
    try {
      const id = await FileStore.put(f, {
        source: "register", owner: `${rec.id} · ${rec.org}`,
        note: kind === "slides" ? `ไฟล์นำเสนอวิทยากร: ${rec.talk}` : "Company Profile จากแบบฟอร์มลงทะเบียน",
      });
      const old = files.find((x) => x.kind === kind);
      if (old) FileStore.remove(old.id).catch(() => {});
      files.splice(0, files.length, ...files.filter((x) => x.kind !== kind), { id, kind, name: f.name, size: f.size });
    } catch { /* เบราว์เซอร์ไม่รองรับ IndexedDB: ข้ามไฟล์ */ }
  }
  return files;
}
async function submit(e) {
  e.preventDefault();
  for (let s = 1; s <= STEPS; s++) {
    if (!validate(s)) { go(s); return; }
  }
  const btn = $("btn-submit");
  btn.disabled = true;
  const d = collect();
  const list = Store.regs();
  let rec;
  if (editing) {
    const i = list.findIndex((r) => r.id === editing.id);
    const changed = Object.keys(d).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(editing[k] ?? (Array.isArray(d[k]) ? [] : "")));
    rec = { ...editing, ...d, updatedAt: new Date().toISOString() };
    rec.files = await saveFiles(rec);
    list[i] = rec;
    Store.log(`[EDIT] ${rec.id} ${fullName(rec)} - changed: ${changed.join(", ") || "none"}`);
  } else {
    if (list.some((r) => r.email.toLowerCase() === d.email.toLowerCase())) {
      alert(t("err.dup", "อีเมลนี้ลงทะเบียนแล้ว กรุณาใช้ลิงก์แก้ไขข้อมูลในอีเมลยืนยัน"));
      btn.disabled = false; go(1); return;
    }
    rec = { ...d, id: uid("WTC27"), token: token(), createdAt: new Date().toISOString(), checkedIn: false, invites: [] };
    rec.files = await saveFiles(rec);
    list.push(rec);
    Store.log(`[NEW] ${rec.id} ${fullName(rec)} (${rec.country})${rec.type === "speaker" ? " [วิทยากร]" : ""}`);
  }
  Store.saveRegs(list);
  syncVip(rec);
  localStorage.removeItem(DRAFT_KEY);
  btn.disabled = false;
  showDone(rec, !!editing);
}

/* VIP ที่ลงทะเบียนเอง: ส่งเข้ารายการคณะผู้แทนในหน้า Admin (wtc27_vips) สถานะ "รอยืนยัน"
   เจ้าหน้าที่เติมรถรับ-ส่ง ห้องพัก และผู้ช่วยส่วนตัวต่อได้ ข้อมูลที่เจ้าหน้าที่กรอกไว้จะไม่ถูกทับ */
function syncVip(rec) {
  const vips = Store.get("wtc27_vips", []);
  const i = vips.findIndex((v) => v.reg === rec.id);
  if (rec.type !== "vip") {
    const keep = vips.filter((v) => v.reg !== rec.id && !(v.regComp || "").startsWith(rec.id + "#"));
    if (keep.length !== vips.length) { Store.set("wtc27_vips", keep); Store.log(`[VIP] ${rec.id} เปลี่ยนประเภท - นำออกจากรายการคณะผู้แทน`); }
    return;
  }
  const own = {
    reg: rec.id, title: (TITLES.find((x) => x.id === rec.title) || {}).en || "", first: rec.first, middle: rec.middle, last: rec.last,
    nationality: rec.nationality, passport: rec.passport, position: rec.position, org: rec.org, phone: rec.phone, email: rec.email,
    diet: rec.diet, medical: [rec.medical, rec.dietNote].filter(Boolean).join(" · "),
    delegation: rec.delegation, country: rec.country, role: rec.vipRole,
    arrFlight: rec.arrFlight, arrAt: rec.arrAt, arrAirport: rec.arrAirport ? AIRPORTS.find((a) => a.id === rec.arrAirport).th : "",
    depFlight: rec.depFlight, depAt: rec.depAt, pickup: rec.pickup, acts: rec.acts,
    hotelPref: rec.hotel === "other" ? rec.hotelOther : rec.hotel ? labelOf(HOTELS, rec.hotel) : "",
  };
  const now = new Date().toISOString();
  if (i >= 0) vips[i] = { ...vips[i], ...own, updatedAt: now };
  else vips.push({ id: uid("VIP27"), status: "pending", notes: own.hotelPref ? `ที่พักที่แจ้ง: ${own.hotelPref}` : "", createdAt: now, ...own });
  // ผู้ติดตามในคณะ: 1 รายการต่อคน (regComp = "รหัส#ลำดับ") เก็บข้อมูลที่เจ้าหน้าที่เติมไว้เดิม
  const comps = (rec.vipCompanions || []).filter((c) => c.name);
  comps.forEach((c, n) => {
    const key = `${rec.id}#${n + 1}`;
    const [first, ...rest] = c.name.split(/\s+/);
    const data = { regComp: key, title: "", first, middle: "", last: rest.join(" "), passport: c.passport, position: c.rel, org: rec.org,
      delegation: rec.delegation, country: rec.country, role: c.role, nationality: rec.nationality,
      arrFlight: rec.arrFlight, arrAt: rec.arrAt, arrAirport: own.arrAirport, depFlight: rec.depFlight, depAt: rec.depAt, pickup: rec.pickup, acts: rec.acts };
    const j = vips.findIndex((v) => v.regComp === key);
    if (j >= 0) vips[j] = { ...vips[j], ...data, updatedAt: now };
    else vips.push({ id: uid("VIP27"), status: "pending", phone: "", email: "", diet: "none", medical: "", notes: `ผู้ติดตามของ ${fullName(rec)} (${rec.id})`, createdAt: now, ...data });
  });
  for (let n = vips.length - 1; n >= 0; n--) {
    const m = (vips[n].regComp || "").match(/^(.+)#(\d+)$/);
    if (m && m[1] === rec.id && +m[2] > comps.length) vips.splice(n, 1);
  }
  Store.set("wtc27_vips", vips);
  Store.log(`[VIP] ${i >= 0 ? "แก้ไขข้อมูล" : "ลงทะเบียนเอง"} ${rec.id} ${fullName(rec)} (${rec.delegation})${comps.length ? ` พร้อมผู้ติดตาม ${comps.length} คน` : ""}`);
}

// สิทธิ์เข้าร่วมทั้งหมด = กิจกรรมที่ลงทะเบียน + สิทธิ์พิเศษที่เจ้าหน้าที่มอบ (งานเลี้ยงต้อนรับ / กาล่า)
const rights = (r) => [...new Set([...(r.invites || []), ...r.acts])].sort((a, b) => ACTIVITIES.findIndex((x) => x.id === a) - ACTIVITIES.findIndex((x) => x.id === b));
const actLabel = (r, id) => labelOf(ACTIVITIES, id) + (id === "breakout" && r.room ? ` (${T("ห้อง", "Room", "会场")} ${r.room})` : "");

function showDone(rec, wasEdit) {
  $("form-shell").style.display = "none";
  const done = $("done");
  done.style.display = "block";
  done.dataset.id = rec.id;
  const editUrl = `register.html?edit=${rec.id}&token=${rec.token}`;
  $("done-msg").innerHTML = wasEdit
    ? t("done.edit", "บันทึกการแก้ไขเรียบร้อยแล้ว ระบบได้แจ้งเจ้าหน้าที่และส่งอีเมลยืนยันฉบับปรับปรุงให้ท่าน")
    : t("done.new", "ลงทะเบียนสำเร็จ! ระบบได้ส่งอีเมลยืนยันพร้อม E-Ticket ไปยังอีเมลของท่านแล้ว");
  $("tk-name").innerHTML = `${esc(labelOf(TITLES, rec.title))} ${esc(fullName(rec))}${rec.type === "vip" ? ` <span class="tk-vip">VIP</span>` : ""}`;
  $("tk-meta").innerHTML = [
    [t("f.org", "บริษัท / หน่วยงาน"), rec.org],
    [t("f.country", "ประเทศ"), rec.country],
    [t("rv.type", "ประเภทผู้เข้าร่วม"), labelOf(PARTICIPANT_TYPES, rec.type)],
  ].map(([k, v]) => `<div><span>${esc(k)}</span>${esc(v)}</div>`).join("")
    + `<div class="tk-rights"><span>${esc(T("สิทธิ์เข้าร่วม", "Access rights", "参会权限"))}</span>${rights(rec).map((a) => {
      const act = ACTIVITIES.find((x) => x.id === a);
      return `<em>${esc(dayDate(act.day))} · ${esc(actLabel(rec, a).replace(/\s*\((Welcome Reception|Gala Dinner|Field Trip)\)/, ""))}</em>`;
    }).join("")}</div>`;
  $("tk-id").textContent = rec.id;
  drawQR($("tk-qr"), `WTC2027|${rec.id}|${rec.token}`);
  $("edit-link").href = editUrl;
  $("bn-link").href = `networking.html?reg=${rec.id}#join`;
  $("bn-link").style.display = isBiz(rec.type) ? "" : "none";
  $("mail-to").textContent = rec.email;
  $("mail-body").innerHTML = `
    <p>${esc(t("mail.dear", "เรียน"))} ${esc(labelOf(TITLES, rec.title))} ${esc(fullName(rec))},</p>
    <p>${esc(t("mail.p1", "ขอบคุณที่ลงทะเบียนเข้าร่วมงาน World Tapioca Conference 2027 รายละเอียดของท่าน:"))}</p>
    <p><b>1) ${esc(t("mail.info", "ข้อมูลการลงทะเบียน"))}:</b> ${esc(rec.id)} · ${esc(rec.org)}</p>
    <p><b>2) ${esc(T("สิทธิ์เข้าร่วม", "Access rights", "参会权限"))}:</b> ${esc(rights(rec).map((a) => actLabel(rec, a)).join(", "))}</p>
    <p><b>3) E-Ticket / QR Code:</b> ${esc(t("mail.qr", "แสดง QR Code ที่จุดลงทะเบียนหน้างาน หากลืมบัตร แจ้งชื่อที่จุดลงทะเบียนเพื่อพิมพ์บัตรใหม่ได้ทันที"))}</p>
    ${rec.type === "vip" ? `<p><b>VIP:</b> ${esc(T("เจ้าหน้าที่จะติดต่อยืนยันสิทธิ์ และแจ้งรายละเอียดผู้ช่วยส่วนตัว (Liaison Officer) รถรับ-ส่ง และที่พัก ภายใน 3 วันทำการ", "Our staff will confirm your status and send details of your liaison officer, transfers and accommodation within 3 working days.", "工作人员将在 3 个工作日内与您确认，并告知联络官、接送及住宿安排。"))}</p>` : ""}
    <p><b>4) ${esc(t("mail.edit", "ลิงก์แก้ไขข้อมูลเฉพาะของท่าน"))}:</b> <a href="${editUrl}">${esc(location.origin + location.pathname.replace(/[^/]*$/, "") + editUrl)}</a></p>
    <p style="color:var(--muted)">World Tapioca Conference 2027 Secretariat</p>`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- โหมดแก้ไขจากลิงก์ ---------- */
function loadEdit() {
  const p = new URLSearchParams(location.search);
  const id = p.get("edit");
  if (!id) return false;
  const rec = Store.regs().find((r) => r.id === id && r.token === p.get("token"));
  const banner = $("edit-banner");
  banner.style.display = "block";
  if (!rec) {
    banner.className = "alert alert-warn";
    banner.innerHTML = t("err.link", "ไม่พบข้อมูล หรือลิงก์แก้ไขไม่ถูกต้อง");
    return true;
  }
  editing = rec;
  buildOptions();
  fill(rec);
  maxStep = STEPS; // แก้ไข: กดเมนูไปขั้นไหนก็ได้
  fileCurText();
  return true;
}

/* ---------- เริ่มต้น ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initPage({ solid: true });
  document.querySelector(".page-hero").classList.add("no-print");
  buildOptions();
  if (!loadEdit()) loadDraft();
  go(1, false);
  form.addEventListener("change", (e) => {
    if (e.target.name === "type" && step === 1 && maxStep === 1) setTimeout(() => go(2), 250);
    if (e.target.type === "file") onFile(e);
    toggleConditional();
    const f = e.target.closest(".field.invalid, [data-err].invalid");
    if (f && e.target.type !== "file") f.classList.remove("invalid");
    const g = e.target.closest(".group");
    if (g) g.querySelectorAll("[data-err].invalid").forEach((x) => x.classList.remove("invalid"));
    saveDraft();
  });
  form.addEventListener("input", (e) => {
    const f = e.target.closest(".field.invalid");
    if (f && e.target.value.trim()) f.classList.remove("invalid");
    saveDraft();
  });
  // Enter ในช่องกรอก = ถัดไป (ยกเว้นช่องข้อความหลายบรรทัด)
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox" && step < STEPS) {
      e.preventDefault();
      if (validate(step)) go(step + 1);
    }
  });
  $("btn-next").addEventListener("click", () => { if (validate(step)) go(step + 1); });
  $("btn-prev").addEventListener("click", () => go(Math.max(1, step - 1)));
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b && !b.disabled) goTo(+b.dataset.go);
  });
  $("draft-clear").addEventListener("click", () => {
    localStorage.removeItem(DRAFT_KEY);
    location.reload();
  });
  form.addEventListener("submit", submit);
  $("vc-add").addEventListener("click", () => {
    const list = collectVc();
    if (list.length >= VC_MAX) return;
    renderVc([...list, { role: "official" }]);
    const ins = form.querySelectorAll('input[name="vc_name"]');
    ins[ins.length - 1].focus();
    saveDraft();
  });
  $("vc-list").addEventListener("click", (e) => {
    const b = e.target.closest(".vc-del");
    if (!b) return;
    const rows = [...$("vc-list").children];
    const list = collectVc().filter((_, i) => i !== rows.indexOf(b.closest(".vc-row")));
    renderVc(list);
    saveDraft();
  });

  const modal = $("privacy-modal");
  $("open-privacy").addEventListener("click", () => modal.classList.add("on"));
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.classList.remove("on"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("on"); });

  onLang(() => {
    buildOptions();
    go(step, false);
    fileCurText();
    const done = $("done");
    if (done.style.display === "block") {
      const rec = Store.regs().find((r) => r.id === done.dataset.id);
      if (rec) showDone(rec, !!editing);
    }
  });
});
