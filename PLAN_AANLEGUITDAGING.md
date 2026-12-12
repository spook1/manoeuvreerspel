# Stappenplan voor speelbaarheid en interface

## Actueel overdrachtsplan — bijgewerkt op 12 december 2026

De prioriteiten hieronder zijn leidend voor de volgende ronde. De lokale route/deelproef is positief beoordeeld. Daarna zijn de menubalk en ontwerpkeuzes besproken. De gebruiker heeft ingestemd met de eerste navigatiestap, hoofdmenu openen en de poging of het editorwerk hervatten. Deze stap staat lokaal ter beoordeling. De afgesproken registratiegrens voor verder spelen vraagt nog backendwerk.

**Lokale proef klaar op 12 december:** tijdens actieve tutorialgames en het herhalen van hun levels is de zwevende knop verborgen. Vrij oefenen heeft Route bekijken en delen in het bestaande ⚙-menu. Het routevenster sluit dat menu en keert met Verder varen terug naar dezelfde poging. Op de resultaatkaart staat de primaire vervolgactie eerst, gevolgd door een kleinere Route delen-knop. De knoppenstrook blijft bij scrollen in een laag venster zichtbaar. Route-opname, deellinkgegevens, simulatie en voortgangsregels zijn behouden. De zwevende knop bij andere games en losse gedeelde opdrachten is in deze beperkte stap niet gewijzigd.

**Controle en testomgeving:** build en vijftien bestaande Node-tests slagen. In de lokale browser zijn 844 × 390 en 667 × 375 gebruikt: tutorial zonder zwevende knop, eerste level afronden, vervolgactie vóór Delen, doorgaan naar les 2, vrij oefenen → ⚙ → route bekijken → Verder varen. De resultaatknoppen liggen na de correctie binnen het lage venster. Dit controleert de responsive weergave en klikpaden, geen echte meerpuntsaanraking. Op verzoek van de gebruiker blijft de server uitsluitend op localhost:4322; er zijn geen firewallregels toegevoegd. Voor deze proef geen netwerkadres of open poorten gebruiken. De gebruiker kan zijn eigen browser met apparaatmodus op een liggend telefoonformaat zetten. De live versie is ongewijzigd.

### Nieuwe prioriteiten: een rustiger en beter speelbaar spel

#### Lokale bouwstap na de ontwerpkeuzes — 12 december

Hoofdmenu heeft op desktop en tijdens het varen op een klein scherm dezelfde naam. De knop opent een pauzevenster. Verder varen sluit het venster met dezelfde boot, score, route en poging. Opdrachttimers en wachttijd bij aanleggen staan tijdens deze pauze stil. Ook de bestaande opdrachtuitleg en het routevenster pauzeren nu de opdrachttimers. Toetsen in het hoofdmenu bedienen de boot en editors niet. Escape en het kruisje hervatten de onderliggende omgeving.

De hoofdmenuacties in de haven-, scenario- en speleditor openen hetzelfde venster. Verder bewerken keert terug naar het bestaande ontwerp, met behoud van tekstvelden, geselecteerde objecten, toolkit en scenario-volgorde. Er wordt bij het openen en sluiten geen editor opnieuw geladen. Spel kiezen en Vrij oefenen vervangen de huidige context pas nadat ze daadwerkelijk worden gekozen.

Als een maker vanuit dit menu een andere omgeving kiest, verschijnt voorlopig altijd Editor verlaten? met Verder bewerken en Verlaten en doorgaan. Deze bevestiging vraagt ook bij ongewijzigd werk aandacht. Opslaan gebeurt via de bestaande editor. Het herkennen van onopgeslagen wijzigingen en een directe actie Opslaan en doorgaan horen bij de volgende editorstap. Selecteren van andere inhoud binnen een editor gebruikt nog het eerdere gedrag.

Gecontroleerd met build en zeventien Node-tests. Twee regressietests controleren het stilzetten en hervatten van deadlines/aanlegtijd en het leegmaken van wachtende stuur-/gascommando's. Browsercontrole op 667 × 375 en 1280 × 800 omvat tutorial hervatten, overstappen naar vrij oefenen, tekst behouden in de haven- en scenario-editor, de spelnaam en scenario-volgorde behouden in de speleditor en vertrek bevestigen of annuleren. De server blijft uitsluitend op localhost:4322. De preview gebruikt eigen testinhoud. Voor een volgende publicatie eerst de lokale proef laten beoordelen.

De overige vormgevingskeuzes geven de richting voor vervolgwerk. Rustige donkerblauwe vensters, één accentkleur voor de primaire actie, een zichtbare actieve modus en consistente termen. Daarna volgen de ingang Maken, aparte acties voor Openen/Nieuw en het scheiden van spelkeuze en opnieuw spelen. Eerst het hervatten in de praktijk beoordelen voordat een volgende bouwstap wordt gekozen.

#### Inventarisatie menubalk, terugwegen en kleuren — 12 december

Deze inventarisatie beschrijft de uitgangssituatie op lokale commit `761f0ce`, vóór de bovenstaande navigatiestap. Zichtbaarheid en gedrag zijn afgeleid uit HTML/CSS, rollen en handlers. De browsercontrole van de nieuwe stap staat hierboven.

**Hoofdbevinding:** de balk combineert moduswissels, inhoud kiezen, inhoud maken en spelbediening. Teruggaan kan een venster sluiten, naar vrij oefenen gaan, de poging beëindigen of het hoofdmenu openen. Labels en symbolen maken die verschillen onvoldoende expliciet.

##### Situaties, zichtbare keuzes en terugwegen

| Situatie | Balk en selectie | Teruggaan en aandachtspunt |
| --- | --- | --- |
| Eerste tutorialstart / opdrachtuitleg | Tutorial gebruikt de gewone spelmodus; op desktop de spelbalk met gameselectie, op klein scherm het compacte HUD onder de uitleg. | OK start de opdracht. Tutorial heeft geen eigen navigatiemodus. |
| Spellen kiezen, nog geen actieve game | Spel, Oefenen, Haven Editor en extra editors volgens rol. Gamekeuzelijst met standaardgames, eigen games en afgeronde oefeningen. Wind/snelheid, focus, herstart en help. | Geen vaste Hoofdmenu-actie in de desktopbalk. Op klein scherm verschijnt hier de volledige balk; ruimte per rol nog visueel controleren. |
| Tutorial spelen of een les herhalen | Desktop: dezelfde spelbalk, gameselectie, score/voortgang/schroefinformatie. Klein scherm: ☰, centreren, herstart en compacte informatie. Geen instellingen in spelmodus. | ☰ beëindigt de lopende poging en toont Spelmenu. Geen zwevende deelknop in de lokale proef. |
| Gewone game spelen | Zoals tutorial. Een andere game selecteren beëindigt de oude sessie en start de gekozen game. | Zelfde ☰-afsluiting. De zwevende routeknop bestaat hier in de lokale proef nog wel. |
| Los gedeeld scenario | Gewone spelmodus, maar geen actieve gamereeks/levelteller vanuit GameRunner. Tijdens varen op klein scherm compact HUD. | ☰ verlaat de losse poging. De resultaatkaart biedt Opnieuw proberen en delen; geen eigen uitnodigingsoverzicht als terugbestemming. |
| Vrij oefenen: haven kiezen | Spel, Oefenen actief, Haven Editor en extra makersknoppen volgens rol. Havenlijst met Nieuw Ontwerp, standaardhavens en eigen cloudhavens; ⚙, focus, herstart en help. | Desktop heeft geen vaste hoofdmenuactie. Na havenkeuze/actief oefenen gaat een klein scherm over op het compacte HUD. |
| Vrij oefenen: tijdens varen | Desktop dezelfde oefenbalk; klein scherm ☰, centreren, herstart en ⚙. | ⚙ → Route bekijken en delen hervat daarna dezelfde poging. ☰ beëindigt de oefensessie en begint een nieuwe route-opname. Andere haven kiezen zet de boot terug en begint een nieuw spoor. |
| Haveneditor | In de bovenbalk alleen de modusknop Haven Editor; globale selecties verborgen. Eigen toolkit met Bewerk Haven, naam, gereedschappen en opslag. Focus/herstart/help blijven generiek zichtbaar; ⚙ verborgen. | ← Hoofdmenu opent Spelmenu. ✕ sluit naar vrij oefenen. _ verbergt alleen de toolkit en laat de editor actief. |
| Scenario-editor | Alleen Scenario Editor als modusknop. Eigen keuzelijst Nieuw Scenario/Standaard/Mijn Scenario's met havennaam, daarnaast een Haven-keuzelijst en scenario-instellingen. Globale selecties verborgen; ⚙ wel beschikbaar. | ← Hoofdmenu opent Spelmenu; ✕ sluit naar vrij oefenen. Andere haven kiezen maakt de huidige scenariokeuze leeg. |
| Game-editor | Alleen Game Editor als modusknop. Venster heet Game Builder, met eigen gamekeuzelijst, naamveld, scenariozoeklijst en geordende scenarioreeks. | ← Hoofdmenu opent Spelmenu; Sluiten gaat naar vrij oefenen. Vanuit actieve game opent die game; vanuit vrij oefenen begint de ingang met een nieuw concept. |
| Spelmenu | Verder spelen, Spel kiezen en Vrij oefenen, plus ✕ en klikken buiten de kaart. Geen directe editoringangen op deze kaart. De onderliggende balk blijft bestaan. | ✕ verbergt alleen de kaart. Een al beëindigde poging komt daardoor niet terug. Verder spelen start het laatst onafgemaakte level vanaf het begin. |
| Admin | Rode Admin-knop alleen voor admin/super admin. Eigen overlay met Gebruikers/Havens/Scenario's/Games en Sluiten. | Sluiten verbergt alleen het beheerportaal en laat de eerdere context staan; anders dan Sluiten in de drie editors. |
| Inloggen/registreren | Aparte pagina met wissel tussen aanmelden/registreren en Terug naar het spel (Gast). | Terug laadt index.html opnieuw. Aanmelden volgt de meegegeven bestemming of de normale spelstart, zonder algemene terugkeer naar de vorige editor/poging. |

**Rollen:** Spel, Oefenen en Haven Editor zijn ook voor gasten zichtbaar; een haven tekenen mag lokaal, opslaan kent eigen aanmeld-/rechtenstappen. Scenario Editor en Game Editor verschijnen voor Pro, Gamemaster en beheerder. Admin verschijnt alleen voor admin/super admin. Officiële inhoud mogen zien betekent niet automatisch dat het origineel overschrijfbaar is; eigenaar/beheerder-controle en Kopie opslaan blijven nodig.

**Responsief:** alleen tijdens een actieve speelsessie onder 900 px vervangt het compacte HUD de volledige balk. Keuzeschermen en editors krijgen de volledige balk terug. In editors verdwijnen de andere modusknoppen op beide schermgroottes. De game-editor heeft daarnaast twee kolommen die afzonderlijk op klein scherm beoordeeld moeten worden. Identieke menubetekenis is dus nog niet hetzelfde als identieke bereikbaarheid.

##### Wat de keuzelijsten werkelijk doen

| Lijst | Inhoud en effect |
| --- | --- |
| Haven bij vrij oefenen | Standaard, Mijn Cloud Havens en Nieuw Ontwerp onder Acties. Haven kiezen begint een vrije poging. Nieuw Ontwerp opent de haveneditor met de huidige havencontext; werkelijk leeg beginnen zit in de editor. Het label suggereert dus meer dan de ingang doet. |
| Bewerk Haven in haveneditor | Nieuwe Haven (Leeg), Standaard, Mijn Havens. Vervangt de actieve haven of maakt werkelijk een leeg ontwerp. Geen uniforme waarschuwing voor gewijzigd, niet-opgeslagen werk gevonden. |
| Game bij spelen | Standaard Games, Mijn Games en Afgeronde oefeningen herhalen. Games starten/hervatten en losse levels herhalen zijn verschillende handelingen in één lijst. De geselecteerde waarde wordt na de actie leeggemaakt en toont dus niet steeds de actieve game. |
| Scenario in de bovenbalk | Oude selectie bestaat nog in HTML en wordt gevuld, maar is verborgen in de normale modi. Niet presenteren als een bestaande zichtbare speleringang. |
| Bewerk Scenario plus Haven | Alle standaard/eigen scenario's, op haven/naam gesorteerd en voorzien van havennaam. Scenario kiezen laadt zijn haven. Een andere Haven kiezen filtert niet alleen: de huidige scenariokeuze wordt gewist en een nieuw concept begint. |
| Game openen in Game Builder | Nieuwe Game Maken, Standaard Games, Mijn Games. Kiezen vervangt het actieve gameconcept. Links scenario's kiezen voegt ze aan de reeks toe en opent geen scenario-editor. Geen generieke bescherming tegen niet-opgeslagen wijzigingen gevonden. |

##### Verschillende betekenissen van terug en sluiten

- Mobiel ☰ gebruikt abortGameSession: reset de scenario-runner, stopt de game en toont Spelmenu. De lopende poging is daarna niet met ✕ te hervatten; de opgeslagen levelvoortgang bepaalt opnieuw starten.
- Hoofdmenu in editors gebruikt openMainMenu: sluit editorpanelen, schakelt eerst naar vrij oefenen en toont daarna Spelmenu. De onderliggende context verschilt dus van ☰ vanuit spelen.
- De ✕/Sluiten-acties van de drie editors eindigen op vrij oefenen, via verschillende codepaden. Ze onthouden niet standaard vanwaar de editor is geopend. De andere modusknoppen zijn binnen de editors verborgen.
- Het routevenster pauzeert en hervat. In de centrale update-lus staan ook Spelmenu en opdrachtuitleg als pauzevoorwaarde; Help, Instellingen en Admin staan niet in diezelfde lijst. Gewenst pauzegedrag afzonderlijk kiezen: live instellingen in vrij oefenen kunnen juist nuttig zijn.
- Herstart heet generiek Herstart Level, maar in editors en vrij oefenen zet de actie alleen de boot terug. Focus op boot en Centreer op boot gebruiken verschillende titels voor dezelfde functie.

##### Kleuren en actieve toestand

| Onderdeel | Huidige kleur | Betekenis/verwarring |
| --- | --- | --- |
| Spel | Oranje/geel #f59e0b | Vaste moduskleur. |
| Oefenen | Groen #22c55e | Moduskleur; groen wordt elders ook voor een actieve standaardstatus gebruikt. |
| Haven Editor | Blauw #3b82f6 | Lijkt op de kleur voor opslaan/doorgaan. |
| Scenario Editor | Paars #8b5cf6 | Eigen moduskleur. |
| Game Editor | Roze #ec4899 | Het Game Builder-venster gebruikt juist algemene blauwe/grijze acties. |
| Admin | Rood #ef4444 | Dezelfde kleurenfamilie als verwijderen/fouten; beheer openen is niet destructief. |
| Opslaan en primaire vervolgacties | Algemeen primair blauw #2563eb | Gedeelde actiekleur in de vernieuwde componenten. |
| Kopie opslaan, Sluiten, Hoofdmenu, Delen | Overwegend donkergrijs | Verschillende knopklassen en maten bestaan nog. |
| Markeer als Standaard / is standaard | Paars of groen volgens status | Kleur drukt hier status uit, terwijl de modusknoppen kleur voor een functie gebruiken. |

Modusknoppen gebruiken opacity 0,55 voor inactief, 0,8 voor hover en 1 voor actief. Beschikbaar-inactief kan daardoor op uitgeschakeld lijken. Op deze knoppen is geen expliciete aria-pressed of aria-current aangetroffen. Actief, toetsenbordfocus en echt uitgeschakeld moeten ook door vorm/tekst herkenbaar zijn. De regels staan verspreid over index.html, style.css en JavaScript dat zichtbaarheid/active-klassen wijzigt.

##### Zes essentiële ontwerpvragen vóór aanpassen

1. **Moet Hoofdmenu tijdens varen pauzeren of de huidige poging beëindigen?** Advies: openen pauzeert; sluiten of Verder varen hervat dezelfde poging. Pas een andere opdracht kiezen of Opnieuw beëindigt die poging. Hervatten na paginaherlading mag volgens de eerdere afspraak vanaf de levelstart blijven werken. Dit vraagt een wijziging aan het huidige ☰-gedrag.
2. **Willen we in alle drie editors één herkenbare uitgang naar Hoofdmenu, of ook terug naar de vorige context?** Advies: dezelfde expliciete Hoofdmenu-knop op een vaste plek, met een uniforme Opslaan/Verwerpen/Annuleren-keuze bij gewijzigd werk. Verberg toolkit blijft apart. Beslis daarna of ✕/Sluiten nog een eigen, duidelijk benoemde betekenis nodig heeft.
3. **Moeten keuzelijsten alleen bestaande inhoud openen, met Nieuw als aparte actie?** Advies: behoud de vertrouwde lijsten, maar scheid openen van maken. Geef games en losse oefeningen herhalen duidelijke labels/groepen. Bij Haven wijzigen in de scenario-editor expliciet kiezen tussen filteren, bestaand scenario verplaatsen en een nieuw scenario beginnen; geen onbedoelde stille reset.
4. **Welke modusknoppen moeten per rol en in een editor blijven staan?** Behoud de bestaande ingangen als uitgangspunt. Kies expliciet of makers rechtstreeks tussen hun editors mogen wisselen en of Haven Editor voor gasten zichtbaar blijft. De eerder verworpen vervanging door één algemene Menu-knop is hiermee niet opnieuw goedgekeurd.
5. **Vaste kleur per modus behouden, of neutrale tabs met een duidelijke actieve markering?** Advies: neutrale inactieve knoppen met een actieve markering in tekst/rand; eventueel huidige moduskleuren als klein accent. Beschikbaar-inactief moet anders ogen dan echt uitgeschakeld. Eerst samen kiezen, geen nieuwe complete huisstijl maken.
6. **Krijgen actie- en statuskleuren overal dezelfde betekenis?** Voorstel: blauw voor primair, grijs voor secundair/terug, rood voor destructief/fout en groen voor succes/status. Admin krijgt dan gewone navigatiestijl in plaats van waarschuwingrood. Spreek ook consequente namen af: Game/spel, scenario/oefening, Game Editor/Game Builder, Hoofdmenu/Spelmenu en Oefenen/Vrij oefenen.

Beantwoord eerst vraag 1 en 2, daarna selectie/rollen en vervolgens kleur/terminologie. Leg gekozen gedrag vast in één overgangstabel: huidige context, actie, bestemming en behoud van poging/concept. Test daarna per rol op desktop en klein browservenster: drie editors verlaten, gewijzigd werk bewaren/annuleren, game versus herhaalde oefening kiezen, scenario/haven wisselen, menu openen/sluiten tijdens varen en terug na inloggen. Nieuwe invoerbeveiliging of menu-pauzeren zijn voorstellen, geen onderdeel van de gebouwde route/deelproef.

Bronnen: index.html (balk/modusregels/editorpanelen), src/main.ts (mobiel menu/pauzeren), GameManager.ts (overgangen/rollen/selecties), HarborEditor.ts, ScenarioEditorController.ts en GameBuilderController.ts (editoracties), AdminPanel.ts, LoginPage.ts en style.css/interface.css. Alleen documentatie aangepast; geen nieuwe speltests voor deze inventarisatie.

Bronnen: deze projectchat, de mobiele praktijktest van de gebruiker en de teruggevonden ChatGPT-chat [Interface verbeteren](https://chatgpt.com/c/6b15b2f2-9f2c-83ea-8519-a30bfc7e85d1). Die andere chat bevat conceptuele aanbevelingen zonder repositoryonderzoek of daadwerkelijke speeltest. De voorstellen worden hier getoetst aan wat al gebouwd is. Auditprompts, schetsen, modeladviezen en tokenramingen uit die chat zijn geen uitvoeringsopdracht.

**Waarneming en bevestigde keuze:** op de telefoon stond Route & delen al bij de allereerste keer spelen prominent over het vaarbeeld. De gebruiker heeft daarop gekozen voor geen zwevende deelknop tijdens de tutorial, delen klein na ieder level vanaf de eerste les en route bekijken/delen via het menu bij vrij oefenen. Een latere introductie pas na de hele tutorial is voor deze proef niet gekozen.

**Hoofddoel:** de speler begrijpt de opdracht en kan de boot bedienen met voldoende zicht op het vaarwater. Introduceer overige mogelijkheden wanneer ze nuttig worden. Behoud de bestaande functies, zes gamemaster-tutoriallevels, voortgang, spelregels, vaarfysica, makersrechten en route-opname. De bestaande donkerblauwe componentstijlen blijven de basis; er komt geen nieuw totaalontwerp of extra instrumentenbalk op basis van een schets.

#### Route opnemen, bekijken en delen: drie afzonderlijke keuzes

Het spoor blijft in iedere poging opgenomen en getekend. Een minder zichtbare deelknop betekent geen verlies van het spoor of de deelfunctie. De eerdere eis dat Route & delen overal als directe knop bereikbaar blijft, is voor tutorial en vrij oefenen vervangen door de bevestigde keuze hierboven. Die onderdelen en de bescheiden deelactie op de resultaatkaart zijn lokaal gebouwd. De verdere menuvoorstellen voor gewone games en losse gedeelde opdrachten blijven vervolgwerk.

| Situatie | Voorgestelde plaats van route en delen |
| --- | --- |
| Eerste bezoek en tijdens tutoriallevels | Geen zwevende deelknop over het vaarwater. Toon de opdracht, noodzakelijke bediening en het gevaren spoor. |
| Na een tutoriallevel | De route blijft op het resultaatvenster zichtbaar. De bestaande vervolgactie is primair; Delen is vanaf de eerste les optioneel en visueel ondergeschikt. Aanwezige herstartmogelijkheden behouden; in deze stap geen nieuwe resultaatknop toegevoegd. |
| Tijdens een gewoon spellevel | Later voorstel: een rustige ingang via een bestaand menu, met behoud van dezelfde poging na sluiten. De zwevende knop blijft in deze beperkte proef bestaan. De precieze plek samen kiezen. |
| Na een gewoon level of een mislukte poging | Route en relevante resultaten bij elkaar. Opnieuw/Verder gaan vóór Delen, zonder verplicht deel- of registratiescherm tussendoor. |
| Vrij oefenen en varen in een eigen haven | Er is geen automatisch leveleinde. Route bekijken en delen staan daarom in het bestaande ⚙-menu. Geen zwevende deelknop; dezelfde poging kan daarna verder varen. |
| Ontvanger van een deellink | Het voorbeeldspoor en de opdracht blijven begrijpelijk. Na de eigen poging dezelfde resultaatkaart met opnieuw proberen en optioneel delen; de afgesproken registratiegrens verandert niet. |

**Bevestigd en lokaal gebouwd:** laat na het eerste tutoriallevel de eigen route zien en bied Delen klein aan, naast de duidelijke vervolgactie. Dat verbindt delen aan een concrete prestatie zonder de eerste vaartaak te onderbreken. De korte uitleg staat op de resultaatkaart, zonder extra onboardingvenster.

**Bewaard alternatief voor een latere evaluatie:** delen pas na de volledige tutorial introduceren. Dit is voor de huidige proef niet gekozen. Een archief van alle pogingen bestaat niet automatisch door route-opname en is geen onderdeel van de eerste proef. Er zijn geen voorkeursinstelling, voortgangsdrempel of verplicht deelmoment toegevoegd.

Mobiel en desktop krijgen dezelfde betekenis en beschikbaarheid per spelcontext. De plaats en afmetingen mogen zich aan het scherm aanpassen. Het verplaatsen van tussentijds bekijken/delen mag pauzeren, timers, herstart, score of voortgang niet wijzigen.

#### Wat we uit Interface verbeteren meenemen

| Aanbeveling uit de andere chat | Vertaling naar dit project |
| --- | --- |
| Rustig vaarbeeld, informatie op het juiste moment | Eerst de prominente deelknop en andere aantoonbare overlappingen oplossen. Rangschik bestaande informatie op belang voor de actuele opdracht. |
| Scheiding tussen speler en maker | Controleer welke editor- en beheeracties elke rol daadwerkelijk ziet. Los verwarring gericht op met bestaande ingangen en rechten; de eerder verworpen vervanging door één Menu blijft verworpen. |
| Samenhangende vormgeving | De gedeelde stijlen zijn al gebouwd. Hergebruik src/ui/interface.css en werk alleen resterende afwijkingen af, bijvoorbeeld teksten, kleine knoppen, foutmeldingen en editorvelden. |
| Tutorial die handelingen uitlegt wanneer nodig | Gebruik de bestaande zes levels en instructies. Controleer per level één helder hoofddoel, benodigde besturing, voorwaarden en de aanwijzing op het juiste moment. Herschik geen levels of regels zonder inhoudelijke keuze van de gamemaster. |
| Betere feedback met route en uitleg | Bouw de al gewenste optionele feedbacktekst per opdracht. Houd een vaste lesafsluiting apart van gemeten feedback over vaargedrag. De afsluitende tekst voor een hele game bestaat al. |
| Betere telefoonbediening | Test bestaande roer-/gasbediening, neutraal, twee vingers tegelijk, camera en landvasten op echte telefoons. Bewaar toetsenbordbediening. Geen extra neutraalknop of vervangend stuurwiel toevoegen op basis van de oude conceptschets. |
| Nautische instrumenten en krachtvisualisaties | Maak bestaande snelheid, wind, roer/gas en Toon krachten eerst begrijpelijk. Extra meters, voorspelde draaicirkel/stopafstand en een draaipuntweergave zijn aparte voorstellen voor later, gebaseerd op echte simulatiegegevens. |
| Professionelere editors | Pas gedeelde componenten en Nederlandse termen per editor toe. Controleer bestaande undo/redo, opslaan/kopie, sluiten en testen voordat een functie als ontbrekend wordt aangemerkt. |
| Geluid, haptiek en extra hulpmiddelen | Later beoordelen op leerwaarde en apparaatondersteuning. Ze vervangen geen zichtbare feedback en zijn geen voorwaarde voor de eerste speelbaarheidsronde. |
| Efficiënt werken met Codex | Kleine afgebakende werkpakketten, relevante bestanden lezen en bestaande documentatie bijwerken. Geen nieuwe brede audit of extra set van zeven documenten. De gebruiker doet de speeltest; gerichte technische checks blijven onderdeel van de uitvoering. |

De daadwerkelijk aangetroffen aanknopingspunten zijn VoyagePanel.ts en voyage.css voor de vaste deelknop/resultaatkaart, GameRunner.ts voor levelovergangen, GameManager.ts voor context/menu's, TouchUI.ts en Input.ts voor bediening, Camera.ts voor cameragedrag en interface.css voor gedeelde stijlen. De wereldweergave gebruikt CanvasRenderingContext2D in Render.ts. Deze beperkte inventarisatie is geen volledige architectuuraudit en zegt nog niet dat aanrakingen op iedere telefoon goed samenwerken.

#### Werkvolgorde voor de volgende bouwrondes

Stap 1 is voor tutorial, resultaatkaart en vrij oefenen besloten; stap 2 is daarvoor lokaal uitgevoerd. Eerst volgt nu de gebruikerstest. De voorstellen voor gewone games en andere nieuwe wijzigingen worden afzonderlijk besproken.

| Stap | Concrete opbrengst | Controle vóór de volgende stap |
| --- | --- | --- |
| 1. Kiezen wat tijdens varen zichtbaar moet zijn | Spreek het introductiemoment van Delen af en kies de rustige ingang voor tussentijds route bekijken in games en vrij oefenen. Noteer per context wat zichtbaar, via menu bereikbaar of pas na afloop beschikbaar is. | De gebruiker beoordeelt het voorstel op zijn telefoon. Nog geen spelcode wijzigen vóór deze keuze. |
| 2. Eén kleine lokale wijziging aan route/delen | Pas alleen plaats, zichtbaarheid en visuele nadruk aan volgens stap 1. Behoud opname en resultaatkaart. Gebruik bestaande menu's en componenten. | Eerste bezoek, tutorial, gewone game, vrij oefenen en deellink testen. Geen verloren route, gewijzigde timer, vastzittende bediening of gewiste voortgang. |
| 3. Mobiele bediening en zicht nalopen | Verhelp de belangrijkste concrete hinder bij gas/roer tegelijk, neutraal en resterende vaart, camera, kleine bevestigingspunten en overlappende panelen. Kies telkens één aantoonbaar probleem. | Op echte telefoons in de ondersteunde speelstand testen, met browserbalken, verschillende schermgroottes en schermrotatie. De gebruiker kan sturen en gas geven zonder onbedoelde menu- of cameractie. |
| 4. Opdrachtuitleg en korte leerfeedback | Maak het doel en de bestaande voorwaarden begrijpelijk. Voeg daarna de gamemaster-tekst per level toe. Gebruik 0,5 kn als die grens voor dat doel werkelijk geldt; leg het onderscheid tussen neutraal en stilliggen uit. | De speler kan zonder extra mondelinge uitleg vertellen wat nodig is voor voltooiing. Een vaste boodschap wordt niet gepresenteerd als analyse van gemeten vaargedrag. |
| 5. Resterende stijl- en navigatieverschillen | Werk kleine geverifieerde verschillen weg met gedeelde componenten. Controleer teruggaan naar menu, hervatten en herkenbare labels. Neem editors daarna per scherm mee. | Dezelfde functies, invoervelden, rechten, opslaan/kopie en terugwegen blijven werken. Geen nieuwe bedieningslaag om alleen een stijlverschil op te lossen. |
| 6. Nieuwe functies afzonderlijk kiezen | Herneem routevolgopdrachten, botsingen/tijden in gedeelde resultaten, registratiegrens en wekelijkse puzzels vanuit de bestaande backlog. Bepaal per onderwerp doel, kleinste uitvoering en acceptatie. | De basisproef is eerst bruikbaar. Geen geluid, voorspelling, nieuwe puntensystemen of herbouw van de engine stilzwijgend meenemen. |

Vóór elke codewijziging branch/status controleren en één klein lokaal werkpakket afspreken. Na de wijziging passende technische checks uitvoeren en de gebruiker dezelfde vaartaak opnieuw laten proberen. Daarna een lokaal terugvalpunt vastleggen. Live uitrollen blijft een afzonderlijke, expliciete keuze. Een aparte gehoste testomgeving is een mogelijke vervolgstap voor mobiele proeven; die wordt niet als reeds beschikbaar beschouwd.

#### Praktijkproef: mobiel en eerste kennismaking

1. **Schone start:** gebruik een gast/schone browsersessie zodat hervatten de eerste les niet overslaat. Begrijpt de speler de eerste opdracht en geeft hij gas zonder een deel- of registratieactie te hoeven sluiten? Noteer welke bediening of informatie het vaarbeeld bedekt.
2. **Eerste resultaat:** laat één level afronden en vraag om door te gaan. Vindt de speler Volgende oefening direct? Begrijpt hij de eigen route? Vraag pas op het afgesproken introductiemoment om te delen, zodat de test niet vooraf naar die knop stuurt.
3. **Introductiemoment vergelijken:** beoordeel een afgesproken proef met Delen na het eerste level tegenover Delen pas na de tutorial. Let op verwarring en zinvol gebruik, niet alleen op hoeveel mensen klikken. Geen A/B-testinfrastructuur nodig.
4. **Vrij oefenen:** vaar een bocht, vind de routeactie, sluit het venster en vaar door. Blijven spoor, boottoestand, timers en bediening correct? Vrij oefenen moet tussentijds kunnen blijven delen.
5. **Aanraakbediening:** stuur en geef tegelijk gas, zet de motor neutraal, zoom/verplaats de camera en maak waar de opdracht dat vereist een lijn vast. Let op vingeroverlap, onbedoelde acties, slechte zichtbaarheid en het verschil tussen neutraal en geen vaart.
6. **Deellink en terugkeer:** open een gedeelde poging op een tweede apparaat. Controleer voorbeeld/eigen route, opnieuw proberen en delen van de eigen poging. Herlaad daarna een gewone spelsessie en controleer de bestaande voortgang.

Start met de gebruiker als nautische inhoudsdeskundige; doe daarna een korte ronde met enkele nieuwe spelers zoals in sectie 3. Noteer apparaat, taak, hulpvragen, verkeerde aanrakingen, eerste bruikbare stuuractie en of het leerdoel begrepen wordt. Een blokkade in bediening, onterecht afgerond level, verloren voortgang of verborgen essentiële actie gaat vóór cosmetiek. Er zijn voor deze planupdate nog geen nieuwe gebruikersproeven uitgevoerd.

### Uitgangssituatie

- Livegang op verzoek van de gebruiker: spelcommit `c8af8d9` is op 6 december 2026 gepubliceerd via `master`. Backend en beide nieuwe migraties zijn vooraf uitgerold. GitHub Actions is geslaagd; de live buildassets, HTTPS en de deel-API zijn gecontroleerd. Productiegegevens zijn behouden; lokale testinhoud is niet geïmporteerd. De privébestands- en databaseback-ups, terugvaltag en herstelprocedure staan in OPS_MANUAL.md onder Livegang. Volgende visuele speeltest doet de gebruiker op de live site.
- Windinvloed op schip: op verzoek toegevoegd onder Instellingen → Geavanceerd. De schuif loopt traploos van 0× tot 5× (`step="any"`), met live weergave op twee decimalen. De volledige waarde blijft behouden bij opslaan. Factor 1 behoudt de oorspronkelijke windwerking; 0 schakelt de windkracht op het schip uit. Eén factor schaalt de krachtvector en daarmee ook het windmoment, zonder de ingestelde windsnelheid, windrichting of waterweerstand te wijzigen. Afzonderlijke langs-/dwarsfactoren zijn niet toegevoegd.
- De windfactor wordt opgeslagen in scenario-physics en bij laden toegepast. Bestaande scenario's en deellinks gebruiken standaard 1. Route-opnamen nemen de factor aan het begin van de poging mee zoals de overige fysica-instellingen; de deel-API bewaart hem ook bij vrij oefenen en opnieuw delen. Voor livegang moet de aangepaste SharedVoyageController mee worden uitgerold. Er is geen nieuwe databasemigratie nodig.
- Controle windfactor: build en vijftien Node-tests geslaagd, inclusief winddrift/draaien, nul/fractionele factoren, scenario-opslag/herladen en behoud van volledige precisie. Negen geïsoleerde Laravel-tests met tweeënzestig assertions controleren onder meer scenario- en vrije-oefenlinks, opnieuw delen en ongeldige windfactoren. De gebruiker doet de lokale schuif- en speeltest.
- Vormgevingsronde uitgevoerd op verzoek van de gebruiker: `src/ui/interface.css` bevat gedeelde kleuren, systeemlettertypen, paneelranden/afrondingen, knopstijlen en veldstijlen. Route & delen, route/resultaatvensters, Hoofdmenu, opdrachtuitleg, bedieningshulp, inloggen/registreren, de wereldgrensmelding en de opslaan/kopie-acties in de editors gebruiken deze afspraken. Petrol/gouden paneelstijlen en de losse witte loginpagina zijn vervangen door de bestaande donkerblauwe kleurenfamilie. Posities, handlers en spelregels zijn als uitgangspunt behouden. Moduskleuren en terreinkleuren houden hun betekenis.
- Scenario-eigenaarschap: Tutorial 6 hoort bij account 2. Het lokale makersaccount met ID 90000 krijgt terecht een 403 bij overschrijven. De scenario-editor bewaart nu het eigenaars-ID in de geladen gegevens, toont vóór opslaan de actuele accountnaam en een kopie-aanwijzing bij andermans inhoud, en schakelt overschrijven/verwijderen daar uit. Na Kopie opslaan krijgt het concept het nieuwe eigenaars-ID. De scenario- en game-editor gebruiken dezelfde eigenaar/beheerder-controle. Het lokale gamemaster-account met ID 2 kan de standaardtutorials aanpassen. Backendrechten zijn hierdoor niet verruimd.
- Technische controle van deze ronde: build en dertien Node-tests geslaagd, inclusief eigenaar/beheerder-rechten en bestaande voortgang-, route- en botsingscontroles. De gebruiker beoordeelt de schermen en bediening zelf via de lokale preview.
- Editor-ingangen: vanuit een actieve game opent Game Editor die game; Nieuwe Game Maken blijft een expliciete keuze. De dropdown bovenin bepaalt welke bestaande game wordt geladen. Een naam invullen in een nieuwe game opent geen bestaande game. Alle drie editors hebben nu een zichtbare Hoofdmenu-knop via de bestaande gezamenlijke afsluitfunctie. Sluiten blijft daarnaast beschikbaar. De gamebuilder-header kan ombreken zodat de knoppen bereikbaar blijven.
- Afsluiting van games: de gamebuilder heeft een optioneel veld Afsluitende boodschap, met Boodschap bekijken om de tekst vanuit de editor te controleren. Deze tekst verschijnt op de route/resultaatkaart na het laatste level, vóór registratie of spelkeuze. Zonder ingevulde tekst verschijnt een standaardafsluiting. Score en doelpunten blijven onderdeel van het eindresultaat. Dit veld geldt voor de hele game; inhoudelijke feedback per opdracht is nog vervolgwerk.
- Gamebuilder: het openen van een standaardgame maakt nu duidelijk of het origineel bewerkbaar is of een eigen kopie nodig is. Opslaan/verwijderen volgt eigenaars- of beheerdersrechten. De lokale preview ondersteunt nu ook game-opslag en een aparte gamemaster op `gamemaster@local.test` / `haven`, met ID 2 als eigenaar van de bestaande standaardinhoud. Dit is uitsluitend een lokaal gesimuleerd account. Het makersaccount `preview@local.test` / `haven` blijft voor eigen kopieën beschikbaar.
- Controle van deze stap: de frontend-build en gerichte voortgang/afsluitingstests slagen. Vijf Laravel-tests met zevenenvijftig assertions controleren standaardimport, het opslaan/legen van de afsluitende tekst en eigenaarsrechten. De lokale API is gecontroleerd met een tijdelijk aangemaakte en weer verwijderde testgame. De gebruiker doet de browser- en speeltest.
- Correcties na de praktijktest: op desktop blijft de bestaande bovenbalk tijdens de tutorial en het spelen zichtbaar. Het inloglinkje staat bij de opdrachtuitleg en het spelmenu boven de overlay. Op kleine schermen blijft de bestaande compacte speelweergave behouden. Wisselen via de bovenbalk sluit de oude opdracht en de bijbehorende uitleg af. Een handmatige keuze tijdens laden krijgt voorrang op automatisch starten.
- Muiderzand-kaartconcept: de blokkade in zichtbaar water bij de ingang is gereproduceerd met de echte kaartgegevens. De botsingscontrole negeerde de draaihoek van steigers en oevers, terwijl de tekening die wel gebruikte. De botsingsvlakken en contactreactie gebruiken nu dezelfde draaiing rond het middelpunt als de renderer. Dit herstelt ook andere schuine steigers/oevers. Kaartgegevens en opgeslagen havenkopieën kunnen opnieuw worden gebruikt.
- Controle van deze correcties: drie gerichte regressietests voor gedraaide steigers, gedraaide oevers en de vrije invaart van Muiderzand. Samen met de eerdere tests zijn er twaalf geslaagde Node-tests. De gebruiker doet de browser- en speeltest zelf.
- Nieuwste lokale bouwstap van 6 december: opstart opent de bestaande game Tutorial, of hervat de laatste onafgemaakte opdracht vanaf de start. Voortgang wordt per gast/account in deze browser opgeslagen; afgeronde levels zijn via de bestaande gamekeuzelijst te herhalen. De drie afzonderlijke beginnerslessen en hun code zijn verwijderd. `uitdaging.html` is uitsluitend een doorverwijzing voor oude links. Het bestaande menu biedt Verder spelen, Spel kiezen en Vrij oefenen. Geavanceerd klapt de bestaande fysicagroep in en uit.
- De routelijn heeft een contrastrand en een vaste schermdikte; eigen spoor is helder turquoise en het gedeelde voorbeeldspoor geel gestippeld. De standaardset staat in `backend/database/data/standard-content.json` en is via `game:install-standard-content` te installeren op een nieuwe, nog lege officiële catalogus. Zie OPS_MANUAL.md voor eigenaarschap en de backenduitrol. Deze versie gebruikt de vijf bestaande standaardhavens, dertien opdrachten en drie games uit de lokale cataloguskopie.
- Huidige controle: negen Node-tests geslaagd voor voortgang, herhalen, routelijnen, wereldgrenzen en route-opname. De basisimport is getest met drie Laravel-tests en vierenveertig assertions in een tijdelijke SQLite-database. De gebruiker doet de browser- en speeltests zelf. De optionele feedbacktekst in de scenario-editor, lijnvolgopdrachten en de volledige backendregistratiegrens zijn vervolgwerk. De huidige frontend leidt na afronden van de tutorial naar registratie/spelkeuze; de bestaande publieke API-toegang wordt door deze stap nog niet beperkt.
- Werkmap: `C:/Users/User/Documents/ChatGPT/manoeuvreerspel/implementation`; branch: `codex/delen-en-wereldgrens`.
- Terugvalpunten vóór deze bouwstap: commit `e40d83e` met het Muiderzand-concept en commit `0d77b24` met delen en wereldgrenzen. De oorspronkelijke branch `codex/aanleguitdaging` bevat de eerdere versie.
- Gebouwd in eerdere stappen en behouden in het hoofdspel: routeweergave en delen, routekaart bij voltooiing en wereldgrenzen in de haveneditor. De aparte beginnersoefeningen zijn inmiddels verwijderd. De eerdere SharedVoyage-backendcontrole omvatte acht tests met veertig assertions op een tijdelijke SQLite-database.
- Lokale preview: `http://localhost:4322/`, met een afzonderlijke API-simulatie. Testmaker: `preview@local.test` / `haven`. Deellinks en opslag uit die preview werken alleen lokaal. Startscript buiten de repository: `C:/Users/User/Documents/ChatGPT/manoeuvreerspel/local-preview/implementation.mjs`.

### 0. Eerst samen testen en beslissen — nieuwe werkafspraak van 6 december

De gebruiker maakt zich zorgen over de verschillende interfaces en de vele opties die zijn toegevoegd. Daarom is de eerstvolgende stap geen nieuwe functie bouwen: vraag eerst of de gebruiker de hieronder beschreven praktijkronde wil doen. Bespreek ook vóór iedere volgende bouwstap kort het concrete voorstel, het doel en de gevolgen voor bestaande bediening; laat de gebruiker bevestigen wat hij wil. Een genoemd idee in de backlog is geen opdracht om het meteen uit te voeren. Documentatie actualiseren mag doorgaan; spelcode en productie blijven tijdens deze afstemming gelijk.

**Eerste praktijkronde, ongeveer 15–20 minuten:** begin op het huidige startscherm, laat de gebruiker een beginnersles openen en teruggaan, een gewoon spel kiezen, vanuit vrij oefenen naar Spel gaan en een route bekijken/delen. Bekijk daarna afzonderlijk de makeropties. Laat de gebruiker eerst vertellen wat hij verwacht dat een knop doet; vergelijk dit met het daadwerkelijke gedrag. Dit is een gezamenlijke ontwerpcontrole met de opdrachtgever, vóór de test met nieuwe spelers uit sectie 3.

Noteer bij elke stap: bedoeling van de gebruiker, verwachte uitkomst, feitelijk gedrag, verwarrende knop/term, benodigde hulp en gewenste aanpassing. Neem concrete voorbeelden uit de bestaande interface als uitgangspunt. Beslis niet automatisch dat de oude of de nieuwe vormgeving volledig moet verdwijnen. Beoordeel eerst de bediening en navigatie, daarna de kleuren/iconen.

Maak een compacte lijst van bestaande mogelijkheden en beoordeel die gezamenlijk:

| Onderwerp | Eerst te beantwoorden ontwerpvraag |
| --- | --- |
| Leren en dubbele tutorial | Welke bestaande lessen houden we en hoe vormen die één begrijpelijke leerlijn? |
| Startscherm versus Spel bovenin | Waar verwacht de gebruiker spelkeuze en waar Verdergaan? |
| Speelscherm, camera, gas/roer en hulp | Welke informatie en acties moeten tijdens varen direct zichtbaar zijn? Welke iconen vragen een tekstlabel? |
| Route bekijken, delen, tijd en botsingen | Wat staat tijdens varen in beeld en wat hoort op de route/resultaatkaart? |
| Score, munten, tijdslimieten en aanlegvoorwaarden | Welke regels helpen bij het leerdoel en welke maken een beginnersles onnodig ingewikkeld? |
| Wind en fysica-instellingen | Wat wordt door een opdracht bepaald en welke instellingen mag de speler bij vrij oefenen zelf veranderen? |
| Haven-, scenario- en game-editor | Hoe komt een maker bij zijn gereedschap zonder het gewone spelen onoverzichtelijk te maken? |
| Accounts, registratie en beheer | Wanneer is aanmelden nuttig en hoe tonen we de afgesproken grens na een gedeelde gastuitdaging? |
| Nieuwe routevolg-uitdagingen | Willen we dit na de basisverbeteringen bouwen en welke eerste uitvoering is voldoende? |

Label iedere mogelijkheid als behouden, samenvoegen, verplaatsen of later, met een korte reden. Verplaatsen uit het spelersscherm betekent niet verwijderen uit het product. Neem rechten en doelgroepen mee: ontvanger van een deellink, gewone speler, maker en beheerder. Controleer oude wensen over community, betaalfuncties, klaslokalen, ranglijsten en extra natuurkunde afzonderlijk; die komen niet vanzelf in deze eerste verbetering terecht.

**Beslismoment vóór bouwen:** leg een klein voorstel voor met de drie instaproutes, een eenvoudig spelersscherm en een aparte ingang voor makers/beheer. Vraag de gebruiker expliciet of dit zijn gewenste werkwijze is en welke eerste aanpassing hij wil uitproberen. Maak na zijn keuze één kleine lokale wijziging of een afgesproken proefontwerp, laat hem dezelfde taak opnieuw doen en bespreek het resultaat voordat de volgende stap begint. De hoofdstukken hieronder zijn de beschikbare bouwonderdelen; de gekozen volgorde volgt pas uit deze ontwerpcontrole. Houd routevolgen en andere uitbreidingen in de backlog totdat de basis duidelijk genoeg is.

### Bevestigde ontwerpkeuzes uit het gesprek van 6 december

#### Consistente vormgeving, na de laatste praktijktest

De gebruiker vindt het resultaatvenster prettig, maar ervaart een andere uitstraling dan in de rest van het spel. Na bespreking heeft de gebruiker opdracht gegeven om de verschillen nu gelijk te trekken. De eerste ronde is gebouwd zoals beschreven in de actuele Uitgangssituatie; verdere verfijning volgt uit zijn praktijktest.

Vóór deze ronde verschilden de stijlen concreet: het route/resultaatvenster gebruikte petrol, goud en sterk afgeronde hoeken; de opdrachtuitleg en editors gebruikten donkerblauw, blauwe actieknoppen en andere afrondingen. Ook het spelmenu had eigen kleuren en lettergroottes. Stijlen stonden verdeeld over index.html, src/style.css, src/ui/voyage.css en inline stijlen in de editors, met overlappende definities. De gedeelde paneel-, knop- en veldstijlen staan nu in src/ui/interface.css. Verdere toepassing in de editors volgt na de praktijktest.

De gebruiker noemt ook de zwevende knop Route & delen als voorbeeld van de afwijkende vormgeving. Inventariseer daarom de herbruikbare onderdelen en hun toestanden als geheel:

| Onderdeel | Huidige bron | Visueel gelijk te trekken |
| --- | --- | --- |
| Opdrachtuitleg en algemene meldingen | index.html, messageModal | Paneel, titel, tekst, actieknop en achtergrondoverlay |
| Resultaat, route bekijken en afsluiting | src/ui/VoyagePanel.ts en voyage.css | Dezelfde paneel- en knopstijlen als uitleg |
| Route & delen tijdens varen | mountVoyageButton en voyage.css | Lettertype, knophoogte, rand, kleur en toestanden volgens dezelfde knopafspraken |
| Spelmenu en bedieningshulp | index.html en src/style.css | Paneel, knoppen, afstanden en teksthiërarchie |
| Bovenbalk en instellingen | index.html en src/style.css | Overlappende stijlregels consolideren; consistente velden en knoppen |
| Inloggen en registreren | login.html en LoginPage.ts | Dezelfde tekst-, veld- en knopstijlen |
| Haven-, scenario- en game-editor | index.html en editorcontrollers | Gemeenschappelijke stijl voor velden, acties en secties, toegepast per editor |

Neem hover, toetsenbordfocus, ingedrukt, uitgeschakeld, laden, succes en fout mee. De vormgevingsronde van 6 december omvatte resultaatvenster, opdrachtuitleg en de knop Route & delen, met de bestaande donkerblauwe interface als kleurenbasis. Daarbij werden positie, klikactie en beschikbaarheid behouden. De nieuwe beoordeling van plaats en introductiemoment staat in de prioriteiten van 12 december bovenaan.

De gebruiker heeft verduidelijkt dat de ontbrekende afsluitende gametekst nog niet was ingevuld/opgeslagen. Dit is op zichzelf geen bewezen fout in de afsluitingslogica. Bij een volgende melding onderscheid maken tussen het afronden van de volledige game, het herhalen van één level en het spelen van een los gedeeld scenario.

Voorstel: gebruik de bestaande donkerblauwe interface als kleurenbasis en neem de rustige indeling, leesbaarheid en witruimte van het resultaatvenster mee. Leg gedeelde waarden vast voor paneelachtergrond, tekst, rand, actieknoppen, lettergroottes, binnenruimte en afronding. Gebruik systeemlettertypen voor gewone tekst en behoud de bestaande instrumentweergaven. Houd de herkenbare moduskleuren en goed zichtbare routelijnen als functionele kleurcodes beschikbaar.

Werkvolgorde: eerst het resultaatvenster en de opdrachtuitleg gelijk trekken; daarna spelmenu, bediening/uitleg en inloggen; vervolgens instellingen en de drie editors. Per component komt de vormgeving op één centrale plek te staan. Behoud de bestaande panelenindeling, knoppenvolgorde, teksten, velden, gebeurtenissen, rechten, spelregels en doelcontroles. De speelwereld en bootweergave vallen buiten deze eerste vormgevingsronde. Er worden op verzoek van de gebruiker geen nieuwe schetsen gemaakt.

Controleer elke afgeronde component met dezelfde handelingen als ervoor: openen, sluiten, opnieuw proberen, doorgaan, delen en waar relevant bewerken/opslaan. Neem klikbaarheid, toetsenbordfocus, aanraakbediening, scrollen en overlappende panelen mee. De gebruiker beoordeelt het resultaat in het echte lokale spel. Bewaar iedere kleine stap als terugvalpunt in Git. Kies de eerste uitvoering na bespreking van dit voorstel.

Deze keuzes zijn het actuele uitgangspunt voor verder overleg en bouwen. De gezamenlijke ontwerpcontrole uit stap 0 is begonnen.

- Eerdere afbakening door de gebruiker: stop met schetsen. De eerste wijziging was uitsluitend de huidige sectie Geavanceerde Fysica via een knop Geavanceerd tonen/verbergen. Die stap is uitgevoerd en getest door de gebruiker. De latere opdracht om de venstervormgeving gelijk te trekken staat hierboven. Behoud de bestaande werking, waarden en rechten. Het apart verplaatsen van schroefrichting of Toon krachten is geen onderdeel van deze afspraken. De andere visuele voorstellen hieronder zijn vervallen. Eerder bevestigde functionele wensen over tutorial, delen, afsluitende feedback en registratie blijven de basis voor de verdere planning.
- De bestaande spelinterface en bediening zijn de basis. De gebruiker vindt dat het spel al goed werkte en wil de uitstraling kunnen professionaliseren met behoud van alle bestaande mogelijkheden. De eerste schets veranderde de indeling te veel en voegde ongefundeerde voorbeeldindicatoren toe. Het vervangen van de huidige navigatie door één Menu en het toevoegen van een vaste balk met Gas neutraal/Roer midden zijn ingetrokken als ontwerpvoorstel. De variantselectie in de schets is geen goedkeuring van een navigatiewijziging.
- Controleer vóór een interfacewijziging de huidige functies, aanroepen, rechten en verschillen tussen spelen, vrij oefenen, editors, toetsenbord en aanraking. Leg per afgesproken wijziging vast welk bestaand onderdeel wordt aangepast en controleer daarna de oorspronkelijke gebruikssituatie. Een schets is geen bewijs dat een functie in het spel bestaat of werkt. Uiterlijke verfraaiing geeft geen toestemming om spelregels, bediening of rechten te veranderen.
- Nieuwe spelers willen direct oefenen. Open de eerste door de gamemaster aangewezen tutorialopdracht in de bestaande spelomgeving. De eerste opdracht vervult de functie van startscherm. Een aparte knop Spel spelen vóór die opdracht voegt een extra klik toe.
- Bevestigd hervatgedrag: terugkerende spelers beginnen bij de start van hun laatste onafgemaakte level. Afgeronde levels blijven bewaard en zijn via de bestaande spelkeuze opnieuw te spelen.
- Inloggen blijft bescheiden rechtsonder. De plaatsing daarvan is goedgekeurd.
- Vrij oefenen wordt voor beginners pas later relevant. Alle bestaande oefeninstellingen blijven beschikbaar; technische opties komen achter een knop Geavanceerd binnen Vrij oefenen. De precieze vindplaats van Vrij oefenen en het moment waarop we dit introduceren zijn nog open.
- Vorm één tutorial binnen de bestaande spelomgeving met de door de gamemaster aangewezen levels. Neem de goede uitleg, het gevaren spoor en delen uit de afzonderlijke beginnersintro mee. Gebruik dezelfde omgeving voor tutorial en overige games.
- Voeg de mogelijkheid toe om na een tutoriallevel heel korte inhoudelijke feedback te tonen. Voorbeeld van de gebruiker: “Je merkte dat je achteruit door de schroefwerking niet eenvoudig rechtdoor kunt wegvaren.” Neem bij het bouwen een optionele afsluitende tekst per level in de gamemaster-editor op. Het onderscheid tussen een vaste lesafsluiting en feedback op gemeten vaargedrag moet nog worden gekozen. Formuleer een vaste tekst passend bij de opdracht en de ingestelde boot.
- Elk level houdt routeweergave en delen. Een ontvanger speelt de gedeelde uitdaging als gast en wordt voor verder spelen uitgenodigd zich te registreren. Gewone nieuwkomers kunnen de volledige introductietutorial zonder account proberen. Bij de overstap naar andere games of algemeen vrij oefenen volgt registratie. Dit registratiemoment is bevestigd.
- De gamemaster moet een doelroute, start en bestemming kunnen instellen voor de opdracht “Vaar over de getekende lijn naar het doel”. Dit is een opdrachttype binnen dezelfde spelomgeving. Tolerantie en terugkoppeling bij afwijken zijn nog open.

Het resultaatvenster, registratiemoment, hervatpunt en de bestemming na de tutorial zijn bevestigd. Na de volledige tutorial ziet de speler eerst feedback en de route. Verder spelen leidt via registratie naar de bestaande spelkeuze. De gewenste optionele afsluitende tekst per level moet nog worden gebouwd; het bestaande afsluitende tekstveld geldt voor de hele game. Werk routevolgen en makersbediening uit wanneer dat onderdeel aan de beurt is.

De eerste kleine lokale bouwstap is het inklappen van de bestaande sectie Geavanceerde Fysica. Deze staat bij het openen van de pagina standaard dicht en opent via Geavanceerd. De bestaande velden en handlers blijven binnen dezelfde groep. Laat de gebruiker dit lokaal controleren voordat een volgende bouwstap wordt gekozen.

### Bevestigd resultaatvenster en voorstel voor de overige keuzes

De gebruiker heeft het resultaatvenster bevestigd: na een tutoriallevel stopt de boot, blijft het gevaren spoor zichtbaar en verschijnt een korte terugkoppeling van de gamemaster. Volgende oefening is de belangrijkste actie, met Opnieuw en Delen als kleinere acties.

De tabel hieronder bewaart de eerdere bespreking. De laatste afbakening bovenaan is leidend: uitsluitend Geavanceerde Fysica inklapbaar maken is als interfacewijziging afgesproken. Andere visuele voorstellen en nieuwe labels uit deze tabel zijn vervallen. Functionele vervolgvoorstellen worden afzonderlijk besproken voordat hun bouwstap wordt gekozen.

| Huidig onderdeel | Voorgestelde wijziging |
| --- | --- |
| Spel, Oefenen, Haven Editor en extra editor-tabbladen | Gebruik de bestaande knoppen en functies als uitgangspunt. De eerdere vervanging door één Menu is ingetrokken. Bespreek alleen aantoonbare navigatieproblemen en los die gericht op. |
| Andere bovenbalk tijdens een speelsessie | Inventariseer eerst het huidige gedrag en de reden voor de compacte speelweergave. Beoordeel consistentie met behoud van alle bereikbare acties en de bestaande toetsenbord- en aanraakbediening. |
| Menuknop beëindigt via abortGameSession de sessie | Openen van het menu pauzeert boot en actieve timers. Verder varen hervat dezelfde poging. Pas een andere opdracht kiezen of Opnieuw begint een nieuwe poging. |
| Game-keuzelijst | Behoud de bestaande keuzelijst als uitgangspunt. Stem de start in tutorial/laatste level en de spelkeuze vanuit verschillende ingangen op elkaar af. |
| Haven-keuzelijst | Behoud de huidige havenkeuze en de bestaande ontwerpactie met hun rechten. Een automatisch gekozen oefenhaven is nog een voorstel. |
| Doelwit-icoon | Geef het label Boot in beeld. Herstel de camera naar de boot. |
| Herstart-icoon | Geef het label Opnieuw en begin dezelfde opdracht met dezelfde omstandigheden en een nieuw spoor. Een voltooide oefening blijft voltooid. |
| Vraagteken en instellingen | Geef duidelijke labels Bediening en Instellingen. Bedieningsuitleg pauzeert de poging en past zich aan toetsenbord of aanraking aan. |
| Route & delen | De eis van een overal rechtstreeks zichtbare actie wordt sinds 12 december heroverwogen. Gebruik de contexttabel bovenaan als nieuw voorstel. Opname blijft behouden; tussentijds bekijken in de gekozen context pauzeert en laat daarna dezelfde poging doorgaan. |
| Inloggen rechtsonder | Behoud de goedgekeurde plaats. Geef na aanmelden toegang tot account en eventuele makeropties. |

**Hervatten en voortgang.** Bewaar per speler de gekozen game, bereikte opdracht en voltooide opdrachten. Bij terugkomen begint de laatste onafgemaakte opdracht opnieuw vanaf de startpositie. Binnen de open sessie hervat Verder varen de bestaande poging. Herhalen is een afzonderlijke poging en verandert de vervolglocatie van de leerlijn niet. Begin met browseropslag onder de juiste identiteit en maak duidelijk dat synchronisatie tussen apparaten later volgt. Bewaar bij games ook de noodzakelijke campagnestatus zodat herladen, herhalen en Opnieuw geen extra punten opleveren of de spelregels omzeilen.

**Registratie en kennismaken — bevestigd.** Laat een gewone nieuwkomer de volledige door de gamemaster ingestelde tutorial proberen zonder account. Vraag bij de overstap naar andere games of algemeen vrij oefenen om registratie. Inloggen kan altijd eerder. Bewaar de gastvoortgang bij registratie en ga door naar de bedoelde bestemming. Een deellink houdt de afgesproken toegang tot één gedeelde opdracht, inclusief herhalen en delen van een eigen poging. Andere inhoud vraagt daar registratie. De feedback en deelmogelijkheid verschijnen vóór een registratievraag.

**Vrij oefenen — beperkte interfacewijziging bevestigd.** Maak de bestaande sectie Geavanceerde Fysica als geheel inklapbaar via een knop Geavanceerd. Alle bestaande oefenmogelijkheden blijven beschikbaar met hun huidige werking en rechten. Het eerdere voorstel om schroefrichting of Toon krachten naar een andere groep te verplaatsen is vervallen. De huidige ingang Oefenen is het uitgangspunt voor verder werk.

**Informatie tijdens varen.** Gebruik de bestaande snelheids-, wind-, score- en voortgangsweergaven als basis. De schetsbalk Gas neutraal/Roer midden was een toevoeging van de assistent met vaste voorbeeldwaarden en is ingetrokken. De bestaande aanraakbediening heeft eigen gas- en roerweergaven; neem hun daadwerkelijke gedrag mee in de inventarisatie. Maak de opdrachtvoorwaarden begrijpelijk, bijvoorbeeld de snelheidsgrens bij stilliggen, en sluit aan op bestaande instructies en bediening. De eerdere voorstellen over minder zichtbare score/timers en onbeperkte tutorialpogingen zijn nog niet goedgekeurd; controleer eerst de bestaande spelregels en bespreek eventuele aanpassing afzonderlijk.

**Routevolgen en delen.** De gamemaster tekent een doelroute en stelt start, doel en toegestane afwijking in. Toon een stippellijn met tolerantiestrook voor het doel en een doorgetrokken lijn voor het eigen spoor, ook door vorm te onderscheiden. Geef bij afwijken eerst de aanwijzing Terug naar de route. Laat de maker bepalen wanneer een afwijking een poging laat mislukken. Controleer richting en volgorde bij kruisingen en afsnijden. Een gewone deellink laat dezelfde opdracht met een voorbeeldspoor spelen. De extra actie Daag uit op mijn route maakt van een gevaren spoor een expliciete routevolgopdracht met vastgelegde voorwaarden. Deelresultaten tonen tijd en botsingen zoals beschreven in sectie 4. Weergave van route-afwijking volgt zodra dit opdrachttype bestaat.

**Editors en beheer.** Gebruik de bestaande haven-, scenario- en game-editor en hun huidige ingangen en rechten als basis. Het eerder voorgestelde samenvoegen onder één toegang is ingetrokken. Voeg de afgesproken afsluitende feedback toe bij de bestaande opdrachtinstellingen en stel de introductietutorial en levelvolgorde in via de bestaande gamebewerking.

### 1. Wat moet nog gebeuren, na de gezamenlijke ontwerpcontrole?

**Wekelijkse puzzels, besproken op 6 december.** De bestaande opdrachteditor, opgeslagen havens en deelfunctie ondersteunen een handmatig gedeelde weekopdracht. De gamemaster maakt één opdracht met de bestaande doelen, vaart eventueel een voorbeeld en deelt de link. Ontvangers spelen die ene gedeelde opdracht en delen hun eigen pogingen. Automatische weekpublicatie, inschrijving/ontvangst van meldingen en een overzicht van wekelijkse opdrachten zijn nog niet gebouwd. Dit is een voorstel voor een volgende uitbreiding. Maak bij uitwerking expliciet of spelers de opdracht in het spel vinden of daarnaast een bericht ontvangen. Lijnvolgen en feedback per opdracht sluiten aan op de al geplande onderdelen. Verstuur geen berichten of uitnodigingen op basis van deze productwens alleen.

1. **Eén startlogica bouwen.** Open voor nieuwe spelers direct de door de gamemaster aangewezen tutorial in de bestaande spelomgeving. Laat terugkerende spelers verdergaan waar ze gebleven zijn. Werk de plaats van spelkeuze, herhalen en vrij oefenen uit na de resterende ontwerpbeslissingen hierboven. Stem alle bestaande ingangen daarop af en vervang het automatisch starten van het Demospel.
2. **Bestaande tutorial als basis gebruiken.** De gebruiker heeft de drie afzonderlijk toegevoegde beginnerslessen laten verwijderen. Gebruik de zes bestaande gamemaster-levels; inhoudelijke leswijzigingen worden afzonderlijk besproken. Behoud hun instructies, bediening en spelregels en zorg dat het spoor en delen via de gezamenlijke component beschikbaar blijven.
3. **Route-opname behouden en de deelactie op een passend moment tonen.** Eén gedeelde route-opname en dezelfde routeweergave/resultaatkaart voor tutorial, games, vrij oefenen en eigen havens zijn de basis. De nieuwe contexttabel van 12 december bepaalt het voorstel voor zichtbaarheid en bereikbaarheid; het introductiemoment na de eerste les of na de volledige tutorial is nog te kiezen. Bekijken/delen pauzeert de boot en timers; sluiten laat dezelfde poging doorgaan. Herstart begint een nieuw spoor. Een deellink bevat de route tot het deelmoment en dezelfde opgeslagen haven/opdracht/instellingen.
4. **Voortgang en registratie invoeren.** Bewaar bereikte en afgeronde levels per game/leerlijn en bied Verdergaan aan. Hervat een level vanaf het begin van de poging; bewaar geen halve fysieke simulatie als eerste uitvoering. Herhalen/herstarten mag geen punten verdubbelen of voortgang wissen. Begin met browseropslag onder de juiste accountidentiteit; zet gastpogingen apart. Synchroniseren tussen apparaten is een aparte vervolgstap en mag niet stilzwijgend beloofd worden. Bouw de toegangsregels uit sectie 2 zowel in de interface als de backend.
5. **Routevolgen toevoegen.** Nieuw opdrachttype met doelroute, start, finish, opeenvolgende controlepunten en instelbare tolerantiestrook. Toon doelroute en eigen spoor verschillend. Controleer volgorde en afsnijden, ook bij lussen en kruisingen. Maak in de scenario-editor routes tekenen, punten aanpassen en een gevaren spoor als basis gebruiken mogelijk. Voeg Vaar mijn route na toe aan gedeelde routes. Houd deze losse uitdaging gescheiden van campagnevoortgang.
6. **Havens en wereldgrenzen afronden.** Test tekenen, wissen, undo/redo, opslaan en herladen. Geef Muiderzand en de gebruikte oefenhavens bewust een geschikte grens; dit is nog niet automatisch voor bestaande havens gedaan. Controleer bootstart en doelen binnen het speelgebied. Kustvormen blijven aparte oeverobjecten.
7. **Gebruikertest, herstellen en technische controle.** Voer de opdrachten uit sectie 3 uit, herstel gevonden blokkades en test opnieuw. Vul automatische controles aan voor toegang, voortgang, pauzeren/delen en routevolgen. Controleer naast de lokale simulatie ook de echte backend op een geïsoleerde testomgeving.
8. **Publiceren.** Commit en push de featurebranch, maak een productiebackup en bewaar de huidige live frontend/backend. Publiceer backend en migratie vóór de frontend, controleer tutorialindeling en speldata, en test via HTTPS op twee apparaten met een gast en twee afzonderlijke accounts. Volg OPS_MANUAL.md voor uitrol/terugval. De eerder gemelde automatische certificaatvernieuwing/DirectAdmin-licentie moet bij livegang opnieuw gecontroleerd worden.

### 2. Ontvanger speelt gratis de gedeelde route; het hele spel vraagt registratie

De gasttoegang via een deellink en het registratiemoment voor gewone nieuwe bezoekers zijn bevestigd. Een gewone nieuwkomer mag de volledige introductietutorial zonder account proberen. De registratiegrens hieronder geldt voor verder spelen vanuit een gedeelde uitdaging en voor andere games en algemeen vrij oefenen na de introductietutorial.

**Productregel:** een deellink geeft gasttoegang tot precies die gedeelde uitdaging. De ontvanger kan starten, uitleg lezen, opnieuw proberen, de routes vergelijken en een eigen poging binnen dezelfde gedeelde haven/opdracht delen. Er verschijnt geen registratieblokkade vóór de eerste poging. Voor verder spelen vanuit die uitdaging volgt inloggen of registreren. Gewone nieuwe bezoekers mogen de volledige introductietutorial zonder account proberen. Andere games/levels, algemeen vrij oefenen, voortgang op een account en editors vragen inloggen of registreren. Haven- en scenario-editors vereisen bovendien de bestaande makersrechten.

**Gewenste gastflow:**

1. Open deellink → zie haven, voorbeeldroute, korte opdracht en Probeer deze route.
2. Speel de losse uitdaging → bekijk eigen route naast de doelroute → Opnieuw of Deel mijn poging blijven beschikbaar zonder account.
3. Kies Verder leren, Hele spel spelen of Vrij oefenen → toon één duidelijk venster met Maak een gratis account en Ik heb al een account. Terug naar de gedeelde uitdaging blijft mogelijk.
4. Na registratie/inloggen → ga naar de gekozen bestemming; laat de speler niet opnieuw zoeken. Bewaar daarvoor het bedoelde scherm en eventueel de deeltoken. Bied aan het gastresultaat aan het account te bewaren; schrijf een gastuitdaging niet automatisch als voltooid campagnelevel weg.
5. Het startscherm en de bediening van de gedeelde uitdaging blijven bereikbaar. Een ongeldige/verwijderde link toont een begrijpelijke melding en een ingang naar registreren/inloggen, zonder een leeg speelveld.

**Backend en toegang:**

- Behandel de bestaande lange willekeurige deeltoken als toegang tot één onveranderlijke kopie van haven/opdracht/doelroute. Geef via die token geen toegang tot de gehele havenbibliotheek, andere levels, accountgegevens of bewerken. Iedereen die de link krijgt kan deze ene kopie spelen; registratie voorkomt niet dat de oorspronkelijke ontvanger de link doorstuurt.
- Beperk gastverzoeken tot de gedeelde kopie en, waar toegestaan, het delen van een eigen poging uit diezelfde kopie. Een gast mag geen willekeurige officiële haven/scenario-ID meegeven om daarmee een nieuwe deelkopie van een ander level op te halen.
- De huidige code laat officiële games/havens/scenario's publiek laden en gasten daarvan nieuwe links maken. Pas die routes en de aanroepers aan: de volledige catalogus en normale speldata vereisen authenticatie; gasten krijgen alleen de gegevens van hun geldige gedeelde uitdaging. Alleen knoppen verbergen is onvoldoende.
- Controleer ook oude URL's, `?start=game`, rechtstreekse scenario-aanvragen en de los ingebouwde lessen. Volledige lesinhoud die hardcoded in publiek JavaScript staat is niet af te schermen met uitsluitend een loginvenster; verplaats beschermde leveldefinities naar de geautoriseerde laadroute. De bediening en spelcode zelf kunnen publiek blijven.
- Een aangemelde speler mag officiële opdrachten delen; het publiceren van een eigen privé-haven/opdracht blijft eigendom plus makersrechten vereisen. Een gastantwoord erft uitsluitend de gedeelde kopie. Houd deze regels gescheiden van beheerrechten en het openbaar publiceren van de bronhaven.
- Zorg voor duidelijke meldingen bij verlopen login, onvoldoende rechten en ontbrekende bron. Behoud de bestaande snelheidslimiet op het aanmaken van deellinks. De lokale preview moet deze regels kunnen nabootsen, maar de echte backend is beslissend.

**Acceptatie toegang:** test in een schone browsersessie zonder account, als gewone speler, als maker en als een andere eigenaar. Een gast kan de gedeelde uitdaging uitspelen en opnieuw delen, maar geen tweede willekeurig level via UI of API openen. Registreren/inloggen keert terug naar de gekozen bestemming. Deellinks blijven werken zonder bewerktoegang tot de oorspronkelijke privé-haven. Test ook afmelden en een andere account op dezelfde computer, zodat voortgang niet wordt vermengd.

### 3. Hoe testen we de gebruiksvriendelijkheid?

Doe eerst een korte proef met vijf mensen die het spel nog niet kennen: bijvoorbeeld drie beginners en twee mensen met vaarervaring, verdeeld over desktop en telefoon. Dit is een eerste ronde om problemen te vinden; het is geen bewijs dat alle gebruikers goed uitkomen. Plan ongeveer twintig minuten per persoon. De bouwer geeft doelen en observeert, maar legt de knoppen vooraf niet uit. Laat deelnemers hardop vertellen wat ze verwachten. Als iemand vastloopt, noteer eerst waar en waarom voordat je helpt.

| Testopdracht | Waarop letten? |
| --- | --- |
| Open als gast een deellink en probeer de route | Begrijpt de speler wat gedeeld is, wat het doel is en hoe hij start, zonder voortijdig registratieverzoek? |
| Vaar achteruit en leg de boot stil | Zijn gas, neutraal, resterende vaart en onder 0,5 kn duidelijk? Kan de speler voorwaarden en feedback begrijpen? |
| Bekijk tijdens vrij oefenen of een gewone game de route en ga verder | Vindt de speler de gekozen ingang? Pauzeren boot en timers, en blijft de poging behouden? Beoordeel de introductie bij beginners volgens de praktijkproef van 12 december. |
| Deel jouw poging en laat iemand de link openen | Vindt de ander dezelfde haven/opdracht en herkent hij voorbeeldroute versus eigen spoor? Is kopiëren/delen duidelijk? |
| Ga verder naar het volledige spel en registreer/log in | Is duidelijk waarom dit nodig is, is teruggaan mogelijk en eindigt de speler na aanmelden op de bedoelde plek? |
| Rond een level af, herlaad en ga verder | Zijn bereikt level, Verdergaan en opnieuw proberen voorspelbaar? Zijn startmenu en bovenbalk consistent? |
| Maak als maker een haven met grens en test die | Begrijpt de maker de wereldgrens, blijft die na opslaan/herladen behouden en klopt de begrenzing tijdens varen? |

Laat niet iedereen alle opdrachten doen als de sessie daardoor te lang wordt; verdeel de makerstaak over deelnemers met de juiste rol. Test routevolgen pas zodra het bestaat, inclusief een gewone bocht en een lus/kruising. Laat deelnemers aan het einde vertellen wat de drie hoofdingangen doen en wat er met een deellink wordt gedeeld.

Noteer per taak: gelukt zonder hulp, tijd tot eerste bruikbare actie, verkeerde kliks, hulpvragen, concrete uitspraken en apparaat. Vraag daarna hoe makkelijk de taak voelde op een schaal van 1–5. Zet bevindingen op volgorde: blokkeert spelen/registreren, veroorzaakt verwarring/fouten, cosmetisch. Behandel technische fouten en onduidelijke bediening afzonderlijk zodat een tekstaanpassing geen defect maskeert.

Voorlopig acceptatiedoel voor de eerste ronde: minstens vier van vijf testers kunnen hun eerste uitdaging starten, de route vinden/delen en de juiste vervolgingang herkennen zonder hulp. Elke fout die voortgang kwijtraakt, een gast buiten zijn gedeelde uitdaging laat komen, of registratie laat vastlopen moet vóór livegang verholpen zijn. Herhaal de belangrijkste opdrachten met enkele nieuwe testers na de verbeteringen. Test echte telefoonbediening en het delen naar een tweede apparaat op de gehoste testomgeving; localhost-links zijn daarvoor niet geschikt.

### 4. Aanvulling: botsingen en tijden zichtbaar bij gedeelde routes

Iedere gedeelde poging moet naast het spoor ook de totale actieve vaartijd en de geregistreerde botsingen bevatten. Toon botsingen als herkenbare markeringen op de route en als een korte lijst met tijdstip, geraakt object en eventuele strafpunten. Bij bekijken/naspelen is duidelijk op welk moment een botsing plaatsvond. Toon de eigen en de gedeelde poging op dezelfde manier, ook voor een ontvanger zonder account. Geef nul botsingen expliciet aan; onderscheid een afgebroken poging van een voltooid level.

Benodigd werk bij de gezamenlijke routecomponent:

- Gebruik één actieve sessieklok voor spoorpunten, totale tijd, controlepunten en botsingen. Uitleg, route bekijken/delen, pauzeren en een verborgen tabblad mogen de poging niet langer maken. Registreer tijden werkelijk tijdens varen; leid ze niet achteraf af uit het aantal opgeslagen spoorpunten.
- Registreer contactgebeurtenissen rechtstreeks bij de botsingsafhandeling: positie, actieve tijd, soort contact, object-ID en toegepaste straf. Een scoreverlaging door bijvoorbeeld een gebroken lijn of tijdstraf is geen botsing. Een doorlopend contact telt niet iedere simulatiestap opnieuw; na loskomen kan een nieuw contact een nieuwe gebeurtenis zijn. Maak het verschil tussen zacht fendercontact en een harde aanvaring leesbaar.
- Breid opgeslagen deellinkgegevens en servervalidatie uit met totale tijd, pogingstatus en een begrensde lijst gebeurtenissen. Bewaar koppeling met de onveranderlijke havenkopie. Oudere links zonder deze informatie blijven werken; toon daarbij Tijden/botsingen niet opgeslagen in plaats van nul te suggereren. Het blijven informele resultaten, geen geverifieerde ranglijst.
- Voeg tijdlabels en botsingsmarkeringen toe aan de routekaart en, bij het afspelen van een route, een tijdcursor. Na vereenvoudiging van een lang spoor moeten gebeurtenissen op hun juiste plek en tijd blijven staan. Zorg dat markeringen ook op een telefoon selecteerbaar en begrijpelijk zijn.
- Test pauzeren/hervatten, tussentijds delen, meerdere contacten met hetzelfde object, langdurig contact, niet-botsingsgebonden puntenverlies en oude deellinks. Neem in de gebruikerstest de opdracht op: Wijs aan waar en wanneer de gedeelde boot botste en hoe lang de poging duurde.

### 5. Muiderzand-kaartconcept als basis voor de volgende ronde

Een eerste concept staat in `public/harbors/muiderzand-concept.json`, met een leesbare kaart in `public/harbors/muiderzand-concept.svg`. Het script `scripts/create-muiderzand-concept.mjs` bouwt beide uit dezelfde geometrie. De hoofdvorm is met de hand afgeleid van de door de gebruiker gedeelde plattegrond en luchtfoto: noord boven, schuine oostkade, parallelle steigers, westelijke golfbreker en zuidelijke haveningang. Het concept gebruikt de bestaande editorobjecten en heeft land achter de kades en een begrensd speelgebied.

Tien steigers en de ligplaatsindeling zijn een eerste interpretatie; exacte aantallen, maten en de zuidelijke kustvorm moeten samen met de gebruiker worden gecontroleerd. De kaart heeft een indicatieve schaal uit de meegeleverde schaalbalk en vervangt geen nautische kaart. De bestaande Muiderzand-haven en productiedata worden niet overschreven. Controleer bij verder bouwen de manoeuvreerruimte, landvasten en de prestaties op een echte telefoon: het land bestaat in het huidige rechthoekige objectformaat uit veel stroken.

### Startinstructie voor de volgende keer

Lees eerst de prioriteiten en de lokale proefstatus van 12 december bovenaan, daarna de bestaande uitgangssituatie en OPS_MANUAL.md. Controleer branch/status. De eerste lokale wijziging aan route/delen is gebouwd; laat de gebruiker die nu beoordelen in een mobiel browservenster via localhost. Maak geen netwerkpoort beschikbaar. Bespreek de uitkomst voordat je een volgende bouwstap kiest. Behoud de werkende codebasis en bestaande content; voer geen productie-uitrol uit op basis van alleen de lokale API-simulatie. Documentatie actualiseren staat los van toestemming voor een spelwijziging.

## Doel en eerste oplevering

Een speler opent op telefoon of desktop een link, ziet de boot en de ligplaats, legt achteruit aan en krijgt direct feedback op de manoeuvre. Eén druk start een nieuwe poging onder dezelfde omstandigheden. Een vriend kan via de gedeelde link dezelfde uitdaging openen zonder account.

De eerste versie bevat één korte proef met de werknaam **Achteruit aanleggen**. Het scenario begint op beschut water, met een vaste bootpositie, een steiger en een duidelijk gemarkeerd vak. Kies de wachttijd en snelheidsgrens samen met een vaarinstructeur. Dagelijkse opdrachten, openbare ranglijsten en videoreplays zijn opties voor een volgende versie.

## Terugkeerpunt en werkwijze

- De uitgangsversie van de spelcode is commit `a96afee1f9db36779e02d20d1d70971086dc2e1a` op `master`. De lokale Git-tag `aanleguitdaging-basis-2026-12-04` wijst naar deze commit. De werkbranch heet `codex/aanleguitdaging`.
- Leg elke afgeronde stap vast in een afzonderlijke commit op de werkbranch. Houd de eerste haven en het scenario als versiegebonden testbestanden bij. Zo kan de proef draaien zonder productiegegevens te bewerken.
- Om de basisversie naast de proef te openen, voer vanuit de repository uit: `git worktree add --detach ../manoeuvreerspel-basis aanleguitdaging-basis-2026-12-04`. Controleer in die nieuwe map met `git rev-parse --short HEAD` dat de uitkomst `a96afee` is. Installeer daar indien nodig de frontenddependencies met `npm ci`.
- Om in de oorspronkelijke map op de bestaande hoofdlijn verder te werken, commit eerst eventueel proefwerk en voer `git switch master` uit. De tag blijft de exacte basis aanwijzen als `master` later verdergaat.
- Dit terugkeerpunt betreft de bestanden onder Git-versiebeheer. Voor een eventuele latere productierelease moeten de dan actieve frontendversie, de backendversie en eventuele databasewijzigingen afzonderlijk bekend zijn.

## Uitvoering

| Stap | Wat bouwen of controleren | Wanneer klaar |
|---|---|---|
| 1. Eén speelbare ingang | Voeg een direct bereikbare ingang toe, bijvoorbeeld `/uitdaging/achteruit-aanleggen`. Laad één vaste haven, één scenario en één versie van de bootinstellingen. Gebruik de bestaande simulatie en invoer. Toon één opdrachtzin. Pas de camera zo aan dat boot, insteekroute en ligplaats bij de start zichtbaar zijn. | Een nieuwe bezoeker opent de link en een directe paginaverversing op desktop en mobiel. De opdracht staat klaar zonder login of menukeuze. De bestaande spel- en editoringangen blijven bereikbaar. |
| 2. Sessiestart en herstart betrouwbaar maken | Volg de overgangen in `GameManager`, `GameRunner` en `ScenarioRunner`. Geef de actieve spelvorm één herstartpad. Initialiseer boot, lijnen, doelen, klok, score, fysica en callbacks vanuit de betreffende poging. Ontkoppel de spelovergang van de aanwezigheid van HTML-statustekst. Maak onderscheid tussen een nieuwe zelfstandige poging en een herstart binnen een bestaande gamereeks. | De proef begint na tien herstarts telkens in dezelfde toestand. In een gewone game blijven startpunten, tijdstraf en overgang naar het volgende scenario volgens de gameregels werken. Na afloop werkt vrij oefenen nog. |
| 3. De manoeuvre eerlijk beoordelen | Laat weergave en beoordeling dezelfde gedraaide geometrie gebruiken. Leg voor deze opdracht vast welk deel van de boot in het vak moet liggen, welke eindoriëntatie telt en hoe langzaam de boot moet bewegen. Toets achteruit binnenvaren aan de bewegingsrichting ten opzichte van de boot. Gebruik een vaste fysicastap op basis van verstreken tijd zodat schermfrequentie de proef niet beïnvloedt. Leg nieuwe opdrachtvoorwaarden als optionele velden vast voor bestaande content. | Test minstens één correcte poging, vooruit binnenvaren, langs het vak schampen, te snel binnenkomen en een draaiing van 90 graden. Dezelfde reeks stuurcommando’s levert bij 60 en 120 beelden per seconde binnen een vastgelegde tolerantie dezelfde uitkomst op. |
| 4. Bediening en feedback afwerken | Gebruik het bestaande mobiele stuurwiel en de gashendel. Toon op desktop alleen de relevante toetsenhint. Geef feedback met het vak, de snelheid en eventueel een kort geluid bij contact. Toon na afloop één feit dat de speler helpt bij de volgende poging, bijvoorbeeld de contactsnelheid. Zet ‘Opnieuw’ binnen duimbereik. | Een nieuwe speler kan het doel herkennen, sturen, stoppen en opnieuw beginnen. De bediening en feedback bedekken de aanlegplek en elkaar niet op het geteste telefoonscherm. |
| 5. Vaarspoor en delen | Bewaar tijdens een poging op vaste tijdstippen positie en koers in het geheugen. Teken het spoor na afloop op een havenkaartje. Bied ‘Daag iemand uit’ aan met een link naar dezelfde scenarioversie. Gebruik de deeloptie van het apparaat of een kopieerbare link. Begin met een kaartje in het spel en een tekstlink. | Twee apparaten openen via de gedeelde link dezelfde startpositie, wind en regels. Het resultaat toont uitsluitend het spoor van de zojuist voltooide poging. Een nieuwe poging wist het actuele spoor. |
| 6. Compatibiliteit en preview | Herhaal de korte controles voor Tutorial, tijdverlies en handmatige reset, vrij oefenen en een game met een eigen haven. Herstel bij de cloudroute het onderscheid tussen eigen en officiële havens en toon een laadfout vóór het instructiescherm. Test de lokale proef eerst met vaste data. Gebruik voor de cloudcontrole een testbackend met eigen records. Publiceer vervolgens een afzonderlijke preview vanuit de werkbranch en controleer HTTPS en directe links. | Schrijf per route de verwachte en feitelijke uitkomst op. Test ook opslaan, heropenen en spelen via een echte testbackend en het sturen op één echte telefoon. Bestaande gebreken en nieuwe regressies zijn herkenbaar in het testrapport. |
| 7. Spelersproef en besluit | Laat vijf mensen, onder wie beginners en ervaren vaarders, de previewlink zelfstandig openen. Observeer de eerste poging zonder uitleg. Noteer of ze het doel begrijpen, of ze uit zichzelf opnieuw spelen en of een gedeelde link daadwerkelijk tot een poging bij iemand anders leidt. | Leg per speler de drie observaties en het grootste struikelpunt vast. Beslis daarna of de volgende ronde draait om bediening, de manoeuvre zelf of het delen. Een pilot met vijf personen geeft richting voor ontwerpbeslissingen. |

## Publicatie en herstel

De bestaande GitHub Actions-workflow publiceert de frontend bij een push naar `master` of `main`. Houd de proef op de werkbranch gedurende ontwikkeling en gebruik een afzonderlijke previewbestemming. Controleer vóór samenvoegen welke versie op productie draait en bewaar de bijbehorende build. Neem een besluit over publicatie na de spelersproef.

Moet een latere release worden teruggedraaid, publiceer dan de bewaarde vorige build of draai uitsluitend de releasecommit terug met een nieuwe revertcommit. Controleer daarna de startpagina, Tutorial en Oefenen. De basistag kan lokaal op elk moment naast de proef worden geopend.

## Eerste lokale testversie op 4 december 2026

Open bij een draaiende ontwikkelserver `http://localhost:4318/uitdaging.html`. Start de server vanuit de repository met `npm run dev -- --host localhost --port 4318 --strictPort --open false`.

De proef bevat een vaste windstille ligplaats, achteruit insteken, een volledige boot binnen het vak, maximaal 20 graden koersafwijking, 3 seconden onder 0,5 knoop, een poging van maximaal 180 seconden, herstart, hulp, neutraalknop, spoorweergave en een versiegebonden deellink. Deze oefenwaarden zijn voorlopige ontwerpkeuzes voor gebruikerstests. De proef gebruikt de bestaande bootfysica, camera, renderer en invoer met een eigen sessie en een vaste simulatiestap. De pagina heet `uitdaging.html` zodat een statische server haar rechtstreeks kan openen.

Verificatie uitgevoerd met `node --test tests/challenge.cjs`, TypeScript en een productiebouw. Vier regressietests slagen. De browsercontrole omvat laden, uitleg, gas, neutraal, herstart, het bekijken van een poging en de kaart met het spoor. De weergave is ook op een viewport van 390 bij 844 pixels bekeken. Sturen op een echte telefoon en de native deeloptie vragen nog een apparaatproef. De bestaande cloudroutes en hun eerder gevonden problemen blijven open werk uit stap 2 en 6. Het hoofdspel staat op `index.html`.

De huidige preview werkt op deze computer. Voor spelers op andere apparaten is een aparte gehoste preview nodig. Bij publicatie krijgen de links de URL van die preview. De gebruikerstest met vijf mensen volgt daarna.
## Oefenreeks met drie niveaus

De testversie begint nu met achteruit varen op open water. Niveau 1 vraagt recht achteruit varen met de hele boot voorbij een lijn. Niveau 2 begint met achterwaartse vaart en vraagt afremmen en 3 seconden onder 0,5 knoop in een cirkel op open water. Niveau 3 vraagt achteruit insteken, afremmen en 3 landvasten vastmaken in de ligplaats. Elke oefening toont vooraf eigen uitleg en tijdens het varen een opvallende regel met de voorwaarden. De niveaus kunnen via knoppen worden gekozen. Na succes is het volgende niveau direct beschikbaar. De deellink bevat het gekozen niveau.

Zeven regressietests, TypeScript en de productiebouw slagen. De browsercontrole bevestigt de nieuwe uitleg, de niveaukeuze, de cirkel op open water en de ligplaats met palen. De voorlopige grens van 0,5 knoop en de wachttijd van 3 seconden staan klaar voor de gebruikerstest.
## Langswal in niveau 3

De ligplaats is vervangen door een doorlopende langswal met drie palen aan dezelfde kant. De gele aanlegstrook begint exact aan de waterkant van de wal. De beoordeling accepteert een volledige boot vlak langs de wal, inclusief de positie op het feedbackvoorbeeld. Achteruit manoeuvreren wordt vastgesteld aan achterwaartse verplaatsing, zodat langszij naderen vanuit verschillende posities mogelijk is. Rustig liggen onder 0,5 knoop, drie lijnen en drie seconden blijven de voltooiingsvoorwaarden. Acht regressietests, TypeScript, de productiebouw en een visuele browsercontrole zijn geslaagd.
## Aansluiting op het bestaande startscherm

Het welkomstscherm biedt Leren manoeuvreren, Spel spelen en Vrij oefenen. De bestaande database-tutorial heeft een kleinere eigen ingang. De algemene uitleg over 100 punten is vervangen door een introductie op de drie leerroutes. De nieuwe lessen zijn bereikbaar in portretstand. Na het halen van niveau 3 bieden links toegang tot het Demospel en de oefenmodus via de bestaande pagina.

De nieuwe knoppen heten Gas uit en Toon oefengebied. Na gebruik volgt een korte uitleg in beeld. Gas uit zet de aandrijving in neutraal en laat de resterende vaart bestaan. Toon oefengebied herstelt de camera. De uitleg noemt beide handelingen.

TypeScript, acht regressietests en de productiebouw slagen. De browsercontrole bevestigt het welkomstscherm, het openen van de oefenreeks en de meldingen bij de knoppen. De directe ingang naar vrij oefenen is gecontroleerd. De database-inhoud van het Demospel vraagt verificatie op een omgeving met bereikbare API. De wijzigingen zijn lokaal opgeslagen op de proefbranch.

## Stand voor gebruikerstest: delen, wereldgrens en terugknop

De knoppen Gas uit en Toon oefengebied zijn inmiddels verwijderd. De uitleg noemt Spatie/neutraal en Opnieuw. De lessen hebben een zichtbare Startscherm-link bovenin, in het uitlegvenster en bij het resultaat, ook op lage schermen.

Alle drie lessen delen nu ook het gevaren spoor. Het bestaande spel toont na ieder voltooid level dezelfde routekaart met deelknop. Na de eerste tutorialopdracht wordt dit uitgelegd. Vrij oefenen heeft Route & delen. Gedeelde links laden een kopie van de opgeslagen haven en opdracht met de voorbeeldroute; eigen havens volgen de bestaande makersrechten.

De haveneditor heeft Wereldgrens: sleep een rechthoek, neem de bootstart mee, sla de haven op. Ongedaan maken, opnieuw uitvoeren en Grens wissen ondersteunen deze instelling. Tijdens varen blijven boot en camera binnen de grens.

Nog handmatig testen voor publicatie:

1. Alle drie oefeningen: begrijpelijke bediening, achteruit varen, onder 0,5 kn blijven en drie landvasten bij de langswal.
2. Terug naar Startscherm vanuit uitleg, tijdens varen en na een poging, op desktop en telefoon.
3. Eerste tutorialopdracht en Demospel: routekaart, uitleg, volgende stap en herstart met behoud van spelscore.
4. Route delen, link openen als gast, dezelfde opdracht en voorbeeldroute zien, eigen route opnieuw delen.
5. Als maker een eigen haven met wereldgrens opslaan, herladen, erin varen en delen; als gast de link openen. Probeer camera en boot buiten de grens te bewegen. Controleer ook ongedaan maken en Grens wissen.
6. Na uitrol van backend/migratie/frontend dezelfde deelproef met de echte HTTPS-URL op een tweede apparaat. Lokale links werken alleen op deze computer.

Technische controles: build en twaalf Node-tests geslaagd; acht Laravel-tests met veertig assertions voor delen, privé-rechten, snapshots en ongeldige invoer geslaagd. Uitrol en terugvalprocedure staan in OPS_MANUAL.md. Deze uitbreiding is nog niet op productie uitgerold.

## Volgende ronde: één leerlijn en een voorspelbaar startmenu

Dit is het vervolgplan op basis van de feedback van 4 december 2026. De onderstaande wijzigingen zijn nog niet gebouwd. De huidige werkende uitbreiding staat in commit `0d77b24` op `codex/delen-en-wereldgrens`.

### Huidige situatie en oorzaak

- Leren manoeuvreren opent `uitdaging.html` met drie nieuwe oefeningen: achteruit varen, stilliggen op open water en langszij aanleggen.
- De database bevat daarnaast Tutorial met zes levels: vooruit varen, snelheid/camera, sturen, grotere roeruitslag, afmeren en afmeren met wind. Deze staat tussen de gewone games en heeft een extra ingang op het welkomstscherm.
- Spel spelen op het welkomstscherm roept `startDefaultDemoGame()` aan en start direct het Demospel. De knop Spel bovenin roept `startGameMode()` aan en toont de gameselectie. Daardoor verschilt het resultaat per ingang.
- Het spel houdt de huidige levelindex alleen tijdens de sessie bij. Hervatten na herladen ontbreekt.
- Route opnemen, tijdens varen tonen en na afloop bekijken/delen is inmiddels aanwezig in zowel de losse lessen als het bestaande spel. Dit moet bij de samenvoeging behouden blijven.

### Gewenste logica

| Ingang | Eerste bezoek | Terugkerende speler | Andere keuzes |
| --- | --- | --- | --- |
| Leren manoeuvreren | Meteen de eerste tutorialles met korte bediening | Verder met de eerstvolgende onafgeronde les | Lessenoverzicht en eerdere lessen herhalen |
| Spel spelen | Speloverzicht met aanbevolen eerste spel en duidelijke startknop | Hetzelfde overzicht met Verdergaan bij het laatst gespeelde spel/level | Andere games en vrijgespeelde levels |
| Vrij oefenen | Haven kiezen en vrij varen | Haven kiezen, met laatst gekozen haven voorgeselecteerd | Eigen havens voor makers; Route & delen |

Spel in de bovenbalk opent exact hetzelfde overzicht als Spel spelen op het startscherm. Een game krijgt een eigen kaart met naam, voortgang en Start/Verdergaan; de huidige keuzelijst wordt vervangen. De tutorial verschijnt uitsluitend onder Leren manoeuvreren. Tijdens varen zijn Startscherm, Opnieuw en Route & delen steeds bereikbaar. Het eerste bezoek aan leren vraagt geen spelkeuze of account.

### Werkvolgorde

1. **Catalogus en navigatie gelijk trekken.** Geef games een expliciet type tutorial/spel; gebruik geen titelzoekopdracht als definitieve indeling. Maak één centrale ingang voor leren, spelen en oefenen. Verwijder de directe Demospel-start uit de welkomknop en uit `?start=game`; beide openen hetzelfde speloverzicht. Behoud bestaande links met een doorverwijzing.
2. **De tutorial samenvoegen.** Gebruik de bestaande tutorialinhoud en neem de verbeterde uitleg en oefeningen over. Voorstel voor zes leerdoelen: bediening/vooruit, sturen, achteruit varen, afremmen en stilliggen op open water, langszij aanleggen met drie lijnen, aanleggen met wind. Combineer de twee slaloms en bied camera-uitleg op het moment dat die nodig is. Behoud oude scenario's en ID's als terugval; voorkom twee parallelle tutorials in de interface. Gebruik dezelfde spelomgeving, bediening, vormgeving en resultaatkaart voor alle lessen. Maak voorwaarden zoals snelheid, houdtijd en aantal lijnen configureerbaar zodat uitleg en beoordeling overeenkomen.
3. **Voortgang invoeren.** Bewaar per leerlijn/game de bereikte les, voltooide scenario-ID's, versie en laatst gespeelde game. Begin met opslag per browser; synchronisatie met een account is een aparte vervolgstap. Verdergaan hervat het bereikte level vanaf de start van die poging. Herhalen van een eerder level wist geen voortgang. Herstart mag geen punten verdubbelen of voltooide levels ongedaan maken. Alle content hoeft niet opnieuw gebouwd te worden.
4. **Route en delen uniform houden.** Toon de eigen route tijdens elke tutorial en game. Na de eerste tutorialles volgt één korte uitleg over route bekijken en delen. Na iedere poging: routekaart, Opnieuw, Volgende les waar van toepassing, Route delen en Startscherm. Gebruik één route-opname en resultaatcomponent, inclusief eigen havens met makersrechten. Een gedeelde link opent direct een losse poging met voorbeeldroute; hij overschrijft de eigen leerlijnvoortgang niet en geeft geen bewerkrechten op de oorspronkelijke haven.
5. **Wereldgrenzen en bestaande inhoud nalopen.** De editorfunctie bestaat al. Teken en test nu bewust de grens van Muiderzand en de gebruikte oefenhavens, met voldoende manoeuvreerruimte. Een grens verschijnt niet automatisch in bestaande havens. Blijf kust/oevervormen apart tekenen; een rechthoekige wereldgrens vervangt die niet. Controleer scenario-startposities en opdrachten binnen de gekozen grens.
6. **Acceptatietest vóór livegang.** Test de drie ingangen vanaf het startscherm én vanuit de bovenbalk. Doorloop één tutorialles en één spellevel, herlaad en controleer Verdergaan. Test eerdere les herhalen en herstarten zonder verlies of extra score. Controleer routekaart en gast-deellink, eigen haven als maker, wereldgrens opslaan/herladen en desktop/telefoon. De oude tutorial moet uit het gewone speloverzicht verdwenen zijn.
7. **Uitrollen met terugvalpunt.** Commit en push de featurebranch. Maak een databasebackup en bewaar de huidige live frontend/backendversie. Publiceer backend en nieuwe migratie vóór de frontend, controleer de gamecategorieën en tutorialvolgorde, en voer na publicatie dezelfde korte proef uit via HTTPS op een tweede apparaat. De bestaande inhoud blijft bewaard. Zie OPS_MANUAL.md voor de deel-API en terugvalprocedure. Controleer bij livegang ook de eerder gemelde DirectAdmin-licentie en automatische certificaatvernieuwing.

### Lokaal testen en overdracht

De huidige testversie staat op `http://localhost:4322/`. Dit is de versie vóór dit nieuwe navigatieplan. De lokale API gebruikt een kopie van openbare inhoud en afzonderlijke testopslag. Testmaker: `preview@local.test` / `haven`. Deellinks werken alleen op deze computer. Een test met een tweede apparaat volgt op een gehoste testomgeving of na uitrol. De planwijziging zelf vereist geen nieuwe build of speltests.

Bij de volgende ronde: begin bij stap 1 en 2; bouw niet nog een derde instaproute. Neem de bestaande code, gedeelde routes en haveneditor mee. De oorspronkelijke featurebranch en scenario-ID's moeten terugzetten mogelijk houden.

## Aanvulling: routes als vaste spelmogelijkheid en als opdracht

Deze aanvulling bewaart de eerdere functionele wensen. De eis over een permanent aanwezige deelactie wordt heroverwogen volgens de prioriteiten van 12 december; route-opname en delen als mogelijkheid blijven behouden.

Expliciete eis: bij **ieder** tutoriallevel, spellevel en vrije oefening wordt de eigen gevaren route opgenomen en zichtbaar getekend, zoals in de huidige losse beginnersoefeningen. Route bekijken en delen blijven tijdens de poging bereikbaar, ook voordat het level voltooid is en na een mislukte poging. Een deelactie pauzeert de poging en de timers. De gedeelde link legt het spoor tot dat moment en de bijbehorende haven/opdracht vast; de speler kan daarna verder varen. Deelknoppen mogen niet uitsluitend op het succesvenster staan. Eigen havens volgen de bestaande makersrechten.

### Nieuw opdrachttype: volg een route

Een maker kan in de scenario-editor een route tekenen met opeenvolgende punten, punten verplaatsen/verwijderen en begin/eind instellen. Een gevaren spoor kan ook als basis dienen. Toon de doelroute met een duidelijke start, finish, richting en zichtbare tolerantiestrook. De eigen gevaren route krijgt een andere kleur.

De speler moet de route in de juiste volgorde doorvaren. Gebruik een tolerantiestrook en opeenvolgende controlepunten zodat een bocht afsnijden of direct naar de finish varen geen voltooiing geeft. De toegestane afwijking is instelbaar en moet bij de bootgrootte passen. Geef tijdens varen begrijpelijke feedback: volgende controlepunt, routevoortgang en te ver buiten de route. Het eerdere tijdverloop hoeft niet exact nagevaren te worden. Beoordeel eerst correct volgen en veilig manoeuvreren; een tijdvergelijking is aanvullend. Laat de maker alleen voorwaarden kiezen die het spel daadwerkelijk controleert.

### Elkaar uitdagen via een gedeeld spoor

1. Speler A vaart in een level of haven en kiest Route delen.
2. De gedeelde pagina toont de haven en het spoor met twee duidelijke acties: Dezelfde opdracht proberen en Vaar mijn route na.
3. Vaar mijn route na maakt van het gedeelde spoor de doelroute voor een losse routevolg-uitdaging. De ontvanger kan als gast meteen beginnen, zonder editorrechten op de oorspronkelijke haven.
4. Na afloop ziet speler B beide routes en het resultaat: route gevolgd, afwijking, eventuele aanrakingen en tijd. De eigen poging kan weer gedeeld worden als antwoord of nieuwe uitdaging; het spel verstuurt zelf geen berichten.
5. Een te kort spoor of een spoor met alleen stilstand levert geen routevolg-uitdaging op. Laat de speler weten wat er ontbreekt. Vereenvoudig lange sporen zonder bochten en betekenisvolle bewegingen te verliezen.

Maak in de opgeslagen opdracht onderscheid tussen de doelroute en de route van een poging. Bewaar havenkopie, relevante vaarinstellingen, routevolgvoorwaarden en versie in de deellinkgegevens. Een routevolg-uitdaging verandert de oorspronkelijke opdracht of eigen leerlijnvoortgang niet. Gedeelde resultaten zijn informele vergelijkingen; een betrouwbare openbare ranglijst vraagt afzonderlijke validatie en valt buiten de eerste uitvoering.

### Uitvoering en acceptatie

Na het gelijk trekken van startmenu/tutorial en de gezamenlijke routecomponent: voeg het routevolg-opdrachttype toe, vervolgens route tekenen in de scenario-editor en daarna Vaar mijn route na bij gedeelde sporen. Makers kunnen routelevels opslaan in eigen havens; spelers kunnen losse uitdagingen starten vanuit reeds gedeelde havenkopieën.

Controleer tussentijds delen bij alle speltypen, doorvaren na sluiten van het deelvenster, route blijven tekenen na herstart en gastlinks op een tweede apparaat. Test bij routevolgen een geldige route, afsnijden, verkeerde volgorde, lussen/kruisingen, omgekeerde richting, buiten de tolerantiestrook varen en een ongeldig kort spoor. Deze uitbreiding is een bouwplan voor de volgende ronde en is nog niet geïmplementeerd.
