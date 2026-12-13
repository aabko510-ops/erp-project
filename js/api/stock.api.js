async function getCategories() {
  return await window.api.getCategories();
}

async function saveCategory(category) {
  return await window.api.saveCategory(category);
}

async function deleteCategory(id) {
  return await window.api.deleteCategory(id);
}

async function getMovements() {
  return await window.api.getMovements();
}

async function saveMovement(movement) {
  return await window.api.saveMovement(movement);
}

async function deleteMovement(id) {
  return await window.api.deleteMovement(id);
}