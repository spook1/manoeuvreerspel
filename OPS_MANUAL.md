# Operations Manual & Handover - Manoeuvreerspel

> **Laatst bijgewerkt:** 6 december 2026
> **Project:** Manoeuvreerspel (TypeScript + Laravel/Docker)
> **Locatie:** `manoeuvreerspel.netwerkspel.nl`

---

## 1. Architectuur Overzicht

Het systeem bestaat uit twee delen die samenwerken via een Reverse Proxy:

1.  **Frontend (Web):**
    *   **Tech:** TypeScript, Vite, PixiJS.
    *   **Locatie:** `/home/admin/domains/manoeuvreerspel.netwerkspel.nl/public_html`
    *   **URL:** `https://manoeuvreerspel.netwerkspel.nl`
    *   **Deploy:** Automatisch via GitHub Actions (rsync).

2.  **Backend (API):**
    *   **Tech:** Laravel 11, PHP 8.4, Nginx, Docker Compose.
    *   **Locatie:** `/home/admin/domains/manoeuvreerspel.netwerkspel.nl/backend`
    *   **URL:** `https://manoeuvreerspel.netwerkspel.nl/api`
    *   **Deploy:** Handmatig (git pull + docker compose build/up) op de server.

## 2. Server & Toegang

*   **Host:** `netwerkspel.nl` (185.224.89.206)
*   **SSH User:** `admin` (Eigenaar bestanden) / `root` (Voor Docker commando's)
*   **SSH Key:** `deploy_key` (Lokaal in projectmap).
    *   Inloggen: `ssh -i deploy_key admin@netwerkspel.nl`

## 3. Configuraties & Wachtwoorden

### Database (MySQL DirectAdmin)
Deze database wordt gebruikt door de Laravel backend.
*   **Database:** `admin_manoeuvreerspel`
*   **User:** `admin_manoeuvreerspel`
*   **Password:** `U83UAG25YUsv2axRrt28`
*   **Host:** `172.17.0.1` (Docker Host Gateway) of `host.docker.internal`

### Laravel Backend (.env)
Locatie: `/home/admin/domains/manoeuvreerspel.netwerkspel.nl/backend/.env`
Belangrijke keys:
```ini
APP_ENV=production
APP_DEBUG=false
APP_URL=https://manoeuvreerspel.netwerkspel.nl

DB_CONNECTION=mysql
DB_HOST=host.docker.internal
DB_PORT=3306
DB_DATABASE=admin_manoeuvreerspel
DB_USERNAME=admin_manoeuvreerspel
DB_PASSWORD=U83UAG25YUsv2axRrt28
```

### GitHub Secrets
Ingesteld in repository `Settings -> Secrets -> Actions`:
*   `HOST`: `netwerkspel.nl`
*   `USERNAME`: `admin`
*   `REMOTE_DIR`: `/home/admin/domains/manoeuvreerspel.netwerkspel.nl/public_html/`
*   `SSH_PRIVATE_KEY`: *(Inhoud van deploy_key bestand)*

## 4. Deployment Procedures

### Frontend Deploy (Automatisch)
1.  Commit & Push naar `master`.
2.  GitHub Action `Deploy to Versio VPS` gaat draaien.
3.  Bouwt de app (`npm run build`) en uploadt de `dist/` map naar `public_html`.

### Backend Deploy (Semi-Automatisch)
Omdat de backend in Docker draait, moet deze soms herbouwd worden (bijv. nieuwe dependencies of PHP instellingen).

1.  **Lokaal:** Commit & Push wijzigingen in `backend/` map.
2.  **Server (SSH als root):**
    ```bash
    cd /home/admin/domains/manoeuvreerspel.netwerkspel.nl/backend
    
    # Code updaten (als je git hebt ingesteld, anders scp)
    # OF handmatig uploaden via SCP als git moeilijk doet:
    # scp -r -i deploy_key backend/* admin@netwerkspel.nl:.../backend/
    
    # 1. Herbouwen (nodig bij wijziging Dockerfile)
    docker compose build --no-cache app
    
    # 2. Herstarten
    docker compose up -d
    
    # 3. Cache legen (altijd goed na update)
    docker compose exec app php artisan optimize:clear
    ```

## 5. Directory Structuur op Server

```text
/home/admin/domains/manoeuvreerspel.netwerkspel.nl/
├── public_html/          <-- Frontend bestanden (index.html, assets)
│   ├── .htaccess         <-- Bevat NIET de proxy regels (die staan in DA config)
│   └── ...
└── backend/              <-- Laravel project
    ├── docker-compose.yml
    ├── Dockerfile
    ├── .env              <-- Connectie settings
    ├── nginx/            <-- Nginx config voor container
    ├── storage/          <-- Logs en sessies (chmod 777)
    └── app/              <-- Laravel code
```

## 6. DirectAdmin Config (Proxy)
Ingesteld via "Custom HTTPD Configurations" voor `manoeuvreerspel.netwerkspel.nl`:

```apache
|*if SUB="manoeuvreerspel"|
    ProxyRequests Off
    ProxyPreserveHost On
    ProxyPass /api http://127.0.0.1:8080/api
    ProxyPassReverse /api http://127.0.0.1:8080/api
    ProxyPass /sanctum http://127.0.0.1:8080/sanctum
    ProxyPassReverse /sanctum http://127.0.0.1:8080/sanctum
|*endif|
```
*Dit zorgt ervoor dat https://manoeuvreerspel.netwerkspel.nl/api/user aankomt bij de Docker container.*

## Onderhoudstoegang en HTTPS op 4 december 2026

De onderhoudssleutel van de PHP-patches staat lokaal in `C:/Users/User/.ssh/id_ed25519_codex_netwerkspel`. Daarmee werkt roottoegang via `ssh -i "$env:USERPROFILE/.ssh/id_ed25519_codex_netwerkspel" -o IdentitiesOnly=yes root@netwerkspel.nl`. De repositorysleutel `deploy_key` geeft toegang als `admin`.

Het spel gebruikt het gedeelde certificaat `/usr/local/directadmin/data/users/admin/domains/netwerkspel.nl.cert.combined`. De bijbehorende sleutel en certificaatbestanden zijn privé geback-upt op de server in `/root/codex-https-20261204/netwerkspel-cert-before.tgz`.

DirectAdmin meldt dat de licentie is verlopen en stelt daarom een gevraagde certificaatvernieuwing uit. De bestaande standalone client kan worden gestart met `/usr/local/directadmin/scripts/letsencrypt.sh renew netwerkspel.nl 4096`. Deze behoudt de domeinnamen uit het bestaande certificaat. Controleer na een geslaagde aanvraag `httpd -t` en laad Apache opnieuw met `systemctl reload httpd`. Verifieer vervolgens de certificaatketen en vervaldatum vanaf buiten de server. Herstel de DirectAdmin-licentie om de automatische taakverwerking weer te laten functioneren.
Herstel geslaagd. Het nieuwe certificaat is geldig tot 4 maart 2027. Apache is na een geslaagde configuratiecontrole herladen. Een externe HTTPS-controle geeft HTTP 200 en de officiële game-API is bereikbaar.

## Routes delen en wereldgrenzen — uitrolprocedure

Branch `codex/delen-en-wereldgrens` is gebaseerd op `2e1a031` van `codex/aanleguitdaging`. De bron staat in de lokale worktree `C:/Users/User/Documents/ChatGPT/manoeuvreerspel/implementation`. De oorspronkelijke branch blijft beschikbaar als terugvalpunt.

De frontend gebruikt nu `POST /api/shared-voyages` en `GET /api/shared-voyages/{token}`. Publiceer de backend en voer de nieuwe migratie `2026_12_04_160000_create_shared_voyages_table.php` uit voordat de nieuwe frontend wordt gepubliceerd. Gebruik de bestaande deploymentprocedure, maak eerst een databasebackup en voer daarna in de backendcontainer `php artisan migrate --force` en `php artisan optimize:clear` uit. De backend gebruikt de reeds aanwezige Sanctum-authenticatie. De nieuwe tabel bevat een kopie van haven/opdracht en route; bestaande havens en scenario's worden niet gewijzigd. Controleer de openstaande migraties vooraf: oudere role-migraties zijn MySQL-specifiek.

Een link geeft iedereen die de link heeft lees- en speeltoegang tot deze kopie. Officiële opdrachten kunnen gasten momenteel delen. De aparte drie beginnerslessen zijn uit de frontend verwijderd; oude leslinks krijgen een uitleg en een ingang naar de bestaande tutorial. Een eigen privé-haven/opdracht delen vereist eigendom en de rol pro, gamemaster of beheerder; beheerders kunnen ook andere bronnen delen. Een ontvanger mag een gedeelde kopie opnieuw delen met een eigen route. Dit geeft geen bewerkrechten op de oorspronkelijke haven. De routes zijn voorbeeldsporen, geen geverifieerde ranglijstresultaten. De bronhaven en opdracht moeten vooraf zijn opgeslagen. De kopie wordt op het moment van delen uit de opgeslagen bron gemaakt.

`worldBounds` is een optioneel veld in de haven-JSON. Het beperkt de hele cameraviewport en de boot tijdens het varen. De editor blijft vrij beweegbaar. Bestaande havens krijgen niet automatisch een grens: teken die per haven met Wereldgrens en sla op. Een grens is een rechthoekig speelgebied; kustvormen blijven aparte oeverobjecten.

Verificatie: productiebouw en twaalf Node-tests geslaagd; acht echte Laravel API-tests met veertig assertions geslaagd in een tijdelijke containerdirectory met SQLite in het geheugen. Productiegegevens zijn hierbij niet gebruikt. Browsercontrole bevestigt route delen/openen en terugkeren vanuit de lesuitleg naar het startscherm. Haven tekenen/opslaan/herladen en echte mobiele bediening vragen nog een gebruikersproef.

De lokale preview op `http://localhost:4322/` gebruikt een afzonderlijke API-simulatie en lokale opslag, geen productiebackend. Lokale testmaker: `preview@local.test`, wachtwoord `haven`. Deellinks uit deze preview werken alleen op deze computer. Startscript buiten de repository: `C:/Users/User/Documents/ChatGPT/manoeuvreerspel/local-preview/implementation.mjs`.

## Meegeleverde standaardinhoud — 6 december 2026

Voor de afsluitende gametekst is migratie `2026_12_06_180000_add_end_message_to_games_table.php` nodig. Voer die bij de backenduitrol uit vóór publicatie van de frontend met het nieuwe gamebuilderveld. Bestaande games krijgen een lege optionele tekst en gebruiken de standaardafsluiting. De gamebuilder bewaart de tekst bij de game; na het laatste level verschijnt deze samen met de route en het resultaat.

De lokale API-simulatie heeft twee testaccounts met wachtwoord `haven`: `preview@local.test` als maker met eigen kopieën en `gamemaster@local.test` als eigenaar van de lokale standaardinhoud. Alleen het lokale previewscript kent deze fictieve accounts. Lokale aanpassingen zijn opgeslagen in `local-preview/implementation-state.json` en vragen een afzonderlijke overdracht naar de server als ze bij livegang gewenst zijn.

`backend/database/data/standard-content.json` bevat de bestaande vijf officiële havens, dertien opdrachten en drie games uit de lokale kopie van de servercatalogus. Tutorial bevat de zes bestaande tutoriallevels. De basisset bevat inhoud en onderlinge verwijzingen; gebruikersaccounts, wachtwoorden en oorspronkelijke database-ID's worden niet geïmporteerd. De afzonderlijke Muiderzand-conceptkaart blijft een apart te beoordelen ontwerp.

Publiceer bij een backenduitrol ook `app/Console/Commands/InstallStandardContent.php` en `database/data/standard-content.json`. Na de normale migraties en het aanmaken van een beheerdersaccount kan een nieuwe installatie de basisset laden met:

```bash
php artisan game:install-standard-content --owner=BEHEERDER_ID
```

Zonder `--owner` kiest het commando de eerste bestaande admin of super admin. Het maakt zelf geen accounts aan. De opgegeven beheerder wordt eigenaar van de nieuwe standaardinhoud en kan die bewerken. Database-ID's en de volgorde binnen games worden tijdens import gekoppeld aan de daadwerkelijk aangemaakte records.

De import is één transactie. Zodra er al officiële havens, opdrachten of games bestaan, wordt de gehele basisimport overgeslagen. Daardoor blijven hernoemde havens, aangepaste lessen en spelvolgorde behouden en levert herhaald uitvoeren geen dubbele standaardinhoud op. Het commando vult een gedeeltelijk ingerichte officiële catalogus niet aan. Een update van bestaande lesinhoud vraagt een afzonderlijke, bewuste inhoudswijziging.

De huidige GitHub Actions-workflow publiceert uitsluitend de frontend uit `dist`. De basisimport hoort bij de backenduitrol hierboven. Een bestaande server blijft zijn database gebruiken. Lokaal getekende eigen havens komen via een afzonderlijke export/import of opslag op die server beschikbaar.

De basisset is opnieuw te genereren uit een catalogusexport met `node scripts/export-standard-content.mjs PAD_NAAR_CATALOGUS_JSON`. Controleer en commit de inhoudswijziging vóór een uitrol. De import is gecontroleerd met een tijdelijke SQLite-database, inclusief herhaald uitvoeren, behoud van bewerkingen en terugdraaien van een gedeeltelijk mislukte import.

Terugdraaien: gebruik de bij de daadwerkelijke livegang bewaarde bestanden hieronder. De nieuwe tabel en kolom kunnen blijven bestaan, zodat gedeelde gegevens behouden blijven bij een volgende uitrol. Het terugzetten van de spelversie vereist geen rollback van de databasemigraties.

## Livegang op 6 december 2026

Spelcode `c8af8d9` is gepubliceerd op `master` en `codex/delen-en-wereldgrens`. De frontenduitrol is geslaagd via [GitHub Actions](https://github.com/spook1/manoeuvreerspel/actions/runs/47668975517). Git-tag `before-live-2026-12-06-a96afee` bewaart de eerdere gepubliceerde bronversie. De oorspronkelijke lokale worktree en branch zijn behouden.

De backend is vóór de frontend bijgewerkt. Een vergelijking van alle applicatiebronbestanden met de server wees ook oudere, nog niet uitgerolde rolondersteuning aan. Veertien gewijzigde/nieuwe backendbestanden zijn vooraf apart klaargezet en op PHP-syntax gecontroleerd. De serverconfiguratie, dependencies en eerdere overige serverreparaties zijn behouden. Tijdens de korte backendupdate stond de API in onderhoud; daarna is die weer geopend. Beide migraties zijn geslaagd:

- `2026_12_04_160000_create_shared_voyages_table`
- `2026_12_06_180000_add_end_message_to_games_table`

Privéback-ups staan op de server in `/root/codex-deploy-manoeuvreerspel-20261206-c8af8d9-0a884e/`:

- `files-before.tgz`: volledige frontend en backend van vóór de uitrol.
- `database-before.sql.gz`: consistente database-export, inclusief routines, triggers en events.
- `backend-payload.json` en `apply-backend.py`: de gecontroleerde bestanden en het herstelprogramma voor deze backendupdate.
- `release-verified.json`: vastgelegde releasecontrole.

De export is gemaakt via de netwerknamespace van de gamecontainer. De databasegebruiker accepteerde geen verbinding via 127.0.0.1 vanaf de server zelf; via hetzelfde netwerk als de applicatie werkte de export wel. Tijdelijke clientcredentials zijn na de export verwijderd. De gzip- en tarbestanden zijn op leesbaarheid gecontroleerd.

Terugzetten van uitsluitend deze release, als root op de server:

```bash
backup=/root/codex-deploy-manoeuvreerspel-20261206-c8af8d9-0a884e
test -f "$backup/BACKUP_READY"
docker exec manoeuver_app php artisan down --retry=15
python3 "$backup/apply-backend.py" rollback
tar -xzf "$backup/files-before.tgz" -C /home/admin/domains/manoeuvreerspel.netwerkspel.nl public_html
docker exec manoeuver_app php artisan optimize:clear
docker exec manoeuver_app php artisan up
```

Dit herstelt de oude bestanden met behoud van de database-inhoud die na livegang is ontstaan. Een volledige databaseherstelactie is een afzonderlijke ingreep.

Live gecontroleerd via HTTPS: vijf officiële havens, dertien officiële scenario's, drie games en zes levels in Tutorial; gasttoegang tot officiële opdrachten; afscherming van `/api/user`; maken/openen van een scenariolink en een vrije-oefenlink; behoud van de fractionele windfactor bij opnieuw delen. Drie tijdelijke testlinks zijn daarna verwijderd. Accounts, havens, scenario's en games bleven respectievelijk 11, 7, 16 en 3. De vier frontend-buildassets kwamen byte voor byte overeen met de lokaal gecontroleerde build. Loginpagina, oude uitdaging-doorverwijzing en de Muiderzand-conceptkaart zijn bereikbaar. De gebruiker doet de visuele speeltest zelf.

De productiedatabase is behouden. De basisset is niet opnieuw geïmporteerd, omdat er al officiële inhoud aanwezig is. Fictieve lokale testaccounts, lokaal aangepaste tutorials en lokaal opgeslagen havens zijn niet overgezet. De Muiderzand-conceptbestanden zijn als statische bestanden gepubliceerd; het lokale havenrecord wordt daarmee niet automatisch in de live database aangemaakt.
