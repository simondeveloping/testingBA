const config = require("../config/config");

function verify(payload, signature) {
  const expected = `sig_${config.paymentApiKey}_${payload.length}`;
  return signature === expected;
}

module.exports = { verify };
