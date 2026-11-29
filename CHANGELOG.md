# Änderungen

## v0.16.0 — 29.11.2026 · Konten, Rollen und Tagesänderungen

- **Persönliche Konten mit Rollen:** Hauptadmin, Plätze, Kabinen, Helferbörse. Der Hauptadmin legt Konten unter „Admin-Anmeldung“ an, vergibt Rollen, deaktiviert Konten und setzt Passwörter zurück.
- **Standard-Startpasswort:** Neue und zurückgesetzte Konten bekommen es; nach der ersten Anmeldung muss ein eigenes Passwort (mind. 10 Zeichen) festgelegt werden, vorher gibt es keine Rechte.
- **Tagesänderungen Kabinen** (Rolle Kabinen): Kachel antippen oder am PC per Drag & Drop in eine andere Kabine ziehen, Notiz, Zurücksetzen. Die Auswahl zeigt für jede Kabine, ob es passt, mit wem geteilt wird und wer dafür umzieht.
- **Tagesänderungen Plätze** (Rolle Plätze): Training auf andere Fläche verschieben (Menü oder Drag & Drop), Zeit für den Tag ändern, absagen, Notiz, Zurücksetzen. Die Auswahl zeigt, wer dafür ausweichen muss.
- Manuelle Änderungen gelten nur für den gewählten Tag, haben Vorrang und werden nie automatisch verdrängt; alle anderen Mannschaften werden darum herum geplant. Eine Absage gibt auch die Kabine frei.
- **Regelverstöße** (z. B. Überschneidung mit einem Spiel, Jungen- und Mädchenteam in einer Kabine) sind erlaubt, verlangen aber einen Grund, der für alle sichtbar ist.
- Für alle sichtbar: „Manuell geändert · Name“ mit Notiz/Grund auf der Karte, Hinweis oben auf der Seite und unter „Heute wichtig“.
- **Protokoll** für den Hauptadmin: Anmeldungen, Kontoänderungen und alle Tagesänderungen.
- Angemeldet bleibt man auf dem eigenen Gerät 14 Tage (bisher 2 Stunden), Abmelden jederzeit.
- Datenbank wird beim ersten Aufruf automatisch erweitert; das bisherige Admin-Konto wird Hauptadmin. STRATO-Update: [Anleitung](UPDATE-0.16.0.md).

## v0.15.1 — 26.11.2026 · Damen in der Halle

- Hallenplan: VfL Ramsdorf Damen fest mittwochs 19:30–21:00 Uhr in der Walburgishalle. Die verbleibende freie Hallenzeit am Mittwoch ist 21:00–21:30 Uhr.
- STRATO-Update: [Anleitung](UPDATE-0.15.1.md) – nur `server/hallenplan.json` und die Versionsanzeige ändern sich.

## v0.15.0 — 19.11.2026 · Hallenplan

- Reiter Plätze mit Umschalter „Plätze | Halle“. Die Hallenansicht zeigt für den gewählten Tag Paulushalle und Walburgishalle mit Trainingszeiten der Teams und freien Fußball-Hallenzeiten.
- Hallenplan Winter 2026/27, gültig vom 19.11.2026 bis 31.03.2027, in `server/hallenplan.json` (ohne neuen Build anpassbar), neuer Endpunkt `/api/halle`.
- Ergänzend zum Platzplan: Platz- und Kabinenbelegung bleiben unverändert. Noch offene Wunschzeiten (Randnotizen im Plan) sind nicht übernommen.
- STRATO-Update: [Anleitung](UPDATE-0.15.0.md).

## v0.14.1 — 16.11.2026 · Kein Training am eigenen Spieltag

- Spielt eine Vereinsmannschaft an einem Tag (Heim-, Auswärtsspiel oder Vereinsduell), entfällt ihr Training an diesem Tag. Es wird weder angezeigt noch verschoben und belegt keinen Platz und keine Kabine. Die Platzbelegung zeigt den Hinweis „Training entfällt · Spieltag“ mit Grund und Anstoßzeit, die Startseite zählt es als Änderung.
- Abgesagte oder auf einen anderen Tag verlegte Spiele heben kein Training auf. Zusammengelegte Trainingsgruppen (z. B. E1/E2-Juniorinnen) trainieren weiter, weil nur eine der Mannschaften spielt.
- Spielkarten in der Platzbelegung nennen die Vereinsmannschaft und Altersklasse, z. B. „D1-Junioren · D-Junioren“.
- Kabinenbelegung: Jede Kachel zeigt, mit wem und in welchem Zeitraum die Kabine geteilt wird, z. B. „Geteilt mit D2-Junioren (17:30–19:15)“.
- Gleiche Zuordnung „VfL Ramsdorf 2 + D-Junioren → D2-Junioren“ für Platz- und Kabinenbelegung.
- STRATO-Update: [Anleitung](UPDATE-0.14.1.md).

## v0.14.0 — 16.11.2026 · Zeiten automatisch von der Vereinswebsite

- Alle Breitensport-Zeiten werden stündlich mit der Vereinswebsite abgeglichen: Detailseiten (Kinder-, Senior*innen-, Mannschaftssport, Eltern-Kind-Fußball, Sportabzeichen, Kurse), Kurstexte und für Leichtathletik der Wochenplan der Übersicht.
- Die Website gewinnt: Geänderte Zeiten, deutlich andere Orte und neue Übungsleitungen werden übernommen und mit „Laut Website geändert · bisher …“ gekennzeichnet. Nicht mehr gefundene Termine bleiben sichtbar und erhalten einen Hinweis.
- Ist eine Seite nicht erreichbar oder nicht lesbar, gelten für deren Angebote die hinterlegten Zeiten. Letzter Abgleich am Ende des Wochenplans.
- Neue, noch nicht hinterlegte Angebote der Website werden in `/api/breitensport` unter `live.unmatched` gemeldet.
- STRATO-Update: [Anleitung](UPDATE-0.14.0.md).

## v0.13.1 — 16.11.2026 · Breitensport-Termine

- Sportabzeichen nur noch an den veröffentlichten Abnahmeterminen 2026 (Aushang auf der Vereinswebsite) statt jede Woche; vergangene Termine durchgestrichen, Hinweis auf neue Termine. Ort ergänzt: Wulfkampstadion (Holthausener Str. 18).
- Neuer Bereich „Nächste Termine“ im Wochenplan, z. B. Übergabefeier Sportabzeichen am 22.11.2026 ab 15 Uhr in der Ramsdorfer Burg. Einzeltermine und Veranstaltungen auch im Kalenderexport.
- Aqua Fitness (donnerstags 17:15–17:45 Uhr, Freibad Ramsdorf) ergänzt, nur während der Freibadsaison (Mai–September) im Wochenplan.
- Leichtathletik mit Ansprechpartnerin Jennifer Roßkamp, max. 10 Kinder je Gruppe, Anmeldung erforderlich.
- STRATO-Update: [Anleitung](UPDATE-0.13.1.md).

## v0.13.0 — 15.11.2026 · Breitensport

- Neuer Reiter „Sport“ zwischen „Kabinen“ und „Helfen“. Die Startseite bleibt unverändert.
- Wochenplan Mo–Sa mit allen 17 Breitensport-Angeboten der Vereinswebsite, Filter für Kinder, Erwachsene und Senior*innen sowie Kennzeichnung laufender und vergangener Angebote. Leichtathletik wechselt automatisch zwischen Alter Molkerei (November–März) und Wulfkampstadion (ab April).
- Kursübersicht mit Zeitraum, Terminen, Preisen für Mitglieder/Nicht-Mitglieder, freien Plätzen und Buchungslink, live von der Vereinswebsite (30 Minuten Zwischenspeicher, bei Ausfall letzter Stand).
- Seite je Angebot mit allen Zeiten, Übungsleitung (Anrufen/E-Mail), Ort, Kalenderexport (.ics) und Link zur Website. Ansprechpartner der Breitensport-Abteilung im Wochenplan.
- Bei Abweichungen auf der Website gelten die Detail- und Kursseiten. Gepflegte Daten in `server/breitensport.json`.
- Keine Änderungen an Platz- und Kabinenbelegung oder Datenbank. STRATO-Update: [Anleitung](UPDATE-0.13.0.md).

## v0.11.1 — 15.11.2026 · Vereinslogos in Spielen und Ergebnissen

- Heim- und Gastlogo direkt neben den jeweiligen Mannschaftsnamen, auch bei den Ergebnissen der letzten 48 Stunden. Bei fehlendem oder nicht ladbarem Logo erscheinen neutrale Initialen.
- Allgemeine gelbe Quellenhinweise und wiederholte Erklärungstexte auf der Startseite entfernt. Konkrete Spieländerungen (z. B. verlegt oder abgesetzt) bleiben sichtbar.
- Nicht bestätigte bzw. ältere Spielstände erhalten eine dezente Kennzeichnung; bei vollständig fehlenden Ergebnissen bleibt der Fehlerzustand erkennbar.
- Keine Änderungen an Platz- und Kabinenbelegung oder Datenbank. STRATO-Update: [Anleitung](UPDATE-0.11.1.md).

## v0.11.0 — 14.11.2026 · Neue Startseite, Ergebnisse und Bomber

- Freigegebenes blau-weißes Design mit Logo/Wasserzeichen, Tageshinweisen und dauerhaftem Schnellzugriff.
- Spielergebnisse der letzten 48 Stunden mit exakter Zeitgrenze, Status- und Fehlerhinweisen sowie Mannschaftsfilter.
- Bomber als letzter Reiter; aktuelle PDF automatisch aus der offiziellen Vereinswebsite.
- Bestehende Belegungsregeln bleiben erhalten. Fertiges STRATO-Update: [Anleitung](UPDATE-0.11.0.md).

## v0.10.7 — 27.10.2026 · Heute beim VfL

- Neue Hauptseite mit echtem lokalem Vereinslogo, drei Bildbannern, kompakten Schnellzugriffen und Direktlink zur Vereinswebsite.
- Automatischer Wechsel alle fünf Sekunden, manuelle Auswahl, Wischen und Pause; berücksichtigt reduzierte Bewegung, Fokus und Sichtbarkeit.
- Tagesaktuelle Spiele, Platz- und Kabinenverschiebungen aus einer gemeinsamen PHP-Abfrage. Vollständige, leere, vorläufige und fehlgeschlagene Abgleiche werden getrennt dargestellt.
- Datumsgebundene Direktlinks, Aktualisierung und Tageswechsel in Europe/Berlin. Keine Änderungen an der Belegungslogik.
- Generierte Symbolbilder lokal gebündelt, keine externen Fotodienste.

## v0.10.6 — 26.10.2026 · E3 bei Nordvelen

- E3-Junioren donnerstags ab 29.10. in der 1. Auswärtskabine bei Nordvelen statt in der 2. Heimkabine.
- Ausdrücklich erlaubte Überschneidung 18:45–19:15 Uhr nur für diese beiden Trainingsteams in der 1. Auswärtskabine. Andere Tage, Spiele und Ausweichkabinen erhalten keine Ausnahme.
- Spielgäste haben weiterhin Vorrang; konkrete Abweichungen werden angezeigt.

## v0.10.5 — 26.10.2026 · Donnerstagsbelegung

- Ab 29.10. donnerstags E1 und E3 bevorzugt in der 2. Heimkabine, B-Junioren in der 3. Heim- / 2. Auswärtskabine.
- Spiele, feste Herrenkabinen und Geschlechtertrennung behalten Vorrang. Nur nötige Abweichungen erzeugen Hinweise.
- Regel gesammelt am Seitenende; Mittwochsregel und Nordvelens Zuordnung bleiben erhalten.

## v0.10.4 — 26.10.2026 · Nordvelen

- Einheitlicher Name „Nordvelen“ in Platz- und Kabinenbelegung.
- Eine Mannschaft mit 10 Spielern hinterlegt und kompakt angezeigt.
- Bestehende Trainingsdateien mit altem Namen bleiben kompatibel. Kabinenregeln unverändert.

## v0.10.3 — 26.10.2026 · Nordvelen und übersichtliche Kabinenansicht

- SF Nordvelen als Platzmitnutzer: im regulären Donnerstagsplan 18:45–20:45 Uhr allein in der 1. Auswärtskabine. Keine Annahme zu Geschlecht oder Altersklasse erforderlich.
- Gastteams von Spielen behalten Vorrang in der 1. Auswärtskabine. Nordvelen weicht bei Bedarf auf eine andere freie Kabine aus und teilt grundsätzlich nicht mit anderen Teams.
- Konkrete Kabinenverschiebungen durch Spiele werden gegenüber dem regulären Trainingsplan ermittelt und oben mit Zeit, alter und neuer Kabine angezeigt.
- Allgemeine Regeln gesammelt unten im aufklappbaren Bereich. Wiederholte Erklärungen, Erfolgsbanner und das allgemeine Mittwochs-Banner entfernt; Konflikte und ein unvollständiger Spielabgleich bleiben erkennbar.
- 170 PHP/TypeScript-Vergleiche sowie Tests zum Ergebnisabruf und zu Sitzungstoken erfolgreich.
- Update-Paket kumulativ für Version 0.10 bis 0.10.2.

## v0.10.2 — 23.10.2026 · Mittwochsbelegung

- Wiederkehrend ab Mittwoch, 28.10.: C- und D1-Juniorinnen bevorzugt in die große 1. Heimkabine, D1- und E2-Junioren in die 3. Heimkabine.
- Anschlussbelegungen werden mitberechnet: Alte Herren im regulären Mittwochsplan ab 19:15 in der 1. Heimkabine.
- Feste Herrenbelegungen, alleinige Damennutzung und Geschlechtertrennung bleiben verbindlich. Bei nötigen Abweichungen erscheint ein Hinweis im Kabinenplan.
- Vor dem 28.10. und an anderen Wochentagen keine neue Sonderregel.
- 158 PHP/TypeScript-Vergleiche einschließlich mehrerer Mittwoche und zusätzlicher Herren-/Damenbelegungen erfolgreich.

## v0.10.1 — 21.10.2026 · Helferzugang und Ergebnisabruf

- Sichtbarer Anmeldezugang direkt auf der Helferseite; Admin-Rechte bleiben erforderlich.
- CSRF-Token vor Schreibaktionen erneuern, ohne Gesuche automatisch doppelt abzusenden.
- Ergebnis-Schriften bei vorübergehenden Netzwerkfehlern einmal erneut abrufen; Fehler ins Serverprotokoll schreiben.
- Quell-HTML separat puffern, damit ein fehlgeschlagener Schriftabruf mit derselben Schriftkennung wiederholt wird.
- Unvollständige Ergebnisse nach 30 Sekunden erneut prüfen; erfolgreiche Abrufe weiterhin 5 Minuten puffern.
- Bei vorübergehenden Fehlern vorhandene Spielstände maximal 24 Stunden als „Letzter Stand“ mit Abrufzeit anzeigen. Keine Übernahme für verlegte, abgesagte oder geänderte Spiele.
- 140 Regelvergleiche plus Tests zu Ausfällen, Wiederholungen, Cache und CSRF bestanden. Live-Test: alle vier Ergebnisse vom 18.10. lesbar.
- Produktives Anlegen von Gesuchen ohne Admin-Zugang nicht geprüft; Update muss auf dem Webspace installiert werden.

## v0.10 — 21.10.2026 · PHP/STRATO

- PHP-Backend für Spiele, Ergebnisse sowie Platz- und Kabinenverteilung.
- MySQL/MariaDB für Helfergesuche; eigener Admin-Login mit Session, Passwort-Hashing, CSRF-Schutz und Anmeldebegrenzung.
- Mobile React-Oberfläche als fertige Browser-Dateien; kein Node.js oder Cloudflare auf dem Zielserver.
- Einmaliger gesicherter Web-Installer, Unterstützung für Subdomains und Unterverzeichnisse.
- Fertiges upload/-Paket und deutsche Installationsanleitung.
- 140 PHP/TypeScript-Vergleichstests sowie HTTP-/MariaDB-Tests für Installation, Anmeldung und Gesuche.
- Live-Abruf geprüft: 19 Spiele, davon 11 lesbare Ergebnisse (15.–21.10.2026); Unterverzeichnis-Routing und Cache geprüft.
- Kein Live-Deployment auf STRATO; Abnahme im konkreten Hosting-Paket und auf Mobilgeräten bleibt erforderlich.


## v0.9 — 17.10.2026

- Vollständigen Stand der mobilen VfL-Ramsdorf-Vereinsapp für GitHub bereitgestellt.
- Eigene Startseiten-Kacheln und Seiten für Plätze, Kabinen und Ehrenamt.
- Sommerplan mit 38 wiederkehrenden Trainingsgruppen und Original-PDF.
- Spiele und Ergebnisse mit Datumswahl; automatische Platzverteilung und Konflikthinweise.
- Zusammenhängende Spielkacheln über beide Platzhälften mit Mannschaftslogos.
- Zwei Hauptplatzhälften für Ausweichtraining der 1. Herren und Jugend.
- Vier Kabinen mit festen Heimkabinen für die 1. und 2. Herren.
- Gastvorrang, freie Auswärtskabinen für Heimteams und gleichgeschlechtliche gemeinsame Nutzung für alle Jugendteams von G bis A.
- Damen ausschließlich allein in der 1. oder 2. Heimkabine; Konflikte bei fehlender Verfügbarkeit werden angezeigt.
- Umkleidepuffer und gekennzeichnete gemeinsame Belegungen.
- Regressionen für den 15. und 16.10.2026 geprüft; unklare Geschlechtszuordnung von SF Nordvelen bleibt offen.
- Versionsanzeige auf allen Hauptseiten auf 0.9 angehoben.

### Prüfstand

Zuordnungsregeln für Plätze und Kabinen, Geschlechter- und Altersgrenzen, Zeitüberschneidungen und Gastvorrang sind automatisiert geprüft. TypeScript-Prüfung und Produktionsbuild erfolgreich. Keine visuelle Prüfung auf einem realen iPhone oder Android-Gerät.
