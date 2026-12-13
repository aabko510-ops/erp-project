async function renderEmployees() {
  const app = document.getElementById("app");

  AppState.data.employees = await window.api.getEmployees();
  AppState.data.attendance = await window.api.getAttendance();
  AppState.data.payrolls = await window.api.getPayrolls();

  app.innerHTML = `
    <div class="page-header">
      <h1>👷 الموظفون</h1>
      <p>إدارة العمال، العقود، والرواتب الأساسية</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة الموظفين</div>
        <button class="btn btn-primary" onclick="openEmployeeForm()">+ موظف جديد</button>
      </div>

      <div id="employees-table"></div>
    </div>
  `;

  renderEmployeesTable();
}

function renderEmployeesTable() {
  const el = document.getElementById("employees-table");
  const employees = AppState.data.employees || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th>
          <th>المنصب</th>
          <th>العقد</th>
          <th>الراتب</th>
          <th>الهاتف</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          employees.length
            ? employees.map(emp => `
              <tr>
                <td>${safeHtml(emp.name || "")}</td>
                <td>${safeHtml(emp.job || "")}</td>
                <td>${safeHtml(emp.contract || "")}</td>
                <td>${fmt(emp.salary || 0)}</td>
                <td>${safeHtml(emp.phone || "")}</td>
                <td>
                  ${
                    emp.status === "inactive"
                      ? `<span class="badge badge-danger">متوقف</span>`
                      : `<span class="badge badge-success">نشط</span>`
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
            : `<tr><td colspan="7" style="text-align:center;color:#777;">لا يوجد موظفون</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openEmployeeForm(id) {
  openModalHtml("modal-employee", `
    <div class="modal" style="min-width:700px">
      <div class="modal-header">
        <span class="modal-title" id="employee-modal-title">موظف جديد</span>
        <button class="modal-close" onclick="closeModal('modal-employee')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>الاسم الكامل</label>
          <input id="employee-name">
        </div>

        <div class="form-group">
          <label>المنصب</label>
          <input id="employee-job">
        </div>

        <div class="form-group">
          <label>نوع العقد</label>
          <select id="employee-contract">
            <option value="CDI">CDI</option>
            <option value="CDD">CDD</option>
            <option value="Stage">Stage</option>
            <option value="Journalier">Journalier</option>
          </select>
        </div>

        <div class="form-group">
          <label>الراتب الشهري</label>
          <input id="employee-salary" type="number" value="0">
        </div>

        <div class="form-group">
          <label>الهاتف</label>
          <input id="employee-phone">
        </div>

        <div class="form-group">
          <label>تاريخ البداية</label>
          <input id="employee-start-date" type="date">
        </div>

        <div class="form-group">
          <label>الحالة</label>
          <select id="employee-status">
            <option value="active">نشط</option>
            <option value="inactive">متوقف</option>
          </select>
        </div>
      </div>

      <input id="employee-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-employee')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitEmployeeForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("employee-id").value = "";
  document.getElementById("employee-name").value = "";
  document.getElementById("employee-job").value = "";
  document.getElementById("employee-contract").value = "CDI";
  document.getElementById("employee-salary").value = 0;
  document.getElementById("employee-phone").value = "";
  document.getElementById("employee-start-date").value = "";
  document.getElementById("employee-status").value = "active";

  if (id) {
    const emp = AppState.data.employees.find(e => String(e.id) === String(id));
    if (!emp) return;

    document.getElementById("employee-id").value = emp.id;
    document.getElementById("employee-name").value = emp.name || "";
    document.getElementById("employee-job").value = emp.job || "";
    document.getElementById("employee-contract").value = emp.contract || "CDI";
    document.getElementById("employee-salary").value = emp.salary || 0;
    document.getElementById("employee-phone").value = emp.phone || "";
    document.getElementById("employee-start-date").value = emp.start_date || "";
    document.getElementById("employee-status").value = emp.status || "active";

    document.getElementById("employee-modal-title").textContent = "تعديل موظف";
  }

  openModal("modal-employee");
}

async function submitEmployeeForm() {
  const id = document.getElementById("employee-id").value;

  const employee = {
    id: id || Date.now().toString(),
    name: document.getElementById("employee-name").value.trim(),
    job: document.getElementById("employee-job").value.trim(),
    contract: document.getElementById("employee-contract").value,
    salary: Number(document.getElementById("employee-salary").value || 0),
    phone: document.getElementById("employee-phone").value.trim(),
    start_date: document.getElementById("employee-start-date").value,
    status: document.getElementById("employee-status").value
  };

  if (!employee.name) {
    alert("اكتب اسم الموظف");
    return;
  }

  await window.api.saveEmployee(employee);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      id ? "UPDATE" : "CREATE",
      "EMPLOYEE",
      "Employé: " + (employee.name || employee.id)
    );
  }

  closeModal("modal-employee");

  AppState.data.employees = await window.api.getEmployees();

  renderEmployeesTable();
}

async function removeEmployee(id) {
  if (!confirm("حذف هذا الموظف؟")) return;

  await window.api.deleteEmployee(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DELETE",
      "EMPLOYEE",
      "Employé ID: " + id
    );
  }

  AppState.data.employees = await window.api.getEmployees();

  renderEmployeesTable();
}

function viewEmployee(id) {
  const emp = AppState.data.employees.find(e => String(e.id) === String(id));

  if (!emp) {
    alert("الموظف غير موجود");
    return;
  }

  const attendance = (AppState.data.attendance || []).filter(a =>
    String(a.employee_id || a.employeeId) === String(emp.id)
  );

  const payrolls = (AppState.data.payrolls || []).filter(p =>
    String(p.employee_id || p.employeeId) === String(emp.id)
  );

  const paidPayroll = payrolls
    .filter(p => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.net || p.amount || p.salary || 0), 0);

  const unpaidPayroll = payrolls
    .filter(p => p.status !== "paid")
    .reduce((sum, p) => sum + Number(p.net || p.amount || p.salary || 0), 0);

  openModalHtml("modal-view-employee", `
    <div class="modal" style="min-width:800px">
      <div class="modal-header">
        <span class="modal-title">بطاقة الموظف: ${safeHtml(emp.name || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-view-employee')">×</button>
      </div>

      <div style="padding:15px">
        <div class="stats-row">
          <div class="stat-card">
            <div class="stat-value">${fmt(emp.salary || 0)}</div>
            <div class="stat-label">الراتب الشهري</div>
          </div>

          <div class="stat-card">
            <div class="stat-value">${fmt(paidPayroll)}</div>
            <div class="stat-label">رواتب مدفوعة</div>
          </div>

          <div class="stat-card danger">
            <div class="stat-value">${fmt(unpaidPayroll)}</div>
            <div class="stat-label">رواتب غير مدفوعة</div>
          </div>

          <div class="stat-card">
            <div class="stat-value">${attendance.length}</div>
            <div class="stat-label">سجلات الحضور</div>
          </div>
        </div>

        <hr>

        <p><strong>المنصب:</strong> ${safeHtml(emp.job || "-")}</p>
        <p><strong>العقد:</strong> ${safeHtml(emp.contract || "-")}</p>
        <p><strong>الهاتف:</strong> ${safeHtml(emp.phone || "-")}</p>
        <p><strong>تاريخ البداية:</strong> ${safeHtml(emp.start_date || "-")}</p>
        <p><strong>الحالة:</strong> ${emp.status === "inactive" ? "متوقف" : "نشط"}</p>
      </div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-view-employee')">إغلاق</button>

        <button class="btn btn-warning" onclick="openEmployeeForm('${emp.id}')">
          ✏️ تعديل
        </button>

        <button class="btn btn-primary" onclick="viewEmployeeAttendance('${emp.id}')">
          📅 الحضور
        </button>

        <button class="btn btn-success" onclick="viewEmployeePayrolls('${emp.id}')">
          💰 الرواتب
        </button>
      </div>
    </div>
  `);

  openModal("modal-view-employee");
}

async function duplicateEmployee(id) {
  const emp = AppState.data.employees.find(e => String(e.id) === String(id));

  if (!emp) return;

  const copy = {
    ...emp,
    id: Date.now().toString(),
    name: (emp.name || "") + " - نسخة",
    status: "active"
  };

  await window.api.saveEmployee(copy);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DUPLICATE",
      "EMPLOYEE",
      "Employé: " + copy.name
    );
  }

  AppState.data.employees = await window.api.getEmployees();

  renderEmployeesTable();

  alert("تم نسخ الموظف");
}

function viewEmployeeAttendance(id) {
  const emp = AppState.data.employees.find(e => String(e.id) === String(id));

  if (!emp) {
    alert("الموظف غير موجود");
    return;
  }

  const attendance = (AppState.data.attendance || []).filter(a =>
    String(a.employee_id || a.employeeId) === String(emp.id)
  );

  openModalHtml("modal-employee-attendance", `
    <div class="modal" style="min-width:800px">
      <div class="modal-header">
        <span class="modal-title">سجل حضور: ${safeHtml(emp.name || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-employee-attendance')">×</button>
      </div>

      <div style="padding:15px">
        <table>
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>الحالة</th>
              <th>الدخول</th>
              <th>الخروج</th>
              <th>ملاحظة</th>
            </tr>
          </thead>

          <tbody>
            ${
              attendance.length
                ? attendance.map(a => `
                  <tr>
                    <td>${safeHtml(a.date || "")}</td>
                    <td>${safeHtml(a.status || "")}</td>
                    <td>${safeHtml(a.check_in || a.in || "")}</td>
                    <td>${safeHtml(a.check_out || a.out || "")}</td>
                    <td>${safeHtml(a.note || "")}</td>
                  </tr>
                `).join("")
                : `<tr><td colspan="5" style="text-align:center;color:#777;">لا توجد سجلات حضور</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `);

  openModal("modal-employee-attendance");
}

function viewEmployeePayrolls(id) {
  const emp = AppState.data.employees.find(e => String(e.id) === String(id));

  if (!emp) {
    alert("الموظف غير موجود");
    return;
  }

  const payrolls = (AppState.data.payrolls || []).filter(p =>
    String(p.employee_id || p.employeeId) === String(emp.id)
  );

  openModalHtml("modal-employee-payrolls", `
    <div class="modal" style="min-width:800px">
      <div class="modal-header">
        <span class="modal-title">رواتب: ${safeHtml(emp.name || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-employee-payrolls')">×</button>
      </div>

      <div style="padding:15px">
        <table>
          <thead>
            <tr>
              <th>الشهر</th>
              <th>الأساسي</th>
              <th>الصافي</th>
              <th>الحالة</th>
            </tr>
          </thead>

          <tbody>
            ${
              payrolls.length
                ? payrolls.map(p => `
                  <tr>
                    <td>${safeHtml(p.month || "")}</td>
                    <td>${fmt(p.base_salary || p.salary || 0)}</td>
                    <td>${fmt(p.net || p.amount || 0)}</td>
                    <td>${safeHtml(p.status || "")}</td>
                  </tr>
                `).join("")
                : `<tr><td colspan="4" style="text-align:center;color:#777;">لا توجد رواتب</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `);

  openModal("modal-employee-payrolls");
}