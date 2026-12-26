import { createMemo, Show } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch, TextField } from "@/components";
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

  const fontRenderOptions = createMemo(() => [
    { value: "1", label: t("settFontRenderMac", "macOS style") },
    { value: "0", label: t("settFontRenderWin", "Windows style") },
    { value: "2", label: t("settFontRenderNative", "Native system") },
  ]);

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardIdentity", "Identity & Startup")}</h2>
          <button
            type="button"
            class={styles.resetLink}
            onClick={() => command("settings:get", "username")}
          >
            {t("settResetUserName")}
          </button>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <div class={styles.rowLabelBlock}>
              <span>{t("settUserName")}</span>
              <span class={styles.rowDesc}>{t("settUserNameDesc", "Used for comments and document author metadata.")}</span>
            </div>
            <div class={styles.fieldControl}>
              <TextField
                class={styles.fullWidth}
                value={settings.userName ?? ""}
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
            <div class={styles.row}>
              <span class={styles.rowLabelBlock}>
                {t("settLanguage")}
                {(textDirectionChanged() || langRestartPending()) && " *"}
              </span>
              <div class={styles.fieldControl}>
                <Select
                  options={languageOptions()}
                  value={settings.lang ?? "en-US"}
                  onChange={(v) => setSettings("lang", v)}
                  disallowEmptySelection
                >
                  <Select.Trigger class={styles.fullWidth} />
                  <Select.Content />
                </Select>
              </div>
            </div>
          </Show>

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settOptLaunchMode")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={openFileOptions()}
                value={settings.launchMode ?? "tab"}
                onChange={(v) => setSettings("launchMode", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settSectionNewDefaults", "Defaults for New Documents")}</h2>
          <span class={styles.cardSubtitle}>{t("settCardNewDefaultsSub", "Applies to blank new workbooks & documents")}</span>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settDefaultFont", "Default font")}</span>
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

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settDefaultFontSize", "Default font size")}</span>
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

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settUnit", "Measurement unit")}</span>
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

          <div class={styles.rowAuto}>
            <label for="chb-cn-sizes" class={styles.rowLabelBlock}>
              {t("settChineseFontSizes", "Use Chinese font size names (e.g. 五号 / 小四)")}
              <span class={styles.rowDesc}>{t("settChineseFontSizesDesc", "When disabled, displays Western numeric point sizes.")}</span>
            </label>
            <Switch
              id="chb-cn-sizes"
              checked={settings.chineseFontSizes !== false}
              onChange={(v) => setSettings("chineseFontSizes", v)}
            />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardFontRender", "Font Rendering")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settFontRenderMode", "Font hinting style")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={fontRenderOptions()}
                value={String(settings.fontRenderMode ?? defaultDocCenterPrefs.fontRenderMode)}
                onChange={(v) => setSettings("fontRenderMode", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>

          <div class={styles.rowAuto}>
            <label for="chb-font-cache" class={styles.rowLabelBlock}>
              {t("settFontCacheMode", "Enable glyph cache optimization")}
              <span class={styles.rowDesc}>{t("settFontCacheModeDesc", "Smoother scrolling in large spreadsheets and CJK documents.")}</span>
            </label>
            <Switch
              id="chb-font-cache"
              checked={settings.fontCacheMode !== false}
              onChange={(v) => setSettings("fontCacheMode", v)}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
