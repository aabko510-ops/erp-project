async function renderTenders() {
  const app = document.getElementById("app");

  AppState.data.tenders = await window.api.getTenders();

  app.innerHTML = `
    <div class="page-header">
      <h1>📜 الصفقات والمناقصات</h1>
      <p>متابعة الإعلانات، الملفات، الآجال، ونتائج الصفقات</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة الصفقات</div>
        <button class="btn btn-primary" onclick="openTenderForm()">+ صفقة جديدة</button>
      </div>

      <div id="tenders-table"></div>
    </div>
  `;

  renderTendersTable();
}

function renderTendersTable() {
  const el = document.getElementById("tenders-table");
  const tenders = AppState.data.tenders || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الرقم</th>
          <th>الجهة</th>
          <th>الموضوع</th>
          <th>آخر أجل</th>
          <th>المبلغ المتوقع</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>

      <tbody>
        ${
          tenders.length
            ? tenders.map(t => `
              <tr>
                <td>${safeHtml(t.code || "")}</td>
                <td>${safeHtml(t.organization || "")}</td>
                <td>${safeHtml(t.subject || "")}</td>
                <td>${safeHtml(t.deadline || "")}</td>
                <td>${fmt(t.amount || 0)}</td>
                <td>
                  ${
                    t.status === "won"
                      ? `<span class="badge badge-success">فزنا بها</span>`
                      : t.status === "lost"
                        ? `<span class="badge badge-danger">خاسرة</span>`
                        : t.status === "submitted"
                          ? `<span class="badge badge-info">تم الإيداع</span>`
                          : `<span class="badge badge-warning">قيد التحضير</span>`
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
            `).join("")
            : `<tr><td colspan="7" style="text-align:center;color:#777;">لا توجد صفقات</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openTenderForm(id) {
  openModalHtml("modal-tender", `
    <div class="modal" style="min-width:800px">
      <div class="modal-header">
        <span class="modal-title" id="tender-modal-title">صفقة جديدة</span>
        <button class="modal-close" onclick="closeModal('modal-tender')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>رقم الصفقة</label>
          <input id="tender-code">
        </div>

        <div class="form-group">
          <label>الجهة / المؤسسة</label>
          <input id="tender-organization">
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>موضوع الصفقة</label>
          <input id="tender-subject">
        </div>

        <div class="form-group">
          <label>آخر أجل</label>
          <input id="tender-deadline" type="date">
        </div>

        <div class="form-group">
          <label>المبلغ المتوقع</label>
          <input id="tender-amount" type="number" value="0">
        </div>

        <div class="form-group">
          <label>الحالة</label>
          <select id="tender-status">
            <option value="preparing">قيد التحضير</option>
            <option value="submitted">تم الإيداع</option>
            <option value="won">فزنا بها</option>
            <option value="lost">خاسرة</option>
          </select>
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>ملاحظات</label>
          <textarea id="tender-note" rows="3"></textarea>
        </div>
      </div>

      <input id="tender-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-tender')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitTenderForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("tender-id").value = "";
  document.getElementById("tender-code").value = "TDR-" + new Date().getFullYear() + "-" + Date.now();
  document.getElementById("tender-organization").value = "";
  document.getElementById("tender-subject").value = "";
  document.getElementById("tender-deadline").value = "";
  document.getElementById("tender-amount").value = 0;
  document.getElementById("tender-status").value = "preparing";
  document.getElementById("tender-note").value = "";

  if (id) {
    const tender = AppState.data.tenders.find(t => String(t.id) === String(id));
    if (!tender) return;

    document.getElementById("tender-id").value = tender.id;
    document.getElementById("tender-code").value = tender.code || "";
    document.getElementById("tender-organization").value = tender.organization || "";
    document.getElementById("tender-subject").value = tender.subject || "";
    document.getElementById("tender-deadline").value = tender.deadline || "";
    document.getElementById("tender-amount").value = tender.amount || 0;
    document.getElementById("tender-status").value = tender.status || "preparing";
    document.getElementById("tender-note").value = tender.note || "";

    document.getElementById("tender-modal-title").textContent = "تعديل صفقة";
  }

  openModal("modal-tender");
}

async function submitTenderForm() {
  const id = document.getElementById("tender-id").value;

  const tender = {
    id: id || Date.now().toString(),
    code: document.getElementById("tender-code").value.trim(),
    organization: document.getElementById("tender-organization").value.trim(),
    subject: document.getElementById("tender-subject").value.trim(),
    deadline: document.getElementById("tender-deadline").value,
    amount: Number(document.getElementById("tender-amount").value || 0),
    status: document.getElementById("tender-status").value,
    note: document.getElementById("tender-note").value.trim()
  };

  if (!tender.subject) {
    alert("اكتب موضوع الصفقة");
    return;
  }

  await window.api.saveTender(tender);

  if (typeof addAuditLog === "function") {    
  await addAuditLog(
    "SAVE",   
    "TENDER",
    "Tender: " + (tender.subject || tender.id)
  );
}

  closeModal("modal-tender");

  AppState.data.tenders = await window.api.getTenders();

  renderTendersTable();
}

async function removeTender(id) {
  if (!confirm("حذف هذه الصفقة؟")) return;

  await window.api.deleteTender(id);

  if (typeof addAuditLog === "function") {
  await addAuditLog(
    "DELETE",   
    "TENDER",
    "Tender ID: " + id
  );
}

  AppState.data.tenders = await window.api.getTenders();

  renderTendersTable();
}