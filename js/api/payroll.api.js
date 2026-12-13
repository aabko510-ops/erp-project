async function getPayrolls() {
  return await window.api.getPayrolls();
}

async function savePayroll(payroll) {
  return await window.api.savePayroll(payroll);
}

async function deletePayroll(id) {
  return await window.api.deletePayroll(id);
}