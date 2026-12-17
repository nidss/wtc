/* =========================================================
   WTC 2027 - TypeScript types ของข้อมูลทั้งหมดในเว็บต้นแบบ
   ใช้ได้กับ React / Next.js / Vue / Nuxt / Angular / Svelte
   รูปแบบข้อมูลตรงกับที่ต้นแบบเก็บใน localStorage และไฟล์ docs/data/*.json
   ========================================================= */

/* ---------- พื้นฐาน ---------- */

/** ภาษาที่เว็บรองรับ: ไทยเป็นค่าเริ่มต้น */
export type Lang = "th" | "en" | "zh";

/** ข้อความ 3 ภาษา: ภาษาไทยต้องมีเสมอ en / zh ว่างได้ (ระบบแสดงภาษาไทยแทน) */
export interface LocalizedText {
  th: string;
  en?: string;
  zh?: string;
}

/** ตัวเลือกใน dropdown / checkbox ที่มีชื่อ 3 ภาษา */
export interface LookupItem extends LocalizedText {
  id: string;
}

/** วันเวลา ISO 8601 เช่น "2027-03-10T18:00:00+07:00" */
export type ISODateTime = string;
/** วันที่ "YYYY-MM-DD" */
export type ISODate = string;

/* ---------- ค่าคงที่และรหัส ---------- */

export type ParticipantTypeId = "th_biz" | "intl_biz" | "research" | "speaker" | "vip" | "farmer" | "gov" | "media" | "public";
export type BizRoleId = "producer" | "importer" | "exporter" | "trader" | "processor";
export type MarketStatusId = "existing" | "new";
export type BreakoutRoomId = "A" | "B" | "C" | "D";
export type SessionId = "seminar" | BreakoutRoomId;
export type TravelModeId = "local" | "domestic" | "intl";
export type HotelId = "marriott" | "other" | "none";
export type ProductId = "chips" | "pellets" | "native" | "modified" | "pulp" | "sago";
export type DownstreamId = "food" | "feed" | "paper" | "textile" | "energy" | "bioplastic" | "pharma" | "other";
export type ActivityId = "reception" | "opening" | "exhibition" | "breakout" | "networking" | "gala" | "fieldtrip";
export type SourceId = "dft" | "social" | "news" | "embassy" | "assoc" | "friend" | "other";
export type TitleId = "mr" | "mrs" | "ms" | "dr" | "prof";
export type DietId = "none" | "halal" | "veg" | "vegan" | "nopork" | "nobeef" | "allergy" | "other";
export type ContactApp = "LINE" | "WhatsApp" | "WeChat";
export type SpokenLangId = "en" | "zh" | "th" | "other";
export type InterpreterId = "none" | "th-en" | "th-zh" | "other";
export type AgendaTag = "reg" | "event" | "seminar" | "bn" | "info";

/* ---------- ข้อมูลตั้งต้นของงาน (docs/data/config.json) ---------- */

export interface EventConfig {
  /** วันเวลาเริ่มงาน ใช้กับตัวนับถอยหลังหน้าแรก */
  eventStart: ISODateTime;
  /** จำนวนที่นั่ง Field Trip */
  fieldTripQuota: number;
  phone: string;
  fax: string;
  email: string;
  hotline: string;
}

/* ---------- กิจกรรม (docs/data/activities.json) ---------- */

export interface Activity extends LocalizedText {
  id: ActivityId;
  /** ชื่อไอคอนภายในเว็บ เช่น "mic", "bus" */
  icon: string;
  /** วันที่ของงาน 1 / 2 / 3 */
  day: 1 | 2 | 3;
  /** จำนวนที่นั่งรองรับ */
  pax: number;
  /** true = เฉพาะคณะผู้แทนต่างประเทศ ไม่แสดงต่อสาธารณะและไม่เปิดให้ลงทะเบียน */
  vip?: boolean;
  /** การ์ดกว้างเต็มแถวในหน้าแรก */
  wide?: boolean;
  desc: LocalizedText;
}

/* ---------- กำหนดการ (docs/data/agenda.json) ---------- */

export interface AgendaItem {
  /** "08:00 - 09:00" หรือข้อความอิสระ เช่น "All day" */
  time: string;
  tag: AgendaTag;
  /** หัวข้อ */
  t: LocalizedText;
  /** รายละเอียด */
  d: LocalizedText;
  /** true = เฉพาะ VIP */
  vip?: boolean;
}

export interface AgendaDay {
  day: number;
  /** true = ทั้งวันเป็นของ VIP (ซ่อนจากสาธารณะ) */
  vip?: boolean;
  title: LocalizedText;
  sub: LocalizedText;
  items: AgendaItem[];
}

/* ---------- ข่าว (docs/data/news.json) ---------- */

export interface NewsItem {
  /** ชื่อไฟล์รูปใน web/assets/img/news/ (ข่าวตั้งต้น) */
  cover?: string;
  /** รหัสไฟล์ในคลังไฟล์ (ข่าวที่อัปโหลดรูปผ่าน CMS) - ระบบจริงใช้ URL แทน */
  coverFile?: string;
  cat: LocalizedText;
  date: ISODate;
  t: LocalizedText;
  d: LocalizedText;
  /** true = สร้างผ่าน CMS (ไม่ใช่ข่าวตัวอย่าง) */
  cms?: boolean;
}

/* ---------- นิทรรศการ / หน่วยงาน ---------- */

export interface ExhibitionZone {
  n: string;
  cls: string;
  label: LocalizedText;
  title: LocalizedText;
  items: { th: string[]; en: string[]; zh: string[] };
}

export interface Exhibitor {
  /** รหัสบูธบนผัง เช่น "U1", "M2", "D3" */
  code: string;
  zone: 1 | 2 | 3;
  th: string;
  en: string;
}

export interface Partner extends LocalizedText {
  /** true = เจ้าภาพ (กระทรวงพาณิชย์ / กรมการค้าต่างประเทศ) */
  host?: boolean;
}

/* ---------- ผู้ลงทะเบียน (samples/registrations.json) ---------- */

export interface Registration {
  /** "WTC27-XXXXXX" */
  id: string;
  /** โทเคนลับ ใช้ใน QR Code และลิงก์แก้ไขข้อมูล ห้ามแสดงในรายการสาธารณะ */
  token: string;
  title: TitleId;
  first: string;
  middle: string;
  last: string;
  position: string;
  org: string;
  country: string;
  phone: string;
  email: string;
  app: ContactApp | "";
  appid: string;
  type: ParticipantTypeId;
  /** มีค่าเมื่อ type เป็น th_biz หรือ intl_biz */
  role: BizRoleId[];
  /** มีค่าเมื่อ type เป็น th_biz หรือ intl_biz */
  products: ProductId[];
  /** มีค่าเมื่อ type เป็น intl_biz */
  downstream: DownstreamId[];
  /** มีค่าเมื่อ type เป็น th_biz หรือ intl_biz: ตลาดเดิม / รายใหม่ */
  market?: MarketStatusId | "";
  /** ข้อมูลบริษัทสำหรับ e-Catalog (ผู้ประกอบการ) */
  companyDesc?: string;
  website?: string;
  /** วิทยากร (type = "speaker"): หัวข้อ เวที และประวัติย่อ */
  talk?: string;
  session?: SessionId | "";
  bio?: string;
  /** กิจกรรมที่ลงทะเบียน (เฉพาะกิจกรรมที่ไม่ใช่ VIP) */
  acts: ActivityId[];
  /** ห้องย่อยที่เลือก มีค่าเมื่อ acts มี "breakout" */
  room?: BreakoutRoomId | "";
  /** สิทธิ์งานที่ต้องได้รับเชิญ เจ้าหน้าที่เป็นผู้มอบ (เช่น reception, gala) · สิทธิ์เช็กอิน = acts ∪ invites */
  invites?: ActivityId[];
  /** เที่ยวบิน: ถามเฉพาะ VIP (ไม่บังคับ) · travel / hotel ฟอร์มไม่ถามแล้ว คงไว้สำหรับข้อมูลเดิม */
  travel?: TravelModeId | "";
  arrFlight?: string;
  /** "YYYY-MM-DDTHH:mm" เวลาท้องถิ่นกรุงเทพฯ */
  arrAt?: string;
  depFlight?: string;
  depAt?: string;
  hotel?: HotelId | "";
  hotelOther?: string;
  /** ผู้ติดตาม / คู่สมรส */
  companion?: "yes" | "no";
  compName?: string;
  compRel?: string;
  /** คณะผู้แทนต่างประเทศ (type = "vip") ลงทะเบียนเอง: บันทึกคู่กับ VipDelegate (VipDelegate.reg = Registration.id) */
  delegation?: string;
  vipRole?: VipRoleId | "";
  nationality?: string;
  /** เลขหนังสือเดินทาง: ต้องเข้ารหัสและจำกัดสิทธิ์ผู้ดู */
  passport?: string;
  arrAirport?: "BKK" | "DMK" | "other" | "";
  pickup?: "yes" | "no" | "";
  medical?: string;
  /** ผู้ติดตามในคณะ VIP (สูงสุด 5 คน) · ระบบเติม companion / compName / compRel จากรายการนี้ให้ด้วย */
  vipCompanion?: "yes" | "no";
  vipCompanions?: { name: string; role: "official" | "spouse"; rel: string; passport: string }[];
  diet: DietId;
  /** รายละเอียดเมื่อ diet เป็น allergy หรือ other (บังคับกรอก) */
  dietNote?: string;
  /** ไฟล์แนบ: kind = "profile" (Company Profile), "slides" (ไฟล์นำเสนอวิทยากร) หรือ "photo" (รูปโปรไฟล์ VIP) */
  files?: { id: string; kind: "profile" | "slides" | "photo"; name: string; size: number }[];
  /** จำนวนครั้งที่พิมพ์บัตรหน้างาน */
  badgePrints?: number;
  /** ช่องทางที่ทราบข่าว: ฟอร์มไม่ถามแล้ว คงไว้สำหรับข้อมูลเดิม */
  source?: SourceId | "";
  /** ยินยอมตาม PDPA ต้องเป็น true จึงบันทึกได้ */
  pdpa: boolean;
  createdAt: ISODateTime;
  updatedAt?: ISODateTime;
  /** เวลาเช็กอินแยกตามกิจกรรม */
  checkins?: Partial<Record<ActivityId, ISODateTime>>;
  /** true เมื่อเช็กอินอย่างน้อย 1 กิจกรรม */
  checkedIn: boolean;
}

/** ข้อมูลที่ฟอร์มลงทะเบียนส่ง (ก่อนระบบสร้าง id / token / เวลา) */
export type RegistrationInput = Omit<Registration, "id" | "token" | "createdAt" | "updatedAt" | "checkins" | "checkedIn" | "invites" | "badgePrints">;

/* ---------- ห้องย่อย / MOU (wtc27_mou) ---------- */

export interface BreakoutRoom {
  id: BreakoutRoomId;
  cap: number;
  time: string;
  t: LocalizedText;
  d: LocalizedText;
  speakers: string[];
}

export type MouTypeId = "mou" | "moa" | "contract";
export type MouStatusId = "draft" | "agreed" | "signed";

export interface MouRecord {
  /** "MOU-XXXXXX" */
  id: string;
  /** เลขที่เอกสาร เช่น "MOU-01" */
  code: string;
  /** ลำดับขึ้นเวที */
  order: string;
  type: MouTypeId;
  status: MouStatusId;
  partyA: string;
  signerA?: string;
  partyB: string;
  signerB?: string;
  country?: string;
  topic: string;
  terms?: string;
  value?: string;
  createdAt: ISODateTime;
  updatedAt?: ISODateTime;
  signedAt?: ISODateTime;
}

/* ---------- เช็กอิน ---------- */

/** ข้อความใน QR Code บน E-Ticket: "WTC2027|<id>|<token>" */
export type TicketQrPayload = `WTC2027|${string}|${string}`;

export type CheckinMethod = "qr" | "manual" | "force";

/** ประวัติการเช็กอิน 1 รายการ (samples/checkin-history.json) */
export interface CheckinRecord {
  at: ISODateTime;
  /** Registration.id */
  reg: string;
  act: ActivityId;
  /** force = เจ้าหน้าที่อนุญาตให้เข้าแม้ไม่ได้ลงทะเบียนกิจกรรมนั้น */
  method: CheckinMethod;
}

/** ผลการเช็กอิน */
export type CheckinResultCode =
  | "ok"        // สำเร็จ
  | "dup"       // เช็กอินกิจกรรมนี้ไปแล้ว
  | "notfound"  // ไม่พบรหัส
  | "badtoken"  // QR ถูกแก้ไขหรือไม่ถูกต้อง
  | "notreg";   // ไม่ได้ลงทะเบียนกิจกรรมนี้ (เจ้าหน้าที่เลือก force ได้)

export interface CheckinRequest {
  /** Registration.id */
  id: string;
  /** โทเคนจาก QR ไม่ส่งเมื่อกรอกรหัสเอง */
  token?: string;
  act: ActivityId;
  method?: CheckinMethod;
  force?: boolean;
}

export interface CheckinResult {
  ok: boolean;
  code: CheckinResultCode;
  /** ข้อมูลผู้ลงทะเบียน (ไม่มีเมื่อ code = notfound) */
  registration?: Registration;
  /** เวลาที่เช็กอิน (กรณี dup คือเวลาที่เคยเช็กอินไว้) */
  at?: ISODateTime;
}

/* ---------- Business Networking ---------- */

/** โปรไฟล์บริษัท (samples/networking-profiles.json) ข้อมูลบริษัทอ้างอิงจาก Registration */
export interface NetworkingProfile {
  /** "BN27-XXXXXX" */
  id: string;
  /** Registration.id ของเจ้าของโปรไฟล์ */
  reg: string;
  desc: string;
  langs: SpokenLangId[];
  interp: InterpreterId;
  /** ข้อความถึงคู่ค้า */
  msg?: string;
  /** ชื่อไฟล์เอกสารแนะนำบริษัทที่อัปโหลด */
  file: string;
  /** รหัสไฟล์ในคลังไฟล์ - ระบบจริงใช้ URL หรือ file id จาก storage */
  fileId?: string;
  /** รหัสไฟล์รูปสินค้า / โรงงาน (สูงสุด 6 รูป) แสดงในหน้ารายละเอียดบริษัทและไฟล์ PDF โปรไฟล์ */
  photos?: string[];
  updatedAt: ISODateTime;
}

/** โปรไฟล์ที่ประกอบข้อมูลบริษัทแล้ว สำหรับแสดงในหน้าทำเนียบ */
export interface NetworkingDirectoryEntry extends NetworkingProfile {
  org: string;
  country: string;
  roles: BizRoleId[];
  products: ProductId[];
  logo?: string;
}

/** คำขอนัดหมายเจรจา (samples/meetings.json) */
export interface MeetingRequest {
  /** Registration.id ผู้ขอ */
  from: string;
  /** NetworkingProfile.id ปลายทาง */
  to: string;
  toOrg: string;
  /** ช่วงเวลา เช่น "13:30 - 14:00" */
  slot: string;
  at: ISODateTime;
}

/* ---------- คณะผู้แทนต่างประเทศ (VIP) - ข้อมูลอ่อนไหว (PDPA) ---------- */

export type VipRoleId = "head" | "member" | "official" | "spouse";
export type VipStatusId = "pending" | "confirmed" | "arrived";

/** samples/vip-delegates.json - เจ้าหน้าที่เพิ่มในหลังบ้าน หรือ VIP ลงทะเบียนเองผ่านหน้าเว็บ (มี reg) */
export interface VipDelegate {
  /** "VIP27-XXXXXX" */
  id: string;
  /** Registration.id เมื่อ VIP ลงทะเบียนเอง (ใช้ E-Ticket / QR เดียวกับระบบลงทะเบียน) */
  reg?: string;
  /** ผู้ติดตามที่เจ้าหน้าที่เพิ่มในหน้า Admin: VipDelegate.id ของรายการหลัก */
  companionOf?: string;
  /** ผู้ติดตามที่ VIP ระบุตอนลงทะเบียน: "WTC27-XXXXXX#ลำดับ" */
  regComp?: string;
  /** ต้องการรถรับจากท่าอากาศยาน */
  pickup?: "yes" | "no" | "";
  /** ที่พักที่ VIP แจ้งไว้ตอนลงทะเบียน */
  hotelPref?: string;
  /** รหัสไฟล์รูปโปรไฟล์ใน FileStore (VIP อัปโหลดตอนลงทะเบียน หรือเจ้าหน้าที่อัปโหลดในหน้า Admin) */
  photo?: string;
  status: VipStatusId;
  title: string;
  first: string;
  middle: string;
  last: string;
  gender: string;
  dob: ISODate | "";
  nationality: string;
  /** เลขหนังสือเดินทาง: ต้องเข้ารหัสและจำกัดสิทธิ์ผู้ดู */
  passport: string;
  position: string;
  org: string;
  phone: string;
  email: string;
  diet: string;
  lang: string;
  medical: string;
  delegation: string;
  country: string;
  role: VipRoleId;
  /** เที่ยวบินขาเข้า / เวลา "YYYY-MM-DDTHH:mm" / สนามบิน */
  arrFlight: string;
  arrAt: string;
  arrAirport: string;
  depFlight: string;
  depAt: string;
  carPlate: string;
  carType: string;
  driver: string;
  driverPhone: string;
  hotel: string;
  roomType: string;
  roomNo: string;
  confNo: string;
  checkIn: ISODate | "";
  checkOut: ISODate | "";
  /** เจ้าหน้าที่ประสานงาน (Liaison Officer) */
  asstName: string;
  asstPhone: string;
  asstEmail: string;
  asstLang: string;
  acts: ActivityId[];
  notes: string;
  createdAt: ISODateTime;
  updatedAt?: ISODateTime;
}

/* ---------- เนื้อหาที่แก้ผ่าน CMS ---------- */

/** ค่าที่ CMS บันทึก: ฟิลด์ที่มีจะใช้แทนค่าตั้งต้น */
export interface CmsContent {
  news?: NewsItem[];
  agenda?: AgendaDay[];
  config?: Partial<EventConfig>;
  updatedAt?: ISODateTime;
}

/* ---------- คลังไฟล์ (samples/files.json) ---------- */

export type FileSource = "networking" | "cms" | "staff" | "register";

export interface StoredFile {
  /** "FILE-XXXXXX" */
  id: string;
  name: string;
  /** MIME type เช่น application/pdf, image/webp */
  type: string;
  /** ขนาดไฟล์ (byte) */
  size: number;
  at: ISODateTime;
  source: FileSource;
  /** เจ้าของ เช่น "WTC27-XXXXXX · ชื่อบริษัท" */
  owner?: string;
  note?: string;
  /** ระบบจริง: URL สำหรับเปิด / ดาวน์โหลด (ต้นแบบเก็บตัวไฟล์ใน IndexedDB) */
  url?: string;
}

/* ---------- บันทึกการแจ้งเตือน (samples/activity-log.json) ---------- */

/** msg ขึ้นต้นด้วยประเภท เช่น [NEW] [EDIT] [BN-NEW] [MEETING] [CHECK-IN] [VIP] [CMS] [REPORT] [SYSTEM] */
export interface ActivityLog {
  at: ISODateTime;
  msg: string;
}

/* ---------- lookups.json ---------- */

export interface Lookups {
  participantTypes: LookupItem[];
  bizRoles: LookupItem[];
  products: LookupItem[];
  downstream: LookupItem[];
  sources: LookupItem[];
  contactApps: ContactApp[];
  countries: string[];
  languages: LookupItem[];
  interpreter: LookupItem[];
  titles: LookupItem[];
  diets: LookupItem[];
  vipTitles: string[];
  vipRoles: { id: VipRoleId; th: string }[];
  vipDiets: { id: string; th: string }[];
  vipRooms: string[];
  vipStatus: { id: VipStatusId; th: string; cls: string }[];
}
