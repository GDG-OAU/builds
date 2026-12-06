import { Link, Navigate, useParams } from "react-router";
import { GoogleG } from "../components/GoogleG";
import { useCurrentEvent, useInvite } from "../lib/events";
import { useMe } from "../lib/session";
import { useRequestSignIn } from "../lib/signInContext";

/** Invite URLs land here. Checks if the link is still active (team not full), then hands over to /register to join immediately. */
export function Join() {
  const { code = "" } = useParams();
  const normalized = code.toUpperCase();
  const { data: me, isPending: meLoading } = useMe();
  const { data: event } = useCurrentEvent();
  const slug = event?.slug ?? "";
  const { data: invite, error, isPending } = useInvite(slug, normalized, Boolean(me) && slug !== "");
  const requestSignIn = useRequestSignIn();

  if (meLoading) return <p className="wrap py-10 text-ink-muted">Loading…</p>;

  const box = "panel mx-4 my-6 max-w-lg p-5 sm:mx-auto sm:my-12 sm:p-8";

  if (!me) {
    return (
      <section className={box}>
        <h1 className="text-xl font-semibold sm:text-3xl">You&apos;ve been invited to a team</h1>
        <p className="mt-2 text-[13px] text-ink/85 sm:mt-3 sm:text-lg">{event ? `For ${event.name}. ` : ""}Sign in with Google to join right away.</p>
        <button type="button" onClick={requestSignIn} className="btn-primary mt-5 sm:mt-6">
          <GoogleG className="size-4 shrink-0" />
          Continue with Google
        </button>
      </section>
    );
  }
  if (isPending) return <p className="wrap py-10 text-ink-muted">Loading…</p>;
  if (error || !invite) {
    return (
      <section className={box}>
        <h1 className="text-xl font-semibold sm:text-3xl">This invite link doesn&apos;t work</h1>
        <p className="mt-2 text-[13px] text-ink/85 sm:mt-3 sm:text-lg">Ask your team leader to send it again.</p>
        <Link to="/" className="btn-quiet mt-5 sm:mt-6">
          Go to the event
        </Link>
      </section>
    );
  }
  if (invite.members >= invite.teamSize) {
    return (
      <section className={box}>
        <h1 className="text-xl font-semibold sm:text-3xl">This invite link has expired</h1>
        <p className="mt-2 text-[13px] text-ink/85 sm:mt-3 sm:text-lg">
          <strong>{invite.teamName}</strong> already has all {invite.teamSize} members, so nobody else can join. You can start your own team
          instead.
        </p>
        <Link to="/register" className="btn-primary mt-5 sm:mt-6">
          Start your own team
        </Link>
      </section>
    );
  }
  return <Navigate to={`/register?join=${encodeURIComponent(normalized)}`} replace />;
}
