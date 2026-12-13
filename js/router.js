function setActiveNav(pageName) {
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.remove("active");
  });

  const nav = document.querySelector(`[data-page="${pageName}"]`);

  if (nav) {
    nav.classList.add("active");
  }
}

function getApp() {
  return document.getElementById("app");
}

function renderMissing(app, name) {
  app.innerHTML = `<div class="card">${name} غير موجود</div>`;
}

function showPage(pageName) {
  const app = getApp();

  if (!app) {
    console.error("العنصر #app غير موجود في index.html");
    return;
  }

  if (typeof isLoggedIn === "function" && !isLoggedIn()) {
    if (typeof renderLogin === "function") renderLogin();
    return;
  }

  if (typeof canAccessPage === "function") {
    if (!canAccessPage(pageName)) {
      alert("ليس لديك صلاحية لفتح هذه الصفحة");
      pageName = "dashboard";
    }
  }

  setActiveNav(pageName);

  switch (pageName) {
    case "dashboard":
      if (typeof renderDashboard === "function") renderDashboard();
      else renderMissing(app, "renderDashboard");
      break;

    case "crm":
      if (typeof renderCRM === "function") renderCRM();
      else renderMissing(app, "renderCRM");
      break;

    case "reports":
      if (typeof renderReports === "function") renderReports();
      else renderMissing(app, "renderReports");
      break;

    case "employees":
      if (typeof renderEmployees === "function") renderEmployees();
      else renderMissing(app, "renderEmployees");
      break;

    case "attendance":
      if (typeof renderAttendance === "function") renderAttendance();
      else renderMissing(app, "renderAttendance");
      break;

    case "payroll":
      if (typeof renderPayroll === "function") renderPayroll();
      else renderMissing(app, "renderPayroll");
      break;

    case "stock":
      if (typeof renderStock === "function") renderStock();
      else renderMissing(app, "renderStock");
      break;

    case "purchases":
      if (typeof renderPurchases === "function") renderPurchases();
      else renderMissing(app, "renderPurchases");
      break;

    case "customers":
      if (typeof renderCustomers === "function") renderCustomers();
      else renderMissing(app, "renderCustomers");
      break;

    case "invoices":
      if (typeof renderInvoices === "function") renderInvoices();
      else renderMissing(app, "renderInvoices");
      break;

    case "projects":
      if (typeof renderProjects === "function") renderProjects();
      else renderMissing(app, "renderProjects");
      break;

    case "quotes":
      if (typeof renderQuotes === "function") renderQuotes();
      else renderMissing(app, "renderQuotes");
      break;

    case "cash":
      if (typeof renderCash === "function") renderCash();
      else renderMissing(app, "renderCash");
      break;

    case "workorders":
      if (typeof renderWorkOrders === "function") renderWorkOrders();
      else renderMissing(app, "renderWorkOrders");
      break;

    case "services":
      if (typeof renderServices === "function") renderServices();
      else renderMissing(app, "renderServices");
      break;

    case "tools":
      if (typeof renderTools === "function") renderTools();
      else renderMissing(app, "renderTools");
      break;

    case "documents":
      if (typeof renderDocuments === "function") renderDocuments();
      else renderMissing(app, "renderDocuments");
      break;

    case "tenders":
      if (typeof renderTenders === "function") renderTenders();
      else renderMissing(app, "renderTenders");
      break;

    case "bank":
      if (typeof renderBank === "function") renderBank();
      else renderMissing(app, "renderBank");
      break;

    case "vouchers":
      if (typeof renderVouchers === "function") renderVouchers();
      else renderMissing(app, "renderVouchers");
      break;

    case "backup":
      if (typeof renderBackup === "function") renderBackup();
      else renderMissing(app, "renderBackup");
      break;

          case "vehicles":
      if (typeof renderVehicles === "function") renderVehicles();
      else renderMissing(app, "renderVehicles");
      break;

    case "settings":
      if (typeof renderSettings === "function") renderSettings();
      else renderMissing(app, "renderSettings");
      break;

    case "export":
      if (typeof renderExport === "function") renderExport();
      else renderMissing(app, "renderExport");
      break;

    case "import":
      if (typeof renderImport === "function") renderImport();
      else renderMissing(app, "renderImport");
      break;

    case "about":
      if (typeof renderAbout === "function") renderAbout();
      else renderMissing(app, "renderAbout");
      break;

    case "search":
      if (typeof renderSearch === "function") renderSearch();
      else renderMissing(app, "renderSearch");
      break;

    case "users":
      if (typeof renderUsers === "function") renderUsers();
      else renderMissing(app, "renderUsers");
      break;

    case "pos":
      if (typeof renderPOS === "function") renderPOS();
      else renderMissing(app, "renderPOS");
      break;

    case "supplierdebts":
      if (typeof renderSupplierDebts === "function") renderSupplierDebts();
      else renderMissing(app, "renderSupplierDebts");
      break;

    case "profitloss":
      if (typeof renderProfitLoss === "function") renderProfitLoss();
      else renderMissing(app, "renderProfitLoss");
      break;

    case "checks":
      if (typeof renderChecks === "function") renderChecks();
      else renderMissing(app, "renderChecks");
      break;

    case "deliverynotes":
      if (typeof renderDeliveryNotes === "function") renderDeliveryNotes();
      else renderMissing(app, "renderDeliveryNotes");
      break;

    case "customerorders":
      if (typeof renderCustomerOrders === "function") renderCustomerOrders();
      else renderMissing(app, "renderCustomerOrders");
      break;

    case "supplierorders":
      if (typeof renderSupplierOrders === "function") renderSupplierOrders();
      else renderMissing(app, "renderSupplierOrders");
      break;

    case "change-password":
      if (typeof renderChangePassword === "function") renderChangePassword();
      else renderMissing(app, "renderChangePassword");
      break;

    case "audit":
      if (typeof renderAuditLogs === "function") renderAuditLogs();
      else renderMissing(app, "renderAuditLogs");
      break;

    case "csvexport":
      if (typeof renderCSVExport === "function") renderCSVExport();
      else renderMissing(app, "renderCSVExport");
      break;

    case "companies":
      if (typeof renderCompanies === "function") renderCompanies();
      else renderMissing(app, "renderCompanies");
      break;



    default:
      showPage("dashboard");
      break;
  }
}