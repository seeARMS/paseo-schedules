import type { PluginServerContext } from "@getpaseo/plugin/server"
import { readSchedules, runScheduleAction } from "./server/schedules"
import { listSchedules, scheduleAction, tagSettings } from "./shared/schedules"

export default function contribute(server: PluginServerContext) {
  server.registerSettings(tagSettings)
  server.handle(listSchedules, readSchedules)
  server.handle(scheduleAction, runScheduleAction)
  return () => {}
}
