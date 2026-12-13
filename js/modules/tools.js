/* =============================================
   ============== TOOLS MANAGEMENT =============
   ============================================= */

// الدالة الرئيسية لرندرة واجهة إدارة العتاد والأدوات
async function renderTools() {
  const app = document.getElementById("app");

  // جلب البيانات من الـ API وتحديث الـ AppState
  AppState.data.tools = await window.api.getTools?.() || [];
  AppState.data.employees = await window.api.getEmployees?.() || [];

  app.innerHTML = `
    <div class="page-header">
      <h1>🛠️ إدارة العتاد والأدوات الميدانية</h1>
      <p>متابعة الأجهزة، أدوات العمل، والعهدة الشخصية الموزعة على التقنيين في الورشات</p>
    </div>

    <div id="tools-stats"></div>

    <div class="card">
      <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
        <div class="card-title">قائمة المعدات والأجهزة الحالية</div>
        <button class="btn btn-primary" onclick="openToolForm()">+ إضافة عتاد جديد</button>
      </div>

      <div id="tools-table"></div>
    </div>
  `;

  renderToolsStats();
  renderToolsTable();
}

// رندرة بطاقات إحصائيات العتاد
function renderToolsStats() {
  const tools = AppState.data.tools || [];
  const available = tools.filter(t => t.status === "available").length;
  const assigned = tools.filter(t => t.status === "assigned").length;
  const maintenance = tools.filter(t => t.status === "maintenance" || t.status === "damaged").length;

  document.getElementById("tools-stats").innerHTML = `
    <div class="stats-row" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 15px; margin-bottom: 25px;">
      <div class="stat-card" style="border-right: 4px solid #4f46e5;">
        <div class="stat-value">${tools.length}</div>
        <div class="stat-label">إجمالي عدد القطع والعتاد</div>
      </div>

      <div class="stat-card" style="border-right: 4px solid #16a34a;">
        <div class="stat-value">${available}</div>
        <div class="stat-label">متاح في المخزن الرئيسي</div>
      </div>

      <div class="stat-card" style="border-right: 4px solid #2563eb;">
        <div class="stat-value">${assigned}</div>
        <div class="stat-label">موزع كعهدة لدى التقنيين</div>
      </div>

      <div class="stat-card danger" style="border-right: 4px solid #dc2626;">
        <div class="stat-value">${maintenance}</div>
        <div class="stat-label">صيانة أو تالفة تطلب تصليحاً</div>
      </div>
    </div>
  `;
}

// رندرة جدول العتاد والأدوات
function renderToolsTable() {
  const el = document.getElementById("vehicles-table") || document.getElementById("tools-table");
  const tools = AppState.data.tools || [];

  if (!el) return;

  el.innerHTML = `
    <div style="padding: 15px;">
      <table>
        <thead>
          <tr>
            <th>الرقم التلسلسلي (S/N)</th>
            <th>اسم الأداة / الجهاز</th>
            <th>الفئة</th>
            <th>الحالة التشغيلية</th>
            <th>المستلم الحالي (العهدة)</th>
            <th>تاريخ التسليم</th>
            <th>إجراءات</th>
          </tr>
        </thead>

        <tbody>
          ${
            tools.length
              ? tools.map(t => {
                  const emp = AppState.data.employees.find(e => String(e.id) === String(t.employee_id));
                  return `
                    <tr>
                      <td><code style="background: #f1f5f9; padding: 4px 8px; border-radius: 4px;">${safeHtml(t.serial_number || "---")}</code></td>
                      <td><strong>${safeHtml(t.name || "")}</strong></td>
                      <td><span class="badge" style="background:#e0f2fe; color:#0369a1;">${safeHtml(t.category || "عام")}</span></td>
                      <td>${getToolStatusBadge(t.status)}</td>
                      <td>👤 ${safeHtml(emp ? emp.name : "في المخزن الرئيسي")}</td>
                      <td>${safeHtml(t.assigned_date || "-")}</td>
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
              : `<tr><td colspan="7" style="text-align:center;color:#777;padding:20px;">لا توجد معدات مسجلة حالياً في النظام.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

// استخراج شارة الحالة الملونة للعتاد
function getToolStatusBadge(status) {
  if (status === "available") return `<span class="badge badge-success">متاح بالمخزن</span>`;
  if (status === "assigned") return `<span class="badge badge-info">قيد الاستخدام ميدانياً</span>`;
  if (status === "maintenance") return `<span class="badge badge-warning">تحت الصيانة</span>`;
  return `<span class="badge badge-danger">تالف / مفقود</span>`;
}

// فتح مودال إضافة وتعديل عتاد
function openToolForm(id) {
  openModalHtml("modal-tool", `
    <div class="modal" style="max-width: 600px;">
      <div class="modal-header">
        <span class="modal-title" id="tool-modal-title">إضافة قطعة عتاد جديدة للشركة</span>
        <button class="modal-close" onclick="closeModal('modal-tool')">×</button>
      </div>

      <div class="form-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; padding: 15px;">
        <div class="form-group">
          <label>اسم الأداة / الجهاز</label>
          <input id="tool-name" class="form-control" placeholder="مثال: جهاز لحام ألياف ضوئية">
        </div>

        <div class="form-group">
          <label>الرقم التسلسلي (Serial Number)</label>
          <input id="tool-serial" class="form-control" placeholder="S/N: 987654321">
        </div>

        <div class="form-group">
          <label>فئة العتاد (Category)</label>
          <input id="tool-category" class="form-control" placeholder="مثال: أجهزة قياس، أدوات ثقب...">
        </div>

        <div class="form-group">
          <label>الحالة</label>
          <select id="tool-status" class="form-control">
            <option value="available">متاح في المخزن</option>
            <option value="assigned">موزع كعهدة</option>
            <option value="maintenance">تحت الصيانة / التصليح</option>
            <option value="damaged">تالف / عاطل تماماً</option>
          </select>
        </div>

        <div class="form-group">
          <label>المسؤول عن العهدة الحالي</label>
          <select id="tool-employee-id" class="form-control">
            <option value="">-- متواجد بالمخزن الرئيسي --</option>
            ${AppState.data.employees.filter(e => e.status === "active").map(e => `
              <option value="${e.id}">${safeHtml(e.name)}</option>
            `).join("")}
          </select>
        </div>

        <div class="form-group">
          <label>تاريخ تسليم العهدة</label>
          <input id="tool-assigned-date" type="date" class="form-control">
        </div>
      </div>

      <div style="padding: 0 15px 15px;">
        <label>ملاحظات ومواصفات إضافية</label>
        <textarea id="tool-notes" class="form-control" rows="2" placeholder="اكتب ماركة الجهاز، حالته العامة، أو ملحقاته المستلمة معه..."></textarea>
      </div>

      <input id="tool-id" type="hidden">

      <div class="modal-footer" style="padding: 15px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: left;">
        <button class="btn btn-outline" onclick="closeModal('modal-tool')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitToolForm()">حفظ العتاد</button>
      </div>
    </div>
  `);

  // تفريغ الحقول الافتراضية
  document.getElementById("tool-id").value = "";
  document.getElementById("tool-name").value = "";
  document.getElementById("tool-serial").value = "";
  document.getElementById("tool-category").value = "";
  document.getElementById("tool-status").value = "available";
  document.getElementById("tool-employee-id").value = "";
  document.getElementById("tool-assigned-date").value = "";
  document.getElementById("tool-notes").value = "";

  if (id) {
    const t = AppState.data.tools.find(x => String(x.id) === String(id));
    if (!t) return;

    document.getElementById("tool-id").value = t.id;
    document.getElementById("tool-name").value = t.name || "";
    document.getElementById("tool-serial").value = t.serial_number || "";
    document.getElementById("tool-category").value = t.category || "";
    document.getElementById("tool-status").value = t.status || "available";
    document.getElementById("tool-employee-id").value = t.employee_id || "";
    document.getElementById("tool-assigned-date").value = t.assigned_date || "";
    document.getElementById("tool-notes").value = t.notes || "";

    document.getElementById("tool-modal-title").textContent = "✏️ تعديل بيانات العتاد";
  }

  openModal("modal-tool");
}

// حفظ وحقن النموذج السعري وقاعدة البيانات لتبويب العتاد
async function submitToolForm() {
  const id = document.getElementById("tool-id").value;
  const empId = document.getElementById("tool-employee-id").value;

  const tool = {
    id: id || Date.now().toString(),
    name: document.getElementById("tool-name").value.trim(),
    serial_number: document.getElementById("tool-serial").value.trim(),
    category: document.getElementById("tool-category").value.trim(),
    status: document.getElementById("tool-status").value,
    employee_id: empId || null,
    assigned_date: document.getElementById("tool-assigned-date").value,
    notes: document.getElementById("tool-notes").value.trim()
  };

  // تعديل تلقائي ذكي للحالة بناءً على تعيين عامل
  if (empId && tool.status === "available") {
    tool.status = "assigned";
  } else if (!empId && tool.status === "assigned") {
    tool.status = "available";
  }

  if (!tool.name) {
    alert("الرجاء إدخال اسم الأداة أو الجهاز لتمييزه");
    return;
  }

  await window.api.saveTool(tool);
  closeModal("modal-tool");

  AppState.data.tools = await window.api.getTools() || [];
  renderToolsStats();
  renderToolsTable();
}

// تسليم عهدة سريع للتقنيين مباشرة من سطر الجدول دون الحاجة لدخول المودال المعقد
function quickAssignToolModal(id) {
  const t = AppState.data.tools.find(x => String(x.id) === String(id));
  if (!t) return;

  openModalHtml("modal-quick-assign", `
    <div class="modal" style="max-width: 400px;">
      <div class="modal-header">
        <span class="modal-title">🤝 تسليم عهدة سريعة</span>
        <button class="modal-close" onclick="closeModal('modal-quick-assign')">×</button>
      </div>
      <div style="padding:15px;">
        <p>الجهاز المستهدف: <strong>${safeHtml(t.name)}</strong></p>
        <div class="form-group" style="margin-top:10px;">
          <label>اختر التقني المسؤول الميداني الحالي:</label>
          <select id="quick-emp-id" class="form-control">
            <option value="">-- استرجاع للمخزن (إلغاء العهدة) --</option>
            ${AppState.data.employees.filter(e => e.status === "active").map(e => `
              <option value="${e.id}" ${String(t.employee_id) === String(e.id) ? "selected" : ""}>${safeHtml(e.name)}</option>
            `).join("")}
          </select>
        </div>
      </div>
      <div class="modal-footer" style="padding:15px; background:#f8fafc;">
        <button class="btn btn-outline" onclick="closeModal('modal-quick-assign')">إلغاء</button>
        <button class="btn btn-primary" onclick="confirmQuickAssign('${t.id}')">تثبيت العهدة</button>
      </div>
    </div>
  `);
  openModal("modal-quick-assign");
}

// تأكيد وتحيين حركة تسليم العهدة التلقائية السريعة للتقنيين
async function confirmQuickAssign(id) {
  const t = AppState.data.tools.find(x => String(x.id) === String(id));
  if (!t) return;

  const empId = document.getElementById("quick-emp-id").value;
  t.employee_id = empId || null;
  t.status = empId ? "assigned" : "available";
  t.assigned_date = empId ? new Date().toISOString().split('T')[0] : "";

  await window.api.saveTool(t);
  closeModal("modal-quick-assign");

  AppState.data.tools = await window.api.getTools() || [];
  renderToolsStats();
  renderToolsTable();
}

// معاينة التفاصيل والملاحظات الفنية المسجلة للعتاد
function viewToolDetails(id) {
  const t = AppState.data.tools.find(x => String(x.id) === String(id));
  if (!t) return;

  const emp = AppState.data.employees.find(e => String(e.id) === String(t.employee_id));

  alert(`📋 بطاقة تعريف فنية للعتاد والعهدة:\n\n` +
        `• العتاد: ${t.name}\n` +
        `• الفئة: ${t.category || "غير محددة"}\n` +
        `• الرقم التسلسلي: ${t.serial_number || "بدون S/N"}\n` +
        `• الحالة التشغيلية: ${t.status === 'available' ? 'متواجد بالمستودع الرئيسي' : t.status === 'assigned' ? 'مستخرج في ورشة عمل ميدانية' : 'تحت التصليح أو متضرر'}\n` +
        `• المسؤول الحالي عنها: ${emp ? emp.name : "الشركة (المخزن الرئيسي)"}\n` +
        `• تاريخ الخروج: ${t.assigned_date || "لم يستخرج"}\n` +
        `• ملاحظات فنية ملحقة: ${t.notes || "لا توجد ملاحظات مسجلة"}`);
}

// حذف قطعة العتاد نهائياً من سجلات الشركة
async function removeTool(id) {
  if (!confirm("هل أنت متأكد من رغبتك في حذف هذا العتاد تماماً من قيود وسجلات الشركة؟")) return;

  await window.api.deleteTool(id);
  AppState.data.tools = await window.api.getTools() || [];
  renderToolsStats();
  renderToolsTable();
}