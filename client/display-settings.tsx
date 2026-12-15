import { useSettings } from "@getpaseo/plugin/client"
import { SettingsCard, SettingsSection, SettingsSelect } from "@getpaseo/plugin/client/ui"
import { displaySettings, type SidebarPosition } from "../shared/preferences"

export function DisplaySettings() {
  const settings = useSettings(displaySettings)

  return (
    <SettingsSection title="Sidebar">
      <SettingsCard>
        <SettingsSelect<SidebarPosition>
          label="Sidebar position"
          hint="Applies to clients connected to this Paseo host."
          value={settings.status === "ready" ? settings.values.sidebarPosition : "header"}
          options={[
            { label: "Header", value: "header" },
            { label: "Footer", value: "footer" },
          ]}
          disabled={settings.status !== "ready" || settings.saving}
          error={"error" in settings ? settings.error : settings.saveError}
          onValueChange={(sidebarPosition) => {
            if (settings.status === "ready") {
              void settings.save({ sidebarPosition }, settings.revision)
            }
          }}
        />
      </SettingsCard>
    </SettingsSection>
  )
}
