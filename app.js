/* Claude Limit Widget
 * Ekran kenarındaki beyaz nokta -> halkalı dikey panel -> Harcanan / Kalan kartı.
 * Veri sadece bu tarayıcının localStorage'ında tutulur; hiçbir ağ isteği yapılmaz.
 */
(() => {
  "use strict";

  const STORE_KEY = "claude-limit-widget:v1";
  const DAY = 24 * 60 * 60 * 1000;

  const DEFAULTS = {
    demo: true,
    tokensUsed: 1460000,
    tokensBudget: 2000000,
    tokensCost: 0,
    weekSpent: 365,
    weekLimit: 500,
    daySpent: 39,
    dayLimit: 75,
    resetAt: nextMonday22().toISOString(),
    pinned: null,
  };

  const RINGS = [
    {
      id: "tokens",
      title: "Claude token · bugün",
      color: "#b18cff",
      icon: '<path d="M12 3l7.5 4.3v9.4L12 21l-7.5-4.3V7.3z"/><path d="M12 12l7.5-4.7M12 12v9M12 12L4.5 7.3"/>',
      pct: (s) => s.tokensUsed / s.tokensBudget,
      spent: (s) => fmtTokens(s.tokensUsed),
      left: (s) => fmtTokens(Math.max(0, s.tokensBudget - s.tokensUsed)),
      labels: ["Kullanılan", "Kalan"],
      sub: (s) => (s.tokensCost > 0 ? `Tahmini maliyet ${fmtUsd(s.tokensCost)} · hedef ${fmtTokens(s.tokensBudget)}` : `Günlük hedef ${fmtTokens(s.tokensBudget)}`),
    },
    {
      id: "week",
      title: "Duet kredisi · bu hafta",
      color: "#ff5f6d",
      icon: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
      pct: (s) => s.weekSpent / s.weekLimit,
      spent: (s) => fmtUsd(s.weekSpent),
      left: (s) => fmtUsd(Math.max(0, s.weekLimit - s.weekSpent)),
      labels: ["Harcanan", "Kalan"],
      sub: (s) => `Limit ${fmtUsd(s.weekLimit)} · sıfırlanma ${fmtDate(s.resetAt)}`,
    },
    {
      id: "day",
      title: "Duet kredisi · 24 saat",
      color: "#3ddc97",
      icon: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
      pct: (s) => s.daySpent / s.dayLimit,
      spent: (s) => fmtUsd(s.daySpent),
      left: (s) => fmtUsd(Math.max(0, s.dayLimit - s.daySpent)),
      labels: ["Harcanan", "Kalan"],
      sub: (s) => `24 saatlik limit ${fmtUsd(s.dayLimit)}`,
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
  function fmtTokens(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(Math.round(n));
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
  function todayKey() {
    const d = new Date();
    const p = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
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

  // Haftalık sıfırlanma zamanı geçtiyse harcamayı sıfırla
  function rollWeek() {
    let reset = new Date(state.resetAt);
    if (isNaN(reset)) reset = nextMonday22();
    let rolled = false;
    while (reset <= new Date()) {
      reset = new Date(reset.getTime() + 7 * DAY);
      rolled = true;
    }
    state.resetAt = reset.toISOString();
    if (rolled) {
      state.weekSpent = 0;
      save();
      toast("Haftalık Duet kredisi sıfırlandı");
    }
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
        <span class="pct">0%</span>`;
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
      el.querySelector(".pct").textContent = Math.round(p * 100) + "%";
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
  const FIELDS = ["tokensUsed", "tokensBudget", "tokensCost", "weekSpent", "weekLimit", "daySpent", "dayLimit"];

  gear.addEventListener("click", () => {
    for (const f of FIELDS) form.elements[f].value = state[f];
    form.elements.resetAt.value = toLocalInput(state.resetAt);
    dialog.showModal();
  });

  dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "save") return;
    for (const f of FIELDS) state[f] = num(form.elements[f].value, state[f]);
    state.tokensBudget = Math.max(1, state.tokensBudget);
    state.weekLimit = Math.max(1, state.weekLimit);
    state.dayLimit = Math.max(1, state.dayLimit);
    const r = new Date(form.elements.resetAt.value);
    if (!isNaN(r)) state.resetAt = r.toISOString();
    state.demo = false;
    save();
    rollWeek();
    paint();
    toast("Kaydedildi");
  });

  $("reset").addEventListener("click", () => {
    state = { ...DEFAULTS, resetAt: nextMonday22().toISOString() };
    save();
    dialog.close("cancel");
    paint();
    toast("Örnek değerlere dönüldü");
  });

  // ccusage `daily --json` çıktısını içe aktar (Claude Code'un yerel kayıtları)
  $("importFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const rows = Array.isArray(data) ? data : data.daily || data.data || [];
      if (!rows.length) throw new Error("boş");
      const today = todayKey();
      const row = rows.find((x) => (x.date || x.day || "").startsWith(today)) || rows[rows.length - 1];
      const tokens = num(row.totalTokens, NaN) ||
        ["inputTokens", "outputTokens", "cacheCreationTokens", "cacheReadTokens"].reduce((a, k) => a + num(row[k], 0), 0);
      const cost = num(row.totalCost ?? row.costUSD ?? row.cost, 0);
      form.elements.tokensUsed.value = Math.round(tokens);
      form.elements.tokensCost.value = cost.toFixed(2);
      toast(`İçe aktarıldı: ${row.date || "son gün"} · ${fmtTokens(tokens)} token`);
    } catch {
      toast("Dosya okunamadı. ccusage daily --json çıktısını seç");
    } finally {
      e.target.value = "";
    }
  });

  // ---------- başlat ----------
  buildRings();
  rollWeek();
  paint();
  setInterval(() => { rollWeek(); paint(); }, 60 * 1000);
  window.addEventListener("resize", () => selected && placeCard(selected));

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
