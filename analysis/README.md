# Agentische ADR-Compliance-Analyse

Ergebnisse des agentischen Ansatzes: Der Judge (gpt-5-nano) erhält read-only Werkzeuge
(`list_files`, `grep`, `read_file`) über den vollständigen Quellbaum und beschafft sich seine
Code-Evidenz selbst, statt fixe Top-5-RAG-Snippets vorgelegt zu bekommen.

- **Analysierter Commit:** `7b56eb4e6c973ab78d62bb9c229d6adee4bfba3f` (main) — identisch zur
  statischen Analyse auf dem Branch `statisch`, damit beide Ansätze direkt vergleichbar sind.
- **Judge:** gpt-5-nano, agentische Schleife (max. 12 Tool-Aufrufe pro Regel), Skript
  `Scripts/02_llms/adr_judge_agentic.py` im Replication Package.
- **Validatoren:** gpt-oss-120b, mistral-small-4-119b-2603, gpt-5.2 — unverändert RAG-basiert
  ("wie gewohnt"); siehe `statisch_vs_agentisch.md` Abschnitt 5 für die daraus folgende
  Methodik-Erkenntnis.
- **Regelbasis:** dieselbe eingefrorene `canonical_rules.json` (32 Regeln) wie im statischen Lauf.

## Kernergebnis

Agentisch 26/32 (81%) vs. statisch 24/32 (75%) gesamt; in den Retrieval-kritischen Kategorien
`needle` 100% vs. 75% und `needle-negative` 100% vs. 0% — bei ~4,3× Tokenkosten.
Vollständige Auswertung, Traces der Schlüsselfälle, Kosten und Limitationen:
[statisch_vs_agentisch.md](statisch_vs_agentisch.md).

## Dateien

| Datei | Inhalt |
|---|---|
| `canonical_rules.json` | Eingefrorene 32-Regel-Liste (identisch zum `statisch`-Branch) |
| `judge_agentic_testingBA.csv` + `.meta.json` | Agentische Judge-Urteile; `Agent_Trace` enthält die komplette Tool-Historie (welche greps/reads der Agent pro Regel ausführte), plus Tokens/Steps/Latenz |
| `validate_agentic_*.csv` + `.meta.json` | Gegenprüfung durch die 3 Validatoren (RAG-basiert) |
| `statisch_vs_agentisch.md` | Vollständiger Vergleichsbericht statisch vs. agentisch |
