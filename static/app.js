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
const mil = (n) => (Math.abs(n) >= 1e6 ? `${fa(Math.round(n / 1e5) / 10)} میلیون` : `${fa(Math.round(n / 1000))} هزار`);
const src = (n) => (window.ASSETS && window.ASSETS[n]) || `assets/${n}.webp`;
const pic = (n, c = "fr") => `<img class="${c}" src="${src(n)}" alt="">`;
const ic = (n, c = "") => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const plate = (p) => `${p[0]} ${p[1]} ${p[2]} ایران ${p[3]}`;
const ROLES = { buyer: "خریدار", driver: "راننده", shop: "مغازه‌دار", vendor: "بارفروش", admin: "مدیر" };
const HOME = { buyer: "home", driver: "dhome", shop: "shome", vendor: "vhome", admin: "ahome" };

let S = seed();
let phones = [];
const freeName = () => { let n = 24; while (S.lists.some((l) => l.n === String(n))) n++; return String(n); };
const id = () => "n" + ++S.seq;

/* ---------- facts, always computed ---------- */
const L = (i) => S.lists.find((l) => l.id === i);
const buysOf = (l) => S.buys.filter((b) => b.l === l);
const got = (l, p) => sum(S.buys.filter((b) => b.l === l && b.p === p), (b) => b.k);
const ratio = (l) => (l.items.length ? sum(l.items, ([p, k]) => Math.min(1, got(l.id, p) / k)) / l.items.length : 0);
const kgOf = (ids) => sum(S.buys.filter((b) => ids.includes(b.l)), (b) => b.kg);
const amt = (b) => (b.price ? b.price * b.kg : 0);
const tripOf = (l) => S.trips.find((t) => t.lists.includes(l));
const debt = (v) => S.vendors[v].open + sum(S.buys.filter((b) => b.v === v), amt) - sum(S.pays.filter((x) => x.to === v), (x) => x.a);
const goods = (c) => sum(S.buys.filter((b) => L(b.l).c === c), amt);
const fee = (c) => Math.round(goods(c) * S.customers[c].fee / 100);
const owes = (c) => S.customers[c].open + goods(c) + fee(c) - sum(S.pays.filter((x) => x.to === c), (x) => x.a);
const priceOf = (p, v) => (S.vp[v] && S.vp[v][p]) || P[p].price;
const picks = (t) => [...new Set(S.buys.filter((b) => t.lists.includes(b.l)).map((b) => b.v))];
const stops = (t) => [...picks(t).map((v) => ({ v })), ...t.lists.map((l, i) => ({ l, code: t.code[i] }))];
const loaded = (t) => t.i >= picks(t).length;
const stage = (l) => { const t = tripOf(l.id); return t && t.st === "done" ? 3 : t && t.st === "go" && loaded(t) ? 2 : buysOf(l.id).length ? 1 : 0; };
const openLists = () => S.lists.filter((l) => stage(l) < 3);

/* ---------- fast typing / speech: «سی کارتن موز» ---------- */
const WORDS = { یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, هفت: 7, هشت: 8, نه: 9, ده: 10, دوازده: 12, پانزده: 15, بیست: 20, "بیست و پنج": 25, سی: 30, چهل: 40, پنجاه: 50, شصت: 60, هشتاد: 80, صد: 100 };
const parse = (text) => {
  let t = " " + en(text).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ") + " ";
  for (const w of Object.keys(WORDS).sort((a, b) => b.length - a.length)) t = t.replaceAll(` ${w} `, ` ${WORDS[w]} `);
  return Object.keys(P).flatMap((p) => {
    const m = t.match(new RegExp(`(\\d+)\\s*(?:کارتن|جعبه|کیسه|سبد|تا|عدد)?\\s*${P[p].n.replace(/\u200c/g, " ")}`));
    return m && +m[1] > 0 ? [[p, Math.min(999, +m[1])]] : [];
  });
};

/* ---------- pieces ---------- */
const btn = (a, t, c = "", x = "") => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
const back = (t, s = "", x = "") => `<div class="head"><button class="rb" data-a="back" aria-label="برگشت">${ic("chevron-right")}</button><h1>${t}${s && `<small>${s}</small>`}</h1>${x}</div>`;
const chip = (a, on, t) => `<button class="chip" data-a="${a}" aria-pressed="${!!on}">${t}</button>`;
const bar = (r, c = "") => `<div class="bar ${r >= 1 ? "d" : ""} ${c}"><i style="width:${r * 100}%"></i></div>`;
const step = (a, v, c = "", s = "") => `<div class="st ${c}"><button data-a="${a}:1" aria-label="بیشتر">${ic("plus")}</button><b>${v}${s}</b><button data-a="${a}:-1" aria-label="کمتر">${ic("minus")}</button></div>`;
const nav = (p, tabs) => `<nav class="nav">${tabs.map(([s, i, t]) => `<button data-a="tab:${s}" ${p.s === s ? 'aria-current="page"' : `aria-label="${t}"`}>${ic(i)}${p.s === s ? t : ""}</button>`).join("")}</nav>`;
const NAV = {
  buyer: [["home", "house", "خانه"], ["acc", "wallet", "حساب‌ها"], ["prices", "trending-up", "قیمت‌ها"], ["me", "user", "من"]],
  driver: [["dhome", "truck", "بار"], ["dpay", "wallet", "درآمد"], ["me", "user", "من"]],
  shop: [["shome", "shopping-basket", "سفارش"], ["sacc", "wallet", "حساب"], ["me", "user", "من"]],
  vendor: [["vhome", "store", "امروز"], ["vacc", "wallet", "طلب‌ها"], ["me", "user", "من"]],
  admin: [["ahome", "shield-check", "مدیریت"], ["me", "user", "من"]],
};
const scr = (h, c = "") => `<div class="scr ${c}">${h}</div>`;
const page = (p, h, c = "") => scr(h, "nv " + c) + nav(p, NAV[p.role]);
const tiles = (sel, a) => `<div class="tiles">${Object.keys(P).map((k) => `<div class="tile ${sel[k] ? "on" : ""}" style="--t:${P[k].t}">${sel[k] ? pic(k, "") + P[k].n + step(`${a}:${k}`, fa(sel[k])) : `<button data-a="${a}:${k}:1" aria-label="افزودن ${P[k].n}">${pic(k, "")}<span>${P[k].n}</span><small class="mute">${P[k].u}</small></button>`}</div>`).join("")}</div>`;
const vehs = (cur, a, kg = 0) => `<div class="veh">${Object.entries(VEH).map(([k, v]) => `<button class="${k}" data-a="${a}:${k}" aria-pressed="${cur === k}" ${kg > v.cap ? "disabled style='opacity:.35'" : ""}>${pic(k, "")}${v.n}<small>تا ${fa(v.cap)} کیلو</small></button>`).join("")}</div>`;
const call = (ph, c = "y") => `<a class="rb ${c}" href="tel:${ph}" aria-label="تماس ${fad(ph)}">${ic("phone")}</a>`;
const sw = (a, on, i, t, s = "") => `<button class="row" role="switch" aria-checked="${!!on}" data-a="${a}">${ic(i)}<span class="g"><b>${t}</b>${s && `<span class="sub">${s}</span>`}</span><span class="sw"><i></i></span></button>`;
const link = (a, i, t, s = "") => `<button class="row" data-a="${a}">${ic(i)}<b class="g">${t}</b><span class="mute">${s}</span>${ic("chevron-left", "s")}</button>`;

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

/* ---------- screens ---------- */
const V = {
  hi: () => scr(`<h1>بار میدان،<br>بدون کاغذ</h1><div class="pic">${["orange", "grape", "tomato", "banana", "apple"].map((x, i) => pic(x, `fl f${i}`)).join("")}${pic("vanfront", "vn")}</div><div class="two">
    <button data-a="as:buyer">${ic("clipboard-list")}خریدار میدان</button><button data-a="as:driver">${ic("truck")}رانندهٔ وانت</button>
    <button data-a="as:shop">${ic("shopping-basket")}مغازه‌دار</button><button data-a="as:vendor">${ic("store")}بارفروش</button></div>`, "wel"),

  login: (p) => scr(back("ورود") + `<div class="lg">${pic("crate", "")}</div>` + (p.f.sent
    ? `<label class="fld"><span>کد پیامک‌شده</span><input class="cd" data-f="otp" id="${p.k}-otp" inputmode="numeric" maxlength="4" autocomplete="one-time-code" value="${esc(p.f.otp ?? "۱۲۳۴")}"></label>${btn("enter", "ورود", "y")}<button class="btn w" data-a="otpback">تغییر شماره</button>`
    : `<label class="fld"><span>شمارهٔ موبایل</span><input data-f="mob" id="${p.k}-mob" inputmode="tel" dir="ltr" value="${esc(p.f.mob ?? "۰۹۱۲۵۵۵۰۱۹۰")}"></label>${btn("otp", "دریافت کد", "y")}`)
    + (p.role === "driver" ? btn("go:join", "ثبت‌نام رانندهٔ جدید", "w") : "")),

  /* buyer */
  home: (p) => {
    const ls = openLists(), r = ls.length ? sum(ls, ratio) / ls.length : 0, t = S.trips.find((x) => x.st !== "done");
    return page(p, `<div class="head"><span class="av">ا</span><h1>سلام امیر<small>${fa(ls.length)} لیست برای امشب</small></h1><button class="rb" data-a="sheet:bell" aria-label="خبرها">${ic("bell")}<u></u></button></div>
    <button class="hero" data-a="${t ? `go:track:${t.id}` : "go:send"}"><span class="tag">${t ? (t.st === "search" ? "در انتظار راننده" : loaded(t) ? "بار در راه است" : "در حال بارگیری") : "خرید امشب"}</span><span class="big">${t ? "لیست " + nm(L(t.lists[0]).n) : fa(Math.round(r * 100)) + "٪"}</span>${pic("van", "")}<span class="gl"><span class="g">${bar(t ? (t.st === "search" ? 0.06 : frac(t, t.i)) : r).replace(" d", "")}<span class="row"><span>${t ? "میدان" : `${fa(kgOf(ls.map((l) => l.id)))} کیلو`}</span><span>${t ? nm(S.customers[L(t.lists[0]).c].at) : `${fa(ls.length)} لیست`}</span></span></span><span class="rb">${ic("arrow-left")}</span></span></button>
    <div class="quick"><button data-a="new"><span>${ic("plus")}</span>لیست</button><button data-a="go:send"><span>${ic("truck")}</span>وانت</button><button data-a="go:report"><span>${ic("chart-column")}</span>گزارش</button><button data-a="sheet:invite"><span>${ic("gift")}</span>دعوت</button></div>
    <h2>لیست‌ها</h2>${ls.map((l) => { const c = S.customers[l.c], x = ratio(l), left = l.items.filter(([q, k]) => got(l.id, q) < k).length; return `<button class="card lc" data-a="go:list:${l.id}"><span class="nm">${nm(l.n)}</span><span><b>${nm(c.n)}</b><span class="pics">${l.items.slice(0, 5).map(([q]) => pic(q, "")).join("")}</span></span><span class="tag ${left ? "" : "good"}">${stage(l) === 2 ? "در راه" : left ? `${fa(left)} مانده` : "کامل"}</span>${bar(x)}</button>`; }).join("") || `<div class="card empty">${pic("crate", "")}<b>لیستی ندارید</b></div>`}`, "glow");
  },
  list: (p) => {
    const l = L(p.a), c = S.customers[l.c], t = tripOf(l.id), todo = l.items.filter(([q, k]) => got(l.id, q) < k), ok = l.items.filter(([q, k]) => got(l.id, q) >= k);
    const it = ([q, k], d) => `<div class="card row ${d ? "done" : ""}">${pic(q)}<span class="g"><b>${P[q].n}</b><span class="sub">${fa(got(l.id, q))} از ${fa(k)} ${P[q].u}</span></span>${d ? `<button class="tag good" data-a="sheet:item:${q}" style="min-height:44px">${ic("check", "s")}خرید شد</button>` : btn(`buy:${q}`, "خرید", "y m")}</div>`;
    return scr(back(`لیست ${nm(l.n)}`, `${nm(c.n)}، ${nm(c.at)}`, call(c.ph, "")) + bar(ratio(l)) + (t ? "" : `<form class="say" data-s="say"><input data-f="say" id="${p.k}-say" aria-label="افزودن قلم" placeholder="۵ کیسه پیاز" value="${esc(p.f.say || "")}"><button class="mc" type="button" data-a="mic" aria-label="گفتن">${ic("mic")}</button><button class="go" aria-label="افزودن">${ic("plus")}</button></form>`) + todo.map((x) => it(x)).join("") + ok.map((x) => it(x, 1)).join(""))
      + `<div class="foot">${t ? btn(`go:track:${t.id}`, `${ic("map-pin")}دیدن وانت`) : btn(`go:send:${l.id}`, `${ic("truck")}ارسال با وانت`, "", buysOf(l.id).length ? "" : "disabled")}</div>`;
  },
  new: (p) => {
    const f = p.f, n = Object.keys(f.sel).length;
    return scr(back("لیست جدید") + `<div class="chips">${Object.entries(S.customers).map(([k, c]) => chip(`cust:${k}`, f.c === k, nm(c.n))).join("")}${chip("cust:+", f.c === "+", `${ic("plus", "s")}مشتری جدید`)}</div>
    ${f.c === "+" ? `<div class="two"><label class="fld"><span>نام</span><input data-f="cn" id="${p.k}-cn" value="${esc(f.cn || "")}"></label><label class="fld"><span>محل تحویل</span><input data-f="ca" id="${p.k}-ca" value="${esc(f.ca || "")}"></label></div>` : ""}
    <form class="say" data-s="say"><input data-f="say" id="${p.k}-say" aria-label="افزودن سریع" placeholder="۳۰ کارتن موز، ۵ کیسه پیاز" value="${esc(f.say || "")}"><button class="mc" type="button" data-a="mic" aria-label="گفتن">${ic("mic")}</button><button class="go" aria-label="افزودن">${ic("plus")}</button></form>${tiles(f.sel, "sel")}`)
      + `<div class="foot">${btn("mklist", n ? `ساخت لیست با ${fa(n)} قلم` : "یک محصول انتخاب کنید", "y", n ? "" : "disabled")}</div>`;
  },
  send: (p) => {
    const f = p.f, can = S.lists.filter((l) => buysOf(l.id).length && !tripOf(l.id));
    if (!can.length) return scr(back("ارسال با وانت") + `<div class="card empty">${pic("van", "")}<b>باری برای ارسال نیست</b><p class="mute">اول یک خرید ثبت کنید.</p></div>`);
    const kg = kgOf(f.ls), v = f.v || "v1", pr = fare(f);
    return scr(back("ارسال با وانت") + `<div class="chips">${can.map((l) => chip(`sl:${l.id}`, f.ls.includes(l.id), `${f.ls.includes(l.id) ? ic("check", "s") : ""}لیست ${nm(l.n)}`)).join("")}</div>
    ${vehs(v, "veh", kg)}<div class="card rows"><div class="row">${ic("package-check")}<b class="g">وزن بار</b><span class="num">${fa(kg)} کیلو</span></div>${sw("share", f.share, "users", "بار مشترک", "ارزان‌تر، کمی دیرتر")}</div>
    <div class="card rows">${[["f", "رانندهٔ همیشگی"], ["", "نزدیک‌ترین راننده"]].map(([d, s]) => { const x = S.drivers[d]; return `<button class="row" data-a="drv:${d}" aria-pressed="${f.who === d}">${d ? `<span class="av">${x.n[0]}</span>` : `<span class="rb" style="background:var(--soft)">${ic("navigation")}</span>`}<span class="g"><b>${d ? x.n : s}</b><span class="sub">${d ? s : "هر کس زودتر برسد"}</span></span>${f.who === d ? `<span class="tag y">${ic("check", "s")}</span>` : ""}</button>`; }).join("")}</div>`)
      + `<div class="foot"><div class="row"><span class="g mute">کرایه، نقدی به راننده</span><span class="num" style="font-size:20px">${fa(pr)} تومان</span></div>${btn("order", "درخواست وانت", "y", f.ls.length ? "" : "disabled")}</div>`;
  },
  track: (p) => {
    const t = S.trips.find((x) => x.id === p.a), d = S.drivers[t.who || "k"], ss = stops(t), n = ss[t.i];
    const T = { search: "در حال یافتن راننده", go: n && (n.v ? `بارگیری از ${S.vendors[n.v].n}` : `در راه ${nm(S.customers[L(n.l).c].at)}`), done: "تحویل شد" }[t.st];
    return map(t, `<button class="rb" data-a="back" aria-label="برگشت">${ic("chevron-right")}</button>`) + `<div class="pan"><div class="head"><h1>${T}</h1>${t.st === "go" ? `<span class="tag y">${ic("clock", "s")}${fa(6 + (ss.length - t.i) * 7)} دقیقه</span>` : ""}</div>
    ${t.st === "search" ? "" : `<div class="row"><span class="av">${d.n[0]}</span><span class="g"><b>${d.n}</b><span class="sub">${VEH[d.v].n}، ${plate(d.pl)}</span></span><span class="tag">${ic("star", "s")}${fa(d.star)}</span>${call(d.ph)}</div>`}
    <ul class="stops">${ss.map((s, i) => `<li class="${s.v ? "" : "e"} ${i < t.i ? "done" : ""}"><span class="g" style="flex:1">${s.v ? S.vendors[s.v].n : nm(S.customers[L(s.l).c].n)}</span>${i < t.i ? ic("check", "s") : s.v ? `<span class="mute">${S.vendors[s.v].at}</span>` : `<span class="tag">کد ${fad(s.code)}</span>`}</li>`).join("")}</ul>
    ${t.st === "search" ? btn(`cancel:${t.id}`, "لغو درخواست", "w") : t.st === "done" ? btn("tab:home", "تمام", "y") : ""}</div>`;
  },
  acc: (p) => {
    const w = p.f.w || "v", ks = Object.keys(w === "v" ? S.vendors : S.customers), val = w === "v" ? debt : owes, tot = sum(ks, (k) => Math.max(0, val(k)));
    return page(p, `<div class="head"><h1>حساب‌ها</h1></div><div class="seg"><button data-a="w:v" aria-pressed="${w === "v"}">بارفروش‌ها</button><button data-a="w:c" aria-pressed="${w === "c"}">مشتری‌ها</button></div>
    <div class="card dk"><span>${w === "v" ? "بدهی شما" : "طلب شما"}</span><p class="big">${mil(tot)} <small>تومان</small></p></div>
    <div class="card rows">${ks.map((k) => { const x = (w === "v" ? S.vendors : S.customers)[k], v = val(k); return `<button class="row" data-a="go:person:${w}${k}"><span class="av" style="background:var(--soft);color:var(--ink)">${esc(x.n[0])}</span><span class="g"><b>${nm(x.n)}</b><span class="sub">${nm(x.at)}</span></span><span><span class="num ${v < 0 ? "ok" : ""}">${v ? mil(Math.abs(v)) : "تسویه"}</span>${v < 0 ? `<span class="sub">پیش‌پرداخت</span>` : ""}</span></button>`; }).join("")}</div>`);
  },
  person: (p) => {
    const v = p.a[0] === "v", k = p.a.slice(1), x = (v ? S.vendors : S.customers)[k], d = v ? debt(k) : owes(k), bs = S.buys.filter((b) => (v ? b.v === k : L(b.l).c === k)).slice().reverse(), ps = S.pays.filter((y) => y.to === k).slice().reverse();
    return scr(back(nm(x.n), nm(x.at), call(x.ph)) + `<div class="card dk"><span>${d < 0 ? "پیش‌پرداخت" : v ? "بدهی شما" : "طلب شما"}</span><p class="big">${fa(Math.abs(d))} <small>تومان</small></p></div>
    ${v ? "" : `<div class="two"><div class="card"><span class="mute">پول بار</span><p class="num">${mil(goods(k))}</p></div><div class="card"><span class="mute">سود شما، ${fa(x.fee)}٪</span><p class="num ok">${mil(fee(k))}</p></div></div>`}
    <h2>گردش حساب</h2><div class="card rows">${ps.map((y) => `<div class="row">${ic("wallet")}<b class="g">${v ? "پرداخت" : "دریافت"}</b><span class="num ok">${mil(y.a)}</span></div>`).join("")}${bs.map((b) => `<div class="row">${pic(b.p)}<span class="g"><b>${P[b.p].n}</b><span class="sub">${fa(b.k)} ${P[b.p].u}، لیست ${nm(L(b.l).n)}</span></span><span>${b.price ? `<span class="num">${mil(amt(b))}</span>` : v ? `<button class="tag y" style="min-height:44px" data-a="sheet:price:${b.id}">ثبت قیمت</button>` : `<span class="tag r">بدون قیمت</span>`}${v ? `<span class="sub ${b.ok ? "ok" : ""}">${b.no ? `<span class="bad">اعتراض دارد</span>` : b.ok ? "تأیید شد" : "منتظر تأیید"}</span>` : ""}</span></div>`).join("")}<div class="row">${ic("file-text")}<b class="g">ماندهٔ قبلی</b><span class="num">${x.open ? mil(Math.abs(x.open)) : "صفر"}</span></div></div>`)
      + `<div class="foot">${btn(`sheet:pay:${k}`, v ? "ثبت پرداخت" : "ثبت دریافت", "y")}</div>`;
  },
  prices: (p) => page(p, `<div class="head"><h1>قیمت امروز<small>تومان برای هر کیلو</small></h1></div><div class="card rows">${Object.entries(P).map(([k, x]) => { const v = Object.keys(S.vp).filter((q) => S.vp[q][k]).sort((a, b) => S.vp[a][k] - S.vp[b][k])[0]; return `<div class="row">${pic(k)}<span class="g"><b>${x.n}</b>${v ? `<span class="sub">${S.vendors[v].n}</span>` : ""}</span><span class="tag ${x.d > 0 ? "r" : x.d < 0 ? "good" : ""}">${x.d ? `${fa(Math.abs(x.d))}٪ ${x.d > 0 ? "گران" : "ارزان"}` : "ثابت"}</span><span class="num" style="min-width:62px;text-align:left">${fa(v ? S.vp[v][k] : x.price)}</span></div>`; }).join("")}</div>`),
  report: () => {
    const by = Object.keys(P).map((k) => [k, sum(S.buys.filter((b) => b.p === k), amt)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]), m = by.length ? by[0][1] : 1, un = S.buys.filter((b) => !b.price).length;
    return scr(back("گزارش امشب") + `<div class="two"><div class="card"><span class="mute">خرید</span><p class="big" style="font-size:24px">${mil(sum(by, (x) => x[1]))}</p></div><div class="card dk"><span>سود شما</span><p class="big" style="font-size:24px">${mil(sum(Object.keys(S.customers), fee))}</p></div></div>
    ${un ? `<span class="tag r" style="align-self:start">${ic("circle-alert", "s")}${fa(un)} خرید بدون قیمت در جمع نیست</span>` : ""}<h2>بیشترین خرید</h2><div class="card stack">${by.map(([k, a]) => `<div class="row">${pic(k)}<span class="g stack" style="gap:6px"><span class="row"><b class="g">${P[k].n}</b><span class="num">${mil(a)}</span></span>${bar(a / m).replace(" d", "")}</span></div>`).join("")}</div>`);
  },
  plans: () => scr(back("اشتراک", "۹ روز رایگان مانده") + PLANS.map((x, i) => `<div class="card stack ${i === 1 ? "dk" : ""}"><div class="row"><h2 class="g" style="margin:0;font-size:22px">${x.n}</h2><span class="num" style="font-size:20px">${fa(x.price)} هزار تومان</span></div><div class="row">${ic("check", "s")}<span>${x.a}</span></div><div class="row">${ic("check", "s")}<span>${x.b}</span></div>${btn(`say:درخواست ${x.n} ثبت شد`, "انتخاب", i === 1 ? "y" : "w")}</div>`).join("") + `<p class="mute" style="text-align:center">قیمت هر ماه</p>`),

  me: (p) => {
    const w = { buyer: ["امیر صالحی", "خریدار"], driver: [S.drivers.f.n, "راننده"], shop: [S.customers.h.n, S.customers.h.at], vendor: [S.vendors.a.n, S.vendors.a.at], admin: ["مدیر", "باربارکن"] }[p.role];
    return page(p, `<div class="head"><span class="av">${w[0][0]}</span><h1>${w[0]}<small>${w[1]}</small></h1></div>
    <div class="card rows">${p.role === "buyer" ? link("go:plans", "crown", "اشتراک", "۹ روز") + link("go:report", "chart-column", "گزارش") : ""}${p.role === "driver" ? `<div class="row">${ic("id-card")}<b class="g">پلاک</b><span class="num">${plate(S.drivers.f.pl)}</span></div><div class="row">${ic("star")}<b class="g">امتیاز</b><span class="num">${fa(S.drivers.f.star)}</span></div>` : ""}${link("sheet:invite", "gift", "دعوت دوستان")}${sw("night", isDark(), "moon", "حالت شب")}</div>
    ${p.role === "buyer" ? `<div class="card">${sw("offline", S.off, "wifi-off", "آزمایش بدون اینترنت", "خریدها در صف می‌مانند")}</div>` : ""}
    <h2>دیدن نقش‌های دیگر</h2><div class="chips" style="flex-wrap:wrap">${Object.entries(ROLES).map(([r, t]) => chip(`role:${r}`, p.role === r, t)).join("")}</div>
    <div class="card">${link("out", "log-out", "خروج")}</div>`);
  },

  /* driver */
  join: (p) => {
    const f = p.f, st = f.st || 0, pl = f.pl || "";
    const B = [
      () => `<h1 class="big">وانت شما؟</h1>${vehs(f.v, "jv")}`,
      () => `<h1 class="big">مشخصات شما</h1><label class="fld"><span>نام و نام خانوادگی</span><input data-f="jn" id="${p.k}-jn" autocomplete="name" value="${esc(f.jn || "")}"></label><label class="fld"><span>شمارهٔ پلاک، مثل ۶۷ب۴۳۲۱۱</span><input data-f="pl" id="${p.k}-pl" maxlength="8" value="${esc(pl)}"></label><div class="plate" aria-hidden="true"><i></i><b data-live="plate">${LIVE.plate(p)}</b><em data-live="iran">${LIVE.iran(p)}</em></div>`,
      () => `<h1 class="big">عکس مدارک</h1><div class="docs">${[["گواهینامه", "id-card"], ["کارت ماشین", "file-text"], ["عکس وانت", "truck"]].map(([t, i], n) => `<label class="${f["d" + n] ? "on" : ""}">${ic(f["d" + n] ? "check" : i)}${t}<input type="file" accept="image/*" data-doc="${n}" aria-label="${t}"></label>`).join("")}</div><p class="mute">در نسخهٔ نمایشی، عکس جایی فرستاده نمی‌شود و اختیاری است.</p>`,
    ];
    return scr(back("ثبت‌نام راننده") + `<ul class="steps"><li class="on">وانت</li><li class="${st > 0 ? "on" : ""}">مشخصات</li><li class="${st > 1 ? "on" : ""}">مدارک</li></ul>${B[st]()}`) + `<div class="foot">${btn("jnext", st === 2 ? "ارسال" : "ادامه", "y", st === 0 && !f.v ? "disabled" : "")}</div>`;
  },
  wait: () => scr(`<div class="empty" style="margin:auto">${pic("vanfront", "").replace("<img", '<img style="width:210px"')}<h1 class="big">در حال بررسی</h1><p class="mute">بعد از تأیید مدیر، بار می‌گیرید.</p></div>${btn("role:admin", "دیدن صفحهٔ مدیر", "w")}${btn("role:driver", "ورود با حساب نمونه", "y")}`),
  dhome: (p) => {
    const t = S.trips.find((x) => x.st === "go" && x.who === "f"), q = S.online && S.trips.find((x) => x.st === "search" && !x.no);
    if (t) {
      const s = stops(t)[t.i], v = s.v && S.vendors[s.v], c = s.l && S.customers[L(s.l).c];
      return map(t, `<button class="rb" data-a="tab:me" aria-label="من">${ic("user")}</button>`) + `<div class="pan"><div class="row"><span class="g"><span class="sub">${v ? `برداشت ${fa(t.i + 1)} از ${fa(picks(t).length)}` : `تحویل لیست ${nm(L(s.l).n)}`}</span><b style="font-size:22px;font-weight:800">${v ? v.n : nm(c.n)}</b><span class="sub">${v ? v.at : nm(c.at)}</span></span>${call((v || c).ph)}</div>
      ${v ? `<div class="stack">${S.buys.filter((b) => b.v === s.v && t.lists.includes(b.l)).map((b) => `<div class="row">${pic(b.p)}<b class="g">${P[b.p].n}</b><span class="num">${fa(b.k)} ${P[b.p].u}</span><span class="tag">لیست ${nm(L(b.l).n)}</span></div>`).join("")}</div>${btn(`picked:${t.id}`, `${ic("check")}برداشتم`, "y")}`
        : `<form class="stack" data-s="code"><label class="fld"><span>کد تحویل را از گیرنده بگیرید؛ نمونه: ${fad(s.code)}</span><input class="cd" data-f="code" id="${p.k}-code" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(p.f.code || "")}"></label>${p.f.err ? `<span class="tag r" role="alert">کد درست نیست</span>` : ""}<button class="btn y">تحویل شد</button></form>`}</div>`;
    }
    if (q) {
      const kg = kgOf(q.lists), k = picks(q);
      return map(q) + `<div class="pan nv"><div class="row"><span class="g"><span class="tag y">بار جدید</span></span><span class="big" style="font-size:25px">${fa(q.price)} <small>تومان</small></span></div>
      <ul class="stops"><li><span style="flex:1">میدان، ${fa(k.length)} بارفروش</span></li>${q.lists.map((l) => `<li class="e"><span style="flex:1">${nm(S.customers[L(l).c].at)}</span></li>`).join("")}</ul>
      <div class="row"><span class="tag">${fa(kg)} کیلو</span>${q.share ? `<span class="tag">بار مشترک</span>` : ""}<span class="tag">نقدی</span></div>
      <div class="two a">${btn(`accept:${q.id}`, "قبول", "y")}${btn(`decline:${q.id}`, "رد", "w")}</div></div>` + nav(p, NAV.driver);
    }
    return map(null) + `<div class="pan nv"><div class="head"><h1>${S.online ? "منتظر بار" : "خاموش هستید"}<small>${S.online ? "بار تازه همین‌جا می‌آید" : "برای گرفتن بار روشن کنید"}</small></h1></div>${sw("online", S.online, "zap", S.online ? "روشن" : "خاموش")}</div>` + nav(p, NAV.driver);
  },
  dpay: (p) => {
    const m = Math.max(...S.week), d = S.trips.filter((t) => t.st === "done" && t.who === "f");
    return page(p, `<div class="head"><h1>درآمد</h1></div><div class="card dk stack"><div><span>این هفته</span><p class="big">${fa(sum(S.week, (x) => x))} <small>میلیون تومان</small></p></div><ul class="week">${S.week.map((x, i) => `<li class="${i === 6 ? "on" : ""}">${fa(Math.round(x * 10) / 10)}<i style="height:${(x / m) * 70}%"></i>${"شیدسچپج"[i]}</li>`).join("")}</ul></div>
    <h2>سفرها</h2><div class="card rows">${d.map((t) => `<div class="row">${ic("package-check")}<span class="g"><b>${nm(S.customers[L(t.lists[0]).c].at)}</b><span class="sub">همین حالا</span></span><span class="num">${fa(t.price)}</span></div>`).join("")}${[["تجریش", "دیروز", 520000], ["پونک", "دیروز", 480000], ["ونک", "دو روز پیش", 460000]].map((x) => `<div class="row">${ic("package-check")}<span class="g"><b>${x[0]}</b><span class="sub">${x[1]}</span></span><span class="num">${fa(x[2])}</span></div>`).join("")}</div>`);
  },

  /* shopkeeper */
  shome: (p) => {
    const l = S.lists.filter((x) => x.c === "h").at(-1), g = l ? stage(l) : 0, t = l && tripOf(l.id), n = Object.keys(p.f.sel || {}).length;
    return scr(`<div class="head"><span class="av">ح</span><h1>${nm(S.customers.h.n)}</h1></div>
    ${l ? `<div class="card stack"><div class="row"><span class="g"><span class="sub">سفارش امشب</span><b style="font-size:21px;font-weight:800">${["ثبت شد", "در حال خرید", "در راه شما", "تحویل شد"][g]}</b></span><span class="pics">${l.items.slice(0, 4).map(([q]) => pic(q, "")).join("")}</span></div><ul class="steps">${["ثبت", "خرید", "راه", "تحویل"].map((x, i) => `<li class="${i <= g ? "on" : ""}">${x}</li>`).join("")}</ul>${t && t.st === "go" ? `<div class="row"><span class="g mute">کد تحویل را به راننده بدهید</span><b class="code">${fad(t.code[t.lists.indexOf(l.id)])}</b></div>${btn(`go:track:${t.id}`, `${ic("map-pin")}دیدن وانت`)}` : ""}</div>` : ""}
    <h2>سفارش جدید<button data-a="again">${ic("repeat", "s")}مثل دیروز</button></h2>${tiles(p.f.sel || {}, "sel")}`, "nv glow") + (n ? `<div class="foot">${btn("shoporder", `ثبت سفارش، ${fa(n)} قلم`, "y")}</div>` : nav(p, NAV.shop));
  },
  sacc: (p) => page(p, `<div class="head"><h1>حساب من</h1></div><div class="card dk"><span>بدهی به امیر صالحی</span><p class="big">${fa(owes("h"))} <small>تومان</small></p></div><h2>خریدها</h2><div class="card rows">${S.buys.filter((b) => L(b.l).c === "h").map((b) => `<div class="row">${pic(b.p)}<span class="g"><b>${P[b.p].n}</b><span class="sub">${fa(b.k)} ${P[b.p].u}</span></span><span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span></div>`).join("")}<div class="row">${ic("users")}<b class="g">حق خرید</b><span class="num">${mil(fee("h"))}</span></div><div class="row">${ic("file-text")}<b class="g">ماندهٔ قبلی</b><span class="num">${mil(S.customers.h.open)}</span></div>${S.pays.filter((x) => x.to === "h").map((x) => `<div class="row">${ic("wallet")}<b class="g">پرداخت</b><span class="num ok">${mil(x.a)}</span></div>`).join("")}</div>`),

  /* vendor */
  vhome: (p) => {
    const w = S.buys.filter((b) => b.v === "a" && !b.ok && !b.no);
    return page(p, `<div class="head"><span class="av">ح</span><h1>${S.vendors.a.n}<small>${S.vendors.a.at}</small></h1></div><div class="card dk"><span>طلب شما</span><p class="big">${mil(debt("a"))} <small>تومان</small></p></div>
    ${w.length ? `<h2>تأیید خرید</h2>${w.map((b) => `<div class="card stack"><div class="row">${pic(b.p)}<span class="g"><b>${fa(b.k)} ${P[b.p].u} ${P[b.p].n}</b><span class="sub">امیر صالحی، ${fa(b.kg)} کیلو</span></span><span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span></div><div class="two a">${btn(`vok:${b.id}`, "درست است", "m").replace('class="btn', 'style="width:100%" class="btn')}${btn(`vno:${b.id}`, "اشتباه", "w m").replace('class="btn', 'style="width:100%" class="btn')}</div></div>`).join("")}` : ""}
    <h2>قیمت امروز من</h2><div class="card rows">${Object.entries(S.vp.a).map(([k, v]) => `<div class="row">${pic(k)}<b class="g">${P[k].n}</b><span style="width:164px">${step(`vp:${k}`, fa(v))}</span></div>`).join("")}</div>`, "glow");
  },
  vacc: (p) => page(p, `<div class="head"><h1>طلب‌ها</h1></div><div class="card"><div class="row"><span class="av">ا</span><span class="g"><b>امیر صالحی</b><span class="sub">خریدار</span></span><span class="num">${mil(debt("a"))}</span></div></div><h2>خریدها</h2><div class="card rows">${S.buys.filter((b) => b.v === "a").slice().reverse().map((b) => `<div class="row">${pic(b.p)}<span class="g"><b>${P[b.p].n}</b><span class="sub ${b.no ? "bad" : b.ok ? "ok" : ""}">${b.no ? "اعتراض دارید" : b.ok ? "تأیید شد" : "منتظر تأیید"}</span></span><span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span></div>`).join("")}</div>`),

  /* admin */
  ahome: (p) => page(p, `<div class="head"><h1>مدیریت</h1></div><div class="two"><div class="card"><span class="mute">لیست باز</span><p class="big">${fa(openLists().length)}</p></div><div class="card"><span class="mute">وانت فعال</span><p class="big">${fa(S.trips.filter((t) => t.st === "go").length)}</p></div></div>
    <h2>راننده‌های جدید</h2>${S.pend.map((d, i) => `<div class="card stack"><div class="row"><span class="av">${esc(d.n[0] || "؟")}</span><span class="g"><b>${nm(d.n)}</b><span class="sub">${VEH[d.v].n}، ${esc(plate(d.pl))}</span></span></div><div class="two a">${btn(`dok:${i}`, "تأیید", "m").replace('class="btn', 'style="width:100%" class="btn')}${btn(`dno:${i}`, "رد", "w m").replace('class="btn', 'style="width:100%" class="btn')}</div></div>`).join("") || `<div class="card mute">همه بررسی شدند.</div>`}
    <h2>اشتراک‌ها</h2><div class="card rows">${S.subs.map((x, i) => `<div class="row"><span class="g"><b>${x.n}</b><span class="sub">${x.p}، <span class="${x.d < 5 ? "bad" : ""}">${fa(x.d)} روز مانده</span></span></span>${btn(`renew:${i}`, "تمدید", "w m")}</div>`).join("")}</div>`),
};
const fare = (f) => Math.round(((VEH[f.v || "v1"].base + kgOf(f.ls) * 160 + Math.max(0, f.ls.length - 1) * 180000) * (f.share ? 0.65 : 1)) / 10000) * 10000;

/* values that change while typing, without redrawing the field */
const LIVE = {
  tot: (p) => { const f = p.f; return f.later ? "قیمت بعداً" : f.price && f.kg ? `${fa(f.price * f.kg)} تومان` : "۰ تومان"; },
  plate: (p) => { const m = plateOf(p.f.pl); return m ? `\u202D${m[0]} ${m[1]} ${m[2]}\u202C` : esc(p.f.pl || "—"); },
  iran: (p) => { const m = plateOf(p.f.pl); return m ? m[3] : "ایران"; },
};
const plateOf = (s) => { const m = /^(\d{2})([آ-ی])(\d{3})(\d{2})$/.exec(en(s || "").replace(/\s/g, "")); return m && [fad(m[1]), m[2], fad(m[3]), fad(m[4])]; };

/* ---------- sheets ---------- */
const X = {
  buy: (p, q) => {
    const f = p.f, l = L(p.a), i = l.items.find((x) => x[0] === q);
    return `<div class="row">${pic(q)}<span class="g"><b style="font-size:21px;font-weight:800">${P[q].n}</b><span class="sub">لیست ${nm(l.n)}، ${fa(Math.max(0, i[1] - got(l.id, q)))} ${P[q].u} مانده</span></span><button class="rb" data-a="close" aria-label="بستن">${ic("x")}</button></div>
    ${step("bk", fa(f.k), "l", `<small>${P[q].u}</small>`)}<div class="chips">${Object.entries(S.vendors).map(([k, v]) => chip(`bv:${k}`, f.v === k, v.n)).join("")}</div>
    <div class="two"><label class="fld"><span>وزن، کیلو</span><input data-n="kg" id="${p.k}-kg" inputmode="numeric" value="${f.kg ? fa(f.kg) : ""}"></label>${f.later ? `<div></div>` : `<label class="fld"><span>قیمت هر کیلو، تومان</span><input data-n="price" id="${p.k}-price" inputmode="numeric" value="${f.price ? fa(f.price) : ""}"></label>`}</div>
    ${sw("later", f.later, "clock", "امانی، قیمت بعداً")}${btn("dobuy", `ثبت خرید<span style="opacity:.75" data-live="tot">${LIVE.tot(p)}</span>`, "y")}`;
  },
  item: (p, q) => `<div class="head"><h1>${P[q].n}</h1><button class="rb" data-a="close" aria-label="بستن">${ic("x")}</button></div><div class="rows">${S.buys.filter((b) => b.l === p.a && b.p === q).map((b) => `<div class="row"><span class="g"><b>${S.vendors[b.v].n}</b><span class="sub">${fa(b.k)} ${P[q].u}، ${fa(b.kg)} کیلو</span></span><span class="num">${b.price ? mil(amt(b)) : "بدون قیمت"}</span>${tripOf(p.a) ? "" : `<button class="btn w m" data-a="unbuy:${b.id}">حذف</button>`}</div>`).join("") || "خریدی نیست."}</div>`,
  pay: (p, k) => `<div class="head"><h1>${S.vendors[k] ? "پرداخت به" : "دریافت از"} ${nm((S.vendors[k] || S.customers[k]).n)}</h1><button class="rb" data-a="close" aria-label="بستن">${ic("x")}</button></div><label class="fld"><span>مبلغ، تومان</span><input data-n="pay" id="${p.k}-pay" inputmode="numeric" value="${p.f.pay ? fa(p.f.pay) : ""}"></label><div class="chips">${[1e6, 5e6, 1e7].map((x) => chip(`pset:${x}`, 0, mil(x))).join("")}${chip(`pset:${Math.max(0, S.vendors[k] ? debt(k) : owes(k))}`, 0, "همه")}</div>${btn(`dopay:${k}`, "ثبت", "y")}`,
  price: (p, b) => { const x = S.buys.find((y) => y.id === b); return `<div class="head"><h1>قیمت ${P[x.p].n}<small>${fa(x.kg)} کیلو</small></h1><button class="rb" data-a="close" aria-label="بستن">${ic("x")}</button></div><label class="fld"><span>قیمت هر کیلو، تومان</span><input data-n="late" id="${p.k}-late" inputmode="numeric" value="${fa(p.f.late || (p.f.late = priceOf(x.p, x.v)))}"></label>${btn(`doprice:${b}`, "ثبت قیمت", "y")}`; },
  invite: () => `<div class="head"><h1>دعوت دوستان<small>هر دو نفر یک ماه رایگان</small></h1><button class="rb" data-a="close" aria-label="بستن">${ic("x")}</button></div><div class="card row" style="background:var(--soft)"><b class="g" dir="ltr">barbarkon.ir/amir</b><button class="btn m" data-a="copy">${ic("copy", "s")}کپی</button></div>`,
  bell: () => `<div class="head"><h1>خبرها</h1><button class="rb" data-a="close" aria-label="بستن">${ic("x")}</button></div><div class="rows">${[...S.buys.filter((b) => b.no).map((b) => ["circle-alert", `${S.vendors[b.v].n} به خرید ${P[b.p].n} اعتراض دارد`]), ...S.buys.filter((b) => !b.price).map((b) => ["clock", `${P[b.p].n} هنوز قیمت ندارد`]), ["trending-up", "گوجه‌فرنگی امروز ۸٪ گران شد"]].map(([i, t]) => `<div class="row">${ic(i)}<b class="g">${t}</b></div>`).join("")}</div>`,
};

/* ---------- actions ---------- */
const toast = (p, t) => { p.t = t; clearTimeout(p.tm); p.tm = setTimeout(() => { p.t = ""; draw(); }, 2200); };
const tell = (role, t) => phones.filter((q) => q.role === role).forEach((q) => toast(q, t));
const go = (p, s, a = "", f = {}) => { p.h.push([p.s, p.a, p.f]); Object.assign(p, { s, a, f, sh: null, in: 1 }); };
const root = (p, s) => Object.assign(p, { s, a: "", f: {}, h: [], sh: null, in: 1 });
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme:dark)").matches; };
const next = (t) => {
  t.i++; t.at = Date.now();
  if (t.i >= stops(t).length) { t.st = "done"; t.i = stops(t).length; if (t.who === "f") S.week[6] = Math.round((S.week[6] + t.price / 1e6) * 100) / 100; tell("buyer", "بار تحویل شد"); tell("shop", "سفارش تحویل شد"); }
  else if (loaded(t) && t.i === picks(t).length) tell("buyer", "بار از میدان راه افتاد");
};
const A = {
  back: (p) => { const b = p.h.pop(); b ? Object.assign(p, { s: b[0], a: b[1], f: b[2], sh: null, in: 1 }) : root(p, HOME[p.role]); },
  go: (p, s, a) => {
    if (s === "send") { const l = S.lists.filter((x) => buysOf(x.id).length && !tripOf(x.id)); const ls = a ? [a] : l.slice(0, 1).map((x) => x.id); const kg = kgOf(ls); return go(p, s, "", { ls, v: Object.keys(VEH).find((k) => VEH[k].cap >= kg) || "v3", who: "f" }); }
    go(p, s, a);
  },
  tab: (p, s) => root(p, s),
  as: (p, r) => { p.role = r; go(p, "login"); },
  otp: (p) => { if (!/^09\d{9}$/.test(en(p.f.mob ?? "09125550190"))) return toast(p, "شماره درست نیست"); p.f.sent = 1; p.in = 1; },
  otpback: (p) => { p.f.sent = 0; },
  enter: (p) => root(p, HOME[p.role]),
  role: (p, r) => { p.role = r; root(p, HOME[r]); },
  out: (p) => root(p, "hi"),
  night: () => { document.documentElement.dataset.theme = isDark() ? "light" : "dark"; },
  offline: (p) => { S.off = !S.off; if (!S.off) { const n = S.buys.filter((b) => b.q).length; S.buys.forEach((b) => delete b.q); if (n) toast(p, `${fa(n)} خرید ارسال شد`); } },
  sheet: (p, s, a) => { p.sh = [s, a]; p.shin = 1; p.f.pay = 0; p.f.late = 0; },
  close: (p) => { p.sh = null; },
  say: (p, t) => toast(p, t),
  copy: async (p) => { try { await navigator.clipboard.writeText("barbarkon.ir/amir"); toast(p, "کپی شد"); } catch { toast(p, "کپی نشد؛ دستی انتخاب کنید"); } },
  new: (p) => go(p, "new", "", { c: "h", sel: {} }),
  cust: (p, c) => { p.f.c = c; },
  sel: (p, k, d) => { const s = (p.f.sel ??= {}), n = (s[k] || 0) + +d; n > 0 ? (s[k] = Math.min(999, n)) : delete s[k]; },
  mklist: (p) => {
    const f = p.f; let c = f.c;
    if (c === "+") { if (!(f.cn || "").trim()) return toast(p, "نام مشتری را بنویسید"); c = id(); S.customers[c] = { n: f.cn.trim().slice(0, 40), at: (f.ca || "").trim().slice(0, 40) || "بدون آدرس", ph: "09125550100", fee: 3, open: 0 }; }
    const l = { id: id(), n: freeName(), c, items: Object.entries(f.sel) }; S.lists.push(l); root(p, "home"); go(p, "list", l.id); toast(p, "لیست ساخته شد");
  },
  buy: (p, q) => { const l = L(p.a), left = Math.max(1, l.items.find((x) => x[0] === q)[1] - got(l.id, q)), v = Object.keys(S.vp).filter((k) => S.vp[k][q]).sort((a, b) => S.vp[a][q] - S.vp[b][q])[0] || "a"; Object.assign(p.f, { k: left, kg: left * P[q].kg, v, price: priceOf(q, v), later: false }); p.sh = ["buy", q]; p.shin = 1; },
  bk: (p, d) => { const q = p.sh[1]; p.f.k = Math.max(1, Math.min(999, p.f.k + +d)); p.f.kg = p.f.k * P[q].kg; },
  bv: (p, v) => { p.f.v = v; p.f.price = priceOf(p.sh[1], v); },
  later: (p) => { p.f.later = !p.f.later; },
  dobuy: (p) => { const f = p.f, q = p.sh[1]; if (!f.kg) return toast(p, "وزن را بنویسید"); if (!f.later && !f.price) return toast(p, "قیمت را بنویسید"); S.buys.push({ id: id(), l: p.a, p: q, v: f.v, k: f.k, kg: f.kg, price: f.later ? null : f.price, ok: false, ...(S.off ? { q: 1 } : {}) }); p.sh = null; toast(p, S.off ? "در صف ماند" : "خرید ثبت شد"); if (f.v === "a") tell("vendor", "خرید تازه برای تأیید"); },
  unbuy: (p, b) => { S.buys = S.buys.filter((x) => x.id !== b); p.sh = null; toast(p, "خرید حذف شد"); },
  mic: (p) => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return toast(p, "این مرورگر میکروفون ندارد");
    try { const r = new R(); r.lang = "fa-IR"; r.onresult = (e) => { p.f.say = e.results[0][0].transcript; F.say(p); draw(); }; r.onerror = () => { toast(p, "میکروفون در دسترس نیست"); draw(); }; r.start(); toast(p, "بگویید: سی کارتن موز"); } catch { toast(p, "میکروفون در دسترس نیست"); }
  },
  sl: (p, l) => { const f = p.f; f.ls = f.ls.includes(l) ? f.ls.filter((x) => x !== l) : [...f.ls, l]; const kg = kgOf(f.ls); if (VEH[f.v].cap < kg) f.v = Object.keys(VEH).find((k) => VEH[k].cap >= kg) || "v3"; },
  veh: (p, v) => { p.f.v = v; }, share: (p) => { p.f.share = !p.f.share; }, drv: (p, d) => { p.f.who = d; },
  order: (p) => { const f = p.f, t = { id: id(), lists: f.ls, v: f.v, share: !!f.share, price: fare(f), who: f.who, st: "search", i: 0, code: f.ls.map(() => String(1000 + Math.floor(Math.random() * 9000))), at: Date.now() }; S.trips.push(t); root(p, "home"); go(p, "track", t.id); },
  cancel: (p, t) => { S.trips = S.trips.filter((x) => x.id !== t); phones.forEach((q) => { if (q.s === "track" && q.a === t) root(q, HOME[q.role]); q.h = q.h.filter((h) => h[1] !== t); }); toast(p, "درخواست لغو شد"); },
  w: (p, w) => { p.f.w = w; },
  pset: (p, x) => { p.f.pay = +x; },
  dopay: (p, k) => { if (!p.f.pay) return toast(p, "مبلغ را بنویسید"); S.pays.push({ to: k, a: p.f.pay }); p.sh = null; toast(p, "ثبت شد"); if (k === "a") tell("vendor", "پرداخت تازه ثبت شد"); },
  doprice: (p, b) => { if (!p.f.late) return toast(p, "قیمت را بنویسید"); const x = S.buys.find((y) => y.id === b); x.price = p.f.late; x.ok = false; p.sh = null; toast(p, "قیمت ثبت شد"); },
  online: () => { S.online = !S.online; },
  accept: (p, t) => { const x = S.trips.find((y) => y.id === t); Object.assign(x, { st: "go", who: "f", i: 0, at: Date.now() }); p.f = {}; p.in = 1; tell("buyer", "راننده قبول کرد"); },
  decline: (p, t) => { const x = S.trips.find((y) => y.id === t); x.no = 1; x.who = "k"; x.at = Date.now(); toast(p, "رد شد"); },
  picked: (p, t) => { next(S.trips.find((y) => y.id === t)); p.in = 1; },
  jv: (p, v) => { p.f.v = v; },
  jnext: (p) => { const f = p.f; if (f.st === 1) { if (!(f.jn || "").trim()) return toast(p, "نام را بنویسید"); if (!plateOf(f.pl)) return toast(p, "پلاک کامل نیست"); } if (f.st === 2) { S.pend.unshift({ n: f.jn.trim().slice(0, 40), v: f.v, pl: plateOf(f.pl) }); tell("admin", "رانندهٔ جدید"); return root(p, "wait"); } f.st = (f.st || 0) + 1; p.in = 1; },
  again: (p) => { p.f.sel = { banana: 12, tomato: 8, cucumber: 10, orange: 6 }; },
  shoporder: (p) => { const l = { id: id(), n: freeName(), c: "h", items: Object.entries(p.f.sel) }; S.lists.push(l); p.f = {}; p.in = 1; toast(p, "سفارش ثبت شد"); tell("buyer", "سفارش تازه از حسن"); },
  vok: (p, b) => { S.buys.find((x) => x.id === b).ok = true; toast(p, "تأیید شد"); },
  vno: (p, b) => { S.buys.find((x) => x.id === b).no = 1; toast(p, "به خریدار خبر دادیم"); tell("buyer", "یک خرید اعتراض دارد"); },
  vp: (p, k, d) => { S.vp.a[k] = Math.max(1000, S.vp.a[k] + d * 1000); },
  dok: (p, i) => { S.pend.splice(i, 1); toast(p, "راننده تأیید شد"); phones.forEach((q) => q.s === "wait" && (root(q, "dhome"), toast(q, "تأیید شدید"))); },
  dno: (p, i) => { S.pend.splice(i, 1); toast(p, "رد شد"); },
  renew: (p, i) => { S.subs[i].d += 30; toast(p, "۳۰ روز تمدید شد"); },
};
const F = {
  say: (p) => {
    const r = parse(p.f.say || ""); if (!r.length) return toast(p, "مثل: ۳۰ کارتن موز");
    if (p.s === "new") r.forEach(([k, n]) => (p.f.sel[k] = n));
    else { const l = L(p.a); r.forEach(([k, n]) => { const i = l.items.find((x) => x[0] === k); i ? (i[1] = n) : l.items.push([k, n]); }); }
    p.f.say = ""; toast(p, r.map(([k, n]) => `${fa(n)} ${P[k].n}`).join("، "));
  },
  code: (p) => { const t = S.trips.find((x) => x.st === "go" && x.who === "f"); if (en(p.f.code || "") !== stops(t)[t.i].code) { p.f.err = 1; return; } p.f = {}; next(t); p.in = 1; if (t.st === "done") toast(p, `${mil(t.price)} تومان به درآمد اضافه شد`); },
};

/* ---------- drawing ---------- */
const html = (p) => {
  const q = S.buys.filter((b) => b.q).length;
  return (S.off && p.role === "buyer" ? `<div class="strip">${ic("wifi-off", "s")}بدون اینترنت${q ? `، ${fa(q)} خرید در صف` : ""}</div>` : "") + V[p.s](p)
    + (p.sh ? `<button class="veil" data-a="close" aria-label="بستن" tabindex="-1"></button><div class="sheet" role="dialog" aria-modal="true">${X[p.sh[0]](p, p.sh[1])}</div>` : "")
    + (p.t ? `<div class="toast" role="status">${ic("check", "s")}${esc(p.t)}</div>` : "");
};
const pos = {};
const place = (m) => {
  const t = S.trips.find((x) => x.id === m.dataset.trip), car = m.querySelector(".car"), r = m.querySelector(".rt.d");
  if (!t || !r) { car.setAttribute("transform", "translate(212 118)"); return; }
  const len = r.getTotalLength(), w = m.clientWidth, h = m.clientHeight - 34; if (!len || !w) return;
  const vw = Math.max(285, (300 * w) / h); m.firstElementChild.setAttribute("viewBox", `${206 - vw / 2} ${150 - (vw * h) / w / 2} ${vw} ${(vw * (h + 34)) / w}`);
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
const draw = () => {
  for (const p of phones) {
    if (!p.el) continue;
    const h = html(p); if (h === p.last) continue;
    const sc = [...p.el.querySelectorAll(".scr,.pan,.sheet,.chips")].map((e) => [e.scrollTop, e.scrollLeft]), act = p.el.contains(document.activeElement) ? document.activeElement : null, fid = act && act.id, fa_ = act && act.dataset.a, sel = act && act.tagName === "INPUT" && act.type !== "file" ? act.selectionStart : null;
    p.el.innerHTML = p.last = h;
    if (!p.in) p.el.querySelectorAll(".scr,.pan,.sheet,.chips").forEach((e, i) => sc[i] && ([e.scrollTop, e.scrollLeft] = sc[i]));
    if (p.in) p.el.querySelectorAll(".scr,.pan,.foot").forEach((e) => e.classList.add("in"));
    if (p.shin) { const s = p.el.querySelector(".sheet"); if (s) { s.classList.add("in"); (s.querySelector("[data-a=close]") || s).focus({ preventScroll: true, focusVisible: false }); } }
    else if (act) { const e = fid ? document.getElementById(fid) : fa_ && p.el.querySelector(`[data-a="${CSS.escape(fa_)}"]`); if (e) { e.focus({ preventScroll: true }); if (sel !== null && e.setSelectionRange) e.setSelectionRange(sel, sel); } }
    p.in = p.shin = 0;
    if (p.sel) p.sel.value = p.role;
  }
  document.querySelectorAll(".map").forEach(place);
  if (!raf) raf = requestAnimationFrame(drive);
};

/* ---------- stage: one phone on a phone, up to three on a wide screen ---------- */
const stageEl = document.getElementById("stage");
const mk = (k, role, s) => ({ k, role, s: s || HOME[role], a: "", f: {}, h: [], sh: null, t: "" });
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
    p.el = u.lastElementChild; p.sel = u.querySelector("select"); p.sel.value = p.role; p.last = ""; p.in = 1; return u;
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
  const p = phoneOf(e), t = e.target; if (!p) return;
  if (t.dataset.f) p.f[t.dataset.f] = t.value;
  if (t.dataset.n) { const v = int(t.value); p.f[t.dataset.n] = v; t.value = v ? fa(v) : ""; }
  p.el.querySelectorAll("[data-live]").forEach((o) => { o.textContent = LIVE[o.dataset.live](p); });
});
stageEl.addEventListener("change", (e) => {
  const p = phoneOf(e), t = e.target; if (!p) return;
  if (t === p.sel) A.role(p, t.value);
  else if (t.dataset.doc) p.f["d" + t.dataset.doc] = t.files.length ? 1 : 0;
  else return;
  draw();
});
addEventListener("keydown", (e) => { if (e.key === "Escape") { const p = phones.find((q) => q.sh); if (p) { p.sh = null; draw(); } } });
addEventListener("resize", layout);
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", draw);

/* when no driver phone is on screen (or the driver declined), the trip moves by itself */
setInterval(() => {
  const manned = phones.some((p) => p.el && p.role === "driver"); let ch = false;
  for (const t of S.trips) {
    if (t.st === "done" || (manned && !t.no)) { continue; }
    t.at ??= Date.now(); if (Date.now() - t.at < 5000) continue;
    if (t.st === "search") { t.st = "go"; t.who ||= "k"; t.at = Date.now(); tell("buyer", "راننده قبول کرد"); } else next(t);
    ch = true;
  }
  if (ch) draw();
}, 1000);

/* ---------- start (and keep the place across a republish) ---------- */
const start = (d) => {
  if (d && d.S) { S = d.S; phones = d.ph; if (d.th) document.documentElement.dataset.theme = d.th; }
  layout();
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ S, ph: phones.map(({ k, role, s, a, f, h, sh }) => ({ k, role, s, a, f, h, sh, t: "" })) }));
hot && hot.ready ? hot.ready(start) : start(null);
}
