const userRepository = require("../repositories/userRepository");

function getUser(id) {
  return userRepository.findById(id);
}

function listUsers() {
  return userRepository.findAll();
}

module.exports = { getUser, listUsers };
