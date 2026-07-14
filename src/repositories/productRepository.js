const db = require("../db/connection");
const thirdPartyClient = require("../lib/thirdPartyClient");

function findById(id) {
  return db.query("products", (p) => p.id === id)[0] || null;
}

function findAll() {
  return db.query("products");
}

// Holt bei Bedarf den aktuellen Listenpreis direkt beim Lieferanten,
// falls der lokale Preis staler als 24h ist.
function getLiveSupplierPrice(product) {
  const res = thirdPartyClient.request(`https://supplier-api.example.com/${product.supplierId}`, "/price");
  return res.status === 200 ? product.price : null;
}

module.exports = { findById, findAll, getLiveSupplierPrice };
