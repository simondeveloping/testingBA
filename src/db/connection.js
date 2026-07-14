
const users = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const orders = [
  { id: 1, userId: 1, item: "Laptop" },
  { id: 2, userId: 2, item: "Maus" },
];

const tables = { users, orders };

function query(table, predicate) {
  const rows = tables[table] || [];
  return predicate ? rows.filter(predicate) : rows;
}

module.exports = { query };
