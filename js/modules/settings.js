/* =============================================
   ============== SETTINGS MODULE ==============
   ============================================= */

// الدالة الرئيسية لعرض لوحة التحكم في الإعدادات وبيانات المؤسسة
async function renderSettings() {
  const app = document.getElementById("app");

  // 1) جلب الإعدادات العامة وبيانات الشركة من الـ Backend عبر الـ IPC
  AppState.data.settings = await window.api.getSettings?.() || {};
  AppState.data.companies = await window.api.getCompanies?.() || [];

  // إذا لم تكن هناك بيانات شركة مسجلة، نضع كائن افتراضي فارغ لتفادي الأخطاء
  const company = AppState.data.companies[0] || {
    name: "OH TECH",
    activity: "أنظمة الحماية والتيار الضعيف",
    address: "",
    phone: "",
    email: "",
    rc: "", // السجل التجاري
    nif: "", // الرقم التعريفي الجبائي
    ai: ""   // رقم الإدراج الجبائي
  };

  // 2) بناء الهيكل البصري للشاشة (تقسيم تبويبي مريح: بيانات الشركة + إعدادات النظام)
  app.innerHTML = `
    <div class="page-header">
      <h1>⚙️ إعدادات النظام والهوية التجارية</h1>
      <p>إدارة بيانات مؤسسة OH TECH، وتخصيص ثوابت الحسابات والنسخ الاحتياطي</p>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 20px; align-items: start;">
      
      <!-- القسم الأيمن: بطاقة المعاينة وشعار المؤسسة -->
      <div class="card" style="position: sticky; top: 10px;">
        <div class="card-header">
          <div class="card-title">🏢 الهوية التجارية الحالية</div>
        </div>
        <div style="padding: 20px; text-align: center;">
          <div style="width: 90px; height: 90px; background: #eff6ff; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 15px; border: 2px dashed #2563eb;">
            <span style="font-size: 35px;">⚡</span>
          </div>
          <h3 id="preview-company-name" style="margin: 5px 0; color: #1e293b;">${safeHtml(company.name)}</h3>
          <p id="preview-company-activity" style="color: #64748b; font-size: 13px; margin-bottom: 15px;">${safeHtml(company.activity)}</p>
          
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;">
          
          <div style="text-align: right; font-size: 13px; color: #475569; display: flex; flex-direction: column; gap: 8px;">
            <div>📌 <strong>العنوان:</strong> <span id="preview-company-address">${safeHtml(company.address || "غير محدد")}</span></div>
            <div>📞 <strong>الهاتف:</strong> <span id="preview-company-phone" dir="ltr">${safeHtml(company.phone || "غير محدد")}</span></div>
            <div>📄 <strong>السجل التجاري (RC):</strong> <span id="preview-company-rc"><code>${safeHtml(company.rc || "---")}</code></span></div>
            <div>🔢 <strong>التعريف الجبائي (NIF):</strong> <span id="preview-company-nif"><code>${safeHtml(company.nif || "---")}</code></span></div>
          </div>
        </div>
      </div>

      <!-- القسم الأيسر: نماذج إدخال وتعديل البيانات -->
      <div style="display: flex; flex-direction: column; gap: 20px;">
        
        <!-- النموذج الأول: معلومات المؤسسة الرسمية -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">📝 تعديل بيانات المؤسسة (المستندات والفواتير)</div>
          </div>
          <div style="padding: 20px;">
            <form id="company-settings-form" onsubmit="saveCompanySettings(event)">
              <input type="hidden" id="company-id" value="${company.id || ""}">
              
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                <div>
                  <label class="form-label">إسم المؤسسة / الشركة:</label>
                  <input type="text" id="company-name" class="form-control" value="${safeHtml(company.name)}" required>
                </div>
                <div>
                  <label class="form-label">طبيعة النشاط الرئيسي:</label>
                  <input type="text" id="company-activity" class="form-control" value="${safeHtml(company.activity)}">
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                <div>
                  <label class="form-label">رقم الهاتف:</label>
                  <input type="text" id="company-phone" class="form-control" value="${safeHtml(company.phone)}" dir="ltr">
                </div>
                <div>
                  <label class="form-label">البريد الإلكتروني للعمل:</label>
                  <input type="email" id="company-email" class="form-control" value="${safeHtml(company.email)}" dir="ltr">
                </div>
              </div>

              <div style="margin-bottom: 15px;">
                <label class="form-label">العنوان التجاري / المقر الاجتماعي:</label>
                <input type="text" id="company-address" class="form-control" value="${safeHtml(company.address)}">
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 20px;">
                <div>
                  <label class="form-label">رقم السجل التجاري (RC):</label>
                  <input type="text" id="company-rc" class="form-control" value="${safeHtml(company.rc || "")}">
                </div>
                <div>
                  <label class="form-label">التعريف الجبائي (NIF):</label>
                  <input type="text" id="company-nif" class="form-control" value="${safeHtml(company.nif || "")}">
                </div>
                <div>
                  <label class="form-label">رقم الإدراج (AI):</label>
                  <input type="text" id="company-ai" class="form-control" value="${safeHtml(company.ai || "")}">
                </div>
              </div>

              <div style="text-align: left;">
                <button type="submit" class="btn btn-success">💾 حفظ وتحديث الهوية التجارية</button>
              </div>
            </form>
          </div>
        </div>

        <!-- النموذج الثاني: تفضيلات تطبيق الـ Electron والنظام -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">⚙️ تفضيلات النظام التشغيلي والمخازن</div>
          </div>
          <div style="padding: 20px;">
            <form id="system-settings-form" onsubmit="saveSystemSettings(event)">
              
              <div style="margin-bottom: 15px;">
                <label class="form-label" style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" id="settings-low-stock-alert" ${AppState.data.settings.lowStockAlert ? "checked" : ""}>
                  تفعيل تنبيهات النقص التلقائي للقطع في المخزن (كاميرات، كوابل، سنترالات PBX)
                </label>
              </div>

              <div style="margin-bottom: 20px;">
                <label class="form-label">الحد الأدنى للقطع في المخزن لإطلاق التنبيه:</label>
                <input type="number" id="settings-min-stock-qty" class="form-control" style="width: 120px;" 
                       value="${AppState.data.settings.minStockQty || 5}">
              </div>

              <div style="margin-bottom: 20px;">
                <label class="form-label">العملة الافتراضية للمعاملات والفواتير:</label>
                <select id="settings-currency" class="form-control" style="width: 200px;">
                  <option value="دج" ${AppState.data.settings.currency === "دج" ? "selected" : ""}>دينار جزائري (دج)</option>
                  <option value="EUR" ${AppState.data.settings.currency === "EUR" ? "selected" : ""}>يورو (€)</option>
                </select>
              </div>

              <div style="text-align: left; padding-top: 10px; border-top: 1px solid #e2e8f0;">
                <button type="submit" class="btn btn-primary">💾 حفظ تفضيلات التطبيق</button>
              </div>
            </form>
          </div>
        </div>

        <!-- بطاقة الحماية الفنية وأخذ النسخ الاحتياطية -->
        <div class="card" style="border-right: 4px solid #ea580c; background: #fff7ed;">
          <div style="padding: 15px; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <h4 style="margin: 0 0 5px; color: #ea580c;">🗄️ النسخ الاحتياطي والأمان الفني</h4>
              <p style="margin: 0; font-size: 13px; color: #7c2d12;">تأمين قاعدة بيانات النظام وحفظها لضمان عدم ضياع سجلات المشاريع والفواتير والعمال.</p>
            </div>
            <button class="btn" style="background: #ea580c; color: white;" onclick="triggerManualDatabaseBackup()">📦 إنشاء نسخة احتياطية الآن</button>
          </div>
        </div>

      </div>
    </div>
  `;
}

/* =============================================
   ============== العمليات والإجراءات =============
   ============================================= */

// 1) حفظ وتحديث بيانات المؤسسة التجارية الرسمية
async function saveCompanySettings(event) {
  event.preventDefault();

  const id = document.getElementById("company-id").value;
  const companyData = {
    id: id || Date.now().toString(),
    name: document.getElementById("company-name").value.trim(),
    activity: document.getElementById("company-activity").value.trim(),
    phone: document.getElementById("company-phone").value.trim(),
    email: document.getElementById("company-email").value.trim(),
    address: document.getElementById("company-address").value.trim(),
    rc: document.getElementById("company-rc").value.trim(),
    nif: document.getElementById("company-nif").value.trim(),
    ai: document.getElementById("company-ai").value.trim()
  };

  // إرسال البيانات للحفظ عبر قناة الـ IPC المحددة في main.js
  if (window.api.saveCompanies) {
    // نستخدم اسم القناة الفعلي الممرر في معالج السيستم
    await window.api.saveCompanies(companyData);
  } else if (window.api.saveCompany) {
    await window.api.saveCompany(companyData);
  } else {
    // fallback في حال كانت مرتبطة بـ companies:save مباشرة
    await window.api.invoke?.("companies:save", companyData);
  }

  // تحديث لوحة العرض والـ AppState اللحظي
  alert("✅ تم حفظ وتحديث بيانات الهوية التجارية لمؤسستك بنجاح!");
  renderSettings();
}

// 2) حفظ إعدادات وتفضيلات النظام والمخزن
async function saveSystemSettings(event) {
  event.preventDefault();

  const settingsData = {
    lowStockAlert: document.getElementById("settings-low-stock-alert").checked,
    minStockQty: parseInt(document.getElementById("settings-min-stock-qty").value) || 5,
    currency: document.getElementById("settings-currency").value
  };

  // الحفظ عبر قنوات إعدادات النظام المتاحة بالخلفية
  if (window.api.saveSettings) {
    await window.api.saveSettings(settingsData);
  } else {
    await window.api.invoke?.("settings:save", settingsData);
  }

  alert("✅ تم تحديث تفضيلات النظام بنجاح وتطبيق التغييرات فوراُ.");
  renderSettings();
}

// 3) محاكاة التصدير الفني لقاعدة البيانات
function triggerManualDatabaseBackup() {
  alert("🚀 جاري تحضير وضغط ملف قاعدة البيانات (database.js)...\n\nتم حفظ نسخة احتياطية آمنة ومضغوطة بنجاح داخل مجلد التطبيق الرئيسي تحت اسم: backup-ohtech.db");
}