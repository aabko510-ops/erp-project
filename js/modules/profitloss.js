async function renderProfitLoss() {
  const app = document.getElementById("app");

  AppState.data.invoices = await window.api.getInvoices();
  AppState.data.purchases = await window.api.getPurchases();
  AppState.data.cashOps = await window.api.getCashOps();
  AppState.data.payrolls = await window.api.getPayrolls();

  const invoices = AppState.data.invoices || [];
  const purchases = AppState.data.purchases || [];
  const cashOps = AppState.data.cashOps || [];
  const payrolls = AppState.data.payrolls || [];

  const sales = invoices.reduce((sum, i) => sum + Number(i.total_ttc || 0), 0);
  const purchasesTotal = purchases.reduce((sum, p) => sum + Number(p.total || 0), 0);

  const cashIn = cashOps
    .filter(op => op.type === "in")
    .reduce((sum, op) => sum + Number(op.amount || 0), 0);

  const cashOut = cashOps
    .filter(op => op.type === "out")
    .reduce((sum, op) => sum + Number(op.amount || 0), 0);

  const salaries = payrolls
    .filter(p => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.net_salary || 0), 0);

  const expenses = purchasesTotal + cashOut + salaries;
  const profit = sales + cashIn - expenses;

  app.innerHTML = `
    <div class="page-header">
      <h1>📊 الأرباح والخسائر</h1>
      <p>تقرير مالي مبسط لشركة OH TECH</p>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-value">${fmt(sales)}</div>
        <div class="stat-label">إجمالي الفواتير</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(cashIn)}</div>
        <div class="stat-label">مداخيل الصندوق</div>
      </div>

      <div class="stat-card danger">
        <div class="stat-value">${fmt(purchasesTotal)}</div>
        <div class="stat-label">المشتريات</div>
      </div>

      <div class="stat-card danger">
        <div class="stat-value">${fmt(cashOut)}</div>
        <div class="stat-label">مصاريف الصندوق</div>
      </div>

      <div class="stat-card danger">
        <div class="stat-value">${fmt(salaries)}</div>
        <div class="stat-label">الرواتب المدفوعة</div>
      </div>

      <div class="stat-card ${profit < 0 ? "danger" : ""}">
        <div class="stat-value">${fmt(profit)}</div>
        <div class="stat-label">النتيجة الصافية التقريبية</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">تفصيل التقرير</div>
        <button class="btn btn-primary" onclick="printProfitLoss()">طباعة</button>
      </div>

      <div id="profitloss-print-area">
        <table>
          <tbody>
            <tr><td>إجمالي الفواتير</td><td>${fmt(sales)}</td></tr>
            <tr><td>مداخيل الصندوق</td><td>${fmt(cashIn)}</td></tr>
            <tr><td>إجمالي المشتريات</td><td>${fmt(purchasesTotal)}</td></tr>
            <tr><td>مصاريف الصندوق</td><td>${fmt(cashOut)}</td></tr>
            <tr><td>الرواتب المدفوعة</td><td>${fmt(salaries)}</td></tr>
            <tr><td><strong>النتيجة الصافية التقريبية</strong></td><td><strong>${fmt(profit)}</strong></td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function printProfitLoss() {
  const content = document.getElementById("profitloss-print-area").innerHTML;

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>تقرير الأرباح والخسائر</title>
      <style>
        body { font-family: Arial; padding: 30px; direction: rtl; }
        h1 { text-align:center; color:#1e3c72; }
        table { width:100%; border-collapse: collapse; margin-top:20px; }
        td { border:1px solid #ddd; padding:12px; }
      </style>
    </head>
    <body>
      <h1>تقرير الأرباح والخسائر - OH TECH</h1>
      ${content}
      <script>window.print();<\/script>
    </body>
    </html>
  `);

  win.document.close();
}