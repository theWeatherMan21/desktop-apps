import { createMemo } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch, TextField, Button } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import { command } from "@/sdk/bridge";
import styles from "../general/index.module.css";

export default function SavingSettings() {
  const intervalOptions = createMemo(() => [
    { value: "1", label: t("settIntervalMin", "Every 1 minute").replace("$1", "1") },
    { value: "2", label: t("settIntervalMins", "Every $1 minutes").replace("$1", "2") },
    { value: "5", label: t("settIntervalMins", "Every $1 minutes").replace("$1", "5") },
    { value: "10", label: t("settIntervalMins", "Every $1 minutes").replace("$1", "10") },
    { value: "15", label: t("settIntervalMins", "Every $1 minutes").replace("$1", "15") },
    { value: "30", label: t("settIntervalMins", "Every $1 minutes").replace("$1", "30") },
  ]);

  const compatOptions = createMemo(() => [
    { value: "ooxml", label: t("settCompatOoxml", "OOXML (.docx / .xlsx / .pptx)") },
    { value: "odf", label: t("settCompatOdf", "OpenDocument (.odt / .ods / .odp)") },
    { value: "legacy", label: t("settCompatLegacy", "Legacy compatibility") },
  ]);

  return (
    <div class={styles.page}>
      <div class={styles.form}>
        <div class={styles.fieldRowAuto}>
          <label for="chb-autosave" class={styles.fieldLabelBlock}>
            {t("settAutoSaveEnabled", "Enable AutoSave for local files")}
            <span class={styles.fieldDescription}>
              {t("settAutoSaveDesc", "Automatically saves modified existing local files on schedule without prompting for new unsaved documents.")}
            </span>
          </label>
          <Switch
            id="chb-autosave"
            checked={settings.autoSaveEnabled !== false}
            onChange={(v) => setSettings("autoSaveEnabled", v)}
          />
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settAutoSaveInterval", "AutoSave interval")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={intervalOptions()}
              value={String(settings.autoSaveInterval ?? defaultDocCenterPrefs.autoSaveInterval)}
              onChange={(v) => setSettings("autoSaveInterval", v)}
              disabled={settings.autoSaveEnabled === false}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settDefaultSaveDir", "Default local save folder")}</span>
          <div class={styles.folderRow}>
            <TextField
              class={styles.folderInput}
              value={settings.defaultSaveDir ?? ""}
              onChange={(v) => setSettings("defaultSaveDir", v)}
            >
              <TextField.Input placeholder={t("settDefaultSaveDirPlaceholder", "System default location")} />
            </TextField>
            <Button variant="outline" onClick={() => command("settings:pickfolder", "")}>
              {t("btnBrowse", "Browse")}
            </Button>
            <Button variant="outline" onClick={() => setSettings("defaultSaveDir", "")}>
              {t("menuClear", "Clear")}
            </Button>
          </div>
        </div>

        <div class={styles.divider} />
        <h2 class={styles.sectionTitle}>{t("settSectionCompatibility", "File Compatibility")}</h2>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settDocCompatibleMode", "Preferred format standard")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={compatOptions()}
              value={settings.docCompatibleMode ?? defaultDocCenterPrefs.docCompatibleMode}
              onChange={(v) => setSettings("docCompatibleMode", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}
