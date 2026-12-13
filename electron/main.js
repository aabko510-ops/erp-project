const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const db = require("./database");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "..", "index.html"));

  mainWindow.webContents.openDevTools();
}

app.whenReady().then(createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

function registerCrud(channel, type) {

  ipcMain.removeHandler("settings:get");
  ipcMain.removeHandler("settings:save");

  ipcMain.handle(`${channel}:get`, () => db.getAll(type));
  ipcMain.handle(`${channel}:save`, (e, item) => db.save(type, item));
  ipcMain.handle(`${channel}:delete`, (e, id) => db.remove(type, id));
}

/* BASIC DATA */
registerCrud("products", "products");
registerCrud("categories", "categories");
registerCrud("customers", "customers");
registerCrud("suppliers", "suppliers");
registerCrud("invoices", "invoices");
registerCrud("projects", "projects");
registerCrud("employees", "employees");
registerCrud("attendance", "attendance");
registerCrud("payrolls", "payrolls");
registerCrud("tools", "tools");
registerCrud("vehicles", "vehicles");
registerCrud("documents", "documents");
registerCrud("companies", "companies");
registerCrud("quotes", "quotes");
registerCrud("workOrders", "workOrders");
registerCrud("services", "services");
registerCrud("tenders", "tenders");
registerCrud("leads", "leads");
registerCrud("users", "users");

/* PURCHASES */
ipcMain.handle("purchases:get", () => db.getAll("purchases"));
ipcMain.handle("purchases:save", (e, item) => db.savePurchase(item));
ipcMain.handle("purchases:delete", (e, id) => db.remove("purchases", id));

/* STOCK MOVEMENTS */
ipcMain.handle("movements:get", () => db.getAll("movements"));
ipcMain.handle("movements:save", (e, item) => db.saveMovement(item));
ipcMain.handle("movements:delete", (e, id) => db.remove("movements", id));

/* CASH */
ipcMain.handle("cash:get", () => db.getAll("cashOps"));
ipcMain.handle("cash:save", (e, item) => db.save("cashOps", item));
ipcMain.handle("cash:delete", (e, id) => db.remove("cashOps", id));

/* BANK */
ipcMain.handle("bankAccounts:get", () => db.getAll("bankAccounts"));
ipcMain.handle("bankAccounts:save", (e, item) => db.save("bankAccounts", item));
ipcMain.handle("bankAccounts:delete", (e, id) => db.remove("bankAccounts", id));

ipcMain.handle("bankOps:get", () => db.getAll("bankOps"));
ipcMain.handle("bankOps:save", (e, item) => db.save("bankOps", item));
ipcMain.handle("bankOps:delete", (e, id) => db.remove("bankOps", id));

/* CHECKS */
ipcMain.handle("checks:get", () => db.getAll("checks"));
ipcMain.handle("checks:save", (e, item) => db.save("checks", item));
ipcMain.handle("checks:delete", (e, id) => db.remove("checks", id));
ipcMain.handle("checks:confirm", (e, id) => db.confirmCheck(id));

/* AUDIT */
ipcMain.handle("audit:get", () => db.getAll("auditLogs"));
ipcMain.handle("audit:save", (e, item) => {
  return db.save("auditLogs", {
    id: item.id || Date.now().toString(),
    date: item.date || new Date().toISOString(),
    ...item
  });
});

/* SETTINGS */
ipcMain.handle("settings:get", () => db.getSettings());
ipcMain.handle("settings:save", (e, settings) => db.saveSettings(settings));

/* FILES */
ipcMain.handle("files:openPath", async (e, filePath) => {
  return await shell.openPath(filePath);
});