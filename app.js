import CITIES from "./cities.js";
import { ADMIN_UIDS, login, watchPeople, createPerson, updatePerson, removePerson } from "./firebase.js";

const tg = window.Telegram?.WebApp, me = tg?.initDataUnsafe?.user;
const $ = s => document.querySelector(s), view = $("#view");
const fa = n => n.toLocaleString("fa-IR");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => String(s).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[آأ]/g, "ا").replace(/[\s\u200c]+/g, "");
const full = p => `${p.firstName} ${p.lastName}`.trim();
const avatar = p => String(p.photo).startsWith("https://")
  ? `<img class="av" loading="lazy" alt="" src="${esc(p.photo)}">`
  : `<span class="av">${esc([...(p.firstName || "؟")][0])}</span>`;
let uid, people = [], page = "home", editing, q = "", prov = "", town = "", limit = 20, observer;
const isAdmin = () => ADMIN_UIDS.includes(uid);
const mine = () => people.find(p => p.telegramId === String(me.id));

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.className = "on";
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "", 2800);
}
const confirmBox = msg => new Promise(res => {
  const d = $("#dlg"); d.querySelector("p").textContent = msg; d.returnValue = "";
  d.onclose = () => res(d.returnValue === "ok"); d.showModal();
});
function go(p) {
  page = p; limit = 20; q = prov = town = ""; observer?.disconnect();
  p === "home" ? tg.BackButton.hide() : tg.BackButton.show();
  ({ home, form, list, stats })[p](); scrollTo(0, 0);
}

function home() {
  const m = { firstName: me.first_name, photo: me.photo_url };
  view.innerHTML = `<section class="hero">${avatar(m)}<h2>${esc(me.first_name)} ${esc(me.last_name)}</h2>
  <small>${me.username ? "@" + esc(me.username) : "بدون یوزرنیم"}</small><small>آیدی: ${me.id}</small></section>
  <button class="btn" data-go="form">📍 ${mine() ? "ویرایش شهر من" : "ثبت شهر"}</button>
  <button class="btn" data-go="list">👥 شهرهای بچه‌ها</button>
  <button class="btn ghost" data-go="stats">📊 آمار و رتبه‌بندی</button>
  <small class="hero">UID: ${esc(uid)}</small>`;
}

function form() {
  const old = editing || mine();
  let picked;
  view.innerHTML = `<h2>${old ? "ویرایش شهر" : "ثبت شهر"}</h2>
  ${old ? `<small>قبلاً ثبت شده است: ${esc(old.city)}، ${esc(old.province)}</small>` : ""}
  <input disabled value="${esc(old ? full(old) : `${me.first_name} ${me.last_name || ""}`)}">
  <input id="s" type="search" placeholder="نام شهر را بنویسید…" autocomplete="off"><div id="opts"></div>
  <button class="btn" id="save" disabled>ثبت</button>`;
  $("#s").oninput = e => {
    const k = norm(e.target.value); picked = null; $("#save").disabled = true;
    const found = k ? CITIES.filter(c => norm(c.city).includes(k))
      .sort((a, b) => norm(b.city).startsWith(k) - norm(a.city).startsWith(k)).slice(0, 30) : [];
    $("#opts").innerHTML = found.map(c => `<button class="btn opt" data-i="${CITIES.indexOf(c)}">${esc(c.city)}<small>شهرستان ${esc(c.county)}، ${esc(c.province)}</small></button>`).join("")
      || (k ? `<p class="empty">شهری با این نام پیدا نشد.</p>` : "");
  };
  $("#opts").onclick = e => {
    const b = e.target.closest("[data-i]"); if (!b) return;
    picked = CITIES[b.dataset.i]; $("#s").value = `${picked.city}، ${picked.province}`;
    $("#opts").innerHTML = ""; $("#save").disabled = false;
  };
  $("#save").onclick = async e => {
    if (!picked) return toast("یک شهر از فهرست انتخاب کنید");
    if (!navigator.onLine) return toast("اینترنت قطع است");
    e.target.disabled = true;
    try {
      if (old) await updatePerson(old.telegramId, picked);
      else await createPerson({ telegramId: String(me.id), ownerUid: uid, firstName: me.first_name.slice(0, 64),
        lastName: (me.last_name || "").slice(0, 64), username: me.username || "", photo: me.photo_url || "", ...picked });
      tg.HapticFeedback?.notificationOccurred("success"); toast("ثبت شد"); editing = null; go("home");
    } catch { e.target.disabled = false; toast("ثبت نشد؛ دسترسی یا اتصال را بررسی کنید"); }
  };
}

const options = (values, all, sel) => `<option value="">${all}</option>` + [...new Set(values)]
  .sort((a, b) => a.localeCompare(b, "fa")).map(v => `<option ${v === sel ? "selected" : ""}>${esc(v)}</option>`).join("");

function list() {
  view.innerHTML = `<h2>شهرهای بچه‌ها</h2><input id="q" type="search" placeholder="جستجوی نام یا شهر">
  <div class="row"><select id="prov"></select><select id="town"></select></div>
  ${isAdmin() ? `<div class="row"><button class="btn ghost" data-x="csv">خروجی CSV</button><button class="btn ghost" data-x="json">خروجی JSON</button></div>` : ""}
  <div id="items"></div><div id="more"></div>`;
  $("#q").oninput = e => { q = e.target.value; limit = 20; items(); };
  $("#prov").onchange = e => { prov = e.target.value; town = ""; limit = 20; items(); };
  $("#town").onchange = e => { town = e.target.value; limit = 20; items(); };
  items();
  observer = new IntersectionObserver(([e]) => { if (e.isIntersecting && limit < people.length) { limit += 20; items(); } });
  observer.observe($("#more"));
}
function items() {
  $("#prov").innerHTML = options(people.map(p => p.province), "همه استان‌ها", prov);
  $("#town").innerHTML = options(people.filter(p => !prov || p.province === prov).map(p => p.city), "همه شهرها", town);
  const found = people.filter(p => (!prov || p.province === prov) && (!town || p.city === town)
    && norm(full(p) + p.city + p.username).includes(norm(q)))
    .sort((a, b) => full(a).localeCompare(full(b), "fa"));
  $("#items").innerHTML = found.slice(0, limit).map(p => `<article class="card">${avatar(p)}
    <div><b>${esc(full(p))}</b><small>${esc(p.city)}، ${esc(p.province)}</small></div>
    ${isAdmin() ? `<button class="btn mini ghost" data-edit="${esc(p.telegramId)}">✏️</button><button class="btn mini danger" data-del="${esc(p.telegramId)}">🗑</button>` : ""}</article>`).join("")
    || `<p class="empty">کسی پیدا نشد.</p>`;
}

function stats() {
  const count = {};
  people.forEach(p => { const k = `${p.city} (${p.province})`; count[k] = (count[k] || 0) + 1; });
  const rank = Object.entries(count).sort((a, b) => b[1] - a[1]);
  view.innerHTML = `<h2>آمار</h2><div class="card"><div><b>${fa(people.length)}</b><small>کاربر</small></div>
  <div><b>${fa(rank.length)}</b><small>شهر</small></div><div><b>${esc(rank[0]?.[0] || "—")}</b><small>بیشترین</small></div></div>
  <h2>رتبه‌بندی</h2>` + (rank.map(([c, n], i) => `<div>${fa(i + 1)}. ${esc(c)} (${fa(n)})</div>
  <div class="bar"><i style="width:${n / rank[0][1] * 100}%"></i></div>`).join("") || `<p class="empty">هنوز کسی ثبت نکرده است.</p>`);
}

async function exportData(type) {
  const keys = ["telegramId", "firstName", "lastName", "username", "city", "county", "province"];
  const cell = v => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = people.map(p => Object.fromEntries(keys.map(k => [k, p[k]])));
  const text = type === "json" ? JSON.stringify(rows, null, 2)
    : "\ufeff" + [keys, ...rows.map(r => keys.map(k => r[k]))].map(r => r.map(cell).join(",")).join("\r\n");
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([text])), download: `people.${type}` });
  a.click(); URL.revokeObjectURL(a.href);
  try { await navigator.clipboard.writeText(text); toast("خروجی در حافظه هم کپی شد"); } catch {}
}

view.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const { go: to, edit, del, x } = b.dataset;
  if (to) { editing = null; go(to); }
  if (x) exportData(x);
  if (edit) { editing = people.find(p => p.telegramId === edit); go("form"); }
  if (del && await confirmBox("این ثبت حذف شود؟")) removePerson(del).then(() => toast("حذف شد"), () => toast("حذف نشد"));
});

const net = () => $("#offline").hidden = navigator.onLine;
addEventListener("online", () => { net(); toast("دوباره وصل شدید"); });
addEventListener("offline", net); net();

const fail = msg => view.innerHTML = `<p class="empty">${esc(msg)}</p><button class="btn" onclick="location.reload()">تلاش دوباره</button>`;
if (!me) fail("این برنامه را از داخل ربات تلگرام باز کنید.");
else {
  tg.ready(); tg.expand(); tg.BackButton.onClick(() => { editing = null; go("home"); });
  try {
    uid = await login();
    let first = true;
    watchPeople(data => {
      people = data;
      if (first) { first = false; go("home"); }
      else if (page === "list") items();
      else if (page === "stats") stats();
    }, () => fail("خواندن اطلاعات ممکن نشد. قوانین Firestore را بررسی کنید."));
  } catch (err) { fail(err.message); }
}
