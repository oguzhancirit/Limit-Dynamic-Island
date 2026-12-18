/* Limit Dynamic Island
 * Claude 5 saatlik limit, haftalık limit ve Claude Duet kredisi için kenar paneli.
 * Claude bu değerleri dışarıya bir API ile açmıyor; değerler elle girilir ve
 * yalnızca bu cihazda (localStorage) saklanır. Ağ isteği yapılmaz.
 */
(() => {
  "use strict";

  const STORE_KEY = "limit-dynamic-island:v3";
  const HOUR = 3600e3;
  const DAY = 24 * HOUR;
  const desktop = window.desktop || null;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const stage = $("#stage");
  const ringsEl = $("#rings");

  /* ---------- Zaman yardımcıları ---------- */
  function nextMonday22(from = new Date()) {
    const d = new Date(from);
    d.setHours(22, 0, 0, 0);
    const add = (8 - d.getDay()) % 7;
    d.setDate(d.getDate() + add);
    if (d <= from) d.setDate(d.getDate() + 7);
    return d.getTime();
  }

  const fmtTime = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const fmtDay = new Intl.DateTimeFormat("tr-TR", { weekday: "short" });
  const fmtDate = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });

  function fmtWhen(ts) {
    if (!ts) return "İlk mesajla";
    const d = new Date(ts);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return fmtTime.format(d);
    if (ts - now.getTime() < 6 * DAY) return `${fmtDay.format(d)} ${fmtTime.format(d)}`;
    return fmtDate.format(d);
  }

  function toLocalInput(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function fromLocalInput(v) {
    if (!v) return null;
    const t = new Date(v).getTime();
    return Number.isFinite(t) ? t : null;
  }

  const pct = (n) => `%${Math.round(n)}`;
  function usd(n) {
    const v = Math.max(0, Number(n) || 0);
    return v >= 100 || Number.isInteger(v) ? `$${Math.round(v)}` : `$${v.toFixed(2)}`;
  }
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* ---------- Durum ---------- */
  function defaults() {
    const now = Date.now();
    return {
      mode: "demo",
      ringShow: "used",
      pinned: false,
      login: "off",
      manual: {
        fivePct: 0,
        fiveReset: null,
        weekPct: 0,
        weekReset: nextMonday22(),
        duetSpent: 0,
        duetLimit: 500,
        duetReset: nextMonday22(),
      },
      demoBase: now,
    };
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY));
      if (raw && typeof raw === "object") {
        const d = defaults();
        return { ...d, ...raw, manual: { ...d.manual, ...(raw.manual || {}) } };
      }
    } catch (_) { /* bozuk kayıt: varsayılana dön */ }
    return defaults();
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) { /* depolama kapalı */ }
  }

  let state = load();

  /* Sıfırlanma zamanı geçen limitleri sıfırla */
  function rollResets() {
    const m = state.manual;
    const now = Date.now();
    let changed = false;
    if (m.fiveReset && m.fiveReset <= now) {
      m.fivePct = 0;
      m.fiveReset = null; // yeni 5 saatlik pencere ilk mesajla başlar
      changed = true;
    }
    for (const [key, val] of [["weekReset", "weekPct"], ["duetReset", "duetSpent"]]) {
      if (m[key] && m[key] <= now) {
        while (m[key] <= now) m[key] += 7 * DAY;
        m[val] = 0;
        changed = true;
      }
    }
    if (changed) save();
  }

  function data() {
    if (state.mode === "demo") {
      const now = Date.now();
      return {
        fivePct: 21, fiveReset: now + 2 * HOUR + 13 * 60e3,
        weekPct: 73, weekReset: nextMonday22(),
        duetSpent: 260, duetLimit: 500, duetReset: nextMonday22(),
      };
    }
    return state.manual;
  }

  /* ---------- Halkalar ---------- */
  const RINGS = [
    {
      id: "five",
      title: "Claude / 5 hours",
      color: "#b18cff",
      icon: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9.5 2.5h5"/>',
    },
    {
      id: "week",
      title: "Claude / Weekly",
      color: "#5ea8ff",
      icon: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    },
    {
      id: "duet",
      title: "Claude / Duet",
      color: "#3ddc97",
      icon: '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
    },
  ];
  // %80 kullanılınca turuncu, %10 ya da daha az kalınca kırmızı
  const WARN = "#e8845c";
  const DANGER = "#ff453a";
  const level = (used) => (used >= 90 ? "danger" : used >= 80 ? "warn" : "ok");

  const RING_Y = [192, 284, 376]; // halka merkezleri (sahneye göre)
  const R = 22;
  const C = 2 * Math.PI * R;

  function info(id) {
    const d = data();
    if (id === "five") {
      const u = clamp(Number(d.fivePct) || 0, 0, 100);
      return { used: u, a: pct(u), aL: "Kullanıldı", b: pct(100 - u), bL: "Kalan", when: fmtWhen(d.fiveReset), money: pct(u) };
    }
    if (id === "week") {
      const u = clamp(Number(d.weekPct) || 0, 0, 100);
      return { used: u, a: pct(u), aL: "Kullanıldı", b: pct(100 - u), bL: "Kalan", when: fmtWhen(d.weekReset), money: pct(u) };
    }
    const lim = Math.max(1, Number(d.duetLimit) || 1);
    const sp = clamp(Number(d.duetSpent) || 0, 0, lim);
    const u = (sp / lim) * 100;
    return { used: u, a: usd(sp), aL: "Harcanan", b: usd(lim - sp), bL: "Kalan", when: fmtWhen(d.duetReset), money: usd(sp) };
  }

  function buildRings() {
    ringsEl.innerHTML = "";
    RINGS.forEach((r, i) => {
      const b = document.createElement("button");
      b.className = "ring";
      b.dataset.id = r.id;
      b.style.top = `${RING_Y[i] - 26 - 140}px`;
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = `
        <span class="gauge">
          <svg class="arc" viewBox="0 0 52 52" aria-hidden="true">
            <circle class="track" cx="26" cy="26" r="${R}" fill="none" stroke-width="4"/>
            <circle class="bar" cx="26" cy="26" r="${R}" fill="none" stroke-width="4" stroke-linecap="round"
              stroke="${r.color}" stroke-dasharray="${C}" stroke-dashoffset="${C}"/>
          </svg>
          <svg class="icon" viewBox="0 0 24 24" stroke="${r.color}" aria-hidden="true">${r.icon}</svg>
        </span>
        <span class="val"></span>`;
      b.addEventListener("click", () => toggleCard(r.id));
      ringsEl.appendChild(b);
    });
  }

  function renderRings() {
    RINGS.forEach((r) => {
      const el = ringsEl.querySelector(`[data-id="${r.id}"]`);
      const x = info(r.id);
      const shown = state.ringShow === "left" ? 100 - x.used : x.used;
      const label = state.ringShow === "left" ? pct(100 - x.used) : state.ringShow === "money" ? x.money : pct(x.used);
      el.querySelector(".bar").setAttribute("stroke-dashoffset", String(C * (1 - shown / 100)));
      el.querySelector(".val").textContent = label;
      const lvl = level(x.used);
      const col = lvl === "danger" ? DANGER : lvl === "warn" ? WARN : r.color;
      el.dataset.level = lvl;
      el.querySelector(".bar").setAttribute("stroke", col);
      el.querySelector(".icon").setAttribute("stroke", col);
      el.setAttribute("aria-label", `${r.title}: ${label}${lvl === "danger" ? ", az kaldı" : lvl === "warn" ? ", %80 geçti" : ""}`);
      el.setAttribute("aria-pressed", String(stage.dataset.state === "card" && cardId === r.id));
    });
  }

  /* ---------- Kart ---------- */
  let cardId = null;

  function renderCard() {
    if (!cardId) return;
    const r = RINGS.find((x) => x.id === cardId);
    const x = info(cardId);
    const i = RINGS.indexOf(r);
    stage.style.setProperty("--card-y", `${RING_Y[i] - 52}px`);
    const [brand, rest] = r.title.split(" / ");
    const t = $("#cardTitle");
    t.innerHTML = '<span class="brand"></span><span class="sep"> / </span><span class="rest"></span>';
    t.querySelector(".brand").textContent = brand;
    t.querySelector(".rest").textContent = rest;
    $("#spent").textContent = x.a;
    $("#spentLabel").textContent = x.aL;
    $("#left").textContent = x.b;
    $("#leftLabel").textContent = x.bL;
    $("#when").textContent = x.when;
    $("#card").dataset.level = level(x.used);
    const pin = $("#pin");
    pin.setAttribute("aria-pressed", String(!!state.pinned));
    pin.setAttribute("aria-label", state.pinned ? "Sabitlemeyi kaldır" : "Paneli açık tut");
  }

  function toggleCard(id) {
    if (stage.dataset.state === "card" && cardId === id) {
      setState("open");
      return;
    }
    cardId = id;
    renderCard();
    setState("card");
  }

  /* ---------- Durum makinesi ---------- */
  let backTo = "open";

  function setState(s) {
    stage.dataset.state = s;
    $("#dot").setAttribute("aria-expanded", String(s !== "closed"));
    $("#gear").setAttribute("aria-expanded", String(s === "settings"));
    if (s !== "closed") document.body.classList.add("used");
    renderRings();
    if (s === "closed" && desktop) desktop.setIgnore(true);
  }

  function open() {
    if (stage.dataset.state === "closed") setState(state.pinned && cardId ? "card" : "open");
  }

  function close() {
    if (state.pinned || stage.dataset.state === "settings") return;
    setState("closed");
  }

  /* Fare panelden çıkınca kısa bir süre sonra kapan */
  let leaveTimer = 0;
  let inside = false;

  function setInside(v) {
    if (v === inside) return;
    inside = v;
    if (desktop) desktop.setIgnore(!v);
    clearTimeout(leaveTimer);
    if (!v) leaveTimer = setTimeout(close, 700);
  }

  function isHit(el) {
    return !!(el && el.closest && el.closest(".dot, .rings, .card, .gear, .settings"));
  }

  document.addEventListener("mousemove", (e) => {
    const hit = isHit(e.target) && getComputedStyle(e.target.closest(".dot, .rings, .card, .gear, .settings")).pointerEvents !== "none";
    setInside(hit);
  });
  document.addEventListener("mouseleave", () => setInside(false));

  // Dokunmatik ekranda boş yere dokununca kapan
  document.addEventListener("pointerdown", (e) => {
    if (isHit(e.target) || stage.dataset.state === "settings") return;
    close();
  });

  $("#dot").addEventListener("mouseenter", open);
  $("#dot").addEventListener("click", open);
  $("#dot").addEventListener("focus", open);

  $("#pin").addEventListener("click", () => {
    state.pinned = !state.pinned;
    save();
    renderCard();
  });

  $("#gear").addEventListener("click", () => {
    if (stage.dataset.state === "settings") return closeSettings();
    backTo = stage.dataset.state === "card" ? "card" : "open";
    openSettings();
  });
  $("#close").addEventListener("click", () => closeSettings());

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (stage.dataset.state === "settings") closeSettings();
    else if (stage.dataset.state === "card") setState("open");
    else { state.pinned = false; save(); setState("closed"); }
  });

  /* ---------- Ayarlar ---------- */
  let draft = null;

  const DESC = {
    demo: "Demo modunda örnek değerler görünür. Kendi limitlerini görmek için Limitler sekmesinden değerleri gir; kaydedince Manuel moda geçer.",
    manual: "Değerleri sen giriyorsun. Sıfırlanma zamanı gelince halka kendiliğinden sıfırlanır. Claude bu verileri dışarıya açmadığı için otomatik çekilemiyor.",
  };

  function paintSeg(seg) {
    const key = seg.dataset.key;
    const btns = $$("button", seg);
    const idx = Math.max(0, btns.findIndex((b) => b.dataset.v === draft[key]));
    seg.style.setProperty("--n", String(btns.length));
    seg.style.setProperty("--i", String(idx));
    btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
    if (key === "mode") $("#desc").textContent = DESC[draft.mode] || "";
  }

  $$(".seg").forEach((seg) => {
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || !draft) return;
      draft[seg.dataset.key] = b.dataset.v;
      paintSeg(seg);
    });
  });

  function showTab(name) {
    $$(".tab").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === name)));
    $$(".pane").forEach((p) => { p.hidden = p.dataset.pane !== name; });
  }
  $$(".tab").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));

  const FIELDS = ["fivePct", "fiveReset", "weekPct", "weekReset", "duetSpent", "duetLimit", "duetReset"];
  let limitsTouched = false;

  function fillLimits() {
    const m = state.mode === "demo" ? data() : state.manual;
    FIELDS.forEach((f) => {
      const el = $(`#${f}`);
      el.value = f.endsWith("Reset") ? toLocalInput(m[f]) : String(m[f] ?? "");
    });
    limitsTouched = false;
  }
  FIELDS.forEach((f) => $(`#${f}`).addEventListener("input", () => { limitsTouched = true; }));

  async function openSettings() {
    draft = { mode: state.mode, ringShow: state.ringShow, login: state.login };
    if (desktop && desktop.getLogin) {
      try { draft.login = (await desktop.getLogin()) ? "on" : "off"; } catch (_) { /* yok say */ }
    }
    $$(".seg").forEach(paintSeg);
    fillLimits();
    showTab("panel");
    setState("settings");
  }

  function closeSettings() {
    draft = null;
    setState(backTo === "card" && cardId ? "card" : "open");
  }

  $("#save").addEventListener("click", () => {
    if (!draft) return;
    state.ringShow = draft.ringShow;
    state.mode = draft.mode;

    if (limitsTouched) {
      const num = (id, max) => {
        const v = parseFloat($(`#${id}`).value);
        return Number.isFinite(v) ? clamp(v, 0, max) : 0;
      };
      state.manual = {
        fivePct: num("fivePct", 100),
        fiveReset: fromLocalInput($("#fiveReset").value),
        weekPct: num("weekPct", 100),
        weekReset: fromLocalInput($("#weekReset").value) || nextMonday22(),
        duetSpent: num("duetSpent", 1e6),
        duetLimit: Math.max(1, num("duetLimit", 1e6)),
        duetReset: fromLocalInput($("#duetReset").value) || nextMonday22(),
      };
      state.mode = "manual";
    }

    if (desktop && desktop.setLogin && draft.login !== state.login) {
      try { desktop.setLogin(draft.login === "on"); } catch (_) { /* yok say */ }
    }
    state.login = draft.login;

    rollResets();
    save();
    toast("Kaydedildi");
    closeSettings();
    renderCard();
  });

  /* ---------- Bildirim ---------- */
  let toastEl = null;
  let toastTimer = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      stage.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1600);
  }

  /* ---------- Başlat ---------- */
  if (desktop) {
    document.body.classList.add("desktop");
    desktop.setIgnore(true);
  }

  buildRings();
  rollResets();
  setState("closed");
  if (state.pinned) { cardId = cardId || "five"; renderCard(); setState("card"); }

  setInterval(() => {
    rollResets();
    renderRings();
    renderCard();
  }, 30e3);

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
