// Limit Dynamic Island: masaüstü sürümü (Electron).
// Şeffaf, çerçevesiz bir pencere ekranın sağ kenarına yapışır ve hep üstte kalır.
// Fare panelin dışındayken tıklamalar alttaki pencerelere geçer.
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require("electron");
const path = require("path");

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
});

app.on("window-all-closed", () => app.quit());
