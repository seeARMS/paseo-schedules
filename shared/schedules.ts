import { defineRpc, defineSettings } from "@getpaseo/plugin"
import { z } from "zod"

export const scheduleIdSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/, "Invalid schedule ID")

export const runSchema = z.object({
  id: z.string(),
  scheduledFor: z.string().nullable(),
  startedAt: z.string().nullable(),
  endedAt: z.string().nullable(),
  status: z.string(),
  agentId: z.string().nullable(),
  workspaceId: z.string().nullable(),
  output: z.string().nullable(),
  error: z.string().nullable(),
})
export type ScheduleRun = z.infer<typeof runSchema>

export const scheduleSchema = z.object({
  id: z.string(),
  name: z.string(),
  prompt: z.string(),
  cadence: z.string(),
  target: z.string(),
  cwd: z.string().nullable(),
  status: z.string(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
  nextRunAt: z.string().nullable(),
  lastRunAt: z.string().nullable(),
  pausedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  maxRuns: z.number().nullable(),
  runs: z.array(runSchema),
})
export type Schedule = z.infer<typeof scheduleSchema>

export const listSchedules = defineRpc({
  name: "schedules.list",
  input: z.object({}),
  output: z.object({ schedules: z.array(scheduleSchema) }),
})

export const scheduleAction = defineRpc({
  name: "schedules.action",
  input: z.object({
    id: scheduleIdSchema,
    action: z.enum(["pause", "resume", "run-once"]),
  }),
  output: z.object({ ok: z.literal(true) }),
})

/** Tags per schedule ID, stored on the host so every device sees the same tags. */
export const tagSettings = defineSettings({
  id: "tags",
  scope: "host",
  version: 1,
  schema: z.object({
    tags: z.record(z.string(), z.array(z.string())).default({}),
  }),
})
