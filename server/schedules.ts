import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"
import type { RpcInput } from "@getpaseo/plugin"
import { z } from "zod"
import {
  type Schedule,
  type scheduleAction,
  runSchema,
  scheduleIdSchema,
} from "../shared/schedules"

const execFileAsync = promisify(execFile)

// The plugin SDK has no schedule API yet, so read schedules through the CLI
// that ships with the app. PASEO_BIN overrides the lookup.
function paseoBin() {
  const candidates = [
    process.env.PASEO_BIN,
    "/Applications/Paseo.app/Contents/Resources/bin/paseo",
    join(homedir(), ".local/bin/paseo"),
  ]
  return candidates.find((path) => path && existsSync(path)) ?? "paseo"
}

async function cli(args: string[]): Promise<unknown> {
  const home = process.env.PASEO_HOME
  const { stdout } = await execFileAsync(
    paseoBin(),
    [...args, ...(home ? ["--home", home] : []), "--json"],
    { maxBuffer: 64 * 1024 * 1024, timeout: 30_000 }
  )
  return JSON.parse(stdout)
}

const listEntry = z.object({
  id: scheduleIdSchema,
  name: z.string().nullish(),
  cadence: z.string().nullish(),
  target: z.string().nullish(),
})

const nullableString = z
  .string()
  .nullish()
  .transform((v) => v ?? null)

const inspected = z.object({
  id: z.string(),
  name: z.string().nullish(),
  prompt: z.string().nullish(),
  target: z
    .object({
      config: z.object({ cwd: z.string().nullish() }).partial().nullish(),
    })
    .partial()
    .nullish(),
  status: z.string(),
  createdAt: nullableString,
  updatedAt: nullableString,
  nextRunAt: nullableString,
  lastRunAt: nullableString,
  pausedAt: nullableString,
  expiresAt: nullableString,
  maxRuns: z.number().nullish(),
  runs: z
    .array(
      z.object({
        id: z.string(),
        scheduledFor: nullableString,
        startedAt: nullableString,
        endedAt: nullableString,
        status: z.string(),
        agentId: nullableString,
        workspaceId: nullableString,
        output: nullableString,
        error: nullableString,
      })
    )
    .nullish(),
})

export async function readSchedules(): Promise<{ schedules: Schedule[] }> {
  const entries = z.array(listEntry).parse(await cli(["schedule", "ls"]))
  const schedules = await Promise.all(
    entries.map(async (entry): Promise<Schedule> => {
      const detail = inspected.parse(
        await cli(["schedule", "inspect", entry.id])
      )
      return {
        id: detail.id,
        name: detail.name ?? entry.name ?? detail.id,
        prompt: detail.prompt ?? "",
        cadence: entry.cadence ?? "",
        target: entry.target ?? "",
        cwd: detail.target?.config?.cwd ?? null,
        status: detail.status,
        createdAt: detail.createdAt,
        updatedAt: detail.updatedAt,
        nextRunAt: detail.nextRunAt,
        lastRunAt: detail.lastRunAt,
        pausedAt: detail.pausedAt,
        expiresAt: detail.expiresAt,
        maxRuns: detail.maxRuns ?? null,
        runs: z.array(runSchema).parse(detail.runs ?? []),
      }
    })
  )
  return { schedules }
}

export async function runScheduleAction({
  id,
  action,
}: RpcInput<typeof scheduleAction>): Promise<{ ok: true }> {
  await cli(["schedule", action, id])
  return { ok: true }
}
