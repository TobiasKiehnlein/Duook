# Duook – Spezifikation

Stand: 29.11.2026. Ergebnis der Abstimmung vor dem Bau. Änderungen an Entscheidungen hier nachtragen.

## Was Duook ist

Eine installierbare Web-App, die Mealies Einkaufslisten auf dem Handy gut bedienbar macht: Kacheln mit Icons, Antippen zum Hinzufügen und Abhaken, „Zuletzt verwendet". Duook ist ein reiner Client für eine bestehende Mealie-Instanz. Es gibt keinen eigenen Server und keine eigene Datenbank.

Auslöser waren die Schwächen der bisher genutzten Einkaufslisten-App: schwache Home-Assistant-Anbindung, kein Offline-Betrieb, Werbung, Daten beim Drittanbieter, keine brauchbare Mealie-Anbindung. Mealie löst das meiste davon serverseitig schon; was fehlt, ist eine gute mobile Oberfläche.

Öffentliches Repository, Lizenz AGPL-3.0.

## Rahmen

| Thema | Entscheidung |
|---|---|
| Backend | Ausschließlich die Mealie-API. Unterstützt ab Mealie v3.31. |
| Stack | Vue 3, Vite, TypeScript, TanStack Query. API-Typen aus Mealies OpenAPI-Spec generiert. Kein UI-Framework. |
| Auslieferung | v1 nur als installierbare Web-App (auch auf Android). Capacitor und App-Stores später. |
| Hosting | Ein Container auf eigener Subdomain. Er liefert die App aus und reicht `/api` an Mealie durch. Einzige Einstellung: die Mealie-Adresse. Dadurch kein CORS. |
| Anmeldung | OIDC über Mealies Endpunkte für fremde Apps (`/api/auth/oauth/native/*`, PKCE). Danach stellt sich die App einen langlebigen API-Token aus. Rückfall: Token von Hand einfügen. Daneben Mealies eigene Anmeldung mit Benutzername und Passwort (`/api/auth/token`, als Formular): Die Sitzung wird genauso sofort gegen einen dauerhaften API-Token getauscht, das Passwort wird nicht gespeichert. Ohne Identity Provider ist das der erste Weg auf der Anmeldeseite, mit ihm steht er als „Mit Passwort“ neben „Token einfügen“; erlaubt Mealie keine Passwörter (`allowPasswordLogin`), entfällt er. Falsche Zugangsdaten und ein gesperrtes Konto werden eigens gemeldet. Beim Abmelden löscht die App den Token, den sie sich bei der Anmeldung hat ausstellen lassen, auch in Mealie (`DELETE /api/users/api-tokens/{id}`; die Kennung merkt sie sich dafür auf dem Gerät), damit sich dort keine ansammeln. Ohne Verbindung bleibt er stehen; ein von Hand eingefügter Token wird nie gelöscht. |
| Konten | Ein Konto pro Installation. Kein Wechsel zwischen Haushalten. |
| Abgleich | Abfrage alle 5 Sekunden, nur im Vordergrund. Zuerst nur der Zeitstempel der Listenübersicht, die Liste selbst erst bei Änderung. |
| Offline | Lesen und Schreiben funktionieren ohne Netz. Änderungen landen in einer Warteschlange. Beim Nachtragen wird der aktuelle Stand geholt und nur das geänderte Feld angewendet, weil Mealie Einträge nur komplett ersetzen kann. |
| Home Assistant | Unverändert über Mealies bestehende Integration. Nichts Eigenes. |
| Rezepte | Suchen, Faktor wählen und „zur Einkaufsliste" passieren in Mealie. Duook zeigt nur die Herkunft eines Eintrags an. |
| Sprache | Deutsch und Englisch. Folgt dem Gerät, in den Einstellungen überschreibbar. |

## Funktionen in v1

**Icons für Listen.** Jede Liste kann ein Icon bekommen: das Logo eines Geschäfts (aus Simple Icons, CC0) oder ein beliebiges Icon der Bibliothek. Gewählt wird es über das Menü der Liste oder in den Einstellungen bei der Reihenfolge. Gespeichert wird es in Mealie an der Liste (`extras`), damit es der ganze Haushalt sieht. Mealie kann eine Liste nur als Ganzes ersetzen, deshalb holt die App die Liste und schreibt sie sofort mit geändertem Icon vollständig zurück; das geht nur mit Verbindung und erst, wenn das Gerät für diese Liste nichts mehr zu übertragen hat. Ein Eintrag, den jemand anderes genau in diesem Sekundenbruchteil hinzufügt, ginge verloren; das ist bewusst in Kauf genommen. Alles andere schreibt die App weiterhin nie an der Liste selbst. Fehlende Logos lassen sich als `src/icons/custom/brand-<name>.svg` ergänzen.

**Listen anlegen und löschen.** Unter den Listen der Übersicht steht „Neue Liste“: Der Knopf wird zum Namensfeld, „Anlegen“ oder Enter legt die Liste in Mealie an (`createList`, `POST …/shopping/lists`; Mealie gibt ihr selbst die Kategorien-Reihenfolge) und öffnet sie. Gelöscht wird am Ende der Seite „Liste bearbeiten“; weil die Liste mit allem, was darauf steht, für den ganzen Haushalt verschwindet und Mealie keinen Papierkorb hat, fragt ein Blatt vorher nach (`deleteList`, `DELETE …/shopping/lists/{id}`). Beides braucht eine Verbindung und wird nicht in die Warteschlange gelegt. Nach dem Löschen vergisst das Gerät die Liste (Hauptliste, zuletzt benutzte, Reihenfolge, ausgeblendete, wartende Änderungen) und kehrt zur Übersicht zurück, an der Seite der Liste vorbei. Eine Liste, die es in Mealie nicht mehr gibt, etwa weil jemand anderes sie gelöscht hat, führt aus ihrer Seite zurück zur Übersicht.

**Liste bearbeiten.** Langes Drücken (oder Rechtsklick) auf eine Liste in der Übersicht und „Liste bearbeiten“ im Menü der Liste öffnen eine eigene Seite (`/list/:id/edit`, `ListEditView.vue`), aufgebaut wie die Einstellungen; ein Blatt von unten war dafür zu eng, weil Namensfeld und Tastatur darin kaum Platz hatten und zwei seiner Zeilen ohnehin wegführten. Oben Icon (führt zur Icon-Seite) und Name, darunter „Auf diesem Gerät“ mit dem Schalter „Hauptliste“ (dieselbe Einstellung wie in den Einstellungen) und dem Platz in der Übersicht (Pfeile; gilt wie die Reihenfolge in den Einstellungen nur auf diesem Gerät. Gesperrt ist der Platz nur für eine fest gewählte Hauptliste; eine Liste, die bloß als zuletzt benutzte oben steht, lässt sich verschieben, denn das ist jede Liste, aus deren Menü man die Seite öffnet), zuletzt die Reihenfolge der Kategorien. Beim langen Drücken wechselt die Seite unter dem Finger; der Klick, den das Loslassen auf der neuen Seite auslösen könnte, wird verschluckt. Der Name wird wie das Icon geschrieben: Liste holen, vollständig zurückschreiben (`changeList`), also nur mit Verbindung. Die Kategorien-Reihenfolge (Ziehen mit Mitscrollen oder Pfeiltasten) ist Mealies Label-Reihenfolge der Liste (`PUT …/label-settings`, `orderLabels`): Sie gilt für alle, berührt keine Einträge, wird sofort angezeigt und bei Ablehnung zurückgenommen. Mealies Zeitstempel der Liste bewegt sich dabei nicht; andere Geräte sehen die neue Reihenfolge deshalb erst bei der nächsten Änderung an der Liste oder beim nächsten Start.

**Listenübersicht.** Die Hauptliste steht oben, die übrigen folgen in der Reihenfolge, die in den Einstellungen durch Ziehen (oder mit den Pfeiltasten) festgelegt ist; ohne eigene Reihenfolge gilt die aus Mealie, neue Listen kommen ans Ende. Listen erscheinen als große Karte mit Icons oder als Zeile mit Vorschau und Anzahl offener Einträge; einstellbar ist, ob alle Listen, nur die Hauptliste (Voreinstellung) oder keine eine große Karte bekommt. Hauptliste ist die in den Einstellungen gewählte Liste, ohne Wahl die zuletzt benutzte; die Wahl gilt pro Gerät. Beim Start öffnet die App wahlweise direkt die Hauptliste, und der Kurzbefehl „Artikel hinzufügen" am App-Icon führt in sie. Einzelne Listen lassen sich in den Einstellungen pro Gerät ausblenden (Auge in der Zeile der Liste); sie fehlen dann in der Übersicht und können nicht Hauptliste sein, bleiben in Mealie und für alle anderen aber unverändert. Sind alle ausgeblendet, sagt die Übersicht das.

**Liste.** Offene Einträge nach Kategorie gruppiert, in der Reihenfolge, die in Mealie für die Liste festgelegt ist. Die Kategorie-Überschriften lassen sich ausblenden (Schalter in der Kopfzeile neben der Ansicht, auch in den Einstellungen): Dann stehen die Einträge als eine durchgehende Fläche in derselben Reihenfolge und Einfärbung. Darunter „Zuletzt verwendet". Die Ansicht lässt sich mit einem Tipp in der Kopfzeile oder in den Einstellungen zwischen Kacheln und Zeilen umschalten; sie gilt für alle Listen und wird pro Gerät gemerkt. Eine Liste ganz ohne Lebensmittel zeigt in Zeilen einen Kreis zum Abhaken statt eines Icons.

**Abhaken.** Antippen setzt den Eintrag in Mealie auf erledigt. Erledigte Einträge erscheinen als „Zuletzt verwendet", die neuesten zuerst, zunächst zwölf mit „Mehr anzeigen". Der Abschnitt lässt sich über seine Überschrift einklappen, die auch die Anzahl zeigt; das Gerät merkt sich den Zustand. Eingeklappt verschwindet ein abgehakter Eintrag an Ort und Stelle. Sie zeigen Menge und Notiz weiter, nur zurückgenommen. Antippen dort setzt den Eintrag unverändert zurück auf die Liste, mit Menge, Notiz und Rezeptbezug; ein versehentliches Abhaken kostet so nichts. Mealie behält pro Liste die 100 zuletzt erledigten Einträge.

**Hinzufügen.** Eingabefeld am unteren Rand, bleibt über der Tastatur. Der erste Treffer ist immer genau das Getippte (ein Lebensmittel aus Mealie, wenn es eines mit diesem Namen gibt, sonst Freitext), Enter übernimmt ihn. Ohne Eingabe zeigt die Ansicht den Katalog: Mealies Lebensmittel nach Kategorie, eine Seite pro Kategorie. Antippen fügt hinzu, nochmal antippen nimmt wieder herunter. Ob die Ansicht danach offen bleibt, um mehr hinzuzufügen, oder zur Liste zurückkehrt, ist pro Gerät einstellbar (Voreinstellung: bleibt offen).

**Komma-Eingabe.** „Milch, 1,5 l laktosefrei" ergibt Menge 1,5, Einheit Liter, Notiz „laktosefrei". Getrennt wird am ersten Komma. Erkannt werden `0.3`, `0,3`, `.3`, `,3` sowie Brüche wie `1/2` und `1 1/2` (auf zwei Nachkommastellen gerundet). Einheiten werden gegen Mealies Einheiten abgeglichen (Name, Mehrzahl, Abkürzung, Aliase); unbekannte Einheiten bleiben Text in der Notiz. Gespeichert wird immer als Zahl; Komma oder Punkt ist reine Anzeige.

**Lebensmittel und Freitext.** Jede Liste nimmt beides auf, eine „Art der Liste" gibt es nicht. Was Mealie als Lebensmittel kennt, wird als Lebensmittel eingetragen; alles andere als Freitext. Duook legt in Mealie keine Lebensmittel an. Auch Freitext hat Menge, Einheit und Notiz. Mealie hat dafür nur ein Textfeld, deshalb stehen Name und Notiz dort so, wie man sie tippt: „YouCook, für Alex" mit Menge 3 zeigt Mealie als „3 YouCook, für Alex". Kategorie und Icon eines Freitext-Eintrags gehören in Mealie zum Eintrag und verschwinden mit ihm; einen anderen Ort hat Mealie dafür nicht (Lebensmittel legt Duook nicht an, und die `extras` einer Liste ließen sich nur mit dem riskanten Zurückschreiben der ganzen Liste pflegen). Deshalb merkt sich jedes Gerät beides nach dem Namen des Eintrags (`known-texts.ts`, `duook.texts` im Gerätespeicher, die 500 zuletzt gesehenen Namen): aus jeder Liste, die es lädt, gleich wer die Angaben gesetzt hat, und sofort aus der eigenen Wahl im Blatt. Von mehreren Einträgen gleichen Namens zählt der zuletzt geänderte; ein Eintrag ohne beides lehrt nichts, außer man nimmt beides selbst im Blatt weg, dann vergisst das Gerät den Namen. Ein neuer Freitext-Eintrag dieses Namens bekommt Kategorie (sofern es sie in Mealie noch gibt) und Icon gleich mit, und schon der Treffer beim Tippen zeigt sie. Weil alle Geräte dieselben Einträge sehen, wissen sie in der Praxis dasselbe; ein Gerät, das einen Eintrag nie geladen hat, kennt ihn nicht. Abmelden löscht das Gemerkte. Kategorie und Icon eines Lebensmittels ändern setzt in Mealie das Recht „Kann organisieren" voraus; ohne das Recht blendet die App beides aus.

**Details.** Langes Drücken öffnet ein Blatt mit Menge (Plus/Minus und direkte Eingabe), Einheit, Notiz, Kategorie, Icon, Rezept-Herkunft und Löschen. Änderungen gelten sofort.

**Android-App.** Dieselbe App lässt sich mit Capacitor als Android-App bauen (`pnpm build:app`, Projekt in `android/`). Sie bringt ihre Dateien selbst mit und spricht direkt mit Mealie: Anfragen laufen über Androids eigenen HTTP-Stack (CapacitorHttp), für den CORS nicht gilt, sodass außer Mealie nichts gehostet werden muss. Erster Schritt der Einrichtung ist die Adresse des Mealie (ohne Schema wird erst https, dann http versucht; geprüft wird über `/api/app/about`); sie lässt sich auf der Anmeldeseite wieder ändern. Die Anmeldung über den Identity Provider öffnet einen Browser-Tab über der App und kommt über `duook://login` zurück, das dafür als Redirect-URI eingetragen sein muss; der Token-Weg bleibt. Die Zurück-Taste schließt zuerst ein offenes Detailblatt, geht dann einen Schritt zurück und verlässt von der Übersicht aus die App. Die App zeichnet hinter Status- und Navigationsleiste; deren Symbole folgen dem Erscheinungsbild. Es gibt weder Service Worker noch Manifest; Version und Versionsnummer kommen aus `package.json`. Mindestens Android 8. In den Einstellungen der Android-App sucht „Nach Updates suchen“ auf Antippen das neueste Release bei GitHub (`/releases/latest`); ist es neuer, lädt „Version … installieren“ dessen APK in den Cache der App und übergibt sie Androids Installationsdialog (eigenes kleines Plugin `UpdaterPlugin`, Berechtigung `REQUEST_INSTALL_PACKAGES`). Geladen wird nur von den Releases des Projekts; Android nimmt die Datei nur mit derselben Signatur an. Dieselbe Anfrage stellt die App bei jedem Start und, weil sie auf dem Handy meist im Hintergrund offen bleibt und so kaum je neu startet, auch beim Zurückholen aus dem Hintergrund, wenn die letzte Antwort mehr als eine Stunde alt ist (`UpdatePrompt.vue`), solange die Einstellung „Automatisch nach Updates suchen“ an ist (`checkUpdatesAtStart`, Vorgabe an): Gibt es ein neueres Release, fragt ein Blatt, ob jetzt aktualisiert werden soll, später oder für diese Version gar nicht; die abgelehnte Version merkt sich das Gerät (`skippedUpdate`), ein neueres Release fragt wieder. Fehler und „aktuell“ bleiben still. Sonst fragt die App nie bei GitHub an. Ein Versions-Tag baut neben dem Container-Image auch die signierte APK und hängt sie an ein GitHub-Release; der Signaturschlüssel liegt als Repository-Secret vor (`ANDROID_KEYSTORE`, `ANDROID_KEYSTORE_PASSWORD`).

**iOS-App.** Dasselbe Projekt baut mit Capacitor auch eine App für iPhone und iPad (`pnpm build:ios`, Projekt in `ios/`, Abhängigkeiten über Swift Package Manager). Sie verhält sich wie die Android-App: Mealie-Adresse als erster Schritt, Anfragen über das Netzwerk des Systems direkt an Mealie, Rückweg der Anmeldung über `duook://login` (iOS fragt dabei einmal „In Duook öffnen?“), Darstellung bis an die Ränder, hell/dunkel wie das Gerät. Unverschlüsselte Adressen im Heimnetz sind erlaubt (App Transport Security ist dafür geöffnet, mit Hinweistext für den Zugriff aufs lokale Netz). Die Wischgeste vom linken Rand geht in der Seite zurück. Icon und Startbild (hell und dunkel) erzeugt `pnpm app-icons`; die Version kommt aus `package.json`. Eine veröffentlichte Fassung gibt es nicht; dafür ist ein Apple-Entwicklerkonto nötig.

**Demo.** Für eine öffentliche Demo (gedacht für duook.app, als statische Dateien auf Cloudflare) wird die Web-App mit `pnpm build:demo` gebaut. Sie braucht weder Mealie noch einen Server: Niemand meldet sich an, und die App beantwortet ihre Anfragen selbst im Browser aus einem erfundenen Haushalt (`src/demo.ts`, derselbe wie in den Screenshots). Änderungen bleiben im Browser des Besuchers; „Von vorn beginnen" auf der Übersicht stellt den Ausgangszustand wieder her. Die Übersicht sagt, dass es eine Demo ist, und verweist auf den eigenen Betrieb; Abmelden und die Einladung zum Installieren entfallen. Der Haushalt entsteht beim ersten Aufruf in der Sprache, die die App in dem Moment spricht (Deutsch, sonst Englisch), und behält sie, bis man von vorn beginnt. Anders als Mealie legt der Ersatz gleiche Einträge nicht zusammen. Ein Versions-Tag veröffentlicht die Demo automatisch (Job `demo` im Release-Workflow, Zugang über die Repository-Secrets `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID`).

**Website.** duook.org ist eine statische Seite in `site/` (englisch, wie README und Screenshots): Startseite mit Motivation und Screenshots, dazu „Features“, „Set up“ (Android-App, Container, Anmeldung) und „How it works“ (was Duook in Mealie liest und schreibt, was auf dem Gerät bleibt). Sie verwendet die Farb-Tokens, Schriften, Wortmarke und Hintergrundformen der App, folgt hell/dunkel dem Gerät und kann auf breiten Bildschirmen die echte Demo in das Handy der Startseite laden. Ein Versions-Tag veröffentlicht sie über den Job `site` auf Cloudflare, mit denselben Secrets wie die Demo.

**Einstellungen.** Gegliedert in drei Karten mit Überschrift. Konto: Name, Abmelden. Aussehen: Akzentfarbe (Mealie-Orange, Violett, Petrol, Wald, Ozean, Graphit oder eigene), Erscheinungsbild (wie Gerät, hell, dunkel), „Kacheln abheben" in drei Stärken (dezent = das Glas aus dem Prototyp; mittel = dichtere Flächen, klarere Kante, tieferer Schatten; stark = deckende Flächen mit gezeichneter Kante, durch die der Hintergrund nicht mehr scheint), Einträge als Kacheln oder Zeilen, Kategorien als Überschriften, große Kacheln in der Übersicht. Verhalten: Hauptliste, Startverhalten, Reihenfolge der Listen, Sprache, Dezimalzeichen.

**Offline-Hinweis.** Nicht übertragene Änderungen stehen als Zusatz im Untertitel der Liste („3 offen, 2 nicht synchronisiert"). Keine Banner, nichts wird gesperrt.

**Installieren.** Im Browser lädt eine Karte oben in der Liste und in der Übersicht dazu ein, Duook als App zu installieren; „Später" blendet sie auf dem Gerät aus, in den Einstellungen bleibt der Eintrag. Auf Android und am Rechner öffnet sie den Installationsdialog von Chrome, der Beschreibung und Screenshots aus dem Manifest zeigt. Auf dem iPhone erklärt sie den Weg über „Teilen". Langes Drücken auf das App-Icon bietet „Artikel hinzufügen" für die zuletzt benutzte Liste an. Die Screenshots erzeugt `pnpm screenshots` aus der laufenden App; sie zeigen einen erfundenen englischen Haushalt (`scripts/demo-data.mjs`) statt echter Listen und dienen auch der README. Manifest und README sind englisch, die App selbst folgt der Gerätesprache.

## Bewusst nicht in v1

Rezept-Browser und Wochenplan. Verwaltung von Listen, Kategorien, Einheiten und doppelten Lebensmitteln (bleibt in Mealies Weboberfläche). Import aus anderen Einkaufslisten-Apps. Benachrichtigungen. Wechsel zwischen Haushalten. Native Apps. Angebote, Kundenkarten und Ähnliches.

## Icons

Eine eigene kleine Bibliothek im Repository (`src/icons/`):

- Quellen in fester Rangfolge: eigene SVGs (`src/icons/custom/`), dann Fluent Emoji High Contrast, dann Iconito Food. Fluent kommt als npm-Paket (`@iconify-json/fluent-emoji-high-contrast`). Die einfarbige Iconito-Variante gibt es nur im GitHub-Repository, nicht auf npm; sie liegt deshalb samt Lizenz unter `src/icons/vendor/iconito/`. Beide Sets sind MIT-lizenziert und vollständig enthalten, ohne Flaggen und Hautton-Varianten.
- Abweichung von der ursprünglichen Abstimmung (dort: Iconito vor Fluent): Bei gleichem Namen gewinnt Fluent, weil der abgestimmte Prototyp die Fluent-Optik zeigt und Iconitos gefüllte Formen daneben uneinheitlich wirken. Iconito füllt die Lücken (Mehl, Zucker, Joghurt, Sahne, Wurst, Lachs, Öl, Essig).
- `scripts/build-icons.mjs` baut daraus eine Sprite-Datei; das läuft automatisch vor `dev`, `build` und `test`.
- Neutrale Icon-Namen (`milk` statt `fluent:glass-of-milk`), damit gespeicherte Zuordnungen einen Wechsel der Quelle überleben.
- Eine Tabelle ordnet deutsche und englische Artikelnamen einem Icon und einer Kategorie zu. Sie wird immer komplett durchsucht, unabhängig von der Sprache der Instanz.
- Ohne Treffer zeigt die App den Anfangsbuchstaben.
- Ein von Hand gewähltes Icon wird in den `extras` des Lebensmittels in Mealie gespeichert und gilt damit für alle Haushalte der Instanz.

## Gestaltung

Der Prototyp in `design/prototype/` ist die verbindliche Referenz für Aussehen und Bewegung. Im Einzelnen:

- Durchscheinende Glasflächen mit starker Unschärfe dahinter: Kacheln, Karten, Eingabeleiste, Blätter. Die Kopfzeile blendet nach unten weich aus; die Überblendung endet dort, wo der Inhalt einer Seite beginnt, damit in Ruhe nichts darunter liegt.
- Kacheln sind quadratisch, drei pro Reihe auch auf 360 Punkte breiten Handys. Das Icon sitzt auf einem getönten Feld in der Kategoriefarbe.
- Auf einer Kachel teilen sich Name und Notiz drei Zeilen: Ein einzeiliger Name lässt der Notiz zwei, ein zweizeiliger eine.
- Die Menge steht als Marke auf der oberen rechten Ecke der Kachel. Lange Einheiten werden gekürzt: Mealies Abkürzung, sonst der erste Buchstabe.
- Hintergrund: ein Ring und eine Scheibe, abgeleitet vom doppelten „o" der Wortmarke, mit Parallax beim Scrollen.
- App-Icon: dasselbe doppelte „o" – ein Ring und daneben die abgehakte Scheibe aus der Wortmarke. `pnpm app-icons` erzeugt alle Größen und Varianten (rund ausschneidbar, einfarbig, für iOS).
- Hell- und Dunkelmodus leiten Hintergrund, Flächen, Schrift und Schatten aus dem Farbton der Akzentfarbe ab. Die Scheibe trägt die Gegenfarbe. Von Mealies Kategoriefarben wird nur der Farbton übernommen; Helligkeit und Sättigung legt die App fest.
- Schriften: Outfit für alles, Reddit Sans für Zahlen und Einheiten. Beide werden mitgeliefert.
- Bewegung: Abhaken mit „Klick", heller Fläche vom Tipp-Punkt aus und farbigem Haken, danach gleitet der Eintrag nach „Zuletzt verwendet" und die übrigen rücken nach. Die Klick-Feder sitzt auf allen Bedienelementen. „Bewegung reduzieren" am Gerät schaltet alles ab.
- Seitenwechsel: Der Browser blendet von der alten zur neuen Seite über (View Transitions), Hintergrund, Kopfzeile und Eingabeleiste bleiben dabei stehen. Der neue Inhalt schiebt zusätzlich von der Seite herein, aus der er kommt: tiefer hinein von rechts, zurück von links. Browser ohne diese Funktion wechseln hart.
- Systemgesten: Der Zurück-Pfeil geht im Verlauf wirklich zurück, damit Pfeil und Wischgeste dasselbe tun. Hat das System den Wechsel schon selbst animiert (Wischgeste am Rand), animiert die App nicht noch einmal. Zurück stellt die Scroll-Position wieder her. Auf Android schließt „Zurück" ein offenes Detail-Blatt.
- Tippflächen mindestens 44 Punkte.

## Qualität

- Automatische Tests für die Stellen mit echter Logik: Komma-Eingabe, Zuordnung von Namen zu Icons, Abspielen der Offline-Warteschlange.
- Manuelles Testen gegen eine Testliste in der echten Mealie-Instanz.
- GitHub Actions baut bei einem Release das Container-Image.

## Bau in vier Schritten

1. **Gerüst und Anmeldung.** Projekt, Container mit `/api`-Weiterleitung, Anmeldung.
2. **Liste lesen und abhaken.** Listenübersicht, Liste in beiden Ansichten, Abhaken und Zurückholen mit Animation, regelmäßige Abfrage.
3. **Hinzufügen.** Eingabefeld, Komma-Eingabe, Katalog, Icon-Bibliothek, Detail-Blatt.
4. **Offline und Feinschliff.** Warteschlange, Einstellungen, bekannte Darstellungsschwächen, Tablet-Breiten.

## Offene Risiken

- Unschärfe hinter jeder Kachel kann auf älteren Handys beim Scrollen ruckeln. Falls ja: schwächere Unschärfe für Kacheln, starke nur für Kopfzeile und Blätter.
- Anmeldung über Authentik aus einer installierten Web-App heraus kann auf iPhones haken. Rückfall ist der eingefügte Token.
- Zweizeilige Namen auf 360 Punkte breiten Handys, die Erkennbarkeit von „schon auf der Liste" im Katalog über dem Ring und unschöne Silbentrennung sind im Prototyp nicht gelöst.
- Tablet-Darstellung ist nicht gezeichnet. Geplant: begrenzte Breite für Karten und Eingabeleiste, Blätter als zentrierte Fläche.

- Ob iOS in der installierten App bei der Wischgeste zuverlässig meldet, dass es selbst animiert hat, ist nicht geprüft. Falls nicht, läuft der Wechsel dort doppelt; Ausweg: auf iOS nur Wechsel animieren, die ein Tipp in der App ausgelöst hat.

- Systemleisten auf Android: Eine installierte Web-App kann nicht hinter Statusleiste und unterer Leiste zeichnen. Der Hintergrund läuft deshalb an beiden Rändern weich in die Grundfarbe aus. Die Statusleiste folgt der Farbe der App zur Laufzeit. Die untere Leiste kennt nur die `theme_color` des Manifests; fehlt sie, folgt die Leiste dem Hell-/Dunkel-Modus des Handys. Deshalb gibt es mehrere Manifeste: Bei „Wie Gerät" eines ohne Farbe, bei fest gewähltem Hell oder Dunkel eines mit der Grundfarbe dieses Erscheinungsbilds, je Akzent-Vorgabe ein eigenes (bei eigener Farbe das der Standardfarbe). Die App verlinkt das passende; Chrome übernimmt einen Wechsel erst bei seiner nächsten Aktualisierung der installierten App (höchstens täglich) oder nach Neuinstallation.

## Einmalige Einrichtung an der Instanz

- In Authentik beim Mealie-Client die Rückkehr-Adresse von Duook eintragen (`https://<duook-adresse>/login`).
- Wer Kategorie oder Icon von Lebensmitteln ändern soll, braucht in Mealie das Recht „Kann organisieren". Zum Einkaufen ist es nicht nötig.
