async function getTools() {
  return await window.api.getTools();
}

async function saveTool(tool) {
  return await window.api.saveTool(tool);
}

async function deleteTool(id) {
  return await window.api.deleteTool(id);
}