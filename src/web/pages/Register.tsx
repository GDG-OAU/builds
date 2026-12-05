import { ArrowRight01Icon, ArrowUpRight01Icon, Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import type { EventDetail } from "../../shared/events";
import { PROOF_MAX_BYTES, type MyTeam } from "../../shared/registrations";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { GoogleG } from "../components/GoogleG";
import { Icon } from "../components/Icon";
import { ApiError, safeErrorMessage } from "../lib/api";
import { useCreateTeam, useCurrentEvent, useInvite, useJoinTeam, useLeaveTeam, useMyRegistration, useRegister } from "../lib/events";
import { prepareImageUpload } from "../lib/image";
import { useMe, type Me } from "../lib/session";
import { useRequestSignIn } from "../lib/signInContext";
import { NotFound } from "./NotFound";

const input = "field";

function Card({ step, title, children }: { step?: string; title: string; children: ReactNode }) {
  return (
    <section className="panel p-5 sm:p-7">
      {step ? <p className="font-mono text-sm text-link">{step}</p> : null}
      <h2 className="mt-1 text-2xl font-medium">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-3 text-bad">
      {safeErrorMessage(error)}
    </p>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex h-full flex-col justify-between">
      <span>
        <span className="block font-medium">{label}</span>
        {hint ? <span className="mt-0.5 block text-sm text-ink-muted">{hint}</span> : null}
      </span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

/** Validates PNG/JPG and compresses under 1 MB on-device before upload. */
async function prepareProof(file: File): Promise<Blob | string> {
  return prepareImageUpload(file, PROOF_MAX_BYTES);
}

function DetailsForm({ event, me, joinCode }: { event: EventDetail; me: Me; joinCode: string }) {
  const register = useRegister(event.slug);
  const join = useJoinTeam(event.slug);
  const partner = event.partnerSignup;
  const [openedPartner, setOpenedPartner] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProofError(null);
    const form = new FormData(e.currentTarget);
    const file = form.get("proof");
    if (partner) {
      const prepared = file instanceof File && file.size > 0 ? await prepareProof(file) : null;
      if (typeof prepared === "string" || !prepared) {
        setProofError(prepared ?? "Add a screenshot of your account.");
        return;
      }
      form.set("proof", prepared, "proof.jpg");
    } else {
      form.delete("proof");
    }
    register.mutate(form, {
      onSuccess: () => {
        if (joinCode) join.mutate({ code: joinCode });
      },
    });
  }

  return (
    <div className="space-y-6">
      {partner ? (
        <Card step="Step 2" title={`Create your ${partner.name} account`}>
          <p className="text-lg">
            You&apos;ll build with the {partner.name} API, so every team member needs an account. Use this link so your signup counts for the
            hackathon.
          </p>
          <a
            href={partner.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpenedPartner(true)}
            className="btn-amber mt-5"
          >
            Sign up on {partner.name}
            <Icon icon={ArrowUpRight01Icon} />
          </a>
          {openedPartner ? <p className="mt-3 text-sm text-ink-muted">Opened in a new tab. Come back here when you&apos;re done.</p> : null}
        </Card>
      ) : null}

      <Card step={partner ? "Step 3" : "Step 2"} title="Your details">
        <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name">
            <input name="fullName" required minLength={3} maxLength={80} defaultValue={me.name} autoComplete="name" className={input} />
          </Field>
          <Field label="Phone number" hint="WhatsApp number preferred.">
            <input name="phone" required type="tel" inputMode="tel" placeholder="0803 123 4567" autoComplete="tel" className={input} />
          </Field>
          {partner ? (
            <>
              <div className="sm:col-span-2">
                <Field label={`Email you used on ${partner.name}`} hint="Organizers use this to match your signup.">
                  <input name="partnerEmail" required type="email" defaultValue={me.email} autoComplete="email" className={input} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field
                  label={`Screenshot of your ${partner.name} account`}
                  hint="PNG or JPG showing your account email. Files over 1 MB are compressed automatically."
                >
                  <input
                    name="proof"
                    type="file"
                    required
                    accept="image/png,image/jpeg"
                    className={`${input} file:mr-3 file:rounded-full file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-ink`}
                  />
                </Field>
                {proofError ? (
                  <p role="alert" className="mt-2 text-bad">
                    {proofError}
                  </p>
                ) : null}
              </div>
              <label className="flex items-start gap-3 sm:col-span-2">
                <input type="checkbox" name="confirmedPartnerSignup" value="true" required className="mt-1 size-5 accent-gdg-blue" />
                <span>I&apos;ve created my {partner.name} account with the link above.</span>
              </label>
            </>
          ) : (
            <input type="hidden" name="partnerEmail" value={me.email} />
          )}
          <div className="sm:col-span-2">
            <button type="submit" disabled={register.isPending || join.isPending} className="btn-primary">
              {register.isPending || join.isPending ? "Saving…" : joinCode ? "Register and join team" : "Register"}
            </button>
            <ErrorText error={register.error ?? join.error} />
          </div>
        </form>
      </Card>
    </div>
  );
}

/** Auto-joins when arriving via an invite URL after registering, otherwise lets the user start a team. */
function StartTeam({ event, joinCode }: { event: EventDetail; joinCode: string }) {
  const create = useCreateTeam(event.slug);
  const join = useJoinTeam(event.slug);
  const triedJoin = useRef(false);

  useEffect(() => {
    if (!joinCode || triedJoin.current) return;
    triedJoin.current = true;
    join.mutate({ code: joinCode });
  }, [joinCode, join]);

  if (joinCode && join.isPending) {
    return (
      <Card title="Joining your team…">
        <p className="text-ink-muted">Adding you to your leader&apos;s team now.</p>
      </Card>
    );
  }

  return (
    <Card step="Step 4" title="Start a team">
      {joinCode && join.error ? (
        <div className="mb-5 border-2 border-bad bg-bad-bg p-4 text-sm font-medium text-bad">
          {join.error instanceof ApiError ? join.error.message : "That invite link didn't work."} You can start your own team below.
        </div>
      ) : null}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate({ name: String(new FormData(e.currentTarget).get("name") ?? "") });
        }}
      >
        <Field label="Team name" hint={`Next, you'll get an invite link to add ${event.teamSize - 1} teammates.`}>
          <input name="name" required minLength={2} maxLength={40} placeholder="e.g. Team Oduduwa" className={input} />
        </Field>
        <button type="submit" disabled={create.isPending} className="btn-primary mt-5 w-full sm:w-auto">
          {create.isPending ? "Creating…" : "Create team"}
          <Icon icon={ArrowRight01Icon} size={18} />
        </button>
        <ErrorText error={create.error} />
      </form>
      <p className="mt-4 text-sm text-ink-muted">
        Joining a friend&apos;s team instead? Just open the invite URL they send you.
      </p>
    </Card>
  );
}

function TeamCard({ event, team }: { event: EventDetail; team: MyTeam }) {
  const leave = useLeaveTeam(event.slug);
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const link = `${window.location.origin}/join/${team.inviteCode}`;
  const empty = Math.max(0, event.teamSize - team.members.length);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Card step={team.isFull ? "Team complete" : "Add your teammates"} title={team.name}>
      <p className={`inline-block rounded-full border-2 border-ink px-4 py-1.5 text-sm font-bold ${team.isFull ? "bg-ok-bg text-ok" : "bg-wait-bg text-wait"}`}>
        {team.isFull
          ? `All ${event.teamSize} members joined. Your team is complete.`
          : `${team.members.length} of ${event.teamSize} joined. Add ${empty} more ${empty === 1 ? "teammate" : "teammates"}.`}
      </p>

      <ul className="mt-6 space-y-3">
        {team.members.map((m) => (
          <li key={m.name} className="flex flex-wrap items-center gap-3 border-2 border-ink/15 bg-surface/40 px-4 py-3">
            {m.image ? (
              <img src={m.image} alt="" referrerPolicy="no-referrer" className="size-10 rounded-full border-2 border-ink" />
            ) : (
              <span className="grid size-10 place-items-center rounded-full border-2 border-ink bg-pastel-blue font-bold">
                {m.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="font-bold">{m.name}</span>
            {m.isLeader ? <span className="font-mono text-xs font-bold text-ink-muted uppercase">leader</span> : null}
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <li key={`empty-${i}`} className="flex items-center gap-3 border-2 border-dashed border-ink/30 px-4 py-3 text-ink-muted">
            <span className="size-10 rounded-full border-2 border-dashed border-ink/40" />
            Waiting for teammate {team.members.length + i + 1} of {event.teamSize}
          </li>
        ))}
      </ul>

      {team.isFull ? (
        <div className="mt-6 space-y-4">
          <p className="border-2 border-ink/20 bg-surface px-4 py-3 text-sm font-medium text-ink-muted">
            Your invite link has expired because all {event.teamSize} spots are filled. Nobody else can join this team.
          </p>
          <Link to="/submit" className="btn-primary w-full sm:w-auto">
            Submit your project
            <Icon icon={ArrowRight01Icon} size={18} />
          </Link>
        </div>
      ) : (
        <div className="mt-6 border-2 border-ink bg-pastel-yellow/45 p-4 sm:p-5">
          <p className="font-bold text-ink">Share this invite URL with your {empty === 1 ? "teammate" : `${empty} teammates`}</p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <code className="flex min-h-12 flex-1 items-center truncate border-2 border-ink bg-white px-4 py-2.5 font-mono text-sm">
              {link}
            </code>
            <button type="button" onClick={() => void copy()} className="btn-quiet w-full sm:w-auto">
              <Icon icon={copied ? Tick02Icon : Copy01Icon} />
              {copied ? "Copied!" : "Copy link"}
            </button>
          </div>
          <p className="mt-2.5 text-sm text-ink-muted">
            They open the link, sign in, complete their details and join immediately. Once {event.teamSize - 1} teammates join, this link
            expires automatically.
          </p>
        </div>
      )}

      {!team.isLeader || team.members.length === 1 ? (
        <div className="mt-8 border-t border-ink/15 pt-4">
          <button
            type="button"
            disabled={leave.isPending}
            onClick={() => setConfirmLeave(true)}
            className="cursor-pointer text-sm font-medium text-bad hover:underline"
          >
            {team.isLeader ? "Delete team" : "Leave team"}
          </button>
          <ErrorText error={leave.error} />
          <ConfirmDialog
            open={confirmLeave}
            title={team.isLeader ? "Delete team?" : "Leave team?"}
            description={
              team.isLeader
                ? "Are you sure you want to delete this team? Your invite link will stop working."
                : "Are you sure you want to leave this team?"
            }
            confirmLabel={team.isLeader ? "Yes, delete team" : "Yes, leave team"}
            busyLabel={team.isLeader ? "Deleting…" : "Leaving…"}
            busy={leave.isPending}
            tone="danger"
            onClose={() => setConfirmLeave(false)}
            onConfirm={async () => {
              try {
                await leave.mutateAsync({});
              } catch {
                // Surfaced via leave.error
              }
            }}
          />
        </div>
      ) : null}
    </Card>
  );
}

function Flow({ event, joinCode }: { event: EventDetail; joinCode: string }) {
  const { data: me, isPending: meLoading } = useMe();
  const { data: reg, isPending: regLoading, error } = useMyRegistration(event.slug, Boolean(me));
  const requestSignIn = useRequestSignIn();

  if (meLoading) return <p className="text-ink-muted">Loading…</p>;
  if (!me) {
    return (
      <Card step="Step 1" title="Sign in with Google">
        <p className="text-lg">We use your Google account so nobody can register in your name.</p>
        <button type="button" onClick={requestSignIn} className="btn-primary mt-5">
          <GoogleG className="size-4 shrink-0" />
          Continue with Google
        </button>
        <p className="mt-4 text-xs text-ink-muted">
          By signing in, you agree to our{" "}
          <Link to="/privacy" className="font-bold text-ink underline underline-offset-4 hover:text-link">
            Privacy Policy
          </Link>
          .
        </p>
      </Card>
    );
  }
  if (regLoading) return <p className="text-ink-muted">Loading…</p>;
  if (error || !reg) return <ErrorText error={error} />;
  if (reg.team) return <TeamCard event={event} team={reg.team} />;
  if (!event.registrationOpen) return <Card title="Registration is closed">Check the event page for what&apos;s next.</Card>;
  if (!reg.registered) return <DetailsForm event={event} me={me} joinCode={joinCode} />;
  return (
    <div className="mt-6">
      <StartTeam event={event} joinCode={joinCode} />
    </div>
  );
}

export function Register() {
  const { data: event, isPending, error } = useCurrentEvent();
  const { data: me } = useMe();
  const [params] = useSearchParams();
  const joinCode = (params.get("join") ?? "").trim().toUpperCase();
  const { data: reg } = useMyRegistration(event?.slug ?? "", Boolean(me) && Boolean(event));
  const { data: invite } = useInvite(event?.slug ?? "", joinCode, Boolean(me) && Boolean(event) && joinCode !== "" && !reg?.team);

  if (isPending) return <p className="wrap py-10 text-ink-muted">Loading…</p>;
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  if (error || !event) return <p className="wrap py-10 text-bad">{safeErrorMessage(error)}</p>;

  return (
    <div className="min-h-screen bg-surface py-10 sm:py-14">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="space-y-7 border-2 border-ink bg-white p-6 shadow-gdg sm:p-10">
          <div className="border-b-2 border-ink/10 pb-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-block border-2 border-ink bg-pastel-green px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase">
                {event.name}
              </span>
              {reg?.team ? (
                <span className="inline-block border-2 border-ink bg-pastel-yellow px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase">
                  {reg.team.isFull ? "Team complete" : "Your team"}
                </span>
              ) : invite ? (
                <span className="inline-block border-2 border-ink bg-pastel-blue px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase">
                  Joining: {invite.teamName}
                </span>
              ) : null}
            </div>
            <h1 className="text-3xl font-bold tracking-tight">{reg?.team ? reg.team.name : "Your registration"}</h1>
          </div>
          <Flow event={event} joinCode={joinCode} />
        </div>
      </div>
    </div>
  );
}
