async function getCashOps() {
  return await window.api.getCashOps();
}

async function saveCashOp(op) {
  return await window.api.saveCashOp(op);
}

async function deleteCashOp(id) {
  return await window.api.deleteCashOp(id);
}