/* =========================================================
   WTC 2027 - รายงาน PDF สำหรับเจ้าหน้าที่
   สร้างเอกสารขนาด A4 (หัวรายงาน ตารางสรุป ลายเซ็นท้ายรายงาน) แล้วเปิดหน้าต่างพิมพ์ของเบราว์เซอร์
   ผู้ใช้เลือก "บันทึกเป็น PDF" ได้ทันที ตัวอักษรไทยถูกต้องและค้นหาข้อความในไฟล์ PDF ได้
   ========================================================= */
const REPORTS = [
  { id: "summary", t: "สรุปภาพรวมการลงทะเบียน", d: "ตัวเลขสำคัญ ประเภทผู้เข้าร่วม กิจกรรม ประเทศ และสินค้าที่สนใจ" },
  { id: "regs", t: "รายชื่อผู้ลงทะเบียน", d: "ตามตัวกรองในหน้า “ผู้ลงทะเบียน” (ค้นหา ประเภท กิจกรรม)" },
  { id: "checkin", t: "รายงานการเช็กอินรายกิจกรรม", d: "จำนวนลงทะเบียน มาแล้ว ยังไม่มา และรายชื่อผู้ที่ยังไม่เช็กอิน" },
  { id: "bn", t: "Business Networking", d: "โปรไฟล์ธุรกิจและคำขอนัดหมายเจรจา" },
  { id: "vip", t: "คณะผู้แทนต่างประเทศ (VIP)", d: "รายชื่อ คณะ เที่ยวบิน รถ ที่พัก และผู้ช่วย · ข้อมูลส่วนบุคคล ใช้ภายในเท่านั้น" },
];

const tbl = (head, rows, widths = []) => `<table><thead><tr>${head.map((h, i) => `<th${widths[i] ? ` style="width:${widths[i]}"` : ""}>${esc(h)}</th>`).join("")}</tr></thead>
  <tbody>${rows.length ? rows.map((r) => `<tr>${r.map((c) => `<td>${c && c.html != null ? c.html : esc(c ?? "")}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${head.length}" class="empty">ไม่มีข้อมูล</td></tr>`}</tbody></table>`;
const pctBar = (v, max) => ({ html: `<span class="pbar"><i style="width:${max ? (v / max) * 100 : 0}%"></i></span> ${v}` });
const kpiBox = (items) => `<div class="kpis">${items.map(([k, v, s]) => `<div class="kpi"><span>${esc(k)}</span><b>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ""}</div>`).join("")}</div>`;
const sortDesc = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);

function reportBody(id) {
  const regs = Store.regs();
  if (id === "summary") {
    const thai = regs.filter((r) => r.country === "Thailand").length;
    const byType = countBy(regs, (r) => r.type), byAct = countBy(regs, (r) => r.acts), byP = countBy(regs, (r) => r.products || []);
    const byC = sortDesc(countBy(regs, (r) => r.country));
    const maxT = Math.max(1, ...Object.values(byType));
    return kpiBox([
      ["ผู้ลงทะเบียนทั้งหมด", regs.length, "เป้าหมายพิธีเปิด 600 คน"], ["ไทย / ต่างประเทศ", `${thai} / ${regs.length - thai}`, `${byC.length} ประเทศ`],
      ["คณะผู้แทน (VIP)", Vips.all().length, `${new Set(Vips.all().map((v) => v.delegation)).size} คณะ`],
      ["เช็กอินแล้ว", regs.filter((r) => Object.keys(Checkin.of(r)).length).length, "คน"]])
      + `<div class="cols"><div><h2>ประเภทผู้เข้าร่วม</h2>${tbl(["ประเภท", "จำนวน"], PARTICIPANT_TYPES.map((o) => [o.th, pctBar(byType[o.id] || 0, maxT)]), ["55%"])}</div>
        <div><h2>กิจกรรมที่ลงทะเบียน</h2>${tbl(["กิจกรรม", "ลงทะเบียน", "ที่นั่ง"], PUBLIC_ACTS.map((a) => [actShort(a.id), pctBar(byAct[a.id] || 0, a.pax), a.pax]), ["50%"])}</div></div>
      <div class="cols"><div><h2>ประเทศ</h2>${tbl(["ประเทศ", "จำนวน"], byC.map(([c, n]) => [c, pctBar(n, byC[0][1])]), ["55%"])}</div>
        <div><h2>สินค้าที่สนใจ (ผู้ประกอบการ)</h2>${tbl(["สินค้า", "จำนวน"], PRODUCTS.map((o) => [o.th, pctBar(byP[o.id] || 0, Math.max(1, ...Object.values(byP)))]), ["55%"])}</div></div>`;
  }
  if (id === "regs") {
    const list = filteredRegs();
    const f = [document.getElementById("t-q").value.trim() && `ค้นหา “${document.getElementById("t-q").value.trim()}”`,
      document.getElementById("t-type").value && L(PARTICIPANT_TYPES, document.getElementById("t-type").value),
      document.getElementById("t-act").value && actShort(document.getElementById("t-act").value)].filter(Boolean);
    return `<p class="meta">เงื่อนไข: ${esc(f.join(" · ") || "ทั้งหมด")} · ${list.length} รายการ</p>`
      + tbl(["#", "รหัส", "ชื่อ - นามสกุล / ตำแหน่ง", "หน่วยงาน", "ประเทศ", "ประเภท", "กิจกรรม", "ติดต่อ"],
        list.map((r, i) => [i + 1, r.id, { html: `${esc(fullName(r))}<br><small>${esc(r.position)}</small>` }, r.org, r.country, L(PARTICIPANT_TYPES, r.type),
          r.acts.map(actShort).join(", "), { html: `${esc(r.email)}<br><small>${esc(r.phone)}</small>` }]), ["4%", "11%", "17%", "18%", "9%", "11%", "16%", "14%"]);
  }
  if (id === "checkin") {
    const rows = PUBLIC_ACTS.map((a) => {
      const reg = regs.filter((r) => r.acts.includes(a.id));
      const ci = reg.filter((r) => Checkin.of(r)[a.id]).length;
      return [actShort(a.id), `วันที่ ${a.day}`, reg.length, pctBar(ci, reg.length), reg.length - ci, reg.length ? Math.round((ci / reg.length) * 100) + "%" : "-"];
    });
    const missing = PUBLIC_ACTS.map((a) => {
      const m = regs.filter((r) => r.acts.includes(a.id) && !Checkin.of(r)[a.id]);
      return m.length ? `<h2>ยังไม่เช็กอิน: ${esc(actShort(a.id))} (${m.length} คน)</h2>` + tbl(["#", "รหัส", "ชื่อ - นามสกุล", "หน่วยงาน", "ประเทศ", "โทรศัพท์"],
        m.map((r, i) => [i + 1, r.id, fullName(r), r.org, r.country, r.phone]), ["5%", "16%", "22%", "29%", "12%", "16%"]) : "";
    }).join("");
    return tbl(["กิจกรรม", "วัน", "ลงทะเบียน", "เช็กอินแล้ว", "ยังไม่มา", "ร้อยละ"], rows, ["30%", "10%", "12%", "24%", "12%", "12%"]) + missing;
  }
  if (id === "bn") {
    const rows = bnRows(), meets = Store.get("wtc27_meet", []);
    return kpiBox([["โปรไฟล์ทั้งหมด", rows.length], ["ผู้นำเข้า", rows.filter((p) => (p.r.role || []).includes("importer")).length],
      ["ต้องการล่าม", rows.filter((p) => p.interp !== "none").length], ["คำขอนัดหมาย", meets.length]])
      + "<h2>โปรไฟล์ธุรกิจ</h2>" + tbl(["รหัส", "บริษัท", "ประเทศ", "บทบาท", "สินค้า", "ล่าม", "เอกสาร"],
        rows.map((p) => [p.id, p.r.org, p.r.country, LS(BIZ_ROLES, p.r.role), LS(PRODUCTS, p.r.products), L(INTERPRETER, p.interp), p.file || "-"]), ["11%", "22%", "10%", "15%", "20%", "10%", "12%"])
      + "<h2>คำขอนัดหมายเจรจา</h2>" + tbl(["จาก (รหัส)", "ถึงบริษัท", "ช่วงเวลา", "ส่งเมื่อ"], meets.slice().reverse().map((m) => [m.from, m.toOrg, m.slot, fmtDate(m.at)]));
  }
  if (id === "vip") {
    const list = Vips.all();
    return `<p class="meta confidential">เอกสารนี้มีข้อมูลส่วนบุคคล ใช้เพื่อการประสานงานรับรองเท่านั้น (PDPA)</p>`
      + tbl(["ชื่อ - ตำแหน่ง", "คณะ / ประเทศ", "เที่ยวบินขาเข้า", "รถรับ-ส่ง", "ที่พัก", "ผู้ช่วย", "สถานะ"],
        list.map((v) => [{ html: `<b>${esc(vipName(v))}</b><br><small>${esc(v.position || "")}</small>` }, { html: `${esc(v.delegation || "")}<br><small>${esc(v.country || "")}</small>` },
          { html: `${esc(v.arrFlight || "-")}<br><small>${esc(v.arrAt ? fmtDate(v.arrAt) : "")}</small>` }, { html: `${esc(v.carPlate || "-")}<br><small>${esc(v.driver || "")}</small>` },
          { html: `${esc(v.hotel || "-")}<br><small>${esc([v.roomType, v.roomNo].filter(Boolean).join(" "))}</small>` }, { html: `${esc(v.asstName || "-")}<br><small>${esc(v.asstPhone || "")}</small>` },
          (VIP_STATUS.find((s) => s.id === v.status) || {}).th || "-"]), ["18%", "15%", "14%", "13%", "16%", "14%", "10%"]);
  }
  return "";
}

function printReport(id) {
  const rep = REPORTS.find((r) => r.id === id);
  const now = new Date();
  const stamp = now.toISOString().slice(0, 10);
  const landscape = ["regs", "vip", "bn"].includes(id);
  const html = `<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8"><title>WTC2027_${id}_${stamp}</title>
  <link href="https://fonts.googleapis.com/css2?family=Anuphan:wght@400;600;700&family=Oswald:wght@500&display=swap" rel="stylesheet">
  <style>
    @page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 14mm 12mm 16mm; }
    * { box-sizing: border-box; }
    body { font-family: "Anuphan", sans-serif; color: #0b1433; font-size: 10.5pt; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    header { display: flex; align-items: center; gap: 14px; border-bottom: 2.5px solid #dcb866; padding-bottom: 10px; margin-bottom: 14px; }
    header img { height: 46px; }
    header .sep { width: 1px; height: 38px; background: #dcb866; }
    header .ttl { margin-left: auto; text-align: right; }
    header .ttl small { font-family: "Oswald", sans-serif; letter-spacing: .14em; color: #a8802f; font-size: 8pt; }
    h1 { font-size: 17pt; margin: 0 0 2px; color: #0a1f5c; }
    h2 { font-size: 11.5pt; color: #0a1f5c; margin: 16px 0 6px; break-after: avoid; }
    .meta { color: #5b678c; margin: 0 0 10px; font-size: 9.5pt; }
    .confidential { color: #9b1c1c; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; font-size: 9pt; }
    th { background: #0a1f5c; color: #f6e7b8; text-align: left; padding: 6px 7px; font-weight: 600; }
    td { padding: 5px 7px; border-bottom: 1px solid #e3e7f3; vertical-align: top; }
    tr { break-inside: avoid; }
    tbody tr:nth-child(even) td { background: #f7f8fc; }
    td small { color: #5b678c; }
    .empty { text-align: center; color: #5b678c; padding: 14px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 6px; }
    .kpi { border: 1px solid #e3e7f3; border-left: 4px solid #dcb866; border-radius: 6px; padding: 8px 10px; }
    .kpi span { font-size: 8.5pt; color: #5b678c; display: block; }
    .kpi b { font-family: "Oswald", sans-serif; font-size: 17pt; font-weight: 500; color: #0a1f5c; }
    .kpi small { display: block; font-size: 8pt; color: #5b678c; }
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .pbar { display: inline-block; width: 60%; height: 7px; background: #eef1f9; border-radius: 4px; vertical-align: middle; margin-right: 6px; overflow: hidden; }
    .pbar i { display: block; height: 100%; background: #2a63e6; }
    footer { margin-top: 26px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 8.5pt; color: #5b678c; break-inside: avoid; }
    .sign { text-align: center; width: 220px; color: #0b1433; }
    .sign .line { border-bottom: 1px dotted #5b678c; height: 40px; margin-bottom: 4px; }
  </style></head><body>
  <header>
    <img src="assets/img/logo-moc.png" alt=""><span class="sep"></span><img src="assets/img/logo-dft.png" alt="" style="height:38px">
    <div class="ttl"><small>WORLD TAPIOCA CONFERENCE 2027</small><h1>${esc(rep.t)}</h1>
      <div class="meta">ข้อมูล ณ ${esc(now.toLocaleString("th-TH", { dateStyle: "long", timeStyle: "short" }))} น.</div></div>
  </header>
  ${reportBody(id)}
  <footer><div>ออกรายงานจาก Dashboard Management System · WTC 2027<br>กรมการค้าต่างประเทศ กระทรวงพาณิชย์</div>
    <div class="sign"><div class="line"></div>ผู้ตรวจสอบรายงาน<br>วันที่ ........./........./.........</div></footer>
  </body></html>`;
  document.getElementById("rep-frame")?.remove();
  const fr = document.createElement("iframe");
  fr.id = "rep-frame";
  fr.title = "รายงาน";
  fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(fr);
  const doc = fr.contentDocument;
  doc.open(); doc.write(html); doc.close();
  // รอฟอนต์และโลโก้โหลดก่อนพิมพ์
  const go = () => setTimeout(() => {
    const prevTitle = document.title;
    document.title = doc.title; // ชื่อไฟล์ PDF ตั้งต้นในบางเบราว์เซอร์
    fr.contentWindow.focus();
    fr.contentWindow.print();
    document.title = prevTitle;
  }, 150);
  const wait = Promise.all([...doc.images].map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })));
  Promise.race([Promise.all([wait, doc.fonts ? doc.fonts.ready : 0]), new Promise((r) => setTimeout(r, 2500))]).then(go);
  Store.log(`[REPORT] ออกรายงาน PDF: ${rep.t}`);
}

document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("rep-modal");
  document.getElementById("rep-list").innerHTML = REPORTS.map((r) => `
    <button type="button" class="rep-item" data-rep="${r.id}"><b>${esc(r.t)}</b><small>${esc(r.d)}</small></button>`).join("");
  document.getElementById("exp-pdf").addEventListener("click", () => {
    // เปิดรายงานที่ตรงกับหน้าปัจจุบันไว้บนสุด
    const cur = { overview: "summary", regs: "regs", checkin: "checkin", bn: "bn", vip: "vip" }[view];
    document.querySelectorAll(".rep-item").forEach((b) => b.classList.toggle("cur", b.dataset.rep === cur));
    modal.classList.add("on");
  });
  modal.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rep]");
    if (b) { modal.classList.remove("on"); printReport(b.dataset.rep); return; }
    if (e.target === modal || e.target.hasAttribute("data-rclose")) modal.classList.remove("on");
  });
});
