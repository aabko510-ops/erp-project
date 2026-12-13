async function getTenders() {
  return await window.api.getTenders();
}

async function saveTender(tender) {
  return await window.api.saveTender(tender);
}

async function deleteTender(id) {
  return await window.api.deleteTender(id);
}