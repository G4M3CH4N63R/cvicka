# Cvička

Třídní kniha na tělesnou výchovu. Rozvrh, generování hodin na celý školní rok, zápis docházky
a náplně hodiny, příprava na týden, zásobník činností, sliby třídě, karta žáka a záloha.

Data leží v prohlížeči zařízení (IndexedDB) a nikam se neodesílají. Jména žáků neopustí zařízení.

## Spuštění

Lokálně na Macu:

```
cd cvicka
python3 -m http.server 8000
```

Pak otevřít http://localhost:8000. Otevření souboru přímo (dvojklik) funguje taky,
ale bez service workeru, takže bez offline režimu.

Na iPhone: nasadit na GitHub Pages (viz níže) a v Safari dát Sdílet → Přidat na plochu.
Teprve pak jde aplikace používat offline u hřiště.

## První spuštění

1. Otevřít Nastavení
2. Vybrat `rozvrh-2026-27.csv` a `zaci-skupiny.csv` (leží ve složce projektu o úroveň výš)
3. Zkontrolovat rozsah školního roku a volné dny
4. Načíst a vygenerovat hodiny

Výsledek: 10 skupin, 273 žáků, 899 hodin do 30. 6. 2027.

## Volné dny 2026/2027

Předvyplněné podle MŠMT a jarních prázdnin pro Prahu 1 až 5:

- 28. 9. 2026 (Den české státnosti)
- 28. až 30. 10. 2026 (svátek a podzimní prázdniny)
- 17. 11. 2026
- 23. 12. 2026 až 1. 1. 2027 (vánoční prázdniny)
- 29. 1. 2027 (pololetní prázdniny)
- 22. až 26. 2. 2027 (jarní prázdniny)
- 25. a 26. 3. 2027 (velikonoční prázdniny a Velký pátek)
- 29. 3. 2027 (Velikonoční pondělí)

Termín jarních prázdnin si radši ověř ve škole. Seznam se dá kdykoli upravit v Nastavení
a přegenerovat hodiny, zapsané hodiny to nesmaže.

## Nasazení na GitHub Pages

Settings → Pages → Deploy from branch → main / root.

V repozitáři nesmí být CSV se jmény žáků ani záloha. `.gitignore` na to pamatuje.

## Struktura

- `index.html` celá aplikace (UI, datová vrstva nad IndexedDB, import, generátor hodin, synchronizace)
- `sw.js` service worker pro offline
- `manifest.webmanifest` ikona a název na ploše
- `server/` Cloudflare Worker a schéma D1 pro synchronizaci, včetně návodu k nasazení

## Aktualizace (v0.3)

Service worker jede network-first pro HTML: když je signál, dostaneš vždy čerstvou verzi,
cache slouží jako záloha pro offline. Ostatní soubory jdou z cache a obnovují se na pozadí.

Aplikace kontroluje novou verzi při startu a pokaždé, když ji vrátíš do popředí. Když ji najde,
ukáže dole lištu s tlačítkem Načíst. Přenačtení spouštíš ty, aby to neskočilo uprostřed zápisu.

Registrace používá `updateViaCache: "none"`, takže se `sw.js` nebere z HTTP cache (GitHub Pages
na něj posílá `max-age=600`).

Při každém nasazení je nutné zvýšit `CACHE` v `sw.js`, jinak zařízení novou verzi nepozná.

## Datové úložiště

Object stores: `meta`, `skupiny`, `zaci`, `rozvrh`, `hodiny`, `zaznamy`, `cinnosti`, `sliby`, `pozn`, `sys`, `fronta`.

Hodina má `plan` (co chci dělat), `napln` (co se dělalo) a `zapis` (věta do ŠOL).
Stav hodiny: `plan` → `zapsana` → `uzavrena`.
Záznam docházky: `ok`, `X` (nepřítomen), `N` (necvičí), `U` (bez úboru), plus `vedl` rozcvičku.

## Zásobník činností (v0.2)

53 činností vytěžených z historie: úvodní hry, hlavní část, gymnastika, atletika, průprava a měření.
Každá má ŠVP okruh a klíčová slova, kterými se hledá ve starých zápisech, takže „dlouho nebylo"
funguje i pro hodiny zapsané volným textem.

Řazení tipů: nejdřív to, co skupina nejdéle neměla, pak činnosti, které učíš u jiných skupin,
a nakonec ty, které jsi ještě nepoužil. Karta Dlouho nebylo skrývá všechno z posledních dvou týdnů.

Sliby se zakládají na obrazovce Hodina a visí na Dnes, dokud je neodškrtneš.

## Karta žáka (v0.4)

V docházkovém seznamu je u každého jména malé tlačítko vpravo. Tapnutí otevře kartu žáka,
tapnutí na stav dál cykluje docházku, takže se to nepoplete. Tlačítko ukazuje počet zápisů,
dokud žádný není, je v něm tužka.

Čtyři typy zápisů, všechny s datem (předvyplněné podle otevřené hodiny):

- **Výkon**: disciplína, hodnota a jednotka. Seznam disciplín je jen nápověda, dá se napsat vlastní,
  u známých disciplín se jednotka doplní sama. Desetinná čárka se ukládá jako tečka.
- **Reprezentace**: název akce a umístění nebo poznámka.
- **Chování**: text a příznak, jestli už šlo rodičům.
- **Poznámka**: cokoli dalšího.

Zápisy se řadí odshora od nejnovějšího. Mazání je dvoukrokové, první tapnutí na křížek
se zeptá, druhé smaže. Všechno leží ve store `pozn` a chodí do zálohy jako zbytek dat.

Porovnání s minulým měřením a osobní rekordy přijdou ve F3.

## Obnova ze zálohy (v0.4.1)

Obnova přepisuje jen ta úložiště, která v záloze skutečně jsou. Když načteš starší zálohu,
která ještě nezná nějaké úložiště (třeba zálohu z v0.1 bez `cinnosti`, `sliby` a `pozn`),
zůstane to úložiště beze změny místo toho, aby se promazalo. Hláška po obnově vypíše,
čeho se to týkalo.

## Stabilní id a příprava na synchronizaci (v0.5)

Do v0.4.1 mělo každé id náhodnou část, takže ten samý CSV soubor dal na iPhonu jiná id než
na MacBooku a synchronizace by neměla co párovat. Od v0.5 se id odvozují z obsahu:

- skupina z dvojice třídy a typ skupiny
- rozvrhový slot ze skupiny, dne a pořadí hodiny
- žák ze skupiny, **třídy**, příjmení a jména
- činnost z názvu
- hodina zůstává ve tvaru `datum|rozvrhId`, takže je stabilní také

Třída musí být v klíči žáka: skupina „VI. A + VI. B chlapci" sbírá žáky ze dvou tříd,
takže dva Jan Novákové z VI. A a VI. B by jinak spadli na stejné id. Skuteční jmenovci
ve stejné třídě dostanou příponu `_2` podle pořadí v CSV, které je na obou zařízeních stejné.

Díky tomu dá import stejných souborů na obou zařízeních stejná id a stačí, aby si každé
zařízení natáhlo jmenný seznam z CSV samo. Jméno žáka tak nikdy nemusí opustit zařízení.

Existující data se při prvním startu automaticky přepočítají, včetně odkazů v docházce,
slibech a poznámkách. Migrace je řízená konstantou `ID_VERZE` v kódu a klíčem `idVerze`
v `meta`. Když se schéma id někdy znovu změní, stačí zvednout číslo a přepočet proběhne
odznova z aktuálních dat.

**Celý přepočet běží v jedné transakci IndexedDB** přes všech osm úložišť plus `meta`.
Kdyby to šlo úložiště po úložišti a iOS aplikaci mezitím uspal, mohla by docházka zůstat
ukazovat na žáky, kteří už mají jiné id. Takhle se povede buď všechno, nebo nic.
Uvnitř té transakce nesmí být žádný `await`, jinak ji prohlížeč uzavře.

Přepočet se spouští i hned po obnově ze zálohy, protože záloha nese i úložiště `meta`
a může tedy vrátit starší `idVerze` a s ním stará id.

Import se tím zároveň změnil ze „smazat a založit znovu" na doplňování. Opakovaný import
nic nerozbije, hodiny ani docházka se nemažou, a žáci, kteří v novém CSV nejsou, se jen
schovají z docházky. Karta a historie jim zůstanou.

Docházkový seznam se nově řadí podle české abecedy. Dřív jel v pořadí id, tedy náhodně.

## Připomínka zálohy (v0.5)

Když je poslední stažená záloha starší než čtrnáct dní nebo žádná nebyla, ukáže se nahoře
na obrazovce Dnes karta s tlačítkem Stáhnout zálohu. Zmizí, jakmile zálohu stáhneš.
Datum poslední zálohy je v `meta` pod klíčem `zalohaKdy`.

## Synchronizace (v0.6)

Vlastní Cloudflare Worker a databáze D1. Nasazení a protokol popisuje `server/README.md`.
V aplikaci se zadává adresa Workeru, token a heslo na poznámky o chování, v Nastavení
v kartě Synchronizace. Na obou zařízeních stejně.

Běží samo: při startu, při návratu do aplikace, po návratu signálu a s odstupem čtyř sekund
po každém zápisu. Ručně jde spustit tlačítkem. Offline se zápisy hromadí ve frontě
a odejdou, až bude signál.

**Jmenný seznam na server nikdy nejde.** Úložiště `zaci` se neodesílá a Worker ho navíc
odmítá. Druhé zařízení si jména natáhne z těch samých CSV ze ŠOL a spáruje je podle
stabilních id z v0.5. Proto na tom ta verze musela být první.

**Volný text u zápisů k žákovi se šifruje v zařízení** (AES-GCM, klíč z hesla přes PBKDF2,
250 tisíc iterací). Od v0.6.1 to platí pro všechny typy zápisu, tedy i pro volnou poznámku
a text u reprezentace, ne jenom pro chování: i do volné poznámky se dá napsat jméno.
Čísla, disciplíny a názvy akcí zůstávají čitelné, aby se z nich daly dělat přehledy.
Dokud není zadané heslo, zápisy s textem se neodesílají vůbec a čekají ve frontě.
Na druhém zařízení se po zadání hesla dodatečně rozšifrují i ty, které už dorazily.
Sůl je náhodná, putuje mezi zařízeními v úložišti `sys` a na serveru platí první zápis,
aby ji druhé zařízení nepřepsalo svojí a nezneplatnilo tím už zašifrované zápisy.

Zápis, který přišel zašifrovaný a nepodařilo se ho otevřít, se nikdy neposílá zpátky.
Bez toho by se zašifrovalo prázdno a se stejným `updatedAt` by to na serveru přepsalo
skutečný obsah. Po úspěšném rozšifrování se `sifra` ze záznamu zahodí, místní pravdou
je `text`. Příznak `sifra` tak znamená jen a pouze „tenhle záznam se nepodařilo otevřít",
takže od záznamu, u kterého někdo text vymazal schválně, ho jde bezpečně odlišit.

**Kde ta záruka končí:** náplň hodiny, plán a zápis do ŠOL jdou na server čitelně, protože
to jsou texty o třídě, ne o konkrétním žákovi. Když do nich napíšeš jméno, na serveru skončí.

**Token a heslo nejsou v záloze.** `syncToken` a `sifraHeslo` se při exportu z úložiště `meta`
vynechávají. Záloha leží na disku, v iCloudu a v Time Machine, a kdo by ji otevřel, měl by
jinak klíč k serveru i k zápisům. Po obnově na vyčištěném zařízení se obojí zadá znovu.

**Prázdné hodiny se neodesílají.** Obě zařízení si je vygenerují z rozvrhu sama a díky
stabilním id vyjdou stejně. Jakmile do hodiny něco přibude, dostane příznak `sync`
a od té chvíle se posílá vždy, i když ji později vymažeš. Bez toho by druhé zařízení
po importu CSV přepsalo na serveru hodiny, do kterých už bylo zapsáno.

Konflikt řeší poslední zápis podle `updatedAt`. Mazání se přenáší jako náhrobek.
Fronta odchozích změn je v úložišti `fronta` a do zálohy nepatří, `sys` ano: bez soli
by se po obnově na vyčištěném zařízení už nedaly otevřít zašifrované poznámky ze serveru.

## Historie a mezery přímo v hodině (v0.6.5)

Karty „Co naposledy měli" a „Dlouho nebylo" jsou nově i na obrazovce Hodina, hned pod
náplní a nad zásobníkem. Vymýšlení hodiny a psaní plánu se tím vejde na jednu obrazovku
a nemusí se překlikávat na Týden. Na Týdnu obě karty zůstávají beze změny.

Ve verzi na Hodině se ukazují tři poslední zápisy a tři položky v každé sekci mezer,
aby zásobník nespadl daleko dolů. Aktuálně otevřená hodina se ve své vlastní historii
nezobrazuje, jinak by si po napsání náplně četla sama sebe.

Obě karty jde sbalit šipkou v záhlaví. Stav sbalení se pamatuje v úložišti `meta`
(`sbalHist`, `sbalGaps`), takže přežije restart. `meta` se nesynchronizuje, každé
zařízení si tedy drží svoje nastavení; v záloze ale je, takže obnovu přežije taky.

Vedlejší oprava: `S.histSkupina` se teď nastavuje při otevření hodiny, ne jen při kliknutí
v Týdnu. Když se hodina otevřela z obrazovky Dnes, karty na Týdnu předtím ukazovaly
předchozí skupinu, nebo nic.

## Pořadí karet v hodině (v0.6.6)

Obrazovka Hodina je seřazená podle toho, co se dělá kdy: Náplň hodiny, Slib třídě,
Docházka, Co naposledy měli, Dlouho nebylo, Zásobník. Napřed se hodina vymýšlí,
teprve pak odškrtává docházka, a materiál k vymýšlení leží pod tím.

Je to čistě přeházení bloků v HTML, žádná logika se nezměnila. Render funkce si berou
prvky přes id, takže na pořadí nezávisí.

## Týden jako rozvrh (v0.6.9)

Obrazovka Týden začíná mřížkou ve tvaru rozvrhu, jak ho znáš ze Školy OnLine: řádky
jsou pondělí až pátek, sloupce vyučovací hodiny i s časem začátku. Pod mřížkou zůstal
původní seznam s náhledy plánů, takže přehled i detail jsou na jedné obrazovce.

Buňka nese zkratku skupiny a pod ní drobným písmem to, co se dělá: `napln`, a když není,
tak `plan`, a když není ani ten, tak `zapis`. Text je oříznutý na dva řádky přes
`-webkit-line-clamp`, takže dlouhý plán buňku neroztrhá; celý je v `title` a `aria-label`.
Řádek se roztáhne podle nejvyšší buňky, takže dny bez zápisů zůstávají nízké.

Barva říká stav: šedá bez plánu, modrá plán, oranžová rozepsané, zelená zapsáno.
Ťuknutí otevře hodinu stejně jako řádek v seznamu. Volná okna mají jen tečkovaný obrys,
dnešní řádek má zvýrazněné záhlaví.

Zkratku dělá `skZkratka()`: z "III. A" udělá "III.A", z "VI. A + VI. B chlapci" udělá
"VI.A+B ch". Rozlišení chlapci/dívky se nechává, aby dvě skupiny ze stejných tříd
nevypadaly v mřížce stejně.

Osm sloupců se na telefon nevejde, takže se mřížka uvnitř karty posouvá do stran
(`.rozvrh-box`, `overflow-x: auto`). Záhlaví dne je `position: sticky` u levého okraje,
takže při posunu pořád vidíš, který je řádek, a `scroll-snap-type: x proximity`
se `scroll-padding-left: 38px` zarovnává posun na hranici sloupce. Na Macu se celý
týden vejde bez posouvání. Stránka jako celek se vodorovně neposouvá.

Rozsah sloupců se bere z rozvrhu, ne z toho, co zrovna v týdnu je. Mřížka tak má pořád
stejný tvar a v týdnu se svátkem se sloupce nepřeskládají. Kdyby v jednom okně byly
dvě hodiny, buňka ukáže první a k ní "+1"; kompletní výpis je vždycky v seznamu pod mřížkou.

## Nabídka stavu místo proklikávání (v0.7.0)

Tlačítko stavu u žáka se už neprokliknává dokola. Ťuknutí otevře nabídku se čtyřmi
možnostmi (cvičí, nepřítomen, necvičí, bez úboru) a jedno ťuknutí stav nastaví.
Dřív stálo "bez úboru" tři tapnutí a při přejetí se muselo obíhat dokola.

Nabídka je jednoduchý popover (`#stavPop`): průhledné pozadí přes celou obrazovku,
kartička ukotvená k tlačítku. Když se pod tlačítko nevejde, překlopí se nad něj, a vždycky
se drží 8 px od okrajů. Nahoře je jméno žáka, aby bylo jasné, u koho se zapisuje,
a aktuální stav je zvýrazněný a má fokus.

Zavírá ji ťuknutí mimo, Escape, rolování seznamu a přepnutí obrazovky. Rolování se hlídá
přes rozdíl `scrollTop` proti hodnotě při otevření, ne přes pouhý výskyt události; bez toho
ji zavřelo doznívající setrvačné rolování z toho samého tapnutí, kterým se otevřela.
Focus se vrací na tlačítko s `preventScroll`, aby seznam neposkakoval.

Volby se staví z `STAVY`, `POPIS` a `POPIS_STAV`, takže přidání stavu je jeden řádek.
Barvy jsou sdílené s tlačítkem v řádku (`.st[data-s=…], .sv[data-s=…]`).
Přepočet docházky se přesunul z uzávěry uvnitř `renderHodina()` do `prepocitejDochazku()`,
aby na něj dosáhla i nabídka. Výběr stejného stavu se neukládá.

## Hromadné měření a osobní rekordy (v0.8.0)

První kus F3. V záhlaví Docházky je tlačítko Měřit, které otevře celou skupinu naráz.
Dřív se výkon zapisoval jen přes kartu jednoho žáka, což u osmadvaceti dětí znamenalo
osmadvacetkrát otevřít a zavřít kartu.

Nahoře jsou čipy s tím, co se u téhle skupiny měřilo naposledy, pod nimi výběr disciplíny
(24 předvolených plus "Jiná…" s vlastním názvem) a jednotka, která se u známé disciplíny
doplní sama. Dokud není vybraná disciplína, jsou pole zamčená.

U každého žáka je jeho poslední výkon s datem a osobní rekord, pokud se od posledního liší.
Po zapsání hodnoty přibude značka: `rekord` při překonání osobního maxima, `první` u prvního
měření, jinak rozdíl proti minule (`+6`, `-3`) barevně podle toho, jestli je to zlepšení.
Směr se řídí jednotkou: u `s` a `min` je lepší menší číslo, jinak větší. Kdo v hodině chybí,
má u jména značku `nepřítomen`, ale zapsat se u něj dá taky.

Zapisuje se rovnou, nic se nepotvrzuje: 450 ms po doťukání nebo při opuštění pole.
Enter skočí na dalšího. Prázdné pole zápis toho dne smaže. Jeden žák má k jedné disciplíně
a datu jeden záznam, takže opakovaný zápis přepisuje, nezakládá druhý.

Záznam je obyčejný `pozn` typu `vykon`, takže se synchronizuje a je v záloze jako všechno
ostatní. Navíc nese `hodinaId`.

V kartě žáka má teď nejlepší výsledek v každé disciplíně značku `rekord` (`rekordniIds()`).

Poznámka k implementaci: řádky se staví jednou při otevření, změna disciplíny nebo jednotky
už jen přepočítá značky (`osvezMereni()`). Dvě překrytá překreslení by si navzájem zahodila
rozepsaná pole, proto má osvěžení známku a starší doběh se zahodí.

## Větší pole na plán (v0.8.1)

Plán hodiny měl dva řádky, což na vymýšlení nestačilo. Teď má pět a navíc roste s textem
(`rostouciPole()`), takže se uvnitř políčka nikdy nescrolluje. Pod výchozích pět řádků
nikdy neklesne, prázdné pole tedy vypadá pořád stejně.

Výšku hlídá `scrollHeight` plus rámeček. Kvůli `box-sizing: border-box` je potřeba k obsahu
přičíst `offsetHeight - clientHeight`, jinak text přeteče o dva pixely. Přepočet se pouští
při psaní, při otevření hodiny a po vložení činnosti ze zásobníku. Na skryté obrazovce se
nepočítá, tam by vyšla nula.

## Proklik na starší hodinu (v0.8.2)

Řádky v kartě Co naposledy měli jsou tlačítka. Klepnutí otevře tu hodinu celou (plán, náplň,
zápis, docházku). Šipka zpět vrací na hodinu, ze které se skákalo, a jde to i víc úrovní
za sebou (`S.zpet` je zásobník). Uzavření hodiny otevřené proklikem vrátí taky na předchozí
hodinu. Stejně se dá kliknout na historii v Týdnu, tam šipka zpět vede na Týden.

Rozepsaný text se ukládá s odkladem 600 ms. Před každou změnou hodiny nebo obrazovky se
teď uloží hned (`ulozRozepsane()`), jinak by se po odkladu zapsal do hodiny, která je
zrovna otevřená. Časovač proto žije v `S.saveTimer`, ne v lokální proměnné.

## Vrácení uzavřené hodiny do plánu (v0.8.3)

U uzavřené hodiny se tlačítko Uzavřít hodinu mění na Vrátit do plánu a v podtitulku je
„uzavřená". Klepnutí vrátí `stav` na `plan`, zůstane se na hodině a nic se nemaže, plán,
náplň i zápis zůstanou. Barva v Týdnu a štítek v Dnes se pak řídí obsahem jako u každé
neuzavřené hodiny: jen plán dává „plán", s náplní nebo zápisem „rozepsané". Hodina má už
příznak `sync`, takže se vrácení propíše i na druhé zařízení.

## Šipky na sousední hodiny téhož dne (v0.8.4)

V hlavičce otevřené hodiny jsou vpravo dvě šipky s číslem sousední hodiny (`‹ 2.` a `4. ›`).
Posouvají na předchozí a další hodinu stejného dne podle pořadí v rozvrhu, bez ohledu na
skupinu. Na první a poslední hodině dne je příslušná šipka zašedlá, a když má den jen
jednu hodinu, šipky se neukážou. Posun nemění, kam vede šipka zpět: z Týdne se pořád vrací
na Týden a po prokliku z Co naposledy měli na hodinu, ze které se skákalo. Před posunem
se uloží rozepsaný text (`ulozRozepsane()`), stejně jako u ostatních přechodů.

Aby se do hlavičky vešly, titulek hodiny má dvě části: název skupiny se zkracuje
výpustkou a „· 3. hodina“ zůstává vidět vždy (`h1.dve`). Nepoužité tlačítko `#hAction`
nahradil blok `#hNav`.

## Sliby na Dnes a na Týdnu (v0.8.5)

Týden už nemá kartu s posledními hodinami vybrané skupiny (ta zůstala jen v hodině jako
Co naposledy měli). Na jejím místě je karta Všechny sliby: všechny nesplněné sliby,
seřazené podle skupiny a pak podle stáří, se stejným tlačítkem ✓ jako jinde
(`renderSlibyTyden()`). Karta je vidět vždy, bez slibů ukáže „Žádný nesplněný slib.“

Dnes ukazuje jen sliby skupin, které mají v zobrazený den hodinu. Řídí se dnem, který je
zrovna nalistovaný šipkami, ne kalendářním dneškem. Den bez hodin kartu slibů skryje.

## Omluvy a zranění (v0.9.0)

Nový typ zápisu v kartě žáka: **Omluva** (`pozn` s `typ: "omluva"`). `datum` je první den,
`do` poslední den, prázdné `do` znamená do odvolání, důvod je v `text`. Databáze ani Worker
se neměnily. Důvod je zdravotní údaj, a protože jde o `text` v `pozn`, posílá se na server
zašifrovaný stejně jako ostatní volný text. Data od a do zůstávají čitelná.

**Docházka:** žák, kterému v den hodiny platí omluva a nemá vlastní záznam, má výchozí stav
N a pod jménem „omluva do 7. 10. · důvod“ (neutrálně, appka nezná rod žáka). Dopředu se nic nezapisuje, takže zkrácení
nebo smazání omluvy se v budoucích hodinách projeví hned. Ruční přepnutí stavu platí vždy.
Při **uzavření hodiny** se dopočítané N uloží jako skutečné záznamy do `zaznamy`, aby
uzavřená hodina držela, i kdyby se omluva později změnila.

**Ukončit / Zrušit:** u omluvy, která ještě neskončila. Ukončení nastaví `do` na včerejšek
(od dneška cvičí). Omluva, která ještě nezačala nebo začala dnes, se místo toho smaže.

**Přehledy:** na Týdnu karta Omluvení se všemi omluvami, které ještě neskončily (i budoucími),
do odvolání nahoře, pak podle konce. Na Dnes jen omluvy platné v nalistovaný den u skupin,
které ten den mají hodinu. Klepnutí na řádek otevře kartu žáka na typu Omluva. Skončené
omluvy z přehledů zmizí a zůstanou jen v kartě žáka.

Při té příležitosti opraveno: po změně soli se znovu odesílaly jen poznámky o chování,
teď všechny zápisy s textem, jak tvrdí komentář u `naOdeslani`.

## Celá historie hodin v kartě Co naposledy měli (v0.9.1)

Pod třemi posledními hodinami je tlačítko „Celá historie (N)“, když je zapsaných hodin víc.
Rozbalí kartu na všechny zapsané hodiny skupiny do dneška, rozdělené podle měsíců, nadpis
se změní na Historie hodin a štítek vpravo ukáže počet. Každý řádek jde rozkliknout jako
dosud (skok na hodinu, šipka zpět vrací). Rozbalení si appka drží v `S.histVse`, dokud ho
Karel nesbalí, takže zůstane i po prokliku na starší hodinu a zpět. Po sbalení se stránka
vrátí ke kartě.

## Úprava omluvy a necvičící v měření (v0.9.2)

**Upravit omluvu:** pod každou omluvou v kartě žáka je tlačítko Upravit (a u běžící
Ukončit nebo Zrušit). Upravit načte od, do a důvod do formuláře, nadpis „Úprava omluvy“,
tlačítka Uložit změny a Zrušit úpravu, upravovaný řádek je podbarvený. Uložení přepíše
stávající záznam (stejné `id`, `vytvoreno` zůstává), takže prodloužení nevytváří druhou
omluvu. Stav úpravy je v `S.poznUprava` a ruší se přepnutím typu, zavřením karty,
smazáním nebo ukončením té omluvy.

**Hromadné měření:** `chybiVHodine()` nahradila `stavVHodine()`, která vrací stav z
docházky otevřené hodiny včetně dopočítaného N u omluvených. Nepřítomní (X) i necvičící (N)
jsou zašedlí se štítkem „nepřítomen“ nebo „necvičí“, Enter je při zapisování přeskočí
a do počtu „Zapsáno x z y“ se nepočítají, dokud jim hodnotu někdo nezapíše ručně.

## Pololetní přehled (v0.10.0)

Nová záložka **Přehled** v dolní liště (lišta má teď pět sloupců). Nahoře výběr skupiny
a období: 1. pololetí (od `meta.od` do 31. 1.), 2. pololetí (od 1. 2. do `meta.do`)
a celý rok. Výchozí je pololetí podle dneška a skupina naposledy otevřené hodiny.

**Odučená hodina** je hodina do dneška, která má zápis nebo náplň, není ve stavu `plan`,
nebo má aspoň jeden záznam docházky. Hodina bez čehokoli se nepočítá (mohla odpadnout).
Žák bez záznamu v odučené hodině cvičil, pokud mu ten den neplatila omluva, pak má N,
stejně jako v docházce.

**Docházka:** tabulka Žák, Cvičil (x z odučených), X, N, Ú, ☆ vedl rozcvičku. Červená tečka
u žáka, který necvičil třetinu a víc hodin (až od šesti odučených), oranžově 3× a víc bez
úboru. Klepnutí na řádek otevře kartu žáka. **Kopírovat tabulku** dá do schránky TSV
s hlavičkou, vloží se rovnou do Numbers nebo Excelu.

**Omluvy v období:** omluvy, které se s obdobím překrývají, s počtem odučených hodin,
kterých se týkaly. **Výkony:** pro každou disciplínu změřenou v období první a poslední
hodnota každého žáka a změna, zeleně zlepšení (u `s` a `min` je lepší menší číslo).

Počítá se pokaždé znovu z IndexedDB (`spocitejPrehled()`), nic se neukládá, schéma DB
se neměnilo.

## Návrh zápisu do ŠOL (v0.11.0)

U pole Zápis do Školy OnLine je tlačítko **Navrhnout**. Appka pozná činnosti hodiny
(`cinnostiVHodine()`: vložené ze zásobníku plus klíčová slova v plánu a náplni, i těch
právě rozepsaných v polích) a nabídne dvě sady návrhů:

- **Ze šablon:** každá činnost ze zásobníku má v `ZAPIS_CINNOST` krátký úsek se slovesem
  ve 3. osobě jednotného čísla a bez názvu hry, okruh ŠVP dodá v `ZAPIS_OKRUH` závěr
  „rozvíjí …“. Vlastní činnosti bez úseku dostanou obecný úsek podle okruhu. Části se
  oddělují čárkou jako ve vzoru „Zapojí se do …, rozvíjí …“. Návrhy: hlavní činnost se
  závěrem, hlavní a úvodní hra se závěrem, až tři činnosti bez závěru.
- **Tvoje dřívější zápisy:** až tři Karlovy vlastní zápisy z dřívějších hodin se stejnou
  hlavní činností (z kterékoli skupiny), nejnovější napřed, bez duplicit.

Klepnutí návrh vloží do pole (přepíše, co tam bylo), uloží se jako při psaní a dá se
dál upravit. Nic se neposílá ven, všechno se skládá v zařízení.

## Asistent (v0.12.0, F4)

Tlačítko **Zeptat se** v hlavičce (mimo obrazovku Hodina) otevře konverzaci. Otázka jde
přes Worker (`POST /asistent`, klíč ANTHROPIC_API_KEY je jen na serveru) do Claude Haiku 4.5.
Pokyny a definice nástrojů jsou ve Workeru, aplikace posílá jen zprávy.

**Nástroje běží v zařízení** (`AS_NASTROJE`): skupiny, žáci, docházka (přes
`spocitejPrehled`), výkony, omluvy, hodiny, dlouho nebylo, sliby. Žáci jsou ve výsledcích
jen jako kódy Ž1, Ž2… (`kodZaka`), přidělené pro jednu konverzaci, a `odkoduj()` je v odpovědi
přepíše na jména. Neposílají se jména, poznámky o chování, důvody omluv ani volné poznámky.
Texty hodin (plán, náplň, zápis) ano, takže do nich nepatří jména žáků.

Smyčka nástrojů má strop osm kol. Při chybě se nedokončený kus konverzace zahodí a otázka
se vrátí do pole. Mezikroky u volání nástrojů se neukazují. Bez nastavené synchronizace
(adresa a token) asistent nefunguje a řekne to. Nasazení klíče je v `server/README.md`.

Otestováno proti skutečnému `worker.js` v Node s podvrženým Claude API: 26 požadavků
na API bez jediného příjmení a bez textu omluvy či poznámky o chování.

## Várka z Karlových poznámek (v0.13.0)

**Kurzor v plánu už neskáče na konec.** Pár vteřin po uložení proběhne synchronizace
a `renderAktualni()` překreslí otevřenou hodinu. Dřív se přitom znovu nastavila hodnota
všech polí a kurzor skočil na konec textu. Nově `nastavPole()` přeskočí pole, které má
fokus a patří k téže hodině (`dataset.hodina`). Ostatní pole se z databáze aktualizují dál
a při přechodu na jinou hodinu se přepíše i pole s fokusem.

**Co naposledy měli** ukazuje 5 hodin místo 3.

**Historie hodin ukazuje hlavní aktivitu**, ne celou náplň (`hlavniAktivita()`): poznané
činnosti ze zásobníku (hlavní napřed, nejvýš tři), jinak text za „Hlavní část:“, jinak první
věta, zkrácená na 70 znaků. Celý text je v `title` a o klepnutí dál v hodině.

**Text zálohy podle synchronizace.** Se zapnutou synchronizací karta píše, že jmenný seznam
zůstává jen v zařízeních, a připomíná se po 30 dnech (`ZALOHA_PO_DNECH_SYNC`), bez ní po 14.

**Statistiky v Přehledu:** nový sloupec ✎ s počtem poznámek o chování a volných poznámek
v období (oranžově od 3), klepnutí na hlavičku sloupce řadí tabulku (žák abecedně, Cvičil
od nejmenšího, ostatní od největšího). Kopírovaná tabulka má sloupec Poznámky.

**Pojistka asistenta** (`anonymizujOtazku()`): jména žáků v Karlově otázce se před odesláním
nahradí stejnými kódy Ž1, Ž2… jako ve výsledcích nástrojů. Celé jméno v obou pořadích vždy,
samotné příjmení s velkým písmenem podle kmene (Nováka, Novákovi, Hájka, Svobodou), včetně
následujícího křestního jména. Příjmení, které v appce není jedinečné, se nahradí „Ž?“.
Samotná křestní jména se nenahrazují. Otázka se zdravotním slovem (`ZDRAVI_SLOVA`) se
před odesláním potvrzuje. V bublině se otázka zobrazuje s dekódovanými jmény.

## v0.14.0: knihovna příprav a Rekordník

**Knihovna** (nová záložka): karty her a celých hodin ze složky `hry/`. Seznam je v
`hry/index.json`, **při každé nové kartě do něj přidat záznam** (`slug`, `nazev`, `typ` hra
nebo hodina, `popis`, `hraci`/`delka`, `prostor`, `rozviji`, `pomucky`, u hodiny `zapis`, `url`).
Service worker ho bere nejdřív ze sítě, offline je poslední kopie v `meta.knihovnaKopie`.
Hledání bez diakritiky, filtr Hry / Celé hodiny, u karty kdy byla naposledy v plánu.
„Do hodiny…“ nabídne nejbližší otevřené hodiny, v hodině vede k vložení odkaz „Z knihovny“
u plánu. Vložení přidá řádek „Hra: …“ do plánu a u karty hodiny předvyplní prázdný zápis do ŠOL.

**Rekordník.** Cvička se přihlásí Karlovým osobním kódem a heslem kolektivu (Nastavení,
karta Rekordník). Kód, heslo a stažená data Rekordníku jsou ve vlastní IndexedDB
`cvicka-rekordnik`, ne v `cvicka`, takže nejsou v záloze ani na serveru Cvičky.
Žáci se párují v zařízení podle třídy (VI. A = 6.A), příjmení a jména se seznamem Rekordníku.
Výkon z disciplín Rekordníku dostane id `v_` + `hid("cvicka|" + id zápisu)`, opakované
odeslání tedy nic nezdvojí, úprava hodnoty ho přepíše a smazání ve Cvičce ho smaže
i v Rekordníku (jen vlastní). Výkon se stejným žákem, disciplínou, dnem a hodnotou,
který už v Rekordníku je, se neposílá. Podezřelé hodnoty (mimo rozsah, o 15 % za rekordem)
čekají v Nastavení na „Je to správně“ (`pozn.rkOk`), 1000 m pod 5. ročníkem a 500 m nad 4.
se neposílají. Při prvním připojení se dosavadní výkony posílají až po kontrole
a potvrzení, pak automaticky 15 s po zápisu a po zavření měření.

**Disciplíny** jsou seřazené podle Rekordníku a nástěnky (prvních `RK_POCET`), staré názvy
se při startu jednou přejmenují (`Sprint 60 m` na `60 m`, `Běh 1000 m` na `1000 m`,
`meta.discVerze`). Měření ukazuje školní rekord ročníku a značku „školní rekord“.
Karta žáka ukazuje jeho nejlepší výkony z Rekordníku. Časy přes minutu jdou psát
jako `3:25,4`, `cisloZ()` je převede na sekundy.

**v0.14.1:** párování s Rekordníkem snese jinak rozdělené jméno. Když nesedí příjmení a jméno
přesně, porovnají se ve stejné třídě všechna slova jména bez ohledu na to, kde končí příjmení
(„Novák Jan“ + „Petr Tomáš“ proti „Novák“ + „Jan Petr Tomáš“), a nakonec
i shoda, kde jedna strana má navíc další jméno. Kroky 2 a 3 platí jen při jediném kandidátovi.

## v0.15.0: okénka náplně, uzavření jako potvrzení, AI jen na zápis

**Náplň hodiny** má čtyři okénka: Rozcvička, Úvodní hra, Hlavní část, Závěr. Pole
„Co se dělalo“ zmizelo, upravuje se rovnou náplň. Ukládá se dál do jednoho pole `plan`,
každá část na řádku se štítkem (`Rozcvička: …`, `Úvodní hra: …`, `Hlavní část: …`,
`Závěr: …`), takže zápis přes server i hledání fungují beze změny. `rozdelPlan()` rozdělí
i starší volný text: řádky `Úvod:` a `Závěr:` do svých okének, vše bez štítku do hlavní části
(ve štítkovém tvaru patří řádek bez štítku k předchozí části, kromě závěru).
Otevření hodiny starý text nepřepisuje, do štítkového tvaru se převede až při úpravě.
Zásobník vkládá úvodní hry do Úvodní hry, průpravu do Rozcvičky a zbytek do Hlavní části,
knihovna do Hlavní části. Stará hodina s vyplněným `napln` ho ukáže nad okénky
s tlačítkem „Přesunout do hlavní části“.

**Stav:** „plán“ znamená, že hodina ještě neproběhla nebo ji Karel nepotvrdil. Potvrzení je
tlačítko Uzavřít hodinu (`uzavrena`). Psaní stav nemění. `jeUzavrena()` bere jako potvrzenou
i proběhlou hodinu ve stavu `zapsana` (zápis přes Claude). Mřížka má jen bez plánu, plán
a uzavřená. Karta na Dnes se jmenuje Neuzavřené hodiny: proběhlé, nepotvrzené nebo bez zápisu.

**Týden:** karta Hodiny v týdnu zmizela, hodiny se otevírají z rozvrhu. Pod ním sliby,
omluvení a Dlouho nebylo.

**Co naposledy měli** ukazuje obsah okénka Hlavní část (u starých hodin hlavní část z `napln`)
a jen hodiny, které proběhly (uzavřené, nebo se zápisem či náplní). Neproběhlý plán se tam
už neukáže.

**Asistent** (tlačítko Zeptat se a konverzace) je pryč. AI zůstala jen na návrh zápisu do ŠOL:
Navrhnout pošle okénka náplně, ročník a nejvýš tři dřívější zápisy téhož ročníku na Worker
`POST /zapis`, který vrátí dva návrhy podle pravidel (Bloomovo sloveso, jednotné číslo, jedna
věta, bez názvů her, srozumitelně pro ročník). Jména žáků `bezJmen()` předem nahradí slovem
„spolužák“, při zdravotním slově se appka zeptá. Bez serveru nebo při chybě nabídne šablony
jako dřív. Návrh se pro stejnou náplň pamatuje, „Jiný návrh“ zavolá znovu.
Po nasazení appky je potřeba nasadit i Worker (`npx wrangler deploy` ve složce `server`).

**v0.15.1:** Rozcvička a Úvodní hra jsou spojené do jednoho okénka Úvodní část (napíše se tam
rozcvička nebo úvodní hra). V `plan` je štítek `Úvodní část:`, starší štítky `Rozcvička:`
a `Úvodní hra:` se načtou do téhož okénka. Zásobník tam vkládá úvodní hry i průpravu.
Worker posílá Claude `Úvodní část` místo `Úvodní hra`, je potřeba ho znovu nasadit
(starší appka s okénkem Rozcvička funguje i s novým Workerem).

## v0.16.0: stopky v měření

V Měření se u časové disciplíny (jednotka s nebo min) ukáže tlačítko **Měřit stopkami**.
Start, při každém doběhu velké tlačítko Cíl (reaguje už na dotyk, ne na puštění prstu),
Zastavit. Ke časům 1., 2., 3. se pak klepou jména v pořadí doběhu, klepnutí na řádek jméno
zruší, Smazat poslední čas odstraní omylem klepnutý cíl, po zastavení jde celý běh zahodit.
Zapsat uloží časy přes `ulozMereni()` jako ruční zápis, takže výkony jdou i do Rekordníku.
Čas je celkový od startu, ne rozdíl od prvního. Zapisuje se na setiny tak, jak ho ukazují
stopky, zbytek se usekne (`stSekundy`), u minut ve tvaru `3:25,43`. Do Rekordníku jdou
minutové disciplíny dál na desetiny (`rkHodnota`), sekundové na setiny. Když už má žák dnes čas,
zůstane lepší z obou. Nepřítomní a necvičící v nabídce jmen nejsou. Měří se přes `Date.now()`,
aby čas seděl i po krátkém přepnutí do pozadí, a během běhu drží Wake Lock rozsvícený displej.

## v0.17.0: úvodní hry ze společné tabulky

Knihovna má filtr Vše, Úvodní hry, Hlavní část, Celé hodiny. Úvodní hry se berou z `hry/uvodni.json`,
který se generuje ze společné tabulky na školním Disku (Nápady na TV/Úvodní hry/Úvodní hry - seznam.xlsx):

```
cd hry
python3 uvodni-z-excelu.py "<cesta k Úvodní hry - seznam.xlsx>" uvodni.json
```

Soubor se ručně neupravuje, změny patří do tabulky. Hry, které už jsou v zásobníku pod jiným názvem,
mapuje `STEJNE_JAKO` ve skriptu (pole `cinnost`). U hry se ukáže popis, co rozvíjí, varianty, pomůcky,
odkaz na kartu a karty k laminování na Disku. „Do hodiny…“ vloží úvodní hru do okénka Úvodní část
a připíše ji do činností hodiny. Při startu a otevření knihovny `knDoplnZasobnik()` přidá do zásobníku
úvodní hry, které tam ještě nejsou (typ uvod, `zdroj: "uvodni"`), takže je hlídá i Dlouho nebylo.
Nic se nemaže ani nepřepisuje. Kopie seznamu je v meta (`uvodniKopie`) pro offline.
Do `hry/index.json` přibyla chybějící karta Paintball.

**v0.17.1:** skript bere z tabulky jen odkazy `https://` a appka zobrazí jen `https://` nebo kartu
na webu Cvičky (`knOdkaz`). Když má úvodní hra kartu v `hry/<slug>.html` (Fotbalová věž, Věž míčového
mistra), otevírá se ta, bez přihlášení; PDF na Disku zůstává jako odkaz pod hrou.

## v0.18.0: vzhled podle Rekordníku, v modrém

Cvička vypadá jako Rekordník, jen v modrém: modrý pruh nahoře jako atletická dráha, karty s nadpisem
v Barlow Condensed, text v Barlow, čárkované oddělovače, aktivní záložka a vybrané čipy na modré.
Světlý a tmavý režim se řídí telefonem, barvy jsou tokeny v `:root` a v `@media (prefers-color-scheme: dark)`
(`--track` a `--accent` modrá, `--cyan` světlejší modrá pro plán, `--good` zelená pro uzavřené hodiny,
`--chalk` zlatá; zbytek stejně jako Rekordník). Písma Barlow a Barlow Condensed (SIL Open Font License) jsou vložená přímo
do `index.html` jako woff2, takže fungují i offline. Čísla a časy jsou v Barlow s ciframi stejné šířky
místo strojového písma. Každá skupina má svou barvu (`skBarva()` dává `data-sk` 0 až 7 podle abecedy,
barvy jsou v CSS pro oba režimy): proužek u hodin na Dnes a nahoře na buňkách rozvrhu v Týdnu.
Úpravy vzhledu jsou v bloku „vzhled podle Rekordniku“ na konci stylů. Ikona a barvy v manifestu
jsou modré, ikona na ploše iPhonu se ale změní až po novém přidání.

**v0.18.1:** oprava skákání stránky a ztracených změn při zápisu. Server při synchronizaci vrací
i právě odeslané vlastní změny. `prijmi()` je dřív bez rozmyslu zapsal a appka po každé synchronizaci
překreslila celou obrazovku, takže stránka poskočila a otevřená nabídka docházky se zavřela.
Horší bylo, že změna udělaná během odesílání (X a hned N u téhož žáka) se ozvěnou přepsala zpět
a z fronty zmizela, takže se ztratila i na serveru. Teď `prijmi()` přeskočí záznam, který tu je
ve stejné nebo novější verzi (`updatedAt`), z fronty se maže jen to, co se od odeslání nezměnilo,
`renderAktualni()` drží pozici stránky a pod otevřenou nabídkou docházky nepřekresluje, seznam
žáků se skládá bokem a vymění naráz. Nabídka stavu se při rolování a změně velikosti jen posune
(dřív se zavřela) a fokus dostává jen při ovládání klávesnicí, protože na iPhonu uměl posunout stránku.
Výjimka je store `sys` (sůl a kontrolní řetězec šifrování): na serveru u něj vyhrává první zápis,
takže se serverová verze převezme vždy, i když je starší (jinak by druhé zařízení zůstalo u vlastní soli
a poznámky by si zařízení navzájem neotevřela). Fronta se po odeslání maže, jen když její řádek
zůstal stejný: smazání nebo obnovení záznamu během odesílání v ní zůstane a odejde v dalším kole.

## v0.19.0: pohotovosti a dohledy, docházka s fajfkou

**Týden:** rozvrh ukazuje pohotovosti a dohledy (podle rozvrhu ve ŠOL). Pohotovost je buňka s červeným
(ve sborovně) nebo modrým čtverečkem v té hodině, když je ve stejnou hodinu hodina TV, aspoň čtvereček v rohu.
Dohledy mají úzké sloupce navíc: R (ranní 7:40 až 8:05) před 1. hodinou a VP (velká přestávka 10:40 až 11:10)
před 4. hodinou, se štítkem místa. O volných dnech se nic neukazuje. Seznam je v Nastavení → Pohotovosti
a dohledy, jeden na řádek („Po 6 pohotovost červená“, „Čt ráno dohled přízemí“, „Pá přestávka dohled TV“),
`parseSluzby()`, `SLUZBY_DEFAULT` je Karlův rozvrh 2026/27, ukládá se jen v meta (`sluzby`) zařízení.

**Docházka:** stav „ok“ je zelená fajfka ✓. Místo počtu zápisů u žáka (vypadal jako známka) je ikona listu,
prázdná bez zápisů a vyplněná se zápisy (`znackaPoznamek()`).

Souhrn nad docházkou ukazuje, kolik žáků je v hodině („přítomno 12 z 14“, všichni kromě X), ne kolik cvičí.

**Dvojí poklepání** už na iPhonu nepřibližuje (`touch-action: manipulation`), přiblížení dvěma prsty zůstává.

## v0.20.0: známky za hodinu

Klepnutí na jméno žáka v docházce otevře nabídku 1 až 5 (a smazat). Známka je pole `znamka` v záznamu
docházky (`zaznamy`, hodina × žák), takže se synchronizuje jako docházka a nenese jméno. Ukazuje se jako
štítek u jména (1 a 2 zeleně, 4 a 5 červeně). „Známka všem“ dá zvolenou známku všem kromě X, N a Ú; když už
někdo jinou známku má, appka se zeptá, jestli ji přepsat. Pole „Známky za“ (hodiny.`znamkaZa`) se ukáže,
když má hodina aspoň jednu známku, a platí pro všechny známky v hodině. Přehled má sloupec Ø (průměr za období,
v titulku seznam známek, nad 3,5 červeně, řadí od nejhoršího), kopírovaná tabulka má sloupce Známky a Průměr,
karta žáka ukazuje všechny jeho známky s datem a popisem.

**v0.20.1:** docházka nešla zapsat, když se seznam žáků překreslil (po synchronizaci se změnou z jiného
zařízení) zrovna ve chvíli, kdy byla otevřená nabídka stavu. Nabídka zůstala u starého, už neexistujícího
tlačítka, při nejbližším posunu se tiše zavřela a klepnutí na „nepřítomen“ padlo vedle. Teď se nabídka
(i nabídka známek) po překreslení přesune na nový řádek téhož žáka (`preKotvi()`), všechny změny řádku jdou
přes aktuální záznam v databázi a aktuální řádek podle žáka (`upravZaznam()`, `radekZaka()`), takže starý
objekt z dřívějšího vykreslení nic nepřepíše (dřív třeba hvězdička po změně stavu vrátila stav zpět).
Během překreslování drží obrazovka výšku (`min-height`) místo vracení pozice natvrdo, takže rolování
během překreslení stránku nevrátí zpět. Nabídka se vždy vejde do obrazovky.

## v0.21.0: navíc na konkrétní den (suplované dohledy a suply)

Nový synchronizovaný store `navic` (IndexedDB verze 6). Jsou v něm jednorázové položky na konkrétní
den, které nejsou v pravidelném rozvrhu: suplovaný dohled (třeba ve školní jídelně po 6. hodině),
supl v okénku, porada. Zapisuje je Claude ze ŠOL vždy na další školní den, když se zapisují hodiny.

Záznam: `{ id, datum, kdy, hodina, cas, typ, text, misto }`, kde `kdy` je `rano`, `prestavka`,
`hodina` (v dané hodině) nebo `po` (po skončení dané hodiny). `typ` je `dohled`, `supl` nebo `jine`.

**Dnes:** nahoře v kartě dne červené řádky s časem a popisem.
**Týden:** supl nebo dohled v hodině bez TV je červená buňka, u hodiny TV červená tečka v rohu
(s popisem v titulku), ranní a přestávkový dohled se ukáže červeně ve sloupci R nebo VP.
Pravidelné pohotovosti a dohledy dál zůstávají v Nastavení.

**v0.21.1:** když přibude nové synchronizované úložiště, zařízení si jednou stáhne všechno ze serveru
znovu od začátku (`syncStory` v meta). Starší verze appky totiž záznamy z neznámého úložiště přeskočí,
ale kurzor posune, takže by je po aktualizaci už nedostala. Stejné ani starší záznamy se nepřepisují.

**v0.21.2:** v Týdnu je v záhlaví každé hodiny čas od do (třeba 8:15–9:00). Bere se z rozvrhu,
když v něm čas chybí, dopočítá se začátek z `HODINY_CAS` plus 45 minut.

**v0.21.3:** oprava „X nejde zapsat“. Když se seznam docházky překreslil (po synchronizaci) zrovna
ve chvíli zápisu, řádek ukazoval ✓, ale v paměti už měl X, a další klepnutí na X nic neudělalo.
Teď se řádek po každém zápisu vykreslí podle toho, co se opravdu ukládá, vlastní neuložený zápis má
při překreslení přednost (`MISTNI_ZAZN`), starší překreslení seznam nevymění (`renderHodinaGen`)
a zápisy docházky jdou jeden po druhém. Nový `updatedAt` je vždy vyšší než ten předchozí (`novyCas`),
takže změnu nezahodí ani záznam s časem z budoucnosti. Nastavení má kartu Diagnostika: posledních
300 kroků (nabídka, volba, uložení, překreslení, synchronizace, chyby) bez jmen, jen v zařízení
(meta `diag`), s tlačítkem na zkopírování.

**v0.21.4:** v Měření je nová disciplína „Vytrvalostní člunkový běh“ (beep test, přeběhy po 20 m,
jednotka počet přeběhů) a „Člunkový běh 4x10 m“ se jmenuje „Běh 4×10 m“. Dřív zapsané výkony
se při startu jednou přejmenují (`discVerze` 2, `DISC_PREJMENOVAT_2`).

**v0.21.5:** databáze, která se sama vzpamatuje. Na iPhonu po návratu appky z pozadí IndexedDB
občas přestane odpovídat (spojení zavřené, nebo transakce nikdy neskončí) a zápisy pak tiše
nefungují, dokud se appka nezavře. Teď každá operace jde přes `sDb`: čeká na dokončení celé
transakce včetně přerušení (`konec`), má časový limit (`sLimitem`, 6 s, hromadné zápisy 30 s)
a při chybě spojení se databáze zavře, otevře znovu (`zdraveDb`) a operace se zopakuje.
Po návratu z pozadí se spojení nejdřív ověří drobným čtením (`zkontrolujDb`, 1,5 s).
Když zápis docházky nejde ani napodruhé, řádek se vrátí na uložený stav a ukáže se hláška,
nic se netváří uložené, když není. Diagnostika zapisuje `db-chyba`, `db-otevrena-znovu`,
`popredi` a `pozadi`.

**v0.22.0:** volba stavu (✓ X N Ú) a známky se otevírá přímo v seznamu pod řádkem žáka, ne
v plovoucí nabídce. Diagnostika z iPhonu ukázala, že klepnutí na volbu v plovoucí nabídce
(`position: fixed` s pozadím přes celou obrazovku) občas padlo na pozadí („vedle“), takže se nic
nezapsalo, a jednou se zapsala sousední volba. Pomohlo až zavření appky. Panel v seznamu
(`PANEL`, `otevriPanel`, `zavriPanel`) je obyčejná součást stránky bez pozadí. Druhé klepnutí
na stejné tlačítko panel zavře, klepnutí u jiného žáka ho přesune. Synchronizace pod otevřeným
panelem počká. Známka všem má panel nad seznamem. Po zavření klávesnice se okno vrací na nulu
(`okno-posunute` v diagnostice), nabídka zapisuje do diagnostiky i polohu okna.

**v0.22.1:** `konec` už při chybě jednoho zápisu nevolá `preventDefault`, takže se při chybě vrátí
celá transakce a hromadný zápis se nikdy neuloží jen napůl (upozornění z kontroly 0.22.0).

**v0.23.0:** import výkonů z CSV (Nastavení → Import výkonů), třeba výsledky testování zdatnosti.
Formát UTF-8, středník, hlavička `trida;zak;disciplina;hodnota;jednotka`, desetinná tečka i čárka.
Soubor se čte jen v prohlížeči, jména slouží jen k párování a nikam neodcházejí. Párování: třída
přes `rkTrida` (3.A i III. A), žák podle jména bez diakritiky, velikosti písmen a pořadí slov
(`jmenoKlic`), případně s druhým jménem navíc. Kdo se nespáruje nebo je ve třídě dvakrát, ukáže se
a neuloží. Náhled ukáže počty po disciplínách a třídách, nespárované, vadné řádky a u každé
disciplíny pole Datum měření (výchozí dnešek). Výkon se přiřadí k hodině skupiny v ten den,
jinak je bez hodiny. Uloží se jako z Měření (`pozn`, typ `vykon`), celý import v jedné transakci
(`dbPutMany`). Žák + disciplína + datum je jeden výkon: shodná hodnota se přeskočí, jiná přepíše,
takže opakovaný import nic nezdvojí. Pak synchronizace a Rekordník (`rkOdesli`), souhrn ukáže
uloženo, přepsáno, přeskočeno, nespárováno a případný školní rekord (nejlepší v kategorii).

**v0.23.1:** lišta „Je k dispozici nová verze“ se na Macu (Safari, appka v Docku) vracela pořád dokola,
i po Načíst. Lišta se teď ukáže jen tehdy, když `sw.js` na webu nese jinou verzi, než jaká právě běží
(`CACHE` v `sw.js` se porovná s `APP.ver`, proto musí obě čísla vždy sedět). Když se liší jen čekající
service worker se stejnou verzí, appka ho tiše přepne a lištu neukáže. Načíst nejdřív pošle čekajícímu
workeru `skipWaiting` (nová zpráva v `sw.js`), počká na `controllerchange` (nejdýl 3 s) a teprve pak
přenačte. HTML si service worker bere ze sítě s `cache: "no-cache"`, aby po přenačtení nepřišla stará
stránka z HTTP cache (Pages posílá `max-age=600`). Diagnostika zapisuje `sw-nova` a `sw-nacist`.

## Co přijde dál

F3 je hotová.
Pak F6 uzávěrka školního roku.
