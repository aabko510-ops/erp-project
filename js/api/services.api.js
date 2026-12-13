async function getServices() {
  return await window.api.getServices();
}

async function saveService(service) {
  return await window.api.saveService(service);
}

async function deleteService(id) {
  return await window.api.deleteService(id);
}