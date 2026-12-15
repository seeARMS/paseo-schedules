import type {
  PluginClientContext,
  PluginSidebarItemProps,
} from "@getpaseo/plugin/client"
import { SidebarRow } from "@getpaseo/plugin/client/ui"
import { DisplaySettings } from "./client/display-settings"
import { SchedulesScreen } from "./client/schedules-screen"
import { watchSidebarPosition, type SidebarPosition } from "./shared/preferences"

function SchedulesItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="CalendarClock"
      active={currentScreen?.screenId === "schedules"}
      onPress={() => openScreen({ screenId: "schedules" })}
    />
  )
}

export default function contribute(client: PluginClientContext) {
  client.addScreen({
    id: "schedules",
    title: "Schedule runs",
    Component: SchedulesScreen,
  })
  client.addSettingsScreen({
    id: "display",
    title: "Display",
    icon: "PanelLeft",
    Component: DisplaySettings,
  })
  const sidebarItem = {
    id: "schedules",
    title: "Schedule runs",
    Component: SchedulesItem,
  }
  let position: SidebarPosition = "header"
  let removeSidebarItem = client.addSidebarHeaderItem(sidebarItem)
  const stopWatching = client.subscribe(watchSidebarPosition, {}, ({ sidebarPosition }) => {
    if (sidebarPosition === position) return
    removeSidebarItem()
    removeSidebarItem =
      sidebarPosition === "footer"
        ? client.addSidebarFooterItem(sidebarItem)
        : client.addSidebarHeaderItem(sidebarItem)
    position = sidebarPosition
  })
  client.addCommandCenterItem({
    id: "open-schedules",
    title: "Browse schedule runs",
    icon: "CalendarClock",
    context: "global",
    onSelect({ openScreen }) {
      openScreen({ screenId: "schedules" })
    },
  })
  return () => {
    stopWatching()
    removeSidebarItem()
  }
}
