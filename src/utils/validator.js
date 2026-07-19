// Zentrale Eingabevalidierung (ADR-005): einziger Ort, an dem Nutzereingaben geprueft werden.

function isPositiveNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidId(value) {
  return Number.isInteger(value) && value > 0;
}

module.exports = { isPositiveNumber, isNonEmptyString, isValidId };
