function renderAbout() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="page-header">
      <h1>ℹ️ معلومات النظام</h1>
      <p>OH TECH ERP - Local Electron Version</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">حول البرنامج</div>
      </div>

      <table>
        <tbody>
          <tr>
            <td>اسم النظام</td>
            <td><strong>OH TECH ERP</strong></td>
          </tr>

          <tr>
            <td>الشركة</td>
            <td>SARL OH TECH</td>
          </tr>

          <tr>
            <td>النوع</td>
            <td>Local ERP - Electron</td>
          </tr>

          <tr>
            <td>الإصدار</td>
            <td>1.0.0</td>
          </tr>

          <tr>
            <td>قاعدة البيانات</td>
            <td>JSON Local Files</td>
          </tr>

          <tr>
            <td>الوحدات</td>
            <td>
              Dashboard, CRM, Customers, Suppliers, Stock, Purchases,
              Invoices, Quotes, Projects, Work Orders, HR, Attendance,
              Payroll, Cash, Bank, Checks, Documents, Tenders, Reports
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}