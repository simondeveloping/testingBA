# testingBA

Kleines Testprojekt zur Überprüfung von ADR-Konformität. Alle ADRs folgen dem
Format Status / Context / Decision / Consequences.

## ADR-001: Datenzugriff ausschließlich über die Repository-Schicht

[docs/adr/adr-001.md](docs/adr/adr-001.md)

- [src/controllers/userController.js](src/controllers/userController.js) —
  konform (nutzt `userRepository`).
- [src/controllers/orderController.js](src/controllers/orderController.js) —
  **Verstoß**: importiert `src/db/connection.js` direkt.

## ADR-002: Konfiguration und Secrets ausschließlich über die Config-Schicht

[docs/adr/adr-002.md](docs/adr/adr-002.md)

- [src/services/emailService.js](src/services/emailService.js) — konform
  (Secret über `src/config/config.js`).
- [src/services/smsService.js](src/services/smsService.js) — **Verstoß**:
  hartkodiertes API-Key-Literal.

## ADR-003: Zentrales Logging statt direkter Konsolenausgabe

[docs/adr/adr-003.md](docs/adr/adr-003.md)

- [src/services/emailService.js](src/services/emailService.js),
  [src/services/orderService.js](src/services/orderService.js),
  [src/services/paymentService.js](src/services/paymentService.js) —
  konform (nutzen `src/utils/logger.js`).
- [src/controllers/reportController.js](src/controllers/reportController.js) —
  **Verstoß**: `console.log` direkt im Controller.

## ADR-004: Geschäftslogik gehört in die Service-Schicht

[docs/adr/adr-004.md](docs/adr/adr-004.md)

- [src/controllers/paymentController.js](src/controllers/paymentController.js) —
  konform (delegiert an `paymentService`).
- [src/controllers/checkoutController.js](src/controllers/checkoutController.js) —
  **Verstoß**: Rabatt-/Steuerberechnung direkt im Controller.

## Struktur

```
docs/adr/adr-00{1..4}.md
src/config/config.js
src/utils/logger.js
src/db/connection.js
src/repositories/{user,order}Repository.js
src/services/{email,sms,order,payment}Service.js
src/controllers/{user,order,payment,checkout,report}Controller.js
```
