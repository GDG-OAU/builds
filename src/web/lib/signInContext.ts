import { createContext, useContext } from "react";

export type SignInContextValue = {
  requestSignIn: () => void;
};

export const SignInContext = createContext<SignInContextValue | null>(null);

export function useRequestSignIn(): () => void {
  const ctx = useContext(SignInContext);
  if (!ctx) throw new Error("useRequestSignIn must be used inside SignInProvider");
  return ctx.requestSignIn;
}
