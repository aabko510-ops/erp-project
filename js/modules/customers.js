async function renderCustomers() {
  const app = document.getElementById("app");

  if (!app) {
    console.error("العنصر #app غير موجود");
    return;
  }

  AppState.data.customers = await getCustomers();
  AppState.data.invoices = await window.api.getInvoices();

  app.innerHTML = `
    <div class="page-header">
      <h1>👤 العملاء</h1>
      <p>إدارة عملاء شركة OH TECH</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة العملاء</div>

        <button class="btn btn-primary" onclick="openCustomerForm()">
          + إضافة عميل
        </button>
      </div>

      <div class="search-bar">
        <input
          id="customer-search"
          type="text"
          placeholder="بحث باسم العميل أو الهاتف..."
          oninput="renderCustomersTable()"
        >
      </div>

      <div id="customers-table"></div>
    </div>
  `;

  renderCustomersTable();
}

function renderCustomersTable() {
  const el = document.getElementById("customers-table");

  if (!el) return;

  const search = document.getElementById("customer-search")
    ? document.getElementById("customer-search").value.toLowerCase()
    : "";

  const customers = (AppState.data.customers || []).filter(customer => {
    const name = String(customer.name || "").toLowerCase();
    const phone = String(customer.phone || "").toLowerCase();
    const email = String(customer.email || "").toLowerCase();

    return (
      name.includes(search) ||
      phone.includes(search) ||
      email.includes(search)
    );
  });

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>اسم العميل</th>
          <th>الهاتف</th>
          <th>البريد</th>
          <th>العنوان</th>
          <th>إجراءات</th>
        </tr>
      </thead>

      <tbody>
        ${
          customers.length
            ? customers.map(customer => `
              <tr>
                <td>${safeHtml(customer.name || "")}</td>
                <td>${safeHtml(customer.phone || "")}</td>
                <td>${safeHtml(customer.email || "")}</td>
                <td>${safeHtml(customer.address || "")}</td>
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
            : `
              <tr>
                <td colspan="5" style="text-align:center;color:#777;">
                  لا يوجد عملاء
                </td>
              </tr>
            `
        }
      </tbody>
    </table>
  `;
}

function openCustomerForm(id) {
  openModalHtml("modal-customer", `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title" id="customer-modal-title">عميل جديد</span>
        <button class="modal-close" onclick="closeModal('modal-customer')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>اسم العميل</label>
          <input id="customer-name">
        </div>

        <div class="form-group">
          <label>الهاتف</label>
          <input id="customer-phone">
        </div>

        <div class="form-group">
          <label>البريد الإلكتروني</label>
          <input id="customer-email">
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>العنوان</label>
          <input id="customer-address">
        </div>
      </div>

      <input id="customer-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-customer')">
          إلغاء
        </button>

        <button class="btn btn-primary" onclick="submitCustomerForm()">
          حفظ
        </button>
      </div>
    </div>
  `);

  document.getElementById("customer-id").value = "";
  document.getElementById("customer-name").value = "";
  document.getElementById("customer-phone").value = "";
  document.getElementById("customer-email").value = "";
  document.getElementById("customer-address").value = "";

  if (id) {
    const customer = AppState.data.customers.find(item => {
      return String(item.id) === String(id);
    });

    if (!customer) return;

    document.getElementById("customer-id").value = customer.id;
    document.getElementById("customer-name").value = customer.name || "";
    document.getElementById("customer-phone").value = customer.phone || "";
    document.getElementById("customer-email").value = customer.email || "";
    document.getElementById("customer-address").value = customer.address || "";

    document.getElementById("customer-modal-title").textContent = "تعديل عميل";
  }

  openModal("modal-customer");
}

async function submitCustomerForm() {
  const id = document.getElementById("customer-id").value;

  const customer = {
    id: id || Date.now().toString(),
    name: document.getElementById("customer-name").value.trim(),
    phone: document.getElementById("customer-phone").value.trim(),
    email: document.getElementById("customer-email").value.trim(),
    address: document.getElementById("customer-address").value.trim()
  };

  if (!customer.name) {
    alert("اكتب اسم العميل");
    return;
  }

  await saveCustomer(customer);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      id ? "UPDATE" : "CREATE",
      "CUSTOMER",
      "Client: " + (customer.name || customer.id)
    );
  }

  closeModal("modal-customer");

  AppState.data.customers = await getCustomers();

  renderCustomersTable();
}

async function removeCustomer(id) {
  if (!confirm("حذف هذا العميل؟")) return;

  await deleteCustomer(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DELETE",
      "CUSTOMER",
      "Client ID: " + id
    );
  }

  AppState.data.customers = await getCustomers();

  renderCustomersTable();
}

function viewCustomer(id) {
  const customer = AppState.data.customers.find(
    c => String(c.id) === String(id)
  );

  if (!customer) {
    alert("العميل غير موجود");
    return;
  }

  const invoices = (AppState.data.invoices || []).filter(inv =>
    String(inv.customer_id) === String(customer.id)
  );

  const total = invoices.reduce(
    (sum, inv) => sum + Number(inv.total_ttc || 0),
    0
  );

  const paid = invoices.reduce(
    (sum, inv) => sum + Number(inv.paid || 0),
    0
  );

  const debt = total - paid;

  openModalHtml("modal-view-customer", `
    <div class="modal" style="min-width:750px">
      <div class="modal-header">
        <span class="modal-title">بطاقة العميل: ${safeHtml(customer.name || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-view-customer')">×</button>
      </div>

      <div style="padding:15px">
        <div class="stats-row">
          <div class="stat-card">
            <div class="stat-value">${fmt(total)}</div>
            <div class="stat-label">إجمالي الفواتير</div>
          </div>

          <div class="stat-card">
            <div class="stat-value">${fmt(paid)}</div>
            <div class="stat-label">المدفوع</div>
          </div>

          <div class="stat-card danger">
            <div class="stat-value">${fmt(debt)}</div>
            <div class="stat-label">الدين</div>
          </div>
        </div>

        <hr>

        <p><strong>الهاتف:</strong> ${safeHtml(customer.phone || "-")}</p>
        <p><strong>البريد:</strong> ${safeHtml(customer.email || "-")}</p>
        <p><strong>العنوان:</strong> ${safeHtml(customer.address || "-")}</p>

        <hr>

        <h3>آخر فواتير العميل</h3>

        <table>
          <thead>
            <tr>
              <th>رقم</th>
              <th>التاريخ</th>
              <th>TTC</th>
              <th>مدفوع</th>
              <th>باقي</th>
            </tr>
          </thead>

          <tbody>
            ${
              invoices.length
                ? invoices.slice(0, 10).map(inv => `
                  <tr>
                    <td>${safeHtml(inv.invoice_num || "")}</td>
                    <td>${safeHtml(inv.invoice_date || "")}</td>
                    <td>${fmt(inv.total_ttc || 0)}</td>
                    <td>${fmt(inv.paid || 0)}</td>
                    <td>${fmt(Number(inv.total_ttc || 0) - Number(inv.paid || 0))}</td>
                  </tr>
                `).join("")
                : `<tr><td colspan="5" style="text-align:center;color:#777;">لا توجد فواتير</td></tr>`
            }
          </tbody>
        </table>
      </div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-view-customer')">
          إغلاق
        </button>

        <button class="btn btn-warning" onclick="openCustomerForm('${customer.id}')">
          ✏️ تعديل
        </button>

        <button class="btn btn-primary" onclick="viewCustomerInvoices('${customer.id}')">
          🧾 كل الفواتير
        </button>
      </div>
    </div>
  `);

  openModal("modal-view-customer");
}

async function duplicateCustomer(id) {
  const customer = AppState.data.customers.find(
    c => String(c.id) === String(id)
  );

  if (!customer) return;

  const copy = {
    ...customer,
    id: Date.now().toString(),
    name: (customer.name || "") + " - نسخة"
  };

  await saveCustomer(copy);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DUPLICATE",
      "CUSTOMER",
      "Client: " + copy.name
    );
  }

  AppState.data.customers = await getCustomers();

  renderCustomersTable();

  alert("تم نسخ العميل");
}

function viewCustomerInvoices(id) {
  const customer = AppState.data.customers.find(
    c => String(c.id) === String(id)
  );

  if (!customer) {
    alert("العميل غير موجود");
    return;
  }

  const invoices = (AppState.data.invoices || []).filter(inv =>
    String(inv.customer_id) === String(customer.id)
  );

  openModalHtml("modal-customer-invoices", `
    <div class="modal" style="min-width:850px">
      <div class="modal-header">
        <span class="modal-title">فواتير العميل: ${safeHtml(customer.name || "")}</span>
        <button class="modal-close" onclick="closeModal('modal-customer-invoices')">×</button>
      </div>

      <div style="padding:15px">
        <table>
          <thead>
            <tr>
              <th>رقم</th>
              <th>التاريخ</th>
              <th>TTC</th>
              <th>مدفوع</th>
              <th>باقي</th>
              <th>طباعة</th>
            </tr>
          </thead>

          <tbody>
            ${
              invoices.length
                ? invoices.map(inv => `
                  <tr>
                    <td>${safeHtml(inv.invoice_num || "")}</td>
                    <td>${safeHtml(inv.invoice_date || "")}</td>
                    <td>${fmt(inv.total_ttc || 0)}</td>
                    <td>${fmt(inv.paid || 0)}</td>
                    <td>${fmt(Number(inv.total_ttc || 0) - Number(inv.paid || 0))}</td>
                    <td>
                      <button class="btn btn-sm btn-outline"
                        onclick="printInvoice('${inv.id}')">
                        🖨
                      </button>
                    </td>
                  </tr>
                `).join("")
                : `<tr><td colspan="6" style="text-align:center;color:#777;">لا توجد فواتير لهذا العميل</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `);

  openModal("modal-customer-invoices");
}