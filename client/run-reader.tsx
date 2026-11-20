import {
  type PluginPaseoApi,
  type PluginScreenProps,
  usePaseo,
} from "@getpaseo/plugin/client"
import {
  copyText,
  Icon,
  Loading,
  Markdown,
  ScrollView,
  useToast,
} from "@getpaseo/plugin/client/ui"
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useState } from "react"
import { Pressable, Text, View } from "react-native"
import type { Schedule, ScheduleRun } from "../shared/schedules"
import {
  cleanMarkdown,
  duration,
  errorMessage,
  friendlyTime,
  isLongOutput,
  outputPreview,
  relative,
} from "./model"
import {
  Button,
  type PressState,
  SegmentedControl,
  StatusBadge,
  type Styles,
  type Theme,
} from "./styles"

type Agent = ReturnType<PluginPaseoApi["agents"]["ref"]>
type Timeline = Awaited<ReturnType<Agent["timeline"]["refetch"]>>
type TimelineEntry = Timeline["entries"][number]
type Cursor = NonNullable<Timeline["startCursor"]>

async function readTranscript(
  paseo: PluginPaseoApi,
  id: string,
  cursor?: Cursor
) {
  const page = await paseo.agents.ref(id).timeline.refetch({
    direction: cursor ? "before" : "tail",
    cursor,
    limit: 50,
    projection: "projected",
    wholeTurns: true,
  })
  if (cursor && (page.staleCursor || page.epoch !== cursor.epoch)) {
    throw new Error("The history changed. Reload the transcript.")
  }
  return page
}

/** Unarchives the run's agent when needed so the native conversation view can open it. */
async function prepareToOpen(paseo: PluginPaseoApi, id: string) {
  const agent = paseo.agents.ref(id)
  const detail = await agent.refresh()
  if (!detail) throw new Error("This conversation no longer exists.")
  const workspaceId = detail.agent.workspaceId
  // A missing workspace means it was archived; the native route owns its recovery.
  if (workspaceId && !(await paseo.workspaces.ref(workspaceId).refresh()))
    return
  if (detail.agent.archivedAt) {
    const result = await agent.reload()
    if (!result || result.agent.archivedAt)
      throw new Error("Paseo could not unarchive this run.")
  }
}

function TranscriptRow({
  entry,
  styles,
  theme,
}: {
  entry: TimelineEntry
  styles: Styles
  theme: Theme
}) {
  const [expanded, setExpanded] = useState(false)
  const { item } = entry
  if (item.type === "tool_call" || item.type === "reasoning") {
    const title = item.type === "tool_call" ? item.name : "Reasoning"
    return (
      <View style={styles.stepRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)}
          style={styles.stepHeader}
        >
          <Icon
            name={expanded ? "ChevronDown" : "ChevronRight"}
            size={13}
            color={theme.colors.foregroundMuted}
          />
          {item.type === "tool_call" && (
            <Icon
              name="Terminal"
              size={12}
              color={theme.colors.foregroundMuted}
            />
          )}
          <Text numberOfLines={1} style={[styles.muted, { flex: 1 }]}>
            {title}
          </Text>
        </Pressable>
        {expanded && (
          <Text selectable style={styles.mono}>
            {item.type === "tool_call"
              ? JSON.stringify(item.detail, null, 2)
              : item.text}
          </Text>
        )}
      </View>
    )
  }
  if (item.type !== "user_message" && item.type !== "assistant_message")
    return null
  const isUser = item.type === "user_message"
  const collapsiblePrompt = isUser && item.text.length > 360
  return (
    <View style={[styles.message, isUser && styles.userMessage]}>
      <View style={styles.runFooter}>
        <Text style={styles.label}>{isUser ? "Prompt" : "Assistant"}</Text>
        {collapsiblePrompt && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setExpanded(!expanded)}
            style={(state: PressState) => [
              styles.linkButton,
              state.hovered && styles.linkButtonHover,
            ]}
          >
            <Text style={styles.linkText}>
              {expanded ? "Collapse" : "Show full prompt"}
            </Text>
          </Pressable>
        )}
      </View>
      {collapsiblePrompt && !expanded ? (
        <Text numberOfLines={3} style={styles.runPreview}>
          {outputPreview(item.text)}
        </Text>
      ) : (
        <Markdown>{item.text}</Markdown>
      )}
    </View>
  )
}

export function RunReader({
  schedule,
  run,
  host,
  navigation,
  compact,
  theme,
  styles,
  onBack,
}: {
  schedule: Schedule
  run: ScheduleRun
  host: PluginScreenProps["host"]
  navigation: PluginScreenProps["navigation"]
  compact: boolean
  theme: Theme
  styles: Styles
  onBack: () => void
}) {
  const paseo = usePaseo()
  const cache = useQueryClient()
  const toast = useToast()
  const agentId = run.agentId
  const [stepView, setStepView] = useState<"messages" | "all">("messages")
  const [resultExpanded, setResultExpanded] = useState(
    () => !run.output || !isLongOutput(run.output)
  )

  const agent = useQuery({
    queryKey: ["run-agent", host.id, agentId],
    queryFn: async () =>
      agentId ? await paseo.agents.ref(agentId).refresh() : null,
    enabled: Boolean(agentId),
    retry: false,
  })
  const history = useInfiniteQuery({
    queryKey: ["run-transcript", host.id, agentId],
    initialPageParam: undefined as Cursor | undefined,
    queryFn: ({ pageParam }) => readTranscript(paseo, agentId ?? "", pageParam),
    getNextPageParam: (page) =>
      page.hasOlder ? (page.startCursor ?? undefined) : undefined,
    enabled: Boolean(agentId) && agent.data != null,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const open = useMutation({
    mutationFn: () => prepareToOpen(paseo, agentId ?? ""),
    onSuccess() {
      void cache.invalidateQueries({
        queryKey: ["run-agent", host.id, agentId],
      })
      if (agentId) navigation?.openAgent({ agentId, serverId: host.id })
    },
    onError(error) {
      toast.error(errorMessage(error))
    },
  })

  const archived = Boolean(agent.data?.agent.archivedAt)
  const missing = Boolean(agentId) && agent.isSuccess && agent.data == null
  const entries =
    history.data?.pages
      .slice()
      .reverse()
      .flatMap((page) => page.entries) ?? []

  const stepCount = entries.filter(
    (e) => e.item.type === "tool_call" || e.item.type === "reasoning"
  ).length
  const messageCount = entries.filter(
    (e) => e.item.type === "user_message" || e.item.type === "assistant_message"
  ).length
  const visibleEntries =
    stepView === "all" || messageCount === 0
      ? entries
      : entries.filter(
          (e) =>
            e.item.type === "user_message" ||
            e.item.type === "assistant_message"
        )

  const started = run.startedAt ?? run.scheduledFor
  const took = duration(run.startedAt, run.endedAt)
  const meta = [friendlyTime(started), relative(started), took]
    .filter(Boolean)
    .join(" · ")
  const outputAlreadyInTranscript =
    Boolean(run.output) &&
    entries.some(
      (e) =>
        e.item.type === "assistant_message" &&
        e.item.text.trim() === run.output?.trim()
    )
  const showResultCard = Boolean(
    run.error || (run.output && !outputAlreadyInTranscript)
  )

  const copyResult = async () => {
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
    <View style={styles.column}>
      <View
        style={[styles.detailHeader, compact && styles.detailHeaderCompact]}
      >
        <View style={styles.detailHeaderInner}>
          <View style={styles.headerRow}>
            <Button
              text="Back"
              icon="ArrowLeft"
              variant="ghost"
              size="sm"
              theme={theme}
              styles={styles}
              onPress={onBack}
            />
            <View style={styles.titleGroup}>
              <Text numberOfLines={1} style={styles.bigTitle}>
                {agent.data?.agent.title?.trim() || schedule.name}
              </Text>
              <StatusBadge status={run.status} theme={theme} styles={styles} />
              {archived && (
                <StatusBadge status="archived" theme={theme} styles={styles} />
              )}
            </View>
            {navigation && agentId && !missing && (
              <Button
                variant="primary"
                trailingIcon="ArrowUpRight"
                text={
                  open.isPending
                    ? "Opening…"
                    : archived
                      ? "Unarchive & open"
                      : "Open conversation"
                }
                theme={theme}
                styles={styles}
                disabled={open.isPending || agent.isPending}
                onPress={() => open.mutate()}
              />
            )}
          </View>
          {meta ? <Text style={styles.subtitle}>{meta}</Text> : null}
          {open.isError && (
            <Text style={styles.errorText}>{errorMessage(open.error)}</Text>
          )}
        </View>
      </View>

      <ScrollView style={styles.scroll}>
        <View style={[styles.body, compact && styles.bodyCompact]}>
          {showResultCard && (
            <View style={styles.card}>
              <View style={styles.runFooter}>
                <Text style={styles.sectionTitle}>Run output</Text>
                <View style={styles.actionsGroup}>
                  {run.output && isLongOutput(run.output) && (
                    <Button
                      text={resultExpanded ? "Collapse" : "Expand"}
                      variant="ghost"
                      size="sm"
                      theme={theme}
                      styles={styles}
                      onPress={() => setResultExpanded(!resultExpanded)}
                    />
                  )}
                  <Button
                    text="Copy"
                    icon="Copy"
                    variant="ghost"
                    size="sm"
                    theme={theme}
                    styles={styles}
                    onPress={() => void copyResult()}
                  />
                </View>
              </View>
              {run.error && (
                <View style={styles.errorBox}>
                  <Text selectable style={styles.errorText}>
                    {run.error}
                  </Text>
                </View>
              )}
              {run.output &&
                (resultExpanded ? (
                  <Markdown>{cleanMarkdown(run.output)}</Markdown>
                ) : (
                  <Text numberOfLines={3} style={styles.runPreview}>
                    {outputPreview(run.output)}
                  </Text>
                ))}
            </View>
          )}

          {!agentId && (
            <Text style={styles.muted}>This run has no conversation.</Text>
          )}
          {missing && (
            <Text style={styles.muted}>
              This run's conversation was deleted from Paseo.
            </Text>
          )}
          {agent.isError && (
            <Text style={styles.errorText}>{errorMessage(agent.error)}</Text>
          )}
          {(agent.isPending || history.isPending) && agentId && !missing && (
            <Loading />
          )}
          {history.isError && (
            <View style={styles.section}>
              <Text style={styles.errorText}>{errorMessage(history.error)}</Text>
              <View style={{ alignSelf: "flex-start" }}>
                <Button
                  text="Reload transcript"
                  icon="RefreshCw"
                  theme={theme}
                  styles={styles}
                  onPress={() =>
                    void cache.resetQueries({
                      queryKey: ["run-transcript", host.id, agentId],
                    })
                  }
                />
              </View>
            </View>
          )}

          {entries.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Transcript</Text>
                {stepCount > 0 && messageCount > 0 && (
                  <SegmentedControl
                    autoWidth
                    value={stepView}
                    onChange={setStepView}
                    styles={styles}
                    options={[
                      { key: "messages", label: "Messages" },
                      { key: "all", label: `All steps (${stepCount})` },
                    ]}
                  />
                )}
              </View>
              {history.hasNextPage && !history.isError && (
                <View style={{ alignSelf: "flex-start" }}>
                  <Button
                    text={
                      history.isFetchingNextPage
                        ? "Loading…"
                        : "Load earlier messages"
                    }
                    variant="outline"
                    size="sm"
                    theme={theme}
                    styles={styles}
                    disabled={history.isFetching}
                    onPress={() => void history.fetchNextPage()}
                  />
                </View>
              )}
              {visibleEntries.map((row) => (
                <TranscriptRow
                  key={row.seqStart}
                  entry={row}
                  styles={styles}
                  theme={theme}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  )
}
