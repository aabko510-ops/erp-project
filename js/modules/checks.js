async function renderChecks() {
  const app = document.getElementById("app");

  AppState.data.checks = await window.api.getChecks();
  AppState.data.bankAccounts = await window.api.getBankAccounts();

  const checks = AppState.data.checks || [];

  const pending = checks.filter(c => c.status !== "confirmed");
  const confirmed = checks.filter(c => c.status === "confirmed");

  app.innerHTML = `
    <div class="page-header">
      <h1>🏦 الشيكات</h1>
      <p>متابعة الشيكات الواردة والصادرة وتأكيدها</p>
    </div>

    <div class="stats-row">
      <div class="stat-card danger">
        <div class="stat-value">${pending.length}</div>
        <div class="stat-label">شيكات في الانتظار</div>
      </div>

      <div class="stat-card">
        <div class="stat-value">${confirmed.length}</div>
        <div class="stat-label">شيكات مؤكدة</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة الشيكات</div>
        <button class="btn btn-primary" onclick="openCheckFormAdvanced()">+ شيك جديد</button>
      </div>

      <div id="checks-table"></div>
    </div>
  `;

  renderChecksTableAdvanced();
}

function renderChecksTableAdvanced() {
  const el = document.getElementById("checks-table");
  const checks = AppState.data.checks || [];

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>النوع</th>
          <th>الطرف</th>
          <th>المبلغ</th>
          <th>رقم الشيك</th>
          <th>تاريخ الاستحقاق</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>

      <tbody>
        ${
          checks.length
            ? checks.map(c => `
              <tr>
                <td>${c.type === "in" ? "وارد" : "صادر"}</td>
                <td>${safeHtml(c.party || "")}</td>
                <td>${fmt(c.amount || 0)}</td>
                <td>${safeHtml(c.check_num || "")}</td>
                <td>${safeHtml(c.due_date || "")}</td>
                <td>
                  ${
                    c.status === "confirmed"
                      ? `<span class="badge badge-success">مؤكد</span>`
                      : `<span class="badge badge-warning">في الانتظار</span>`
                  }
                </td>
                <td>
                  ${
                    c.status !== "confirmed"
                      ? `<button class="btn btn-sm btn-success" onclick="confirmCheckAdvanced('${c.id}')">تأكيد</button>`
                      : ""
                  }

                  <button class="btn btn-sm btn-danger" onclick="removeCheckAdvanced('${c.id}')">
                    حذف
                  </button>
                </td>
              </tr>
            `).join("")
            : `<tr><td colspan="7" style="text-align:center;color:#777;">لا توجد شيكات</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function openCheckFormAdvanced() {
  openModalHtml("modal-check-advanced", `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">شيك جديد</span>
        <button class="modal-close" onclick="closeModal('modal-check-advanced')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>الحساب البنكي</label>
          <select id="check-adv-account">
            ${
              (AppState.data.bankAccounts || []).map(a => `
                <option value="${a.id}">${safeHtml(a.bank_name || a.name || "")}</option>
              `).join("")
            }
          </select>
        </div>

        <div class="form-group">
          <label>النوع</label>
          <select id="check-adv-type">
            <option value="in">وارد</option>
            <option value="out">صادر</option>
          </select>
        </div>

        <div class="form-group">
          <label>الطرف</label>
          <input id="check-adv-party">
        </div>

        <div class="form-group">
          <label>المبلغ</label>
          <input id="check-adv-amount" type="number" value="0">
        </div>

        <div class="form-group">
          <label>رقم الشيك</label>
          <input id="check-adv-num">
        </div>

        <div class="form-group">
          <label>تاريخ الاستحقاق</label>
          <input id="check-adv-due" type="date">
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-check-advanced')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitCheckAdvanced()">حفظ</button>
      </div>
    </div>
  `);

  openModal("modal-check-advanced");
}

async function submitCheckAdvanced() {
  const check = {
    id: Date.now().toString(),
    account_id: document.getElementById("check-adv-account").value,
    type: document.getElementById("check-adv-type").value,
    party: document.getElementById("check-adv-party").value.trim(),
    amount: Number(document.getElementById("check-adv-amount").value || 0),
    check_num: document.getElementById("check-adv-num").value.trim(),
    due_date: document.getElementById("check-adv-due").value,
    status: "pending"
  };

  if (!check.amount || check.amount <= 0) {
    alert("اكتب مبلغ صحيح");
    return;
  }

  await window.api.saveCheck(check);

  closeModal("modal-check-advanced");

  AppState.data.checks = await window.api.getChecks();

  renderChecksTableAdvanced();
}

async function confirmCheckAdvanced(id) {
  if (!confirm("تأكيد هذا الشيك وتحويله إلى عملية بنكية؟")) return;

  await window.api.confirmCheck(id);

  AppState.data.checks = await window.api.getChecks();

  renderChecksTableAdvanced();
}

async function removeCheckAdvanced(id) {
  if (!confirm("حذف هذا الشيك؟")) return;

  await window.api.deleteCheck(id);

  AppState.data.checks = await window.api.getChecks();

  renderChecksTableAdvanced();
}