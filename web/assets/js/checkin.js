/* =========================================================
   WTC 2027 - เช็กอินหน้างานด้วย QR Code (TOR: ระบบลงทะเบียนหน้างาน)
   - สแกน QR จาก E-Ticket (รูปแบบ WTC2027|รหัส|token) ด้วยกล้องของแท็บเล็ต/มือถือ
     ใช้ BarcodeDetector ของเบราว์เซอร์ถ้ามี ไม่เช่นนั้นใช้ jsQR
   - ตรวจกับฐานข้อมูลผู้ลงทะเบียนทันที: มีตัวตนไหม token ถูกไหม ลงทะเบียนกิจกรรมนี้ไหม เคยเช็กอินแล้วหรือยัง
   - ตัวเลขและรายการอัปเดตแบบเรียลไทม์เมื่อมีการเช็กอินจากแท็บอื่น (storage event)
   หมายเหตุ: ต้นแบบนี้ใช้ฐานข้อมูลในเบราว์เซอร์ ระบบจริงต้องเชื่อมฐานข้อมูลกลางผ่านเซิร์ฟเวอร์
   ========================================================= */
LANG = "th";
let act = "";
let stream = null;
let detector = null;
let scanning = false;
let lastCode = "", lastAt = 0;
let pending = null; // ผลที่รอเจ้าหน้าที่ยืนยัน (ไม่ได้ลงทะเบียนกิจกรรมนี้)

const actName = (id) => ((ACTIVITIES.find((a) => a.id === id) || {}).th || id).replace(/\s*\(.*\)/, "");
const L = (list, id) => (list.find((o) => o.id === id) || {}).th || "";
const DIET_TH = { halal: "ฮาลาล", veg: "มังสวิรัติ", vegan: "วีแกน", nopork: "ไม่ทานหมู", nobeef: "ไม่ทานเนื้อวัว", allergy: "แพ้อาหาร", other: "อาหารพิเศษ" };
// ประเภทบนบัตร: สีแถบล่างของบัตรแยกตามกลุ่ม ให้เจ้าหน้าที่หน้าห้องมองเห็นได้ทันที
function badgeClass(r) {
  if (r.type === "vip" || (r.invites || []).includes("gala")) return { k: "VIP GUEST", c: "#c9a24a" };
  if (r.type === "speaker") return { k: "SPEAKER", c: "#7b3fe4" };
  if (r.type === "media") return { k: "MEDIA", c: "#e0603a" };
  if (r.type === "gov") return { k: "OFFICIAL", c: "#1f9d55" };
  if (r.type === "th_biz" || r.type === "intl_biz") return { k: "BUSINESS", c: "#1b6fd8" };
  return { k: "DELEGATE", c: "#0d2568" };
}

/* ---------- เสียงแจ้งผล ---------- */
let audio;
function beep(ok) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.connect(g); g.connect(audio.destination);
    o.frequency.value = ok ? 880 : 220;
    g.gain.setValueAtTime(0.18, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + (ok ? 0.18 : 0.45));
    o.start(); o.stop(audio.currentTime + (ok ? 0.18 : 0.45));
  } catch { /* ไม่มีเสียงก็ทำงานต่อได้ */ }
  if (navigator.vibrate) navigator.vibrate(ok ? 60 : [80, 60, 80]);
}

/* ---------- แสดงผล ---------- */
function showResult(kind, title, html, extra = "") {
  const el = document.getElementById("ci-result");
  el.className = `ci-result ${kind}`;
  const ic = lc({ ok: "check", dup: "circle-alert", err: "x", warn: "circle-help", idle: "scan-line" }[kind]);
  el.innerHTML = `<div class="ci-res-ic" aria-hidden="true">${ic}</div><div><h2>${esc(title)}</h2>${html}${extra}</div>`;
}
const personHtml = (r) => {
  const notes = [
    r.diet && r.diet !== "none" && `${lc("utensils")} ${esc(`${DIET_TH[r.diet] || r.diet}${r.dietNote ? `: ${r.dietNote}` : ""}`)}`,
    r.companion === "yes" && `${lc("users")} ${esc(`ผู้ติดตาม: ${r.compName || "-"}`)}`,
    r.room && r.acts.includes("breakout") && esc(`ห้องย่อย ${r.room}`),
    r.badgePrints && `พิมพ์บัตรแล้ว ${r.badgePrints} ครั้ง`,
  ].filter(Boolean);
  return `<p class="ci-name">${esc(fullName(r))}</p><p>${esc(r.position || "")} · ${esc(r.org)}</p>
  <p><span class="badge">${esc(r.id)}</span> <span class="badge g">${esc(r.country)}</span> <span class="badge">${esc(L(PARTICIPANT_TYPES, r.type))}</span></p>
  <p class="ci-rights">${Checkin.allowed(r).map((a) => `<span class="${Checkin.of(r)[a] ? "in" : ""}">${esc(actName(a))}</span>`).join("")}</p>
  ${notes.length ? `<p class="ci-notes">${notes.join(" · ")}</p>` : ""}`;
};
const printBtn = (r) => `<button class="btn btn-ghost btn-sm ci-print" data-print="${esc(r.id)}">${lc("printer")} พิมพ์บัตร (Badge)</button>`;

/* ---------- พิมพ์บัตรหน้างาน (กรณีลืม / ทำบัตรหาย) ---------- */
function printBadge(id) {
  const list = Store.regs();
  const r = list.find((x) => x.id === id);
  if (!r) return;
  const cls = badgeClass(r);
  let qr = "";
  if (typeof window.qrcode === "function") { const q = window.qrcode(0, "M"); q.addData(`WTC2027|${r.id}|${r.token}`); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
  const codes = { reception: "R", opening: "O", exhibition: "E", breakout: "B" + (r.room || ""), networking: "N", gala: "G", fieldtrip: "F" };
  const w = window.open("", "badge", "width=480,height=700");
  if (!w) { alert("เบราว์เซอร์บล็อกหน้าต่างพิมพ์ กรุณาอนุญาต Pop-up"); return; }
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Badge ${esc(r.id)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;600;700&family=Anton&display=swap" rel="stylesheet">
  <style>@page{size:100mm 140mm;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Anuphan,sans-serif;background:#eee}
  .b{width:100mm;height:140mm;margin:0 auto;background:#fff;display:flex;flex-direction:column;overflow:hidden}
  .t{background:linear-gradient(135deg,#061440,#0d2568);color:#fff;padding:7mm 7mm 5mm;font-family:Anton,sans-serif;letter-spacing:.04em;font-size:15pt;line-height:1.05}
  .t small{display:block;color:#dcb866;font-size:10pt}.m{flex:1;padding:7mm;text-align:center;display:flex;flex-direction:column;align-items:center}
  .n{font-size:21pt;font-weight:700;color:#0d2568;line-height:1.15;margin-top:2mm}.p{font-size:10.5pt;color:#555;margin-top:2mm}.o{font-size:12pt;font-weight:600;margin-top:1mm}
  .c{font-size:10pt;color:#a8802f;font-weight:600;letter-spacing:.08em;text-transform:uppercase;margin-top:1mm}
  .q{width:30mm;height:30mm;margin-top:auto}.q svg{width:100%;height:100%}.id{font-family:monospace;font-size:9pt;margin-top:1mm}
  .r{display:flex;gap:1.5mm;justify-content:center;margin-top:2mm}.r i{font-style:normal;border:1.5px solid #0d2568;border-radius:2mm;padding:0 1.6mm;font-size:9pt;font-weight:700;color:#0d2568}
  .k{background:${cls.c};color:#fff;text-align:center;font-family:Anton,sans-serif;font-size:20pt;letter-spacing:.12em;padding:3mm}
  @media print{body{background:#fff}}</style></head><body>
  <div class="b"><div class="t">WORLD TAPIOCA<br>CONFERENCE 2027<small>BANGKOK · THAILAND</small></div>
  <div class="m"><div class="n">${esc(fullName(r))}</div><div class="p">${esc(r.position || "")}</div><div class="o">${esc(r.org)}</div><div class="c">${esc(r.country)}</div>
  <div class="q">${qr}</div><div class="id">${esc(r.id)}</div>
  <div class="r">${Checkin.allowed(r).map((a) => `<i title="${esc(actName(a))}">${esc(codes[a] || a)}</i>`).join("")}</div></div>
  <div class="k">${cls.k}</div></div>
  <script>setTimeout(function(){window.print()},700)<\/script></body></html>`);
  w.document.close();
  r.badgePrints = (r.badgePrints || 0) + 1;
  Store.saveRegs(list);
  Store.log(`[BADGE] พิมพ์บัตร ${r.id} ${fullName(r)} ครั้งที่ ${r.badgePrints}`);
  renderStats();
}

/* ---------- ค้นหาด้วยชื่อ / อีเมล / โทร / หน่วยงาน (ลืม QR หรือไม่มีมือถือ) ---------- */
function search(q) {
  const k = q.toLowerCase();
  const hits = Store.regs().filter((r) => [r.first, r.middle, r.last, fullName(r), r.email, r.phone, r.org, r.id].join(" ").toLowerCase().includes(k)).slice(0, 8);
  pending = null;
  if (!hits.length) { beep(false); showResult("err", "ไม่พบชื่อนี้ในระบบ", `<p>${esc(q)}</p><p class="hint">ให้ลงทะเบียนหน้างานที่จุด Help Desk</p>`); return; }
  showResult("idle", `พบ ${hits.length} รายการ`, `<ul class="ci-hits">${hits.map((r) => `<li><div><b>${esc(fullName(r))}</b><small>${esc(r.org)} · ${esc(r.country)} · ${esc(r.id)}</small></div>
    <span>${Checkin.of(r)[act] ? '<em class="badge ok">เช็กอินแล้ว</em>' : `<button class="btn btn-navy btn-sm" data-ci="${esc(r.id)}">เช็กอิน</button>`}${printBtn(r)}</span></li>`).join("")}</ul>`);
}

function handle(res, payloadInfo) {
  pending = null;
  if (res.code === "ok") {
    beep(true);
    showResult("ok", "เช็กอินสำเร็จ", personHtml(res.r) + `<p class="hint">${esc(actName(act))} · ${esc(new Date(res.at).toLocaleTimeString("th-TH"))}</p>`, `<div class="ci-res-act">${printBtn(res.r)}</div>`);
  } else if (res.code === "dup") {
    beep(false);
    showResult("dup", "เช็กอินไปแล้ว", personHtml(res.r) + `<p class="hint">เช็กอินกิจกรรมนี้เมื่อ ${esc(fmtDate(res.at))}</p>`, `<div class="ci-res-act">${printBtn(res.r)}</div>`);
  } else if (res.code === "notreg") {
    beep(false);
    pending = payloadInfo;
    showResult("warn", "ไม่มีสิทธิ์เข้ากิจกรรมนี้", personHtml(res.r) + `<p class="hint">ตรวจสอบรายชื่อผู้ได้รับเชิญกับหัวหน้าจุดก่อนอนุญาต</p>`,
      `<div class="ci-res-act"><button class="btn btn-navy btn-sm" id="ci-force">อนุญาตให้เข้าร่วม</button><button class="btn btn-ghost btn-sm" id="ci-cancel">ไม่อนุญาต</button></div>`);
    document.getElementById("ci-force").addEventListener("click", () => handle(Checkin.mark({ ...pending, force: true }), null));
    document.getElementById("ci-cancel").addEventListener("click", () => showResult("idle", "พร้อมสแกน", "<p>สแกนรายถัดไปได้เลย</p>"));
  } else {
    beep(false);
    const msg = { notfound: "ไม่พบรหัสนี้ในระบบ", badtoken: "QR Code ไม่ถูกต้องหรือถูกแก้ไข", badqr: "ไม่ใช่ QR Code ของงาน WTC 2027" }[res.code] || "ตรวจสอบไม่ผ่าน";
    showResult("err", msg, `<p>${esc(payloadInfo && payloadInfo.raw ? payloadInfo.raw.slice(0, 60) : "")}</p><p class="hint">ให้ผู้เข้าร่วมแสดงอีเมลยืนยัน หรือส่งไปจุด Help Desk</p>`);
  }
  renderStats();
}

// แปลงข้อความจาก QR: WTC2027|รหัส|token
function onCode(raw) {
  const now = Date.now();
  if (raw === lastCode && now - lastAt < 10000) return; // กันสแกนใบเดิมซ้ำขณะยังถือค้างหน้ากล้อง
  lastCode = raw; lastAt = now;
  const m = /^WTC2027\|([A-Z0-9-]+)\|([a-z0-9]+)$/i.exec(raw.trim());
  if (!m) { handle({ code: "badqr" }, { raw }); return; }
  const info = { id: m[1], tok: m[2], act, method: "qr", raw };
  handle(Checkin.mark(info), info);
}

/* ---------- กล้อง ---------- */
async function startCam(deviceId) {
  stopCam();
  const msg = document.getElementById("ci-cam-msg");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    msg.innerHTML = "<p>เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเปิดผ่าน HTTPS) ใช้ช่องกรอกรหัสด้านล่างแทน</p>";
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "environment" } }, audio: false });
  } catch (e) {
    msg.innerHTML = `<p>เปิดกล้องไม่ได้: ${esc(e.name === "NotAllowedError" ? "ไม่ได้รับอนุญาตให้ใช้กล้อง" : e.message || e.name)}</p><p class="hint">ใช้ช่องกรอกรหัสด้านล่างแทนได้</p>`;
    return;
  }
  const v = document.getElementById("ci-video");
  v.srcObject = stream;
  await v.play().catch(() => {});
  msg.style.display = "none";
  document.getElementById("ci-cam").classList.add("on");
  document.getElementById("ci-cam-btn").textContent = "ปิดกล้อง";
  if (!detector && "BarcodeDetector" in window) {
    try { if ((await BarcodeDetector.getSupportedFormats()).includes("qr_code")) detector = new BarcodeDetector({ formats: ["qr_code"] }); } catch { detector = null; }
  }
  // รายชื่อกล้อง (เลือกกล้องหน้า/หลัง)
  try {
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
    const sel = document.getElementById("ci-cam-sel");
    const cur = stream.getVideoTracks()[0].getSettings().deviceId;
    sel.innerHTML = cams.map((c, i) => `<option value="${esc(c.deviceId)}" ${c.deviceId === cur ? "selected" : ""}>${esc(c.label || "กล้อง " + (i + 1))}</option>`).join("");
    sel.hidden = cams.length < 2;
  } catch { /* ไม่ต้องแสดงตัวเลือก */ }
  scanning = true;
  requestAnimationFrame(tick);
}
function stopCam() {
  scanning = false;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  document.getElementById("ci-cam").classList.remove("on");
  document.getElementById("ci-cam-msg").style.display = "";
  document.getElementById("ci-cam-btn").textContent = "เปิดกล้องสแกน";
}
let busy = false;
async function tick() {
  if (!scanning) return;
  const v = document.getElementById("ci-video");
  if (!busy && v.readyState >= 2 && v.videoWidth) {
    busy = true;
    try {
      let raw = "";
      if (detector) {
        const codes = await detector.detect(v);
        if (codes.length) raw = codes[0].rawValue;
      } else if (window.jsQR) {
        const c = document.getElementById("ci-canvas");
        const w = Math.min(640, v.videoWidth), h = Math.round((v.videoHeight / v.videoWidth) * w);
        c.width = w; c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(v, 0, 0, w, h);
        const q = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
        if (q) raw = q.data;
      }
      if (raw) onCode(raw);
    } catch { /* ข้ามเฟรมที่อ่านไม่ได้ */ }
    busy = false;
  }
  setTimeout(() => requestAnimationFrame(tick), 120);
}

/* ---------- สถิติและรายการล่าสุด ---------- */
function renderStats() {
  const regs = Store.regs();
  const reg = regs.filter((r) => Checkin.allowed(r).includes(act));
  const done = reg.filter((r) => Checkin.of(r)[act]).length;
  document.getElementById("ci-done").textContent = done;
  document.getElementById("ci-total").textContent = reg.length;
  document.getElementById("ci-left").textContent = reg.length - done;
  document.getElementById("ci-bar").style.width = reg.length ? (done / reg.length) * 100 + "%" : "0";
  const hist = Checkin.history().filter((h) => h.act === act);
  document.getElementById("ci-recent-n").textContent = `(${hist.length})`;
  document.getElementById("ci-list").innerHTML = hist.slice(0, 12).map((h) => {
    const r = regs.find((x) => x.id === h.reg) || {};
    return `<li><time>${esc(new Date(h.at).toLocaleTimeString("th-TH", { timeStyle: "short" }))}</time>
      <div><b>${esc(r.id ? fullName(r) : h.reg)}</b><small>${esc(r.org || "")}${h.method === "force" ? " · อนุญาตพิเศษ" : h.method === "manual" ? " · กรอกรหัส" : ""}</small></div>
      <button class="link-btn" data-undo="${esc(h.reg)}" title="ยกเลิกการเช็กอินนี้">ยกเลิก</button></li>`;
  }).join("") || `<li class="hint">ยังไม่มีการเช็กอินในกิจกรรมนี้</li>`;
  document.querySelectorAll("[data-undo]").forEach((b) => b.addEventListener("click", () => {
    if (!confirm(`ยกเลิกการเช็กอินของ ${b.dataset.undo}?`)) return;
    Checkin.undo(b.dataset.undo, act);
    renderStats();
  }));
  document.getElementById("ci-live").textContent = `● เชื่อมต่อฐานข้อมูล · ${new Date().toLocaleTimeString("th-TH")}`;
}

document.addEventListener("DOMContentLoaded", () => {
  if (!sessionStorage.getItem("wtc27_admin")) { document.getElementById("ci-locked").style.display = "grid"; return; }
  document.getElementById("ci-app").style.display = "";
  document.getElementById("ci-brand").innerHTML = `${leafLogo(36)}<span class="brand-text"><b>WTC 2027</b><small>CHECK-IN</small></span>`;
  const sel = document.getElementById("ci-act");
  // เลือกกิจกรรมที่ใกล้ที่สุดไว้ก่อน (จำค่าที่เลือกล่าสุด)
  act = Store.get("wtc27_ci_act", "opening");
  if (!ACTIVITIES.some((a) => a.id === act)) act = "opening";
  // ทุกกิจกรรม รวมงานที่ต้องได้รับเชิญ (งานเลี้ยงต้อนรับ ณ โรงแรม วันที่ 1 / กาล่า)
  sel.innerHTML = ACTIVITIES.map((a) => `<option value="${a.id}" ${a.id === act ? "selected" : ""}>${esc(dayDate(a.day))} · ${esc(actName(a.id))}${a.vip ? " (เฉพาะผู้ได้รับเชิญ)" : ""}</option>`).join("");
  document.getElementById("ci-venue").textContent = VENUES[(ACTIVITIES.find((a) => a.id === act) || {}).day]?.th || "";
  sel.addEventListener("change", () => {
    act = sel.value; Store.set("wtc27_ci_act", act);
    document.getElementById("ci-venue").textContent = VENUES[(ACTIVITIES.find((a) => a.id === act) || {}).day]?.th || "";
    showResult("idle", "พร้อมสแกน", `<p>${esc(actName(act))}</p>`); renderStats();
  });
  // ปุ่มในผลลัพธ์: พิมพ์บัตร / เช็กอินจากผลค้นหา
  document.getElementById("ci-result").addEventListener("click", (e) => {
    const p = e.target.closest("[data-print]");
    if (p) printBadge(p.dataset.print);
    const c = e.target.closest("[data-ci]");
    if (c) { const info = { id: c.dataset.ci, act, method: "manual", raw: c.dataset.ci }; handle(Checkin.mark(info), info); }
  });
  document.getElementById("ci-cam-btn").addEventListener("click", () => (stream ? stopCam() : startCam()));
  document.getElementById("ci-cam-sel").addEventListener("change", (e) => startCam(e.target.value));
  document.getElementById("ci-manual").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = document.getElementById("ci-code");
    const raw = inp.value.trim();
    if (!raw) return;
    if (raw.startsWith("WTC2027|")) onCode(raw);
    else if (/^WTC27-[A-Z0-9]{6}$/i.test(raw)) { const info = { id: raw, act, method: "manual", raw }; handle(Checkin.mark(info), info); }
    else if (raw.length >= 2) search(raw);
    inp.value = "";
    inp.focus();
  });
  window.addEventListener("storage", (e) => { if (e.key === "wtc27_regs" || e.key === "wtc27_ci") renderStats(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopCam(); });
  renderStats();
});
