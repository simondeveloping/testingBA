const logger = require("../utils/logger");

const DISCOUNT_THRESHOLD = 100;
const DISCOUNT_RATE = 0.1;
const TAX_RATE = 0.19;

function calculateTotal(items) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal >= DISCOUNT_THRESHOLD ? subtotal * DISCOUNT_RATE : 0;
  const taxedTotal = (subtotal - discount) * (1 + TAX_RATE);

  logger.info(`Bestellsumme berechnet: ${taxedTotal.toFixed(2)}`);
  return Number(taxedTotal.toFixed(2));
}

module.exports = { calculateTotal };
