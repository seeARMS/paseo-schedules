import type { PluginServerContext } from "@getpaseo/plugin/server"
import { readSchedules, runScheduleAction } from "./server/schedules"
import { displaySettings, watchSidebarPosition } from "./shared/preferences"
import { listSchedules, scheduleAction, tagSettings } from "./shared/schedules"

export default function contribute(server: PluginServerContext) {
  server.registerSettings(tagSettings)
  const display = server.registerSettings(displaySettings)
  server.handle(watchSidebarPosition, (_input, { push, signal }) => {
    let changedSinceSubscribe = false
    const stopWatching = display.subscribe(async (next) => {
      if (next.status === "ready") {
        changedSinceSubscribe = true
        await push(next.values)
      }
    })
    signal.addEventListener("abort", stopWatching, { once: true })
    void display.read().then((current) => {
      if (!changedSinceSubscribe && current.status === "ready") return push(current.values)
    }).catch((error: unknown) => {
      console.error("Could not read the Schedule runs sidebar position", error)
    })
  })
  server.handle(listSchedules, readSchedules)
  server.handle(scheduleAction, runScheduleAction)
  return () => {}
}
