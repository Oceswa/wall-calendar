/* Gunmetal Calendar, standalone copy (no Home Assistant). Laid out 751 units high and scaled to fill any landscape
   screen. app.js feeds it weather; events are samples until accounts are connected. */
const BASE = new URL(".", import.meta.url).href;
const DAY = 864e5;
const VIEWS = ["Week", "Month", "Agenda"];
const PALETTE = ["#7fa3c0", "#93a35f", "#b9a06a", "#9b8f86"]; // steel, olive, brass, stone
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ICON = { sunny: "weather-sunny", "clear-night": "weather-night", cloudy: "weather-cloudy", partlycloudy: "weather-partly-cloudy",
  rainy: "weather-rainy", pouring: "weather-pouring", snowy: "weather-snowy", "snowy-rainy": "weather-snowy-rainy", fog: "weather-fog",
  hail: "weather-hail", lightning: "weather-lightning", "lightning-rainy": "weather-lightning-rainy", windy: "weather-windy",
  "windy-variant": "weather-windy-variant", exceptional: "alert-circle-outline" };
const COND = { partlycloudy: "Partly cloudy", "clear-night": "Clear", "snowy-rainy": "Sleet", "lightning-rainy": "Storms", "windy-variant": "Windy", pouring: "Heavy rain" };
// Event text comes from other people's invitations: always escape it.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const same = (a, b) => a.toDateString() === b.toDateString();
const time = (d) => { const h = d.getHours() % 12 || 12, m = d.getMinutes(); return `${h}${m ? ":" + String(m).padStart(2, "0") : ""} ${d.getHours() < 12 ? "AM" : "PM"}`; };
const icon = (n) => `<ha-icon icon="mdi:${n}"></ha-icon>`;

if (!document.getElementById("gunmetal-fonts")) {
  const s = document.createElement("style"); s.id = "gunmetal-fonts";
  s.textContent = [["Medium", 500], ["SemiBold", 600], ["Bold", 700]].map(([n, w]) =>
    `@font-face{font-family:"Barlow Condensed";font-weight:${w};font-display:swap;src:url("${BASE}fonts/BarlowCondensed-${n}.ttf")}`).join("");
  document.head.append(s);
}

const CSS = `
:host{display:block;--bg:#0b0c0e;--pl:#141619;--p2:#1c1f23;--ln:#2a2e33;--tx:#eceef0;--mu:#959ca4;--dm:#5f666e;--ac:#e07b2c;
  font-family:"Barlow Condensed","Roboto Condensed",sans-serif;font-weight:500;color:var(--tx)}
*{box-sizing:border-box;margin:0} button{font:inherit;color:inherit;background:none;border:0;padding:0;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.root{position:relative;height:100%;display:grid;grid-template:minmax(0,1fr)/300px minmax(0,1fr);gap:0 28px;padding:20px 22px 18px;background:var(--bg);overflow:hidden;user-select:none;-webkit-user-select:none}
.rail{display:flex;flex-direction:column;min-height:0}
.clk{display:flex;align-items:baseline;font-weight:700;font-size:138px;line-height:.8;letter-spacing:-3px;padding-top:10px;font-variant-numeric:tabular-nums}
.clk.w{font-size:122px}.clk small{font-size:30px;font-weight:600;letter-spacing:0;color:var(--mu);margin-left:9px}
.date{margin-top:20px;font-size:31px;font-weight:600;line-height:1}.date b{color:var(--ac);font-weight:700}
.wx{margin-top:22px;padding-top:18px;border-top:2px solid var(--ln)}
.now{display:flex;align-items:center;gap:14px}.now ha-icon{--mdc-icon-size:50px;color:var(--mu)}
.now .t{font-size:62px;font-weight:700;line-height:.8}.now .c{font-size:21px;line-height:1.15;color:var(--mu)}.now .c b{display:block;color:var(--tx);font-weight:600}
.hrs{display:grid;grid-template-columns:repeat(5,1fr);margin-top:18px;text-align:center;font-size:18px;color:var(--mu)}
.hrs ha-icon{display:block;--mdc-icon-size:25px;margin:3px 0}.hrs b{color:var(--tx);font-size:22px;font-weight:600}
.dys{margin-top:14px;display:grid;gap:4px;line-height:1.1;font-size:21px;color:var(--mu)}.dys div{display:grid;grid-template-columns:62px 1fr auto auto;gap:12px;align-items:center}.dys ha-icon{--mdc-icon-size:22px;display:block;height:22px;line-height:0}.dys b{color:var(--tx);font-weight:600}
.next{margin-top:auto;background:var(--pl);border-left:5px solid var(--ac);padding:14px 16px;width:100%;display:block}
.next .k{color:var(--ac);font-size:20px;font-weight:600}.next .n{font-size:29px;font-weight:700;line-height:1.05;margin:3px 0 4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.next .m{font-size:20px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.main{display:flex;flex-direction:column;min-width:0;min-height:0}
.hd{display:flex;align-items:center;height:52px;margin-bottom:12px}.hd h2{font-size:40px;font-weight:700;line-height:1;flex:1;white-space:nowrap}
.tabs{display:flex;background:var(--pl);height:48px}.tabs button{padding:0 19px;font-size:22px;font-weight:600;color:var(--mu)}
.tabs .on{background:var(--tx);color:#0b0c0e}
.nav{display:flex;margin-right:14px}.nav button{height:48px;min-width:46px;text-align:center;color:var(--mu);font-size:21px;font-weight:600}.nav .td{color:var(--ac);padding:0 6px}
.vp{flex:1;min-height:0;overflow:hidden;touch-action:pan-y}.trk{display:flex;height:100%;width:300%;transition:transform .28s cubic-bezier(.2,.7,.2,1);will-change:transform}
.trk.drag{transition:none}.pane{width:33.3333%;height:100%;flex:none;min-width:0}
.week{display:grid;grid-template-columns:1.55fr repeat(6,1fr);gap:7px}.week.plain{grid-template-columns:repeat(7,1fr)}
.col{background:var(--pl);min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;border-top:4px solid var(--ln)}
.col.today{border-top-color:var(--ac);background:#191c1f}
.dh{padding:9px 10px 8px;display:flex;align-items:baseline;gap:7px;font-size:21px;color:var(--mu);font-weight:600}.dh b{font-size:35px;line-height:1;color:var(--tx);font-weight:700}
.today .dh,.today .dh b{color:var(--ac)}
.evs{flex:1;min-height:0;overflow:hidden;padding:0 6px 6px;display:flex;flex-direction:column;gap:6px}
.ev{display:block;width:100%;flex:none;background:var(--p2);border-left:4px solid var(--c);padding:6px 7px 7px;line-height:1.08}
.ev .h{display:block;font-size:17px;color:var(--mu)}.ev .s{font-size:20px;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;hyphens:auto}
.today .ev{padding:8px 10px 9px;background:#23272b}.today .ev .s{font-size:24px}.today .ev .h{font-size:19px}
.ev.past{opacity:.42}.ev.live .h{color:var(--ac);font-weight:600}
.ev.all{background:var(--c)!important;color:#0b0c0e}.ev.all .s{line-height:1.02}
.more{font-size:18px;color:var(--mu);padding:1px 6px;font-weight:600}.none{font-size:20px;color:var(--dm);padding:2px 6px}
.month{display:grid;grid-template-rows:28px repeat(var(--r),minmax(0,1fr));grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.mh{font-size:19px;color:var(--mu);font-weight:600;padding-left:7px}
.cell{background:var(--pl);padding:5px 6px;overflow:hidden;display:block;min-height:0;align-self:stretch}
.cell>div{display:flex;flex-direction:column;gap:2px;height:100%}
.cell .d{font-size:23px;font-weight:700;line-height:1}.cell.out{background:none}.cell.out .d{color:var(--dm)}.cell.today{box-shadow:inset 0 0 0 2px var(--ac)}.cell.today .d{color:var(--ac)}
.pill{font-size:17px;line-height:1.12;border-left:3px solid var(--c);padding-left:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cell.out .pill,.cell.past .pill{opacity:.45}
.cell .more{font-size:16px;padding:0 0 0 8px;line-height:1}
.agenda{overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:none;padding-right:2px}.agenda::-webkit-scrollbar{display:none}
.ad{display:grid;grid-template-columns:118px 1fr;border-top:2px solid var(--ln);padding:12px 0 14px}.ad:first-child{border-top:0;padding-top:0}
.ad .l b{display:block;font-size:48px;font-weight:700;line-height:.9}.ad .l{font-size:21px;color:var(--mu);font-weight:600}.ad.today .l,.ad.today .l b{color:var(--ac)}
.rows{display:flex;flex-direction:column;gap:6px;min-width:0}
.row{display:grid;grid-template-columns:128px minmax(0,1fr);align-items:center;width:100%;background:var(--pl);border-left:5px solid var(--c);padding:10px 14px;min-height:54px}
.row .h{font-size:22px;color:var(--mu)}.row .s{font-size:27px;font-weight:600;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.row .w{font-size:19px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row.past{opacity:.42}.row.live .h{color:var(--ac)}
.msg{height:100%;display:flex;flex-direction:column;justify-content:center;padding-left:40px;font-size:25px;color:var(--mu);line-height:1.3}.msg b{font-size:44px;color:var(--tx);line-height:1.1}
.bar{grid-column:1/-1;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}
.bar button{background:var(--pl);display:flex;align-items:center;gap:9px;padding:0 6px 0 12px;font-size:22px;font-weight:600;line-height:1;color:var(--mu);border-bottom:4px solid transparent;min-width:0}
.bar button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar ha-icon{--mdc-icon-size:28px;flex:none}.bar .on{color:var(--tx);background:var(--p2);border-color:var(--ac)}.bar .on ha-icon{color:var(--ac)}.bar .na{opacity:.4}.bar .go{color:var(--tx)}
.bar .ask{background:var(--ac);color:#0b0c0e}
.leg{display:flex;gap:16px;margin-right:18px;font-size:19px;color:var(--mu)}.leg i{display:inline-block;width:11px;height:11px;margin-right:6px}.warn{color:var(--ac)}
.dlg{position:absolute;inset:0;background:rgba(5,6,7,.82);display:flex;align-items:center;justify-content:center;z-index:5}.dlg[hidden]{display:none}
.box{width:680px;max-height:560px;overflow:auto;background:var(--p2);border-left:8px solid var(--c);padding:30px 34px}
.box h3{font-size:44px;line-height:1.05;font-weight:700;overflow-wrap:anywhere}.box p{font-size:25px;color:var(--mu);margin-top:10px;white-space:pre-wrap;overflow-wrap:anywhere}.box p.t{color:var(--ac);font-weight:600}
.st{font-size:18px;color:var(--mu);margin-top:12px;line-height:1.2}.st button{color:var(--ac);font-weight:600;padding:8px 0}
button:active{filter:brightness(1.35)}
@media(prefers-reduced-motion:reduce){.trk{transition:none}}
`;

class GunmetalCalendar extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: "open" }); this._ev = []; this._view = 0; this._off = [0, 0]; this._err = new Set(); this._fc = {}; this._subs = []; }
  static getStubConfig() { return { weather: "weather.forecast_home" }; }
  setConfig(c) { this._c = { buttons: [], ...c }; if (this._built) this._paint(); }
  getCardSize() { return 12; }
  set hass(h) {
    const old = this._h; this._h = h;
    if (!this._c) return;
    if (!this._built) this._build();
    const k = this._cals().map((c) => c.entity).join();
    if (k !== this._key) { this._key = k; this._load(); }
    if (!old || this._watch().some((e) => old.states[e] !== h.states[e])) { this._bar(); this._wx(); }
  }
  connectedCallback() {
    if (this._built) this._start();
  }
  disconnectedCallback() { clearInterval(this._tick); clearInterval(this._poll); clearTimeout(this._idle); removeEventListener("resize", this._rs); this._subs.forEach((p) => p.then((u) => u && u()).catch(() => {})); this._subs = []; }
  $(s) { return this.shadowRoot.querySelector(s); }
  _watch() { return [this._c.weather, ...this._c.buttons.flatMap((b) => b.entity || [])].filter(Boolean); }
  _cals() {
    if (this._c.demo) return [{ entity: "demo.outlook", name: "Outlook", color: PALETTE[0] }, { entity: "demo.google", name: "Google", color: PALETTE[1] }, { entity: "demo.apple", name: "Apple", color: PALETTE[2] }];
    if (this._c.calendars) return this._c.calendars.map((c, i) => ({ name: c.entity, color: PALETTE[i % 4], ...c }));
    const ids = Object.keys(this._h.states).filter((e) => e.startsWith("calendar.")).sort();
    let n = 2;
    return ids.map((e) => {
      const name = this._h.states[e].attributes.friendly_name || e;
      const color = /outlook|work|365|office/i.test(e + name) ? PALETTE[0] : /gmail|google|personal/i.test(e + name) ? PALETTE[1] : PALETTE[n++ % 4];
      return { entity: e, name, color };
    });
  }
  _build() {
    this._built = true;
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="root" lang="en">
      <div class="rail"><div class="clk"></div><div class="date"></div><div class="wx"></div><button class="next"></button><div class="st"></div></div>
      <div class="main"><div class="hd"><h2></h2><div class="leg"></div><div class="nav"><button data-n="-1" aria-label="Earlier">${icon("chevron-left")}</button><button class="td" data-n="0">Today</button><button data-n="1" aria-label="Later">${icon("chevron-right")}</button></div>
      <div class="tabs">${VIEWS.map((v, i) => `<button data-v="${i}">${v}</button>`).join("")}</div></div>
      <div class="vp"><div class="trk"><div class="pane week"></div><div class="pane month"></div><div class="pane agenda"></div></div></div></div>
      <div class="dlg" hidden></div></div>`;
    const r = this.shadowRoot;
    r.addEventListener("click", (e) => this._click(e));
    r.addEventListener("pointerdown", () => this._wake(), true);
    this._swipe(this.$(".vp"));
    if (this.isConnected) this._start();
  }
  _start() {
    this.disconnectedCallback();
    this._rs = () => { const k = this._k = Math.min(innerHeight / 751, innerWidth / 1120); Object.assign(this.style, { width: `${innerWidth / k}px`, height: `${innerHeight / k}px`, transformOrigin: "0 0", transform: `scale(${k})` }); this._paint(); };
    addEventListener("resize", this._rs); requestAnimationFrame(this._rs);
    this._tick = setInterval(() => this._clock(), 1000);
    this._poll = setInterval(() => this._load(), 3e5);
    if (this._c.weather && this._h?.connection?.subscribeMessage) for (const t of ["daily", "hourly"])
      this._subs.push(this._h.connection.subscribeMessage((m) => { this._fc[t] = m.forecast || []; this._wx(); }, { type: "weather/subscribe_forecast", forecast_type: t, entity_id: this._c.weather }).catch(() => {}));
    this._min = null; this._clock(); this._wx(); this._bar(); if (this._key !== undefined) this._load();
  }
  _wake() { // back to this week after 90 s without a touch
    clearTimeout(this._idle);
    this._idle = setTimeout(() => { this._off = [0, 0]; this._view = 0; this.$(".dlg").hidden = true; this.$(".agenda").scrollTop = 0; this._load(); }, 9e4);
  }
  _swipe(el) {
    const trk = this.$(".trk"); let s = null;
    el.addEventListener("touchstart", (e) => { s = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), dx: 0, on: false } : null; }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      if (!s) return; const dx = (e.touches[0].clientX - s.x) / this._k, dy = (e.touches[0].clientY - s.y) / this._k;
      if (!s.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { s = null; return; } if (Math.abs(dx) < 12) return; s.on = true; trk.classList.add("drag"); }
      e.preventDefault(); s.dx = dx; const edge = (this._view === 0 && dx > 0) || (this._view === 2 && dx < 0);
      trk.style.transform = `translateX(calc(${-this._view * 33.3333}% + ${edge ? dx / 4 : dx}px))`;
    }, { passive: false });
    const end = () => {
      if (!s) return; trk.classList.remove("drag");
      if (s.on) { this._nc = Date.now(); const far = Math.abs(s.dx) > el.clientWidth * .22 || (Math.abs(s.dx) > 40 && Date.now() - s.t < 350);
        this._go(this._view + (far ? (s.dx < 0 ? 1 : -1) : 0)); }
      s = null;
    };
    el.addEventListener("touchend", end); el.addEventListener("touchcancel", end);
  }
  _go(v) { this._view = Math.max(0, Math.min(2, v)); this._head(); }
  _click(e) {
    if (Date.now() - (this._nc || 0) < 350) return;
    const p = e.composedPath().find((n) => n.dataset && (n.dataset.v || n.dataset.n || n.dataset.e || n.dataset.b || n.dataset.d || n.classList?.contains("dlg")));
    if (!p) return; const d = p.dataset;
    if (p.classList.contains("dlg")) p.hidden = true;
    else if (d.v) this._go(+d.v);
    else if (d.n) { const k = this._view === 1 ? 1 : 0; if (d.n === "0") { this._off = [0, 0]; this.$(".agenda").scrollTop = 0; } else this._off[k] += +d.n; this._load(); }
    else if (d.e) this._detail(this._ev[+d.e]);
    else if (d.d) { this._off[0] = Math.floor(Math.round((sod(new Date(+d.d)) - sod(new Date())) / DAY) / 7); this._go(0); this._load(); }
    else if (d.b) this._press(+d.b, p);
  }
  _press(i, el) {
    const b = this._c.buttons[i];
    if (b.path) { history.pushState(null, "", b.path); window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); return; }
    if (b.confirm && !el.classList.contains("ask")) { el.classList.add("ask"); el.querySelector("span").textContent = "Tap again"; setTimeout(() => this._bar(), 3000); return; }
    const [dom, svc] = (b.service || "homeassistant.toggle").split(".");
    this._h.callService(dom, svc, { entity_id: b.target || b.entity });
    if (b.confirm) this._bar();
  }
  _start0() { return add(sod(new Date()), this._off[0] * 7); }
  _month0() { const n = new Date(); return new Date(n.getFullYear(), n.getMonth() + this._off[1], 1); }
  async _load() {
    this._paint();
    const run = (this._run = (this._run || 0) + 1), today = sod(new Date()), w = this._start0(), m = this._month0(), g = add(m, -m.getDay());
    const from = new Date(Math.min(today, w, g)), to = new Date(Math.max(add(today, 31), add(w, 31), add(g, 42)));
    if (this._c.demo) { this._ev = this._merge(demo(today)); this._paint(); return; }
    const cals = this._cals(), err = new Set();
    const got = await Promise.all(cals.map(async (c) => {
      try { return { c, l: await this._h.callApi("GET", `calendars/${c.entity}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`) }; }
      catch (e) { err.add(c.entity); return { c, l: null }; }
    }));
    if (run !== this._run) return;
    this._err = err;
    const fresh = got.flatMap(({ c, l }) => l === null ? this._ev.filter((e) => e.cal.entity === c.entity) : l.map((e) => {
      const all = !!e.start.date, p = (o) => o.date ? new Date(o.date + "T00:00:00") : new Date(o.dateTime);
      return { cal: c, all, s: p(e.start), e: p(e.end), t: e.summary || "Busy", loc: e.location, desc: e.description };
    }));
    this._ev = this._merge(fresh); this._paint();
  }
  _merge(l) { // the same meeting in both accounts shows once
    const seen = new Set();
    return l.sort((a, b) => a.s - b.s || b.all - a.all || a.t.localeCompare(b.t)).filter((e) => { const k = `${+e.s}|${+e.e}|${e.t.trim().toLowerCase()}`; return !seen.has(k) && seen.add(k); });
  }
  _on(d) { const n = add(d, 1); return this._ev.filter((e) => e.s < n && (e.e > d || (+e.s === +e.e && e.s >= d))).sort((a, b) => b.all - a.all || a.s - b.s); }
  _cls(e) { const n = new Date(); return e.e <= n ? " past" : !e.all && e.s <= n ? " live" : ""; }
  _when(e, d) { if (e.all) return "All day"; return d && e.s < d ? `Until ${time(e.e)}` : time(e.s); }
  _i(e) { return this._ev.indexOf(e); }
  _clock() {
    const n = new Date(), k = n.getHours() * 60 + n.getMinutes(); if (k === this._min) return;
    const day = this._day && this._day !== n.toDateString(); this._min = k; this._day = n.toDateString();
    const h = n.getHours() % 12 || 12, c = this.$(".clk");
    c.className = `clk${h > 9 ? " w" : ""}`; c.innerHTML = `${h}:${String(n.getMinutes()).padStart(2, "0")}<small>${n.getHours() < 12 ? "AM" : "PM"}</small>`;
    this.$(".date").innerHTML = `<b>${n.toLocaleDateString("en-US", { weekday: "long" })}</b>, ${MON[n.getMonth()].slice(0, 3)} ${n.getDate()}`;
    if (day) this._load(); else this._paint();
  }
  _wx() {
    const s = this._h?.states[this._c.weather], el = this.$(".wx"); if (!s) { el.innerHTML = ""; return; }
    const d = (this._fc.daily || [])[0], now = Date.now(), r = (x) => x == null ? "–" : Math.round(x) + "°";
    const hs = (this._fc.hourly || []).filter((h) => new Date(h.datetime) > now).slice(0, 5);
    const nm = COND[s.state] || (s.state[0].toUpperCase() + s.state.slice(1));
    el.innerHTML = `<div class="now">${icon(ICON[s.state] || "weather-cloudy")}<div class="t">${r(s.attributes.temperature)}</div><div class="c"><b>${esc(nm)}</b>${d ? `${r(d.temperature)} / ${r(d.templow)}` : ""}</div></div>
      <div class="hrs">${hs.map((h) => `<div>${time(new Date(h.datetime))}${icon(ICON[h.condition] || "weather-cloudy")}<b>${r(h.temperature)}</b></div>`).join("")}</div>
      <div class="dys">${(this._fc.daily || []).filter((f) => sod(new Date(f.datetime)) > sod(new Date())).slice(0, 4).map((f) => `<div><span>${DOW[new Date(f.datetime).getDay()]}</span>${icon(ICON[f.condition === "clear-night" ? "sunny" : f.condition] || "weather-cloudy")}<b>${r(f.temperature)}</b><span>${r(f.templow)}</span></div>`).join("")}</div>`;
  }
  _bar() {
    if (!this.$(".bar")) return;
    this.$(".bar").innerHTML = this._c.buttons.map((b, i) => {
      const s = b.entity && this._h.states[b.entity], na = b.entity && (!s || s.state === "unavailable");
      return `<button data-b="${i}" class="${b.path ? "go" : s?.state === "on" ? "on" : na ? "na" : ""}">${icon(b.icon)}<span>${esc(b.name)}</span></button>`;
    }).join("");
  }
  _head() {
    const w = this._start0(), m = this._month0(), e = add(w, 6), sh = (d) => MON[d.getMonth()].slice(0, 3);
    this.$(".hd h2").textContent = this._view === 1 ? `${MON[m.getMonth()]} ${m.getFullYear()}` : this._view === 2 ? (this._off[0] ? `From ${sh(w)} ${w.getDate()}` : "Coming up")
      : `${sh(w)} ${w.getDate()} – ${sh(w) === sh(e) ? "" : sh(e) + " "}${e.getDate()}`;
    this.$(".trk").style.transform = `translateX(${-this._view * 33.3333}%)`;
    this.shadowRoot.querySelectorAll(".tabs button").forEach((b, i) => b.classList.toggle("on", i === this._view));
    this.$(".nav .td").style.visibility = this._off[this._view === 1 ? 1 : 0] ? "visible" : "hidden";
    this.$(".leg").innerHTML = this._cals().map((c) => this._err.has(c.entity) ? `<span class="warn">${esc(c.name)} not updating</span>` : `<span><i style="background:${c.color}"></i>${esc(c.name)}</span>`).join("");
  }
  _paint() {
    if (!this._built || !this._h) return;
    this._head(); const now = new Date(), today = sod(now), w0 = this._start0(), none = !this._cals().length;
    const wk = this.$(".week");
    wk.classList.toggle("plain", !!this._off[0]);
    if (none) wk.innerHTML = `<div class="msg" style="grid-column:1/-1"><b>No calendar connected yet</b>Add Outlook and Gmail in Home Assistant with the Remote Calendar integration. Events show up here by themselves.</div>`;
    else wk.innerHTML = [...Array(7)].map((_, i) => {
      const d = add(w0, i), td = same(d, now), l = this._on(d);
      const past = td ? l.filter((e) => e.e <= now) : [], rest = l.filter((e) => !past.includes(e));
      const ev = (e) => `<button class="ev${e.all ? " all" : ""}${this._cls(e)}" style="--c:${e.cal.color}" data-e="${this._i(e)}">${e.all ? "" : `<span class="h">${this._when(e, d)}</span>`}<span class="s">${esc(e.t)}</span></button>`;
      return `<div class="col${td ? " today" : ""}"><div class="dh"><b>${d.getDate()}</b>${td ? "Today" : DOW[d.getDay()]}</div><div class="evs">${l.length ? [...rest, ...past].map(ev).join("") : `<div class="none">${td ? "Nothing on today" : "Free"}</div>`}</div></div>`;
    }).join("");
    wk.querySelectorAll(".evs").forEach((b) => { // whole events only, then "+N more"
      let n = 0; while (b.children.length > 1 && b.scrollHeight > b.clientHeight + 1) {
        const m = b.querySelector(".more"); const last = m ? m.previousElementSibling : b.lastElementChild; if (!last) break; last.remove(); n++;
        if (!m) b.insertAdjacentHTML("beforeend", `<div class="more" data-v="2"></div>`); b.querySelector(".more").textContent = `+${n} more`;
      }
    });
    const m0 = this._month0(), g0 = add(m0, -m0.getDay()), rows = Math.ceil((m0.getDay() + new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate()) / 7), mo = this.$(".month");
    const fit = Math.max(1, Math.floor((((mo.clientHeight || 560) - 28 - rows * 4) / rows - 33) / 21));
    mo.style.setProperty("--r", rows);
    mo.innerHTML = DOW.map((d) => `<div class="mh">${d}</div>`).join("") + [...Array(rows * 7)].map((_, i) => {
      const d = add(g0, i), l = this._on(d), k = l.length > fit ? fit - 1 : fit;
      return `<button class="cell${d.getMonth() !== m0.getMonth() ? " out" : ""}${same(d, now) ? " today" : d < today ? " past" : ""}" data-d="${+d}"><div><span class="d">${d.getDate()}</span>${l.slice(0, k).map((e) => `<span class="pill" style="--c:${e.cal.color}">${esc(e.t)}</span>`).join("")}${l.length > k ? `<span class="more">+${l.length - k} more</span>` : ""}</div></button>`;
    }).join("");
    const ag = [...Array(31)].map((_, i) => add(w0, i)).map((d) => [d, this._on(d)]).filter(([d, l]) => l.length || same(d, now));
    this.$(".agenda").innerHTML = none ? "" : ag.map(([d, l]) => `<div class="ad${same(d, now) ? " today" : ""}"><div class="l"><b>${d.getDate()}</b>${same(d, now) ? "Today" : DOW[d.getDay()] + (d.getMonth() === now.getMonth() ? "" : `, ${MON[d.getMonth()].slice(0, 3)}`)}</div><div class="rows">${l.map((e) =>
      `<button class="row${this._cls(e)}" style="--c:${e.cal.color}" data-e="${this._i(e)}"><span class="h">${e.all ? "All day" : `${this._when(e, d)}`}</span><span style="min-width:0"><div class="s">${esc(e.t)}</div>${e.loc ? `<div class="w">${esc(e.loc)}</div>` : ""}</span></button>`).join("") || `<div class="none" style="font-size:25px;padding-top:12px">Nothing on today</div>`}</div></div>`).join("");
    const nx = this._ev.find((e) => !e.all && e.s > now && e.s < add(today, 8)), el = this.$(".next");
    el.style.display = none ? "none" : ""; if (nx) el.dataset.e = this._i(nx); else delete el.dataset.e;
    if (nx) {
      const m = Math.ceil((nx.s - now) / 6e4), day = Math.round((sod(nx.s) - today) / DAY);
      const k = m < 60 ? `In ${m} min` : day === 0 ? `In ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : day === 1 ? "Tomorrow" : nx.s.toLocaleDateString("en-US", { weekday: "long" });
      el.innerHTML = `<div class="k">${k}</div><div class="n">${esc(nx.t)}</div><div class="m">${time(nx.s)}${nx.loc ? `, ${esc(nx.loc)}` : ""}</div>`;
    } else el.innerHTML = `<div class="k">Next up</div><div class="n">Clear for the week</div>`;
  }
  _detail(e) {
    if (!e) return; const b = this.$(".dlg"), f = (d) => `${DOW[d.getDay()]}, ${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}`, last = e.all ? add(e.e, -1) : e.e;
    const t = e.all ? (last > e.s ? `${f(e.s)} – ${f(last)}` : `${f(e.s)}, all day`) : `${f(e.s)}, ${time(e.s)} – ${same(e.s, e.e) ? "" : f(e.e) + ", "}${time(e.e)}`;
    const desc = (e.desc || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").trim().slice(0, 500);
    b.innerHTML = `<div class="box" style="--c:${e.cal.color}"><h3>${esc(e.t)}</h3><p class="t">${t}</p>${e.loc ? `<p>${esc(e.loc)}</p>` : ""}${desc ? `<p>${esc(desc)}</p>` : ""}<p>${esc(e.cal.name)}</p></div>`; b.hidden = false;
  }
}
function demo(t) {
  const [o, g, a] = [{ entity: "demo.outlook", name: "Outlook", color: PALETTE[0] }, { entity: "demo.google", name: "Google", color: PALETTE[1] }, { entity: "demo.apple", name: "Apple", color: PALETTE[2] }];
  const e = (cal, d, h, len, s, loc, all) => ({ cal, all: !!all, s: new Date(+add(t, d) + h * 36e5), e: all ? add(t, d + len) : new Date(+add(t, d) + (h + len) * 36e5), t: s, loc });
  return [e(o, 0, 8.5, .5, "Team standup", "Teams"), e(o, 0, 13, 1.5, "Quarterly planning", "Conference room B"), e(o, 0, 16.25, .75, "Vendor call", "Teams"), e(g, 0, 18, 1.5, "Gym"), e(a, 0, 20.5, 2.5, "Game night", "Mike's place"),
    e(g, 1, 0, 1, "Day off", "", true), e(g, 1, 12, 3, "Dinner at the folks'"), e(o, 2, 8.5, .5, "Team standup"), e(o, 2, 10, 1, "Candidate interview, second round", "Zoom"), e(a, 2, 17.5, 1, "Oil change"),
    e(g, 3, 9, 4, "Hiking", "North trail"), e(o, 4, 0, 3, "Out of office", "", true), e(g, 4, 7, 1, "Gym"), e(o, 5, 9, 1, "1:1"), e(o, 5, 11, 1, "Design review"), e(o, 5, 13, 1, "Budget"), e(o, 5, 14, 1, "Customer check-in"), e(o, 5, 15, 1, "Retro"), e(o, 5, 16, 1, "Wrap-up"), e(a, 5, 18, 1, "Haircut"),
    e(g, 9, 19, 2, "Basketball game", "Downtown arena"), e(o, 11, 9, 1, "Kickoff"), e(g, 14, 8, 1, "Dentist"), e(o, -3, 9, 1, "Review"), e(g, -8, 18, 1, "Gym")];
}
customElements.get("gunmetal-calendar") || customElements.define("gunmetal-calendar", GunmetalCalendar);
(window.customCards = window.customCards || []).push({ type: "gunmetal-calendar", name: "Gunmetal Calendar", description: "Full-screen wall calendar with swipeable week, month and agenda" });
