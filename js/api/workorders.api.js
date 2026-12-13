async function getWorkOrders() {
  return await window.api.getWorkOrders();
}

async function saveWorkOrder(order) {
  return await window.api.saveWorkOrder(order);
}

async function deleteWorkOrder(id) {
  return await window.api.deleteWorkOrder(id);
}