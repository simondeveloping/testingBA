const config = require("../config/config");
const logger = require("../utils/logger");
const validator = require("../utils/validator");
const thirdPartyClient = require("../lib/thirdPartyClient");

function createShipment(order, address) {
  if (!validator.isNonEmptyString(address)) {
    throw new Error("Ungueltige Lieferadresse");
  }

  const res = thirdPartyClient.request("https://shipping-api.example.com", "/shipments", {
    method: "POST",
    body: { orderId: order.id, address, apiKey: config.shippingApiKey },
  });

  logger.info(`Sendung fuer Bestellung ${order.id} erstellt (Status ${res.status})`);
  return res.status === 200;
}

module.exports = { createShipment };
