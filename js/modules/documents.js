/* =============================================
   ============== DOCUMENTS ARCHIVE ============
   ============================================= */

// الدالة الرئيسية لعرض صفحة أرشيف الوثائق وجلب البيانات
async function renderDocuments() {
  const app = document.getElementById("app");

  AppState.data.documents = await window.api.getDocuments();
  AppState.data.customers = await window.api.getCustomers();
  AppState.data.projects = await window.api.getProjects();

  app.innerHTML = `
    <div class="page-header">
      <h1>📁 أرشيف الوثائق</h1>
      <p>حفظ وتتبع العقود، الفواتير، الصور، وملفات المشاريع</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة الوثائق</div>
        <button class="btn btn-primary" onclick="openDocumentForm()">+ وثيقة جديدة</button>
      </div>

      <div id="documents-table"></div>
    </div>
  `;

  renderDocumentsTable();
}

// رندرة جدول الوثائق مع أزرار الإجراءات المحدثة بالأيقونات المتقدمة
function renderDocumentsTable() {
  const el = document.getElementById("documents-table");
  const docs = AppState.data.documents || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>العنوان</th>
          <th>النوع</th>
          <th>العميل</th>
          <th>المشروع</th>
          <th>المسار</th>
          <th>التاريخ</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          docs.length
            ? docs.map((doc) => `
              <tr>
                <td>${safeHtml(doc.title || "")}</td>
                <td>${safeHtml(doc.type || "")}</td>
                <td>${safeHtml(doc.customer_name || "")}</td>
                <td>${safeHtml(doc.project_name || "")}</td>
                <td>${safeHtml(doc.path || "")}</td>
                <td>${safeHtml(doc.date || "")}</td>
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
            : `<tr><td colspan="7" style="text-align:center;color:#777;">لا توجد وثائق</td></tr>`
        }
      </tbody>
    </table>
  `;
}

// فتح نافذة إضافة أو تعديل وثيقة مع تحميل بياناتها إن وجدت
function openDocumentForm(id) {
  const oldDoc = (AppState.data.documents || []).find(
    d => String(d.id) === String(id)
  );

  const customers = AppState.data.customers || [];
  const projects = AppState.data.projects || [];

  openModalHtml("modal-document", `
    <div class="modal" style="min-width:750px">
      <div class="modal-header">
        <span class="modal-title">${oldDoc ? "تعديل وثيقة" : "وثيقة جديدة"}</span>
        <button class="modal-close" onclick="closeModal('modal-document')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>عنوان الوثيقة</label>
          <input id="document-title">
        </div>

        <div class="form-group">
          <label>النوع</label>
          <select id="document-type">
            <option value="Contrat">عقد</option>
            <option value="Facture fournisseur">فاتورة مورد</option>
            <option value="Facture client">فاتورة زبون</option>
            <option value="Photo chantier">صورة مشروع</option>
            <option value="PDF">PDF</option>
            <option value="Autre">أخرى</option>
          </select>
        </div>

        <div class="form-group">
          <label>العميل</label>
          <select id="document-customer">
            <option value="">بدون عميل</option>
            ${customers.map((c) => `
              <option value="${c.id}">${safeHtml(c.name || "")}</option>
            `).join("")}
          </select>
        </div>

        <div class="form-group">
          <label>المشروع</label>
          <select id="document-project">
            <option value="">بدون مشروع</option>
            ${projects.map((p) => `
              <option value="${p.id}">${safeHtml(p.name || "")}</option>
            `).join("")}
          </select>
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>مسار الملف في الحاسوب</label>
          <input id="document-path" placeholder="C:\\Users\\hp\\Documents\\facture.pdf">
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>ملاحظة</label>
          <input id="document-note">
        </div>
      </div>

      <input id="document-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-document')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitDocumentForm()">حفظ</button>
      </div>
    </div>
  `);

  // تعيين القيم الافتراضية للنموذج
  document.getElementById("document-id").value = "";
  document.getElementById("document-title").value = "";
  document.getElementById("document-type").value = "Contrat";
  document.getElementById("document-customer").value = "";
  document.getElementById("document-project").value = "";
  document.getElementById("document-path").value = "";
  document.getElementById("document-note").value = "";

  // تعبئة البيانات في حالة التعديل (Edit Mode)
  if (oldDoc) {
    document.getElementById("document-id").value = oldDoc.id;
    document.getElementById("document-title").value = oldDoc.title || "";
    document.getElementById("document-type").value = oldDoc.type || "Autre";
    document.getElementById("document-customer").value = oldDoc.customer_id || "";
    document.getElementById("document-project").value = oldDoc.project_id || "";
    document.getElementById("document-path").value = oldDoc.path || "";
    document.getElementById("document-note").value = oldDoc.note || "";
  }

  openModal("modal-document");
}

// حفظ مدخلات النموذج (جديد أو تعديل قائم) واستهداف واجهة الـ API
async function submitDocumentForm() {
  const title = document.getElementById("document-title").value.trim();
  const id = document.getElementById("document-id").value;
  const isUpdate = !!id;

  if (!title) {
    alert("اكتب عنوان الوثيقة");
    return;
  }

  const customerId = document.getElementById("document-customer").value;
  const projectId = document.getElementById("document-project").value;

  const customer = (AppState.data.customers || []).find(
    (c) => String(c.id) === String(customerId)
  );

  const project = (AppState.data.projects || []).find(
    (p) => String(p.id) === String(projectId)
  );

  const doc = {
    id: id || Date.now().toString(),
    title,
    type: document.getElementById("document-type").value,
    customer_id: customerId,
    customer_name: customer ? customer.name : "",
    project_id: projectId,
    project_name: project ? project.name : "",
    path: document.getElementById("document-path").value.trim(),
    note: document.getElementById("document-note").value.trim(),
    date: isUpdate 
      ? (AppState.data.documents.find(d => String(d.id) === String(id))?.date || new Date().toISOString().split("T")[0])
      : new Date().toISOString().split("T")[0],
  };

  await window.api.saveDocument(doc);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      isUpdate ? "UPDATE" : "SAVE",
      "DOCUMENT",
      "Document: " + (doc.title || doc.id)
    );
  }

  closeModal("modal-document");

  AppState.data.documents = await window.api.getDocuments();
  renderDocumentsTable();
}

// فتح الملف مباشرة من النظام المحلي عبر استدعاء وسيط الـ API الإلكتروني
async function openDocumentPathById(id) {
  const doc = (AppState.data.documents || []).find(
    (d) => String(d.id) === String(id)
  );

  if (!doc || !doc.path) {
    alert("لا يوجد مسار ملف");
    return;
  }

  const result = await window.api.openFilePath(doc.path);

  if (result) {
    alert("تعذر فتح الملف:\n" + result);
  }
}

// حذف وثيقة من قاعدة البيانات
async function removeDocument(id) {
  if (!confirm("حذف هذه الوثيقة؟")) return;

  await window.api.deleteDocument(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DELETE", 
      "DOCUMENT",
      "Document ID: " + id
    );
  }

  AppState.data.documents = await window.api.getDocuments();
  renderDocumentsTable();
}

/* =============================================
   =========== الدوال المضافة حديثاً ===========
   ============================================= */

// عرض بطاقة معاينة الوثيقة وبياناتها بالتفصيل داخل مودال
function viewDocument(id) {
  const doc = AppState.data.documents.find(
    d => String(d.id) === String(id)
  );

  if (!doc) {
    alert("الوثيقة غير موجودة");
    return;
  }

  openModalHtml("modal-view-document", `
    <div class="modal" style="min-width:700px">
      <div class="modal-header">
        <span class="modal-title">
          ${safeHtml(doc.title || "")}
        </span>

        <button
          class="modal-close"
          onclick="closeModal('modal-view-document')"
        >
          ×
        </button>
      </div>

      <div style="padding:20px">
        <p><b>النوع:</b> ${safeHtml(doc.type || "")}</p>
        <p><b>العميل:</b> ${safeHtml(doc.customer_name || "")}</p>
        <p><b>المشروع:</b> ${safeHtml(doc.project_name || "")}</p>
        <p><b>التاريخ:</b> ${safeHtml(doc.date || "")}</p>

        <br>
        <p><b>المسار:</b></p>
        <div class="card" style="padding:10px; background:#f9f9f9; word-break:break-all;">
          ${safeHtml(doc.path || "")}
        </div>

        <br>
        <p><b>الملاحظة:</b></p>
        <div class="card" style="padding:10px; background:#f9f9f9;">
          ${safeHtml(doc.note || "-")}
        </div>
      </div>

      <div class="modal-footer">
        <button
          class="btn btn-success"
          onclick="openDocumentPathById('${doc.id}')"
        >
          📂 فتح الملف
        </button>

        <button
          class="btn btn-outline"
          onclick="closeModal('modal-view-document')"
        >
          إغلاق
        </button>
      </div>
    </div>
  `);

  openModal("modal-view-document");
}

// توجيه أمر تعديل الوثيقة بفتح النموذج وإدخال المعرف المطلوب
function editDocument(id) {
  openDocumentForm(id);
}

// إنشاء نسخة مطابقة من وثيقة معينة وحفظها تلقائياً باسم مميز
async function duplicateDocument(id) {
  const doc = AppState.data.documents.find(
    d => String(d.id) === String(id)
  );

  if (!doc) return;

  const copy = {
    ...doc,
    id: Date.now().toString(),
    title: doc.title + " (Copie)",
    date: new Date().toISOString().split("T")[0]
  };

  await window.api.saveDocument(copy);

  AppState.data.documents = await window.api.getDocuments();
  renderDocumentsTable();

  alert("تم نسخ الوثيقة");
}

// فتح نافذة طباعة مخصصة للوثيقة الحالية
function printDocument(id) {
  const doc = AppState.data.documents.find(
    d => String(d.id) === String(id)
  );

  if (!doc) return;

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>${safeHtml(doc.title || "")}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; line-height: 1.6; direction: rtl; }
        h1 { color: #333; border-bottom: 2px solid #714B67; padding-bottom: 10px; }
        .info-p { font-size: 16px; margin: 12px 0; }
        .info-p b { color: #714B67; min-width: 100px; display: inline-block; }
        .block-card { background: #f7f7f7; padding: 15px; border: 1px solid #eee; border-radius: 6px; margin-top: 10px; }
      </style>
    </head>

    <body>
      <h1>${safeHtml(doc.title || "")}</h1>

      <div class="info-p"><b>النوع:</b> ${safeHtml(doc.type || "")}</div>
      <div class="info-p"><b>العميل:</b> ${safeHtml(doc.customer_name || "-")}</div>
      <div class="info-p"><b>المشروع:</b> ${safeHtml(doc.project_name || "-")}</div>
      <div class="info-p"><b>التاريخ:</b> ${safeHtml(doc.date || "")}</div>
      
      <div class="info-p"><b>المسار:</b></div>
      <div class="block-card" style="word-break: break-all;">${safeHtml(doc.path || "")}</div>

      <div class="info-p"><b>الملاحظة:</b></div>
      <div class="block-card">${safeHtml(doc.note || "-")}</div>

      <script>
        window.onload = function() {
          window.print();
        };
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}