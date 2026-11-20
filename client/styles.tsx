import type { PluginScreenProps } from "@getpaseo/plugin/client"
import { Icon } from "@getpaseo/plugin/client/ui"
import { useMemo } from "react"
import {
  Pressable,
  type PressableStateCallbackType,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { statusLabel } from "./model"

export type Theme = PluginScreenProps["theme"]
export type PressState = PressableStateCallbackType & { hovered?: boolean }

/** Safely adds alpha to hex or rgb colors; falls back to the input color. */
export function withAlpha(color: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha))
  const trimmed = color.trim()
  const hex = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i)
  if (hex) {
    const raw = hex[1]
    const full =
      raw.length === 3
        ? raw
            .split("")
            .map((ch) => ch + ch)
            .join("")
        : raw.slice(0, 6)
    const aa = Math.round(clamped * 255)
      .toString(16)
      .padStart(2, "0")
    return `#${full}${aa}`
  }
  const rgb = trimmed.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*[\d.]+)?\s*\)$/i
  )
  if (rgb) {
    return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${clamped})`
  }
  return color
}

export function useStyles(theme: Theme) {
  const c = theme.colors
  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          minHeight: 0,
          flexDirection: "row",
          backgroundColor: c.surface0,
        },
        column: { flex: 1, minWidth: 0, minHeight: 0 },
        side: {
          width: 308,
          minHeight: 0,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderRightColor: c.border,
          backgroundColor: c.surface0,
        },
        sideHeader: {
          paddingHorizontal: 12,
          paddingTop: 12,
          paddingBottom: 10,
          gap: 8,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: c.border,
        },
        searchRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        },
        searchBox: {
          flex: 1,
          minWidth: 0,
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          backgroundColor: c.surface1,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 7,
          paddingHorizontal: 9,
          height: 32,
        },
        searchBoxFocused: {
          borderColor: withAlpha(c.foreground, 0.28),
        },
        searchInput: {
          flex: 1,
          minWidth: 0,
          color: c.foreground,
          fontSize: 13,
          paddingVertical: 0,
        },
        iconButton: {
          width: 32,
          height: 32,
          borderRadius: 7,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: "transparent",
          alignItems: "center",
          justifyContent: "center",
        },
        iconButtonActive: {
          backgroundColor: withAlpha(c.accent, 0.14),
          borderColor: withAlpha(c.accent, 0.45),
        },
        iconButtonHover: {
          backgroundColor: c.surface1,
        },
        iconButtonDot: {
          position: "absolute",
          top: 5,
          right: 5,
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: c.accent,
        },
        segmented: {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: c.surface1,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          borderRadius: 7,
          padding: 2,
          gap: 2,
        },
        segmentedCompact: {
          alignSelf: "flex-start",
        },
        segment: {
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 5,
          flexShrink: 0,
        },
        segmentFill: {
          flex: 1,
          paddingHorizontal: 8,
        },
        segmentSelected: {
          backgroundColor: c.surface2,
        },
        segmentHover: {
          backgroundColor: withAlpha(c.surface2, 0.55),
        },
        segmentText: {
          color: c.foregroundMuted,
          fontSize: 12,
          fontWeight: "500",
        },
        segmentTextSelected: {
          color: c.foreground,
        },
        filterDrawer: {
          padding: 10,
          gap: 10,
          borderRadius: 8,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          backgroundColor: c.surface1,
        },
        filterGroup: {
          gap: 6,
        },
        activeFiltersStrip: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
          alignItems: "center",
        },
        listContent: {
          padding: 8,
          gap: 2,
        },
        row: {
          paddingHorizontal: 10,
          paddingVertical: 9,
          gap: 3,
          borderRadius: 8,
        },
        rowHover: {
          backgroundColor: c.surface1,
        },
        rowSelected: {
          backgroundColor: c.surface2,
        },
        rowTop: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },
        rowSub: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingLeft: 15,
        },
        rowTitle: {
          flex: 1,
          minWidth: 0,
          color: c.foreground,
          fontSize: 13.5,
          fontWeight: "500",
          lineHeight: 18,
        },
        rowTitleSelected: {
          fontWeight: "600",
        },
        rowTime: {
          color: c.foregroundMuted,
          fontSize: 11.5,
          flexShrink: 0,
        },
        rowMeta: {
          flex: 1,
          minWidth: 0,
          color: c.foregroundMuted,
          fontSize: 12,
          lineHeight: 16,
        },
        rowCount: {
          color: c.foregroundMuted,
          fontSize: 11.5,
          flexShrink: 0,
        },
        rowFail: {
          color: c.statusDanger,
          fontSize: 11.5,
          fontWeight: "500",
          flexShrink: 0,
        },
        rowTags: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 4,
          paddingLeft: 15,
          paddingTop: 3,
        },
        detailHeader: {
          paddingHorizontal: 24,
          paddingTop: 18,
          paddingBottom: 14,
          gap: 10,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: c.border,
          backgroundColor: c.surface0,
        },
        detailHeaderCompact: {
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12,
        },
        detailHeaderInner: {
          width: "100%",
          maxWidth: 820,
          alignSelf: "center",
          gap: 10,
        },
        headerRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        },
        titleGroup: {
          flex: 1,
          minWidth: 160,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        },
        actionsGroup: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },
        bigTitle: {
          color: c.foreground,
          fontSize: 18,
          fontWeight: "600",
          letterSpacing: -0.2,
          flexShrink: 1,
        },
        subtitle: {
          color: c.foregroundMuted,
          fontSize: 12.5,
          lineHeight: 18,
        },
        utilityRow: {
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 6,
        },
        utilityDivider: {
          width: 1,
          height: 14,
          backgroundColor: c.border,
          marginHorizontal: 2,
        },
        scroll: { flex: 1, minHeight: 0 },
        body: {
          width: "100%",
          maxWidth: 820,
          alignSelf: "center",
          paddingHorizontal: 24,
          paddingVertical: 20,
          gap: 16,
        },
        bodyCompact: {
          paddingHorizontal: 16,
          paddingVertical: 14,
          gap: 12,
        },
        sectionHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          minHeight: 28,
        },
        sectionTitleRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
        },
        sectionTitle: {
          color: c.foreground,
          fontSize: 13.5,
          fontWeight: "600",
        },
        countPill: {
          paddingHorizontal: 6,
          paddingVertical: 1,
          borderRadius: 999,
          backgroundColor: c.surface2,
        },
        countPillText: {
          color: c.foregroundMuted,
          fontSize: 11,
          fontWeight: "500",
        },
        section: { gap: 10 },
        runsList: { gap: 10 },
        runCard: {
          padding: 14,
          gap: 10,
          borderRadius: 10,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          backgroundColor: c.surface1,
        },
        runCardFailed: {
          borderColor: withAlpha(c.statusDanger, 0.35),
        },
        runTop: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        },
        runTopLeft: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          flexShrink: 1,
          flexWrap: "wrap",
        },
        runTopRight: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          flexShrink: 0,
        },
        runDate: {
          color: c.foreground,
          fontSize: 13,
          fontWeight: "500",
        },
        runMetaText: {
          color: c.foregroundMuted,
          fontSize: 12,
        },
        runPreview: {
          color: c.foreground,
          fontSize: 13,
          lineHeight: 19.5,
          opacity: 0.88,
        },
        runFooter: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        },
        errorBox: {
          padding: 10,
          borderRadius: 7,
          backgroundColor: withAlpha(c.statusDanger, 0.1),
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: withAlpha(c.statusDanger, 0.25),
        },
        errorText: {
          color: c.statusDanger,
          fontSize: 12.5,
          lineHeight: 18,
        },
        card: {
          padding: 14,
          gap: 10,
          borderRadius: 10,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          backgroundColor: c.surface1,
        },
        factsCard: {
          borderRadius: 10,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          backgroundColor: c.surface1,
          overflow: "hidden",
        },
        factRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: c.border,
        },
        factRowLast: {
          borderBottomWidth: 0,
        },
        factLabel: {
          width: 84,
          color: c.foregroundMuted,
          fontSize: 12,
          flexShrink: 0,
        },
        factValue: {
          flex: 1,
          minWidth: 0,
          color: c.foreground,
          fontSize: 13,
          lineHeight: 18,
        },
        factMono: {
          fontFamily: "Menlo",
          fontSize: 12,
        },
        chips: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
          alignItems: "center",
        },
        chip: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 6,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: "transparent",
        },
        chipHover: {
          backgroundColor: c.surface2,
        },
        chipOn: {
          backgroundColor: withAlpha(c.accent, 0.16),
          borderColor: withAlpha(c.accent, 0.5),
        },
        chipText: {
          color: c.foregroundMuted,
          fontSize: 12,
          fontWeight: "500",
        },
        chipTextOn: {
          color: c.foreground,
        },
        tagPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 7,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: c.surface2,
        },
        tagPillSmall: {
          paddingHorizontal: 6,
          paddingVertical: 1,
        },
        tagText: {
          color: c.foregroundMuted,
          fontSize: 11,
          fontWeight: "500",
        },
        tagEditorBar: {
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 6,
          padding: 8,
          borderRadius: 8,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          backgroundColor: c.surface1,
        },
        tagInput: {
          color: c.foreground,
          backgroundColor: c.surface0,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 6,
          paddingHorizontal: 8,
          paddingVertical: 4,
          fontSize: 12,
          minWidth: 120,
          height: 26,
        },
        button: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          paddingHorizontal: 11,
          height: 30,
          borderRadius: 7,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: "transparent",
        },
        buttonSm: {
          height: 26,
          paddingHorizontal: 8,
          gap: 5,
          borderRadius: 6,
        },
        buttonSubtle: {
          backgroundColor: c.surface1,
          borderColor: c.border,
        },
        buttonGhost: {
          backgroundColor: "transparent",
          borderColor: "transparent",
        },
        buttonPrimary: {
          backgroundColor: c.accent,
          borderColor: c.accent,
        },
        buttonHover: {
          backgroundColor: c.surface1,
        },
        buttonSubtleHover: {
          backgroundColor: c.surface2,
        },
        buttonPressed: {
          opacity: 0.82,
        },
        disabled: { opacity: 0.45 },
        buttonText: {
          color: c.foreground,
          fontSize: 12.5,
          fontWeight: "500",
        },
        buttonTextSm: {
          fontSize: 12,
        },
        buttonTextGhost: {
          color: c.foregroundMuted,
        },
        buttonTextPrimary: {
          color: c.accentForeground,
        },
        linkButton: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 6,
          paddingVertical: 3,
          borderRadius: 5,
          marginHorizontal: -6,
        },
        linkButtonHover: {
          backgroundColor: c.surface2,
        },
        linkText: {
          color: c.foregroundMuted,
          fontSize: 12,
          fontWeight: "500",
        },
        linkTextHover: {
          color: c.foreground,
        },
        dot: { width: 7, height: 7, borderRadius: 3.5, flexShrink: 0 },
        badge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 8,
          paddingVertical: 2.5,
          borderRadius: 999,
        },
        badgeDot: { width: 5.5, height: 5.5, borderRadius: 3 },
        badgeText: { fontSize: 11.5, fontWeight: "500" },
        label: {
          color: c.foregroundMuted,
          fontSize: 11.5,
          fontWeight: "500",
        },
        text: { color: c.foreground, fontSize: 13, lineHeight: 19 },
        muted: { color: c.foregroundMuted, fontSize: 12.5, lineHeight: 18 },
        state: {
          flex: 1,
          padding: 32,
          gap: 10,
          alignItems: "center",
          justifyContent: "center",
        },
        stateText: {
          color: c.foregroundMuted,
          fontSize: 13,
          textAlign: "center",
        },
        message: { gap: 6, minWidth: 0 },
        userMessage: {
          padding: 14,
          borderRadius: 10,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.border,
          backgroundColor: c.surface1,
        },
        stepRow: {
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 7,
          borderRadius: 7,
          backgroundColor: c.surface1,
        },
        stepHeader: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        },
        mono: {
          color: c.foreground,
          fontSize: 12,
          lineHeight: 17,
          fontFamily: "Menlo",
        },
        modalHeaderRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        },
      }),
    [c]
  )
}

export type Styles = ReturnType<typeof useStyles>

export function statusColor(theme: Theme, status: string) {
  const c = theme.colors
  if (status === "active" || status === "succeeded") return c.statusSuccess
  if (status === "paused" || status === "running" || status === "pending")
    return c.statusWarning
  if (status === "failed") return c.statusDanger
  return c.foregroundMuted
}

export function StatusBadge({
  status,
  theme,
  styles,
}: {
  status: string
  theme: Theme
  styles: Styles
}) {
  const color = statusColor(theme, status)
  const isNeutral = color === theme.colors.foregroundMuted
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: isNeutral
            ? theme.colors.surface2
            : withAlpha(color, 0.15),
        },
      ]}
    >
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }]}>{statusLabel(status)}</Text>
    </View>
  )
}

export function Button({
  text,
  icon,
  trailingIcon,
  onPress,
  styles,
  theme,
  variant = "outline",
  size = "md",
  disabled,
}: {
  text: string
  icon?: string
  trailingIcon?: string
  onPress: () => void
  styles: Styles
  theme: Theme
  variant?: "primary" | "outline" | "subtle" | "ghost"
  size?: "sm" | "md"
  disabled?: boolean
}) {
  const iconSize = size === "sm" ? 13 : 14
  const iconColor =
    variant === "primary"
      ? theme.colors.accentForeground
      : variant === "ghost"
        ? theme.colors.foregroundMuted
        : theme.colors.foreground
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={(state: PressState) => [
        styles.button,
        size === "sm" && styles.buttonSm,
        variant === "primary" && styles.buttonPrimary,
        variant === "subtle" && styles.buttonSubtle,
        variant === "ghost" && styles.buttonGhost,
        state.hovered &&
          !disabled &&
          variant !== "primary" &&
          (variant === "subtle" ? styles.buttonSubtleHover : styles.buttonHover),
        state.pressed && !disabled && styles.buttonPressed,
        disabled && styles.disabled,
      ]}
    >
      {icon && <Icon name={icon} size={iconSize} color={iconColor} />}
      <Text
        style={[
          styles.buttonText,
          size === "sm" && styles.buttonTextSm,
          variant === "ghost" && styles.buttonTextGhost,
          variant === "primary" && styles.buttonTextPrimary,
        ]}
      >
        {text}
      </Text>
      {trailingIcon && (
        <Icon name={trailingIcon} size={iconSize} color={iconColor} />
      )}
    </Pressable>
  )
}

export function IconButton({
  icon,
  label,
  onPress,
  styles,
  theme,
  active,
  indicator,
  disabled,
}: {
  icon: string
  label: string
  onPress: () => void
  styles: Styles
  theme: Theme
  active?: boolean
  indicator?: boolean
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      style={(state: PressState) => [
        styles.iconButton,
        active && styles.iconButtonActive,
        state.hovered && !disabled && !active && styles.iconButtonHover,
        state.pressed && !disabled && styles.buttonPressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon
        name={icon}
        size={15}
        color={active ? theme.colors.foreground : theme.colors.foregroundMuted}
      />
      {indicator && !active && <View style={styles.iconButtonDot} />}
    </Pressable>
  )
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  styles,
  autoWidth,
}: {
  options: { key: T; label: string }[]
  value: T
  onChange: (next: T) => void
  styles: Styles
  autoWidth?: boolean
}) {
  return (
    <View style={[styles.segmented, autoWidth && styles.segmentedCompact]}>
      {options.map((opt) => {
        const selected = opt.key === value
        return (
          <Pressable
            key={opt.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(opt.key)}
            style={(state: PressState) => [
              styles.segment,
              !autoWidth && styles.segmentFill,
              selected && styles.segmentSelected,
              !selected && state.hovered && styles.segmentHover,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.segmentText,
                selected && styles.segmentTextSelected,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Chip({
  text,
  on,
  onPress,
  styles,
}: {
  text: string
  on: boolean
  onPress: () => void
  styles: Styles
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={(state: PressState) => [
        styles.chip,
        on && styles.chipOn,
        !on && state.hovered && styles.chipHover,
      ]}
    >
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{text}</Text>
    </Pressable>
  )
}

export function Tags({
  tags,
  styles,
  small,
}: {
  tags: string[]
  styles: Styles
  small?: boolean
}) {
  if (tags.length === 0) return null
  return (
    <View style={small ? styles.rowTags : styles.chips}>
      {tags.map((tag) => (
        <View
          key={tag}
          style={[styles.tagPill, small && styles.tagPillSmall]}
        >
          <Text style={styles.tagText}>#{tag}</Text>
        </View>
      ))}
    </View>
  )
}
