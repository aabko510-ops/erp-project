/* =============================================
   ============== PAYROLL MODULE ===============
   ============================================= */

// الدالة الرئيسية لرندرة واجهة مسير الرواتب والأجور
async function renderPayroll() {
  const app = document.getElementById("app");

  // 1) جلب البيانات الأساسية من الـ APIs لتحديث الـ AppState
  AppState.data.employees = await window.api.getEmployees?.() || [];
  AppState.data.attendance = await window.api.getAttendance?.() || [];
  AppState.data.payrolls = await window.api.getPayrolls?.() || [];

  // تهيئة الشهر الحالي افتراضياً للعملية الحسابية (الشهر الحالي YYYY-MM)
  if (!AppState.currentPayrollMonth) {
    AppState.currentPayrollMonth = new Date().toISOString().substring(0, 7);
  }

  // 2) بناء الهيكل البصري للواجهة
  app.innerHTML = `
    <div class="page-header" style="display: flex; justify-content: space-between; align-items: center;">
      <div>
        <h1>💵 مسير الرواتب والأجور التلقائي</h1>
        <p>احتساب الأجور الشهرية الصافية بناءً على أيام الحضور، الغيابات، والساعات الإضافية</p>
      </div>
      <div style="display: flex; gap: 10px; align-items: center;">
        <label style="font-weight: bold;">اختر الشهر المستهدف:</label>
        <input type="month" id="payroll-month-select" class="form-control" 
               value="${AppState.currentPayrollMonth}" onchange="changePayrollMonth(this.value)">
        <button class="btn btn-primary" onclick="generateMonthlyPayrollSheet()">⚡ توليد مسير الشهر الحالي</button>
      </div>
    </div>

    <div id="payroll-stats-panel"></div>

    <div class="card">
      <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
        <div class="card-title">🧾 مسيرات ومسيرات الأجور المعتمدة لشهر: ${AppState.currentPayrollMonth}</div>
        <button class="btn btn-sm btn-success" onclick="exportPayrollToCNASPreview()">📄 معاينة مبدئية لكشف CNAS</button>
      </div>
      <div style="padding: 15px;">
        <table>
          <thead>
            <tr>
              <th>الموظف</th>
              <th>المرتب الأساسي</th>
              <th>أيام العمل الحقيقية</th>
              <th>خصم الغيابات</th>
              <th>تعويض الساعات الإضافية</th>
              <th>المرتب الصافي المستحق (Net)</th>
              <th>الحالة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody id="payroll-table-body">
            ${renderPayrollTableRows()}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderPayrollStats();
}

/* =============================================
   ============= دالات الرندرة الفرعية ============
   ============================================= */

// 1) حساب إحصائيات الرواتب للشهر المحدد
function renderPayrollStats() {
  const targetMonth = AppState.currentPayrollMonth;
  const records = AppState.data.payrolls.filter(p => p.month === targetMonth);

  const totalNetPayable = records.reduce((sum, r) => sum + Number(r.net_salary || 0), 0);
  const paidCount = records.filter(r => r.status === "paid" || r.status === "مدفوع").length;

  document.getElementById("payroll-stats-panel").innerHTML = `
    <div class="stats-row" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 15px; margin-bottom: 25px;">
      <div class="stat-card" style="border-right: 4px solid #16a34a; background: #f0fdf4;">
        <div class="stat-value" style="color: #16a34a;">${fmt(totalNetPayable)} دج</div>
        <div class="stat-label">💰 إجمالي كتلة الأجور الملتزم بها</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #2563eb; background: #eff6ff;">
        <div class="stat-value">${paidCount} / ${records.length}</div>
        <div class="stat-label">✅ عدد كشوفات الرواتب المسددة</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #ea580c; background: #fff7ed;">
        <div class="stat-value" style="color: #ea580c;">${fmt(totalNetPayable * 0.09)} دج</div>
        <div class="stat-label">🏢 تقدير اقتطاع الضمان الاجتماعي (9% العامل)</div>
      </div>
    </div>
  `;
}

// 2) رندرة أسطر كشف الأجور المولد أو المعتمد
function renderPayrollTableRows() {
  const targetMonth = AppState.currentPayrollMonth;
  const monthlyPayrolls = AppState.data.payrolls.filter(p => p.month === targetMonth);

  if (monthlyPayrolls.length === 0) {
    return `<tr><td colspan="8" style="text-align:center; color:#94a3b8; padding:20px;">لا توجد كشوفات أجور مولدة لهذا الشهر. اضغط على زر "توليد مسير الشهر الحالي" للاحتساب التلقائي الذكي.</td></tr>`;
  }

  return monthlyPayrolls.map(p => {
    const emp = AppState.data.employees.find(e => String(e.id) === String(p.employee_id));
    const statusBadge = p.status === "paid" || p.status === "مدفوع"
      ? `<span class="badge badge-success">تم الصرف</span>`
      : `<span class="badge badge-warning">قيد المراجعة</span>`;

    return `
      <tr>
        <td><strong>${safeHtml(emp ? emp.name : "موظف محذوف")}</strong><br><small style="color:#64748b;">${safeHtml(p.role || "تقني")}</small></td>
        <td><code>${fmt(p.base_salary)} دج</code></td>
        <td><span class="badge">${p.days_worked} يوم</span></td>
        <td style="color:#dc2626; font-weight:bold;">-${fmt(p.deductions)} دج</td>
        <td style="color:#16a34a; font-weight:bold;">+${fmt(p.allowances)} دج</td>
        <td style="font-weight:bold; color:#4f46e5; font-size:14px;">${fmt(p.net_salary)} دج</td>
        <td>${statusBadge}</td>
        <td>
          <button class="btn btn-sm btn-info" onclick="printSinglePayslip('${p.id}')" title="طباعة قسيمة الأجر / Payslip">🖨️ كشف الأجر</button>
          <button class="btn btn-sm btn-success" onclick="togglePayrollStatus('${p.id}')" title="تغيير حالة الدفع">💵 صرف</button>
          <button class="btn btn-sm btn-danger" onclick="deletePayrollRecord('${p.id}')" title="حذف الكشف">🗑</button>
        </td>
      </tr>
    `;
  }).join("");
}

/* =============================================
   ============== العمليات والإجراءات =============
   ============================================= */

// تبديل شهر العمل المختار
function changePayrollMonth(monthVal) {
  AppState.currentPayrollMonth = monthVal;
  renderPayrollStats();
  document.getElementById("payroll-table-body").innerHTML = renderPayrollTableRows();
}

// التوليد والاحتساب التلقائي للرواتب بناءً على بيانات الحضور الفعلي
async function generateMonthlyPayrollSheet() {
  const targetMonth = AppState.currentPayrollMonth;
  const activeEmployees = AppState.data.employees.filter(e => e.status === "active");

  if (activeEmployees.length === 0) {
    alert("لا يوجد موظفون نشطون لإدراجهم في كشف حساب هذا الشهر.");
    return;
  }

  if (AppState.data.payrolls.some(p => p.month === targetMonth)) {
    if (!confirm("تنبيه: توجد كشوفات أجور مسجلة مسبقاً لهذا الشهر! هل تريد إعادة توليد واحتساب الرواتب مجدداً؟ (سيتم تحديث الحسابات السابقة)")) return;
  }

  // افتراضياً: شهر العمل الإداري بالجزائر يحتسب على أساس 22 أو 26 يوم عمل فعلي 
  const standardWorkingDays = 26;

  for (let emp of activeEmployees) {
    // جلب كافة سجلات حضور هذا العامل خلال الشهر المحدد
    const empMonthAttendance = AppState.data.attendance.filter(r => 
      String(r.employee_id) === String(emp.id) && r.date && r.date.startsWith(targetMonth)
    );

    // حساب الغيابات الفعلية وحساب ساعات الأوفر تايم
    const totalAbsentDays = empMonthAttendance.filter(r => r.status === "absent" || r.status === "غائب").length;
    const totalOvertimeHours = empMonthAttendance.reduce((sum, r) => sum + Number(r.overtime || 0), 0);
    const totalPresentDays = empMonthAttendance.filter(r => r.status === "present" || r.status === "حاضر").length;

    // استخلاص تفاصيل الراتب الأساسي للعامل (افتراضياً 40,000 دج كقيمة بديلة إذا لم يحدد في حسابه)
    const baseSalary = Number(emp.salary || emp.base_salary || 40000);
    
    // قيم الاقتطاع والمكافآت التقريبية:
    const dayValue = baseSalary / standardWorkingDays;
    const deductions = totalAbsentDays * dayValue; // الخصم اليومي المباشر للغياب دون عذر
    
    // احتساب قيمة الساعات الإضافية (سعر الساعة الأساسي مضروب في معامل 1.25 كمثال قانوني)
    const hourlyRate = (baseSalary / 173.33); // 173.33 ساعة عمل قانونية شهرياً
    const allowances = totalOvertimeHours * (hourlyRate * 1.25);

    // الراتب الصافي النهائي المستحق (Net)
    const netSalary = Math.max(0, (baseSalary - deductions + allowances));

    const existingPayroll = AppState.data.payrolls.find(p => p.month === targetMonth && String(p.employee_id) === String(emp.id));

    const payrollRecord = {
      id: existingPayroll ? existingPayroll.id : Date.now().toString() + Math.floor(Math.random() * 100),
      employee_id: emp.id,
      month: targetMonth,
      role: emp.role || "تقني ميداني",
      base_salary: baseSalary,
      days_worked: totalPresentDays || (standardWorkingDays - totalAbsentDays),
      deductions: Math.round(deductions),
      allowances: Math.round(allowances),
      net_salary: Math.round(netSalary),
      status: existingPayroll ? existingPayroll.status : "pending"
    };

    // حفظ أو تحديث الكشف عبر قناة الـ IPC الممررة في preload.js
    await window.api.savePayroll(payrollRecord);
  }

  // تحديث وعرض البيانات اللحظية مباشرة
  AppState.data.payrolls = await window.api.getPayrolls() || [];
  renderPayroll();
}

// تبديل حالة صرف الراتب (قيد الانتظار -> مدفوع) وتغذية حسابات الخزينة/البنك
async function togglePayrollStatus(id) {
  const p = AppState.data.payrolls.find(x => String(x.id) === String(id));
  if (!p) return;

  p.status = (p.status === "paid" || p.status === "مدفوع") ? "pending" : "paid";

  await window.api.savePayroll(p);

  // ميزة إضافية ذكية: إذا تم الدفع، يمكنك إنشاء حركة صادر تلقائية في الخزينة لاحقاً إذا رغبت
  AppState.data.payrolls = await window.api.getPayrolls() || [];
  renderPayroll();
}

// طباعة قسيمة الراتب الفردية للموظف (كشف الراتب المصغر)
function printSinglePayslip(id) {
  const p = AppState.data.payrolls.find(x => String(x.id) === String(id));
  const emp = AppState.data.employees.find(e => String(e.id) === String(p.employee_id));
  if (!p || !emp) return;

  // توليد نافذة منبثقة مهيأة وجاهزة تماماً للطباعة الورقية
  const printWindow = window.open("", "_blank");
  printWindow.document.write(`
    <html dir="rtl">
    <head>
      <title>قسيمة الراتب - ${emp.name}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 30px; line-height: 1.6; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 10px; }
        .details-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        .details-table th, .details-table td { border: 1px solid #ddd; padding: 10px; text-align: right; }
        .details-table th { background-color: #f4f4f4; }
        .footer { margin-top: 50px; display: flex; justify-content: space-between; }
        @media print { .no-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h2>مؤسسة سلكية ولاسلكية وأنظمة حماية — OH TECH</h2>
        <h3>قسيمة الراتب والتعويضات الشهرية (Bulletin de Paie)</h3>
        <p><strong>الفترة المستهدفة:</strong> ${p.month}</p>
      </div>
      <p><strong>اسم الموظف المستلم:</strong> ${emp.name}</p>
      <p><strong>الوظيفة / الرتبة الحالية:</strong> ${p.role}</p>
      
      <table class="details-table">
        <thead>
          <tr>
            <th>البيان المحاسبي للأجر</th>
            <th>القيمة بالدينار الجزائري (دج)</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>المرتب الأساسي المبني بالعقد (Salaire de Base)</td><td>${p.base_salary}</td></tr>
          <tr><td>أيام العمل المحتسبة الحاضرة</td><td>${p.days_worked} يوم</td></tr>
          <tr><td>الخصومات (اقتطاع أيام الغياب)</td><td style="color:red;">-${p.deductions}</td></tr>
          <tr><td>المكافآت (تعويض الساعات الإضافية الميدانية)</td><td style="color:green;">+${p.allowances}</td></tr>
          <tr style="font-weight:bold; font-size:16px; background:#f4f4f4;">
            <td>المرتب الصافي الموجه للصرف (Net à Payer)</td>
            <td style="color:blue;">${p.net_salary} دج</td>
          </tr>
        </tbody>
      </table>

      <div class="footer">
        <div>توقيع مصالح الموارد البشرية</div>
        <div>بصمة وإمضاء الموظف المعني</div>
      </div>
      <br><br>
      <button class="no-print btn" onclick="window.print()" style="padding:10px 20px; background:#000; color:#fff; border:none; cursor:pointer;">🖨️ ابدأ عملية الطباعة الآن</button>
    </body>
    </html>
  `);
  printWindow.document.close();
}

// حذف سجل راتب معين
async function deletePayrollRecord(id) {
  if (!confirm("هل أنت متأكد من حذف كشف راتب هذا الموظف نهائياً؟")) return;
  await window.api.deletePayroll(id);
  AppState.data.payrolls = await window.api.getPayrolls() || [];
  renderPayroll();
}

// معاينة محاكاة ملف تصريحات الـ CNAS الربع سنوية أو الشهرية
function exportPayrollToCNASPreview() {
  alert("ℹ️ نظام توليد ملفات الضمان الاجتماعي CNAS:\n\nيتم الآن تجميع كشوف الرواتب لشهر " + AppState.currentPayrollMonth + " لتوليد الاستمارة الرقمية للاقتطاع (9% كحصة للعامل و 26% كحصة للمؤسسة المستخدمة).\n\nهذه الميزة جاهزة لربطها وتصديرها كملف Excel مدمج في التحديث النهائي الخاص بـ (reports.js).");
}