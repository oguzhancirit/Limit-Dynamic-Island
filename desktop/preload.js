// Sayfaya yalnızca bu işlevleri açar.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  setIgnore: (ignore) => ipcRenderer.send("ignore-mouse", !!ignore),
  getLogin: () => ipcRenderer.invoke("get-login"),
  setLogin: (on) => ipcRenderer.send("set-login", !!on),
  quit: () => ipcRenderer.send("quit"),
  getUsage: () => ipcRenderer.invoke("get-usage"),
  onUsage: (cb) => ipcRenderer.on("usage", (_e, u) => cb(u)),
  webConnect: () => ipcRenderer.send("web-connect"),
  webDisconnect: () => ipcRenderer.send("web-disconnect"),
  getWebStatus: () => ipcRenderer.invoke("web-status"),
  onWebStatus: (cb) => ipcRenderer.on("web-status", (_e, s) => cb(s)),
});
