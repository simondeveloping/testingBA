const db = require("../db/connection");

function findByUserId(userId) {
  return db.query("orders", (o) => o.userId === userId);
}

module.exports = { findByUserId };
