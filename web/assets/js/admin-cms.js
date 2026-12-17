/* =========================================================
   WTC 2027 - ระบบจัดการเนื้อหา (CMS) และคลังไฟล์ สำหรับเจ้าหน้าที่
   - ข่าวสาร / กำหนดการ / ข้อมูลงานและการติดต่อ บันทึกที่ localStorage "wtc27_cms"
     หน้าเว็บสาธารณะอ่านค่าเหล่านี้แทนค่าตั้งต้นใน data.js (ดู applyCms ใน data.js)
   - ไฟล์ (ภาพข่าว เอกสารบริษัท เอกสารเจ้าหน้าที่) เก็บใน FileStore (IndexedDB)
   หมายเหตุ: ต้นแบบนี้บันทึกในเบราว์เซอร์ ระบบจริงต้องบันทึกที่เซิร์ฟเวอร์เพื่อให้ทุกเครื่องเห็นเหมือนกัน
   ========================================================= */
let cmsTab = "news";
let cmsDay = null;
let agendaDraft = null;  // สำเนากำหนดการระหว่างแก้ไข (บันทึกเมื่อกดปุ่ม)
let newsEditing = -1;    // ลำดับข่าวที่กำลังแก้ไข (-1 = เพิ่มใหม่)
let newsCover = null;    // ไฟล์ภาพปกใหม่ที่เลือก
const MAX_FILE = 5 * 1024 * 1024;
const LANG_LABEL = { th: "ไทย", en: "English", zh: "中文" };

const cmsGet = () => Store.get("wtc27_cms", {});
function cmsSave(patch, msg) {
  Store.set("wtc27_cms", { ...cmsGet(), ...patch, updatedAt: new Date().toISOString() });
  Store.log(`[CMS] ${msg}`);
  toast(`${msg} · หน้าเว็บอัปเดตแล้ว`);
}
function toast(msg) {
  let el = document.getElementById("cms-toast");
  if (!el) { el = document.createElement("div"); el.id = "cms-toast"; el.className = "cms-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("on"), 2600);
}
// ตัดภาษาที่เว้นว่างออก เพื่อให้หน้าเว็บใช้ภาษาอื่นแทนอัตโนมัติ
const cleanLang = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v && v.trim()).map(([k, v]) => [k, v.trim()]));
const langInputs = (name, label, val = {}, area = false) => `
  <fieldset class="cms-lang"><legend>${label}</legend>
    ${["th", "en", "zh"].map((l) => `<label><span>${LANG_LABEL[l]}${l === "th" ? " *" : ""}</span>${area
      ? `<textarea data-l="${name}.${l}" rows="2">${esc(val[l] || "")}</textarea>`
      : `<input data-l="${name}.${l}" value="${esc(val[l] || "")}">`}</label>`).join("")}
  </fieldset>`;
const readLang = (root, name) => cleanLang(Object.fromEntries(["th", "en", "zh"].map((l) => [l, root.querySelector(`[data-l="${name}.${l}"]`).value])));

function renderCms() {
  document.querySelectorAll("[data-cms]").forEach((b) => b.classList.toggle("on", b.dataset.cms === cmsTab));
  document.querySelectorAll(".cms-pane").forEach((p) => p.classList.toggle("on", p.id === "cms-" + cmsTab));
  if (cmsTab === "news") renderNewsList();
  if (cmsTab === "agenda") renderAgendaEditor();
  if (cmsTab === "config") fillConfig();
}

/* ---------- ข่าวสาร ---------- */
function renderNewsList() {
  document.getElementById("cms-news-count").textContent = `${NEWS.length} ข่าว · ${cmsGet().news ? "แก้ไขโดยเจ้าหน้าที่" : "ข่าวตั้งต้น"}`;
  document.getElementById("cms-news-body").innerHTML = NEWS.map((n, i) => `<tr>
    <td>${n.coverFile ? `<img class="cms-thumb" data-file="${esc(n.coverFile)}" alt="">` : `<img class="cms-thumb" src="assets/img/news/${esc(n.cover || "registration.webp")}" alt="">`}</td>
    <td><small>${esc(new Date(n.date).toLocaleDateString("th-TH", { dateStyle: "medium" }))}</small></td>
    <td><span class="badge g">${esc(n.cat.th || "")}</span></td>
    <td><b>${esc(n.t.th || "")}</b><br><small class="hint">${esc((n.d.th || "").slice(0, 90))}${(n.d.th || "").length > 90 ? "…" : ""}</small></td>
    <td>${["th", "en", "zh"].map((l) => `<span class="badge ${n.t[l] ? "ok" : ""}">${l.toUpperCase()}</span>`).join(" ")}</td>
    <td class="no-print" style="white-space:nowrap">
      <button class="btn btn-ghost btn-sm" data-nup="${i}" ${i ? "" : "disabled"} title="เลื่อนขึ้น" aria-label="เลื่อนขึ้น">${lc("arrow-up")}</button>
      <button class="btn btn-ghost btn-sm" data-nedit="${i}">แก้ไข</button>
      <button class="btn btn-ghost btn-sm" data-ndel="${i}">ลบ</button></td></tr>`).join("")
    || `<tr><td colspan="6" class="hint" style="text-align:center;padding:30px">ยังไม่มีข่าว</td></tr>`;
  hydrateFiles(document.getElementById("cms-news-body"));
  document.querySelectorAll("[data-nedit]").forEach((b) => b.addEventListener("click", () => openNews(+b.dataset.nedit)));
  document.querySelectorAll("[data-nup]").forEach((b) => b.addEventListener("click", () => {
    const i = +b.dataset.nup;
    [NEWS[i - 1], NEWS[i]] = [NEWS[i], NEWS[i - 1]];
    cmsSave({ news: NEWS }, "เปลี่ยนลำดับข่าว");
    renderNewsList();
  }));
  document.querySelectorAll("[data-ndel]").forEach((b) => b.addEventListener("click", () => {
    const n = NEWS[+b.dataset.ndel];
    if (!confirm(`ลบข่าว “${n.t.th}”?`)) return;
    NEWS.splice(+b.dataset.ndel, 1);
    if (n.coverFile) FileStore.remove(n.coverFile);
    cmsSave({ news: NEWS }, `ลบข่าว: ${n.t.th}`);
    renderNewsList();
  }));
}
function openNews(i) {
  newsEditing = i;
  newsCover = null;
  const n = i >= 0 ? NEWS[i] : { date: new Date().toISOString().slice(0, 10), cat: { th: "ประกาศ", en: "Announcement", zh: "公告" }, t: {}, d: {} };
  document.getElementById("news-modal-title").textContent = i >= 0 ? "แก้ไขข่าว" : "เพิ่มข่าว";
  document.getElementById("n-date").value = n.date;
  document.getElementById("n-cover").value = "";
  const prev = document.getElementById("n-cover-prev");
  delete prev.dataset.ok;
  if (n.coverFile) { prev.dataset.file = n.coverFile; hydrateFiles(prev.parentElement); } else { delete prev.dataset.file; prev.src = `assets/img/news/${n.cover || "registration.webp"}`; }
  document.getElementById("news-langs").innerHTML = langInputs("cat", "หมวดข่าว", n.cat) + langInputs("t", "หัวข้อข่าว", n.t) + langInputs("d", "รายละเอียดย่อ", n.d, true);
  document.getElementById("news-form").querySelectorAll(".invalid").forEach((x) => x.classList.remove("invalid"));
  document.getElementById("news-modal").classList.add("on");
  document.querySelector('[data-l="t.th"]').focus();
}
async function saveNews(e) {
  e.preventDefault();
  const f = document.getElementById("news-form");
  const date = document.getElementById("n-date").value;
  const cat = readLang(f, "cat"), title = readLang(f, "t"), desc = readLang(f, "d");
  const need = [["n-date", date], ['[data-l="cat.th"]', cat.th], ['[data-l="t.th"]', title.th], ['[data-l="d.th"]', desc.th]];
  let ok = true;
  need.forEach(([sel, v]) => { const el = sel.startsWith("[") ? f.querySelector(sel) : document.getElementById(sel); el.classList.toggle("invalid", !v); if (!v) ok = false; });
  if (!ok) { toast("กรุณากรอกช่องภาษาไทยให้ครบ"); return; }
  const old = newsEditing >= 0 ? NEWS[newsEditing] : {};
  let coverFile = old.coverFile || "";
  if (newsCover) {
    coverFile = await FileStore.put(newsCover, { source: "cms", owner: "ภาพปกข่าว", note: title.th });
    if (old.coverFile) FileStore.remove(old.coverFile);
  }
  const rec = { ...old, cms: true, date, cat, t: title, d: desc, coverFile, cover: coverFile ? "" : (old.cover || "registration.webp") };
  if (newsEditing >= 0) NEWS[newsEditing] = rec; else NEWS.unshift(rec);
  cmsSave({ news: NEWS }, `${newsEditing >= 0 ? "แก้ไข" : "เพิ่ม"}ข่าว: ${title.th}`);
  document.getElementById("news-modal").classList.remove("on");
  renderNewsList();
}

/* ---------- กำหนดการ ---------- */
function renderAgendaEditor() {
  if (!agendaDraft) agendaDraft = JSON.parse(JSON.stringify(AGENDA));
  if (cmsDay == null || !agendaDraft.some((d) => d.day === cmsDay)) cmsDay = (agendaDraft.find((d) => !d.vip) || agendaDraft[0]).day;
  const sel = document.getElementById("cms-day");
  sel.innerHTML = agendaDraft.map((d) => `<option value="${d.day}" ${d.day === cmsDay ? "selected" : ""}>${esc(d.title.th)}${d.vip ? " (VIP)" : ""}</option>`).join("");
  const day = agendaDraft.find((d) => d.day === cmsDay);
  document.getElementById("cms-ag-day").innerHTML = langInputs("dt", "ชื่อวัน", day.title) + langInputs("ds", "คำอธิบายวัน", day.sub);
  const tags = Object.entries(AGENDA_TAGS);
  document.getElementById("cms-ag-list").innerHTML = day.items.map((it, i) => `
    <div class="cms-item" data-i="${i}">
      <div class="cms-item-head">
        <b>รายการที่ ${i + 1}</b>
        <input data-k="time" value="${esc(it.time)}" placeholder="เวลา เช่น 09:00 - 10:00" aria-label="เวลา">
        <select data-k="tag" aria-label="ประเภท">${tags.map(([k, v]) => `<option value="${k}" ${k === it.tag ? "selected" : ""}>${esc(v.th)}</option>`).join("")}</select>
        <label class="cms-chk"><input type="checkbox" data-k="vip" ${it.vip ? "checked" : ""}> VIP (ไม่แสดงสาธารณะ)</label>
        <span style="flex:1"></span>
        <button type="button" class="btn btn-ghost btn-sm" data-mv="-1" ${i ? "" : "disabled"} aria-label="เลื่อนขึ้น">${lc("arrow-up")}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-mv="1" ${i < day.items.length - 1 ? "" : "disabled"} aria-label="เลื่อนลง">${lc("arrow-down")}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-rm>ลบ</button>
      </div>
      ${langInputs(`t${i}`, "หัวข้อ", it.t)}${langInputs(`d${i}`, "รายละเอียด", it.d, true)}
    </div>`).join("") || `<p class="hint" style="padding:20px">ยังไม่มีรายการในวันนี้</p>`;
  document.querySelectorAll(".cms-item").forEach((box) => {
    const i = +box.dataset.i;
    box.querySelector("[data-rm]").addEventListener("click", () => { pullAgenda(); day.items.splice(i, 1); renderAgendaEditor(); });
    box.querySelectorAll("[data-mv]").forEach((b) => b.addEventListener("click", () => {
      pullAgenda();
      const j = i + +b.dataset.mv;
      [day.items[i], day.items[j]] = [day.items[j], day.items[i]];
      renderAgendaEditor();
    }));
  });
}
// อ่านค่าจากฟอร์มกลับเข้า agendaDraft
function pullAgenda() {
  const day = agendaDraft.find((d) => d.day === cmsDay);
  const root = document.getElementById("v-cms");
  day.title = { ...day.title, ...readLang(root, "dt") };
  day.sub = { ...day.sub, ...readLang(root, "ds") };
  document.querySelectorAll(".cms-item").forEach((box) => {
    const i = +box.dataset.i, it = day.items[i];
    it.time = box.querySelector('[data-k="time"]').value.trim();
    it.tag = box.querySelector('[data-k="tag"]').value;
    if (box.querySelector('[data-k="vip"]').checked) it.vip = true; else delete it.vip;
    it.t = readLang(box, `t${i}`);
    it.d = readLang(box, `d${i}`);
  });
}
function saveAgenda() {
  pullAgenda();
  const bad = agendaDraft.flatMap((d) => d.items.filter((it) => !it.time || !it.t.th).map(() => d.title.th));
  if (bad.length) { toast(`กรุณากรอกเวลาและหัวข้อภาษาไทยให้ครบ (${bad[0]})`); return; }
  AGENDA.splice(0, AGENDA.length, ...JSON.parse(JSON.stringify(agendaDraft)));
  cmsSave({ agenda: AGENDA }, "บันทึกกำหนดการ");
}

/* ---------- ข้อมูลงานและการติดต่อ ---------- */
function toLocalInput(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  // แสดงเป็นเวลาประเทศไทย (UTC+7)
  const t = new Date(d.getTime() + 7 * 3600e3);
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}T${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`;
}
function fillConfig() {
  document.getElementById("cf-start").value = toLocalInput(WTC_CONFIG.eventStart);
  document.getElementById("cf-quota").value = WTC_CONFIG.fieldTripQuota;
  ["phone", "fax", "email", "hotline"].forEach((k) => (document.getElementById("cf-" + k).value = WTC_CONFIG[k] || ""));
}
function saveConfig(e) {
  e.preventDefault();
  const f = e.target;
  if (!f.reportValidity()) return;
  const config = {
    eventStart: document.getElementById("cf-start").value + ":00+07:00",
    fieldTripQuota: +document.getElementById("cf-quota").value,
    ...Object.fromEntries(["phone", "fax", "email", "hotline"].map((k) => [k, document.getElementById("cf-" + k).value.trim()])),
  };
  Object.assign(WTC_CONFIG, config);
  cmsSave({ config }, "บันทึกข้อมูลงานและการติดต่อ");
}

/* ---------- คลังไฟล์ ---------- */
const SRC_LABEL = { networking: "Business Networking", cms: "ภาพข่าว (CMS)", staff: "เอกสารเจ้าหน้าที่" };
async function renderFiles() {
  let files = [];
  try { files = await FileStore.list(); } catch { /* ไม่รองรับ IndexedDB */ }
  const q = document.getElementById("file-q").value.trim().toLowerCase();
  const src = document.getElementById("file-src").value;
  const list = files.filter((f) => (!src || f.source === src) && (!q || [f.name, f.owner, f.note].join(" ").toLowerCase().includes(q)));
  const size = files.reduce((n, f) => n + f.size, 0);
  let quota = "";
  try { const est = await navigator.storage.estimate(); quota = `พื้นที่เบราว์เซอร์ที่ใช้ ${fmtSize(est.usage || 0)}`; } catch { /* ไม่รองรับ */ }
  document.getElementById("file-kpis").innerHTML = `
    <div class="kpi"><span>ไฟล์ทั้งหมด</span><b>${files.length}</b><small>${fmtSize(size)}</small></div>
    <div class="kpi"><span>เอกสาร Business Networking</span><b>${files.filter((f) => f.source === "networking").length}</b><small>อัปโหลดโดยผู้ประกอบการ</small></div>
    <div class="kpi"><span>ภาพข่าว (CMS)</span><b>${files.filter((f) => f.source === "cms").length}</b><small>ใช้บนหน้าแรก</small></div>
    <div class="kpi"><span>เอกสารเจ้าหน้าที่</span><b>${files.filter((f) => f.source === "staff").length}</b><small>${esc(quota)}</small></div>`;
  document.getElementById("file-count").textContent = `${list.length} ไฟล์`;
  document.getElementById("file-body").innerHTML = list.map((f) => `<tr>
    <td>${f.type.startsWith("image/") ? `<img class="cms-thumb sm" data-file="${esc(f.id)}" alt="">` : `<span class="file-ic">${f.type === "application/pdf" ? "PDF" : "FILE"}</span>`}</td>
    <td><b>${esc(f.name)}</b><br><small class="hint">${esc(f.id)}</small></td>
    <td><span class="badge ${f.source === "networking" ? "g" : ""}">${esc(SRC_LABEL[f.source] || f.source || "-")}</span><br><small class="hint">${esc(f.owner || "")}${f.note ? " · " + esc(f.note) : ""}</small></td>
    <td>${fmtSize(f.size)}</td><td><small>${esc(fmtDate(f.at))}</small></td>
    <td class="no-print" style="white-space:nowrap">
      <a class="btn btn-ghost btn-sm" data-file-view="${esc(f.id)}" href="#" target="_blank" rel="noopener">เปิดดู</a>
      <a class="btn btn-ghost btn-sm" data-file-link="${esc(f.id)}">ดาวน์โหลด</a>
      ${f.source === "staff" ? `<button class="btn btn-ghost btn-sm" data-fdel="${esc(f.id)}">ลบ</button>` : ""}</td></tr>`).join("")
    || `<tr><td colspan="6" class="hint" style="text-align:center;padding:30px">ยังไม่มีไฟล์</td></tr>`;
  const body = document.getElementById("file-body");
  hydrateFiles(body);
  body.querySelectorAll("[data-file-view]").forEach(async (a) => { a.href = await FileStore.url(a.dataset.fileView); });
  body.querySelectorAll("[data-fdel]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("ลบไฟล์นี้?")) return;
    await FileStore.remove(b.dataset.fdel);
    Store.log(`[FILE] ลบไฟล์ ${b.dataset.fdel}`);
    renderFiles();
  }));
}
async function uploadStaff(e) {
  const files = [...e.target.files];
  e.target.value = "";
  let n = 0;
  for (const f of files) {
    if (f.size > MAX_FILE) { toast(`${f.name} ใหญ่เกิน 5 MB`); continue; }
    if (!/^image\/|^application\/pdf$/.test(f.type)) { toast(`${f.name} ไม่ใช่รูปภาพหรือ PDF`); continue; }
    await FileStore.put(f, { source: "staff", owner: "เจ้าหน้าที่ (admin)" });
    n++;
  }
  if (n) { Store.log(`[FILE] อัปโหลดเอกสารเจ้าหน้าที่ ${n} ไฟล์`); toast(`อัปโหลด ${n} ไฟล์แล้ว`); }
  renderFiles();
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-cms]").forEach((b) => b.addEventListener("click", () => {
    if (cmsTab === "agenda" && b.dataset.cms !== "agenda") pullAgenda();
    cmsTab = b.dataset.cms;
    renderCms();
  }));
  // ข่าว
  document.getElementById("cms-news-add").addEventListener("click", () => openNews(-1));
  document.getElementById("cms-news-reset").addEventListener("click", () => {
    if (!confirm("คืนค่าข่าวเป็นชุดเริ่มต้น? ข่าวที่เพิ่มเองจะถูกลบ")) return;
    NEWS.forEach((n) => n.coverFile && FileStore.remove(n.coverFile));
    NEWS.splice(0, NEWS.length, ...JSON.parse(JSON.stringify(NEWS_DEFAULT)));
    const c = cmsGet(); delete c.news; Store.set("wtc27_cms", c);
    Store.log("[CMS] คืนค่าข่าวเริ่มต้น");
    renderNewsList();
  });
  document.getElementById("news-form").addEventListener("submit", saveNews);
  document.getElementById("n-cover").addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (f && (f.size > MAX_FILE || !f.type.startsWith("image/"))) { toast("ภาพปกต้องเป็นรูปภาพ ไม่เกิน 5 MB"); e.target.value = ""; return; }
    newsCover = f || null;
    if (f) document.getElementById("n-cover-prev").src = URL.createObjectURL(f);
  });
  const nm = document.getElementById("news-modal");
  nm.addEventListener("click", (e) => { if (e.target === nm || e.target.hasAttribute("data-nclose")) nm.classList.remove("on"); });
  // กำหนดการ
  document.getElementById("cms-day").addEventListener("change", (e) => { pullAgenda(); cmsDay = +e.target.value; renderAgendaEditor(); });
  document.getElementById("cms-ag-add").addEventListener("click", () => {
    pullAgenda();
    agendaDraft.find((d) => d.day === cmsDay).items.push({ time: "", tag: "event", t: {}, d: {} });
    renderAgendaEditor();
    const items = document.querySelectorAll(".cms-item");
    items[items.length - 1].querySelector('[data-k="time"]').focus();
  });
  document.getElementById("cms-ag-save").addEventListener("click", saveAgenda);
  document.getElementById("cms-ag-reset").addEventListener("click", () => {
    if (!confirm("คืนค่ากำหนดการเป็นชุดเริ่มต้น?")) return;
    AGENDA.splice(0, AGENDA.length, ...JSON.parse(JSON.stringify(CMS_DEFAULT.agenda)));
    agendaDraft = null;
    const c = cmsGet(); delete c.agenda; Store.set("wtc27_cms", c);
    Store.log("[CMS] คืนค่ากำหนดการเริ่มต้น");
    renderAgendaEditor();
  });
  // ข้อมูลงาน
  document.getElementById("cms-config-form").addEventListener("submit", saveConfig);
  document.getElementById("cf-reset").addEventListener("click", () => {
    if (!confirm("คืนค่าข้อมูลงานและการติดต่อเป็นค่าเริ่มต้น?")) return;
    const c = cmsGet(); delete c.config; Store.set("wtc27_cms", c);
    Store.log("[CMS] คืนค่าข้อมูลงานเริ่มต้น");
    location.reload();
  });
  // คลังไฟล์
  ["file-q", "file-src"].forEach((id) => document.getElementById(id).addEventListener("input", renderFiles));
  document.getElementById("file-up").addEventListener("change", uploadStaff);
});
