import { z } from "zod";

/** Project submission shapes shared by the API and web app. Server validates again. */

export const SUBMISSION_MAX_BYTES = 1024 * 1024;

const httpsUrl = z.url({ protocol: /^https$/ }).max(500);
const optionalHttpsUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .pipe(httpsUrl.nullable());

export const submissionSchema = z.object({
  projectName: z.string().trim().min(2).max(80),
  about: z.string().trim().min(10).max(1000),
  why: z.string().trim().min(10).max(1000),
  partnerIntegration: z.string().trim().min(10).max(1000),
  liveUrl: httpsUrl,
  presentationUrl: httpsUrl,
  githubUrl: optionalHttpsUrl.default(null),
});

export type SubmissionInput = z.infer<typeof submissionSchema>;

export type TeamSubmission = {
  id: string;
  teamId: string;
  teamName: string;
  projectName: string;
  about: string;
  why: string;
  partnerIntegration: string;
  liveUrl: string;
  presentationUrl: string;
  githubUrl: string | null;
  hasScreenshot: boolean;
  finalizedAt: string | null;
  submittedAt: string;
  updatedAt: string;
};

export type MySubmissionResponse = {
  submission: TeamSubmission | null;
  teamName: string | null;
  canSubmit: boolean;
  reason: "not_in_team" | "team_not_full" | "submissions_closed" | "already_finalized" | null;
  /**
   * Set while an organizer has rejected a member's signup screenshot: drafts still save, the final submission waits.
   * `you` is true when it's the caller's own screenshot; `others` names the teammates.
   */
  onHold: { you: boolean; others: string[] } | null;
};

export type AdminTeamMember = {
  id: string;
  userId: string;
  fullName: string;
  googleEmail: string;
  phone: string;
  partnerEmail: string;
  isLeader: boolean;
  proofStatus: "pending" | "approved" | "rejected";
  hasProof: boolean;
  /** Which screenshot this member has now. Send it back when reviewing. */
  proofVersion: string | null;
};

export type AdminTeamOverview = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
  isFull: boolean;
  members: AdminTeamMember[];
  submission: TeamSubmission | null;
};

export type AdminOverviewStats = {
  participants: number;
  teams: number;
  fullTeams: number;
  submittedTeams: number;
  finalizedTeams: number;
  pendingProofs: number;
};

export type AdminTeamsResponse = {
  stats: AdminOverviewStats;
  teams: AdminTeamOverview[];
};
