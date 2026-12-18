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
    pdf: "assets/catalog/WTC-2027-E-Catalog.pdf",
    pages: 13,
    stats: { companies: 9, countries: 7 },
  };
  const T = {
    companies: { th: "บริษัท", en: "Companies", zh: "家企业" },
    countries: { th: "ประเทศ", en: "Countries", zh: "个国家" },
    pages: { th: "หน้า", en: "Pages", zh: "页" },
    page: { th: "หน้า", en: "Page", zh: "第" },
  };
  const src = (n) => `${CATALOG.dir}p${String(n).padStart(2, "0")}.webp`;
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
    [spreads[si - 1], spreads[si + 1]].forEach((x) => x && [x.l, x.r].forEach((k) => { if (k) new Image().src = src(k); }));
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
      <div class="ec-cap no-print" id="ec-cap"></div>`;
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

    // ทัชแพด: ปัดสองนิ้วซ้าย/ขวา (wheel deltaX) ทำงานเหมือนการลาก
    let wst = null, wTimer = 0, wLock = 0;
    const wEnd = () => {
      const s = wst; wst = null;
      if (!s || !s.leaf) return;
      wLock = Date.now() + 700; // กันแรงเฉื่อยของทัชแพดพลิกซ้ำ
      const target = s.dir > 0 ? (s.p > 0.3 ? 1 : 0) : (s.p < 0.7 ? 0 : 1);
      finishTurn(s.leaf, s.a, target);
    };
    sp.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (busy || Date.now() < wLock) return;
      if (!wst) {
        const dir = e.deltaX > 0 ? 1 : -1;
        if ((dir > 0 && si >= spreads.length - 1) || (dir < 0 && si <= 0)) return;
        const a = dir > 0 ? si : si - 1;
        wst = { dir, a, dx: 0, leaf: setupTurn(a), p: dir > 0 ? 0 : 1 };
      }
      wst.dx -= e.deltaX;
      const W = dbl ? pw * 1.4 : pw;
      wst.p = wst.dir > 0 ? Math.min(1, Math.max(0, -wst.dx / W)) : 1 - Math.min(1, Math.max(0, wst.dx / W));
      setP(wst.leaf, wst.p);
      clearTimeout(wTimer);
      wTimer = setTimeout(wEnd, 140);
    }, { passive: false });
  }
  // ตอนเปิดหน้า: มุมกระดาษกระดกขึ้นเล็กน้อยแล้วกลับ ให้รู้ว่าลากพลิกได้
  function peek() {
    if (busy || si >= spreads.length - 1 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const leaf = setupTurn(si);
    setP(leaf, 0); leaf.offsetWidth;
    busy = true;
    leaf.style.transition = "transform 520ms cubic-bezier(.3,.7,.3,1)";
    setP(leaf, dbl ? 0.13 : 0.18);
    setTimeout(() => { busy = false; finishTurn(leaf, si, 0); }, 620);
  }

  function initBook() {
    const m = location.hash.match(/p=(\d+)/);
    render(m ? +m[1] : 1);
    setTimeout(peek, 900);
    $("ec-prev").addEventListener("click", () => turn(-1));
    $("ec-next").addEventListener("click", () => turn(1));
    $("ec-form").addEventListener("submit", (e) => { e.preventDefault(); goPage(+$("ec-num").value || 1); });
    $("ec-print").href = CATALOG.pdf;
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
