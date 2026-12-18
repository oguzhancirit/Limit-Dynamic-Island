/* Claude Limit Widget
 * Ekran kenarındaki beyaz nokta -> halkalı dikey panel -> Harcanan / Kalan kartı.
 * Veri sadece bu tarayıcının localStorage'ında tutulur; hiçbir ağ isteği yapılmaz.
 */
(() => {
  "use strict";

  const STORE_KEY = "claude-limit-widget:v2";
  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * 60 * 60 * 1000;

  const DEFAULTS = {
    demo: true,
    fivePct: 21,
    fiveReset: new Date(Date.now() + 3 * HOUR).toISOString(),
    weekPct: 73,
    weekReset: nextMonday22().toISOString(),
    duetSpent: 260,
    duetLimit: 500,
    duetReset: nextMonday22().toISOString(),
    pinned: null,
  };

  const pctText = (p) => "%" + Math.round(p);

  const RINGS = [
    {
      id: "five",
      title: "Claude · 5 saatlik limit",
      color: "#b18cff",
      icon: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9.5 2.5h5"/>',
      pct: (s) => s.fivePct / 100,
      spent: (s) => pctText(s.fivePct),
      left: (s) => pctText(Math.max(0, 100 - s.fivePct)),
      labels: ["Kullanılan", "Kalan"],
      sub: (s) => (s.fiveReset ? `Sıfırlanma ${fmtDate(s.fiveReset)}` : "Sıfırlandı · yeni pencere ilk mesajla başlar"),
    },
    {
      id: "week",
      title: "Claude · haftalık limit",
      color: "#ff5f6d",
      icon: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
      pct: (s) => s.weekPct / 100,
      spent: (s) => pctText(s.weekPct),
      left: (s) => pctText(Math.max(0, 100 - s.weekPct)),
      labels: ["Kullanılan", "Kalan"],
      sub: (s) => `Sıfırlanma ${fmtDate(s.weekReset)}`,
    },
    {
      id: "duet",
      title: "Claude Duet kredisi",
      color: "#3ddc97",
      icon: '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
      pct: (s) => s.duetSpent / s.duetLimit,
      spent: (s) => fmtUsd(s.duetSpent),
      left: (s) => fmtUsd(Math.max(0, s.duetLimit - s.duetSpent)),
      labels: ["Harcanan", "Kalan"],
      sub: (s) => `Limit ${fmtUsd(s.duetLimit)} · sıfırlanma ${fmtDate(s.duetReset)}`,
    },
  ];

  // ---------- durum ----------
  let state = load();
  let selected = null;

  const $ = (id) => document.getElementById(id);
  const dock = $("dock"), dot = $("dot"), rail = $("rail"), ringsEl = $("rings");
  const card = $("card"), pin = $("pin"), gear = $("gear");
  const dialog = $("settings"), form = $("form");

  // ---------- yardımcılar ----------
  function nextMonday22(from = new Date()) {
    const d = new Date(from);
    d.setHours(22, 0, 0, 0);
    const add = (8 - d.getDay()) % 7; // Pazartesi = 1
    d.setDate(d.getDate() + add);
    if (d <= from) d.setDate(d.getDate() + 7);
    return d;
  }
  function num(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }
  function fmtUsd(n) {
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "—";
    return d.toLocaleString("tr-TR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function toLocalInput(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const p = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 400); }, 2400);
  }

  // ---------- kayıt ----------
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      return raw ? { ...DEFAULTS, ...raw } : { ...DEFAULTS };
    } catch {
      return { ...DEFAULTS };
    }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* depolama kapalıysa sadece bu oturumda tutulur */ }
  }

  // Sıfırlanma zamanı geçen limitleri sıfırla
  function rollResets() {
    const now = new Date();
    const done = [];
    const fr = state.fiveReset && new Date(state.fiveReset);
    if (fr && !isNaN(fr) && fr <= now) {
      state.fivePct = 0;
      state.fiveReset = null; // yeni 5 saatlik pencere ilk mesajla başlar
      done.push("5 saatlik");
    }
    for (const [k, v, name] of [["weekReset", "weekPct", "Haftalık"], ["duetReset", "duetSpent", "Duet"]]) {
      let r = new Date(state[k]);
      if (isNaN(r)) r = nextMonday22();
      let rolled = false;
      while (r <= now) { r = new Date(r.getTime() + 7 * DAY); rolled = true; }
      state[k] = r.toISOString();
      if (rolled) { state[v] = 0; done.push(name); }
    }
    if (done.length) { save(); toast(done.join(", ") + " limit sıfırlandı"); }
  }

  // ---------- çizim ----------
  const R = 19, C = 2 * Math.PI * R;

  function buildRings() {
    ringsEl.innerHTML = "";
    for (const r of RINGS) {
      const b = document.createElement("button");
      b.className = "ring";
      b.dataset.id = r.id;
      b.style.setProperty("--c", r.color);
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = `
        <svg class="gauge" viewBox="0 0 46 46" aria-hidden="true">
          <circle class="track" cx="23" cy="23" r="${R}" fill="none" stroke-width="3.2"/>
          <circle class="bar" cx="23" cy="23" r="${R}" fill="none" stroke-width="3.2"
            stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 23 23)"/>
          <g class="icon" transform="translate(13 13) scale(.833)">${r.icon}</g>
        </svg>
        <span class="pct">%0</span>`;
      b.addEventListener("click", (e) => { e.stopPropagation(); select(r.id); });
      ringsEl.appendChild(b);
    }
  }

  function paint() {
    for (const r of RINGS) {
      const el = ringsEl.querySelector(`[data-id="${r.id}"]`);
      const p = Math.max(0, Math.min(1, r.pct(state) || 0));
      const open = dock.dataset.open === "true";
      el.querySelector(".bar").setAttribute("stroke-dashoffset", open ? C * (1 - p) : C);
      el.querySelector(".pct").textContent = "%" + Math.round(p * 100);
      el.setAttribute("aria-label", `${r.title}: yüzde ${Math.round(p * 100)}`);
    }
    if (selected) fillCard(selected);
  }

  function fillCard(id) {
    const r = RINGS.find((x) => x.id === id);
    $("cardTitle").textContent = r.title + (state.demo ? " · örnek" : "");
    $("spent").textContent = r.spent(state);
    $("left").textContent = r.left(state);
    $("spentLabel").textContent = r.labels[0];
    $("leftLabel").textContent = r.labels[1];
    $("cardSub").textContent = r.sub(state);
    card.style.setProperty("--accent", r.color);
    pin.setAttribute("aria-pressed", String(state.pinned === id));
  }

  function placeCard(id) {
    const el = ringsEl.querySelector(`[data-id="${id}"]`);
    const gauge = el.querySelector(".gauge");
    const top = rail.offsetTop + el.offsetTop + gauge.offsetHeight / 2 - card.offsetHeight / 2;
    card.style.top = top + "px";
  }

  // ---------- etkileşim ----------
  function open() {
    dock.dataset.open = "true";
    dot.setAttribute("aria-expanded", "true");
    document.body.classList.add("used");
    paint();
    if (state.pinned) select(state.pinned);
  }
  function close() {
    if (dialog.open) return;
    dock.dataset.open = "false";
    dot.setAttribute("aria-expanded", "false");
    hideCard();
    paint();
  }
  function select(id) {
    if (selected === id && !card.hidden && state.pinned !== id) { hideCard(); return; }
    selected = id;
    ringsEl.querySelectorAll(".ring").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
    fillCard(id);
    card.hidden = false;
    placeCard(id);
    requestAnimationFrame(() => card.classList.add("show"));
  }
  function hideCard() {
    selected = null;
    ringsEl.querySelectorAll(".ring").forEach((b) => b.setAttribute("aria-pressed", "false"));
    card.classList.remove("show");
    setTimeout(() => { if (!selected) card.hidden = true; }, 300);
  }

  dot.addEventListener("click", (e) => { e.stopPropagation(); open(); });
  dot.addEventListener("mouseenter", open);
  dock.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  pin.addEventListener("click", () => {
    state.pinned = state.pinned === selected ? null : selected;
    save();
    pin.setAttribute("aria-pressed", String(state.pinned === selected));
  });

  // ---------- ayarlar ----------
  const FIELDS = ["fivePct", "weekPct", "duetSpent", "duetLimit"];
  const DATES = ["fiveReset", "weekReset", "duetReset"];

  gear.addEventListener("click", () => {
    for (const f of FIELDS) form.elements[f].value = state[f];
    for (const f of DATES) form.elements[f].value = state[f] ? toLocalInput(state[f]) : "";
    dialog.showModal();
  });

  dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "save") return;
    for (const f of FIELDS) state[f] = num(form.elements[f].value, state[f]);
    state.fivePct = Math.min(100, state.fivePct);
    state.weekPct = Math.min(100, state.weekPct);
    state.duetLimit = Math.max(1, state.duetLimit);
    for (const f of DATES) {
      const d = new Date(form.elements[f].value);
      state[f] = isNaN(d) ? (f === "fiveReset" ? null : state[f]) : d.toISOString();
    }
    state.demo = false;
    save();
    rollResets();
    paint();
    toast("Kaydedildi");
  });

  $("reset").addEventListener("click", () => {
    state = { ...DEFAULTS, weekReset: nextMonday22().toISOString(), duetReset: nextMonday22().toISOString() };
    save();
    dialog.close("cancel");
    paint();
    toast("Örnek değerlere dönüldü");
  });

  // ---------- başlat ----------
  buildRings();
  rollResets();
  paint();
  setInterval(() => { rollResets(); paint(); }, 60 * 1000);
  window.addEventListener("resize", () => selected && placeCard(selected));

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
