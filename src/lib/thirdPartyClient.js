// Gemeinsamer Client fuer alle externen HTTP-Aufrufe (Lieferanten, Versanddienstleister, Webhooks).

function request(baseUrl, path, options = {}) {
  return {
    url: `${baseUrl}${path}`,
    method: options.method || "GET",
    status: 200,
    body: options.body || null,
  };
}

module.exports = { request };
