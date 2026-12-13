async function renderBackup() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="page-header">
      <h1>💾 النسخ الاحتياطي والاسترجاع</h1>
      <p>حفظ واسترجاع بيانات OH TECH ERP بالكامل</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">نسخة احتياطية كاملة</div>
      </div>

      <p>هذا الزر ينشئ ملف JSON يحتوي على كل بيانات النظام.</p>

      <button class="btn btn-primary" onclick="downloadFullBackup()">
        تحميل نسخة احتياطية كاملة
      </button>

      <div id="backup-info" style="margin-top:20px"></div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">استرجاع نسخة احتياطية</div>
      </div>

      <div class="form-grid">
        <div class="form-group" style="grid-column:1/-1">
          <label>اختر ملف النسخة الاحتياطية JSON</label>
          <input id="restore-file" type="file" accept=".json">
        </div>
      </div>

      <button class="btn btn-danger" onclick="restoreFullBackup()">
        استرجاع النسخة
      </button>

      <div id="restore-info" style="margin-top:20px"></div>
    </div>
  `;
}

async function downloadFullBackup() {
  const backup = {
    exported_at: new Date().toISOString(),
    app: "OH TECH ERP",

    products: await window.api.getProducts(),
    categories: await window.api.getCategories(),
    movements: await window.api.getMovements(),

    customers: await window.api.getCustomers(),
    suppliers: await window.api.getSuppliers(),

    invoices: await window.api.getInvoices(),
    quotes: await window.api.getQuotes(),

    purchases: await window.api.getPurchases(),

    projects: await window.api.getProjects(),
    workOrders: await window.api.getWorkOrders(),

    services: await window.api.getServices(),
    tools: await window.api.getTools(),

    documents: await window.api.getDocuments(),
    tenders: await window.api.getTenders(),
    leads: await window.api.getLeads(),

    cashOps: await window.api.getCashOps(),
    bankAccounts: await window.api.getBankAccounts(),
    bankOps: await window.api.getBankOps(),
    checks: await window.api.getChecks(),

    employees: await window.api.getEmployees(),
    attendance: await window.api.getAttendance(),
    payrolls: await window.api.getPayrolls(),

    users: await window.api.getUsers(),
    auditLogs: await window.api.getAuditLogs(),

    settings: await window.api.getSettings()
  };

  const filename =
    "OH-TECH-ERP-BACKUP-" +
    new Date().toISOString().split("T")[0] +
    ".json";

  downloadBackupJson(filename, backup);

  localStorage.setItem("ohtech_last_backup", new Date().toISOString());

  document.getElementById("backup-info").innerHTML = `
    <div class="card">
      <strong>تم إنشاء النسخة:</strong><br>
      ${safeHtml(filename)}
    </div>
  `;

  if (typeof addAuditLog === "function") {
    await addAuditLog("BACKUP", "SYSTEM", "Export backup: " + filename);
  }
}

function downloadBackupJson(filename, data) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;

  document.body.appendChild(a);
  a.click();

  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function readBackupFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        resolve(JSON.parse(reader.result));
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = reject;
    reader.readAsText(file, "utf-8");
  });
}

async function saveBackupItems(type, items, saveFn) {
  if (!Array.isArray(items)) return 0;

  let count = 0;

  for (const item of items) {
    await saveFn(item);
    count++;
  }

  return count;
}

async function restoreFullBackup() {
  const input = document.getElementById("restore-file");
  const info = document.getElementById("restore-info");

  if (!input.files || !input.files[0]) {
    alert("اختر ملف النسخة الاحتياطية أولًا");
    return;
  }

  if (!confirm("تحذير: سيتم استيراد البيانات من الملف. هل تريد المتابعة؟")) {
    return;
  }

  try {
    const data = await readBackupFile(input.files[0]);

    const result = {};

    result.products = await saveBackupItems("products", data.products, window.api.saveProduct);
    result.categories = await saveBackupItems("categories", data.categories, window.api.saveCategory);
    result.movements = await saveBackupItems("movements", data.movements, window.api.saveMovement);

    result.customers = await saveBackupItems("customers", data.customers, window.api.saveCustomer);
    result.suppliers = await saveBackupItems("suppliers", data.suppliers, window.api.saveSupplier);

    result.invoices = await saveBackupItems("invoices", data.invoices, window.api.saveInvoice);
    result.quotes = await saveBackupItems("quotes", data.quotes, window.api.saveQuote);

    result.purchases = await saveBackupItems("purchases", data.purchases, window.api.savePurchase);

    result.projects = await saveBackupItems("projects", data.projects, window.api.saveProject);
    result.workOrders = await saveBackupItems("workOrders", data.workOrders, window.api.saveWorkOrder);

    result.services = await saveBackupItems("services", data.services, window.api.saveService);
    result.tools = await saveBackupItems("tools", data.tools, window.api.saveTool);

    result.documents = await saveBackupItems("documents", data.documents, window.api.saveDocument);
    result.tenders = await saveBackupItems("tenders", data.tenders, window.api.saveTender);
    result.leads = await saveBackupItems("leads", data.leads, window.api.saveLead);

    result.cashOps = await saveBackupItems("cashOps", data.cashOps, window.api.saveCashOp);
    result.bankAccounts = await saveBackupItems("bankAccounts", data.bankAccounts, window.api.saveBankAccount);
    result.bankOps = await saveBackupItems("bankOps", data.bankOps, window.api.saveBankOp);
    result.checks = await saveBackupItems("checks", data.checks, window.api.saveCheck);

    result.employees = await saveBackupItems("employees", data.employees, window.api.saveEmployee);
    result.attendance = await saveBackupItems("attendance", data.attendance, window.api.saveAttendance);
    result.payrolls = await saveBackupItems("payrolls", data.payrolls, window.api.savePayroll);

    result.users = await saveBackupItems("users", data.users, window.api.saveUser);
    result.auditLogs = await saveBackupItems("auditLogs", data.auditLogs, window.api.saveAuditLog);

    if (data.settings) {
      await window.api.saveSettings(data.settings);
      result.settings = 1;
    }

    info.innerHTML = `
      <div class="card">
        <h3>تم الاسترجاع بنجاح</h3>
        <pre>${safeHtml(JSON.stringify(result, null, 2))}</pre>
      </div>
    `;

    if (typeof addAuditLog === "function") {
      await addAuditLog("RESTORE", "SYSTEM", "Restore full backup");
    }
  } catch (error) {
    console.error(error);

    info.innerHTML = `
      <div class="card">
        <h3 style="color:red">فشل الاسترجاع</h3>
        <p>${safeHtml(error.message || String(error))}</p>
      </div>
    `;
  }
}