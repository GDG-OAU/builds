import { Navigate, useSearchParams } from "react-router";
import { useCurrentEvent } from "../lib/events";
import { safeNext } from "../lib/safeNext";
import { hasPermission, useMe } from "../lib/session";

/** Lands right after Google OAuth: sends admins straight to /admin and everyone else back where they started. */
export function AuthDone() {
  const [params] = useSearchParams();
  const { data: me, isPending: mePending } = useMe();
  const { data: event, isPending: eventPending } = useCurrentEvent();

  if (mePending || eventPending) {
    return (
      <div className="wrap py-16 text-center">
        <p className="font-mono text-sm text-ink-muted">Checking your account…</p>
      </div>
    );
  }

  if (me && hasPermission(me, "registration:read", event?.slug)) {
    return <Navigate to="/admin" replace />;
  }

  return <Navigate to={safeNext(params.get("next"))} replace />;
}
