# VfL Ramsdorf · Update auf v0.15.1

Setzt v0.15.0 voraus. Ältere Stände zuerst mit [Update 0.15.0](UPDATE-0.15.0.md) aktualisieren oder alle Dateien aus dieser ZIP übertragen (sie enthält den vollständigen Stand).

## Änderung
- Hallenplan: **VfL Ramsdorf Damen fest mittwochs 19:30–21:00 Uhr in der Walburgishalle.** Danach bleibt 21:00–21:30 Uhr als freie Fußball-Hallenzeit.

## Installation auf STRATO
Minimal genügt es, `server/hallenplan.json` zu ersetzen – die Damenzeit erscheint dann sofort, ohne Browsercache. Für die neue Versionsanzeige zusätzlich `assets/` und zuletzt `frontend-dist/index.html` übertragen. config.php, var/, training.json und die Datenbank unverändert lassen.
