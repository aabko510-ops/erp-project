function getCompanyPrintHeader() {
  const s = AppState.data.settings || {};

  return `
    <div class="print-company-header">
      <h2>${safeHtml(s.company_name || "SARL OH TECH")}</h2>
      <p>${safeHtml(s.company_activity || "Travaux électriques - Réseaux - Vidéosurveillance")}</p>
      <p>${safeHtml(s.company_address || "")}</p>
      <p>Tél: ${safeHtml(s.company_phone || "")} | Email: ${safeHtml(s.company_email || "")}</p>
      <p>
        RC: ${safeHtml(s.company_rc || "")} |
        NIF: ${safeHtml(s.company_nif || "")} |
        NIS: ${safeHtml(s.company_nis || "")} |
        AI: ${safeHtml(s.company_ai || "")}
      </p>
      <p>RIB: ${safeHtml(s.company_rib || "")}</p>
    </div>
  `;
}

function getPrintBaseStyle() {
  return `
    <style>
      body {
        font-family: Arial, sans-serif;
        padding: 30px;
        color: #111827;
      }

      .print-company-header {
        text-align: center;
        border-bottom: 3px solid #1e3c72;
        padding-bottom: 12px;
        margin-bottom: 25px;
      }

      .print-company-header h2 {
        margin: 0 0 6px;
        color: #1e3c72;
      }

      .print-company-header p {
        margin: 3px 0;
        font-size: 13px;
      }

      h1 {
        text-align: center;
        color: #1e3c72;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
      }

      th, td {
        border: 1px solid #ddd;
        padding: 10px;
      }

      th {
        background: #1e3c72;
        color: white;
      }

      .signatures {
        display: flex;
        justify-content: space-between;
        margin-top: 70px;
      }

      .sig {
        width: 40%;
        border-top: 1px solid #333;
        text-align: center;
        padding-top: 10px;
      }
    </style>
  `;
}