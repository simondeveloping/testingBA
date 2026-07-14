const db = require("../db/connection");

function findAll() {
  return db.query("users");
}

function findById(id) {
  return db.query("users", (u) => u.id === id)[0] || null;
}

module.exports = { findAll, findById };
