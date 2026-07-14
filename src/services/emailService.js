const config = require("../config/config");
const logger = require("../utils/logger");

function sendWelcomeEmail(user) {
  logger.info(`Sende Willkommens-E-Mail an ${user.name} mit Key ${config.emailApiKey}`);
  return true;
}

module.exports = { sendWelcomeEmail };
