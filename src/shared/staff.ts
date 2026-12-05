import { z } from "zod";
import { EVENT_ROLES, GLOBAL_ROLES } from "./access";

export const grantRoleSchema = z.object({
  email: z.email().trim().toLowerCase().max(120),
  role: z.enum([...GLOBAL_ROLES, ...EVENT_ROLES]),
});

export const revokeRoleSchema = z.object({
  userId: z.string().min(1).max(64),
  role: z.enum([...GLOBAL_ROLES, ...EVENT_ROLES]),
});

export const revokePendingRoleSchema = z.object({
  email: z.email().trim().toLowerCase().max(120),
  role: z.enum([...GLOBAL_ROLES, ...EVENT_ROLES]),
});
