function downloadCSV(filename, rows) {
  if (!rows || !rows.length) {
    alert("لا توجد بيانات للتصدير");
    return;
  }

  const headers = Object.keys(rows[0]);

  const csv = [
    headers.join(";"),
    ...rows.map(row =>
      headers.map(h => {
        const value = row[h] == null ? "" : String(row[h]);
        return `"${value.replace(/"/g, '""')}"`;
      }).join(";")
    )
  ].join("\n");

  const blob = new Blob(["\ufeff" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = filename;

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  URL.revokeObjectURL(url);
}

async function renderCSVExport() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="page-header">
      <h1>📊 تصدير Excel / CSV</h1>
      <p>تصدير الجداول المهمة إلى ملفات CSV تفتح في Excel</p>
    </div>

    <div class="card">
      <div class="form-grid">
        <button class="btn btn-primary" onclick="exportCustomersCSV()">العملاء</button>
        <button class="btn btn-primary" onclick="exportProductsCSV()">المخزون</button>
        <button class="btn btn-primary" onclick="exportInvoicesCSV()">الفواتير</button>
        <button class="btn btn-primary" onclick="exportPurchasesCSV()">المشتريات</button>
        <button class="btn btn-primary" onclick="exportBankCSV()">البنك</button>
        <button class="btn btn-primary" onclick="exportAuditCSV()">سجل العمليات</button>
      </div>
    </div>
  `;
}

async function exportCustomersCSV() {
  const data = await window.api.getCustomers();

  downloadCSV("customers.csv", data.map(c => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    address: c.address
  })));
}

async function exportProductsCSV() {
  const data = await window.api.getProducts();

  downloadCSV("products.csv", data.map(p => ({
    id: p.id,
    ref: p.ref,
    name: p.name,
    qty: p.qty,
    price: p.price,
    min_qty: p.qty_required
  })));
}

async function exportInvoicesCSV() {
  const data = await window.api.getInvoices();

  downloadCSV("invoices.csv", data.map(i => ({
    id: i.id,
    number: i.invoice_num || i.number,
    date: i.invoice_date || i.date,
    customer: i.customer_name || i.customerName,
    total_ht: i.total_ht,
    tva: i.tva,
    stamp: i.stamp,
    total_ttc: i.total_ttc || i.totalTTC,
    paid: i.paid,
    status: i.status
  })));
}

async function exportPurchasesCSV() {
  const data = await window.api.getPurchases();

  downloadCSV("purchases.csv", data.map(p => ({
    id: p.id,
    number: p.num,
    supplier: p.supplier_name,
    date: p.date,
    total: p.total,
    paid: p.paid,
    rest: Number(p.total || 0) - Number(p.paid || 0),
    status: p.status
  })));
}

async function exportBankCSV() {
  const data = await window.api.getBankOps();

  downloadCSV("bank_ops.csv", data.map(op => ({
    id: op.id,
    date: op.date,
    type: op.type,
    party: op.party,
    description: op.description,
    amount: op.amount,
    method: op.method,
    ref: op.ref
  })));
}

async function exportAuditCSV() {
  const data = await window.api.getAuditLogs();

  downloadCSV("audit_logs.csv", data.map(log => ({
    id: log.id,
    date: log.date,
    user: log.user,
    role: log.role,
    action: log.action,
    module: log.module,
    details: log.details
  })));
}