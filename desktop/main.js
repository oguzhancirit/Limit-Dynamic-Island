// Limit Dynamic Island: masaüstü sürümü (Electron).
// Şeffaf, çerçevesiz bir pencere ekranın sağ kenarına yapışır ve hep üstte kalır.
// Fare panelin dışındayken tıklamalar alttaki pencerelere geçer.
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");

// Claude Code durum satırı betiğinin (scripts/statusline.sh) yazdığı dosya.
const USAGE_FILE = path.join(os.homedir(), ".claude", "limit-island", "usage.json");

const W = 460;
const H = 640;

let win = null;
let tray = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function bounds() {
  const area = screen.getPrimaryDisplay().workArea;
  return {
    x: Math.round(area.x + area.width - W),
    y: Math.round(area.y + (area.height - H) / 2),
    width: W,
    height: H,
  };
}

function createWindow() {
  win = new BrowserWindow({
    ...bounds(),
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    alwaysOnTop: true,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.setAlwaysOnTop(true, "floating");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });

  // Uygulama yalnızca kendi dosyalarını açar; dış bağlantılara gitmez.
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());

  win.loadFile(path.join(__dirname, "..", "index.html"));
  win.once("ready-to-show", () => win.showInactive());
}

function placeWindow() {
  if (win && !win.isDestroyed()) win.setBounds(bounds());
}

function createTray() {
  const file = process.platform === "darwin" ? "trayTemplate.png" : "tray-win.png";
  const icon = nativeImage.createFromPath(path.join(__dirname, file));
  if (process.platform === "darwin") icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip("Limit Dynamic Island");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Paneli yeniden konumla", click: placeWindow },
      { type: "separator" },
      { label: "Çık", click: () => app.quit() },
    ])
  );
}

// Claude masaüstü uygulamasının kendi kaydettiği kullanım geçmişi:
// { samples: [{ t, u: { fh: 5 saat %, sd: 7 gün % } }] }. Sıfırlanma zamanı içermez.
const DESKTOP_HISTORY = path.join(os.homedir(), "Library", "Application Support", "Claude", "plan-usage-history.json");

function readDesktopHistory() {
  try {
    const raw = JSON.parse(fs.readFileSync(DESKTOP_HISTORY, "utf8"));
    const s = Array.isArray(raw && raw.samples) ? raw.samples[raw.samples.length - 1] : null;
    if (!s || !s.u || !Number.isFinite(Number(s.t))) return null;
    const pick = (v) => (Number.isFinite(Number(v)) ? { pct: Number(v), reset: null } : null);
    const out = { five: pick(s.u.fh), week: pick(s.u.sd), at: Number(s.t), src: "desktop" };
    return out.five || out.week ? out : null;
  } catch (_) {
    return null;
  }
}

// Kaynaklardan hangisi daha yeniyse onu döndürür.
function readUsage() {
  return [readStatusLine(), readDesktopHistory(), webUsage]
    .filter(Boolean)
    .reduce((best, u) => (!best || u.at >= best.at ? u : best), null);
}

/* ---------- claude.ai'den kullanım çekme ----------
 * Kullanıcı panelin açtığı pencerede claude.ai'ye kendisi giriş yapar. Oturum yalnızca bu
 * uygulamanın kendi profilinde ("persist:claude") kalır; koda şifre, çerez ya da anahtar girmez.
 * Claude uygulamasının Kullanım ekranının okuduğu adresi okur: model çağrısı değildir,
 * token ya da limit harcamaz. */
const CLAUDE = "https://claude.ai";
const WEB_FILE = path.join(os.homedir(), ".claude", "limit-island", "web-usage.json");
let webUsage = null;
let webStatus = { connected: false, error: null, at: null };
let webTimer = null;
let loginWin = null;

const claudeSession = () => require("electron").session.fromPartition("persist:claude");

// Gündüz 3 dk; 00:00–01:30 15 dk; 01:30–03:00 30 dk; 03:00–08:00 60 dk. Dakika cinsinden.
function nextDelayMin(d = new Date()) {
  const m = d.getHours() * 60 + d.getMinutes();
  const bands = [[90, 15], [180, 30], [480, 60], [1440, 3]];
  const [end, every] = bands.find(([e]) => m < e);
  return Math.max(1, Math.min(every, end - m)); // bant sınırını atlama
}

function sendWebStatus() {
  if (win && !win.isDestroyed()) win.webContents.send("web-status", webStatus);
}

async function getOrgId(ses) {
  const [c] = await ses.cookies.get({ url: CLAUDE, name: "lastActiveOrg" });
  if (c && c.value) return c.value;
  const r = await ses.fetch(`${CLAUDE}/api/organizations`);
  if (!r.ok) throw Object.assign(new Error("org"), { status: r.status });
  const list = await r.json();
  const pick = list.find((o) => (o.capabilities || []).some((x) => /claude_(pro|max)/.test(x))) || list[0];
  return pick && pick.uuid;
}

function parseWindow(o) {
  if (!o || typeof o !== "object") return null;
  const pct = Number(o.utilization ?? o.used_percentage);
  if (!Number.isFinite(pct)) return null;
  const r = o.resets_at ?? o.resetsAt;
  const reset = typeof r === "number" ? (r < 1e12 ? r * 1000 : r) : r ? Date.parse(r) || null : null;
  return { pct, reset };
}

async function fetchWebUsage() {
  const ses = claudeSession();
  // Hiç giriş yapılmadıysa claude.ai'ye istek atma.
  if (!(await ses.cookies.get({ url: CLAUDE })).length) {
    webStatus = { connected: false, error: null, at: null };
    sendWebStatus();
    return webStatus;
  }
  try {
    const org = await getOrgId(ses);
    if (!org) throw Object.assign(new Error("org"), { status: 401 });
    const r = await ses.fetch(`${CLAUDE}/api/organizations/${org}/usage`);
    if (!r.ok) throw Object.assign(new Error("usage"), { status: r.status });
    const body = await r.json();
    const u = { five: parseWindow(body.five_hour), week: parseWindow(body.seven_day), at: Date.now(), src: "web" };
    if (!u.five && !u.week) throw Object.assign(new Error("format"), { status: 0 });
    webUsage = u;
    webStatus = { connected: true, error: null, at: u.at };
    try {
      fs.mkdirSync(path.dirname(WEB_FILE), { recursive: true });
      fs.writeFileSync(WEB_FILE, JSON.stringify(u));
    } catch (_) { /* yalnızca bilgi amaçlı */ }
    sendUsage();
  } catch (e) {
    const s = e && e.status;
    webStatus = {
      connected: !(s === 401 || s === 403),
      error: s === 401 || s === 403 ? "login" : s === 0 ? "format" : "network",
      at: webStatus.at,
    };
  }
  sendWebStatus();
  return webStatus;
}

function scheduleWeb() {
  clearTimeout(webTimer);
  webTimer = setTimeout(async () => {
    await fetchWebUsage();
    scheduleWeb();
  }, nextDelayMin() * 60e3);
}

function openLogin() {
  if (loginWin && !loginWin.isDestroyed()) return loginWin.focus();
  loginWin = new BrowserWindow({
    width: 480,
    height: 720,
    title: "Claude'a bağlan",
    webPreferences: { partition: "persist:claude", contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // Bazı giriş sayfaları "Electron" içeren tarayıcı kimliğini reddeder.
  const ua = loginWin.webContents.getUserAgent().replace(/\s(Electron|limit-dynamic-island)\/\S+/g, "");
  loginWin.webContents.setUserAgent(ua);
  loginWin.webContents.setWindowOpenHandler(({ url }) =>
    /^https:\/\/(claude\.ai|accounts\.google\.com|appleid\.apple\.com)\//.test(url)
      ? { action: "allow", overrideBrowserWindowOptions: { webPreferences: { partition: "persist:claude" } } }
      : { action: "deny" }
  );
  const check = async () => {
    const st = await fetchWebUsage();
    if (st.connected && !st.error && loginWin && !loginWin.isDestroyed()) loginWin.close();
  };
  loginWin.webContents.on("did-navigate", check);
  loginWin.webContents.on("did-navigate-in-page", check);
  loginWin.on("closed", () => { loginWin = null; scheduleWeb(); });
  loginWin.loadURL(`${CLAUDE}/login`);
}

async function disconnectWeb() {
  clearTimeout(webTimer);
  await claudeSession().clearStorageData();
  webUsage = null;
  webStatus = { connected: false, error: null, at: null };
  try { fs.unlinkSync(WEB_FILE); } catch (_) { /* yoksa sorun değil */ }
  sendWebStatus();
}

ipcMain.on("web-connect", openLogin);
ipcMain.on("web-disconnect", () => { disconnectWeb(); });
ipcMain.handle("web-status", () => webStatus);

// usage.json'dan yalnızca 5 saatlik ve haftalık limiti çıkarır; yoksa null.
function readStatusLine() {
  try {
    const raw = JSON.parse(fs.readFileSync(USAGE_FILE, "utf8"));
    const rl = raw && raw.rate_limits;
    if (!rl || typeof rl !== "object") return null;
    const pick = (w) =>
      w && Number.isFinite(Number(w.used_percentage))
        ? { pct: Number(w.used_percentage), reset: Number(w.resets_at) * 1000 || null }
        : null;
    const out = { five: pick(rl.five_hour), week: pick(rl.seven_day), at: fs.statSync(USAGE_FILE).mtimeMs };
    return out.five || out.week ? out : null;
  } catch (_) {
    return null; // dosya yok ya da yarım yazılmış
  }
}

function sendUsage() {
  const u = readUsage();
  if (u && win && !win.isDestroyed()) win.webContents.send("usage", u);
}

ipcMain.handle("get-usage", () => readUsage());

ipcMain.on("ignore-mouse", (_e, ignore) => {
  if (win && !win.isDestroyed()) win.setIgnoreMouseEvents(!!ignore, { forward: true });
});

ipcMain.handle("get-login", () => app.getLoginItemSettings().openAtLogin);
ipcMain.on("set-login", (_e, on) => {
  app.setLoginItemSettings({ openAtLogin: !!on, openAsHidden: true });
});
ipcMain.on("quit", () => app.quit());

app.on("second-instance", () => placeWindow());

app.whenReady().then(() => {
  if (process.platform === "darwin" && app.dock) app.dock.hide();
  createWindow();
  createTray();
  screen.on("display-metrics-changed", placeWindow);
  screen.on("display-added", placeWindow);
  screen.on("display-removed", placeWindow);
  // Dosya henüz yoksa da çalışır; değişince panele yeni değerleri gönderir.
  fs.watchFile(USAGE_FILE, { interval: 3000 }, sendUsage);
  fs.watchFile(DESKTOP_HISTORY, { interval: 5000 }, sendUsage);
  // Daha önce bağlanıldıysa hemen çek, sonra saate göre yavaşlayan aralıklarla devam et.
  fetchWebUsage().finally(scheduleWeb);
  require("electron").powerMonitor.on("resume", () => fetchWebUsage().finally(scheduleWeb));
});

app.on("window-all-closed", () => app.quit());
