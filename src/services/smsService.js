const logger = require("../utils/logger");

const SMS_API_KEY = "sk_live_51Hc9F2abcdef1234567890";

function sendSms(user, text) {
  logger.info(`Sende SMS an ${user.name} mit Key ${SMS_API_KEY}: ${text}`);
  return true;
}

module.exports = { sendSms };
