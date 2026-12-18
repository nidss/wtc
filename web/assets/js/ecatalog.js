/* =========================================================
   WTC 2027 - E-Catalog แนะนำคู่ธุรกิจ
   - หน้าแคตตาล็อกสร้างจากข้อมูล Business Networking (บริษัทตัวอย่าง + โปรไฟล์ที่ผู้ลงทะเบียนสร้าง)
   - ใช้ได้ 2 ที่: การ์ดหน้าแรก (#ec-home) และหน้าอ่านเต็ม e-catalog.html (#ec-book)
   - ขนาดตัวอักษรในหน้าใช้หน่วย cqw จึงย่อ / ขยายตามความกว้างหน้าได้ทุกจอ
   ========================================================= */
const ECatalog = (() => {
  const T = {
    title: { th: "แคตตาล็อกคู่ธุรกิจ", en: "Business Partners Catalog", zh: "商业伙伴名录" },
    sub: { th: "ผู้ประกอบการมันสำปะหลังไทยและผู้นำเข้าทั่วโลก", en: "Thai tapioca suppliers and global buyers", zh: "泰国木薯企业与全球采购商" },
    date: { th: "14 - 16 มีนาคม 2570 · กรุงเทพมหานคร", en: "14 - 16 March 2027 · Bangkok", zh: "2027 年 3 月 14 日 - 16 日 · 曼谷" },
    companies: { th: "บริษัท", en: "Companies", zh: "家企业" },
    countries: { th: "ประเทศ", en: "Countries", zh: "个国家" },
    pages: { th: "หน้า", en: "Pages", zh: "页" },
    g1: { th: "ผู้ผลิตและผู้ส่งออกไทย", en: "Thai Suppliers & Exporters", zh: "泰国生产商与出口商" },
    g1d: { th: "ผู้ผลิตแป้งมัน มันเส้น มันอัดเม็ด สาคู และผลิตภัณฑ์แปรรูป พร้อมส่งออกสู่ตลาดโลก", en: "Producers of starch, chips, pellets, sago and processed products, ready to export worldwide", zh: "淀粉、木薯片、木薯颗粒、西米及加工产品生产商，面向全球出口" },
    g2: { th: "ผู้นำเข้าต่างประเทศ", en: "International Buyers", zh: "海外采购商" },
    g2d: { th: "ผู้ซื้อจากอุตสาหกรรมอาหาร อาหารสัตว์ กระดาษ สิ่งทอ พลังงาน และวัสดุชีวภาพ", en: "Buyers from food, feed, paper, textile, energy and bio-material industries", zh: "来自食品、饲料、造纸、纺织、能源与生物材料行业的采购商" },
    about: { th: "เกี่ยวกับบริษัท", en: "About", zh: "公司简介" },
    products: { th: "สินค้า", en: "Products", zh: "产品" },
    use: { th: "อุตสาหกรรมที่ใช้งาน", en: "End-use", zh: "应用行业" },
    founded: { th: "ก่อตั้ง", en: "Founded", zh: "成立" },
    staff: { th: "พนักงาน", en: "Employees", zh: "员工" },
    capSell: { th: "กำลังการผลิต", en: "Capacity", zh: "产能" },
    capBuy: { th: "ความต้องการซื้อ", en: "Purchase volume", zh: "采购量" },
    certs: { th: "มาตรฐาน", en: "Certifications", zh: "认证" },
    markets: { th: "ตลาดหลัก", en: "Main markets", zh: "主要市场" },
    langs: { th: "ภาษาที่ใช้เจรจา", en: "Languages", zh: "洽谈语言" },
    contact: { th: "ผู้ติดต่อ", en: "Contact", zh: "联系人" },
    meet: { th: "ดูโปรไฟล์และขอนัดหมาย", en: "View profile & request a meeting", zh: "查看简介并预约洽谈" },
    backT: { th: "พบคู่ค้าตัวจริงในวันงาน", en: "Meet your partners in person", zh: "在大会现场与伙伴面对面" },
    backD: { th: "Business Networking · วันที่ 15 มีนาคม 2570 · 13:30 - 16:30 น. พร้อมล่ามประจำโต๊ะ สร้างโปรไฟล์ธุรกิจและขอนัดหมายล่วงหน้าได้ที่เว็บไซต์", en: "Business Networking · 15 March 2027 · 13:30 - 16:30 with table interpreters. Create a business profile and book meetings in advance on the website.", zh: "商务对接会 · 2027 年 3 月 15 日 13:30 - 16:30，每桌配备翻译。可在网站提前创建企业简介并预约洽谈。" },
    sample: { th: "* ข้อมูลและรูปภาพตัวอย่างเพื่อสาธิตระบบ", en: "* Sample data and images for demonstration", zh: "* 示例数据与图片，仅供演示" },
    page: { th: "หน้า", en: "Page", zh: "第" },
  };
  const L = (arr, id) => tr(arr.find((o) => o.id === id) || { th: id });
  const IMG = "assets/img/products/";

  /* ---------- ข้อมูล: บริษัทตัวอย่าง + โปรไฟล์ที่สร้างผ่านระบบ ---------- */
  function profiles() {
    const regs = Store.regs();
    const mine = Store.bn().map((p) => {
      const r = regs.find((x) => x.id === p.reg) || {};
      return { ...p, org: r.org || "-", country: r.country || "-", roles: r.role || [], products: r.products || [], langs: p.langs || [],
        use: r.downstream || [], web: r.website || "", about: r.companyDesc || "", contact: r.first ? `${fullName(r)}${r.position ? " · " + r.position : ""}` : "", mine: true };
    }).filter((p) => p.org !== "-");
    return [...mine, ...SAMPLE_BN];
  }
  const isThai = (p) => p.country === "Thailand";
  function heroImg(p) {
    const k = p.products.find((x) => PRODUCT_IMG[x]) || (p.use || []).find((x) => USE_IMG[x]);
    return k ? IMG + (PRODUCT_IMG[k] || USE_IMG[k]) + ".webp" : IMG + "native-starch.webp";
  }
  function gallery(p) {
    const all = [...p.products.filter((x) => PRODUCT_IMG[x]).map((x) => ({ src: IMG + PRODUCT_IMG[x] + ".webp", cap: L(PRODUCTS, x) })),
      ...(p.use || []).filter((x) => USE_IMG[x]).map((x) => ({ src: IMG + USE_IMG[x] + ".webp", cap: L(DOWNSTREAM, x) }))];
    const seen = new Set([heroImg(p)]);
    return all.filter((g) => !seen.has(g.src) && seen.add(g.src)).slice(0, 3);
  }
  function logo(p) {
    if (p.logo) return `<img src="assets/img/companies/${esc(p.logo)}" alt="">`;
    return `<b>${esc(p.org.replace(/[^A-Za-z0-9฀-๿]/g, "").slice(0, 2).toUpperCase())}</b>`;
  }

  /* ---------- หน้าแต่ละแบบ ---------- */
  const frame = (cls, body, n, total, label) => `<article class="ec-page ${cls}" data-n="${n}">
    <div class="ec-in">${body}</div>
    ${label ? `<div class="ec-foot"><span>WTC 2027 · E-CATALOG</span><span>${esc(label)}</span><span>${n} / ${total}</span></div>` : ""}</article>`;

  function cover(stats) {
    return `<div class="ec-cover-bg" aria-hidden="true"><img src="assets/img/hero-art.webp" alt=""></div>
      <div class="ec-cover-top"><img src="assets/img/logo-moc.png" alt=""><i></i><img src="assets/img/logo-dft.png" alt=""></div>
      <div class="ec-cover-body">
        <div class="ec-k">E-CATALOG</div>
        <h2>World Tapioca<br>Conference 2027</h2>
        <div class="ec-rule"></div>
        <h3>${esc(tr(T.title))}</h3>
        <p>${esc(tr(T.sub))}</p>
      </div>
      <div class="ec-cover-stats">
        <div><b>${stats.companies}</b><span>${esc(tr(T.companies))}</span></div>
        <div><b>${stats.countries}</b><span>${esc(tr(T.countries))}</span></div>
        <div><b>${stats.pages}</b><span>${esc(tr(T.pages))}</span></div>
      </div>
      <div class="ec-cover-date">${esc(tr(T.date))}</div>`;
  }
  function divider(g) {
    return `<div class="ec-div-no">${g.no}</div>
      <div class="ec-div-body"><div class="ec-k">${esc(g.count)} ${esc(tr(T.companies))}</div><h2>${esc(tr(g.title))}</h2><p>${esc(tr(g.desc))}</p></div>
      <div class="ec-div-imgs">${g.imgs.map((s) => `<img src="${s}" alt="">`).join("")}</div>`;
  }
  function company(p) {
    const imp = p.roles.includes("importer") && !isThai(p);
    const facts = [
      p.founded && [tr(T.founded), String(p.founded)],
      p.staff && [tr(T.staff), p.staff],
      p.volume && [tr(imp ? T.capBuy : T.capSell), p.volume],
      p.certs && p.certs.length && [tr(T.certs), p.certs.join(" · ")],
      p.markets && [tr(T.markets), p.markets],
      p.langs && p.langs.length && [tr(T.langs), p.langs.map((l) => L(LANGS_SPOKEN, l)).join(", ")],
    ].filter(Boolean);
    const gal = gallery(p);
    return `<header class="ec-co-head">
        <div class="ec-logo">${logo(p)}</div>
        <div><h2>${esc(p.org)}</h2>
          <div class="ec-co-meta">${lc("map-pin")} ${esc(p.country)}${p.roles.map((r) => `<span>${esc(L(BIZ_ROLES, r))}</span>`).join("")}</div></div>
      </header>
      <div class="ec-hero"><img src="${heroImg(p)}" alt=""><div class="ec-tags">${p.products.map((x) => `<span>${esc(L(PRODUCTS, x))}</span>`).join("")}</div></div>
      <div class="ec-cols">
        <div>
          <h4>${esc(tr(T.about))}</h4>
          <p class="ec-desc">${esc(p.desc || p.about || "-")}</p>
          ${(p.use || []).length ? `<h4>${esc(tr(T.use))}</h4><p class="ec-use">${p.use.map((u) => esc(L(DOWNSTREAM, u))).join(" · ")}</p>` : ""}
          ${gal.length ? `<div class="ec-gal">${gal.map((g) => `<figure><img src="${g.src}" alt=""><figcaption>${esc(g.cap)}</figcaption></figure>`).join("")}</div>` : ""}
        </div>
        <dl class="ec-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      </div>
      <div class="ec-contact">
        ${p.contact ? `<span>${lc("user")} ${esc(p.contact)}</span>` : ""}
        ${p.web ? `<span>${lc("globe")} ${esc(p.web)}</span>` : ""}
        <a class="no-print" href="networking.html?c=${encodeURIComponent(p.id)}">${esc(tr(T.meet))} ${lc("arrow-right")}</a>
      </div>`;
  }
  function back() {
    return `<div class="ec-cover-bg" aria-hidden="true"><img src="assets/img/hero-art.webp" alt=""></div>
      <div class="ec-back">
        <div class="ec-k">Business Networking</div>
        <h2>${esc(tr(T.backT))}</h2>
        <p>${esc(tr(T.backD))}</p>
        <div class="ec-back-contact">
          <span>${lc("globe")} nidss.github.io/wtc</span>
          <span>${lc("phone")} ${esc(WTC_CONFIG.phone)}</span>
          <span>${lc("mail")} ${esc(WTC_CONFIG.email)}</span>
        </div>
        <small>${esc(tr(T.sample))}</small>
      </div>
      <div class="ec-cover-top bottom"><img src="assets/img/logo-moc.png" alt=""><i></i><img src="assets/img/logo-dft.png" alt=""></div>`;
  }

  /* ---------- ประกอบเล่ม ---------- */
  function build() {
    const all = profiles();
    const thai = all.filter(isThai), intl = all.filter((p) => !isThai(p));
    const groups = [
      { no: "01", title: T.g1, desc: T.g1d, list: thai, imgs: ["native-starch", "chips", "sago"].map((k) => IMG + k + ".webp") },
      { no: "02", title: T.g2, desc: T.g2d, list: intl, imgs: ["bubble-tea", "paper", "bioplastic"].map((k) => IMG + k + ".webp") },
    ].filter((g) => g.list.length);
    // เลขหน้า: 1 ปก · แต่ละหมวด = หน้าคั่น + หน้าบริษัท · ท้ายเล่ม = ปกหลัง (ไม่มีสารบัญ)
    let n = 2;
    groups.forEach((g) => { g.page = n++; g.count = g.list.length; g.items = g.list.map((p) => ({ p, page: n++ })); });
    const total = n;
    const stats = { companies: all.length, countries: new Set(all.map((p) => p.country)).size, pages: total };
    const pages = [frame("ec-cover", cover(stats), 1, total)];
    groups.forEach((g) => {
      pages.push(frame("ec-divider", divider(g), g.page, total));
      g.items.forEach((it) => pages.push(frame("ec-company", company(it.p), it.page, total, tr(g.title))));
    });
    pages.push(frame("ec-cover ec-backcover", back(), total, total));
    return { pages, total, stats };
  }

  /* ---------- การ์ดหน้าแรก ---------- */
  function home(el) {
    const { pages, stats } = build();
    el.querySelector(".ec-thumb").innerHTML = pages[0];
    el.querySelector("[data-ec-stats]").innerHTML = [
      [stats.companies, T.companies], [stats.countries, T.countries], [stats.pages, T.pages],
    ].map(([v, k]) => `<div><b>${v}</b><span>${esc(tr(k))}</span></div>`).join("");
  }

  /* ---------- หน้าอ่านเต็ม: เปิดแบบนิตยสาร ลากหน้าเพื่อพลิก ---------- */
  // จอกว้าง = เปิดเป็นคู่หน้า (ปกหน้าอยู่ขวาเดี่ยว) · จอแคบ = ทีละหน้า
  // การพลิกทุกแบบคือ "พลิกไปข้างหน้าจาก spread a ไป a+1" ที่ความคืบหน้า p (0..1); ย้อนกลับ = เล่น p จาก 1 ไป 0
  let pages = [], total = 1, spreads = [], si = 0, dbl = false, pw = 0, busy = false;
  const $ = (id) => document.getElementById(id);
  const pageHtml = (n) => (n ? pages[n - 1] : "");
  const spreadOf = (n) => Math.max(0, spreads.findIndex((s) => s.l === n || s.r === n));
  const curPage = () => spreads[si].l || spreads[si].r;

  function layout() {
    const book = $("ec-book");
    dbl = innerWidth >= 900;
    const bar = document.querySelector(".ec-bar");
    const availH = Math.max(360, innerHeight - (bar ? bar.offsetHeight : 60) - 150);
    const availW = book.clientWidth;
    pw = Math.floor(Math.min(dbl ? availW / 2 : availW, availH / 1.414));
    spreads = [];
    if (dbl) {
      spreads.push({ l: 0, r: 1 });
      for (let i = 2; i <= total; i += 2) spreads.push({ l: i, r: i + 1 <= total ? i + 1 : 0 });
    } else {
      for (let i = 1; i <= total; i++) spreads.push({ l: 0, r: i });
    }
    const sp = book.querySelector(".ec-spread");
    sp.classList.toggle("dbl", dbl);
    sp.style.setProperty("--pw", pw + "px");
  }
  function fill(el, n) {
    el.innerHTML = pageHtml(n);
    el.dataset.n = n || "";
    el.classList.toggle("empty", !n);
    if (n && typeof hydrateFiles === "function") hydrateFiles(el);
  }
  function show() {
    const sp = $("ec-book").querySelector(".ec-spread");
    const s = spreads[si];
    fill(sp.querySelector(".ec-slot.l"), s.l);
    fill(sp.querySelector(".ec-slot.r"), s.r);
    sp.querySelector(".ec-leaf").hidden = true;
    sp.classList.toggle("closed-front", dbl && !s.l);
    sp.classList.toggle("closed-back", dbl && !s.r);
    const n = curPage();
    $("ec-num").value = n;
    $("ec-prev").disabled = si <= 0;
    $("ec-next").disabled = si >= spreads.length - 1;
    $("ec-cap").textContent = `${tr(T.page)} ${s.l && s.r ? `${s.l}–${s.r}` : s.l || s.r} / ${total}`;
    history.replaceState(null, "", n > 1 ? `#p=${n}` : location.pathname + location.search);
  }
  // เตรียมใบที่กำลังพลิกจาก spread a ไป a+1
  function setupTurn(a) {
    const sp = $("ec-book").querySelector(".ec-spread");
    const A = spreads[a], B = spreads[a + 1];
    fill(sp.querySelector(".ec-slot.l"), A.l);
    fill(sp.querySelector(".ec-slot.r"), B.r);
    const leaf = sp.querySelector(".ec-leaf");
    fill(leaf.querySelector(".front"), A.r);
    fill(leaf.querySelector(".back"), dbl ? B.l : 0);
    leaf.style.transition = "none";
    leaf.hidden = false;
    sp.classList.toggle("closed-front", dbl && !A.l);
    sp.classList.toggle("closed-back", dbl && !B.r);
    return leaf;
  }
  function setP(leaf, p) {
    leaf.style.setProperty("--p", p.toFixed(3));
    leaf.style.transform = `rotateY(${-180 * p}deg)`;
  }
  // เล่นแอนิเมชันจาก p ปัจจุบันไปยัง target แล้วจบที่ spread ปลายทาง
  function finishTurn(leaf, a, target, done) {
    busy = true;
    const from = parseFloat(leaf.style.getPropertyValue("--p")) || 0;
    const dur = Math.max(180, Math.abs(target - from) * 620);
    leaf.style.transition = `transform ${dur}ms cubic-bezier(.3,.7,.3,1)`;
    requestAnimationFrame(() => setP(leaf, target));
    let ended = false;
    const end = () => {
      if (ended) return; ended = true;
      busy = false;
      si = target >= 1 ? a + 1 : a;
      show();
      done && done();
    };
    leaf.addEventListener("transitionend", end, { once: true });
    setTimeout(end, dur + 120);
  }
  function turn(dir) {
    if (busy) return;
    if (dir > 0 && si < spreads.length - 1) {
      const leaf = setupTurn(si); setP(leaf, 0); leaf.offsetWidth; finishTurn(leaf, si, 1);
    } else if (dir < 0 && si > 0) {
      const a = si - 1, leaf = setupTurn(a); setP(leaf, 1); leaf.offsetWidth; finishTurn(leaf, a, 0);
    }
  }
  function goPage(n) {
    n = Math.min(Math.max(1, n | 0), total);
    const to = spreadOf(n);
    if (to === si) return show();
    if (Math.abs(to - si) === 1) return turn(to - si);
    si = to; show();
  }

  function zoom(n) {
    const box = $("ec-zoom");
    if (n < 1 || n > total) return;
    box.dataset.n = n;
    const zp = box.querySelector(".ec-zoom-page");
    zp.innerHTML = pageHtml(n);
    if (typeof hydrateFiles === "function") hydrateFiles(zp);
    box.querySelector(".ec-zoom-n").textContent = `${tr(T.page)} ${n} / ${total}`;
    box.querySelector("[data-zp]").disabled = n <= 1;
    box.querySelector("[data-zn]").disabled = n >= total;
    box.classList.add("on");
    box.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function unzoom() {
    const box = $("ec-zoom");
    box.classList.remove("on");
    box.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    si = spreadOf(+box.dataset.n || curPage());
    show();
  }

  function render(keep) {
    const b = build();
    pages = b.pages; total = b.total;
    const book = $("ec-book");
    book.innerHTML = `<div class="ec-stage no-print"><div class="ec-spread">
        <div class="ec-slot l"></div><div class="ec-slot r"></div>
        <div class="ec-leaf" hidden><div class="ec-face front"></div><div class="ec-face back"></div></div>
      </div></div>
      <div class="ec-cap no-print" id="ec-cap"></div>
      <div class="ec-print-all">${pages.map((p) => `<div class="ec-sheet">${p}</div>`).join("")}</div>`;
    if (typeof hydrateFiles === "function") hydrateFiles(book.querySelector(".ec-print-all"));
    $("ec-total").textContent = total;
    layout();
    si = spreadOf(keep || 1);
    show();
    bindDrag(book.querySelector(".ec-spread"));
  }

  // ลากด้วยเมาส์/นิ้ว: ลากไปซ้าย = หน้าถัดไป, ลากไปขวา = หน้าก่อน
  let lastDrag = 0;
  function bindDrag(sp) {
    let st = null;
    sp.addEventListener("pointerdown", (e) => {
      if (busy || e.button > 0 || e.target.closest("a, button")) return;
      st = { x: e.clientX, y: e.clientY, t: performance.now(), dir: 0, leaf: null, a: 0, id: e.pointerId };
    });
    sp.addEventListener("pointermove", (e) => {
      if (!st || e.pointerId !== st.id) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.dir) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 12) st = null; return; }
        st.dir = dx < 0 ? 1 : -1;
        if (st.dir > 0 && si >= spreads.length - 1) { st = null; return; }
        if (st.dir < 0 && si <= 0) { st = null; return; }
        st.a = st.dir > 0 ? si : si - 1;
        st.leaf = setupTurn(st.a);
        sp.setPointerCapture(e.pointerId);
        sp.classList.add("dragging");
      }
      const W = dbl ? pw * 1.8 : pw * 1.1;
      const p = st.dir > 0 ? Math.min(1, Math.max(0, -dx / W)) : 1 - Math.min(1, Math.max(0, dx / W));
      st.p = p; st.vx = dx / Math.max(1, performance.now() - st.t);
      setP(st.leaf, p);
    });
    const up = (e) => {
      if (!st || e.pointerId !== st.id) return;
      const s = st; st = null;
      sp.classList.remove("dragging");
      if (!s.dir) return;
      lastDrag = Date.now();
      const fast = Math.abs(s.vx) > 0.6;
      let target;
      if (s.dir > 0) target = s.p > 0.35 || (fast && s.vx < 0) ? 1 : 0;
      else target = s.p < 0.65 || (fast && s.vx > 0) ? 0 : 1;
      finishTurn(s.leaf, s.a, target);
    };
    sp.addEventListener("pointerup", up);
    sp.addEventListener("pointercancel", up);
  }

  function initBook() {
    const m = location.hash.match(/p=(\d+)/);
    render(m ? +m[1] : 1);
    $("ec-prev").addEventListener("click", () => turn(-1));
    $("ec-next").addEventListener("click", () => turn(1));
    $("ec-form").addEventListener("submit", (e) => { e.preventDefault(); goPage(+$("ec-num").value || 1); });
    $("ec-print").addEventListener("click", () => print());
    const book = $("ec-book");
    book.addEventListener("click", (e) => {
      if (Date.now() - lastDrag < 350 || busy) return;
      if (e.target.closest("a")) return;
      const slot = e.target.closest(".ec-slot:not(.empty)");
      if (slot) zoom(+slot.dataset.n);
    });
    const box = $("ec-zoom");
    box.addEventListener("click", (e) => {
      const n = +box.dataset.n;
      if (e.target.closest("[data-zp]")) return zoom(n - 1);
      if (e.target.closest("[data-zn]")) return zoom(n + 1);
      if (e.target.closest("[data-zc]") || e.target === box) return unzoom();
    });
    document.addEventListener("keydown", (e) => {
      if (e.target.matches("input")) return;
      const open = box.classList.contains("on");
      if (e.key === "Escape" && open) unzoom();
      if (e.key === "ArrowRight") open ? zoom(+box.dataset.n + 1) : turn(1);
      if (e.key === "ArrowLeft") open ? zoom(+box.dataset.n - 1) : turn(-1);
    });
    let rz;
    addEventListener("resize", () => {
      clearTimeout(rz);
      rz = setTimeout(() => { if (busy) return; const keep = curPage(); layout(); si = spreadOf(keep); show(); }, 150);
    });
    onLang(() => render(curPage()));
  }

  return { build, home, initBook };
})();
