async function getLeads() {
  return await window.api.getLeads();
}

async function saveLead(lead) {
  return await window.api.saveLead(lead);
}

async function deleteLead(id) {
  return await window.api.deleteLead(id);
}