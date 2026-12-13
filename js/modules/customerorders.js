async function renderCustomerOrders() {
  const app = document.getElementById("app");

  AppState.data.quotes = await window.api.getQuotes();
  AppState.data.invoices = await window.api.getInvoices();

  const quotes = AppState.data.quotes || [];

  app.innerHTML = `
    <div class="page-header">
      <h1>📑 أوامر العملاء</h1>
      <p>تحويل عروض الأسعار إلى Bon de Commande Client</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">عروض الأسعار</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>رقم العرض</th>
            <th>العميل</th>
            <th>التاريخ</th>
            <th>المبلغ TTC</th>
            <th>الإجراء</th>
          </tr>
        </thead>

        <tbody>
          ${
            quotes.length
              ? quotes.map(q => `
                <tr>
                  <td>${safeHtml(q.quote_num || "")}</td>
                  <td>${safeHtml(q.customer_name || "")}</td>
                  <td>${safeHtml(q.quote_date || "")}</td>
                  <td>${fmt(q.total_ttc || 0)}</td>
                  <td>
                    <button class="btn btn-sm btn-outline" onclick="printCustomerOrder('${q.id}')">
                      طباعة BC Client
                    </button>
                  </td>
                </tr>
              `).join("")
              : `<tr><td colspan="5" style="text-align:center;color:#777;">لا توجد عروض أسعار</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

function printCustomerOrder(id) {
  const q = AppState.data.quotes.find(x => String(x.id) === String(id));

  if (!q) {
    alert("عرض السعر غير موجود");
    return;
  }

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Bon de Commande Client</title>

      ${getPrintBaseStyle()}
    </head>

    <body>
      ${getCompanyPrintHeader()}

      <h1>BON DE COMMANDE CLIENT</h1>

      <table>
        <tbody>
          <tr>
            <td><strong>BC Client N°</strong></td>
            <td>BCC-${safeHtml(q.quote_num || q.id || "")}</td>
          </tr>

          <tr>
            <td><strong>Devis N°</strong></td>
            <td>${safeHtml(q.quote_num || "")}</td>
          </tr>

          <tr>
            <td><strong>Date</strong></td>
            <td>${safeHtml(q.quote_date || "")}</td>
          </tr>

          <tr>
            <td><strong>Client</strong></td>
            <td>${safeHtml(q.customer_name || "")}</td>
          </tr>
        </tbody>
      </table>

      <table>
        <thead>
          <tr>
            <th>Désignation</th>
            <th>Qté</th>
            <th>P.U HT</th>
            <th>Total HT</th>
          </tr>
        </thead>

        <tbody>
          ${
            (q.lines || []).length
              ? (q.lines || []).map(line => `
                <tr>
                  <td>${safeHtml(line.description || "")}</td>
                  <td>${line.qty || 0}</td>
                  <td>${fmt(line.unit_price || 0)}</td>
                  <td>${fmt(line.total || 0)}</td>
                </tr>
              `).join("")
              : `<tr><td colspan="4">Aucun article</td></tr>`
          }
        </tbody>
      </table>

      <br>

      <table style="width:45%; margin-left:auto;">
        <tbody>
          <tr>
            <td>Total HT</td>
            <td>${fmt(q.total_ht || 0)}</td>
          </tr>

          <tr>
            <td>TVA</td>
            <td>${fmt(q.tva || 0)}</td>
          </tr>

          <tr>
            <td>Timbre fiscal</td>
            <td>${fmt(q.stamp || 0)}</td>
          </tr>

          <tr>
            <td><strong>Total TTC</strong></td>
            <td><strong>${fmt(q.total_ttc || 0)}</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="signatures">
        <div class="sig">Cachet et signature client</div>
        <div class="sig">SARL OH TECH</div>
      </div>

      <script>
        window.print();
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}