async function getQuotes() {
  return await window.api.getQuotes();
}

async function saveQuote(quote) {
  return await window.api.saveQuote(quote);
}

async function deleteQuote(id) {
  return await window.api.deleteQuote(id);
}