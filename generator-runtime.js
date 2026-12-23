const el = id => document.getElementById(id);
let portraitDataUrl = DEFAULT_PHOTO;
let photoLoading = false;
const digits = value => value.replace(/\D/g, "");
const escapeCard = value => String(value).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");

function serviceUrl(value, hosts, label, strict) {
  if (!value) {
    if (strict) throw Error("РЈРєР°Р¶РёС‚Рµ " + label + ".");
    return "";
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !hosts.includes(url.hostname) || url.pathname === "/") throw Error();
    return url.href;
  } catch {
    if (strict) throw Error("РЈРєР°Р¶РёС‚Рµ РєРѕСЂСЂРµРєС‚РЅСѓСЋ HTTPS-СЃСЃС‹Р»РєСѓ РЅР° " + label + ".");
    return "";
  }
}

function readProfile(strict) {
  const name = el("name").value.trim();
  const phone = digits(el("phone").value);
  const wa = digits(el("wa").value);
  if (strict && (!name || phone.length < 8 || wa.length < 8)) {
    throw Error("Р—Р°РїРѕР»РЅРёС‚Рµ РёРјСЏ, РЅРѕРјРµСЂ С‚РµР»РµС„РѕРЅР° Рё WhatsApp.");
  }
  const telegram = el("tg").value.trim();
  const profile = {
    name: name || "РРјСЏ Р¤Р°РјРёР»РёСЏ",
    photo: "portrait.jpg",
    phone: phone ? "+" + phone : "",
    links: {
      instagram: serviceUrl(el("ig").value.trim(), ["instagram.com", "www.instagram.com"], "Instagram", strict),
      whatsapp: wa ? "https://wa.me/" + wa : "",
      telegram: telegram ? serviceUrl(telegram, ["t.me", "www.t.me", "telegram.me", "www.telegram.me"], "Telegram", strict) : ""
    }
  };
  if (!profile.links.telegram) delete profile.links.telegram;
  return profile;
}

function makeCard(profile) {
  const lines = ["BEGIN:VCARD", "VERSION:3.0", "N:;" + escapeCard(profile.name) + ";;;", "FN:" + escapeCard(profile.name)];
  if (profile.phone) lines.push("TEL;TYPE=CELL,VOICE:" + profile.phone);
  if (profile.links.instagram) lines.push("URL:" + escapeCard(profile.links.instagram));
  if (profile.links.telegram) lines.push("URL:" + escapeCard(profile.links.telegram));
  if (profile.links.whatsapp) lines.push("NOTE:WhatsApp " + escapeCard(profile.links.whatsapp));
  return [...lines, "END:VCARD", ""].join("\r\n");
}

function makePage(profile) {
  const doc = new DOMParser().parseFromString(TEMPLATE, "text/html");
  const get = id => doc.getElementById(id);
  doc.title = "ONETAP вЂ” " + profile.name;
  get("name").textContent = profile.name;
  get("portrait").src = portraitDataUrl;
  get("phone-number").textContent = profile.phone || "РўРµР»РµС„РѕРЅ";
  if (profile.phone) get("phone").href = "tel:" + profile.phone;
  else get("phone").removeAttribute("href");
  for (const [service, url] of Object.entries(profile.links)) {
    const node = get(service);
    if (!node) continue;
    if (url) node.href = url;
    else node.removeAttribute("href");
  }
  if (!profile.links.telegram) {
    const tg = get("telegram");
    if (tg) tg.remove();
  }
  get("save-contact").setAttribute("aria-label", "РЎРѕС…СЂР°РЅРёС‚СЊ РєРѕРЅС‚Р°РєС‚ " + profile.name);
  const style = doc.querySelector("style");
  style.textContent = style.textContent.replace('url("montserrat-cyrillic.woff2")', 'url("data:font/woff2;base64,' + FONT + '")');
  const card = makeCard(profile);
  const cardUrl = "data:text/vcard;charset=utf-8," + encodeURIComponent(card);
  const saveLink = get("save-contact");
  saveLink.href = cardUrl;
  saveLink.setAttribute("download", "ONETAP.vcf");
  const downloadLink = doc.querySelector("#contact-hint a");
  if (downloadLink) {
    downloadLink.href = cardUrl;
    downloadLink.setAttribute("download", "ONETAP.vcf");
  }
  const script = doc.querySelector("script");
  doc.head.appendChild(doc.createComment('\n' + FONT_LICENSE + '\n'));
  const pageProfile = Object.assign({}, profile);
  delete pageProfile.photo;
  const json = JSON.stringify(pageProfile, null, 2).replace(/</g, "\\u003c");
  script.textContent = script.textContent
    .replace(/const profile = \{[\s\S]*?\n\s*\};/, () => "const profile = " + json + ";")
    .replace('document.getElementById("portrait").src = profile.photo;', '')
    .replace("if (android && !helpMode) {", 'if (android && !helpMode) {\n      saveLink.removeAttribute("download");');
  return "<!doctype html>\n" + doc.documentElement.outerHTML;
}

function update() {
  try {
    el("preview").srcdoc = makePage(readProfile(false));
    el("status").textContent = "";
  } catch (error) {
    el("status").textContent = error.message;
  }
}

el("form").addEventListener("input", update);
el("form").addEventListener("reset", () => {
  portraitDataUrl = DEFAULT_PHOTO;
  photoLoading = false;
  setTimeout(update, 0);
});

el("photo").addEventListener("change", () => {
  const file = el("photo").files[0];
  if (!file) {
    portraitDataUrl = DEFAULT_PHOTO;
    photoLoading = false;
    update();
    return;
  }
  photoLoading = true;
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#080808";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      portraitDataUrl = canvas.toDataURL("image/jpeg", 0.92);
      photoLoading = false;
      update();
    };
    image.onerror = () => {
      photoLoading = false;
      el("status").textContent = "РќРµ СѓРґР°Р»РѕСЃСЊ РѕС‚РєСЂС‹С‚СЊ С„РѕС‚Рѕ.";
    };
    image.src = reader.result;
  };
  reader.onerror = () => {
    photoLoading = false;
    el("status").textContent = "РќРµ СѓРґР°Р»РѕСЃСЊ РїСЂРѕС‡РёС‚Р°С‚СЊ С„РѕС‚Рѕ.";
  };
  reader.readAsDataURL(file);
});

el("form").addEventListener("submit", event => {
  event.preventDefault();
  try {
    if (photoLoading) throw Error("Р”РѕР¶РґРёС‚РµСЃСЊ Р·Р°РіСЂСѓР·РєРё С„РѕС‚Рѕ.");
    const html = makePage(readProfile(true));
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "index.html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    el("status").textContent = "index.html СЃРєР°С‡Р°РЅ. Р­С‚Рѕ РѕРґРёРЅ РіРѕС‚РѕРІС‹Р№ С„Р°Р№Р» вЂ” РµРіРѕ РјРѕР¶РЅРѕ СЃСЂР°Р·Сѓ Р·Р°РіСЂСѓР·РёС‚СЊ РІ GitHub/Vercel.";
  } catch (error) {
    el("status").textContent = error.message;
  }
});

update();
