/* =============================================
   ============== DASHBOARD MODULE =============
   ============================================ */

let dashboardResizeTimer = null;

/* =============================================
   تحميل آمن من preload API
============================================= */

async function dashboardApi(methodName) {
  try {
    if (!window.api || typeof window.api[methodName] !== "function") {
      console.warn("Dashboard API missing:", methodName);
      return [];
    }
    const result = await window.api[methodName]();
    return result ?? [];
  } catch (error) {
    console.error("Dashboard load error:", methodName, error);
    return [];
  }
}

/* =============================================
   أدوات عامة
============================================= */

function dashboardNumber(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number : 0;
}

function dashboardMoney(value) {
  if (typeof fmt === "function") {
    return fmt(value);
  }
  return dashboardNumber(value).toLocaleString("fr-DZ", { maximumFractionDigits: 2 }) + " دج";
}

function dashboardSafe(value) {
  if (typeof safeHtml === "function") {
    return safeHtml(value);
  }
  return String(value ?? "").replace(/[&<>"']/g, character => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
  });
}

function dashboardToday() {
  return new Date().toISOString().split("T")[0];
}

function dashboardInvoiceTotal(invoice) {
  return dashboardNumber(invoice.total_ttc ?? invoice.totalTTC ?? invoice.total_amount ?? invoice.total ?? 0);
}

function dashboardInvoicePaid(invoice) {
  return dashboardNumber(invoice.paid ?? invoice.paid_amount ?? 0);
}

function dashboardPurchaseTotal(purchase) {
  return dashboardNumber(purchase.total ?? purchase.total_ttc ?? purchase.total_amount ?? 0);
}

function dashboardGetDate(item) {
  return item.invoice_date || item.date || item.op_date || item.created_at || "";
}

/* =============================================
   حساب رصيد البنك
============================================= */

function calcDashboardBankBalance(accountId) {
  const accounts = AppState.data.bankAccounts || [];
  const operations = AppState.data.bankOps || [];
  const account = accounts.find(item => String(item.id) === String(accountId));
  if (!account) return 0;
  let balance = dashboardNumber(account.initial_balance ?? account.balance ?? 0);
  const accountOperations = operations.filter(operation => {
    const operationAccountId = operation.account_id ?? operation.bank_account_id;
    return String(operationAccountId) === String(accountId);
  });
  accountOperations.forEach(operation => {
    const amount = dashboardNumber(operation.amount);
    if (operation.type === "in") balance += amount;
    else if (operation.type === "out") balance -= amount;
  });
  return balance;
}

/* =============================================
   الدالة الرئيسية
============================================= */

async function renderDashboard() {
  const app = document.getElementById("app");
  if (!app) {
    console.error("العنصر #app غير موجود");
    return;
  }
  AppState.data.bankAccounts = await dashboardApi("getBankAccounts");
  AppState.data.bankOps = await dashboardApi("getBankOps");
  AppState.data.cashOps = await dashboardApi("getCashOps");
  AppState.data.invoices = await dashboardApi("getInvoices");
  AppState.data.purchases = await dashboardApi("getPurchases");
  AppState.data.projects = await dashboardApi("getProjects");
  AppState.data.products = await dashboardApi("getProducts");
  AppState.data.employees = await dashboardApi("getEmployees");
  const indicators = calculateDashboardIndicators();
  app.innerHTML = `
    <div class="page-header">
      <h1>📊 لوحة القيادة — OH TECH</h1>
      <p>المؤشرات المالية، نشاط المبيعات، المشتريات، المشاريع والمخزون</p>
    </div>
    ${dashboardStyles()}
    <div class="dashboard-grid dashboard-main-stats">
      <div class="dashboard-stat stat-cash">
        <div class="dashboard-stat-icon">💵</div>
        <div>
          <div class="dashboard-stat-value">${dashboardMoney(indicators.cashBalance)}</div>
          <div class="dashboard-stat-label">رصيد الصندوق</div>
        </div>
      </div>
      <div class="dashboard-stat stat-bank">
        <div class="dashboard-stat-icon">🏦</div>
        <div>
          <div class="dashboard-stat-value">${dashboardMoney(indicators.bankBalance)}</div>
          <div class="dashboard-stat-label">أرصدة البنوك</div>
        </div>
      </div>
      <div class="dashboard-stat stat-sales">
        <div class="dashboard-stat-icon">🧾</div>
        <div>
          <div class="dashboard-stat-value">${dashboardMoney(indicators.salesTotal)}</div>
          <div class="dashboard-stat-label">إجمالي المبيعات</div>
        </div>
      </div>
      <div class="dashboard-stat stat-purchases">
        <div class="dashboard-stat-icon">🛒</div>
        <div>
          <div class="dashboard-stat-value">${dashboardMoney(indicators.purchasesTotal)}</div>
          <div class="dashboard-stat-label">إجمالي المشتريات</div>
        </div>
      </div>
      <div class="dashboard-stat stat-receivable">
        <div class="dashboard-stat-icon">🤝</div>
        <div>
          <div class="dashboard-stat-value">${dashboardMoney(indicators.customerDebts)}</div>
          <div class="dashboard-stat-label">مستحقات العملاء</div>
        </div>
      </div>
      <div class="dashboard-stat stat-payable">
        <div class="dashboard-stat-icon">📉</div>
        <div>
          <div class="dashboard-stat-value">${dashboardMoney(indicators.supplierDebts)}</div>
          <div class="dashboard-stat-label">ديون الموردين</div>
        </div>
      </div>
    </div>
    <div class="dashboard-grid dashboard-small-stats">
      <div class="dashboard-small-card">
        <div class="dashboard-small-number">${indicators.activeProjects}</div>
        <div>🏗️ مشاريع جارية</div>
        <button class="btn btn-sm btn-outline" onclick="showPage('projects')">عرض المشاريع</button>
      </div>
      <div class="dashboard-small-card">
        <div class="dashboard-small-number dashboard-warning">${indicators.stockAlerts}</div>
        <div>⚠️ تنبيهات المخزون</div>
        <button class="btn btn-sm btn-outline" onclick="showPage('stock')">فتح المخزون</button>
      </div>
      <div class="dashboard-small-card">
        <div class="dashboard-small-number">${indicators.activeEmployees}</div>
        <div>👷 موظفون نشطون</div>
        <button class="btn btn-sm btn-outline" onclick="showPage('employees')">الموظفون</button>
      </div>
      <div class="dashboard-small-card">
        <div class="dashboard-small-number">${indicators.invoiceCount}</div>
        <div>📄 عدد الفواتير</div>
        <button class="btn btn-sm btn-outline" onclick="showPage('invoices')">الفواتير</button>
      </div>
    </div>
    <div class="dashboard-chart-grid">
      <div class="card dashboard-chart-card">
        <div class="card-header">
          <div>
            <div class="card-title">📈 المبيعات والمشتريات</div>
            <div class="dashboard-chart-description">مقارنة آخر 6 أشهر</div>
          </div>
        </div>
        <div class="dashboard-chart-container">
          <canvas id="dashboard-sales-chart"></canvas>
        </div>
        <div class="dashboard-chart-legend">
          <span><i class="legend-sales"></i>المبيعات</span>
          <span><i class="legend-purchases"></i>المشتريات</span>
        </div>
      </div>
      <div class="card dashboard-chart-card">
        <div class="card-header">
          <div>
            <div class="card-title">🍩 حالة الفواتير</div>
            <div class="dashboard-chart-description">مدفوعة وغير مدفوعة</div>
          </div>
        </div>
        <div class="dashboard-chart-container dashboard-donut-container">
          <canvas id="dashboard-invoice-chart"></canvas>
        </div>
        <div class="dashboard-chart-legend">
          <span><i class="legend-paid"></i>مدفوعة</span>
          <span><i class="legend-unpaid"></i>غير مدفوعة</span>
        </div>
      </div>
    </div>
    <div class="dashboard-tables-grid">
      <div class="card">
        <div class="card-header">
          <div class="card-title">🧾 آخر الفواتير</div>
          <button class="btn btn-sm btn-outline" onclick="showPage('invoices')">عرض الكل</button>
        </div>
        <div class="dashboard-table-wrap">
          <table>
            <thead>
              <tr><th>رقم الفاتورة</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th></tr>
            </thead>
            <tbody>${renderDashboardInvoices(AppState.data.invoices)}</tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">💸 آخر الحركات المالية</div>
          <button class="btn btn-sm btn-outline" onclick="showPage('bank')">عرض البنك</button>
        </div>
        <div class="dashboard-table-wrap">
          <table>
            <thead>
              <tr><th>التاريخ</th><th>الحركة</th><th>الحساب</th><th>المبلغ</th></tr>
            </thead>
            <tbody>${renderDashboardOps(AppState.data.bankOps)}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  drawDashboardCharts();
  registerDashboardResize();
}

/* =============================================
   حساب المؤشرات
============================================= */

function calculateDashboardIndicators() {
  const bankAccounts = AppState.data.bankAccounts || [];
  const cashOps = AppState.data.cashOps || [];
  const invoices = AppState.data.invoices || [];
  const purchases = AppState.data.purchases || [];
  const projects = AppState.data.projects || [];
  const products = AppState.data.products || [];
  const employees = AppState.data.employees || [];
  let bankBalance = 0;
  bankAccounts.forEach(account => { bankBalance += calcDashboardBankBalance(account.id); });
  const cashIncome = cashOps.filter(op => op.type === "in").reduce((sum, op) => sum + dashboardNumber(op.amount), 0);
  const cashExpense = cashOps.filter(op => op.type === "out").reduce((sum, op) => sum + dashboardNumber(op.amount), 0);
  const cashBalance = cashIncome - cashExpense;
  const salesTotal = invoices.reduce((sum, inv) => sum + dashboardInvoiceTotal(inv), 0);
  const purchasesTotal = purchases.reduce((sum, pur) => sum + dashboardPurchaseTotal(pur), 0);
  const customerDebts = invoices.reduce((sum, inv) => { const rest = dashboardInvoiceTotal(inv) - dashboardInvoicePaid(inv); return sum + Math.max(0, rest); }, 0);
  const supplierDebts = purchases.reduce((sum, pur) => { const rest = dashboardPurchaseTotal(pur) - dashboardNumber(pur.paid); return sum + Math.max(0, rest); }, 0);
  const activeProjects = projects.filter(project => !["done", "completed", "finished", "closed", "مكتمل", "منتهي"].includes(project.status)).length;
  const stockAlerts = products.filter(product => { const quantity = dashboardNumber(product.qty ?? product.quantity); const minimum = dashboardNumber(product.min_limit ?? product.qty_required ?? product.min_qty ?? 0); return product.type !== "service" && quantity <= minimum; }).length;
  const activeEmployees = employees.filter(employee => employee.status !== "inactive" && employee.status !== "stopped").length;
  return { bankBalance, cashBalance, salesTotal, purchasesTotal, customerDebts, supplierDebts, activeProjects, stockAlerts, activeEmployees, invoiceCount: invoices.length };
}

/* =============================================
   البيانات الشهرية للرسم
============================================= */

function getDashboardMonthlyData() {
  const invoices = AppState.data.invoices || [];
  const purchases = AppState.data.purchases || [];
  const months = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const year = date.getFullYear();
    const month = date.getMonth();
    const label = date.toLocaleDateString("ar-DZ", { month: "short", year: "2-digit" });
    months.push({ year, month, label, sales: 0, purchases: 0 });
  }
  invoices.forEach(invoice => {
    const dateValue = dashboardGetDate(invoice);
    if (!dateValue) return;
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return;
    const monthRow = months.find(row => row.year === date.getFullYear() && row.month === date.getMonth());
    if (monthRow) monthRow.sales += dashboardInvoiceTotal(invoice);
  });
  purchases.forEach(purchase => {
    const dateValue = dashboardGetDate(purchase);
    if (!dateValue) return;
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return;
    const monthRow = months.find(row => row.year === date.getFullYear() && row.month === date.getMonth());
    if (monthRow) monthRow.purchases += dashboardPurchaseTotal(purchase);
  });
  return months;
}

/* =============================================
   رسم المخطط الشهري
============================================= */

function drawDashboardBarChart(canvas, data) {
  if (!canvas) return;
  const parent = canvas.parentElement;
  const cssWidth = Math.max(400, parent.clientWidth);
  const cssHeight = 290;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = cssWidth * ratio;
  canvas.height = cssHeight * ratio;
  canvas.style.width = cssWidth + "px";
  canvas.style.height = cssHeight + "px";
  const context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, cssWidth, cssHeight);
  const padding = { top: 20, right: 22, bottom: 48, left: 65 };
  const chartWidth = cssWidth - padding.left - padding.right;
  const chartHeight = cssHeight - padding.top - padding.bottom;
  const maxValue = Math.max(1, ...data.map(row => Math.max(row.sales, row.purchases)));
  const roundedMaximum = getDashboardNiceMaximum(maxValue);
  context.font = '11px "Segoe UI", Arial';
  context.textAlign = "right";
  context.textBaseline = "middle";
  const gridCount = 5;
  for (let index = 0; index <= gridCount; index++) {
    const y = padding.top + chartHeight * (index / gridCount);
    const value = roundedMaximum * (1 - index / gridCount);
    context.beginPath();
    context.strokeStyle = "#e5e7eb";
    context.lineWidth = 1;
    context.moveTo(padding.left, y);
    context.lineTo(padding.left + chartWidth, y);
    context.stroke();
    context.fillStyle = "#64748b";
    context.fillText(dashboardCompactNumber(value), padding.left - 8, y);
  }
  const groupWidth = chartWidth / data.length;
  const barWidth = Math.min(30, groupWidth * 0.27);
  data.forEach((row, index) => {
    const centerX = padding.left + groupWidth * index + groupWidth / 2;
    const salesHeight = (row.sales / roundedMaximum) * chartHeight;
    const purchaseHeight = (row.purchases / roundedMaximum) * chartHeight;
    const salesX = centerX - barWidth - 3;
    const purchasesX = centerX + 3;
    const salesY = padding.top + chartHeight - salesHeight;
    const purchasesY = padding.top + chartHeight - purchaseHeight;
    drawDashboardRoundedBar(context, salesX, salesY, barWidth, salesHeight, 5, "#1e3c72");
    drawDashboardRoundedBar(context, purchasesX, purchasesY, barWidth, purchaseHeight, 5, "#d4af37");
    context.fillStyle = "#475569";
    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillText(row.label, centerX, padding.top + chartHeight + 12);
  });
}

function drawDashboardRoundedBar(context, x, y, width, height, radius, color) {
  if (height <= 0) return;
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  context.lineTo(x + width, y + height);
  context.lineTo(x, y + height);
  context.lineTo(x, y + safeRadius);
  context.quadraticCurveTo(x, y, x + safeRadius, y);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

/* =============================================
   رسم حالة الفواتير
============================================= */

function drawDashboardInvoiceChart(canvas) {
  if (!canvas) return;
  const invoices = AppState.data.invoices || [];
  let paidCount = 0;
  let unpaidCount = 0;
  invoices.forEach(invoice => {
    const total = dashboardInvoiceTotal(invoice);
    const paid = dashboardInvoicePaid(invoice);
    const isPaid = invoice.status === "paid" || paid >= total;
    if (isPaid) paidCount++;
    else unpaidCount++;
  });
  const parent = canvas.parentElement;
  const cssWidth = Math.max(260, parent.clientWidth);
  const cssHeight = 260;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = cssWidth * ratio;
  canvas.height = cssHeight * ratio;
  canvas.style.width = cssWidth + "px";
  canvas.style.height = cssHeight + "px";
  const context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, cssWidth, cssHeight);
  const centerX = cssWidth / 2;
  const centerY = cssHeight / 2;
  const radius = Math.min(cssWidth, cssHeight) * 0.34;
  const lineWidth = 28;
  const totalCount = paidCount + unpaidCount;
  if (totalCount === 0) {
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.strokeStyle = "#e5e7eb";
    context.lineWidth = lineWidth;
    context.stroke();
    context.fillStyle = "#64748b";
    context.font = 'bold 18px "Segoe UI", Arial';
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("لا توجد فواتير", centerX, centerY);
    return;
  }
  const paidAngle = Math.PI * 2 * (paidCount / totalCount);
  const startAngle = -Math.PI / 2;
  context.beginPath();
  context.arc(centerX, centerY, radius, startAngle, startAngle + paidAngle);
  context.strokeStyle = "#16a34a";
  context.lineWidth = lineWidth;
  context.lineCap = "round";
  context.stroke();
  context.beginPath();
  context.arc(centerX, centerY, radius, startAngle + paidAngle, startAngle + Math.PI * 2);
  context.strokeStyle = "#f59e0b";
  context.lineWidth = lineWidth;
  context.lineCap = "round";
  context.stroke();
  context.fillStyle = "#102542";
  context.font = 'bold 30px "Segoe UI", Arial';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(totalCount.toString(), centerX, centerY - 7);
  context.fillStyle = "#64748b";
  context.font = '13px "Segoe UI", Arial';
  context.fillText("فاتورة", centerX, centerY + 22);
}

/* =============================================
   تشغيل الرسومات
============================================= */

function drawDashboardCharts() {
  const monthlyData = getDashboardMonthlyData();
  drawDashboardBarChart(document.getElementById("dashboard-sales-chart"), monthlyData);
  drawDashboardInvoiceChart(document.getElementById("dashboard-invoice-chart"));
}

function registerDashboardResize() {
  if (window.__ohDashboardResizeHandler) {
    window.removeEventListener("resize", window.__ohDashboardResizeHandler);
  }
  window.__ohDashboardResizeHandler = () => {
    clearTimeout(dashboardResizeTimer);
    dashboardResizeTimer = setTimeout(() => {
      if (document.getElementById("dashboard-sales-chart")) {
        drawDashboardCharts();
      }
    }, 150);
  };
  window.addEventListener("resize", window.__ohDashboardResizeHandler);
}

/* =============================================
   تنسيق أرقام الرسم
============================================= */

function getDashboardNiceMaximum(value) {
  if (value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const magnitude = Math.pow(10, exponent);
  const normalized = value / magnitude;
  let niceNormalized;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;
  return niceNormalized * magnitude;
}

function dashboardCompactNumber(value) {
  const number = dashboardNumber(value);
  if (number >= 1000000000) return (number / 1000000000).toFixed(1).replace(".0", "") + "B";
  if (number >= 1000000) return (number / 1000000).toFixed(1).replace(".0", "") + "M";
  if (number >= 1000) return (number / 1000).toFixed(1).replace(".0", "") + "K";
  return Math.round(number).toString();
}

/* =============================================
   جداول لوحة القيادة
============================================= */

function renderDashboardInvoices(invoices) {
  if (!Array.isArray(invoices) || invoices.length === 0) {
    return `<tr><td colspan="4" style="text-align:center;color:#94a3b8;">لا توجد فواتير مسجلة</td></tr>`;
  }
  const latest = [...invoices].sort((a, b) => String(dashboardGetDate(b)).localeCompare(String(dashboardGetDate(a)))).slice(0, 5);
  return latest.map(invoice => {
    const total = dashboardInvoiceTotal(invoice);
    const paid = dashboardInvoicePaid(invoice);
    const rest = Math.max(0, total - paid);
    const isPaid = invoice.status === "paid" || paid >= total;
    return `<tr><td><code>${dashboardSafe(invoice.invoice_num || invoice.number || invoice.id)}</code></td><td>${dashboardSafe(invoice.customer_name || invoice.client_name || "نقدي")}</td><td><strong>${dashboardMoney(total)}</strong></td><td>${isPaid ? '<span class="badge badge-success">مدفوعة</span>' : `<span class="badge badge-warning">متبقي ${dashboardMoney(rest)}</span>`}</td></tr>`;
  }).join("");
}

function renderDashboardOps(operations) {
  if (!Array.isArray(operations) || operations.length === 0) {
    return `<tr><td colspan="4" style="text-align:center;color:#94a3b8;">لا توجد حركات مالية</td></tr>`;
  }
  const accounts = AppState.data.bankAccounts || [];
  const latest = [...operations].sort((a, b) => String(dashboardGetDate(b)).localeCompare(String(dashboardGetDate(a)))).slice(0, 5);
  return latest.map(operation => {
    const accountId = operation.account_id ?? operation.bank_account_id;
    const account = accounts.find(item => String(item.id) === String(accountId));
    const isIncome = operation.type === "in";
    return `<tr><td>${dashboardSafe(dashboardGetDate(operation) || "-")}</td><td><span class="${isIncome ? "dashboard-operation-in" : "dashboard-operation-out"}">${isIncome ? "📥 وارد" : "📤 صادر"}</span></td><td>${dashboardSafe(account ? (account.bank_name || account.name) : "حساب بنكي")}</td><td class="${isIncome ? "dashboard-amount-in" : "dashboard-amount-out"}">${isIncome ? "+" : "-"}${dashboardMoney(operation.amount)}</td></tr>`;
  }).join("");
}

/* =============================================
   CSS لوحة القيادة
============================================= */

function dashboardStyles() {
  return `<style id="dashboard-local-style">
      .dashboard-grid { display: grid; gap: 14px; }
      .dashboard-main-stats { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); margin-bottom: 18px; }
      .dashboard-stat { display: flex; align-items: center; gap: 14px; min-height: 105px; padding: 18px; background: #ffffff; border-radius: 15px; border-right: 5px solid #1e3c72; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.07); }
      .dashboard-stat-icon { display: grid; place-items: center; width: 48px; height: 48px; flex: 0 0 48px; border-radius: 13px; background: #f1f5f9; font-size: 24px; }
      .dashboard-stat-value { margin-bottom: 5px; color: #102542; font-size: 21px; font-weight: 800; }
      .dashboard-stat-label { color: #64748b; font-size: 13px; }
      .stat-cash { border-right-color: #16a34a; }
      .stat-bank { border-right-color: #2563eb; }
      .stat-sales { border-right-color: #7c3aed; }
      .stat-purchases { border-right-color: #d4af37; }
      .stat-receivable { border-right-color: #0284c7; }
      .stat-payable { border-right-color: #dc2626; }
      .dashboard-small-stats { grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); margin-bottom: 18px; }
      .dashboard-small-card { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 16px; background: #ffffff; border-radius: 14px; box-shadow: 0 5px 16px rgba(15, 23, 42, 0.06); }
      .dashboard-small-number { color: #102542; font-size: 28px; font-weight: 800; }
      .dashboard-warning { color: #ea580c; }
      .dashboard-chart-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr); gap: 18px; margin-bottom: 18px; }
      .dashboard-chart-card { min-width: 0; }
      .dashboard-chart-description { margin-top: 4px; color: #94a3b8; font-size: 12px; }
      .dashboard-chart-container { position: relative; width: 100%; min-height: 290px; overflow: hidden; }
      .dashboard-donut-container { min-height: 260px; }
      .dashboard-chart-container canvas { display: block; max-width: 100%; }
      .dashboard-chart-legend { display: flex; justify-content: center; gap: 20px; margin-top: 8px; color: #64748b; font-size: 12px; }
      .dashboard-chart-legend span { display: inline-flex; align-items: center; gap: 6px; }
      .dashboard-chart-legend i { display: inline-block; width: 11px; height: 11px; border-radius: 3px; }
      .legend-sales { background: #1e3c72; }
      .legend-purchases { background: #d4af37; }
      .legend-paid { background: #16a34a; }
      .legend-unpaid { background: #f59e0b; }
      .dashboard-tables-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
      .dashboard-table-wrap { width: 100%; overflow-x: auto; }
      .dashboard-operation-in, .dashboard-amount-in { color: #16a34a; font-weight: 700; }
      .dashboard-operation-out, .dashboard-amount-out { color: #dc2626; font-weight: 700; }
      @media (max-width: 1100px) { .dashboard-chart-grid, .dashboard-tables-grid { grid-template-columns: 1fr; } }
      @media (max-width: 700px) { .dashboard-main-stats, .dashboard-small-stats { grid-template-columns: 1fr; } .dashboard-stat { min-height: auto; } }
    </style>`;
}