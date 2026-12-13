/* =============================================
   ============== CASH ARCHIVE =================
   ============================================= */

async function renderCash() {
  const app = document.getElementById("app");

  AppState.data.cashOps = await window.api.getCashOps();

  app.innerHTML = `
    <div class="page-header">
      <h1>💵 الصندوق</h1>
      <p>تسجيل المداخيل والمصاريف النقدية اليومية</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">دفتر الصندوق</div>
        <button class="btn btn-primary" onclick="openCashForm()">+ عملية جديدة</button>
      </div>

      <div id="cash-stats"></div>
      <div id="cash-table"></div>
    </div>
  `;

  renderCashStats();
  renderCashTable();
}

function renderCashStats() {
  const el = document.getElementById("cash-stats");
  const ops = AppState.data.cashOps || [];

  const totalIn = ops
    .filter(op => op.type === "in")
    .reduce((sum, op) => sum + Number(op.amount || 0), 0);

  const totalOut = ops
    .filter(op => op.type === "out")
    .reduce((sum, op) => sum + Number(op.amount || 0), 0);

  const balance = totalIn - totalOut;

  el.innerHTML = `
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-value">${fmt(totalIn)}</div>
        <div class="stat-label">إجمالي المداخيل</div>
      </div>

      <div class="stat-card danger">
        <div class="stat-value">${fmt(totalOut)}</div>
        <div class="stat-label">إجمالي المصاريف</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(balance)}</div>
        <div class="stat-label">رصيد الصندوق</div>
      </div>
    </div>
  `;
}

function renderCashTable() {
  const el = document.getElementById("cash-table");
  const ops = AppState.data.cashOps || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>النوع</th>
          <th>البيان</th>
          <th>المبلغ</th>
          <th>المرجع</th>
          <th>التاريخ</th>
          <th>إجراءات</th>
        </tr>
      </thead>

      <tbody>
        ${
          ops.length
            ? ops.map(op => `
              <tr>
                <td>
                  ${
                    op.type === "in"
                      ? `<span class="badge badge-success">مدخول</span>`
                      : `<span class="badge badge-danger">مصروف</span>`
                  }
                </td>

                <td>${safeHtml(op.description || "")}</td>
                <td>${fmt(op.amount || 0)}</td>
                <td>${safeHtml(op.ref || "-")}</td>
                <td>${safeHtml(op.date || "")}</td>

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
            : `
              <tr>
                <td colspan="6" style="text-align:center;color:#777;">
                  لا توجد عمليات صندوق
                </td>
              </tr>
            `
        }
      </tbody>
    </table>
  `;
}

function openCashForm(id) {
  openModalHtml("modal-cash", `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title" id="cash-modal-title">عملية صندوق جديدة</span>
        <button class="modal-close" onclick="closeModal('modal-cash')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>النوع</label>
          <select id="cash-type">
            <option value="in">مدخول</option>
            <option value="out">مصروف</option>
          </select>
        </div>

        <div class="form-group">
          <label>البيان</label>
          <input id="cash-description">
        </div>

        <div class="form-group">
          <label>المبلغ</label>
          <input id="cash-amount" type="number" value="0">
        </div>

        <div class="form-group">
          <label>المرجع</label>
          <input id="cash-ref">
        </div>

        <div class="form-group">
          <label>التاريخ</label>
          <input id="cash-date" type="date" value="${new Date().toISOString().split("T")[0]}">
        </div>
      </div>

      <input id="cash-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-cash')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitCashForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("cash-id").value = "";
  document.getElementById("cash-type").value = "in";
  document.getElementById("cash-description").value = "";
  document.getElementById("cash-amount").value = 0;
  document.getElementById("cash-ref").value = "";
  document.getElementById("cash-date").value = new Date().toISOString().split("T")[0];

  if (id) {
    const op = AppState.data.cashOps.find(o => String(o.id) === String(id));

    if (op) {
      document.getElementById("cash-id").value = op.id;
      document.getElementById("cash-type").value = op.type || "in";
      document.getElementById("cash-description").value = op.description || "";
      document.getElementById("cash-amount").value = op.amount || 0;
      document.getElementById("cash-ref").value = op.ref || "";
      document.getElementById("cash-date").value = op.date || "";

      document.getElementById("cash-modal-title").textContent = "تعديل عملية الصندوق";
    }
  }

  openModal("modal-cash");
}

async function submitCashForm() {
  const id = document.getElementById("cash-id").value;
  const isUpdate = !!id;

  const op = {
    id: id || Date.now().toString(),
    type: document.getElementById("cash-type").value,
    description: document.getElementById("cash-description").value.trim(),
    amount: Number(document.getElementById("cash-amount").value || 0),
    ref: document.getElementById("cash-ref").value.trim(),
    date: document.getElementById("cash-date").value
  };

  if (!op.description) {
    alert("اكتب البيان");
    return;
  }

  if (op.amount <= 0) {
    alert("اكتب مبلغ صحيح");
    return;
  }

  await window.api.saveCashOp(op);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      isUpdate ? "UPDATE" : "CREATE",
      "CASH",
      (op.type === "in" ? "Mouvement In: " : "Mouvement Out: ") +
      op.description + " (" + op.amount + ")"
    );
  }

  closeModal("modal-cash");

  AppState.data.cashOps = await window.api.getCashOps();

  renderCashStats();
  renderCashTable();
}

async function removeCashOp(id) {
  if (!confirm("حذف هذه العملية؟")) return;

  await window.api.deleteCashOp(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DELETE",
      "CASH",
      "Cash Op ID: " + id
    );
  }

  AppState.data.cashOps = await window.api.getCashOps();

  renderCashStats();
  renderCashTable();
}

function viewCashOp(id) {
  const op = AppState.data.cashOps.find(o => String(o.id) === String(id));

  if (!op) {
    alert("العملية غير موجودة");
    return;
  }

  openModalHtml("modal-view-cash", `
    <div class="modal" style="min-width:650px">
      <div class="modal-header">
        <span class="modal-title">تفاصيل عملية الصندوق</span>
        <button class="modal-close" onclick="closeModal('modal-view-cash')">×</button>
      </div>

      <div style="padding:15px">
        <div class="stats-row">
          <div class="stat-card ${op.type === "out" ? "danger" : ""}">
            <div class="stat-value">${fmt(op.amount || 0)}</div>
            <div class="stat-label">
              ${op.type === "in" ? "مدخول" : "مصروف"}
            </div>
          </div>
        </div>

        <hr>

        <p><strong>البيان:</strong> ${safeHtml(op.description || "-")}</p>
        <p><strong>المرجع:</strong> ${safeHtml(op.ref || "-")}</p>
        <p><strong>التاريخ:</strong> ${safeHtml(op.date || "-")}</p>
        <p><strong>النوع:</strong> ${op.type === "in" ? "مدخول" : "مصروف"}</p>
      </div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-view-cash')">إغلاق</button>
        <button class="btn btn-warning" onclick="openCashForm('${op.id}')">✏️ تعديل</button>
        <button class="btn btn-primary" onclick="printCashOp('${op.id}')">🖨 طباعة</button>
      </div>
    </div>
  `);

  openModal("modal-view-cash");
}

async function duplicateCashOp(id) {
  const op = AppState.data.cashOps.find(o => String(o.id) === String(id));

  if (!op) return;

  const copy = {
    ...op,
    id: Date.now().toString(),
    ref: (op.ref || "CASH") + "-COPY",
    date: new Date().toISOString().split("T")[0]
  };

  await window.api.saveCashOp(copy);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DUPLICATE",
      "CASH",
      "Cash copy: " + (copy.description || copy.id)
    );
  }

  AppState.data.cashOps = await window.api.getCashOps();

  renderCashStats();
  renderCashTable();

  alert("تم نسخ العملية");
}

function printCashOp(id) {
  const op = AppState.data.cashOps.find(o => String(o.id) === String(id));

  if (!op) return;

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>سند صندوق</title>
      <style>
        body { font-family: Arial; padding: 30px; direction: rtl; }
        h1 { text-align: center; color: #714B67; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        td { border: 1px solid #ddd; padding: 10px; }
        .amount { font-size: 22px; font-weight: bold; text-align: center; margin: 25px 0; }
        .signatures { display:flex; justify-content:space-between; margin-top:60px; }
        .sig { width:40%; border-top:1px solid #333; text-align:center; padding-top:8px; }
      </style>
    </head>

    <body>
      <h1>${op.type === "in" ? "سند قبض" : "سند صرف"}</h1>

      <table>
        <tr>
          <td><strong>البيان</strong></td>
          <td>${safeHtml(op.description || "")}</td>
        </tr>

        <tr>
          <td><strong>المرجع</strong></td>
          <td>${safeHtml(op.ref || "-")}</td>
        </tr>

        <tr>
          <td><strong>التاريخ</strong></td>
          <td>${safeHtml(op.date || "")}</td>
        </tr>
      </table>

      <div class="amount">
        المبلغ: ${fmt(op.amount || 0)}
      </div>

      <div class="signatures">
        <div class="sig">توقيع المستلم</div>
        <div class="sig">توقيع الإدارة</div>
      </div>

      <script>
        window.print();
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}