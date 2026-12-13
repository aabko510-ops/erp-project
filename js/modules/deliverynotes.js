async function renderDeliveryNotes() {
  const app = document.getElementById("app");

  AppState.data.invoices = await window.api.getInvoices();
  AppState.data.customers = await window.api.getCustomers();

  const invoices = AppState.data.invoices || [];

  app.innerHTML = `
    <div class="page-header">
      <h1>🚚 سندات التسليم</h1>
      <p>إنشاء وطباعة Bon de Livraison من الفواتير</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">الفواتير القابلة للتسليم</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>رقم الفاتورة</th>
            <th>العميل</th>
            <th>التاريخ</th>
            <th>المبلغ</th>
            <th>سند التسليم</th>
          </tr>
        </thead>

        <tbody>
          ${
            invoices.length
              ? invoices.map(inv => `
                <tr>
                  <td>${safeHtml(inv.invoice_num || inv.number || "")}</td>
                  <td>${safeHtml(inv.customer_name || inv.customerName || "")}</td>
                  <td>${safeHtml(inv.invoice_date || inv.date || "")}</td>
                  <td>${fmt(inv.total_ttc || inv.totalTTC || 0)}</td>
                  <td>
                    <button class="btn btn-sm btn-outline" onclick="printDeliveryNote('${inv.id}')">
                      طباعة BL
                    </button>
                  </td>
                </tr>
              `).join("")
              : `<tr><td colspan="5" style="text-align:center;color:#777;">لا توجد فواتير</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

function printDeliveryNote(id) {
  const inv = AppState.data.invoices.find(i => String(i.id) === String(id));

  if (!inv) {
    alert("الفاتورة غير موجودة");
    return;
  }

  const lines = inv.lines || inv.items || [];

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Bon de Livraison</title>

      ${getPrintBaseStyle()}
    </head>

    <body>
      ${getCompanyPrintHeader()}

      <h1>BON DE LIVRAISON</h1>

      <table>
        <tbody>
          <tr>
            <td><strong>BL N°</strong></td>
            <td>BL-${safeHtml(inv.invoice_num || inv.id || "")}</td>
          </tr>

          <tr>
            <td><strong>Facture N°</strong></td>
            <td>${safeHtml(inv.invoice_num || inv.number || "")}</td>
          </tr>

          <tr>
            <td><strong>Date</strong></td>
            <td>${safeHtml(inv.invoice_date || inv.date || "")}</td>
          </tr>

          <tr>
            <td><strong>Client</strong></td>
            <td>${safeHtml(inv.customer_name || inv.customerName || "")}</td>
          </tr>
        </tbody>
      </table>

      <table>
        <thead>
          <tr>
            <th>Désignation</th>
            <th>Quantité</th>
          </tr>
        </thead>

        <tbody>
          ${
            lines.length
              ? lines.map(line => `
                <tr>
                  <td>${safeHtml(line.description || line.productName || line.product_name || "")}</td>
                  <td>${line.qty || 0}</td>
                </tr>
              `).join("")
              : `<tr><td colspan="2">Aucun article</td></tr>`
          }
        </tbody>
      </table>

      <div class="signatures">
        <div class="sig">Signature client</div>
        <div class="sig">Signature OH TECH</div>
      </div>

      <script>
        window.print();
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}