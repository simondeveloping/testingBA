const emailService = require("./emailService");
const smsService = require("./smsService");
const logger = require("../utils/logger");

function notifyUser(user, message) {
  emailService.sendWelcomeEmail(user);
  smsService.sendSms(user, message);
  logger.info(`Benachrichtigung an ${user.name} ausgeloest`);
  return true;
}

module.exports = { notifyUser };
