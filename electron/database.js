const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const backupDir = path.join(dataDir, "backups");

const MAX_BACKUPS_PER_FILE = 20;

/* =============================================
إنشاء مجلدات البيانات والنسخ الاحتياطية
============================================= */

fs.mkdirSync(dataDir, { recursive: true });

if (fs.existsSync(backupDir)) {
  const backupStat = fs.statSync(backupDir);

  if (!backupStat.isDirectory()) {
    const renamedPath =
      backupDir + "-old-" + Date.now();

    fs.renameSync(backupDir, renamedPath);

    console.warn(
      "تم تغيير اسم الملف الذي كان يمنع إنشاء مجلد النسخ الاحتياطية:",
      renamedPath
    );
  }
}

fs.mkdirSync(backupDir, { recursive: true });

/* =============================================
ملفات قاعدة البيانات
============================================= */

const files = {
  products: path.join(dataDir, "products.json"),
  categories: path.join(dataDir, "categories.json"),
  movements: path.join(dataDir, "movements.json"),

  customers: path.join(dataDir, "customers.json"),
  suppliers: path.join(dataDir, "suppliers.json"),

  purchases: path.join(dataDir, "purchases.json"),
  invoices: path.join(dataDir, "invoices.json"),
  quotes: path.join(dataDir, "quotes.json"),

  projects: path.join(dataDir, "projects.json"),
  workOrders: path.join(dataDir, "workOrders.json"),
  services: path.join(dataDir, "services.json"),

  cashOps: path.join(dataDir, "cashOps.json"),
  bankAccounts: path.join(dataDir, "bankAccounts.json"),
  bankOps: path.join(dataDir, "bankOps.json"),
  checks: path.join(dataDir, "checks.json"),

  employees: path.join(dataDir, "employees.json"),
  attendance: path.join(dataDir, "attendance.json"),
  payrolls: path.join(dataDir, "payrolls.json"),

  tools: path.join(dataDir, "tools.json"),
  vehicles: path.join(dataDir, "vehicles.json"),
  documents: path.join(dataDir, "documents.json"),

  tenders: path.join(dataDir, "tenders.json"),
  leads: path.join(dataDir, "leads.json"),
  users: path.join(dataDir, "users.json"),

  auditLogs: path.join(dataDir, "auditLogs.json"),
  companies: path.join(dataDir, "companies.json"),

  settings: path.join(dataDir, "settings.json")
};

/* =============================================
أدوات عامة
============================================= */

function defaultValue(type) {
  return type === "settings" ? {} : [];
}

function assertKnownType(type) {
  if (!files[type]) {
    throw new Error("Unknown data type: " + type);
  }
}

function normalizeStoredData(type, data) {
  if (type === "settings") {
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data;
    }
    return {};
  }
  if (Array.isArray(data)) {
    return data;
  }
  return [];
}

function generateId() {
  return Date.now() + "-" + Math.random().toString(36).substring(2, 8);
}

function timestampForFile() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

/* =============================================
إنشاء ملفات JSON الناقصة
============================================= */

function ensureFile(type) {
  assertKnownType(type);
  if (!fs.existsSync(files[type])) {
    fs.writeFileSync(files[type], JSON.stringify(defaultValue(type), null, 2), "utf8");
  }
}

/* =============================================
إدارة النسخ الاحتياطية
============================================= */

function listBackups(type) {
  assertKnownType(type);
  const prefix = type + "-";
  return fs.readdirSync(backupDir)
    .filter(name => name.startsWith(prefix) && name.endsWith(".json"))
    .map(name => {
      const fullPath = path.join(backupDir, name);
      return {
        name,
        fullPath,
        mtime: fs.statSync(fullPath).mtimeMs
      };
    })
    .sort((a, b) => b.mtime - a.mtime);
}

function pruneBackups(type) {
  const backups = listBackups(type);
  backups.slice(MAX_BACKUPS_PER_FILE).forEach(file => {
    try {
      fs.unlinkSync(file.fullPath);
    } catch (error) {
      console.error("Backup cleanup failed:", error);
    }
  });
}

function createBackup(type) {
  assertKnownType(type);
  const source = files[type];
  if (!fs.existsSync(source)) {
    return "";
  }
  const content = fs.readFileSync(source, "utf8");
  if (!content.trim()) {
    return "";
  }
  const destination = path.join(backupDir, type + "-" + timestampForFile() + ".json");
  fs.copyFileSync(source, destination);
  pruneBackups(type);
  return destination;
}

function restoreLatestBackup(type) {
  const backups = listBackups(type);
  for (const backup of backups) {
    try {
      const content = fs.readFileSync(backup.fullPath, "utf8");
      const parsed = normalizeStoredData(type, JSON.parse(content));
      write(type, parsed, { createBackupFirst: false });
      return parsed;
    } catch (error) {
      console.error("Invalid backup skipped:", backup.fullPath, error);
    }
  }
  return null;
}

/* =============================================
قراءة البيانات
============================================= */

function read(type) {
  ensureFile(type);
  try {
    const content = fs.readFileSync(files[type], "utf8");
    if (!content.trim()) {
      return defaultValue(type);
    }
    return normalizeStoredData(type, JSON.parse(content));
  } catch (error) {
    console.error("Failed to read " + type + ":", error);
    const brokenPath = path.join(backupDir, type + "-broken-" + timestampForFile() + ".json");
    try {
      fs.copyFileSync(files[type], brokenPath);
    } catch (copyError) {
      console.error("Broken file backup failed:", copyError);
    }
    const restored = restoreLatestBackup(type);
    if (restored !== null) {
      return restored;
    }
    const fallback = defaultValue(type);
    write(type, fallback, { createBackupFirst: false });
    return fallback;
  }
}

/* =============================================
كتابة آمنة للبيانات
============================================= */

function write(type, data, options = {}) {
  assertKnownType(type);
  const normalized = normalizeStoredData(type, data);
  const createBackupFirst = options.createBackupFirst !== false;
  if (createBackupFirst && fs.existsSync(files[type])) {
    try {
      createBackup(type);
    } catch (error) {
      console.error("Backup failed for " + type + ":", error);
    }
  }
  const tempPath = files[type] + ".tmp-" + process.pid + "-" + Date.now();
  const json = JSON.stringify(normalized, null, 2);
  fs.writeFileSync(tempPath, json, "utf8");
  try {
    fs.renameSync(tempPath, files[type]);
  } catch (error) {
    fs.copyFileSync(tempPath, files[type]);
    fs.unlinkSync(tempPath);
  }
  return normalized;
}

/* =============================================
CRUD العام
============================================= */

function getAll(type) {
  return read(type);
}

function save(type, item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    throw new Error("Invalid item for " + type);
  }
  if (type === "settings") {
    return saveSettings(item);
  }
  const data = read(type);
  const savedItem = { ...item };
  if (!savedItem.id) {
    savedItem.id = generateId();
  }
  const index = data.findIndex(row => String(row.id) === String(savedItem.id));
  if (index >= 0) {
    data[index] = savedItem;
  } else {
    data.push(savedItem);
  }
  write(type, data);
  return savedItem;
}

/* =============================================
أدوات المنتجات والمخزون
============================================= */

function findProduct(products, reference) {
  if (!reference) return null;
  const id = reference.productId ?? reference.product_id ?? reference.id ?? "";
  const ref = reference.product_ref ?? reference.ref ?? "";
  return products.find(product => {
    const sameId = id && String(product.id) === String(id);
    const sameRef = ref && String(product.ref) === String(ref);
    return sameId || sameRef;
  }) || null;
}

function getProductQuantity(product) {
  return Number(product.qty ?? product.quantity ?? 0);
}

function setProductQuantity(product, quantity) {
  const safeQuantity = Math.max(0, Number(quantity || 0));
  product.qty = safeQuantity;
  product.quantity = safeQuantity;
}

/* =============================================
حركات المخزون
============================================= */

function movementDirection(movement) {
  return movement.type || movement.direction || "";
}

function movementQuantity(movement) {
  return Number(movement.qty ?? movement.quantity ?? 0);
}

function applyMovementToProducts(products, movement, multiplier = 1) {
  const product = findProduct(products, movement);
  if (!product) return false;
  const qty = movementQuantity(movement);
  if (qty <= 0) return false;
  const direction = movementDirection(movement);
  let sign = 0;
  if (direction === "in") sign = 1;
  if (direction === "out") sign = -1;
  if (sign === 0) return false;
  const current = getProductQuantity(product);
  const newQuantity = current + sign * qty * multiplier;
  setProductQuantity(product, newQuantity);
  return true;
}

function normalizeMovement(movement, products) {
  const normalized = { ...movement };
  const product = findProduct(products, movement);
  const direction = movementDirection(movement);
  const qty = movementQuantity(movement);
  if (!normalized.id) normalized.id = generateId();
  normalized.type = direction;
  normalized.direction = direction;
  normalized.qty = qty;
  normalized.quantity = qty;
  if (product) {
    normalized.productId = product.id;
    normalized.product_id = product.id;
    normalized.product_ref = product.ref || normalized.product_ref || "";
    normalized.product_name = product.name || normalized.product_name || "";
  }
  const date = normalized.date || normalized.mov_date || new Date().toISOString().split("T")[0];
  normalized.date = date;
  normalized.mov_date = date;
  return normalized;
}

function saveMovement(movement) {
  if (!movement || typeof movement !== "object") {
    throw new Error("Invalid stock movement");
  }
  const movements = read("movements");
  const products = read("products");
  const normalized = normalizeMovement(movement, products);
  const product = findProduct(products, normalized);
  if (!product) throw new Error("المنتج المرتبط بحركة المخزون غير موجود");
  if (normalized.type !== "in" && normalized.type !== "out") throw new Error("نوع حركة المخزون غير صحيح");
  if (normalized.qty <= 0) throw new Error("كمية حركة المخزون يجب أن تكون أكبر من صفر");
  const index = movements.findIndex(item => String(item.id) === String(normalized.id));
  if (index >= 0) {
    applyMovementToProducts(products, movements[index], -1);
    movements[index] = normalized;
  } else {
    movements.push(normalized);
  }
  applyMovementToProducts(products, normalized, 1);
  write("products", products);
  write("movements", movements);
  return normalized;
}

/* =============================================
المشتريات
============================================= */

function normalizePurchaseLine(line, products) {
  const product = findProduct(products, line);
  const qty = Number(line.qty ?? line.quantity ?? 0);
  const price = Number(line.price ?? line.unit_price ?? 0);
  return {
    ...line,
    product_id: product ? product.id : (line.product_id || line.productId || ""),
    productId: product ? product.id : (line.productId || line.product_id || ""),
    product_ref: product ? (product.ref || "") : (line.product_ref || line.ref || ""),
    product_name: product ? (product.name || "") : (line.product_name || line.description || ""),
    qty,
    quantity: qty,
    price,
    unit_price: price
  };
}

function applyPurchaseLines(products, lines, multiplier = 1) {
  for (const line of lines || []) {
    const product = findProduct(products, line);
    if (!product) continue;
    const qty = Number(line.qty ?? line.quantity ?? 0);
    if (qty <= 0) continue;
    const current = getProductQuantity(product);
    setProductQuantity(product, current + qty * multiplier);
  }
}

function savePurchase(purchase) {
  if (!purchase || typeof purchase !== "object") throw new Error("Invalid purchase");
  const purchases = read("purchases");
  const products = read("products");
  const savedPurchase = { ...purchase };
  if (!savedPurchase.id) savedPurchase.id = generateId();
  savedPurchase.lines = (purchase.lines || []).map(line => normalizePurchaseLine(line, products));
  const index = purchases.findIndex(item => String(item.id) === String(savedPurchase.id));
  if (index >= 0) {
    applyPurchaseLines(products, purchases[index].lines || [], -1);
    purchases[index] = savedPurchase;
  } else {
    purchases.push(savedPurchase);
  }
  applyPurchaseLines(products, savedPurchase.lines, 1);
  write("products", products);
  write("purchases", purchases);
  return savedPurchase;
}

/* =============================================
حذف حركة مخزون
============================================= */

function removeMovement(id) {
  const movements = read("movements");
  const products = read("products");
  const movement = movements.find(item => String(item.id) === String(id));
  if (!movement) return false;
  applyMovementToProducts(products, movement, -1);
  const filtered = movements.filter(item => String(item.id) !== String(id));
  write("products", products);
  write("movements", filtered);
  return true;
}

/* =============================================
حذف بون شراء
============================================= */

function removePurchase(id) {
  const purchases = read("purchases");
  const products = read("products");
  const purchase = purchases.find(item => String(item.id) === String(id));
  if (!purchase) return false;
  applyPurchaseLines(products, purchase.lines || [], -1);
  const filtered = purchases.filter(item => String(item.id) !== String(id));
  write("products", products);
  write("purchases", filtered);
  return true;
}

/* =============================================
الحذف العام
============================================= */

function remove(type, id) {
  if (type === "movements") return removeMovement(id);
  if (type === "purchases") return removePurchase(id);
  const data = read(type);
  const filtered = data.filter(row => String(row.id) !== String(id));
  if (filtered.length === data.length) return false;
  write(type, filtered);
  return true;
}

/* =============================================
تأكيد الشيك
============================================= */

function confirmCheck(id) {
  const checks = read("checks");
  const bankOps = read("bankOps");
  const check = checks.find(item => String(item.id) === String(id));
  if (!check) return false;
  if (check.status === "confirmed") return check;
  const confirmedDate = new Date().toISOString().split("T")[0];
  const accountId = check.account_id || check.bank_account_id || "";
  const checkReference = check.check_num || check.number || String(check.id);
  check.status = "confirmed";
  check.confirmed_date = confirmedDate;
  const existingOperation = bankOps.find(operation => {
    const sameCheck = String(operation.source_check_id || "") === String(check.id);
    const sameReference = String(operation.ref || "") === String(checkReference);
    return sameCheck || sameReference;
  });
  if (!existingOperation) {
    bankOps.push({
      id: generateId(),
      source_check_id: check.id,
      account_id: accountId,
      bank_account_id: accountId,
      type: check.type === "in" ? "in" : "out",
      party: check.party || "",
      description: "Chèque N° " + checkReference,
      amount: Number(check.amount || 0),
      method: "chèque",
      ref: checkReference,
      date: confirmedDate,
      op_date: confirmedDate
    });
  }
  write("checks", checks);
  write("bankOps", bankOps);
  return check;
}

/* =============================================
الإعدادات
============================================= */

function getSettings() {
  return read("settings");
}

function saveSettings(settings) {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    throw new Error("Invalid settings object");
  }
  const current = read("settings");
  const merged = { ...current, ...settings };
  write("settings", merged);
  return merged;
}

/* =============================================
نسخة احتياطية كاملة
============================================= */

function createFullBackup() {
  const result = {};
  for (const type of Object.keys(files)) {
    try {
      result[type] = createBackup(type);
    } catch (error) {
      result[type] = "";
      console.error("Full backup failed for " + type + ":", error);
    }
  }
  return result;
}

/* =============================================
التصدير
============================================= */

module.exports = {
  getAll,
  save,
  remove,
  saveMovement,
  savePurchase,
  confirmCheck,
  getSettings,
  saveSettings,
  createBackup,
  createFullBackup,
  restoreLatestBackup
};