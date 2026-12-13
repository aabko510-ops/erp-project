async function renderExport() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="page-header">
      <h1>📤 تصدير البيانات</h1>
      <p>تصدير بيانات OH TECH ERP إلى ملفات JSON</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">اختر البيانات التي تريد تصديرها</div>
      </div>

      <div class="form-grid">
        <button class="btn btn-primary" onclick="exportData('products')">تصدير المنتجات</button>
        <button class="btn btn-primary" onclick="exportData('customers')">تصدير العملاء</button>
        <button class="btn btn-primary" onclick="exportData('suppliers')">تصدير الموردين</button>
        <button class="btn btn-primary" onclick="exportData('invoices')">تصدير الفواتير</button>
        <button class="btn btn-primary" onclick="exportData('quotes')">تصدير عروض الأسعار</button>
        <button class="btn btn-primary" onclick="exportData('projects')">تصدير المشاريع</button>
        <button class="btn btn-primary" onclick="exportData('purchases')">تصدير المشتريات</button>
        <button class="btn btn-primary" onclick="exportData('cashOps')">تصدير الصندوق</button>
        <button class="btn btn-primary" onclick="exportData('bankOps')">تصدير البنك</button>
        <button class="btn btn-primary" onclick="exportData('employees')">تصدير الموظفين</button>
        <button class="btn btn-primary" onclick="exportData('attendance')">تصدير الحضور</button>
        <button class="btn btn-primary" onclick="exportData('payrolls')">تصدير الرواتب</button>
        <button class="btn btn-primary" onclick="exportData('documents')">تصدير الوثائق</button>
        <button class="btn btn-primary" onclick="exportData('leads')">تصدير CRM</button>
        <button class="btn btn-primary" onclick="exportAllData()">تصدير كل البيانات</button>
      </div>
    </div>
  `;
}

async function getExportData(type) {
  const loaders = {
    products: () => window.api.getProducts(),
    customers: () => window.api.getCustomers(),
    suppliers: () => window.api.getSuppliers(),
    invoices: () => window.api.getInvoices(),
    quotes: () => window.api.getQuotes(),
    projects: () => window.api.getProjects(),
    purchases: () => window.api.getPurchases(),
    cashOps: () => window.api.getCashOps(),
    bankOps: () => window.api.getBankOps(),
    employees: () => window.api.getEmployees(),
    attendance: () => window.api.getAttendance(),
    payrolls: () => window.api.getPayrolls(),
    documents: () => window.api.getDocuments(),
    leads: () => window.api.getLeads()
  };

  if (!loaders[type]) {
    return [];
  }

  return await loaders[type]();
}

function downloadJson(filename, data) {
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

async function exportData(type) {
  const data = await getExportData(type);

  const filename =
    "oh-tech-" +
    type +
    "-" +
    new Date().toISOString().split("T")[0] +
    ".json";

  downloadJson(filename, data);
}

async function exportAllData() {
  const all = {
    products: await getExportData("products"),
    customers: await getExportData("customers"),
    suppliers: await getExportData("suppliers"),
    invoices: await getExportData("invoices"),
    quotes: await getExportData("quotes"),
    projects: await getExportData("projects"),
    purchases: await getExportData("purchases"),
    cashOps: await getExportData("cashOps"),
    bankOps: await getExportData("bankOps"),
    employees: await getExportData("employees"),
    attendance: await getExportData("attendance"),
    payrolls: await getExportData("payrolls"),
    documents: await getExportData("documents"),
    leads: await getExportData("leads")
  };

  const filename =
    "oh-tech-full-backup-" +
    new Date().toISOString().split("T")[0] +
    ".json";

  downloadJson(filename, all);
}