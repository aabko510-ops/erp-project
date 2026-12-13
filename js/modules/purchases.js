// الحالات العامة للنظام
let purchaseLines = [];

// الدالة الرئيسية لعرض الصفحة
async function renderPurchases() {
  const app = document.getElementById("app");

  AppState.data.suppliers = await window.api.getSuppliers();
  AppState.data.purchases = await window.api.getPurchases();
  AppState.data.products = await window.api.getProducts();

  app.innerHTML = `
    <div class="page-header">
      <h1>🛒 المشتريات</h1>
      <p>الموردون، بونات الشراء، وإدخال المخزون تلقائيًا</p>
    </div>

    <div class="tabs">
      <button class="tab active" onclick="purchaseTab('purchases')">بونات الشراء</button>
      <button class="tab" onclick="purchaseTab('suppliers')">الموردون</button>
    </div>

    <div id="purchases-content"></div>
  `;

  purchaseTab("purchases");
}

// التحكم في التنقل بين التبويبات
function purchaseTab(tab) {
  document.querySelectorAll(".tab").forEach(btn => btn.classList.remove("active"));

  const tabs = document.querySelectorAll(".tab");

  if (tab === "purchases" && tabs[0]) tabs[0].classList.add("active");
  if (tab === "suppliers" && tabs[1]) tabs[1].classList.add("active");

  if (tab === "purchases") renderPurchasesTab();
  if (tab === "suppliers") renderSuppliersTab();
}

/* =============================================
   ================= PURCHASES =================
   ============================================= */

function renderPurchasesTab() {
  const el = document.getElementById("purchases-content");

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">بونات الشراء</div>
        <button class="btn btn-primary" onclick="openPurchaseForm()">+ بون شراء</button>
      </div>

      <div id="purchases-table"></div>
    </div>
  `;

  renderPurchasesTable();
}

function renderPurchasesTable() {
  const el = document.getElementById("purchases-table");
  const purchases = AppState.data.purchases || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>رقم</th>
          <th>المورد</th>
          <th>التاريخ</th>
          <th>الإجمالي</th>
          <th>المدفوع</th>
          <th>المتبقي</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          purchases.length
            ? purchases.map(purchase => {
                const total = Number(purchase.total || 0);
                const paid = Number(purchase.paid || 0);
                const rest = total - paid;

                let badge = `<span class="badge badge-warning">معلق</span>`;
                if (purchase.status === "paid") {
                  badge = `<span class="badge badge-success">مدفوع</span>`;
                } else if (purchase.status === "partial") {
                  badge = `<span class="badge badge-info">جزئي</span>`;
                }

                return `
                  <tr>
                    <td>${safeHtml(purchase.num || "")}</td>
                    <td>${safeHtml(purchase.supplier_name || "")}</td>
                    <td>${safeHtml(purchase.date || "")}</td>
                    <td>${fmt(total)}</td>
                    <td>${fmt(paid)}</td>
                    <td><strong>${fmt(rest)}</strong></td>
                    <td>${badge}</td>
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
            : `
              <tr>
                <td colspan="8" style="text-align:center;color:#777;">
                  لا توجد بونات شراء
                </td>
              </tr>
            `
        }
      </tbody>
    </table>
  `;
}

function openPurchaseForm(id) {
  const oldPurchase = (AppState.data.purchases || []).find(
    p => String(p.id) === String(id)
  );

  purchaseLines = oldPurchase
    ? (oldPurchase.lines || []).map(line => ({
        product_id: line.product_id || "",
        product_name: line.product_name || "",
        qty: Number(line.qty || 1),
        price: Number(line.price || 0)
      }))
    : [];

  openModalHtml("modal-purchase", `
    <div class="modal" style="min-width:900px">
      <div class="modal-header">
        <span class="modal-title">${oldPurchase ? "تعديل بون شراء" : "بون شراء جديد"}</span>
        <button class="modal-close" onclick="closeModal('modal-purchase')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>المورد</label>
          <select id="purchase-supplier">
            ${
              AppState.data.suppliers.length
                ? AppState.data.suppliers.map(s => `
                  <option value="${s.id}">${safeHtml(s.name || "")}</option>
                `).join("")
                : `<option value="">أضف موردًا أولًا</option>`
            }
          </select>
        </div>

        <div class="form-group">
          <label>التاريخ</label>
          <input id="purchase-date" type="date" value="${oldPurchase ? oldPurchase.date : new Date().toISOString().split("T")[0]}">
        </div>

        <div class="form-group">
          <label>المدفوع</label>
          <input id="purchase-paid" type="number" value="${oldPurchase ? Number(oldPurchase.paid || 0) : 0}" oninput="renderPurchaseLines()">
        </div>

        <div class="form-group">
          <label>الحالة</label>
          <select id="purchase-status">
            <option value="pending">معلق</option>
            <option value="partial">دفع جزئي</option>
            <option value="paid">مدفوع</option>
          </select>
        </div>
      </div>

      <hr style="margin:16px 0">

      <div class="card-header">
        <div class="card-title">مواد الشراء</div>
        <button class="btn btn-primary" onclick="addPurchaseLine()">+ إضافة مادة</button>
      </div>

      <div id="purchase-lines"></div>
      <div id="purchase-summary"></div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-purchase')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitPurchaseForm('${id || ''}')">${oldPurchase ? "حفظ التعديل" : "حفظ بون الشراء"}</button>
      </div>
    </div>
  `);

  if (oldPurchase) {
    document.getElementById("purchase-supplier").value = oldPurchase.supplier_id || "";
    document.getElementById("purchase-status").value = oldPurchase.status || "pending";
    renderPurchaseLines();
  } else {
    addPurchaseLine(); 
  }

  openModal("modal-purchase");
}

function addPurchaseLine() {
  const product = AppState.data.products[0];

  purchaseLines.push({
    product_id: product ? product.id : "",
    product_name: product ? product.name : "",
    qty: 1,
    price: product ? Number(product.price || 0) : 0
  });

  renderPurchaseLines();
}

function removePurchaseLine(index) {
  purchaseLines.splice(index, 1);
  renderPurchaseLines();
}

function updatePurchaseLine(index, field, value) {
  if (!purchaseLines[index]) return;

  if (field === "product_id") {
    const product = AppState.data.products.find(p => String(p.id) === String(value));
    purchaseLines[index].product_id = value;
    purchaseLines[index].product_name = product ? product.name : "";
    purchaseLines[index].price = product ? Number(product.price || 0) : 0;
  }

  if (field === "qty") {
    purchaseLines[index].qty = Number(value || 1);
  }

  if (field === "price") {
    purchaseLines[index].price = Number(value || 0);
  }

  renderPurchaseLines();
}

function renderPurchaseLines() {
  const linesEl = document.getElementById("purchase-lines");
  const summaryEl = document.getElementById("purchase-summary");

  if (!linesEl || !summaryEl) return;

  linesEl.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>المادة</th>
          <th>الكمية</th>
          <th>سعر الشراء</th>
          <th>المجموع</th>
          <th>حذف</th>
        </tr>
      </thead>
      <tbody>
        ${
          purchaseLines.length
            ? purchaseLines.map((line, index) => `
              <tr>
                <td>
                  <select onchange="updatePurchaseLine(${index}, 'product_id', this.value)">
                    ${
                      AppState.data.products.map(product => `
                        <option value="${product.id}" ${String(product.id) === String(line.product_id) ? "selected" : ""}>
                          ${safeHtml(product.name || "")}
                        </option>
                      `).join("")
                    }
                  </select>
                </td>
                <td>
                  <input type="number" min="1" value="${line.qty}" onchange="updatePurchaseLine(${index}, 'qty', this.value)">
                </td>
                <td>
                  <input type="number" value="${line.price}" onchange="updatePurchaseLine(${index}, 'price', this.value)">
                </td>
                <td>${fmt(Number(line.qty || 0) * Number(line.price || 0))}</td>
                <td>
                  <button class="btn btn-sm btn-danger" onclick="removePurchaseLine(${index})">×</button>
                </td>
              </tr>
            `).join("")
            : `
              <tr>
                <td colspan="5" style="text-align:center;color:#777;">
                  لا توجد مواد
                </td>
              </tr>
            `
        }
      </tbody>
    </table>
  `;

  const total = purchaseLines.reduce((sum, line) => sum + (Number(line.qty || 0) * Number(line.price || 0)), 0);
  const paid = Number(document.getElementById("purchase-paid")?.value || 0);
  const rest = total - paid;

  summaryEl.innerHTML = `
    <div class="stats-row" style="margin-top:16px">
      <div class="stat-card">
        <div class="stat-value">${fmt(total)}</div>
        <div class="stat-label">إجمالي الشراء</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${fmt(paid)}</div>
        <div class="stat-label">المدفوع</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${fmt(rest)}</div>
        <div class="stat-label">المتبقي</div>
      </div>
    </div>
  `;
}

async function submitPurchaseForm(existingId) {
  if (purchaseLines.length === 0) {
    alert("أضف مادة واحدة على الأقل");
    return;
  }

  const supplierId = document.getElementById("purchase-supplier").value;
  if (!supplierId) {
    alert("أضف موردًا أولًا");
    return;
  }

  const supplier = AppState.data.suppliers.find(s => String(s.id) === String(supplierId));
  const total = purchaseLines.reduce((sum, line) => sum + (Number(line.qty || 0) * Number(line.price || 0)), 0);
  const paid = Number(document.getElementById("purchase-paid").value || 0);

  // التعديل المضاف هنا للتحقق من البون القديم وحفظ الرقم الثابت أو إنشاء جديد
  const oldPurchase = existingId
    ? AppState.data.purchases.find(p => String(p.id) === String(existingId))
    : null;

  const purchase = {
    id: existingId || Date.now().toString(),
    num: oldPurchase
      ? oldPurchase.num
      : "PO-" + new Date().getFullYear() + "-" + Date.now(),
    supplier_id: supplierId,
    supplier_name: supplier ? supplier.name : "",
    date: document.getElementById("purchase-date").value,
    lines: purchaseLines,
    total,
    paid,
    status: document.getElementById("purchase-status").value
  };

  await window.api.savePurchase(purchase);

  // تعديل الـ Audit Log ليتناسب ديناميكيًا مع العملية (إنشاء أو تحديث)
  if (typeof addAuditLog === "function") {
    await addAuditLog(
      oldPurchase ? "UPDATE" : "CREATE",
      "PURCHASE",
      "Bon achat: " + purchase.num + " | Total: " + purchase.total
    );
  }

  closeModal("modal-purchase");

  AppState.data.purchases = await window.api.getPurchases();
  AppState.data.products = await window.api.getProducts();

  renderPurchasesTable();
}

async function removePurchase(id) {
  if (!confirm("حذف هذا البون؟")) return;

  await window.api.deletePurchase(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog("DELETE", "PURCHASE", "Bon achat ID: " + id);
  }

  AppState.data.purchases = await window.api.getPurchases();
  renderPurchasesTable();
}

function editPurchase(id) {
  openPurchaseForm(id);
}

async function duplicatePurchase(id) {
  const purchase = AppState.data.purchases.find(p => String(p.id) === String(id));
  if (!purchase) return;

  const copy = {
    ...purchase,
    id: Date.now().toString(),
    num: "PO-" + new Date().getFullYear() + "-" + Date.now(),
    date: new Date().toISOString().split("T")[0]
  };

  await window.api.savePurchase(copy);
  AppState.data.purchases = await window.api.getPurchases();
  renderPurchasesTable();

  alert("تم نسخ بون الشراء");
}

function viewPurchase(id) {
  const purchase = AppState.data.purchases.find(p => String(p.id) === String(id));
  if (!purchase) {
    alert("بون الشراء غير موجود");
    return;
  }

  openModalHtml("modal-view-purchase", `
    <div class="modal" style="min-width:750px">
      <div class="modal-header">
        <span class="modal-title">عرض بون الشراء ${safeHtml(purchase.num || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-view-purchase')">×</button>
      </div>

      <div style="padding:15px">
        <p><strong>المورد:</strong> ${safeHtml(purchase.supplier_name || "")}</p>
        <p><strong>التاريخ:</strong> ${safeHtml(purchase.date || "")}</p>
        <p><strong>الحالة:</strong> ${safeHtml(purchase.status || "")}</p>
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
              (purchase.lines || []).map(line => `
                <tr>
                  <td>${safeHtml(line.product_name || "")}</td>
                  <td>${line.qty || 0}</td>
                  <td>${fmt(line.price || 0)}</td>
                  <td>${fmt(Number(line.qty || 0) * Number(line.price || 0))}</td>
                </tr>
              `).join("")
            }
          </tbody>
        </table>
        <hr>
        <p><strong>الإجمالي:</strong> ${fmt(purchase.total || 0)}</p>
        <p><strong>المدفوع:</strong> ${fmt(purchase.paid || 0)}</p>
        <p><strong>المتبقي:</strong> ${fmt(Number(purchase.total || 0) - Number(purchase.paid || 0))}</p>
      </div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-view-purchase')">إغلاق</button>
        <button class="btn btn-primary" onclick="printPurchase('${purchase.id}')">🖨 طباعة</button>
      </div>
    </div>
  `);

  openModal("modal-view-purchase");
}

function printPurchase(id) {
  const purchase = AppState.data.purchases.find(p => String(p.id) === String(id));
  if (!purchase) return;

  const win = window.open("", "_blank");
  win.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>بون شراء</title>
      <style>
        body { font-family: Arial; padding: 30px; direction: rtl; }
        h1 { text-align: center; color: #714B67; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
        th { background: #714B67; color: white; }
      </style>
    </head>
    <body>
      <h1>بون شراء OH TECH</h1>
      <p><strong>الرقم:</strong> ${safeHtml(purchase.num || "")}</p>
      <p><strong>المورد:</strong> ${safeHtml(purchase.supplier_name || "")}</p>
      <p><strong>التاريخ:</strong> ${safeHtml(purchase.date || "")}</p>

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
            (purchase.lines || []).map(line => `
              <tr>
                <td>${safeHtml(line.product_name || "")}</td>
                <td>${line.qty || 0}</td>
                <td>${fmt(line.price || 0)}</td>
                <td>${fmt(Number(line.qty || 0) * Number(line.price || 0))}</td>
              </tr>
            `).join("")
          }
        </tbody>
      </table>
      <h3>الإجمالي: ${fmt(purchase.total || 0)}</h3>
      <script>window.print();<\/script>
    </body>
    </html>
  `);
  win.document.close();
}

async function payPurchase(id) {
  const purchase = AppState.data.purchases.find(p => String(p.id) === String(id));
  if (!purchase) return;

  const total = Number(purchase.total || 0);
  const paid = Number(purchase.paid || 0);
  const rest = total - paid;

  if (rest <= 0) {
    alert("هذا البون مدفوع بالكامل");
    return;
  }

  const amount = Number(prompt("المبلغ المدفوع:", rest));
  if (!amount || amount <= 0 || amount > rest) {
    alert("مبلغ غير صحيح أو أكبر من المتبقي");
    return;
  }

  const method = prompt("طريقة الدفع: cash / bank", "cash");
  purchase.paid = paid + amount;
  purchase.status = purchase.paid >= total ? "paid" : "partial";

  await window.api.savePurchase(purchase);

  const today = new Date().toISOString().split("T")[0];

  if (method === "bank") {
    const accounts = await window.api.getBankAccounts();
    if (accounts.length === 0) {
      alert("لا يوجد حساب بنكي. سيتم تسجيل الدفع في الصندوق.");
      await window.api.saveCashOp({
        id: Date.now().toString(),
        type: "out",
        description: "Paiement achat " + purchase.num,
        amount,
        ref: purchase.num,
        date: today
      });
    } else {
      await window.api.saveBankOp({
        id: Date.now().toString(),
        account_id: accounts[0].id,
        type: "out",
        party: purchase.supplier_name || "",
        description: "Paiement achat " + purchase.num,
        amount,
        method: "virement",
        ref: purchase.num,
        date: today
      });
    }
  } else {
    await window.api.saveCashOp({
      id: Date.now().toString(),
      type: "out",
      description: "Paiement achat " + purchase.num,
      amount,
      ref: purchase.num,
      date: today
    });
  }

  AppState.data.purchases = await window.api.getPurchases();
  renderPurchasesTable();

  if (typeof addAuditLog === "function") {
    await addAuditLog("PAYMENT", "PURCHASE", "Paiement achat: " + purchase.num + " | Montant: " + amount);
  }

  alert("تم تسجيل دفع المورد");
}

/* =============================================
   ================== SUPPLIERS ================
   ============================================= */

function renderSuppliersTab() {
  const el = document.getElementById("purchases-content");

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">الموردون</div>
        <button class="btn btn-primary" onclick="openSupplierForm()">+ مورد جديد</button>
      </div>
      <div id="suppliers-table"></div>
    </div>
  `;

  renderSuppliersTable();
}

function renderSuppliersTable() {
  const el = document.getElementById("suppliers-table");
  const suppliers = AppState.data.suppliers || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>اسم المورد</th>
          <th>الهاتف</th>
          <th>البريد</th>
          <th>العنوان</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          suppliers.length
            ? suppliers.map(supplier => `
              <tr>
                <td>${safeHtml(supplier.name || "")}</td>
                <td>${safeHtml(supplier.phone || "")}</td>
                <td>${safeHtml(supplier.email || "")}</td>
                <td>${safeHtml(supplier.address || "")}</td>
                <td>
                  <button class="btn btn-sm btn-outline" onclick="openSupplierForm('${supplier.id}')">تعديل</button>
                  <button class="btn btn-sm btn-danger" onclick="removeSupplier('${supplier.id}')">حذف</button>
                </td>
              </tr>
            `).join("")
            : `
              <tr>
                <td colspan="5" style="text-align:center;color:#777;">
                  لا يوجد موردون
                </td>
              </tr>
            `
        }
      </tbody>
    </table>
  `;
}

function openSupplierForm(id) {
  openModalHtml("modal-supplier", `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title" id="supplier-modal-title">مورد جديد</span>
        <button class="modal-close" onclick="closeModal('modal-supplier')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>اسم المورد</label>
          <input id="supplier-name">
        </div>
        <div class="form-group">
          <label>الهاتف</label>
          <input id="supplier-phone">
        </div>
        <div class="form-group">
          <label>البريد</label>
          <input id="supplier-email">
        </div>
        <div class="form-group" style="grid-column:1/-1">
          <label>العنوان</label>
          <input id="supplier-address">
        </div>
      </div>

      <input id="supplier-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-supplier')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitSupplierForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("supplier-id").value = "";
  document.getElementById("supplier-name").value = "";
  document.getElementById("supplier-phone").value = "";
  document.getElementById("supplier-email").value = "";
  document.getElementById("supplier-address").value = "";

  if (id) {
    const supplier = AppState.data.suppliers.find(s => String(s.id) === String(id));
    if (!supplier) return;

    document.getElementById("supplier-id").value = supplier.id;
    document.getElementById("supplier-name").value = supplier.name || "";
    document.getElementById("supplier-phone").value = supplier.phone || "";
    document.getElementById("supplier-email").value = supplier.email || "";
    document.getElementById("supplier-address").value = supplier.address || "";

    document.getElementById("supplier-modal-title").textContent = "تعديل مورد";
  }

  openModal("modal-supplier");
}

async function submitSupplierForm() {
  const id = document.getElementById("supplier-id").value;

  const supplier = {
    id: id || Date.now().toString(),
    name: document.getElementById("supplier-name").value.trim(),
    phone: document.getElementById("supplier-phone").value.trim(),
    email: document.getElementById("supplier-email").value.trim(),
    address: document.getElementById("supplier-address").value.trim()
  };

  if (!supplier.name) {
    alert("اكتب اسم المورد");
    return;
  }

  await window.api.saveSupplier(supplier);

  if (typeof addAuditLog === "function") {
    await addAuditLog("SAVE", "SUPPLIER", "Fournisseur: " + supplier.name);
  }

  closeModal("modal-supplier");
  AppState.data.suppliers = await window.api.getSuppliers();
  renderSuppliersTable();
}

async function removeSupplier(id) {
  if (!confirm("حذف هذا المورد؟")) return;

  await window.api.deleteSupplier(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog("DELETE", "SUPPLIER", "Fournisseur ID: " + id);
  }

  AppState.data.suppliers = await window.api.getSuppliers();
  renderSuppliersTable();
}