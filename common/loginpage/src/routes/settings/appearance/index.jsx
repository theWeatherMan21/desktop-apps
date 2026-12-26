import { createMemo, Show } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import { systemThemeEnabled } from "@/services/settings-sync";
import styles from "../general/index.module.css";

const ZOOM_PRESETS = ["70", "80", "90", "100", "110", "120", "150", "175", "200"];

export default function AppearanceSettings() {
  const zoomOptions = createMemo(() => [
    { value: "-3", label: t("settZoomLastUsed", "Last used") },
    ...ZOOM_PRESETS.map((z) => ({ value: z, label: `${z}%` })),
  ]);
  const themeOptions = createMemo(() =>
    [
      systemThemeEnabled() && { value: "theme-system", label: t("settOptThemeSystem") },
      { value: "theme-white", label: t("settOptThemeWhite") },
      { value: "theme-night", label: t("settOptThemeNight") },
      { value: "theme-light", label: t("settOptThemeLight") },
      { value: "theme-classic-light", label: t("settOptThemeClassicLight") },
      { value: "theme-dark", label: t("settOptThemeDark") },
      { value: "theme-contrast-dark", label: t("settOptThemeContrastDark") },
      { value: "theme-gray", label: t("settOptThemeGray") },
    ].filter(Boolean),
  );

  const scalingOptions = createMemo(() => [
    { value: "auto", label: t("settOptScalingAuto") },
    { value: "100", label: "100%" },
    { value: "125", label: "125%" },
    { value: "150", label: "150%" },
    { value: "175", label: "175%" },
    { value: "200", label: "200%" },
    { value: "250", label: "250%" },
    { value: "300", label: "300%" },
  ]);

  const tabStyleOptions = createMemo(() => [
    { value: "fill", label: t("settTabStyleFill", "Fill") },
    { value: "line", label: t("settTabStyleLine", "Underline") },
  ]);

  const tabBgOptions = createMemo(() => [
    { value: "toolbar", label: t("settTabBgToolbar", "Toolbar color") },
    { value: "header", label: t("settTabBgHeader", "Header color") },
  ]);

  return (
    <div class={styles.page}>
      <div class={styles.form}>
        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settUITheme")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={themeOptions()}
              value={settings.theme}
              onChange={(v) => setSettings("theme", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <Show when={settings.scaling}>
          <div class={styles.fieldRow}>
            <span class={styles.fieldLabel}>{t("settScaling")} *</span>
            <div class={styles.fieldControl}>
              <Select
                options={scalingOptions()}
                value={settings.scaling}
                onChange={(v) => setSettings("scaling", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>
        </Show>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settDefaultZoom", "Default zoom")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={zoomOptions()}
              value={String(settings.defaultZoom ?? defaultDocCenterPrefs.defaultZoom)}
              onChange={(v) => setSettings("defaultZoom", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settTabStyle", "Tab style")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={tabStyleOptions()}
              value={settings.tabStyle ?? defaultDocCenterPrefs.tabStyle}
              onChange={(v) => setSettings("tabStyle", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settTabBg", "Tab background")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={tabBgOptions()}
              value={settings.tabBackground ?? defaultDocCenterPrefs.tabBackground}
              onChange={(v) => setSettings("tabBackground", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.divider} />
        <h2 class={styles.sectionTitle}>{t("settSectionEditorView", "Editor Display Options")}</h2>

        <div class={styles.fieldRowAuto}>
          <label for="chb-left-bar" class={styles.fieldLabelBlock}>
            {t("settShowEditorLeftBar", "Show editor left icon sidebar")}
            <span class={styles.fieldDescription}>
              {t("settShowEditorLeftBarDesc", "Hidden by default for a wider MS Office-style canvas. Cmd+F opens floating search.")}
            </span>
          </label>
          <Switch
            id="chb-left-bar"
            checked={!!settings.showEditorLeftBar}
            onChange={(v) => setSettings("showEditorLeftBar", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-gridlines" class={styles.fieldLabelBlock}>
            {t("settShowGridlines", "Show gridlines")}
          </label>
          <Switch
            id="chb-gridlines"
            checked={settings.showGridlines !== false}
            onChange={(v) => setSettings("showGridlines", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-headings" class={styles.fieldLabelBlock}>
            {t("settShowHeadings", "Show row and column headings")}
          </label>
          <Switch
            id="chb-headings"
            checked={settings.showHeadings !== false}
            onChange={(v) => setSettings("showHeadings", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-formulabar" class={styles.fieldLabelBlock}>
            {t("settShowFormulaBar", "Show formula bar")}
          </label>
          <Switch
            id="chb-formulabar"
            checked={settings.showFormulaBar !== false}
            onChange={(v) => setSettings("showFormulaBar", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-zeros" class={styles.fieldLabelBlock}>
            {t("settShowZeros", "Show a zero in cells that have zero value")}
          </label>
          <Switch
            id="chb-zeros"
            checked={settings.showZeros !== false}
            onChange={(v) => setSettings("showZeros", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-hscroll" class={styles.fieldLabelBlock}>
            {t("settShowHScroll", "Show horizontal scrollbar")}
          </label>
          <Switch
            id="chb-hscroll"
            checked={settings.showHScroll !== false}
            onChange={(v) => setSettings("showHScroll", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-vscroll" class={styles.fieldLabelBlock}>
            {t("settShowVScroll", "Show vertical scrollbar")}
          </label>
          <Switch
            id="chb-vscroll"
            checked={settings.showVScroll !== false}
            onChange={(v) => setSettings("showVScroll", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-smooth-scroll" class={styles.fieldLabelBlock}>
            {t("settSmoothScroll", "Enable smooth scrolling")}
          </label>
          <Switch
            id="chb-smooth-scroll"
            checked={settings.smoothScroll !== false}
            onChange={(v) => setSettings("smoothScroll", v)}
          />
        </div>
      </div>
    </div>
  );
}
