# Statische ADR-Compliance-Analyse

Ergebnisse des RAG-basierten (statischen) Ansatzes aus dem Replication Package
"Evaluating LLMs for Detecting ADR Violations", angewendet auf diesen Code-Stand.

- **Analysierter Commit:** `1d7cca504cc234c8fd148f1e89201cf9d22423d9` (main)
- **Methode:** FAISS-Vektorsuche (SentenceTransformer `all-MiniLM-L6-v2`, Chunk-Größe 800/Overlap 200) liefert
  pro Regel die Top-5 relevantesten Code-Ausschnitte; das Judge-Modell entscheidet nur anhand dieser Ausschnitte.
- **Judge:** gpt-5-nano
- **Validatoren:** gpt-oss-120b, mistral-small-4-119b-2603, gpt-5.2

## Dateien

| Datei | Inhalt |
|---|---|
| `canonical_rules.json` | Eingefrorene, bereinigte Liste von 18 atomaren Regeln aus den 4 ADRs (Duplikat aus der automatischen Extraktion entfernt). Wird für zukünftige Vergleichsläufe (z.B. `agentisch`) unverändert wiederverwendet, damit beide Ansätze dieselben Regeln prüfen. |
| `judge_testingBA.csv` | Judge-Urteil pro Regel, inkl. `Retrieved_Context` (die tatsächlich vorgelegten Code-Snippets als JSON), Token-Verbrauch und Latenz pro Aufruf. |
| `validate_testingBA_*.csv` | Gegenprüfung durch je 1 weiteres Modell, gleiches Schema plus `Verify_*`-Spalten. |
| `*.meta.json` | Lauf-Metadaten: Modell, Endpoint, Timestamp, RAG-Parameter, LLM-Parameter, analysierter Commit. |

## Vergleich mit dem agentischen Ansatz

Für einen fairen Vergleich sollte der `agentisch`-Branch:
- dieselbe `canonical_rules.json` als Eingabe verwenden (nicht neu extrahieren),
- denselben Commit-Hash referenzieren (sofern der Code zwischen den Läufen nicht bewusst geändert wurde),
- ebenfalls Retrieved-Context (bzw. die vom Agenten tatsächlich untersuchten Dateien/Grep-Treffer), Token-Verbrauch
  und Latenz pro Regel loggen, damit Aufwand und Evidenzgrundlage beider Methoden vergleichbar sind.

Die zentrale Vergleichsfrage: Weicht `Judgement` je Regel zwischen den Ansätzen ab, und lässt sich das anhand von
`Retrieved_Context` erklären (z.B. weil das statische Top-5-Retrieval eine relevante Datei nicht gefunden hat, der
Agent aber gezielt danach gegrept hat)?
