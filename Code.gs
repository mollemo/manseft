/**
 * @OnlyCurrentDoc
 * Rajaa oikeudet vain tähän yhteen Sheet-tiedostoon (ei muita tiedostoja, ei jakamista).
 */

/**
 * Manse – kauden sivuston rajapinta (Google Apps Script)
 * ------------------------------------------------------
 * Yksi Google Sheet hoitaa koko kauden: ottelut ja ottelutalkoot, muut talkoot,
 * leirien ohjelma ja ruokalistat, kyydit, tiedotteet, ohjeet, kentät, pelaajat ja asetukset.
 *
 * KÄYTTÖÖNOTTO
 * 1. Luo uusi Google Sheet ja avaa Laajennukset → Apps Script.
 * 2. Liitä tämä koko tiedosto Code.gs:n tilalle ja tallenna.
 * 3. Aja funktio  setup  kerran (yläpalkista valitse "setup" → Suorita) ja hyväksy oikeudet.
 *    → Kaikki välilehdet otsikkoriveineen ja pudotusvalikkoineen luodaan automaattisesti.
 *    (Myöhemmin saman voi ajaa Sheetin valikosta "Kausisivusto → Luo / korjaa välilehdet".)
 * 4. Ota käyttöön → Uusi käyttöönotto → Tyyppi: Verkkosovellus
 *      Suorita käyttäjänä: Minä   ·   Käyttöoikeus: Kuka tahansa
 * 5. Kopioi /exec-loppuinen osoite sivuston index.html:n kohtaan API_URL.
 *
 * Kun muutat tätä koodia myöhemmin: Ota käyttöön → Hallinnoi käyttöönottoja →
 * kynä → Versio: Uusi versio → Ota käyttöön. (Osoite pysyy samana.)
 */

var SHEETS = {
  "Ottelut":      ["ID", "Osio", "Pvm", "Klo", "Joukkueet", "Kenttä", "Sarja", "Koti/Vieras", "Pesistulokset", "Lisätiedot"],
  "Talkoot":      ["ID", "Osio", "Pvm", "Klo", "Loppu", "Tapahtuma", "Tehtävä", "Paikka", "Tarve", "Nimi 1", "Nimi 2", "Nimi 3", "Nimi 4", "Nimi 5", "Nimi 6", "Lisätiedot"],
  "Tapahtumat":   ["ID", "Osio", "Pvm", "Klo", "Loppu", "Otsikko", "Tyyppi", "Paikka", "Lisätiedot", "Linkki", "Kyydit"],
  "Kyydit":       ["ID", "KohdeID", "Kuljettaja", "Paikat", "Kyytiläiset", "Lähtö", "Lisätiedot"],
  "Tiedotteet":   ["Pvm", "Otsikko", "Teksti", "Näytä asti"],
  "Leirit":       ["Osio", "Nimi", "Alkaa", "Päättyy", "Paikkakunta", "Lisätiedot", "Linkki"],
  "Ruokalista":   ["Osio", "Pvm", "Ateria", "Klo", "Ruoka", "Paikka"],
  "Ohjeet":       ["Osio", "Otsikko", "Teksti", "Linkki"],
  "Kentät":       ["Nimi", "Osoite", "Pinta", "Karttalinkki"],
  "Pelaajat":     ["Pelaaja", "Lisätiedot"],
  "Asetukset":    ["Asetus", "Arvo", "Selite"]
};

var DEFAULT_SETTINGS = [
  ["Joukkue", "Manse F-tytöt", "Näkyy sivun otsikossa"],
  ["Osiot", "Aluesarja, Alueleiri, Valtakunnallinen leiri", "Etusivun osiot tässä järjestyksessä. Rivin osio valitaan Osio-sarakkeesta (Ottelut, Talkoot, Tapahtumat). Tyhjä Osio = Muut talkoot (esim. Sappee, lipunmyynti)"],
  ["Ottelutalkoot osiossa", "Aluesarja", "Kotipelin talkoot ja vieraspelien kyydit tulevat vain tämän osion otteluihin. Tyhjä = kaikkiin otteluihin"],
  ["Kausi", "2027", "Vuosi. Käytetään, jos päivämäärä on kirjoitettu ilman vuotta (esim. 16.5.)"],
  ["Kotijoukkueen tunniste", "Manse", "Jos Joukkueet alkaa tällä sanalla, peli on kotipeli (ellei Koti/Vieras-sarakkeessa toisin lue)"],
  ["Kotipelin talkoot", "Kirjuri, Tulostaulu / kentän vanhin, Takarajatuomari, 3. tuomari, 2. tuomari, Kioski 1, Kioski 2, Kentän piirtäjä", "Aluesarjan kotipelit. Pilkulla erotettu lista. Jokaiselle tulee oma sarake Ottelut-välilehdelle. Kaksi samaa tehtävää = kaksi riviä (esim. Kioski 1, Kioski 2)"],
  ["Vieraspelin talkoot", "", "Aluesarjan vieraspelit. Pilkulla erotettu lista. Tyhjä = vieraspeleissä ei talkoita, vain kyydit"],
  ["Leirin kotipelin talkoot", "Kirjuri, Takarajatuomari, 2. tuomari", "Leirien ottelut, joissa olemme kotijoukkue. Pilkulla erotettu lista. Tyhjä = ei talkoita"],
  ["Leirin vieraspelin talkoot", "3. tuomari, Tulostaulu", "Leirien ottelut, joissa olemme vierasjoukkue. Pilkulla erotettu lista. Tyhjä = ei talkoita"],
  ["Leiri etusivulla", "14", "Montako päivää ennen leirin alkua leirin painike korostetaan ja nostetaan etusivun ylimmäksi"],
  ["Lukko", "AUKI", "AUKI = kyytejä voi tarjota ja niihin voi liittyä sivustolla. LUKITTU = kyytejäkään ei voi muuttaa sivustolla"]
];

// Aiemmat oletusroolit: setup päivittää ne uusiin, jos arvoa ei ole itse muutettu
var OLD_HOME_ROLES = "Kirjuri, Tulostaulu / ottelun vanhin, 2. tuomari, 3. tuomari, Takarajatuomari, Kioski 1, Kioski 2, Kentän piirtäjä";
var OLD_CAMP_ROLES = "Kirjuri, Tulostaulu";
var RENAMED_ROLE = { from: "Tulostaulu / ottelun vanhin", to: "Tulostaulu / kentän vanhin" };

// Kauden leirit: kirjoitetaan Leirit-välilehdelle setupissa, jos välilehti on vielä tyhjä.
var DEFAULT_CAMPS = [
  { "Osio": "Alueleiri", "Nimi": "Alueleiri Loimaa", "Alkaa": new Date(2027, 5, 11), "Päättyy": new Date(2027, 5, 13), "Paikkakunta": "Loimaa" },
  { "Osio": "Valtakunnallinen leiri", "Nimi": "Naperoleiri Laitila", "Alkaa": new Date(2027, 7, 2), "Päättyy": new Date(2027, 7, 6), "Paikkakunta": "Laitila" }
];

// Kauden valmiiksi sovitut talkoot: kirjoitetaan Talkoot-välilehdelle setupissa, jos välilehti on vielä tyhjä.
var SAPPEE = { "Klo": "09:30", "Loppu": "14:00", "Tapahtuma": "Sappee", "Tehtävä": "Pysäköinnin ohjaus", "Paikka": "Sappee",
               "Tarve": 4, "Lisätiedot": "Vuoro päättyy viimeistään klo 15." };
var DEFAULT_TALKOOT = [
  merge_({ "Pvm": new Date(2027, 0, 3) }, SAPPEE),
  merge_({ "Pvm": new Date(2027, 1, 13) }, SAPPEE),
  merge_({ "Pvm": new Date(2027, 3, 3) }, SAPPEE)
];
function merge_(a, b) { Object.keys(b).forEach(function (k) { a[k] = b[k]; }); return a; }

// Lisää rivit välilehdelle otsikoiden mukaan, jos välilehdellä ei ole vielä yhtään riviä.
function seedRows_(sh, rows, dateCols) {
  if (sh.getLastRow() >= 2 || !rows.length) return;
  var hm = headerMap_(sh), width = sh.getLastColumn();
  rows.forEach(function (c) {
    var row = []; for (var i = 0; i < width; i++) row.push("");
    Object.keys(c).forEach(function (k) { if (k in hm) row[hm[k]] = c[k]; });
    sh.appendRow(row);
  });
  (dateCols || []).forEach(function (k) { if (k in hm) sh.getRange(2, hm[k] + 1, rows.length, 1).setNumberFormat("d.M.yyyy"); });
}

// ─── Valikko ja välilehtien luonti ────────────────────────────────────────
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Kausisivusto")
    .addItem("Luo / korjaa välilehdet", "setup")
    .addItem("Päivitä vuorolaskuri ja tarkistukset", "paivitaTarkistukset")
    .addToUi();
}

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    ensureHeaders_(sh, SHEETS[name]);
  });

  // Asetukset: päivitä vanhat roolit ja lisää puuttuvat oletusrivit
  var set = ss.getSheetByName("Asetukset");
  updateOldRoles_(ss, set);
  var existing = set.getLastRow() > 1
    ? set.getRange(2, 1, set.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); })
    : [];
  DEFAULT_SETTINGS.forEach(function (row) {
    if (existing.indexOf(row[0]) === -1) set.appendRow(row);
  });
  set.setColumnWidth(1, 190); set.setColumnWidth(2, 280); set.setColumnWidth(3, 520);

  // Roolisarakkeet Ottelut-välilehdelle asetusten mukaan
  var settings = readSettings_();
  var ott = ss.getSheetByName("Ottelut");
  ensureHeaders_(ott, SHEETS["Ottelut"].concat(allRoles_(settings)));

  // Pudotusvalikot
  var kentat = ss.getSheetByName("Kentät");
  var hm = headerMap_(ott);
  // Pelaajat-välilehden lista pudotusvalikoksi roolisarakkeisiin ja kyytien kuljettajaan:
  // vuoro tai kyyti kirjataan aina pelaajan nimellä (perhe), jolloin nimet pysyvät samassa muodossa
  var nimet = ss.getSheetByName("Pelaajat").getRange("A2:A");
  var nameRule = SpreadsheetApp.newDataValidation().requireValueInRange(nimet, true).setAllowInvalid(true).build();
  allRoles_(settings).forEach(function (role) {
    if (role in hm) ott.getRange(2, hm[role] + 1, Math.max(ott.getMaxRows() - 1, 1), 1).setDataValidation(nameRule);
  });
  var kyy = ss.getSheetByName("Kyydit"), kh = headerMap_(kyy);
  kyy.getRange(2, kh["Kuljettaja"] + 1, Math.max(kyy.getMaxRows() - 1, 1), 1).setDataValidation(nameRule);
  // Talkoot-välilehden Nimi 1, Nimi 2 … -sarakkeet (lisää tarvittaessa Nimi 7 jne. ja aja setup uudelleen)
  var tal = ss.getSheetByName("Talkoot"), tlh = headerMap_(tal);
  Object.keys(tlh).forEach(function (h) {
    if (/^Nimi \d+$/.test(h)) tal.getRange(2, tlh[h] + 1, Math.max(tal.getMaxRows() - 1, 1), 1).setDataValidation(nameRule);
  });
  var maxRows = Math.max(ott.getMaxRows() - 1, 1);
  ott.getRange(2, hm["Kenttä"] + 1, maxRows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInRange(kentat.getRange("A2:A"), true).setAllowInvalid(true).build());
  ott.getRange(2, hm["Koti/Vieras"] + 1, maxRows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["Koti", "Vieras"], true).setAllowInvalid(true).build());
  var tap = ss.getSheetByName("Tapahtumat");
  var th = headerMap_(tap);
  tap.getRange(2, th["Tyyppi"] + 1, Math.max(tap.getMaxRows() - 1, 1), 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["Ohjelma", "Matka", "Majoitus", "Muu"], true).setAllowInvalid(true).build());
  tap.getRange(2, th["Kyydit"] + 1, Math.max(tap.getMaxRows() - 1, 1), 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["Kyllä"], true).setAllowInvalid(true).build());
  // Paikka-sarakkeisiin sama Kentät-lista, jotta nimi täsmää ja karttalinkki löytyy (muutakin saa kirjoittaa)
  var placeRule = SpreadsheetApp.newDataValidation().requireValueInRange(kentat.getRange("A2:A"), true).setAllowInvalid(true).build();
  ["Talkoot", "Tapahtumat", "Ruokalista"].forEach(function (name) {
    var sh = ss.getSheetByName(name), h = headerMap_(sh);
    if ("Paikka" in h) sh.getRange(2, h["Paikka"] + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(placeRule);
  });
  var osiot = splitList_(settings["Osiot"]);
  seedRows_(ss.getSheetByName("Leirit"), DEFAULT_CAMPS, ["Alkaa", "Päättyy"]);
  seedRows_(ss.getSheetByName("Talkoot"), DEFAULT_TALKOOT, ["Pvm"]);
  var rl = ss.getSheetByName("Ruokalista");
  rl.getRange(2, headerMap_(rl)["Ateria"] + 1, Math.max(rl.getMaxRows() - 1, 1), 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["Aamupala", "Lounas", "Välipala", "Päivällinen", "Iltapala"], true).setAllowInvalid(true).build());
  if (osiot.length) ["Ottelut", "Talkoot", "Tapahtumat", "Leirit", "Ruokalista", "Ohjeet"].forEach(function (name) {
    var sh = ss.getSheetByName(name), h = headerMap_(sh);
    sh.getRange(2, h["Osio"] + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(osiot, true).setAllowInvalid(true).build());
  });
  var lockRow = findSettingRow_(set, "Lukko");
  if (lockRow) set.getRange(lockRow, 2).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["AUKI", "LUKITTU"], true).build());

  paivitaTarkistukset();
  clearCache_();
  SpreadsheetApp.getActiveSpreadsheet().toast("Välilehdet valmiina.", "Kausisivusto", 5);
}

// Vanhojen talkooroolien päivitys. Itse muutettuihin arvoihin ei kosketa, ja sarakkeen nimet säilyvät.
function updateOldRoles_(ss, set) {
  var def = {}; DEFAULT_SETTINGS.forEach(function (d) { def[d[0]] = d; });
  var same = function (v, old) { return splitList_(v).join() === splitList_(old).join(); };

  var row = findSettingRow_(set, "Kotipelin talkoot");
  var isOld = row && same(set.getRange(row, 2).getValue(), OLD_HOME_ROLES);
  if (isOld) set.getRange(row, 1, 1, 3).setValues([def["Kotipelin talkoot"]]);

  // Leirien yhteinen lista on jaettu koti- ja vieraspeleihin
  row = findSettingRow_(set, "Leiripelin talkoot");
  if (row && same(set.getRange(row, 2).getValue(), OLD_CAMP_ROLES) && !findSettingRow_(set, "Leirin kotipelin talkoot")) {
    set.getRange(row, 1, 1, 3).setValues([def["Leirin kotipelin talkoot"]]);
  } else if (row) {
    set.getRange(row, 3).setValue("Ei enää käytössä: katso Leirin kotipelin talkoot ja Leirin vieraspelin talkoot");
  }

  // Sama rooli uudella nimellä: vaihda Ottelut-sarakkeen ja Ohjeet-rivin otsikko
  if (!isOld) return;
  var ott = ss.getSheetByName("Ottelut"), oh = headerMap_(ott);
  if (RENAMED_ROLE.from in oh && !(RENAMED_ROLE.to in oh)) ott.getRange(1, oh[RENAMED_ROLE.from] + 1).setValue(RENAMED_ROLE.to);
  var ohj = ss.getSheetByName("Ohjeet"), col = headerMap_(ohj)["Otsikko"] + 1;
  for (var i = 2; i <= ohj.getLastRow(); i++) {
    var cell = ohj.getRange(i, col);
    if (str_(cell.getValue()) === RENAMED_ROLE.from) cell.setValue(RENAMED_ROLE.to);
  }
}

// ─── Vuorolaskuri ja virhetarkistus (vain Sheetissä, ei sivulla) ─────────
// Muuttaa vain Pelaajat-välilehden Vuorot-saraketta, solujen ehdollista väritystä ja otsikoiden huomautuksia.
// Aja uudelleen, jos talkoorooleja tai Nimi-sarakkeita lisätään tai sarakkeita siirretään.
var CHECK_MARK = "kausisivusto";   // tunniste, jolla omat väritykset erotetaan itse tehdyistä
var CHECK_COLORS = { error: "#F4B6B0", twice: "#FFD59A", place: "#FFF2A8" };

function paivitaTarkistukset() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var roles = allRoles_(readSettings_());
  var ott = sheet_("Ottelut"), tal = sheet_("Talkoot"), kyy = sheet_("Kyydit"), pel = sheet_("Pelaajat");
  var oh = headerMap_(ott), th = headerMap_(tal), kh = headerMap_(kyy), ph = headerMap_(pel);
  // Sarakkeet, joihin talkoovuoron tekijä kirjoitetaan
  var ob = colBlocks_(roles.filter(function (r) { return r in oh; }).map(function (r) { return oh[r] + 1; }));
  var tb = colBlocks_(Object.keys(th).filter(function (h) { return /^Nimi \d+$/.test(h); }).map(function (h) { return th[h] + 1; }));
  var shifts = [{ sheet: "Ottelut", date: oh["Pvm"] + 1, blocks: ob }, { sheet: "Talkoot", date: th["Pvm"] + 1, blocks: tb }];

  // Laskuri: yksi kaava otsikkosolussa täyttää koko sarakkeen, myös uusille pelaajille
  var cell = counterCell_(pel);
  cell.setFormula(counterFormula_(colLetter_(ph["Pelaaja"] + 1), shifts));
  cell.setFontWeight("bold").setBackground("#F3D6D6");
  checkNote_(cell, "Perheen kaikki talkoovuorot kaudella (Ottelut + Talkoot). Lasketaan automaattisesti: älä kirjoita tähän sarakkeeseen.");

  var players = colLetter_(ph["Pelaaja"] + 1);
  var nameNote = "Punainen: nimeä ei ole Pelaajat-välilehdellä. Oranssi: perheellä on samana päivänä useampi vuoro.";
  var dateNote = "Punainen: päivämäärä puuttuu tai sitä ei voi lukea, joten rivi ei näy sivulla.";

  shifts.forEach(function (x) {
    var sh = sheet_(x.sheet), rules = [dateRule_(sh, x.date)];
    checkNote_(sh.getRange(1, x.date), dateNote);
    x.blocks.forEach(function (b) {
      rules.push(rule_(sh, b.from, b.to, unknownFormula_(colLetter_(b.from), "Pelaajat", players), CHECK_COLORS.error));
      rules.push(rule_(sh, b.from, b.to, twiceFormula_(colLetter_(b.from), colLetter_(x.date), shifts), CHECK_COLORS.twice));
      for (var c = b.from; c <= b.to; c++) checkNote_(sh.getRange(1, c), nameNote);
    });
    applyRules_(sh, rules.concat(placeRules_(sh)));
  });
  ["Tapahtumat", "Ruokalista"].forEach(function (name) {
    var sh = sheet_(name), col = headerMap_(sh)["Pvm"] + 1;
    checkNote_(sh.getRange(1, col), dateNote);
    applyRules_(sh, [dateRule_(sh, col)].concat(placeRules_(sh)));
  });
  var drv = kh["Kuljettaja"] + 1;
  checkNote_(kyy.getRange(1, drv), "Punainen: nimeä ei ole Pelaajat-välilehdellä.");
  applyRules_(kyy, [rule_(kyy, drv, drv, unknownFormula_(colLetter_(drv), "Pelaajat", players), CHECK_COLORS.error)]);
  ss.toast("Vuorolaskuri ja tarkistukset päivitetty.", "Kausisivusto", 5);
}

// Kenttä tai paikka, jota ei ole Kentät-välilehdellä (sallittu, mutta osoite ja karttalinkki eivät silloin täsmää)
function placeRules_(sh) {
  var hm = headerMap_(sh), h = "Kenttä" in hm ? "Kenttä" : "Paikka";
  if (!(h in hm)) return [];
  var col = hm[h] + 1;
  checkNote_(sh.getRange(1, col), "Keltainen: paikkaa ei ole Kentät-välilehdellä, joten karttalinkki hakee pelkällä nimellä.");
  return [rule_(sh, col, col, unknownFormula_(colLetter_(col), "Kentät", colLetter_(headerMap_(sheet_("Kentät"))["Nimi"] + 1)), CHECK_COLORS.place)];
}
function dateRule_(sh, col) { return rule_(sh, col, col, dateFormula_(colLetter_(col), colLetter_(sh.getLastColumn())), CHECK_COLORS.error); }

// Kaavoissa erotin on puolipiste, joka toimii myös suomenkielisessä Sheetissä. Toiseen välilehteen
// voi ehdollisessa muotoilussa viitata vain INDIRECT-funktiolla.
function counterFormula_(nameCol, shifts) {
  var names = nameCol + ":" + nameCol, counts = [];
  shifts.forEach(function (x) { x.blocks.forEach(function (b) {
    counts.push("COUNTIF('" + x.sheet + "'!" + colLetter_(b.from) + ":" + colLetter_(b.to) + ";" + names + ")");
  }); });
  return "=ARRAYFORMULA(IF(ROW(" + names + ')=1;"Vuorot";IF(' + names + '="";"";' + (counts.join("+") || "0") + ")))";
}
function unknownFormula_(col, listSheet, listCol) {
  return "=IF(" + col + '2="";FALSE;COUNTIF(INDIRECT("\'' + listSheet + "'!" + listCol + ":" + listCol + '");' + col + "2)=0)";
}
function twiceFormula_(col, dateCol, shifts) {
  var sums = [];
  shifts.forEach(function (x) { x.blocks.forEach(function (b) {
    var d = colLetter_(x.date), ref = "'" + x.sheet + "'!";
    sums.push('SUMPRODUCT((INDIRECT("' + ref + d + ":" + d + '")=$' + dateCol + '2)*(INDIRECT("' + ref + colLetter_(b.from) + ":" + colLetter_(b.to) + '")=' + col + "2))");
  }); });
  return "=IF(OR(" + col + '2="";$' + dateCol + '2="");FALSE;' + sums.join("+") + ">1)";
}
// Samat muodot kuin fmtDate_: oikea päivämäärä, 16.5., 16.5.2027 tai 2027-05-16
function dateFormula_(col, lastCol) {
  return "=IF($" + col + '2="";COUNTA($B2:$' + lastCol + "2)>0;IF(ISNUMBER($" + col + "2);FALSE;NOT(REGEXMATCH(TO_TEXT($" + col + '2);"\\d{1,2}\\.\\d{1,2}|^\\d{4}-\\d{1,2}-\\d{1,2}"))))';
}

function rule_(sh, from, to, formula, color) {
  return SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied("=AND(N(\"" + CHECK_MARK + "\")=0;" + formula.slice(1) + ")")
    .setBackground(color).setRanges([sh.getRange(2, from, Math.max(sh.getMaxRows() - 1, 1), to - from + 1)]).build();
}
// Korvaa vain omat aiemmat väritykset; käsin tehdyt ehdolliset muotoilut säilyvät
function applyRules_(sh, rules) {
  var others = sh.getConditionalFormatRules().filter(function (r) {
    var c = r.getBooleanCondition();
    return !c || String(c.getCriteriaValues()[0] || "").indexOf(CHECK_MARK) === -1;
  });
  sh.setConditionalFormatRules(rules.concat(others));
}
// Huomautus otsikkoon, ellei siinä ole jo käsin kirjoitettua
function checkNote_(cell, text) {
  var old = cell.getNote();
  if (!old || old.indexOf("Tarkistus: ") === 0) cell.setNote("Tarkistus: " + text);
}
// Pelaajat-välilehden Vuorot-sarake: aiempi laskuri tai ensimmäinen vapaa sarake
function counterCell_(sh) {
  var last = sh.getLastColumn(), f = sh.getRange(1, 1, 1, last).getFormulas()[0];
  for (var i = 0; i < f.length; i++) if (f[i].indexOf('"Vuorot"') !== -1) return sh.getRange(1, i + 1);
  if (last >= sh.getMaxColumns()) sh.insertColumnAfter(last);
  return sh.getRange(1, last + 1);
}
// Sarakenumerot vierekkäisiksi alueiksi: [11,12,14] → 11–12 ja 14
function colBlocks_(cols) {
  var out = [];
  cols.slice().sort(function (a, b) { return a - b; }).forEach(function (c) {
    var l = out[out.length - 1];
    if (l && l.to === c - 1) l.to = c; else out.push({ from: c, to: c });
  });
  return out;
}
function colLetter_(n) {
  var s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
}

function ensureHeaders_(sh, headers) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var current = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  var hasAny = current.some(function (h) { return h; });
  var col = hasAny ? current.length : 0;
  headers.forEach(function (h) {
    if (current.indexOf(h) === -1) { col++; sh.getRange(1, col).setValue(h); }
  });
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight("bold").setBackground("#F3D6D6");
  sh.setFrozenRows(1);
}

// ─── Lukeminen ───────────────────────────────────────────────────────────
function headerMap_(sh) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  return headerIndex_(sh.getRange(1, 1, 1, lastCol).getValues()[0]);
}
function headerIndex_(hdr) {
  var map = {};
  hdr.forEach(function (h, i) { h = String(h).trim(); if (h && !(h in map)) map[h] = i; });
  return map;
}

function sheet_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error("Välilehti puuttuu: " + name + " (aja setup)");
  return sh;
}

// Palauttaa rivit olioina { otsikko: arvo, _row: rivinumero }. Tyhjät rivit ohitetaan.
function readTable_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return [];
  // Otsikot ja rivit yhdellä haulla: jokainen kutsu Sheetiin hidastaa sivun tietojen hakua
  var all = sh.getDataRange().getValues();
  if (all.length < 2) return [];
  var hm = headerIndex_(all[0]);
  var values = all.slice(1);
  // Linkkisarakkeissa osoite voi olla linkkitekstin takana (esim. "Naperoleiri") tai HYPERLINK-kaavassa
  var linkHs = Object.keys(hm).filter(function (h) { return LINK_HEADERS.indexOf(h) !== -1; });
  var rich = {}, formulas = {};
  linkHs.forEach(function (h) {
    var col = sh.getRange(2, hm[h] + 1, values.length, 1);
    rich[h] = col.getRichTextValues(); formulas[h] = col.getFormulas();
  });
  var out = [];
  values.forEach(function (r, i) {
    if (!r.some(function (v) { return v !== "" && v !== null; })) return;
    var o = { _row: i + 2 };
    Object.keys(hm).forEach(function (h) { o[h] = r[hm[h]]; });
    linkHs.forEach(function (h) { o[h] = cellUrl_(r[hm[h]], rich[h][i][0], formulas[h][i][0]); });
    out.push(o);
  });
  return out;
}

var LINK_HEADERS = ["Linkki", "Pesistulokset", "Karttalinkki"];
// Palauttaa solun verkko-osoitteen: kirjoitettu osoite, linkkitekstin takana oleva osoite tai HYPERLINK-kaavan osoite.
function cellUrl_(value, richText, formula) {
  var v = str_(value);
  if (/^https?:\/\//i.test(v)) return v;
  if (richText) {
    var u = richText.getLinkUrl();
    if (!u) richText.getRuns().some(function (run) { u = run.getLinkUrl(); return !!u; });
    if (u) return u;
  }
  var m = String(formula || "").match(/HYPERLINK\(\s*"([^"]+)"/i);
  if (m) return m[1];
  if (/^www\./i.test(v)) return "https://" + v;
  return "";
}

// Täyttää puuttuvat ID:t riveille, joilla on sisältöä.
// ID täyttyy heti, kun Ottelut-, Talkoot- tai Tapahtumat-välilehdelle kirjoitetaan uusi rivi
var ID_PREFIX = { "Ottelut": "o", "Talkoot": "t", "Tapahtumat": "e" };
function onEdit(e) {
  try {
    var name = e && e.range ? e.range.getSheet().getName() : "";
    if (ID_PREFIX[name] && e.range.getRow() > 1) ensureIds_(name, ID_PREFIX[name]);
  } catch (err) {}
  clearCache_();   // muutos näkyy sivulla heti seuraavalla haulla
}

function ensureIds_(name, prefix) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return;
  var all = sh.getDataRange().getValues();
  var hm = headerIndex_(all[0]);
  if (all.length < 2 || !("ID" in hm)) return;
  var vals = all.slice(1), n = vals.length;
  var idCol = hm["ID"];
  var changed = false, seen = {};
  var ids = vals.map(function (r) {
    var id = String(r[idCol] || "").trim();
    var hasContent = r.some(function (v, i) { return i !== idCol && v !== "" && v !== null; });
    // Puuttuva ID luodaan. Kopioidun rivin samanlainen ID vaihdetaan uuteen, jotta jokainen rivi on oma merkintänsä.
    if ((!id || seen[id]) && hasContent) { id = prefix + Utilities.getUuid().slice(0, 8); changed = true; }
    if (id) seen[id] = true;
    return [id];
  });
  if (changed) sh.getRange(2, idCol + 1, n, 1).setValues(ids);
}

function readSettings_() {
  var rows = readTable_("Asetukset");
  var s = {};
  rows.forEach(function (r) { s[String(r["Asetus"]).trim()] = String(r["Arvo"] == null ? "" : r["Arvo"]).trim(); });
  DEFAULT_SETTINGS.forEach(function (d) { if (!(d[0] in s)) s[d[0]] = d[1]; });
  return s;
}

function findSettingRow_(sh, key) {
  if (sh.getLastRow() < 2) return 0;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) if (String(vals[i][0]).trim() === key) return i + 2;
  return 0;
}

// Talkoovuoron tekijät Nimi 1, Nimi 2 … -sarakkeista (ja vanhasta Nimet-sarakkeesta, jos sellainen on)
function talkooNames_(r) {
  var cols = Object.keys(r).filter(function (h) { return /^Nimi \d+$/.test(h); })
    .sort(function (a, b) { return parseInt(a.slice(5), 10) - parseInt(b.slice(5), 10); });
  var a = cols.map(function (h) { return str_(r[h]); }).concat(splitList_(r["Nimet"]));
  return a.filter(function (x, i) { return x && a.indexOf(x) === i; });
}

function splitList_(s) {
  return String(s || "").split(",").map(function (x) { return x.trim(); }).filter(function (x) { return x; });
}
// Osio: Osio-sarakkeen arvo, tai jos se on tyhjä, osio jonka nimi löytyy vararivistä (esim. Sarja-sarakkeesta).
function sectionOf_(explicit, fallback, sections) {
  var e = str_(explicit).toLowerCase(), f = str_(fallback).toLowerCase();
  for (var i = 0; i < sections.length; i++) if (e && sections[i].toLowerCase() === e) return sections[i];
  if (e) return "";
  for (var j = 0; j < sections.length; j++) if (f && f.indexOf(sections[j].toLowerCase()) !== -1) return sections[j];
  return "";
}


function allRoles_(settings) {
  var a = [];
  ["Kotipelin talkoot", "Vieraspelin talkoot", "Leirin kotipelin talkoot", "Leirin vieraspelin talkoot"].forEach(function (k) {
    a = a.concat(splitList_(settings[k]));
  });
  return a.filter(function (x, i) { return a.indexOf(x) === i; });
}

// ─── Päivämäärät ja kellonajat ───────────────────────────────────────────
var TZ = "";
function tz_() { return TZ || (TZ = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || "Europe/Helsinki"); }

function fmtDate_(v, year) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, tz_(), "yyyy-MM-dd");
  var s = String(v || "").trim();
  if (!s) return "";
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + "-" + pad_(m[2]) + "-" + pad_(m[3]);
  m = s.match(/(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?/);
  if (m) {
    var y = m[3] ? (m[3].length === 2 ? "20" + m[3] : m[3]) : (year || new Date().getFullYear());
    return y + "-" + pad_(m[2]) + "-" + pad_(m[1]);
  }
  return s;
}
function fmtTime_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, tz_(), "HH:mm");
  var s = String(v || "").trim();
  var m = s.match(/^(\d{1,2})[:.](\d{2})/);
  return m ? pad_(m[1]) + ":" + m[2] : s;
}
function pad_(n) { n = String(n); return n.length < 2 ? "0" + n : n; }
function todayIso_() { return Utilities.formatDate(new Date(), tz_(), "yyyy-MM-dd"); }
function str_(v) { return v == null ? "" : String(v).trim(); }

// ─── Välimuisti ──────────────────────────────────────────────────────────
// Valmis vastaus pidetään muistissa, jotta jokainen sivun avaus ei lue koko Sheetiä. Sheetin muokkaus ja kyytien
// tallennus vaihtavat version, jolloin seuraava haku lukee tiedot uudelleen. Muutokset, joista Sheet ei kerro
// skriptille (esim. rivin poisto), näkyvät viimeistään CACHE_SECONDS kuluttua.
var CACHE_SECONDS = 600;
function clearCache_() {
  try { CacheService.getScriptCache().put("version", Utilities.getUuid(), 21600); } catch (err) {}
}
function payloadText_() {
  var cache = null, key = "";
  try {
    cache = CacheService.getScriptCache();
    // Versio luetaan ennen Sheetiä: jos tiedot muuttuvat kesken luvun, vanha vastaus ei jää voimaan
    key = "payload-" + (cache.get("version") || "0");
    var hit = cache.get(key);
    if (hit) return hit;
  } catch (err) { cache = null; }

  var lock = LockService.getScriptLock();
  if (lock.tryLock(5000)) {   // jos tallennus on kesken, puuttuvat ID:t täydentyvät seuraavalla haulla
    try {
      Object.keys(ID_PREFIX).forEach(function (name) { ensureIds_(name, ID_PREFIX[name]); });
      SpreadsheetApp.flush();
    } finally { lock.releaseLock(); }
  }
  var text = JSON.stringify(buildPayload_());
  // Yli 100 kt:n vastaus ei mahdu välimuistiin: silloin tiedot vain luetaan joka kerta
  if (cache) try { cache.put(key, text, CACHE_SECONDS); } catch (err) {}
  return text;
}

// ─── GET: kaikki sivuston data yhdellä haulla ────────────────────────────
function doGet(e) {
  // ?kalenteri=Sukunimi → perheen tilattava kalenteri (talkoovuorot, ottelujen talkooroolit, kyydit)
  if (e && e.parameter && e.parameter.kalenteri) return familyCalendar_(e.parameter.kalenteri);
  try {
    return ContentService.createTextOutput(payloadText_()).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function buildPayload_() {
  var s = readSettings_();
  var year = s["Kausi"];
  var homeRoles = splitList_(s["Kotipelin talkoot"]);
  var awayRoles = splitList_(s["Vieraspelin talkoot"]);
  var tag = (s["Kotijoukkueen tunniste"] || "").toLowerCase();
  var sections = splitList_(s["Osiot"]);
  var roleSec = str_(s["Ottelutalkoot osiossa"]).toLowerCase();
  var campHomeRoles = splitList_(s["Leirin kotipelin talkoot"]);
  var campAwayRoles = splitList_(s["Leirin vieraspelin talkoot"]);
  // Leiriosiot: Leirit-välilehdellä mainitut tai nimessä "leiri"
  var campSecs = readTable_("Leirit").map(function (r) { return sectionOf_(r["Osio"], "", sections).toLowerCase(); });
  var isCampSec = function (sec) { sec = String(sec || "").toLowerCase(); return !!sec && (campSecs.indexOf(sec) !== -1 || /leiri/.test(sec)); };

  var games = readTable_("Ottelut").map(function (r) {
    var teams = str_(r["Joukkueet"]);
    var kv = str_(r["Koti/Vieras"]).toLowerCase();
    var home = kv ? kv.charAt(0) === "k" : (tag && teams.toLowerCase().indexOf(tag) === 0);
    var section = sectionOf_(r["Osio"], r["Sarja"], sections);
    var applies = !roleSec || section.toLowerCase() === roleSec;
    var camp = isCampSec(section);
    // Aluesarja: kotipelin roolit (vieraspeleissä kyydit). Leirit: koti- ja vieraspeleillä omat roolit.
    var list = camp ? (home ? campHomeRoles : campAwayRoles) : applies ? (home ? homeRoles : awayRoles) : [];
    var roles = {};
    list.forEach(function (role) { roles[role] = str_(r[role]); });
    return {
      id: str_(r["ID"]), section: section, rides: !home && applies, date: fmtDate_(r["Pvm"], year), time: fmtTime_(r["Klo"]),
      teams: teams, field: str_(r["Kenttä"]), series: str_(r["Sarja"]), home: !!home,
      link: str_(r["Pesistulokset"]), info: str_(r["Lisätiedot"]),
      roles: roles
    };
  }).filter(function (g) { return g.id && g.date; });

  var talkoot = readTable_("Talkoot").map(function (r) {
    return {
      id: str_(r["ID"]), section: sectionOf_(r["Osio"], r["Tapahtuma"], sections),
      date: fmtDate_(r["Pvm"], year), time: fmtTime_(r["Klo"]), end: fmtTime_(r["Loppu"]),
      event: str_(r["Tapahtuma"]), task: str_(r["Tehtävä"]), place: str_(r["Paikka"]),
      need: Math.max(parseInt(r["Tarve"], 10) || 1, 1), names: talkooNames_(r), info: str_(r["Lisätiedot"])
    };
  }).filter(function (t) { return t.id && t.date; });

  var events = readTable_("Tapahtumat").map(function (r) {
    return {
      id: str_(r["ID"]), section: sectionOf_(r["Osio"], str_(r["Otsikko"]) + " " + str_(r["Tyyppi"]), sections),
      date: fmtDate_(r["Pvm"], year), time: fmtTime_(r["Klo"]), end: fmtTime_(r["Loppu"]),
      title: str_(r["Otsikko"]), type: str_(r["Tyyppi"]), place: str_(r["Paikka"]),
      info: str_(r["Lisätiedot"]), link: str_(r["Linkki"]), rides: /^k/i.test(str_(r["Kyydit"]))
    };
  }).filter(function (e) { return e.id && e.date; });

  var rides = readTable_("Kyydit").map(function (r) {
    return {
      id: str_(r["ID"]), target: str_(r["KohdeID"]), driver: str_(r["Kuljettaja"]),
      seats: Math.max(parseInt(r["Paikat"], 10) || 0, 0), passengers: splitList_(r["Kyytiläiset"]),
      depart: r["Lähtö"] instanceof Date ? "klo " + fmtTime_(r["Lähtö"]) : str_(r["Lähtö"]), info: str_(r["Lisätiedot"])
    };
  }).filter(function (k) { return k.id && k.target; });

  var news = readTable_("Tiedotteet").map(function (r) {
    return { date: fmtDate_(r["Pvm"], year), title: str_(r["Otsikko"]), text: str_(r["Teksti"]), until: fmtDate_(r["Näytä asti"], year) };
  }).filter(function (n) { return n.title || n.text; });

  // Ohjeet-välilehti: rivien järjestys = näyttöjärjestys. Otsikko, joka vastaa talkooroolia
  // (esim. "Kirjuri" tai "Kioski"), näkyy ⓘ-linkkinä roolin vieressä.
  var ohjeet = readTable_("Ohjeet").map(function (r) {
    return { section: sectionOf_(r["Osio"], "", sections), title: str_(r["Otsikko"]), text: str_(r["Teksti"]), link: str_(r["Linkki"]) };
  }).filter(function (o) { return o.title || o.text; });

  // Leirit: osion päivät ja tiedot. Ruokalista: ateriat päivittäin.
  var camps = readTable_("Leirit").map(function (r) {
    return { section: sectionOf_(r["Osio"], "", sections), name: str_(r["Nimi"]), start: fmtDate_(r["Alkaa"], year), end: fmtDate_(r["Päättyy"], year),
             town: str_(r["Paikkakunta"]), info: str_(r["Lisätiedot"]), link: str_(r["Linkki"]) };
  }).filter(function (c) { return c.section; });
  var menu = readTable_("Ruokalista").map(function (r) {
    return { section: sectionOf_(r["Osio"], "", sections), date: fmtDate_(r["Pvm"], year), meal: str_(r["Ateria"]),
             time: r["Klo"] instanceof Date ? fmtTime_(r["Klo"]) : str_(r["Klo"]), food: str_(r["Ruoka"]), place: str_(r["Paikka"]) };
  }).filter(function (m) { return m.date && (m.meal || m.food); });
  var names = readTable_("Pelaajat").map(function (r) { return str_(r["Pelaaja"]); }).filter(function (n) { return n; });
  var fields = readTable_("Kentät").map(function (r) {
    return { name: str_(r["Nimi"]), address: str_(r["Osoite"]), surface: str_(r["Pinta"]), link: str_(r["Karttalinkki"]) };
  }).filter(function (f) { return f.name; });

  return {
    ok: true,
    settings: { team: s["Joukkue"], season: s["Kausi"], homeTag: s["Kotijoukkueen tunniste"], homeRoles: homeRoles, awayRoles: awayRoles, campHomeRoles: campHomeRoles, campAwayRoles: campAwayRoles,
                sections: sections, roleSection: s["Ottelutalkoot osiossa"],
                campDays: parseInt(s["Leiri etusivulla"], 10) || 14 },
    locked: /^lukit/i.test(s["Lukko"] || ""),
    today: todayIso_(),
    games: games, talkoot: talkoot, events: events, rides: rides, news: news, ohjeet: ohjeet, fields: fields, camps: camps, menu: menu, names: names
  };
}

// ─── POST: ilmoittautumiset ──────────────────────────────────────────────
// Body (text/plain JSON): { action: "...", ... }
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var body = JSON.parse(e.postData.contents || "{}");
    var s = readSettings_();
    if (/^lukit/i.test(s["Lukko"] || "")) return json_({ ok: false, error: "Talkoolista on lukittu." });
    var res = handle_(body, s);
    SpreadsheetApp.flush();
    clearCache_();
    return json_(res);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

// Sivulta tuleva teksti Sheetiin: alusta poistetaan merkit, joista Sheets tekisi kaavan, ja emoji ei katkea keskeltä
function cleanText_(v, max) {
  return str_(v).replace(/\s+/g, " ").replace(/^[=+\-@\s]+/, "").slice(0, max).replace(/[\uD800-\uDBFF]$/, "");
}
// Tekstimuotoilu estää Sheetsiä muuttamasta esim. lähtöaikaa "8.30" päivämääräksi
function setText_(range, text) { range.setNumberFormat("@").setValue(text); }

// Laite, joka lisäsi kyytiläisen, saa myös poistaa hänet. Tunniste säilytetään skriptin omissa tiedoissa, ei Sheetissä.
function addedKey_(rideId, name) { return "lisaaja|" + rideId + "|" + str_(name).toLowerCase(); }

function handle_(b, s) {
  var name = cleanText_(b.name, 60);
  var by = str_(b.by).toLowerCase();        // laitteella valittu pelaaja
  var device = str_(b.device).slice(0, 60); // laitteen satunnainen tunniste

  // Talkoovuorot jakaa talkoovastaava suoraan Sheetiin. Sivustolta voi ilmoittautua vain kyyteihin.
  if (b.action === "role" || b.action === "talkoo_add" || b.action === "talkoo_remove") {
    return { ok: false, error: "Talkoovuorot jakaa talkoovastaava. Sovi muutoksista hänen kanssaan." };
  }

  var ksh = sheet_("Kyydit"), khm = headerMap_(ksh);
  // Jos Pelaajat-välilehdellä on nimiä, kyytien nimet hyväksytään vain listalta
  var known = readTable_("Pelaajat").map(function (r) { return str_(r["Pelaaja"]).toLowerCase(); }).filter(function (n) { return n; });
  var listed = function (n) { return !known.length || known.indexOf(str_(n).toLowerCase()) !== -1; };

  if (b.action === "ride_add") {           // { target, driver, seats, depart, info }
    var driver = cleanText_(b.driver, 60);
    if (!driver || !str_(b.target)) return { ok: false, error: "Nimi puuttuu." };
    if (!listed(driver)) return { ok: false, error: "Valitse pelaaja listalta." };
    var exists = ["Ottelut", "Tapahtumat"].some(function (t) { var sh = sheet_(t); return findRowById_(sh, headerMap_(sh), b.target); });
    if (!exists) return { ok: false, error: "Ottelua tai tapahtumaa ei löytynyt. Päivitä sivu." };
    var rowVals = [];
    rowVals[khm["ID"]] = "k" + Utilities.getUuid().slice(0, 8);
    rowVals[khm["KohdeID"]] = str_(b.target);
    rowVals[khm["Kuljettaja"]] = driver;
    rowVals[khm["Paikat"]] = Math.min(Math.max(parseInt(b.seats, 10) || 1, 1), 8);
    rowVals[khm["Kyytiläiset"]] = "";
    rowVals[khm["Lisätiedot"]] = cleanText_(b.info, 120);
    for (var i = 0; i < ksh.getLastColumn(); i++) if (rowVals[i] === undefined) rowVals[i] = "";
    ksh.appendRow(rowVals);
    setText_(ksh.getRange(ksh.getLastRow(), khm["Lähtö"] + 1), cleanText_(b.depart, 80));
    return { ok: true };
  }

  var krow = findRowById_(ksh, khm, b.id);
  if (!krow) return { ok: false, error: "Kyytiä ei löytynyt." };

  var props = PropertiesService.getScriptProperties();
  var isDriver = !!by && str_(ksh.getRange(krow, khm["Kuljettaja"] + 1).getValue()).toLowerCase() === by;

  if (b.action === "ride_remove") {         // { id, by }
    if (!isDriver) return { ok: false, error: "Vain kuljettaja voi poistaa kyydin. Päivitä sivu ja valitse oma pelaajasi." };
    splitList_(ksh.getRange(krow, khm["Kyytiläiset"] + 1).getValue()).forEach(function (n) { props.deleteProperty(addedKey_(b.id, n)); });
    ksh.deleteRow(krow);
    return { ok: true };
  }

  if (b.action === "ride_edit") {           // { id, by, seats, depart } – kyytiläiset säilyvät
    if (!isDriver) return { ok: false, error: "Vain kuljettaja voi muokata kyytiä. Päivitä sivu ja valitse oma pelaajasi." };
    var cur = splitList_(ksh.getRange(krow, khm["Kyytiläiset"] + 1).getValue());
    var newSeats = Math.min(Math.max(parseInt(b.seats, 10) || 1, 1), 8);
    if (newSeats < cur.length) return { ok: false, error: "Kyydissä on jo " + cur.length + " pelaajaa, paikkoja ei voi olla vähemmän." };
    ksh.getRange(krow, khm["Paikat"] + 1).setValue(newSeats);
    setText_(ksh.getRange(krow, khm["Lähtö"] + 1), cleanText_(b.depart, 80));
    return { ok: true };
  }

  if (b.action === "ride_join" || b.action === "ride_leave") {   // { id, name, by, device }
    if (!name) return { ok: false, error: "Nimi puuttuu." };
    var pc = ksh.getRange(krow, khm["Kyytiläiset"] + 1);
    var pas = splitList_(pc.getValue());
    var seats = parseInt(ksh.getRange(krow, khm["Paikat"] + 1).getValue(), 10) || 0;
    if (b.action === "ride_join") {
      if (!listed(name)) return { ok: false, error: "Valitse pelaaja listalta." };
      if (pas.some(function (n) { return n.toLowerCase() === name.toLowerCase(); })) return { ok: true };
      if (pas.length >= seats) return { ok: false, error: "Kyyti ehti juuri täyttyä." };
      pas.push(name);
      if (device) props.setProperty(addedKey_(b.id, name), device);
    } else {
      var akey = addedKey_(b.id, name);
      if (!isDriver && by !== name.toLowerCase() && !(device && props.getProperty(akey) === device))
        return { ok: false, error: "Kyytiläisen voi poistaa vain hänen perheensä, kuljettaja tai lisääjä. Päivitä sivu ja valitse oma pelaajasi." };
      props.deleteProperty(akey);
      pas = pas.filter(function (n) { return n !== name; });
    }
    setText_(pc, pas.join(", "));
    return { ok: true };
  }

  return { ok: false, error: "Tuntematon toiminto." };
}

function findRowById_(sh, hm, id) {
  id = str_(id);
  if (!id || sh.getLastRow() < 2 || !("ID" in hm)) return 0;
  var ids = sh.getRange(2, hm["ID"] + 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (str_(ids[i][0]) === id) return i + 2;
  return 0;
}

// ─── Perheen tilattava kalenteri (.ics) ──────────────────────────────────
// Sama sisältö kuin sivun "Minun tehtävät": talkoovuorot, ottelujen talkooroolit ja kyydit.
// Merkinnöillä on pysyvä tunniste, joten kalenteri päivittää muuttuneet vuorot eikä tee kaksoiskappaleita.
function familyCalendar_(name) {
  var q = String(name || "").trim().toLowerCase();
  var d = JSON.parse(payloadText_()), tz = tz_(), items = [];
  var hit = function (n) { return String(n || "").trim().toLowerCase() === q; };
  var fieldAddr = {};
  d.fields.forEach(function (f) { fieldAddr[f.name.toLowerCase()] = f.address; });
  var loc = function (p) { var a = p ? fieldAddr[String(p).toLowerCase()] : ""; return p ? (a ? p + ", " + a : p) : ""; };

  d.games.forEach(function (g) {
    Object.keys(g.roles).forEach(function (role) {
      if (!hit(g.roles[role])) return;
      items.push({ uid: "game-" + g.id + "-" + role, date: g.date, time: g.time, mins: 120, title: role + ": " + g.teams,
        place: loc(g.field), desc: [g.section, g.info].filter(String).join("\n") });
    });
  });
  d.talkoot.forEach(function (t) {
    if (!t.names.some(hit)) return;
    items.push({ uid: "talkoo-" + t.id, date: t.date, time: t.time, end: t.end, title: "Talkoot: " + (t.task || "Talkoovuoro") + (t.event ? " – " + t.event : ""),
      place: loc(t.place), desc: [t.info, "Tekijät: " + t.names.join(", ")].filter(String).join("\n") });
  });
  var targets = {};
  d.games.forEach(function (g) { if (g.rides) targets[g.id] = { date: g.date, time: g.time, title: g.teams, place: g.field }; });
  d.events.forEach(function (ev) { if (ev.rides) targets[ev.id] = { date: ev.date, time: ev.time, title: ev.title, place: ev.place }; });
  d.rides.forEach(function (r) {
    var tg = targets[r.target];
    if (!tg) return;
    var dep = r.depart ? "Lähtö: " + r.depart : "";
    if (hit(r.driver)) items.push({ uid: "ride-" + r.id, date: tg.date, time: tg.time, title: "Kuljettajana: " + tg.title, place: loc(tg.place),
      desc: [dep, "Kyytiläiset: " + (r.passengers.join(", ") || "–") + " (" + r.passengers.length + "/" + r.seats + ")"].filter(String).join("\n") });
    if (r.passengers.some(hit)) items.push({ uid: "ride-" + r.id + "-p-" + q, date: tg.date, time: tg.time, title: "Kyydissä: " + tg.title, place: loc(tg.place),
      desc: [dep, "Kuljettaja: " + r.driver].filter(String).join("\n") });
  });

  var team = d.settings.team || "Manse";
  var label = d.names.filter(hit)[0] || String(name).trim();   // nimi Pelaajat-listan kirjoitusasussa
  var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Manse//Kausi//FI", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:" + icsText_(team + " – " + label), "X-WR-TIMEZONE:" + tz,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  var stamp = Utilities.formatDate(new Date(), "UTC", "yyyyMMdd'T'HHmmss'Z'");
  items.forEach(function (it) {
    lines.push("BEGIN:VEVENT", "UID:" + it.uid.replace(/[^\w.-]/g, "_") + "@manse-kausi", "DTSTAMP:" + stamp);
    if (it.time) {
      var start = Utilities.parseDate(it.date + " " + it.time, tz, "yyyy-MM-dd HH:mm");
      var end = it.end ? Utilities.parseDate(it.date + " " + it.end, tz, "yyyy-MM-dd HH:mm") : null;
      if (!end || end <= start) end = new Date(start.getTime() + (it.mins || 90) * 60000);
      lines.push("DTSTART:" + Utilities.formatDate(start, "UTC", "yyyyMMdd'T'HHmmss'Z'"),
                 "DTEND:" + Utilities.formatDate(end, "UTC", "yyyyMMdd'T'HHmmss'Z'"));
    } else {
      var day = Utilities.parseDate(it.date, tz, "yyyy-MM-dd");
      lines.push("DTSTART;VALUE=DATE:" + it.date.replace(/-/g, ""),
                 "DTEND;VALUE=DATE:" + Utilities.formatDate(new Date(day.getTime() + 36 * 3600000), tz, "yyyyMMdd"));
    }
    lines.push("SUMMARY:" + icsText_(it.title));
    if (it.place) lines.push("LOCATION:" + icsText_(it.place));
    if (it.desc) lines.push("DESCRIPTION:" + icsText_(it.desc));
    icsAlarms_(!!it.time, it.title).forEach(function (l) { lines.push(l); });
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  var body = lines.map(icsFold_).join("\r\n") + "\r\n";
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.ICAL);
}

// Muistutukset: päivää ja tuntia ennen alkua. Koko päivän merkinnöissä edellisenä iltana klo 18.
// Apple-kalenteri käyttää näitä, Google Kalenteri ei (siellä tilaaja asettaa muistutuksen kalenterin asetuksista).
function icsAlarms_(timed, title) {
  var triggers = timed ? ["-P1D", "-PT1H"] : ["-PT6H"];
  var out = [];
  triggers.forEach(function (t) {
    out.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText_(title), "TRIGGER:" + t, "END:VALARM");
  });
  return out;
}

function icsText_(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\r?\n/g, "\\n"); }

// Kalenteririvit katkaistaan 75 tavun kohdalta (iCalendar-standardi), jatkorivit alkavat välilyönnillä
function icsFold_(line) {
  var out = [], cur = "", bytes = 0;
  for (var i = 0; i < line.length; i++) {
    var ch = line.charAt(i), c = line.charCodeAt(i), b = c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
    // Emoji on kaksi merkkiä, jotka pidetään yhdessä (4 tavua)
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < line.length) { ch += line.charAt(++i); b = 4; }
    if (bytes + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; bytes = 0; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
