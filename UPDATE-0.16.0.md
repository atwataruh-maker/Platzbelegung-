# VfL Ramsdorf · Update auf v0.16.0

Die ZIP enthält alle geänderten Dateien und lässt sich auf jeden Stand ab v0.11.x einspielen.

## Neu
- **Persönliche Konten mit Rollen** (Hauptadmin, Plätze, Kabinen, Helferbörse) und **Standard-Startpasswort**, das nach der ersten Anmeldung geändert werden muss.
- **Tagesänderungen** an Platz- und Kabinenbelegung: antippen oder per Drag & Drop verschieben, Zeit ändern, absagen, Notiz – nur für den gewählten Tag. Regelverstöße sind mit Pflicht-Grund möglich.
- **Protokoll** aller Anmeldungen und Änderungen für den Hauptadmin.

## Installation auf STRATO
1. Bestehendes `/app/` **und die Datenbank** sichern (phpMyAdmin → Exportieren).
2. `vfl-update-0.16.0.zip` entpacken und den Inhalt nach `/app/` übertragen, Ordner zusammenführen: zuerst `server/`, dann `index.php`, dann `assets/`, zuletzt `frontend-dist/index.html`.
3. **config.php, var/ und server/training.json unverändert lassen.** Kein Installer nötig.
4. Die Datenbank wird beim ersten Aufruf automatisch erweitert (neue Spalten in `vfl_admins`, neue Tabellen `vfl_settings`, `vfl_overrides`, `vfl_audit`). Der Datenbank-Benutzer braucht dafür die Rechte ALTER und CREATE – bei STRATO ist das Standard.
5. Browsercache leeren, oben v0.16.0 prüfen.

## Erste Schritte danach (Hauptadmin)
1. Unter **Admin-Anmeldung** mit dem bisherigen Admin-Konto anmelden – es ist jetzt Hauptadmin, das Passwort bleibt gleich.
2. **Standard-Startpasswort** festlegen (mind. 10 Zeichen).
3. Konten anlegen: Name, Benutzername und Rollen. Benutzername und Startpasswort persönlich weitergeben.
4. Die Person meldet sich an und legt sofort ein eigenes Passwort fest. Danach erscheint in „Plätze“ bzw. „Kabinen“ der Knopf **Bearbeiten**.

Bei Problemen: Sicherung von `/app/` zurückspielen. Die neuen Datenbankspalten stören eine ältere App-Version nicht.
