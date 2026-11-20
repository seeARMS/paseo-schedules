import {
  type PluginScreenProps,
  useRpc,
  useSettings,
} from "@getpaseo/plugin/client"
import {
  copyText,
  FlatList,
  Icon,
  Loading,
  Markdown,
  Modal,
  ScrollView,
  TextInput,
  useToast,
} from "@getpaseo/plugin/client/ui"
import { useMutation, useQuery } from "@tanstack/react-query"
import { useEffect, useMemo, useState } from "react"
import { Pressable, Text, View } from "react-native"
import {
  listSchedules,
  type Schedule,
  type ScheduleRun,
  scheduleAction,
  tagSettings,
} from "../shared/schedules"
import {
  absolute,
  cadenceLabel,
  cleanMarkdown,
  compactPath,
  duration,
  errorMessage,
  failureCount,
  filterAndSort,
  friendlyTime,
  humanCadence,
  isFailed,
  isLongOutput,
  normalizeTag,
  outputPreview,
  relative,
  shortDirectory,
  shortTarget,
  SORTS,
  sortLabel,
  STATUS_FILTERS,
  type SortKey,
  type StatusFilter,
  sortedRuns,
  statusGroup,
  targetLabel,
} from "./model"
import { RunReader } from "./run-reader"
import {
  Button,
  Chip,
  IconButton,
  type PressState,
  SegmentedControl,
  StatusBadge,
  type Styles,
  statusColor,
  type Theme,
  Tags,
  useStyles,
} from "./styles"

const EMPTY: string[] = []

function useTags() {
  const settings = useSettings(tagSettings)
  const all = settings.status === "ready" ? settings.values.tags : {}
  const tagsFor = (id: string) => all[id] ?? EMPTY
  const setTags = (id: string, tags: string[]) => {
    if (settings.status !== "ready") return
    const next = { ...all, [id]: [...new Set(tags)].sort() }
    if (next[id].length === 0) delete next[id]
    void settings.save({ tags: next }, settings.revision)
  }
  const known = [...new Set(Object.values(all).flat())].sort()
  return { tagsFor, setTags, known, error: settings.saveError }
}
type TagStore = ReturnType<typeof useTags>

function ScheduleRow({
  schedule,
  active,
  tags,
  theme,
  styles,
  onPress,
}: {
  schedule: Schedule
  active: boolean
  tags: string[]
  theme: Theme
  styles: Styles
  onPress: () => void
}) {
  const failures = failureCount(schedule)
  const group = statusGroup(schedule.status)
  const primaryTime =
    group === "active" && schedule.nextRunAt
      ? relative(schedule.nextRunAt)
      : schedule.lastRunAt
        ? relative(schedule.lastRunAt)
        : group === "paused"
          ? "Paused"
          : "Never"

  const runSummary =
    schedule.runs.length === 0
      ? "No runs"
      : schedule.runs.length === 1
        ? "1 run"
        : `${schedule.runs.length} runs`

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={(state: PressState) => [
        styles.row,
        active && styles.rowSelected,
        !active && state.hovered && styles.rowHover,
      ]}
    >
      <View style={styles.rowTop}>
        <View
          style={[
            styles.dot,
            { backgroundColor: statusColor(theme, schedule.status) },
          ]}
        />
        <Text
          numberOfLines={1}
          style={[styles.rowTitle, active && styles.rowTitleSelected]}
        >
          {schedule.name}
        </Text>
        {primaryTime && <Text style={styles.rowTime}>{primaryTime}</Text>}
      </View>
      <View style={styles.rowSub}>
        <Text numberOfLines={1} style={styles.rowMeta}>
          {humanCadence(schedule.cadence)}
        </Text>
        {failures > 0 ? (
          <Text style={styles.rowFail}>{failures} failed</Text>
        ) : (
          <Text style={styles.rowCount}>{runSummary}</Text>
        )}
      </View>
      <Tags tags={tags} styles={styles} small />
    </Pressable>
  )
}

function RunCard({
  run,
  theme,
  styles,
  onOpen,
}: {
  run: ScheduleRun
  theme: Theme
  styles: Styles
  onOpen: () => void
}) {
  const toast = useToast()
  const long = Boolean(run.output && isLongOutput(run.output))
  const [expanded, setExpanded] = useState(false)
  const started = run.startedAt ?? run.scheduledFor
  const took = duration(run.startedAt, run.endedAt)
  const failed = isFailed(run)
  const color = statusColor(theme, run.status)
  const statusIcon =
    run.status === "succeeded"
      ? "CheckCircle2"
      : failed
        ? "AlertCircle"
        : "Clock"

  const preview = useMemo(
    () => (run.output ? outputPreview(run.output) : ""),
    [run.output]
  )

  const copyOutput = async () => {
    const payload = [run.error, run.output].filter(Boolean).join("\n\n")
    if (!payload) return
    try {
      await copyText(payload)
      toast.show("Copied run output", { variant: "success" })
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <View style={[styles.runCard, failed && styles.runCardFailed]}>
      <View style={styles.runTop}>
        <View style={styles.runTopLeft}>
          <Icon name={statusIcon} size={15} color={color} />
          <Text style={styles.runDate}>
            {friendlyTime(started) ?? "Unknown time"}
          </Text>
          {relative(started) && (
            <Text style={styles.runMetaText}>{relative(started)}</Text>
          )}
        </View>
        <View style={styles.runTopRight}>
          {took && <Text style={styles.runMetaText}>{took}</Text>}
          {run.agentId ? (
            <Pressable
              accessibilityRole="button"
              onPress={onOpen}
              style={(state: PressState) => [
                styles.linkButton,
                state.hovered && styles.linkButtonHover,
              ]}
            >
              {(state: PressState) => (
                <>
                  <Text
                    style={[
                      styles.linkText,
                      state.hovered && styles.linkTextHover,
                    ]}
                  >
                    Transcript
                  </Text>
                  <Icon
                    name="ChevronRight"
                    size={13}
                    color={
                      state.hovered
                        ? theme.colors.foreground
                        : theme.colors.foregroundMuted
                    }
                  />
                </>
              )}
            </Pressable>
          ) : (
            <Text style={styles.runMetaText}>No conversation</Text>
          )}
        </View>
      </View>

      {run.error && (
        <View style={styles.errorBox}>
          <Text selectable style={styles.errorText}>
            {run.error}
          </Text>
        </View>
      )}

      {run.output ? (
        long && !expanded ? (
          <Text numberOfLines={3} style={styles.runPreview}>
            {preview}
          </Text>
        ) : (
          <Markdown>{cleanMarkdown(run.output)}</Markdown>
        )
      ) : !run.error ? (
        <Text style={styles.runMetaText}>No output recorded.</Text>
      ) : null}

      {long && (
        <View style={styles.runFooter}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(!expanded)}
            style={(state: PressState) => [
              styles.linkButton,
              state.hovered && styles.linkButtonHover,
            ]}
          >
            {(state: PressState) => (
              <>
                <Text
                  style={[
                    styles.linkText,
                    state.hovered && styles.linkTextHover,
                  ]}
                >
                  {expanded ? "Show less" : "Show full output"}
                </Text>
                <Icon
                  name={expanded ? "ChevronUp" : "ChevronDown"}
                  size={13}
                  color={
                    state.hovered
                      ? theme.colors.foreground
                      : theme.colors.foregroundMuted
                  }
                />
              </>
            )}
          </Pressable>
          {expanded && (
            <Pressable
              accessibilityRole="button"
              onPress={() => void copyOutput()}
              style={(state: PressState) => [
                styles.linkButton,
                state.hovered && styles.linkButtonHover,
              ]}
            >
              {(state: PressState) => (
                <>
                  <Icon
                    name="Copy"
                    size={12}
                    color={
                      state.hovered
                        ? theme.colors.foreground
                        : theme.colors.foregroundMuted
                    }
                  />
                  <Text
                    style={[
                      styles.linkText,
                      state.hovered && styles.linkTextHover,
                    ]}
                  >
                    Copy
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      )}
    </View>
  )
}

function PromptModal({
  open,
  prompt,
  theme,
  styles,
  onClose,
}: {
  open: boolean
  prompt: string
  theme: Theme
  styles: Styles
  onClose: () => void
}) {
  const toast = useToast()
  const copy = async () => {
    try {
      await copyText(prompt)
      toast.show("Copied prompt", { variant: "success" })
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  return (
    <Modal
      title="Prompt"
      icon={<Icon name="FileText" size={16} color={theme.colors.foregroundMuted} />}
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <Modal.Content>
        <View style={styles.modalHeaderRow}>
          <Text style={styles.muted}>Instructions sent when this schedule runs</Text>
          <Button
            text="Copy"
            icon="Copy"
            variant="outline"
            size="sm"
            theme={theme}
            styles={styles}
            onPress={() => void copy()}
          />
        </View>
        <View style={styles.card}>
          {prompt.trim() ? (
            <Markdown>{prompt}</Markdown>
          ) : (
            <Text style={styles.muted}>No prompt configured.</Text>
          )}
        </View>
      </Modal.Content>
    </Modal>
  )
}

function DetailsModal({
  open,
  schedule,
  theme,
  styles,
  onClose,
}: {
  open: boolean
  schedule: Schedule
  theme: Theme
  styles: Styles
  onClose: () => void
}) {
  const toast = useToast()
  const copyValue = async (label: string, value: string) => {
    try {
      await copyText(value)
      toast.show(`Copied ${label.toLowerCase()}`, { variant: "success" })
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const facts: {
    label: string
    value: string
    raw?: string
    mono?: boolean
    copyable?: boolean
  }[] = [
    {
      label: "Schedule",
      value: humanCadence(schedule.cadence),
    },
    {
      label: "Cron",
      value: cadenceLabel(schedule.cadence),
      mono: true,
      copyable: true,
    },
    {
      label: "Agent",
      value: targetLabel(schedule.target),
      mono: true,
    },
    ...(schedule.cwd
      ? [
          {
            label: "Directory",
            value: compactPath(schedule.cwd) ?? schedule.cwd,
            raw: schedule.cwd,
            mono: true,
            copyable: true,
          },
        ]
      : []),
    ...(schedule.nextRunAt
      ? [
          {
            label: "Next run",
            value: `${absolute(schedule.nextRunAt)} (${relative(schedule.nextRunAt)})`,
          },
        ]
      : []),
    ...(schedule.lastRunAt
      ? [
          {
            label: "Last run",
            value: `${absolute(schedule.lastRunAt)} (${relative(schedule.lastRunAt)})`,
          },
        ]
      : []),
    ...(schedule.createdAt
      ? [{ label: "Created", value: absolute(schedule.createdAt) ?? "" }]
      : []),
    ...(schedule.expiresAt
      ? [{ label: "Expires", value: absolute(schedule.expiresAt) ?? "" }]
      : []),
    ...(schedule.maxRuns != null
      ? [{ label: "Max runs", value: String(schedule.maxRuns) }]
      : []),
    {
      label: "ID",
      value: schedule.id,
      mono: true,
      copyable: true,
    },
  ].filter((f) => Boolean(f.value))

  return (
    <Modal
      title="Schedule details"
      icon={<Icon name="Info" size={16} color={theme.colors.foregroundMuted} />}
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <Modal.Content>
        <View style={styles.factsCard}>
          {facts.map((fact, idx) => (
            <View
              key={fact.label}
              style={[
                styles.factRow,
                idx === facts.length - 1 && styles.factRowLast,
              ]}
            >
              <Text style={styles.factLabel}>{fact.label}</Text>
              <Text
                selectable
                style={[styles.factValue, fact.mono && styles.factMono]}
              >
                {fact.value}
              </Text>
              {fact.copyable && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Copy ${fact.label}`}
                  onPress={() =>
                    void copyValue(fact.label, fact.raw ?? fact.value)
                  }
                  style={(state: PressState) => [
                    styles.linkButton,
                    state.hovered && styles.linkButtonHover,
                  ]}
                >
                  <Icon
                    name="Copy"
                    size={13}
                    color={theme.colors.foregroundMuted}
                  />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      </Modal.Content>
    </Modal>
  )
}

function ScheduleDetail({
  schedule,
  store,
  compact,
  theme,
  styles,
  onBack,
  onOpenRun,
  onChanged,
}: {
  schedule: Schedule
  store: TagStore
  compact: boolean
  theme: Theme
  styles: Styles
  onBack?: () => void
  onOpenRun: (run: ScheduleRun) => void
  onChanged: () => void
}) {
  const act = useRpc(scheduleAction)
  const toast = useToast()
  const [promptOpen, setPromptOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [editingTags, setEditingTags] = useState(false)
  const [tagDraft, setTagDraft] = useState("")
  const [runFilter, setRunFilter] = useState<"all" | "failed">("all")

  const action = useMutation({
    mutationFn: (kind: "pause" | "resume" | "run-once") =>
      act({ id: schedule.id, action: kind }),
    onSuccess(_, kind) {
      toast.show(
        kind === "pause"
          ? "Schedule paused"
          : kind === "resume"
            ? "Schedule resumed"
            : "Run started",
        { variant: "success" }
      )
      onChanged()
    },
    onError(error) {
      toast.error(errorMessage(error))
    },
  })

  const allRuns = useMemo(() => sortedRuns(schedule), [schedule])
  const failedRunsCount = useMemo(
    () => allRuns.filter(isFailed).length,
    [allRuns]
  )
  const effectiveFilter = failedRunsCount > 0 ? runFilter : "all"
  const runs =
    effectiveFilter === "failed" ? allRuns.filter(isFailed) : allRuns

  const group = statusGroup(schedule.status)
  const tags = store.tagsFor(schedule.id)
  const suggestions = store.known.filter((t) => !tags.includes(t))

  const addTag = (raw: string) => {
    const tag = normalizeTag(raw)
    if (tag) store.setTags(schedule.id, [...tags, tag])
    setTagDraft("")
  }

  const nextSummary =
    group === "active" && schedule.nextRunAt
      ? `Next ${relative(schedule.nextRunAt)}`
      : schedule.lastRunAt
        ? `Last ran ${relative(schedule.lastRunAt)}`
        : "Never run"

  const subtitle = [
    humanCadence(schedule.cadence),
    nextSummary,
    shortTarget(schedule.target),
    shortDirectory(schedule.cwd),
  ]
    .filter(Boolean)
    .join("  ·  ")

  return (
    <View style={styles.column}>
      <View
        style={[styles.detailHeader, compact && styles.detailHeaderCompact]}
      >
        <View style={styles.detailHeaderInner}>
          {onBack && (
            <View style={{ alignSelf: "flex-start", marginLeft: -8 }}>
              <Button
                text="Schedules"
                icon="ChevronLeft"
                variant="ghost"
                size="sm"
                theme={theme}
                styles={styles}
                onPress={onBack}
              />
            </View>
          )}
          <View style={styles.headerRow}>
            <View style={styles.titleGroup}>
              <Text numberOfLines={2} style={styles.bigTitle}>
                {schedule.name}
              </Text>
              <StatusBadge
                status={schedule.status}
                theme={theme}
                styles={styles}
              />
            </View>
            <View style={styles.actionsGroup}>
              {group === "active" && (
                <Button
                  text="Pause"
                  icon="Pause"
                  variant="outline"
                  theme={theme}
                  styles={styles}
                  disabled={action.isPending}
                  onPress={() => action.mutate("pause")}
                />
              )}
              {group === "paused" && (
                <Button
                  text="Resume"
                  icon="Play"
                  variant="outline"
                  theme={theme}
                  styles={styles}
                  disabled={action.isPending}
                  onPress={() => action.mutate("resume")}
                />
              )}
              <Button
                variant="primary"
                icon="Play"
                text={
                  action.isPending && action.variables === "run-once"
                    ? "Starting…"
                    : "Run now"
                }
                theme={theme}
                styles={styles}
                disabled={action.isPending}
                onPress={() => action.mutate("run-once")}
              />
            </View>
          </View>

          <Text style={styles.subtitle}>{subtitle}</Text>

          <View style={styles.utilityRow}>
            <Button
              text="Prompt"
              icon="FileText"
              variant="subtle"
              size="sm"
              theme={theme}
              styles={styles}
              onPress={() => setPromptOpen(true)}
            />
            <Button
              text="Details"
              icon="Info"
              variant="subtle"
              size="sm"
              theme={theme}
              styles={styles}
              onPress={() => setDetailsOpen(true)}
            />
            <View style={styles.utilityDivider} />
            {tags.map((tag) => (
              <Pressable
                key={tag}
                accessibilityRole="button"
                accessibilityLabel={`Remove tag ${tag}`}
                onPress={() =>
                  store.setTags(
                    schedule.id,
                    tags.filter((t) => t !== tag)
                  )
                }
                style={(state: PressState) => [
                  styles.tagPill,
                  state.hovered && styles.chipHover,
                ]}
              >
                <Text style={styles.tagText}>#{tag}</Text>
                <Icon name="X" size={11} color={theme.colors.foregroundMuted} />
              </Pressable>
            ))}
            <Button
              text={editingTags ? "Done" : "Tag"}
              icon={editingTags ? "Check" : "Plus"}
              variant="ghost"
              size="sm"
              theme={theme}
              styles={styles}
              onPress={() => setEditingTags(!editingTags)}
            />
          </View>

          {editingTags && (
            <View style={styles.tagEditorBar}>
              <TextInput
                accessibilityLabel="Add tag"
                value={tagDraft}
                onChangeText={setTagDraft}
                onSubmitEditing={() => addTag(tagDraft)}
                placeholder="New tag, press Enter…"
                placeholderTextColor={theme.colors.foregroundMuted}
                style={styles.tagInput}
              />
              {suggestions.map((tag) => (
                <Chip
                  key={tag}
                  on={false}
                  text={`+ ${tag}`}
                  styles={styles}
                  onPress={() => addTag(tag)}
                />
              ))}
              {store.error && (
                <Text style={styles.errorText}>{store.error}</Text>
              )}
            </View>
          )}
        </View>
      </View>

      <ScrollView style={styles.scroll}>
        <View style={[styles.body, compact && styles.bodyCompact]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Runs</Text>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{allRuns.length}</Text>
              </View>
            </View>
            {failedRunsCount > 0 && (
              <SegmentedControl
                autoWidth
                value={effectiveFilter}
                onChange={setRunFilter}
                styles={styles}
                options={[
                  { key: "all", label: "All" },
                  { key: "failed", label: `Failed (${failedRunsCount})` },
                ]}
              />
            )}
          </View>

          {runs.length === 0 ? (
            <View style={styles.state}>
              <Icon
                name="CalendarClock"
                size={20}
                color={theme.colors.foregroundMuted}
              />
              <Text style={styles.stateText}>
                {effectiveFilter === "failed"
                  ? "No failed runs."
                  : "No runs yet. Trigger one with Run now."}
              </Text>
            </View>
          ) : (
            <View style={styles.runsList}>
              {runs.map((run) => (
                <RunCard
                  key={run.id}
                  run={run}
                  theme={theme}
                  styles={styles}
                  onOpen={() => onOpenRun(run)}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <PromptModal
        open={promptOpen}
        prompt={schedule.prompt}
        theme={theme}
        styles={styles}
        onClose={() => setPromptOpen(false)}
      />
      <DetailsModal
        open={detailsOpen}
        schedule={schedule}
        theme={theme}
        styles={styles}
        onClose={() => setDetailsOpen(false)}
      />
    </View>
  )
}

function Browser({ theme, host, layout, navigation }: PluginScreenProps) {
  const styles = useStyles(theme)
  const list = useRpc(listSchedules)
  const store = useTags()
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")
  const [sort, setSort] = useState<SortKey>("next")
  const [tagFilter, setTagFilter] = useState<Set<string>>(new Set())
  const [showFilters, setShowFilters] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [runId, setRunId] = useState<string | null>(null)

  const schedules = useQuery({
    queryKey: ["schedules", host.id],
    queryFn: () => list({}),
    refetchInterval: 60_000,
    retry: false,
  })
  const all = schedules.data?.schedules ?? []
  const hasEnded = useMemo(
    () => all.some((s) => statusGroup(s.status) === "ended"),
    [all]
  )
  const statusOptions = useMemo(
    () =>
      hasEnded || status === "ended"
        ? STATUS_FILTERS
        : STATUS_FILTERS.filter((f) => f.key !== "ended"),
    [hasEnded, status]
  )

  const visible = useMemo(
    () =>
      filterAndSort(all, {
        search,
        status,
        tags: tagFilter,
        sort,
        tagsFor: store.tagsFor,
      }),
    // tagsFor changes identity each render; store.known covers tag changes.
    [all, search, status, tagFilter, sort, store.known.join(",")]
  )

  const selected = all.find((s) => s.id === selectedId) ?? null
  const run = selected?.runs.find((r) => r.id === runId) ?? null

  // Auto-select the first visible schedule on wide layouts when nothing valid is selected.
  useEffect(() => {
    if (layout.compact || selected != null || visible.length === 0) return
    setSelectedId(visible[0].id)
    setRunId(null)
  }, [layout.compact, selected, visible])

  const toggleTag = (tag: string) => {
    const next = new Set(tagFilter)
    if (next.has(tag)) next.delete(tag)
    else next.add(tag)
    setTagFilter(next)
  }

  const hasCustomFilter = sort !== "next" || tagFilter.size > 0

  const listPane = (
    <View style={layout.compact ? styles.column : styles.side}>
      <View style={styles.sideHeader}>
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchBox,
              searchFocused && styles.searchBoxFocused,
            ]}
          >
            <Icon
              name="Search"
              size={14}
              color={theme.colors.foregroundMuted}
            />
            <TextInput
              accessibilityLabel="Search schedules"
              value={search}
              onChangeText={setSearch}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search schedules…"
              placeholderTextColor={theme.colors.foregroundMuted}
              style={styles.searchInput}
            />
            {search.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearch("")}
                hitSlop={6}
              >
                <Icon
                  name="X"
                  size={13}
                  color={theme.colors.foregroundMuted}
                />
              </Pressable>
            )}
          </View>
          <IconButton
            icon="SlidersHorizontal"
            label="Sort and tags"
            active={showFilters}
            indicator={hasCustomFilter}
            theme={theme}
            styles={styles}
            onPress={() => setShowFilters(!showFilters)}
          />
          <IconButton
            icon="RefreshCw"
            label="Refresh schedules"
            disabled={schedules.isFetching}
            theme={theme}
            styles={styles}
            onPress={() => void schedules.refetch()}
          />
        </View>

        <SegmentedControl
          value={status}
          onChange={setStatus}
          options={statusOptions}
          styles={styles}
        />

        {showFilters && (
          <View style={styles.filterDrawer}>
            <View style={styles.filterGroup}>
              <Text style={styles.label}>Sort by</Text>
              <View style={styles.chips}>
                {SORTS.map((s) => (
                  <Chip
                    key={s.key}
                    text={s.label}
                    on={sort === s.key}
                    styles={styles}
                    onPress={() => setSort(s.key)}
                  />
                ))}
              </View>
            </View>
            {store.known.length > 0 && (
              <View style={styles.filterGroup}>
                <Text style={styles.label}>Tags</Text>
                <View style={styles.chips}>
                  {store.known.map((tag) => (
                    <Chip
                      key={tag}
                      text={`#${tag}`}
                      on={tagFilter.has(tag)}
                      styles={styles}
                      onPress={() => toggleTag(tag)}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {!showFilters && hasCustomFilter && (
          <View style={styles.activeFiltersStrip}>
            {sort !== "next" && (
              <Chip
                on
                text={`Sort: ${sortLabel(sort)}  ×`}
                styles={styles}
                onPress={() => setSort("next")}
              />
            )}
            {[...tagFilter].map((tag) => (
              <Chip
                key={tag}
                on
                text={`#${tag}  ×`}
                styles={styles}
                onPress={() => toggleTag(tag)}
              />
            ))}
          </View>
        )}
      </View>

      {schedules.isPending ? (
        <Loading />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(s) => s.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.state}>
              <Text
                style={schedules.isError ? styles.errorText : styles.stateText}
              >
                {schedules.isError
                  ? errorMessage(schedules.error)
                  : all.length
                    ? "No matching schedules."
                    : "No schedules."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ScheduleRow
              schedule={item}
              active={item.id === selectedId}
              tags={store.tagsFor(item.id)}
              theme={theme}
              styles={styles}
              onPress={() => {
                setSelectedId(item.id)
                setRunId(null)
              }}
            />
          )}
        />
      )}
    </View>
  )

  const detailPane =
    selected && run ? (
      <RunReader
        key={run.id}
        schedule={selected}
        run={run}
        host={host}
        navigation={navigation}
        compact={layout.compact}
        theme={theme}
        styles={styles}
        onBack={() => setRunId(null)}
      />
    ) : selected ? (
      <ScheduleDetail
        key={selected.id}
        schedule={selected}
        store={store}
        compact={layout.compact}
        theme={theme}
        styles={styles}
        onBack={layout.compact ? () => setSelectedId(null) : undefined}
        onOpenRun={(r) => setRunId(r.id)}
        onChanged={() => void schedules.refetch()}
      />
    ) : null

  if (layout.compact) {
    return <View style={styles.screen}>{detailPane ?? listPane}</View>
  }
  return (
    <View style={styles.screen}>
      {listPane}
      {detailPane ?? (
        <View style={[styles.column, styles.state]}>
          <Icon
            name="CalendarClock"
            size={22}
            color={theme.colors.foregroundMuted}
          />
          <Text style={styles.stateText}>
            Select a schedule to view its runs.
          </Text>
        </View>
      )}
    </View>
  )
}

export function SchedulesScreen(props: PluginScreenProps) {
  return <Browser key={props.host.id} {...props} />
}
