import { defineSettings, defineSubscription } from "@getpaseo/plugin"
import { z } from "zod"

const sidebarPosition = z.enum(["header", "footer"])
export type SidebarPosition = z.infer<typeof sidebarPosition>

export const displaySettings = defineSettings({
  id: "display",
  scope: "host",
  version: 1,
  schema: z.object({ sidebarPosition: sidebarPosition.default("header") }),
})

export const watchSidebarPosition = defineSubscription({
  name: "sidebar.position",
  input: z.object({}),
  event: z.object({ sidebarPosition }),
})
