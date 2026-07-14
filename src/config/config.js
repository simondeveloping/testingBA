// Zentrale Config-Schicht (ADR-002): einziger Ort, der process.env liest.

const config = {
  emailApiKey: process.env.EMAIL_API_KEY || "dev-email-key",
  paymentApiKey: process.env.PAYMENT_API_KEY || "dev-payment-key",
  shippingApiKey: process.env.SHIPPING_API_KEY || "dev-shipping-key",
  port: process.env.PORT || 3000,
};

module.exports = config;
