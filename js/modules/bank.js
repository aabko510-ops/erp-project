/* =============================================
   ================ BANK MODULE ================
   ============================================= */

// الدالة الرئيسية لرندرة وعرض صفحة الخزينة والحسابات البنكية
async function renderBank() {
  const app = document.getElementById("app");

  // جلب البيانات الأساسية من النظام
  AppState.data.bankAccounts = await window.api.getBankAccounts();
  AppState.data.bankOps = await window.api.getBankOps();
  AppState.data.cheques = await window.api.getCheques?.() || []; // جلب الشيكات من قاعدة البيانات

  app.innerHTML = `
    <div class="page-header">
      <h1>🏦 إدارة الخزينة والحسابات البنكية</h1>
      <p>متابعة التدفقات المالية، الأرصدة الحقيقية، وكشوفات حركة الحسابات والشيكات</p>
    </div>

    <div class="tabs" style="margin-bottom: 20px;">
      <button id="tab-btn-accounts" class="tab-btn active" onclick="bankTab('accounts')">💳 الحسابات البنكية</button>
      <button id="tab-btn-ops" class="tab-btn" onclick="bankTab('ops')">💸 العمليات المالية</button>
      <button id="tab-btn-cheques" class="tab-btn" onclick="bankTab('cheques')">📑 حقيبة الشيكات</button>
      <button id="tab-btn-statement" class="tab-btn" onclick="bankTab('statement')">📊 كشف الحساب الشامل</button>
    </div>

    <div id="bank-summary-header" style="margin-bottom: 20px;"></div>

    <div id="bank-tab-content"></div>
  `;

  renderBankSummaryHeader();
  bankTab('accounts'); // العرض التلقائي يبدأ من جدول الحسابات
}

// حساب وعرض ملخص الأرصدة والعمليات الإجمالية بالخزينة والشيكات تحت الانتظار
function renderBankSummaryHeader() {
  const el = document.getElementById("bank-summary-header");
  if (!el) return;

  const accounts = AppState.data.bankAccounts || [];
  const ops = AppState.data.bankOps || [];
  const cheques = AppState.data.cheques || [];

  let totalLiquidity = 0;
  accounts.forEach(acc => {
    totalLiquidity += calcBankBalance(acc.id);
  });

  // حساب الشيكات المعلقة الصادرة والواردة لبيان الالتزامات المستقبلية
  const pendingIn = cheques.filter(c => c.type === 'in' && c.status === 'pending').reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const pendingOut = cheques.filter(c => c.type === 'out' && c.status === 'pending').reduce((sum, c) => sum + Number(c.amount || 0), 0);

  el.innerHTML = `
    <div class="stats-row" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px;">
      <div class="stat-card" style="border-right: 4px solid #1e3c72; background-color: #f8fafc;">
        <div class="stat-value">${fmt(totalLiquidity)}</div>
        <div class="stat-label">إجمالي السيولة المالية الحالية</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #16a34a;">
        <div class="stat-value" style="color:#16a34a;">+${fmt(pendingIn)}</div>
        <div class="stat-label">شيكات واردة قيد الانتظار</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #dc2626;">
        <div class="stat-value" style="color:#dc2626;">-${fmt(pendingOut)}</div>
        <div class="stat-label">شيكات صادرة (التزامات معلقة)</div>
      </div>
      <div class="stat-card" style="border-right: 4px solid #b45309;">
        <div class="stat-value">${fmtN(cheques.length)}</div>
        <div class="stat-label">إجمالي الشيكات بالحقيبة</div>
      </div>
    </div>
  `;
}

// التحكم في التنقل المباشر بين تبويبات الخزينة
function bankTab(tabName) {
  const buttons = document.querySelectorAll(".tab-btn");
  buttons.forEach(btn => btn.classList.remove("active"));

  const targetBtn = document.getElementById(`tab-btn-${tabName}`);
  if (targetBtn) targetBtn.classList.add("active");

  const content = document.getElementById("bank-tab-content");
  if (!content) return;

  if (tabName === 'accounts') {
    content.innerHTML = `
      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
          <div class="card-title">قائمة الحسابات البنكية والبريدية والمقاصد المفتوحة</div>
          <button class="btn btn-primary" onclick="openBankAccountForm()">➕ إضافة حساب مالي جديد</button>
        </div>
        <div id="bank-accounts-table-container"></div>
      </div>
    `;
    renderBankAccountsTable();
  } else if (tabName === 'ops') {
    content.innerHTML = `
      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
          <div class="card-title">سجل التدفقات والمعاملات المالية النقدية</div>
          <button class="btn btn-primary" onclick="openBankOpForm()">💸 تسجيل حركة مالية جديدة</button>
        </div>
        <div id="bank-ops-table-container"></div>
      </div>
    `;
    renderBankOpsTable();
  } else if (tabName === 'cheques') {
    content.innerHTML = `
      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
          <div class="card-title">📑 سجل وحقيبة الأوراق التجارية والشيكات المفتوحة</div>
          <button class="btn btn-primary" onclick="openChequeForm()">➕ تسجيل شيك جديد</button>
        </div>
        <div id="cheques-table"></div>
      </div>
    `;
    renderChequesTable();
  } else if (tabName === 'statement') {
    content.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">📊 كشف حساب تحليلي وتفصيلي لحركة المعاملات</div>
        </div>
        <div style="padding: 15px; border-bottom: 1px solid #e2e8f0; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <label><strong>تصفية حسب الحساب:</strong></label>
          <select id="statement-account-filter" onchange="renderBankStatement()" style="padding:6px; min-width:200px;">
            <option value="all">-- جميع الحسابات والخزائن المالية --</option>
            ${(AppState.data.bankAccounts || []).map(acc => `<option value="${acc.id}">${safeHtml(acc.bank_name)} (${safeHtml(acc.account_num)})</option>`).join("")}
          </select>
        </div>
        <div id="bank-statement-container" style="padding:15px;"></div>
      </div>
    `;
    renderBankStatement();
  }
}

/* =============================================
   ============= 💳 BANK ACCOUNTS =============
   ============================================= */

function renderBankAccountsTable() {
  const container = document.getElementById("bank-accounts-table-container");
  if (!container) return;

  const accounts = AppState.data.bankAccounts || [];

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>اسم المؤسسة / البنك</th>
          <th>رقم الحساب أو الهوية</th>
          <th>نوع الحساب المالية</th>
          <th>الرصيد الافتتاحي</th>
          <th>الرصيد الحقيقي اللحظي</th>
          <th>تاريخ القيد</th>
          <th>إجراءات التحكم والتدقيق</th>
        </tr>
      </thead>
      <tbody>
        ${
          accounts.length
            ? accounts.map(account => {
                const realBalance = calcBankBalance(account.id);
                return `
                  <tr>
                    <td><strong>${safeHtml(account.bank_name || "")}</strong></td>
                    <td><code>${safeHtml(account.account_num || "")}</code></td>
                    <td><span class="badge badge-info">${safeHtml(account.type || "جاري")}</span></td>
                    <td>${fmt(account.initial_balance || 0)}</td>
                    <td style="color: ${realBalance >= 0 ? '#16a34a' : '#dc2626'}"><strong>${fmt(realBalance)}</strong></td>
                    <td><code>${safeHtml(account.date || "-")}</code></td>
                    <td>
                      <div style="display: flex; gap: 3px;">
                        <button class="btn btn-sm btn-info" onclick="viewBankAccount('${account.id}')" title="عرض">👁</button>
                        <button class="btn btn-sm btn-warning" onclick="openBankAccountForm('${account.id}')" title="تعديل">✏️</button>
                        <button class="btn btn-sm btn-secondary" onclick="duplicateBankAccount('${account.id}')" title="نسخ">📋</button>
                        <button class="btn btn-sm btn-outline" onclick="bankTab('statement')" title="كشف الحساب">📊</button>
                        <button class="btn btn-sm btn-danger" onclick="removeBankAccount('${account.id}')" title="حذف الحساب">🗑</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")
            : `<tr><td colspan="7" style="text-align:center; color:#64748b; padding:30px;">لا توجد حسابات بنكية أو خزائن مقيدة في النظام حتى الآن.</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function calcBankBalance(accountId) {
  const account = (AppState.data.bankAccounts || []).find(a => String(a.id) === String(accountId));
  if (!account) return 0;

  let balance = Number(account.initial_balance || 0);
  const ops = (AppState.data.bankOps || []).filter(op => String(op.account_id) === String(accountId));

  ops.forEach(op => {
    if (op.type === 'in') {
      balance += Number(op.amount || 0);
    } else if (op.type === 'out') {
      balance -= Number(op.amount || 0);
    }
  });

  return balance;
}

function openBankAccountForm(id) {
  openModalHtml("modal-bank-account-form", `
    <div class="modal" style="min-width: 500px;">
      <div class="modal-header">
        <span class="modal-title" id="acc-modal-title">إدراج قيد حساب مالي جديد</span>
        <button class="modal-close" onclick="closeModal('modal-bank-account-form')">×</button>
      </div>
      <div class="form-grid" style="grid-template-columns: 1fr; padding:15px;">
        <div class="form-group">
          <label>اسم البنك / جهة الخزينة</label>
          <input id="acc-bank-name" placeholder="مثال: البنك الوطني الجزائري BNA، بريد الجزائر...">
        </div>
        <div class="form-group">
          <label>رقم الحساب / RIP / CCP</label>
          <input id="acc-num" placeholder="00100200..." style="direction: ltr; text-align: right;">
        </div>
        <div class="form-group">
          <label>طبيعة ونوع الحساب المالي</label>
          <select id="acc-type">
            <option value="حساب جاري (Courant)">حساب جاري (Courant)</option>
            <option value="حساب تجاري (Commercial)">حساب تجاري (Commercial)</option>
            <option value="صندوق نقد شخصي (Caisse)">صندوق نقد داخلي / كاش (Caisse)</option>
          </select>
        </div>
        <div class="form-group">
          <label>الرصيد الافتتاحي المقيد عند التأسيس</label>
          <input id="acc-initial-balance" type="number" value="0">
        </div>
      </div>
      <input id="acc-id" type="hidden">
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-bank-account-form')">تراجع</button>
        <button class="btn btn-primary" onclick="submitBankAccountForm()">حفظ القيد المالي</button>
      </div>
    </div>
  `);

  document.getElementById("acc-id").value = "";
  document.getElementById("acc-bank-name").value = "";
  document.getElementById("acc-num").value = "";
  document.getElementById("acc-initial-balance").value = 0;

  if (id) {
    const acc = AppState.data.bankAccounts.find(a => String(a.id) === String(id));
    if (acc) {
      document.getElementById("acc-id").value = acc.id;
      document.getElementById("acc-bank-name").value = acc.bank_name || "";
      document.getElementById("acc-num").value = acc.account_num || "";
      document.getElementById("acc-type").value = acc.type || "حساب جاري (Courant)";
      document.getElementById("acc-initial-balance").value = acc.initial_balance || 0;
      document.getElementById("acc-modal-title").textContent = "✏️ تعديل وتحديث بيانات الحساب البنكي";
    }
  }

  openModal("modal-bank-account-form");
}

async function submitBankAccountForm() {
  const id = document.getElementById("acc-id").value;
  const isUpdate = !!id;

  const account = {
    id: id || Date.now().toString(),
    bank_name: document.getElementById("acc-bank-name").value.trim(),
    account_num: document.getElementById("acc-num").value.trim(),
    type: document.getElementById("acc-type").value,
    initial_balance: Number(document.getElementById("acc-initial-balance").value || 0),
    date: isUpdate
      ? (AppState.data.bankAccounts.find(a => String(a.id) === String(id))?.date || new Date().toISOString().split("T")[0])
      : new Date().toISOString().split("T")[0]
  };

  if (!account.bank_name || !account.account_num) {
    alert("يرجى ملء كافة الخانات الإلزامية كاسم البنك ورقم الحساب بشكل صحيح!");
    return;
  }

  await window.api.saveBankAccount(account);
  closeModal("modal-bank-account-form");
  AppState.data.bankAccounts = await window.api.getBankAccounts();
  renderBankSummaryHeader();
  renderBankAccountsTable();
}

async function removeBankAccount(id) {
  if (!confirm("هل أنت متأكد من إلغاء وحذف هذا الحساب نهائياً؟")) return;
  await window.api.deleteBankAccount(id);
  AppState.data.bankAccounts = await window.api.getBankAccounts();
  renderBankSummaryHeader();
  renderBankAccountsTable();
}

/* =============================================
   ============== 💸 BANK OPERATIONS ===========
   ============================================= */

function renderBankOpsTable() {
  const container = document.getElementById("bank-ops-table-container");
  if (!container) return;

  const ops = AppState.data.bankOps || [];

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>تاريخ القيد</th>
          <th>المصدر / الحساب المالي</th>
          <th>الطرف المرجعي</th>
          <th>طبيعة الحركة</th>
          <th>المرجع / الوسيلة</th>
          <th>المبلغ / القيمة</th>
          <th>البيان والملاحظات</th>
          <th>إجراءات التحكم</th>
        </tr>
      </thead>
      <tbody>
        ${
          ops.length
            ? ops.map(op => {
                const acc = (AppState.data.bankAccounts || []).find(a => String(a.id) === String(op.account_id));
                const badge = op.type === 'in' 
                  ? `<span class="badge badge-success">📥 إيداع / وارد</span>` 
                  : `<span class="badge badge-danger">📤 سحب / صادر</span>`;
                
                return `
                  <tr>
                    <td><code>${safeHtml(op.date || "-")}</code></td>
                    <td><strong>${safeHtml(acc ? acc.bank_name : "حساب غير معرف")}</strong></td>
                    <td>${safeHtml(op.party || "-")}</td>
                    <td>${badge}</td>
                    <td><code>${safeHtml(op.ref || "-")}</code>${op.method ? ` [${safeHtml(op.method)}]` : ""}</td>
                    <td><strong>${fmt(op.amount || 0)}</strong></td>
                    <td><span style="font-size:12px; color:#475569;">${safeHtml(op.description || op.note || "-")}</span></td>
                    <td>
                      <div style="display: flex; gap: 3px;">
                        <button class="btn btn-sm btn-info" onclick="viewBankOp('${op.id}')" title="عرض">👁</button>
                        <button class="btn btn-sm btn-warning" onclick="openBankOpForm('${op.id}')" title="تعديل">✏️</button>
                        <button class="btn btn-sm btn-secondary" onclick="duplicateBankOp('${op.id}')" title="نسخ">📋</button>
                        <button class="btn btn-sm btn-outline" onclick="printBankOp('${op.id}')" title="طباعة">🖨</button>
                        <button class="btn btn-sm btn-danger" onclick="removeBankOp('${op.id}')" title="حذف">🗑</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")
            : `<tr><td colspan="8" style="text-align:center; color:#777; padding:20px;">لا توجد معاملات أو قيود حركة مالية مدونة حالياً.</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openBankOpForm(id) {
  const accounts = AppState.data.bankAccounts || [];
  if (accounts.length === 0) {
    alert("تنبيه: يجب تسجيل وإنشاء حساب مالي أولاً!");
    return;
  }

  openModalHtml("modal-bank-op-form", `
    <div class="modal" style="min-width: 550px;">
      <div class="modal-header">
        <span class="modal-title" id="op-modal-title">تسجيل تدفق مالي نقدي</span>
        <button class="modal-close" onclick="closeModal('modal-bank-op-form')">×</button>
      </div>
      <div class="form-grid" style="grid-template-columns: 1fr; padding:15px; gap: 12px;">
        <div class="form-group">
          <label>الحساب المالي المستهدف</label>
          <select id="op-account-id">
            ${accounts.map(a => `<option value="${a.id}">${safeHtml(a.bank_name)} — (${safeHtml(a.account_num)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>نوع المعاملة التدفقية</label>
          <select id="op-type">
            <option value="in">📥 إيداع / تدفق وارد داخلي (القبض والمداخيل)</option>
            <option value="out">📤 سحب / صادر مصروفات (الدفع والمشتريات)</option>
          </select>
        </div>
        <div class="form-group">
          <label>الطرف المرجعي (العميل / المورد)</label>
          <input id="op-party" placeholder="مثال: شركة سونلغاز...">
        </div>
        <div class="form-group">
          <label>وسيلة الدفع / الحركة</label>
          <select id="op-method">
            <option value="شيك بنكي (Chèque)">شيك بنكي (Chèque)</option>
            <option value="تحويل بريدي/بنكي (Virement)">تحويل بريدي/بنكي (Virement)</option>
            <option value="دفع نقدي (Espèce)">دفع نقدي (Espèce)</option>
          </select>
        </div>
        <div class="form-group">
          <label>رقم مرجع المعاملة (N° Réf)</label>
          <input id="op-ref" placeholder="CHQ-..., VRM-...">
        </div>
        <div class="form-group">
          <label>مبلغ الحركة المالية</label>
          <input id="op-amount" type="number" min="0.01" step="0.01">
        </div>
        <div class="form-group">
          <label>بيان القيد والتفاصيل والملحوظات</label>
          <textarea id="op-description" rows="2"></textarea>
        </div>
      </div>
      <input id="op-id" type="hidden">
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-bank-op-form')">تراجع</button>
        <button class="btn btn-primary" onclick="submitBankOpForm()">تثبيت وترحيل المعاملة</button>
      </div>
    </div>
  `);

  if (id) {
    const op = AppState.data.bankOps.find(o => String(o.id) === String(id));
    if (op) {
      document.getElementById("op-id").value = op.id;
      document.getElementById("op-account-id").value = op.account_id;
      document.getElementById("op-type").value = op.type;
      document.getElementById("op-party").value = op.party || "";
      document.getElementById("op-method").value = op.method || "شيك بنكي (Chèque)";
      document.getElementById("op-ref").value = op.ref || "";
      document.getElementById("op-amount").value = op.amount || "";
      document.getElementById("op-description").value = op.description || op.note || "";
    }
  }

  openModal("modal-bank-op-form");
}

async function submitBankOpForm() {
  const id = document.getElementById("op-id").value;
  const isUpdate = !!id;

  const op = {
    id: id || Date.now().toString(),
    account_id: document.getElementById("op-account-id").value,
    type: document.getElementById("op-type").value,
    party: document.getElementById("op-party").value.trim(),
    method: document.getElementById("op-method").value,
    ref: document.getElementById("op-ref").value.trim(),
    amount: Number(document.getElementById("op-amount").value || 0),
    description: document.getElementById("op-description").value.trim(),
    note: document.getElementById("op-description").value.trim(),
    date: isUpdate
      ? (AppState.data.bankOps.find(o => String(o.id) === String(id))?.date || new Date().toISOString().split("T")[0])
      : new Date().toISOString().split("T")[0]
  };

  if (op.amount <= 0) {
    alert("يرجى تدوين مبلغ مالي صحيح!");
    return;
  }

  await window.api.saveBankOp(op);
  closeModal("modal-bank-op-form");
  AppState.data.bankOps = await window.api.getBankOps();
  renderBankSummaryHeader();
  renderBankAccountsTable();
}

async function removeBankOp(id) {
  if (!confirm("هل أنت متأكد من حذف القيد؟")) return;
  await window.api.deleteBankOp(id);
  AppState.data.bankOps = await window.api.getBankOps();
  renderBankSummaryHeader();
  renderBankOpsTable();
}

/* =============================================
   ============== 📑 CHEQUES MODULE =============
   ============================================= */

// رندرة جدول حقيبة الشيكات متضمناً الألوان المميّزة لكل حالة
function renderChequesTable() {
  const container = document.getElementById("cheques-table");
  if (!container) return;

  const cheques = AppState.data.cheques || [];

  const statusLabels = {
    pending: '<span class="badge" style="background:#eab308; color:#fff;">⏳ في الانتظار</span>',
    deposited: '<span class="badge" style="background:#3b82f6; color:#fff;">🏦 مودع بالبنك</span>',
    cleared: '<span class="badge" style="background:#16a34a; color:#fff;">✅ مصروف ومسوى</span>',
    rejected: '<span class="badge" style="background:#dc2626; color:#fff;">❌ مرفوض / بدون رصيد</span>',
    cancelled: '<span class="badge" style="background:#64748b; color:#fff;">🚫 ملغى</span>'
  };

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>رقم الشيك</th>
          <th>طبيعة الشيك</th>
          <th>البنك / الحساب</th>
          <th>المستفيد / الطرف الثاني</th>
          <th>المبلغ (دج)</th>
          <th>تاريخ التحرير</th>
          <th>تاريخ الاستحقاق</th>
          <th>الحالة الحالية</th>
          <th>إجراءات التحكم والترحيل</th>
        </tr>
      </thead>
      <tbody>
        ${
          cheques.length
            ? cheques.map(cheque => {
                const acc = (AppState.data.bankAccounts || []).find(a => String(a.id) === String(cheque.account_id));
                const typeBadge = cheque.type === 'in' 
                  ? '<span style="color:#16a34a; font-weight:bold;">📥 وارد (قبض)</span>' 
                  : '<span style="color:#dc2626; font-weight:bold;">📤 صادر (دفع)</span>';

                return `
                  <tr>
                    <td><code>${safeHtml(cheque.number || "-")}</code></td>
                    <td>${typeBadge}</td>
                    <td><strong>${safeHtml(acc ? acc.bank_name : cheque.bank || "-")}</strong></td>
                    <td>${safeHtml(cheque.beneficiary || "-")}</td>
                    <td><strong>${fmt(cheque.amount || 0)}</strong></td>
                    <td><code>${safeHtml(cheque.issue_date || "-")}</code></td>
                    <td><code>${safeHtml(cheque.due_date || "-")}</code></td>
                    <td>${statusLabels[cheque.status] || cheque.status}</td>
                    <td>
                      <div style="display: flex; gap: 3px;">
                        <button class="btn btn-sm btn-info" onclick="viewCheque('${cheque.id}')" title="عرض">👁</button>
                        <button class="btn btn-sm btn-warning" onclick="openChequeForm('${cheque.id}')" title="تعديل">✏️</button>
                        <button class="btn btn-sm btn-secondary" onclick="duplicateCheque('${cheque.id}')" title="نسخ">📋</button>
                        <button class="btn btn-sm btn-outline" onclick="printCheque('${cheque.id}')" title="طباعة">🖨</button>
                        <button class="btn btn-sm btn-danger" onclick="removeCheque('${cheque.id}')" title="حذف">🗑</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")
            : `<tr><td colspan="9" style="text-align:center; color:#64748b; padding:30px;">حقيبة الشيكات فارغة تماماً حالياً.</td></tr>`
        }
      </tbody>
    </table>
  `;
}

// فتح نافذة منبثقة لإضافة أو تعديل الشيك
function openChequeForm(id) {
  const accounts = AppState.data.bankAccounts || [];

  openModalHtml("modal-cheque-form", `
    <div class="modal" style="min-width: 550px;">
      <div class="modal-header">
        <span class="modal-title" id="cheque-modal-title">➕ تسجيل شيك جديد في الحقيبة</span>
        <button class="modal-close" onclick="closeModal('modal-cheque-form')">×</button>
      </div>
      <div class="form-grid" style="grid-template-columns: 1fr 1fr; padding:15px; gap: 12px;">
        <div class="form-group">
          <label>اتجاه الحركة (النوع)</label>
          <select id="chq-type" style="grid-column: span 2;">
            <option value="out">📤 شيك صادر (دفع للموردين والمقاولين)</option>
            <option value="in">📥 شيك وارد (مقبوض من زبون أو هيئة عمومية)</option>
          </select>
        </div>
        <div class="form-group">
          <label>رقم الشيك</label>
          <input id="chq-number" placeholder="00000000">
        </div>
        <div class="form-group">
          <label>الحساب البنكي المربوط</label>
          <select id="chq-account-id">
            <option value="">-- اختر الحساب البنكي --</option>
            ${accounts.map(a => `<option value="${a.id}">${safeHtml(a.bank_name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="grid-column: span 2;">
          <label>المستفيد / الساحب الثاني</label>
          <input id="chq-beneficiary" placeholder="اسم الشركة أو الشخص المستلم">
        </div>
        <div class="form-group" style="grid-column: span 2;">
          <label>مبلغ الشيك (دج)</label>
          <input id="chq-amount" type="number" min="0.01" step="0.01" placeholder="0.00">
        </div>
        <div class="form-group">
          <label>تاريخ التحرير (الإصدار)</label>
          <input id="chq-issue-date" type="date">
        </div>
        <div class="form-group">
          <label>تاريخ الاستحقاق (الصرف)</label>
          <input id="chq-due-date" type="date">
        </div>
        <div class="form-group" style="grid-column: span 2;">
          <label>حالة الشيك الحالية</label>
          <select id="chq-status">
            <option value="pending">⏳ في الانتظار (En attente)</option>
            <option value="deposited">🏦 مودع في الحساب (Déposé)</option>
            <option value="cleared">✅ مصروف ومسوى (Encaissé/Débité)</option>
            <option value="rejected">❌ مرفوض / بدون رصيد (Rejeté)</option>
            <option value="cancelled">🚫 ملغى (Annulé)</option>
          </select>
        </div>
      </div>
      <input id="chq-id" type="hidden">
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-cheque-form')">تراجع</button>
        <button class="btn btn-primary" onclick="submitChequeForm()">حفظ وتثبيت الشيك</button>
      </div>
    </div>
  `);

  // وضع تواريخ افتراضية
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("chq-issue-date").value = today;
  document.getElementById("chq-due-date").value = today;

  if (id) {
    const c = AppState.data.cheques.find(chq => String(chq.id) === String(id));
    if (c) {
      document.getElementById("chq-id").value = c.id;
      document.getElementById("chq-type").value = c.type || "out";
      document.getElementById("chq-number").value = c.number || "";
      document.getElementById("chq-account-id").value = c.account_id || "";
      document.getElementById("chq-beneficiary").value = c.beneficiary || "";
      document.getElementById("chq-amount").value = c.amount || "";
      document.getElementById("chq-issue-date").value = c.issue_date || today;
      document.getElementById("chq-due-date").value = c.due_date || today;
      document.getElementById("chq-status").value = c.status || "pending";
      document.getElementById("cheque-modal-title").textContent = "✏️ تعديل بيانات الشيك الورقي";
    }
  }

  openModal("modal-cheque-form");
}

async function submitChequeForm() {
  const id = document.getElementById("chq-id").value;
  const isUpdate = !!id;

  // الاحتفاظ بالحالة القديمة لمقارنتها عند تحويل الشيك إلى "cleared"
  let oldStatus = "pending";
  if (isUpdate) {
    const existing = AppState.data.cheques.find(chq => String(chq.id) === String(id));
    if (existing) oldStatus = existing.status;
  }

  const accountId = document.getElementById("chq-account-id").value;
  const selectedAcc = AppState.data.bankAccounts.find(a => String(a.id) === String(accountId));

  const cheque = {
    id: id || Date.now().toString(),
    type: document.getElementById("chq-type").value,
    number: document.getElementById("chq-number").value.trim(),
    account_id: accountId,
    bank: selectedAcc ? selectedAcc.bank_name : "", 
    beneficiary: document.getElementById("chq-beneficiary").value.trim(),
    amount: Number(document.getElementById("chq-amount").value || 0),
    issue_date: document.getElementById("chq-issue-date").value,
    due_date: document.getElementById("chq-due-date").value,
    status: document.getElementById("chq-status").value
  };

  if (!cheque.number || cheque.amount <= 0 || !cheque.account_id) {
    alert("يرجى ملء البيانات الأساسية: رقم الشيك، الحساب البنكي، والمبلغ الصحيح!");
    return;
  }

  // الميزة المهمة: التحقق التلقائي إذا تحولت الحالة إلى مصروف (cleared) ولم تكن كذلك من قبل
  if (cheque.status === "cleared" && oldStatus !== "cleared") {
    const confirmAutoOp = confirm(`تنفيذ تلقائي: سيقوم النظام الآن بتوليد قيد حركة مالية مباشرة في الخزينة بقيمة ${fmt(cheque.amount)} دج نظراً لتحول حالة الشيك إلى "مصروف ومسوى". هل ترغب بالمتابعة؟`);
    
    if (confirmAutoOp) {
      const autoOp = {
        id: Date.now().toString(),
        account_id: cheque.account_id,
        type: cheque.type, // out لشيك صادر، in لشيك وارد
        party: cheque.beneficiary,
        method: "شيك بنكي (Chèque)",
        ref: "CHQ-" + cheque.number,
        amount: cheque.amount,
        description: `قيد تلقائي: صرف وتثبيت الشيك رقم [${cheque.number}] لـ [${cheque.beneficiary}]`,
        note: `صرف شيك رقم ${cheque.number}`,
        date: new Date().toISOString().split("T")[0]
      };
      await window.api.saveBankOp(autoOp);
    }
  }

  // حفظ الشيك في قاعدة البيانات المخصصة له
  if (window.api.saveCheque) {
    await window.api.saveCheque(cheque);
  } else {
    // تلافي مؤقت في حال كانت الـ API مدمجة ضمن دالة موحدة
    AppState.data.cheques = AppState.data.cheques.filter(chq => String(chq.id) !== String(cheque.id));
    AppState.data.cheques.push(cheque);
  }

  closeModal("modal-cheque-form");
  
  // إعادة تحميل مصفوفة البيانات بالكامل ورندرة الواجهة
  if (window.api.getCheques) AppState.data.cheques = await window.api.getCheques();
  AppState.data.bankOps = await window.api.getBankOps();

  renderBankSummaryHeader();
  renderChequesTable();
}

async function removeCheque(id) {
  if (!confirm("هل أنت متأكد من حذف هذا الشيك من سجلات الحقيبة نهائياً؟")) return;
  
  if (window.api.deleteCheque) {
    await window.api.deleteCheque(id);
  } else {
    AppState.data.cheques = AppState.data.cheques.filter(chq => String(chq.id) !== String(id));
  }

  if (window.api.getCheques) AppState.data.cheques = await window.api.getCheques();
  renderBankSummaryHeader();
  renderChequesTable();
}

// دالة معاينة الشيك المفتوح بالتفصيل
function viewCheque(id) {
  const cheque = AppState.data.cheques.find(c => String(c.id) === String(id));
  if (!cheque) return;

  const acc = AppState.data.bankAccounts.find(a => String(a.id) === String(cheque.account_id));
  
  const statusColors = { pending: "#eab308", deposited: "#3b82f6", cleared: "#16a34a", rejected: "#dc2626", cancelled: "#64748b" };

  openModalHtml("modal-view-cheque", `
    <div class="modal" style="min-width:700px">
      <div class="modal-header" style="background: #1e3c72; color:white;">
        <span class="modal-title" style="color:white;">👁 تفاصيل ورقة الشيك التجاري</span>
        <button class="modal-close" onclick="closeModal('modal-view-cheque')" style="color:white;">×</button>
      </div>

      <div style="padding:20px; font-size:14px; line-height:2;">
        <div class="stat-card" style="margin-bottom:15px; border-right:4px solid ${statusColors[cheque.status] || '#cbd5e1'}">
          <div class="stat-value" style="color: #1e3c72;">${fmt(cheque.amount || 0)} دج</div>
          <div class="stat-label">القيمة الصافية المدرجة بالشيك</div>
        </div>

        <p><strong>🔢 رقم الشيك الورقي:</strong> <code>${safeHtml(cheque.number || "-")}</code></p>
        <p><strong>📊 طبيعة التدفق:</strong> ${cheque.type === "in" ? "<span class='badge badge-success'>📥 وارد (قبض ومداخيل)</span>" : "<span class='badge badge-danger'>📤 صادر (دفع ومصاريف)</span>"}</p>
        <p><strong>🏦 البنك / الحساب المربوط:</strong> <strong>${safeHtml(acc ? acc.bank_name : cheque.bank || "-")}</strong></p>
        <p><strong>👤 الطرف المستفيد/الساحب:</strong> ${safeHtml(cheque.beneficiary || "-")}</p>
        <p><strong>📅 تاريخ تحرير الورقة:</strong> <code>${safeHtml(cheque.issue_date || "-")}</code></p>
        <p><strong>📅 تاريخ الاستحقاق المقدر:</strong> <code>${safeHtml(cheque.due_date || "-")}</code></p>
        <p><strong>⚙️ حالة الأمان الحالية:</strong> <span class="badge" style="background:${statusColors[cheque.status]}; color:#fff;">${cheque.status}</span></p>
      </div>

      <div class="modal-footer" style="background: #f8fafc;">
        <button class="btn btn-outline" onclick="closeModal('modal-view-cheque')">إغلاق المعاينة</button>
        <button class="btn btn-warning" onclick="closeModal('modal-view-cheque'); openChequeForm('${cheque.id}')">✏️ تعديل الشيك</button>
        <button class="btn btn-primary" onclick="printCheque('${cheque.id}')">🖨 طباعة السند</button>
      </div>
    </div>
  `);

  openModal("modal-view-cheque");
}

// استنساخ الشيك لتسجيل عمليات تالية متطابقة القيمة والمستفيد
async function duplicateCheque(id) {
  const cheque = AppState.data.cheques.find(c => String(c.id) === String(id));
  if (!cheque) return;

  const copy = {
    ...cheque,
    id: Date.now().toString(),
    number: (cheque.number || "") + "-COPY",
    status: "pending", // الشيك المنسوخ يعود تلقائياً لحالة الانتظار
    issue_date: new Date().toISOString().split("T")[0]
  };

  if (window.api.saveCheque) {
    await window.api.saveCheque(copy);
  } else {
    AppState.data.cheques.push(copy);
  }

  if (window.api.getCheques) AppState.data.cheques = await window.api.getCheques();
  renderBankSummaryHeader();
  renderChequesTable();

  alert("تم استنساخ الشيك بنجاح وإدراجه في وضع 'قيد الانتظار'");
}

// طباعة سند استلام أو تسليم شيك للملفات الورقية
function printCheque(id) {
  const cheque = AppState.data.cheques.find(c => String(c.id) === String(id));
  if (!cheque) return;

  const acc = AppState.data.bankAccounts.find(a => String(a.id) === String(cheque.account_id));
  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>وصل تسليم/استلام شيك - ${safeHtml(cheque.number)}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; direction: rtl; color: #333; }
        .border-box { border: 2px dashed #1e3c72; padding: 25px; border-radius: 8px; max-width: 650px; margin: auto; }
        h1 { text-align: center; color: #1e3c72; font-size: 22px; margin-top: 0; }
        .meta-table { width: 100%; margin-top: 15px; border-collapse: collapse; }
        .meta-table td { padding: 8px; border-bottom: 1px dashed #cbd5e1; }
        .amount { font-size: 20px; font-weight: bold; text-align: center; margin: 20px 0; background: #f8fafc; padding: 10px; border: 1px solid #cbd5e1; color: #1e3c72; }
        .sigs { display: flex; justify-content: space-between; margin-top: 40px; font-size: 13px; }
      </style>
    </head>
    <body>
      <div class="border-box">
        <h1>${cheque.type === "in" ? "📥 وصل إشعار باستلام شيك زبون" : "📤 وصل تسليم شيك للمورد / المقاول"}</h1>
        
        <table class="meta-table">
          <tr><td><strong>رقم الشيك المرجعي:</strong></td><td><code>${safeHtml(cheque.number)}</code></td></tr>
          <tr><td><strong>المؤسسة البنكية المصدرة:</strong></td><td>${safeHtml(acc ? acc.bank_name : cheque.bank || "-")}</td></tr>
          <tr><td><strong>الطرف الثاني (المستفيد/المسلم):</strong></td><td>${safeHtml(cheque.beneficiary || "-")}</td></tr>
          <tr><td><strong>تاريخ الاستحقاق المقيد:</strong></td><td><code>${safeHtml(cheque.due_date)}</code></td></tr>
        </table>

        <div class="amount">المبلغ المالي: ${fmt(cheque.amount || 0)} دج</div>

        <div class="sigs">
          <div>توقيع المسؤول المالي والمحاسب</div>
          <div>ختم وتوقيع المستلم المباشر</div>
        </div>
      </div>
      <script>window.onload = function() { window.print(); };<\/script>
    </body>
    </html>
  `);

  win.document.close();
}

/* =============================================
   ============== 📊 BANK STATEMENT ============
   ============================================= */

function renderBankStatement() {
  const container = document.getElementById("bank-statement-container");
  if (!container) return;

  const filterAcc = document.getElementById("statement-account-filter")?.value || "all";
  let ops = AppState.data.bankOps || [];

  if (filterAcc !== "all") {
    ops = ops.filter(op => String(op.account_id) === String(filterAcc));
  }

  ops.sort((a, b) => new Date(a.date) - new Date(b.date));

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>التاريخ واليوم</th>
          <th>نوع وطبيعة الحركة</th>
          <th>المبلغ الوارد (+)</th>
          <th>المبلغ الصادر (-)</th>
          <th>البيان والملحوظات</th>
        </tr>
      </thead>
      <tbody>
        ${
          ops.length
            ? ops.map(op => `
                <tr>
                  <td><code>${safeHtml(op.date || "")}</code></td>
                  <td>${op.type === 'in' ? '<span style="color:#16a34a; font-weight:bold;">📥 دائن / إدخال</span>' : '<span style="color:#dc2626; font-weight:bold;">📤 مدين / سحب</span>'}</td>
                  <td style="color:#16a34a; font-weight:bold;">${op.type === 'in' ? fmt(op.amount) : "-"}</td>
                  <td style="color:#dc2626; font-weight:bold;">${op.type === 'out' ? fmt(op.amount) : "-"}</td>
                  <td><span style="font-size:12px;">${safeHtml(op.description || op.note || "")}</span></td>
                </tr>
              `).join("")
            : `<tr><td colspan="5" style="text-align:center; color:#888;">لم تسجل أي حركة تصفية مطابقة للخيارات الحالية.</td></tr>`
        }
      </tbody>
    </table>
  `;
}

// دالة عرض تفاصيل حركة بنكية بالكامل داخل Modal مخصص ومتناسق
function viewBankOp(id) {
  const op = AppState.data.bankOps.find(o => String(o.id) === String(id));
  if (!op) return;

  const acc = AppState.data.bankAccounts.find(a => String(a.id) === String(op.account_id));

  openModalHtml("modal-view-bank-op", `
    <div class="modal" style="min-width:700px">
      <div class="modal-header" style="background: #1e3c72; color: white;">
        <span class="modal-title" style="color: white;">🔍 تفاصيل حركة بنكية تفصيلية</span>
        <button class="modal-close" onclick="closeModal('modal-view-bank-op')" style="color: white;">×</button>
      </div>

      <div style="padding:15px; font-size: 14px; line-height: 1.8;">
        <div class="stats-row" style="margin-bottom: 15px;">
          <div class="stat-card" style="background: ${op.type === 'in' ? '#f0fdf4' : '#fef2f2'}; border-right: 4px solid ${op.type === 'in' ? '#16a34a' : '#dc2626'}; text-align: center; padding: 10px;">
            <div class="stat-value" style="color: ${op.type === 'in' ? '#16a34a' : '#dc2626'}; font-size: 20px;">${fmt(op.amount || 0)}</div>
            <div class="stat-label">مبلغ المعاملة المقيدة</div>
          </div>
        </div>

        <p><strong>🏦 الحساب المستهدف:</strong> ${safeHtml(acc ? acc.bank_name : "-")}</p>
        <p><strong>📊 طبيعة التدفق:</strong> ${op.type === "in" ? "<span class='badge badge-success'>دخول / إيداع أو قبض</span>" : "<span class='badge badge-danger'>خروج / سحب أو مصاريف</span>"}</p>
        <p><strong>👤 الطرف الثاني:</strong> ${safeHtml(op.party || "-")}</p>
        <p><strong>📝 البيان والشرح:</strong> ${safeHtml(op.description || op.note || "-")}</p>
        <p><strong>💳 الوسيلة المستعملة:</strong> <span class="badge badge-info">${safeHtml(op.method || "-")}</span></p>
        <p><strong>🔗 المرجع القياسي (Réf):</strong> <code>${safeHtml(op.ref || "-")}</code></p>
        <p><strong>📅 تاريخ ترحيل القيد:</strong> <code>${safeHtml(op.date || "-")}</code></p>
      </div>

      <div class="modal-footer" style="background: #f8fafc;">
        <button class="btn btn-outline" onclick="closeModal('modal-view-bank-op')">إغلاق التقرير</button>
        <button class="btn btn-warning" onclick="closeModal('modal-view-bank-op'); openBankOpForm('${op.id}')">✏️ تعديل القيد</button>
        <button class="btn btn-primary" onclick="printBankOp('${op.id}')">🖨 طباعة السند</button>
      </div>
    </div>
  `);

  openModal("modal-view-bank-op");
}

// دالة استنساخ عملية بنكية أو حركة خزينة
async function duplicateBankOp(id) {
  const op = AppState.data.bankOps.find(o => String(o.id) === String(id));
  if (!op) return;

  const copy = {
    ...op,
    id: Date.now().toString(),
    ref: (op.ref || "BANK") + "-COPY",
    date: new Date().toISOString().split("T")[0]
  };

  await window.api.saveBankOp(copy);
  AppState.data.bankOps = await window.api.getBankOps();
  renderBankSummaryHeader();
  renderBankOpsTable();
  alert("تم نسخ وتثبيت العملية البنكية بنجاح في الدفاتر التاريخية");
}

// دالة طباعة تقرير أو سند حركة مالية
function printBankOp(id) {
  const op = AppState.data.bankOps.find(o => String(o.id) === String(id));
  if (!op) return;

  const acc = AppState.data.bankAccounts.find(a => String(a.id) === String(op.account_id));
  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>سند حركة بنكية - ${safeHtml(op.ref || "BANK")}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; direction: rtl; color: #333; line-height: 1.6; }
        .receipt-header { border-bottom: 2px solid #1e3c72; padding-bottom: 15px; margin-bottom: 25px; text-align: center; }
        .receipt-title { color: #1e3c72; margin: 0; font-size: 24px; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
        td { border: 1px solid #cbd5e1; padding: 12px; }
        td.label { background: #f8fafc; font-weight: bold; color: #1e3c72; width: 25%; }
        .amount-box { font-size: 24px; font-weight: bold; text-align: center; margin: 30px 0; padding: 15px; background: #f1f5f9; border: 1px solid #cbd5e1; color: #1e3c72; }
      </style>
    </head>
    <body>
      <div class="receipt-header">
        <div class="receipt-title">${op.type === "in" ? "📥 سند دخول وإيداع مالي" : "📤 سند خروج ودفع مالي"}</div>
      </div>
      <table>
        <tr><td class="label">الحساب المالي</td><td><strong>${safeHtml(acc ? acc.bank_name : "-")}</strong></td></tr>
        <tr><td class="label">الطرف المرجعي</td><td>${safeHtml(op.party || "-")}</td></tr>
        <tr><td class="label">البيان والشرح</td><td>${safeHtml(op.description || op.note || "-")}</td></tr>
        <tr><td class="label">رقم المرجع (Réf)</td><td><code>${safeHtml(op.ref || "-")}</code></td></tr>
        <tr><td class="label">تاريخ العملية</td><td><code>${safeHtml(op.date || "-")}</code></td></tr>
      </table>
      <div class="amount-box">المبلغ الإجمالي المرقوم: ${fmt(op.amount || 0)}</div>
      <script>window.onload = function() { window.print(); };</script>
    </body>
    </html>
  `);
  win.document.close();
}