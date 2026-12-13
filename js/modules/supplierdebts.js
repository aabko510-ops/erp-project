async function renderSupplierDebts() {
  const app = document.getElementById("app");

  AppState.data.purchases = await window.api.getPurchases();

  const purchases = AppState.data.purchases || [];

  const debts = purchases
    .map(p => {
      const total = Number(p.total || 0);
      const paid = Number(p.paid || 0);
      const rest = total - paid;

      return {
        id: p.id,
        num: p.num || "",
        supplier_name: p.supplier_name || "",
        date: p.date || "",
        total,
        paid,
        rest,
        status: p.status || "pending"
      };
    })
    .filter(d => d.rest > 0);

  const totalDebt = debts.reduce((sum, d) => sum + d.rest, 0);

  app.innerHTML = `
    <div class="page-header">
      <h1>📌 ديون الموردين</h1>
      <p>متابعة المبالغ المتبقية للموردين حسب بونات الشراء</p>
    </div>

    <div class="stats-row">
      <div class="stat-card danger">
        <div class="stat-value">${fmt(totalDebt)}</div>
        <div class="stat-label">إجمالي ديون الموردين</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${debts.length}</div>
        <div class="stat-label">عدد البونات غير المدفوعة</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة الديون</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>رقم البون</th>
            <th>المورد</th>
            <th>التاريخ</th>
            <th>الإجمالي</th>
            <th>المدفوع</th>
            <th>المتبقي</th>
            <th>إجراء</th>
          </tr>
        </thead>

        <tbody>
          ${
            debts.length
              ? debts.map(d => `
                <tr>
                  <td>${safeHtml(d.num)}</td>
                  <td>${safeHtml(d.supplier_name)}</td>
                  <td>${safeHtml(d.date)}</td>
                  <td>${fmt(d.total)}</td>
                  <td>${fmt(d.paid)}</td>
                  <td><strong>${fmt(d.rest)}</strong></td>
                  <td>
                    <button class="btn btn-sm btn-success" onclick="payPurchaseFromDebts('${d.id}')">
                      دفع
                    </button>
                  </td>
                </tr>
              `).join("")
              : `<tr><td colspan="7" style="text-align:center;color:#777;">لا توجد ديون موردين</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

async function payPurchaseFromDebts(id) {
  if (typeof payPurchase === "function") {
    await payPurchase(id);
    renderSupplierDebts();
  } else {
    alert("دالة الدفع payPurchase غير موجودة في purchases.js");
  }
}