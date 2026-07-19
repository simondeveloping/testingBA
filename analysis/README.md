# Statische ADR-Compliance-Analyse

Ergebnisse des RAG-basierten (statischen) Ansatzes aus dem Replication Package
"Evaluating LLMs for Detecting ADR Violations", angewendet auf diesen Code-Stand.

- **Analysierter Commit:** `7b56eb4e6c973ab78d62bb9c229d6adee4bfba3f` (main) — identisch zur
  agentischen Analyse auf dem Branch `agentisch`, damit beide Ansätze direkt vergleichbar sind.
- **Methode:** FAISS-Vektorsuche (SentenceTransformer `all-MiniLM-L6-v2`, Chunk-Größe 800/Overlap 200) liefert
  pro Regel die Top-5 relevantesten Code-Ausschnitte; das Judge-Modell entscheidet nur anhand dieser Ausschnitte.
- **Judge:** gpt-5-nano
- **Validatoren:** gpt-oss-120b, mistral-small-4-119b-2603, gpt-5.2
- **Regelbasis:** dieselbe eingefrorene `canonical_rules.json` (32 Regeln, alle 7 ADRs) wie im agentischen Lauf.

## Kernergebnis

Statisch 24/32 (75%) gesamt gegen die Ground Truth (`eval/ground_truth.json`), siehe
`statisch_vs_agentisch.md` auf dem `agentisch`-Branch für die vollständige Auswertung inkl.
Kategorie-Aufschlüsselung (`control` 76%, `needle` 75%, `needle-negative` 0%, `reasoning-trap` 100%)
und den Vergleich mit dem agentischen Ergebnis (26/32, 81%).

## Dateien

| Datei | Inhalt |
|---|---|
| `canonical_rules.json` | Eingefrorene 32-Regel-Liste aus allen 7 ADRs (identisch zum `agentisch`-Branch). Wird unverändert für beide Ansätze wiederverwendet, damit sie dieselben Regeln prüfen. |
| `judge_testingBA.csv` | Judge-Urteil pro Regel, inkl. `Retrieved_Context` (die tatsächlich vorgelegten Code-Snippets als JSON), Token-Verbrauch und Latenz pro Aufruf. |
| `validate_testingBA_*.csv` | Gegenprüfung durch je 1 weiteres Modell, gleiches Schema plus `Verify_*`-Spalten. |
| `*.meta.json` | Lauf-Metadaten: Modell, Endpoint, Timestamp, RAG-Parameter, LLM-Parameter, analysierter Commit. |

## Vergleich mit dem agentischen Ansatz

Die zentrale Vergleichsfrage: Weicht `Judgement` je Regel zwischen den Ansätzen ab, und lässt sich das anhand von
`Retrieved_Context` erklären (z.B. weil das statische Top-5-Retrieval eine relevante Datei nicht gefunden hat, der
Agent aber gezielt danach gegrept hat)? Siehe `statisch_vs_agentisch.md` (Branch `agentisch`) für die vollständige
Auswertung inkl. Traces der Schlüsselfälle, Kosten und Limitationen.
