async function renderReports() {
  const app = document.getElementById("app");

  AppState.data.invoices = await window.api.getInvoices();
  AppState.data.purchases = await window.api.getPurchases();
  AppState.data.cashOps = await window.api.getCashOps();
  AppState.data.bankOps = await window.api.getBankOps();
  AppState.data.projects = await window.api.getProjects();

  const invoices = AppState.data.invoices || [];
  const purchases = AppState.data.purchases || [];
  const cashOps = AppState.data.cashOps || [];
  const bankOps = AppState.data.bankOps || [];
  const projects = AppState.data.projects || [];

  const salesTotal = invoices.reduce((s, i) => s + Number(i.total_ttc || 0), 0);
  const purchasesTotal = purchases.reduce((s, p) => s + Number(p.total || 0), 0);

  const cashIn = cashOps.filter(o => o.type === "in").reduce((s, o) => s + Number(o.amount || 0), 0);
  const cashOut = cashOps.filter(o => o.type === "out").reduce((s, o) => s + Number(o.amount || 0), 0);

  const bankIn = bankOps.filter(o => o.type === "in").reduce((s, o) => s + Number(o.amount || 0), 0);
  const bankOut = bankOps.filter(o => o.type === "out").reduce((s, o) => s + Number(o.amount || 0), 0);

  const projectsIncome = projects.reduce((s, p) => s + Number(p.income || 0), 0);
  const projectsExpenses = projects.reduce((s, p) => s + Number(p.expenses || 0), 0);

  app.innerHTML = `
    <div class="page-header">
      <h1>📈 التقارير</h1>
      <p>ملخص مالي وتشغيلي لشركة OH TECH</p>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-value">${fmt(salesTotal)}</div>
        <div class="stat-label">إجمالي المبيعات</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(purchasesTotal)}</div>
        <div class="stat-label">إجمالي المشتريات</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(salesTotal - purchasesTotal)}</div>
        <div class="stat-label">فرق البيع والشراء</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(cashIn - cashOut)}</div>
        <div class="stat-label">رصيد الصندوق</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(bankIn - bankOut)}</div>
        <div class="stat-label">حركة البنك الصافية</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(projectsIncome - projectsExpenses)}</div>
        <div class="stat-label">ربح المشاريع التقريبي</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">تقرير مختصر</div>
        <button class="btn btn-primary" onclick="printReports()">طباعة التقرير</button>
      </div>

      <div id="reports-print-area">
        <table>
          <tbody>
            <tr><td>إجمالي المبيعات</td><td>${fmt(salesTotal)}</td></tr>
            <tr><td>إجمالي المشتريات</td><td>${fmt(purchasesTotal)}</td></tr>
            <tr><td>رصيد الصندوق</td><td>${fmt(cashIn - cashOut)}</td></tr>
            <tr><td>حركة البنك الصافية</td><td>${fmt(bankIn - bankOut)}</td></tr>
            <tr><td>عدد المشاريع</td><td>${projects.length}</td></tr>
            <tr><td>ربح المشاريع التقريبي</td><td>${fmt(projectsIncome - projectsExpenses)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function printReports() {
  const content = document.getElementById("reports-print-area").innerHTML;

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>تقرير OH TECH</title>
      <style>
        body { font-family: Arial; padding: 30px; direction: rtl; }
        h1 { text-align:center; color:#1e3c72; }
        table { width:100%; border-collapse: collapse; margin-top:20px; }
        td { border:1px solid #ddd; padding:12px; }
      </style>
    </head>
    <body>
      <h1>تقرير OH TECH ERP</h1>
      ${content}
      <script>window.print();<\/script>
    </body>
    </html>
  `);

  win.document.close();
}