async function renderCompanies() {
  const app = document.getElementById("app");

  AppState.data.companies = await window.api.getCompanies();
  AppState.data.bankAccounts = await window.api.getBankAccounts();

  app.innerHTML = `
    <div class="page-header">
      <h1>🏢 السجلات التجارية</h1>
      <p>إدارة السجلات التجارية والحسابات البنكية المرتبطة بها</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة السجلات</div>
        <button class="btn btn-primary" onclick="openCompanyForm()">+ سجل جديد</button>
      </div>

      <div id="companies-table"></div>
    </div>
  `;

  renderCompaniesTable();
}

function renderCompaniesTable() {
  const el = document.getElementById("companies-table");
  const companies = AppState.data.companies || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th>
          <th>RC</th>
          <th>NIF</th>
          <th>RIB</th>
          <th>الحساب البنكي</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          companies.length
            ? companies.map(c => `
              <tr>
                <td>${safeHtml(c.name || "")}</td>
                <td>${safeHtml(c.rc || "")}</td>
                <td>${safeHtml(c.nif || "")}</td>
                <td>${safeHtml(c.rib || "")}</td>
                <td>${safeHtml(c.bank_name || "")}</td>
                <td>
                  <button class="btn btn-sm btn-outline" onclick="openCompanyForm('${c.id}')">تعديل</button>
                  <button class="btn btn-sm btn-danger" onclick="removeCompany('${c.id}')">حذف</button>
                </td>
              </tr>
            `).join("")
            : `<tr><td colspan="6" style="text-align:center;color:#777;">لا توجد سجلات</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openCompanyForm(id) {
  const company = (AppState.data.companies || []).find(c => String(c.id) === String(id));

  openModalHtml("modal-company", `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${id ? "تعديل سجل تجاري" : "سجل تجاري جديد"}</span>
        <button class="modal-close" onclick="closeModal('modal-company')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>اسم السجل / الشركة</label>
          <input id="company-name">
        </div>

        <div class="form-group">
          <label>النشاط</label>
          <input id="company-activity">
        </div>

        <div class="form-group">
          <label>RC</label>
          <input id="company-rc">
        </div>

        <div class="form-group">
          <label>NIF</label>
          <input id="company-nif">
        </div>

        <div class="form-group">
          <label>NIS</label>
          <input id="company-nis">
        </div>

        <div class="form-group">
          <label>AI / ART</label>
          <input id="company-ai">
        </div>

        <div class="form-group">
          <label>RIB</label>
          <input id="company-rib">
        </div>

        <div class="form-group">
          <label>الحساب البنكي المرتبط</label>
          <select id="company-bank">
            <option value="">---</option>
            ${
              (AppState.data.bankAccounts || []).map(b => `
                <option value="${b.id}">
                  ${safeHtml(b.bank_name || b.name || "")}
                </option>
              `).join("")
            }
          </select>
        </div>

        <div class="form-group">
          <label>الهاتف</label>
          <input id="company-phone">
        </div>

        <div class="form-group">
          <label>البريد</label>
          <input id="company-email">
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>العنوان</label>
          <input id="company-address">
        </div>
      </div>

      <input id="company-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-company')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitCompanyForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("company-id").value = company ? company.id : "";
  document.getElementById("company-name").value = company ? company.name || "" : "";
  document.getElementById("company-activity").value = company ? company.activity || "" : "";
  document.getElementById("company-rc").value = company ? company.rc || "" : "";
  document.getElementById("company-nif").value = company ? company.nif || "" : "";
  document.getElementById("company-nis").value = company ? company.nis || "" : "";
  document.getElementById("company-ai").value = company ? company.ai || "" : "";
  document.getElementById("company-rib").value = company ? company.rib || "" : "";
  document.getElementById("company-bank").value = company ? company.bank_id || "" : "";
  document.getElementById("company-phone").value = company ? company.phone || "" : "";
  document.getElementById("company-email").value = company ? company.email || "" : "";
  document.getElementById("company-address").value = company ? company.address || "" : "";

  openModal("modal-company");
}

async function submitCompanyForm() {
  const bankId = document.getElementById("company-bank").value;
  const bank = (AppState.data.bankAccounts || []).find(b => String(b.id) === String(bankId));

  const company = {
    id: document.getElementById("company-id").value || Date.now().toString(),
    name: document.getElementById("company-name").value.trim(),
    activity: document.getElementById("company-activity").value.trim(),
    rc: document.getElementById("company-rc").value.trim(),
    nif: document.getElementById("company-nif").value.trim(),
    nis: document.getElementById("company-nis").value.trim(),
    ai: document.getElementById("company-ai").value.trim(),
    rib: document.getElementById("company-rib").value.trim(),
    bank_id: bankId,
    bank_name: bank ? bank.bank_name || bank.name || "" : "",
    phone: document.getElementById("company-phone").value.trim(),
    email: document.getElementById("company-email").value.trim(),
    address: document.getElementById("company-address").value.trim()
  };

  if (!company.name) {
    alert("اكتب اسم السجل");
    return;
  }

  await window.api.saveCompany(company);

  if (typeof addAuditLog === "function") {
    await addAuditLog("SAVE", "COMPANY", "Registre: " + company.name);
  }

  closeModal("modal-company");

  AppState.data.companies = await window.api.getCompanies();

  renderCompaniesTable();
}

async function removeCompany(id) {
  if (!confirm("حذف هذا السجل التجاري؟")) return;

  await window.api.deleteCompany(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog("DELETE", "COMPANY", "Registre ID: " + id);
  }

  AppState.data.companies = await window.api.getCompanies();

  renderCompaniesTable();
}