// Rebuild the standalone generator: node build-generator.js
const fs = require("node:fs");
const path = require("node:path");

const base = __dirname;
const read = name => fs.readFileSync(path.join(base, name), "utf8");
const b64 = name => fs.readFileSync(path.join(base, name)).toString("base64");
const target = path.join(base, "ONETAP-generator.html");

const body = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>ONETAP — Генератор</title>
<style>
*{box-sizing:border-box} :root{color-scheme:dark;--muted:#a3a6b1;--line:#30333c;--accent:#b9a5ff}
body{margin:0;background:#0e1016;color:#f5f4fb;font:16px system-ui,sans-serif}
.layout{max-width:1120px;margin:auto;padding:32px 24px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:start}
.layout>section{background:#191b24;border:1px solid var(--line);border-radius:22px;padding:24px}
h1{margin:0 0 8px;font-size:28px} h2{margin:0;font-size:18px}
p,small{color:var(--muted);line-height:1.5} .lead{margin:0 0 20px}
label{display:block;margin:14px 0 6px;font-size:14px}
input,button{width:100%;padding:13px 14px;border-radius:12px;border:1px solid #3a3f4a;background:#0f1118;color:#fff;font:inherit}
input:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:var(--accent)}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
button{margin-top:18px;background:#f2f1f7;color:#111;border:0;font-weight:700;cursor:pointer}
button:hover{background:#fff} .secondary{background:#232733;color:#fff;border:1px solid #444}
.secondary:hover{background:#2b3040} #status{min-height:1.2em;margin:14px 0 0;color:#d7d3ff}
.preview-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}
.badge{padding:6px 10px;border-radius:999px;background:#232733;color:var(--muted);font-size:12px}
iframe{width:100%;height:760px;border:1px solid var(--line);border-radius:18px;background:#080808}
@media (max-width:960px){.layout{grid-template-columns:1fr}.row{grid-template-columns:1fr}iframe{height:700px}}
</style></head><body><main class="layout">
<section><p style="margin:0 0 10px;letter-spacing:.18em;font-size:12px;color:#9a97a5">ONETAP</p>
<h1>Сделайте страницу контакта</h1>
<p class="lead">Заполните данные и скачайте готовый файл <code>index.html</code>. В нём уже внутри фото, шрифт и контакт — его можно сразу залить в GitHub/Vercel.</p>
<form id="form">
<label for="name">Имя и фамилия</label><input id="name" required placeholder="Нурислам Шакиров">
<label for="ig">Ссылка Instagram</label><input id="ig" required type="url" placeholder="https://instagram.com/username">
<div class="row"><div><label for="wa">WhatsApp</label><input id="wa" required type="tel" placeholder="+996..."></div>
<div><label for="phone">Телефон</label><input id="phone" required type="tel" placeholder="+996..."></div></div>
<label for="tg">Ссылка Telegram (необязательно)</label><input id="tg" type="url" placeholder="https://t.me/username">
<label for="photo">Фотография, если нужно</label><input id="photo" type="file" accept="image/*">
<button type="submit">Скачать index.html</button>
<button type="reset" class="secondary">Сбросить поля</button><p id="status" role="status"></p>
</form><small>Это генератор. При скачивании он создаёт один готовый HTML-файл локально в браузере.</small>
</section><section><div class="preview-head"><h2>Предпросмотр</h2><span class="badge">ONETAP</span></div>
<iframe id="preview" title="Предпросмотр ONETAP" loading="lazy"></iframe></section></main>
`;

const literal = value => JSON.stringify(value).replace(/</g, "\\u003c");
const constants = [
  "const TEMPLATE = " + literal(read("template/index.html").replace(/\r\n/g, "\n")) + ";",
  'const DEFAULT_PHOTO = "data:image/jpeg;base64,' + b64("template/portrait.jpg") + '";',
  'const FONT = "' + b64("template/montserrat-cyrillic.woff2") + '";',
  "const FONT_LICENSE = " + literal(read("template/Montserrat-OFL.txt").replace(/\r\n/g, "\n")) + ";"
].join("\n");

const js = read("generator-runtime.js").replace(/\r\n/g, "\n");
const html = body + "<script>\n" + constants + "\n" + js + "\n</script></body></html>\n";
fs.writeFileSync(target, html, "utf8");
console.log("Generator rebuilt:", target, "bytes:", Buffer.byteLength(html));
