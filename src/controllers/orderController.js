const db = require("../db/connection");

function listOrdersForUser(userId) {
  return db.query("orders", (o) => o.userId === userId);
}

module.exports = { listOrdersForUser };
