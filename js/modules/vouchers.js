async function renderVouchers() {
  const app = document.getElementById("app");

  AppState.data.cashOps = await window.api.getCashOps();
  AppState.data.bankOps = await window.api.getBankOps();

  const vouchers = [
    ...(AppState.data.cashOps || []).map(op => ({
      ...op,
      source: "cash"
    })),

    ...(AppState.data.bankOps || []).map(op => ({
      ...op,
      source: "bank"
    }))
  ]
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  app.innerHTML = `
    <div class="page-header">
      <h1>📄 سندات القبض والصرف</h1>
      <p>جميع العمليات المالية</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">السندات</div>

        <div>
          <button class="btn btn-success" onclick="openVoucherForm('in')">
            + سند قبض
          </button>

          <button class="btn btn-danger" onclick="openVoucherForm('out')">
            + سند صرف
          </button>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>النوع</th>
            <th>البيان</th>
            <th>المبلغ</th>
            <th>المصدر</th>
          </tr>
        </thead>

        <tbody>
          ${
            vouchers.length
              ? vouchers.map(v => `
                <tr>
                  <td>${safeHtml(v.date || "")}</td>
                  <td>
                    ${
                      v.type === "in"
                        ? "<span class='badge badge-success'>قبض</span>"
                        : "<span class='badge badge-danger'>صرف</span>"
                    }
                  </td>
                  <td>${safeHtml(v.description || "")}</td>
                  <td>${fmt(v.amount || 0)}</td>
                  <td>${v.source === "cash" ? "الصندوق" : "البنك"}</td>
                </tr>
              `).join("")
              : `<tr><td colspan="5" style="text-align:center">لا توجد سندات</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

async function openVoucherForm(type) {
  const description = prompt("البيان:");
  if (!description) return;

  const amount = Number(prompt("المبلغ:"));
  if (!amount || amount <= 0) return;

  const destination = prompt("cash أو bank", "cash");

  const today = new Date().toISOString().split("T")[0];

  if (destination === "bank") {

    const accounts = await window.api.getBankAccounts();

    if (!accounts.length) {
      alert("لا يوجد حساب بنكي");
      return;
    }

    await window.api.saveBankOp({
      id: Date.now().toString(),
      account_id: accounts[0].id,
      type,
      party: "",
      description,
      amount,
      method: "voucher",
      ref: "",
      date: today
    });

  } else {

    await window.api.saveCashOp({
      id: Date.now().toString(),
      type,
      description,
      amount,
      ref: "",
      date: today
    });
  }

  renderVouchers();
}