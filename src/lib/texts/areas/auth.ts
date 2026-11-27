import { defineTextArea } from "../define";

export default defineTextArea({
  id: "auth",
  label: "Logga in och registrera",
  description: "Inloggning, registrering och utloggning.",
  paths: ["/login", "/registrera", "/glomt-losenord", "/nytt-losenord"],
  texts: {
    "auth.brand": "Spelboken",
    "auth.loading": "LADDAR …",
    "auth.tabs.login": "Logga in",
    "auth.tabs.register": "Registrera",
    "auth.google.loading": "Öppnar Google …",
    "auth.google.login": "Logga in med Google",
    "auth.google.register": "Fortsätt med Google",
    "auth.divider": "eller",

    // Efter registrering när e-posten måste bekräftas
    "auth.confirm.title": "Bekräfta din e-post",
    "auth.confirm.before": "Vi har skickat en bekräftelselänk till",
    "auth.confirm.after":
      ". Klicka på länken i mejlet för att aktivera kontot. Hittar du det inte, titta i skräpposten.",
    "auth.confirm.otherEmail": "Använd en annan e-postadress",

    // Formuläret
    "auth.field.username": "Användarnamn",
    "auth.field.usernamePlaceholder": "t.ex. valuejagaren",
    "auth.field.email": "E-post",
    "auth.field.emailPlaceholder": "namn@exempel.se",
    "auth.field.password": "Lösenord",
    "auth.field.passwordPlaceholder": "••••••••",
    "auth.submit.loading": "Vänta…",
    "auth.submit.login": "Logga in",
    "auth.submit.register": "Skapa konto",
    "auth.error.emailTaken":
      "Det finns redan ett konto med den e-postadressen. Logga in i stället.",
    "auth.error.generic": "Något gick fel",
    "auth.back": "Tillbaka till startsidan",

    // /registrera när registreringen är stängd
    "auth.closed.badge": "STÄNGD",
    "auth.closed.title": "Registreringen är stängd",
    "auth.closed.body":
      "Just nu tar vi inte emot nya konton på {site}. Har du redan ett konto kan du logga in som vanligt.",
    "auth.closed.login": "Logga in",

    // Glömt lösenord
    "auth.forgot.link": "Glömt lösenord?",
    "auth.forgot.title": "Glömt lösenord",
    "auth.forgot.body":
      "Skriv in e-postadressen du registrerade dig med så skickar vi en länk där du väljer ett nytt lösenord.",
    "auth.forgot.submit": "Skicka länk",
    "auth.forgot.sentTitle": "Kolla din inkorg",
    "auth.forgot.sentBody":
      "Finns det ett konto för {email} har vi skickat en länk. Den gäller i en timme. Hittar du inte mejlet, kolla skräpposten.",
    "auth.forgot.back": "Tillbaka till inloggningen",

    // Nytt lösenord (efter länken i mejlet)
    "auth.reset.title": "Välj nytt lösenord",
    "auth.reset.body": "Minst 8 tecken. Du är inloggad direkt när det är sparat.",
    "auth.reset.password": "Nytt lösenord",
    "auth.reset.confirm": "Upprepa lösenordet",
    "auth.reset.submit": "Spara lösenord",
    "auth.reset.mismatch": "Lösenorden matchar inte.",
    "auth.reset.tooShort": "Lösenordet måste vara minst 8 tecken.",

    "auth.link.expired":
      "Länken har gått ut eller redan använts. Be om en ny så skickar vi den direkt.",
  },
  hints: {
    "auth.brand": "Skärmläsartext på loggan ovanför formuläret.",
    "auth.loading": "Visas en kort stund medan formuläret laddas.",
    "auth.tabs.login": "Fliken överst i formuläret.",
    "auth.google.loading": "Google-knappen medan Google öppnas.",
    "auth.google.login": "Google-knappen på /login.",
    "auth.google.register": "Google-knappen på /registrera.",
    "auth.divider": "Mellan Google-knappen och formuläret.",
    "auth.confirm.before": "Följs av e-postadressen i fetstil.",
    "auth.confirm.after": "Står direkt efter e-postadressen.",
    "auth.submit.loading": "Skicka-knappen medan inloggningen pågår.",
    "auth.submit.login": "Skicka-knappen på /login.",
    "auth.submit.register": "Skicka-knappen på /registrera.",
    "auth.error.emailTaken": "När e-postadressen redan har ett konto.",
    "auth.error.generic": "När felet saknar eget meddelande.",
    "auth.back": "Länken under formuläret.",
    "auth.closed.badge": "Etiketten överst i rutan när registreringen är stängd.",
    "auth.closed.body": "{site} är sajtens namn från inställningarna.",
    "auth.forgot.link": "Länken under lösenordsfältet på /login.",
    "auth.forgot.sentBody": "{email} är adressen användaren skrev in.",
    "auth.reset.body": "Sidan man kommer till från länken i mejlet om glömt lösenord.",
    "auth.link.expired": "Visas när länken i ett mejl är för gammal eller redan använd.",
  },
});
