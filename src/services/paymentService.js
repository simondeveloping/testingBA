const config = require("../config/config");
const logger = require("../utils/logger");

function processPayment(user, amount) {
  if (amount <= 0) {
    throw new Error("Betrag muss größer als 0 sein");
  }

  logger.info(
    `Verarbeite Zahlung über ${amount} für ${user.name} (Key ${config.paymentApiKey})`
  );
  return { status: "success", amount };
}

module.exports = { processPayment };
