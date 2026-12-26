import { createMemo, Show } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import { systemThemeEnabled } from "@/services/settings-sync";
import styles from "../general/index.module.css";

const ZOOM_PRESETS = ["70", "80", "90", "100", "110", "120", "150", "175", "200"];

export default function AppearanceSettings() {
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

  const zoomOptions = createMemo(() => [
    { value: "-3", label: t("settZoomLastUsed", "Last used") },
    ...ZOOM_PRESETS.map((z) => ({ value: z, label: `${z}%` })),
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
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardTheme", "Theme & Scaling")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settUITheme")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={themeOptions()}
                value={settings.theme ?? "theme-white"}
                onChange={(v) => setSettings("theme", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>

          <div class={styles.rowAuto}>
            <label for="chb-dark-canvas" class={styles.rowLabelBlock}>
              {t("settDarkCanvas", "Use dark document canvas in dark mode")}
              <span class={styles.rowDesc}>{t("settDarkCanvasDesc", "When off, pages stay white like MS Word even with dark chrome.")}</span>
            </label>
            <Switch
              id="chb-dark-canvas"
              checked={!!settings.darkContentCanvas}
              onChange={(v) => setSettings("darkContentCanvas", v)}
            />
          </div>

          <Show when={settings.scaling}>
            <div class={styles.row}>
              <span class={styles.rowLabelBlock}>{t("settScaling")} *</span>
              <div class={styles.fieldControl}>
                <Select
                  options={scalingOptions()}
                  value={settings.scaling ?? "auto"}
                  onChange={(v) => setSettings("scaling", v)}
                  disallowEmptySelection
                >
                  <Select.Trigger class={styles.fullWidth} />
                  <Select.Content />
                </Select>
              </div>
            </div>
          </Show>

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settDefaultZoom", "Default zoom")}</span>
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
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardRibbon", "Ribbon & Layout")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settTabStyle", "Tab style")}</span>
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

          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settTabBg", "Tab background")}</span>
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

          <div class={styles.rowAuto}>
            <label for="chb-compact-tb" class={styles.rowLabelBlock}>
              {t("settCompactToolbar", "Use compact ribbon toolbar")}
              <span class={styles.rowDesc}>{t("settCompactToolbarDesc", "Reduces ribbon height to show more content rows.")}</span>
            </label>
            <Switch
              id="chb-compact-tb"
              checked={!!settings.compactToolbar}
              onChange={(v) => setSettings("compactToolbar", v)}
            />
          </div>

          <div class={styles.rowAuto}>
            <label for="chb-left-bar" class={styles.rowLabelBlock}>
              {t("settShowEditorLeftBar", "Show editor left icon sidebar")}
              <span class={styles.rowDesc}>
                {t("settShowEditorLeftBarDesc", "Hidden by default for a wider MS Office-style canvas. Cmd+F opens floating search.")}
              </span>
            </label>
            <Switch
              id="chb-left-bar"
              checked={!!settings.showEditorLeftBar}
              onChange={(v) => setSettings("showEditorLeftBar", v)}
            />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardQat", "Quick Access Toolbar")}</h2>
          <span class={styles.cardSubtitle}>{t("settCardQatSub", "Choose buttons shown in the title bar")}</span>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.inlineGrid2}>
            <div class={styles.rowAuto}>
              <label for="qat-save" class={styles.rowLabelBlock}>{t("settQatSave", "Save")}</label>
              <Switch id="qat-save" checked={settings.qatSave !== false} onChange={(v) => setSettings("qatSave", v)} />
            </div>
            <div class={styles.rowAuto}>
              <label for="qat-undo" class={styles.rowLabelBlock}>{t("settQatUndo", "Undo")}</label>
              <Switch id="qat-undo" checked={settings.qatUndo !== false} onChange={(v) => setSettings("qatUndo", v)} />
            </div>
            <div class={styles.rowAuto}>
              <label for="qat-redo" class={styles.rowLabelBlock}>{t("settQatRedo", "Redo")}</label>
              <Switch id="qat-redo" checked={settings.qatRedo !== false} onChange={(v) => setSettings("qatRedo", v)} />
            </div>
            <div class={styles.rowAuto}>
              <label for="qat-print" class={styles.rowLabelBlock}>{t("settQatPrint", "Print")}</label>
              <Switch id="qat-print" checked={settings.qatPrint !== false} onChange={(v) => setSettings("qatPrint", v)} />
            </div>
            <div class={styles.rowAuto}>
              <label for="qat-qprint" class={styles.rowLabelBlock}>{t("settQatQuickPrint", "Quick Print")}</label>
              <Switch id="qat-qprint" checked={!!settings.qatQuickPrint} onChange={(v) => setSettings("qatQuickPrint", v)} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
