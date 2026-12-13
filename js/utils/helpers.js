function fmtN(value) {
  return Number(value || 0).toLocaleString('fr-DZ');
}

function fmt(value) {
  return fmtN(value) + ' دج';
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function safeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c];
  });
}