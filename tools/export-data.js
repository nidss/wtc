/* =========================================================
   ส่งออกข้อมูลตั้งต้น (master data) จาก web/assets/js เป็นไฟล์ JSON
   ใช้: node tools/export-data.js   ผลลัพธ์อยู่ที่ docs/data/
   ไฟล์ JSON นี้คือข้อมูลชุดเดียวกับที่หน้าเว็บใช้ ทีม frontend นำไป seed ฐานข้อมูลหรือ mock API ได้
   ========================================================= */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const js = (f) => fs.readFileSync(path.join(root, "web/assets/js", f), "utf8");

// จำลอง browser ขั้นต่ำ: ไม่มี localStorage จึงได้ค่าตั้งต้นจากไฟล์ (ไม่รวมค่าที่แก้ผ่าน CMS)
const sandbox = { console, window: {}, localStorage: { getItem: () => null, setItem() {} } };
vm.createContext(sandbox);
// common.js ส่วนบน (ค่าตั้งต้นและ Store) พอสำหรับ data.js
const common = js("common.js");
vm.runInContext(common.slice(0, common.indexOf("/* ---------------- เช็กอินหน้างาน")), sandbox);
vm.runInContext(js("data.js"), sandbox);
// ค่าคงที่ในไฟล์อื่น
const grab = (file, name) => {
  const src = js(file);
  const m = src.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);\\s*\\n`));
  return m ? vm.runInContext(`(${m[1]})`, sandbox) : undefined;
};

const out = {
  "config.json": vm.runInContext("WTC_CONFIG", sandbox),
  "activities.json": vm.runInContext("ACTIVITIES", sandbox),
  "agenda.json": vm.runInContext("AGENDA", sandbox),
  "agenda-tags.json": vm.runInContext("AGENDA_TAGS", sandbox),
  "news.json": vm.runInContext("NEWS", sandbox),
  "exhibition-zones.json": vm.runInContext("ZONES", sandbox),
  "exhibitors.json": vm.runInContext("EXHIBITORS", sandbox),
  "partners.json": vm.runInContext("PARTNERS", sandbox),
  "breakouts.json": vm.runInContext("BREAKOUTS", sandbox),
  "venues.json": vm.runInContext("VENUES", sandbox),
  "lookups.json": {
    participantTypes: vm.runInContext("PARTICIPANT_TYPES", sandbox),
    bizRoles: vm.runInContext("BIZ_ROLES", sandbox),
    products: vm.runInContext("PRODUCTS", sandbox),
    downstream: vm.runInContext("DOWNSTREAM", sandbox),
    sources: vm.runInContext("SOURCES", sandbox),
    contactApps: vm.runInContext("CONTACT_APPS", sandbox),
    countries: vm.runInContext("COUNTRIES", sandbox),
    languages: vm.runInContext("LANGS_SPOKEN", sandbox),
    interpreter: vm.runInContext("INTERPRETER", sandbox),
    marketStatus: vm.runInContext("MARKET_STATUS", sandbox),
    travelModes: vm.runInContext("TRAVEL_MODES", sandbox),
    hotels: vm.runInContext("HOTELS", sandbox),
    mouTypes: vm.runInContext("MOU_TYPES", sandbox),
    mouStatus: vm.runInContext("MOU_STATUS", sandbox),
    titles: grab("register.js", "TITLES"),
    diets: grab("register.js", "DIETS"),
    vipTitles: grab("admin-vip.js", "VIP_TITLES"),
    vipRoles: vm.runInContext("DELEGATION_ROLES", sandbox),
    airports: vm.runInContext("AIRPORTS", sandbox),
    pickup: vm.runInContext("PICKUP", sandbox),
    vipDiets: grab("admin-vip.js", "VIP_DIETS"),
    vipRooms: grab("admin-vip.js", "VIP_ROOMS"),
    vipStatus: grab("admin-vip.js", "VIP_STATUS"),
  },
};

const dir = path.join(root, "docs/data");
fs.mkdirSync(dir, { recursive: true });
for (const [f, v] of Object.entries(out)) {
  fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 2) + "\n");
  console.log("wrote docs/data/" + f);
}
