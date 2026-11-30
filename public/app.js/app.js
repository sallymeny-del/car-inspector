const $ = (id) => document.getElementById(id);
const PIN_KEY = "ci_pin";
const CAR_KEY = "ci_car";
const HIST_KEY = "ci_history";
const SECTIONS = [
  { title: "Walk-around", items: [
    { t: "Body panels - no new dents or damage" },
    { t: "Windshield and windows - no cracks or chips" },
    { t: "Side mirrors - intact and adjusted" },
    { t: "Bumpers and trim - secure, no loose parts" },
    { t: "License plates - present and easy to read" },
    { t: "Roof and antenna - secure, no damage" } ] },
  { title: "Tires", items: [
    { t: "Front-left tire - tread and pressure OK", s: 1 },
    { t: "Front-right tire - tread and pressure OK", s: 1 },
    { t: "Rear-left tire - tread and pressure OK", s: 1 },
    { t: "Rear-right tire - tread and pressure OK", s: 1 },
    { t: "Spare tire - present and inflated", s: 1 } ] },
  { title: "Lights", items: [
    { t: "Headlights - low and high beam work", s: 1 },
    { t: "Brake lights work", s: 1 },
    { t: "Turn signals - front and rear work" },
    { t: "Reverse lights work" },
    { t: "Hazard lights work" } ] },
  { title: "Fluids", items: [
    { t: "Engine oil level OK" },
    { t: "Coolant level OK" },
    { t: "Brake fluid level OK", s: 1 },
    { t: "Windshield washer fluid OK" },
    { t: "Transmission fluid level OK" } ] },
  { title: "Inside & Safety", items: [
    { t: "Seat belts - all work and are not damaged", s: 1 },
    { t: "Airbag warning light is off", s: 1 },
    { t: "Horn works", s: 1 },
    { t: "Brakes - pedal feels firm, parking brake holds", s: 1 },
    { t: "Steering - smooth, no pulling or play", s: 1 },
    { t: "Wipers and washers work" },
    { t: "Dashboard warning lights - none stay on", s: 1 } ] },
  { title: "Delivery-ready", items: [
    { t: "Interior is clean and tidy" },
    { t: "Exterior and windows are clean" },
    { t: "Registration and insurance documents are in the car" },
    { t: "Delivery paperwork is ready" },
    { t: "Fuel is enough for the trip" } ] }
];
let results = {};
let notes = {};
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
  window.scrollTo(0, 0);
}
async function hashPin(pin, salt) {
  const data = new TextEncoder().encode(salt + ":" + pin);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function getPin() { try { return JSON.parse(localStorage.getItem(PIN_KEY)); } catch (e) { return null; } }
function renderLock() {
  const pin = getPin();
  $("pin-setup").classList.toggle("hidden", !!pin);
  $("pin-unlock").classList.toggle("hidden", !pin);
  $("pin-msg").textContent = "";
  show("screen-lock");
}
function getCar() { try { return JSON.parse(localStorage.getItem(CAR_KEY)) || {}; } catch (e) { return {}; } }
function carLabel() {
  const c = getCar();
  const parts = [c.make, c.model, c.year, c.colour, c.plate].filter(Boolean);
  return parts.length ? parts.join(" - ") : "No car saved yet.";
}
function getHistory() { try { return JSON.parse(localStorage.getItem(HIST_KEY)) || []; } catch (e) { return []; } }
function saveHistory(list) { localStorage.setItem(HIST_KEY, JSON.stringify(list)); }
function renderApp() {
  $("app").innerHTML = `
  <section id="screen-lock" class="screen"><div class="card"><h2>Car Inspector</h2>
  <div id="pin-setup"><p>Create a 4-number PIN. You will need it every time you open the app.</p>
  <label>Choose a 4-number PIN<input id="pin-new" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>
  <label>Enter it again<input id="pin-confirm" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>
  <button id="btn-set-pin" class="btn">Save my PIN</button></div>
  <div id="pin-unlock" class="hidden"><p>Enter your 4-number PIN to open Car Inspector.</p>
  <label>Your PIN<input id="pin-enter" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>
  <button id="btn-unlock" class="btn">Unlock</button>
  <button id="btn-forgot" class="btn secondary">Forgot PIN?</button></div>
  <p id="pin-msg" class="small"></p></div></section>
  <section id="screen-home" class="screen"><div class="card"><h2 id="home-title">My Car</h2>
  <p id="home-car-line" class="small"></p>
  <button id="btn-car" class="btn">My Car</button>
  <button id="btn-start" class="btn">Start Inspection</button>
  <button id="btn-history" class="btn secondary">Inspection History</button>
  <button id="btn-install" class="btn secondary">Add to Home Screen</button>
  <button id="btn-lock" class="btn secondary">Lock app</button></div></section>
  <section id="screen-car" class="screen"><div class="card"><h2>My Car</h2>
  <label>Make<input id="car-make"></label>
  <label>Model<input id="car-model"></label>
  <label>Year<input id="car-year" inputmode="numeric"></label>
  <label>Colour<input id="car-colour"></label>
  <label>Number plate<input id="car-plate"></label>
  <button id="btn-save-car" class="btn">Save My Car</button>
  <button class="btn secondary" data-back>Back</button></div></section>
  <section id="screen-inspect" class="screen"><div class="card"><h2>Start Inspection</h2>
  <p class="small" id="inspect-car-line"></p><div id="sections"></div>
  <label>Odometer (miles)<input id="odo" type="number" inputmode="numeric" min="0"></label>
  <label>Fuel level<select id="fuel"><option value="">Choose fuel level</option><option>Empty</option><option>1/4</option><option>1/2</option><option>3/4</option><option>Full</option></select></label>
  <button id="btn-finish" class="btn">Finish Inspection</button>
  <div id="verdict" class="verdict hidden"></div><p id="inspect-msg" class="small"></p>
  <button class="btn secondary" data-back>Back</button></div></section>
  <section id="screen-history" class="screen"><div class="card"><h2>Inspection History</h2>
  <div id="history-list"></div>
  <button id="btn-clear-history" class="btn danger">Delete all history</button>
  <button class="btn secondary" data-back>Back</button></div></section>
  <section id="screen-detail" class="screen"><div class="card"><h2>Inspection</h2>
  <div id="detail-body"></div>
  <button class="btn secondary" data-back>Back</button></div></section>
  <section id="screen-install" class="screen"><div class="card"><h2>Add to Home Screen (iPhone)</h2>
  <ol><li>Open this site in Safari on your iPhone.</li>
  <li>Tap the Share button at the bottom of the screen.</li>
  <li>Scroll down and tap Add to Home Screen.</li>
  <li>Tap Add in the top right corner.</li></ol>
  <p class="small">Car Inspector will then open like an app, with its green car icon, and works offline.</p>
  <button class="btn secondary" data-back>Back</button></div></section>`;
}
function renderSections() {
  let html = "";
  let n = 0;
  SECTIONS.forEach((sec) => {
    html += "<h2>" + sec.title + "</h2>";
    sec.items.forEach((item) => {
      const idx = n++;
      html += '<div class="check"><h3>' + (idx + 1) + ". " + item.t + (item.s ? ' <span class="safety">(safety)</span>' : "") + "</h3>";
      html += '<div class="row"><button type="button" data-i="' + idx + '" data-v="pass">Pass</button>';
      html += '<button type="button" data-i="' + idx + '" data-v="fail">Fail</button>';
      html += '<button type="button" data-i="' + idx + '" data-v="na">N/A</button></div>';
      html += '<textarea class="note" id="note-' + idx + '" placeholder="Note what is wrong"></textarea></div>';
    });
  });
  $("sections").innerHTML = html;
}
function renderHome() {
  $("home-car-line").textContent = carLabel();
  $("inspect-car-line").textContent = carLabel();
  show("screen-home");
}
function renderHistory() {
  const list = getHistory();
  const box = $("history-list");
  if (!list.length) { box.innerHTML = "<p class=\"small\">No inspections saved yet.</p>"; return; }
  let html = "";
  list.forEach((h, i) => {
    html += '<div class="check"><h3>' + h.verdict + "</h3><p>" + new Date(h.date).toLocaleString() + " - " + h.car + "</p>";
    html += '<p class="small">Odometer: ' + (h.odo || "-") + " - Fuel: " + (h.fuel || "-") + "</p>";
    html += '<div class="row"><button type="button" data-view="' + i + '">View</button>';
    html += '<button type="button" data-del="' + i + '">Delete</button></div></div>';
  });
  box.innerHTML = html;
}
function showDetail(i) {
  const h = getHistory()[i];
  if (!h) return;
  let html = "<p><strong>" + h.verdict + "</strong></p>";
  html += "<p>" + new Date(h.date).toLocaleString() + "</p><p>" + h.car + "</p>";
  html += "<p class=\"small\">Odometer: " + (h.odo || "-") + " - Fuel: " + (h.fuel || "-") + "</p>";
  let n = 0;
  SECTIONS.forEach((sec) => {
    html += "<h2>" + sec.title + "</h2>";
    sec.items.forEach((item) => {
      const r = h.results[n];
      const note = h.notes[n] || "";
      html += "<p>" + (n + 1) + ". " + item.t + " - <strong>" + (r || "not answered") + "</strong>" + (note ? "<br>Note: " + note : "") + "</p>";
      n++;
    });
  });
  $("detail-body").innerHTML = html;
  show("screen-detail");
}
function finishInspection() {
  let total = 0;
  SECTIONS.forEach((sec) => { total += sec.items.length; });
  for (let i = 0; i < total; i++) { if (!results[i]) { $("inspect-msg").textContent = "Answer every check before finishing."; return; } }
  const odo = $("odo").value.trim();
  const fuel = $("fuel").value;
  if (!odo || !fuel) { $("inspect-msg").textContent = "Enter the odometer and fuel level first."; return; }
  let safetyFail = false;
  let anyFail = false;
  let n = 0;
  SECTIONS.forEach((sec) => { sec.items.forEach((item) => { if (results[n] === "fail") { anyFail = true; if (item.s) safetyFail = true; } n++; }); });
  const verdict = safetyFail ? "Not safe to drive" : (anyFail ? "Needs attention" : "Ready to roll");
  const box = $("verdict");
  box.textContent = verdict;
  box.className = "verdict " + (safetyFail ? "bad" : (anyFail ? "warn" : "good"));
  box.classList.remove("hidden");
  const list = getHistory();
  list.unshift({ date: new Date().toISOString(), car: carLabel(), odo, fuel, verdict, results: { ...results }, notes: { ...notes } });
  saveHistory(list);
  $("inspect-msg").textContent = "Saved to history.";
  renderHistory();
}
function bind() {
  $("btn-set-pin").addEventListener("click", async () => {
    const a = $("pin-new").value.trim();
    const b = $("pin-confirm").value.trim();
    if (!/^\d{4}$/.test(a)) { $("pin-msg").textContent = "Enter 4 numbers."; return; }
    if (a !== b) { $("pin-msg").textContent = "The two PINs do not match."; return; }
    const salt = Math.random().toString(36).slice(2);
    const hash = await hashPin(a, salt);
    localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash }));
    renderHome();
  });
  $("btn-unlock").addEventListener("click", async () => {
    const pin = getPin();
    const hash = await hashPin($("pin-enter").value.trim(), pin.salt);
    if (hash === pin.hash) { renderHome(); } else { $("pin-msg").textContent = "Wrong PIN. Try again."; }
  });
  $("btn-forgot").addEventListener("click", () => {
    if (confirm("Reset your PIN? Your saved inspections stay on this device.")) { localStorage.removeItem(PIN_KEY); renderLock(); }
  });
  $("btn-car").addEventListener("click", () => {
    const c = getCar();
    $("car-make").value = c.make || "";
    $("car-model").value = c.model || "";
    $("car-year").value = c.year || "";
    $("car-colour").value = c.colour || "";
    $("car-plate").value = c.plate || "";
    show("screen-car");
  });
  $("btn-save-car").addEventListener("click", () => {
    localStorage.setItem(CAR_KEY, JSON.stringify({ make: $("car-make").value.trim(), model: $("car-model").value.trim(), year: $("car-year").value.trim(), colour: $("car-colour").value.trim(), plate: $("car-plate").value.trim() }));
    renderHome();
  });
  $("btn-start").addEventListener("click", () => {
    results = {};
    notes = {};
    renderSections();
    $("odo").value = "";
    $("fuel").value = "";
    $("verdict").classList.add("hidden");
    $("inspect-msg").textContent = "";
    show("screen-inspect");
  });
  $("btn-history").addEventListener("click", () => { renderHistory(); show("screen-history"); });
  $("btn-install").addEventListener("click", () => show("screen-install"));
  $("btn-lock").addEventListener("click", () => renderLock());
  $("btn-finish").addEventListener("click", finishInspection);
  $("btn-clear-history").addEventListener("click", () => { if (confirm("Delete all saved inspections?")) { saveHistory([]); renderHistory(); } });
  $("sections").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const i = b.dataset.i;
    const v = b.dataset.v;
    results[i] = v;
    notes[i] = $("note-" + i).value;
    const row = b.parentElement;
    row.querySelectorAll("button").forEach((x) => x.classList.remove("on-pass", "on-fail", "on-na"));
    b.classList.add(v === "pass" ? "on-pass" : (v === "fail" ? "on-fail" : "on-na"));
    $("note-" + i).classList.toggle("show", v === "fail");
  });
  $("sections").addEventListener("input", (e) => {
    if (e.target.classList.contains("note")) { const i = e.target.id.replace("note-", ""); notes[i] = e.target.value; }
  });
  $("history-list").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const list = getHistory();
    if (b.dataset.view !== undefined) { showDetail(+b.dataset.view); }
    if (b.dataset.del !== undefined) { list.splice(+b.dataset.del, 1); saveHistory(list); renderHistory(); }
  });
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-back]"); if (b) renderHome(); });
}
renderApp();
renderSections();
bind();
renderLock();
if ("serviceWorker" in navigator) { navigator.serviceWorker.register("/sw.js"); }
