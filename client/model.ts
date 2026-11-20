import type { Schedule, ScheduleRun } from "../shared/schedules"

export type StatusFilter = "all" | "active" | "paused" | "ended"
export type SortKey = "next" | "last" | "name" | "created" | "runs" | "failures"

export const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "ended", label: "Ended" },
]

export const SORTS: { key: SortKey; label: string }[] = [
  { key: "next", label: "Next run" },
  { key: "last", label: "Last run" },
  { key: "name", label: "Name" },
  { key: "created", label: "Created" },
  { key: "runs", label: "Most runs" },
  { key: "failures", label: "Failures" },
]

export function sortLabel(key: SortKey) {
  return SORTS.find((s) => s.key === key)?.label ?? key
}

export function statusGroup(status: string): Exclude<StatusFilter, "all"> {
  if (status === "active") return "active"
  if (status === "paused") return "paused"
  return "ended"
}

export function statusLabel(status: string) {
  if (!status) return "Unknown"
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export function isFailed(run: ScheduleRun) {
  return run.status === "failed" || Boolean(run.error)
}

export function failureCount(schedule: Schedule) {
  return schedule.runs.filter(isFailed).length
}

export function normalizeTag(tag: string) {
  return tag.trim().toLowerCase().replace(/\s+/g, "-")
}

const time = (iso: string | null) => (iso ? Date.parse(iso) : Number.NaN)

/** Ascending compare with missing values last regardless of direction. */
function byTime(a: string | null, b: string | null, direction: 1 | -1) {
  const x = time(a)
  const y = time(b)
  if (Number.isNaN(x)) return Number.isNaN(y) ? 0 : 1
  if (Number.isNaN(y)) return -1
  return (x - y) * direction
}

export function filterAndSort(
  schedules: Schedule[],
  options: {
    search: string
    status: StatusFilter
    tags: ReadonlySet<string>
    sort: SortKey
    tagsFor: (id: string) => string[]
  }
) {
  const needle = options.search.trim().toLowerCase()
  const visible = schedules.filter((schedule) => {
    if (
      options.status !== "all" &&
      statusGroup(schedule.status) !== options.status
    )
      return false
    const tags = options.tagsFor(schedule.id)
    for (const tag of options.tags) if (!tags.includes(tag)) return false
    if (!needle) return true
    return [
      schedule.name,
      schedule.prompt,
      schedule.cwd ?? "",
      schedule.target,
      humanCadence(schedule.cadence),
      ...tags,
    ].some((value) => value.toLowerCase().includes(needle))
  })
  const compare: Record<SortKey, (a: Schedule, b: Schedule) => number> = {
    next: (a, b) => byTime(a.nextRunAt, b.nextRunAt, 1),
    last: (a, b) => byTime(a.lastRunAt, b.lastRunAt, -1),
    name: (a, b) => a.name.localeCompare(b.name),
    created: (a, b) => byTime(a.createdAt, b.createdAt, -1),
    runs: (a, b) => b.runs.length - a.runs.length,
    failures: (a, b) => failureCount(b) - failureCount(a),
  }
  return visible.sort(
    (a, b) => compare[options.sort](a, b) || a.name.localeCompare(b.name)
  )
}

export function sortedRuns(schedule: Schedule) {
  return [...schedule.runs].sort((a, b) =>
    byTime(a.startedAt ?? a.scheduledFor, b.startedAt ?? b.scheduledFor, -1)
  )
}

export function relative(iso: string | null, now = Date.now()) {
  const at = time(iso)
  if (Number.isNaN(at)) return null
  const diff = at - now
  const minutes = Math.round(Math.abs(diff) / 60_000)
  const text =
    minutes < 1
      ? "now"
      : minutes < 60
        ? `${minutes}m`
        : minutes < 60 * 24
          ? `${Math.round(minutes / 60)}h`
          : `${Math.round(minutes / 60 / 24)}d`
  if (text === "now") return "just now"
  return diff > 0 ? `in ${text}` : `${text} ago`
}

export function absolute(iso: string | null) {
  const at = time(iso)
  if (Number.isNaN(at)) return null
  return new Date(at).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** Friendly timestamp: "Today, 11:56 AM", "Yesterday, 4:10 PM", or "Thu, Nov 19 · 11:56 AM". */
export function friendlyTime(iso: string | null, now = new Date()) {
  const at = time(iso)
  if (Number.isNaN(at)) return null
  const date = new Date(at)
  const timePart = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dayDiff = Math.round(
    (startOfDay(date) - startOfDay(now)) / (24 * 60 * 60 * 1000)
  )
  if (dayDiff === 0) return `Today, ${timePart}`
  if (dayDiff === -1) return `Yesterday, ${timePart}`
  if (dayDiff === 1) return `Tomorrow, ${timePart}`
  const datePart = date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
  return `${datePart} · ${timePart}`
}

export function duration(start: string | null, end: string | null) {
  const ms = time(end) - time(start)
  if (Number.isNaN(ms) || ms < 0) return null
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

export function cadenceLabel(cadence: string) {
  return cadence.replace(/^cron:/, "")
}

const DAY_NAMES_PLURAL = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
] as const

const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

function localTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null
  } catch {
    return null
  }
}

function shortTimeZone(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat(undefined, {
      timeZone: tz,
      timeZoneName: "short",
    }).formatToParts(new Date())
    return parts.find((p) => p.type === "timeZoneName")?.value ?? tz
  } catch {
    return tz
  }
}

function formatClock(hour: number, minute: number) {
  const period = hour >= 12 ? "PM" : "AM"
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  const m = minute < 10 ? `0${minute}` : String(minute)
  return `${h12}:${m} ${period}`
}

function describeDayOfWeek(dow: string): string | null {
  if (dow === "*") return "Daily"
  if (dow === "1-5") return "Weekdays"
  if (dow === "0,6" || dow === "6,0") return "Weekends"
  if (/^[0-7]$/.test(dow)) {
    const idx = Number.parseInt(dow, 10) % 7
    return DAY_NAMES_PLURAL[idx] ?? null
  }
  if (/^[0-7](,[0-7])+$/.test(dow)) {
    return dow
      .split(",")
      .map((d) => DAY_NAMES_SHORT[Number.parseInt(d, 10) % 7])
      .filter(Boolean)
      .join(", ")
  }
  return null
}

/**
 * Turns cron/interval cadence strings into concise human-readable phrases,
 * omitting the timezone when it matches the viewer's local timezone.
 */
export function humanCadence(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return "Custom schedule"

  const everyMatch = trimmed.match(/^every:(\d+)(ms|s|m|h|d)?$/i)
  if (everyMatch) {
    const amount = Number.parseInt(everyMatch[1], 10)
    const unit = (everyMatch[2] ?? "ms").toLowerCase()
    if (unit === "ms") {
      const mins = Math.round(amount / 60_000)
      if (mins >= 60 * 24 && mins % (60 * 24) === 0) {
        const d = mins / (60 * 24)
        return d === 1 ? "Daily" : `Every ${d} days`
      }
      if (mins >= 60 && mins % 60 === 0) {
        const h = mins / 60
        return h === 1 ? "Hourly" : `Every ${h} hours`
      }
      return mins <= 1 ? "Every minute" : `Every ${mins} min`
    }
    const labels: Record<string, [string, string]> = {
      s: ["second", "seconds"],
      m: ["minute", "minutes"],
      h: ["hour", "hours"],
      d: ["day", "days"],
    }
    const [one, many] = labels[unit] ?? [unit, unit]
    return amount === 1 ? `Every ${one}` : `Every ${amount} ${many}`
  }

  const stripped = trimmed.replace(/^cron:/, "").trim()
  const tzMatch = stripped.match(/^(.*?)\s*\(([^)]+)\)\s*$/)
  const expr = (tzMatch ? tzMatch[1] : stripped).trim()
  const tz = tzMatch ? tzMatch[2].trim() : null
  const localTz = localTimeZone()
  const tzSuffix = tz && tz !== localTz ? ` ${shortTimeZone(tz)}` : ""

  const fields = expr.split(/\s+/)
  if (fields.length !== 5) return stripped
  const [minute, hour, dom, month, dow] = fields

  if (minute === "*" && hour === "*" && dom === "*" && month === "*" && dow === "*") {
    return "Every minute"
  }

  const stepMin = minute.match(/^\*\/(\d+)$/)
  if (stepMin && hour === "*" && dom === "*" && month === "*" && dow === "*") {
    return `Every ${stepMin[1]} min`
  }

  if (month !== "*") return stripped

  const isLiteralMin = /^\d+$/.test(minute)
  const minNum = isLiteralMin ? Number.parseInt(minute, 10) : -1

  if (isLiteralMin && hour === "*" && dom === "*" && dow === "*") {
    return minNum === 0
      ? "Hourly"
      : `Hourly at :${minNum < 10 ? `0${minNum}` : minNum}`
  }

  const stepHour = hour.match(/^\*\/(\d+)$/)
  if (isLiteralMin && stepHour && dom === "*" && dow === "*") {
    return `Every ${stepHour[1]} hours`
  }

  if (isLiteralMin && /^\d+(,\d+)*$/.test(hour)) {
    const hours = hour.split(",").map((h) => Number.parseInt(h, 10))
    const timePart = hours.map((h) => formatClock(h, minNum)).join(", ")

    const stepDom = dom.match(/^\*\/(\d+)$/)
    if (stepDom && dow === "*") {
      const n = Number.parseInt(stepDom[1], 10)
      const freq = n === 1 ? "Daily" : `Every ${n} days`
      return `${freq} · ${timePart}${tzSuffix}`
    }

    if (dom === "*") {
      const dayLabel = describeDayOfWeek(dow)
      if (dayLabel) return `${dayLabel} · ${timePart}${tzSuffix}`
    }
  }

  return `${expr}${tzSuffix}`
}

export function targetLabel(target: string) {
  return target.replace(/^new-agent:/, "")
}

/** Short model/agent label for compact rows, e.g. "claude/claude-opus-5-5" -> "claude-opus-5-5". */
export function shortTarget(target: string) {
  const clean = targetLabel(target)
  const slash = clean.indexOf("/")
  return slash >= 0 ? clean.slice(slash + 1) : clean
}

/** Basename of a directory path for compact display. */
export function shortDirectory(cwd: string | null) {
  if (!cwd) return null
  const normalized = cwd.replace(/\/+$/, "")
  const parts = normalized.split("/")
  return parts[parts.length - 1] || cwd
}

/** Replaces /Users/<name> with ~ for readable detail display. */
export function compactPath(cwd: string | null) {
  if (!cwd) return null
  return cwd.replace(/^\/Users\/[^/]+/, "~")
}

/** Strips common Markdown noise so collapsed run cards read as crisp prose. */
export function outputPreview(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/```[\s\S]*?```/g, " [code] ")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^[-*_]{3,}$/.test(line))
    .map((line) =>
      line
        .replace(/^#{1,6}\s+/, "")
        .replace(/^[-*+]\s+/, "• ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/__([^_]+)__/g, "$1")
        .replace(/(^|\s)\*([^*]+)\*(?=\s|[.,!?;:]|$)/g, "$1$2")
    )
    .join("  ")
    .replace(/\s{3,}/g, "  ")
    .trim()
}

/** Strips leading Markdown horizontal rules (e.g. "---\n\n") that agents often emit before summaries. */
export function cleanMarkdown(raw: string): string {
  return raw.trim().replace(/^([-*_]{3,}\s*\n+)+/, "").trim()
}

/** True when output benefits from collapsing to a preview on the run card. */
export function isLongOutput(raw: string): boolean {
  const cleaned = cleanMarkdown(raw)
  if (cleaned.length > 260) return true
  const nonEmptyLines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^[-*_]{3,}$/.test(l))
  return nonEmptyLines.length > 2
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}
