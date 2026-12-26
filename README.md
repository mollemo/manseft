# Manse – kauden sivusto

Yksi sivu koko kaudelle: ottelut, ottelutalkoot, muut talkoot, kyydit, tapahtumat, tiedotteet ja yhteystiedot.
Kaikki sisältö tulee yhdestä Google Sheetistä, joten koodiin ei tarvitse koskea kauden aikana.

## Käyttöönotto (n. 10 min)
1. Luo uusi Google Sheet → **Laajennukset → Apps Script** → liitä `Code.gs` → tallenna.
2. Valitse yläpalkista funktio **setup** → **Suorita** → hyväksy oikeudet. Välilehdet luodaan automaattisesti.
3. **Ota käyttöön → Uusi käyttöönotto → Verkkosovellus**: Suorita käyttäjänä *Minä*, käyttöoikeus *Kuka tahansa*.
4. Kopioi `/exec`-osoite `index.html`:n riville `const API_URL = "";`
5. Vie `index.html` ja `logo.png` uuteen GitHub-repoon ja laita GitHub Pages päälle (Settings → Pages → main).

## Etusivun osiot
Etusivu on jaettu osioihin (oletuksena **Aluesarja**, **Alueleiri** ja **Valtakunnallinen leiri**). Jokaisen osion alla näkyvät sen ottelut, avoimet talkoovuorot, tapahtumat ja kyydit.
Rivin osio valitaan **Osio**-sarakkeesta Ottelut-, Talkoot- ja Tapahtumat-välilehdillä. Jos Osio on tyhjä, osio päätellään Sarja-/Tapahtuma-/Otsikko-tekstistä, ja muuten rivi näkyy kohdassa *Muut talkoot* (seuran yhteiset talkoot, esim. Sappee ja lipunmyynti edustusjoukkueen peleissä).
Ottelun talkooroolit riippuvat osiosta ja siitä, olemmeko koti- vai vierasjoukkue. Rooleja voi muuttaa Asetuksissa.

| Ottelu | Talkooroolit | Kyydit |
|---|---|---|
| Aluesarja, koti | Kirjuri, Tulostaulu / kentän vanhin, Takarajatuomari, 3. tuomari, 2. tuomari, Kioski 1, Kioski 2, Kentän piirtäjä | – |
| Aluesarja, vieras | – | Ottelun kyydit |
| Leirit, koti | Kirjuri, Takarajatuomari, 2. tuomari | Tapahtumat-riville |
| Leirit, vieras | 3. tuomari, Tulostaulu | Tapahtumat-riville |

Osio valitaan Ottelut-välilehden **Osio**-sarakkeesta. Kotipeli on ottelu, jonka Joukkueet alkaa *Manse*, tai jonka **Koti/Vieras** on *Koti*. Jos osio puuttuu, ottelulle ei tule rooleja eikä kyytejä. Leirien muut talkoot kirjataan Talkoot-välilehdelle ja leirin kyydit Tapahtumat-riville (*Kyydit = Kyllä*).

**Talkoovuorot** jakaa talkoovastaava: nimet kirjoitetaan suoraan Sheetiin (Ottelut-välilehden roolisarakkeet ja Talkoot-välilehden Nimi 1–6 -sarakkeet) pelaajien niminä Pelaajat-listalta, ja sivu näyttää ne. Sivustolla voi ilmoittautua vain kyyteihin. *Lukko = LUKITTU* sulkee myös kyytien muokkauksen.

## Jaa WhatsAppiin
Tulevien ottelujen ja talkoovuorojen WhatsApp-kuvake (**Jaa WhatsAppiin**) avaa WhatsAppin valmiilla viestillä: aika, paikka, tekijät, puuttuvat tekijät ja linkki sivulle. Vastaanottaja valitaan WhatsAppissa, ja viestiä voi muokata ennen lähetystä. Viestien tekstit ovat `index.html`:n funktioissa `shareGameText` ja `shareTalkooText`.

## Leirisivut
Alueleirillä ja Valtakunnallisella leirillä on oma leirisivu (kuten erillisillä leirisivustoilla): päiväkohtainen ohjelma, ruokalista, paikat, talkoot, kyydit ja leirin info.
Leirit eivät ole yläpalkissa. Ne löytyvät **☰-valikosta** ja etusivun painikkeista leirin loppuun asti. *Leiri etusivulla* -asetuksen verran päiviä ennen alkua (oletus 14) ja leirin aikana painike on korostettu ja ylimpänä. Leirisivulle voi myös jakaa suoran linkin, esim. `…/manseft/#leiri=Alueleiri`.

- **Leirit**-välilehti: Osio, Nimi, Alkaa, Päättyy, Paikkakunta, Lisätiedot (näkyy leirin Info-kohdassa), Linkki. Setup täyttää valmiiksi kauden 2027 leirit: **Alueleiri Loimaa 11.–13.6.2027** ja **Naperoleiri Laitila 2.–6.8.2027**.
- **Talkoot**-välilehdelle setup kirjoittaa valmiiksi Sappeen pysäköinninohjauksen 3.1., 13.2. ja 3.4.2027 (klo 9.30–14, enintään klo 15, 4 henkilöä / päivä).
- **Päivän ohjelma** kootaan automaattisesti: osion ottelut, Tapahtumat-rivit (esim. Tyyppi *Ohjelma* tai *Majoitus*), ruokailut ja talkoovuorot kellonajan mukaan.
- **Ruokalista**-välilehti: Osio, Pvm, Ateria (Aamupala/Lounas/Välipala/Päivällinen/Iltapala), Klo (esim. `07:00–09:00`), Ruoka, Paikka.
- **Leirin ohjeet** (esim. pakkauslista): Ohjeet-välilehdelle, Osio = leirin nimi. Ne näkyvät vain leirisivulla.
- Ruokalan, majoituksen ym. osoitteet Kentät-välilehdelle, niin niistä tulee karttalinkit.

## Perheen tilattava kalenteri
Etusivun Minun tehtävät -kohdan **Tilaa kalenteriin** -napista perhe saa omat talkoovuoronsa, ottelujen talkooroolinsa ja kyytinsä puhelimen kalenteriin erillisenä kalenterina, joka päivittyy itsestään. Kalenterin tekee Apps Script osoitteesta `…/exec?kalenteri=Sukunimi`. Apple-kalenteri päivittää tilatun kalenterin tiheästi, Google Kalenteri muutaman tunnin välein.

## Toimii myös heikossa verkossa
Sivu tallentaa viimeksi haetut kauden tiedot puhelimeen (muutamia kymmeniä kilotavuja) ja `sw.js` sivun omat tiedostot (sivu, logo, kenttäkuva). Sivu aukeaa heti ja toimii ilman verkkoa; ylhäällä kerrotaan, milloin tiedot on haettu. Tuoreet tiedot haetaan aina, kun yhteys on olemassa. Kyytien tallentaminen vaatii verkon.

## Välimuisti ja kyytien suojaus
Apps Script pitää valmiin vastauksen muistissa enintään 10 minuuttia, jotta sivu ei lue koko Sheetiä joka avauksella. Kun Sheetiä muokkaa käsin tai kyydin tallentaa sivulla, seuraava haku lukee tiedot uudelleen. Kokonaisen rivin poisto voi näkyä sivulla enintään 10 minuutin viiveellä.

Kyydin voi poistaa tai muokata vain, kun kuljettajan nimi on valittuna laitteella, ja Apps Script tarkistaa saman. Tämä estää vahingot ja sivun ohi tehdyt suorat poistot ilman kuljettajan nimeä, mutta ei ole kirjautuminen: nimen voi valita kuka tahansa.

**Code.gs:n päivitys:** liitä uusi koodi Apps Scriptiin, tallenna ja valitse *Ota käyttöön → Hallinnoi käyttöönottoja → kynä → Versio: Uusi versio → Ota käyttöön*. Älä valitse *Uusi käyttöönotto*: osoite vaihtuisi, ja sivu ja tilatut kalenterit jäisivät vanhaan versioon.

## Asennus puhelimen kotinäytölle
Sivu on asennettava verkkosovellus (`manifest.webmanifest`, kuvakkeet `icon-*.png` ja `apple-touch-icon.png`). ☰-valikon kohdassa **Asenna puhelimeen** on Androidille suora Asenna-nappi (kun selain tarjoaa asennusta) ja ohjeet sekä Androidille että iPhonelle. Asennettuna sivu aukeaa omasta Manse-kuvakkeestaan ilman selaimen palkkeja. Sovelluskauppaa tai tunnuksia ei tarvita.

## Sheetin välilehdet
| Välilehti | Mitä sinne kirjoitetaan |
|---|---|
| **Ottelut** | Pvm, Klo, Joukkueet (esim. `Manse – Kiri`), Kenttä (pudotusvalikko), Sarja, Pesistulokset (ottelun linkki pesistulokset.fi:stä, näkyy ottelun tiedoissa). Roolisarakkeisiin (Kirjuri…) talkoovastaava kirjoittaa nimet. Koti/Vieras päätellään joukkueista, mutta sen voi myös valita itse. |
| **Talkoot** | Muut talkoot: Pvm, Klo, Loppu, Tapahtuma, Tehtävä, Paikka, **Tarve** (montako tekijää) ja **Nimi 1–6** (talkoovastaava valitsee pudotusvalikosta, yksi nimi per sarake; lisää tarvittaessa Nimi 7 jne. ja aja setup uudelleen). |
| **Tapahtumat** | Harjoitukset, palaverit, turnaukset, leirit, juhlat. *Kyydit = Kyllä* tuo tapahtuman Kyydit-välilehdelle. Linkki-sarakkeeseen voi laittaa esim. leirisivun osoitteen. |
| **Kyydit** | Täyttyy sivustolta. Valmentaja voi muokata tai poistaa rivejä. |
| **Tiedotteet** | Näkyvät etusivulla *Näytä asti* -päivään saakka (tyhjä = aina). |
| **Ohjeet** | Sivun Ohjeet-välilehdelle: Otsikko, Teksti (rivinvaihdot säilyvät), Linkki. Järjestys = rivien järjestys. Jos otsikko on sama kuin talkoorooli (esim. *Kirjuri* tai *Kioski*, joka kattaa Kioski 1 ja Kioski 2), roolin viereen tulee ⓘ-linkki ohjeeseen. |
| **Pelaajat** | Joukkueen pelaajat **pelkällä sukunimellä**, yksi rivi per perhe (esim. *Virtanen*). Etunimiä ei tallenneta mihinkään. Vuorot ja kyydit kirjataan sukunimellä, eli nimi edustaa pelaajan perhettä. Sivun valinnat (Valitse pelaaja, kyydin kuljettaja ja kyytiläinen) käyttävät tätä listaa, ja Sheetissä sama lista on pudotusvalikkona Ottelut-välilehden roolisarakkeissa, Talkoot-välilehden Nimi-sarakkeissa ja Kyydit-välilehden Kuljettaja-sarakkeessa. Kirjoita nimet samassa muodossa kuin haluat niiden näkyvän sivulla. Kun lista on täytetty, kyytejä voi tarjota ja niihin liittyä vain listan nimillä. |
| **Kentät** | Nimi, Osoite, Pinta, Karttalinkki. Kirjoita osoite kokonaan (katu, postinumero, kaupunki). Siitä tulee karttalinkki kaikkialle, missä paikkaa käytetään, ja linkki avautuu puhelimen karttasovellukseen (iPhonella Apple Kartat, Androidilla Google Maps). Karttalinkki-sarakkeeseen voi liittää Google Mapsista jaetun linkin, jos osoite ei osu tarkasti oikeaan kohtaan (esim. iso urheilualue). Ottelujen Kenttä ja muiden välilehtien Paikka valitaan tämän listan nimistä. |
| **Asetukset** | Joukkueen nimi, kausi, **Osiot**, ottelutalkoiden osio, talkooroolit erikseen aluesarjan koti- ja vieraspeleille sekä leirien koti- ja vieraspeleille sekä **Lukko** (AUKI / LUKITTU, koskee kyytejä). |

### Vuorolaskuri ja virhetarkistus
Nämä näkyvät vain Sheetissä, eivät sivulla. **Kausisivusto → Päivitä vuorolaskuri ja tarkistukset** ottaa ne käyttöön; muita tietoja se ei muuta. Aja se uudelleen, jos lisäät talkoorooleja tai Nimi-sarakkeita tai siirrät sarakkeita.

- **Vuorolaskuri:** Pelaajat-välilehden *Vuorot*-sarake laskee perheen vuorot Ottelut- ja Talkoot-välilehdiltä koko kaudelta. Älä kirjoita sarakkeeseen itse.
- **Punainen:** nimeä ei ole Pelaajat-välilehdellä, tai päivämäärä puuttuu tai sitä ei voi lukea.
- **Oranssi:** perheellä on samana päivänä useampi vuoro. Se voi olla tarkoituksella, joten kyse on vain huomautuksesta. Päivien pitää olla samassa muodossa, jotta ne tunnistetaan samoiksi.
- **Keltainen:** paikkaa ei ole Kentät-välilehdellä.

ID-sarakkeen täyttää skripti itse, joten jätä se tyhjäksi. Päivämäärän voi kirjoittaa muodossa `16.5.` tai päivämääränä.
Jos muutat talkoorooleja Asetuksissa, aja **Kausisivusto → Luo / korjaa välilehdet**, niin uudet roolisarakkeet syntyvät.
