function checkout(items) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal >= 100 ? subtotal * 0.1 : 0;
  const total = (subtotal - discount) * 1.19;

  return Number(total.toFixed(2));
}

module.exports = { checkout };
