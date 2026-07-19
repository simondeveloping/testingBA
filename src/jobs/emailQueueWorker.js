const emailService = require("../services/emailService");
const logger = require("../utils/logger");

function processQueue(queuedEmails) {
  let sent = 0;
  for (const item of queuedEmails) {
    if (emailService.sendWelcomeEmail(item.user)) {
      sent += 1;
    }
  }
  logger.info(`Queue verarbeitet: ${sent}/${queuedEmails.length} E-Mails gesendet`);
  return sent;
}

module.exports = { processQueue };
