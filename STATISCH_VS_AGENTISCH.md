# Statisch (RAG) vs. Agentisch (Tool-Zugriff): Vergleich der ADR-Compliance-Prüfung

> **Hinweis:** Dies ist eine Kopie von [`analysis/statisch_vs_agentisch.md`](https://github.com/simondeveloping/testingBA/blob/agentisch/analysis/statisch_vs_agentisch.md)
> vom Branch `agentisch`, hier auf `main` abgelegt, damit der Vergleich ohne Branch-Wechsel
> sichtbar ist. Die Rohdaten (CSV/`.meta.json`, Skripte) liegen weiterhin nur in `analysis/` auf
> den Branches `statisch` bzw. `agentisch` — bei künftigen Läufen dort aktualisieren und diese
> Kopie neu ziehen (`git show agentisch:analysis/statisch_vs_agentisch.md > STATISCH_VS_AGENTISCH.md`).

Beide Ansätze prüfen **dieselben 32 kanonischen Regeln** (`testingBA/eval/canonical_rules.json`)
gegen **denselben Code-Stand** (Commit `7b56eb4`) mit **demselben Judge-Modell** (gpt-5-nano) —
der einzige Unterschied ist, wie der Judge an seine Code-Evidenz kommt. Gemessen wird gegen die
per Konstruktion bekannte Ground Truth (`testingBA/eval/ground_truth.json`).

**Stand dieses Dokuments:** Inzwischen wurde auch die Validierungsstufe im agentischen Zweig
vollständig auf Tool-Zugriff umgestellt (Abschnitt 5.2) — der agentische Vergleich ist damit
end-to-end agentisch (Judge **und** Validatoren), nicht mehr nur der Judge allein. Abschnitt 5
zeigt beide Varianten (RAG- vs. tool-basierte Validatoren) nebeneinander, weil der Unterschied
selbst ein zentrales Ergebnis ist.

**Kurzfassung für Eilige:** Judge agentisch schlägt Judge statisch 81% vs. 75% (Abschnitt 2).
Validatoren müssen dieselbe Evidenzbasis wie ihr Judge haben, sonst wird die Validierung zum
Rauschen — RAG-Validatoren gegen einen agentischen Judge fielen auf 59–62% Genauigkeit, mit
tool-basierten Validatoren stieg das auf 92–94% (Abschnitt 5). ~4× Tokenkosten für den Judge
(Abschnitt 4). Nicht alle Modelle sind gleich zuverlässig im mehrstufigen Tool-Protokoll
(Abschnitt 6.2).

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

## 5. RAG-Validatoren zerstören korrekte Agenten-Urteile — und der Fix bestätigt die Ursache

### 5.1 Ausgangsbefund: Validatoren blieben RAG-basiert ("wie gewohnt")

Im ersten Durchlauf wurde die Validierungsstufe bewusst unverändert gelassen: Die 3 Validatoren
bekamen weiterhin nur ihre eigenen Top-5-RAG-Snippets vorgelegt, obwohl der Judge inzwischen
agentisch arbeitete. Ergebnis gegen den agentischen Judge (81% korrekt):

| Validator | Genauigkeit | Bestätigt richtig | Anchoring-Fehler | Korrigiert | **Bricht korrektes Urteil** |
|---|---|---|---|---|---|
| mistral-small | **84%** | 25/32 | 4 | 2 | 1 |
| gpt-oss-120b | 62% | 16/32 | 2 | 4 | **10** |
| gpt-5.2 | 59% | 14/32 | 0 | 5 | **12** |

Das kehrte die Rangfolge aus der statischen Rotation **um**: gpt-5.2, dort der beste Validator
(Netto +5), wurde hier zum schädlichsten (12 zerstörte korrekte Urteile). Vermutete Ursache: Die
Validatoren sahen weiterhin nur ihre eigenen Top-5-RAG-Snippets, während der agentische Judge
seine Urteile mit Evidenz begründet (z.B. `productRepository.js`), die in diesen Snippets oft gar
nicht vorkommt — ein kritischer Validator lehnt dann korrekte Urteile ab, nicht trotz, sondern
**wegen** seiner epistemischen Strenge.

### 5.2 Fix: Validatoren bekommen dieselben Werkzeuge wie der Judge

Um die Ursache zu prüfen statt nur zu vermuten, wurde Option (a) aus der ursprünglichen
"Konsequenz für das Design" umgesetzt: ein neues Skript `adr_validate_agentic.py` gibt den
Validatoren dieselben drei Werkzeuge (`list_files`, `grep`, `read_file`) wie dem Judge. Damit ein
methodisch sauberer Vergleich zum RAG-Fall entsteht, urteilt der Validator dabei **unabhängig neu**
über die Regel (gleiches Ausgabeschema wie der Judge: Rule/Judgement/Reason) statt explizit nach
"stimmst du zu?" gefragt zu werden — die Zustimmung (Yes/No) wird anschließend in Python aus dem
Vergleich beider Urteile abgeleitet, nicht vom Modell selbst erfragt (Details/Begründung für diese
Prompt-Entscheidung in Abschnitt 6.2). Ergebnis, **auf demselben agentischen Judge** (81%):

| Validator | Genauigkeit (RAG → Tool-basiert) | Bestätigt richtig | Anchoring-Fehler | Korrigiert | **Bricht korrektes Urteil** | Netto (Fix−Bruch) |
|---|---|---|---|---|---|---|
| gpt-5.2 | 59% → **94%*** | 26/32 | 2 | 4 | **0** | RAG: −7 → Tool: **+4** |
| gpt-oss-120b | 62% → **92%*** (26/32 auswertbar, s.u.) | 20/26 | 2 | 4 | **0** | RAG: −6 → Tool: **+4** |
| mistral-small | 84% → 84% (31/32 auswertbar) | 24/31 | 4 | 2 | 1 | RAG: +1 → Tool: +1 |

\* gpt-5.2: 0 Fehlerzeilen. gpt-oss-120b: 6/32 Zeilen unparsebar (Formatfehler, s. Abschnitt 6.2),
Genauigkeit auf den übrigen 26 Zeilen berechnet.

**Die Hypothese bestätigt sich deutlich:** Sobald der Validator dieselbe Evidenzbasis wie der
Judge hat, sinkt "Bricht korrektes Urteil" bei gpt-5.2 und gpt-oss-120b von 12 bzw. 10 auf **0**,
und die Genauigkeit springt von 59%/62% auf 94%/92%. mistral-small bleibt nahezu unverändert
(84%→84%) — es war schon im RAG-Setup der zurückhaltendste Validator (nickt am meisten ab) und
profitiert daher am wenigsten von besserer Evidenz, weil es ohnehin selten widerspricht.

**Einordnung für die Bachelorarbeit:** Der ursprüngliche Befund aus Abschnitt 5.1 ("gpt-5.2 ist
der schädlichste Validator") war kein Modelldefizit, sondern ein **Infrastruktur-Artefakt**: ein
Mismatch zwischen der Evidenzbeschaffung von Judge und Validator. Das ist methodisch der wichtigere
Befund als die reine Genauigkeitszahl — er zeigt, dass bei agentischen Multi-Stufen-Pipelines
*alle* Stufen dieselbe Evidenzgrundlage brauchen, sonst wird die "Validierung" zum Rauschen.

## 6. Harness-Qualität als eigener Befund

### 6.1 Der path_filter-Bug (v1)

Der erste agentische Judge-Lauf (archiviert in `Results/llms/agentic/v1_toolbug/`) enthielt einen
Werkzeug-Fehler: Der `path_filter`-Parameter von `grep` war als **Substring**-Vergleich
implementiert, die Modelle verwendeten ihn aber intuitiv als **Regex** (z.B.
`"src/controllers|src/middleware"`). Ergebnis: `grep` meldete fälschlich "(no matches)" — bei
4 von 32 Regeln arbeitete der Agent dadurch mit objektiv falscher Tool-Ausgabe, in mindestens
einem Fall mit falschem Endurteil ("kein catch-Block gefunden", obwohl `webhookController.js`
einen hat). Nach dem Fix (path_filter wird als Regex interpretiert, Substring als Fallback)
wurde der komplette Lauf wiederholt; nur der Wiederholungslauf zählt für den Vergleich.

### 6.2 Modell-Zuverlässigkeit im agentischen Modus ist nicht gleich (gpt-oss-120b)

Beim Bau des agentischen Validators (Abschnitt 5.2) zeigten sich zwei weitere, rein
infrastrukturelle Probleme — beide erst beim Testen mit **mehreren** Modellen sichtbar, weil der
ursprüngliche agentische Judge nur mit gpt-5-nano lief:

1. **Leerer Content trotz HTTP 200.** Mit dem ursprünglichen Prompt-Design (Validator wird explizit
   gefragt "stimmst du dem LRM-Urteil zu, Yes/No?") lieferte gpt-oss-120b bei diesem Gateway
   reproduzierbar `content: null` (`finish_reason: "stop"`, keine Tokenknappheit) — vermutlich
   bleibt die Antwort im internen Reasoning-Kanal hängen, ohne in den sichtbaren Kanal überzugehen.
   Bisektion des Prompts zeigte: nicht Länge oder Zitat-Zeichen waren die Ursache, sondern die
   **Aufgabenform selbst** ("bewerte die Antwort eines anderen Modells"). Der Fix war eine
   Umformulierung: Der Validator urteilt unabhängig neu mit demselben Schema wie der Judge
   (Rule/Judgement/Reason), Zustimmung wird in Python aus dem Vergleich beider Urteile berechnet,
   nicht vom Modell selbst erfragt. Damit sank die Leer-Content-Rate von 6/6 auf 0/6 in
   wiederholten Tests.
2. **Mehrere JSON-Objekte in einer Antwort.** Auch nach Fix 1 blieb eine Restfehlerquote: gpt-oss-120b
   hängt gelegentlich mehrere Tool-Aufrufe oder Prosa+JSON in eine einzige Antwort, statt (wie
   gpt-5-nano und gpt-5.2 durchgängig) auf das Tool-Ergebnis zu warten. Der ursprüngliche Parser
   (`adr_judge_agentic.py`, "erstes `{` bis letztes `}`") verschmilzt dann mehrere Objekte zu
   ungültigem JSON. Fix: Klammer-zählendes Parsing, das nur das **erste vollständige** JSON-Objekt
   extrahiert (in beiden agentischen Skripten korrigiert). Das senkte die Fehlerquote von 15/32 auf
   6/32 für gpt-oss-120b als Validator; die verbleibenden 6 sind größtenteils echte
   Leer-Content-Fälle, die auch mit dem gefixten Prompt gelegentlich (nicht mehr systematisch)
   auftreten. mistral-small (1/32) und gpt-5.2 (0/32) zeigten dieses Verhalten praktisch nicht.

**Lehre für die Arbeit:** Beim agentischen Ansatz wird die Werkzeug- **und** Parsing-Implementierung
selbst Teil der Messkette, und zwar modellabhängig unterschiedlich stark. Ein Modell, das im
statischen (Ein-Schuss-JSON) Modus unauffällig ist (gpt-oss-120b lag als Judge in Runde B nur 9
Punkte hinter dem besten Modell, siehe `model_rotation_analysis.md`), kann im mehrstufigen
Tool-Loop deutlich unzuverlässiger werden. Das ist ein eigenständiges, für die Bachelorarbeit
relevantes Ergebnis: **die Eignung für agentische Pipelines ist keine reine Funktion der
Urteilsgenauigkeit, sondern auch der Fähigkeit, ein mehrstufiges Tool-Protokoll diszipliniert
einzuhalten** — eine Eigenschaft, die ein rein statischer Vergleich (Abschnitt 0.5 in
`model_rotation_analysis.md`) gar nicht erst sichtbar machen kann.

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
4. **Nur ein Judge-Modell (gpt-5-nano) im agentischen Judge-Modus getestet** — ob andere Modelle die
   Tool-Schleife als *Judge* ähnlich gut bedienen, ist offen. Als *Validator* wurden inzwischen 3
   weitere Modelle agentisch getestet (Abschnitt 6.2): Zuverlässigkeit unterschied sich dort
   deutlich (gpt-5.2/mistral-small nahezu fehlerfrei, gpt-oss-120b 6/32 Formatfehler) — das legt
   nahe, dass dieselbe Streuung auch in der Judge-Rolle zu erwarten wäre, ist aber nicht direkt
   getestet.
5. **Max. 12 Tool-Schritte, gekappte Tool-Ausgaben** (60 Grep-Treffer, 9.000 Zeichen pro Datei) —
   bei größeren Projekten könnten diese Limits selbst zum Engpass werden.
6. **gpt-oss-120b-Genauigkeit als Tool-Validator (92%) auf reduzierter Basis.** Berechnet auf 26/32
   auswertbaren Zeilen (6 Formatfehler ausgeschlossen) — nicht direkt mit den 32/32-Werten der
   anderen Modelle vergleichbar.

## 8. Dateien

| Datei | Inhalt |
|---|---|
| `Scripts/02_llms/adr_judge_agentic.py` | Agentischer Judge (im Replication Package) |
| `Scripts/02_llms/adr_validate_agentic.py` | Agentischer Validator, gleiche Tools wie der Judge (im Replication Package) |
| `judge_agentic_testingBA.csv` + `.meta.json` | Judge-Ergebnisse inkl. `Agent_Steps`, `Agent_Trace` (komplette Tool-Historie pro Regel), Token/Latenz |
| `validate_agentic_*.csv` + `.meta.json` | 3 Validator-Ergebnisse, **RAG-basiert** (Ausgangsbefund, Abschnitt 5.1) |
| `validate_agentic_toolbased_*.csv` + `.meta.json` | 3 Validator-Ergebnisse, **agentisch/tool-basiert** (Fix, Abschnitt 5.2) — zusätzliche Spalten `Verify_Agent_Steps`, `Verify_Agent_Trace` |
| `Results/llms/agentic/v1_toolbug/` (Replication Package) | Archivierter erster Judge-Lauf mit path_filter-Bug (Dokumentation) |
| `judge_testingBA.csv` (Branch `statisch`) | Statische Vergleichsbasis (Runde A) |
