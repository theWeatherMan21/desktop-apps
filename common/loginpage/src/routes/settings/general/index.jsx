import { createMemo, Show } from "solid-js";
import { t } from "@/services/l10n";
import { Select, TextField } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import {
  availableLangs,
  userNameError,
  setUserNameError,
  textDirectionChanged,
  langRestartPending,
} from "@/services/settings-sync";
import { command } from "@/sdk/bridge";
import styles from "./index.module.css";

const FONT_OPTIONS = [
  { value: "Aptos", label: "Aptos" },
  { value: "Calibri", label: "Calibri" },
  { value: "DengXian", label: "等线 (DengXian)" },
  { value: "Microsoft YaHei", label: "微软雅黑 (Microsoft YaHei)" },
  { value: "SimSun", label: "宋体 (SimSun)" },
  { value: "FangSong", label: "仿宋 (FangSong)" },
  { value: "SimHei", label: "黑体 (SimHei)" },
  { value: "KaiTi", label: "楷体 (KaiTi)" },
  { value: "PingFang SC", label: "苹方 (PingFang SC)" },
  { value: "Arial", label: "Arial" },
  { value: "Times New Roman", label: "Times New Roman" },
  { value: "Segoe UI", label: "Segoe UI" },
  { value: "Helvetica Neue", label: "Helvetica Neue" },
];

const FONT_SIZE_OPTIONS = ["9", "10", "10.5", "11", "12", "14", "16"].map((s) => ({
  value: s,
  label: `${s} pt`,
}));

export default function GeneralSettings() {
  const languageOptions = createMemo(() =>
    availableLangs().map((l) => ({
      value: l.code,
      label: l.name,
      sublabel: l.enname,
    })),
  );

  const unitOptions = createMemo(() => [
    { value: "cm", label: t("settUnitCm", "Centimeters (cm)") },
    { value: "mm", label: t("settUnitMm", "Millimeters (mm)") },
    { value: "in", label: t("settUnitIn", "Inches (in)") },
    { value: "pt", label: t("settUnitPt", "Points (pt)") },
  ]);

  const openFileOptions = createMemo(() => [
    { value: "tab", label: t("settOptLaunchInTab") },
    { value: "window", label: t("settOptLaunchInWindow") },
  ]);

  function handleResetUserName() {
    command("settings:get", "username");
  }

  return (
    <div class={styles.page}>
      <div class={styles.form}>
        <div class={styles.formHeader}>
          <button class={styles.resetLink} onClick={handleResetUserName}>
            {t("settResetUserName")}
          </button>
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settUserName")}</span>
          <div class={styles.fieldControl}>
            <TextField
              class={styles.fullWidth}
              value={settings.userName}
              validationState={userNameError() ? "invalid" : "valid"}
              onChange={(v) => {
                setUserNameError(false);
                setSettings("userName", v);
              }}
            >
              <TextField.Input placeholder={t("settingsUserNamePlaceholder")} />
            </TextField>
          </div>
        </div>

        <Show when={languageOptions().length}>
          <div class={styles.fieldRow}>
            <span class={styles.fieldLabel}>
              {t("settLanguage")}
              {(textDirectionChanged() || langRestartPending()) && " *"}
            </span>
            <div class={styles.fieldControl}>
              <Select
                options={languageOptions()}
                value={settings.lang}
                onChange={(v) => setSettings("lang", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>
        </Show>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settOptLaunchMode")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={openFileOptions()}
              value={settings.launchMode}
              onChange={(v) => setSettings("launchMode", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.divider} />
        <h2 class={styles.sectionTitle}>{t("settSectionNewDefaults", "Defaults for New Documents")}</h2>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settDefaultFont", "Default font")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={FONT_OPTIONS}
              value={settings.defaultFont ?? defaultDocCenterPrefs.defaultFont}
              onChange={(v) => setSettings("defaultFont", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settDefaultFontSize", "Default font size")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={FONT_SIZE_OPTIONS}
              value={String(settings.defaultFontSize ?? defaultDocCenterPrefs.defaultFontSize)}
              onChange={(v) => setSettings("defaultFontSize", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settUnit", "Measurement unit")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={unitOptions()}
              value={settings.unit ?? defaultDocCenterPrefs.unit}
              onChange={(v) => setSettings("unit", v)}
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
