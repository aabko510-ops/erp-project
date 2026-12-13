async function getProjects() {
  return await window.api.getProjects();
}

async function saveProject(project) {
  return await window.api.saveProject(project);
}

async function deleteProject(id) {
  return await window.api.deleteProject(id);
}