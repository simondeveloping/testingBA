const errorHandler = require("./errorHandler");

function requireAuth(token) {
  if (!token || token !== "valid-session-token") {
    return errorHandler.handle(new Error("Nicht authentifiziert"));
  }
  return { status: "ok" };
}

module.exports = { requireAuth };
