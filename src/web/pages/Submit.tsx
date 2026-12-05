import { ArrowRight01Icon, ArrowUpRight01Icon, LockIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import type { EventDetail } from "../../shared/events";
import { SUBMISSION_MAX_BYTES, type TeamSubmission } from "../../shared/projects";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { GoogleG } from "../components/GoogleG";
import { Icon } from "../components/Icon";
import { ApiError, safeErrorMessage } from "../lib/api";
import { submissionScreenshotUrl, useCurrentEvent, useMySubmission, useSubmitProject } from "../lib/events";
import { formatDay, formatTime } from "../lib/format";
import { prepareImageUpload } from "../lib/image";
import { useMe } from "../lib/session";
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

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      {hint ? <span className="mt-0.5 block text-sm text-ink-muted">{hint}</span> : null}
      <span className="mt-2 block">{children}</span>
    </label>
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

async function prepareScreenshot(file: File): Promise<Blob | string> {
  return prepareImageUpload(file, SUBMISSION_MAX_BYTES);
}

function LockedSummary({ event, submission }: { event: EventDetail; submission: TeamSubmission }) {
  const partnerName = event.partnerSignup?.name ?? "the partner";
  const isFinal = Boolean(submission.finalizedAt);

  return (
    <div className="space-y-6">
      <div
        role="status"
        className={`flex flex-wrap items-center gap-2.5 border-2 border-ink px-4 py-3 text-sm font-bold ${
          isFinal ? "bg-ok-bg text-ok" : "bg-surface text-ink"
        }`}
      >
        <Icon icon={isFinal ? LockIcon : Tick02Icon} size={18} />
        {isFinal && submission.finalizedAt
          ? `Final submission locked on ${formatDay(submission.finalizedAt)}, ${formatTime(submission.finalizedAt)}. No further edits can be made.`
          : "Submissions are closed. Your saved submission is shown below."}
      </div>

      <Card step={isFinal ? "Final submission" : "Saved submission"} title={submission.projectName}>
        <dl className="space-y-5">
          <div>
            <dt className="font-mono text-xs font-bold tracking-wider text-ink-muted uppercase">1. About your project</dt>
            <dd className="mt-1.5 whitespace-pre-wrap text-ink">{submission.about}</dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold tracking-wider text-ink-muted uppercase">2. Why this project?</dt>
            <dd className="mt-1.5 whitespace-pre-wrap text-ink">{submission.why}</dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold tracking-wider text-ink-muted uppercase">3. How you used {partnerName}</dt>
            <dd className="mt-1.5 whitespace-pre-wrap text-ink">{submission.partnerIntegration}</dd>
          </div>

          <div className="grid gap-3 border-t-2 border-ink/10 pt-5 sm:grid-cols-2">
            <a
              href={submission.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-quiet justify-between text-left"
            >
              <span>Project link</span>
              <Icon icon={ArrowUpRight01Icon} size={17} />
            </a>
            <a
              href={submission.presentationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-quiet justify-between text-left"
            >
              <span>Project demo</span>
              <Icon icon={ArrowUpRight01Icon} size={17} />
            </a>
            {submission.githubUrl ? (
              <a
                href={submission.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-quiet justify-between text-left sm:col-span-2"
              >
                <span>GitHub repository</span>
                <Icon icon={ArrowUpRight01Icon} size={17} />
              </a>
            ) : null}
          </div>

          {submission.hasScreenshot ? (
            <div className="border-t-2 border-ink/10 pt-5">
              <dt className="font-mono text-xs font-bold tracking-wider text-ink-muted uppercase">Project screenshot</dt>
              <dd className="mt-2 overflow-hidden border-2 border-ink bg-surface">
                <img
                  src={submissionScreenshotUrl(event.slug, submission.updatedAt)}
                  alt={`${submission.projectName} screenshot`}
                  className="max-h-72 w-full object-contain"
                />
              </dd>
            </div>
          ) : null}
        </dl>
      </Card>
    </div>
  );
}

function SubmissionForm({
  event,
  teamName,
  existing,
}: {
  event: EventDetail;
  teamName: string;
  existing: TeamSubmission | null;
}) {
  const submit = useSubmitProject(event.slug);
  const formRef = useRef<HTMLFormElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmFinal, setConfirmFinal] = useState(false);
  const [submittingMode, setSubmittingMode] = useState<"draft" | "final" | null>(null);
  const partnerName = event.partnerSignup?.name ?? "the partner";
  const deadlineText = event.endsAt ? `${formatDay(event.endsAt)}, ${formatTime(event.endsAt)}` : null;

  async function buildFormData(finalize: boolean): Promise<FormData | null> {
    const el = formRef.current;
    if (!el) return null;
    setFileError(null);
    setSavedNotice(false);
    if (!el.reportValidity()) return null;

    const form = new FormData(el);
    const file = form.get("screenshot");
    if (file instanceof File && file.size > 0) {
      const prepared = await prepareScreenshot(file);
      if (typeof prepared === "string") {
        setFileError(prepared);
        return null;
      }
      form.set("screenshot", prepared, "screenshot.jpg");
    } else if (!existing) {
      setFileError("Add a screenshot of your project.");
      return null;
    } else {
      form.delete("screenshot");
    }
    form.set("finalize", finalize ? "true" : "false");
    return form;
  }

  async function onSaveDraft(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = await buildFormData(false);
    if (!form) return;
    setSubmittingMode("draft");
    submit.mutate(form, {
      onSuccess: () => setSavedNotice(true),
      onSettled: () => setSubmittingMode(null),
    });
  }

  function requestFinalSubmit() {
    const el = formRef.current;
    if (!el) return;
    setFileError(null);
    setSavedNotice(false);
    if (!el.reportValidity()) return;
    const file = new FormData(el).get("screenshot");
    if (!(file instanceof File && file.size > 0) && !existing) {
      setFileError("Add a screenshot of your project.");
      return;
    }
    setConfirmFinal(true);
  }

  async function onConfirmFinal() {
    const form = await buildFormData(true);
    if (!form) return;
    setSubmittingMode("final");
    try {
      await submit.mutateAsync(form);
    } catch {
      // Surfaced via submit.error
    } finally {
      setSubmittingMode(null);
    }
  }

  return (
    <div className="space-y-6">
      {savedNotice ? (
        <div role="status" className="flex items-center gap-2 border-2 border-ink bg-ok-bg px-4 py-3 text-sm font-bold text-ok">
          <Icon icon={Tick02Icon} size={18} />
          Draft saved for {teamName}. Keep editing until you&apos;re ready, then click Final submission to lock it in.
        </div>
      ) : null}

      {existing ? (
        <div className="border-2 border-ink bg-pastel-yellow/45 p-4 text-sm font-medium text-ink">
          <strong>Draft saved</strong> (last updated {formatDay(existing.updatedAt)}, {formatTime(existing.updatedAt)}). Any teammate on{" "}
          <b>{teamName}</b> can keep editing{deadlineText ? ` until ${deadlineText}` : ""}. Click <b>Final submission</b> when you&apos;re
          completely done.
        </div>
      ) : (
        <div className="border-2 border-ink/20 bg-surface p-4 text-sm font-medium text-ink-muted">
          Save a draft now and keep editing{deadlineText ? ` until ${deadlineText}` : ""}. Once you click <b>Final submission</b>, your
          entry is locked and cannot be edited again.
        </div>
      )}

      <Card step={existing ? "Editable draft" : "Start submission"} title={teamName}>
        <form ref={formRef} onSubmit={onSaveDraft} className="space-y-5">
          <Field label="Project name">
            <input
              name="projectName"
              required
              minLength={2}
              maxLength={80}
              defaultValue={existing?.projectName ?? ""}
              placeholder="e.g. CampusPay"
              className={input}
            />
          </Field>

          <Field label="1. About your project" hint="What did your team build?">
            <textarea
              name="about"
              required
              minLength={10}
              maxLength={1000}
              rows={3}
              defaultValue={existing?.about ?? ""}
              placeholder="Explain what your project does and how students use it."
              className={input}
            />
          </Field>

          <Field label="2. Why this project?" hint="Why does this problem matter on campus, and why is this solution worth building?">
            <textarea
              name="why"
              required
              minLength={10}
              maxLength={1000}
              rows={3}
              defaultValue={existing?.why ?? ""}
              placeholder="Describe the campus problem you saw and why your build solves it."
              className={input}
            />
          </Field>

          <Field label={`3. How you used ${partnerName}`} hint={`Walk us through your ${partnerName} API integration.`}>
            <textarea
              name="partnerIntegration"
              required
              minLength={10}
              maxLength={1000}
              rows={3}
              defaultValue={existing?.partnerIntegration ?? ""}
              placeholder={`Which ${partnerName} endpoints or payment flows did you integrate?`}
              className={input}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Project link" hint="Live demo or deployed URL (https://...).">
              <input
                name="liveUrl"
                type="url"
                required
                defaultValue={existing?.liveUrl ?? ""}
                placeholder="https://your-project.com"
                className={input}
              />
            </Field>

            <Field label="Project demo" hint="Demo video or walkthrough URL (https://...).">
              <input
                name="presentationUrl"
                type="url"
                required
                defaultValue={existing?.presentationUrl ?? ""}
                placeholder="https://youtu.be/... or https://loom.com/..."
                className={input}
              />
            </Field>
          </div>

          <Field label="GitHub repository (optional)" hint="Link to your source code if it's on GitHub.">
            <input
              name="githubUrl"
              type="url"
              defaultValue={existing?.githubUrl ?? ""}
              placeholder="https://github.com/your-team/project"
              className={input}
            />
          </Field>

          <div>
            <Field
              label="Project screenshot"
              hint={
                existing
                  ? "Optional when editing: PNG or JPG (auto-compressed under 1 MB) to replace the saved screenshot."
                  : "PNG or JPG showing your working product (auto-compressed under 1 MB)."
              }
            >
              <input
                name="screenshot"
                type="file"
                required={!existing}
                accept="image/png,image/jpeg"
                className={`${input} file:mr-3 file:rounded-full file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-ink`}
              />
            </Field>
            {fileError ? (
              <p role="alert" className="mt-2 text-bad">
                {fileError}
              </p>
            ) : null}
            {existing?.hasScreenshot ? (
              <div className="mt-3 overflow-hidden border-2 border-ink bg-surface">
                <img
                  src={submissionScreenshotUrl(event.slug, existing.updatedAt)}
                  alt={`${existing.projectName} screenshot`}
                  className="max-h-64 w-full object-contain"
                />
              </div>
            ) : null}
          </div>

          <div className="border-t-2 border-ink/10 pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="submit" disabled={submit.isPending} className="btn-quiet w-full sm:w-auto">
                {submittingMode === "draft" ? "Saving draft…" : existing ? "Save changes" : "Save draft"}
              </button>
              <button
                type="button"
                disabled={submit.isPending}
                onClick={requestFinalSubmit}
                className="btn-primary w-full sm:w-auto"
              >
                {submittingMode === "final" ? "Submitting…" : "Final submission"}
                <Icon icon={ArrowRight01Icon} size={18} />
              </button>
            </div>
            <p className="mt-2.5 text-xs text-ink-muted">
              <strong>Save draft</strong> lets your team keep editing. <strong>Final submission</strong> locks your project for judging.
            </p>
            <ErrorText error={submit.error} />
          </div>
        </form>
      </Card>

      <ConfirmDialog
        open={confirmFinal}
        title="Lock final submission?"
        description="Are you sure you want to make your final submission? Once submitted, nobody on your team can edit it again."
        confirmLabel="Yes, submit final project"
        cancelLabel="Not yet"
        busyLabel="Locking submission…"
        busy={submit.isPending}
        onClose={() => setConfirmFinal(false)}
        onConfirm={onConfirmFinal}
      />
    </div>
  );
}

function SubmitFlow({ event }: { event: EventDetail }) {
  const { data: me, isPending: meLoading } = useMe();
  const { data, isPending, error } = useMySubmission(event.slug, Boolean(me));
  const requestSignIn = useRequestSignIn();

  if (meLoading) return <p className="text-ink-muted">Loading…</p>;
  if (!me) {
    return (
      <Card step="Step 1" title="Sign in with Google">
        <p className="text-lg">Sign in with your Google account to submit your team&apos;s project.</p>
        <button type="button" onClick={requestSignIn} className="btn-primary mt-5">
          <GoogleG className="size-4 shrink-0" />
          Continue with Google
        </button>
      </Card>
    );
  }
  if (isPending) return <p className="text-ink-muted">Loading…</p>;
  if (error || !data) return <ErrorText error={error} />;

  if (data.reason === "not_in_team") {
    return (
      <Card title="Join a team first">
        <p className="text-lg">Only complete teams of {event.teamSize} can submit a project.</p>
        <Link to="/register" className="btn-primary mt-5">
          Go to registration
          <Icon icon={ArrowRight01Icon} size={18} />
        </Link>
      </Card>
    );
  }

  if (data.reason === "team_not_full") {
    return (
      <Card title={`${data.teamName ?? "Your team"} isn't full yet`}>
        <p className="text-lg">Invite your remaining teammates so your team has all {event.teamSize} builders, then come back here to submit.</p>
        <Link to="/register" className="btn-primary mt-5">
          Go to your team
          <Icon icon={ArrowRight01Icon} size={18} />
        </Link>
      </Card>
    );
  }

  if (data.submission && (data.submission.finalizedAt || !data.canSubmit)) {
    return <LockedSummary event={event} submission={data.submission} />;
  }

  if (!data.canSubmit) {
    return (
      <Card title="Submissions are closed">
        <p className="text-lg">The submission window for {event.name} has closed.</p>
      </Card>
    );
  }

  return <SubmissionForm event={event} teamName={data.teamName ?? ""} existing={data.submission} />;
}

export function Submit() {
  const { data: event, isPending, error } = useCurrentEvent();
  const { data: me } = useMe();
  const { data: mySub } = useMySubmission(event?.slug ?? "", Boolean(me) && Boolean(event));

  if (isPending) return <p className="wrap py-10 text-ink-muted">Loading…</p>;
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  if (error || !event) {
    return <p className="wrap py-10 text-bad">{safeErrorMessage(error)}</p>;
  }

  return (
    <div className="min-h-screen bg-surface py-10 sm:py-14">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="space-y-7 border-2 border-ink bg-white p-6 shadow-gdg sm:p-10">
          <div className="border-b-2 border-ink/10 pb-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-block border-2 border-ink bg-pastel-green px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase">
                {event.name}
              </span>
              {mySub?.teamName ? (
                <span className="inline-block border-2 border-ink bg-pastel-yellow px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase">
                  Team: {mySub.teamName}
                </span>
              ) : null}
              {mySub?.submission?.finalizedAt ? (
                <span className="inline-block border-2 border-ink bg-ok-bg px-3 py-1 font-mono text-xs font-bold tracking-wider text-ok uppercase">
                  Finalized
                </span>
              ) : mySub?.submission ? (
                <span className="inline-block border-2 border-ink bg-pastel-blue px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase">
                  Draft
                </span>
              ) : null}
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Project submission</h1>
          </div>
          <SubmitFlow event={event} />
        </div>
      </div>
    </div>
  );
}
