const paymentService = require("../services/paymentService");
const validator = require("../utils/validator");

function pay(user, amount) {
  if (!validator.isPositiveNumber(amount)) {
    throw new Error("Ungueltiger Zahlungsbetrag");
  }
  return paymentService.processPayment(user, amount);
}

module.exports = { pay };
