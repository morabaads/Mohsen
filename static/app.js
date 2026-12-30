"use strict";
{
/* ---------- helpers ---------- */
const nf = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });
const fa = (n) => nf.format(n);
const fad = (s) => String(s).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
const en = (s) => String(s).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const int = (s) => +en(s).replace(/\D/g, "").slice(0, 10) || 0;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nm = (s) => esc(fad(s));
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const mil = (n) => (!n ? "صفر" : Math.abs(n) >= 1e6 ? `${fa(Math.round(n / 1e5) / 10)} میلیون` : `${fa(Math.round(n / 1000))} هزار`);
const src = (n) => (window.ASSETS && window.ASSETS[n]) || `assets/${n}.webp`;
const pic = (n, c = "fr") => `<img class="${c}" src="${src(n)}" alt="">`;
const ic = (n, c = "") => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const plate = (p) => `${p[0]} ${p[1]} ${p[2]} ایران ${p[3]}`;
const buzz = () => { try { navigator.vibrate && navigator.vibrate(35); } catch { /* not on this device */ } };
const ROLES = { buyer: "خریدار", helper: "دستیار خرید", driver: "راننده", shop: "مغازه‌دار", vendor: "بارفروش", admin: "مدیر" };
const HOME = { buyer: "home", helper: "home", driver: "dhome", shop: "shome", vendor: "vhome", admin: "ahome" };
const VER = 3;

let S = seed();
let phones = [];
const id = () => "n" + ++S.seq;
const freeName = () => { let n = 24; while (S.lists.some((l) => l.n === String(n))) n++; return String(n); };

/* ---------- facts, always computed ---------- */
const L = (i) => S.lists.find((l) => l.id === i);
const B = (i) => S.buys.find((b) => b.id === i);
const net = (b) => b.k - (b.back || 0);
const kgNet = (b) => (b.kg * net(b)) / b.k;
const amt = (b) => (b.price ? Math.round(b.price * kgNet(b)) : 0);
const buysOf = (l) => S.buys.filter((b) => b.l === l);
const got = (l, q) => sum(S.buys.filter((b) => b.l === l && b.p === q), net);
const ratio = (l) => (l.items.length ? sum(l.items, ([q, k]) => Math.min(1, got(l.id, q) / k)) / l.items.length : 0);
const kgOf = (ids) => Math.round(sum(S.buys.filter((b) => ids.includes(b.l)), kgNet));
const tripOf = (l) => S.trips.find((t) => t.lists.includes(l));
const paid = (k) => sum(S.pays.filter((x) => x.to === k), (x) => x.a);
const debt = (v) => S.vendors[v].open + sum(S.buys.filter((b) => b.v === v), amt) - paid(v);
const goods = (c) => sum(S.buys.filter((b) => L(b.l).c === c), amt);
const fee = (c) => Math.round(goods(c) * S.customers[c].fee / 100);
const owes = (c) => S.customers[c].open + goods(c) + fee(c) - paid(c);
const priceOf = (q, v) => (S.vp[v] && S.vp[v][q]) || P[q].price;
const sellers = (q) => Object.keys(S.vp).filter((v) => S.vp[v][q]).sort((a, b) => S.vp[a][q] - S.vp[b][q]);
const cheapest = (q) => sellers(q)[0] || Object.keys(S.vendors)[0];
const picks = (t) => [...new Set(S.buys.filter((b) => t.lists.includes(b.l) && net(b)).map((b) => b.v))].sort((a, b) => S.vendors[a].pos - S.vendors[b].pos);
const stops = (t) => [...picks(t).map((v) => ({ v })), ...t.lists.map((l, i) => ({ l, code: t.code[i] }))];
const loaded = (t) => t.i >= picks(t).length;
const stage = (l) => { const t = tripOf(l.id); return t && t.st === "done" ? 3 : t && t.st === "go" && loaded(t) ? 2 : buysOf(l.id).length ? 1 : 0; };
const openLists = () => S.lists.filter((l) => stage(l) < 3);
const left = () => openLists().filter((l) => !tripOf(l.id)).flatMap((l) => l.items.map(([q, k]) => ({ l: l.id, q, k: k - got(l.id, q) })).filter((x) => x.k > 0));
const ready = () => S.lists.filter((l) => buysOf(l.id).length && !tripOf(l.id));
const active = () => S.trips.find((t) => t.st !== "done");
const issues = () => [
  ...S.claims.filter((c) => c.st === "new").map((c) => ({ i: "triangle-alert", t: `${S.customers[L(c.l).c].n}: ${fa(c.k)} ${P[c.q].u} ${P[c.q].n} کم یا خراب`, a: `sheet:claim:${c.id}` })),
  ...S.buys.filter((b) => b.no).map((b) => ({ i: "triangle-alert", t: `${S.vendors[b.v].n} خرید ${P[b.p].n} را قبول ندارد`, a: `sheet:one:${b.id}` })),
  ...S.buys.filter((b) => !b.price).map((b) => ({ i: "clock", t: `${P[b.p].n} از ${S.vendors[b.v].n} قیمت ندارد`, a: `sheet:price:${b.id}` })),
];

/* ---------- reading an order from text ---------- */
const WORDS = { یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, هفت: 7, هشت: 8, نه: 9, ده: 10, دوازده: 12, پانزده: 15, بیست: 20, "بیست و پنج": 25, سی: 30, چهل: 40, پنجاه: 50, شصت: 60, هشتاد: 80, صد: 100 };
const NAMES = Object.keys(P).flatMap((k) => [[P[k].n, k], ...({ tomato: ["گوجه"], potato: ["سیب زمینی"], apple: ["سیب"] }[k] || []).map((n) => [n, k])]).map(([n, k]) => [n.replace(/\u200c/g, " "), k]).sort((a, b) => b[0].length - a[0].length);
const clean = (t) => { t = " " + en(t).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ").replace(/\s+/g, " ") + " "; for (const w of Object.keys(WORDS).sort((a, b) => b.length - a.length)) t = t.replaceAll(` ${w} `, ` ${WORDS[w]} `); return t; };
const U = "(?:کارتن|جعبه|کیسه|سبد|گونی|تا|عدد)?";
const read = (text) => {
  const hit = {}, miss = [];
  for (const line of String(text).split(/[\n،,؛]+/)) {
    let t = clean(line), any = false; if (!t.trim()) continue;
    for (const [n, k] of NAMES) {
      const m = t.match(new RegExp(`(\\d+) ?${U} ?${n}(?= )`)) || t.match(new RegExp(` ${n} ?:? ?(\\d+)`));
      if (m && +m[1] > 0) { hit[k] = Math.min(999, +m[1]); t = t.replace(m[0], " "); any = true; }
    }
    if (!any && (/\d/.test(t) || NAMES.some(([n]) => t.includes(` ${n} `)))) miss.push(line.trim());
  }
  return { hit, miss };
};
/* «حاج رضا ۱۸ میلیون» → old balances, one person per line */
const readBook = (text) => String(text).split("\n").flatMap((line) => {
  const m = en(line).replace(/٫/g, ".").match(/^\s*(.+?)[\s:،,\-]+(\d+(?:\.\d+)?)\s*(میلیون|هزار)?/);
  return m ? [{ n: m[1].trim().slice(0, 40), a: Math.round(+m[2] * ({ میلیون: 1e6, هزار: 1e3 }[m[3]] || 1)) }] : [];
});

/* ---------- pieces ---------- */
const btn = (a, t, c = "", x = "") => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
const ask = (s) => (HELP[s] ? `<button class="rb" data-a="sheet:help:${s}" aria-label="راهنما">${ic("circle-help")}</button>` : "");
const back = (t, s = "", x = "") => `<div class="head"><button class="rb" data-a="back" aria-label="برگشت">${ic("chevron-right")}</button><h1>${t}${s && `<small>${s}</small>`}</h1>${x}</div>`;
const chip = (a, on, t) => `<button class="chip" data-a="${a}" aria-pressed="${!!on}">${t}</button>`;
const bar = (r) => `<div class="bar"><i style="width:${Math.min(1, r) * 100}%"></i></div>`;
const step = (a, v) => `<div class="st"><button data-a="${a}:1" aria-label="بیشتر">${ic("plus")}</button><b>${v}</b><button data-a="${a}:-1" aria-label="کمتر">${ic("minus")}</button></div>`;
const NAV = {
  buyer: [["home", "house", "خانه"], ["stall", "shopping-basket", "خرید"], ["acc", "wallet", "حساب"], ["me", "user", "من"]],
  helper: [["home", "house", "خانه"], ["stall", "shopping-basket", "خرید"], ["me", "user", "من"]],
  driver: [["dhome", "truck", "بار"], ["dpay", "wallet", "درآمد"], ["me", "user", "من"]],
  shop: [["shome", "shopping-basket", "سفارش"], ["sacc", "wallet", "حساب"], ["me", "user", "من"]],
  vendor: [["vhome", "store", "امروز"], ["vacc", "wallet", "طلب"], ["me", "user", "من"]],
  admin: [["ahome", "shield-check", "مدیریت"], ["me", "user", "من"]],
};
const nav = (p) => `<nav class="nav">${NAV[p.role].map(([s, i, t]) => `<button data-a="tab:${s}" ${p.s === s ? 'aria-current="page"' : `aria-label="${t}"`}>${ic(i)}${p.s === s ? t : ""}</button>`).join("")}</nav>`;
const scr = (h, c = "") => `<div class="scr ${c}">${h}</div>`;
const page = (p, h, c = "") => scr(h, "nv " + c) + nav(p);
const foot = (h) => `<div class="foot">${h}</div>`;
const tiles = (sel) => `<div class="tiles">${Object.keys(P).map((k) => `<div class="tile ${sel[k] ? "on" : ""}" style="--t:${P[k].t}">${sel[k] ? pic(k, "") + P[k].n + step(`sel:${k}`, fa(sel[k])) : `<button data-a="sel:${k}:1" aria-label="افزودن ${P[k].n}">${pic(k, "")}<span>${P[k].n}</span><small class="mute">${P[k].u}</small></button>`}</div>`).join("")}</div>`;
const vehs = (cur, a, kg = 0) => `<div class="veh">${Object.entries(VEH).map(([k, v]) => `<button data-a="${a}:${k}" aria-pressed="${cur === k}" ${kg > v.cap ? "disabled" : ""}>${pic(k, "")}${v.n}<small>تا ${fa(v.cap)} کیلو</small></button>`).join("")}</div>`;
const call = (c = "") => `<button class="rb ${c}" data-a="say:در نسخهٔ نمایشی تماس گرفته نمی‌شود" aria-label="تماس">${ic("phone")}</button>`;
const sw = (a, on, i, t, s = "") => `<button class="row" role="switch" aria-checked="${!!on}" data-a="${a}">${ic(i)}<span class="g"><b>${t}</b>${s && `<span class="sub">${s}</span>`}</span><span class="sw"><i></i></span></button>`;
/* home header: me, tonight's state in a pill, one icon */
const top3 = (t, x, live) => `<div class="head"><button class="rb" data-a="tab:me" aria-label="من">${ic("user")}</button><h1 class="pill ${live ? "on" : ""}"><span>${t}</span></h1>${x}</div>`;
const link = (a, i, t, s = "") => `<button class="row" data-a="${a}">${ic(i)}<b class="g">${t}</b><span class="mute">${s}</span>${ic("chevron-left", "s")}</button>`;
const line = (i, t, v, c = "") => `<div class="row">${ic(i)}<b class="g">${t}</b><span class="num ${c}">${v}</span></div>`;
const shead = (t, s = "", x = "") => `<div class="head">${x}<h1>${t}${s && `<small>${s}</small>`}</h1><button class="rb" data-a="close" aria-label="بستن">${ic("x")}</button></div>`;
const shot = (a, on, t) => `<label class="ph ${on ? "on" : ""}">${on ? `<img src="${esc(on)}" alt="">` : ic("camera")}${t}<input type="file" accept="image/*" capture="environment" data-shot="${a}" aria-label="${t}"></label>`;
const load = (r) => pic(`load${r <= 0 ? 0 : r < 0.4 ? 1 : r < 0.85 ? 2 : 3}`, "");
const state = (b) => (b.no ? ["اعتراض دارد", "r"] : b.ok ? ["تأیید شد", "good"] : ["منتظر تأیید", "o"]);
const text = {
  rc: (b) => `رسید باربارکن\n${S.vendors[b.v].n}، ${S.vendors[b.v].at}\n${fa(net(b))} ${P[b.p].u} ${P[b.p].n}، ${fa(kgNet(b))} کیلو\n${b.price ? `کیلویی ${fa(b.price)} تومان\nجمع ${fa(amt(b))} تومان` : "قیمت بعداً"}\nخریدار: امیر صالحی`,
  due: (c) => `سلام، وقت بخیر.\nماندهٔ حساب شما نزد امیر صالحی ${fa(Math.max(0, owes(c)))} تومان است.\nلطفاً هر وقت توانستید تسویه کنید. ممنون.`,
};

const HELP = {
  home: ["دکمهٔ بزرگ بالا همیشه قدم بعدی شماست.", "برای سفارش تازه، «لیست جدید» را بزنید.", "برای دیدن هر لیست، روی آن بزنید."],
  stall: ["بارفروش را انتخاب کنید.", "هر چه خریدید، «خریدم» را بزنید.", "اگر تعداد یا قیمت فرق داشت، روی اسم جنس بزنید."],
  new: ["مشتری را انتخاب کنید.", "پیام سفارش را بچسبانید، یا روی جنس‌ها بزنید.", "«ساخت لیست» را بزنید."],
  acc: ["بدهی شما به بارفروش‌ها و طلب شما از مشتری‌ها اینجاست.", "روی هر نام بزنید تا ریز حساب را ببینید."],
  dhome: ["بار که آمد، کرایه را ببینید و «قبول» را بزنید.", "از هر بارفروش که بار گرفتید، «برداشتم» را بزنید.", "آخر کار، کد را از گیرنده بگیرید."],
  shome: ["روی هر جنس بزنید تا تعدادش زیاد شود.", "«ثبت سفارش» را بزنید.", "وقتی بار رسید، کد را به راننده بدهید."],
  vhome: ["هر خرید را نگاه کنید و «درست است» را بزنید.", "قیمت امروز خود را با + و − عوض کنید."],
};

/* map: an abstract sample, not a real place */
const ROUTE = [[292, 254], [292, 220], [212, 220], [212, 152], [252, 152], [252, 84], [132, 84], [132, 50]];
const rd = ROUTE.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const n = ROUTE[i + 1]; if (!n) return `L${x} ${y}`;
  const q = ROUTE[i - 1], u = (a, b) => Math.sign(b - a) * 11;
  return `L${x + u(x, q[0])} ${y + u(y, q[1])}Q${x} ${y} ${x + u(x, n[0])} ${y + u(y, n[1])}`;
}).join("");
const GRID = (() => {
  let g = "";
  for (let i = -5; i < 16; i++) g += `<path class="rd${i % 4 === 1 ? " w" : ""}" d="M${i * 40 + 12} -260V620"/>`;
  for (let j = -8; j < 19; j++) g += `<path class="rd${j % 5 === 0 ? " w" : ""}" d="M-260 ${j * 34 + 16}H660"/>`;
  for (const [x, y, w, h] of [[57, 121, 70, 60], [257, 19, 110, 60], [137, 223, 70, 95]]) g += `<rect class="pk" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  for (const [x, y] of [[17, 53], [137, 155], [177, 189], [257, 189], [297, 121], [97, 257], [217, 53], [177, 19], [57, 19], [337, 223]]) g += `<rect class="bl" x="${x}" y="${y}" width="30" height="24" rx="4"/>`;
  return g + `<path class="rd w" d="M-100 420L520 -110"/>`;
})();
const frac = (t, i) => { const n = stops(t).length; return n < 2 ? 1 : 0.03 + 0.97 * Math.min(1, i / (n - 1)); };
const map = (t, x = "") => `<div class="map" data-trip="${t ? t.id : ""}"><svg class="m" viewBox="20 0 360 290" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="rotate(-16 200 150)">${GRID}${t ? `<path class="rt" d="${rd}"/><path class="rt d" d="${rd}"/>${stops(t).map((s, i) => `<circle class="pin ${s.v ? (i < t.i ? "p" : "") : "e"}" r="8" data-f="${frac(t, i)}"/>`).join("")}` : ""}<g class="car"><circle class="halo" r="42"/><circle class="c1" r="26"/><circle class="c2" r="22"/><image href="${src("vantop")}" x="-19" y="-10" width="38" height="20"/></g></g></svg>${x}</div>`;

/* one thing to buy: one tap on «خریدم», details on the name */
const buyRow = (p, x, v, tag) => {
  const w = v || cheapest(x.q), alt = sellers(x.q)[0];
  return `<div class="card row">${pic(x.q)}<button class="g" data-a="buy:${x.l}:${x.q}:${w}"><b>${fa(x.k)} ${P[x.q].u} ${P[x.q].n}</b><span class="sub">${tag ? `لیست ${nm(L(x.l).n)}` : S.vendors[w].n}${p.role === "helper" ? "" : `، ${fa(priceOf(x.q, w))}`}</span>${v && alt !== v && p.role !== "helper" ? `<span class="tag o">${S.vendors[alt].n} ارزان‌تر: ${fa(S.vp[alt][x.q])}</span>` : ""}</button>${btn(`quick:${x.l}:${x.q}:${w}`, "خریدم", "m")}</div>`;
};

/* ---------- screens ---------- */
const V = {
  hi: (p) => `<div class="scr tour"><section class="wel"><h1>بار میدان،<br>بدون کاغذ</h1><div class="pic">${["orange", "grape", "tomato", "banana", "apple"].map((x, i) => pic(x, `fl f${i}`)).join("")}${pic("vanfront", "vn")}</div><div class="two">
    <button data-a="as:buyer">${ic("clipboard-list")}خریدار میدان</button><button data-a="as:driver">${ic("truck")}رانندهٔ وانت</button>
    <button data-a="as:shop">${ic("shopping-basket")}مغازه‌دار</button><button data-a="as:vendor">${ic("store")}بارفروش</button></div></section>${tour(p)}</div>`,
  login: (p) => scr(back("ورود") + `<div class="lg">${pic("crate", "")}</div>` + (p.f.sent
    ? `<label class="fld"><span>کدی که پیامک شد</span><input class="cd" data-f="otp" id="${p.k}-otp" inputmode="numeric" maxlength="4" autocomplete="one-time-code" value="${esc(p.f.otp ?? "۱۲۳۴")}"></label>${btn("enter", "ورود")}${btn("otpback", "تغییر شماره", "w")}`
    : `<label class="fld"><span>شمارهٔ موبایل</span><input data-f="mob" id="${p.k}-mob" inputmode="tel" dir="ltr" value="${esc(p.f.mob ?? "۰۹۱۲۰۰۰۰۰۹۰")}"></label>${btn("otp", "دریافت کد")}`)
    + (p.role === "driver" ? btn("go:join", "رانندهٔ جدید هستم", "w") : "")),

  /* buyer (and the assistant, who never sees money) */
  home: (p) => {
    const ls = openLists(), n = left(), r = ready(), t = active(), h = p.role === "helper", all = ls.filter((l) => !tripOf(l.id)), k = all.length ? sum(all, ratio) / all.length : 0, is = issues();
    const now = n.length ? [`${fa(n.length)} قلم مانده`, "شروع خرید", "tab:stall", k] : r.length && !h ? ["بار آماده است", "درخواست وانت", "go:send", 1] : t && !h ? [t.st === "search" ? "منتظر راننده" : "بار در راه است", "دیدن وانت", `go:track:${t.id}`, 1] : h ? ["خریدی نمانده", "دیدن خریدها", "tab:stall", 1] : ["لیستی نمانده", "بستن حساب امشب", "go:night", 0];
    return page(p, `${top3(S.closed && !h ? "حساب امشب بسته شد" : `${fa(ls.length)} لیست برای امشب`, h ? "" : `<button class="rb" data-a="sheet:bell" aria-label="خبرها${is.length ? `، ${fa(is.length)} مورد` : ""}">${ic("bell")}${is.length ? "<u></u>" : ""}</button>`, h || !S.closed)}
    <button class="hero" data-a="${now[2]}"><span class="tag">امشب</span><span class="big">${now[0]}</span>${load(now[3])}<span class="gl"><span class="g">${bar(now[3])}<span class="row"><b>${now[1]}</b><span>${fa(kgOf(ls.map((l) => l.id)))} کیلو</span></span></span><span class="rb">${ic("arrow-left")}</span></span></button>
    ${h ? "" : `<div class="quick"><button data-a="new"><span>${ic("plus")}</span>لیست</button><button data-a="go:send"><span>${ic("truck")}</span>وانت</button><button data-a="go:night"><span>${ic("receipt-text")}</span>تسویه</button><button data-a="go:prices"><span>${ic("trending-up")}</span>قیمت‌ها</button></div>`}
    ${t && !h && n.length + r.length ? `<button class="card row" data-a="go:track:${t.id}"><span class="av">${ic("truck")}</span><span class="g"><b>لیست ${nm(L(t.lists[0]).n)}</b><span class="sub">${t.st === "search" ? "منتظر راننده" : loaded(t) ? "در راه مشتری" : "در حال بارگیری"}</span></span>${ic("chevron-left", "s")}</button>` : ""}
    <h2>لیست‌ها</h2>${ls.map((l) => { const c = S.customers[l.c], m = l.items.filter(([q, x]) => got(l.id, q) < x).length; return `<button class="card lc" data-a="go:list:${l.id}"><span class="nm">${nm(l.n)}</span><span><b>${nm(c.n)}</b><span class="pics">${l.items.slice(0, 5).map(([q]) => pic(q, "")).join("")}</span></span><span class="tag ${m ? "" : "good"}">${stage(l) === 2 ? "در راه" : m ? `${fa(m)} مانده` : "کامل"}</span>${bar(ratio(l))}</button>`; }).join("") || `<div class="card empty">${pic("crate", "")}<b>لیستی ندارید</b></div>`}`);
  },
  stall: (p) => {
    const n = left();
    return page(p, `<div class="head"><h1>خرید<small>به ترتیب مسیر میدان</small></h1>${ask("stall")}</div>
    ${Object.entries(S.vendors).sort((a, b) => a[1].pos - b[1].pos).map(([k, v]) => { const m = n.filter((x) => S.vp[k] && S.vp[k][x.q]); return `<button class="card row" data-a="go:at:${k}"><span class="av">${fa(v.pos)}</span><span class="g"><b>${nm(v.n)}</b><span class="sub">${nm(v.at)}</span></span><span class="tag ${m.length ? "o" : ""}">${m.length ? `${fa(m.length)} قلم` : "چیزی نمانده"}</span>${ic("chevron-left", "s")}</button>`; }).join("")}
    ${n.length ? "" : `<div class="card empty">${pic("load3", "")}<b>همه خریده شد</b></div>`}`);
  },
  at: (p) => {
    const v = S.vendors[p.a], n = left().filter((x) => S.vp[p.a] && S.vp[p.a][x.q]), b = S.buys.filter((x) => x.v === p.a).slice().reverse();
    return scr(back(nm(v.n), nm(v.at), call()) + (n.map((x) => buyRow(p, x, p.a, 1)).join("") || `<div class="card mute">از این بارفروش چیزی نمانده.</div>`)
      + (b.length ? `<h2>خریدهای امشب</h2><div class="card rows">${b.map((x) => `<button class="row" data-a="sheet:one:${x.id}">${pic(x.p)}<span class="g"><b>${fa(net(x))} ${P[x.p].u} ${P[x.p].n}</b><span class="sub">لیست ${nm(L(x.l).n)}</span></span>${p.role === "helper" ? ic("check") : `<span class="num">${x.price ? mil(amt(x)) : "بدون قیمت"}</span>`}</button>`).join("")}</div>` : ""));
  },
  list: (p) => {
    const l = L(p.a), c = S.customers[l.c], t = tripOf(l.id), h = p.role === "helper", todo = l.items.filter(([q, k]) => got(l.id, q) < k), ok = l.items.filter(([q]) => got(l.id, q));
    return scr(back(`لیست ${nm(l.n)}`, `${nm(c.n)}، ${nm(c.at)}`, call())
      + (t ? "" : todo.map(([q, k]) => buyRow(p, { l: l.id, q, k: k - got(l.id, q) })).join(""))
      + (ok.length ? `<h2>خریده شد</h2><div class="card rows">${ok.map(([q, k]) => `<button class="row" data-a="sheet:item:${q}">${pic(q)}<span class="g"><b>${P[q].n}</b><span class="sub">${fa(got(l.id, q))} از ${fa(k)} ${P[q].u}</span></span>${ic(got(l.id, q) >= k ? "check" : "ellipsis")}</button>`).join("")}</div>` : "")
      + (t || h ? "" : `<h2>افزودن جنس</h2><form class="say" data-s="say"><input data-f="say" id="${p.k}-say" aria-label="افزودن جنس" placeholder="۵ کیسه پیاز" value="${esc(p.f.say || "")}"><button class="mc" type="button" data-a="mic" aria-label="گفتن">${ic("mic")}</button><button class="go" aria-label="افزودن">${ic("plus")}</button></form>`)
      + (ok.length ? btn(`go:labels:${l.id}`, `${ic("qr-code")}برچسب جعبه‌ها`, "w") : ""))
      + (h ? "" : foot(t ? btn(`go:track:${t.id}`, `${ic("map-pin")}دیدن وانت`) : btn(`go:send:${l.id}`, `${ic("truck")}ارسال با وانت`, "", ok.length ? "" : "disabled")));
  },
  labels: (p) => {
    const l = L(p.a), c = S.customers[l.c];
    return scr(back("برچسب جعبه‌ها", "عکس بگیرید یا چاپ کنید") + buysOf(l.id).filter(net).map((b) => { const q = qrcode(0, "M"); q.addData(`BARBARKON:${l.id}:${b.id}:${net(b)}`); q.make(); return `<div class="lab"><strong>${nm(l.n)}</strong><b>${fa(net(b))} ${P[b.p].u} ${P[b.p].n}</b><span>${nm(c.n)}، ${nm(c.at)}<br>از ${nm(S.vendors[b.v].n)}، ${nm(S.vendors[b.v].at)}</span>${q.createSvgTag({ cellSize: 2, margin: 0, scalable: true })}</div>`; }).join(""));
  },
  new: (p) => {
    const f = p.f, n = Object.keys(f.sel).length, us = S.usual[f.c];
    return scr(back("لیست جدید", "", ask("new")) + `<div class="chips">${Object.entries(S.customers).map(([k, c]) => chip(`cust:${k}`, f.c === k, nm(c.n))).join("")}${chip("cust:+", f.c === "+", `${ic("plus", "s")}مشتری جدید`)}</div>
    ${f.c === "+" ? `<div class="two"><label class="fld"><span>نام</span><input data-f="cn" id="${p.k}-cn" value="${esc(f.cn || "")}"></label><label class="fld"><span>محل تحویل</span><input data-f="ca" id="${p.k}-ca" value="${esc(f.ca || "")}"></label></div>` : ""}
    ${us && !n ? btn("usual", `${ic("history")}مثل سفارش همیشگی`, "w") : ""}
    <form class="card stack" data-s="say"><textarea data-f="say" id="${p.k}-say" rows="2" aria-label="پیام مشتری" placeholder="پیام مشتری را اینجا بچسبانید. مثل: ۳۰ کارتن موز، ۵ کیسه پیاز">${esc(f.say || "")}</textarea><div class="two a"><button class="btn m f">خواندن پیام</button><button class="btn w m f" type="button" data-a="mic">${ic("mic")}گفتن</button></div>${f.miss && f.miss.length ? `<div class="card w">خوانده نشد: ${f.miss.map((x) => nm(x.slice(0, 40))).join("، ")}</div>` : ""}</form>${tiles(f.sel)}`)
      + foot(btn("mklist", n ? `ساخت لیست با ${fa(n)} قلم` : "یک جنس انتخاب کنید", "", n ? "" : "disabled"));
  },
  send: (p) => {
    const f = p.f, can = ready().sort((a, b) => (b.id === f.top) - (a.id === f.top));
    if (!can.length) return scr(back("ارسال با وانت") + `<div class="card empty">${pic("load0", "")}<b>باری برای ارسال نیست</b></div>`);
    const kg = kgOf(f.ls), v = f.v;
    return scr(back("ارسال با وانت") + `<div class="chips">${can.map((l) => chip(`sl:${l.id}`, f.ls.includes(l.id), `${f.ls.includes(l.id) ? ic("check", "s") : ""}لیست ${nm(l.n)}`)).join("")}</div>
    <div class="card stack"><div class="row"><b class="g">وزن بار</b><span class="num">${fa(kg)} از ${fa(VEH[v].cap)} کیلو</span></div>${bar(kg / VEH[v].cap)}</div>${vehs(v, "veh", kg)}
    <div class="card rows">${[["f", "رانندهٔ همیشگی"], ["", "نزدیک‌ترین راننده"]].map(([d, s]) => `<button class="row" data-a="drv:${d}" aria-pressed="${f.who === d}"><span class="av">${d ? S.drivers[d].n[0] : ic("navigation")}</span><span class="g"><b>${d ? S.drivers[d].n : s}</b><span class="sub">${d ? s : "هر کس زودتر برسد"}</span></span>${f.who === d ? `<span class="ok">${ic("check")}</span>` : ""}</button>`).join("")}</div>
    <div class="card">${sw("share", f.share, "users", "بار مشترک", "ارزان‌تر، کمی دیرتر")}</div>`)
      + foot(`<div class="row"><span class="g mute">کرایه، نقدی</span><span class="num" style="font-size:21px">${fa(fare(f))} تومان</span></div>${btn("order", "درخواست وانت", "", f.ls.length ? "" : "disabled")}`);
  },
  track: (p) => {
    const t = S.trips.find((x) => x.id === p.a), d = S.drivers[t.who || "k"], ss = stops(t), n = ss[t.i], ph = Object.values(t.ph || {});
    const T = { search: "منتظر راننده", go: n && (n.v ? `بارگیری از ${nm(S.vendors[n.v].n)}` : `در راه ${nm(S.customers[L(n.l).c].at)}`), done: "تحویل شد" }[t.st];
    return map(t, `<button class="rb" data-a="back" aria-label="برگشت">${ic("chevron-right")}</button>`) + `<div class="pan"><div class="head"><h1>${T}</h1>${t.st === "go" ? `<span class="tag good">حدود ${fa(6 + (ss.length - t.i) * 7)} دقیقه</span>` : ""}</div>
    ${t.st === "search" ? "" : `<div class="row"><span class="av">${d.n[0]}</span><span class="g"><b>${d.n}</b><span class="sub">${VEH[d.v].n}، ${plate(d.pl)}</span></span>${call("y")}</div>`}
    <ul class="stops">${ss.map((s, i) => `<li class="${s.v ? "" : "e"} ${i < t.i ? "done" : ""}"><span class="g">${s.v ? nm(S.vendors[s.v].n) : nm(S.customers[L(s.l).c].n)}</span>${i < t.i ? ic("check") : s.v ? `<span class="mute">${nm(S.vendors[s.v].at)}</span>` : `<span class="tag">کد ${fad(s.code)}</span>`}</li>`).join("")}</ul>
    ${ph.length ? `<div class="row"><b class="g">عکس بار</b>${ph.map((u) => `<img class="shot" src="${esc(u)}" alt="عکس بار">`).join("")}</div>` : ""}
    ${t.st === "search" ? btn(`cancel:${t.id}`, "لغو درخواست", "w") : t.st === "done" ? btn("back", "تمام") : ""}</div>`;
  },
  acc: (p) => {
    const w = p.f.w || "v", ks = Object.keys(w === "v" ? S.vendors : S.customers), val = w === "v" ? debt : owes, tot = sum(ks, (k) => Math.max(0, val(k)));
    return page(p, `<div class="head"><h1>حساب</h1>${ask("acc")}</div><div class="seg"><button data-a="w:v" aria-pressed="${w === "v"}">بدهی من</button><button data-a="w:c" aria-pressed="${w === "c"}">طلب من</button></div>
    <div class="card dk"><span>${w === "v" ? "بدهی به بارفروش‌ها" : "طلب از مشتری‌ها"}</span><p class="big">${mil(tot)} <small>تومان</small></p></div>
    <div class="card rows">${ks.map((k) => { const x = (w === "v" ? S.vendors : S.customers)[k], v = val(k); return `<button class="row" data-a="go:person:${w}${k}"><span class="av q">${esc(x.n[0])}</span><span class="g"><b>${nm(x.n)}</b><span class="sub">${nm(x.at)}</span></span><span style="text-align:left"><span class="num ${v < 0 ? "ok" : w === "v" && v ? "bad" : ""}">${v ? mil(Math.abs(v)) : "تسویه"}</span>${v < 0 ? `<span class="sub">پیش‌پرداخت</span>` : ""}</span>${ic("chevron-left", "s")}</button>`; }).join("")}</div>
    ${btn("go:book", `${ic("notebook-pen")}وارد کردن دفتر قدیمی`, "w")}`);
  },
  person: (p) => {
    const v = p.a[0] === "v", k = p.a.slice(1), x = (v ? S.vendors : S.customers)[k], d = v ? debt(k) : owes(k), bs = S.buys.filter((b) => (v ? b.v === k : L(b.l).c === k)).slice().reverse(), ps = S.pays.filter((y) => y.to === k).slice().reverse();
    return scr(back(nm(x.n), nm(x.at), call()) + `<div class="card dk"><span>${d < 0 ? "پیش‌پرداخت" : v ? "بدهی شما" : "طلب شما"}</span><p class="big">${fa(Math.abs(d))} <small>تومان</small></p></div>
    ${v ? "" : `<div class="two"><div class="card"><span class="mute">پول بار</span><p class="num">${mil(goods(k))}</p></div><div class="card"><span class="mute">سود شما، ${fa(x.fee)}٪</span><p class="num ok">${mil(fee(k))}</p></div></div>${d > 0 ? btn(`sheet:due:${k}`, `${ic("message-square-text")}یادآوری طلب`, "w") : ""}`}
    <h2>ریز حساب</h2><div class="card rows">${ps.map((y) => line("wallet", y.n || (v ? "پرداخت" : "دریافت"), mil(y.a), "ok")).join("")}${bs.map((b) => `<button class="row" data-a="sheet:one:${b.id}">${pic(b.p)}<span class="g"><b>${fa(net(b))} ${P[b.p].u} ${P[b.p].n}</b><span class="sub">لیست ${nm(L(b.l).n)}</span>${v ? `<span class="tag ${state(b)[1]}">${state(b)[0]}</span>` : ""}</span>${b.price ? `<span class="num">${mil(amt(b))}</span>` : `<span class="tag o">بدون قیمت</span>`}</button>`).join("")}${line("file-text", "ماندهٔ قبلی", mil(Math.abs(x.open)))}</div>`)
      + foot(btn(`sheet:pay:${k}`, v ? "ثبت پرداخت" : "ثبت دریافت"));
  },
  book: (p) => scr(back("دفتر قدیمی", "هر نفر در یک خط") + `<div class="seg"><button data-a="bw:v" aria-pressed="${p.f.bw !== "c"}">بدهی من</button><button data-a="bw:c" aria-pressed="${p.f.bw === "c"}">طلب من</button></div><textarea data-f="bk" id="${p.k}-bk" rows="6" aria-label="نام و مبلغ" placeholder="حاج محمود ۱۲ میلیون&#10;رضا صادقی ۸۵۰ هزار">${esc(p.f.bk || "")}</textarea><div class="card" data-live="book">${LIVE.book(p)}</div>`) + foot(btn("dobook", "ثبت در حساب")),
  night: (p) => {
    const bought = sum(S.buys, amt), out = sum(S.pays.filter((x) => S.vendors[x.to]), (x) => x.a), inn = sum(S.pays.filter((x) => S.customers[x.to] && !x.n), (x) => x.a), un = S.buys.filter((b) => !b.price).length, wait = S.buys.filter((b) => !b.ok).length;
    return scr(back("حساب امشب") + `<div class="card dk"><span>سود امشب، پیش از کرایه</span><p class="big">${mil(sum(Object.keys(S.customers), fee))} <small>تومان</small></p></div>
    <div class="card rows">${line("shopping-basket", "خرید", mil(bought))}${line("wallet", "پرداخت به بارفروش‌ها", mil(out))}${line("handshake", "دریافت از مشتری‌ها", mil(inn))}${line("truck", "کرایهٔ وانت", mil(sum(S.trips.filter((t) => t.st !== "search"), (t) => t.price)))}</div>
    ${un ? `<button class="card w row" data-a="sheet:bell">${ic("clock")}<span class="g">${fa(un)} خرید قیمت ندارد و در جمع نیست</span>${ic("chevron-left", "s")}</button>` : ""}${wait ? `<div class="card row">${ic("circle-alert")}<span class="g">${fa(wait)} خرید هنوز تأیید نشده</span></div>` : ""}
    ${btn("csv", `${ic("file-spreadsheet")}گرفتن فایل اکسل`, "w")}`) + foot(btn("shut", S.closed ? "حساب بسته شد" : "بستن حساب امشب", "", S.closed ? "disabled" : ""));
  },
  prices: () => scr(back("قیمت امروز", "تومان برای هر کیلو") + `<div class="card rows">${Object.entries(P).map(([k, x]) => `<button class="row" data-a="sheet:trend:${k}">${pic(k)}<span class="g"><b>${x.n}</b><span class="sub">${S.vendors[cheapest(k)] && sellers(k).length ? S.vendors[cheapest(k)].n : ""}</span></span><span style="text-align:left"><span class="num">${fa(priceOf(k, cheapest(k)))}</span><span class="sub ${x.d > 0 ? "bad" : x.d < 0 ? "ok" : ""}">${x.d ? `${fa(Math.abs(x.d))}٪ ${x.d > 0 ? "گران‌تر" : "ارزان‌تر"}` : "بدون تغییر"}</span></span></button>`).join("")}</div>`),
  report: () => {
    const by = Object.keys(P).map((k) => [k, sum(S.buys.filter((b) => b.p === k), amt)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]), m = by.length ? by[0][1] : 1;
    return scr(back("بیشترین خریدها") + `<div class="card stack">${by.map(([k, a]) => `<div class="row">${pic(k)}<span class="g stack" style="gap:6px"><span class="row"><b class="g">${P[k].n}</b><span class="num">${mil(a)}</span></span>${bar(a / m)}</span></div>`).join("")}</div>`);
  },
  plans: () => scr(back("اشتراک", "۹ روز رایگان مانده") + PLANS.map((x, i) => `<div class="card stack ${i === 1 ? "dk" : ""}"><div class="row"><b class="g" style="font-size:21px">${x.n}</b><span class="num">${fa(x.price)} هزار تومان در ماه</span></div><span>${x.a}، ${x.b}</span>${btn(`say:درخواست ${x.n} ثبت شد`, "انتخاب", i === 1 ? "" : "w")}</div>`).join("")
    + `<div class="card rows">${link("say:درخواست شما ثبت شد", "moon", "پرداخت شبی", "هر شب که خواستید")}${link("say:درخواست شما ثبت شد", "store", "گروهی", "چند خریدار")}</div>`),
  rcpt: (p) => {
    const b = B(p.a); if (!b) return scr(back("رسید") + `<div class="card">این خرید حذف شده است.</div>`);
    return scr(back("رسید خرید", "بارفروش این صفحه را بدون نصب می‌بیند") + `<div class="card stack" style="text-align:center">${pic(b.p, "fr").replace('class="fr"', 'class="fr" style="width:88px;height:88px;margin:auto"')}<b style="font-size:23px">${fa(net(b))} ${P[b.p].u} ${P[b.p].n}</b><span>${fa(kgNet(b))} کیلو، کیلویی ${b.price ? fa(b.price) + " تومان" : "نامشخص"}</span><span class="big">${b.price ? fa(amt(b)) + " تومان" : "قیمت بعداً"}</span><span class="mute">خریدار: امیر صالحی<br>بارفروش: ${nm(S.vendors[b.v].n)}</span><span class="tag ${state(b)[1]}" style="align-self:center">${state(b)[0]}</span></div>`) + foot(`<div class="two a">${btn(`vok:${b.id}`, "درست است", "", b.ok ? "disabled" : "")}${btn(`vno:${b.id}`, "اشتباه است", "w")}</div>`);
  },
  me: (p) => {
    const b = p.role === "buyer", w = { buyer: "امیر صالحی", helper: "دستیار امیر", driver: S.drivers.f.n, shop: S.customers.h.n, vendor: S.vendors.a.n, admin: "مدیر باربارکن" }[p.role];
    return page(p, `<div class="head"><h1>${w}<small>${ROLES[p.role]}</small></h1></div>
    ${b ? `<div class="card rows">${link("go:prices", "trending-up", "قیمت امروز")}${link("go:report", "chart-column", "بیشترین خریدها")}${link("go:helper", "user-cog", "دستیار خرید")}${link("go:plans", "crown", "اشتراک", "۹ روز مانده")}</div>` : ""}
    ${p.role === "driver" ? `<div class="card rows">${line("id-card", "پلاک", plate(S.drivers.f.pl))}${line("star", "امتیاز", fa(S.drivers.f.star))}</div>` : ""}
    <div class="card rows">${sw("lg", p.lg, "type", "نوشتهٔ درشت‌تر")}${b ? sw("offline", S.off, "wifi-off", "آزمایش بدون اینترنت") : ""}</div>
    <div class="card rows">${HOME[p.role] === "home" ? link("sheet:help:home", "circle-help", "راهنما") : ""}${link("sheet:support", "headphones", "پشتیبانی")}${b ? link("sheet:invite", "gift", "دعوت همکار") : ""}</div>
    <h2>دیدن نقش‌های دیگر</h2><div class="chips" style="flex-wrap:wrap">${Object.entries(ROLES).map(([r, t]) => chip(`role:${r}`, p.role === r, t)).join("")}</div>
    <div class="two">${btn("reset", `${ic("repeat", "s")}شروع دوباره`, "w m f")}${btn("out", `${ic("log-out", "s")}خروج`, "w m f d")}</div>`);
  },
  helper: () => scr(back("دستیار خرید") + `<div class="card stack"><b>دستیار می‌تواند</b><div class="row ok">${ic("check")}<span>لیست‌ها را ببیند</span></div><div class="row ok">${ic("check")}<span>خرید ثبت کند</span></div><b>دستیار نمی‌بیند</b><div class="row bad">${ic("x")}<span>قیمت، سود و حساب‌ها</span></div></div>${btn("role:helper", "دیدن صفحهٔ دستیار", "w")}`),

  /* driver */
  join: (p) => {
    const f = p.f, st = f.st || 0;
    const T = [
      () => `<h1 class="big">ماشین شما کدام است؟</h1>${vehs(f.v, "jv")}`,
      () => `<h1 class="big">مشخصات شما</h1><label class="fld"><span>نام و نام خانوادگی</span><input data-f="jn" id="${p.k}-jn" autocomplete="name" value="${esc(f.jn || "")}"></label><label class="fld"><span>پلاک، مثل ۶۷ب۴۳۲۱۱</span><input data-f="pl" id="${p.k}-pl" maxlength="8" value="${esc(f.pl || "")}"></label><div class="plate" aria-hidden="true"><i></i><b data-live="plate">${LIVE.plate(p)}</b><em data-live="iran">${LIVE.iran(p)}</em></div>`,
      () => `<h1 class="big">عکس مدارک</h1><div class="docs">${["گواهینامه", "کارت ماشین", "عکس وانت"].map((t, n) => shot("d" + n, f["d" + n], t)).join("")}</div><p class="mute">در نسخهٔ نمایشی عکس جایی فرستاده نمی‌شود.</p>`,
    ];
    return scr(back("ثبت‌نام راننده") + `<ul class="steps">${["ماشین", "مشخصات", "مدارک"].map((x, i) => `<li class="${i <= st ? "on" : ""}">${x}</li>`).join("")}</ul>${T[st]()}`) + foot(btn("jnext", st === 2 ? "ارسال" : "ادامه", "", st === 0 && !f.v ? "disabled" : ""));
  },
  wait: () => scr(`<div class="empty" style="margin:auto">${pic("vanfront", "").replace("<img", '<img style="width:210px"')}<h1 class="big">در حال بررسی</h1><p class="mute">بعد از تأیید مدیر، بار می‌گیرید.</p></div>${btn("role:admin", "دیدن صفحهٔ مدیر", "w")}${btn("role:driver", "ورود با حساب نمونه")}`),
  dhome: (p) => {
    const t = S.trips.find((x) => x.st === "go" && x.who === "f"), q = S.online && S.trips.find((x) => x.st === "search" && !x.no);
    if (t) {
      const s = stops(t)[t.i], v = s.v && S.vendors[s.v], c = s.l && S.customers[L(s.l).c], im = (t.ph || {})[t.i];
      return map(t, `<button class="rb" data-a="tab:me" aria-label="من">${ic("user")}</button>`) + `<div class="pan"><div class="row"><span class="g"><span class="sub">${v ? `برداشت ${fa(t.i + 1)} از ${fa(picks(t).length)}` : `تحویل لیست ${nm(L(s.l).n)}`}</span><b style="font-size:24px">${nm((v || c).n)}</b><span class="sub">${nm((v || c).at)}</span></span>${call("y")}</div>
      ${v ? `<div class="rows">${S.buys.filter((b) => b.v === s.v && t.lists.includes(b.l) && net(b)).map((b) => `<div class="row">${pic(b.p)}<span class="g"><b>${fa(net(b))} ${P[b.p].u} ${P[b.p].n}</b></span><span class="tag">لیست ${nm(L(b.l).n)}</span></div>`).join("")}</div>${shot("t" + t.i, im, im ? "عکس گرفته شد" : "عکس بار")}${btn(`picked:${t.id}`, `${ic("check")}برداشتم`)}`
        : `<form class="stack" data-s="code">${shot("t" + t.i, im, im ? "عکس گرفته شد" : "عکس تحویل")}<label class="fld"><span>کد تحویل را از گیرنده بگیرید (نمونه: ${fad(s.code)})</span><input class="cd" data-f="code" id="${p.k}-code" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(p.f.code || "")}"></label>${p.f.err ? `<span class="tag r" role="alert">کد درست نیست</span>` : ""}<button class="btn">تحویل دادم</button></form>`}</div>`;
    }
    if (q) return map(q) + `<div class="pan nv"><div class="row"><span class="g"><span class="tag y">بار جدید</span></span>${ask("dhome")}</div><p class="big">${fa(q.price)} <small>تومان، نقدی</small></p>
      <ul class="stops"><li><span class="g">میدان، ${fa(picks(q).length)} بارفروش</span><span class="mute">${fa(kgOf(q.lists))} کیلو</span></li>${q.lists.map((l) => `<li class="e"><span class="g">${nm(S.customers[L(l).c].at)}</span></li>`).join("")}</ul>${q.share ? `<span class="tag o">بار مشترک</span>` : ""}
      <div class="two a">${btn(`accept:${q.id}`, "قبول")}${btn(`decline:${q.id}`, "رد", "w")}</div></div>` + nav(p);
    return map(null) + `<div class="pan nv"><div class="head"><h1>${S.online ? "منتظر بار" : "خاموش هستید"}</h1></div>${sw("online", S.online, "truck", S.online ? "آمادهٔ کار" : "برای گرفتن بار روشن کنید")}</div>` + nav(p);
  },
  dpay: (p) => {
    const m = Math.max(...S.week), d = S.trips.filter((t) => t.st === "done" && t.who === "f");
    return page(p, `<div class="head"><h1>درآمد</h1></div><div class="card dk stack"><div><span>این هفته</span><p class="big">${fa(sum(S.week, (x) => x))} <small>میلیون تومان</small></p></div><ul class="week">${S.week.map((x, i) => `<li class="${i === 6 ? "on" : ""}">${fa(Math.round(x * 10) / 10)}<i style="height:${(x / m) * 70}%"></i>${"شیدسچپج"[i]}</li>`).join("")}</ul></div>
    <h2>بارها</h2><div class="card rows">${d.map((t) => line("package-check", nm(S.customers[L(t.lists[0]).c].at), fa(t.price))).join("")}${[["تجریش", 520000], ["پونک", 480000], ["ونک", 460000]].map((x) => line("package-check", x[0], fa(x[1]))).join("")}</div>`);
  },

  /* shopkeeper */
  shome: (p) => {
    const l = S.lists.filter((x) => x.c === "h").at(-1), g = l ? stage(l) : 0, t = l && tripOf(l.id), sel = p.f.sel || {}, n = Object.keys(sel).length, cl = l && S.claims.filter((c) => c.l === l.id).at(-1);
    return scr(`${top3(nm(S.customers.h.n), ask("shome"))}
    ${l ? `<div class="card stack"><div class="row"><span class="g"><span class="sub">سفارش امشب</span><b style="font-size:21px;font-weight:800">${["ثبت شد", "در حال خرید", "در راه شماست", "تحویل شد"][g]}</b></span><span class="pics">${l.items.slice(0, 4).map(([q]) => pic(q, "")).join("")}</span></div><ul class="steps">${["ثبت", "خرید", "راه", "تحویل"].map((x, i) => `<li class="${i <= g ? "on" : ""}">${x}</li>`).join("")}</ul>${t && t.st === "go" ? `<div class="row"><span class="g">کد تحویل برای راننده</span><b class="code">${fad(t.code[t.lists.indexOf(l.id)])}</b></div>${btn(`go:track:${t.id}`, `${ic("map-pin")}دیدن وانت`)}` : ""}${g === 3 ? (cl ? `<span class="tag ${{ new: "o", ok: "good", no: "r" }[cl.st]}">کسری: ${{ new: "منتظر جواب خریدار", ok: "قبول شد و از حساب کم شد", no: "قبول نشد" }[cl.st]}</span>` : btn(`sheet:short:${l.id}`, "بار کم یا خراب بود", "w m f")) : ""}</div>` : ""}
    <h2>سفارش جدید<button data-a="again">${ic("repeat", "s")}مثل همیشه</button></h2>${tiles(sel)}`, n ? "" : "nv") + (n ? foot(btn("shoporder", `ثبت سفارش، ${fa(n)} قلم`)) : nav(p));
  },
  sacc: (p) => page(p, `<div class="head"><h1>حساب من</h1></div><div class="card dk"><span>بدهی به امیر صالحی</span><p class="big">${fa(Math.max(0, owes("h")))} <small>تومان</small></p></div><div class="card rows">${S.pays.filter((x) => x.to === "h").map((x) => line("wallet", x.n || "پرداخت", mil(x.a), "ok")).join("")}${S.buys.filter((b) => L(b.l).c === "h").map((b) => `<div class="row">${pic(b.p)}<b class="g">${fa(net(b))} ${P[b.p].u} ${P[b.p].n}</b><span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span></div>`).join("")}${line("handshake", "حق خرید", mil(fee("h")))}${line("file-text", "ماندهٔ قبلی", mil(S.customers.h.open))}</div>`),

  /* vendor */
  vhome: (p) => {
    const w = S.buys.filter((b) => b.v === "a" && !b.ok && !b.no);
    return page(p, `${top3(`${S.vendors.a.n}، ${S.vendors.a.at}`, ask("vhome"))}<div class="card dk"><span>طلب شما</span><p class="big">${mil(debt("a"))} <small>تومان</small></p></div>
    ${w.length ? `<h2>این خریدها درست است؟</h2>${w.map((b) => `<div class="card stack"><div class="row">${pic(b.p)}<span class="g"><b>${fa(net(b))} ${P[b.p].u} ${P[b.p].n}</b><span class="sub">امیر صالحی، ${fa(kgNet(b))} کیلو</span></span><span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span></div><div class="two a">${btn(`vok:${b.id}`, "درست است", "m f")}${btn(`vno:${b.id}`, "اشتباه", "w m f")}</div></div>`).join("")}` : ""}
    <h2>قیمت امروز من</h2><div class="card rows">${Object.entries(S.vp.a).map(([k, v]) => `<div class="row">${pic(k)}<b class="g">${P[k].n}</b><span style="width:164px">${step(`vp:${k}`, fa(v))}</span></div>`).join("")}</div>`);
  },
  vacc: (p) => page(p, `<div class="head"><h1>طلب</h1></div><div class="card dk"><span>امیر صالحی</span><p class="big">${mil(debt("a"))} <small>تومان</small></p></div><div class="card rows">${S.pays.filter((x) => x.to === "a").map((x) => line("wallet", "دریافت", mil(x.a), "ok")).join("")}${S.buys.filter((b) => b.v === "a").slice().reverse().map((b) => `<div class="row">${pic(b.p)}<span class="g"><b>${fa(net(b))} ${P[b.p].u} ${P[b.p].n}</b><span class="tag ${state(b)[1]}">${b.no ? "اعتراض دارید" : state(b)[0]}</span></span><span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span></div>`).join("")}</div>`),

  /* admin */
  ahome: (p) => {
    const ok = S.buys.length ? S.buys.filter((b) => b.ok).length / S.buys.length : 0, f = S.trips.length ? S.trips.filter((t) => t.st !== "search").length / S.trips.length : 0;
    return page(p, `<div class="head"><h1>مدیریت</h1></div><div class="card stack">${[["لیست‌های امشب", fa(S.lists.length), 0], ["خریدهای تأییدشده", fa(Math.round(ok * 100)) + "٪", ok], ["درخواست‌هایی که راننده پیدا کرد", fa(Math.round(f * 100)) + "٪", f]].map(([t, n, r], i) => `<div class="stack" style="gap:6px"><div class="row"><b class="g">${t}</b><span class="num">${n}</span></div>${i ? bar(r) : ""}</div>`).join("")}</div>
    <h2>راننده‌های جدید</h2>${S.pend.map((d, i) => `<div class="card stack"><div class="row">${pic(d.v)}<span class="g"><b>${nm(d.n)}</b><span class="sub">${VEH[d.v].n}، ${p.f["pl" + i] ? esc(plate(d.pl)) : "پلاک پنهان"}</span></span><button class="tag" data-a="unmask:${i}">${p.f["pl" + i] ? "پنهان" : "نمایش پلاک"}</button></div><div class="two a">${btn(`dok:${i}`, "تأیید", "m f")}${btn(`dno:${i}`, "رد", "w m f")}</div></div>`).join("") || `<div class="card mute">همه بررسی شدند.</div>`}
    <h2>اشتراک‌ها</h2><div class="card rows">${S.subs.map((x, i) => `<div class="row"><span class="g"><b>${x.n}</b><span class="sub">${x.p}، <span class="${x.d < 5 ? "bad" : ""}">${fa(x.d)} روز مانده</span></span></span>${btn(`renew:${i}`, "تمدید", "w m")}</div>`).join("")}</div>`);
  },
};
const fare = (f) => Math.round(((VEH[f.v].base + kgOf(f.ls) * 160 + Math.max(0, f.ls.length - 1) * 180000) * (f.share ? 0.65 : 1)) / 10000) * 10000;

/* values that change while typing, without redrawing the field */
const plateOf = (s) => { const m = /^(\d{2})([آ-ی])(\d{3})(\d{2})$/.exec(en(s || "").replace(/\s/g, "")); return m && [fad(m[1]), m[2], fad(m[3]), fad(m[4])]; };
const LIVE = {
  plate: (p) => { const m = plateOf(p.f.pl); return m ? `\u202D${m[0]} ${m[1]} ${m[2]}\u202C` : "—"; },
  iran: (p) => { const m = plateOf(p.f.pl); return m ? m[3] : "ایران"; },
  book: (p) => { const r = readBook(p.f.bk || ""); return r.length ? `${fa(r.length)} نفر، جمع ${mil(sum(r, (x) => x.a))} تومان` : "نام و مبلغ را بنویسید یا بچسبانید."; },
};

/* ---------- sheets ---------- */
const keypad = (q) => `<div class="key">${["1", "2", "3", q ? "+5" : "000", "4", "5", "6", q ? "+10" : "00", "7", "8", "9", "del", "clr", "0"].map((k) => `<button data-a="key:${k}" ${k[0] === "+" || k === "000" || k === "00" ? 'class="q"' : ""} ${k === "del" ? `aria-label="پاک کردن رقم"` : ""}>${k === "del" ? ic("delete") : k === "clr" ? `<span style="font-size:17px">پاک</span>` : fad(k)}</button>`).join("")}`;
const X = {
  help: (p, s) => shead("راهنما") + `<div class="card rows">${HELP[s].map((t, i) => `<div class="row"><span class="av">${fa(i + 1)}</span><span class="g">${t}</span></div>`).join("")}</div>${btn("close", "فهمیدم")}`,
  buy: (p, q) => {
    const f = p.f, l = L(f.l), h = p.role === "helper", go_ = f.later || h ? "ثبت خرید" : `ثبت خرید، ${mil(f.price * f.kg)}`;
    const fl = (k, t, v) => `<button data-a="fsel:${k}" aria-pressed="${f.on === k}"><small>${t}</small><b>${v}</b></button>`;
    return shead(P[q].n, `لیست ${nm(l.n)}`, pic(q)) + `<div class="chips">${Object.entries(S.vendors).map(([k, v]) => chip(`bv:${k}`, f.v === k, nm(v.n))).join("")}</div>
    <div class="trio">${fl("k", P[q].u, fa(f.k))}${fl("kg", "کیلو", fa(f.kg))}${h ? "" : fl("price", "قیمت کیلویی", f.later ? "بعداً" : fa(f.price))}</div>
    ${f.warn ? `<div class="card w" role="alert">${f.warn}</div>` : ""}${keypad(f.on !== "price")}<button data-a="${f.on === "price" && !h ? "later" : "close"}" style="grid-column:3/5;font-size:17px">${f.on === "price" && !h ? (f.later ? "قیمت دارم" : "قیمت بعداً") : "بستن"}</button></div>${btn("dobuy", f.warn ? "بله، درست است" : go_)}`;
  },
  item: (p, q) => shead(P[q].n) + `<div class="card rows">${S.buys.filter((b) => b.l === p.a && b.p === q).map((b) => `<button class="row" data-a="sheet:one:${b.id}"><span class="g"><b>${nm(S.vendors[b.v].n)}</b><span class="sub">${fa(net(b))} ${P[q].u}، ${fa(kgNet(b))} کیلو</span></span>${p.role === "helper" ? "" : `<span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span>`}${ic("chevron-left", "s")}</button>`).join("")}</div>`,
  one: (p, i) => {
    const b = B(i), h = p.role === "helper", gone = tripOf(b.l);
    return shead(`${fa(net(b))} ${P[b.p].u} ${P[b.p].n}`, `${nm(S.vendors[b.v].n)}، لیست ${nm(L(b.l).n)}`, pic(b.p)) + (h ? "" : `<div class="card rows">${line("receipt-text", "مبلغ", b.price ? fa(amt(b)) + " تومان" : "بدون قیمت")}<div class="row">${ic("handshake")}<b class="g">بارفروش</b><span class="tag ${state(b)[1]}">${state(b)[0]}</span></div></div>
    ${b.price ? "" : btn(`sheet:price:${i}`, "ثبت قیمت")}${btn(`sheet:rc:${i}`, `${ic("share-2")}رسید برای بارفروش`, "w")}`)
      + `<div class="card row"><span class="g"><b>مرجوعی یا ضایعات</b><span class="sub">از حساب کم می‌شود</span></span><span style="width:140px">${step(`ret:${i}`, fa(b.back || 0))}</span></div>${gone ? "" : btn(`unbuy:${i}`, `${ic("trash-2")}حذف خرید`, "w d")}`;
  },
  rc: (p, i) => shead("رسید برای بارفروش") + `<div class="card" style="white-space:pre-line">${esc(text.rc(B(i)))}</div>${btn(`copy:rc:${i}`, `${ic("copy")}کپی متن`)}${btn(`go:rcpt:${i}`, "دیدن صفحهٔ بارفروش", "w")}`,
  due: (p, k) => shead("یادآوری طلب") + `<div class="card" style="white-space:pre-line">${esc(text.due(k))}</div>${btn(`copy:due:${k}`, `${ic("copy")}کپی متن`)}`,
  pay: (p, k) => shead(`${S.vendors[k] ? "پرداخت به" : "دریافت از"} ${nm((S.vendors[k] || S.customers[k]).n)}`) + `<div class="card"><span class="mute">مبلغ</span><p class="big">${fa(p.f.pay || 0)} <small>تومان</small></p></div><div class="two">${btn("pset:5000000", "۵ میلیون", "w m f")}${btn(`pset:${Math.max(0, S.vendors[k] ? debt(k) : owes(k))}`, "تسویهٔ کامل", "w m f")}</div>${keypad(false)}</div>${btn(`dopay:${k}`, "ثبت", "", p.f.pay ? "" : "disabled")}`,
  price: (p, i) => shead(`قیمت ${P[B(i).p].n}`, `${nm(S.vendors[B(i).v].n)}، ${fa(kgNet(B(i)))} کیلو`) + `<div class="card"><span class="mute">هر کیلو</span><p class="big">${fa(p.f.late || 0)} <small>تومان</small></p></div>${p.f.warn ? `<div class="card w" role="alert">${p.f.warn}</div>` : ""}${keypad(false)}</div>${btn(`doprice:${i}`, p.f.warn ? "بله، درست است" : "ثبت قیمت", "", p.f.late ? "" : "disabled")}`,
  trend: (p, q) => {
    const now = priceOf(q, cheapest(q)), v = TREND.map((x) => Math.round((now * x) / 1000) * 1000), a = Math.min(...v), b = Math.max(...v), X_ = (i) => 14 + i * 50, Y_ = (x) => 92 - ((x - a) / (b - a || 1)) * 66;
    return shead(P[q].n, "هفت روز گذشته، نمونه", pic(q)) + `<div class="card"><svg viewBox="0 0 328 120" style="width:100%;direction:ltr" role="img" aria-label="از ${fa(a)} تا ${fa(b)} تومان"><polyline points="${v.map((x, i) => `${X_(i)},${Y_(x)}`).join(" ")}" style="fill:none;stroke:light-dark(#2c8a5c,#4db384);stroke-width:4;stroke-linejoin:round;stroke-linecap:round"/>${v.map((x, i) => (x === a && v.indexOf(a) === i) || (x === b && v.indexOf(b) === i) || i === 6 ? `<circle cx="${X_(i)}" cy="${Y_(x)}" r="6" style="fill:light-dark(#17603f,#7fd3a6)"/><text x="${Math.max(26, Math.min(300, X_(i)))}" y="${x === a ? Y_(x) + 24 : Y_(x) - 12}" text-anchor="middle" style="font-size:15px;font-weight:700;fill:currentColor">${fa(x)}</text>` : "").join("")}</svg></div><div class="card rows">${sellers(q).map((k, i) => line("store", nm(S.vendors[k].n), fa(S.vp[k][q]), i ? "" : "ok")).join("") || `<span class="mute">فروشنده‌ای قیمت نداده.</span>`}</div>`;
  },
  short: (p, l) => shead("کم یا خراب بود", "تا ۱۲ ساعت بعد از تحویل") + `<div class="card rows">${L(l).items.filter(([q]) => got(l, q)).map(([q]) => `<div class="row">${pic(q)}<b class="g">${P[q].n}</b><span style="width:140px">${step(`cl:${q}:${got(l, q)}`, fa((p.f.cl || {})[q] || 0))}</span></div>`).join("")}</div>${btn(`doshort:${l}`, "ارسال به خریدار", "", Object.keys(p.f.cl || {}).length ? "" : "disabled")}`,
  claim: (p, i) => { const c = S.claims.find((x) => x.id === i); return shead(`${fa(c.k)} ${P[c.q].u} ${P[c.q].n}`, `${nm(S.customers[L(c.l).c].n)} می‌گوید کم یا خراب بود`, pic(c.q)) + `<div class="card">${line("wallet", "از حساب مشتری کم می‌شود", mil(claimAmt(c)))}</div><div class="two a">${btn(`clok:${i}`, "قبول")}${btn(`clno:${i}`, "رد", "w")}</div>`; },
  support: () => shead("پشتیبانی") + `<div class="card rows">${link("say:در نسخهٔ نمایشی تماس گرفته نمی‌شود", "phone", "تماس تلفنی")}${link("say:درخواست شما ثبت شد", "handshake", "راه‌اندازی حضوری", "رایگان")}</div><p class="mute">ساعت پیشنهادی پاسخ‌گویی: ۹ شب تا ۸ صبح</p>`,
  invite: () => shead("دعوت همکار") + `<div class="card row"><b class="g" dir="ltr">barbarkon.ir/amir</b></div>${btn("copy:inv", `${ic("copy")}کپی لینک`)}`,
  bell: () => { const a = issues(); return shead("نیاز به توجه") + (a.length ? `<div class="card rows">${a.map((x) => `<button class="row" data-a="${x.a}"><span class="warn">${ic(x.i)}</span><b class="g">${nm(x.t)}</b>${ic("chevron-left", "s")}</button>`).join("")}</div>` : `<div class="card">همه چیز مرتب است.</div>`); },
};
const claimAmt = (c) => { const b = S.buys.filter((x) => x.l === c.l && x.p === c.q && net(x)), k = sum(b, net); return k ? Math.round((sum(b, amt) / k) * c.k * (1 + S.customers[L(c.l).c].fee / 100)) : 0; };
const odd = (q, v, x) => { const r = x / priceOf(q, v); return r > 1.6 || r < 0.6 ? `قیمت همیشه حدود ${fa(priceOf(q, v))} بود. الان ${fa(x)} نوشته‌اید.` : ""; };

/* ---------- actions ---------- */
const toast = (p, t, undo) => { p.t = t; p.un = undo || ""; clearTimeout(p.tm); p.tm = setTimeout(() => { p.t = p.un = ""; draw(); }, undo ? 6000 : 2600); };
const tell = (role, t) => phones.filter((q) => q.role === role).forEach((q) => toast(q, t));
const go = (p, s, a = "", f = {}) => { p.h.push([p.s, p.a, p.f]); Object.assign(p, { s, a, f, sh: null, in: 1, t: "", un: "" }); };
const root = (p, s) => Object.assign(p, { s, a: "", f: {}, h: [], sh: null, in: 1, t: "", un: "" });
const next = (t) => {
  t.i++; t.at = Date.now(); buzz();
  if (t.i >= stops(t).length) { t.st = "done"; t.i = stops(t).length; if (t.who === "f") S.week[6] = Math.round((S.week[6] + t.price / 1e6) * 100) / 100; tell("buyer", "بار تحویل شد"); tell("shop", "سفارش تحویل شد"); }
  else if (loaded(t) && t.i === picks(t).length) tell("buyer", "بار از میدان راه افتاد");
};
const record = (p, b) => { b = { id: id(), ok: false, ...b, ...(S.off ? { q: 1 } : {}) }; S.buys.push(b); S.closed = false; buzz(); toast(p, S.off ? "ثبت شد، در صف ارسال" : `${fa(b.k)} ${P[b.p].u} ${P[b.p].n} ثبت شد`, b.id); if (b.v === "a") tell("vendor", "خرید تازه برای تأیید"); };
const put = async (p, t) => { try { await navigator.clipboard.writeText(t); toast(p, "کپی شد"); } catch { toast(p, "کپی نشد؛ متن را دستی انتخاب کنید"); } draw(); };
const A = {
  back: (p) => { const b = p.h.pop(); b ? Object.assign(p, { s: b[0], a: b[1], f: b[2], sh: null, in: 1, t: "", un: "" }) : root(p, HOME[p.role]); },
  go: (p, s, a) => {
    if (s !== "send") return go(p, s, a);
    const ls = a ? [a] : ready().filter((l) => ratio(l) >= 1).concat(ready()).slice(0, 1).map((x) => x.id), kg = kgOf(ls);
    go(p, s, "", { ls, top: ls[0], v: Object.keys(VEH).find((k) => VEH[k].cap >= kg) || "v3", who: "f" });
  },
  tab: (p, s) => root(p, s),
  as: (p, r) => { p.role = r; p.tour = null; go(p, "login"); },
  /* the presentation: open a real screen, then come back to the same place */
  tr: (p, r) => { p.f.tr = r; },
  jump: (p, to) => { const b = p.el.querySelector(".scr"), e = document.getElementById(`${p.k}-${to}`); b.scrollTo({ top: e ? b.scrollTop + e.getBoundingClientRect().top - b.getBoundingClientRect().top : 0, behavior: calm.matches ? "auto" : "smooth" }); },
  look: (p, r, s, a) => {
    const t = { f: p.f, y: p.el.querySelector(".scr").scrollTop }; p.role = r; root(p, HOME[r]);
    if (s === "new") A.new(p); else if (NAV[r].some((x) => x[0] === s)) root(p, s); else A.go(p, s, a);
    p.tour = t;
  },
  intro: (p) => { const t = p.tour; root(p, "hi"); p.tour = null; if (t) { p.f = t.f; p.y = t.y; } },
  otp: (p) => { if (!/^09\d{9}$/.test(en(p.f.mob ?? "09120000090"))) return toast(p, "شماره درست نیست"); p.f.sent = 1; },
  otpback: (p) => { p.f.sent = 0; },
  enter: (p) => root(p, HOME[p.role]),
  role: (p, r) => { p.role = r; root(p, HOME[r]); },
  out: (p) => { p.tour = null; root(p, "hi"); },
  reset: () => { S = seed(); for (const k in pos) delete pos[k]; phones.forEach((q) => { root(q, HOME[q.role]); toast(q, "از اول شروع شد"); }); },
  lg: (p) => { p.lg = !p.lg; },
  offline: (p) => { S.off = !S.off; if (!S.off) { const n = S.buys.filter((b) => b.q).length; S.buys.forEach((b) => delete b.q); if (n) toast(p, `${fa(n)} خرید ارسال شد`); } },
  sheet: (p, s, a) => { p.t = p.un = ""; p.sh = [s, a]; p.f.pay = 0; p.f.warn = ""; p.f.fresh = 1; p.f.on = s === "pay" ? "pay" : s === "price" ? "late" : ""; if (s === "price") p.f.late = priceOf(B(a).p, B(a).v); if (s === "short") p.f.cl = {}; p.shin = 1; },
  close: (p) => { p.sh = null; },
  say: (p, t) => toast(p, t),
  copy: (p, w, i) => { put(p, w === "inv" ? "barbarkon.ir/amir" : text[w](w === "rc" ? B(i) : i)); },
  csv: (p) => {
    const rows = [["لیست", "مشتری", "بارفروش", "جنس", "تعداد", "کیلو", "قیمت کیلویی", "مبلغ"], ...S.buys.map((b) => [L(b.l).n, S.customers[L(b.l).c].n, S.vendors[b.v].n, P[b.p].n, net(b), Math.round(kgNet(b)), b.price || "", b.price ? amt(b) : ""])];
    if (window.claude) return put(p, rows.map((r) => r.join("\t")).join("\n")).then(() => { if (p.t === "کپی شد") toast(p, "کپی شد؛ در اکسل بچسبانید"); draw(); });
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map((x) => `"${String(x).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(",")).join("\r\n")], { type: "text/csv" })); a.download = "barbarkon.csv"; a.click(); toast(p, "فایل اکسل آماده شد");
  },
  shut: (p) => { S.closed = true; root(p, "home"); toast(p, "حساب امشب بسته شد"); },
  new: (p) => go(p, "new", "", { c: "h", sel: {} }),
  cust: (p, c) => { p.f.c = c; },
  usual: (p) => { p.f.sel = Object.fromEntries(S.usual[p.f.c]); },
  sel: (p, k, d) => { const s = (p.f.sel ??= {}), n = (s[k] || 0) + +d; n > 0 ? (s[k] = Math.min(999, n)) : delete s[k]; },
  mklist: (p) => {
    const f = p.f; let c = f.c;
    if (c === "+") { if (!(f.cn || "").trim()) return toast(p, "نام مشتری را بنویسید"); c = id(); S.customers[c] = { n: f.cn.trim().slice(0, 40), at: (f.ca || "").trim().slice(0, 40) || "بدون آدرس", fee: 3, open: 0 }; }
    const l = { id: id(), n: freeName(), c, items: Object.entries(f.sel) }; S.lists.push(l); S.closed = false; root(p, "home"); go(p, "list", l.id); toast(p, `لیست ${fad(l.n)} ساخته شد`);
  },
  quick: (p, l, q, v) => { const k = L(l).items.find((x) => x[0] === q)[1] - got(l, q); if (k > 0) record(p, { l, p: q, v, k, kg: k * P[q].kg, price: p.role === "helper" ? null : priceOf(q, v) }); },
  undo: (p) => { const b = B(p.un); if (!b || tripOf(b.l)) return toast(p, "این بار فرستاده شده"); S.buys = S.buys.filter((b) => b.id !== p.un); toast(p, "برگردانده شد"); },
  buy: (p, l, q, v) => { const k = Math.max(1, L(l).items.find((x) => x[0] === q)[1] - got(l, q)); Object.assign(p.f, { l, k, kg: k * P[q].kg, v, price: priceOf(q, v), later: false, on: "k", fresh: 1, warn: "" }); p.t = p.un = ""; p.sh = ["buy", q]; p.shin = 1; },
  fsel: (p, k) => { Object.assign(p.f, { on: k, fresh: 1, warn: "" }); if (k === "price") p.f.later = false; },
  key: (p, k) => {
    const f = p.f, o = f.on, max = o === "k" ? 999 : o === "kg" ? 99999 : o === "pay" ? 9999999999 : 9999999; let v = f[o] || 0;
    if (k === "del") v = Math.floor(v / 10); else if (k === "clr") v = 0; else if (k[0] === "+") v += +k; else v = +`${f.fresh && k !== "00" && k !== "000" ? "" : v}${k}`;
    if (v > max) return; f[o] = v; f.fresh = 0; f.warn = ""; if (o === "k" && p.sh[0] === "buy") f.kg = v * P[p.sh[1]].kg;
  },
  bv: (p, v) => { p.f.v = v; p.f.price = priceOf(p.sh[1], v); p.f.warn = ""; },
  later: (p) => { p.f.later = !p.f.later; },
  dobuy: (p) => {
    const f = p.f, q = p.sh[1], h = p.role === "helper", no = f.later || h; if (!f.k) return toast(p, "تعداد را بنویسید"); if (!f.kg) return toast(p, "وزن را بنویسید"); if (!no && !f.price) return toast(p, "قیمت را بنویسید");
    if (!no && !f.warn && (f.warn = odd(q, f.v, f.price))) return;
    p.sh = null; record(p, { l: f.l, p: q, v: f.v, k: f.k, kg: f.kg, price: no ? null : f.price });
  },
  unbuy: (p, b) => { S.buys = S.buys.filter((x) => x.id !== b); p.sh = null; if (p.s === "rcpt") A.back(p); toast(p, "خرید حذف شد"); },
  ret: (p, i, d) => { const b = B(i); b.back = Math.max(0, Math.min(b.k, (b.back || 0) + +d)); b.ok = false; },
  mic: (p) => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return toast(p, "این مرورگر میکروفون ندارد");
    try { const r = new R(); r.lang = "fa-IR"; r.onresult = (e) => { p.f.say = e.results[0][0].transcript; F.say(p); draw(); }; r.onerror = () => { toast(p, "میکروفون در دسترس نیست"); draw(); }; r.start(); toast(p, "بگویید: سی کارتن موز"); } catch { toast(p, "میکروفون در دسترس نیست"); }
  },
  sl: (p, l) => { const f = p.f; f.ls = f.ls.includes(l) ? f.ls.filter((x) => x !== l) : [...f.ls, l]; const kg = kgOf(f.ls); if (VEH[f.v].cap < kg) f.v = Object.keys(VEH).find((k) => VEH[k].cap >= kg) || "v3"; },
  veh: (p, v) => { p.f.v = v; }, share: (p) => { p.f.share = !p.f.share; }, drv: (p, d) => { p.f.who = d || ""; },
  order: (p) => { const f = p.f, t = { id: id(), lists: f.ls, v: f.v, share: !!f.share, price: fare(f), who: f.who, st: "search", i: 0, code: f.ls.map(() => String(1000 + Math.floor(Math.random() * 9000))), at: Date.now() }; S.trips.push(t); root(p, "home"); go(p, "track", t.id); },
  cancel: (p, t) => { S.trips = S.trips.filter((x) => x.id !== t); phones.forEach((q) => { if (q.s === "track" && q.a === t) root(q, HOME[q.role]); q.h = q.h.filter((h) => h[1] !== t); }); toast(p, "درخواست لغو شد"); },
  w: (p, w) => { p.f.w = w; }, bw: (p, w) => { p.f.bw = w; },
  dobook: (p) => { const r = readBook(p.f.bk || ""); if (!r.length) return toast(p, "نام و مبلغ را بنویسید"); const c = p.f.bw === "c"; r.forEach((x) => { const o = c ? S.customers : S.vendors, old = Object.values(o).find((y) => y.n === x.n); if (old) old.open += x.a; else o[id()] = { n: x.n, at: c ? "بدون آدرس" : "بدون حجره", open: x.a, fee: 3, pos: Object.keys(S.vendors).length + 1 }; }); root(p, "acc"); p.f.w = c ? "c" : "v"; toast(p, `${fa(r.length)} نفر ثبت شد`); },
  pset: (p, x) => { p.f.pay = +x; p.f.fresh = 1; },
  dopay: (p, k) => { S.pays.push({ to: k, a: p.f.pay }); p.sh = null; buzz(); toast(p, `${mil(p.f.pay)} تومان ثبت شد`); if (k === "a") tell("vendor", "پرداخت تازه ثبت شد"); },
  doprice: (p, i) => { const b = B(i); if (!p.f.warn && (p.f.warn = odd(b.p, b.v, p.f.late))) return; b.price = p.f.late; b.ok = false; delete b.no; p.sh = null; toast(p, "قیمت ثبت شد"); },
  online: () => { S.online = !S.online; },
  accept: (p, t) => { const x = S.trips.find((y) => y.id === t); Object.assign(x, { st: "go", who: "f", i: 0, at: Date.now() }); p.f = {}; p.in = 1; buzz(); tell("buyer", "راننده قبول کرد"); },
  decline: (p, t) => { const x = S.trips.find((y) => y.id === t); x.no = 1; x.who = "k"; x.at = Date.now(); toast(p, "رد شد"); },
  picked: (p, t) => { next(S.trips.find((y) => y.id === t)); p.in = 1; },
  jv: (p, v) => { p.f.v = v; },
  jnext: (p) => { const f = p.f; if (f.st === 1) { if (!(f.jn || "").trim()) return toast(p, "نام را بنویسید"); if (!plateOf(f.pl)) return toast(p, "پلاک کامل نیست"); } if (f.st === 2) { S.pend.unshift({ n: f.jn.trim().slice(0, 40), v: f.v, pl: plateOf(f.pl) }); tell("admin", "رانندهٔ جدید"); return root(p, "wait"); } f.st = (f.st || 0) + 1; p.in = 1; },
  again: (p) => { p.f.sel = Object.fromEntries(S.usual.h); },
  shoporder: (p) => { const l = { id: id(), n: freeName(), c: "h", items: Object.entries(p.f.sel) }; S.lists.push(l); p.f = {}; p.in = 1; toast(p, "سفارش ثبت شد"); tell("buyer", "سفارش تازه از حسن"); },
  cl: (p, q, max, d) => { const c = (p.f.cl ??= {}), n = Math.min(+max, (c[q] || 0) + +d); n > 0 ? (c[q] = n) : delete c[q]; },
  doshort: (p, l) => { Object.entries(p.f.cl).forEach(([q, k]) => S.claims.push({ id: id(), l, q, k, st: "new" })); p.sh = null; toast(p, "برای خریدار فرستاده شد"); tell("buyer", "یک مشتری کسری دارد"); },
  clok: (p, i) => { const c = S.claims.find((x) => x.id === i); c.st = "ok"; S.pays.push({ to: L(c.l).c, a: claimAmt(c), n: "کسری بار" }); p.sh = null; toast(p, "از حساب مشتری کم شد"); tell("shop", "کسری قبول شد"); },
  clno: (p, i) => { S.claims.find((x) => x.id === i).st = "no"; p.sh = null; toast(p, "رد شد"); },
  vok: (p, i) => { const b = B(i); b.ok = true; delete b.no; buzz(); toast(p, "تأیید شد"); },
  vno: (p, i) => { const b = B(i); b.no = 1; b.ok = false; toast(p, "به خریدار خبر دادیم"); if (p.role !== "buyer") tell("buyer", "یک خرید اعتراض دارد"); },
  vp: (p, k, d) => { S.vp.a[k] = Math.max(1000, S.vp.a[k] + d * 1000); },
  unmask: (p, i) => { p.f["pl" + i] = !p.f["pl" + i]; },
  dok: (p, i) => { S.pend.splice(i, 1); p.f = {}; toast(p, "راننده تأیید شد"); phones.forEach((q) => q.s === "wait" && (root(q, "dhome"), toast(q, "تأیید شدید"))); },
  dno: (p, i) => { S.pend.splice(i, 1); p.f = {}; toast(p, "رد شد"); },
  renew: (p, i) => { S.subs[i].d += 30; toast(p, "۳۰ روز تمدید شد"); },
};
const F = {
  say: (p) => {
    const { hit, miss } = read(p.f.say || ""), r = Object.entries(hit); p.f.miss = miss;
    if (!r.length) return toast(p, "مثل: ۳۰ کارتن موز");
    if (p.s === "new") Object.assign(p.f.sel, hit);
    else { const l = L(p.a); r.forEach(([k, n]) => { const i = l.items.find((x) => x[0] === k); i ? (i[1] = n) : l.items.push([k, n]); }); }
    p.f.say = ""; toast(p, `${fa(r.length)} قلم اضافه شد`);
  },
  code: (p) => { const t = S.trips.find((x) => x.st === "go" && x.who === "f"); if (en(p.f.code || "") !== stops(t)[t.i].code) { p.f.err = 1; return; } p.f = {}; next(t); p.in = 1; if (t.st === "done") toast(p, `${mil(t.price)} تومان درآمد`); },
};

/* ---------- the presentation under the welcome page ---------- */
// role: [title, one line, screen to show, [icon, title, what you do there, where it opens]]
const TOUR = {
  buyer: ["خریدار میدان", "برای چند مغازه خرید می‌کند و همه‌چیز را از اینجا می‌گرداند.", "home", [
    ["house", "خانه", "کار بعدی، لیست‌های امشب و خبرها", "home"],
    ["clipboard-list", "لیست جدید", "پیام مشتری را می‌چسباند و لیست ساخته می‌شود", "new"],
    ["shopping-basket", "خرید از بارفروش", "هر چه خرید، با یک دکمه ثبت می‌کند", "at:a"],
    ["qr-code", "برچسب جعبه", "شمارهٔ لیست، نام مشتری و کد روی هر بار", "labels:l1"],
    ["truck", "درخواست وانت", "وزن بار، وانت مناسب و کرایه را می‌بیند", "send"],
    ["navigation", "دنبال‌کردن وانت", "می‌بیند بار کجاست و کی می‌رسد", "track"],
    ["wallet", "حساب", "بدهی به بارفروش و طلب از مشتری", "acc"],
    ["receipt-text", "حساب امشب", "سود، پرداخت‌ها و کرایه، با فایل اکسل", "night"],
    ["trending-up", "قیمت امروز", "قیمت هر جنس و نمودار هفت روز", "prices"],
    ["chart-column", "بیشترین خریدها", "چه چیزی بیشتر خریده شده است", "report"],
    ["notebook-pen", "دفتر قدیمی", "حساب‌های کاغذی را یک‌جا وارد می‌کند", "book"]]],
  helper: ["دستیار خرید", "در میدان خرید می‌کند، ولی قیمت و سود را نمی‌بیند.", "stall", [
    ["house", "خانه", "لیست‌های امشب و تعداد مانده", "home"],
    ["route", "مسیر خرید", "بارفروش‌ها به ترتیب مسیر میدان", "stall"],
    ["shopping-basket", "ثبت خرید", "جنس و تعداد، بدون مبلغ", "at:a"]]],
  driver: ["رانندهٔ وانت", "بار را قبول می‌کند، می‌برد و کرایه‌اش را می‌گیرد.", "dhome", [
    ["truck", "بار جدید", "کرایه، وزن و مسیر را می‌بیند؛ قبول یا رد", "dhome"],
    ["camera", "برداشت و تحویل", "بعد از قبول: عکس بار و کد تحویل", ""],
    ["wallet", "درآمد", "درآمد هر روز هفته", "dpay"],
    ["id-card", "ثبت‌نام راننده", "نوع وانت، نام، پلاک و مدارک", "join"]]],
  shop: ["مغازه‌دار", "سفارش می‌دهد و تا رسیدن بار، وضعیت را می‌بیند.", "shome", [
    ["shopping-basket", "سفارش", "روی عکس میوه می‌زند، یا «مثل همیشه»", "shome"],
    ["map-pin", "در راه", "وقتی بار راه افتاد: جای وانت و کد تحویل", ""],
    ["triangle-alert", "کم یا خراب", "بعد از تحویل، کسری را اعلام می‌کند", ""],
    ["wallet", "حساب من", "بدهی، پرداخت‌ها و ریز خریدها", "sacc"]]],
  vendor: ["بارفروش", "خریدها را تأیید می‌کند و طلبش را می‌بیند.", "vhome", [
    ["check", "تأیید خرید", "هر خرید را می‌بیند: درست است یا اشتباه", "vhome"],
    ["trending-up", "قیمت امروز", "قیمت جنس‌هایش را با + و − عوض می‌کند", "vhome"],
    ["file-text", "رسید خرید", "با یک لینک، بدون نصب اپ", "rcpt:b3"],
    ["wallet", "طلب", "طلب از خریدار و پول‌های رسیده", "vacc"]]],
  admin: ["مدیر", "کل کار را زیر نظر دارد.", "ahome", [
    ["chart-column", "آمار امشب", "لیست‌ها، خریدهای تأییدشده و راننده‌ها", "ahome"],
    ["id-card", "راننده‌های جدید", "پلاک را می‌بیند و تأیید یا رد می‌کند", "ahome"],
    ["crown", "اشتراک‌ها", "روزهای مانده و تمدید", "ahome"]]],
};
const NIGHT = [
  ["shopping-basket", "سفارش", "مغازه‌دار سفارش می‌دهد، یا خریدار پیام او را در اپ می‌چسباند."],
  ["list-checks", "خرید", "خریدار حجره به حجره می‌رود و هر خرید را با یک دکمه ثبت می‌کند."],
  ["handshake", "تأیید", "بارفروش همان خرید را می‌بیند و تأیید می‌کند."],
  ["truck", "وانت", "راننده بار را قبول می‌کند و خریدار و مغازه‌دار می‌بینند کجاست."],
  ["key-round", "تحویل", "مغازه‌دار کد را می‌دهد. اگر چیزی کم بود، همان‌جا اعلام می‌کند."],
  ["receipt-text", "تسویه", "بدهی، طلب و سود شب، آماده و بدون ماشین‌حساب."],
];
const SMART = [
  ["message-square-text", "خواندن پیام", "«۳۰ کارتن موز، ۵ کیسه پیاز» خودش لیست می‌شود."],
  ["circle-alert", "قیمت عجیب", "یک صفر اضافه بزنید، قبل از ثبت خبر می‌دهد."],
  ["route", "ترتیب مسیر", "بارفروش‌ها به ترتیب راه میدان چیده می‌شوند."],
  ["truck", "وانت مناسب", "وزن بار را جمع می‌زند و وانت را پیشنهاد می‌دهد."],
  ["users", "بار مشترک", "با بار دیگران فرستاده می‌شود و کرایه کمتر است."],
  ["undo-2", "برگرداندن", "خرید اشتباه با یک دکمه برمی‌گردد."],
  ["wifi-off", "بدون اینترنت", "خرید ثبت می‌شود و بعداً فرستاده می‌شود."],
  ["type", "نوشتهٔ درشت", "برای چشم‌های خسته، همه‌چیز بزرگ‌تر می‌شود."],
];
/* a real screen of the app, shrunk; it cannot be touched */
const mini = (role, s) => `<div class="t-ph" inert aria-hidden="true"><div>${V[s]({ ...mk("mini", role, s) })}</div></div>`;
const tour = (p) => {
  const r = p.f.tr || "buyer", [t, d, s, rows] = TOUR[r], last = S.trips[S.trips.length - 1];
  const h2 = (a, b) => `<div class="t-h"><h2>${a}</h2><p>${b}</p></div>`;
  return `<section class="t-in" id="${p.k}-in"><button class="t-cue" data-a="jump:in">معرفی کامل اپ${ic("chevron-left")}</button>
    ${h2("از سفارش مغازه تا تسویهٔ حساب", "باربارکن کار شبانهٔ میدان میوه و تره‌بار را در یک اپ جمع می‌کند.")}
    <div class="t-n"><div><b>${fa(Object.keys(TOUR).length)}</b>نقش</div><div><b>${fa(Object.keys(V).length - 1)}</b>صفحه</div><div><b>${fa(NIGHT.length)}</b>قدم تا تسویه</div></div></section>
  <section>${h2("یک شب کار با باربارکن", "همه روی یک لیست کار می‌کنند و هر تغییر را همان لحظه می‌بینند.")}
    <div class="t-van">${pic("load3", "")}</div><ol class="t-st">${NIGHT.map(([i, a, b]) => `<li><span>${ic(i)}</span><div><b>${a}</b><p>${b}</p></div></li>`).join("")}</ol></section>
  <section id="${p.k}-roles">${h2("هر نفر چه می‌بیند؟", "نقش را انتخاب کنید و هر صفحه را باز کنید.")}
    <div class="chips">${Object.entries(TOUR).map(([k, x]) => chip(`tr:${k}`, k === r, x[0])).join("")}</div>
    <div class="t-r"><div class="t-stage">${mini(r, s)}</div><h3>${t}</h3><p>${d}</p>${btn(`look:${r}:${HOME[r]}`, `ورود به‌عنوان ${t}`, "y")}</div>
    <div class="card rows">${rows.map(([i, a, b, to]) => { const o = to === "track" ? (last ? `track:${last.id}` : "send") : to, c = `<span class="av">${ic(i)}</span><span class="g"><b>${a}</b><span class="sub">${b}</span></span>`; return o ? `<button class="row" data-a="look:${r}:${o}">${c}${ic("chevron-left", "s")}</button>` : `<div class="row">${c}</div>`; }).join("")}</div></section>
  <section>${h2("خودش انجام می‌دهد", "تا کاربر کمتر بنویسد و کمتر اشتباه کند.")}
    <div class="t-g">${SMART.map(([i, a, b]) => `<div class="card">${ic(i)}<b>${a}</b><p>${b}</p></div>`).join("")}</div></section>
  <section>${h2("درآمد اپ", "از اشتراک ماهانهٔ خریدارها. مبلغ‌ها نمونه‌اند.")}
    <div class="card rows">${PLANS.map((x) => `<div class="row"><span class="av">${ic("crown")}</span><span class="g"><b>${x.n}</b><span class="sub">${x.a}، ${x.b}</span></span><span class="num">${fa(x.price)} هزار</span></div>`).join("")}</div>${btn("look:buyer:plans", "دیدن صفحهٔ اشتراک", "w")}</section>
  <section>${h2("این نسخه تا کجا آماده است؟", "همهٔ صفحه‌ها کار می‌کنند. نام‌ها و عددها نمونه‌اند.")}
    <div class="card rows">${[["message-square-text", "پیامک ورود"], ["phone", "تماس و پشتیبانی"], ["map-pin", "نقشهٔ واقعی"], ["wallet", "پرداخت بانکی"], ["shield-check", "ذخیره روی سرور"]].map(([i, a]) => `<div class="row">${ic(i)}<b class="g">${a}</b><span class="tag o">در اجرا وصل می‌شود</span></div>`).join("")}</div></section>
  <section class="t-end">${pic("crate", "")}<h2>خودتان امتحان کنید</h2><p>هر دکمه‌ای را بزنید؛ چیزی خراب نمی‌شود.</p>${btn("look:buyer:home", "شروع با خریدار", "y")}${btn("jump:top", "برگشت به بالا", "w")}</section>`;
};

/* ---------- drawing ---------- */
const html = (p) => {
  const q = S.buys.filter((b) => b.q).length, msg = p.t ? `<div class="toast" role="status"><span>${ic("check")}</span><span>${esc(p.t)}</span>${p.un ? `<button data-a="undo">${ic("undo-2", "s")}برگردان</button>` : ""}</div>` : "";
  return (p.tour && p.s !== "hi" ? `<button class="strip t-bk" data-a="intro">${ic("chevron-right", "s")}برگشت به معرفی</button>` : "") + (S.off && p.role === "buyer" ? `<div class="strip">${ic("wifi-off", "s")}بدون اینترنت${q ? `، ${fa(q)} خرید در صف` : ""}</div>` : "") + V[p.s](p)
    + (p.sh ? `<button class="veil" data-a="close" aria-label="بستن" tabindex="-1"></button><div class="sheet" role="dialog" aria-modal="true">${X[p.sh[0]](p, p.sh[1])}${msg}</div>` : msg);
};
const pos = {};
const place = (m) => {
  const t = S.trips.find((x) => x.id === m.dataset.trip), car = m.querySelector(".car"), r = m.querySelector(".rt.d");
  if (!t || !r) { car.setAttribute("transform", "translate(212 118)"); return; }
  const len = r.getTotalLength(), w = m.clientWidth, h = m.clientHeight - 22; if (!len || !w) return;
  const vw = Math.max(285, (300 * w) / h); m.firstElementChild.setAttribute("viewBox", `${206 - vw / 2} ${150 - (vw * h) / w / 2} ${vw} ${(vw * (h + 22)) / w}`);
  m.querySelectorAll(".pin").forEach((c) => { const q = r.getPointAtLength(c.dataset.f * len); c.setAttribute("cx", q.x); c.setAttribute("cy", q.y); });
  const at = pos[t.id] ?? (pos[t.id] = frac(t, t.i)), a = r.getPointAtLength(at * len), b = r.getPointAtLength(Math.min(1, at + 0.012) * len), c = at > 0.985 ? r.getPointAtLength(0.97 * len) : a;
  r.style.strokeDasharray = `${at * len} ${len}`;
  car.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${(Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI + 180})`);
};
let raf = 0;
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const drive = () => {
  raf = 0; let more = false;
  for (const t of S.trips) { const to = frac(t, t.i), at = pos[t.id] ?? to, d = to - at; pos[t.id] = Math.abs(d) < 0.003 || calm.matches ? to : at + Math.sign(d) * Math.min(Math.abs(d), 0.0045); if (pos[t.id] !== to) more = true; }
  document.querySelectorAll(".map").forEach(place);
  if (more) raf = requestAnimationFrame(drive);
};
const BOX = ".scr,.pan,.sheet,.chips";
const draw = () => {
  for (const p of phones) {
    if (!p.el) continue;
    p.el.classList.toggle("xl", !!p.lg); if (p.sel) p.sel.value = p.role;
    const h = html(p); if (h === p.last) { p.in = p.shin = 0; continue; }
    const sc = [...p.el.querySelectorAll(BOX)].map((e) => [e.className, e.scrollTop, e.scrollLeft]), act = p.el.contains(document.activeElement) ? document.activeElement : null, fid = act && act.id, da = act && act.dataset.a, sel = act && /^(INPUT|TEXTAREA)$/.test(act.tagName) && act.type !== "file" ? act.selectionStart : null;
    p.el.innerHTML = p.last = h;
    if (p.in) p.el.querySelectorAll(".scr").forEach((e) => e.classList.add("in"));
    if (p.shin) p.el.querySelectorAll(".sheet").forEach((e) => e.classList.add("in"));
    if (!p.in) p.el.querySelectorAll(BOX).forEach((e, i) => { if (sc[i] && sc[i][0] === e.className) { e.scrollTop = sc[i][1]; e.scrollLeft = sc[i][2]; } });
    if (p.shin) { const s = p.el.querySelector(".sheet [data-a=close]"); if (s) s.focus({ preventScroll: true, focusVisible: false }); }
    else if (act) { const e = fid ? document.getElementById(fid) : da && p.el.querySelector(`[data-a="${CSS.escape(da)}"]`); if (e) { e.focus({ preventScroll: true }); if (sel !== null && e.setSelectionRange) e.setSelectionRange(sel, sel); } }
    if (p.y) { p.el.querySelector(".scr").scrollTop = p.y; p.y = 0; }
    p.in = p.shin = 0;
  }
  document.querySelectorAll(".map").forEach(place);
  if (!raf) raf = requestAnimationFrame(drive);
};

/* ---------- stage: one phone on a phone, up to three on a wide screen ---------- */
const stageEl = document.getElementById("stage");
const mk = (k, role, s) => ({ k, role, s: s || HOME[role], a: "", f: {}, h: [], sh: null, t: "", un: "", lg: false });
const layout = () => {
  const w = innerWidth, n = w < 700 ? 1 : w < 1080 ? 2 : 3;
  if (stageEl.childElementCount === n) return;
  const solo = n === 1; document.body.classList.toggle("solo", solo);
  const want = ["buyer", "driver", "shop"];
  while (phones.length < n) phones.push(mk("p" + phones.length, want.find((r) => !phones.some((p) => p.role === r)) || "vendor", solo && !phones.length ? "hi" : ""));
  if (!solo && phones[0].s === "hi" && !phones[0].h.length) root(phones[0], HOME[phones[0].role]);
  stageEl.replaceChildren(...phones.slice(0, n).map((p) => {
    const u = document.createElement("section"); u.className = "unit"; u.dataset.k = p.k;
    u.innerHTML = `<div class="who">${ic("chevron-right", "s")}<select aria-label="نقش این گوشی">${Object.entries(ROLES).map(([r, t]) => `<option value="${r}">${t}</option>`).join("")}</select></div><div class="phone"></div>`;
    p.el = u.lastElementChild; p.sel = u.querySelector("select"); p.last = ""; p.in = 1; return u;
  }));
  phones.slice(n).forEach((p) => { p.el = null; });
  draw();
};
const phoneOf = (e) => { const u = e.target.closest(".unit"); return u && phones.find((p) => p.k === u.dataset.k); };
stageEl.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]"), p = phoneOf(e); if (!b || !p || b.disabled) return;
  const [a, ...x] = b.dataset.a.split(":"); A[a](p, ...x); draw();
});
stageEl.addEventListener("submit", (e) => { e.preventDefault(); const p = phoneOf(e); F[e.target.dataset.s](p); draw(); });
stageEl.addEventListener("input", (e) => {
  const p = phoneOf(e), t = e.target; if (!p || !t.dataset.f) return;
  p.f[t.dataset.f] = t.value;
  p.el.querySelectorAll("[data-live]").forEach((o) => { o.textContent = LIVE[o.dataset.live](p); });
});
stageEl.addEventListener("change", (e) => {
  const p = phoneOf(e), t = e.target, s = t.dataset.shot; if (!p) return;
  if (t === p.sel) A.role(p, t.value);
  else if (s && t.files.length) { const u = URL.createObjectURL(t.files[0]); if (s[0] === "d") p.f[s] = u; else { const r = S.trips.find((x) => x.st === "go" && x.who === "f"); (r.ph ??= {})[s.slice(1)] = u; } }
  else return;
  draw();
});
addEventListener("keydown", (e) => {
  const p = phones.find((q) => q.sh); if (!p) return;
  if (e.key === "Escape") { p.sh = null; draw(); }
  else if (p.f.on && /^[0-9۰-۹]$|^Backspace$/.test(e.key) && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); A.key(p, e.key === "Backspace" ? "del" : en(e.key)); draw(); }
});
addEventListener("resize", layout);
document.querySelector(".top button").addEventListener("click", () => { A.out(phones[0]); draw(); });

/* when no driver phone is on screen (or the driver declined), the trip moves by itself */
setInterval(() => {
  if (phones.every((p) => !p.el || p.s === "hi")) return;
  const manned = phones.some((p) => p.el && p.role === "driver"); let ch = false;
  for (const t of S.trips) {
    if (t.st === "done" || (manned && !t.no)) continue;
    t.at ??= Date.now(); if (Date.now() - t.at < 6000) continue;
    if (t.st === "search") { t.st = "go"; t.who ||= "k"; t.at = Date.now(); tell("buyer", "راننده قبول کرد"); } else next(t);
    ch = true;
  }
  if (ch) draw();
}, 1000);

/* ---------- start (and keep the place across a republish) ---------- */
const start = (d) => {
  if (d && d.ver === VER) { S = d.S; phones = d.ph; S.trips.forEach((t) => delete t.ph); phones.forEach((p) => { delete p.f.d0; delete p.f.d1; delete p.f.d2; }); }
  layout();
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ ver: VER, S, ph: phones.map(({ k, role, s, a, f, h, sh, lg, tour }) => ({ k, role, s, a, f, h, sh, lg, tour, t: "", un: "" })) }));
hot && hot.ready ? hot.ready(start) : start(null);
}
