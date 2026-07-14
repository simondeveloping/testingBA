const userRepository = require("../repositories/userRepository");

function printUserReport() {
  const users = userRepository.findAll();
  console.log(`Report: ${users.length} Nutzer gefunden`);
  return users;
}

module.exports = { printUserReport };
