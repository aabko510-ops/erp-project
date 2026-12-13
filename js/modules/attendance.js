/* =============================================
   ============== ATTENDANCE MODULE ============
   ============================================= */

// الدالة الرئيسية لرندرة واجهة الحضور والانصراف
async function renderAttendance() {
  const app = document.getElementById("app");

  // 1) جلب الموظفين وسجلات الحضور لتحديث الـ AppState
  AppState.data.employees = await window.api.getEmployees?.() || [];
  AppState.data.attendance = await window.api.getAttendance?.() || [];

  // تهيئة تاريخ اليوم الافتراضي للبحث أو الفلترة في الواجهة إذا لم يكن موجوداً
  if (!AppState.currentAttendanceDate) {
    AppState.currentAttendanceDate = new Date().toISOString().split('T')[0];
  }

  // 2) بناء الهيكل البصري للشاشة
  app.innerHTML = `
    <div class="page-header" style="display: flex; justify-content: space-between; align-items: center;">
      <div>
        <h1>👷 إدارة حضور وانصراف الموظفين</h1>
        <p>تسجيل يوميات الدوام، الغيابات، الساعات الإضافية، والتحضير التلقائي للأجور</p>
      </div>
      <div style="display: flex; gap: 10px; align-items: center;">
        <label style="font-weight: bold; min-width: 80px;">تاريخ اليوم:</label>
        <input type="date" id="attendance-main-date" class="form-control" 
               value="${AppState.currentAttendanceDate}" onchange="changeAttendanceDate(this.value)">
        <button class="btn btn-primary" onclick="openAttendanceSheetModal()">📝 تسجيل حضور جماعي</button>
      </div>
    </div>

    <div id="attendance-stats-panel"></div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">📋 سجل الحضور والغياب المفصل لشهر: ${AppState.currentAttendanceDate.substring(0, 7)}</div>
      </div>
      <div style="padding: 15px;">
        <table>
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>اسم الموظف</th>
              <th>الحالة</th>
              <th>وقت الدخول</th>
              <th>وقت الخروج</th>
              <th>ساعات إضافية (ساعة)</th>
              <th>ملاحظات / الورشة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody id="attendance-table-body">
            ${renderAttendanceTableRows()}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderAttendanceStats();
}

/* =============================================
   ============= دالات الرندرة الفرعية ============
   ============================================= */

// 1) حساب ورندرة الإحصائيات الخاصة بالتاريخ المحدد
function renderAttendanceStats() {
  const targetDate = AppState.currentAttendanceDate;
  const records = AppState.data.attendance.filter(r => r.date === targetDate);
  
  const present = records.filter(r => r.status === "present" || r.status === "حاضر").length;
  const absent = records.filter(r => r.status === "absent" || r.status === "غائب").length;
  const totalEmployees = AppState.data.employees.filter(e => e.status === "active").length;

  document.getElementById("attendance-stats-panel").innerHTML = `
    <div class="stats-row" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 15px; margin-bottom: 25px;">
      <div class="stat-card" style="border-right: 4px solid #8b5cf6;">
        <div class="stat-value">${present} / ${totalEmployees}</div>
        <div class="stat-label">👷 العمال الحاضرون اليوم</div>
      </div>
      <div class="stat-card danger" style="border-right: 4px solid #dc2626; background: #fef2f2;">
        <div class="stat-value" style="color: #dc2626;">${absent}</div>
        <div class="stat-label">❌ الغيابات المسجلة</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #1e293b;">
        <div class="stat-value">${records.reduce((sum, r) => sum + Number(r.overtime || 0), 0)}</div>
        <div class="stat-label">⏱️ إجمالي الساعات الإضافية اليوم</div>
      </div>
    </div>
  `;
}

// 2) رندرة أسطر الجدول لشهر محدد (ترتيب تنازلي للأحدث)
function renderAttendanceTableRows() {
  const currentMonth = AppState.currentAttendanceDate.substring(0, 7); // استخراج السنة والشهر (YYYY-MM)
  const currentMonthRecords = AppState.data.attendance.filter(r => r.date && r.date.startsWith(currentMonth));

  if (currentMonthRecords.length === 0) {
    return `<tr><td colspan="8" style="text-align:center; color:#94a3b8; padding:20px;">لا توجد سجلات حضور مسجلة لهذا الشهر حتى الآن.</td></tr>`;
  }

  // ترتيب من الأحدث إلى الأقدم
  return [...currentMonthRecords].reverse().map(r => {
    const emp = AppState.data.employees.find(e => String(e.id) === String(r.employee_id));
    
    let badge = `<span class="badge badge-success">حاضر</span>`;
    if (r.status === "absent" || r.status === "غائب") badge = `<span class="badge badge-danger">غائب</span>`;
    if (r.status === "sick" || r.status === "عطلة مرضية") badge = `<span class="badge badge-warning">عطلة مرضية</span>`;

    return `
      <tr>
        <td><code>${safeHtml(r.date)}</code></td>
        <td><strong>${safeHtml(emp ? emp.name : "موظف غير معرف")}</strong></td>
        <td>${badge}</td>
        <td><code>${r.check_in || "-"}</code></td>
        <td><code>${r.check_out || "-"}</code></td>
        <td style="font-weight:bold; color:#4f46e5;">${r.overtime ? r.overtime + " س" : "0"}</td>
        <td><small>${safeHtml(r.notes || "-")}</small></td>
        <td>
          <button class="btn btn-sm btn-danger" onclick="deleteAttendanceRecord('${r.id}')" title="حذف السجل">🗑</button>
        </td>
      </tr>
    `;
  }).join("");
}

/* =============================================
   ============== العمليات والإجراءات =============
   ============================================= */

// تغيير تاريخ العرض الإجمالي
function changeAttendanceDate(dateVal) {
  AppState.currentAttendanceDate = dateVal;
  renderAttendanceStats();
  // إعادة تصفية أسطر الجدول لتتبع الشهر المعني
  document.getElementById("attendance-table-body").innerHTML = renderAttendanceTableRows();
}

// فتح نافذة منبثقة لتسجيل الحضور الجماعي (الورقة اليومية) لسهولة الإدارة
function openAttendanceSheetModal() {
  const activeEmployees = AppState.data.employees.filter(e => e.status === "active");

  if (activeEmployees.length === 0) {
    alert("لا يوجد موظفون نشطون حالياً لفتح ورقة التحضير.");
    return;
  }

  // بناء أسطر الموظفين داخل المودال لتعيين حالتهم في ثوانٍ
  let rowsHtml = activeEmployees.map(emp => `
    <tr data-emp-id="${emp.id}" style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 10px 5px;"><strong>${safeHtml(emp.name)}</strong> <br><small style="color:#64748b;">${safeHtml(emp.role || 'تقني')}</small></td>
      <td>
        <select class="form-control attendance-status-select" style="padding: 4px;" onchange="toggleRowInputs(this)">
          <option value="present">🟢 حاضر</option>
          <option value="absent">❌ غائب</option>
          <option value="sick">🏥 عطلة مرضية</option>
        </select>
      </td>
      <td><input type="time" class="form-control attendance-in" value="08:00" style="padding: 2px 5px;"></td>
      <td><input type="time" class="form-control attendance-out" value="16:30" style="padding: 2px 5px;"></td>
      <td><input type="number" class="form-control attendance-overtime" value="0" min="0" max="8" style="padding: 2px 5px; width:70px;"></td>
      <td><input type="text" class="form-control attendance-notes" placeholder="اسم الورشة أو السبب" style="padding: 2px 5px;"></td>
    </tr>
  `).join("");

  openModalHtml("modal-attendance-sheet", `
    <div class="modal" style="max-width: 850px; width: 95%;">
      <div class="modal-header">
        <span class="modal-title">📝 ورقة الحضور اليومية الجماعية</span>
        <button class="modal-close" onclick="closeModal('modal-attendance-sheet')">×</button>
      </div>
      
      <div style="padding: 15px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display:flex; gap:15px; align-items:center;">
        <label style="font-weight:bold;">تاريخ هذه الورقة:</label>
        <input type="date" id="sheet-target-date" class="form-control" value="${AppState.currentAttendanceDate}" style="max-width:200px;">
        <small style="color:#64748b;">* سيتم تحديث أو إنشاء سجلات جديدة لهذا اليوم تلقائياً للعمال المقيدين أسفله.</small>
      </div>

      <div style="padding: 15px; max-height: 400px; overflow-y: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size:13px;">
          <thead>
            <tr style="background: #efeefb; text-align: right;">
              <th style="padding: 8px;">الموظف</th>
              <th>الحالة</th>
              <th>وقت الدخول</th>
              <th>وقت الخروج</th>
              <th>ساعات إضافية</th>
              <th>الورشة / البيان</th>
            </tr>
          </thead>
          <tbody id="sheet-table-body">
            ${rowsHtml}
          </tbody>
        </table>
      </div>

      <div class="modal-footer" style="padding: 15px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: left;">
        <button class="btn btn-outline" onclick="closeModal('modal-attendance-sheet')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitAttendanceSheet()">💾 حفظ ورقة الحضور وتثبيتها</button>
      </div>
    </div>
  `);

  openModal("modal-attendance-sheet");
}

// تعطيل أو تفعيل حقول الوقت بناءً على اختيار غائب/حاضر
function toggleRowInputs(selectEl) {
  const tr = selectEl.closest('tr');
  const isAbsent = selectEl.value === 'absent' || selectEl.value === 'sick';
  
  tr.querySelector('.attendance-in').disabled = isAbsent;
  tr.querySelector('.attendance-out').disabled = isAbsent;
  tr.querySelector('.attendance-overtime').disabled = isAbsent;
  
  if (isAbsent) {
    tr.querySelector('.attendance-in').value = "";
    tr.querySelector('.attendance-out').value = "";
    tr.querySelector('.attendance-overtime').value = "0";
  } else {
    tr.querySelector('.attendance-in').value = "08:00";
    tr.querySelector('.attendance-out').value = "16:30";
  }
}

// معالجة وحفظ ورقة الحضور الجماعية في قاعدة البيانات
async function submitAttendanceSheet() {
  const targetDate = document.getElementById("sheet-target-date").value;
  if (!targetDate) {
    alert("الرجاء تحديد تاريخ ورقة الحضور");
    return;
  }

  const rows = document.querySelectorAll("#sheet-table-body tr");
  
  // نمر على كافة العمال في الجدول ونرسل سجلاتهم واحداً تلو الآخر للـ IPC
  for (let tr of rows) {
    const employeeId = tr.getAttribute("data-emp-id");
    const status = tr.querySelector(".attendance-status-select").value;
    const checkIn = tr.querySelector(".attendance-in").value;
    const checkOut = tr.querySelector(".attendance-out").value;
    const overtime = Number(tr.querySelector(".attendance-overtime").value || 0);
    const notes = tr.querySelector(".attendance-notes").value.trim();

    // فحص إذا كان هناك سجل سابق لنفس الموظف ونفس اليوم لتحديثه (أو توليد معرف جديد)
    const existingRecord = AppState.data.attendance.find(r => r.date === targetDate && String(r.employee_id) === String(employeeId));

    const record = {
      id: existingRecord ? existingRecord.id : Date.now().toString() + Math.floor(Math.random() * 1000),
      employee_id: employeeId,
      date: targetDate,
      status: status,
      check_in: checkIn || null,
      check_out: checkOut || null,
      overtime: overtime,
      notes: notes
    };

    // استدعاء قناة الحفظ الجاهزة في preload.js
    await window.api.saveAttendance(record);
  }

  closeModal("modal-attendance-sheet");

  // إعادة تحميل البيانات وتحديث واجهة العرض
  AppState.currentAttendanceDate = targetDate;
  AppState.data.attendance = await window.api.getAttendance() || [];
  renderAttendance();
}

// حذف سجل حضور معين
async function deleteAttendanceRecord(id) {
  if (!confirm("هل أنت متأكد من حذف هذا السجل الإشغالي للحضور؟")) return;

  await window.api.deleteAttendance(id);
  AppState.data.attendance = await window.api.getAttendance() || [];
  renderAttendance();
}