async function renderSupplierOrders() {
  const app = document.getElementById("app");

  AppState.data.purchases = await window.api.getPurchases();

  const purchases = AppState.data.purchases || [];

  app.innerHTML = `
    <div class="page-header">
      <h1>📦 أوامر الموردين</h1>
      <p>طباعة Bon de Commande Fournisseur من بونات الشراء</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">بونات الشراء</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>رقم البون</th>
            <th>المورد</th>
            <th>التاريخ</th>
            <th>الإجمالي</th>
            <th>أمر المورد</th>
          </tr>
        </thead>

        <tbody>
          ${
            purchases.length
              ? purchases.map(p => `
                <tr>
                  <td>${safeHtml(p.num || "")}</td>
                  <td>${safeHtml(p.supplier_name || "")}</td>
                  <td>${safeHtml(p.date || "")}</td>
                  <td>${fmt(p.total || 0)}</td>
                  <td class="actions-cell">
  <div class="table-actions nowrap">
    <button class="btn btn-sm btn-info" onclick="viewInvoice('${inv.id}')" title="عرض">👁</button>
    <button class="btn btn-sm btn-warning" onclick="editInvoice('${inv.id}')" title="تعديل">✏️</button>
    <button class="btn btn-sm btn-outline" onclick="duplicateInvoice('${inv.id}')" title="نسخ">📋</button>
    <button class="btn btn-sm btn-outline" onclick="printInvoice('${inv.id}')" title="طباعة">🖨</button>
    <button class="btn btn-sm btn-danger" onclick="removeInvoice('${inv.id}')" title="حذف">🗑</button>
  </div>
</td>
                </tr>
              `).join("")
              : `<tr><td colspan="5" style="text-align:center;color:#777;">لا توجد بونات شراء</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

function printSupplierOrder(id) {
  const p = AppState.data.purchases.find(x => String(x.id) === String(id));

  if (!p) {
    alert("بون الشراء غير موجود");
    return;
  }

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Bon de Commande Fournisseur</title>

      ${getPrintBaseStyle()}
    </head>

    <body>
      ${getCompanyPrintHeader()}

      <h1>BON DE COMMANDE FOURNISSEUR</h1>

      <table>
        <tbody>
          <tr>
            <td><strong>BC Fournisseur N°</strong></td>
            <td>BCF-${safeHtml(p.num || p.id || "")}</td>
          </tr>

          <tr>
            <td><strong>Date</strong></td>
            <td>${safeHtml(p.date || "")}</td>
          </tr>

          <tr>
            <td><strong>Fournisseur</strong></td>
            <td>${safeHtml(p.supplier_name || "")}</td>
          </tr>
        </tbody>
      </table>

      <table>
        <thead>
          <tr>
            <th>Désignation</th>
            <th>Qté</th>
            <th>Prix achat</th>
            <th>Total</th>
          </tr>
        </thead>

        <tbody>
          ${
            (p.lines || []).length
              ? (p.lines || []).map(line => `
                <tr>
                  <td>${safeHtml(line.product_name || "")}</td>
                  <td>${line.qty || 0}</td>
                  <td>${fmt(line.price || 0)}</td>
                  <td>${fmt(Number(line.qty || 0) * Number(line.price || 0))}</td>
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
            <td><strong>Total</strong></td>
            <td><strong>${fmt(p.total || 0)}</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="signatures">
        <div class="sig">Fournisseur</div>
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