async function renderServices() {
  const app = document.getElementById("app");

  AppState.data.services = await window.api.getServices();

  app.innerHTML = `
    <div class="page-header">
      <h1>🔧 الخدمات</h1>
      <p>خدمات OH TECH: تركيب، صيانة، برمجة، تدخلات تقنية</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة الخدمات</div>
        <button class="btn btn-primary" onclick="openServiceForm()">+ خدمة جديدة</button>
      </div>

      <div id="services-table"></div>
    </div>
  `;

  renderServicesTable();
}

function renderServicesTable() {
  const el = document.getElementById("services-table");
  const services = AppState.data.services || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الكود</th>
          <th>الخدمة</th>
          <th>الفئة</th>
          <th>السعر</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          services.length
            ? services.map(s => `
              <tr>
                <td>${safeHtml(s.code || "")}</td>
                <td>${safeHtml(s.name || "")}</td>
                <td>${safeHtml(s.category || "")}</td>
                <td>${fmt(s.price || 0)}</td>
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
            : `<tr><td colspan="5" style="text-align:center;color:#777;">لا توجد خدمات</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openServiceForm(id) {
  openModalHtml("modal-service", `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title" id="service-modal-title">خدمة جديدة</span>
        <button class="modal-close" onclick="closeModal('modal-service')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>الكود</label>
          <input id="service-code">
        </div>

        <div class="form-group">
          <label>اسم الخدمة</label>
          <input id="service-name">
        </div>

        <div class="form-group">
          <label>الفئة</label>
          <select id="service-category">
            <option value="CCTV">كاميرات مراقبة</option>
            <option value="Electricité">كهرباء</option>
            <option value="Réseaux">شبكات</option>
            <option value="Incendie">إنذار حريق</option>
            <option value="Climatisation">تبريد وتكييف</option>
            <option value="Maintenance">صيانة</option>
            <option value="Autre">أخرى</option>
          </select>
        </div>

        <div class="form-group">
          <label>السعر</label>
          <input id="service-price" type="number" value="0">
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>الوصف</label>
          <textarea id="service-description" rows="3"></textarea>
        </div>
      </div>

      <input id="service-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-service')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitServiceForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("service-id").value = "";
  document.getElementById("service-code").value = "SRV-" + Date.now();
  document.getElementById("service-name").value = "";
  document.getElementById("service-category").value = "CCTV";
  document.getElementById("service-price").value = 0;
  document.getElementById("service-description").value = "";

  if (id) {
    const service = AppState.data.services.find(s => String(s.id) === String(id));
    if (!service) return;

    document.getElementById("service-id").value = service.id;
    document.getElementById("service-code").value = service.code || "";
    document.getElementById("service-name").value = service.name || "";
    document.getElementById("service-category").value = service.category || "Autre";
    document.getElementById("service-price").value = service.price || 0;
    document.getElementById("service-description").value = service.description || "";

    document.getElementById("service-modal-title").textContent = "تعديل خدمة";
  }

  openModal("modal-service");
}

async function submitServiceForm() {
  const id = document.getElementById("service-id").value;

  const service = {
    id: id || Date.now().toString(),
    code: document.getElementById("service-code").value.trim(),
    name: document.getElementById("service-name").value.trim(),
    category: document.getElementById("service-category").value,
    price: Number(document.getElementById("service-price").value || 0),
    description: document.getElementById("service-description").value.trim()
  };

  if (!service.name) {
    alert("اكتب اسم الخدمة");
    return;
  }

  await window.api.saveService(service);

  if (typeof addAuditLog === "function") {
  await addAuditLog(
    "SAVE",
    "SERVICE",
    "Service: " + (service.name || service.id)
  );
}

  closeModal("modal-service");

  AppState.data.services = await window.api.getServices();

  renderServicesTable();
}

async function removeService(id) {
  if (!confirm("حذف هذه الخدمة؟")) return;

  await window.api.deleteService(id);

  if (typeof addAuditLog === "function") {
  await addAuditLog(
    "DELETE",
    "SERVICE",
    "Service ID: " + id
  );
}

  AppState.data.services = await window.api.getServices();

  renderServicesTable();
}