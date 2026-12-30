// node build.mjs → barbarkon.html: همه‌چیز در یک فایل، برای باز کردن مستقیم روی گوشی و تبلت
import { readFileSync as r, readdirSync, existsSync, writeFileSync } from "node:fs";
const d = new URL("./", import.meta.url), t = (f) => r(new URL(f, d), "utf8"), b = (f) => r(new URL("assets/" + f, d)).toString("base64");
const A = Object.fromEntries(readdirSync(new URL("assets/", d)).filter((f) => f.endsWith(".webp")).map((f) => [f.slice(0, -5), "data:image/webp;base64," + b(f)]));
const put = (s, a, v) => { if (!s.includes(a)) throw Error("missing " + a); return s.replaceAll(a, () => v); };
let h = t("index.html");
let css = put(t("style.css"), "assets/Vazirmatn-wght.woff2", "data:font/woff2;base64," + b("Vazirmatn-wght.woff2"));
css = existsSync(new URL("assets/danavf.woff", d)) ? put(css, "assets/danavf.woff", "data:font/woff;base64," + b("danavf.woff")) : css.replace(/@font-face\{font-family:Dana;.*\n/, "");
h = put(h, '<link rel="stylesheet" href="style.css">', `<style>${css}</style>`);
h = put(h, "assets/crate.webp", A.crate);
h = put(h, '<script src="icons.js"></script>', `<script>window.ASSETS=${JSON.stringify(A)};\n${t("icons.js")}</script>`);
for (const f of ["qr.js", "data.js", "app.js"]) h = put(h, `<script src="${f}"></script>`, `<script>${t(f)}</script>`);
writeFileSync(new URL("barbarkon.html", d), h);
