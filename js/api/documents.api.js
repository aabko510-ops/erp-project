async function getDocuments() {
  return await window.api.getDocuments();
}

async function saveDocument(doc) {
  return await window.api.saveDocument(doc);
}

async function deleteDocument(id) {
  return await window.api.deleteDocument(id);
}