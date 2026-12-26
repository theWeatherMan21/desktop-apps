import { createMemo } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch, Button } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import { command } from "@/sdk/bridge";
import styles from "../general/index.module.css";

export default function PluginsAdvancedSettings() {
  const macrosOptions = createMemo(() => [
    { value: "disable", label: t("settMacrosDisable", "Disable all macros") },
    { value: "warn", label: t("settMacrosWarn", "Disable with notification") },
    { value: "enable", label: t("settMacrosEnable", "Enable all macros") },
  ]);

  return (
    <div class={styles.page}>
      <div class={styles.form}>
        <h2 class={styles.sectionTitle}>{t("settSectionBuiltInPlugins", "Business Plugins")}</h2>

        <div class={styles.pluginCard}>
          <div class={styles.pluginMeta}>
            <span class={styles.pluginName}>Mail Radar (Weather Observatory)</span>
            <span class={styles.pluginDesc}>
              {t("settPluginMailRadarDesc", "Matches shipment orders with local Weather Observatory email threads and updates Column A status badges.")}
            </span>
          </div>
          <span class={styles.pluginBadge}>{t("settPluginActive", "Active")}</span>
        </div>

        <div class={styles.pluginCard}>
          <div class={styles.pluginMeta}>
            <span class={styles.pluginName}>ShipTrack</span>
            <span class={styles.pluginDesc}>
              {t("settPluginShipTrackDesc", "Auto-loads on startup and refreshes container schedules every 6 hours by default.")}
            </span>
          </div>
          <span class={styles.pluginBadge}>{t("settPluginActive", "Active")}</span>
        </div>

        <div>
          <Button variant="outline" onClick={() => command("settings:openpluginfolder", "")}>
            {t("settOpenPluginFolder", "Open plugins folder")}
          </Button>
        </div>

        <div class={styles.divider} />
        <h2 class={styles.sectionTitle}>{t("settSectionAdvanced", "Advanced & Security")}</h2>

        <div class={styles.fieldRowAuto}>
          <label for="gpu-mode" class={styles.fieldLabelBlock}>
            {t("settGpuUseMode")} *
            <span class={styles.fieldDescription}>{t("settingsGpuUseModeDescr")}</span>
          </label>
          <Switch
            id="gpu-mode"
            checked={settings.gpuMode}
            onChange={(v) => setSettings("gpuMode", v)}
          />
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settMacrosMode", "Macro security")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={macrosOptions()}
              value={settings.macrosMode ?? defaultDocCenterPrefs.macrosMode}
              onChange={(v) => setSettings("macrosMode", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-alt-key" class={styles.fieldLabelBlock}>
            {t("settUseAltKey", "Show Alt keyboard shortcuts")}
          </label>
          <Switch
            id="chb-alt-key"
            checked={!!settings.useAltKey}
            onChange={(v) => setSettings("useAltKey", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-screen-reader" class={styles.fieldLabelBlock}>
            {t("settScreenReader", "Screen reader optimization")}
          </label>
          <Switch
            id="chb-screen-reader"
            checked={!!settings.screenReader}
            onChange={(v) => setSettings("screenReader", v)}
          />
        </div>
      </div>
    </div>
  );
}
