// Sayfaya yalnızca bu dört işlevi açar.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  setIgnore: (ignore) => ipcRenderer.send("ignore-mouse", !!ignore),
  getLogin: () => ipcRenderer.invoke("get-login"),
  setLogin: (on) => ipcRenderer.send("set-login", !!on),
  quit: () => ipcRenderer.send("quit"),
});
