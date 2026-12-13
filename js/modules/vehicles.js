/* =============================================
   OH TECH ERP — VEHICLES MANAGEMENT
   المركبات، الوثائق، الصيانة، التنبيهات والمصاريف
   ============================================= */

let activeVehicleTab = "vehicles";

const VEHICLE_DOCUMENT_TYPES = {
  insurance: "التأمين",
  technical: "المراقبة التقنية",
  vignette: "قسيمة السيارات",
  authorization: "رخصة / اعتماد",
  other: "وثيقة أخرى"
};

const VEHICLE_MAINTENANCE_TYPES = {
  oil: "تغيير الزيت",
  oil_filter: "فلتر الزيت",
  air_filter: "فلتر الهواء",
  fuel_filter: "فلتر الوقود",
  tires: "العجلات",
  battery: "البطارية",
  brakes: "الفرامل",
  engine: "الميكانيك / المحرك",
  electrical: "كهرباء المركبة",
  cooling: "نظام التبريد",
  suspension: "التعليق",
  general: "صيانة عامة",
  other: "أخرى"
};

const VEHICLE_EXPENSE_TYPES = {
  fuel: "وقود",
  maintenance: "صيانة",
  insurance: "تأمين",
  technical: "مراقبة تقنية",
  vignette: "قسيمة سيارات",
  spare_parts: "قطع غيار",
  washing: "غسيل",
  toll: "طريق / رسوم",
  fine: "مخالفة",
  other: "أخرى"
};

function vehicleSafe(value) {
  return typeof safeHtml === "function"
    ? safeHtml(value ?? "")
    : String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}

function vehicleFmt(value) {
  return typeof fmt === "function"
    ? fmt(Number(value || 0))
    : Number(value || 0).toLocaleString("fr-DZ");
}

function vehicleToday() {
  return new Date().toISOString().split("T")[0];
}

function vehicleDateDiff(dateValue) {
  if (!dateValue) return null;
  const target = new Date(dateValue + "T00:00:00");
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

function vehicleById(id) {
  return (AppState.data.vehicles || []).find(v => String(v.id) === String(id));
}

function vehicleName(id) {
  const vehicle = vehicleById(id);
  return vehicle ? `${vehicle.name || vehicle.brand || "مركبة"} — ${vehicle.plate || "بدون ترقيم"}` : "مركبة غير معروفة";
}

function vehicleStatusBadge(status) {
  const map = {
    active: ["badge-success", "نشطة"],
    maintenance: ["badge-warning", "في الصيانة"],
    stopped: ["badge-danger", "متوقفة"],
    sold: ["badge-info", "مباعة"]
  };
  const item = map[status] || ["badge-info", status || "غير محدد"];
  return `<span class="badge ${item[0]}">${item[1]}</span>`;
}

function vehicleExpiryBadge(dateValue) {
  if (!dateValue) return `<span class="badge badge-info">غير مسجل</span>`;
  const days = vehicleDateDiff(dateValue);
  if (days === null) return `<span class="badge badge-info">${vehicleSafe(dateValue)}</span>`;
  if (days < 0) return `<span class="badge badge-danger">منتهية منذ ${Math.abs(days)} يوم</span>`;
  if (days === 0) return `<span class="badge badge-danger">تنتهي اليوم</span>`;
  if (days <= 30) return `<span class="badge badge-warning">متبقي ${days} يوم</span>`;
  return `<span class="badge badge-success">سارية — ${vehicleSafe(dateValue)}</span>`;
}

async function loadVehicleData() {
  AppState.data.vehicles = await window.api.getVehicles?.() || [];
  AppState.data.vehicleDocuments = await window.api.getVehicleDocuments?.() || [];
  AppState.data.vehicleMaintenance = await window.api.getVehicleMaintenance?.() || [];
  AppState.data.vehicleExpenses = await window.api.getVehicleExpenses?.() || [];
}

async function renderVehicles() {
  const app = document.getElementById("app");
  if (!app) return;

  await loadVehicleData();

  app.innerHTML = `
    ${vehicleLocalStyles()}
    <div class="page-header vehicle-page-head">
      <div>
        <h1>🚗 إدارة المركبات والأسطول</h1>
        <p>متابعة التأمين، المراقبة التقنية، القسيمة، الصيانة، الكيلومترات والمصاريف</p>
      </div>
      <button class="btn btn-primary" onclick="openVehicleForm()">+ مركبة جديدة</button>
    </div>

    <div id="vehicles-stats"></div>

    <div class="tabs vehicle-tabs">
      <button class="tab ${activeVehicleTab === "vehicles" ? "active" : ""}" onclick="switchVehicleTab('vehicles')">🚗 المركبات</button>
      <button class="tab ${activeVehicleTab === "documents" ? "active" : ""}" onclick="switchVehicleTab('documents')">📄 الوثائق</button>
      <button class="tab ${activeVehicleTab === "maintenance" ? "active" : ""}" onclick="switchVehicleTab('maintenance')">🔧 الصيانة</button>
      <button class="tab ${activeVehicleTab === "alerts" ? "active" : ""}" onclick="switchVehicleTab('alerts')">🔔 التنبيهات</button>
      <button class="tab ${activeVehicleTab === "expenses" ? "active" : ""}" onclick="switchVehicleTab('expenses')">💰 المصاريف</button>
    </div>

    <div id="vehicle-tab-content"></div>
  `;

  renderVehicleStats();
  renderVehicleActiveTab();
}

function switchVehicleTab(tabName) {
  activeVehicleTab = tabName;
  document.querySelectorAll(".vehicle-tabs .tab").forEach(btn => btn.classList.remove("active"));
  const tabs = ["vehicles", "documents", "maintenance", "alerts", "expenses"];
  const index = tabs.indexOf(tabName);
  const button = document.querySelectorAll(".vehicle-tabs .tab")[index];
  if (button) button.classList.add("active");
  renderVehicleActiveTab();
}

function renderVehicleActiveTab() {
  if (activeVehicleTab === "documents") return renderVehicleDocumentsTab();
  if (activeVehicleTab === "maintenance") return renderVehicleMaintenanceTab();
  if (activeVehicleTab === "alerts") return renderVehicleAlertsTab();
  if (activeVehicleTab === "expenses") return renderVehicleExpensesTab();
  renderVehiclesTab();
}

function getVehicleAlerts() {
  const alerts = [];
  const vehicles = AppState.data.vehicles || [];
  const documents = AppState.data.vehicleDocuments || [];
  const maintenance = AppState.data.vehicleMaintenance || [];

  documents.forEach(doc => {
    const days = vehicleDateDiff(doc.end_date);
    if (days !== null && days <= 30) {
      alerts.push({
        id: `doc-${doc.id}`,
        vehicle_id: doc.vehicle_id,
        type: "document",
        title: VEHICLE_DOCUMENT_TYPES[doc.type] || doc.type || "وثيقة",
        due: doc.end_date,
        days,
        level: days < 0 ? "danger" : "warning",
        action: "documents"
      });
    }
  });

  maintenance.forEach(item => {
    const vehicle = vehicles.find(v => String(v.id) === String(item.vehicle_id));
    if (!vehicle) return;

    const days = vehicleDateDiff(item.next_date);
    const currentKm = Number(vehicle.km || 0);
    const nextKm = Number(item.next_km || 0);
    const kmRemaining = nextKm > 0 ? nextKm - currentKm : null;

    if ((days !== null && days <= 30) || (kmRemaining !== null && kmRemaining <= 1000)) {
      alerts.push({
        id: `maint-${item.id}`,
        vehicle_id: item.vehicle_id,
        type: "maintenance",
        title: VEHICLE_MAINTENANCE_TYPES[item.type] || item.type || "صيانة",
        due: item.next_date || "",
        days,
        kmRemaining,
        level: (days !== null && days < 0) || (kmRemaining !== null && kmRemaining <= 0) ? "danger" : "warning",
        action: "maintenance"
      });
    }
  });

  return alerts.sort((a, b) => {
    const av = a.days ?? 999999;
    const bv = b.days ?? 999999;
    return av - bv;
  });
}

function renderVehicleStats() {
  const vehicles = AppState.data.vehicles || [];
  const expenses = AppState.data.vehicleExpenses || [];
  const alerts = getVehicleAlerts();
  const active = vehicles.filter(v => v.status === "active").length;
  const maintenanceCount = vehicles.filter(v => v.status === "maintenance").length;
  const currentMonth = vehicleToday().slice(0, 7);
  const monthExpenses = expenses
    .filter(x => String(x.date || "").slice(0, 7) === currentMonth)
    .reduce((sum, x) => sum + Number(x.amount || 0), 0);

  const el = document.getElementById("vehicles-stats");
  if (!el) return;
  el.innerHTML = `
    <div class="stats-row vehicle-stats-grid">
      <div class="stat-card"><div class="stat-value">${vehicles.length}</div><div class="stat-label">إجمالي المركبات</div></div>
      <div class="stat-card"><div class="stat-value">${active}</div><div class="stat-label">مركبات نشطة</div></div>
      <div class="stat-card danger"><div class="stat-value">${maintenanceCount}</div><div class="stat-label">في الصيانة</div></div>
      <div class="stat-card ${alerts.length ? "danger" : ""}"><div class="stat-value">${alerts.length}</div><div class="stat-label">تنبيهات مستحقة</div></div>
      <div class="stat-card"><div class="stat-value">${vehicleFmt(monthExpenses)} دج</div><div class="stat-label">مصاريف هذا الشهر</div></div>
    </div>`;
}

function renderVehiclesTab() {
  const el = document.getElementById("vehicle-tab-content");
  const vehicles = AppState.data.vehicles || [];
  const documents = AppState.data.vehicleDocuments || [];

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة المركبات</div>
        <div class="vehicle-toolbar">
          <input id="vehicle-search" placeholder="بحث بالترقيم أو الاسم أو السائق..." oninput="renderVehiclesTable()">
          <button class="btn btn-primary" onclick="openVehicleForm()">+ مركبة</button>
        </div>
      </div>
      <div id="vehicles-table"></div>
    </div>`;

  renderVehiclesTable();
}

function latestVehicleDocument(vehicleId, type) {
  return (AppState.data.vehicleDocuments || [])
    .filter(d => String(d.vehicle_id) === String(vehicleId) && d.type === type)
    .sort((a, b) => String(b.end_date || "").localeCompare(String(a.end_date || "")))[0];
}

function renderVehiclesTable() {
  const el = document.getElementById("vehicles-table");
  if (!el) return;
  const search = String(document.getElementById("vehicle-search")?.value || "").toLowerCase();
  const vehicles = (AppState.data.vehicles || []).filter(v => {
    return [v.code, v.name, v.plate, v.brand, v.model, v.driver]
      .some(value => String(value || "").toLowerCase().includes(search));
  });

  el.innerHTML = `
    <div class="table-responsive">
      <table>
        <thead><tr>
          <th>الكود</th><th>المركبة</th><th>الترقيم</th><th>السائق</th><th>العداد</th>
          <th>التأمين</th><th>المراقبة</th><th>القسيمة</th><th>الحالة</th><th>إجراءات</th>
        </tr></thead>
        <tbody>
          ${vehicles.length ? vehicles.map(v => {
            const insurance = latestVehicleDocument(v.id, "insurance") || { end_date: v.insurance_end };
            const technical = latestVehicleDocument(v.id, "technical") || { end_date: v.technical_end };
            const vignette = latestVehicleDocument(v.id, "vignette") || { end_date: v.vignette_end };
            return `<tr>
              <td><code>${vehicleSafe(v.code || "-")}</code></td>
              <td><strong>${vehicleSafe(v.name || "")}</strong><br><small>${vehicleSafe([v.brand, v.model, v.year].filter(Boolean).join(" — "))}</small></td>
              <td>${vehicleSafe(v.plate || "-")}</td>
              <td>${vehicleSafe(v.driver || "-")}</td>
              <td><strong>${vehicleFmt(v.km || 0)} km</strong></td>
              <td>${vehicleExpiryBadge(insurance.end_date)}</td>
              <td>${vehicleExpiryBadge(technical.end_date)}</td>
              <td>${vehicleExpiryBadge(vignette.end_date)}</td>
              <td>${vehicleStatusBadge(v.status)}</td>
              <td class="actions-cell"><div class="table-actions nowrap">
                <button class="btn btn-sm btn-info" onclick="printVehicleReport('${v.id}')" title="تقرير">🖨</button>
                <button class="btn btn-sm btn-warning" onclick="openVehicleForm('${v.id}')" title="تعديل">✏️</button>
                <button class="btn btn-sm btn-danger" onclick="removeVehicle('${v.id}')" title="حذف">🗑</button>
              </div></td>
            </tr>`;
          }).join("") : `<tr><td colspan="10" class="vehicle-empty">لا توجد مركبات</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

function vehicleOptions(selected = "") {
  return (AppState.data.vehicles || []).map(v =>
    `<option value="${vehicleSafe(v.id)}" ${String(v.id) === String(selected) ? "selected" : ""}>${vehicleSafe(vehicleName(v.id))}</option>`
  ).join("");
}

function openVehicleForm(id = "") {
  const current = id ? vehicleById(id) : null;
  openModalHtml("modal-vehicle", `
    <div class="modal vehicle-modal">
      <div class="modal-header"><span class="modal-title">${current ? "تعديل مركبة" : "مركبة جديدة"}</span><button class="modal-close" onclick="closeModal('modal-vehicle')">×</button></div>
      <div class="form-grid">
        <div class="form-group"><label>الكود الداخلي</label><input id="vehicle-code"></div>
        <div class="form-group"><label>رقم التسجيل *</label><input id="vehicle-plate"></div>
        <div class="form-group"><label>اسم المركبة *</label><input id="vehicle-name" placeholder="مثال: Fiat Doblo Service"></div>
        <div class="form-group"><label>العلامة</label><input id="vehicle-brand"></div>
        <div class="form-group"><label>الموديل</label><input id="vehicle-model"></div>
        <div class="form-group"><label>السنة</label><input id="vehicle-year" type="number"></div>
        <div class="form-group"><label>الوقود</label><select id="vehicle-fuel"><option value="diesel">ديزل</option><option value="gasoline">بنزين</option><option value="gpl">GPL</option><option value="electric">كهربائي</option><option value="other">آخر</option></select></div>
        <div class="form-group"><label>السائق / المسؤول</label><input id="vehicle-driver"></div>
        <div class="form-group"><label>العداد الحالي (km)</label><input id="vehicle-km" type="number" min="0"></div>
        <div class="form-group"><label>الحالة</label><select id="vehicle-status"><option value="active">نشطة</option><option value="maintenance">في الصيانة</option><option value="stopped">متوقفة</option><option value="sold">مباعة</option></select></div>
        <div class="form-group" style="grid-column:1/-1"><label>ملاحظات</label><textarea id="vehicle-notes"></textarea></div>
      </div>
      <input id="vehicle-id" type="hidden">
      <div class="modal-footer"><button class="btn btn-outline" onclick="closeModal('modal-vehicle')">إلغاء</button><button class="btn btn-primary" onclick="submitVehicleForm()">حفظ</button></div>
    </div>`);

  const v = current || {};
  document.getElementById("vehicle-id").value = v.id || "";
  document.getElementById("vehicle-code").value = v.code || `VEH-${String(Date.now()).slice(-5)}`;
  document.getElementById("vehicle-plate").value = v.plate || "";
  document.getElementById("vehicle-name").value = v.name || "";
  document.getElementById("vehicle-brand").value = v.brand || "";
  document.getElementById("vehicle-model").value = v.model || "";
  document.getElementById("vehicle-year").value = v.year || "";
  document.getElementById("vehicle-fuel").value = v.fuel || "diesel";
  document.getElementById("vehicle-driver").value = v.driver || "";
  document.getElementById("vehicle-km").value = Number(v.km || 0);
  document.getElementById("vehicle-status").value = v.status || "active";
  document.getElementById("vehicle-notes").value = v.notes || "";
  openModal("modal-vehicle");
}

async function submitVehicleForm() {
  const vehicle = {
    id: document.getElementById("vehicle-id").value || Date.now().toString(),
    code: document.getElementById("vehicle-code").value.trim(),
    plate: document.getElementById("vehicle-plate").value.trim(),
    name: document.getElementById("vehicle-name").value.trim(),
    brand: document.getElementById("vehicle-brand").value.trim(),
    model: document.getElementById("vehicle-model").value.trim(),
    year: Number(document.getElementById("vehicle-year").value || 0),
    fuel: document.getElementById("vehicle-fuel").value,
    driver: document.getElementById("vehicle-driver").value.trim(),
    km: Number(document.getElementById("vehicle-km").value || 0),
    status: document.getElementById("vehicle-status").value,
    notes: document.getElementById("vehicle-notes").value.trim()
  };
  if (!vehicle.name || !vehicle.plate) return alert("اكتب اسم المركبة ورقم التسجيل");
  await window.api.saveVehicle(vehicle);
  if (typeof addAuditLog === "function") await addAuditLog("SAVE", "VEHICLE", `${vehicle.name} — ${vehicle.plate}`);
  closeModal("modal-vehicle");
  await loadVehicleData();
  renderVehicleStats();
  renderVehiclesTab();
}

async function removeVehicle(id) {
  if (!confirm("حذف المركبة؟ لا يمكن حذف مركبة لها وثائق أو صيانة أو مصاريف.")) return;
  try {
    await window.api.deleteVehicle(id);
    if (typeof addAuditLog === "function") await addAuditLog("DELETE", "VEHICLE", `Vehicle ID: ${id}`);
    await loadVehicleData();
    renderVehicleStats();
    renderVehiclesTab();
  } catch (error) {
    alert(error.message || String(error));
  }
}

function renderVehicleDocumentsTab() {
  const el = document.getElementById("vehicle-tab-content");
  const docs = AppState.data.vehicleDocuments || [];
  el.innerHTML = `
    <div class="card">
      <div class="card-header"><div class="card-title">الوثائق القانونية للمركبات</div><button class="btn btn-primary" onclick="openVehicleDocumentForm()">+ وثيقة</button></div>
      <div class="table-responsive"><table><thead><tr><th>المركبة</th><th>الوثيقة</th><th>الرقم</th><th>البداية</th><th>النهاية</th><th>الحالة</th><th>التكلفة</th><th>إجراءات</th></tr></thead><tbody>
      ${docs.length ? docs.slice().sort((a,b)=>String(a.end_date||"").localeCompare(String(b.end_date||""))).map(doc => `<tr>
        <td>${vehicleSafe(vehicleName(doc.vehicle_id))}</td><td>${vehicleSafe(VEHICLE_DOCUMENT_TYPES[doc.type] || doc.type)}</td><td>${vehicleSafe(doc.number || "-")}</td>
        <td>${vehicleSafe(doc.start_date || "-")}</td><td>${vehicleSafe(doc.end_date || "-")}</td><td>${vehicleExpiryBadge(doc.end_date)}</td><td>${vehicleFmt(doc.cost || 0)} دج</td>
        <td class="actions-cell"><div class="table-actions nowrap"><button class="btn btn-sm btn-info" onclick="openVehicleDocumentPath('${doc.id}')" title="فتح الملف">📂</button><button class="btn btn-sm btn-warning" onclick="openVehicleDocumentForm('${doc.id}')">✏️</button><button class="btn btn-sm btn-danger" onclick="removeVehicleDocument('${doc.id}')">🗑</button></div></td>
      </tr>`).join("") : `<tr><td colspan="8" class="vehicle-empty">لا توجد وثائق</td></tr>`}
      </tbody></table></div>
    </div>`;
}

function openVehicleDocumentForm(id = "") {
  if (!(AppState.data.vehicles || []).length) return alert("أضف مركبة أولًا");
  const current = (AppState.data.vehicleDocuments || []).find(x => String(x.id) === String(id)) || {};
  openModalHtml("modal-vehicle-document", `
    <div class="modal vehicle-modal"><div class="modal-header"><span class="modal-title">${id ? "تعديل وثيقة" : "وثيقة مركبة جديدة"}</span><button class="modal-close" onclick="closeModal('modal-vehicle-document')">×</button></div>
    <div class="form-grid">
      <div class="form-group"><label>المركبة *</label><select id="vdoc-vehicle">${vehicleOptions(current.vehicle_id)}</select></div>
      <div class="form-group"><label>نوع الوثيقة</label><select id="vdoc-type">${Object.entries(VEHICLE_DOCUMENT_TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div>
      <div class="form-group"><label>رقم الوثيقة</label><input id="vdoc-number"></div>
      <div class="form-group"><label>الشركة / الهيئة</label><input id="vdoc-provider"></div>
      <div class="form-group"><label>تاريخ البداية</label><input id="vdoc-start" type="date"></div>
      <div class="form-group"><label>تاريخ النهاية *</label><input id="vdoc-end" type="date"></div>
      <div class="form-group"><label>التكلفة</label><input id="vdoc-cost" type="number" min="0"></div>
      <div class="form-group"><label>مسار الملف</label><div class="vehicle-file-row"><input id="vdoc-path"><button class="btn btn-outline" onclick="chooseVehicleDocumentFile()">اختيار</button></div></div>
      <div class="form-group" style="grid-column:1/-1"><label>ملاحظة</label><textarea id="vdoc-note"></textarea></div>
    </div><input id="vdoc-id" type="hidden"><div class="modal-footer"><button class="btn btn-outline" onclick="closeModal('modal-vehicle-document')">إلغاء</button><button class="btn btn-primary" onclick="submitVehicleDocumentForm()">حفظ</button></div></div>`);
  document.getElementById("vdoc-id").value = current.id || "";
  document.getElementById("vdoc-type").value = current.type || "insurance";
  document.getElementById("vdoc-number").value = current.number || "";
  document.getElementById("vdoc-provider").value = current.provider || "";
  document.getElementById("vdoc-start").value = current.start_date || vehicleToday();
  document.getElementById("vdoc-end").value = current.end_date || "";
  document.getElementById("vdoc-cost").value = Number(current.cost || 0);
  document.getElementById("vdoc-path").value = current.path || "";
  document.getElementById("vdoc-note").value = current.note || "";
  openModal("modal-vehicle-document");
}

async function chooseVehicleDocumentFile() {
  const path = await window.api.chooseFile?.();
  if (path) document.getElementById("vdoc-path").value = path;
}

async function submitVehicleDocumentForm() {
  const item = {
    id: document.getElementById("vdoc-id").value || Date.now().toString(), vehicle_id: document.getElementById("vdoc-vehicle").value,
    type: document.getElementById("vdoc-type").value, number: document.getElementById("vdoc-number").value.trim(), provider: document.getElementById("vdoc-provider").value.trim(),
    start_date: document.getElementById("vdoc-start").value, end_date: document.getElementById("vdoc-end").value,
    cost: Number(document.getElementById("vdoc-cost").value || 0), path: document.getElementById("vdoc-path").value.trim(), note: document.getElementById("vdoc-note").value.trim()
  };
  if (!item.vehicle_id || !item.end_date) return alert("اختر المركبة واكتب تاريخ نهاية الوثيقة");
  await window.api.saveVehicleDocument(item);
  if (item.cost > 0 && confirm("هل تريد تسجيل تكلفة الوثيقة ضمن مصاريف المركبة؟")) {
    await window.api.saveVehicleExpense({ id: Date.now().toString(), vehicle_id: item.vehicle_id, type: item.type, date: item.start_date || vehicleToday(), amount: item.cost, supplier: item.provider, ref: item.number, notes: `تكلفة ${VEHICLE_DOCUMENT_TYPES[item.type] || item.type}` });
  }
  closeModal("modal-vehicle-document"); await loadVehicleData(); renderVehicleStats(); renderVehicleDocumentsTab();
}

async function openVehicleDocumentPath(id) {
  const doc = (AppState.data.vehicleDocuments || []).find(x => String(x.id) === String(id));
  if (!doc?.path) return alert("لا يوجد ملف مرفق");
  const result = await window.api.openFilePath(doc.path); if (result) alert("تعذر فتح الملف:\n" + result);
}

async function removeVehicleDocument(id) { if (!confirm("حذف الوثيقة؟")) return; await window.api.deleteVehicleDocument(id); await loadVehicleData(); renderVehicleStats(); renderVehicleDocumentsTab(); }

function renderVehicleMaintenanceTab() {
  const el = document.getElementById("vehicle-tab-content"); const rows = AppState.data.vehicleMaintenance || [];
  el.innerHTML = `<div class="card"><div class="card-header"><div class="card-title">سجل الصيانة الدورية</div><button class="btn btn-primary" onclick="openVehicleMaintenanceForm()">+ عملية صيانة</button></div>
  <div class="table-responsive"><table><thead><tr><th>المركبة</th><th>العملية</th><th>التاريخ</th><th>العداد</th><th>التكلفة</th><th>القادم بالتاريخ</th><th>القادم بالعداد</th><th>إجراءات</th></tr></thead><tbody>
  ${rows.length ? rows.slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).map(x=>`<tr><td>${vehicleSafe(vehicleName(x.vehicle_id))}</td><td>${vehicleSafe(VEHICLE_MAINTENANCE_TYPES[x.type] || x.type)}</td><td>${vehicleSafe(x.date||"-")}</td><td>${vehicleFmt(x.km||0)} km</td><td>${vehicleFmt(x.cost||0)} دج</td><td>${vehicleExpiryBadge(x.next_date)}</td><td>${x.next_km ? vehicleFmt(x.next_km)+" km" : "-"}</td><td class="actions-cell"><div class="table-actions nowrap"><button class="btn btn-sm btn-warning" onclick="openVehicleMaintenanceForm('${x.id}')">✏️</button><button class="btn btn-sm btn-danger" onclick="removeVehicleMaintenance('${x.id}')">🗑</button></div></td></tr>`).join("") : `<tr><td colspan="8" class="vehicle-empty">لا توجد عمليات صيانة</td></tr>`}
  </tbody></table></div></div>`;
}

function openVehicleMaintenanceForm(id = "") {
  if (!(AppState.data.vehicles || []).length) return alert("أضف مركبة أولًا");
  const current = (AppState.data.vehicleMaintenance || []).find(x => String(x.id) === String(id)) || {};
  openModalHtml("modal-vehicle-maintenance", `<div class="modal vehicle-modal"><div class="modal-header"><span class="modal-title">${id?"تعديل صيانة":"عملية صيانة جديدة"}</span><button class="modal-close" onclick="closeModal('modal-vehicle-maintenance')">×</button></div><div class="form-grid">
  <div class="form-group"><label>المركبة *</label><select id="vmaint-vehicle" onchange="fillVehicleCurrentKm()">${vehicleOptions(current.vehicle_id)}</select></div>
  <div class="form-group"><label>نوع الصيانة</label><select id="vmaint-type">${Object.entries(VEHICLE_MAINTENANCE_TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div>
  <div class="form-group"><label>التاريخ</label><input id="vmaint-date" type="date"></div><div class="form-group"><label>العداد وقت الصيانة</label><input id="vmaint-km" type="number" min="0"></div>
  <div class="form-group"><label>التكلفة</label><input id="vmaint-cost" type="number" min="0"></div><div class="form-group"><label>الورشة / المزوّد</label><input id="vmaint-provider"></div>
  <div class="form-group"><label>التاريخ القادم</label><input id="vmaint-next-date" type="date"></div><div class="form-group"><label>العداد القادم</label><input id="vmaint-next-km" type="number" min="0"></div>
  <div class="form-group" style="grid-column:1/-1"><label>تفاصيل / قطع مستبدلة</label><textarea id="vmaint-note"></textarea></div></div><input id="vmaint-id" type="hidden"><div class="modal-footer"><button class="btn btn-outline" onclick="closeModal('modal-vehicle-maintenance')">إلغاء</button><button class="btn btn-primary" onclick="submitVehicleMaintenanceForm()">حفظ</button></div></div>`);
  document.getElementById("vmaint-id").value=current.id||""; document.getElementById("vmaint-type").value=current.type||"oil"; document.getElementById("vmaint-date").value=current.date||vehicleToday();
  document.getElementById("vmaint-cost").value=Number(current.cost||0); document.getElementById("vmaint-provider").value=current.provider||""; document.getElementById("vmaint-next-date").value=current.next_date||""; document.getElementById("vmaint-next-km").value=current.next_km||""; document.getElementById("vmaint-note").value=current.note||"";
  document.getElementById("vmaint-km").value=current.km||vehicleById(document.getElementById("vmaint-vehicle").value)?.km||0; openModal("modal-vehicle-maintenance");
}

function fillVehicleCurrentKm() { const v=vehicleById(document.getElementById("vmaint-vehicle").value); if(v) document.getElementById("vmaint-km").value=Number(v.km||0); }

async function submitVehicleMaintenanceForm() {
  const item={id:document.getElementById("vmaint-id").value||Date.now().toString(),vehicle_id:document.getElementById("vmaint-vehicle").value,type:document.getElementById("vmaint-type").value,date:document.getElementById("vmaint-date").value,km:Number(document.getElementById("vmaint-km").value||0),cost:Number(document.getElementById("vmaint-cost").value||0),provider:document.getElementById("vmaint-provider").value.trim(),next_date:document.getElementById("vmaint-next-date").value,next_km:Number(document.getElementById("vmaint-next-km").value||0),note:document.getElementById("vmaint-note").value.trim()};
  if(!item.vehicle_id||!item.date)return alert("اختر المركبة والتاريخ"); await window.api.saveVehicleMaintenance(item);
  const vehicle=vehicleById(item.vehicle_id); if(vehicle&&item.km>Number(vehicle.km||0)){vehicle.km=item.km; await window.api.saveVehicle(vehicle);}
  if(item.cost>0&&confirm("هل تريد تسجيل تكلفة الصيانة ضمن مصاريف المركبة؟")){await window.api.saveVehicleExpense({id:Date.now().toString(),vehicle_id:item.vehicle_id,type:"maintenance",date:item.date,amount:item.cost,km:item.km,supplier:item.provider,ref:"",notes:VEHICLE_MAINTENANCE_TYPES[item.type]||item.type});}
  closeModal("modal-vehicle-maintenance"); await loadVehicleData(); renderVehicleStats(); renderVehicleMaintenanceTab();
}

async function removeVehicleMaintenance(id){if(!confirm("حذف عملية الصيانة؟"))return;await window.api.deleteVehicleMaintenance(id);await loadVehicleData();renderVehicleStats();renderVehicleMaintenanceTab();}

function renderVehicleAlertsTab(){const el=document.getElementById("vehicle-tab-content");const alerts=getVehicleAlerts();el.innerHTML=`<div class="card"><div class="card-header"><div class="card-title">التنبيهات القانونية والفنية</div><span class="badge ${alerts.length?"badge-danger":"badge-success"}">${alerts.length} تنبيه</span></div><div class="vehicle-alert-list">${alerts.length?alerts.map(a=>`<div class="vehicle-alert ${a.level}"><div><strong>${vehicleSafe(a.title)}</strong><div>${vehicleSafe(vehicleName(a.vehicle_id))}</div><small>${a.days!==null&&a.days!==undefined?(a.days<0?`متأخر ${Math.abs(a.days)} يوم`:`متبقي ${a.days} يوم`):""}${a.kmRemaining!==null&&a.kmRemaining!==undefined?` — ${a.kmRemaining<=0?`متجاوز بـ ${Math.abs(a.kmRemaining)} km`:`متبقي ${vehicleFmt(a.kmRemaining)} km`}`:""}</small></div><button class="btn btn-outline" onclick="switchVehicleTab('${a.action}')">معالجة</button></div>`).join(""):`<div class="vehicle-empty">✅ لا توجد تنبيهات مستحقة حاليًا</div>`}</div></div>`;}

function renderVehicleExpensesTab(){const el=document.getElementById("vehicle-tab-content");const rows=AppState.data.vehicleExpenses||[];const total=rows.reduce((s,x)=>s+Number(x.amount||0),0);el.innerHTML=`<div class="card"><div class="card-header"><div><div class="card-title">مصاريف المركبات</div><small>الإجمالي: <strong>${vehicleFmt(total)} دج</strong></small></div><button class="btn btn-primary" onclick="openVehicleExpenseForm()">+ مصروف</button></div><div class="table-responsive"><table><thead><tr><th>المركبة</th><th>النوع</th><th>التاريخ</th><th>المبلغ</th><th>العداد</th><th>المزوّد</th><th>المرجع</th><th>إجراءات</th></tr></thead><tbody>${rows.length?rows.slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).map(x=>`<tr><td>${vehicleSafe(vehicleName(x.vehicle_id))}</td><td>${vehicleSafe(VEHICLE_EXPENSE_TYPES[x.type]||x.type)}</td><td>${vehicleSafe(x.date||"-")}</td><td><strong>${vehicleFmt(x.amount||0)} دج</strong></td><td>${x.km?vehicleFmt(x.km)+" km":"-"}</td><td>${vehicleSafe(x.supplier||"-")}</td><td>${vehicleSafe(x.ref||"-")}</td><td class="actions-cell"><div class="table-actions nowrap"><button class="btn btn-sm btn-warning" onclick="openVehicleExpenseForm('${x.id}')">✏️</button><button class="btn btn-sm btn-danger" onclick="removeVehicleExpense('${x.id}')">🗑</button></div></td></tr>`).join(""):`<tr><td colspan="8" class="vehicle-empty">لا توجد مصاريف</td></tr>`}</tbody></table></div></div>`;}

function openVehicleExpenseForm(id=""){if(!(AppState.data.vehicles||[]).length)return alert("أضف مركبة أولًا");const current=(AppState.data.vehicleExpenses||[]).find(x=>String(x.id)===String(id))||{};openModalHtml("modal-vehicle-expense",`<div class="modal vehicle-modal"><div class="modal-header"><span class="modal-title">${id?"تعديل مصروف":"مصروف مركبة جديد"}</span><button class="modal-close" onclick="closeModal('modal-vehicle-expense')">×</button></div><div class="form-grid"><div class="form-group"><label>المركبة *</label><select id="vexp-vehicle">${vehicleOptions(current.vehicle_id)}</select></div><div class="form-group"><label>نوع المصروف</label><select id="vexp-type">${Object.entries(VEHICLE_EXPENSE_TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div><div class="form-group"><label>التاريخ</label><input id="vexp-date" type="date"></div><div class="form-group"><label>المبلغ *</label><input id="vexp-amount" type="number" min="0"></div><div class="form-group"><label>العداد</label><input id="vexp-km" type="number" min="0"></div><div class="form-group"><label>المزوّد</label><input id="vexp-supplier"></div><div class="form-group"><label>المرجع / رقم الوصل</label><input id="vexp-ref"></div><div class="form-group" style="grid-column:1/-1"><label>ملاحظة</label><textarea id="vexp-notes"></textarea></div></div><input id="vexp-id" type="hidden"><div class="modal-footer"><button class="btn btn-outline" onclick="closeModal('modal-vehicle-expense')">إلغاء</button><button class="btn btn-primary" onclick="submitVehicleExpenseForm()">حفظ</button></div></div>`);document.getElementById("vexp-id").value=current.id||"";document.getElementById("vexp-type").value=current.type||"fuel";document.getElementById("vexp-date").value=current.date||vehicleToday();document.getElementById("vexp-amount").value=Number(current.amount||0);document.getElementById("vexp-km").value=current.km||"";document.getElementById("vexp-supplier").value=current.supplier||"";document.getElementById("vexp-ref").value=current.ref||"";document.getElementById("vexp-notes").value=current.notes||"";openModal("modal-vehicle-expense");}

async function submitVehicleExpenseForm(){const item={id:document.getElementById("vexp-id").value||Date.now().toString(),vehicle_id:document.getElementById("vexp-vehicle").value,type:document.getElementById("vexp-type").value,date:document.getElementById("vexp-date").value,amount:Number(document.getElementById("vexp-amount").value||0),km:Number(document.getElementById("vexp-km").value||0),supplier:document.getElementById("vexp-supplier").value.trim(),ref:document.getElementById("vexp-ref").value.trim(),notes:document.getElementById("vexp-notes").value.trim()};if(!item.vehicle_id||item.amount<=0)return alert("اختر المركبة واكتب مبلغًا صحيحًا");await window.api.saveVehicleExpense(item);closeModal("modal-vehicle-expense");await loadVehicleData();renderVehicleStats();renderVehicleExpensesTab();}
async function removeVehicleExpense(id){if(!confirm("حذف المصروف؟"))return;await window.api.deleteVehicleExpense(id);await loadVehicleData();renderVehicleStats();renderVehicleExpensesTab();}

function printVehicleReport(id){const v=vehicleById(id);if(!v)return;const docs=(AppState.data.vehicleDocuments||[]).filter(x=>String(x.vehicle_id)===String(id));const maint=(AppState.data.vehicleMaintenance||[]).filter(x=>String(x.vehicle_id)===String(id));const expenses=(AppState.data.vehicleExpenses||[]).filter(x=>String(x.vehicle_id)===String(id));const total=expenses.reduce((s,x)=>s+Number(x.amount||0),0);const w=window.open("","_blank","width=1000,height=800");if(!w)return alert("تعذر فتح التقرير");w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>تقرير المركبة</title><style>body{font-family:Arial;padding:25px;color:#1f2937}h1{color:#1e3c72}table{width:100%;border-collapse:collapse;margin:15px 0}th,td{border:1px solid #ddd;padding:8px;text-align:right}th{background:#eef2f7}.head{border-bottom:4px solid #d4af37;padding-bottom:12px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.box{background:#f8fafc;padding:12px;border-radius:8px}@media print{button{display:none}}</style></head><body><button onclick="print()">طباعة</button><div class="head"><h1>OH TECH — تقرير المركبة</h1><h2>${vehicleSafe(v.name)} — ${vehicleSafe(v.plate)}</h2></div><div class="grid"><div class="box">السائق: ${vehicleSafe(v.driver||"-")}</div><div class="box">العداد: ${vehicleFmt(v.km||0)} km</div><div class="box">الحالة: ${vehicleSafe(v.status||"")}</div></div><h3>الوثائق</h3><table><tr><th>النوع</th><th>النهاية</th><th>التكلفة</th></tr>${docs.map(x=>`<tr><td>${vehicleSafe(VEHICLE_DOCUMENT_TYPES[x.type]||x.type)}</td><td>${vehicleSafe(x.end_date||"-")}</td><td>${vehicleFmt(x.cost||0)} دج</td></tr>`).join("")||"<tr><td colspan=3>لا توجد</td></tr>"}</table><h3>الصيانة</h3><table><tr><th>العملية</th><th>التاريخ</th><th>العداد</th><th>التكلفة</th></tr>${maint.map(x=>`<tr><td>${vehicleSafe(VEHICLE_MAINTENANCE_TYPES[x.type]||x.type)}</td><td>${vehicleSafe(x.date||"-")}</td><td>${vehicleFmt(x.km||0)} km</td><td>${vehicleFmt(x.cost||0)} دج</td></tr>`).join("")||"<tr><td colspan=4>لا توجد</td></tr>"}</table><h3>المصاريف — الإجمالي ${vehicleFmt(total)} دج</h3><table><tr><th>النوع</th><th>التاريخ</th><th>المبلغ</th></tr>${expenses.map(x=>`<tr><td>${vehicleSafe(VEHICLE_EXPENSE_TYPES[x.type]||x.type)}</td><td>${vehicleSafe(x.date||"-")}</td><td>${vehicleFmt(x.amount||0)} دج</td></tr>`).join("")||"<tr><td colspan=3>لا توجد</td></tr>"}</table></body></html>`);w.document.close();}

function vehicleLocalStyles(){return `<style id="vehicle-module-style">.vehicle-page-head{display:flex;justify-content:space-between;align-items:center;gap:15px}.vehicle-stats-grid{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.vehicle-tabs{margin:5px 0 18px}.vehicle-toolbar{display:flex;gap:8px;align-items:center}.vehicle-toolbar input{min-width:280px}.vehicle-modal{max-width:900px}.vehicle-file-row{display:flex;gap:8px}.vehicle-file-row input{flex:1}.vehicle-alert-list{display:grid;gap:10px}.vehicle-alert{display:flex;justify-content:space-between;align-items:center;padding:14px;border-radius:12px;border-right:5px solid #f59e0b;background:#fffbeb}.vehicle-alert.danger{border-right-color:#dc2626;background:#fef2f2}.vehicle-alert.warning{border-right-color:#f59e0b}.vehicle-empty{text-align:center;color:#777;padding:24px}@media(max-width:800px){.vehicle-page-head,.card-header,.vehicle-toolbar{align-items:stretch;flex-direction:column}.vehicle-toolbar input{min-width:0;width:100%}}</style>`;}
