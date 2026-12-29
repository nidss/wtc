/* =========================================================
   WTC 2027 - ข้อมูลเนื้อหา 3 ภาษา (อ้างอิงขอบเขตงาน TOR)
   ========================================================= */

// ประเภทหลักของผู้เข้าร่วมงาน (TOR 8.3.2 (1.2))
const PARTICIPANT_TYPES = [
  { id: "vip", th: "คณะผู้แทนต่างประเทศ (VIP)", en: "Official Delegation (VIP)", zh: "外国代表团（VIP）" },
  { id: "th_biz", th: "ผู้ประกอบการไทย", en: "Thai Entrepreneur", zh: "泰国企业" },
  { id: "intl_biz", th: "ผู้ประกอบการต่างชาติ", en: "International Entrepreneur", zh: "外国企业" },
  { id: "research", th: "นักวิจัย / นักวิชาการ", en: "Researcher / Academic", zh: "研究人员 / 学者" },
  { id: "speaker", th: "วิทยากร / ผู้บรรยาย", en: "Speaker / Presenter", zh: "演讲嘉宾" },
  { id: "farmer", th: "เกษตรกร", en: "Farmer", zh: "农民" },
  { id: "gov", th: "ข้าราชการ / หน่วยงานรัฐ", en: "Government Official", zh: "政府官员" },
  { id: "media", th: "สื่อมวลชน", en: "Media", zh: "媒体" },
  { id: "public", th: "บุคคลทั่วไป", en: "General Public", zh: "普通公众" },
];

// บทบาทผู้ประกอบการ (TOR 8.3.2 (1.3))
const BIZ_ROLES = [
  { id: "producer", th: "ผู้ผลิต", en: "Producer", zh: "生产商" },
  { id: "importer", th: "ผู้นำเข้า", en: "Importer", zh: "进口商" },
  { id: "exporter", th: "ผู้ส่งออก", en: "Exporter", zh: "出口商" },
  { id: "trader", th: "ผู้ค้า / เทรดเดอร์", en: "Trader", zh: "贸易商" },
  { id: "processor", th: "ผู้แปรรูป", en: "Processor", zh: "加工商" },
];

// สถานะทางการตลาดของผู้ประกอบการ (รักษาตลาดเดิม / เปิดตลาดใหม่)
const MARKET_STATUS = [
  { id: "existing", th: "ค้าขายอยู่แล้ว (ตลาดเดิม)", en: "Already trading (existing market)", zh: "已有贸易往来（现有市场）" },
  { id: "new", th: "รายใหม่ พร้อมเปิดตลาด", en: "New, ready to enter the market", zh: "新进入者，准备开拓市场" },
];

/* ---------------- คณะผู้แทนต่างประเทศ (VIP) ลงทะเบียนเองผ่านหน้าเว็บ ---------------- */
const DELEGATION_ROLES = [
  { id: "head", th: "หัวหน้าคณะ", en: "Head of delegation", zh: "代表团团长" },
  { id: "member", th: "สมาชิกคณะ", en: "Delegation member", zh: "代表团成员" },
  { id: "official", th: "เจ้าหน้าที่ติดตาม", en: "Accompanying official", zh: "随行官员" },
  { id: "spouse", th: "คู่สมรส / ผู้ติดตาม", en: "Spouse / companion", zh: "配偶 / 随行人员" },
];
const AIRPORTS = [
  { id: "BKK", th: "BKK - สุวรรณภูมิ", en: "BKK - Suvarnabhumi", zh: "BKK - 素万那普" },
  { id: "DMK", th: "DMK - ดอนเมือง", en: "DMK - Don Mueang", zh: "DMK - 廊曼" },
  { id: "other", th: "อื่น ๆ", en: "Other", zh: "其他" },
];
const PICKUP = [
  { id: "yes", th: "ต้องการรถรับ-ส่งจากท่าอากาศยาน", en: "Airport pick-up required", zh: "需要机场接送" },
  { id: "no", th: "ไม่ต้องการ (เดินทางเอง)", en: "Not required", zh: "不需要" },
];

/* ---------------- วันที่จัดงาน (14 - 16 มีนาคม 2570) ---------------- */
const EVENT_DATES = { 1: "2027-03-14", 2: "2027-03-15", 3: "2027-03-16" };
// วันที่แบบสั้นตามภาษา เช่น "14 มี.ค. 2570" / "14 Mar 2027" / "3月14日"
function dayDate(day, withYear = false) {
  const d = new Date(EVENT_DATES[day] + "T12:00:00+07:00");
  if (isNaN(d)) return "";
  const loc = LANG === "th" ? "th-TH" : LANG === "zh" ? "zh-CN" : "en-GB";
  return d.toLocaleDateString(loc, { day: "numeric", month: LANG === "zh" ? "long" : "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "Asia/Bangkok" });
}

/* ---------------- สถานที่จัดงานรายวัน ---------------- */
const VENUES = {
  1: { th: "โรงแรมแบงค็อก แมริออท มาร์คีส์ ควีนส์ปาร์ค", en: "Bangkok Marriott Marquis Queen's Park", zh: "曼谷万豪侯爵皇后公园酒店" },
  2: { th: "ศูนย์การประชุมแห่งชาติสิริกิติ์ (QSNCC)", en: "Queen Sirikit National Convention Center (QSNCC)", zh: "诗丽吉王后国家会议中心 (QSNCC)" },
  3: { th: "ศึกษาดูงานนอกสถานที่ (ออกเดินทางจากโรงแรม)", en: "Off-site visit (departing from the hotel)", zh: "实地考察（从酒店出发）" },
};

/* ---------------- ห้องประชุมกลุ่มย่อย A - D (วันที่ 2) ----------------
   speakers เป็นชื่อตัวอย่าง รอรายชื่อจริงจากกรมฯ · cap = จำนวนที่นั่งต่อห้อง */
const BREAKOUTS = [
  { id: "A", cap: 50, time: "13:30 - 15:30",
    t: { th: "ตลาดและการค้า", en: "Market & Trade", zh: "市场与贸易" },
    d: { th: "สถานการณ์ตลาดโลก ตลาดใหม่ (ตะวันออกกลาง อินเดีย อเมริกาใต้) และโลจิสติกส์", en: "Global market outlook, new markets (Middle East, India, South America) and logistics", zh: "全球市场形势、新兴市场（中东、印度、南美）与物流" },
    speakers: ["Speaker A1 (Sample)", "Speaker A2 (Sample)"] },
  { id: "B", cap: 50, time: "13:30 - 15:30",
    t: { th: "คุณภาพและมาตรฐาน", en: "Quality & Standards", zh: "质量与标准" },
    d: { th: "มาตรฐานสินค้า GMP / HACCP / Halal และข้อกำหนดของประเทศผู้นำเข้า", en: "GMP / HACCP / Halal standards and importing-country requirements", zh: "GMP / HACCP / 清真标准及进口国要求" },
    speakers: ["Speaker B1 (Sample)", "Speaker B2 (Sample)"] },
  { id: "C", cap: 50, time: "13:30 - 15:30",
    t: { th: "นวัตกรรมผลิตภัณฑ์ชีวภาพ", en: "Bio-based Innovation", zh: "生物基创新" },
    d: { th: "พลาสติกชีวภาพ พลังงานชีวภาพ และผลิตภัณฑ์มูลค่าสูงจากมันสำปะหลัง", en: "Bioplastics, bio-energy and high-value tapioca products", zh: "生物塑料、生物能源与高附加值木薯产品" },
    speakers: ["Speaker C1 (Sample)", "Speaker C2 (Sample)"] },
  { id: "D", cap: 50, time: "13:30 - 15:30",
    t: { th: "Smart Farming และความยั่งยืน", en: "Smart Farming & Sustainability", zh: "智慧农业与可持续发展" },
    d: { th: "พันธุ์ต้านทานโรค เครื่องจักรกล โดรน และการลดคาร์บอน", en: "Disease-resistant varieties, machinery, drones and decarbonisation", zh: "抗病品种、农业机械、无人机与减碳" },
    speakers: ["Speaker D1 (Sample)", "Speaker D2 (Sample)"] },
];

// การเดินทาง / ที่พัก (ใช้วางแผนรับส่งและจุดลงทะเบียนที่โรงแรมวันที่ 1)
const TRAVEL_MODES = [
  { id: "local", th: "อยู่ในกรุงเทพฯ / ปริมณฑล", en: "Based in Bangkok area", zh: "在曼谷及周边" },
  { id: "domestic", th: "เดินทางจากต่างจังหวัด", en: "Travelling from another province", zh: "从泰国其他府前来" },
  { id: "intl", th: "เดินทางจากต่างประเทศ (เครื่องบิน)", en: "Flying in from abroad", zh: "从国外乘机前来" },
];
const HOTELS = [
  { id: "marriott", th: "Bangkok Marriott Marquis Queen's Park (โรงแรมหลักของงาน)", en: "Bangkok Marriott Marquis Queen's Park (official hotel)", zh: "曼谷万豪侯爵皇后公园酒店（大会官方酒店）" },
  { id: "other", th: "โรงแรมอื่น", en: "Other hotel", zh: "其他酒店" },
  { id: "none", th: "ไม่ได้พักโรงแรม", en: "Not staying at a hotel", zh: "不住酒店" },
];

/* ---------------- MOU / MOA (TOR: พิธีลงนามบันทึกความเข้าใจ) ---------------- */
const MOU_TYPES = [
  { id: "mou", th: "MOU บันทึกความเข้าใจ" }, { id: "moa", th: "MOA บันทึกข้อตกลง" }, { id: "contract", th: "สัญญาซื้อขาย / LOI" },
];
const MOU_STATUS = [
  { id: "draft", th: "ร่าง / เจรจา", cls: "" }, { id: "agreed", th: "ตกลงแล้ว รอลงนาม", cls: "g" }, { id: "signed", th: "ลงนามแล้ว", cls: "ok" },
];

const PRODUCTS = [
  { id: "chips", th: "มันเส้น", en: "Tapioca Chips", zh: "木薯干片" },
  { id: "pellets", th: "มันอัดเม็ด", en: "Tapioca Pellets", zh: "木薯颗粒" },
  { id: "native", th: "แป้งมันสำปะหลังดิบ", en: "Native Tapioca Starch", zh: "原木薯淀粉" },
  { id: "modified", th: "แป้งมันสำปะหลังแปรรูป", en: "Modified Tapioca Starch", zh: "变性木薯淀粉" },
  { id: "pulp", th: "กากมัน", en: "Tapioca Pulp", zh: "木薯渣" },
  { id: "sago", th: "สาคู", en: "Sago / Tapioca Pearl", zh: "西米 / 木薯珍珠" },
];

// ธุรกิจปลายน้ำสำหรับผู้ประกอบการต่างชาติ
const DOWNSTREAM = [
  { id: "food", th: "อุตสาหกรรมอาหารและเครื่องดื่ม", en: "Food & Beverage", zh: "食品饮料" },
  { id: "feed", th: "อุตสาหกรรมอาหารสัตว์", en: "Animal Feed", zh: "动物饲料" },
  { id: "paper", th: "อุตสาหกรรมกระดาษ", en: "Paper", zh: "造纸" },
  { id: "textile", th: "อุตสาหกรรมสิ่งทอ", en: "Textile", zh: "纺织" },
  { id: "energy", th: "พลังงานชีวภาพ / เอทานอล", en: "Bio-energy / Ethanol", zh: "生物能源 / 乙醇" },
  { id: "bioplastic", th: "พลาสติกชีวภาพ / บรรจุภัณฑ์", en: "Bioplastics / Packaging", zh: "生物塑料 / 包装" },
  { id: "pharma", th: "ยา / เครื่องสำอาง", en: "Pharma / Cosmetics", zh: "医药 / 化妆品" },
  { id: "other", th: "อื่น ๆ", en: "Others", zh: "其他" },
];

// กิจกรรมภายใต้โครงการ (TOR 7.4 / 8.4)
const ACTIVITIES = [
  {
    id: "reception", icon: "glass", day: 1, pax: 350, vip: true,
    th: "งานเลี้ยงต้อนรับ (Welcome Reception)", en: "Welcome Reception", zh: "欢迎招待会",
    desc: {
      th: "ค่ำคืนแรกแห่งการพบปะ พร้อมการแสดงที่สะท้อนอัตลักษณ์ความเป็นไทยร่วมสมัย",
      en: "An opening night of networking, featuring a contemporary Thai cultural performance.",
      zh: "首晚交流酒会，并呈现具有泰国现代特色的文化表演。",
    },
  },
  {
    id: "opening", icon: "mic", day: 2, pax: 600, wide: true,
    th: "พิธีเปิด · ลงนาม MOU/MOA · สัมมนาวิชาการ", en: "Opening Ceremony · MOU/MOA Signing · Seminar", zh: "开幕式 · MOU/MOA 签约 · 学术研讨会",
    desc: {
      th: "พิธีเปิดพร้อม Multimedia Presentation แบบ 3D/AR การลงนามความร่วมมือ และเวทีสัมมนาโดยผู้เชี่ยวชาญระดับโลก พร้อมล่ามแปลพร้อมกัน",
      en: "Grand opening with a 3D/AR multimedia show, MOU/MOA signing and a seminar with global experts, with simultaneous interpretation.",
      zh: "开幕式配合 3D/AR 多媒体演示、合作备忘录签署，以及全球专家学术研讨会，全程提供同声传译。",
    },
  },
  {
    id: "exhibition", icon: "booth", day: 2, pax: 600,
    th: "นิทรรศการมันสำปะหลัง", en: "Tapioca Exhibition", zh: "木薯展览",
    desc: {
      th: "เล่าเรื่องอุตสาหกรรมตั้งแต่ต้นน้ำ กลางน้ำ ถึงปลายน้ำ พร้อมสาธิตทำอาหารและ Photobooth AR/VR",
      en: "Storytelling from upstream to downstream, with cooking demos and an AR/VR photobooth.",
      zh: "讲述从上游到下游的产业故事，并设有烹饪示范和 AR/VR 拍照区。",
    },
  },
  {
    id: "breakout", icon: "group", day: 2, pax: 200,
    th: "การประชุมกลุ่มย่อย", en: "Breakout Sessions", zh: "分组会议",
    desc: {
      th: "อย่างน้อย 4 ห้อง แลกเปลี่ยนข้อมูลการค้า ขยายตลาด และยกระดับมาตรฐานสินค้า",
      en: "At least 4 rooms on trade information, market expansion and product standards.",
      zh: "至少 4 个会场，交流贸易信息、市场拓展与产品标准提升。",
    },
  },
  {
    id: "networking", icon: "shake", day: 2, pax: 300,
    th: "Business Networking", en: "Business Networking", zh: "商务对接会",
    desc: {
      th: "จับคู่เจรจาธุรกิจระหว่างผู้ส่งออกไทยกับผู้นำเข้าต่างประเทศ พร้อมล่ามประจำโต๊ะ",
      en: "Matchmaking between Thai exporters and international importers, with table interpreters.",
      zh: "泰国出口商与外国进口商一对一洽谈，配备桌边翻译。",
    },
  },
  {
    id: "gala", icon: "star", day: 2, pax: 350, vip: true,
    th: "งานเลี้ยงรับรอง (Gala Dinner)", en: "Gala Dinner", zh: "欢迎晚宴",
    desc: {
      th: "ค่ำคืนแห่งการเฉลิมฉลอง พร้อมการแสดงศิลปวัฒนธรรมไทยร่วมสมัยและดนตรีสากล",
      en: "A celebratory evening with contemporary Thai arts and international music.",
      zh: "庆祝之夜，呈现泰国现代艺术表演与国际音乐演出。",
    },
  },
  {
    id: "fieldtrip", icon: "bus", day: 3, pax: 100,
    th: "ศึกษาดูงาน (Field Trip)", en: "Field Trip", zh: "实地考察",
    desc: {
      th: "เยี่ยมชมกระบวนการผลิตและนวัตกรรมในอุตสาหกรรมมันสำปะหลังของไทย (จำนวนจำกัด)",
      en: "Visit production sites and innovations in Thailand's tapioca industry (limited seats).",
      zh: "参观泰国木薯产业的生产流程与创新成果（名额有限）。",
    },
  },
];

const SOURCES = [
  { id: "dft", th: "สื่อประชาสัมพันธ์ของกรมการค้าต่างประเทศ", en: "DFT official channels", zh: "泰国对外贸易厅官方渠道" },
  { id: "social", th: "โซเชียลมีเดีย", en: "Social media", zh: "社交媒体" },
  { id: "news", th: "ข่าว / หนังสือพิมพ์ / โทรทัศน์", en: "News / Newspaper / TV", zh: "新闻 / 报纸 / 电视" },
  { id: "embassy", th: "สถานทูต / สำนักงานส่งเสริมการค้าในต่างประเทศ", en: "Embassy / Thai Trade Office", zh: "大使馆 / 泰国驻外商务处" },
  { id: "assoc", th: "สมาคมการค้า", en: "Trade association", zh: "行业协会" },
  { id: "friend", th: "เพื่อน / คู่ค้าแนะนำ", en: "Friend / Partner referral", zh: "朋友 / 合作伙伴推荐" },
  { id: "other", th: "อื่น ๆ", en: "Other", zh: "其他" },
];

const CONTACT_APPS = ["LINE", "WhatsApp", "WeChat"];

const COUNTRIES = [
  "Thailand", "China", "Hong Kong SAR", "Taiwan", "Japan", "Korea", "Vietnam", "Lao PDR", "Cambodia", "Myanmar",
  "Indonesia", "Malaysia", "Philippines", "Singapore", "India", "Bangladesh", "Australia", "New Zealand",
  "United States", "Canada", "Brazil", "Colombia", "Mexico", "United Kingdom", "Germany", "Netherlands",
  "France", "Belgium", "Italy", "Spain", "Russia", "Türkiye", "Saudi Arabia", "United Arab Emirates",
  "Egypt", "Nigeria", "South Africa", "Other",
];

const LANGS_SPOKEN = [
  { id: "en", th: "อังกฤษ", en: "English", zh: "英语" },
  { id: "zh", th: "จีน", en: "Chinese", zh: "中文" },
  { id: "th", th: "ไทย", en: "Thai", zh: "泰语" },
  { id: "other", th: "อื่น ๆ", en: "Other", zh: "其他" },
];

const INTERPRETER = [
  { id: "none", th: "ไม่ต้องการล่าม", en: "No interpreter needed", zh: "不需要翻译" },
  { id: "th-en", th: "ไทย - อังกฤษ", en: "Thai - English", zh: "泰语 - 英语" },
  { id: "th-zh", th: "ไทย - จีน", en: "Thai - Chinese", zh: "泰语 - 中文" },
  { id: "other", th: "ภาษาอื่น ๆ", en: "Other language", zh: "其他语言" },
];

/* ---------------- กำหนดการ (เบื้องต้น) ---------------- */
const AGENDA = [
  {
    day: 1, vip: true,
    title: { th: "วันที่ 1 · Welcome", en: "Day 1 · Welcome", zh: "第一天 · 欢迎" },
    sub: { th: "การเดินทางและงานเลี้ยงต้อนรับ", en: "Arrival & Welcome Reception", zh: "抵达与欢迎招待会" },
    items: [
      { time: "All day", tag: "info", t: { th: "ต้อนรับคณะผู้แทนต่างประเทศ ณ ท่าอากาศยาน", en: "Airport welcome for international delegates", zh: "机场迎接外国代表团" },
        d: { th: "Help Desk ณ ท่าอากาศยานสุวรรณภูมิและดอนเมือง พร้อมรถรับส่งไปยังโรงแรม", en: "Help desks at Suvarnabhumi and Don Mueang airports with shuttle service to hotels", zh: "素万那普机场和廊曼机场设有服务台，并提供前往酒店的接驳车" } },
      { time: "17:30 - 18:30", tag: "reg", t: { th: "ลงทะเบียน (สแกน QR Code)", en: "Registration (QR code check-in)", zh: "签到（扫描二维码）" },
        d: { th: "รับบัตรเข้างาน (Badge) และ Welcome Kit", en: "Collect badges and welcome kits", zh: "领取证件和欢迎礼包" } },
      { time: "18:30 - 22:00", tag: "event", t: { th: "งานเลี้ยงต้อนรับ (Welcome Reception)", en: "Welcome Reception", zh: "欢迎招待会" },
        room: { th: "The Signature Grand Ballroom · ชั้น Lobby", en: "The Signature Grand Ballroom · Lobby Level", zh: "The Signature Grand Ballroom · 大堂层" },
        d: { th: "การแสดงชุดพิเศษสะท้อนอัตลักษณ์ความเป็นไทยร่วมสมัย", en: "Special performance reflecting contemporary Thai identity", zh: "展现泰国现代特色的特别表演" } },
    ],
  },
  {
    day: 2,
    title: { th: "วันที่ 2 · Conference", en: "Day 2 · Conference", zh: "第二天 · 大会" },
    sub: { th: "พิธีเปิด สัมมนา นิทรรศการ และ Business Networking", en: "Opening, Seminar, Exhibition & Networking", zh: "开幕、研讨、展览与商务对接" },
    items: [
      { time: "08:00 - 09:00", tag: "reg", t: { th: "ลงทะเบียน · เปิดนิทรรศการ", en: "Registration · Exhibition opens", zh: "签到 · 展览开放" },
        d: { th: "รับประทานอาหารว่างที่ทำจากมันสำปะหลัง", en: "Coffee break featuring tapioca-based snacks", zh: "茶歇提供木薯制作的点心" } },
      { time: "09:00 - 09:45", tag: "event", t: { th: "พิธีเปิด และ Multimedia Presentation 3D/AR", en: "Opening Ceremony & 3D/AR Multimedia Presentation", zh: "开幕式及 3D/AR 多媒体演示" },
        d: { th: "กล่าวรายงานโดยอธิบดีกรมการค้าต่างประเทศ และกล่าวเปิดโดยประธานในพิธี", en: "Report by the DFT Director-General and opening address by the guest of honour", zh: "对外贸易厅厅长致辞，主宾宣布开幕" } },
      { time: "09:45 - 10:15", tag: "event", t: { th: "พิธีลงนามบันทึกความเข้าใจ (MOU) / ข้อตกลง (MOA)", en: "MOU / MOA Signing Ceremony", zh: "合作备忘录 / 协议签署仪式" },
        d: { th: "ความร่วมมือระหว่างภาครัฐและเอกชนไทยกับคู่ค้าต่างประเทศ", en: "Cooperation between Thai public-private sectors and international partners", zh: "泰国政企与外国合作伙伴的合作" } },
      { time: "10:30 - 12:00", tag: "seminar", t: { th: "สัมมนาวิชาการ: Global Tapioca Outlook 2027", en: "Seminar: Global Tapioca Outlook 2027", zh: "研讨会：2027 全球木薯展望" },
        d: { th: "สถานการณ์ตลาดโลก ตลาดใหม่ที่มีศักยภาพ และทิศทางนวัตกรรม (ล่ามแปล TH/EN/CN)", en: "Global market, emerging markets and innovation trends (TH/EN/CN interpretation)", zh: "全球市场、新兴市场与创新趋势（泰/英/中同传）" } },
      { time: "12:00 - 13:30", tag: "info", t: { th: "อาหารกลางวัน · สาธิตทำอาหารจากมันสำปะหลัง", en: "Lunch · Tapioca cooking demonstration", zh: "午餐 · 木薯美食烹饪示范" },
        d: { th: "Thai/International Buffet มีอาหารฮาลาลและมังสวิรัติ", en: "Thai/International buffet with halal and vegetarian options", zh: "泰式/国际自助餐，提供清真和素食选择" } },
      { time: "13:30 - 15:30", tag: "seminar", t: { th: "ประชุมกลุ่มย่อย 4 ห้อง", en: "Breakout Sessions (4 rooms)", zh: "分组会议（4 个会场）" },
        d: { th: "A: ตลาดและการค้า · B: คุณภาพและมาตรฐาน · C: นวัตกรรมผลิตภัณฑ์ชีวภาพ · D: Smart Farming และความยั่งยืน", en: "A: Market & Trade · B: Quality & Standards · C: Bio-based Innovation · D: Smart Farming & Sustainability", zh: "A：市场与贸易 · B：质量与标准 · C：生物基创新 · D：智慧农业与可持续发展" } },
      { time: "13:30 - 16:30", tag: "bn", t: { th: "Business Networking", en: "Business Networking", zh: "商务对接会" },
        d: { th: "เจรจาจับคู่ธุรกิจตามตารางนัดหมาย พร้อมล่ามประจำโต๊ะ", en: "Scheduled one-on-one meetings with table interpreters", zh: "按预约进行一对一洽谈，配备桌边翻译" } },
      { time: "18:30 - 22:00", tag: "event", vip: true, t: { th: "งานเลี้ยงรับรอง (Gala Dinner)", en: "Gala Dinner", zh: "欢迎晚宴" },
        room: { th: "The Signature Grand Ballroom · ชั้น Lobby", en: "The Signature Grand Ballroom · Lobby Level", zh: "The Signature Grand Ballroom · 大堂层" },
        d: { th: "การแสดงศิลปวัฒนธรรมไทยร่วมสมัยและดนตรีสากล", en: "Contemporary Thai arts and international music performances", zh: "泰国现代艺术与国际音乐表演" } },
    ],
  },
  {
    day: 3,
    title: { th: "วันที่ 3 · Field Trip", en: "Day 3 · Field Trip", zh: "第三天 · 实地考察" },
    sub: { th: "ศึกษาดูงานอุตสาหกรรมมันสำปะหลัง", en: "Tapioca industry site visit", zh: "木薯产业参观" },
    items: [
      { time: "07:30", tag: "info", t: { th: "ออกเดินทางจากโรงแรม", en: "Depart from hotel", zh: "从酒店出发" },
        d: { th: "รถบัสปรับอากาศพร้อมรถนำขบวนและล่ามประจำรถ", en: "Air-conditioned coaches with police escort and on-board interpreters", zh: "空调大巴，警车开道，随车翻译" } },
      { time: "09:30 - 12:00", tag: "event", t: { th: "ศึกษาดูงานโรงงานแปรรูปและนวัตกรรม", en: "Visit processing plant & innovation centre", zh: "参观加工厂与创新中心" },
        d: { th: "ตัวอย่างเส้นทาง: นครราชสีมา / ชลบุรี / พระนครศรีอยุธยา (ตามที่กรมฯ กำหนด)", en: "Sample routes: Nakhon Ratchasima / Chonburi / Ayutthaya (to be confirmed)", zh: "参考路线：呵叻 / 春武里 / 大城（待确认）" } },
      { time: "12:00 - 13:00", tag: "info", t: { th: "อาหารกลางวัน", en: "Lunch", zh: "午餐" }, d: { th: "", en: "", zh: "" } },
      { time: "13:00 - 15:30", tag: "event", t: { th: "เยี่ยมชมแปลงเกษตรกรรมอัจฉริยะ (Smart Farming)", en: "Smart farming site visit", zh: "参观智慧农业示范田" },
        d: { th: "พันธุ์มันต้านทานโรค เครื่องจักรกล และโดรนเพื่อการเกษตร", en: "Disease-resistant varieties, machinery and agricultural drones", zh: "抗病品种、农业机械与农业无人机" } },
      { time: "18:00", tag: "info", t: { th: "เดินทางกลับถึงโรงแรม", en: "Return to hotel", zh: "返回酒店" }, d: { th: "", en: "", zh: "" } },
    ],
  },
];
/* ส่วนที่แสดงต่อสาธารณะ: ไม่รวมกิจกรรม/กำหนดการเฉพาะคณะผู้แทนต่างประเทศ (vip) */
/* ---------------- เนื้อหาที่เจ้าหน้าที่แก้ไขผ่านระบบ CMS (หน้า Admin) ----------------
   ค่าที่บันทึกใน localStorage "wtc27_cms" จะแทนค่าตั้งต้นในไฟล์นี้: กำหนดการ ข่าว และข้อมูลติดต่อ */
const CMS_DEFAULT = { agenda: JSON.parse(JSON.stringify(AGENDA)) };
(function applyCms() {
  const cms = Store.get("wtc27_cms", null);
  if (!cms) return;
  if (Array.isArray(cms.agenda)) AGENDA.splice(0, AGENDA.length, ...cms.agenda);
  if (cms.config) Object.assign(WTC_CONFIG, cms.config);
})();

const PUBLIC_ACTS = ACTIVITIES.filter((a) => !a.vip);
const PUBLIC_AGENDA = AGENDA.filter((d) => !d.vip).map((d) => ({ ...d, items: d.items.filter((it) => !it.vip) }));
/* หน้าแรก: แสดงวันที่ 1 (งานเลี้ยงต้อนรับ) ด้วย โดยติดป้าย "เฉพาะผู้ได้รับเชิญ" ส่วน Gala Dinner ยังไม่แสดง */
const HOME_ACTS = ACTIVITIES.filter((a) => !a.vip || a.day === 1);
const HOME_AGENDA = AGENDA.map((d) => ({ ...d, items: d.items.filter((it) => !it.vip) }));

const AGENDA_TAGS = {
  reg: { th: "ลงทะเบียน", en: "Registration", zh: "签到" },
  event: { th: "พิธีการ / กิจกรรม", en: "Ceremony", zh: "仪式活动" },
  seminar: { th: "สัมมนา", en: "Seminar", zh: "研讨" },
  bn: { th: "จับคู่ธุรกิจ", en: "Networking", zh: "对接" },
  info: { th: "ทั่วไป", en: "General", zh: "一般" },
};

/* ---------------- นิทรรศการ 3 โซน (TOR 8.4.3) ---------------- */
const ZONES = [
  {
    n: "01", cls: "z1",
    label: { th: "โซนต้นน้ำ", en: "UPSTREAM ZONE", zh: "上游展区" },
    title: { th: "เกษตรอัจฉริยะ & พันธุ์มันคุณภาพ", en: "Smart Farming & Quality Varieties", zh: "智慧农业与优质品种" },
    items: {
      th: ["ผลงานหน่วยงานรัฐด้านการเพาะปลูกและ Smart Farming", "เกษตรกรผู้ปลูกมันสำปะหลังต้นแบบ", "ท่อนพันธุ์มันต่าง ๆ รวมพันธุ์ต้านทานโรค (10+ หัว)", "เครื่องจักรกล เครื่องขุด และโดรนเพื่อการเกษตร"],
      en: ["Government showcases on cultivation & smart farming", "Model cassava farmers", "Cassava varieties incl. disease-resistant (10+ samples)", "Machinery, harvesters and agricultural drones"],
      zh: ["政府部门种植与智慧农业成果", "木薯示范种植户", "各类木薯品种，包括抗病品种（10 个以上）", "农业机械、收获机与农业无人机"],
    },
  },
  {
    n: "02", cls: "z2",
    label: { th: "โซนกลางน้ำ", en: "MIDSTREAM ZONE", zh: "中游展区" },
    title: { th: "การแปรรูป & สินค้ามันสำปะหลัง", en: "Processing & Tapioca Products", zh: "加工与木薯产品" },
    items: {
      th: ["มันเส้น มันอัดเม็ด แป้งมันดิบ แป้งแปรรูป", "กากมัน สาคู ฟลาวมันสำปะหลัง", "สาธิตทำอาหารโดย Celebrity Chef / Influencer", "แจกชิมอาหารจากมันสำปะหลัง 300+ ชุด"],
      en: ["Chips, pellets, native & modified starch", "Pulp, sago and tapioca flour", "Cooking show by a celebrity chef / influencer", "300+ tasting portions of tapioca dishes"],
      zh: ["木薯干片、颗粒、原淀粉与变性淀粉", "木薯渣、西米与木薯粉", "名厨 / 网红烹饪表演", "300 份以上木薯美食试吃"],
    },
  },
  {
    n: "03", cls: "z3",
    label: { th: "โซนปลายน้ำ", en: "DOWNSTREAM ZONE", zh: "下游展区" },
    title: { th: "นวัตกรรม & อุตสาหกรรมแห่งอนาคต", en: "Innovation & Future Industries", zh: "创新与未来产业" },
    items: {
      th: ["งานวิจัยและผลิตภัณฑ์นวัตกรรมจากมันสำปะหลัง", "วัตถุดิบทางเลือกเพื่อสุขภาพ (Health Trend)", "Food Security และอุตสาหกรรมชีวภาพ", "Photobooth AR/VR รับภาพผ่าน QR Code"],
      en: ["Research and innovative tapioca products", "Alternative raw materials for health trends", "Food security and bio-based industries", "AR/VR photobooth with QR download"],
      zh: ["木薯科研与创新产品", "健康趋势的替代原料", "粮食安全与生物产业", "AR/VR 拍照区，扫码下载照片"],
    },
  },
];

// รายชื่อผู้ร่วมจัดแสดง (ตามที่ TOR ระบุเป็นตัวอย่าง) - code ตรงกับบูธบนผัง
const EXHIBITORS = [
  { code: "U1", zone: 1, th: "กรมส่งเสริมการเกษตร", en: "Department of Agricultural Extension" },
  { code: "U2", zone: 1, th: "กรมวิชาการเกษตร", en: "Department of Agriculture" },
  { code: "U3", zone: 1, th: "กรมการค้าภายใน", en: "Department of Internal Trade" },
  { code: "U4", zone: 1, th: "สำนักงานนโยบายและยุทธศาสตร์การค้า", en: "Trade Policy and Strategy Office" },
  { code: "U5", zone: 1, th: "มหาวิทยาลัยเกษตรศาสตร์", en: "Kasetsart University" },
  { code: "U6", zone: 1, th: "สำนักงานมาตรฐานสินค้าเกษตรและอาหารแห่งชาติ (มกอช.)", en: "ACFS" },
  { code: "U7", zone: 1, th: "GISTDA", en: "GISTDA" },
  { code: "U8", zone: 1, th: "มูลนิธิสถาบันพัฒนามันสำปะหลังแห่งประเทศไทย", en: "Thai Tapioca Development Institute" },
  { code: "U9", zone: 1, th: "เกษตรกรต้นแบบ (3 ราย)", en: "Model Farmers (3)" },
  { code: "M1", zone: 2, th: "สมาคมมันสำปะหลังที่เกี่ยวข้อง (1)", en: "Tapioca Trade Association (1)" },
  { code: "M2", zone: 2, th: "สมาคมมันสำปะหลังที่เกี่ยวข้อง (2)", en: "Tapioca Trade Association (2)" },
  { code: "M3", zone: 2, th: "สมาคมมันสำปะหลังที่เกี่ยวข้อง (3)", en: "Tapioca Trade Association (3)" },
  { code: "M4", zone: 2, th: "เวทีสาธิตการทำอาหาร", en: "Cooking Demo Stage" },
  { code: "D1", zone: 3, th: "กรมทรัพย์สินทางปัญญา", en: "Department of Intellectual Property" },
  { code: "D2", zone: 3, th: "บพข.", en: "PMU-C" },
  { code: "D3", zone: 3, th: "สวทช.", en: "NSTDA" },
  { code: "D4", zone: 3, th: "มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี", en: "KMUTT" },
  { code: "D5", zone: 3, th: "ผู้ประกอบการนวัตกรรม", en: "Innovation Companies" },
  { code: "D6", zone: 3, th: "Photobooth AR/VR", en: "AR/VR Photobooth" },
];

/* ---------------- ข่าวสาร (ตัวอย่าง) ---------------- */
const NEWS = [
  {
    cover: "registration.webp",
    cat: { th: "ประกาศ", en: "Announcement", zh: "公告" }, date: "2027-01-15",
    t: { th: "เปิดลงทะเบียน World Tapioca Conference 2027 อย่างเป็นทางการ", en: "Registration for World Tapioca Conference 2027 is now open", zh: "2027 世界木薯大会正式开放注册" },
    d: { th: "ผู้สนใจทั้งชาวไทยและต่างชาติสามารถลงทะเบียนออนไลน์และรับ E-Ticket ผ่านอีเมลได้ทันที", en: "Thai and international participants can register online and receive their E-Ticket instantly by email.", zh: "泰国及外国参会者可在线注册，并立即通过邮件获取电子门票。" },
  },
  {
    cover: "networking.webp",
    cat: { th: "Business Networking", en: "Business Networking", zh: "商务对接" }, date: "2027-01-28",
    t: { th: "เปิดระบบจับคู่ธุรกิจ ผู้ส่งออกไทย - ผู้นำเข้าต่างประเทศ", en: "Business matchmaking system now live", zh: "商务对接系统正式上线" },
    d: { th: "สร้างโปรไฟล์ธุรกิจ ค้นหาคู่ค้า และนัดหมายเจรจาล่วงหน้าพร้อมล่ามประจำโต๊ะ", en: "Create a business profile, search partners and book meetings with table interpreters.", zh: "创建企业档案、搜索合作伙伴并提前预约洽谈，配备翻译。" },
  },
  {
    cover: "exhibition.webp",
    cat: { th: "นิทรรศการ", en: "Exhibition", zh: "展览" }, date: "2027-02-10",
    t: { th: "เปิดผังนิทรรศการ 3 โซน ต้นน้ำ - กลางน้ำ - ปลายน้ำ", en: "Exhibition map revealed: Upstream, Midstream, Downstream", zh: "展览平面图公布：上游、中游、下游三大展区" },
    d: { th: "ชมนวัตกรรมมันสำปะหลังไทยครบวงจร พร้อมดาวน์โหลดผังนิทรรศการเป็นไฟล์ PDF", en: "Explore Thailand's full tapioca value chain and download the map as PDF.", zh: "全面了解泰国木薯产业链，并可下载 PDF 版展区图。" },
  },
];

const PARTNERS = [
  { host: true, th: "กระทรวงพาณิชย์", en: "Ministry of Commerce", zh: "泰国商务部" },
  { host: true, th: "กรมการค้าต่างประเทศ", en: "Department of Foreign Trade", zh: "泰国对外贸易厅" },
  { th: "กรมส่งเสริมการเกษตร", en: "Dept. of Agricultural Extension", zh: "农业推广厅" },
  { th: "กรมวิชาการเกษตร", en: "Department of Agriculture", zh: "农业厅" },
  { th: "กรมการค้าภายใน", en: "Department of Internal Trade", zh: "国内贸易厅" },
  { th: "สำนักงานนโยบายและยุทธศาสตร์การค้า", en: "Trade Policy and Strategy Office", zh: "贸易政策与战略办公室" },
  { th: "มหาวิทยาลัยเกษตรศาสตร์", en: "Kasetsart University", zh: "农业大学" },
  { th: "มกอช.", en: "ACFS", zh: "国家农产品与食品标准局" },
  { th: "GISTDA", en: "GISTDA", zh: "地理信息与空间技术发展局" },
  { th: "มูลนิธิสถาบันพัฒนามันสำปะหลังแห่งประเทศไทย", en: "Thai Tapioca Development Institute", zh: "泰国木薯发展研究所基金会" },
  { th: "สวทช.", en: "NSTDA", zh: "国家科技发展署" },
  { th: "บพข.", en: "PMU-C", zh: "国家竞争力提升项目管理署" },
  { th: "กรมทรัพย์สินทางปัญญา", en: "Department of Intellectual Property", zh: "知识产权厅" },
  { th: "มจธ.", en: "KMUTT", zh: "吞武里先皇理工大学" },
];

/* ข่าวจาก CMS (ประกาศไว้หลัง NEWS) */
const NEWS_DEFAULT = JSON.parse(JSON.stringify(NEWS));
(function applyCmsNews() {
  const cms = Store.get("wtc27_cms", null);
  if (cms && Array.isArray(cms.news)) NEWS.splice(0, NEWS.length, ...cms.news);
})();

/* ---------- Business Networking / E-Catalog: บริษัทตัวอย่างและรูปสินค้า ---------- */
// โปรไฟล์ตัวอย่าง (บริษัทสมมติ เพื่อสาธิตระบบค้นหา)
const SAMPLE_BN = [
  { id: "S1", logo: "golden-root.svg", org: "Golden Root Starch Co., Ltd.", country: "Thailand", roles: ["producer", "exporter"], products: ["native", "modified"], langs: ["th", "en", "zh"], interp: "none",
    desc: "Native and modified tapioca starch producer, 1,200 t/day capacity. FSSC 22000, Halal, Kosher certified.",
    founded: 1996, staff: "350", volume: "1,200 t/day", certs: ["FSSC 22000", "Halal", "Kosher", "ISO 14001"], markets: "China, Japan, Indonesia, EU", web: "goldenroot.example", use: ["food", "paper"], contact: "Mr. Somchai P. · Export Manager" },
  { id: "S2", logo: "isan-tapioca.svg", org: "Isan Tapioca Export Co., Ltd.", country: "Thailand", roles: ["exporter"], products: ["chips", "pellets"], langs: ["th", "en"], interp: "th-zh",
    desc: "Tapioca chips and pellets exporter from Nakhon Ratchasima, shipping bulk and container to Asia and Europe.",
    founded: 2004, staff: "120", volume: "40,000 t/month", certs: ["GMP", "HACCP"], markets: "China, Vietnam, Netherlands", web: "isantapioca.example", use: ["feed", "energy"], contact: "Ms. Kanokwan S. · Sales Director" },
  { id: "S3", logo: "chao-phraya.svg", org: "Chao Phraya Sago Industry", country: "Thailand", roles: ["producer", "exporter"], products: ["sago", "native"], langs: ["th", "en"], interp: "none",
    desc: "Tapioca pearl and sago manufacturer for bubble tea and dessert brands worldwide.",
    founded: 1988, staff: "210", volume: "150 t/day", certs: ["BRCGS", "Halal", "FDA"], markets: "Taiwan, USA, Australia, Middle East", web: "cpsago.example", use: ["food"], contact: "Mr. Anan T. · Managing Director" },
  { id: "S4", logo: "anatolia.svg", org: "Anatolia Food Ingredients", country: "Türkiye", roles: ["importer"], products: ["native", "modified"], langs: ["en"], interp: "th-en",
    desc: "Food ingredient distributor seeking modified starch for confectionery and dairy applications.",
    founded: 2011, staff: "85", volume: "2,000 t/month (target)", certs: ["ISO 22000"], markets: "Türkiye, Balkans, Caucasus", web: "anatoliafood.example", use: ["food"], contact: "Mr. Emre K. · Procurement Head" },
  { id: "S5", logo: "guangxi-feed.svg", org: "Guangxi Feed Trading", country: "China", roles: ["importer"], products: ["chips", "pellets", "pulp"], langs: ["zh"], interp: "th-zh",
    desc: "Animal feed and ethanol raw material buyer, 30,000 t/month import volume.",
    founded: 2002, staff: "160", volume: "30,000 t/month", certs: ["ISO 9001"], markets: "Southern China", web: "gxfeed.example", use: ["feed", "energy"], contact: "Mr. Li Wei · General Manager" },
  { id: "S6", logo: "seoul-bio.svg", org: "Seoul Bio Materials", country: "Korea", roles: ["importer"], products: ["modified"], langs: ["en"], interp: "th-en",
    desc: "Bioplastic and packaging company looking for long-term starch supply partners.",
    founded: 2015, staff: "60", volume: "800 t/month", certs: ["ISO 9001", "OK Compost"], markets: "Korea, Japan", web: "seoulbio.example", use: ["bioplastic"], contact: "Ms. Park Ji-yeon · Sourcing Lead" },
  { id: "S7", logo: "rio-paper.svg", org: "Rio Paper Solutions", country: "Brazil", roles: ["importer"], products: ["modified"], langs: ["en", "other"], interp: "th-en",
    desc: "Paper mill group sourcing cationic and oxidized tapioca starch.",
    founded: 1979, staff: "1,400", volume: "5,000 t/month", certs: ["FSC", "ISO 14001"], markets: "Brazil, Latin America", web: "riopaper.example", use: ["paper"], contact: "Mr. Carlos M. · Raw Materials Buyer" },
  { id: "S8", logo: "gulf-dessert.svg", org: "Gulf Dessert Trading LLC", country: "United Arab Emirates", roles: ["importer"], products: ["sago", "native"], langs: ["en"], interp: "th-en",
    desc: "Importer of tapioca pearls and starch for the Middle East food service market.",
    founded: 2009, staff: "45", volume: "600 t/month", certs: ["Halal", "ISO 22000"], markets: "UAE, Saudi Arabia, Oman, Qatar", web: "gulfdessert.example", use: ["food"], contact: "Mr. Omar H. · Partner" },
  { id: "S9", logo: "mumbai-textile.svg", org: "Mumbai Textile Sizing", country: "India", roles: ["importer"], products: ["modified", "native"], langs: ["en"], interp: "th-en",
    desc: "Textile sizing agent manufacturer seeking consistent quality starch supply.",
    founded: 1998, staff: "230", volume: "1,500 t/month", certs: ["ISO 9001"], markets: "India, Bangladesh, Sri Lanka", web: "mumbaitextile.example", use: ["textile"], contact: "Mr. Rakesh S. · Purchase Manager" },
];
/* รูปสินค้า (ภาพตัดพื้น) ตามประเภทสินค้าและอุตสาหกรรมปลายน้ำ */
const PRODUCT_IMG = { chips: "chips", pellets: "pellets", native: "native-starch", modified: "modified-starch", pulp: "pulp", sago: "sago" };
const USE_IMG = { food: "bubble-tea", feed: "animal-feed", paper: "paper", textile: "textile", energy: "bioethanol", bioplastic: "bioplastic", pharma: "cosmetics" };
