import { createMemo } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch, TextField, Button } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import { command } from "@/sdk/bridge";
import styles from "../general/index.module.css";

export default function SavingSettings() {
  const intervalOptions = createMemo(() => [
    { value: "realtime", label: t("settIntervalRealtime", "每次改动后自动保存（低开销智能防抖 · 推荐）") },
    { value: "1", label: t("settIntervalMin", "Every $1 minute").replace("$1", "1") },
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

  const encodingOptions = createMemo(() => [
    { value: "65001", label: "UTF-8 (推荐)" },
    { value: "936", label: "GBK (简体中文)" },
    { value: "54936", label: "GB18030 (简体中文扩展)" },
    { value: "950", label: "Big5 (繁体中文)" },
    { value: "1252", label: "Windows-1252 (Western)" },
    { value: "1200", label: "UTF-16 LE" },
  ]);

  const delimiterOptions = createMemo(() => [
    { value: "4", label: t("settDelimComma", "Comma (,)") },
    { value: "2", label: t("settDelimSemicolon", "Semicolon (;)") },
    { value: "1", label: t("settDelimTab", "Tab (\\t)") },
    { value: "3", label: t("settDelimColon", "Colon (:)") },
    { value: "5", label: t("settDelimSpace", "Space") },
  ]);

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardAutoSave", "AutoSave & Local Storage")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-autosave" class={styles.rowLabelBlock}>
              {t("settAutoSaveEnabled", "Enable AutoSave for local files")}
              <span class={styles.rowDesc}>
                {t("settAutoSaveDesc", "事件驱动低开销自动保存：改动停顿 1.5s 空闲帧落盘、连续编辑自动合并、避让单元格/输入法编辑态，切窗自动保底保存（仅针对已保存本地文件）。")}
              </span>
            </label>
            <Switch
              id="chb-autosave"
              checked={settings.autoSaveEnabled !== false}
              onChange={(v) => setSettings("autoSaveEnabled", v)}
            />
          </div>

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settAutoSaveInterval", "AutoSave interval")}</span>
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

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settDefaultSaveDir", "Default local save folder")}</span>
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
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settSectionCompatibility", "Format & Text Encoding")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settDocCompatibleMode", "Preferred format standard")}</span>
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

          <div class={styles.row}>
            <div class={styles.rowLabelBlock}>
              <span>{t("settCsvEncoding", "Default CSV / TXT encoding")}</span>
              <span class={styles.rowDesc}>{t("settCsvEncodingDesc", "Prevents garbled Chinese characters when opening CSV or TXT files.")}</span>
            </div>
            <div class={styles.fieldControl}>
              <Select
                options={encodingOptions()}
                value={String(settings.csvEncoding ?? defaultDocCenterPrefs.csvEncoding)}
                onChange={(v) => setSettings("csvEncoding", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settCsvDelimiter", "Default CSV delimiter")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={delimiterOptions()}
                value={String(settings.csvDelimiter ?? defaultDocCenterPrefs.csvDelimiter)}
                onChange={(v) => setSettings("csvDelimiter", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
