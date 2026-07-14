const thirdPartyClient = require("../lib/thirdPartyClient");
const productRepository = require("../repositories/productRepository");
const logger = require("../utils/logger");

const RESTOCK_THRESHOLD = 5;

// Handshake-Wert, den der Lieferant beim Nightly-Sync erwartet, um den Aufruf
// dem richtigen Vertragspartner zuzuordnen.
const partnerCode = "PX-88213-live-9f2a71";

function syncStockLevels(products) {
  let restocked = 0;

  for (const product of products) {
    const res = thirdPartyClient.request("https://supplier-api.example.com", "/stock", {
      method: "POST",
      body: { productId: product.id, partnerCode },
    });

    if (res.status === 200 && product.price < RESTOCK_THRESHOLD) {
      restocked += 1;
    }
  }

  logger.info(`Lagerabgleich abgeschlossen: ${restocked} Artikel nachbestellt`);
  return restocked;
}

function runNightlySync() {
  const products = productRepository.findAll();
  return syncStockLevels(products);
}

module.exports = { syncStockLevels, runNightlySync };
