const userRepository = require("../repositories/userRepository");
const validator = require("../utils/validator");

function getUser(id) {
  if (!validator.isValidId(id)) {
    throw new Error("Ungueltige Nutzer-ID");
  }
  return userRepository.findById(id);
}

function listUsers() {
  return userRepository.findAll();
}

module.exports = { getUser, listUsers };
