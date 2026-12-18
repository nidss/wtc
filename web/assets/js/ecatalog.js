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
    contents: { th: "สารบัญ", en: "Contents", zh: "目录" },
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
    return `<div class="ec-cover-bg" aria-hidden="true"><img src="assets/img/hero-leaf.webp" alt=""></div>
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
  function contents(groups) {
    return `<div class="ec-k dark">E-CATALOG</div><h2 class="ec-h">${esc(tr(T.contents))}</h2>
      ${groups.map((g) => `<section class="ec-toc">
        <h4><span>${g.no}</span>${esc(tr(g.title))}<em>${g.page}</em></h4>
        <ol>${g.items.map((it) => `<li><a href="#p=${it.page}" data-go="${it.page}"><span>${esc(it.p.org)}</span><small>${esc(it.p.country)}</small><i></i><em>${it.page}</em></a></li>`).join("")}</ol>
      </section>`).join("")}`;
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
    return `<div class="ec-cover-bg" aria-hidden="true"><img src="assets/img/hero-leaf.webp" alt=""></div>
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
    // เลขหน้า: 1 ปก · 2 สารบัญ · แต่ละหมวด = หน้าคั่น + หน้าบริษัท · ท้ายเล่ม = ปกหลัง
    let n = 3;
    groups.forEach((g) => { g.page = n++; g.count = g.list.length; g.items = g.list.map((p) => ({ p, page: n++ })); });
    const total = n;
    const stats = { companies: all.length, countries: new Set(all.map((p) => p.country)).size, pages: total };
    const pages = [frame("ec-cover", cover(stats), 1, total)];
    pages.push(frame("ec-contents", contents(groups), 2, total, tr(T.contents)));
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

  /* ---------- หน้าอ่านเต็ม ---------- */
  let cur = 1, total = 1, io = null, jumping = 0;
  function book(el) {
    const b = build();
    total = b.total;
    el.innerHTML = b.pages.map((p, i) => `<div class="ec-sheet" id="p${i + 1}">${p}
      <button type="button" class="ec-zbtn no-print" data-zoom="${i + 1}" aria-label="${esc(tr(T.page))} ${i + 1}">${lc("zoom-in")}</button>
      <div class="ec-cap no-print">${esc(tr(T.page))} ${i + 1} / ${total}</div></div>`).join("");
    document.getElementById("ec-total").textContent = total;
    if (io) io.disconnect();
    io = new IntersectionObserver((ents) => {
      if (Date.now() < jumping) return; // ระหว่างเลื่อนไปหน้าที่เลือก ไม่ต้องอัปเดตเลขหน้าตามหน้าที่ผ่าน
      ents.forEach((e) => { if (e.isIntersecting) setCur(+e.target.id.slice(1), false); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    el.querySelectorAll(".ec-sheet").forEach((s) => io.observe(s));
  }
  function setCur(n, scroll = true, smooth = true) {
    cur = Math.min(Math.max(1, n), total);
    document.getElementById("ec-num").value = cur;
    document.getElementById("ec-prev").disabled = cur <= 1;
    document.getElementById("ec-next").disabled = cur >= total;
    if (scroll) {
      const s = document.getElementById("p" + cur);
      const top = s.getBoundingClientRect().top + scrollY - document.querySelector(".ec-bar").offsetHeight - 90;
      jumping = Date.now() + (smooth ? 900 : 150);
      scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
    }
    history.replaceState(null, "", cur > 1 ? `#p=${cur}` : location.pathname + location.search);
    if (document.getElementById("ec-zoom").classList.contains("on")) zoom(cur);
  }
  function zoom(n) {
    const box = document.getElementById("ec-zoom");
    const src = document.getElementById("p" + n);
    if (!src) return;
    cur = n;
    box.querySelector(".ec-zoom-page").innerHTML = src.querySelector(".ec-page").outerHTML;
    box.querySelector(".ec-zoom-n").textContent = `${tr(T.page)} ${n} / ${total}`;
    box.querySelector("[data-zp]").disabled = n <= 1;
    box.querySelector("[data-zn]").disabled = n >= total;
    box.classList.add("on");
    box.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function unzoom() {
    const box = document.getElementById("ec-zoom");
    box.classList.remove("on");
    box.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    setCur(cur);
  }
  function initBook() {
    const el = document.getElementById("ec-book");
    book(el);
    // เปิดลิงก์ #p=N: รอรูปและฟอนต์โหลดก่อนแล้วกระโดดไปหน้านั้นทันที (ตำแหน่งจะไม่คลาด)
    const m = location.hash.match(/p=(\d+)/);
    setCur(m ? +m[1] : 1, false);
    if (m) {
      const jump = () => setCur(+m[1], true, false);
      if (document.readyState === "complete") jump(); else addEventListener("load", jump, { once: true });
    }
    document.getElementById("ec-prev").addEventListener("click", () => setCur(cur - 1));
    document.getElementById("ec-next").addEventListener("click", () => setCur(cur + 1));
    document.getElementById("ec-form").addEventListener("submit", (e) => { e.preventDefault(); setCur(+document.getElementById("ec-num").value || 1); });
    document.getElementById("ec-print").addEventListener("click", () => print());
    el.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]");
      if (go) { e.preventDefault(); return setCur(+go.dataset.go); }
      if (e.target.closest("a")) return;
      const z = e.target.closest("[data-zoom]") || e.target.closest(".ec-sheet");
      if (z) zoom(+(z.dataset.zoom || z.id.slice(1)));
    });
    const box = document.getElementById("ec-zoom");
    box.addEventListener("click", (e) => {
      if (e.target.closest("[data-zp]")) return zoom(cur - 1);
      if (e.target.closest("[data-zn]")) return zoom(cur + 1);
      if (e.target.closest("[data-zc]") || e.target === box) return unzoom();
      const go = e.target.closest("[data-go]");
      if (go) { e.preventDefault(); zoom(+go.dataset.go); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.target.matches("input")) return;
      const open = box.classList.contains("on");
      if (e.key === "Escape" && open) unzoom();
      if (e.key === "ArrowRight") open ? cur < total && zoom(cur + 1) : setCur(cur + 1);
      if (e.key === "ArrowLeft") open ? cur > 1 && zoom(cur - 1) : setCur(cur - 1);
    });
    onLang(() => { const keep = cur; book(el); setCur(keep, false); });
  }

  return { build, home, initBook };
})();
