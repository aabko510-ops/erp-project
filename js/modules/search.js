async function renderSearch() {
  const app = document.getElementById("app");

  AppState.data.products = await window.api.getProducts();
  AppState.data.customers = await window.api.getCustomers();
  AppState.data.suppliers = await window.api.getSuppliers();
  AppState.data.invoices = await window.api.getInvoices();
  AppState.data.projects = await window.api.getProjects();
  AppState.data.leads = await window.api.getLeads();

  app.innerHTML = `
    <div class="page-header">
      <h1>🔎 البحث العام</h1>
      <p>ابحث في كل بيانات OH TECH ERP</p>
    </div>

    <div class="card">
      <div class="form-group">
        <label>اكتب كلمة البحث</label>
        <input id="global-search-input" oninput="runGlobalSearch()" placeholder="مثال: اسم عميل، منتج، رقم فاتورة...">
      </div>

      <div id="global-search-results" style="margin-top:20px"></div>
    </div>
  `;
}

function runGlobalSearch() {
  const q = document.getElementById("global-search-input").value.trim().toLowerCase();
  const el = document.getElementById("global-search-results");

  if (!q) {
    el.innerHTML = `<p style="color:#777">اكتب كلمة للبحث</p>`;
    return;
  }

  const results = [];

  (AppState.data.products || []).forEach(p => {
    if (
      String(p.name || "").toLowerCase().includes(q) ||
      String(p.ref || "").toLowerCase().includes(q)
    ) {
      results.push({
        type: "منتج",
        title: p.name,
        info: p.ref || "",
        page: "stock"
      });
    }
  });

  (AppState.data.customers || []).forEach(c => {
    if (
      String(c.name || "").toLowerCase().includes(q) ||
      String(c.phone || "").toLowerCase().includes(q)
    ) {
      results.push({
        type: "عميل",
        title: c.name,
        info: c.phone || "",
        page: "customers"
      });
    }
  });

  (AppState.data.suppliers || []).forEach(s => {
    if (
      String(s.name || "").toLowerCase().includes(q) ||
      String(s.phone || "").toLowerCase().includes(q)
    ) {
      results.push({
        type: "مورد",
        title: s.name,
        info: s.phone || "",
        page: "purchases"
      });
    }
  });

  (AppState.data.invoices || []).forEach(inv => {
    if (
      String(inv.invoice_num || "").toLowerCase().includes(q) ||
      String(inv.customer_name || "").toLowerCase().includes(q)
    ) {
      results.push({
        type: "فاتورة",
        title: inv.invoice_num,
        info: inv.customer_name || "",
        page: "invoices"
      });
    }
  });

  (AppState.data.projects || []).forEach(p => {
    if (
      String(p.name || "").toLowerCase().includes(q) ||
      String(p.code || "").toLowerCase().includes(q)
    ) {
      results.push({
        type: "مشروع",
        title: p.name,
        info: p.code || "",
        page: "projects"
      });
    }
  });

  (AppState.data.leads || []).forEach(l => {
    if (
      String(l.name || "").toLowerCase().includes(q) ||
      String(l.phone || "").toLowerCase().includes(q)
    ) {
      results.push({
        type: "CRM",
        title: l.name,
        info: l.phone || "",
        page: "crm"
      });
    }
  });

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>النوع</th>
          <th>العنوان</th>
          <th>معلومة</th>
          <th>فتح</th>
        </tr>
      </thead>
      <tbody>
        ${
          results.length
            ? results.map(r => `
              <tr>
                <td>${safeHtml(r.type)}</td>
                <td>${safeHtml(r.title || "")}</td>
                <td>${safeHtml(r.info || "")}</td>
                <td>
                  <button class="btn btn-sm btn-outline" onclick="showPage('${r.page}')">
                    فتح القسم
                  </button>
                </td>
              </tr>
            `).join("")
            : `<tr><td colspan="4" style="text-align:center;color:#777;">لا توجد نتائج</td></tr>`
        }
      </tbody>
    </table>
  `;
}