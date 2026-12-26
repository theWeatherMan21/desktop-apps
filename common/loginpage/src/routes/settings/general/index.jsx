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

const CN_FONT_OPTIONS = [
  { value: "Microsoft YaHei", label: "微软雅黑 (Microsoft YaHei)" },
  { value: "DengXian", label: "等线 (DengXian)" },
  { value: "SimSun", label: "宋体 (SimSun)" },
  { value: "FangSong", label: "仿宋 (FangSong)" },
  { value: "KaiTi", label: "楷体 (KaiTi)" },
  { value: "SimHei", label: "黑体 (SimHei)" },
  { value: "PingFang SC", label: "苹方 (PingFang SC)" },
  { value: "LXGW WenKai", label: "霞鹜文楷 (LXGW WenKai)" },
  { value: "Noto Sans CJK SC", label: "思源黑体 (Noto Sans CJK SC)" },
  { value: "Noto Serif CJK SC", label: "思源宋体 (Noto Serif CJK SC)" },
];

const CN_FONT_SIZE_OPTIONS = [
  { value: "9", label: "小五 · 9 pt" },
  { value: "10", label: "10 pt" },
  { value: "10.5", label: "五号 · 10.5 pt" },
  { value: "11", label: "11 pt" },
  { value: "12", label: "小四 · 12 pt" },
  { value: "14", label: "四号 · 14 pt" },
  { value: "15", label: "小三 · 15 pt" },
  { value: "16", label: "三号 · 16 pt" },
  { value: "18", label: "小二 · 18 pt" },
  { value: "22", label: "二号 · 22 pt" },
];

const EN_FONT_OPTIONS = [
  { value: "Calibri", label: "Calibri" },
  { value: "Aptos", label: "Aptos" },
  { value: "Times New Roman", label: "Times New Roman" },
  { value: "Arial", label: "Arial" },
  { value: "Segoe UI", label: "Segoe UI" },
  { value: "Helvetica Neue", label: "Helvetica Neue" },
  { value: "Cambria", label: "Cambria" },
  { value: "Georgia", label: "Georgia" },
  { value: "Cascadia Mono", label: "Cascadia Mono" },
  { value: "Liberation Sans", label: "Liberation Sans" },
  { value: "Liberation Serif", label: "Liberation Serif" },
];

const EN_FONT_SIZE_OPTIONS = ["8", "9", "10", "10.5", "11", "12", "14", "16", "18", "20", "24"].map((s) => ({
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

  const cnFont = () => settings.defaultCnFont ?? defaultDocCenterPrefs.defaultCnFont;
  const cnSize = () => String(settings.defaultCnFontSize ?? defaultDocCenterPrefs.defaultCnFontSize);
  const enFont = () => settings.defaultEnFont ?? defaultDocCenterPrefs.defaultEnFont;
  const enSize = () => String(settings.defaultEnFontSize ?? defaultDocCenterPrefs.defaultEnFontSize);

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardCnEnFonts", "Default Chinese & English Fonts")}</h2>
          <span class={styles.cardSubtitle}>{t("settCardNewDefaultsSub", "Applies to blank new workbooks & documents")}</span>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <div class={styles.rowLabelBlock}>
              <span>{t("settDefaultCnFont", "Chinese default font (East Asian)")}</span>
              <span class={styles.rowDesc}>{t("settDefaultCnFontDesc", "Used for Chinese characters and CJK fallback.")}</span>
            </div>
            <div class={styles.fieldControl}>
              <Select
                options={CN_FONT_OPTIONS}
                value={cnFont()}
                onChange={(v) => setSettings("defaultCnFont", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settDefaultCnFontSize", "Chinese default font size")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={CN_FONT_SIZE_OPTIONS}
                value={cnSize()}
                onChange={(v) => setSettings("defaultCnFontSize", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>

          <div class={styles.row}>
            <div class={styles.rowLabelBlock}>
              <span>{t("settDefaultEnFont", "English / Latin default font")}</span>
              <span class={styles.rowDesc}>{t("settDefaultEnFontDesc", "Used for English letters, numbers, and symbols.")}</span>
            </div>
            <div class={styles.fieldControl}>
              <Select
                options={EN_FONT_OPTIONS}
                value={enFont()}
                onChange={(v) => {
                  setSettings("defaultEnFont", v);
                  setSettings("defaultFont", v);
                }}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settDefaultEnFontSize", "English / Latin default font size")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={EN_FONT_SIZE_OPTIONS}
                value={enSize()}
                onChange={(v) => {
                  setSettings("defaultEnFontSize", v);
                  setSettings("defaultFontSize", v);
                }}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>

          <div class={styles.fontPreviewBox}>
            <span class={styles.fontPreviewLabel}>{t("settFontPreviewLabel", "LIVE PREVIEW")}</span>
            <div class={styles.fontPreviewText}>
              <span style={{ "font-family": `"${cnFont()}", "PingFang SC", sans-serif`, "font-size": `${cnSize()}pt` }}>
                中文效果：上海港至格但斯克舱单跟踪（{cnFont()} · {cnSize()}pt）
              </span>
              <br />
              <span style={{ "font-family": `"${enFont()}", "Helvetica Neue", sans-serif`, "font-size": `${enSize()}pt` }}>
                Latin &amp; Digits: WPSE26124353 / ETA 2026-12-31 ({enFont()} · {enSize()}pt)
              </span>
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
        </div>
      </section>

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
