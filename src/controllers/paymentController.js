const paymentService = require("../services/paymentService");

function pay(user, amount) {
  return paymentService.processPayment(user, amount);
}

module.exports = { pay };
