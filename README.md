# New Experiences

[English](#english) · [Italiano](#italiano)

## English

New Experiences is an invitation-only travel journal in English and Italian. Plan a trip on a timeline, group companions, connect places on a map, save notes, share selected trips and print an itinerary to PDF. Members can create invitations. Administrators can manage accounts, review events and revoke invitations.

### Upgrading from v2

The [v2 branch](https://github.com/ffiltech/Experiences/tree/v2) preserves the previous application. [Download the final v2 snapshot](https://github.com/ffiltech/Experiences/archive/refs/tags/v2-final.zip) for an exact copy.

Back up the database and keep your private configuration outside the checkout. Install this version in a separate directory, transfer the settings to the new configuration format and run the setup below. It keeps the existing `fil_v2` tables and adds password recovery. Ensure the public contact address is set. Verify sign-in and existing trips before switching the web root to the generated `public/` directory. Keep the old installation available for rollback.

### Explore the demo

The repository includes a ready-to-run build and the editable Astro source. From the repository root, run the following command and open [the English demo](http://localhost:8000/en.html#demo).

```sh
php -S localhost:8000 -t dist/public
```

The demo uses sample trips. Accounts, email and persistent changes require the setup below. The PHP development server is for local use only.

### Install

Use PHP 8.2 or newer with PDO PostgreSQL, mbstring, OpenSSL and cURL. PostgreSQL must support TLS, SCRAM and channel binding. Use an empty database or review the existing fil_v2 schema and back it up before installation.

1. Copy the example below. Keep all private settings outside the web root.
2. Fill in the private file. Set database_url or export DATABASE_URL. Set app_url to the final HTTPS base URL including any subdirectory. For local testing, use http://localhost:8000. Set admin_email for the first administrator and contact_email for public support. Use a trusted CA file in ca_file to verify the database host. Without it, the driver uses required TLS and channel binding.
3. Run setup from the project root. It creates the schema and writes the configured public and server folders. Only public should be web-accessible. The process running PHP must be able to read the generated files and private configuration.

```sh
mkdir -p .private
cp config.example.php .private/config.php
chmod 700 .private
chmod 600 .private/config.php
# Edit .private/config.php before continuing.
php scripts/setup.php
php -S localhost:8000 -t public
```

4. Open the link in .private/admin-activation.txt privately. It expires in seven days. Register, then delete the file. Running setup again before activation replaces the link. Existing administrators are preserved.
5. For production, enforce HTTPS at the host, configure the document root as public and keep server beside it. EXPERIENCES_CONFIG can point to an absolute private PHP configuration path. Preserve the noindex directives and verify that unauthenticated trip requests return HTTP 401. Static-only hosting cannot run the PHP API.

### Personalize

Set nickname to **New** for **New Experiences**, **Luna** for **Luna Experiences**, or an empty string for **Experiences**. The nickname accepts up to 24 letters, numbers, spaces, dots, underscores or hyphens. Run setup again after changes. It updates the wordmark, page titles, support contact and email templates. Review the privacy text and map providers for your installation before launch. The language switch remembers the choice in the browser.

### Email and access

Configure smtp with an authorized sender, host, port, username and password. Port 465 uses implicit TLS and 587 uses STARTTLS. Recipient-specific invitations bind registration to the selected email. Open invitations require a six-digit email code in the requesting browser within ten minutes.

Forgot password sends a separate code. Five failed attempts lock that request. A valid code triggers a second message with a random password. Sign in within 30 minutes to activate it and invalidate previous sessions. Until activation the old password still works. The emailed password remains valid after activation until changed. Change it in Profile and confirm it in the second field. Pasting is supported. Because the inbox retains the message, changing the password promptly is recommended.

The recovery table stores a keyed code digest, status, timestamps and attempt count. The session holds the separate verification key. Requests older than seven days are purged on the next recovery request. Never commit private files, activation links, mail captures or database exports.

### Optional services and development

Google Places suggestions use google_maps_api_key on the server. CARTO layers use carto_api_key via the tile proxy. Both can stay empty. External pictures and maps require network access. Review [credits and provider terms](CREDITS.md).

To edit the frontend, use Node 24, npm and Bash locally. Run `npm ci`, `npm run build` and then `php scripts/setup.php`. Edit src, including en.json and errors.en.json, and commit the neutral dist build. The generated public and server folders are ignored. No Node process runs on the production server.

Original project code is provided under the [MIT license](LICENSE). Third-party licenses are in licenses.

---

## Italiano

New Experiences è un diario di viaggio su invito, disponibile in italiano e inglese. Organizza tappe e spostamenti in ordine cronologico, raggruppa i compagni, consulta la mappa, aggiungi note, condividi singoli viaggi e stampa l’itinerario in PDF. I membri possono creare inviti. Gli amministratori possono gestire gli account, consultare gli eventi e revocare gli inviti.

### Aggiornamento dalla v2

Il [ramo v2](https://github.com/ffiltech/Experiences/tree/v2) conserva l'applicazione precedente. Puoi anche [scaricare lo ZIP dell'ultima v2](https://github.com/ffiltech/Experiences/archive/refs/tags/v2-final.zip).

Esegui un backup del database e conserva la configurazione privata fuori dal repository. Installa questa versione in una cartella separata, trasferisci le impostazioni nel nuovo formato ed esegui il setup descritto sotto. Il setup conserva le tabelle `fil_v2` esistenti e aggiunge il recupero password. Imposta il contatto pubblico. Verifica l'accesso e i viaggi esistenti prima di spostare la radice web sulla cartella `public/` generata. Conserva la vecchia installazione per un eventuale ripristino.

### Prova la demo

Il repository include sia la versione pronta all’uso sia i sorgenti Astro. Dalla radice del progetto esegui il comando seguente e apri [la demo italiana](http://localhost:8000/#demo).

```sh
php -S localhost:8000 -t dist/public
```

La demo utilizza viaggi di esempio. Per account, email e salvataggio dei dati completa l’installazione. Usa il server integrato di PHP solo in locale.

### Installazione

Occorre PHP 8.2 o successivo con PDO PostgreSQL, mbstring, OpenSSL e cURL. PostgreSQL deve supportare TLS, SCRAM e channel binding. Usa un database vuoto oppure controlla lo schema fil_v2 esistente ed esegui un backup prima di procedere.

1. Copia il file di esempio come indicato sotto. Conserva tutte le impostazioni private fuori dalla directory web.
2. Compila il file privato. Imposta database_url o esporta DATABASE_URL. In app_url inserisci l’indirizzo HTTPS definitivo, inclusa l’eventuale sottocartella. Per le prove locali usa http://localhost:8000. Inserisci l’email del primo amministratore in admin_email e il contatto pubblico in contact_email. In ca_file specifica il percorso di un certificato CA attendibile per verificare l’identità del server PostgreSQL. In sua assenza il driver richiede TLS e channel binding.
3. Avvia il setup dalla radice del progetto. Crea lo schema e genera le cartelle personalizzate public e server. Esponi sul web solo public. Il processo PHP deve poter leggere i file generati e la configurazione privata.

```sh
mkdir -p .private
cp config.example.php .private/config.php
chmod 700 .private
chmod 600 .private/config.php
# Modifica .private/config.php prima di continuare.
php scripts/setup.php
php -S localhost:8000 -t public
```

4. Apri in privato il link contenuto in .private/admin-activation.txt. Hai sette giorni per registrarti. Elimina il file dopo l’attivazione. Ripetendo il setup prima dell’attivazione viene generato un nuovo link. Gli amministratori esistenti vengono conservati.
5. In produzione abilita HTTPS sull’hosting, imposta public come radice web e mantieni server accanto a public. EXPERIENCES_CONFIG permette di indicare il percorso assoluto di un file di configurazione privato. Conserva le direttive noindex e verifica la risposta HTTP 401 per i viaggi senza autenticazione. Il backend PHP richiede un hosting che esegua codice lato server.

### Personalizzazione

Imposta nickname su **New** per **New Experiences**, su **Luna** per **Luna Experiences** oppure lascialo vuoto per **Experiences**. Sono ammessi fino a 24 caratteri tra lettere, numeri, spazi, punti, trattini bassi e trattini. Ripeti il setup per aggiornare il marchio, i titoli, il contatto pubblico e le email. Adatta l’informativa sul trattamento dei dati e i fornitori delle mappe alla tua installazione. Il selettore della lingua memorizza la preferenza nel browser.

### Email e accesso

Configura smtp con mittente autorizzato, server, porta, utente e password. La porta 465 usa TLS implicito e la 587 usa STARTTLS. Gli inviti nominativi vincolano la registrazione all’indirizzo scelto. Gli inviti senza destinatario richiedono un codice email di sei cifre da inserire nello stesso browser entro dieci minuti.

Password dimenticata invia un codice separato. Cinque tentativi errati bloccano la richiesta. Dopo la verifica ricevi una seconda email con una password casuale. Accedi entro 30 minuti per attivarla e invalidare le vecchie sessioni. Prima dell’attivazione resta valida la password precedente. Dopo il primo accesso la password ricevuta resta valida fino alla modifica. Puoi cambiarla dal Profilo e ripeterla nel campo di conferma. Puoi anche incollarla. Poiché il messaggio resta nella casella email, è consigliabile cambiarla subito.

La tabella di recupero conserva una firma protetta del codice, esito, orari e numero di tentativi. La chiave di verifica rimane nella sessione. Alla richiesta successiva vengono eliminati i record più vecchi di sette giorni. Tieni fuori dal repository configurazioni private, link di attivazione, messaggi di prova ed esportazioni del database.

### Servizi facoltativi e sviluppo

Google Places usa google_maps_api_key sul server. I livelli CARTO utilizzano carto_api_key tramite il proxy dei tasselli. Puoi lasciare vuote entrambe le chiavi. Le immagini e le mappe esterne richiedono una connessione. Consulta [crediti e condizioni dei fornitori](CREDITS.md).

Per modificare il frontend usa Node 24, npm e Bash in locale. Esegui `npm ci`, `npm run build` e poi `php scripts/setup.php`. Aggiorna i sorgenti in src, inclusi en.json ed errors.en.json, e pubblica la build neutra dist nel repository. Le cartelle generate public e server sono ignorate da Git. In produzione non occorre un processo Node.

Il codice originale è distribuito con [licenza MIT](LICENSE). La cartella licenses raccoglie le licenze di terze parti.
