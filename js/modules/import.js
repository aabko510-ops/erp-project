async function renderImport() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="page-header">
      <h1>📥 استيراد البيانات</h1>
      <p>استيراد ملفات JSON التي تم تصديرها من OH TECH ERP</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">اختر ملف JSON</div>
      </div>

      <div class="form-grid">
        <div class="form-group" style="grid-column:1/-1">
          <label>ملف الاستيراد</label>
          <input id="import-file" type="file" accept=".json">
        </div>

        <div class="form-group">
          <label>نوع البيانات</label>
          <select id="import-type">
            <option value="auto">تلقائي / Full Backup</option>
            <option value="products">المنتجات</option>
            <option value="customers">العملاء</option>
            <option value="suppliers">الموردون</option>
            <option value="invoices">الفواتير</option>
            <option value="quotes">عروض الأسعار</option>
            <option value="projects">المشاريع</option>
            <option value="purchases">المشتريات</option>
            <option value="cashOps">الصندوق</option>
            <option value="bankOps">البنك</option>
            <option value="employees">الموظفون</option>
            <option value="attendance">الحضور</option>
            <option value="payrolls">الرواتب</option>
            <option value="documents">الوثائق</option>
            <option value="leads">CRM</option>
          </select>
        </div>
      </div>

      <div style="margin-top:20px">
        <button class="btn btn-primary" onclick="importJsonFile()">
          استيراد
        </button>
      </div>

      <div id="import-result" style="margin-top:20px"></div>
    </div>
  `;
}

function readImportFile(file) {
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

async function saveImportedItem(type, item) {
  const savers = {
    products: item => window.api.saveProduct(item),
    customers: item => window.api.saveCustomer(item),
    suppliers: item => window.api.saveSupplier(item),
    invoices: item => window.api.saveInvoice(item),
    quotes: item => window.api.saveQuote(item),
    projects: item => window.api.saveProject(item),
    purchases: item => window.api.savePurchase(item),
    cashOps: item => window.api.saveCashOp(item),
    bankOps: item => window.api.saveBankOp(item),
    employees: item => window.api.saveEmployee(item),
    attendance: item => window.api.saveAttendance(item),
    payrolls: item => window.api.savePayroll(item),
    documents: item => window.api.saveDocument(item),
    leads: item => window.api.saveLead(item)
  };

  if (!savers[type]) {
    return false;
  }

  await savers[type](item);
  return true;
}

async function importArray(type, data) {
  if (!Array.isArray(data)) {
    throw new Error("الملف لا يحتوي على قائمة بيانات");
  }

  let count = 0;

  for (const item of data) {
    await saveImportedItem(type, item);
    count++;
  }

  return count;
}

async function importFullBackup(data) {
  const supportedTypes = [
    "products",
    "customers",
    "suppliers",
    "invoices",
    "quotes",
    "projects",
    "purchases",
    "cashOps",
    "bankOps",
    "employees",
    "attendance",
    "payrolls",
    "documents",
    "leads"
  ];

  const result = {};

  for (const type of supportedTypes) {
    if (Array.isArray(data[type])) {
      result[type] = await importArray(type, data[type]);
    }
  }

  return result;
}

async function importJsonFile() {
  const fileInput = document.getElementById("import-file");
  const type = document.getElementById("import-type").value;
  const resultEl = document.getElementById("import-result");

  if (!fileInput.files || !fileInput.files[0]) {
    alert("اختر ملف JSON أولًا");
    return;
  }

  if (!confirm("هل تريد استيراد هذا الملف؟ سيتم إضافة أو تحديث البيانات حسب ID.")) {
    return;
  }

  try {
    const data = await readImportFile(fileInput.files[0]);

    if (type === "auto") {
      const result = await importFullBackup(data);

      resultEl.innerHTML = `
        <div class="card">
          <h3>تم الاستيراد بنجاح</h3>
          <pre>${safeHtml(JSON.stringify(result, null, 2))}</pre>
        </div>
      `;

      return;
    }

    const count = await importArray(type, data);

    resultEl.innerHTML = `
      <div class="card">
        <h3>تم الاستيراد بنجاح</h3>
        <p>النوع: ${safeHtml(type)}</p>
        <p>عدد السجلات: ${count}</p>
      </div>
    `;
  } catch (error) {
    console.error(error);

    resultEl.innerHTML = `
      <div class="card">
        <h3 style="color:red">فشل الاستيراد</h3>
        <p>${safeHtml(error.message || String(error))}</p>
      </div>
    `;
  }
}