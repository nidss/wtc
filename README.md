# World Tapioca Conference 2027 (WTC 2027): เว็บไซต์ต้นแบบ

เว็บไซต์ต้นแบบ (prototype) ของงานประชุมมันสำปะหลังโลก 2027
- จัดโดยกรมการค้าต่างประเทศ กระทรวงพาณิชย์
- รองรับ 3 ภาษา: ไทย, English, 中文
- ครอบคลุมหน้าเว็บสาธารณะ ระบบลงทะเบียน Business Networking หลังบ้านสำหรับเจ้าหน้าที่ และระบบเช็กอินหน้างาน

**ดูเว็บจริง:** https://nidss.github.io/wtc/web/

> **ต้นแบบนี้ยังไม่มี backend**
> - ข้อมูลทั้งหมดเก็บใน `localStorage` และ `IndexedDB` ของเบราว์เซอร์แต่ละเครื่อง ข้อมูลจึงไม่ใช้ร่วมกันข้ามเครื่อง
> - อีเมลยืนยันเป็นการจำลอง ไม่ได้ส่งจริง
> - ข้อมูลบุคคลและบริษัททั้งหมดเป็นข้อมูลสมมติ
> - ก่อนใช้งานจริงดู [คู่มือส่งต่อทีม Frontend](docs/FRONTEND_HANDOFF.md) หัวข้อ 8

---

## หน้าเว็บ

| หน้า | ลิงก์ | รายละเอียด |
|---|---|---|
| หน้าแรก | [`web/index.html`](https://nidss.github.io/wtc/web/) | Hero (โลโก้งาน, ใบมันจาก KV พร้อมแสงวิ่งตามเส้นใบ, slogan 3 ภาษาตาม KV), นับถอยหลัง, ไฮไลต์กิจกรรม, กำหนดการ, นิทรรศการ 3 โซน, ข่าว, หน่วยงานร่วม |
| ลงทะเบียน | [`web/register.html`](https://nidss.github.io/wtc/web/register.html) | ฟอร์ม 4 ขั้น (เมนูขั้นตอนด้านบน), เลือกห้องย่อย, วิทยากรแนบไฟล์นำเสนอ, ผู้ติดตาม, อาหาร (เฉพาะ VIP), บันทึกร่างอัตโนมัติ, PDPA, E-Ticket + QR Code, ลิงก์แก้ไขข้อมูล |
| บัตรเข้างาน | [`web/ticket.html`](https://nidss.github.io/wtc/web/ticket.html) | เปิด E-Ticket + QR Code ด้วยเบอร์โทรและอีเมลที่ลงทะเบียน, พิมพ์ / บันทึกบัตร, ลิงก์แก้ไขข้อมูล |
| Business Networking | [`web/networking.html`](https://nidss.github.io/wtc/web/networking.html) | รายชื่อคู่ค้าแบบตาราง แยกกลุ่มผู้ส่งออกไทย / ผู้นำเข้า, ค้นหา/กรอง, จัดกลุ่มและดัชนีตามตัวอักษร, สร้างโปรไฟล์ + อัปโหลดเอกสาร, ขอนัดหมายเจรจา |
| E-Catalog แนะนำคู่ธุรกิจ | [`web/e-catalog.html`](https://nidss.github.io/wtc/web/e-catalog.html) | แคตตาล็อกเปิดอ่านแบบนิตยสาร ลากหน้าเพื่อพลิก กระดาษโค้งพับตามจุดลาก ใช้ไลบรารี [StPageFlip](https://github.com/Nodlik/StPageFlip) (จอใหญ่เปิดคู่หน้า มือถือทีละหน้า) เนื้อหาจากไฟล์ PDF `web/assets/catalog/WTC-2027-E-Catalog.pdf` (แปลงเป็นภาพทีละหน้า), ไปหน้าที่ต้องการ, ขยายหน้า, ดาวน์โหลด PDF |
| หลังบ้าน (Dashboard) | [`web/admin.html`](https://nidss.github.io/wtc/web/admin.html) | ภาพรวม, ผู้ลงทะเบียน (มอบสิทธิ์งานเลี้ยง), คณะผู้แทน VIP, ห้องย่อยและวิทยากร, MOU / MOA, BN + e-Catalog, เช็กอิน, CMS, คลังไฟล์, รายงาน Excel / PDF |
| เช็กอินหน้างาน | [`web/checkin.html`](https://nidss.github.io/wtc/web/checkin.html) | สแกน QR / กรอกรหัส / ค้นหาชื่อ แยกตามกิจกรรม (รวมงานที่ต้องได้รับเชิญ) พิมพ์บัตรใหม่หน้างาน พร้อมยอดแบบ real-time |
| จอ Business Matching | [`web/matching-board.html`](https://nidss.github.io/wtc/web/matching-board.html) | จอหน้างานแสดงคู่เจรจา NOW / NEXT และหมายเลขโต๊ะ อัปเดตอัตโนมัติ |
| แนวคิดการออกแบบ | [`web/brand.html`](https://nidss.github.io/wtc/web/brand.html) | Big Idea ตาม KV ใหม่ (slogan 3 ภาษา, ภาพ KV, โลโก้), สี, ฟอนต์, องค์ประกอบกราฟิก, Responsive, ตัวอย่างหน้าจอแต่ละระบบ |

**บัญชีเจ้าหน้าที่สำหรับสาธิต:** `admin` / `wtc2027`
- รหัสนี้เขียนไว้ในโค้ดฝั่งเบราว์เซอร์ จึงไม่ปลอดภัย ใช้สาธิตเท่านั้น
- ระบบจริงต้องเปลี่ยนเป็นระบบล็อกอินฝั่ง server
- ปุ่ม "สร้างข้อมูลตัวอย่าง" ในหลังบ้านจะสร้างผู้ลงทะเบียน โปรไฟล์ BN นัดหมาย VIP และประวัติเช็กอินจำลองให้ทดลองได้ทันที

### สื่อประกอบ (ปุ่ม dock มุมขวาล่างของเว็บ)

| ไฟล์ | รายละเอียด |
|---|---|
| `web/presentation/wtc2027-presentation-th.pptx` | PowerPoint แนวคิดการออกแบบ 18 สไลด์ (มี `-preview.pdf` คู่กัน) |
| `web/brand-infographic/wtc2027-design-concept-th.jpg` | Brand Infographic ภาพยาวของหน้า brand.html (ยังเป็นแนวคิดเดิมก่อน KV ใหม่) |
| `web/motion/wtc2027-motion-{th,en,zh}.mp4` | วิดีโอ motion graphic 30 วินาที 3 ภาษา (ใช้ใบมันและโลโก้ชุดใหม่) |

### ภาพหลักของงาน (Key Visual)

ใช้ตาม KV ที่ทีมหลักส่งมา (`web/assets/img/kv.webp`)

| ไฟล์ใน `web/assets/img/` | ใช้ที่ |
|---|---|
| `logo-wtc.webp` | โลโก้งาน (ไฟล์ต้นฉบับจากทีมหลัก ใช้ตามเดิมไม่บีบอัดซ้ำ): header, footer, hero, หน้า motion |
| `logo-emblem.png` | สัญลักษณ์ดอกใบมันสีทอง: หัวหน้าหลังบ้าน / เช็กอิน / จอ matching, favicon |
| `hero-leaf-line.webp` | ใบมันแบบโปร่ง: hero, หน้าแนวคิดการออกแบบ, หน้า motion, ปก E-Catalog |
| `hero-leaf-kv.webp` | ใบมันแบบทึบจาก KV (สำรองไว้ ยังไม่ได้ใช้) |
| `hero-bg-line.webp` | พื้นหลัง hero: แผนที่เอเชียลายเส้น + เมืองกรุงเทพฯ + เส้นแสงทอง (2:1 ไฟล์ต้นฉบับ ไม่บีบอัดซ้ำ) |
| `hero-bg.webp` | พื้นหลังแผนที่แบบจุด (ตัวก่อน) ใช้ในหน้า motion |
| `favicon.ico`, `favicon-64.png`, `favicon-180.png` | ไอคอนแท็บและไอคอนหน้าจอ iPhone: ดอกใบมันสีทองจากโลโก้ใหม่บนพื้นน้ำเงินไล่เฉด |

Slogan ใน hero แสดง 3 ภาษาพร้อมกันตาม KV และไม่เปลี่ยนตามปุ่มเลือกภาษา:
- THAI TAPIOCA INNOVATION: DRIVE VALUE, PLANT THE FUTURE
- นวัตกรรมมันสำปะหลังไทย ขับเคลื่อนมูลค่า วางรากฐานสู่อนาคตที่ยั่งยืน
- 泰国木薯创新:驱动价值增长,播种可持续未来

---

## เปิดใช้งานบนเครื่อง

เว็บเป็นไฟล์ static ไม่ต้อง build เปิดผ่าน web server ตัวไหนก็ได้ (ห้ามเปิดแบบ `file://` เพราะ IndexedDB และกล้องจะใช้ไม่ได้)

```bash
cd web
```

```bash
python3 -m http.server 8080
```

แล้วเปิด http://localhost:8080

- **กล้องสแกน QR:** ทำงานบน `localhost` หรือ HTTPS เท่านั้น
- **ทดสอบบนมือถือ:** ใช้ URL ของ GitHub Pages

---

## โครงสร้างโปรเจกต์

```
.
├── index.html                  # redirect ไป web/index.html (สำหรับ GitHub Pages)
├── web/
│   ├── *.html                  # หน้าเว็บทั้งหมด
│   ├── assets/
│   │   ├── css/style.css       # สไตล์ทั้งเว็บ (สี / ฟอนต์อยู่ใน :root)
│   │   ├── js/
│   │   │   ├── common.js       # header/footer, ภาษา, Store (localStorage), Checkin, FileStore (IndexedDB)
│   │   │   ├── data.js         # ข้อมูลเนื้อหา 3 ภาษา: กิจกรรม, กำหนดการ, ข่าว, นิทรรศการ, ตัวเลือกฟอร์ม
│   │   │   ├── i18n.js         # คำแปล UI ภาษาอังกฤษและจีน
│   │   │   ├── home.js | register.js | networking.js | checkin.js
│   │   │   ├── admin.js | admin-vip.js | admin-cms.js | admin-report.js
│   │   │   └── vendor/jsQR.min.js   # ตัวอ่าน QR สำรอง (Apache-2.0)
│   │   └── img/                # โลโก้, ภาพข่าว, ภาพสินค้า, ภาพหน้าจอระบบ (WebP)
│   ├── presentation/  brand-infographic/  motion/
├── docs/
│   ├── FRONTEND_HANDOFF.md     # คู่มือส่งต่อทีม frontend (ข้อมูล, กติกา, API, ตัวอย่างโค้ด)
│   ├── REGISTRATION_FLOW.md    # flowchart ขั้นตอนลงทะเบียน (Mermaid)
│   ├── WTC2027-User-Manual.docx # คู่มือผู้ใช้ระบบลงทะเบียนและระบบหลังบ้าน (Word)
│   ├── types.ts                # TypeScript types ของทุก entity
│   └── data/                   # ข้อมูลตั้งต้นเป็น JSON + samples/ ตัวอย่างข้อมูลแต่ละ entity
└── tools/
    └── export-data.js          # สร้าง docs/data/*.json ใหม่จากโค้ดต้นแบบ
```

**เทคโนโลยี:** HTML, CSS, JavaScript ล้วน ไม่มี framework และไม่มีขั้นตอน build
- โหลดสคริปต์ตามลำดับ `i18n.js` → `common.js` → `data.js` → สคริปต์ของหน้านั้น
- ข้อความภาษาไทยอยู่ใน HTML ส่วนภาษาอื่นสลับผ่าน `data-i18n="key"`

---

## แก้เนื้อหา

- **ผ่านหน้าเว็บ:** เข้า `admin.html` แท็บ "จัดการเนื้อหา (CMS)"
  - แก้ข่าว กำหนดการ และข้อมูลติดต่อได้
  - ค่าที่แก้จะเก็บในเบราว์เซอร์เครื่องนั้นเท่านั้น
- **แก้ค่าตั้งต้นถาวร:**
  - ข้อมูลเนื้อหา: แก้ใน `web/assets/js/data.js`
  - วันงานและช่องทางติดต่อ: แก้ `WTC_CONFIG` ใน `web/assets/js/common.js`
  - เสร็จแล้วรัน `node tools/export-data.js` เพื่ออัปเดตไฟล์ JSON ใน `docs/data/`

---

## สำหรับทีมพัฒนาต่อ

Flowchart ขั้นตอนลงทะเบียนดูที่ [docs/REGISTRATION_FLOW.md](docs/REGISTRATION_FLOW.md)

คู่มือผู้ใช้ (ผู้เข้าร่วมงานและเจ้าหน้าที่) ดูที่ [docs/WTC2027-User-Manual.docx](docs/WTC2027-User-Manual.docx)

อ่าน [docs/FRONTEND_HANDOFF.md](docs/FRONTEND_HANDOFF.md) มีเนื้อหาดังนี้
- แผนผังข้อมูล: localStorage ในต้นแบบ เทียบกับตารางในระบบจริง
- TypeScript types ([docs/types.ts](docs/types.ts)) และข้อมูล JSON พร้อมใช้ ([docs/data/](docs/data/))
- กติกาธุรกิจ: validation, กิจกรรม VIP, โควตา Field Trip, รูปแบบ QR, ลำดับการตรวจเช็กอิน
- REST API ที่แนะนำ ทั้งฝั่งสาธารณะและเจ้าหน้าที่
- ตัวอย่างโค้ด: React (TanStack Query), Vue 3, API client ด้วย `fetch`, Zod schema, ตัวแยกข้อความ QR, mock API
- รายการที่ต้องทำก่อนใช้งานจริง: backend, ระบบล็อกอินจริง, ส่งอีเมลจริง, ที่เก็บไฟล์บน server, PDPA

---

## Deploy

GitHub Pages ใช้ branch `main` จากโฟลเดอร์ root ไฟล์ `index.html` ที่ root จะ redirect ไปที่ `web/`
- push ขึ้น `main` แล้วเว็บจะอัปเดตภายในประมาณ 1 นาที
- มีไฟล์ `.nojekyll` ไว้ให้ GitHub Pages ไม่ประมวลผลไฟล์ด้วย Jekyll

## สัญญาอนุญาตของไลบรารีภายนอก

- [jsQR](https://github.com/cozmo/jsQR) 1.4.0: Apache License 2.0 (`web/assets/js/vendor/jsQR.min.js`)
- [StPageFlip](https://github.com/Nodlik/StPageFlip) (npm `page-flip`) 2.0.7: MIT License (`web/assets/js/vendor/page-flip.browser.js`) ใช้ทำ E-Catalog ให้เปิดอ่านและพลิกหน้าเหมือนหนังสือ
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4: MIT License (โหลดจาก jsDelivr) ใช้สร้าง QR Code บน E-Ticket
- ฟอนต์จาก Google Fonts (Anuphan, Oswald, Anton, Noto Sans SC): SIL Open Font License
