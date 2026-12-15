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
  const ic = { ok: "✓", dup: "!", err: "✕", warn: "?", idle: "⌁" }[kind];
  el.innerHTML = `<div class="ci-res-ic" aria-hidden="true">${ic}</div><div><h2>${esc(title)}</h2>${html}${extra}</div>`;
}
const personHtml = (r) => `<p class="ci-name">${esc(fullName(r))}</p><p>${esc(r.position || "")} · ${esc(r.org)}</p>
  <p><span class="badge">${esc(r.id)}</span> <span class="badge g">${esc(r.country)}</span> <span class="badge">${esc((PARTICIPANT_TYPES.find((o) => o.id === r.type) || {}).th || "")}</span></p>`;

function handle(res, payloadInfo) {
  pending = null;
  if (res.code === "ok") {
    beep(true);
    showResult("ok", "เช็กอินสำเร็จ", personHtml(res.r) + `<p class="hint">${esc(actName(act))} · ${esc(new Date(res.at).toLocaleTimeString("th-TH"))}</p>`);
  } else if (res.code === "dup") {
    beep(false);
    showResult("dup", "เช็กอินไปแล้ว", personHtml(res.r) + `<p class="hint">เช็กอินกิจกรรมนี้เมื่อ ${esc(fmtDate(res.at))}</p>`);
  } else if (res.code === "notreg") {
    beep(false);
    pending = payloadInfo;
    showResult("warn", "ไม่ได้ลงทะเบียนกิจกรรมนี้", personHtml(res.r) + `<p class="hint">ลงทะเบียนไว้: ${esc(res.r.acts.map(actName).join(", "))}</p>`,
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
  const reg = regs.filter((r) => r.acts.includes(act));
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
  act = Store.get("wtc27_ci_act", PUBLIC_ACTS[0].id);
  if (!PUBLIC_ACTS.some((a) => a.id === act)) act = PUBLIC_ACTS[0].id;
  sel.innerHTML = PUBLIC_ACTS.map((a) => `<option value="${a.id}" ${a.id === act ? "selected" : ""}>วันที่ ${a.day} · ${esc(actName(a.id))}</option>`).join("");
  sel.addEventListener("change", () => { act = sel.value; Store.set("wtc27_ci_act", act); showResult("idle", "พร้อมสแกน", `<p>${esc(actName(act))}</p>`); renderStats(); });
  document.getElementById("ci-cam-btn").addEventListener("click", () => (stream ? stopCam() : startCam()));
  document.getElementById("ci-cam-sel").addEventListener("change", (e) => startCam(e.target.value));
  document.getElementById("ci-manual").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = document.getElementById("ci-code");
    const raw = inp.value.trim();
    if (!raw) return;
    if (raw.startsWith("WTC2027|")) onCode(raw);
    else { const info = { id: raw, act, method: "manual", raw }; handle(Checkin.mark(info), info); }
    inp.value = "";
    inp.focus();
  });
  window.addEventListener("storage", (e) => { if (e.key === "wtc27_regs" || e.key === "wtc27_ci") renderStats(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopCam(); });
  renderStats();
});
