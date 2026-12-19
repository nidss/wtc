# คู่มือส่งต่อทีม Frontend: WTC 2027

เอกสารนี้สำหรับทีมที่จะนำเว็บต้นแบบไปพัฒนาเป็นระบบจริง เช่น ใช้ React / Next.js, Vue / Nuxt หรือ Angular ต่อกับ backend จริง

เนื้อหาคือ:
- ข้อมูลอะไรอยู่ตรงไหน
- รูปแบบข้อมูลเป็นแบบไหน
- กติกาธุรกิจที่ต้องรักษาไว้
- API ที่แนะนำ

> **สถานะปัจจุบัน:** เว็บนี้เป็นต้นแบบที่ทำงานในเบราว์เซอร์ทั้งหมด ข้อมูลเก็บใน `localStorage` และไฟล์เก็บใน `IndexedDB` ของแต่ละเครื่อง ยังไม่มี backend ใช้สำหรับสาธิตและตรวจรับงานออกแบบเท่านั้น

---

## 1. สิ่งที่ส่งมอบในโฟลเดอร์ `docs/`

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| `docs/REGISTRATION_FLOW.md` | Flowchart ขั้นตอนลงทะเบียน 4 ขั้น และช่องที่แสดงตามประเภทผู้เข้าร่วม (Mermaid) |
| `docs/types.ts` | TypeScript types ของทุก entity คัดลอกไปไว้ในโปรเจกต์ เช่น `src/types/wtc.ts` แล้ว import ได้ทันที |
| `docs/data/config.json` | ค่าตั้งต้นของงาน: วันเริ่มงาน, โควตา Field Trip, เบอร์โทร, อีเมล |
| `docs/data/activities.json` | กิจกรรมทั้ง 7 รายการ (มี `vip: true` 2 รายการ) |
| `docs/data/agenda.json` | กำหนดการ 3 วัน, 3 ภาษา |
| `docs/data/agenda-tags.json` | ชื่อหมวดของรายการในกำหนดการ |
| `docs/data/news.json` | ข่าวตั้งต้น 3 ข่าว (รูปอยู่ที่ `web/assets/img/news/`) |
| `docs/data/exhibition-zones.json`, `exhibitors.json`, `partners.json` | นิทรรศการ 3 โซน, รายชื่อบูธ, หน่วยงานร่วม |
| `docs/data/lookups.json` | ตัวเลือกของฟอร์มทั้งหมด: ประเภทผู้เข้าร่วม, สินค้า, ประเทศ, คำนำหน้า, อาหาร, ตัวเลือก VIP |
| `docs/data/samples/*.json` | ตัวอย่างข้อมูลจริงของแต่ละ entity (ข้อมูลสมมติ) ใช้ทำ mock API หรือ test |
| `tools/export-data.js` | สคริปต์สร้างไฟล์ใน `docs/data/` ใหม่จากโค้ดต้นแบบ: `node tools/export-data.js` |

ข้อความ 3 ภาษาเก็บในรูปแบบเดียวกันทุกที่:

```json
{ "th": "พิธีเปิด", "en": "Opening Ceremony", "zh": "开幕式" }
```

ภาษาไทยต้องมีเสมอ ภาษาอื่นว่างได้ ถ้าว่างให้แสดงภาษาไทยแทน

---

## 2. หน้าเว็บและหน้าที่

| หน้า | ผู้ใช้ | หน้าที่ | ไฟล์ต้นแบบ |
|---|---|---|---|
| `index.html` | ทุกคน | หน้าแรก: hero (โลโก้งาน, ใบมัน KV + เอฟเฟกต์แสงจาก `heroLeaf()` ใน `common.js`, slogan 3 ภาษาแบบคงที่), ตัวนับถอยหลัง, กิจกรรม, กำหนดการ, นิทรรศการ, ข่าว, หน่วยงานร่วม | `assets/js/home.js` |
| `register.html` | ผู้เข้าร่วม | ฟอร์มลงทะเบียน 4 ขั้น (เมนูขั้นตอนด้านบน), บันทึกร่างอัตโนมัติ, แนบไฟล์, E-Ticket + QR พร้อมสิทธิ์เข้าร่วม, ลิงก์แก้ไขข้อมูล | `assets/js/register.js` |
| `ticket.html` | ผู้เข้าร่วม | บัตรเข้างาน: ค้นการลงทะเบียนด้วยเบอร์โทร (เทียบ 9 หลักท้าย) + อีเมล แล้วแสดง E-Ticket / QR (ระบบจริงควรยืนยันตัวตนเพิ่ม เช่น OTP ทางอีเมล เพราะเบอร์โทรและอีเมลไม่ใช่ข้อมูลลับ) | `assets/js/ticket.js` (ใช้ร่วมกับ register.html) |
| `networking.html` | ผู้ประกอบการ | รายชื่อคู่ค้าแบบตาราง: แท็บทั้งหมด / ผู้ผลิตและผู้ส่งออกไทย / ผู้นำเข้าต่างประเทศ, ค้นหา + กรองสินค้า ประเทศ บทบาท ภาษา, จัดกลุ่มตามตัวอักษรแรก (ไทยก่อน A-Z) พร้อมดัชนีด้านขวา, กดแถวเปิดหน้าบริษัท, สร้างโปรไฟล์ + อัปโหลดเอกสาร, ขอนัดหมาย | `assets/js/networking.js` |
| `e-catalog.html` | ทุกคน | E-Catalog แนะนำคู่ธุรกิจ: เปิดอ่านแบบนิตยสาร กระดาษโค้งพับตามจุดลาก (StPageFlip MIT, `assets/js/vendor/page-flip.browser.js`) จากภาพ `assets/catalog/pNN.webp` ที่แปลงจาก `WTC-2027-E-Catalog.pdf` (เปลี่ยนเล่ม: แทนที่ PDF, แปลงภาพใหม่ เช่น `pdftoppm -r 150`, แก้ `CATALOG` ใน ecatalog.js), แถบเลือกหน้า, `#p=N` ลิงก์ตรงไปหน้า, ขยายหน้า, ดาวน์โหลด PDF · การ์ดหน้าแรก `#partners-catalog` | `assets/js/ecatalog.js` |
| `admin.html` | เจ้าหน้าที่ | Dashboard, ผู้ลงทะเบียน (มอบสิทธิ์งานเลี้ยง, ตัวกรองเที่ยวบิน/ผู้ติดตาม/อาหาร), VIP, ห้องย่อยและวิทยากร, MOU / MOA, BN + e-Catalog, เช็กอิน, CMS, คลังไฟล์, log, Excel / PDF | `admin.js`, `admin-vip.js`, `admin-program.js`, `admin-cms.js`, `admin-report.js` |
| `checkin.html` | เจ้าหน้าที่หน้างาน | สแกน QR ด้วยกล้อง / กรอกรหัส / ค้นหาชื่อ, รวมงานที่ต้องได้รับเชิญ, พิมพ์บัตรใหม่หน้างาน, สถิติต่อกิจกรรมแบบ real-time | `assets/js/checkin.js` |
| `matching-board.html` | จอหน้างาน | จอ Business Matching แบบ real-time: คู่เจรจา NOW / NEXT และหมายเลขโต๊ะ (แสดงเฉพาะชื่อบริษัท) | ในไฟล์ |
| `brand.html` | ทีมงาน / ผู้ตรวจรับ | แนวคิดการออกแบบ สี ฟอนต์ องค์ประกอบ | - |

ไฟล์ร่วม:
- `assets/js/common.js`: header, footer, ภาษา, `Store`, `Checkin`, `FileStore`
- `assets/js/data.js`: ข้อมูลเนื้อหาทั้งหมด
- `assets/js/i18n.js`: คำแปลของ UI
- `assets/css/style.css`: สไตล์ทั้งเว็บ

---

## 3. ข้อมูลที่เก็บในต้นแบบ (localStorage) เทียบกับตารางในระบบจริง

| คีย์ในต้นแบบ | Type (`docs/types.ts`) | ตาราง / collection ที่แนะนำ |
|---|---|---|
| `wtc27_regs` | `Registration[]` | `registrations` |
| `wtc27_bn` | `NetworkingProfile[]` | `networking_profiles` (FK `reg` → registrations.id) |
| `wtc27_meet` | `MeetingRequest[]` | `meeting_requests` |
| `wtc27_vips` | `VipDelegate[]` | `vip_delegates` (แยกสิทธิ์ เข้ารหัสฟิลด์อ่อนไหว) |
| `wtc27_ci` | `CheckinRecord[]` | `checkins` (unique: reg + act) |
| `wtc27_mou` | `MouRecord[]` | `mou_agreements` |
| `wtc27_draft` | `Partial<RegistrationInput>` | ร่างฟอร์มฝั่ง client (ไม่ต้องเก็บที่ server) |
| `wtc27_cms` | `CmsContent` | `news`, `agenda_days` / `agenda_items`, `site_config` |
| IndexedDB `wtc27_files` | `StoredFile` | Object storage (S3 / GCS / Azure Blob) + ตาราง `files` |
| `wtc27_log` | `ActivityLog[]` | `audit_logs` |
| `wtc27_lang` | `Lang` | เก็บฝั่ง client ได้เหมือนเดิม (cookie / localStorage) |
| `sessionStorage.wtc27_admin` | - | แทนด้วย session / JWT จริง |

**รูปแบบรหัส:** สร้างจากฝั่ง server เป็นตัวอักษรพิมพ์ใหญ่และตัวเลข 6 ตัว ไม่ใช้ตัวที่สับสนง่าย เช่น 0/O, 1/I

| ข้อมูล | รูปแบบ |
|---|---|
| ผู้ลงทะเบียน | `WTC27-XXXXXX` |
| โปรไฟล์ BN | `BN27-XXXXXX` |
| VIP | `VIP27-XXXXXX` |
| ไฟล์ | `FILE-XXXXXX` |

---

## 4. กติกาธุรกิจที่ต้องรักษาไว้

### ลงทะเบียน (`register.html`)

1. **ขั้น 1 ประเภทผู้เข้าร่วม**
   - ต้องเลือก `type` (การ์ดพร้อมคำอธิบายสั้น) · เลือกครั้งแรกแล้วไปขั้นที่ 2 ให้อัตโนมัติ
2. **ขั้น 2 ข้อมูลส่วนตัว** (รวมช่องข้อมูลตามประเภทที่เลือกไว้ท้ายหน้า)
   - ต้องกรอก: `title`, `first`, `last`, `position`, `org`, `country`, `phone`, `email`
   - `phone` ต้องตรงกับ `/^[+0-9()\s-]{8,20}$/`
   - `email` ต้องตรงกับ `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`
   - ถ้าเลือก `app` (LINE / WhatsApp / WeChat) จึงต้องกรอก `appid`
   - หัวข้อ "ข้อมูลธุรกิจ": ถ้า `type` เป็น `th_biz` หรือ `intl_biz` ต้องเลือก `role` และ `products` อย่างน้อย 1 รายการ
     - ไม่บังคับ: `market`, `companyDesc` (สูงสุด 800 ตัวอักษร), `website`, ไฟล์ Company Profile (PDF / รูปภาพ ≤ 5 MB, `kind: "profile"`)
   - ฟิลด์ `downstream` แสดงเฉพาะเมื่อ `type` เป็น `intl_biz`
   - หัวข้อ "ข้อมูลวิทยากร": ถ้า `type` เป็น `speaker` ต้องกรอก `talk` และ `session` · ไฟล์นำเสนอ PDF / PPT / PPTX / KEY ≤ 20 MB (`kind: "slides"`)
   - หัวข้อ "ข้อมูลคณะผู้แทน (VIP)": ถ้า `type` เป็น `vip` ต้องกรอก `delegation`, `vipRole`, `passport` · ไม่บังคับ `nationality`
     - รูปโปรไฟล์ (ไม่บังคับ): JPG / PNG / WebP ≤ 5 MB เก็บเป็นไฟล์ `kind: "photo"` และผูกกับ `VipDelegate.photo` · เจ้าหน้าที่อัปโหลด / เปลี่ยน / ลบรูปได้ในหน้า Admin
     - หัวข้อ "เที่ยวบินขาเข้า / ขาออก" (ไม่บังคับ): `arrFlight`, `arrAt`, `depFlight`, `depAt` · ถ้ากรอกทั้งสองเวลา `depAt` ต้องหลัง `arrAt` · ส่งเข้า `VipDelegate` เฉพาะช่องที่กรอก (ไม่ทับค่าที่เจ้าหน้าที่แก้ด้วยค่าว่าง) ผู้ติดตามใช้เที่ยวบินเดียวกัน
     - หัวข้อ "อาหาร" แสดงเฉพาะ VIP: `diet` (เป็น `allergy` หรือ `other` ต้องกรอก `dietNote`), `medical` (ไม่บังคับ) · ประเภทอื่นบันทึก `diet = "none"`
     - `vipCompanion = "yes"` ต้องมี `vipCompanions` อย่างน้อย 1 คน (สูงสุด 5) และทุกคนต้องมี `name` · VIP ไม่แสดงส่วนผู้ติดตามทั่วไป
     - เมื่อบันทึก `type = "vip"` ให้สร้าง / อัปเดต `VipDelegate` ที่มี `reg` = รหัสผู้ลงทะเบียน สถานะ `pending` (ห้ามทับฟิลด์ที่เจ้าหน้าที่กรอก: เที่ยวบิน รถ ห้องพัก ผู้ช่วย สถานะ) · เปลี่ยนประเภทออกจาก vip ให้ลบ `VipDelegate` ที่ผูกไว้
     - ผู้ติดตามแต่ละคนสร้าง `VipDelegate` แยก (`regComp` = "รหัส#ลำดับ") ให้เจ้าหน้าที่จัดรถ ห้องพัก ผู้ช่วยได้รายคน
     - หน้า Admin เพิ่ม / แก้ไข / ลบผู้ติดตามได้จากแบบฟอร์มของรายการหลัก (ผู้ติดตามที่เจ้าหน้าที่เพิ่มใช้ `companionOf`) · ลบรายการหลักจะลบผู้ติดตามทั้งหมด
   - หัวข้อ "ผู้ติดตาม / คู่สมรส" (ประเภทอื่นที่ไม่ใช่ VIP): `companion = "yes"` ต้องกรอก `compName`
   - ฟอร์มไม่ถามการเดินทางและที่พักแล้ว (`travel`, `hotel`, `arrAirport`, `pickup`) ยกเว้นเที่ยวบินของ VIP · รถรับ-ส่งและที่พักเจ้าหน้าที่กรอกในหน้า Admin
   - ฟิลด์ที่ซ่อนอยู่ต้องล้างค่าก่อนบันทึก (ต้นแบบทำใน `collect()`)
3. **ขั้น 3 กิจกรรม**
   - ต้องเลือก `acts` อย่างน้อย 1 รายการ
   - ถ้าเลือก `breakout` ต้องเลือก `room` (A–D) ห้องเต็มเมื่อถึง `BreakoutRoom.cap` ต้องตรวจซ้ำที่ server
   - กิจกรรมที่ `vip: true` (`reception`, `gala`) แสดงและรับลงทะเบียนเฉพาะ `type = "vip"` · ประเภทอื่นเจ้าหน้าที่มอบสิทธิ์ผ่าน `invites` · server ต้องตัด `reception` / `gala` ออกจาก `acts` ของประเภทอื่น
   - Field Trip เต็มเมื่อจำนวนคนเลือก `fieldtrip` ถึง `config.fieldTripQuota` ต้องตรวจซ้ำที่ server
4. **ขั้น 4 ยืนยัน:** `pdpa` ต้องเป็น `true` ก่อนบันทึก · หน้าสรุปแบ่งตามขั้น กด "แก้ไข" กลับไปขั้นนั้นได้
   - เมนูขั้นตอนด้านบนกดได้เฉพาะขั้นที่ไปถึงแล้ว ไปข้างหน้าต้องผ่านการตรวจของทุกขั้นก่อนหน้า
   - ร่างฟอร์มบันทึกอัตโนมัติที่ `wtc27_draft` (เก็บ 14 วัน) ล้างเมื่อบันทึกสำเร็จ
5. **อีเมลซ้ำ:** อีเมลหนึ่งลงทะเบียนได้ครั้งเดียว ตรวจแบบไม่สนตัวพิมพ์ใหญ่เล็ก
6. **หลังบันทึก:** ส่งอีเมลยืนยันพร้อม E-Ticket ซึ่งมี QR Code และลิงก์แก้ไขข้อมูล
   - ลิงก์แก้ไข: `register.html?edit=<id>&token=<token>`
   - แก้ไขข้อมูลแล้วต้องบันทึก log และแจ้งเจ้าหน้าที่

### QR Code และเช็กอิน (`checkin.html`)

- **ข้อความใน QR:** `WTC2027|<registration id>|<token>` เช่น `WTC2027|WTC27-KK6BSX|r492tiyx4vp8`
- **Regex ที่ใช้ตรวจ:** `/^WTC2027\|([A-Z0-9-]+)\|([a-z0-9]+)$/i`
- **ขั้นตอนตรวจ:** ทำที่ server ตามลำดับนี้ แล้วคืนผลเป็นรหัส `CheckinResultCode`

  | ลำดับ | เงื่อนไข | ผล |
  |---|---|---|
  | 1 | ไม่พบรหัส | `notfound` |
  | 2 | token ไม่ตรง | `badtoken` |
  | 3 | เคยเช็กอินกิจกรรมนี้แล้ว | `dup` (คืนเวลาเดิมด้วย) |
  | 4 | ไม่มีสิทธิ์กิจกรรมนี้ (สิทธิ์ = `acts` ∪ `invites`) | `notreg` (เจ้าหน้าที่กด "อนุญาต" ได้ จะส่ง `force: true` และบันทึก `method: "force"`) |
  | 5 | ผ่านทุกข้อ | `ok` |

- **กรอกรหัสเอง:** ส่งแค่ `id` ไม่ส่ง token ใช้ได้เฉพาะเจ้าหน้าที่ที่ล็อกอินแล้ว
- **ค้นหาชื่อ (ลืม QR / ลืมบัตร):** ค้นจากชื่อ อีเมล โทรศัพท์ หน่วยงาน แสดงสูงสุด 8 รายการ เช็กอินหรือพิมพ์บัตรจากผลค้นหาได้
- **พิมพ์บัตรหน้างาน:** บัตรขนาด 100 × 140 มม. มี QR เดิม แถบสีตามกลุ่ม (VIP GUEST / SPEAKER / MEDIA / OFFICIAL / BUSINESS / DELEGATE) และอักษรสิทธิ์ (R, O, E, B+ห้อง, N, G, F) · นับจำนวนครั้งที่ `badgePrints` และบันทึก log `[BADGE]`
- **กิจกรรมที่สแกนได้:** ทุกกิจกรรมรวม `reception` (วันที่ 1 ที่โรงแรม) และ `gala`
- **กันสแกนซ้ำ:** ฝั่ง client ไม่ส่งรหัสเดิมซ้ำภายใน 10 วินาที เพราะบัตรมักยังค้างอยู่หน้ากล้อง
- **ข้อมูลที่ต้องอัปเดตทันที:** ยอดเช็กอินแล้ว / ลงทะเบียน / ยังไม่มา ของแต่ละกิจกรรม
  - ต้นแบบใช้ `storage` event
  - ระบบจริงใช้ WebSocket, SSE หรือ polling ทุก 5–10 วินาที
- **การสแกน:** ใช้ `BarcodeDetector` ถ้าเบราว์เซอร์มี ถ้าไม่มีใช้ jsQR (`assets/js/vendor/jsQR.min.js`) แทน
  - ต้องเปิดผ่าน HTTPS กล้องจึงทำงาน
  - ใน React ใช้ไลบรารีอย่าง `@zxing/browser` หรือ `html5-qrcode` แทนได้

### Business Networking (`networking.html`)

- **สร้างโปรไฟล์:** ต้องกรอกรหัสผู้ลงทะเบียน (`WTC27-XXXXXX`) ที่มีอยู่จริง 1 รหัสมีได้ 1 โปรไฟล์ ถ้ามีแล้วจะเป็นการแก้ไข
  - ต้นแบบยังไม่ได้จำกัดประเภทผู้ลงทะเบียน ระบบจริงควรเปิดให้เฉพาะผู้ประกอบการ (`th_biz` / `intl_biz`)
  - แก้ไขโปรไฟล์ผ่านลิงก์ `networking.html?reg=<id>#join` ระบบจริงต้องแนบ token เหมือนลิงก์แก้ไขการลงทะเบียน
- **ข้อมูลบริษัท:** ชื่อ ประเทศ บทบาท และสินค้า ดึงจาก Registration ไม่เก็บซ้ำในโปรไฟล์
- **อัปโหลดเอกสาร:** รูปภาพหรือ PDF ไม่เกิน 5 MB
- **นัดหมาย:** ช่วงเวลา 30 นาที ระหว่าง 13:30–16:30 ของวันที่ 2 ห้ามขอนัดโปรไฟล์ของตัวเอง
  - ระบบจริงควรกันนัดซ้อน: ผู้ซื้อหรือผู้ขายหนึ่งรายมีได้ 1 นัดต่อช่วงเวลา
- **จอ Matching (`matching-board.html`):** แสดงนัดของช่วงเวลาปัจจุบันและช่วงถัดไป หมายเลขโต๊ะผูกกับบริษัทไทย (ผู้ขายนั่งประจำโต๊ะ) สถานะ "พร้อม" เมื่อผู้นำเข้าเช็กอิน `networking` แล้ว
  - ทดสอบเวลาได้ด้วย `?t=14:10` · นอกเวลาเจรจาจะเลื่อนช่วงเวลาให้ดูอัตโนมัติ (โหมดสาธิต)
- **e-Catalog:** รวม `companyDesc` จากการลงทะเบียน (หรือ `desc` จากโปรไฟล์ BN) ของผู้ประกอบการ แยกผู้ประกอบการไทย / ผู้นำเข้าต่างประเทศ พิมพ์เป็น PDF

### E-Catalog แบบเปิดอ่านเหมือนหนังสือ (`e-catalog.html`)

- **ไลบรารี:** [StPageFlip](https://github.com/Nodlik/StPageFlip) เวอร์ชัน 2.0.7 (npm: `page-flip`, MIT License) ไม่มี dependency อื่น
  - เก็บไฟล์ไว้ในโปรเจกต์ที่ `web/assets/js/vendor/page-flip.browser.js` (ไม่โหลดจาก CDN) ใช้ผ่าน global `St.PageFlip`
  - ทำให้หน้ากระดาษโค้งพับตามจุดที่ลากเมาส์ / นิ้ว มีเงา ปกหน้า-ปกหลังพลิกแบบแผ่นแข็ง หน้าในพลิกแบบกระดาษอ่อน
- **ไลบรารีไม่ได้อ่าน PDF โดยตรง:** แปลง PDF เป็นภาพทีละหน้าก่อน (`assets/catalog/p01.webp` … กว้าง 1240px) แล้วให้ StPageFlip แสดงภาพเหล่านั้นแบบ HTML (`loadFromHTML`)
  - เปลี่ยนเล่มใหม่: วาง PDF ทับ `assets/catalog/WTC-2027-E-Catalog.pdf` แปลงภาพใหม่ เช่น `pdftoppm -r 150 -png <pdf> p` แล้วแปลงเป็น WebP และแก้ `CATALOG` (จำนวนหน้า, สถิติบนการ์ดหน้าแรก) ใน `assets/js/ecatalog.js` และเพิ่มเลข `?v=` ใน `src()` ของ ecatalog.js เพื่อให้เบราว์เซอร์โหลดภาพใหม่
  - หน้าปก (หน้า 1) ในเล่มปัจจุบันแก้ภาพใบไม้มุมขวาล่างเป็นใบมันใหม่ (`hero-leaf-line.webp`) ทั้งใน `p01.webp` และใน PDF หน้า 1 จึงเป็นภาพ (เลือกข้อความไม่ได้) ถ้าทีมออกแบบส่ง PDF ฉบับแก้ปกมา ให้แทนทั้งไฟล์ได้เลย
  - ถ้าระบบจริงต้องการให้อัปโหลด PDF แล้วแสดงทันที ให้ backend แปลงเป็นภาพตอนอัปโหลด หรือใช้ [PDF.js](https://mozilla.github.io/pdf.js/) render หน้าเป็นภาพฝั่ง browser ก่อนส่งให้ StPageFlip
- **การตั้งค่าที่ใช้** (`mount()` ใน `ecatalog.js`): `size: "fixed"` คำนวณขนาดหน้าเองให้พอดีความสูงจอ, `showCover: true`, `usePortrait` เปิดเฉพาะจอแคบกว่า 900px (ทีละหน้า), `disableFlipByClick: true`, `showPageCorners: true`, `flippingTime: 750` และสร้างเล่มใหม่เมื่อขนาดจอเปลี่ยนมาก
- **ส่วนที่ปรับเพิ่มจากค่าเดิมของไลบรารี:**
  - แทน `getFlipController().stopMove` ให้ลากเกินราวครึ่งหน้าก็พลิกได้ (ค่าเดิมต้องลากข้ามสันเล่ม ซึ่งบนมือถือคือขอบซ้ายจอ)
  - กัน browser แย่ง gesture เมื่อปัดนิ้วแนวนอน (`touchmove` + `preventDefault`) แต่ปัดแนวตั้งยังเลื่อนหน้าเว็บได้
  - รองรับทัชแพดปัดสองนิ้ว (`wheel` deltaX), ดับเบิลคลิก / ปุ่มแว่นขยายเพื่อขยายหน้า, ปุ่มลูกศรคีย์บอร์ด, ลิงก์ `#p=N`
- **ถ้าย้ายไป React:** ใช้ [`react-pageflip`](https://github.com/Nodlik/react-pageflip) ซึ่งเป็น wrapper ของไลบรารีเดียวกัน ตั้งค่าแบบเดียวกันได้

### หลังบ้าน (`admin.html`)

- **CMS:** แก้ข่าว กำหนดการ และค่าตั้งต้นของงานได้ ภาษาไทยต้องมี ภาษาอื่นไม่บังคับ
  - ข่าวต้องมี: `date`, `cat.th`, `t.th`, `d.th`
  - หน้าแรกแสดงข่าว 3 ข่าวแรกในรายการ
- **คลังไฟล์:** ลบได้เฉพาะไฟล์ที่ `source: "staff"` ไฟล์ของ networking และ CMS ลบผ่านเจ้าของข้อมูล
- **รายงาน PDF:** ภาพรวม, ผู้ลงทะเบียน (ตามตัวกรองที่เลือก), เช็กอิน (มีรายชื่อผู้ที่ยังไม่มาต่อกิจกรรม), BN, VIP
  - ต้นแบบใช้หน้า HTML ขนาด A4 แล้วสั่ง `print()`
  - ระบบจริงใช้ server สร้าง PDF ได้ เช่น Puppeteer หรือ WeasyPrint
- **สิทธิ์งานเลี้ยง:** ในตารางผู้ลงทะเบียน กดปุ่ม Reception / Gala เพื่อมอบหรือยกเลิกสิทธิ์ (`invites`) บันทึก log `[INVITE]`
- **ห้องย่อยและวิทยากร:** ยอดลงทะเบียนต่อห้องเทียบที่นั่ง วิทยากรและไฟล์นำเสนอ กด "ดูรายชื่อผู้เข้าห้อง" จะไปตารางผู้ลงทะเบียนพร้อมตัวกรองห้อง
- **MOU / MOA:** ทะเบียนเอกสาร เรียงตามลำดับขึ้นเวที สถานะ ร่าง → ตกลงแล้ว → ลงนามแล้ว
- **VIP:** ข้อมูลอ่อนไหว (หนังสือเดินทาง วันเกิด ข้อมูลสุขภาพ) แสดงเฉพาะผู้มีสิทธิ์ และต้องบันทึก log การเข้าถึง

---

## 5. API ที่แนะนำ (REST)

ทุก endpoint คืน JSON ตาม type ใน `docs/types.ts` ส่วนที่เป็นหลังบ้านต้องมี `Authorization: Bearer <token>`

### สาธารณะ

| Method | Path | Body / Query | Response |
|---|---|---|---|
| GET | `/api/config` | - | `EventConfig` |
| GET | `/api/activities?public=1` | - | `Activity[]` (ไม่รวม vip) |
| GET | `/api/agenda?public=1` | - | `AgendaDay[]` (ตัดวัน/รายการ vip ออก) |
| GET | `/api/news?limit=3` | - | `NewsItem[]` (cover เป็น URL) |
| GET | `/api/lookups` | - | `Lookups` |
| GET | `/api/activities/fieldtrip/seats` | - | `{ quota: number, used: number }` |
| GET | `/api/breakouts` | - | `(BreakoutRoom & { used: number })[]` |
| POST | `/api/files` | `multipart/form-data` (`file`, `kind`) | `{ id, name, size }` แล้วแนบใน `files` ของ Registration |
| POST | `/api/registrations` | `RegistrationInput` | `201 { id, token }` · `409` อีเมลซ้ำ · `422` field ไม่ผ่าน |
| GET | `/api/registrations/:id?token=` | - | `Registration` (สำหรับลิงก์แก้ไข) |
| PUT | `/api/registrations/:id?token=` | `RegistrationInput` | `Registration` |
| GET | `/api/networking/profiles?q=&country=&role=&product=&lang=` | - | `NetworkingDirectoryEntry[]` |
| POST | `/api/networking/profiles` | `multipart/form-data` (ข้อมูล + file) | `NetworkingProfile` |
| POST | `/api/networking/meetings` | `{ from, to, slot }` | `MeetingRequest` |

### เจ้าหน้าที่

| Method | Path | หมายเหตุ |
|---|---|---|
| POST | `/api/auth/login` | `{ username, password }` คืน `{ token }` |
| GET | `/api/admin/stats` | ตัวเลขสรุปหน้า Dashboard |
| GET | `/api/admin/registrations?q=&type=&act=&room=&extra=&country=` | ตารางผู้ลงทะเบียน (`extra`: flight, companion, diet, invited, files, notin, reprint) |
| PUT | `/api/admin/registrations/:id/invites` | `{ invites: ActivityId[] }` |
| POST | `/api/admin/registrations/:id/badge-print` | นับครั้งพิมพ์บัตร + log |
| GET | `/api/admin/registrations/search?q=` | ค้นหาชื่อที่จุดเช็กอิน |
| CRUD | `/api/admin/mou` | `MouRecord` |
| GET | `/api/admin/catalog.pdf` | e-Catalog |
| GET | `/api/matching/board?slot=` | คู่เจรจาของช่วงเวลา (ชื่อบริษัท ประเทศ โต๊ะ สถานะ) ใช้ SSE / polling |
| GET | `/api/admin/registrations/export.xlsx` | ไฟล์ Excel |
| GET | `/api/admin/reports/:kind.pdf` | kind: `summary`, `regs`, `checkin`, `bn`, `vip` |
| POST | `/api/checkins` | `CheckinRequest` คืน `CheckinResult` |
| DELETE | `/api/checkins/:regId/:act` | ยกเลิกเช็กอิน |
| GET | `/api/checkins?act=&limit=` | `CheckinRecord[]` ล่าสุด |
| GET | `/api/checkins/stream?act=` | SSE: ส่งรายการใหม่แบบ real-time |
| CRUD | `/api/admin/vips` | `VipDelegate` |
| CRUD | `/api/admin/news`, `/api/admin/agenda` | CMS |
| PATCH | `/api/admin/config` | `Partial<EventConfig>` |
| GET / POST / DELETE | `/api/admin/files` | คลังไฟล์ (`StoredFile` + `url`) |
| GET | `/api/admin/logs` | `ActivityLog[]` |

---

## 6. ตัวอย่างการนำไปใช้

### ตัวอย่างที่ 1: แสดงข้อความ 3 ภาษา (ใช้ได้ทุก framework)

```ts
import type { Lang, LocalizedText } from "./types/wtc";

export const tr = (o: LocalizedText | undefined, lang: Lang): string =>
  (o && (o[lang] || o.th)) || "";
```

### ตัวอย่างที่ 2: API client กลาง (TypeScript, `fetch`)

```ts
import type {
  EventConfig, Activity, AgendaDay, NewsItem, Lookups,
  RegistrationInput, CheckinRequest, CheckinResult,
} from "./types/wtc";

const BASE = import.meta.env.VITE_API_URL ?? "/api"; // Next.js: process.env.NEXT_PUBLIC_API_URL

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = sessionStorage.getItem("wtc27_token");
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw Object.assign(new Error(await res.text()), { status: res.status });
  return res.json() as Promise<T>;
}

export const WtcApi = {
  config: () => api<EventConfig>("/config"),
  activities: () => api<Activity[]>("/activities?public=1"),
  agenda: () => api<AgendaDay[]>("/agenda?public=1"),
  news: (limit = 3) => api<NewsItem[]>(`/news?limit=${limit}`),
  lookups: () => api<Lookups>("/lookups"),
  register: (body: RegistrationInput) =>
    api<{ id: string; token: string }>("/registrations", { method: "POST", body: JSON.stringify(body) }),
  checkin: (body: CheckinRequest) =>
    api<CheckinResult>("/checkins", { method: "POST", body: JSON.stringify(body) }),
};
```

### ตัวอย่างที่ 3: React ดึงกำหนดการด้วย TanStack Query

```tsx
import { useQuery } from "@tanstack/react-query";
import { WtcApi } from "./api";
import { tr } from "./i18n";

export function Agenda({ lang }: { lang: "th" | "en" | "zh" }) {
  const { data = [], isLoading } = useQuery({ queryKey: ["agenda"], queryFn: WtcApi.agenda });
  if (isLoading) return <p>Loading…</p>;
  return data.map((day) => (
    <section key={day.day}>
      <h3>{tr(day.title, lang)}</h3>
      <ul>
        {day.items.map((it, i) => (
          <li key={i}><time>{it.time}</time> {tr(it.t, lang)}</li>
        ))}
      </ul>
    </section>
  ));
}
```

### ตัวอย่างที่ 4: Vue 3 (Composition API)

```vue
<script setup lang="ts">
import { ref, onMounted } from "vue";
import type { NewsItem } from "@/types/wtc";
import { WtcApi } from "@/api";
const news = ref<NewsItem[]>([]);
onMounted(async () => { news.value = await WtcApi.news(3); });
</script>

<template>
  <article v-for="n in news" :key="n.date + n.t.th">
    <img :src="n.cover" alt="" loading="lazy" />
    <h3>{{ n.t.th }}</h3>
  </article>
</template>
```

### ตัวอย่างที่ 5: ตรวจข้อมูลฟอร์มลงทะเบียนด้วย Zod (ใช้ร่วมกันได้ทั้ง client และ server)

```ts
import { z } from "zod";

const biz = ["th_biz", "intl_biz"];

export const RegistrationSchema = z.object({
  title: z.enum(["mr", "mrs", "ms", "dr"]),
  first: z.string().min(1), middle: z.string().default(""), last: z.string().min(1),
  position: z.string().min(1), org: z.string().min(1), country: z.string().min(1),
  phone: z.string().regex(/^[+0-9()\s-]{8,20}$/),
  email: z.string().email(),
  app: z.enum(["LINE", "WhatsApp", "WeChat", ""]).default(""), appid: z.string().default(""),
  type: z.enum(["th_biz", "intl_biz", "research", "farmer", "gov", "media", "public"]),
  role: z.array(z.enum(["producer", "importer", "exporter"])).default([]),
  products: z.array(z.string()).default([]),
  downstream: z.array(z.string()).default([]),
  acts: z.array(z.enum(["opening", "exhibition", "breakout", "networking", "fieldtrip"])).min(1),
  diet: z.enum(["none", "halal", "veg", "vegan", "allergy"]).default("none"),
  pdpa: z.literal(true),
}).superRefine((d, ctx) => {
  if (biz.includes(d.type) && !d.role.length) ctx.addIssue({ code: "custom", path: ["role"], message: "required" });
  if (biz.includes(d.type) && !d.products.length) ctx.addIssue({ code: "custom", path: ["products"], message: "required" });
  if (d.app && !d.appid) ctx.addIssue({ code: "custom", path: ["appid"], message: "required" });
});
```

### ตัวอย่างที่ 6: แยกข้อความ QR ก่อนส่งเช็กอิน

```ts
import type { ActivityId, CheckinRequest } from "./types/wtc";

export function parseTicket(raw: string, act: ActivityId): CheckinRequest | null {
  const m = raw.trim().match(/^WTC2027\|([A-Z0-9-]+)\|([a-z0-9]+)$/i);
  if (m) return { id: m[1].toUpperCase(), token: m[2], act, method: "qr" };
  if (/^WTC27-[A-Z0-9]{6}$/i.test(raw.trim())) return { id: raw.trim().toUpperCase(), act, method: "manual" };
  return null;
}
```

### ตัวอย่างที่ 7: ใช้ข้อมูลตัวอย่างเป็น mock API ระหว่างรอ backend

```bash
npx json-server docs/data/samples/registrations.json --port 4000
```

ถ้าใช้ MSW ให้ import ไฟล์ใน `docs/data/` มาตอบใน handler ได้โดยตรง

---

## 7. ดีไซน์และ assets

- **สีหลัก:** ประกาศเป็น CSS variables ใน `web/assets/css/style.css` ส่วน `:root` เช่น `--navy-900` (#061440), `--navy-800` (#0a1f5c), `--gold-400` (#dcb866), `--gold-600` (#a8802f), `--gold-grad`, `--navy-grad`
  - นำไปเป็น design token ได้ เช่น Tailwind `theme.extend.colors` หรือ SCSS variables
- **ฟอนต์:**
  - ภาษาไทยและเนื้อหา: Anuphan
  - หัวข้อภาษาอังกฤษและตัวเลข: Oswald / Anton
  - ภาษาจีน: Noto Sans SC
  - โหลดจาก Google Fonts (ดูแท็ก `<link>` ใน `web/index.html`)
  - รายละเอียดและเหตุผลอยู่ที่ `web/brand.html`
- **Breakpoint:** มากกว่า 1080 px (Desktop), 641–1080 px (Tablet), ไม่เกิน 640 px (Mobile)
- **ปุ่มลงทะเบียนบนมือถือ:** เมื่อเมนูพับ (ไม่เกิน 1200 px) ปุ่ม "ลงทะเบียน" ยังแสดงบน header เสมอ และ hero ที่ไม่เกิน 900 px ใช้แบบกระชับ (ใบมัน 190 px, โลโก้ 250 px) ให้ปุ่มลงทะเบียนใน hero ขึ้นมาในจอแรก (ท้ายไฟล์ `style.css`)
- **กันหน้าเลื่อนแนวนอน:** `html, body { overflow-x: clip }` เพราะเนื้อหาที่เลื่อนเข้าจากขวา (`data-rv="right"`) ล้นจอก่อนแสดง ใช้ `clip` แทน `hidden` เพื่อไม่ให้ `position: sticky` เสีย
- **รูปภาพ:** เป็น WebP อยู่ใน `web/assets/img/`
  - โลโก้: `logo-moc.png`, `logo-dft.png`, `logo-wtc.png` (โลโก้งาน), `logo-emblem.png` (ดอกใบมันจากโลโก้ใหม่ ทำเส้นหนาและทองสว่างขึ้นสำหรับไอคอนเล็กบนหัวหน้าหลังบ้าน / เช็กอิน / จอ matching), `kv.webp` (KV จากทีมหลัก), `hero-leaf-line.webp` (ใบมันใน hero แบบโปร่ง), `hero-leaf-kv.webp` (ใบมันแบบทึบจาก KV สำรองไว้), `hero-bg-line.webp` (พื้นหลัง hero 2:1 ใช้ไฟล์ต้นฉบับโดยไม่บีบอัดซ้ำ), `hero-bg.webp` (พื้นหลังตัวก่อน ใช้ในหน้า motion)
  - ภาพหน้าจอตัวอย่างระบบ: `img/systems/`
  - favicon: `favicon.ico` (16/32/48/64), `favicon-64.png`, `favicon-180.png` (apple-touch-icon) สร้างจากเส้นดอกใบมันในโลโก้ใหม่ `logo-wtc.png` (ตัดแสงฟุ้งออก ไล่สีทองให้สว่างขึ้น) บนพื้นน้ำเงินไล่เฉด `#00247F` ถึง `#00124B` ขนาดเล็กทำเส้นหนาขึ้นเพื่อให้มองออก (ไม่ใช้พื้นโปร่งใสเพราะสีทองบนแท็บสีขาวมองไม่ชัด)
- **ภาพหลัก (KV) และใบมันใน hero:**
  - อ้างอิง KV จากทีมหลัก `img/kv.webp` ข้อความ slogan ใน hero แสดงอังกฤษ / ไทย / จีนพร้อมกันตาม KV (ไม่ผูก `data-i18n` จึงไม่เปลี่ยนตามภาษาที่เลือก)
  - `heroLeaf()` ใน `assets/js/common.js` วาง `hero-leaf-line.webp` ใน SVG ที่ใช้พิกัดเดียวกับพิกเซลของภาพต้นฉบับ 1254x1254 แล้วซ้อนเอฟเฟกต์: แสงวิ่งจากกลางใบ (620,733) ไปปลายแฉกทั้ง 7 (`LEAF_VEINS`), แสงทองตามก้านใบ (`LEAF_STEM`), ประกายวิ่งบนวงแหวนทองครึ่งหน้า (`LEAF_RING` วงรีที่ fit จากพิกเซลสีทอง), แกนกลางเต้น, จุดแสงระยิบ ทั้งหมดปิดเมื่อผู้ใช้ตั้ง `prefers-reduced-motion`
  - ถ้าเปลี่ยนภาพใบที่รูปร่างต่างไป ต้องวัดพิกัดกลางใบ ปลายแฉก และวงแหวนใหม่
  - การ์ดรูปสินค้าลอยรอบใบ (`LEAF_CARDS`) เก็บโค้ดไว้แต่ปิดอยู่ (`SHOW_LEAF_CARDS = false`) ถ้าเปิดต้องจัดตำแหน่งใหม่เพราะบางใบทับแฉกใบ
  - เมื่อเปลี่ยนไฟล์ภาพโดยใช้ชื่อเดิม ให้เพิ่มเลข `?v=` ที่ลิงก์ เพื่อไม่ให้เบราว์เซอร์ใช้ไฟล์เก่าในแคช
- **Motion graphic (`web/motion/index.html`):**
  - เปิด `?lang=th|en|zh&render=1` จะหยุดเล่นอัตโนมัติ แล้วเรียก `window.seek(t)` ทีละเฟรมได้ (30 fps x 30 วินาที = 900 เฟรม)
  - วิดีโอ MP4 สร้างโดยจับภาพหน้าจอทีละเฟรมด้วย Playwright แล้วส่งเข้า ffmpeg (H.264 + เสียง `wtc2027-motion-audio.m4a`) ถ้าแก้หน้า motion ต้อง render MP4 ใหม่ทั้ง 3 ภาษา
- **คำแปลของ UI:** อยู่ใน `web/assets/js/i18n.js` โครงสร้าง `{ en: { key: text }, zh: { key: text } }`
  - ภาษาไทยอยู่ในตัว HTML เอง (`data-i18n="key"`)
  - ย้ายไปเป็นไฟล์ `th.json`, `en.json`, `zh.json` ของ i18next / vue-i18n ได้ตรงตัว

---

## 8. สิ่งที่ต้องทำเพิ่มก่อนใช้งานจริง

1. **Backend + ฐานข้อมูลกลาง:** ให้ทุกเครื่อง (หน้างานหลายจุดสแกน) เห็นข้อมูลชุดเดียวกัน
2. **ระบบล็อกอินเจ้าหน้าที่จริง:** ต้นแบบเขียนรหัส `admin` / `wtc2027` ไว้ในโค้ดฝั่ง client ใครเปิดดูโค้ดก็เห็น ต้องลบออกทั้งหมด
   - ใช้ระบบล็อกอินจริง มีสิทธิ์แยกตามบทบาท เช่น admin, หน้างานเช็กอิน, ดูข้อมูล VIP
   - รองรับ MFA
3. **ส่งอีเมลจริง:** อีเมลยืนยันและ E-Ticket ผ่านบริการส่งอีเมล เช่น SES, SendGrid หรือ SMTP ของกรมฯ
4. **ที่เก็บไฟล์บน server:** สแกนไวรัส จำกัดชนิดไฟล์ (PDF / JPG / PNG / WebP) และขนาด 5 MB
5. **PDPA:**
   - เก็บหลักฐานการยินยอม (เวลา + ข้อความที่ยินยอม)
   - กำหนดระยะเวลาเก็บข้อมูล
   - เข้ารหัสข้อมูล VIP
   - บันทึก audit log การเข้าถึง
6. **Rate limit และ CAPTCHA:** ใส่ที่ฟอร์มลงทะเบียน และตรวจโควตา Field Trip แบบ transaction
7. **Real-time สำหรับเช็กอิน:** เลือก SSE / WebSocket และให้ server เป็นผู้ตรวจ token ทุกครั้ง
