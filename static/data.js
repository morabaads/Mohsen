// دادهٔ نمونه. قیمت‌ها تومان برای هر کیلو؛ kg = وزن هر بسته.
const P = {
  banana:      { t: "#ffc928", n: "موز",        u: "کارتن", kg: 13, price: 92000,  d: 2 },
  apple:       { t: "#f0475a", n: "سیب",        u: "جعبه",  kg: 15, price: 58000,  d: -3 },
  orange:      { t: "#ff9a2e", n: "پرتقال",     u: "جعبه",  kg: 15, price: 46000,  d: 0 },
  tomato:      { t: "#ff6a4d", n: "گوجه‌فرنگی", u: "جعبه",  kg: 12, price: 34000,  d: 8 },
  cucumber:    { t: "#4fb35a", n: "خیار",       u: "جعبه",  kg: 12, price: 38000,  d: -5 },
  potato:      { t: "#d9a860", n: "سیب‌زمینی",  u: "کیسه",  kg: 25, price: 29000,  d: 1 },
  onion:       { t: "#e8963c", n: "پیاز",       u: "کیسه",  kg: 25, price: 24000,  d: -2 },
  pomegranate: { t: "#d8375a", n: "انار",       u: "جعبه",  kg: 12, price: 88000,  d: 4 },
  grape:       { t: "#8a4fc0", n: "انگور",      u: "سبد",   kg: 8,  price: 110000, d: 0 },
  watermelon:  { t: "#5cba4a", n: "هندوانه",    u: "سبد",   kg: 30, price: 26000,  d: 6 },
  carrot:      { t: "#ff8a3a", n: "هویج",       u: "کیسه",  kg: 20, price: 31000,  d: -1 },
  eggplant:    { t: "#7a55b0", n: "بادمجان",    u: "جعبه",  kg: 12, price: 36000,  d: 3 },
};
const VEH = {
  v1: { n: "پیکان", cap: 700, base: 420000 },
  v2: { n: "نیسان", cap: 2000, base: 680000 },
  v3: { n: "کامیونت", cap: 4500, base: 1150000 },
};
// تغییر هفت روز گذشته نسبت به امروز
const TREND = [0.94, 0.97, 0.95, 1.02, 1.04, 0.98, 1];
const PLANS = [
  { n: "برنزی", price: 390, a: "۱ لیست در هر شب", b: "۴۰ قلم در لیست" },
  { n: "نقره‌ای", price: 690, a: "۵ لیست در هر شب", b: "گزارش عملکرد" },
  { n: "طلایی", price: 1190, a: "لیست بدون سقف", b: "همهٔ گزارش‌ها" },
];
const seed = () => ({
  seq: 100,
  off: false,
  vendors: {
    a: { pos: 2, n: "حاج رضا", at: "حجرهٔ ۴۲", ph: "09120000001", open: 18400000 },
    b: { pos: 3, n: "برادران کریمی", at: "حجرهٔ ۱۱۸", ph: "09120000002", open: 0 },
    c: { pos: 1, n: "آقای نوری", at: "غرفهٔ ۷", ph: "09120000003", open: -2500000 },
  },
  customers: {
    h: { n: "میوه‌فروشی حسن", at: "تجریش", ph: "09120000004", fee: 3, open: 12600000 },
    r: { n: "رستوران باغ", at: "ونک", ph: "09120000005", fee: 4, open: 0 },
    s: { n: "سوپر سارا", at: "پونک", ph: "09120000006", fee: 3, open: 4200000 },
  },
  lists: [
    { id: "l1", n: "17", c: "h", items: [["banana", 30], ["tomato", 12], ["cucumber", 20], ["orange", 15], ["pomegranate", 8]] },
    { id: "l2", n: "23", c: "r", items: [["potato", 10], ["onion", 6], ["tomato", 8]] },
    { id: "l3", n: "سارا", c: "s", items: [["apple", 10], ["grape", 6], ["watermelon", 4], ["carrot", 3]] },
  ],
  buys: [
    { id: "b1", l: "l1", p: "banana", v: "a", k: 30, kg: 390, price: 92000, ok: true },
    { id: "b2", l: "l1", p: "tomato", v: "b", k: 12, kg: 144, price: 34000, ok: true },
    { id: "b3", l: "l1", p: "cucumber", v: "a", k: 8, kg: 96, price: 38000, ok: false },
    { id: "b4", l: "l2", p: "potato", v: "c", k: 10, kg: 250, price: 29000, ok: true },
    { id: "b5", l: "l2", p: "onion", v: "c", k: 6, kg: 150, price: 24000, ok: true },
    { id: "b6", l: "l2", p: "tomato", v: "b", k: 8, kg: 96, price: null, ok: false },
    { id: "b7", l: "l3", p: "apple", v: "a", k: 10, kg: 150, price: 58000, ok: false },
  ],
  pays: [],
  claims: [],
  closed: false,
  usual: { h: [["banana", 40], ["tomato", 12], ["cucumber", 18], ["orange", 15]], r: [["potato", 10], ["onion", 6], ["tomato", 8]], s: [["apple", 10], ["grape", 6], ["watermelon", 4]] },
  vp: { a: { banana: 92000, apple: 58000, cucumber: 38000, orange: 45000, pomegranate: 86000 }, b: { tomato: 34000, eggplant: 36000, cucumber: 39000 }, c: { potato: 29000, onion: 24000, carrot: 31000, watermelon: 26000, grape: 110000 } },
  trips: [{ id: "t1", lists: ["l2"], v: "v1", share: false, price: 460000, who: "f", st: "search", i: 0, code: ["4821"] }],
  drivers: {
    f: { n: "فرهاد مرادی", v: "v1", pl: ["۶۷", "ب", "۴۳۲", "۱۱"], ph: "09120000007", star: 4.9, trips: 212 },
    k: { n: "کاظم یوسفی", v: "v2", pl: ["۲۴", "ج", "۸۱۵", "۲۲"], ph: "09120000008", star: 4.7, trips: 98 },
  },
  online: true,
  week: [2.1, 1.4, 2.6, 1.9, 2.8, 2.2, 0.9],
  pend: [{ n: "سعید رحیمی", v: "v2", pl: ["۳۱", "د", "۲۷۶", "۴۴"] }, { n: "مجید کاوه", v: "v1", pl: ["۸۸", "ص", "۱۹۳", "۱۰"] }],
  subs: [{ n: "امیر صالحی", p: "خوشامدگویی", d: 9 }, { n: "بهرام توکلی", p: "نقره‌ای", d: 3 }, { n: "نادر فتحی", p: "طلایی", d: 21 }],
});
