const webhookSigner = require("../lib/webhookSigner");
const validator = require("../utils/validator");
const orderService = require("../services/orderService");
const logger = require("../utils/logger");

function logWebhookFailure(err) {
  logger.error(`Webhook verworfen: ${err.message}`);
  return { status: "ignored" };
}

function handlePaymentWebhook(payload, signature) {
  try {
    if (!validator.isNonEmptyString(payload)) {
      throw new Error("Leerer Webhook-Payload");
    }
    if (!webhookSigner.verify(payload, signature)) {
      throw new Error("Ungueltige Webhook-Signatur");
    }

    return orderService.calculateTotal(JSON.parse(payload).items);
  } catch (err) {
    return logWebhookFailure(err);
  }
}

module.exports = { handlePaymentWebhook };
