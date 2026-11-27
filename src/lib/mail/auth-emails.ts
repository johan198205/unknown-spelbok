/**
 * Mejlen kring kontot. Varje funktion ger ämne, HTML och text; själva
 * utskicket sker i sendMail(). Länkarna byggs av anroparen (hooken eller
 * server action) så att mallarna inte behöver veta hur Supabase verifierar.
 */

import { esc, renderLayout, renderText } from "./layout";
import type { MailMessage } from "./resend";

type Base = { to: string; username?: string | null; siteUrl?: string };

function greeting(username?: string | null) {
  const name = username?.trim();
  return name ? `Hej ${name}!` : "Hej!";
}

export function confirmSignupEmail(
  input: Base & { link: string }
): MailMessage {
  const title = "Bekräfta din e-post";
  return {
    to: input.to,
    subject: "Bekräfta ditt konto på Spelboken",
    html: renderLayout({
      siteUrl: input.siteUrl,
      preheader: "Ett klick kvar så är ditt konto klart.",
      eyebrow: "Välkommen",
      title,
      blocks: [
        { type: "p", html: esc(greeting(input.username)) },
        {
          type: "p",
          html: "Tack för att du skapade ett konto. Bekräfta din e-postadress så kan du börja logga dina spel, följa din ROI och dela spelböcker.",
        },
        { type: "button", label: "Bekräfta e-post", href: input.link },
        { type: "link", href: input.link },
        {
          type: "note",
          html: "Länken gäller i 24 timmar. Skapade du inte kontot kan du strunta i mejlet, då aktiveras ingenting.",
        },
      ],
      reason: `Du får det här mejlet eftersom någon registrerade ${esc(input.to)} på Spelboken.`,
    }),
    text: renderText({
      siteUrl: input.siteUrl,
      title,
      lines: [
        greeting(input.username),
        "",
        "Tack för att du skapade ett konto. Bekräfta din e-postadress via länken nedan:",
        input.link,
        "",
        "Länken gäller i 24 timmar. Skapade du inte kontot kan du strunta i mejlet.",
      ],
    }),
  };
}

export function resetPasswordEmail(
  input: Base & { link: string }
): MailMessage {
  const title = "Välj ett nytt lösenord";
  return {
    to: input.to,
    subject: "Återställ ditt lösenord på Spelboken",
    html: renderLayout({
      siteUrl: input.siteUrl,
      preheader: "Klicka på länken för att välja ett nytt lösenord.",
      eyebrow: "Glömt lösenord",
      title,
      blocks: [
        { type: "p", html: esc(greeting(input.username)) },
        {
          type: "p",
          html: "Vi fick en begäran om att återställa lösenordet för ditt konto. Klicka på knappen och välj ett nytt.",
        },
        { type: "button", label: "Välj nytt lösenord", href: input.link },
        { type: "link", href: input.link },
        {
          type: "note",
          html: "Länken gäller i en timme och kan bara användas en gång. Bad du inte om det här? Då kan du strunta i mejlet, ditt nuvarande lösenord fortsätter att gälla.",
        },
      ],
      reason: `Du får det här mejlet eftersom någon begärde ett nytt lösenord för ${esc(input.to)}.`,
    }),
    text: renderText({
      siteUrl: input.siteUrl,
      title,
      lines: [
        greeting(input.username),
        "",
        "Vi fick en begäran om att återställa lösenordet för ditt konto. Välj ett nytt via länken:",
        input.link,
        "",
        "Länken gäller i en timme. Bad du inte om det här kan du strunta i mejlet.",
      ],
    }),
  };
}

export function passwordChangedEmail(
  input: Base & { resetLink: string }
): MailMessage {
  const title = "Ditt lösenord är bytt";
  return {
    to: input.to,
    subject: "Ditt lösenord på Spelboken är bytt",
    html: renderLayout({
      siteUrl: input.siteUrl,
      preheader: "Lösenordet för ditt konto ändrades nyss.",
      eyebrow: "Säkerhet",
      title,
      blocks: [
        { type: "p", html: esc(greeting(input.username)) },
        {
          type: "p",
          html: `Lösenordet för kontot <strong style="color:#edeff7;">${esc(input.to)}</strong> ändrades nyss. Var det du behöver du inte göra något.`,
        },
        {
          type: "note",
          tone: "warning",
          html: `<strong style="color:#edeff7;">Var det inte du?</strong> Återställ lösenordet direkt och hör av dig till oss så hjälper vi dig att säkra kontot.`,
        },
        { type: "button", label: "Återställ lösenord", href: input.resetLink },
      ],
      reason: "Vi skickar alltid ett mejl när lösenordet ändras, så att du märker om någon annan har tagit sig in.",
    }),
    text: renderText({
      siteUrl: input.siteUrl,
      title,
      lines: [
        greeting(input.username),
        "",
        `Lösenordet för kontot ${input.to} ändrades nyss. Var det du behöver du inte göra något.`,
        "",
        "Var det inte du? Återställ lösenordet direkt och kontakta oss:",
        input.resetLink,
      ],
    }),
  };
}

export function accountDeletedEmail(input: Base): MailMessage {
  const title = "Ditt konto är avslutat";
  return {
    to: input.to,
    subject: "Ditt konto på Spelboken är avslutat",
    html: renderLayout({
      siteUrl: input.siteUrl,
      preheader: "Kontot och dina spelböcker är borttagna.",
      eyebrow: "Konto",
      title,
      blocks: [
        { type: "p", html: esc(greeting(input.username)) },
        {
          type: "p",
          html: "Vi har avslutat ditt konto på Spelboken. Din profil, dina spelböcker, spel och inlägg på Planket är borttagna och går inte att återställa.",
        },
        {
          type: "p",
          html: "Tack för tiden du loggade dina spel hos oss. Du är alltid välkommen tillbaka med ett nytt konto.",
        },
        {
          type: "note",
          tone: "warning",
          html: `<strong style="color:#edeff7;">Avslutade du inte kontot själv?</strong> Svara på det här mejlet så snart som möjligt.`,
        },
      ],
      reason: `Det här är det sista mejlet vi skickar till ${esc(input.to)}.`,
    }),
    text: renderText({
      siteUrl: input.siteUrl,
      title,
      lines: [
        greeting(input.username),
        "",
        "Vi har avslutat ditt konto på Spelboken. Profil, spelböcker, spel och inlägg är borttagna och går inte att återställa.",
        "",
        "Avslutade du inte kontot själv? Svara på det här mejlet så snart som möjligt.",
      ],
    }),
  };
}

export function emailChangeEmail(
  input: Base & { link: string; newEmail: string; toCurrent: boolean }
): MailMessage {
  const title = "Bekräfta ny e-postadress";
  const body = input.toCurrent
    ? `Någon vill byta e-postadressen för ditt konto till <strong style="color:#edeff7;">${esc(input.newEmail)}</strong>. Bekräfta att det är du.`
    : `Bekräfta att <strong style="color:#edeff7;">${esc(input.newEmail)}</strong> ska bli den nya e-postadressen för ditt konto på Spelboken.`;
  return {
    to: input.to,
    subject: "Bekräfta din nya e-postadress på Spelboken",
    html: renderLayout({
      siteUrl: input.siteUrl,
      preheader: "Bekräfta bytet av e-postadress.",
      eyebrow: "Konto",
      title,
      blocks: [
        { type: "p", html: esc(greeting(input.username)) },
        { type: "p", html: body },
        { type: "button", label: "Bekräfta bytet", href: input.link },
        { type: "link", href: input.link },
        {
          type: "note",
          html: "Bad du inte om bytet? Strunta i mejlet så ändras ingenting.",
        },
      ],
      reason: "Du får det här mejlet eftersom e-postadressen för ett konto på Spelboken håller på att ändras.",
    }),
    text: renderText({
      siteUrl: input.siteUrl,
      title,
      lines: [
        greeting(input.username),
        "",
        `Bekräfta bytet till ${input.newEmail} via länken:`,
        input.link,
        "",
        "Bad du inte om bytet? Strunta i mejlet så ändras ingenting.",
      ],
    }),
  };
}

export function magicLinkEmail(input: Base & { link: string }): MailMessage {
  const title = "Logga in på Spelboken";
  return {
    to: input.to,
    subject: "Din inloggningslänk till Spelboken",
    html: renderLayout({
      siteUrl: input.siteUrl,
      preheader: "Klicka för att logga in.",
      title,
      blocks: [
        { type: "p", html: esc(greeting(input.username)) },
        { type: "p", html: "Klicka på knappen för att logga in. Länken gäller i en timme." },
        { type: "button", label: "Logga in", href: input.link },
        { type: "link", href: input.link },
      ],
      reason: `Du får det här mejlet eftersom någon bad om en inloggningslänk för ${esc(input.to)}.`,
    }),
    text: renderText({
      siteUrl: input.siteUrl,
      title,
      lines: [greeting(input.username), "", "Logga in via länken:", input.link],
    }),
  };
}

export function codeEmail(input: Base & { code: string }): MailMessage {
  const title = "Din bekräftelsekod";
  return {
    to: input.to,
    subject: `${input.code} är din kod till Spelboken`,
    html: renderLayout({
      siteUrl: input.siteUrl,
      preheader: "Använd koden för att bekräfta att det är du.",
      eyebrow: "Säkerhet",
      title,
      blocks: [
        { type: "p", html: esc(greeting(input.username)) },
        { type: "p", html: "Skriv in koden nedan för att bekräfta att det är du." },
        { type: "code", code: input.code },
        { type: "note", html: "Dela aldrig koden med någon. Vi frågar aldrig efter den." },
      ],
      reason: `Du får det här mejlet eftersom någon behövde bekräfta kontot ${esc(input.to)}.`,
    }),
    text: renderText({
      siteUrl: input.siteUrl,
      title,
      lines: [greeting(input.username), "", `Din kod: ${input.code}`],
    }),
  };
}
