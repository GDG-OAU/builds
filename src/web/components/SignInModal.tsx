import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { signInWithGoogle } from "../lib/session";
import { SignInContext } from "../lib/signInContext";
import { GoogleG } from "./GoogleG";
import { Icon } from "./Icon";

/**
 * Every sign-in button opens this short notice first: signing in means agreeing to the Privacy Policy.
 * No checkbox, so there is no consent record to store.
 */
export function SignInProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestSignIn = useCallback(() => {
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
    if (signingIn) return;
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
        <div className="panel rounded-2xl p-4 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <h2 id="consent-dialog-title" className="text-lg font-bold tracking-tight sm:text-2xl">
              Sign in with Google
            </h2>
            <button
              type="button"
              onClick={close}
              disabled={signingIn}
              aria-label="Close"
              className="grid size-9 shrink-0 cursor-pointer sm:size-11 place-items-center border-2 border-transparent text-ink-muted hover:border-ink hover:bg-surface hover:text-ink"
            >
              <Icon icon={Cancel01Icon} size={18} />
            </button>
          </div>

          <p className="mt-2 text-[13px] leading-relaxed text-ink/85 sm:mt-3 sm:text-sm">
            By signing in, you agree to our{" "}
            <a
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold whitespace-nowrap text-link underline underline-offset-4 hover:text-ink"
            >
              Privacy Policy
            </a>
            .
          </p>

          {error ? (
            <p role="alert" className="mt-3 text-sm font-medium text-bad">
              {error}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col-reverse gap-2 sm:mt-5 sm:flex-row sm:justify-end sm:gap-3">
            <button type="button" onClick={close} disabled={signingIn} className="btn-quiet w-full sm:w-auto">
              Cancel
            </button>
            <button
              type="button"
              disabled={signingIn}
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
