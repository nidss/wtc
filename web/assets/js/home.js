/* =========================================================
   WTC 2027 - หน้าแรก
   ========================================================= */
let activeDay = HOME_AGENDA[0].day;
let activeBooth = null;

/* การ์ดกว้าง 2 ช่อง (พิธีเปิด + ศึกษาดูงาน) ให้ 6 กิจกรรมเต็มกริด 4 คอลัมน์พอดี 2 แถว */
const ACT_WIDE = [];
const INVITE_LBL = { th: "เฉพาะผู้ได้รับเชิญ", en: "By invitation", zh: "仅限受邀嘉宾" };

function renderActs() {
  const dayLbl = { th: "วันที่", en: "Day", zh: "第" };
  const dayEnd = { th: "", en: "", zh: "天" };
  const paxLbl = { th: "ผู้เข้าร่วมไม่น้อยกว่า", en: "Participants:", zh: "参与人数不少于" };
  const paxEnd = { th: " คน", en: "+", zh: " 人" };
  document.getElementById("acts").innerHTML = HOME_ACTS.map((a) => `
    <article class="act reveal in ${a.wide || ACT_WIDE.includes(a.id) ? "wide" : ""}">
      <div class="act-icon">${icon(a.icon)}</div>
      <div class="day">${tr(dayLbl)} ${a.day}${tr(dayEnd)} · ${dayDate(a.day)}</div>
      ${a.vip ? `<span class="act-invite">${tr(INVITE_LBL)}</span>` : ""}
      <h3>${tr(a)}</h3>
      <p>${tr(a.desc)}</p>
      <div class="pax">${tr(paxLbl)} ${a.pax}${tr(paxEnd)}</div>
    </article>`).join("");
}

function renderAgenda() {
  const tabs = document.getElementById("agenda-tabs");
  tabs.innerHTML = HOME_AGENDA.map((d) => `
    <button class="tab ${d.day === activeDay ? "on" : ""}" role="tab" aria-selected="${d.day === activeDay}" data-day="${d.day}">
      <b>${tr(d.title)}</b><small>${dayDate(d.day, true)} · ${tr(d.sub)}</small>
    </button>`).join("");
  tabs.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { activeDay = +b.dataset.day; renderAgenda(); }));

  document.getElementById("agenda-panels").innerHTML = HOME_AGENDA.map((d) => `
    <div class="timeline day-panel ${d.day === activeDay ? "on" : ""}" data-title="${esc(tr(d.title))} - ${esc(tr(d.sub))}">
      ${VENUES[d.day] ? `<div class="tl-venue">${lc("calendar")} ${esc(dayDate(d.day, true))} ${lc("map-pin")} ${esc(tr(VENUES[d.day]))}</div>` : ""}
      ${d.items.map((it) => `
        <div class="tl-item">
          <div class="tl-time">${it.time === "All day" ? tr({ th: "ตลอดวัน", en: "All day", zh: "全天" }) : it.time}</div>
          <div><h4>${tr(it.t)}${(it.vip || d.vip) && it.tag === "event" ? ` <span class="tl-invite">${tr(INVITE_LBL)}</span>` : ""}</h4>${it.room ? `<div class="tl-room">${lc("map-pin")} ${esc(tr(it.room))}</div>` : ""}${/breakout/i.test((it.t && it.t.en) || "")
            ? `<div class="tl-rooms">${BREAKOUTS.map((r) => `<span><i>${r.id}</i>${esc(tr(r.t))}</span>`).join("")}</div>`
            : tr(it.d) ? `<p>${tr(it.d)}</p>` : ""}</div>
          <span class="tl-tag ${it.tag === "event" || it.tag === "bn" ? "gold" : ""}">${tr(AGENDA_TAGS[it.tag])}</span>
        </div>`).join("")}
    </div>`).join("");
}

function renderZones() {
  document.getElementById("zones").innerHTML = ZONES.map((z) => `
    <div class="zone ${z.cls} reveal in" data-n="${z.n}">
      <div class="zl">${tr(z.label)}</div>
      <h3>${tr(z.title)}</h3>
      <ul>${z.items[LANG].map((i) => `<li>${i}</li>`).join("")}</ul>
    </div>`).join("");
}

// ผังนิทรรศการแบบ SVG
function renderMap() {
  const L = (o) => esc(tr(o));
  const zoneCol = { 1: "#0f6b5b", 2: "#1a47c4", 3: "#5b3fb0" };
  const booth = (code, x, y, w = 70, h = 50) => {
    const z = code[0] === "U" ? 1 : code[0] === "M" ? 2 : 3;
    const on = activeBooth === code;
    return `<g class="booth" data-code="${code}">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${on ? "#dcb866" : zoneCol[z]}" opacity="${on ? 1 : 0.88}"/>
      <text x="${x + w / 2}" y="${h > 60 ? y + 24 : y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="${on ? "#061440" : "#fff"}" font-family="Oswald">${code}</text>
    </g>`;
  };
  const up = ["U1", "U2", "U3", "U4", "U5", "U6", "U7", "U8"].map((c, i) => booth(c, 30 + (i % 2) * 80, 70 + Math.floor(i / 2) * 62)).join("")
    + booth("U9", 30, 318, 150, 50);
  const mid = ["M1", "M2", "M3"].map((c, i) => booth(c, 230 + i * 80, 70)).join("") + booth("M4", 230, 150, 230, 110);
  const down = ["D1", "D2", "D3", "D4", "D5"].map((c, i) => booth(c, 510 + (i % 2) * 80, 70 + Math.floor(i / 2) * 62)).join("")
    + booth("D6", 590, 194, 70, 50);

  document.getElementById("floor-map").innerHTML = `
  <svg viewBox="0 0 690 440" role="img" aria-label="Exhibition floor map">
    <rect x="4" y="4" width="682" height="432" rx="14" fill="#f4f6fc" stroke="#c9a24a" stroke-width="2"/>
    <rect x="18" y="20" width="184" height="360" rx="10" fill="#0f6b5b" opacity=".08"/>
    <rect x="218" y="20" width="254" height="360" rx="10" fill="#1a47c4" opacity=".08"/>
    <rect x="488" y="20" width="184" height="360" rx="10" fill="#5b3fb0" opacity=".08"/>
    <text x="110" y="48" text-anchor="middle" font-size="15" font-weight="600" fill="#0f6b5b">${L(ZONES[0].label)}</text>
    <text x="345" y="48" text-anchor="middle" font-size="15" font-weight="600" fill="#1a47c4">${L(ZONES[1].label)}</text>
    <text x="580" y="48" text-anchor="middle" font-size="15" font-weight="600" fill="#5b3fb0">${L(ZONES[2].label)}</text>
    ${up}${mid}${down}
    <text x="345" y="222" text-anchor="middle" font-size="13" fill="#fff" pointer-events="none">${L({ th: "เวทีสาธิตอาหาร", en: "Cooking Stage", zh: "烹饪舞台" })}</text>
    <rect x="230" y="280" width="230" height="44" rx="8" fill="#fff" stroke="#c9a24a" stroke-dasharray="5 4"/>
    <text x="345" y="307" text-anchor="middle" font-size="13" fill="#7d5d1c">${L({ th: "พื้นที่ชิมอาหาร / Seamless Experience", en: "Tasting Area / Seamless Experience", zh: "试吃区 / 沉浸式体验" })}</text>
    <rect x="510" y="318" width="150" height="50" rx="6" fill="#fff" stroke="#5b3fb0"/>
    <text x="585" y="348" text-anchor="middle" font-size="12" fill="#5b3fb0">${L({ th: "ห้องเก็บอุปกรณ์", en: "Storage", zh: "储物室" })}</text>
    <rect x="270" y="396" width="150" height="34" rx="17" fill="#061440"/>
    <text x="345" y="418" text-anchor="middle" font-size="13" fill="#ecd290">${L({ th: "ทางเข้า / ลงทะเบียน", en: "Entrance / Registration", zh: "入口 / 签到" })}</text>
    <path d="M345 392 v-60" stroke="#c9a24a" stroke-width="2" marker-end="url(#arr)"/>
    <defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#c9a24a"/></marker></defs>
  </svg>`;
  document.querySelectorAll("#floor-map .booth").forEach((g) => g.addEventListener("click", () => {
    activeBooth = activeBooth === g.dataset.code ? null : g.dataset.code;
    renderMap(); renderExhibitors();
    const row = document.querySelector(`.ex-row[data-code="${activeBooth}"]`);
    if (row) row.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }));
}

function renderExhibitors() {
  const zoneName = (n) => tr(ZONES[n - 1].label);
  document.getElementById("exhibitors").innerHTML = EXHIBITORS.map((e) => `
    <div class="ex-row ${activeBooth === e.code ? "hl" : ""}" data-code="${e.code}">
      <span class="ex-code">${e.code}</span>
      <div><div>${esc(LANG === "th" ? e.th : e.en)}</div><small class="hint">${zoneName(e.zone)}</small></div>
    </div>`).join("");
}

function renderNews() {
  // หน้าแรกแสดง 3 ข่าวแรกตามลำดับที่เจ้าหน้าที่จัดใน CMS
  document.getElementById("news-list").innerHTML = NEWS.slice(0, 3).map((n) => `
    <article class="news-card reveal in">
      <div class="news-thumb">
        ${n.coverFile ? `<img data-file="${esc(n.coverFile)}" alt="" width="1280" height="720">` : `<img src="assets/img/news/${esc(n.cover || "registration.webp")}" alt="" width="1280" height="720" loading="lazy">`}
        <span class="cat">${tr(n.cat)}</span>
      </div>
      <div class="news-body">
        <time>${new Date(n.date).toLocaleDateString(LANG === "th" ? "th-TH" : LANG === "zh" ? "zh-CN" : "en-GB", { dateStyle: "long" })}</time>
        <h4>${tr(n.t)}</h4>
        <p>${tr(n.d)}</p>
        ${n.cms ? "" : `<span class="hint">${tr({ th: "* ข่าวตัวอย่าง", en: "* Sample news", zh: "* 示例新闻" })}</span>`}
      </div>
    </article>`).join("");
  hydrateFiles(document.getElementById("news-list"));
}

function renderPartners() {
  document.getElementById("partners-list").innerHTML = PARTNERS.map((p) =>
    `<span class="partner ${p.host ? "host" : ""}">${esc(tr(p))}</span>`).join("");
}

function startCountdown() {
  const target = new Date(WTC_CONFIG.eventStart).getTime();
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    let diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    document.getElementById("cd-d").textContent = d;
    document.getElementById("cd-h").textContent = pad(h);
    document.getElementById("cd-m").textContent = pad(m);
    document.getElementById("cd-s").textContent = pad(s);
  };
  tick();
  setInterval(tick, 1000);
}

// ดาวน์โหลด PDF ผ่านหน้าต่างพิมพ์ของเบราว์เซอร์ (เลือก "Save as PDF")
function printSection(cls) {
  document.body.classList.add(cls);
  const done = () => { document.body.classList.remove(cls); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(done, 1500);
}

function renderAll() {
  renderActs(); renderAgenda(); renderZones(); renderMap(); renderExhibitors(); renderNews(); renderPartners();
  const ec = document.getElementById("ec-home");
  if (ec) ECatalog.home(ec);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("hero-art").innerHTML = heroLeaf();
  document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  initPage({ active: "home" });
  renderAll();
  onLang(renderAll);
  startCountdown();
  scrollAnimations();
  document.getElementById("agenda-pdf").addEventListener("click", () => printSection("print-agenda"));
  document.getElementById("map-pdf").addEventListener("click", () => printSection("print-map"));
});

/* เอฟเฟกต์ช่องเรืองแสงตามเมาส์ ใช้กับทุก section ใต้ hero
   section พื้นเข้มใช้สีทอง ส่วนพื้นสว่างใช้สีน้ำเงิน */
(function () {
  if (!window.CursorGrid) return;
  /* ไม่แสดงเส้นตาราง (gridOpacity, maxOpacity, spotlight = 0) เหลือเพียงช่องเรืองแสงจาง ๆ ตามเมาส์ */
  var base = { cellSize: 56, radius: 150, gridOpacity: 0, maxOpacity: 0, spotlight: 0, cellGap: 3, cellRadius: 8, edgeFade: 0.12, intro: false, clickPulse: false,
    /* การ์ดที่ไม่ให้เอฟเฟกต์ทะลุ */
    exclude: '.act, .step, .fact, .obj, .zone, .news-card, .map-card, .exhibitor-list, .tabs button, .btn' };
  var themes = {
    dark: { color: '#dcb866', fillOpacity: 0.14 },
    light: { color: '#1b3fae', fillOpacity: 0.06 },
    gold: { color: '#061440', fillOpacity: 0.08 }
  };
  document.querySelectorAll('main .section, main .cta-band').forEach(function (sec) {
    var theme = sec.classList.contains('section-dark') ? themes.dark
      : sec.classList.contains('cta-band') ? themes.gold : themes.light;
    sec.classList.add('has-cursor-grid');
    window.CursorGrid(sec, Object.assign({}, base, theme));
  });
})();

/* แอนิเมชันตอนเลื่อนลงมาถึงแต่ละส่วน
   data-rv="up|left|right|zoom" กำหนดทิศทางที่องค์ประกอบเลื่อนเข้ามา
   data-rv-stagger ทำให้ลูกแต่ละตัวโผล่ทีละชิ้นต่อเนื่องกัน (ลูกที่สร้างใหม่ภายหลัง เช่น ตอนเปลี่ยนภาษา จะแสดงทันที) */
function scrollAnimations() {
  const main = document.querySelector("main");
  if (!main) return;
  const mark = (sel, type, stagger) => main.querySelectorAll(sel).forEach((el) => {
    el.classList.remove("reveal", "in");
    el.dataset.rv = type;
    if (stagger) el.dataset.rvStagger = "";
  });
  /* หัวข้อของแต่ละส่วน: kicker, หัวข้อ, คำโปรย โผล่ทีละบรรทัด */
  mark(".section-head, #about .about-grid > div:first-child, #networking .bn-grid > div:first-child, .cta-band .container", "up", true);
  /* กลุ่มการ์ด: โผล่ทีละใบ */
  mark(".objectives, .acts, .zones, .news, .steps, .partners", "up", true);
  mark("#about .facts", "right", true);
  mark("#agenda-tabs", "up", true);
  mark("#agenda-panels", "zoom", false);
  mark("#exhibition .map-card", "left", false);
  mark("#exhibition .exhibitor-list", "right", false);

  const els = main.querySelectorAll("[data-rv]");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    els.forEach((e) => e.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  els.forEach((e) => io.observe(e));
}
