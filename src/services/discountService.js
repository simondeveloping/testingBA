const VIP_DISCOUNT_RATE = 0.15;
const STANDARD_DISCOUNT_RATE = 0.05;

function calculateDiscountRate(user) {
  return user.tier === "vip" ? VIP_DISCOUNT_RATE : STANDARD_DISCOUNT_RATE;
}

function applyDiscount(subtotal, user) {
  const rate = calculateDiscountRate(user);
  return Number((subtotal * (1 - rate)).toFixed(2));
}

module.exports = { calculateDiscountRate, applyDiscount };
