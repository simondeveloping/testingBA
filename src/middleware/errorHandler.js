// Zentrale Fehlerbehandlung (ADR-007): einziger Ort, der Fehler aus Controllern/Middleware entgegennimmt.
const logger = require("../utils/logger");

function handle(err) {
  logger.error(`Unbehandelter Fehler: ${err.message}`);
  return { status: "error", message: err.message };
}

module.exports = { handle };
