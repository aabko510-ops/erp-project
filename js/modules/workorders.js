/* =============================================
   ============== WORK ORDERS MODULE ===========
   ============================================= */

// الدالة الرئيسية لرندرة واجهة أوامر العمل والمهمات الميدانية
async function renderWorkOrders() {
  const app = document.getElementById("app");

  // 1) جلب البيانات من الـ APIs وتحديث الـ AppState تزامناً مع قنوات الـ Electron الخلفية
  AppState.data.workOrders = await window.api.getWorkorders?.() || [];
  AppState.data.projects = await window.api.getProjects?.() || [];
  AppState.data.employees = await window.api.getEmployees?.() || [];

  // 2) بناء التشكيل البصري للواجهة
  app.innerHTML = `
    <div class="page-header" style="display: flex; justify-content: space-between; align-items: center;">
      <div>
        <h1>📋 إدارة أوامر العمل والمهمات الميدانية</h1>
        <p>تكليف التقنيين بمهام التركيب، الصيانة، وتتبع حالات التنفيذ الفورية في الورشات</p>
      </div>
      <button class="btn btn-primary" onclick="openWorkOrderForm()">➕ إصدار أمر عمل جديد</button>
    </div>

    <div id="workorders-stats-panel"></div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">🧾 سجل أوامر التكليف والمهمات الحالية</div>
      </div>
      <div style="padding: 15px;">
        <table>
          <thead>
            <tr>
              <th>رقم الأمر</th>
              <th>طبيعة المهمة</th>
              <th>المشروع / الورشة</th>
              <th>التقني المسؤول</th>
              <th>تاريخ التكليف</th>
              <th>درجة الخطورة</th>
              <th>حالة التنفيذ</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody id="workorders-table-body">
            ${renderWorkOrderTableRows()}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderWorkOrdersStats();
}

/* =============================================
   ============= دالات الرندرة الفرعية ============
   ============================================= */

// 1) حساب إحصائيات وحالات أوامر العمل
function renderWorkOrdersStats() {
  const orders = AppState.data.workOrders || [];
  const pending = orders.filter(o => o.status === "pending" || o.status === "قيد الانتظار").length;
  const inProgress = orders.filter(o => o.status === "in_progress" || o.status === "قيد التنفيذ").length;
  const completed = orders.filter(o => o.status === "completed" || o.status === "مكتمل").length;

  document.getElementById("workorders-stats-panel").innerHTML = `
    <div class="stats-row" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 15px; margin-bottom: 25px;">
      <div class="stat-card" style="border-right: 4px solid #4f46e5;">
        <div class="stat-value">${orders.length}</div>
        <div class="stat-label">إجمالي أوامر العمل الصادرة</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #ea580c; background: #fff7ed;">
        <div class="stat-value" style="color: #ea580c;">${pending}</div>
        <div class="stat-label">⏳ مهام في انتظار الانطلاق</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #2563eb; background: #eff6ff;">
        <div class="stat-value" style="color: #2563eb;">${inProgress}</div>
        <div class="stat-label">⚡ قيد العمل ميدانياً حالياً</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #16a34a; background: #f0fdf4;">
        <div class="stat-value" style="color: #16a34a;">${completed}</div>
        <div class="stat-label">✅ أوامر منتهية ومسلمة بنجاح</div>
      </div>
    </div>
  `;
}

// 2) توليد أسطر جدول أوامر العمل متضمناً كلاس table-actions المتاح لديك
function renderWorkOrderTableRows() {
  const orders = AppState.data.workOrders || [];

  if (orders.length === 0) {
    return `<tr><td colspan="8" style="text-align:center; color:#94a3b8; padding:20px;">لا توجد أوامر عمل أو مهام مكلفة حالياً.</td></tr>`;
  }

  return orders.map(o => {
    const project = AppState.data.projects.find(p => String(p.id) === String(o.project_id));
    const emp = AppState.data.employees.find(e => String(e.id) === String(o.employee_id));

    // تحديد الشارة الملونة لدرجة الأهمية والخطورة
    let priorityBadge = `<span class="badge" style="background:#f1f5f9; color:#475569;">عادية</span>`;
    if (o.priority === "high") priorityBadge = `<span class="badge" style="background:#fee2e2; color:#b91c1c; font-weight:bold;">مستعجلة 🔥</span>`;

    // تحديد الشارة الملونة لحالة مهمة الورشة
    let statusBadge = `<span class="badge badge-warning">قيد الانتظار</span>`;
    if (o.status === "in_progress") statusBadge = `<span class="badge badge-info">قيد التنفيذ 🛠️</span>`;
    if (o.status === "completed") statusBadge = `<span class="badge badge-success">تمت بنجاح ✅</span>`;

    return `
      <tr>
        <td><code>${safeHtml(o.order_number || "WO-" + o.id.substring(0,4))}</code></td>
        <td><strong>${safeHtml(o.title)}</strong></td>
        <td>🏗️ ${safeHtml(project ? project.name : "ورشة صيانة عامة خارج المشاريع")}</td>
        <td>👤 <strong>${safeHtml(emp ? emp.name : "غير معين / موجه للكل")}</strong></td>
        <td>${safeHtml(o.date || "---")}</td>
        <td>${priorityBadge}</td>
        <td>${statusBadge}</td>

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
  }).join("");
}

/* =============================================
   ============== العمليات والإجراءات =============
   ============================================= */

// فتح نافذة منبثقة لإصدار أو تعديل أمر عمل
function openWorkOrderForm(id = null) {
  openModalHtml("modal-workorder", `
    <div class="modal" style="max-width: 700px; width: 90%;">
      <div class="modal-header">
        <span class="modal-title" id="workorder-modal-title">📋 إصدار أمر تكليف بمهمة ميدانية</span>
        <button class="modal-close" onclick="closeModal('modal-workorder')">×</button>
      </div>

      <div class="form-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; padding: 20px;">
        <div>
          <label class="form-label">رقم أمر العمل التلقائي:</label>
          <input type="text" id="wo-number" class="form-control" placeholder="WO-2026-01">
        </div>
        <div>
          <label class="form-label">عنوان أو طبيعة المهمة:</label>
          <input type="text" id="wo-title" class="form-control" placeholder="مثال: تركيب كاميرات المراقبة الخارجية" required>
        </div>
        <div>
          <label class="form-label">تابع للمشروع / الورشة:</label>
          <select id="wo-project-id" class="form-control">
            <option value="">-- صيانة عامة (خارج المشاريع) --</option>
            ${AppState.data.projects.map(p => `<option value="${p.id}">${safeHtml(p.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="form-label">التقني المسؤول عن التنفيذ الرئيسي:</label>
          <select id="wo-employee-id" class="form-control">
            <option value="">-- حدد التقني المكلف --</option>
            ${AppState.data.employees.filter(e => e.status === "active").map(e => `<option value="${e.id}">${safeHtml(e.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="form-label">تاريخ التكليف والانطلاق:</label>
          <input type="date" id="wo-date" class="form-control">
        </div>
        <div>
          <label class="form-label">الأولوية ودرجة الاستعجال:</label>
          <select id="wo-priority" class="form-control">
            <option value="normal">عادية / مجدولة</option>
            <option value="high">مستعجلة وطارئة (High Priority)</option>
          </select>
        </div>
        <div style="grid-column: span 2;">
          <label class="form-label">حالة التنفيذ الحالية:</label>
          <select id="wo-status" class="form-control">
            <option value="pending">قيد الانتظار والدراسة</option>
            <option value="in_progress">قيد العمل والتنفيذ الميداني</option>
            <option value="completed">مكتمل ومسلم فنيّاً</option>
          </select>
        </div>
      </div>

      <div style="padding: 0 20px 20px;">
        <label class="form-label">شرح تفصيلي للمهمة والتعليمات الفنية:</label>
        <textarea id="wo-description" class="form-control" rows="3" placeholder="اكتب هنا التفاصيل: ماركة الكاميرات المستعملة، إعدادات الـ NVR، أو أرقام تمديد كوابل الـ PBX المطلوبة..."></textarea>
      </div>

      <input type="hidden" id="wo-id">

      <div class="modal-footer" style="padding: 15px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: left;">
        <button class="btn btn-outline" onclick="closeModal('modal-workorder')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitWorkOrderForm()">💾 تثبيت وإصدار الأمر</button>
      </div>
    </div>
  `);

  // تهيئة الحقول الافتراضية
  document.getElementById("wo-id").value = "";
  document.getElementById("wo-number").value = "WO-" + Date.now().toString().substring(9);
  document.getElementById("wo-title").value = "";
  document.getElementById("wo-date").value = new Date().toISOString().split('T')[0];
  document.getElementById("wo-priority").value = "normal";
  document.getElementById("wo-status").value = "pending";
  document.getElementById("wo-description").value = "";

  if (id) {
    const o = AppState.data.workOrders.find(x => String(x.id) === String(id));
    if (o) {
      document.getElementById("wo-id").value = o.id;
      document.getElementById("wo-number").value = o.order_number || "";
      document.getElementById("wo-title").value = o.title || "";
      document.getElementById("wo-project-id").value = o.project_id || "";
      document.getElementById("wo-employee-id").value = o.employee_id || "";
      document.getElementById("wo-date").value = o.date || "";
      document.getElementById("wo-priority").value = o.priority || "normal";
      document.getElementById("wo-status").value = o.status || "pending";
      document.getElementById("wo-description").value = o.description || "";

      document.getElementById("workorder-modal-title").textContent = "✏️ تعديل ومراجعة أمر العمل الصادر";
    }
  }

  openModal("modal-workorder");
}

// إرسال البيانات وحفظها لقاعدة البيانات الخلفية عبر الـ IPC
async function submitWorkOrderForm() {
  const id = document.getElementById("wo-id").value;
  const title = document.getElementById("wo-title").value.trim();

  if (!title) {
    alert("يرجى كتابة عنوان أو طبيعة المهمة لإصدار أمر التكليف.");
    return;
  }

  const workOrderRecord = {
    id: id || Date.now().toString(),
    order_number: document.getElementById("wo-number").value.trim(),
    title: title,
    project_id: document.getElementById("wo-project-id").value || null,
    employee_id: document.getElementById("wo-employee-id").value || null,
    date: document.getElementById("wo-date").value,
    priority: document.getElementById("wo-priority").value,
    status: document.getElementById("wo-status").value,
    description: document.getElementById("wo-description").value.trim()
  };

  await window.api.saveWorkorders(workOrderRecord);
  closeModal("modal-workorder");

  AppState.data.workOrders = await window.api.getWorkorders() || [];
  renderWorkOrders();
}

// التحديث والترقية الفورية والسريعة لحالة أمر العمل (بضغطة زر واحدة من الجدول)
async function advanceWorkOrderStatus(id) {
  const o = AppState.data.workOrders.find(x => String(x.id) === String(id));
  if (!o) return;

  if (o.status === "pending") o.status = "in_progress";
  else if (o.status === "in_progress") o.status = "completed";
  else o.status = "pending";

  await window.api.saveWorkorders(o);
  AppState.data.workOrders = await window.api.getWorkorders() || [];
  renderWorkOrders();
}

// معاينة التفاصيل والتعليمات الفنية الكاملة لأمر التكليف الميداني
function viewWorkOrderFullDetails(id) {
  const o = AppState.data.workOrders.find(x => String(x.id) === String(id));
  if (!o) return;

  const project = AppState.data.projects.find(p => String(p.id) === String(o.project_id));
  const emp = AppState.data.employees.find(e => String(e.id) === String(o.employee_id));

  alert(`📋 تفاصيل تذكرة أمر العمل الفني الميداني:\n\n` +
        `• كود التكليف: ${o.order_number}\n` +
        `• المهمة: ${o.title}\n` +
        `• الورشة المستهدفة: ${project ? project.name : "مهمة حرة مستقلة"}\n` +
        `• التقني المكلف: ${emp ? emp.name : "غير معين بعد"}\n` +
        `• تاريخ الصدور: ${o.date}\n` +
        `• الأولوية: ${o.priority === 'high' ? 'مستعجلة / طارئة' : 'عادية'}\n` +
        `• حالة الإنجاز: ${o.status === 'pending' ? 'قيد الانتظار' : o.status === 'in_progress' ? 'قيد العمل الميداني الفعلي' : 'مكتملة ومغلقة'}\n\n` +
        `• التعليمات الفنية الملحقة:\n"${o.description || 'لا توجد تفاصيل إضافية مكتوبة.'}"`);
}

// حذف أمر العمل نهائياً من النظام
async function deleteWorkOrderRecord(id) {
  if (!confirm("هل أنت متأكد من حذف أمر العمل هذا تماماً؟")) return;

  await window.api.deleteWorkorders(id);
  AppState.data.workOrders = await window.api.getWorkorders() || [];
  renderWorkOrders();
}