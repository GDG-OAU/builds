import { logEvent } from "./log";

/** Email goes out through Resend's HTTP API with plain `fetch`, so there is no SDK to bundle (DATA-1). */

export type EmailMessage = { to: string; subject: string; html: string; text: string };
export type EmailEnv = { RESEND_API_KEY?: string; EMAIL_FROM?: string };

const RESEND_BATCH_URL = "https://api.resend.com/emails/batch";
/** Resend takes at most 100 emails per batch call. */
export const MAX_BATCH = 100;

/** Thrown when Resend refuses a send. Only the status is kept: the body can echo addresses (ERR-3). */
export class EmailSendError extends Error {
  override readonly name = "EmailSendError";
  readonly status: number;
  constructor(status: number) {
    super(`email send failed with ${status}`);
    this.status = status;
  }
}

export function isEmailConfigured(env: EmailEnv): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

/**
 * Sends one email per message in a single call. Returns false and sends nothing when email isn't set up,
 * so local development and tests never reach Resend. The idempotency key makes a retry or a double click
 * within 24 hours send nothing new.
 */
export async function sendEmails(env: EmailEnv, messages: EmailMessage[], idempotencyKey: string): Promise<boolean> {
  if (!isEmailConfigured(env)) {
    logEvent("email", "skipped", { reason: "not_configured", count: messages.length }, "warn");
    return false;
  }
  if (messages.length === 0) return true;
  if (messages.length > MAX_BATCH) throw new RangeError("too many emails for one batch");

  const res = await fetch(RESEND_BATCH_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey.slice(0, 256),
    },
    body: JSON.stringify(
      messages.map((m) => ({ from: env.EMAIL_FROM, to: [m.to], subject: oneLine(m.subject), html: m.html, text: m.text })),
    ),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new EmailSendError(res.status);
  logEvent("email", "sent", { count: messages.length });
  return true;
}

/** Escapes text placed inside email HTML. Names and team names come from users. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

/** A subject is one header line: no line breaks or control characters from user text. */
export function oneLine(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 200);
}
