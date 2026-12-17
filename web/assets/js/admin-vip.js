/* =========================================================
   WTC 2027 - ลงทะเบียนคณะผู้แทนต่างประเทศ (VIP) โดยเจ้าหน้าที่ (Admin)
   แยกจากการลงทะเบียนหน้าเว็บ (ผู้สนใจทั่วไป) เก็บใน localStorage คีย์ wtc27_vips
   หมายเหตุ: เป็นการสาธิตฝั่งเบราว์เซอร์ ข้อมูลส่วนบุคคล (เลขหนังสือเดินทาง ฯลฯ)
   ในระบบจริงต้องเก็บที่เซิร์ฟเวอร์ เข้ารหัส และจำกัดสิทธิ์การเข้าถึง (PDPA)
   ========================================================= */
const VIP_KEY = "wtc27_vips";
const Vips = {
  all() { return Store.get(VIP_KEY, []); },
  save(list) { Store.set(VIP_KEY, list); },
};

const VIP_TITLES = ["H.E.", "Mr.", "Mrs.", "Ms.", "Dr.", "Prof.", "Hon."];
const VIP_ROLES = DELEGATION_ROLES;
const VIP_DIETS = [
  { id: "none", th: "ไม่มีข้อจำกัด" }, { id: "halal", th: "ฮาลาล" }, { id: "veg", th: "มังสวิรัติ" },
  { id: "vegan", th: "วีแกน" }, { id: "nopork", th: "ไม่ทานหมู" }, { id: "nobeef", th: "ไม่ทานเนื้อวัว" }, { id: "other", th: "อื่น ๆ (ระบุในหมายเหตุ)" },
];
const VIP_ROOMS = ["Presidential Suite", "Executive Suite", "Junior Suite", "Deluxe King", "Deluxe Twin", "Superior"];
const VIP_STATUS = [
  { id: "pending", th: "รอยืนยัน", cls: "" },
  { id: "confirmed", th: "ยืนยันแล้ว", cls: "g" },
  { id: "arrived", th: "เดินทางถึงแล้ว", cls: "ok" },
];

/* โครงสร้างแบบฟอร์ม: [หัวข้อ, [[ชื่อฟิลด์, ป้ายกำกับ, ชนิด, ตัวเลือก/บังคับ]]] */
const VIP_FORM = [
  ["ข้อมูลส่วนตัว", [
    ["title", "คำนำหน้า", "select", VIP_TITLES], ["first", "ชื่อ (ตามหนังสือเดินทาง)", "text", "req"], ["middle", "ชื่อกลาง", "text"], ["last", "นามสกุล", "text", "req"],
    ["gender", "เพศ", "select", ["", "ชาย", "หญิง", "ไม่ระบุ"]], ["dob", "วันเกิด", "date"], ["nationality", "สัญชาติ", "text"], ["passport", "เลขหนังสือเดินทาง", "text"],
    ["position", "ตำแหน่ง", "text", "req"], ["org", "หน่วยงาน / กระทรวง", "text", "req"], ["phone", "โทรศัพท์ (รวมรหัสประเทศ)", "tel"], ["email", "อีเมล", "email"],
    ["diet", "อาหาร", "select", VIP_DIETS], ["lang", "ภาษาที่ใช้สื่อสาร", "text"], ["medical", "ข้อมูลสุขภาพ / แพ้ยา / แพ้อาหาร", "text", null, "span2"],
  ]],
  ["คณะผู้แทน", [
    ["delegation", "ชื่อคณะผู้แทน", "text", "req"], ["country", "ประเทศ", "select", COUNTRIES.filter((c) => c !== "Thailand")], ["role", "บทบาทในคณะ", "select", VIP_ROLES], ["status", "สถานะ", "select", VIP_STATUS],
  ]],
  ["การเดินทาง (เที่ยวบิน)", [
    ["arrFlight", "เที่ยวบินขาเข้า", "text"], ["arrAt", "วัน-เวลาถึง", "datetime-local"], ["arrAirport", "ท่าอากาศยาน", "select", ["", "BKK - สุวรรณภูมิ", "DMK - ดอนเมือง", "อื่น ๆ"]],
    ["depFlight", "เที่ยวบินขาออก", "text"], ["depAt", "วัน-เวลาออกเดินทาง", "datetime-local"],
  ]],
  ["รถรับ-ส่ง", [
    ["carPlate", "ทะเบียนรถ", "text"], ["carType", "ประเภท / รุ่นรถ", "text"], ["driver", "ชื่อพนักงานขับรถ", "text"], ["driverPhone", "โทรศัพท์พนักงานขับรถ", "tel"],
  ]],
  ["ที่พัก", [
    ["hotel", "โรงแรม", "text"], ["roomType", "ประเภทห้อง", "select", ["", ...VIP_ROOMS]], ["roomNo", "หมายเลขห้อง", "text"], ["confNo", "เลขยืนยันการจอง", "text"],
    ["checkIn", "เช็กอิน", "date"], ["checkOut", "เช็กเอาต์", "date"],
  ]],
  ["ผู้ช่วยส่วนตัว (Liaison Officer)", [
    ["asstName", "ชื่อ-นามสกุล", "text"], ["asstPhone", "โทรศัพท์", "tel"], ["asstEmail", "อีเมล", "email"], ["asstLang", "ภาษา", "text"],
  ]],
];

const optLabel = (o) => (typeof o === "string" ? o : o.th);
const optVal = (o) => (typeof o === "string" ? o : o.id);
const vipName = (v) => [v.title, v.first, v.middle, v.last].filter(Boolean).join(" ");
const vipStatus = (id) => VIP_STATUS.find((s) => s.id === id) || VIP_STATUS[0];
const dt = (s) => (s ? s.replace("T", " ") : "");

function buildVipForm() {
  // ส่วนผู้ติดตาม: วางต่อจากหัวข้อ "คณะผู้แทน" ใช้ได้ทั้งตอนเพิ่ม VIP ใหม่และตอนแก้ไข
  const comps = `<div id="vip-comp-sec"><h4 class="vip-sec">ผู้ติดตาม (เจ้าหน้าที่ติดตาม / คู่สมรส)</h4>
    <p class="hint" style="margin:0 0 8px">เพิ่มผู้ติดตามพร้อมกับ VIP ได้เลย ระบบบันทึกผู้ติดตามแต่ละคนเป็นอีกรายการในตาราง (คณะ ประเทศ เที่ยวบิน และกิจกรรม ใช้ตามรายการหลัก) แล้วแก้ไขรถ ห้องพัก และผู้ช่วยรายคนได้ภายหลัง</p>
    <div id="vf-comps" class="vc-list free"></div>
    <button type="button" class="btn btn-ghost btn-sm" id="vf-comp-add">${lc("user-plus")} เพิ่มผู้ติดตาม</button></div>
    <p class="alert alert-info" id="vip-comp-of" style="display:none;margin-top:16px"></p>`;
  const body = VIP_FORM.map(([head, fields], n) => `
    <h4 class="vip-sec">${esc(head)}</h4>
    <div class="vip-grid">${fields.map(([name, label, type, opt, cls]) => {
      const req = opt === "req";
      const input = type === "select"
        ? `<select id="vf-${name}" name="${name}">${opt.map((o) => `<option value="${esc(optVal(o))}">${esc(optLabel(o) || "-")}</option>`).join("")}</select>`
        : `<input id="vf-${name}" name="${name}" type="${type}" ${req ? "required" : ""}>`;
      return `<div class="field ${cls || ""}"><label for="vf-${name}" class="${req ? "req" : ""}">${esc(label)}</label>${input}</div>`;
    }).join("")}</div>${n === 1 ? comps : ""}`).join("");
  const acts = `<h4 class="vip-sec">กิจกรรมที่เข้าร่วม</h4>
    <div class="chips">${ACTIVITIES.map((a) => `<label class="chip"><input type="checkbox" name="acts" value="${a.id}"><span>${esc(a.th)}</span></label>`).join("")}</div>
    <div class="field" style="margin-top:14px"><label for="vf-notes">หมายเหตุ</label><textarea id="vf-notes" name="notes" style="min-height:70px"></textarea></div>`;
  const photo = `<h4 class="vip-sec">รูปโปรไฟล์</h4>
    <div class="field"><div class="photo-pick">
      <img id="vf-photo-prev" alt="" hidden><span class="photo-ph" id="vf-photo-ph">${lc("user")}</span>
      <div><label for="vf-photo" class="btn btn-ghost btn-sm">${lc("image-up")} เลือกรูป</label>
        <input id="vf-photo" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp">
        <button type="button" class="link-btn" id="vf-photo-del" hidden>ลบรูป</button>
        <span class="hint">JPG / PNG ไม่เกิน 5 MB · ใช้ทำบัตรและป้ายต้อนรับ</span></div>
    </div><span class="err">กรุณาเลือกไฟล์รูปภาพ JPG / PNG ไม่เกิน 5 MB</span></div>`;
  document.getElementById("vip-fields").innerHTML = photo + body + acts;
}

/* ---------- ผู้ติดตามของ VIP (บันทึกเป็นรายการแยก ผูกกับรายการหลัก) ---------- */
const COMP_ROLES = VIP_ROLES.filter((r) => r.id === "official" || r.id === "spouse");
const isComp = (v) => !!(v.companionOf || v.regComp);
function compsOf(v, list = Vips.all()) {
  if (!v) return [];
  return list.filter((x) => x.id !== v.id && (x.companionOf === v.id || (v.reg && (x.regComp || "").startsWith(v.reg + "#"))));
}
function principalOf(c, list = Vips.all()) {
  if (c.companionOf) return list.find((x) => x.id === c.companionOf);
  if (c.regComp) return list.find((x) => x.reg === c.regComp.split("#")[0]);
  return null;
}
function compRow(c = {}) {
  return `<div class="vc-row"><input type="hidden" name="vfc_id" value="${esc(c.id || "")}">
    <div class="field"><label>ชื่อ - นามสกุล</label><input name="vfc_name" value="${esc([c.title, c.first, c.middle, c.last].filter(Boolean).join(" "))}"></div>
    <div class="field"><label>ประเภท</label><select name="vfc_role">${COMP_ROLES.map((r) => `<option value="${r.id}" ${c.role === r.id ? "selected" : ""}>${esc(r.th)}</option>`).join("")}</select></div>
    <div class="field"><label>ตำแหน่ง / ความสัมพันธ์</label><input name="vfc_pos" value="${esc(c.position || "")}"></div>
    <div class="field"><label>เลขหนังสือเดินทาง</label><input name="vfc_passport" value="${esc(c.passport || "")}" autocomplete="off"></div>
    <button type="button" class="vc-del" aria-label="ลบผู้ติดตาม" title="ลบผู้ติดตาม">&times;</button></div>`;
}
function readComps(form) {
  const g = (k) => [...form.querySelectorAll(`[name="${k}"]`)].map((i) => i.value.trim());
  const ids = g("vfc_id"), names = g("vfc_name"), roles = g("vfc_role"), pos = g("vfc_pos"), pp = g("vfc_passport");
  return names.map((name, i) => ({ id: ids[i], name, role: roles[i], position: pos[i], passport: pp[i] })).filter((c) => c.name);
}

function openVip(id) {
  const form = document.getElementById("vip-form");
  form.reset();
  const v = id ? Vips.all().find((x) => x.id === id) : null;
  form.dataset.id = v ? v.id : "";
  document.getElementById("vip-modal-title").textContent = v ? `แก้ไขข้อมูล ${v.id}` : "เพิ่มคณะผู้แทน (VIP)";
  const comp = v && isComp(v);
  const p = comp ? principalOf(v) : null;
  document.getElementById("vip-comp-sec").style.display = comp ? "none" : "";
  const of = document.getElementById("vip-comp-of");
  of.style.display = comp ? "" : "none";
  of.textContent = comp ? `รายการนี้เป็นผู้ติดตามของ ${p ? `${vipName(p)} (${p.id})` : "รายการหลักที่ถูกลบไปแล้ว"} · เพิ่ม / ลบผู้ติดตามได้ที่รายการหลัก` : "";
  document.getElementById("vf-comps").innerHTML = comp ? "" : compsOf(v).map(compRow).join("");
  form.dataset.photo = (v && v.photo) || "";
  vipPhotoPreview();
  if (v) {
    VIP_FORM.forEach(([, fields]) => fields.forEach(([name]) => { form.elements[name].value = v[name] ?? ""; }));
    form.elements.notes.value = v.notes || "";
    form.querySelectorAll('[name="acts"]').forEach((c) => (c.checked = (v.acts || []).includes(c.value)));
  } else {
    form.querySelectorAll('[name="acts"]').forEach((c) => (c.checked = true));
  }
  document.getElementById("vip-modal").classList.add("on");
  form.elements.first.focus();
}
/* ---------- รูปโปรไฟล์ VIP: เก็บใน FileStore ทันทีที่เลือก แล้วผูก id ไว้ที่ form.dataset.photo ---------- */
let vipPhotoUrl = "";
async function vipPhotoPreview() {
  const id = document.getElementById("vip-form").dataset.photo;
  if (vipPhotoUrl) URL.revokeObjectURL(vipPhotoUrl);
  vipPhotoUrl = id ? await FileStore.url(id).catch(() => "") : "";
  const img = document.getElementById("vf-photo-prev");
  img.src = vipPhotoUrl; img.hidden = !vipPhotoUrl;
  document.getElementById("vf-photo-ph").hidden = !!vipPhotoUrl;
  document.getElementById("vf-photo-del").hidden = !id;
}
async function onVipPhoto(e) {
  const inp = e.target, f = inp.files[0], form = document.getElementById("vip-form");
  if (!f) return;
  const bad = !/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 5 * 1048576;
  inp.closest(".field").classList.toggle("invalid", bad);
  inp.value = "";
  if (bad) return;
  const who = [form.elements.first.value, form.elements.last.value].join(" ").trim() || "VIP ใหม่";
  try {
    form.dataset.photo = await FileStore.put(f, { source: "staff", owner: `VIP · ${who}`, note: "รูปโปรไฟล์ VIP (เจ้าหน้าที่อัปโหลด)" });
  } catch { alert("บันทึกรูปไม่สำเร็จ: เบราว์เซอร์ไม่รองรับการเก็บไฟล์"); }
  vipPhotoPreview();
}
function closeVip() { document.getElementById("vip-modal").classList.remove("on"); }

function saveVip(e) {
  e.preventDefault();
  const form = e.target;
  if (!form.reportValidity()) return;
  const rec = {};
  VIP_FORM.forEach(([, fields]) => fields.forEach(([name]) => { rec[name] = form.elements[name].value.trim(); }));
  rec.notes = form.elements.notes.value.trim();
  rec.photo = form.dataset.photo || "";
  rec.acts = [...form.querySelectorAll('[name="acts"]:checked')].map((c) => c.value);
  let list = Vips.all();
  const now = new Date().toISOString();
  const i = list.findIndex((x) => x.id === form.dataset.id);
  let main;
  if (i >= 0) {
    list[i] = { ...list[i], ...rec, updatedAt: now };
    main = list[i];
    Store.log(`[VIP] แก้ไขข้อมูล ${list[i].id} ${vipName(list[i])} (${rec.delegation})`);
  } else {
    main = { id: uid("VIP27"), ...rec, createdAt: now };
    list.push(main);
    Store.log(`[VIP] เพิ่มคณะผู้แทน ${main.id} ${vipName(main)} (${rec.delegation})`);
  }
  // ผู้ติดตาม: เพิ่ม / แก้ไข / ลบ ตามแถวในแบบฟอร์ม (เฉพาะรายการหลัก)
  if (!isComp(main)) {
    const rows = readComps(form);
    const before = compsOf(main, list);
    const shared = { delegation: main.delegation, country: main.country, org: main.org, nationality: main.nationality,
      arrFlight: main.arrFlight, arrAt: main.arrAt, arrAirport: main.arrAirport, depFlight: main.depFlight, depAt: main.depAt, acts: main.acts };
    rows.forEach((c) => {
      const [first, ...rest] = c.name.split(/\s+/);
      const data = { first, middle: "", last: rest.join(" "), title: "", role: c.role, position: c.position, passport: c.passport, ...shared };
      const j = c.id ? list.findIndex((x) => x.id === c.id) : -1;
      if (j >= 0) list[j] = { ...list[j], ...data, updatedAt: now };
      else {
        const nc = { id: uid("VIP27"), status: main.status || "pending", companionOf: main.id, gender: "", dob: "", phone: "", email: "", diet: "none", lang: "", medical: "",
          carPlate: "", carType: "", driver: "", driverPhone: "", hotel: "", roomType: "", roomNo: "", confNo: "", checkIn: "", checkOut: "",
          asstName: "", asstPhone: "", asstEmail: "", asstLang: "", notes: `ผู้ติดตามของ ${vipName(main)} (${main.id})`, createdAt: now, ...data };
        list.push(nc);
        Store.log(`[VIP] เพิ่มผู้ติดตาม ${nc.id} ${c.name} ของ ${main.id}`);
      }
    });
    const keep = new Set(rows.map((c) => c.id).filter(Boolean));
    const gone = before.filter((c) => !keep.has(c.id));
    if (gone.length) {
      list = list.filter((x) => !gone.some((g) => g.id === x.id));
      gone.forEach((g) => Store.log(`[VIP] ลบผู้ติดตาม ${g.id} ${vipName(g)} ของ ${main.id}`));
    }
  }
  Vips.save(list);
  closeVip();
  renderVip();
}

function deleteVip(id) {
  const list = Vips.all();
  const v = list.find((x) => x.id === id);
  if (!v) return;
  const cs = isComp(v) ? [] : compsOf(v, list);
  if (!confirm(`ลบข้อมูล ${vipName(v)} (${v.id})${cs.length ? ` พร้อมผู้ติดตาม ${cs.length} คน` : ""}?`)) return;
  const drop = new Set([v.id, ...cs.map((c) => c.id)]);
  Vips.save(list.filter((x) => !drop.has(x.id)));
  Store.log(`[VIP] ลบข้อมูล ${v.id} ${vipName(v)}${cs.length ? ` และผู้ติดตาม ${cs.length} คน` : ""}`);
  renderVip();
}

function filteredVips() {
  const all = Vips.all();
  const q = document.getElementById("vip-q").value.trim().toLowerCase();
  const c = document.getElementById("vip-country").value;
  const s = document.getElementById("vip-status").value;
  return all.filter((v) => (!c || v.country === c) && (!s || v.status === s) &&
    (!q || [v.id, vipName(v), v.delegation, v.org, v.position, v.passport, v.carPlate, v.driver, v.hotel, v.roomNo, v.asstName, v.arrFlight].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => {
      // ผู้ติดตามเรียงต่อจากรายการหลักของตน
      const pa = (isComp(a) && principalOf(a, all)) || a, pb = (isComp(b) && principalOf(b, all)) || b;
      return (pa.delegation || "").localeCompare(pb.delegation || "") || ((pa.role === "head" ? 0 : 1) - (pb.role === "head" ? 0 : 1))
        || pa.id.localeCompare(pb.id) || (isComp(a) - isComp(b));
    });
}

function renderVip() {
  const all = Vips.all();
  const dels = new Set(all.map((v) => v.delegation)).size;
  const car = all.filter((v) => v.carPlate).length;
  const room = all.filter((v) => v.hotel && v.roomNo).length;
  const asst = all.filter((v) => v.asstName).length;
  document.getElementById("vip-kpis").innerHTML = `
    <div class="kpi"><span>VIP ทั้งหมด</span><b>${all.length}</b><small>${dels} คณะ · ${new Set(all.map((v) => v.country)).size} ประเทศ</small></div>
    <div class="kpi"><span>จัดรถรับ-ส่งแล้ว</span><b>${car} / ${all.length}</b><small>มีทะเบียนรถ</small></div>
    <div class="kpi"><span>จัดห้องพักแล้ว</span><b>${room} / ${all.length}</b><small>ระบุโรงแรมและเลขห้อง</small></div>
    <div class="kpi"><span>มีผู้ช่วยส่วนตัว</span><b>${asst} / ${all.length}</b><small>Liaison Officer</small></div>`;

  const sel = document.getElementById("vip-country");
  const cur = sel.value;
  sel.innerHTML = `<option value="">ทุกประเทศ</option>` + [...new Set(all.map((v) => v.country))].sort().map((c) => `<option ${c === cur ? "selected" : ""}>${esc(c)}</option>`).join("");

  const list = filteredVips();
  const miss = `<span class="badge warn">ยังไม่ระบุ</span>`;
  document.getElementById("vip-count").textContent = `${list.length} รายการ`;
  document.getElementById("vip-body").innerHTML = list.map((v) => {
    const st = vipStatus(v.status);
    return `<tr>
    <td><b>${esc(v.id)}</b><br><span class="badge ${st.cls}">${esc(st.th)}</span>${v.reg ? `<br><span class="badge self" title="ลงทะเบียนเองผ่านหน้าเว็บ">ลงทะเบียนเอง · ${esc(v.reg)}</span>` : v.regComp ? `<br><span class="badge self" title="ผู้ติดตามที่ระบุตอนลงทะเบียน">ลงทะเบียนเอง · ${esc(v.regComp.split("#")[0])}</span>` : ""}</td>
    <td>${v.photo ? `<img class="vip-ava" data-file="${esc(v.photo)}" alt="">` : ""}<b>${esc(vipName(v))}</b>${isComp(v) ? (() => { const p = principalOf(v, all); return `<br><span class="badge g">ผู้ติดตามของ ${esc(p ? vipName(p) : "-")}</span>`; })() : compsOf(v, all).length ? `<br><span class="badge">ผู้ติดตาม ${compsOf(v, all).length} คน</span>` : ""}<br><small class="hint">${esc(v.position)} · ${esc(v.org)}</small>${v.passport ? `<br><small class="hint">Passport ${esc(v.passport)}</small>` : ""}</td>
    <td>${esc(v.delegation)}<br><small class="hint">${esc(v.country)} · ${esc(optLabel(VIP_ROLES.find((r) => r.id === v.role) || ""))}</small></td>
    <td>${v.arrFlight ? `${esc(v.arrFlight)}<br><small class="hint">${esc(dt(v.arrAt))} ${esc((v.arrAirport || "").split(" ")[0])}</small>` : "-"}${v.pickup === "yes" ? `<br><small class="hint">ต้องการรถรับ</small>` : ""}</td>
    <td>${v.carPlate ? `<b class="plate">${esc(v.carPlate)}</b><br><small class="hint">${esc(v.driver)} ${esc(v.driverPhone)}</small>` : miss}</td>
    <td>${v.hotel ? `${esc(v.hotel)}<br><small class="hint">${esc(v.roomType)}${v.roomNo ? ` · ห้อง ${esc(v.roomNo)}` : ""}</small>` : miss}</td>
    <td>${v.asstName ? `${esc(v.asstName)}<br><small class="hint">${esc(v.asstPhone)}</small>` : miss}</td>
    <td class="no-print" style="white-space:nowrap"><button class="btn btn-sm btn-ghost" data-vedit="${v.id}">แก้ไข</button> <button class="btn btn-sm btn-ghost" data-vdel="${v.id}" aria-label="ลบ">ลบ</button></td>
  </tr>`;
  }).join("") || `<tr><td colspan="8" class="hint" style="text-align:center;padding:30px">ยังไม่มีข้อมูลคณะผู้แทน กด "+ เพิ่ม VIP" เพื่อเริ่มบันทึก</td></tr>`;
  hydrateFiles(document.getElementById("vip-body"));
  document.querySelectorAll("[data-vedit]").forEach((b) => b.addEventListener("click", () => openVip(b.dataset.vedit)));
  document.querySelectorAll("[data-vdel]").forEach((b) => b.addEventListener("click", () => deleteVip(b.dataset.vdel)));
}

/* หัวตารางและแถวสำหรับส่งออก Excel */
function vipExport() {
  const head = ["รหัส", "สถานะ", "คณะผู้แทน", "ประเทศ", "บทบาท", "คำนำหน้า", "ชื่อ", "ชื่อกลาง", "นามสกุล", "เพศ", "วันเกิด", "สัญชาติ", "หนังสือเดินทาง",
    "ตำแหน่ง", "หน่วยงาน", "โทรศัพท์", "อีเมล", "อาหาร", "ภาษา", "สุขภาพ/แพ้",
    "เที่ยวบินขาเข้า", "เวลาถึง", "ท่าอากาศยาน", "เที่ยวบินขาออก", "เวลาออก",
    "ทะเบียนรถ", "ประเภทรถ", "พนักงานขับรถ", "โทร.คนขับ",
    "โรงแรม", "ประเภทห้อง", "เลขห้อง", "เลขยืนยันการจอง", "เช็กอิน", "เช็กเอาต์",
    "ผู้ช่วยส่วนตัว", "โทร.ผู้ช่วย", "อีเมลผู้ช่วย", "ภาษาผู้ช่วย", "กิจกรรม", "หมายเหตุ", "รหัสลงทะเบียน (ลงทะเบียนเอง)", "ผู้ติดตามของ", "รถรับจากสนามบิน", "สร้างเมื่อ", "แก้ไขล่าสุด"];
  const rows = filteredVips().map((v) => [v.id, vipStatus(v.status).th, v.delegation, v.country, optLabel(VIP_ROLES.find((r) => r.id === v.role) || ""),
    v.title, v.first, v.middle, v.last, v.gender, v.dob, v.nationality, v.passport, v.position, v.org, v.phone, v.email,
    optLabel(VIP_DIETS.find((d) => d.id === v.diet) || ""), v.lang, v.medical,
    v.arrFlight, dt(v.arrAt), v.arrAirport, v.depFlight, dt(v.depAt),
    v.carPlate, v.carType, v.driver, v.driverPhone,
    v.hotel, v.roomType, v.roomNo, v.confNo, v.checkIn, v.checkOut,
    v.asstName, v.asstPhone, v.asstEmail, v.asstLang, LS(ACTIVITIES, v.acts), v.notes, v.reg || v.regComp || "", isComp(v) ? (() => { const p = principalOf(v); return p ? `${vipName(p)} (${p.id})` : ""; })() : "", v.pickup === "yes" ? "ต้องการ" : v.pickup === "no" ? "ไม่ต้องการ" : "", v.createdAt, v.updatedAt || ""]);
  return { name: "WTC2027_VIP_Delegations", head, rows };
}

/* ข้อมูลตัวอย่างคณะผู้แทน */
function seedVips() {
  const D = [
    ["China", "Ministry of Commerce Delegation", "Chinese", ["Wang Jian", "Liu Mei", "Zhao Lei"]],
    ["Japan", "Japan Starch Industry Mission", "Japanese", ["Tanaka Hiroshi", "Sato Yuki"]],
    ["Vietnam", "MOIT Trade Delegation", "Vietnamese", ["Nguyen Van Minh", "Tran Thi Lan"]],
    ["Indonesia", "Ministry of Trade Delegation", "Indonesian", ["Budi Hartono", "Siti Rahma"]],
    ["Netherlands", "EU Bio-based Trade Mission", "Dutch", ["Jan de Vries"]],
  ];
  const hotels = ["The Athenee Hotel Bangkok", "Siam Kempinski Hotel", "Centara Grand at CentralWorld"];
  const list = Vips.all();
  let n = 0;
  D.forEach(([country, delegation, nat, people], di) => people.forEach((p, i) => {
    const [first, ...rest] = p.split(" ");
    const head = i === 0;
    n++;
    list.push({
      id: uid("VIP27"), status: n % 4 === 0 ? "pending" : n % 3 === 0 ? "arrived" : "confirmed",
      title: head ? "H.E." : pick2(["Mr.", "Ms.", "Dr."]), first, middle: "", last: rest.join(" "), gender: "", dob: "", nationality: nat,
      passport: `${country.slice(0, 1)}${String(1e7 + di * 1000 + i * 37).slice(1)} (Sample)`,
      position: head ? "Vice Minister" : pick2(["Director-General", "Counsellor", "Senior Officer"]), org: `${delegation} (Sample)`,
      phone: "+00 000 000 000", email: `${first.toLowerCase()}@example.org`, diet: pick2(["none", "none", "halal", "veg"]), lang: "English", medical: "",
      delegation, country, role: head ? "head" : "member",
      arrFlight: `TG${600 + di * 11}`, arrAt: `2027-03-1${3 + (di % 2)}T${String(8 + di * 2).padStart(2, "0")}:30`, arrAirport: "BKK - สุวรรณภูมิ",
      depFlight: `TG${601 + di * 11}`, depAt: "2027-03-17T14:00",
      carPlate: n % 5 === 0 ? "" : `ฮค ${1000 + n * 17} กรุงเทพมหานคร`, carType: head ? "Mercedes-Benz S-Class" : "Toyota Alphard", driver: n % 5 === 0 ? "" : `นายสมศักดิ์ ใจดี ${n}`, driverPhone: "08x-xxx-xxxx",
      hotel: n % 6 === 0 ? "" : hotels[di % 3], roomType: head ? "Executive Suite" : "Deluxe King", roomNo: n % 6 === 0 ? "" : String(1500 + n * 3), confNo: `HB${7000 + n}`,
      checkIn: "2027-03-13", checkOut: "2027-03-17",
      asstName: `น.ส.ผู้ช่วย ตัวอย่าง ${n}`, asstPhone: "09x-xxx-xxxx", asstEmail: `lo${n}@example.org`, asstLang: nat === "Chinese" ? "จีน / อังกฤษ" : "อังกฤษ",
      acts: ACTIVITIES.map((a) => a.id), notes: "", createdAt: new Date().toISOString(),
    });
  }));
  Vips.save(list);
  Store.log(`[SYSTEM] สร้างข้อมูลตัวอย่างคณะผู้แทน ${n} รายการ`);
}
function pick2(a) { return a[Math.floor(Math.random() * a.length)]; }

document.addEventListener("DOMContentLoaded", () => {
  buildVipForm();
  document.getElementById("vip-status").innerHTML = `<option value="">ทุกสถานะ</option>` + VIP_STATUS.map((s) => `<option value="${s.id}">${s.th}</option>`).join("");
  document.getElementById("vip-add").addEventListener("click", () => openVip());
  document.getElementById("vip-fields").addEventListener("click", (e) => {
    if (e.target.closest("#vf-comp-add")) {
      const box = document.getElementById("vf-comps");
      if (box.children.length >= 10) return;
      box.insertAdjacentHTML("beforeend", compRow({ role: "official" }));
      box.lastElementChild.querySelector('[name="vfc_name"]').focus();
    }
    const del = e.target.closest(".vc-del");
    if (del) del.closest(".vc-row").remove();
  });
  document.getElementById("vip-form").addEventListener("submit", saveVip);
  document.getElementById("vf-photo").addEventListener("change", onVipPhoto);
  document.getElementById("vf-photo-del").addEventListener("click", () => { document.getElementById("vip-form").dataset.photo = ""; vipPhotoPreview(); });
  document.querySelectorAll("[data-vclose]").forEach((b) => b.addEventListener("click", closeVip));
  document.getElementById("vip-modal").addEventListener("click", (e) => { if (e.target.id === "vip-modal") closeVip(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeVip(); });
  ["vip-q", "vip-country", "vip-status"].forEach((id) => document.getElementById(id).addEventListener("input", renderVip));
});
