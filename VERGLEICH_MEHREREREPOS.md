# Statisch vs. agentisch über mehrere Zenodo-Repos (Multi-Repo-Vergleich)

> **Hinweis:** Dies ist eine Kopie aus dem separaten `ADRPaper`-Repo (Replication Package,
> `replication_package/Results/llms/zenodo_batch/vergleich_mehrereRepos.md`), hier auf `main`
> abgelegt, damit der Vergleich ohne Wechsel des Repos sichtbar ist. Die Rohdaten (CSVs, Skripte,
> `canonical_rules.json` je Repo) liegen nur im `ADRPaper`-Repo, das derzeit keinen eigenen
> GitHub-Remote hat — bei künftigen Läufen dort aktualisieren und diese Kopie manuell neu ziehen.

**Zweck:** Der testingBA-Vergleich (siehe `testingBA`-Repo, `analysis/statisch_vs_agentisch.md`)
basiert auf einem einzigen, eigens konstruierten Projekt und reicht für eine allgemeine Aussage
nicht aus. Dieser Vergleich nutzt reale Repositories aus dem Zenodo-Dataset der Original-Studie
("Evaluating LLMs for Detecting ADR Violations", Buchgeher et al.), um zu prüfen, ob sich das
Muster aus testingBA auch auf fremden, unbekannten Code zeigt.

## Hauptergebnis in Kürze

**Die beiden Ansätze sind sich bei echtem Fremdcode viel uneiniger als beim eigenen
Testprojekt — und der agentische Judge urteilt fast nie "ich weiß es nicht".**

1. **Übereinstimmung bricht ein.** Cohen's Kappa fällt von 0,186 (testingBA) auf **0,155** bei
   den 13 Zenodo-Repos — beide nur "leichte" Übereinstimmung, aber bei echtem Code noch
   schwächer. Die beiden Ansätze kommen nur bei **40% der Regeln** zum selben Urteil (testingBA:
   62%). Das testingBA-Muster lässt sich also **nicht** einfach auf fremde, reale Repos
   übertragen — die Methoden verhalten sich dort spürbar anders zueinander.
2. **Verhaltensunterschied bei Unsicherheit.** Der statische (RAG-)Judge sagt bei **einem
   Drittel** der Regeln "Code is Insufficient to Answer" (die 5 vorgelegten Snippets reichen ihm
   oft nicht). Der agentische Judge sagt das **bei keiner einzigen** der 48 verglichenen Regeln —
   er findet mit Grep/Read immer irgendetwas, worauf er ein Urteil stützt (Compliant oder Not
   Compliant).

**Wichtige Einschränkung:** Ohne Ground Truth für diese Repos lässt sich daraus **nicht**
ableiten, welcher Ansatz *richtiger* liegt — nur dass sie sich *unterschiedlich verhalten*. Es
könnte heißen "agentisch findet mehr echte Antworten", genauso gut aber "agentisch rät auch dann,
wenn es eigentlich unsicher sein sollte". Das lässt sich erst mit (zumindest stichprobenartiger)
Ground Truth trennen (s. Abschnitt 6, Nächste Schritte).

**Formulierungsvorschlag für die BA:** *"Bei realen, unbekannten Repositories zeigt sich ein
deutlich geringeres Maß an Übereinstimmung zwischen den Ansätzen als beim kontrollierten
Testprojekt, sowie ein systematischer Verhaltensunterschied im Umgang mit unsicherer Evidenz —
eine Aussage über die tatsächliche Genauigkeit ist ohne Ground Truth jedoch nicht möglich."*

Details, Zahlen pro Repo und Methodik: siehe Abschnitte 1–5 unten.

## Wichtige Einschränkungen - bitte zuerst lesen

1. **Keine Ground Truth.** Für diese 13 Repos existiert kein Gold-Label-Datensatz - weder im
   Original-Zenodo-Dataset (das enthält nur ADR-Metadaten wie `Status`/`Template`, keine
   Code-Konformitäts-Labels) noch als eigene Annotation. **Accuracy, MCC, Precision/Recall/F1
   gegen eine "wahre" Antwort sind daher nicht berechenbar** - das wurde vor dem Start
   abgestimmt (Entscheidung: nur Kappa/Übereinstimmung zwischen den beiden Ansätzen berechnen,
   keine Ground-Truth-Metriken). Falls belastbare Accuracy-Zahlen gebraucht werden, müsste zuerst
   eine Stichprobe manuell gelabelt werden (Vorlage liegt bereit:
   `Results/llms/batch/human_validation_sheet.csv`, aktuell leer).
2. **Nur 4 von 13 Repos agentisch abgedeckt, eines davon unvollständig.** Der volle agentische
   Lauf über alle 13 Repos (216 Regeln) wurde auf ca. 25-30 Mio. Tokens / ~3h geschätzt (ein
   Smoke-Test an `kolide--launcher` verbrauchte 247.020 Tokens für nur 2 Regeln). Stattdessen
   wurde zunächst eine kleinere Teilmenge (die 4 Repos mit den wenigsten Dateien) vollständig
   durchgerechnet. Der Lauf wurde außerdem durch eine **Kontingent-Erschöpfung** des API-Keys
   unterbrochen (`HTTP 429: "You exceeded your current quota for this period"` für `gpt-5-nano`,
   kein Bug - mehrere große Läufe in dieser Session haben das Kontingent aufgebraucht). Dadurch
   fehlen 5 von 7 Regeln bei `molgenis--molgenis-frontend`.
3. **Statisch liegt für alle 13 Repos vor** (`results_static_zenodo.csv`, 216 Regeln, bereits vor
   dieser Analyse gelaufen) - nur der agentische Teil ist unvollständig.

## 1. Abgedeckte Daten

| | Repos | Regeln |
|---|---|---|
| Statisch (`results_static_zenodo.csv`) | **13/13** | 216 |
| Agentisch (`results_agentic_zenodo.csv`) | 4/13 (teilweise) | 48 (von geplant 53) |
| **Verglichen** (beide Läufe vorhanden, positionsbasiert gematcht) | **4** | **48** |

Verglichene Repos: `elifesciences--elife-xpub` (13/13 Regeln),
`racedisparityaudit--ethnicity-facts-and-figures-publisher` (19/19), `status-im--open-bounty`
(14/14), `molgenis--molgenis-frontend` (2/7 - **kleine Stichprobe, mit Vorsicht interpretieren**).

Noch ausstehend (nur statisch vorhanden, agentisch fehlt komplett): `ONSdigital--eq-author-app`,
`boxwise--boxtribute`, `cosmos--ibc-go`, `johanhaleby--occurrent`, `kolide--launcher`,
`mozilla--application-services`, `openfun--marsha`, `rubyforgood--casa`, `solita--mnt-teet`.

**Methodik:** Beide Läufe nutzen dieselbe eingefrorene Regelliste pro Repo (`canonical_rules.json`,
aus den bereits vom statischen Lauf per LLM extrahierten Regeln "eingefroren", damit beide Ansätze
exakt dieselben Regeln prüfen - analog zum Vorgehen bei testingBA). Modell: `gpt-5-nano` für
beide Ansätze. Matching: positionsbasiert pro `(Repo_Name, md_Name)`, sortiert nach `ID`.

## 2. Übereinstimmung statisch vs. agentisch (Cohen's Kappa)

Da keine Ground Truth existiert, wird nur gemessen, wie oft beide Ansätze überhaupt zum selben
Urteil kommen - unabhängig davon, ob dieses Urteil richtig ist (reproduzierbar mit
`compare_static_vs_agentic.py`).

| Metrik | Wert |
|---|---|
| Verglichene Regeln (n) | 48 |
| Rohe Übereinstimmung | **19/48 = 39.6%** |
| Cohen's Kappa | **0.155** ("leichte" Übereinstimmung nach Landis & Koch, 1977) |

Zum Vergleich: bei testingBA (dem einzelnen konstruierten Testprojekt) lag die rohe
Übereinstimmung bei 62% (Kappa 0.186). Bei echten, unbekannten Repos ist die Übereinstimmung
zwischen statisch und agentisch **deutlich geringer** (39.6% vs. 62%) - die beiden Ansätze
weichen bei komplexem, echtem Fremdcode noch stärker voneinander ab als beim kleinen,
handgebauten Testprojekt.

### Pro-Repo-Übereinstimmung

| Repo | n | Übereinstimmung |
|---|---|---|
| elifesciences--elife-xpub | 13 | 77% |
| molgenis--molgenis-frontend | 2 | 50% (n zu klein für Aussagekraft) |
| status-im--open-bounty | 14 | 29% |
| racedisparityaudit--ethnicity-facts-and-figures-publisher | 19 | 21% |

Große Streuung zwischen den Repos (21-77%) - die Übereinstimmung zwischen den Ansätzen scheint
stark vom jeweiligen Projekt/Codebase abzuhängen, nicht konstant zu sein.

## 3. Auffälligster Einzelbefund: Nutzung von "Code is Insufficient to Answer"

| Label | Statisch (n=48, dieselbe Teilmenge) | Agentisch (n=48) |
|---|---|---|
| Compliant | 8 (17%) | 31 (65%) |
| Not Compliant | 24 (50%) | 17 (35%) |
| Code is Insufficient to Answer | **16 (33%)** | **0 (0%)** |

*(Statisch-Zahlen hier auf dieselbe 48er-Teilmenge wie agentisch beschränkt, für fairen
Vergleich - nicht die vollen 216 Zeilen.)*

Der statische Judge urteilt bei einem Drittel der Regeln "Code is Insufficient to Answer" - die
5 fix vorgelegten RAG-Snippets reichen oft nicht aus, um bei unbekanntem, großem Fremdcode eine
Entscheidung zu treffen. Der agentische Judge sagt das **kein einziges Mal**: Mit Grep/Read-Zugriff
über den ganzen Baum findet er praktisch immer *irgendeine* Evidenz, auf die er ein Urteil stützt
(Compliant oder Not Compliant). Das ist konsistent mit dem Kostenbefund unten (Abschnitt 4) - die
Gründlichkeit hat einen Preis, senkt aber offenbar die Rate an "kann ich nicht beurteilen".

**Wichtig für die Interpretation:** Das bedeutet nicht zwangsläufig, dass der agentische Judge
"besser" ist - ohne Ground Truth kann nicht unterschieden werden, ob die zusätzlichen
Compliant/Not-Compliant-Urteile echte, gut begründete Befunde sind oder ob der Agent bei
unzureichender Evidenz trotzdem ein (dann möglicherweise falsches) Urteil erzwingt, statt ehrlich
"unsicher" zu antworten. Das ist offen und würde eine (Teil-)Ground-Truth brauchen, um es zu klären.

## 4. Kosten (agentischer Lauf, 48 Regeln)

| Metrik | Wert |
|---|---|
| Tokens gesamt | 1.776.418 |
| Ø Tokens/Regel | 37.009 |
| Ø Tool-Schritte/Regel | 6,2 |
| Gesamtlaufzeit (API-Latenz) | 21,6 min |

Zum Vergleich testingBA: Ø ~10.900 Tokens/Regel. Bei echten, größeren Repos (500+ Dateien) ist
der agentische Ansatz pro Regel **3-4x teurer** als beim kleinen Testprojekt - und das ist noch
der günstigere Teil der 13 Repos (die 4 kleinsten nach Dateizahl). Der Smoke-Test an
`kolide--launcher` (891 Dateien) zeigte mit ~123.500 Tokens/Regel einen noch höheren Wert für
größere Repos.

## 5. Einordnung für die Bachelorarbeit

Mit dem aktuellen Datenstand (4/13 Repos, keine Ground Truth) lässt sich **keine** Aussage der
Form "agentisch ist über mehrere Repos hinweg genauer als statisch" treffen - dafür fehlt die
Ground Truth komplett. Was sich aber bereits sagen lässt:

1. **Die beiden Ansätze divergieren bei echten Repos stärker als beim Testprojekt** (Kappa 0.155
   vs. 0.186, rohe Übereinstimmung 40% vs. 62%) - das reine testingBA-Ergebnis lässt sich nicht
   unverändert auf reale, große Codebasen übertragen.
2. **Der agentische Ansatz vermeidet "Insufficient to Answer" fast vollständig**, während der
   statische Ansatz das bei einem Drittel der Regeln nutzt - ein struktureller Unterschied im
   Antwortverhalten, unabhängig von Korrektheit.
3. **Die Kosten skalieren stark mit der Repo-Größe** - von ~11K Tokens/Regel (testingBA, 30
   Dateien) über ~37K (die 4 kleinsten Zenodo-Repos) bis ~123K (kolide--launcher, 891 Dateien) im
   Smoke-Test. Für sehr große Repos könnte der agentische Ansatz unwirtschaftlich werden, sofern
   nicht die Tool-Loop-Effizienz verbessert wird (wiederholte, leicht abgewandelte Greps wurden
   im Smoke-Test beobachtet, siehe `KNOWLEDGE_TRANSFER.md`).

**Für eine belastbare, über mehrere Repos verallgemeinerbare Aussage** wären nötig: (a) die
restlichen 9 Repos + die fehlenden 5 molgenis-Regeln agentisch nachziehen (sobald Kontingent
verfügbar), und (b) eine - und sei es kleine - manuell gelabelte Stichprobe, um wenigstens grob
abschätzen zu können, welcher Ansatz öfter *richtig* liegt, nicht nur wie oft sie *übereinstimmen*.

## 6. Nächste Schritte

- [ ] API-Kontingent prüfen/erhöhen (Fehlermeldung deutete auf Perioden-Limit hin, kein
      dauerhaftes Problem)
- [ ] `molgenis--molgenis-frontend`: 5 fehlende Regeln nachholen (`--only_repo molgenis--molgenis-frontend`,
      Regeln bereits in `canonical_rules.json` eingefroren)
- [ ] Restliche 9 Repos agentisch laufen lassen (Kostenschätzung vorher pro Repo prüfen, ggf.
      MAX_STEPS in `adr_judge_agentic.py` senken, falls Kosten zu hoch)
- [ ] Optional: Stichprobe für manuelle Ground-Truth-Labels ausfüllen
      (`Results/llms/batch/human_validation_sheet.csv`), um Accuracy/MCC nachträglich berechnen
      zu können

## 7. Dateien

| Datei | Inhalt |
|---|---|
| `results_static_zenodo.csv` | Statischer Judge, alle 13 Repos, 216 Regeln (Modell: gpt-5-nano) |
| `results_agentic_zenodo.csv` + `.meta.json` | Agentischer Judge, 4 Repos, 48 Regeln (inkl. Token-Verbrauch, Latenz, `Agent_Steps`, `Agent_Trace` pro Regel) |
| `compare_static_vs_agentic.py` | Auswertungsskript (Kappa, Übereinstimmung, Label-Verteilung, Kosten) |
| `comparison_summary.json` | Maschinenlesbare Zusammenfassung der Metriken |
| `comparison_pairs.csv` | Alle 48 Regel-Paare (Repo, Regel, statisches vs. agentisches Urteil) nebeneinander |
| `../batch/human_validation_sheet.csv` | Leere Vorlage für manuelle Ground-Truth-Labels (Stichprobe) |
| `LLM_Input_batch/<repo>/canonical_rules.json` | Eingefrorene Regeln pro Repo (aus dem statischen Lauf übernommen) |
