/* =========================================================
   WTC 2027 - E-Ticket (ใช้ร่วมกัน: หน้าลงทะเบียน register.html และหน้าบัตรเข้างาน ticket.html)
   - renderTicket(rec) เติมข้อมูลลงบัตร (#tk-name, #tk-meta, #tk-id, #tk-photo, #tk-qr)
   - findTicket(phone, email) ค้นการลงทะเบียนจากเบอร์โทรและอีเมล
   ========================================================= */
const T = (th, en, zh) => tr({ th, en, zh });
const labelOf = (list, id) => tr(list.find((o) => o.id === id)) || "-";
const TITLES = [
  { id: "mr", th: "นาย", en: "Mr.", zh: "先生" },
  { id: "mrs", th: "นาง", en: "Mrs.", zh: "女士" },
  { id: "ms", th: "นางสาว", en: "Ms.", zh: "小姐" },
  { id: "dr", th: "ดร.", en: "Dr.", zh: "博士" },
  { id: "prof", th: "ศ. / Prof.", en: "Prof.", zh: "教授" },
];

// สิทธิ์เข้าร่วมทั้งหมด = กิจกรรมที่ลงทะเบียน + สิทธิ์พิเศษที่เจ้าหน้าที่มอบ (งานเลี้ยงต้อนรับ / กาล่า)
const rights = (r) => [...new Set([...(r.invites || []), ...r.acts])].sort((a, b) => ACTIVITIES.findIndex((x) => x.id === a) - ACTIVITIES.findIndex((x) => x.id === b));
const actLabel = (r, id) => labelOf(ACTIVITIES, id) + (id === "breakout" && r.room ? ` (${T("ห้อง", "Room", "会场")} ${r.room})` : "");

function renderTicket(rec) {
  const el = (id) => document.getElementById(id);
  el("tk-name").innerHTML = `${esc(labelOf(TITLES, rec.title))} ${esc(fullName(rec))}${rec.type === "vip" ? ` <span class="tk-vip">VIP</span>` : ""}`;
  el("tk-meta").innerHTML = [
    [t("f.org", "บริษัท / หน่วยงาน"), rec.org],
    [t("f.country", "ประเทศ"), rec.country],
    [t("rv.type", "ประเภทผู้เข้าร่วม"), labelOf(PARTICIPANT_TYPES, rec.type)],
  ].map(([k, v]) => `<div><span>${esc(k)}</span>${esc(v)}</div>`).join("")
    + `<div class="tk-rights"><span>${esc(T("สิทธิ์เข้าร่วม", "Access rights", "参会权限"))}</span>${rights(rec).map((a) => {
      const act = ACTIVITIES.find((x) => x.id === a);
      return `<em>${esc(dayDate(act.day))} · ${esc(actLabel(rec, a).replace(/\s*\((Welcome Reception|Gala Dinner|Field Trip)\)/, ""))}</em>`;
    }).join("")}</div>`;
  el("tk-id").textContent = rec.id;
  // รูปโปรไฟล์บน E-Ticket (เฉพาะ VIP ที่อัปโหลดรูป)
  const tkPhoto = el("tk-photo");
  const pf = rec.type === "vip" && (rec.files || []).find((f) => f.kind === "photo");
  tkPhoto.hidden = true;
  if (pf) FileStore.url(pf.id).then((u) => { if (u) { tkPhoto.src = u; tkPhoto.hidden = false; } }).catch(() => {});
  drawQR(el("tk-qr"), `WTC2027|${rec.id}|${rec.token}`);
}

// เทียบเบอร์โทรด้วยตัวเลข 9 หลักท้าย (0812345678 = +66 81 234 5678) และอีเมลแบบไม่สนตัวพิมพ์
const phoneKey = (v) => String(v || "").replace(/\D/g, "").slice(-9);
function findTicket(phone, email) {
  const p = phoneKey(phone), e = String(email || "").trim().toLowerCase();
  if (p.length < 8 || !e) return null;
  const hits = Store.regs().filter((r) => phoneKey(r.phone) === p && String(r.email || "").trim().toLowerCase() === e);
  return hits.sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")))[0] || null;
}
