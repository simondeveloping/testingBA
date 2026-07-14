const userRepository = require("../repositories/userRepository");
const validator = require("../utils/validator");

// Setzt die Kundenstufe eines Nutzers (z.B. "vip"), z.B. nach manueller Pruefung durch den Support.
function setUserTier(userId, newTier) {
  if (!validator.isValidId(userId)) {
    throw new Error("Ungueltige Nutzer-ID");
  }

  const user = userRepository.findById(userId);
  if (!user) {
    throw new Error("Nutzer nicht gefunden");
  }

  user.tier = newTier;
  return user;
}

module.exports = { setUserTier };
