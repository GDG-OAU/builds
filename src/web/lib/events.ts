import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EventDetail } from "../../shared/events";
import type { MySubmissionResponse, TeamSubmission } from "../../shared/projects";
import type { InvitePreview, MyRegistration, RegistrationStats } from "../../shared/registrations";
import { api, ApiError } from "./api";

const base = (slug: string) => `/events/${encodeURIComponent(slug)}`;
const noRetryOn404 = (count: number, err: unknown) => !(err instanceof ApiError && err.status === 404) && count < 2;

/** The event the site is about right now. Every page uses this; there are no per-event URLs. */
export function useCurrentEvent() {
  return useQuery({
    queryKey: ["event", "current"],
    queryFn: () => api<{ event: EventDetail }>("/events/current").then((r) => r.event),
    staleTime: 5 * 60_000,
    retry: noRetryOn404,
  });
}

export function useStats(slug: string) {
  return useQuery({
    queryKey: ["stats", slug],
    queryFn: () => api<{ stats: RegistrationStats }>(`${base(slug)}/registration/stats`).then((r) => r.stats),
    staleTime: 60_000,
  });
}

export function useMyRegistration(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: ["registration", slug],
    queryFn: () => api<{ registration: MyRegistration }>(`${base(slug)}/registration`).then((r) => r.registration),
    enabled,
  });
}

export function useInvite(slug: string, code: string, enabled: boolean) {
  return useQuery({
    queryKey: ["invite", slug, code],
    queryFn: () => api<{ invite: InvitePreview }>(`${base(slug)}/registration/invite/${encodeURIComponent(code)}`).then((r) => r.invite),
    enabled,
    retry: noRetryOn404,
  });
}

/** Every registration change refreshes the person's status and the public counts. */
function useRegistrationAction<T>(slug: string, path: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: T) =>
      api(`${base(slug)}/registration${path}`, { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body) }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["registration", slug] });
      void client.invalidateQueries({ queryKey: ["stats", slug] });
      // A new screenshot can lift the hold on the team's final submission.
      void client.invalidateQueries({ queryKey: ["submission", slug] });
    },
  });
}

export const useRegister = (slug: string) => useRegistrationAction<FormData>(slug, "");
export const useReplaceProof = (slug: string) => useRegistrationAction<FormData>(slug, "/proof");
export const useCreateTeam = (slug: string) => useRegistrationAction<{ name: string }>(slug, "/team");
export const useJoinTeam = (slug: string) => useRegistrationAction<{ code: string }>(slug, "/join");

/** Optimistically clears the team immediately on Leave / Delete so the UI feels instant, rolling back on error. */
export function useLeaveTeam(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, never>) => api(`${base(slug)}/registration/leave`, { method: "POST", body: JSON.stringify(body) }),
    onMutate: async () => {
      await client.cancelQueries({ queryKey: ["registration", slug] });
      const prev = client.getQueryData<MyRegistration>(["registration", slug]);
      client.setQueryData<MyRegistration>(["registration", slug], (cur) => (cur ? { ...cur, team: null } : cur));
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) client.setQueryData(["registration", slug], ctx.prev);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["registration", slug] });
      void client.invalidateQueries({ queryKey: ["stats", slug] });
    },
  });
}

export function useMySubmission(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: ["submission", slug],
    queryFn: () => api<MySubmissionResponse>(`${base(slug)}/submission`),
    enabled,
  });
}

export function useSubmitProject(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: FormData) => api<{ submission: TeamSubmission }>(`${base(slug)}/submission`, { method: "POST", body }),
    // Write the returned submission straight into cache so the UI updates without waiting for a second GET.
    onSuccess: ({ submission }) => {
      client.setQueryData<MySubmissionResponse>(["submission", slug], (cur) =>
        cur
          ? {
              ...cur,
              submission,
              canSubmit: submission.finalizedAt ? false : cur.canSubmit,
              reason: submission.finalizedAt ? "already_finalized" : cur.reason,
            }
          : cur,
      );
    },
  });
}

export const submissionScreenshotUrl = (slug: string, cacheKey?: string) =>
  `/api${base(slug)}/submission/screenshot${cacheKey ? `?v=${encodeURIComponent(cacheKey)}` : ""}`;
