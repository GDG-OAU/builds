import { escapeHtml, type EmailMessage } from "../../lib/email";

/** Emails people get about their registration: the welcome email, and the one sent when a screenshot is rejected. */

type Person = { name: string; email: string };

/** What every email needs to know about the site and the event. */
export type EmailEvent = {
  /** The site's own address (BETTER_AUTH_URL), never a request header (SEC-5). */
  siteUrl: string;
  eventName: string;
  hostName: string;
  /** Absolute URL of the event's link-preview image, used as the email header. */
  imageUrl: string | null;
};

export type ProofRejectedInput = EmailEvent & {
  partner: { name: string; url: string } | null;
  teamName: string | null;
  rejected: Person;
  teammates: Person[];
  /** The team had already made its final submission; the rejection moved it back to a draft. */
  reopened?: boolean;
};

const INK = "#202124";
const MUTED = "#5f6368";
const LINK = "#1a73e8";
const FONT = "Arial, Helvetica, sans-serif";

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** A paragraph is plain text with an optional link, so every user value is escaped in one place. */
type Para = { text: string; link?: { label: string; href: string } };

function paraHtml(p: Para): string {
  const body = escapeHtml(p.text);
  if (!p.link) return body;
  const label = escapeHtml(p.link.label);
  const anchor = `<a href="${escapeHtml(p.link.href)}" style="color:${LINK};font-weight:bold;">${label}</a>`;
  return body.includes(label) ? body.replace(label, anchor) : `${body} ${anchor}`;
}

function paraText(p: Para): string {
  return p.link ? `${p.text} (${p.link.href})` : p.text;
}

function render(o: {
  subject: string;
  imageUrl: string | null;
  imageAlt: string;
  paras: Para[];
  button: { label: string; href: string };
  footer: string;
}): { html: string; text: string } {
  const image = o.imageUrl
    ? `<tr><td><img src="${escapeHtml(o.imageUrl)}" width="560" alt="${escapeHtml(o.imageAlt)}" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-bottom:2px solid ${INK};"></td></tr>`
    : "";
  const paras = o.paras.map((p) => `<p style="margin:0 0 16px;">${paraHtml(p)}</p>`).join("");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(o.subject)}</title></head>
<body style="margin:0;padding:0;background:#f0f0f0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f0;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid ${INK};">
${image}
<tr><td style="padding:28px 28px 8px;font-family:${FONT};font-size:15px;line-height:1.6;color:${INK};">
${paras}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="background:${INK};">
<a href="${escapeHtml(o.button.href)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">${escapeHtml(o.button.label)}</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #e3e3e3;font-family:${FONT};font-size:12px;line-height:1.5;color:${MUTED};">${escapeHtml(o.footer)}</td></tr>
</table>
</td></tr></table>
</body></html>`;
  const text = [...o.paras.map(paraText), `${o.button.label}: ${o.button.href}`, "", o.footer].join("\n\n");
  return { html, text };
}

export type RegisteredInput = EmailEvent & {
  /** The event's official chat group, if it has one. */
  community: { name: string; url: string } | null;
  person: Person;
};

/** One key per person per event, shared with scripts/email-registered.ts, so nobody gets the welcome email twice in a day. */
export const registeredEmailKey = (eventId: string, userId: string) => `registered/${eventId}/${userId}`;

/** Sent once when someone registers: confirms it and points them to the chat group. */
export function registeredEmail(input: RegisteredInput): EmailMessage {
  const site = input.siteUrl.replace(/\/+$/, "");
  const teamPage = `${site}/register`;
  const subject = `You're registered for ${input.eventName}`;
  const { html, text } = render({
    subject,
    imageUrl: input.imageUrl,
    imageAlt: input.eventName,
    footer: `${input.hostName} · ${input.eventName}`,
    paras: [
      { text: `Hi ${firstName(input.person.name)},` },
      {
        text: input.community
          ? `You're registered for ${input.eventName}. Join the ${input.community.name} for updates, session links and help from the organizers.`
          : `You're registered for ${input.eventName}.`,
      },
      { text: "Next, start a team or join one with your team lead's invite link on your team page.", link: { label: "your team page", href: teamPage } },
    ],
    button: input.community ? { label: "Join the group", href: input.community.url } : { label: "Open your team page", href: teamPage },
  });
  return { to: input.person.email, subject, html, text };
}

export function proofRejectedEmails(input: ProofRejectedInput): EmailMessage[] {
  const site = input.siteUrl.replace(/\/+$/, "");
  const teamPage = `${site}/register`;
  const partner = input.partner?.name ?? "signup";
  const footer = `${input.hostName} · ${input.eventName}`;
  const base = { imageUrl: input.imageUrl, imageAlt: input.eventName, footer };
  const signupLink = input.partner ? { label: "the hackathon link", href: input.partner.url } : undefined;

  const subject = input.teamName ? `${input.teamName}: final submission on hold` : `${input.eventName}: send a new ${partner} screenshot`;

  const forRejected = render({
    ...base,
    subject,
    paras: [
      { text: `Hi ${firstName(input.rejected.name)},` },
      {
        text: `We couldn't verify the ${partner} screenshot you sent for ${input.eventName}. Either the account wasn't made with the hackathon link, or the screenshot doesn't show your account email.`,
      },
      ...(input.teamName
        ? [
            {
              text: input.reopened
                ? `${input.teamName}'s final submission is a draft again. Nothing was lost. Once you send a new one, your team can submit again before the deadline.`
                : `Until you send a new one, ${input.teamName} can't make its final submission. Drafts still save.`,
            },
          ]
        : []),
      { text: `Sign up on ${partner} with the hackathon link if you haven't yet, then upload a screenshot that shows your account email.`, link: signupLink },
    ],
    button: { label: "Upload a new screenshot", href: teamPage },
  });

  const messages: EmailMessage[] = [{ to: input.rejected.email, subject, ...forRejected }];
  if (!input.teamName) return messages;

  for (const mate of input.teammates) {
    const forMate = render({
      ...base,
      subject,
      paras: [
        { text: `Hi ${firstName(mate.name)},` },
        {
          text: `${input.teamName}'s final submission is ${input.reopened ? "a draft again" : "on hold"}. We couldn't verify ${input.rejected.name}'s ${partner} screenshot: the account wasn't made with the hackathon link, or the screenshot doesn't show their email.`,
        },
        {
          text: input.reopened
            ? `Nothing was lost. Once ${firstName(input.rejected.name)} uploads a new one from the team page, your team can submit again before the deadline.`
            : `Once ${firstName(input.rejected.name)} uploads a new one from the team page, your team can submit. Drafts still save.`,
        },
      ],
      button: { label: "Open your team", href: teamPage },
    });
    messages.push({ to: mate.email, subject, ...forMate });
  }
  return messages;
}
