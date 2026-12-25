// Runs the calendar card without Home Assistant: icons, weather (open-meteo.com, no key), and the "does it stay open" log.
import ICONS from "./icons.js";
customElements.define("ha-icon", class extends HTMLElement {
  connectedCallback() { const p = ICONS[(this.getAttribute("icon") || "").slice(4)] || ""; this.innerHTML = `<svg viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);fill:currentColor"><path d="${p}"/></svg>`; }
});
await import("./calendar.js");
const card = document.querySelector("gunmetal-calendar"), W = "weather.here";
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const hass = { states: {}, callService() {}, callApi: async () => [] };
card.setConfig({ demo: true, weather: W }); card.hass = hass;

// Weather codes: open-meteo.com/en/docs (WMO)
const cond = (c, day = 1) => c <= 1 ? (day ? "sunny" : "clear-night") : c === 2 ? "partlycloudy" : c === 3 ? "cloudy" : c <= 48 ? "fog" : c === 56 || c === 57 || c === 66 || c === 67 ? "snowy-rainy"
  : c === 65 || c === 82 ? "pouring" : c <= 65 || c === 80 || c === 81 ? "rainy" : c <= 77 || c === 85 || c === 86 ? "snowy" : c >= 96 ? "lightning-rainy" : "lightning";
async function weather() {
  const p = store.get("place"); if (!p) return;
  try {
    const u = /^(US|LR|MM)$/.test(p.cc) ? "fahrenheit" : "celsius";
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=${u}&timeformat=unixtime&timezone=auto&forecast_days=6`, { signal: AbortSignal.timeout?.(20000) });
    if (!r.ok) throw new Error(r.status); const d = await r.json();
    const states = { [W]: { state: cond(d.current.weather_code, d.current.is_day), attributes: { temperature: d.current.temperature_2m } } };
    card._fc.hourly = d.hourly.time.map((t, i) => ({ datetime: t * 1000, temperature: d.hourly.temperature_2m[i], condition: cond(d.hourly.weather_code[i], d.hourly.is_day[i]) }));
    // Noon of each day, so the weekday is right even near midnight.
    card._fc.daily = d.daily.time.map((t, i) => ({ datetime: t * 1000 + 432e5, temperature: d.daily.temperature_2m_max[i], templow: d.daily.temperature_2m_min[i], condition: cond(d.daily.weather_code[i]) }));
    card.hass = { ...hass, states }; card._wx(); // a new object: the card compares old and new states
  } catch (e) { console.warn("weather", e); }
}
weather(); setInterval(weather, 9e5);

const dlg = document.getElementById("city"), msg = dlg.querySelector("p");
dlg.querySelector("[type=button]").onclick = () => { dlg.hidden = true; };
dlg.querySelector("form").onsubmit = (e) => { e.preventDefault(); find(dlg.querySelector("input").value.trim()); };
async function find(q) {
  if (!q) return; msg.textContent = "Looking…";
  try {
    const [name, ...rest] = q.split(","), hint = rest.join(" ").trim().toLowerCase();
    const l = (await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=10&name=${encodeURIComponent(name)}`, { signal: AbortSignal.timeout?.(12000) })).json()).results || [];
    const g = l.find((x) => hint && `${x.admin1} ${x.country} ${x.country_code}`.toLowerCase().includes(hint)) || l[0];
    if (!g) { msg.textContent = "No city by that name. Check the spelling."; return; }
    store.set("place", { lat: g.latitude, lon: g.longitude, cc: g.country_code, name: g.name }); msg.textContent = ""; dlg.hidden = true; await weather(); status();
  } catch { msg.textContent = "Couldn't reach the weather service. Try again."; }
}

// Stay-open log: a heartbeat every 10 s, so the next visit can say how long the last run lasted and whether it froze.
const keep = /silk/i.test(navigator.userAgent) || new URLSearchParams(location.search).get("keep") === "1" ? { on: null } : null;
const old = store.get("run"), run = { from: Date.now(), last: Date.now(), gap: 0 };
const dur = (ms) => { const m = Math.floor(ms / 6e4); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
let prev = old && old.last - old.from > 6e4 ? old : store.get("prev"); if (prev) store.set("prev", prev);
function status() {
  const el = card.shadowRoot.querySelector(".st"); if (!el) return;
  el.innerHTML = `Sample events<br>Open for ${dur(Date.now() - run.from)}${run.gap > 6e4 ? `, longest freeze ${dur(run.gap)}` : ""}${prev ? `<br>Last time: ${dur(prev.last - prev.from)}` : ""}${keep ? `<br>${keep.on ? "Stay-open is on" : "Tap the screen once to stay open"}` : ""}<br><button>${store.get("place") ? "Change city" : "Set city for weather"}</button>`;
  el.querySelector("button").onclick = () => { dlg.hidden = false; dlg.querySelector("input").focus(); };
}
setInterval(() => { const n = Date.now(); run.gap = Math.max(run.gap, n - run.last - 1e4); run.last = n; store.set("run", run); status(); }, 1e4);
store.set("run", run); status();

// Echo Shows close Silk after a few idle minutes. Playing silent audio makes Silk count as in use (idea from the MIT-licensed
// gitlab.com/DaGammla/keep-silk-open; own code). Browsers only allow sound after a tap. Runs in Silk, or anywhere with ?keep=1.
function silence(sec, rate = 8000) { // 8-bit mono WAV; 128 is silence
  const n = sec * rate, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), t = (o, x) => [...x].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
  t(0, "RIFF"); v.setUint32(4, 36 + n, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, "data"); v.setUint32(40, n, true);
  return new Blob([b], { type: "audio/wav" });
}
if (keep) {
  const a = document.createElement("audio"), src = URL.createObjectURL(silence(60)); document.body.append(a);
  const play = () => { a.src = src; a.play().catch(() => {}); };
  a.onplaying = () => { keep.on = true; status(); }; a.onended = play; a.onpause = () => { if (!a.ended) { keep.on = false; status(); } };
  document.addEventListener("click", () => { if (a.paused) play(); }, true);
  setInterval(() => { if (keep.on === false && document.visibilityState === "visible") play(); }, 3e4); // Alexa talking can pause it
}

// Ask the browser to keep the screen on, where it can.
const awake = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").catch(() => {}); };
document.addEventListener("visibilitychange", awake); awake();

// A link can carry the city: ?city=Paris. A city picked on the screen wins after that.
const linkCity = new URLSearchParams(location.search).get("city");
if (linkCity && !store.get("place")) find(linkCity.trim().slice(0, 80));
