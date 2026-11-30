# Experiences

Diario di viaggio in italiano, con registrazione su invito. Ogni membro organizza luoghi, soggiorni, spostamenti e note in una timeline, consulta le tratte sulla mappa, fissa i viaggi preferiti e stampa il diario in PDF. Gli amministratori gestiscono membri e inviti.

## Prova la demo

Dalla radice del repository avvia `php -S localhost:8000 -t public` e apri [la demo locale](http://localhost:8000/#demo). I viaggi dimostrativi sono inclusi nel frontend. Per usare account e dati persistenti, configura il backend.

## Installazione

1. Prepara PHP 8.4 con PDO PostgreSQL, mbstring, OpenSSL e cURL. Il database deve supportare PostgreSQL e una connessione TLS con channel binding. Il ruolo usato dal setup deve poter creare lo schema `fil_v2` e le sue tabelle.
2. Crea la cartella `.private` nella radice e copia `config.example.php` in `.private/config.php`. Imposta `database_url` con la stringa di connessione fornita dal tuo database, oppure esporta `DATABASE_URL`. Inserisci la tua email in `admin_email` e l’indirizzo base dell’app in `app_url`.
3. Esegui `php scripts/setup.php` da terminale. Su una nuova installazione genera un invito amministratore in `.private/admin-activation.txt`. Aprilo per scegliere nome e password. Eseguire di nuovo il setup prima di attivare l’account sostituisce l’invito precedente.
4. Avvia il server locale come sopra. Dall’area Inviti puoi creare un link monouso. Configura SMTP per spedire gli inviti e per completare registrazioni con un invito senza destinatario. In questo caso il visitatore riceve un codice di sei cifre, valido dieci minuti nella stessa sessione.

## Integrazioni facoltative

- **Posta:** imposta host, porta, utente, password e mittente autorizzato nel blocco `smtp`. La porta 465 usa TLS implicito, la 587 usa STARTTLS.
- **Google Places:** inserisci una tua chiave in `google_maps_api_key` per i suggerimenti di località. Questa chiave viene consegnata al browser degli utenti autenticati. Limitala alle API necessarie e ai domini della tua installazione.
- **CARTO:** `carto_api_key` viene letta dal proxy PHP delle tile. La selezione manuale sulla mappa e i campi di testo consentono di inserire luoghi anche senza autocomplete.

## Struttura e pubblicazione

`public/` contiene la pagina web, JavaScript, stili, immagini e gli endpoint PHP. `server/` contiene accesso ai dati, schema SQL, gestione copertine e posta. Il frontend è distribuito direttamente, senza compilazione. Le attribuzioni delle risorse sono in [CREDITS.md](CREDITS.md).

In produzione usa HTTPS e configura la document root su `public/`. Mantieni `server/`, `scripts/` e `.private/` fuori dalla directory web. Puoi indicare un percorso alternativo al file di configurazione con `EXPERIENCES_CONFIG`. Imposta l’URL HTTPS finale prima di generare gli inviti.

## Personalizzazione

In configurazione lascia `nickname` vuoto per mostrare **Experiences**, oppure usa ad esempio `Luna` per ottenere **Luna Experiences** anche negli inviti email. Imposta `contact_email` per il contatto pubblico.

## Licenza

Il codice originale è distribuito con licenza MIT. Le risorse di terzi mantengono le proprie licenze e attribuzioni, elencate in CREDITS.md.

## Verifiche

Con Node.js esegui `node scripts/test-ui-logic.cjs`, `node scripts/test-overview.cjs` e `node scripts/test-lifecycle.cjs` dalla radice. Coprono la logica della timeline, dei preferiti in panoramica e delle date. Prima di pubblicare nuove versioni, controlla il diff staged: configurazioni locali, link di attivazione, backup e archivi di distribuzione possono contenere segreti.

## Aggiornamento delle sessioni

Sulle installazioni esistenti esegui ‘php scripts/upgrade-session-version.php’ prima di distribuire il nuovo codice. Gli utenti accederanno nuovamente. Le sessioni scadono dopo 30 minuti di inattività o 12 ore dal login.
