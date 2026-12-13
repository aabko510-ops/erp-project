window.getSuppliers = async function () {
  return await window.api.getSuppliers();
};

window.saveSupplier = async function (supplier) {
  const result = await window.api.saveSupplier(supplier);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "SAVE",
      "SUPPLIER",
      "Fournisseur: " + (supplier.name || supplier.id)
    );
  }

  return result;
};

window.deleteSupplier = async function (id) {
  const result = await window.api.deleteSupplier(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DELETE",
      "SUPPLIER",
      "Fournisseur ID: " + id
    );
  }

  return result;
};

window.getPurchases = async function () {
  return await window.api.getPurchases();
};

window.savePurchase = async function (purchase) {
  const result = await window.api.savePurchase(purchase);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "SAVE",
      "PURCHASE",
      "Bon achat: " + (purchase.num || purchase.id) + " | Total: " + purchase.total
    );
  }

  return result;
};

window.deletePurchase = async function (id) {
  const result = await window.api.deletePurchase(id);

  if (typeof addAuditLog === "function") {
    await addAuditLog(
      "DELETE",
      "PURCHASE",
      "Bon achat ID: " + id
    );
  }

  return result;
};