import { defineTextArea } from "../define";

export default defineTextArea({
  id: "header",
  label: "Header, meny och footer",
  description: "Toppmenyn, mobilmenyn, bottenmenyn och footern.",
  paths: ["/", "/hem"],
  texts: {
    // Loggan och toppmenyn på desktop
    "header.brand": "Spelboken",
    "header.brandTitle": "Till startsidan",
    "header.nav.spreadsheet": "Spreadsheet",
    "header.nav.planket": "Planket",
    "header.nav.tavlingar": "Tävlingar",
    "header.nav.topplistor": "Topplistor",
    "header.nav.spelbolag": "Spelbolag",
    "header.nav.label": "Huvudmeny",

    // Högra delen av headern
    "header.profile.title": "Din profil",
    "header.admin": "Admin",
    "header.login": "Logga in",
    "header.logout": "Logga ut",
    "header.displayMode.groupLabel": "Visa belopp i valuta eller units",
    "header.displayMode.moneyTitle": "Visa belopp i {currency}",
    "header.displayMode.units": "Units",
    "header.displayMode.unitsTitle": "Visa belopp i units",
    "header.displayMode.error": "Kunde inte byta visningsläge: {error}",

    // Mobilheadern och hamburgermenyn
    "header.mobile.profile": "Profil",
    "header.menu.open": "Öppna menyn",
    "header.menu.close": "Stäng menyn",
    "header.menu.navLabel": "Meny",
    "header.menu.spreadsheet": "Spreadsheet",
    "header.menu.topplista": "Topplistor",
    "header.menu.spelbolag": "Spelbolag",
    "header.menu.planket": "Planket",
    "header.menu.displayMode": "Visa belopp i",

    // Bottenmenyn i mobil
    "header.bottomNav.label": "Huvudnavigering",
    "header.bottomNav.spreadsheet": "Spreadsheet",
    "header.bottomNav.topplista": "Topplista",
    "header.bottomNav.add": "Lägg nytt spel",
    "header.bottomNav.planket": "Planket",
    "header.bottomNav.spelbolag": "Spelbolag",

    // Footern
    "header.footer.about":
      "Spelboken är ett verktyg för bokföring och statistik av dina bettingspel. Följ din ROI, jämför dig i topplistan. Inga spel förmedlas.",
    "header.footer.col.spelbok": "Spelboken",
    "header.footer.link.planket": "Planket",
    "header.footer.link.topplista": "Topplista",
    "header.footer.link.spelbolag": "Spelbolag",
    "header.footer.link.omOss": "Om oss",
    "header.footer.col.hjalp": "Hjälp",
    "header.footer.link.saFungerar": "Så fungerar Spelboken",
    "header.footer.link.faq": "FAQ",
    "header.footer.link.kontakt": "Kontakt",
    "header.footer.col.juridiskt": "Juridiskt",
    "header.footer.link.integritet": "Integritetspolicy",
    "header.footer.link.villkor": "Användarvillkor",
    "header.footer.link.cookies": "Cookies",
    "header.footer.responsible.title": "18+ · Spela ansvarsfullt",
    "header.footer.responsible.line1": "SPELA",
    "header.footer.responsible.line2": "ANSVARSFULLT",
    "header.footer.stodlinjen": "Stödlinjen – för spelare och anhöriga",
    "header.footer.spelpaus": "Spelpaus – stäng av dig från spel",
    "header.footer.spelinspektionen": "Spelinspektionen",
    "header.footer.copyright": "© {year} Spelboken",
  },
  hints: {
    "header.brand": "Skärmläsartext på loggan i headern, mobilheadern och footern. Själva loggan är en bild.",
    "header.brandTitle": "Tooltip på loggan i headern och footern.",
    "header.nav.spreadsheet": "Toppmenyn på desktop, inloggad och utloggad.",
    "header.nav.tavlingar": "Visas bara när tävlingar är påslagna.",
    "header.nav.label": "Skärmläsarnamn på toppmenyn.",
    "header.profile.title": "Tooltip och skärmläsartext på namn och profilbild.",
    "header.admin": "Länken till adminpanelen, syns bara för admins.",
    "header.logout": "Knappen i headern och i hamburgermenyn.",
    "header.displayMode.groupLabel": "Skärmläsarnamn på växeln valuta/units.",
    "header.displayMode.moneyTitle": "Tooltip. {currency} är valutakoden, t.ex. SEK.",
    "header.displayMode.error": "Toast när bytet inte gick att spara. {error} är felet.",
    "header.mobile.profile": "Skärmläsartext på profilbilden i mobilheadern.",
    "header.menu.open": "Skärmläsartext på hamburgerknappen.",
    "header.menu.navLabel": "Skärmläsarnamn på listan i hamburgermenyn.",
    "header.menu.spreadsheet": "Hamburgermenyn, inloggad och utloggad.",
    "header.menu.displayMode": "Rubriken över växeln valuta/units i hamburgermenyn.",
    "header.bottomNav.label": "Skärmläsarnamn på bottenmenyn.",
    "header.bottomNav.add": "Skärmläsartext på plusknappen i mitten.",
    "header.footer.about": "Texten under loggan i footern.",
    "header.footer.link.saFungerar":
      "Visas bara när CMS-sidan är publicerad. Sidans titel i CMS:et vinner över texten här.",
    "header.footer.link.faq":
      "Visas bara när CMS-sidan är publicerad. Sidans titel i CMS:et vinner över texten här.",
    "header.footer.link.integritet":
      "Visas bara när CMS-sidan är publicerad. Sidans titel i CMS:et vinner över texten här.",
    "header.footer.link.villkor":
      "Visas bara när CMS-sidan är publicerad. Sidans titel i CMS:et vinner över texten här.",
    "header.footer.link.cookies":
      "Visas bara när CMS-sidan är publicerad. Sidans titel i CMS:et vinner över texten här.",
    "header.footer.responsible.title": "Tooltip på 18+-märket.",
    "header.footer.responsible.line1": "Övre raden i 18+-märket.",
    "header.footer.responsible.line2": "Nedre raden i 18+-märket.",
    "header.footer.stodlinjen": "Tooltip och skärmläsartext på Stödlinjens märke.",
    "header.footer.spelpaus": "Tooltip och skärmläsartext på Spelpaus märke.",
    "header.footer.spelinspektionen":
      "Tooltip och skärmläsartext på Spelinspektionens märke.",
    "header.footer.copyright": "Längst ner i footern. {year} är innevarande år.",
  },
});
