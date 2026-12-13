async function renderCRM() {
  const app = document.getElementById("app");

  AppState.data.leads = await window.api.getLeads();

  app.innerHTML = `
    <div class="page-header">
      <h1>🤝 CRM</h1>
      <p>متابعة الزبائن المحتملين والمكالمات والعروض</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">الزبائن المحتملون</div>
        <button class="btn btn-primary" onclick="openLeadForm()">+ فرصة جديدة</button>
      </div>

      <div id="leads-table"></div>
    </div>
  `;

  renderLeadsTable();
}

function renderLeadsTable() {
  const el = document.getElementById("leads-table");
  const leads = AppState.data.leads || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th>
          <th>الهاتف</th>
          <th>المجال</th>
          <th>القيمة المتوقعة</th>
          <th>الحالة</th>
          <th>المتابعة القادمة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${
          leads.length
            ? leads.map(lead => `
              <tr>
                <td>${safeHtml(lead.name || "")}</td>
                <td>${safeHtml(lead.phone || "")}</td>
                <td>${safeHtml(lead.service || "")}</td>
                <td>${fmt(lead.amount || 0)}</td>
                <td>
                  ${
                    lead.status === "won"
                      ? `<span class="badge badge-success">تحول إلى زبون</span>`
                      : lead.status === "lost"
                        ? `<span class="badge badge-danger">ضائع</span>`
                        : lead.status === "offer"
                          ? `<span class="badge badge-info">عرض مرسل</span>`
                          : `<span class="badge badge-warning">متابعة</span>`
                  }
                </td>
                <td>${safeHtml(lead.next_followup || "")}</td>
                <td>
  <button class="btn btn-sm btn-outline" onclick="openLeadForm('${lead.id}')">
    تعديل
  </button>

  ${
    lead.status !== "won"
      ? `<button class="btn btn-sm btn-success" onclick="convertLeadToCustomer('${lead.id}')">تحويل لعميل</button>`
      : ""
  }

  <button class="btn btn-sm btn-info" onclick="createQuoteFromLead('${lead.id}')">
    عرض سعر
  </button>

  <button class="btn btn-sm btn-danger" onclick="removeLead('${lead.id}')">
    حذف
  </button>
</td>             </tr>
            `).join("")
            : `<tr><td colspan="7" style="text-align:center;color:#777;">لا توجد فرص حالياً</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openLeadForm(id) {
  openModalHtml("modal-lead", `
    <div class="modal" style="min-width:750px">
      <div class="modal-header">
        <span class="modal-title" id="lead-modal-title">فرصة جديدة</span>
        <button class="modal-close" onclick="closeModal('modal-lead')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>اسم الزبون / المؤسسة</label>
          <input id="lead-name">
        </div>

        <div class="form-group">
          <label>الهاتف</label>
          <input id="lead-phone">
        </div>

        <div class="form-group">
          <label>نوع الخدمة</label>
          <select id="lead-service">
            <option value="CCTV">كاميرات مراقبة</option>
            <option value="Electricité">كهرباء</option>
            <option value="Réseaux">شبكات</option>
            <option value="Incendie">إنذار حريق</option>
            <option value="Climatisation">تكييف وتبريد</option>
            <option value="Autre">أخرى</option>
          </select>
        </div>

        <div class="form-group">
          <label>القيمة المتوقعة</label>
          <input id="lead-amount" type="number" value="0">
        </div>

        <div class="form-group">
          <label>الحالة</label>
          <select id="lead-status">
            <option value="followup">متابعة</option>
            <option value="offer">عرض مرسل</option>
            <option value="won">تحول إلى زبون</option>
            <option value="lost">ضائع</option>
          </select>
        </div>

        <div class="form-group">
          <label>المتابعة القادمة</label>
          <input id="lead-next-followup" type="date">
        </div>

        <div class="form-group" style="grid-column:1/-1">
          <label>ملاحظات</label>
          <textarea id="lead-note" rows="3"></textarea>
        </div>
      </div>

      <input id="lead-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-lead')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitLeadForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("lead-id").value = "";
  document.getElementById("lead-name").value = "";
  document.getElementById("lead-phone").value = "";
  document.getElementById("lead-service").value = "CCTV";
  document.getElementById("lead-amount").value = 0;
  document.getElementById("lead-status").value = "followup";
  document.getElementById("lead-next-followup").value = "";
  document.getElementById("lead-note").value = "";

  if (id) {
    const lead = AppState.data.leads.find(l => String(l.id) === String(id));
    if (!lead) return;

    document.getElementById("lead-id").value = lead.id;
    document.getElementById("lead-name").value = lead.name || "";
    document.getElementById("lead-phone").value = lead.phone || "";
    document.getElementById("lead-service").value = lead.service || "Autre";
    document.getElementById("lead-amount").value = lead.amount || 0;
    document.getElementById("lead-status").value = lead.status || "followup";
    document.getElementById("lead-next-followup").value = lead.next_followup || "";
    document.getElementById("lead-note").value = lead.note || "";

    document.getElementById("lead-modal-title").textContent = "تعديل فرصة";
  }

  openModal("modal-lead");
}

async function submitLeadForm() {
  const id = document.getElementById("lead-id").value;

  const lead = {
    id: id || Date.now().toString(),
    name: document.getElementById("lead-name").value.trim(),
    phone: document.getElementById("lead-phone").value.trim(),
    service: document.getElementById("lead-service").value,
    amount: Number(document.getElementById("lead-amount").value || 0),
    status: document.getElementById("lead-status").value,
    next_followup: document.getElementById("lead-next-followup").value,
    note: document.getElementById("lead-note").value.trim()
  };

  if (!lead.name) {
    alert("اكتب اسم الزبون المحتمل");
    return;
  }

  await window.api.saveLead(lead);  

  if (typeof addAuditLog === "function") {
  await addAuditLog(
    "SAVE",
    "LEAD",
    "Lead: " + (lead.name || lead.id)
  );
} 


  closeModal("modal-lead");

  AppState.data.leads = await window.api.getLeads();

  renderLeadsTable();
}

async function removeLead(id) {
  if (!confirm("حذف هذه الفرصة؟")) return;

  await window.api.deleteLead(id);

  if (typeof addAuditLog === "function") {
  await addAuditLog(
    "DELETE",
    "LEAD",
    "Lead ID: " + id
  );
}

  AppState.data.leads = await window.api.getLeads();

  renderLeadsTable();
}async function convertLeadToCustomer(id) {
  const lead = AppState.data.leads.find(l => String(l.id) === String(id));

  if (!lead) return;

  if (!confirm("تحويل هذه الفرصة إلى عميل؟")) return;

  const customer = {
    id: Date.now().toString(),
    name: lead.name || "",
    phone: lead.phone || "",
    email: "",
    address: "",
    source: "CRM",
    lead_id: lead.id
  };

  await window.api.saveCustomer(customer);

  lead.status = "won";
  lead.converted_customer_id = customer.id;

  await window.api.saveLead(lead);

  AppState.data.leads = await window.api.getLeads();

  renderLeadsTable();

  alert("تم تحويل الفرصة إلى عميل بنجاح");
}async function createQuoteFromLead(id) {
  const lead = AppState.data.leads.find(l => String(l.id) === String(id));

  if (!lead) return;

  if (!confirm("إنشاء عرض سعر من هذه الفرصة؟")) return;

  const quote = {
    id: Date.now().toString(),
    quote_num: "DEV-" + new Date().getFullYear() + "-" + Date.now(),
    quote_date: new Date().toISOString().split("T")[0],
    validity: "15 jours",

    customer_id: 0,
    customer_name: lead.name || "زبون محتمل",

    lines: [
      {
        product_id: "",
        description: lead.service || "Prestation de service",
        qty: 1,
        unit_price: Number(lead.amount || 0),
        total: Number(lead.amount || 0)
      }
    ],

    total_ht: Number(lead.amount || 0),
    tva_rate: 19,
    tva: Number(lead.amount || 0) * 0.19,
    stamp: 0,
    total_ttc: Number(lead.amount || 0) * 1.19,

    status: "draft",
    source_lead_id: lead.id
  };

  await window.api.saveQuote(quote);

  lead.status = "offer";
  await window.api.saveLead(lead);

  AppState.data.leads = await window.api.getLeads();

  renderLeadsTable();

  alert("تم إنشاء عرض سعر من الفرصة");
}
