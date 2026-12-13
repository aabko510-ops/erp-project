async function renderProjects() {
  const app = document.getElementById("app");

  AppState.data.projects = await getProjects();

  app.innerHTML = `
    <div class="page-header">
      <h1>📋 المشاريع</h1>
      <p>متابعة مشاريع OH TECH</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة المشاريع</div>

        <button class="btn btn-primary" onclick="openProjectForm()">
          + مشروع جديد
        </button>
      </div>

      <div id="projects-table"></div>
    </div>
  `;

  renderProjectsTable();
}

function renderProjectsTable() {
  const el = document.getElementById("projects-table");

  const projects = AppState.data.projects || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>رقم المشروع</th>
          <th>اسم المشروع</th>
          <th>العميل</th>
          <th>التقدم</th>
          <th>الحالة</th>
          <th>الربح</th>
          <th>إجراءات</th>
        </tr>
      </thead>

      <tbody>
        ${
          projects.length
            ? projects.map(project => {

                const income = Number(project.income || 0);
                const expenses = Number(project.expenses || 0);
                const profit = income - expenses;

                let badge =
                  `<span class="badge badge-warning">قيد الإنجاز</span>`;

                if (project.status === "done") {
                  badge =
                    `<span class="badge badge-success">مكتمل</span>`;
                }

                if (project.status === "paused") {
                  badge =
                    `<span class="badge badge-danger">متوقف</span>`;
                }

                return `
                  <tr>
                    <td>${safeHtml(project.code || "")}</td>
                    <td>${safeHtml(project.name || "")}</td>
                    <td>${safeHtml(project.customer || "")}</td>
                    <td>${project.progress || 0}%</td>
                    <td>${badge}</td>
                    <td>${fmt(profit)}</td>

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
            : `
              <tr>
                <td colspan="7"
                    style="text-align:center;color:#777;">
                  لا توجد مشاريع
                </td>
              </tr>
            `
        }
      </tbody>
    </table>
  `;
}

function openProjectForm(id) {

  openModalHtml("modal-project", `
    <div class="modal" style="min-width:700px">

      <div class="modal-header">
        <span class="modal-title"
              id="project-modal-title">
          مشروع جديد
        </span>

        <button class="modal-close"
                onclick="closeModal('modal-project')">
          ×
        </button>
      </div>

      <div class="form-grid">

        <div class="form-group">
          <label>رقم المشروع</label>
          <input id="project-code">
        </div>

        <div class="form-group">
          <label>اسم المشروع</label>
          <input id="project-name">
        </div>

        <div class="form-group">
          <label>العميل</label>
          <input id="project-customer">
        </div>

        <div class="form-group">
          <label>نسبة الإنجاز %</label>
          <input id="project-progress"
                 type="number"
                 min="0"
                 max="100"
                 value="0">
        </div>

        <div class="form-group">
          <label>الإيرادات</label>
          <input id="project-income"
                 type="number"
                 value="0">
        </div>

        <div class="form-group">
          <label>المصاريف</label>
          <input id="project-expenses"
                 type="number"
                 value="0">
        </div>

        <div class="form-group">
          <label>الحالة</label>

          <select id="project-status">
            <option value="active">قيد الإنجاز</option>
            <option value="paused">متوقف</option>
            <option value="done">مكتمل</option>
          </select>
        </div>

      </div>

      <input id="project-id" type="hidden">

      <div class="modal-footer">

        <button class="btn btn-outline"
                onclick="closeModal('modal-project')">
          إلغاء
        </button>

        <button class="btn btn-primary"
                onclick="submitProjectForm()">
          حفظ
        </button>

      </div>

    </div>
  `);

  document.getElementById("project-id").value = "";
  document.getElementById("project-code").value =
    "P-" + new Date().getFullYear() + "-" + Date.now();

  document.getElementById("project-name").value = "";
  document.getElementById("project-customer").value = "";
  document.getElementById("project-progress").value = 0;
  document.getElementById("project-income").value = 0;
  document.getElementById("project-expenses").value = 0;
  document.getElementById("project-status").value = "active";

  if (id) {
    const project =
      AppState.data.projects.find(p =>
        String(p.id) === String(id));

    if (!project) return;

    document.getElementById("project-id").value =
      project.id;

    document.getElementById("project-code").value =
      project.code || "";

    document.getElementById("project-name").value =
      project.name || "";

    document.getElementById("project-customer").value =
      project.customer || "";

    document.getElementById("project-progress").value =
      project.progress || 0;

    document.getElementById("project-income").value =
      project.income || 0;

    document.getElementById("project-expenses").value =
      project.expenses || 0;

    document.getElementById("project-status").value =
      project.status || "active";

    document.getElementById("project-modal-title")
      .textContent = "تعديل مشروع";
  }

  openModal("modal-project");
}

async function submitProjectForm() {

  const id =
    document.getElementById("project-id").value;

  const project = {
    id: id || Date.now().toString(),

    code:
      document.getElementById("project-code").value.trim(),

    name:
      document.getElementById("project-name").value.trim(),

    customer:
      document.getElementById("project-customer").value.trim(),

    progress:
      Number(document.getElementById("project-progress").value || 0),

    income:
      Number(document.getElementById("project-income").value || 0),

    expenses:
      Number(document.getElementById("project-expenses").value || 0),

    status:
      document.getElementById("project-status").value
  };

  if (!project.name) {
    alert("اكتب اسم المشروع");
    return;
  }

  await saveProject(project);

  closeModal("modal-project");

  AppState.data.projects = await getProjects();

  renderProjectsTable();
}

async function removeProject(id) {

  if (!confirm("حذف هذا المشروع؟")) {
    return;
  }

  await deleteProject(id);

  AppState.data.projects = await getProjects();

  renderProjectsTable();
}
let quoteLines = [];

async function renderQuotes() {
  const app = document.getElementById("app");

  AppState.data.quotes = await window.api.getQuotes();
  AppState.data.customers = await window.api.getCustomers();
  AppState.data.products = await window.api.getProducts();

  app.innerHTML = `
    <div class="page-header">
      <h1>📄 عروض الأسعار</h1>
      <p>إنشاء Devis وتحويله لاحقًا إلى فاتورة</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة عروض الأسعار</div>
        <button class="btn btn-primary" onclick="openQuoteForm()">+ عرض سعر جديد</button>
      </div>

      <div id="quotes-table"></div>
    </div>
  `;

  renderQuotesTable();
}

function renderQuotesTable() {
  const el = document.getElementById("quotes-table");
  const quotes = AppState.data.quotes || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الرقم</th>
          <th>العميل</th>
          <th>التاريخ</th>
          <th>HT</th>
          <th>TVA</th>
          <th>TTC</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          quotes.length
            ? quotes.map(q => `
              <tr>
                <td>${safeHtml(q.quote_num || "")}</td>
                <td>${safeHtml(q.customer_name || "زبون نقدي")}</td>
                <td>${safeHtml(q.quote_date || "")}</td>
                <td>${fmt(q.total_ht || 0)}</td>
                <td>${fmt(q.tva || 0)}</td>
                <td><strong>${fmt(q.total_ttc || 0)}</strong></td>
                <td>
                  ${
                    q.status === "converted"
                      ? `<span class="badge badge-success">محول إلى فاتورة</span>`
                      : `<span class="badge badge-warning">عرض فقط</span>`
                  }
                </td>
                <td>
                  <button class="btn btn-sm btn-outline" onclick="printQuote('${q.id}')">طباعة</button>
                  ${
                    q.status !== "converted"
                      ? `<button class="btn btn-sm btn-success" onclick="convertQuoteToInvoice('${q.id}')">تحويل لفاتورة</button>`
                      : ""
                  }
                  <button class="btn btn-sm btn-danger" onclick="removeQuote('${q.id}')">حذف</button>
                </td>
              </tr>
            `).join("")
            : `<tr><td colspan="8" style="text-align:center;color:#777;">لا توجد عروض أسعار</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openQuoteForm() {
  quoteLines = [];

  openModalHtml("modal-quote", `
    <div class="modal" style="min-width:850px">
      <div class="modal-header">
        <span class="modal-title">عرض سعر جديد</span>
        <button class="modal-close" onclick="closeModal('modal-quote')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>العميل</label>
          <select id="quote-customer">
            <option value="">زبون نقدي</option>
            ${
              AppState.data.customers.map(c => `
                <option value="${c.id}">${safeHtml(c.name || "")}</option>
              `).join("")
            }
          </select>
        </div>

        <div class="form-group">
          <label>TVA %</label>
          <input id="quote-tva-rate" type="number" value="19" oninput="renderQuoteLines()">
        </div>

        <div class="form-group">
          <label>صلاحية العرض</label>
          <input id="quote-validity" type="text" value="15 jours">
        </div>
      </div>

      <hr style="margin:16px 0">

      <div class="card-header">
        <div class="card-title">بنود العرض</div>
        <button class="btn btn-primary" onclick="addQuoteLine()">+ إضافة منتج</button>
      </div>

      <div id="quote-lines"></div>
      <div id="quote-totals"></div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-quote')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitQuoteForm()">حفظ العرض</button>
      </div>
    </div>
  `);

  addQuoteLine();
  openModal("modal-quote");
}

function addQuoteLine() {
  const product = AppState.data.products[0];

  quoteLines.push({
    product_id: product ? product.id : "",
    description: product ? product.name : "",
    qty: 1,
    unit_price: product ? Number(product.price || 0) : 0
  });

  renderQuoteLines();
}

function removeQuoteLine(index) {
  quoteLines.splice(index, 1);
  renderQuoteLines();
}

function updateQuoteLine(index, field, value) {
  if (!quoteLines[index]) return;

  if (field === "product_id") {
    const product = AppState.data.products.find(p => String(p.id) === String(value));

    quoteLines[index].product_id = value;
    quoteLines[index].description = product ? product.name : "";
    quoteLines[index].unit_price = product ? Number(product.price || 0) : 0;
  }

  if (field === "qty") quoteLines[index].qty = Number(value || 1);
  if (field === "unit_price") quoteLines[index].unit_price = Number(value || 0);

  renderQuoteLines();
}

function renderQuoteLines() {
  const linesEl = document.getElementById("quote-lines");
  const totalsEl = document.getElementById("quote-totals");

  if (!linesEl || !totalsEl) return;

  linesEl.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>المنتج</th>
          <th>الكمية</th>
          <th>السعر HT</th>
          <th>المجموع HT</th>
          <th>حذف</th>
        </tr>
      </thead>
      <tbody>
        ${
          quoteLines.map((line, index) => `
            <tr>
              <td>
                <select onchange="updateQuoteLine(${index}, 'product_id', this.value)">
                  ${
                    AppState.data.products.map(p => `
                      <option value="${p.id}" ${String(p.id) === String(line.product_id) ? "selected" : ""}>
                        ${safeHtml(p.name || "")}
                      </option>
                    `).join("")
                  }
                </select>
              </td>

              <td>
                <input type="number" min="1" value="${line.qty}" onchange="updateQuoteLine(${index}, 'qty', this.value)">
              </td>

              <td>
                <input type="number" value="${line.unit_price}" onchange="updateQuoteLine(${index}, 'unit_price', this.value)">
              </td>

              <td>${fmt(Number(line.qty || 0) * Number(line.unit_price || 0))}</td>

              <td>
                <button class="btn btn-sm btn-danger" onclick="removeQuoteLine(${index})">×</button>
              </td>
            </tr>
          `).join("")
        }
      </tbody>
    </table>
  `;

  const totals = calculateQuoteTotals();

  totalsEl.innerHTML = `
    <div class="stats-row" style="margin-top:16px">
      <div class="stat-card">
        <div class="stat-value">${fmt(totals.totalHT)}</div>
        <div class="stat-label">Total HT</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(totals.tva)}</div>
        <div class="stat-label">TVA</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(totals.stamp)}</div>
        <div class="stat-label">Timbre</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${fmt(totals.totalTTC)}</div>
        <div class="stat-label">Total TTC</div>
      </div>
    </div>
  `;
}

function calculateQuoteTotals() {
  const tvaRate = Number(document.getElementById("quote-tva-rate")?.value || 0);

  const totalHT = quoteLines.reduce((sum, line) => {
    return sum + Number(line.qty || 0) * Number(line.unit_price || 0);
  }, 0);

  const tva = totalHT * tvaRate / 100;
  const stamp = calculateStamp(totalHT + tva);
  const totalTTC = totalHT + tva + stamp;

  return { totalHT, tvaRate, tva, stamp, totalTTC };
}

async function submitQuoteForm() {
  if (quoteLines.length === 0) {
    alert("أضف منتجًا واحدًا على الأقل");
    return;
  }

  const customerId = document.getElementById("quote-customer").value;
  const customer = AppState.data.customers.find(c => String(c.id) === String(customerId));
  const totals = calculateQuoteTotals();

  const lines = quoteLines.map(line => ({
    product_id: line.product_id,
    description: line.description,
    qty: Number(line.qty || 0),
    unit_price: Number(line.unit_price || 0),
    total: Number(line.qty || 0) * Number(line.unit_price || 0)
  }));

  const quote = {
    id: Date.now().toString(),
    quote_num: "DEV-" + new Date().getFullYear() + "-" + Date.now(),
    quote_date: new Date().toISOString().split("T")[0],
    validity: document.getElementById("quote-validity").value.trim(),

    customer_id: customerId || 0,
    customer_name: customer ? customer.name : "زبون نقدي",

    lines,

    total_ht: totals.totalHT,
    tva_rate: totals.tvaRate,
    tva: totals.tva,
    stamp: totals.stamp,
    total_ttc: totals.totalTTC,

    status: "draft"
  };

  await window.api.saveQuote(quote);

  closeModal("modal-quote");

  AppState.data.quotes = await window.api.getQuotes();

  renderQuotesTable();
}

async function convertQuoteToInvoice(id) {
  const quote = AppState.data.quotes.find(q => String(q.id) === String(id));
  if (!quote) return;

  if (!confirm("تحويل عرض السعر إلى فاتورة؟")) return;

  const invoice = {
    id: Date.now().toString(),
    invoice_num: "FAC-" + new Date().getFullYear() + "-" + Date.now(),
    invoice_date: new Date().toISOString().split("T")[0],

    customer_id: quote.customer_id,
    customer_name: quote.customer_name,

    lines: quote.lines,

    total_ht: quote.total_ht,
    tva_rate: quote.tva_rate,
    tva: quote.tva,
    stamp: quote.stamp,
    total_ttc: quote.total_ttc,

    paid: 0,
    status: "unpaid",
    source_quote_id: quote.id,
    source_quote_num: quote.quote_num
  };

  await window.api.saveInvoice(invoice);

  for (const line of quote.lines || []) {
    await window.api.saveMovement({
      id: Date.now().toString() + "-" + line.product_id,
      productId: line.product_id,
      type: "out",
      qty: line.qty,
      date: new Date().toISOString().split("T")[0],
      note: "Sortie automatique facture depuis devis " + quote.quote_num
    });
  }

  quote.status = "converted";
  quote.converted_invoice_id = invoice.id;
  quote.converted_invoice_num = invoice.invoice_num;

  await window.api.saveQuote(quote);

  AppState.data.quotes = await window.api.getQuotes();

  renderQuotesTable();

  alert("تم تحويل عرض السعر إلى فاتورة");
}

async function removeQuote(id) {
  if (!confirm("حذف عرض السعر؟")) return;

  await window.api.deleteQuote(id);

  AppState.data.quotes = await window.api.getQuotes();

  renderQuotesTable();
}

function printQuote(id) {
  const q = AppState.data.quotes.find(x => String(x.id) === String(id));

  if (!q) {
    alert("عرض السعر غير موجود");
    return;
  }

  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Devis ${safeHtml(q.quote_num || "")}</title>

      ${getPrintBaseStyle()}
    </head>

    <body>
      ${getCompanyPrintHeader()}

      <h1>DEVIS</h1>

      <table>
        <tbody>
          <tr>
            <td><strong>N° Devis</strong></td>
            <td>${safeHtml(q.quote_num || "")}</td>
          </tr>

          <tr>
            <td><strong>Date</strong></td>
            <td>${safeHtml(q.quote_date || "")}</td>
          </tr>

          <tr>
            <td><strong>Client</strong></td>
            <td>${safeHtml(q.customer_name || "Client comptoir")}</td>
          </tr>

          <tr>
            <td><strong>Validité</strong></td>
            <td>${safeHtml(q.validity || "15 jours")}</td>
          </tr>
        </tbody>
      </table>

      <table>
        <thead>
          <tr>
            <th>Désignation</th>
            <th>Qté</th>
            <th>P.U HT</th>
            <th>Total HT</th>
          </tr>
        </thead>

        <tbody>
          ${
            (q.lines || []).length
              ? (q.lines || []).map(line => `
                <tr>
                  <td>${safeHtml(line.description || "")}</td>
                  <td>${line.qty || 0}</td>
                  <td>${fmt(line.unit_price || 0)}</td>
                  <td>${fmt(line.total || 0)}</td>
                </tr>
              `).join("")
              : `<tr><td colspan="4">Aucun article</td></tr>`
          }
        </tbody>
      </table>

      <br>

      <table style="width:45%; margin-left:auto;">
        <tbody>
          <tr>
            <td>Total HT</td>
            <td>${fmt(q.total_ht || 0)}</td>
          </tr>

          <tr>
            <td>TVA</td>
            <td>${fmt(q.tva || 0)}</td>
          </tr>

          <tr>
            <td>Timbre fiscal</td>
            <td>${fmt(q.stamp || 0)}</td>
          </tr>

          <tr>
            <td><strong>Total TTC</strong></td>
            <td><strong>${fmt(q.total_ttc || 0)}</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="signatures">
        <div class="sig">Cachet et signature client</div>
        <div class="sig">SARL OH TECH</div>
      </div>

      <script>
        window.print();
      <\/script>
    </body>
    </html>
  `);

  win.document.close();
}