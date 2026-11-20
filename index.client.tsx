import type {
  PluginClientContext,
  PluginSidebarItemProps,
} from "@getpaseo/plugin/client"
import { SidebarRow } from "@getpaseo/plugin/client/ui"
import { SchedulesScreen } from "./client/schedules-screen"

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
  client.addSidebarHeaderItem({
    id: "schedules",
    title: "Schedule runs",
    Component: SchedulesItem,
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
  return () => {}
}
