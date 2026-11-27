/**
 * Gemensam ram för Spelbokens mejl: svart header med loggan, en ruta i
 * Phantom (#1E1E24) på grafitbakgrund och grön knapp — samma färger som
 * sajten (globals.css). Byggt med tabeller och inline-stilar eftersom
 * Outlook och Gmail ignorerar det mesta annat.
 *
 * Loggan är en liten PNG (336×48, visas i 168×24 för skarpa skärmar): SVG
 * visas inte i Gmail eller Outlook, och flera klienters bildproxy följer inte
 * omdirigeringar — därför www-adressen direkt, se siteUrl().
 */

import { SITE_NAME, siteUrl } from "./resend";

const C = {
  bg: "#0c0c10",
  header: "#000000",
  panel: "#1e1e24",
  line: "#2e2f37",
  text: "#edeff7",
  muted: "#b1b4c2",
  faint: "#8a8e9e",
  cta: "#3ecf78",
  ctaInk: "#04130a",
  loss: "#ff5c6c",
};

const FONT =
  "Manrope, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type Block =
  | { type: "p"; html: string }
  | { type: "button"; label: string; href: string }
  | { type: "code"; code: string }
  | { type: "note"; html: string; tone?: "neutral" | "warning" }
  | { type: "link"; href: string }
  | { type: "divider" };

export type LayoutInput = {
  /** Visas i inkorgen efter ämnesraden. */
  preheader: string;
  /** Liten versal etikett ovanför rubriken, t.ex. "KONTO". */
  eyebrow?: string;
  title: string;
  blocks: Block[];
  /** Raden längst ner om varför mottagaren fick mejlet. */
  reason: string;
  siteUrl?: string;
};

function renderBlock(b: Block): string {
  switch (b.type) {
    case "p":
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${C.muted};">${b.html}</p>`;
    case "button":
      return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr>
    <td align="center" bgcolor="${C.cta}" style="border-radius:10px;">
      <a href="${esc(b.href)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:700;color:${C.ctaInk};text-decoration:none;border-radius:10px;">${esc(b.label)}</a>
    </td>
  </tr>
</table>`;
    case "code":
      return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr>
    <td style="background:#121217;border:1px solid ${C.line};border-radius:10px;padding:14px 22px;font-family:${FONT};font-size:28px;font-weight:700;letter-spacing:8px;color:${C.text};">${esc(b.code)}</td>
  </tr>
</table>`;
    case "note": {
      const border = b.tone === "warning" ? "rgba(255,92,108,.4)" : C.line;
      const bg = b.tone === "warning" ? "rgba(255,92,108,.08)" : "#121217";
      return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;">
  <tr>
    <td style="background:${bg};border:1px solid ${border};border-radius:10px;padding:14px 16px;font-size:13.5px;line-height:1.55;color:${C.muted};">${b.html}</td>
  </tr>
</table>`;
    }
    case "link":
      return `<p style="margin:0 0 20px;font-size:12.5px;line-height:1.5;color:${C.faint};">Fungerar inte knappen? Kopiera länken till webbläsaren:<br><a href="${esc(b.href)}" style="color:${C.muted};word-break:break-all;">${esc(b.href)}</a></p>`;
    case "divider":
      return `<div style="height:1px;background:${C.line};margin:8px 0 20px;line-height:1px;font-size:1px;">&nbsp;</div>`;
  }
}

export function renderLayout(input: LayoutInput): string {
  const site = input.siteUrl ?? siteUrl();
  const host = site.replace(/^https?:\/\//, "");
  const logo = `${site}/brand/logo-email.png`;

  return `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(input.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  body{margin:0;padding:0;background:${C.bg};}
  a{color:${C.cta};}
  @media (max-width:620px){
    .sb-card{padding:28px 22px !important;}
    .sb-title{font-size:24px !important;}
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.bg};font-family:${FONT};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.bg};">${esc(input.preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
  <tr>
    <td align="center" style="padding:0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.header}" style="background:${C.header};">
        <tr>
          <td align="center" style="padding:26px 16px;">
            <a href="${esc(site)}" target="_blank" style="text-decoration:none;">
              <img src="${esc(logo)}" width="168" height="24" alt="${SITE_NAME}" style="display:block;width:168px;max-width:168px;height:24px;border:0;outline:none;color:${C.text};font-size:20px;font-weight:700;">
            </a>
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
        <tr>
          <td style="padding:32px 16px 8px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td class="sb-card" bgcolor="${C.panel}" style="background:${C.panel};border:1px solid ${C.line};border-radius:16px;padding:36px 36px 24px;">
                  ${
                    input.eyebrow
                      ? `<div style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${C.cta};">${esc(input.eyebrow)}</div>`
                      : ""
                  }
                  <h1 class="sb-title" style="margin:0 0 18px;font-family:${FONT};font-size:27px;line-height:1.2;font-weight:700;color:${C.text};">${esc(input.title)}</h1>
                  ${input.blocks.map(renderBlock).join("\n")}
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 28px 40px;font-size:12px;line-height:1.6;color:${C.faint};">
            <p style="margin:0 0 8px;">${input.reason}</p>
            <p style="margin:0 0 8px;">
              <a href="${esc(site)}" style="color:${C.muted};text-decoration:none;font-weight:600;">${esc(host)}</a>
              &nbsp;·&nbsp;
              <a href="${esc(site)}/kontakt" style="color:${C.muted};text-decoration:none;">Kontakt</a>
            </p>
            <p style="margin:0;">18+ · Spela ansvarsfullt · <a href="https://www.stodlinjen.se" style="color:${C.faint};">Stödlinjen.se</a></p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

/** Textversionen bredvid HTML — läses av klienter utan HTML och spamfilter. */
export function renderText(input: {
  title: string;
  lines: string[];
  siteUrl?: string;
}) {
  const site = input.siteUrl ?? siteUrl();
  return [
    input.title,
    "",
    ...input.lines,
    "",
    "—",
    `${SITE_NAME} · ${site}`,
    "18+ · Spela ansvarsfullt · stodlinjen.se",
  ].join("\n");
}
