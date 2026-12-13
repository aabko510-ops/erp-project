let posCart = [];

async function renderPOS() {
  const app = document.getElementById("app");

  AppState.data.products = await window.api.getProducts();
  AppState.data.customers = await window.api.getCustomers();
  AppState.data.bankAccounts = await window.api.getBankAccounts();

  posCart = [];

  app.innerHTML = `
    <div class="page-header">
      <h1>🛒 نقطة البيع POS</h1>
      <p>بيع سريع، دفع نقدي أو بنك أو شيك، مع طباعة Ticket</p>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1.2fr;gap:16px;">
      <div class="card">
        <div class="card-header">
          <div class="card-title">🧾 سلة البيع</div>
          <button class="btn btn-danger" onclick="clearPOSCart()">إفراغ</button>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label>العميل</label>
            <select id="pos-customer">
              <option value="">زبون نقدي</option>
              ${
                AppState.data.customers.map(c => `
                  <option value="${c.id}">${safeHtml(c.name || "")}</option>
                `).join("")
              }
            </select>
          </div>

          <div class="form-group">
            <label>طريقة الدفع</label>
            <select id="pos-payment">
              <option value="cash">Espèces</option>
              <option value="bank">Banque</option>
              <option value="check">Chèque</option>
            </select>
          </div>

          <div class="form-group">
            <label>الحساب البنكي</label>
            <select id="pos-bank-account">
              <option value="">---</option>
              ${
                (AppState.data.bankAccounts || []).map(acc => `
                  <option value="${acc.id}">
                    ${safeHtml(acc.name || "")}
                  </option>
                `).join("")
              }
            </select>
          </div>

          <div class="form-group">
            <label>الخصم %</label>
            <input id="pos-discount" type="number" value="0" oninput="renderPOSCart()">
          </div>

          <div class="form-group">
            <label>TVA %</label>
            <input id="pos-tva-rate" type="number" value="19" oninput="renderPOSCart()">
          </div>

          <div class="form-group">
            <label>الطابع الجبائي</label>
            <select id="pos-stamp-enabled" onchange="renderPOSCart()">
              <option value="yes">نعم</option>
              <option value="no">لا</option>
            </select>
          </div>
        </div>

        <div id="pos-cart"></div>

        <div class="modal-footer">
          <button class="btn btn-outline" onclick="printPOSTicket()">طباعة</button>
          <button class="btn btn-primary" onclick="savePOSInvoice()">حفظ البيع</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">📦 المنتجات</div>
        </div>

        <div class="form-group">
          <label>بحث / Barcode</label>
          <input id="pos-search" oninput="renderPOSProducts()" placeholder="اكتب الاسم أو المرجع">
        </div>

        <div id="pos-products" style="margin-top:14px;"></div>
      </div>
    </div>
  `;

  renderPOSCart();
  renderPOSProducts();
}

function renderPOSProducts() {
  const el = document.getElementById("pos-products");
  const q = document.getElementById("pos-search")?.value.trim().toLowerCase() || "";

  const products = (AppState.data.products || []).filter(p => {
    return (
      String(p.name || "").toLowerCase().includes(q) ||
      String(p.ref || "").toLowerCase().includes(q)
    );
  });

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>المرجع</th>
          <th>المنتج</th>
          <th>المخزون</th>
          <th>السعر</th>
          <th>إضافة</th>
        </tr>
      </thead>

      <tbody>
        ${
          products.length
            ? products.map(p => `
              <tr>
                <td>${safeHtml(p.ref || "")}</td>
                <td>${safeHtml(p.name || "")}</td>
                <td>${fmtN(p.qty || 0)}</td>
                <td>${fmt(p.price || 0)}</td>
                <td>
                  <button class="btn btn-sm btn-primary" onclick="addPOSToCart('${p.id}')">
                    +
                  </button>
                </td>
              </tr>
            `).join("")
            : `<tr><td colspan="5" style="text-align:center;color:#777;">لا توجد منتجات</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function addPOSToCart(productId) {
  const product = AppState.data.products.find(p => String(p.id) === String(productId));
  if (!product) return;

  const existing = posCart.find(x => String(x.product_id) === String(productId));

  if (existing) {
    existing.qty += 1;
  } else {
    posCart.push({
      product_id: product.id,
      description: product.name,
      qty: 1,
      unit_price: Number(product.price || 0)
    });
  }

  renderPOSCart();
}

function updatePOSLine(index, field, value) {
  if (!posCart[index]) return;

  if (field === "qty") posCart[index].qty = Number(value || 1);
  if (field === "unit_price") posCart[index].unit_price = Number(value || 0);

  renderPOSCart();
}

function removePOSLine(index) {
  posCart.splice(index, 1);
  renderPOSCart();
}

function clearPOSCart() {
  if (!confirm("إفراغ السلة؟")) return;

  posCart = [];
  renderPOSCart();
}

function getPOSTotals() {
  const tvaRate = Number(document.getElementById("pos-tva-rate")?.value || 0);
  const stampEnabled = document.getElementById("pos-stamp-enabled")?.value === "yes";
  const discountRate = Number(document.getElementById("pos-discount")?.value || 0);

  const rawHT = posCart.reduce((sum, line) => {
    return sum + Number(line.qty || 0) * Number(line.unit_price || 0);
  }, 0);

  const discount = rawHT * discountRate / 100;
  const totalHT = rawHT - discount;

  const tva = totalHT * tvaRate / 100;
  const stamp = stampEnabled ? posCalculateStamp(totalHT + tva) : 0;
  const totalTTC = totalHT + tva + stamp;

  return {
    rawHT,
    discount,
    discountRate,
    totalHT,
    tvaRate,
    tva,
    stamp,
    totalTTC
  };
}

function renderPOSCart() {
  const el = document.getElementById("pos-cart");
  if (!el) return;

  const totals = getPOSTotals();

  el.innerHTML = `
    <table style="margin-top:14px;">
      <thead>
        <tr>
          <th>المنتج</th>
          <th>الكمية</th>
          <th>السعر</th>
          <th>المجموع</th>
          <th>حذف</th>
        </tr>
      </thead>

      <tbody>
        ${
          posCart.length
            ? posCart.map((line, index) => `
              <tr>
                <td>${safeHtml(line.description || "")}</td>
                <td>
                  <input type="number" min="1" value="${line.qty}" onchange="updatePOSLine(${index}, 'qty', this.value)">
                </td>
                <td>
                  <input type="number" value="${line.unit_price}" onchange="updatePOSLine(${index}, 'unit_price', this.value)">
                </td>
                <td>${fmt(Number(line.qty || 0) * Number(line.unit_price || 0))}</td>
                <td>
                  <button class="btn btn-sm btn-danger" onclick="removePOSLine(${index})">×</button>
                </td>
              </tr>
            `).join("")
            : `<tr><td colspan="5" style="text-align:center;color:#777;">السلة فارغة</td></tr>`
        }
      </tbody>
    </table>

    <div class="stats-row" style="margin-top:16px;">
      <div class="stat-card">
        <div class="stat-value">${fmt(totals.rawHT)}</div>
        <div class="stat-label">HT قبل الخصم</div>
      </div>

      <div class="stat-card danger">
        <div class="stat-value">${fmt(totals.discount)}</div>
        <div class="stat-label">Remise ${totals.discountRate}%</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(totals.totalHT)}</div>
        <div class="stat-label">HT بعد الخصم</div>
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
        <div class="stat-label">TTC</div>
      </div>
    </div>
  `;
}

function posCalculateStamp(amount) {
  if (amount <= 0) return 0;
  if (amount < 30000) return amount * 0.01;
  if (amount <= 100000) return amount * 0.015;
  return amount * 0.02;
}

async function savePOSInvoice() {
  if (posCart.length === 0) {
    alert("السلة فارغة");
    return;
  }

  const customerId = document.getElementById("pos-customer").value;
  const customer = AppState.data.customers.find(c => String(c.id) === String(customerId));
  const payment = document.getElementById("pos-payment").value;
  const bankAccountId = document.getElementById("pos-bank-account").value;
  const totals = getPOSTotals();

  if (payment === "bank" && !bankAccountId) {
    alert("اختر الحساب البنكي");
    return;
  }

  const invoice = {
    id: Date.now().toString(),
    invoice_num: "POS-" + new Date().getFullYear() + "-" + Date.now(),
    invoice_date: new Date().toISOString().split("T")[0],

    customer_id: customerId || 0,
    customer_name: customer ? customer.name : "زبون نقدي",

    lines: posCart.map(line => ({
      product_id: line.product_id,
      description: line.description,
      qty: Number(line.qty || 0),
      unit_price: Number(line.unit_price || 0),
      total: Number(line.qty || 0) * Number(line.unit_price || 0)
    })),

    raw_ht: totals.rawHT,
    discount_rate: totals.discountRate,
    discount: totals.discount,
    total_ht: totals.totalHT,
    tva_rate: totals.tvaRate,
    tva: totals.tva,
    stamp: totals.stamp,
    total_ttc: totals.totalTTC,

    paid: totals.totalTTC,
    status: "paid",
    source: "POS",
    payment_method: payment
  };

  await window.api.saveInvoice(invoice);

  for (const line of posCart) {
    await window.api.saveMovement({
      id: Date.now().toString() + "-" + line.product_id,
      productId: line.product_id,
      type: "out",
      qty: line.qty,
      date: invoice.invoice_date,
      note: "Sortie POS " + invoice.invoice_num
    });
  }

  if (payment === "cash") {
    await window.api.saveCashOp({
      id: Date.now().toString(),
      type: "in",
      description: "Vente POS " + invoice.invoice_num,
      amount: totals.totalTTC,
      ref: invoice.invoice_num,
      date: invoice.invoice_date
    });
  }

  if (payment === "bank") {
    await window.api.saveBankOp({
      id: Date.now().toString(),
      account_id: bankAccountId,
      type: "in",
      party: invoice.customer_name,
      description: "Vente POS " + invoice.invoice_num,
      amount: totals.totalTTC,
      method: "POS",
      ref: invoice.invoice_num,
      date: invoice.invoice_date
    });
  }

  if (payment === "check") {
    const accountId = bankAccountId || "";

    await window.api.saveCheck({
      id: Date.now().toString(),
      account_id: accountId,
      type: "in",
      party: invoice.customer_name,
      amount: totals.totalTTC,
      check_num: "CHQ-POS-" + Date.now(),
      due_date: invoice.invoice_date,
      status: "pending"
    });
  }

if (typeof addAuditLog === "function") {
  await addAuditLog(
    "CREATE",
    "POS",
    "Vente POS: " + invoice.invoice_num + " | Total: " + totals.totalTTC
  );
}

  alert("تم حفظ البيع بنجاح");

  printPOSTicket(invoice);

  posCart = [];
  AppState.data.products = await window.api.getProducts();

  renderPOSCart();
  renderPOSProducts();
}

function printPOSTicket(invoiceData) {
  const totals = getPOSTotals();

  const invoice = invoiceData || {
    invoice_num: "TICKET-PREVIEW",
    invoice_date: new Date().toISOString().split("T")[0],
    lines: posCart,
    raw_ht: totals.rawHT,
    discount: totals.discount,
    total_ht: totals.totalHT,
    tva: totals.tva,
    stamp: totals.stamp,
    total_ttc: totals.totalTTC
  };

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Ticket POS</title>
      <style>
        body { font-family: Arial; width: 80mm; padding: 8px; }
        h2, p { text-align:center; margin:4px 0; }
        table { width:100%; border-collapse:collapse; font-size:12px; }
        td, th { border-bottom:1px dashed #ccc; padding:4px; }
        .total { font-size:18px; font-weight:bold; text-align:center; margin-top:10px; }
      </style>
    </head>

    <body>
      <h2>SARL OH TECH</h2>
      <p>Ticket POS</p>
      <p>${safeHtml(invoice.invoice_num || "")}</p>
      <p>${safeHtml(invoice.invoice_date || "")}</p>

      <table>
        <tbody>
          ${
            (invoice.lines || []).map(line => `
              <tr>
                <td>${safeHtml(line.description || "")}</td>
                <td>${line.qty || 0}</td>
                <td>${fmt(line.unit_price || 0)}</td>
              </tr>
            `).join("")
          }
        </tbody>
      </table>

      <p>HT brut: ${fmt(invoice.raw_ht || invoice.total_ht || 0)}</p>
      <p>Remise: ${fmt(invoice.discount || 0)}</p>
      <p>HT net: ${fmt(invoice.total_ht || 0)}</p>
      <p>TVA: ${fmt(invoice.tva || 0)}</p>
      <p>Timbre: ${fmt(invoice.stamp || 0)}</p>

      <div class="total">
        TTC: ${fmt(invoice.total_ttc || 0)}
      </div>

      <script>window.print();<\/script>
    </body>
    </html>
  `);

  win.document.close();
}