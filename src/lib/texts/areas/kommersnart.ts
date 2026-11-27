import { defineTextArea } from "../define";

export default defineTextArea({
  id: "kommersnart",
  label: "Kommer snart",
  description:
    "Sidan besökare ser innan sajten är släppt (Admin → Inställningar → Kommer snart).",
  paths: ["/kommer-snart"],
  texts: {
    "kommersnart.metaTitle": "Kommer snart",
    "kommersnart.metaDescription":
      "Spelboken öppnar snart. Logga dina spel och se din statistik på ett ställe.",
    "kommersnart.eyebrow": "Kommer snart",
    "kommersnart.title": "Vi lägger sista handen vid {site}",
    "kommersnart.body":
      "Logga dina spel, följ din statistik och se hur du ligger till mot andra. Sajten öppnar inom kort.",
    "kommersnart.codeLabel": "Har du en förhandsvisningskod?",
    "kommersnart.codePlaceholder": "Skriv koden",
    "kommersnart.codeSubmit": "Gå in",
    "kommersnart.codePending": "Kontrollerar…",
    "kommersnart.codeInvalid": "Koden stämmer inte.",
    "kommersnart.adminQuestion": "Är du admin?",
    "kommersnart.adminLink": "Logga in i adminpanelen",
  },
  hints: {
    "kommersnart.metaTitle": "Fliktiteln. Får · Spelboken efter sig.",
    "kommersnart.metaDescription": "Beskrivningen när länken delas.",
    "kommersnart.title": "{site} är sajtens namn från inställningarna.",
    "kommersnart.codeLabel":
      "Rubrik över kodfältet. Koden sätts i Admin → Inställningar.",
    "kommersnart.adminQuestion": "Följs av länken till adminpanelen.",
  },
});
