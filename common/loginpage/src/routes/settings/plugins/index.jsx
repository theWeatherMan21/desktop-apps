import { createMemo } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch, Button } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import { command } from "@/sdk/bridge";
import { exportSettingsJson, importSettingsJson } from "@/services/settings-sync";
import { showToast } from "@/components/toast/toastutil";
import styles from "../general/index.module.css";

export default function PluginsAdvancedSettings() {
  let fileInputRef;

  const macrosOptions = createMemo(() => [
    { value: "disable", label: t("settMacrosDisable", "Disable all macros") },
    { value: "warn", label: t("settMacrosWarn", "Disable with notification") },
    { value: "enable", label: t("settMacrosEnable", "Enable all macros") },
  ]);

  function handleExport() {
    try {
      const json = exportSettingsJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mcallister-doc-center-settings.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(t("settExportOk", "Settings exported as JSON."));
    } catch {
      showToast(t("settImportFail", "Export failed."));
    }
  }

  function handleImportFile(e) {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importSettingsJson(String(reader.result ?? ""));
    };
    reader.readAsText(file);
    e.currentTarget.value = "";
  }

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settSectionBuiltInPlugins", "Business Plugins")}</h2>
          <Button variant="outline" onClick={() => command("settings:openpluginfolder", "")}>
            {t("settOpenPluginFolder", "Open plugins folder")}
          </Button>
        </div>
        <div class={styles.cardBody}>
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
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settSectionAdvanced", "Trust Center & Security")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settMacrosMode", "Macro security")}</span>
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

          <div class={styles.rowAuto}>
            <label for="gpu-mode" class={styles.rowLabelBlock}>
              {t("settGpuUseMode")} *
              <span class={styles.rowDesc}>{t("settingsGpuUseModeDescr")}</span>
            </label>
            <Switch id="gpu-mode" checked={settings.gpuMode !== false} onChange={(v) => setSettings("gpuMode", v)} />
          </div>

          <div class={styles.rowAuto}>
            <label for="chb-alt-key" class={styles.rowLabelBlock}>
              {t("settUseAltKey", "Show Alt keyboard shortcuts")}
            </label>
            <Switch id="chb-alt-key" checked={!!settings.useAltKey} onChange={(v) => setSettings("useAltKey", v)} />
          </div>

          <div class={styles.rowAuto}>
            <label for="chb-screen-reader" class={styles.rowLabelBlock}>
              {t("settScreenReader", "Screen reader optimization")}
            </label>
            <Switch id="chb-screen-reader" checked={!!settings.screenReader} onChange={(v) => setSettings("screenReader", v)} />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardBackup", "Backup & Transfer")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <div class={styles.rowLabelBlock}>
              <span>{t("settBackupTitle", "Export or import all preferences (JSON)")}</span>
              <span class={styles.rowDesc}>{t("settBackupDesc", "Save your configuration to a file or restore it on another Mac.")}</span>
            </div>
            <div class={styles.actionRow}>
              <Button variant="outline" onClick={handleExport}>
                {t("settExportBtn", "Export JSON")}
              </Button>
              <Button variant="outline" onClick={() => fileInputRef?.click()}>
                {t("settImportBtn", "Import JSON")}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                class={styles.hiddenInput}
                onChange={handleImportFile}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
