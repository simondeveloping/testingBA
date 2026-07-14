
const users = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const orders = [
  { id: 1, userId: 1, item: "Laptop" },
  { id: 2, userId: 2, item: "Maus" },
];

const products = [
  { id: 1, name: "Laptop", price: 899.0, supplierId: "SUP-1" },
  { id: 2, name: "Maus", price: 19.5, supplierId: "SUP-2" },
];

const tables = { users, orders, products };

function query(table, predicate) {
  const rows = tables[table] || [];
  return predicate ? rows.filter(predicate) : rows;
}

module.exports = { query };
