import { Cancel01Icon, Shield01Icon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { signInWithGoogle } from "../lib/session";
import { SignInContext } from "../lib/signInContext";
import { GoogleG } from "./GoogleG";
import { Icon } from "./Icon";

/**
 * Gates every sign-in button behind an explicit Privacy Policy agreement modal.
 * Users must check the consent box before Google sign-in can start.
 */
export function SignInProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestSignIn = useCallback(() => {
    setAgreed(false);
    setError(null);
    setSigningIn(false);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    if (signingIn) return;
    dialogRef.current?.close();
    setOpen(false);
  }, [signingIn]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function onContinue() {
    if (!agreed || signingIn) return;
    setError(null);
    setSigningIn(true);
    const err = await signInWithGoogle();
    if (err) {
      setError(err);
      setSigningIn(false);
    }
  }

  return (
    <SignInContext.Provider value={{ requestSignIn }}>
      {children}

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          if (signingIn) {
            e.preventDefault();
            return;
          }
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
        aria-labelledby="consent-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md bg-transparent p-0 text-ink backdrop:bg-ink/60"
      >
        <div className="panel rounded-2xl p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-pastel-yellow px-3 py-0.5 font-mono text-[11px] font-bold tracking-wider uppercase">
                <Icon icon={Shield01Icon} size={14} />
                Privacy Policy
              </span>
              <h2 id="consent-dialog-title" className="mt-2.5 text-xl font-bold tracking-tight sm:text-2xl">
                Agree before you sign in
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              disabled={signingIn}
              aria-label="Close"
              className="grid size-11 shrink-0 cursor-pointer place-items-center border-2 border-transparent text-ink-muted hover:border-ink hover:bg-surface hover:text-ink"
            >
              <Icon icon={Cancel01Icon} size={18} />
            </button>
          </div>

          <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink/85">
            <p>
              To create your account and join the hackathon, we collect your Google name, email, and profile photo, plus the registration
              details, team info, and screenshots you submit.
            </p>
            <p>
              <strong>Ideas are non-confidential:</strong> the event provider, judges, or anyone else may independently build on or use
              ideas shared during the hackathon.
            </p>
            <p>
              Read the full{" "}
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-link underline underline-offset-4 hover:text-ink"
              >
                Privacy Policy
              </a>
              .
            </p>
          </div>

          <label className="mt-5 flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-2 border-ink bg-pastel-yellow/45 p-3.5">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-gdg-blue"
            />
            <span className="text-xs leading-snug font-bold text-ink sm:text-sm">
              I have read and agree to the Privacy Policy, including that hackathon ideas are non-confidential and can be used by the
              provider or anyone.
            </span>
          </label>

          {error ? (
            <p role="alert" className="mt-3 text-sm font-medium text-bad">
              {error}
            </p>
          ) : null}

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} disabled={signingIn} className="btn-quiet w-full sm:w-auto">
              Cancel
            </button>
            <button
              type="button"
              disabled={!agreed || signingIn}
              onClick={() => void onContinue()}
              className="btn-primary w-full sm:w-auto"
            >
              <GoogleG className="size-4 shrink-0" />
              <span>{signingIn ? "Signing in…" : "Continue with Google"}</span>
            </button>
          </div>
        </div>
      </dialog>
    </SignInContext.Provider>
  );
}
