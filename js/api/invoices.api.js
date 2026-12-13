async function getInvoices() {
  return await window.api.getInvoices();
}

async function saveInvoice(invoice) {
  return await window.api.saveInvoice(invoice);
}

async function deleteInvoice(id) {
  return await window.api.deleteInvoice(id);
}