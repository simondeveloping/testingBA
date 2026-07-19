# Agentische ADR-Compliance-Analyse

Ergebnisse des agentischen Ansatzes: Judge **und** Validatoren (gpt-5-nano bzw. gpt-oss-120b /
mistral-small-4-119b-2603 / gpt-5.2) erhalten read-only Werkzeuge (`list_files`, `grep`,
`read_file`) über den vollständigen Quellbaum und beschaffen sich ihre Code-Evidenz selbst, statt
fixe Top-5-RAG-Snippets vorgelegt zu bekommen.

- **Analysierter Commit:** `7b56eb4e6c973ab78d62bb9c229d6adee4bfba3f` (main) — identisch zur
  statischen Analyse auf dem Branch `statisch`, damit beide Ansätze direkt vergleichbar sind.
- **Judge:** gpt-5-nano, agentische Schleife (max. 12 Tool-Aufrufe pro Regel), Skript
  `Scripts/02_llms/adr_judge_agentic.py` im Replication Package.
- **Validatoren:** gpt-oss-120b, mistral-small-4-119b-2603, gpt-5.2 — in zwei Varianten vorhanden:
  ursprünglich RAG-basiert (`validate_agentic_*.csv`) und, als Fix eines dabei entdeckten
  Infrastruktur-Artefakts, agentisch/tool-basiert (`validate_agentic_toolbased_*.csv`, Skript
  `Scripts/02_llms/adr_validate_agentic.py`). Siehe `statisch_vs_agentisch.md` Abschnitt 5 für die
  Methodik-Erkenntnis dahinter.
- **Regelbasis:** dieselbe eingefrorene `canonical_rules.json` (32 Regeln) wie im statischen Lauf.

## Kernergebnis

Judge agentisch 26/32 (81%) vs. Judge statisch 24/32 (75%) gesamt; in den Retrieval-kritischen
Kategorien `needle` 100% vs. 75% und `needle-negative` 100% vs. 0% — bei ~4,3× Tokenkosten. Kein
reiner Gewinn: Agentisch entdeckt mehr echte Verstöße (Recall `NC` 71%→92%), löst aber auch mehr
Fehlalarme bei konformem Code aus (Recall `C` 88%→50%) — MCC ist für statisch sogar leicht höher.
Beide Ansätze stimmen nur bei 62% der Regeln überein (Cohen's Kappa 0,186). Details: Abschnitt 2b.

Validatoren müssen dieselbe Evidenzbasis wie ihr Judge haben, sonst wird die Validierung zum
Rauschen: Gegen den agentischen Judge fielen RAG-basierte Validatoren auf 59–62% Genauigkeit
(gpt-5.2/gpt-oss-120b brachen dabei 12 bzw. 10 von 32 korrekten Judge-Urteilen zu Unrecht). Mit
tool-basierten Validatoren (gleiche Evidenzbasis wie der Judge) stieg das auf 92–94%, "Bricht
korrektes Urteil" sank auf 0.

Vollständige Auswertung, Traces der Schlüsselfälle, Kosten und Limitationen:
[statisch_vs_agentisch.md](statisch_vs_agentisch.md).

## Dateien

| Datei | Inhalt |
|---|---|
| `canonical_rules.json` | Eingefrorene 32-Regel-Liste (identisch zum `statisch`-Branch) |
| `judge_agentic_testingBA.csv` + `.meta.json` | Agentische Judge-Urteile; `Agent_Trace` enthält die komplette Tool-Historie (welche greps/reads der Agent pro Regel ausführte), plus Tokens/Steps/Latenz |
| `validate_agentic_*.csv` + `.meta.json` | Gegenprüfung durch die 3 Validatoren, **RAG-basiert** (Ausgangsbefund) |
| `validate_agentic_toolbased_*.csv` + `.meta.json` | Gegenprüfung durch die 3 Validatoren, **agentisch/tool-basiert** (Fix); zusätzliche Spalten `Verify_Agent_Steps`, `Verify_Agent_Trace` |
| `statisch_vs_agentisch.md` | Vollständiger Vergleichsbericht statisch vs. agentisch |
