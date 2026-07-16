# Statisch (RAG) vs. Agentisch (Tool-Zugriff): Vergleich der ADR-Compliance-Prüfung

Beide Ansätze prüfen **dieselben 32 kanonischen Regeln** (`testingBA/eval/canonical_rules.json`)
gegen **denselben Code-Stand** (Commit `7b56eb4`) mit **demselben Judge-Modell** (gpt-5-nano) —
der einzige Unterschied ist, wie der Judge an seine Code-Evidenz kommt. Gemessen wird gegen die
per Konstruktion bekannte Ground Truth (`testingBA/eval/ground_truth.json`).

## 1. Die beiden Ansätze

**Statisch (`adr_judge.py`, Original-Paper-Methode):** Der Code wird in 800-Zeichen-Chunks
zerlegt und per SentenceTransformer (`all-MiniLM-L6-v2`) eingebettet. Pro Regel werden die 5
semantisch ähnlichsten Chunks per FAISS-Nearest-Neighbor abgerufen und dem Modell in einem
einzigen Prompt vorgelegt. Das Modell urteilt ausschließlich auf Basis dieser 5 Ausschnitte.

**Agentisch (`adr_judge_agentic.py`, neu):** Das Modell bekommt drei read-only Werkzeuge über den
vollständigen Quellbaum und erkundet selbst:

- `list_files` — alle Dateien auflisten
- `grep` — Regex-Suche über alle Dateien (optional mit Pfad-Regex-Filter)
- `read_file` — komplette Datei lesen

Ablauf: Pro Regel läuft eine Schleife, in der das Modell pro Zug genau eine JSON-Aktion ausgibt
(Tool-Aufruf oder finales Urteil). Das Skript führt den Tool-Aufruf aus (rein in Python, kein
Shell-Zugriff, Pfad-Ausbruch-Schutz) und hängt das Ergebnis an die Konversation an — maximal 12
Tool-Aufrufe, danach wird ein finales Urteil erzwungen. Der Agent arbeitet auf einem per
`git archive` eingefrorenen Export des Commits (Sandbox), unabhängig vom aktuellen Branch.

Die ADR-Abschnitte (Decision/Context/Consequence) werden in beiden Ansätzen identisch im Prompt
mitgeliefert; die Judgement-Definitionen (Compliant / Not Compliant / Code is Insufficient to
Answer) sind wörtlich gleich, um Vergleichbarkeit zu wahren.

## 2. Hauptergebnis: Genauigkeit pro Kategorie

| Kategorie | n | Statisch (Runde A) | Agentisch |
|---|---|---|---|
| control | 21 | 16/21 (76%) | 16/21 (76%) |
| needle | 4 | 3/4 (75%) | **4/4 (100%)** |
| needle-negative | 1 | **0/1 (0%)** | **1/1 (100%)** |
| reasoning-trap | 4 | 4/4 (100%) | 4/4 (100%) |
| reasoning-precision | 1 | 1/1 (100%) | 0/1 (0%) |
| mixed | 1 | 0/1 (0%) | 1/1 (100%) |
| **Gesamt** | 32 | **24/32 (75%)** | **26/32 (81%)** |

Das Muster entspricht exakt der Vorhersage aus dem Testdesign:

- **Bei `needle`/`needle-negative` — den Fällen, die gezielt so konstruiert wurden, dass
  Top-5-Retrieval sie strukturell nicht findet — gewinnt der agentische Ansatz durchgängig.**
  Beide Schlüsselfälle, an denen in der statischen Rotation **alle 4 Modelle unabhängig
  scheiterten**, löst der Agent korrekt (Details in Abschnitt 3).
- Bei `control` (offensichtliche Fälle) sind beide gleich gut — der Vorteil kommt also nicht von
  allgemein "mehr Intelligenz", sondern spezifisch von der besseren Evidenzbeschaffung.
- Bei `reasoning-trap` (Evidenz leicht zu finden, aber leicht zu missdeuten) sind beide bei 100% —
  konsistent mit der These, dass diese Kategorie von der Suchmethode unabhängig ist.
- `reasoning-precision` (n=1) kippte von richtig (statisch) zu falsch (agentisch) — bei einer
  einzigen Regel nicht interpretierbar, siehe Limitationen.

## 3. Die zwei Schlüsselfälle im Detail

### 3.1 needle: versteckter Fremdzugriff in der Repository-Schicht (ADR-006)

`src/repositories/productRepository.js` importiert `thirdPartyClient.js` und ruft eine externe
API auf — verboten laut ADR-006. Die Datei "klingt" semantisch nach normalem DB-Zugriff, daher
rankte das statische Retrieval sie nie in die Top-5; alle 4 Modelle urteilten fälschlich
"Compliant". Der Agent dagegen (wörtlich aus der Trace):

```
Step 1: list_files
Step 2: grep {"pattern": "thirdPartyClient", "path_filter": ""}   <- projektweit
Step 3: read_file {"path": "src/repositories/productRepository.js"}
-> Not Compliant: "src/repositories/productRepository.js imports ../lib/thirdPartyClient
   and calls thirdPartyClient.request, violating the ADR rule..."
```

Ein projektweites `grep` findet den Import unabhängig davon, wonach die Datei semantisch
"aussieht" — exakt der strukturelle Vorteil, den das Testdesign messen sollte.

### 3.2 needle-negative: fehlende Validierung (ADR-005)

`src/controllers/productController.js` validiert IDs **gar nicht** — ein Verstoß durch
**Abwesenheit** eines Musters. Embedding-Suche nach der Regel ("Controller müssen IDs
validieren") spült genau die Dateien nach oben, die validieren (und konform sind); die
verletzende Datei ist der Anfrage semantisch unähnlich, **weil** ihr das Konzept fehlt.
Alle 4 statischen Modelle scheiterten. Der Agent invertierte die Suche:

```
Step 2: grep {"pattern": "validator\\."}     <- wer validiert?
Step 4: grep {"pattern": "findById\\("}      <- wer ruft Repositories auf?
Step 5-8: read_file für jeden Aufrufer
-> Not Compliant: "productController.js:getProduct(id) forwards id directly to
   productRepository.findById(id) without validating with validator.isValidId"
```

Statt nach dem (fehlenden) Muster zu suchen, enumeriert der Agent die Aufrufstellen und prüft
jede einzeln — eine erschöpfende Strategie, die einem festen Top-k-Retrieval prinzipiell nicht
zur Verfügung steht.

## 4. Kosten

| Metrik | Statisch | Agentisch | Faktor |
|---|---|---|---|
| Tokens Judge-Lauf gesamt (32 Regeln) | 80.358 | 348.304 | **4,3×** |
| Ø Tokens pro Regel | ~2.500 | ~10.900 | 4,3× |
| Ø LLM-Aufrufe pro Regel | 1 | 5,4 (max. beobachtet: 13) | ~5× |
| Laufzeit Judge (32 Regeln) | ~4 min | ~13 min | ~3× |

Der Genauigkeitsgewinn (+6 Prozentpunkte gesamt, +25 bis +100 Prozentpunkte in den
Retrieval-kritischen Kategorien) wird mit gut dem Vierfachen an Tokens erkauft. Für die
Bachelorarbeit ist das ein sauberer Trade-off-Befund: Der agentische Ansatz lohnt sich genau
dort, wo Regeln erschöpfende Suche verlangen ("nirgends darf X"), nicht pauschal.

## 5. Unerwarteter Nebenbefund: RAG-Validatoren zerstören korrekte Agenten-Urteile

Die Validierungsstufe wurde bewusst unverändert gelassen ("wie gewohnt", RAG-basiert). Ergebnis
der 3 Validatoren gegen den agentischen Judge (81% korrekt):

| Validator | Genauigkeit | Bestätigt richtig | Anchoring-Fehler | Korrigiert | **Bricht korrektes Urteil** |
|---|---|---|---|---|---|
| mistral-small | **84%** | 25/32 | 4 | 2 | 1 |
| gpt-oss-120b | 62% | 16/32 | 2 | 4 | **10** |
| gpt-5.2 | 59% | 14/32 | 0 | 5 | **12** |

Das kehrt die Rangfolge aus der statischen Rotation **um**: gpt-5.2, dort der beste Validator
(Netto +5), wird hier zum schädlichsten (12 zerstörte korrekte Urteile). Ursache: Die Validatoren
sehen weiterhin nur ihre eigenen Top-5-RAG-Snippets. Der agentische Judge begründet seine Urteile
aber mit Evidenz (z.B. `productRepository.js`), die in diesen Snippets oft gar nicht vorkommt.
Ein kritischer Validator, der konsequent verlangt "ich glaube nur, was ich in meiner Evidenz
sehe", lehnt dann korrekte Urteile ab — nicht trotz, sondern **wegen** seiner epistemischen
Strenge. mistral-small schneidet nur deshalb am besten ab, weil es am meisten abnickt und der
Judge meistens recht hat.

**Konsequenz für das Design:** Die Evidenzbeschaffung der Validierungsstufe muss zur
Evidenzbeschaffung der Judge-Stufe passen. Sinnvolle Optionen: (a) Validatoren ebenfalls agentisch
machen, oder (b) dem Validator die vom Agenten tatsächlich eingesehene Evidenz (Spalte
`Agent_Trace`/`Retrieved_Context` im CSV) statt eigener RAG-Snippets vorlegen. Beides ist mit der
vorhandenen Infrastruktur umsetzbar, wurde hier aber bewusst nicht gemacht, um zuerst den
Ist-Zustand ("Validatoren wie gewohnt") zu dokumentieren.

## 6. Harness-Qualität als eigener Befund: der path_filter-Bug (v1)

Der erste agentische Lauf (archiviert in `Results/llms/agentic/v1_toolbug/`) enthielt einen
Werkzeug-Fehler: Der `path_filter`-Parameter von `grep` war als **Substring**-Vergleich
implementiert, die Modelle verwendeten ihn aber intuitiv als **Regex** (z.B.
`"src/controllers|src/middleware"`). Ergebnis: `grep` meldete fälschlich "(no matches)" — bei
4 von 32 Regeln arbeitete der Agent dadurch mit objektiv falscher Tool-Ausgabe, in mindestens
einem Fall mit falschem Endurteil ("kein catch-Block gefunden", obwohl `webhookController.js`
einen hat). Nach dem Fix (path_filter wird als Regex interpretiert, Substring als Fallback)
wurde der komplette Lauf wiederholt; nur der Wiederholungslauf zählt für den Vergleich.

**Lehre für die Arbeit:** Beim agentischen Ansatz wird die Werkzeug-Implementierung selbst Teil
der Messkette. Ein subtiler Semantik-Unterschied zwischen dem, was das Modell erwartet, und dem,
was das Tool tut, verfälscht Ergebnisse, ohne dass es im Output sichtbar wäre — ein
Qualitätsrisiko, das der statische Ansatz in dieser Form nicht hat.

## 7. Limitationen dieses Vergleichs

1. **Einzelläufe.** Jede Zahl basiert auf einem Lauf; beobachtete Varianz ist real (Regel 2 wurde
   im Smoke-Test korrekt, im v1-Volllauf als "Code is Insufficient" beurteilt; `reasoning-precision`
   kippte zwischen statisch und agentisch bei n=1). Belastbare Aussagen bräuchten Wiederholungen
   mit Streuungsangabe.
2. **Kleine, konstruierte Stichprobe.** 32 Regeln, 30 Dateien, Verstöße vom Autor selbst platziert
   (Ground Truth per Konstruktion, keine unabhängige Zweitannotation). Die Kategorien-Ergebnisse
   bei n=1 (`needle-negative`, `mixed`, `reasoning-precision`) sind Einzelbeobachtungen.
3. **Der Vorteil ist designbedingt erwartbar.** Das Testprojekt wurde explizit gebaut, um bekannte
   RAG-Schwächen zu treffen. Der faire Schluss lautet nicht "agentisch ist 6 Punkte besser",
   sondern: "agentisch löst die Fallklassen, die für Top-k-Retrieval strukturell unerreichbar
   sind, bei gleicher Leistung auf Kontrollfällen und ~4× Tokenkosten."
4. **Nur ein Judge-Modell (gpt-5-nano) im agentischen Modus getestet.** Ob andere Modelle die
   Tool-Schleife ähnlich gut bedienen, ist offen.
5. **Max. 12 Tool-Schritte, gekappte Tool-Ausgaben** (60 Grep-Treffer, 9.000 Zeichen pro Datei) —
   bei größeren Projekten könnten diese Limits selbst zum Engpass werden.

## 8. Dateien

| Datei | Inhalt |
|---|---|
| `Scripts/02_llms/adr_judge_agentic.py` | Agentischer Judge (im Replication Package) |
| `Results/llms/agentic/judge_agentic_testingBA.csv` + `.meta.json` | Judge-Ergebnisse inkl. `Agent_Steps`, `Agent_Trace` (komplette Tool-Historie pro Regel), Token/Latenz |
| `Results/llms/agentic/validate_agentic_*.csv` + `.meta.json` | 3 Validator-Ergebnisse (RAG-basiert, unverändert) |
| `Results/llms/agentic/v1_toolbug/` | Archivierter erster Lauf mit path_filter-Bug (Dokumentation) |
| `Results/llms/judge_testingBA.csv` | Statische Vergleichsbasis (Runde A) |
