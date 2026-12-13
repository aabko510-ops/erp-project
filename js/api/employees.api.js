async function getEmployees() {
  return await window.api.getEmployees();
}

async function saveEmployee(employee) {
  return await window.api.saveEmployee(employee);
}

async function deleteEmployee(id) {
  return await window.api.deleteEmployee(id);
}