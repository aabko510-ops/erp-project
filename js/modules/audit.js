async function addAuditLog(action, moduleName, details) {
  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;

  await window.api.saveAuditLog({
    id: Date.now().toString(),
    date: new Date().toISOString(),
    user: user ? user.username : "unknown",
    role: user ? user.role : "",
    action,
    module: moduleName,
    details: details || ""
  });
}

async function renderAuditLogs() {
  const app = document.getElementById("app");

  const logs = await window.api.getAuditLogs();

  app.innerHTML = `
    <div class="page-header">
      <h1>🧾 سجل العمليات</h1>
      <p>متابعة العمليات التي قام بها المستخدمون</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">آخر العمليات</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>المستخدم</th>
            <th>الدور</th>
            <th>العملية</th>
            <th>القسم</th>
            <th>التفاصيل</th>
          </tr>
        </thead>

        <tbody>
          ${
            logs.length
              ? logs
                  .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                  .slice(0, 200)
                  .map(log => `
                    <tr>
                      <td>${safeHtml(log.date || "")}</td>
                      <td>${safeHtml(log.user || "")}</td>
                      <td>${safeHtml(log.role || "")}</td>
                      <td>${safeHtml(log.action || "")}</td>
                      <td>${safeHtml(log.module || "")}</td>
                      <td>${safeHtml(log.details || "")}</td>
                    </tr>
                  `).join("")
              : `<tr><td colspan="6" style="text-align:center;color:#777;">لا توجد عمليات مسجلة</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

window.addAuditLog = addAuditLog;
window.renderAuditLogs = renderAuditLogs;