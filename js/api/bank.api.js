async function getBankAccounts() {
  return await window.api.getBankAccounts();
}

async function saveBankAccount(account) {
  return await window.api.saveBankAccount(account);
}

async function deleteBankAccount(id) {
  return await window.api.deleteBankAccount(id);
}

async function getBankOps() {
  return await window.api.getBankOps();
}

async function saveBankOp(op) {
  return await window.api.saveBankOp(op);
}

async function deleteBankOp(id) {
  return await window.api.deleteBankOp(id);
}

async function getChecks() {
  return await window.api.getChecks();
}

async function saveCheck(check) {
  return await window.api.saveCheck(check);
}

async function deleteCheck(id) {
  return await window.api.deleteCheck(id);
}

async function confirmCheck(id) {
  return await window.api.confirmCheck(id);
}