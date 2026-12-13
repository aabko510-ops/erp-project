async function getProducts() {
  return await window.api.getProducts();
}

async function saveProduct(product) {
  return await window.api.saveProduct(product);
}

async function deleteProduct(id) {
  return await window.api.deleteProduct(id);
}