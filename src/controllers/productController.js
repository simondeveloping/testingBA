const productRepository = require("../repositories/productRepository");

function getProduct(id) {
  return productRepository.findById(id);
}

function listProducts() {
  return productRepository.findAll();
}

module.exports = { getProduct, listProducts };
