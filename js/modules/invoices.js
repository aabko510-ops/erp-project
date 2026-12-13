let invoiceLines = [];
let editingInvoiceId = null;

async function renderInvoices() {
  const app = document.getElementById("app");

  AppState.data.invoices = await getInvoices();

  app.innerHTML = `
    <div class="page-header">
      <h1>🧾 الفواتير</h1>
      <p>فواتير متعددة المنتجات مع TVA والطابع الجبائي</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة الفواتير</div>
        <button class="btn btn-primary" onclick="openInvoiceForm()">+ فاتورة جديدة</button>
      </div>

      <div id="invoices-table"></div>
    </div>
  `;

  renderInvoicesTable();
}

function renderInvoicesTable() {
  const el = document.getElementById("invoices-table");
  const invoices = AppState.data.invoices || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>رقم</th>
          <th>السجل</th>
          <th>العميل</th>
          <th>التاريخ</th>
          <th>HT</th>
          <th>TVA</th>
          <th>Timbre</th>
          <th>TTC</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>

      <tbody>
        ${
          invoices.length
            ? invoices.map(inv => {
                const totalTTC = Number(inv.total_ttc || inv.totalTTC || 0);
                const paid = Number(inv.paid || 0);
                const isPaid = inv.status === "paid" || paid >= totalTTC;

                return `
                  <tr>
                    <td>${safeHtml(inv.invoice_num || inv.number || "-")}</td>
                    <td>${safeHtml(inv.company_name || "-")}</td>
                    <td>${safeHtml(inv.customer_name || "نقدي")}</td>
                    <td>${safeHtml(inv.invoice_date || "-")}</td>
                    <td>${fmt(inv.total_ht || 0)}</td>
                    <td>${fmt(inv.tva || 0)}</td>
                    <td>${fmt(inv.stamp || 0)}</td>
                    <td><strong>${fmt(totalTTC)}</strong></td>
                    <td>
                      ${
                        isPaid
                          ? `<span class="badge badge-success">مدفوعة</span>`
                          : `<span class="badge badge-warning">غير مدفوعة</span>`
                      }
                    </td>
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
                `;
              }).join("")
            : `<tr><td colspan="10" style="text-align:center;color:#777;">لا توجد فواتير</td></tr>`
        }
      </tbody>
    </table>
  `;
}

async function openInvoiceForm(id) {
  editingInvoiceId = id || null;

  AppState.data.customers = await getCustomers();
  AppState.data.products = await getProducts();
  AppState.data.companies = await window.api.getCompanies();

  const invoice = editingInvoiceId
    ? (AppState.data.invoices || []).find(i => String(i.id) === String(editingInvoiceId))
    : null;

  invoiceLines = invoice
    ? (invoice.lines || []).map(line => ({
        productId: line.product_id || line.productId || "",
        qty: Number(line.qty || 1),
        price: Number(line.unit_price || line.price || 0)
      }))
    : [];

  openModalHtml("modal-invoice", `
    <div class="modal" style="min-width:850px">
      <div class="modal-header">
        <span class="modal-title">${invoice ? "تعديل فاتورة" : "فاتورة جديدة"}</span>
        <button class="modal-close" onclick="closeModal('modal-invoice')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>السجل التجاري</label>
          <select id="invoice-company">
            ${
              (AppState.data.companies || []).map(c => `
                <option value="${c.id}">
                  ${safeHtml(c.name || "")}
                </option>
              `).join("")
            }
          </select>
        </div>

        <div class="form-group">
          <label>العميل</label>
          <select id="invoice-customer">
            <option value="">زبون نقدي</option>
            ${
              AppState.data.customers.map(c => `
                <option value="${c.id}">
                  ${safeHtml(c.name || "")}
                </option>
              `).join("")
            }
          </select>
        </div>

        <div class="form-group">
          <label>TVA %</label>
          <input id="invoice-tva-rate" type="number" value="${invoice ? Number(invoice.tva_rate || 19) : 19}" oninput="renderInvoiceLines()">
        </div>

        <div class="form-group">
          <label>الحالة</label>
          <select id="invoice-status">
            <option value="unpaid">غير مدفوعة</option>
            <option value="paid">مدفوعة</option>
          </select>
        </div>
      </div>

      <hr style="margin:16px 0">

      <div class="card-header">
        <div class="card-title">بنود الفاتورة</div>
        <button class="btn btn-primary" onclick="addInvoiceLine()">+ إضافة منتج</button>
      </div>

      <div id="invoice-lines"></div>
      <div id="invoice-totals"></div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-invoice')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitInvoiceForm()">
          ${invoice ? "حفظ التعديل" : "حفظ الفاتورة"}
        </button>
      </div>
    </div>
  `);

  if (invoice) {
    document.getElementById("invoice-company").value = invoice.company_id || "";
    document.getElementById("invoice-customer").value = invoice.customer_id || "";
    document.getElementById("invoice-status").value = invoice.status || "unpaid";
  }

  if (!invoiceLines.length) {
    addInvoiceLine();
  } else {
    renderInvoiceLines();
  }

  openModal("modal-invoice");
}

function addInvoiceLine() {
  const firstProduct = AppState.data.products[0];

  invoiceLines.push({
    productId: firstProduct ? firstProduct.id : "",
    qty: 1,
    price: firstProduct ? Number(firstProduct.price || 0) : 0
  });

  renderInvoiceLines();
}

function removeInvoiceLine(index) {
  invoiceLines.splice(index, 1);
  renderInvoiceLines();
}

function updateInvoiceLine(index, field, value) {
  if (!invoiceLines[index]) return;

  if (field === "productId") {
    const product = AppState.data.products.find(p => String(p.id) === String(value));
    invoiceLines[index].productId = value;
    invoiceLines[index].price = product ? Number(product.price || 0) : 0;
  }

  if (field === "qty") invoiceLines[index].qty = Number(value || 1);
  if (field === "price") invoiceLines[index].price = Number(value || 0);

  renderInvoiceLines();
}

function renderInvoiceLines() {
  const linesEl = document.getElementById("invoice-lines");
  const totalsEl = document.getElementById("invoice-totals");

  if (!linesEl || !totalsEl) return;

  linesEl.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>المنتج</th>
          <th>المخزون</th>
          <th>الكمية</th>
          <th>السعر HT</th>
          <th>المجموع HT</th>
          <th>حذف</th>
        </tr>
      </thead>

      <tbody>
        ${
          invoiceLines.map((line, index) => {
            const product = AppState.data.products.find(p => String(p.id) === String(line.productId));
            const qty = Number(line.qty || 0);
            const price = Number(line.price || 0);

            return `
              <tr>
                <td>
                  <select onchange="updateInvoiceLine(${index}, 'productId', this.value)">
                    ${
                      AppState.data.products.map(p => `
                        <option value="${p.id}" ${String(p.id) === String(line.productId) ? "selected" : ""}>
                          ${safeHtml(p.name || "")}
                        </option>
                      `).join("")
                    }
                  </select>
                </td>

                <td>${product ? fmtN(product.qty || 0) : "-"}</td>

                <td>
                  <input type="number" min="1" value="${qty}" onchange="updateInvoiceLine(${index}, 'qty', this.value)">
                </td>

                <td>
                  <input type="number" value="${price}" onchange="updateInvoiceLine(${index}, 'price', this.value)">
                </td>

                <td>${fmt(qty * price)}</td>

                <td>
                  <button class="btn btn-sm btn-danger" onclick="removeInvoiceLine(${index})">×</button>
                </td>
              </tr>
            `;
          }).join("")
        }
      </tbody>
    </table>
  `;

  const totals = calculateInvoiceTotals();

  totalsEl.innerHTML = `
    <div class="card" style="margin-top:16px">
      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-value">${fmt(totals.totalHT)}</div>
          <div class="stat-label">Total HT</div>
        </div>

        <div class="stat-card">
          <div class="stat-value">${fmt(totals.tva)}</div>
          <div class="stat-label">TVA</div>
        </div>

        <div class="stat-card">
          <div class="stat-value">${fmt(totals.stamp)}</div>
          <div class="stat-label">Timbre</div>
        </div>

        <div class="stat-card">
          <div class="stat-value">${fmt(totals.totalTTC)}</div>
          <div class="stat-label">Total TTC</div>
        </div>
      </div>
    </div>
  `;
}

function calculateInvoiceTotals() {
  const tvaRate = Number(document.getElementById("invoice-tva-rate")?.value || 0);

  const totalHT = invoiceLines.reduce((sum, line) => {
    return sum + Number(line.qty || 0) * Number(line.price || 0);
  }, 0);

  const tva = totalHT * tvaRate / 100;
  const stamp = calculateStamp(totalHT + tva);
  const totalTTC = totalHT + tva + stamp;

  return { totalHT, tvaRate, tva, stamp, totalTTC };
}

async function submitInvoiceForm() {
  if (invoiceLines.length === 0) {
    alert("أضف منتجًا واحدًا على الأقل");
    return;
  }

  const oldInvoice = editingInvoiceId
    ? AppState.data.invoices.find(i => String(i.id) === String(editingInvoiceId))
    : null;

  const customerId = document.getElementById("invoice-customer").value;
  const status = document.getElementById("invoice-status").value;

  const customer = AppState.data.customers.find(c => String(c.id) === String(customerId));

  const companyId = document.getElementById("invoice-company")?.value || "";
  const company = (AppState.data.companies || []).find(c => String(c.id) === String(companyId));

  const totals = calculateInvoiceTotals();

  const lines = invoiceLines.map(line => {
    const product = AppState.data.products.find(p => String(p.id) === String(line.productId));

    return {
      product_id: line.productId,
      product_ref: product ? product.ref : "",
      description: product ? product.name : "",
      qty: Number(line.qty || 0),
      unit_price: Number(line.price || 0),
      total: Number(line.qty || 0) * Number(line.price || 0)
    };
  });

  const invoice = {
    id: oldInvoice ? oldInvoice.id : Date.now().toString(),
    invoice_num: oldInvoice
      ? oldInvoice.invoice_num
      : "FAC-" + new Date().getFullYear() + "-" + Date.now(),
    invoice_date: oldInvoice
      ? oldInvoice.invoice_date
      : new Date().toISOString().split("T")[0],

    company_id: companyId,
    company_name: company ? company.name : "",
    company: company || null,

    customer_id: customerId || 0,
    customer_name: customer ? customer.name : "نقدي",

    lines,

    total_ht: totals.totalHT,
    tva_rate: totals.tvaRate,
    tva: totals.tva,
    stamp: totals.stamp,
    total_ttc: totals.totalTTC,

    paid: status === "paid" ? totals.totalTTC : Number(oldInvoice?.paid || 0),
    status
  };

  await saveInvoice(invoice);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      oldInvoice ? "UPDATE" : "CREATE",
      "INVOICE",
      "Facture: " + invoice.invoice_num
    );
  }

  if (!oldInvoice) {
    for (const line of lines) {
      await saveMovement({
        id: Date.now().toString() + "-" + line.product_id,
        productId: line.product_id,
        type: "out",
        qty: line.qty,
        date: invoice.invoice_date,
        note: "Sortie automatique facture " + invoice.invoice_num
      });
    }
  }

  editingInvoiceId = null;

  closeModal("modal-invoice");

  AppState.data.invoices = await getInvoices();
  renderInvoicesTable();
}

function calculateStamp(amount) {
  amount = Number(amount || 0);

  if (amount <= 0) return 0;
  if (amount < 30000) return amount * 0.01;
  if (amount <= 100000) return amount * 0.015;

  return amount * 0.02;
}

async function markInvoicePaid(id) {
  const invoice = AppState.data.invoices.find(i => String(i.id) === String(id));
  if (!invoice) return;

  invoice.status = "paid";
  invoice.paid = Number(invoice.total_ttc || 0);

  await saveInvoice(invoice);

  if (typeof addAuditLog === "function") {
    await addAuditLog("PAYMENT", "INVOICE", "Paiement facture: " + invoice.invoice_num);
  }

  AppState.data.invoices = await getInvoices();
  renderInvoicesTable();
}

async function removeInvoice(id) {
  if (!confirm("حذف هذه الفاتورة؟")) return;

  await deleteInvoice(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog("DELETE", "INVOICE", "Facture ID: " + id);
  }

  AppState.data.invoices = await getInvoices();
  renderInvoicesTable();
}

function viewInvoice(id) {
  const invoice = AppState.data.invoices.find(i => String(i.id) === String(id));

  if (!invoice) {
    alert("الفاتورة غير موجودة");
    return;
  }

  openModalHtml("modal-view-invoice", `
    <div class="modal" style="min-width:700px">
      <div class="modal-header">
        <span class="modal-title">عرض الفاتورة ${safeHtml(invoice.invoice_num || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-view-invoice')">×</button>
      </div>

      <div style="padding:15px">
        <p><strong>السجل التجاري:</strong> ${safeHtml(invoice.company_name || "-")}</p>
        <p><strong>العميل:</strong> ${safeHtml(invoice.customer_name || "نقدي")}</p>
        <p><strong>التاريخ:</strong> ${safeHtml(invoice.invoice_date || "-")}</p>

        <hr>

        <table>
          <thead>
            <tr>
              <th>المادة</th>
              <th>الكمية</th>
              <th>السعر</th>
              <th>المجموع</th>
            </tr>
          </thead>

          <tbody>
            ${
              (invoice.lines || []).map(line => `
                <tr>
                  <td>${safeHtml(line.description || "")}</td>
                  <td>${line.qty || 0}</td>
                  <td>${fmt(line.unit_price || 0)}</td>
                  <td>${fmt(line.total || 0)}</td>
                </tr>
              `).join("")
            }
          </tbody>
        </table>

        <hr>

        <p><strong>HT:</strong> ${fmt(invoice.total_ht || 0)}</p>
        <p><strong>TVA:</strong> ${fmt(invoice.tva || 0)}</p>
        <p><strong>Timbre:</strong> ${fmt(invoice.stamp || 0)}</p>
        <p><strong>TTC:</strong> ${fmt(invoice.total_ttc || 0)}</p>
      </div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-view-invoice')">إغلاق</button>
        <button class="btn btn-primary" onclick="printInvoice('${invoice.id}')">🖨 طباعة</button>
      </div>
    </div>
  `);

  openModal("modal-view-invoice");
}

function editInvoice(id) {
  openInvoiceForm(id);
}

async function duplicateInvoice(id) {
  const invoice = AppState.data.invoices.find(i => String(i.id) === String(id));

  if (!invoice) {
    alert("الفاتورة غير موجودة");
    return;
  }

  const copy = {
    ...invoice,
    id: Date.now().toString(),
    invoice_num: "FAC-" + new Date().getFullYear() + "-" + Date.now(),
    invoice_date: new Date().toISOString().split("T")[0],
    status: "unpaid",
    paid: 0
  };

  await saveInvoice(copy);

  if (typeof addAuditLog === "function") {
    await addAuditLog("DUPLICATE", "INVOICE", "Copie facture: " + copy.invoice_num);
  }

  AppState.data.invoices = await getInvoices();
  renderInvoicesTable();

  alert("تم نسخ الفاتورة بنجاح");
}

function printInvoice(id) {
  const invoice = AppState.data.invoices.find(i => String(i.id) === String(id));

  if (!invoice) {
    alert("الفاتورة غير موجودة");
    return;
  }

  const lines = invoice.lines || [];
  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Facture ${safeHtml(invoice.invoice_num || "")}</title>
      ${getPrintBaseStyle()}
    </head>

    <body>
      ${
        invoice.company
          ? `
            <div class="print-company-header">
              <h2>${safeHtml(invoice.company.name || "")}</h2>
              <p>${safeHtml(invoice.company.activity || "")}</p>
              <p>${safeHtml(invoice.company.address || "")}</p>
              <p>Tél: ${safeHtml(invoice.company.phone || "")} | Email: ${safeHtml(invoice.company.email || "")}</p>
              <p>
                RC: ${safeHtml(invoice.company.rc || "")} |
                NIF: ${safeHtml(invoice.company.nif || "")} |
                NIS: ${safeHtml(invoice.company.nis || "")} |
                AI: ${safeHtml(invoice.company.ai || "")}
              </p>
              <p>RIB: ${safeHtml(invoice.company.rib || "")}</p>
            </div>
          `
          : getCompanyPrintHeader()
      }

      <h1>FACTURE</h1>

      <table>
        <tbody>
          <tr><td><strong>N° Facture</strong></td><td>${safeHtml(invoice.invoice_num || "")}</td></tr>
          <tr><td><strong>Date</strong></td><td>${safeHtml(invoice.invoice_date || "")}</td></tr>
          <tr><td><strong>Client</strong></td><td>${safeHtml(invoice.customer_name || "Client comptoir")}</td></tr>
          <tr><td><strong>Mode de paiement</strong></td><td>${safeHtml(invoice.payment_method || "-")}</td></tr>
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
            lines.length
              ? lines.map(line => `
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
          <tr><td>Total HT</td><td>${fmt(invoice.total_ht || 0)}</td></tr>
          <tr><td>TVA</td><td>${fmt(invoice.tva || 0)}</td></tr>
          <tr><td>Timbre fiscal</td><td>${fmt(invoice.stamp || 0)}</td></tr>
          <tr><td><strong>Total TTC</strong></td><td><strong>${fmt(invoice.total_ttc || 0)}</strong></td></tr>
          <tr><td>Payé</td><td>${fmt(invoice.paid || 0)}</td></tr>
          <tr><td>Reste</td><td>${fmt(Number(invoice.total_ttc || 0) - Number(invoice.paid || 0))}</td></tr>
        </tbody>
      </table>

      <div class="signatures">
        <div class="sig">Cachet et signature client</div>
        <div class="sig">${safeHtml(invoice.company_name || "SARL OH TECH")}</div>
      </div>

      <script>
        window.print();
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}