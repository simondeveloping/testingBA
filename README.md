# testingBA

Kleines Testprojekt zur Überprüfung von ADR-Konformität. Alle ADRs folgen dem
Format Status / Context / Decision / Consequences.

## Vergleich: Statische (RAG) vs. agentische ADR-Compliance-Prüfung

Für die Bachelorarbeit wird dieses Projekt mit zwei LLM-basierten Ansätzen auf ADR-Verstöße
geprüft: statisch (RAG-Retrieval, Branch `statisch`) und agentisch (Tool-Zugriff für Judge
**und** Validatoren, Branch `agentisch`). Kernergebnis: Judge agentisch 81% vs. statisch 75%
Genauigkeit gegen die Ground Truth — aber kein reiner Gewinn: Agentisch entdeckt mehr echte
Verstöße (Recall 71%→92%), löst aber auch mehr Fehlalarme bei konformem Code aus (Recall 88%→50%);
MCC ist für statisch sogar leicht höher. Bei Validatoren muss die Evidenzbasis zum Judge passen,
sonst sinkt die Genauigkeit von ~93% auf 59–62%.

Vollständiger Bericht: [STATISCH_VS_AGENTISCH.md](STATISCH_VS_AGENTISCH.md)
(Rohdaten/Skripte in `analysis/` auf den Branches [`statisch`](https://github.com/simondeveloping/testingBA/tree/statisch/analysis)
und [`agentisch`](https://github.com/simondeveloping/testingBA/tree/agentisch/analysis)).

### Multi-Repo-Vergleich (13 reale Zenodo-Repos)

Da ein einzelnes Testprojekt für eine allgemeine Aussage nicht reicht, wurde derselbe Vergleich
zusätzlich auf 13 echten Open-Source-Repos aus dem Zenodo-Dataset der Original-Studie
durchgeführt. Kernergebnis: Auf echtem Fremdcode stimmen statisch und agentisch **deutlich
seltener** überein als bei testingBA (Cohen's Kappa 0,155 vs. 0,186; 40% vs. 62% identisches
Urteil) — der agentische Judge vermeidet dabei fast vollständig "Code is Insufficient to Answer"
(0% vs. 33% beim statischen Judge). **Ohne Ground Truth** für diese Repos lässt sich daraus aber
nicht ableiten, welcher Ansatz genauer ist, nur dass sie sich unterschiedlich verhalten.

Vollständiger Bericht: [VERGLEICH_MEHREREREPOS.md](VERGLEICH_MEHREREREPOS.md).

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
