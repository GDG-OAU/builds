/**
 * The signed-in person as the rest of the app sees them. Other modules import this, never Better Auth.
 * What they may do comes from the access module (roles in the database), not from this object.
 */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  /** Google says it confirmed this email. Pending staff invites are only claimed when it is true. */
  emailVerified: boolean;
};

export function toSessionUser(u: { id: string; name: string; email: string; image?: string | null; emailVerified?: boolean }): SessionUser {
  return { id: u.id, name: u.name, email: u.email.toLowerCase(), image: u.image ?? null, emailVerified: u.emailVerified === true };
}
