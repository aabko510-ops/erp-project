const {
  contextBridge,
  ipcRenderer
} = require("electron");

/* =============================================
   استدعاء قناة IPC
============================================= */

function invoke(channel, ...args) {
  return ipcRenderer.invoke(channel, ...args);
}

/* =============================================
   API المتاح لصفحات البرنامج
============================================= */

contextBridge.exposeInMainWorld("api", {
  /* ===========================================
     المنتجات
  =========================================== */

  getProducts: () =>
    invoke("products:get"),

  saveProduct: data =>
    invoke("products:save", data),

  deleteProduct: id =>
    invoke("products:delete", id),

  /* ===========================================
     حركات المخزون
  =========================================== */

  getMovements: () =>
    invoke("movements:get"),

  saveMovement: data =>
    invoke("movements:save", data),

  deleteMovement: id =>
    invoke("movements:delete", id),

  /* ===========================================
     الفئات
  =========================================== */

  getCategories: () =>
    invoke("categories:get"),

  saveCategory: data =>
    invoke("categories:save", data),

  deleteCategory: id =>
    invoke("categories:delete", id),

  /* ===========================================
     العملاء
  =========================================== */

  getCustomers: () =>
    invoke("customers:get"),

  saveCustomer: data =>
    invoke("customers:save", data),

  deleteCustomer: id =>
    invoke("customers:delete", id),

  /* ===========================================
     الموردون
  =========================================== */

  getSuppliers: () =>
    invoke("suppliers:get"),

  saveSupplier: data =>
    invoke("suppliers:save", data),

  deleteSupplier: id =>
    invoke("suppliers:delete", id),

  /* ===========================================
     المشتريات
  =========================================== */

  getPurchases: () =>
    invoke("purchases:get"),

  savePurchase: data =>
    invoke("purchases:save", data),

  deletePurchase: id =>
    invoke("purchases:delete", id),

  /* ===========================================
     الفواتير
  =========================================== */

  getInvoices: () =>
    invoke("invoices:get"),

  saveInvoice: data =>
    invoke("invoices:save", data),

  deleteInvoice: id =>
    invoke("invoices:delete", id),

  /* ===========================================
     عروض الأسعار
  =========================================== */

  getQuotes: () =>
    invoke("quotes:get"),

  saveQuote: data =>
    invoke("quotes:save", data),

  deleteQuote: id =>
    invoke("quotes:delete", id),

  /* ===========================================
     المشاريع
  =========================================== */

  getProjects: () =>
    invoke("projects:get"),

  saveProject: data =>
    invoke("projects:save", data),

  deleteProject: id =>
    invoke("projects:delete", id),

  /* ===========================================
     أوامر العمل
  =========================================== */

  getWorkOrders: () =>
    invoke("workOrders:get"),

  saveWorkOrder: data =>
    invoke("workOrders:save", data),

  deleteWorkOrder: id =>
    invoke("workOrders:delete", id),

  /* ===========================================
     الخدمات
  =========================================== */

  getServices: () =>
    invoke("services:get"),

  saveService: data =>
    invoke("services:save", data),

  deleteService: id =>
    invoke("services:delete", id),

  updateServiceStatus: (id, status) =>
    invoke("services:updateStatus", id, status),

  /* ===========================================
     الموظفون
  =========================================== */

  getEmployees: () =>
    invoke("employees:get"),

  saveEmployee: data =>
    invoke("employees:save", data),

  deleteEmployee: id =>
    invoke("employees:delete", id),

  /* ===========================================
     الحضور
  =========================================== */

  getAttendance: () =>
    invoke("attendance:get"),

  saveAttendance: data =>
    invoke("attendance:save", data),

  deleteAttendance: id =>
    invoke("attendance:delete", id),

  /* ===========================================
     الرواتب
  =========================================== */

  getPayrolls: () =>
    invoke("payrolls:get"),

  savePayroll: data =>
    invoke("payrolls:save", data),

  deletePayroll: id =>
    invoke("payrolls:delete", id),

  /* ===========================================
     الصندوق
  =========================================== */

  getCashOps: () =>
    invoke("cash:get"),

  saveCashOp: data =>
    invoke("cash:save", data),

  deleteCashOp: id =>
    invoke("cash:delete", id),

  /* ===========================================
     الحسابات البنكية
  =========================================== */

  getBankAccounts: () =>
    invoke("bankAccounts:get"),

  saveBankAccount: data =>
    invoke("bankAccounts:save", data),

  deleteBankAccount: id =>
    invoke("bankAccounts:delete", id),

  /* العمليات البنكية */

  getBankOps: () =>
    invoke("bankOps:get"),

  saveBankOp: data =>
    invoke("bankOps:save", data),

  deleteBankOp: id =>
    invoke("bankOps:delete", id),

  /* ===========================================
     الشيكات
  =========================================== */

  getChecks: () =>
    invoke("checks:get"),

  saveCheck: data =>
    invoke("checks:save", data),

  deleteCheck: id =>
    invoke("checks:delete", id),

  confirmCheck: id =>
    invoke("checks:confirm", id),

  /* ===========================================
     الوثائق
  =========================================== */

  getDocuments: () =>
    invoke("documents:get"),

  saveDocument: data =>
    invoke("documents:save", data),

  deleteDocument: id =>
    invoke("documents:delete", id),

  archiveDocument: id =>
    invoke("documents:archive", id),

  /* ===========================================
     الملفات
  =========================================== */

  openFilePath: filePath =>
    invoke("files:openPath", filePath),

  // للتوافق مع المشروع القديم
  openFile: filePath =>
    invoke("files:open", filePath),

  chooseFile: () =>
    invoke("files:choose"),

  /* ===========================================
     العتاد
  =========================================== */

  getTools: () =>
    invoke("tools:get"),

  saveTool: data =>
    invoke("tools:save", data),

  deleteTool: id =>
    invoke("tools:delete", id),

  /* ===========================================
     المركبات
  =========================================== */

  getVehicles: () =>
    invoke("vehicles:get"),

  saveVehicle: data =>
    invoke("vehicles:save", data),

  deleteVehicle: id =>
    invoke("vehicles:delete", id),

  /* ===========================================
     الصفقات
  =========================================== */

  getTenders: () =>
    invoke("tenders:get"),

  saveTender: data =>
    invoke("tenders:save", data),

  deleteTender: id =>
    invoke("tenders:delete", id),

  /* ===========================================
     CRM والعملاء المحتملون
  =========================================== */

  getLeads: () =>
    invoke("leads:get"),

  saveLead: data =>
    invoke("leads:save", data),

  deleteLead: id =>
    invoke("leads:delete", id),

  /* ===========================================
     المستخدمون
  =========================================== */

  getUsers: () =>
    invoke("users:get"),

  saveUser: data =>
    invoke("users:save", data),

  deleteUser: id =>
    invoke("users:delete", id),

  /* ===========================================
     السجلات التجارية
  =========================================== */

  getCompanies: () =>
    invoke("companies:get"),

  saveCompany: data =>
    invoke("companies:save", data),

  deleteCompany: id =>
    invoke("companies:delete", id),

  /* ===========================================
     سجل العمليات
  =========================================== */

  getAuditLogs: () =>
    invoke("audit:get"),

  saveAuditLog: data =>
    invoke("audit:save", data),

  /* ===========================================
     الإعدادات
  =========================================== */

  getSettings: () =>
    invoke("settings:get"),

  saveSettings: data =>
    invoke("settings:save", data),

  // للتوافق مع المشروع القديم
  saveSetting: (key, value) =>
    invoke("settings:saveOne", key, value)
});