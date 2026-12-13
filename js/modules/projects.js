/* =============================================
   ============== PROJECTS ARCHIVE ============
   ============================================= */

// مصفوفات مؤقتة لإدارة البيانات داخل النموذج (Modal)
let projectMaterials = [];
let projectTeam = [];
let projectDocs = [];
let projectInvoices = []; // المصفوفة المؤقتة للفواتير المربوطة

// الدالة الرئيسية لعرض صفحة المشاريع وجلب البيانات الأساسية
async function renderProjects() {
  const app = document.getElementById("app");

  AppState.data.projects = await getProjects();
  AppState.data.customers = await getCustomers();
  AppState.data.products = await getProducts();
  
  // جلب الفواتير من النظام لربطها بالمشروع
  if (typeof window.api?.getInvoices === "function") {
    AppState.data.invoices = await window.api.getInvoices();
  } else if (!AppState.data.invoices) {
    AppState.data.invoices = [];
  }

  // التأكد من جلب بيانات الموظفين لربط الفريق العامل
  if (typeof window.api?.getEmployees === "function") {
    AppState.data.employees = await window.api.getEmployees();
  } else if (!AppState.data.employees) {
    AppState.data.employees = [];
  }

  app.innerHTML = `
    <div class="page-header">
      <h1>📋 إدارة المشاريع والورشات</h1>
      <p>متابعة الورشات، حركية المواد، نفقات الميدان، وثائق المشروع، والربح الفعلي المبني على الفواتير</p>
    </div>

    <div id="projects-dashboard-stats" style="margin-bottom: 20px;"></div>

    <div class="card">
      <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
        <div class="card-title">قائمة المشاريع الحالية والمؤرشفة</div>
        
        <div class="search-bar" style="flex: 1; max-width: 300px; margin: 0 15px;">
          <input 
            id="project-search" 
            placeholder="🔍 بحث باسم المشروع أو العميل..." 
            oninput="renderProjectsTable()"
            style="width: 100%; padding: 6px 12px; border: 1px solid #cbd5e1; border-radius: 4px;"
          >
        </div>

        <button class="btn btn-primary" onclick="openProjectForm()">➕ إطلاق مشروع جديد</button>
      </div>

      <div id="projects-table"></div>
    </div>
  `;

  renderProjectsDashboardStats();
  renderProjectsTable();
}

// التعديل رقم 2: حساب ومعرض مؤشرات الأداء والربحية متضمناً الورشات المفتوحة
function renderProjectsDashboardStats() {
  const el = document.getElementById("projects-dashboard-stats");
  if (!el) return;

  const projects = AppState.data.projects || [];
  
  let totalIncome = 0;
  let totalExpenses = 0;
  let totalMaterialsCost = 0;
  let totalProfit = 0;

  // الفلترة الخاصة بالورشات المفتوحة (قيد الإنجاز وأقل من 100%)
  const delayedProjects = projects.filter(p => p.status === "active" && Number(p.progress || 0) < 100).length;

  projects.forEach(p => {
    totalIncome += Number(p.income || 0);
    totalExpenses += Number(p.expenses || 0);
    totalMaterialsCost += calcProjectMaterialsCost(p);
  });
  
  totalProfit = totalIncome - totalMaterialsCost - totalExpenses;

  el.innerHTML = `
    <div class="stats-row" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px;">
      <div class="stat-card" style="border-right: 4px solid #1e3c72;">
        <div class="stat-value">${fmt(totalIncome)}</div>
        <div class="stat-label">إجمالي قيمة المشاريع</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #b45309;">
        <div class="stat-value">${fmt(totalMaterialsCost + totalExpenses)}</div>
        <div class="stat-label">إجمالي التكاليف والمصاريف</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #16a34a; background-color: #f0fdf4;">
        <div class="stat-value" style="color: #16a34a;">${fmt(totalProfit)}</div>
        <div class="stat-label">الربح الصافي المحقق</div>
      </div>
      <div class="stat-card danger" style="border-right: 4px solid #dc2626; background-color: #fef2f2;">
        <div class="stat-value" style="color: #dc2626;">${delayedProjects}</div>
        <div class="stat-label">ورشات مفتوحة</div>
      </div>
    </div>
  `;
}

// التعديل رقم 3: رندرة جدول المشاريع مع فلترة البحث المدخل
function renderProjectsTable() {
  const el = document.getElementById("projects-table");
  if (!el) return;
  
  // التقاط نص البحث وتحويله لحروف صغيرة
  const search = (document.getElementById("project-search")?.value || "").toLowerCase();

  // فلترة المشاريع بناءً على اسم المشروع أو اسم العميل
  const projects = (AppState.data.projects || []).filter(p => 
    (p.name || "").toLowerCase().includes(search) || 
    (p.customer_name || p.customer || "").toLowerCase().includes(search)
  );

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>كود</th>
          <th>المشروع / الورشة</th>
          <th>العميل المستهدف</th>
          <th>التقدم</th>
          <th>قيمة المشروع</th>
          <th>تكلفة المواد</th>
          <th>المصاريف</th>
          <th>الربح الصافي</th>
          <th>الحالة</th>
          <th>إجراءات التحكم</th>
        </tr>
      </thead>
      <tbody>
        ${
          projects.length
            ? projects.map(project => {
                const income = Number(project.income || 0);
                const materialsCost = calcProjectMaterialsCost(project);
                const expenses = Number(project.expenses || 0);
                const profit = income - materialsCost - expenses;

                let badge = `<span class="badge badge-warning">⏳ قيد الإنجاز</span>`;
                if (project.status === "done") badge = `<span class="badge badge-success">✓ مكتمل</span>`;
                if (project.status === "paused") badge = `<span class="badge badge-danger">🛑 متوقف</span>`;

                return `
                  <tr>
                    <td><code>${safeHtml(project.code || "")}</code></td>
                    <td><strong>${safeHtml(project.name || "")}</strong></td>
                    <td>${safeHtml(project.customer_name || project.customer || "بدون عميل")}</td>
                    <td>
                      <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="font-size:11px; font-weight:bold;">${project.progress || 0}%</span>
                        <div style="width: 50px; background: #e2e8f0; height: 6px; border-radius: 3px; overflow: hidden;">
                          <div style="width: ${project.progress || 0}%; background: #16a34a; height: 100%;"></div>
                        </div>
                      </div>
                    </td>
                    <td>${fmt(income)}</td>
                    <td>${fmt(materialsCost)}</td>
                    <td>${fmt(expenses)}</td>
                    <td style="color: ${profit >= 0 ? '#16a34a' : '#dc2626'}"><strong>${fmt(profit)}</strong></td>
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
            : `<tr><td colspan="10" style="text-align:center;color:#777;padding:30px;">لا توجد مشاريع مطابقة للبحث أو مسجلة بالنظام حالياً</td></tr>`
        }
      </tbody>
    </table>
  `;
}

// حساب تكلفة المواد المستعملة للمشروع
function calcProjectMaterialsCost(project) {
  const materials = project.materials || [];
  return materials.reduce((sum, item) => sum + (Number(item.qty || 0) * Number(item.price || 0)), 0);
}

// فتح نافذة (Modal) إضافة أو تعديل مشروع بكافة تفاصيله الميدانية والمالية المحدثة
function openProjectForm(id) {
  projectMaterials = [];
  projectTeam = [];
  projectDocs = [];
  projectInvoices = []; // إعادة تعيئة مصفوفة الفواتير المربوطة

  openModalHtml("modal-project", `
    <div class="modal" style="min-width:950px; max-height: 90vh; overflow-y: auto;">
      <div class="modal-header">
        <span class="modal-title" id="project-modal-title">إطلاق مشروع جديد</span>
        <button class="modal-close" onclick="closeModal('modal-project')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>رقم القيد القياسي (Code)</label>
          <input id="project-code">
        </div>

        <div class="form-group">
          <label>اسم المشروع / الورشة</label>
          <input id="project-name" placeholder="مثال: تركيب شبكة كاميرات مصنع...">
        </div>

        <div class="form-group">
          <label>العميل المستفيد</label>
          <select id="project-customer" onchange="filterInvoicesByCustomer()">
            <option value="">بدون عميل مرجعي</option>
            ${(AppState.data.customers || []).map(c => `<option value="${c.id}">${safeHtml(c.name || "")}</option>`).join("")}
          </select>
        </div>

        <div class="form-group">
          <label>نسبة الإنجاز الفعلية %</label>
          <input id="project-progress" type="number" min="0" max="100" value="0">
        </div>

        <div class="form-group">
          <label>قيمة الصفقة الإجمالية (الإيراد التقديري)</label>
          <input id="project-income" type="number" value="0" oninput="recalcFormSummary()">
        </div>

        <div class="form-group">
          <label>مصاريف الميدان الأخرى (شحن، تنقل، إطعام...)</label>
          <input id="project-expenses" type="number" value="0" oninput="recalcFormSummary()">
        </div>

        <div class="form-group">
          <label>حالة الورشة الحالية</label>
          <select id="project-status">
            <option value="active">قيد الإنجاز (En cours)</option>
            <option value="paused">متوقف مؤقتاً (Suspendu)</option>
            <option value="done">مكتمل ومسلم (Terminé)</option>
          </select>
        </div>
      </div>

      <hr style="margin:20px 0; border:0; border-top:1px solid #cbd5e1;">

      <div class="card-header" style="padding:0 0 10px 0;">
        <div class="card-title" style="font-size: 15px; color: #1e3c72;">🧾 ربط وتوثيق الفواتير الصادرة للمشروع (Invoices)</div>
        <button class="btn btn-sm btn-primary" onclick="addInvoiceLinkToProject()">🔗 ربط فاتورة</button>
      </div>
      <div id="project-invoices-list" style="margin-bottom: 15px;"></div>

      <hr style="margin:20px 0; border:0; border-top:1px solid #cbd5e1;">

      <div class="card-header" style="padding:0 0 10px 0;">
        <div class="card-title" style="font-size: 15px; color: #1e3c72;">👥 الموارد البشرية والفريق العامل بالميدان</div>
        <button class="btn btn-sm btn-primary" onclick="addWorkerToProject()">+ تعيين موظف بالورشة</button>
      </div>
      <div id="project-team-list" style="margin-bottom: 15px;"></div>

      <hr style="margin:20px 0; border:0; border-top:1px solid #cbd5e1;">

      <div class="card-header" style="padding:0 0 10px 0;">
        <div class="card-title" style="font-size: 15px; color: #1e3c72;">📂 الوثائق الملحقة وصور الورشة (Situation, DGD, Photos)</div>
        <button class="btn btn-sm btn-primary" onclick="addDocumentToProject()">+ إدراج مستند/صورة</button>
      </div>
      <div id="project-docs-list" style="margin-bottom: 15px;"></div>

      <hr style="margin:20px 0; border:0; border-top:1px solid #cbd5e1;">

      <div class="card-header" style="padding:0 0 10px 0;">
        <div class="card-title" style="font-size: 15px; color: #1e3c72;">📦 العتاد والمواد المستعملة والمستهلكة من المخزن</div>
        <button class="btn btn-primary" onclick="addProjectMaterial()">+ سحب مادة من المخزن</button>
      </div>

      <div id="project-materials"></div>
      <div id="project-summary"></div>

      <input id="project-id" type="hidden">

      <div class="modal-footer" style="margin-top:20px;">
        <button class="btn btn-outline" onclick="closeModal('modal-project')">إلغاء وتراجع</button>
        <button class="btn btn-primary" onclick="submitProjectForm()">حفظ وتثبيت بيانات المشروع</button>
      </div>
    </div>
  `);

  // تهيئة القيم الافتراضية للمشروع الجديد
  document.getElementById("project-id").value = "";
  document.getElementById("project-code").value = "PRJ-" + new Date().getFullYear() + "-" + Date.now().toString().slice(-4);
  document.getElementById("project-name").value = "";
  document.getElementById("project-customer").value = "";
  document.getElementById("project-progress").value = 0;
  document.getElementById("project-income").value = 0;
  document.getElementById("project-expenses").value = 0;
  document.getElementById("project-status").value = "active";

  // حالة التعديل: ملء البيانات القديمة
  if (id) {
    const project = AppState.data.projects.find(p => String(p.id) === String(id));
    if (project) {
      projectMaterials = project.materials || [];
      projectTeam = project.team || [];
      projectDocs = project.docs || [];
      projectInvoices = project.invoices || []; // المجلد الخاص بالفواتير المربوطة

      document.getElementById("project-id").value = project.id;
      document.getElementById("project-code").value = project.code || "";
      document.getElementById("project-name").value = project.name || "";
      document.getElementById("project-customer").value = project.customer_id || "";
      document.getElementById("project-progress").value = project.progress || 0;
      document.getElementById("project-income").value = project.income || 0;
      document.getElementById("project-expenses").value = project.expenses || 0;
      document.getElementById("project-status").value = project.status || "active";

      document.getElementById("project-modal-title").textContent = "✏️ تعديل وتحديث بيانات المشروع الحالي";
    }
  }

  renderProjectInvoices();
  renderProjectTeam();
  renderProjectDocs();
  renderProjectMaterials();
  openModal("modal-project");
}

/* =============================================
   ======== التعديل رقم 4: إدارة ربط الفواتير ======
   ============================================= */

function addInvoiceLinkToProject() {
  const allInvoices = AppState.data.invoices || [];
  if (allInvoices.length === 0) {
    alert("لا توجد فواتير منشأة في النظام حالياً لربطها بالورشة!");
    return;
  }
  // إضافة مرجع لأول فاتورة متاحة كخيار تلقائي
  projectInvoices.push(allInvoices[0].code || allInvoices[0].id);
  renderProjectInvoices();
  recalcFormSummary();
}

function removeInvoiceLink(index) {
  projectInvoices.splice(index, 1);
  renderProjectInvoices();
  recalcFormSummary();
}

function updateProjectInvoiceLink(index, value) {
  projectInvoices[index] = value;
  recalcFormSummary();
}

function renderProjectInvoices() {
  const el = document.getElementById("project-invoices-list");
  if (!el) return;

  const allInvoices = AppState.data.invoices || [];

  if (projectInvoices.length === 0) {
    el.innerHTML = `<p style="color:#64748b; font-size:12px; margin:5px 0;">⚠️ لم يتم ربط فواتير رسمية (FACT) بهذا المشروع بعد. سيتم حساب الربح بناءً على القيمة التقديرية.</p>`;
    return;
  }

  el.innerHTML = projectInvoices.map((invCode, index) => `
    <div style="display: flex; gap: 10px; align-items: center; margin-bottom: 6px;">
      <select onchange="updateProjectInvoiceLink(${index}, this.value)" style="padding:5px; flex:3;">
        ${allInvoices.map(inv => {
          const code = inv.code || inv.id;
          const totalStr = inv.total ? ` (${fmt(inv.total)})` : '';
          return `<option value="${code}" ${String(code) === String(invCode) ? "selected" : ""}>${safeHtml(code)}${totalStr}</option>`;
        }).join("")}
      </select>
      <button class="btn btn-sm btn-danger" onclick="removeInvoiceLink(${index})">×</button>
    </div>
  `).join("");
}

// دالة مساعدة لتحديث قائمة الفواتير تلقائياً عند تغيير العميل (اختياري لتحسين الواجهة)
function filterInvoicesByCustomer() {
  // يمكن توسيعها مستقبلاً لحصر الخيارات داخل المودال بفواتير العميل المختار فقط.
}

/* =============================================
   ======== إدارة فريق العمل والوثائق والمواد ======
   ============================================= */

function addWorkerToProject() {
  const empList = AppState.data.employees || [];
  if (empList.length === 0) {
    alert("لا يوجد موظفون مسجلون بالنظام لتعيينهم بالورشة!");
    return;
  }
  projectTeam.push({ employee_id: empList[0].id, role: "فني ميداني" });
  renderProjectTeam();
}

function removeWorkerFromProject(index) {
  projectTeam.splice(index, 1);
  renderProjectTeam();
}

function updateProjectTeamMember(index, field, value) {
  if (projectTeam[index]) {
    projectTeam[index][field] = value;
  }
}

function renderProjectTeam() {
  const el = document.getElementById("project-team-list");
  if (!el) return;

  const empList = AppState.data.employees || [];

  if (projectTeam.length === 0) {
    el.innerHTML = `<p style="color:#888; font-size:12px; margin:5px 0;">⚠️ لم يتم تعيين أي عمال أو فنيين في هذا المشروع بعد.</p>`;
    return;
  }

  el.innerHTML = projectTeam.map((member, index) => `
    <div style="display: flex; gap: 10px; align-items: center; margin-bottom: 6px;">
      <select onchange="updateProjectTeamMember(${index}, 'employee_id', this.value)" style="padding:5px; flex:2;">
        ${empList.map(e => `<option value="${e.id}" ${String(e.id) === String(member.employee_id) ? "selected" : ""}>${safeHtml(e.name)}</option>`).join("")}
      </select>
      <input type="text" value="${safeHtml(member.role || "")}" placeholder="الدور بالورشة (مثال: رئيس ورشة)" onchange="updateProjectTeamMember(${index}, 'role', this.value)" style="padding:5px; flex:2;">
      <button class="btn btn-sm btn-danger" onclick="removeWorkerFromProject(${index})">×</button>
    </div>
  `).join("");
}

function addDocumentToProject() {
  projectDocs.push({ name: "بيان الأشغال (Situation 01)", url: "", type: "document" });
  renderProjectDocs();
}

function removeDocFromProject(index) {
  projectDocs.splice(index, 1);
  renderProjectDocs();
}

function updateProjectDocItem(index, field, value) {
  if (projectDocs[index]) {
    projectDocs[index][field] = value;
  }
}

function renderProjectDocs() {
  const el = document.getElementById("project-docs-list");
  if (!el) return;

  if (projectDocs.length === 0) {
    el.innerHTML = `<p style="color:#888; font-size:12px; margin:5px 0;">⚠️ لا توجد وثائق أو صور مرفوعة لهذا المشروع حالياً.</p>`;
    return;
  }

  el.innerHTML = projectDocs.map((doc, index) => `
    <div style="display: flex; gap: 10px; align-items: center; margin-bottom: 6px;">
      <input type="text" value="${safeHtml(doc.name || "")}" placeholder="اسم المستند (DGD، صورة الكاميرات)" onchange="updateProjectDocItem(${index}, 'name', this.value)" style="padding:5px; flex:2;">
      <input type="text" value="${safeHtml(doc.url || "")}" placeholder="رابط الملف/الصورة الرقمية" onchange="updateProjectDocItem(${index}, 'url', this.value)" style="padding:5px; flex:3; direction: ltr;">
      <select onchange="updateProjectDocItem(${index}, 'type', this.value)" style="padding:5px; flex:1;">
        <option value="document" ${doc.type === 'document' ? 'selected' : ''}>📄 مستند مالي</option>
        <option value="image" ${doc.type === 'image' ? 'selected' : ''}>🖼 صورة الورشة</option>
      </select>
      <button class="btn btn-sm btn-danger" onclick="removeDocFromProject(${index})">×</button>
    </div>
  `).join("");
}

function addProjectMaterial() {
  const product = AppState.data.products[0];
  projectMaterials.push({
    product_id: product ? product.id : "",
    product_name: product ? product.name : "",
    qty: 1,
    price: product ? Number(product.price || 0) : 0
  });
  renderProjectMaterials();
}

function removeProjectMaterial(index) {
  projectMaterials.splice(index, 1);
  renderProjectMaterials();
}

function updateProjectMaterial(index, field, value) {
  if (!projectMaterials[index]) return;

  if (field === "product_id") {
    const product = AppState.data.products.find(p => String(p.id) === String(value));
    projectMaterials[index].product_id = value;
    projectMaterials[index].product_name = product ? product.name : "";
    projectMaterials[index].price = product ? Number(product.price || 0) : 0;
  }
  if (field === "qty") projectMaterials[index].qty = Number(value || 1);
  if (field === "price") projectMaterials[index].price = Number(value || 0);

  renderProjectMaterials();
}

// تعديل الدالة المساعدة لحساب الأرباح الفعلية بناءً على ربط الفواتير التعديل رقم 4
function recalcFormSummary() {
  const materialsCost = projectMaterials.reduce((sum, item) => sum + (Number(item.qty || 0) * Number(item.price || 0)), 0);
  const expenses = Number(document.getElementById("project-expenses")?.value || 0);
  
  let income = Number(document.getElementById("project-income")?.value || 0);
  
  // إذا تم ربط فواتير بالفعل، نعتمد على مجموع قيمها كإيراد حقيقي ومحقق للعملية
  if (projectInvoices.length > 0) {
    let invoicesTotal = 0;
    const allInvoices = AppState.data.invoices || [];
    projectInvoices.forEach(code => {
      const inv = allInvoices.find(i => String(i.code || i.id) === String(code));
      if (inv) invoicesTotal += Number(inv.total || 0);
    });
    if (invoicesTotal > 0) income = invoicesTotal;
  }

  const profit = income - materialsCost - expenses;

  const profitEl = document.getElementById("form-summary-profit");
  if (profitEl) profitEl.innerText = fmt(profit);
  
  const labelEl = document.getElementById("form-summary-profit-label");
  if (labelEl) labelEl.innerText = projectInvoices.length > 0 ? "الربح الفعلي المحقق" : "الربح الصافي المتوقع";
}

function renderProjectMaterials() {
  const el = document.getElementById("project-materials");
  const summary = document.getElementById("project-summary");
  if (!el || !summary) return;

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>المادة / العتاد</th>
          <th>المخزون الحالي</th>
          <th>الكمية المستهلكة</th>
          <th>سعر التكلفة الأحادي</th>
          <th>المجموع الكلي</th>
          <th>حذف</th>
        </tr>
      </thead>
      <tbody>
        ${
          projectMaterials.length
            ? projectMaterials.map((item, index) => {
                const product = AppState.data.products.find(p => String(p.id) === String(item.product_id));
                const total = Number(item.qty || 0) * Number(item.price || 0);

                return `
                  <tr>
                    <td>
                      <select onchange="updateProjectMaterial(${index}, 'product_id', this.value)" style="width:100%;">
                        ${AppState.data.products.map(p => `<option value="${p.id}" ${String(p.id) === String(item.product_id) ? "selected" : ""}>${safeHtml(p.name || "")}</option>`).join("")}
                      </select>
                    </td>
                    <td><code>${product ? fmtN(product.qty || 0) : "-"}</code></td>
                    <td><input type="number" value="${item.qty}" min="1" onchange="updateProjectMaterial(${index}, 'qty', this.value)" style="width:80px;"></td>
                    <td><input type="number" value="${item.price}" onchange="updateProjectMaterial(${index}, 'price', this.value)" style="width:110px;"></td>
                    <td><strong>${fmt(total)}</strong></td>
                    <td><button class="btn btn-sm btn-danger" onclick="removeProjectMaterial(${index})">×</button></td>
                  </tr>
                `;
              }).join("")
            : `<tr><td colspan="6" style="text-align:center;color:#777;">لم يتم ربط مواد أو عتاد سحب من المخزن لهذا المشروع بعد</td></tr>`
        }
      </tbody>
    </table>
  `;

  // احتساب الإيرادات من الفواتير إن وجدت
  let income = Number(document.getElementById("project-income")?.value || 0);
  let usesInvoicesValue = false;
  if (projectInvoices.length > 0) {
    let invoicesTotal = 0;
    const allInvoices = AppState.data.invoices || [];
    projectInvoices.forEach(code => {
      const inv = allInvoices.find(i => String(i.code || i.id) === String(code));
      if (inv) invoicesTotal += Number(inv.total || 0);
    });
    if (invoicesTotal > 0) {
      income = invoicesTotal;
      usesInvoicesValue = true;
    }
  }

  const materialsCost = projectMaterials.reduce((sum, item) => sum + (Number(item.qty || 0) * Number(item.price || 0)), 0);
  const expenses = Number(document.getElementById("project-expenses")?.value || 0);
  const profit = income - materialsCost - expenses;

  summary.innerHTML = `
    <div class="stats-row" style="margin-top:16px; background:#f8fafc; border:1px solid #e2e8f0;">
      <div class="stat-card">
        <div class="stat-value" style="color:#0f172a;">${fmt(income)}</div>
        <div class="stat-label">${usesInvoicesValue ? "إجمالي قيمة الفواتير المربوطة" : "قيمة الإيرادات (تقديري)"}</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:#dc2626;">${fmt(materialsCost)}</div>
        <div class="stat-label">تكلفة المواد المسحوبة</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:#b45309;">${fmt(expenses)}</div>
        <div class="stat-label">النفقات الأخرى والفرعية</div>
      </div>
      <div class="stat-card" style="background:#f0fdf4;">
        <div class="stat-value" id="form-summary-profit" style="color:#16a34a;">${fmt(profit)}</div>
        <div class="stat-label" id="form-summary-profit-label" style="font-weight:bold;">${usesInvoicesValue ? "الربح الفعلي المحقق" : "الربح الصافي المتوقع"}</div>
      </div>
    </div>
  `;
}

/* =============================================
   ======== معالجة عمليات التخزين في الـ ERP ======
   ============================================= */

async function submitProjectForm() {
  const id = document.getElementById("project-id").value;
  const customerId = document.getElementById("project-customer").value;
  const isUpdate = !!id;

  const customer = AppState.data.customers.find(c => String(c.id) === String(customerId));

  const project = {
    id: id || Date.now().toString(),
    code: document.getElementById("project-code").value.trim(),
    name: document.getElementById("project-name").value.trim(),
    customer_id: customerId || "",
    customer_name: customer ? customer.name : "",
    progress: Number(document.getElementById("project-progress").value || 0),
    income: Number(document.getElementById("project-income").value || 0),
    expenses: Number(document.getElementById("project-expenses").value || 0),
    status: document.getElementById("project-status").value,
    materials: projectMaterials,
    team: projectTeam,   
    docs: projectDocs,   
    invoices: projectInvoices, // التعديل رقم 4: تخزين مصفوفة الروابط للفواتير
    date: isUpdate 
      ? (AppState.data.projects.find(p => String(p.id) === String(id))?.date || new Date().toISOString().split("T")[0])
      : new Date().toISOString().split("T")[0]
  };

  if (!project.name) {
    alert("يرجى تدوين اسم تعريفي واضح للمشروع أو الورشة!");
    return;
  }

  // تحديث الإيراد تلقائياً ليتوافق مع الفواتير المربوطة قبل الحفظ النهائي لضمان سلامة الإحصائيات
  if (project.invoices && project.invoices.length > 0) {
    let invoicesTotal = 0;
    const allInvoices = AppState.data.invoices || [];
    project.invoices.forEach(code => {
      const inv = allInvoices.find(i => String(i.code || i.id) === String(code));
      if (inv) invoicesTotal += Number(inv.total || 0);
    });
    if (invoicesTotal > 0) project.income = invoicesTotal;
  }

  await saveProject(project);

  // التعديل رقم 1: منع تكرار خصم السلع والمواد من المخزون عند عمليات التعديل (UPDATE)
  if (!isUpdate) {
    for (const item of project.materials || []) {
      await saveMovement({
        id: Date.now().toString() + "-" + item.product_id,
        productId: item.product_id,
        type: "out",
        qty: Number(item.qty || 0),
        date: new Date().toISOString().split("T")[0],
        note: `Projet: ${project.name}`
      });
    }
  }

  if (typeof addAuditLog === "function") {
    await addAuditLog(isUpdate ? "UPDATE_PROJECT" : "NEW_PROJECT", "PROJECT", `الورشة: ${project.name} (${project.code})`);
  }

  closeModal("modal-project");
  AppState.data.projects = await getProjects();
  renderProjectsDashboardStats();
  renderProjectsTable();
}

async function removeProject(id) {
  if (!confirm("هل أنت متأكد من حذف هذا المشروع نهائياً بكافة بياناته؟")) return;

  await deleteProject(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog("DELETE_PROJECT", "PROJECT", "إلغاء قيد المشروع ذو المعرف الداخلي: " + id);
  }

  AppState.data.projects = await getProjects();
  renderProjectsDashboardStats();
  renderProjectsTable();
}

// عرض بطاقة معلومات المشروع التفصيلية الكاملة مع التحديثات الجديدة
function viewProject(id) {
  const project = AppState.data.projects.find(p => String(p.id) === String(id));
  if (!project) {
    alert("تعذر العثور على المشروع المستهدف بالنظام!");
    return;
  }

  const materialsCost = calcProjectMaterialsCost(project);
  const income = Number(project.income || 0);
  const expenses = Number(project.expenses || 0);
  const profit = income - materialsCost - expenses;

  openModalHtml("modal-view-project", `
    <div class="modal" style="min-width:900px; max-height:85vh; overflow-y:auto;">
      <div class="modal-header" style="background:#1e3c72; color:white;">
        <span class="modal-title">📂 معاينة بطاقة الورشة: ${safeHtml(project.name || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-view-project')" style="color:white;">×</button>
      </div>

      <div style="padding:20px">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:15px; font-size:14px;">
          <div><strong>رقم المشروع الكودي:</strong> <code>${safeHtml(project.code || "")}</code></div>
          <div><strong>العميل المرجعي:</strong> ${safeHtml(project.customer_name || "بدون عميل")}</div>
          <div><strong>تاريخ إطلاق الأشغال:</strong> <code>${safeHtml(project.date || "غير محدد")}</code></div>
          <div><strong>حالة الأشغال الحالية:</strong> ${project.status === 'done' ? '✅ مكتمل ومسلم' : project.status === 'paused' ? '🛑 متوقف مؤقتاً' : '⏳ قيد الإنجاز الميداني'}</div>
          <div style="grid-column: 1 / -1;">
            <strong>نسبة تقدم الورشة:</strong> ${project.progress || 0}%
            <div style="background: #e2e8f0; height: 10px; border-radius: 5px; margin-top:5px; overflow:hidden;">
              <div style="width: ${project.progress || 0}%; background: #16a34a; height: 100%;"></div>
            </div>
          </div>
        </div>

        <div class="stats-row" style="display:flex; gap:10px; margin-bottom:20px;">
          <div class="stat-card" style="flex:1; background:#f8fafc; padding:12px; border-radius:6px; border:1px solid #cbd5e1;">
            <div style="font-size:11px; color:#64748b;">قيمة الصفقة (الإيراد)</div>
            <div style="font-size:16px; font-weight:bold; margin-top:3px;">${fmt(income)}</div>
          </div>
          <div class="stat-card" style="flex:1; background:#f8fafc; padding:12px; border-radius:6px; border:1px solid #cbd5e1;">
            <div style="font-size:11px; color:#64748b;">تكاليف عتاد المخزن</div>
            <div style="font-size:16px; font-weight:bold; margin-top:3px;">${fmt(materialsCost)}</div>
          </div>
          <div class="stat-card" style="flex:1; background:#f8fafc; padding:12px; border-radius:6px; border:1px solid #cbd5e1;">
            <div style="font-size:11px; color:#64748b;">المصاريف ونفقات الورشة</div>
            <div style="font-size:16px; font-weight:bold; margin-top:3px;">${fmt(expenses)}</div>
          </div>
          <div class="stat-card" style="flex:1; background:#f0fdf4; padding:12px; border-radius:6px; border:1px solid #bbf7d0;">
            <div style="font-size:11px; color:#16a34a; font-weight:bold;">${(project.invoices || []).length > 0 ? "الربح الفعلي المحقق" : "الربح الصافي التقديري"}</div>
            <div style="font-size:16px; font-weight:bold; color:#16a34a; margin-top:3px;">${fmt(profit)}</div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; margin-bottom: 20px;">
          <div style="background:#f8fafc; padding:12px; border-radius:6px; border:1px solid #e2e8f0;">
            <h4 style="margin:0 0 10px 0; color:#1e3c72; border-bottom:2px solid #1e3c72; padding-bottom:4px;">🧾 الفواتير المربوطة</h4>
            <ul style="margin:0; padding-right:20px; font-size:12px; line-height:1.6;">
              ${(project.invoices || []).length 
                ? (project.invoices || []).map(code => `<li><code>${safeHtml(code)}</code></li>`).join("")
                : `<li style="color:#888; list-style:none;">لا توجد فواتير مربوطة.</li>`
              }
            </ul>
          </div>

          <div style="background:#f8fafc; padding:12px; border-radius:6px; border:1px solid #e2e8f0;">
            <h4 style="margin:0 0 10px 0; color:#1e3c72; border-bottom:2px solid #1e3c72; padding-bottom:4px;">👥 الطاقم الفني العامل</h4>
            <ul style="margin:0; padding-right:20px; font-size:12px; line-height:1.6;">
              ${(project.team || []).length 
                ? (project.team || []).map(t => {
                    const e = (AppState.data.employees || []).find(emp => String(emp.id) === String(t.employee_id));
                    return `<li><strong>${safeHtml(e ? e.name : "فني")}</strong> — ${safeHtml(t.role)}</li>`;
                  }).join("")
                : `<li style="color:#888; list-style:none;">لم يتم إسناد طاقم عمل.</li>`
              }
            </ul>
          </div>

          <div style="background:#f8fafc; padding:12px; border-radius:6px; border:1px solid #e2e8f0;">
            <h4 style="margin:0 0 10px 0; color:#1e3c72; border-bottom:2px solid #1e3c72; padding-bottom:4px;">📂 المرفقات وصور الورشة</h4>
            <ul style="margin:0; padding-right:20px; font-size:12px; line-height:1.6;">
              ${(project.docs || []).length 
                ? (project.docs || []).map(d => `
                    <li>
                      ${d.type === 'image' ? '🖼️' : '📄'} ${safeHtml(d.name)}
                      ${d.url ? `<a href="${safeHtml(d.url)}" target="_blank" style="color:#0284c7;">[فتح]</a>` : ''}
                    </li>`).join("")
                : `<li style="color:#888; list-style:none;">لا تتوفر مستندات مرفوعة.</li>`
              }
            </ul>
          </div>
        </div>

        <h4 style="margin:10px 0; color:#1e3c72;">📦 بيان تفصيلي بالمواد المستهلكة بالورشة</h4>
        <table>
          <thead>
            <tr>
              <th>اسم المادة</th>
              <th>الكمية المستعملة</th>
              <th>سعر التكلفة الأحادي</th>
              <th>الإجمالي للعتاد</th>
            </tr>
          </thead>
          <tbody>
            ${(project.materials || []).length
              ? (project.materials || []).map(item => `
                  <tr>
                    <td>${safeHtml(item.product_name || "مادة غير معرفة")}</td>
                    <td><code>${item.qty || 0}</code></td>
                    <td>${fmt(item.price || 0)}</td>
                    <td><strong>${fmt(Number(item.qty || 0) * Number(item.price || 0))}</strong></td>
                  </tr>`).join("")
              : `<tr><td colspan="4" style="text-align:center;color:#777;">لا توجد مواد مستهلكة مقيدة للمشروع</td></tr>`
            }
          </tbody>
        </table>
      </div>
      
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-view-project')">إغلاق بطاقة المعاينة</button>
      </div>
    </div>
  `);

  openModal("modal-view-project");
}

// عمل نسخة مطابقة من المشروع الحالي وتكراره بكود واسم مميزين
async function duplicateProject(id) {
  const project = AppState.data.projects.find(p => String(p.id) === String(id));
  if (!project) return;

  const copy = {
    ...project,
    id: Date.now().toString(),
    code: project.code + "-COPY",
    name: project.name + " - نسخة",
    date: new Date().toISOString().split("T")[0]
  };

  await saveProject(copy);

  if (typeof addAuditLog === "function") {
    await addAuditLog("DUPLICATE_PROJECT", "PROJECT", "مضاعفة واستنساخ المشروع: " + copy.name);
  }

  AppState.data.projects = await getProjects();
  renderProjectsDashboardStats();
  renderProjectsTable();
  alert("تم استنساخ المشروع البديل بنجاح");
}

// تعديل سريع لنسبة تقدم وإنجاز المشروع عبر نافذة prompt مبسطة ومباشرة
async function projectProgress(id) {
  const project = AppState.data.projects.find(p => String(p.id) === String(id));
  if (!project) return;

  const value = prompt("تحديث سريع - نسبة التقدم الميداني الجديدة (0 - 100):", project.progress || 0);
  if (value === null) return;

  const parsedValue = Number(value);
  if (isNaN(parsedValue) || parsedValue < 0 || parsedValue > 100) {
    alert("الرجاء إدخال قيمة عددية محصورة بين 0 و 100 فقط!");
    return;
  }

  project.progress = parsedValue;
  await saveProject(project);

  if (typeof addAuditLog === "function") {
    await addAuditLog("UPDATE_PROGRESS", "PROJECT", `تحديث إنجاز ورشة ${project.name} إلى ${parsedValue}%`);
  }

  AppState.data.projects = await getProjects();
  renderProjectsDashboardStats();
  renderProjectsTable();
}

// طباعة تقرير مالي وإداري شامل ومفصل للورشة للمصالح البلدية أو الإدارية
function printProjectReport(id) {
  const project = AppState.data.projects.find(p => String(p.id) === String(id));
  if (!project) return;

  const materialsCost = calcProjectMaterialsCost(project);
  const income = Number(project.income || 0);
  const expenses = Number(project.expenses || 0);
  const profit = income - materialsCost - expenses;

  const win = window.open("", "_blank");
  win.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>كشف مالي للمشروع - ${safeHtml(project.name || "")}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; direction: rtl; line-height: 1.6; color:#333; }
        .header-title { color: #1e3c72; text-align: center; border-bottom: 3px double #1e3c72; padding-bottom: 12px; margin-bottom:20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
        th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: right; }
        th { background: #f1f5f9; color: #1e3c72; }
        .box { background: #f8fafc; padding: 18px; margin: 15px 0; border-radius: 6px; border: 1px solid #e2e8f0; }
        .box p { margin: 6px 0; font-size:14px; }
        h3 { color: #1e3c72; margin-top: 25px; border-right: 4px solid #1e3c72; padding-right: 10px; }
      </style>
    </head>
    <body>
      <h1 class="header-title">المكتب التقني لإدارة المشاريع — OH TECH</h1>

      <div class="box">
        <p><strong>معرف المشروع الكودي:</strong> ${safeHtml(project.code || "")}</p>
        <p><strong>اسم الورشة المتعاقد عليها:</strong> ${safeHtml(project.name || "")}</p>
        <p><strong>العميل المتعاقد:</strong> ${safeHtml(project.customer_name || "بدون عميل")}</p>
        <p><strong>مستوى تقدم الأعمال الفعلي:</strong> ${project.progress || 0}%</p>
        <p><strong>حالة التثبيت الميداني:</strong> ${project.status === 'done' ? 'مكتمل ومسلم نهائياً' : project.status === 'paused' ? 'متوقف بناءً على محضر رسمي' : 'قيد الإنجاز والأشغال الجارية'}</p>
      </div>

      <h3>📊 الخلاصة المالية والربحية المحققة</h3>
      <table>
        <thead>
          <tr>
            <th>إجمالي الإيرادات (الفواتير المربوطة)</th>
            <th>تكلفة المواد والعتاد المسحوب</th>
            <th>نفقات ومصاريف الميدان الأخرى</th>
            <th>الربح الفعلي المحقق للورشة</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${fmt(income)}</td>
            <td>${fmt(materialsCost)}</td>
            <td>${fmt(expenses)}</td>
            <td><strong>${fmt(profit)}</strong></td>
          </tr>
        </tbody>
      </table>

      <h3>🔗 الفواتير المقيدة والمحتسبة</h3>
      <ul>
        ${(project.invoices || []).map(code => `<li>كود الفاتورة: <code>${safeHtml(code)}</code></li>`).join("") || "<li>لا توجد فواتير مربوطة بشكل مباشر بهذا التقرير</li>"}
      </ul>

      <h3>📦 كشف تفصيلي بالمواد والكاميرات المستهلكة من المخزن</h3>
      <table>
        <thead>
          <tr>
            <th>اسم المادة / التجهيز الرقمي</th>
            <th>الكمية المقيدة</th>
            <th>سعر الكلفة الثابت</th>
            <th>الإجمالي الفردي للمادة</th>
          </tr>
        </thead>
        <tbody>
          ${
            (project.materials || []).length 
              ? (project.materials || []).map(item => `
                <tr>
                  <td>${safeHtml(item.product_name || "")}</td>
                  <td>${item.qty || 0}</td>
                  <td>${fmt(item.price || 0)}</td>
                  <td>${fmt(Number(item.qty || 0) * Number(item.price || 0))}</td>
                </tr>`).join("")
              : `<tr><td colspan="4" style="text-align:center; color:#777;">لم يتم سحب أو استهلاك مواد من المخزن على ذمة هذا المشروع.</td></tr>`
          }
        </tbody>
      </table>

      <script>
        window.onload = function() { window.print(); };
      <\/script>
    </body>
    </html>
  `);
  win.document.close();
}