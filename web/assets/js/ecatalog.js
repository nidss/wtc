/* =========================================================
   WTC 2027 - E-Catalog แนะนำคู่ธุรกิจ
   - เนื้อหามาจากไฟล์ PDF ที่ทีมออกแบบส่งมา: assets/catalog/WTC-2027-E-Catalog.pdf
   - แต่ละหน้าแปลงเป็นภาพ assets/catalog/pNN.webp (กว้าง 1240px, A4)
     เปลี่ยนเล่มใหม่: วาง PDF ทับไฟล์เดิม แปลงภาพใหม่ แล้วแก้ CATALOG ด้านล่าง (จำนวนหน้า / สถิติ)
   - ใช้ได้ 2 ที่: การ์ดหน้าแรก (#ec-home) และหน้าอ่านเต็ม e-catalog.html (#ec-book)
   ========================================================= */
const ECatalog = (() => {
  const CATALOG = {
    dir: "assets/catalog/",
    pdf: "assets/catalog/WTC-2027-E-Catalog.pdf?v=2",
    pages: 13,
    stats: { companies: 9, countries: 7 },
  };
  const T = {
    companies: { th: "บริษัท", en: "Companies", zh: "家企业" },
    countries: { th: "ประเทศ", en: "Countries", zh: "个国家" },
    pages: { th: "หน้า", en: "Pages", zh: "页" },
    page: { th: "หน้า", en: "Page", zh: "第" },
  };
  const src = (n) => `${CATALOG.dir}p${String(n).padStart(2, "0")}.webp?v=2`; // ?v= เปลี่ยนเมื่ออัปเดตภาพหน้า (กันเบราว์เซอร์ใช้ภาพเก่า)
  const frame = (n) => `<article class="ec-page" data-n="${n}"><img src="${src(n)}" alt="E-Catalog ${n}" ${n > 3 ? 'loading="lazy"' : ""} decoding="async"></article>`;

  function build() {
    const total = CATALOG.pages;
    const pages = Array.from({ length: total }, (_, i) => frame(i + 1));
    return { pages, total, stats: { ...CATALOG.stats, pages: total } };
  }

  /* ---------- การ์ดหน้าแรก ---------- */
  function home(el) {
    const { pages, stats } = build();
    el.querySelector(".ec-thumb").innerHTML = pages[0];
    el.querySelector("[data-ec-stats]").innerHTML = [
      [stats.companies, T.companies], [stats.countries, T.countries], [stats.pages, T.pages],
    ].map(([v, k]) => `<div><b>${v}</b><span>${esc(tr(k))}</span></div>`).join("");
  }

  /* ---------- หน้าอ่านเต็ม: เปิดแบบนิตยสาร กระดาษโค้งพับตามจุดที่ลาก ----------
     ใช้ StPageFlip (assets/js/vendor/page-flip.browser.js, MIT)
     จอกว้าง (>= 900px) เปิดคู่หน้า ปกหน้า/ปกหลังแข็ง · จอแคบทีละหน้า
     ขนาดหน้ากำหนดเอง (size: fixed) ให้พอดีความสูงจอ แล้วสร้างเล่มใหม่เมื่อขนาดจอเปลี่ยนมาก */
  let pf = null, total = 1, dbl = false, pw = 0, idx = 0;
  const $ = (id) => document.getElementById(id);
  const pageEl = (n) => `<div class="ec-pf-page" data-n="${n}"${n === 1 || n === total ? ' data-density="hard"' : ""}><img src="${src(n)}" alt="E-Catalog ${n}" draggable="false"${n > 3 ? ' loading="lazy"' : ""}></div>`;

  // หน้าที่กำลังแสดง (เลขหน้า เริ่ม 1): จอกว้าง = คู่หน้า [ซ้าย, ขวา] ยกเว้นปกหน้า
  function shown() {
    const n = idx + 1;
    if (!dbl || n === 1) return [n];
    const l = n % 2 === 0 ? n : n - 1;
    return l + 1 <= total ? [l, l + 1] : [l];
  }
  function sync() {
    const s = shown(), n = s[0];
    $("ec-num").value = n;
    $("ec-prev").disabled = idx <= 0;
    $("ec-next").disabled = s[s.length - 1] >= total;
    $("ec-cap").textContent = `${tr(T.page)} ${s.join("–")} / ${total}`;
    history.replaceState(null, "", n > 1 ? `#p=${n}` : location.pathname + location.search);
  }
  function size() {
    const book = $("ec-book");
    dbl = innerWidth >= 900;
    const bar = document.querySelector(".ec-bar");
    const availH = Math.max(360, innerHeight - (bar ? bar.offsetHeight : 60) - 150);
    const availW = book.clientWidth;
    pw = Math.floor(Math.min(dbl ? availW / 2 : availW, availH / 1.414));
  }
  function mount(startPage) {
    const book = $("ec-book");
    if (pf) { try { pf.destroy(); } catch (e) { /* ignore */ } pf = null; }
    size();
    book.innerHTML = `<div class="ec-flip no-print" style="width:${dbl ? pw * 2 : pw}px;height:${Math.round(pw * 1.414)}px">
        ${Array.from({ length: total }, (_, i) => pageEl(i + 1)).join("")}
      </div>
      <div class="ec-cap no-print" id="ec-cap"></div>`;
    const el = book.querySelector(".ec-flip");
    pf = new St.PageFlip(el, {
      width: pw, height: Math.round(pw * 1.414), size: "fixed",
      showCover: true, usePortrait: !dbl, autoSize: false,
      flippingTime: 750, maxShadowOpacity: 0.55, drawShadow: true,
      showPageCorners: true, disableFlipByClick: true, mobileScrollSupport: true,
      swipeDistance: 25, startPage: Math.max(0, Math.min(total - 1, (startPage || 1) - 1)),
    });
    pf.on("flip", (e) => { idx = e.data; sync(); });
    pf.on("init", (e) => { idx = e.data.page; sync(); });
    pf.loadFromHTML(el.querySelectorAll(".ec-pf-page"));
    // เกณฑ์ปล่อยมือ: เดิมต้องลากมุมข้ามสันเล่ม (บนมือถือคือขอบซ้ายจอ ลากแทบไม่ถึง)
    // ปรับให้ลากเกินราวครึ่งหน้าก็พลิกไปเลย ไม่ถึงก็เด้งกลับ
    const fc = pf.getFlipController();
    fc.stopMove = function () {
      if (this.calc === null) return;
      const pos = this.calc.getPosition(), rect = this.getBoundsRect();
      const y = this.calc.getCorner() === "bottom" ? rect.height : 0;
      if (pos.x <= rect.pageWidth * 0.5) this.animateFlippingTo(pos, { x: -rect.pageWidth, y }, true);
      else this.animateFlippingTo(pos, { x: rect.pageWidth, y }, false);
    };
    idx = pf.getCurrentPageIndex();
    sync();
  }
  function goPage(n) {
    n = Math.min(Math.max(1, n | 0), total);
    const cur = shown();
    if (cur.includes(n)) return;
    if (Math.abs(n - cur[0]) <= 2) pf.flip(n - 1); else { pf.turnToPage(n - 1); idx = n - 1; sync(); }
  }

  function zoom(n) {
    const box = $("ec-zoom");
    if (n < 1 || n > total) return;
    box.dataset.n = n;
    box.querySelector(".ec-zoom-page").innerHTML = `<article class="ec-page"><img src="${src(n)}" alt="E-Catalog ${n}"></article>`;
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
    const n = +box.dataset.n;
    if (n && !shown().includes(n)) { pf.turnToPage(n - 1); idx = n - 1; sync(); }
  }

  function initBook() {
    total = CATALOG.pages;
    $("ec-total").textContent = total;
    const m = location.hash.match(/p=(\d+)/);
    mount(m ? +m[1] : 1);
    $("ec-prev").addEventListener("click", () => pf.flipPrev());
    $("ec-next").addEventListener("click", () => pf.flipNext());
    $("ec-form").addEventListener("submit", (e) => { e.preventDefault(); goPage(+$("ec-num").value || 1); });
    $("ec-print").href = CATALOG.pdf;
    $("ec-zoombtn").addEventListener("click", () => zoom(shown()[0]));
    const book = $("ec-book");
    // ดับเบิลคลิก / แตะสองครั้งที่หน้า = ขยาย
    book.addEventListener("dblclick", (e) => {
      const pg = e.target.closest(".ec-pf-page");
      if (pg) zoom(+pg.dataset.n);
    });
    // จอสัมผัส: ถ้านิ้วลากแนวนอน กันเบราว์เซอร์แย่ง gesture ไปเลื่อนจอ (ไม่งั้นหน้ากระดาษไม่ขยับตามนิ้ว)
    // ลากแนวตั้งยังเลื่อนหน้าเว็บได้ตามปกติ
    let t0 = null;
    book.addEventListener("touchstart", (e) => { const t = e.touches[0]; t0 = t ? { x: t.clientX, y: t.clientY, h: null } : null; }, { passive: true });
    book.addEventListener("touchmove", (e) => {
      if (!t0 || !e.cancelable) return;
      const t = e.touches[0], dx = Math.abs(t.clientX - t0.x), dy = Math.abs(t.clientY - t0.y);
      if (t0.h === null && dx + dy > 4) t0.h = dx > dy;
      if (t0.h) e.preventDefault();
    }, { passive: false });
    // ทัชแพด: ปัดสองนิ้วซ้าย/ขวา = พลิกหน้า
    let wAcc = 0, wLock = 0, wT = 0;
    book.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (Date.now() < wLock) return;
      wAcc += e.deltaX;
      clearTimeout(wT); wT = setTimeout(() => { wAcc = 0; }, 200);
      if (Math.abs(wAcc) > 60) {
        wAcc > 0 ? pf.flipNext() : pf.flipPrev();
        wAcc = 0; wLock = Date.now() + 900;
      }
    }, { passive: false });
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
      if (e.key === "ArrowRight") open ? zoom(+box.dataset.n + 1) : pf.flipNext();
      if (e.key === "ArrowLeft") open ? zoom(+box.dataset.n - 1) : pf.flipPrev();
    });
    // ขนาดจอเปลี่ยน: สร้างเล่มใหม่ที่หน้าเดิม
    let rz, lastW = innerWidth, lastH = innerHeight;
    addEventListener("resize", () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        if (Math.abs(innerWidth - lastW) < 40 && Math.abs(innerHeight - lastH) < 120) return; // แถบที่อยู่มือถือยืด/หด ไม่ต้องสร้างใหม่
        lastW = innerWidth; lastH = innerHeight;
        mount(shown()[0]);
      }, 200);
    });
    onLang(sync);
  }

  return { build, home, initBook };
})();
