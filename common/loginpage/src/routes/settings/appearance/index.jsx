import { createMemo, For, Show } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import { systemThemeEnabled } from "@/services/settings-sync";
import styles from "../general/index.module.css";

const ZOOM_PRESETS = ["70", "80", "90", "100", "110", "120", "150", "175", "200"];

const WO_ACCENTS = [
  { id: "nous", fill: "#0000f2", onBrand: "#f2f2f2", key: "woAccentNous", fallback: "Nous 蓝" },
  { id: "violet", fill: "#6d28d9", onBrand: "#f2f2f2", key: "woAccentViolet", fallback: "电光紫" },
  { id: "pink", fill: "#b0124f", onBrand: "#f2f2f2", key: "woAccentPink", fallback: "玫红" },
  { id: "red", fill: "#c40d0d", onBrand: "#f2f2f2", key: "woAccentRed", fallback: "绯红" },
  { id: "orange", fill: "#a33f00", onBrand: "#f2f2f2", key: "woAccentOrange", fallback: "琥珀橙" },
  { id: "yellow", fill: "#f2f200", onBrand: "#0b0b24", key: "woAccentYellow", fallback: "亮黄" },
  { id: "green", fill: "#00f279", onBrand: "#0b0b24", key: "woAccentGreen", fallback: "霓虹绿" },
  { id: "cyan", fill: "#00f2f2", onBrand: "#0b0b24", key: "woAccentCyan", fallback: "赛博青" },
];

const WO_PALETTES = [
  { id: "hermes", label: "Hermes Portal", light: ["#eef0f8", "#0000f2"], dark: ["#0d0d1c", "#8585ff"] },
  { id: "pine", label: "Apple 经典蓝", light: ["#ececef", "#007aff"], dark: ["#1e1e1e", "#0a84ff"] },
  { id: "github", label: "GitHub", light: ["#f6f8fa", "#0969da"], dark: ["#0d1117", "#58a6ff"] },
  { id: "vscode", label: "VS Code", light: ["#f8f8f8", "#005fb8"], dark: ["#1f1f1f", "#4ea6f0"] },
  { id: "dracula", label: "Dracula", light: ["#fffbeb", "#644ac9"], dark: ["#282a36", "#bd93f9"] },
  { id: "catppuccin", label: "Catppuccin", light: ["#eff1f5", "#8839ef"], dark: ["#1e1e2e", "#cba6f7"] },
  { id: "solarized", label: "Solarized", light: ["#fdf6e3", "#006c75"], dark: ["#002b36", "#63c7c8"] },
  { id: "nord", label: "Nord", light: ["#eceff4", "#426580"], dark: ["#2e3440", "#88c0d0"] },
  { id: "tokyo", label: "Tokyo Night", light: ["#e1e2e7", "#2959aa"], dark: ["#1a1b26", "#7aa2f7"] },
  { id: "blue", label: "海雾蓝", light: ["#edf3fa", "#285b90"], dark: ["#101725", "#a7caff"] },
  { id: "sand", label: "暖砂棕", light: ["#f6eee0", "#814b31"], dark: ["#1b1613", "#f0bb94"] },
];

const GLASS_SCOPES = [
  { id: "off", key: "woGlassScopeOff", fallback: "关闭" },
  { id: "sidebar", key: "woGlassScopeSidebar", fallback: "标题栏与侧栏" },
  { id: "window", key: "woGlassScopeWindow", fallback: "全窗口毛玻璃" },
];

const GLASS_INTENSITIES = [
  { id: "18", key: "woGlassInt18", fallback: "18% 轻透" },
  { id: "32", key: "woGlassInt32", fallback: "32% 标准" },
  { id: "48", key: "woGlassInt48", fallback: "48% 通透" },
  { id: "64", key: "woGlassInt64", fallback: "64% 极透" },
];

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

  const glassMaterialOptions = createMemo(() => [
    { value: "liquid-glass", label: t("woGlassMatLiquid", "液态玻璃（Liquid Glass）") },
    { value: "liquid-clear", label: t("woGlassMatClear", "清透液态（Clear）") },
    { value: "titlebar", label: t("woGlassMatTitlebar", "标题栏磨砂") },
    { value: "header", label: t("woGlassMatHeader", "页头轻磨砂") },
    { value: "under-window", label: t("woGlassMatUnder", "窗口底景透光") },
    { value: "popover", label: t("woGlassMatPopover", "浮层柔雾") },
  ]);

  const activeMode = createMemo(() => {
    const cur = settings.theme ?? "theme-system";
    if (cur === "theme-system") return "system";
    if (cur === "theme-dark" || cur === "theme-night" || cur === "theme-contrast-dark") return "dark";
    return "light";
  });

  const setAppearanceMode = (mode) => {
    if (mode === "system") setSettings("theme", "theme-system");
    else if (mode === "dark") setSettings("theme", "theme-night");
    else setSettings("theme", "theme-white");
  };

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("woCardAppearance", "Weather Observatory 统一外观与主题")}</h2>
          <span class={styles.cardSubtitle}>{t("woCardAppearanceSub", "与 Weather Observatory 共享配色、液态毛玻璃与动效语言")}</span>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <span class={styles.rowLabelBlock}>
              {t("woModeLabel", "明暗模式")}
              <span class={styles.rowDesc}>{t("woModeDesc", "快速切换浅色、深色或自动跟随 macOS 系统外观")}</span>
            </span>
            <div class={styles.woSegment}>
              <button
                type="button"
                class={styles.woSegmentBtn}
                classList={{ [styles.woSegmentBtnActive]: activeMode() === "light" }}
                onClick={() => setAppearanceMode("light")}
              >
                {t("woModeLight", "浅色")}
              </button>
              <button
                type="button"
                class={styles.woSegmentBtn}
                classList={{ [styles.woSegmentBtnActive]: activeMode() === "dark" }}
                onClick={() => setAppearanceMode("dark")}
              >
                {t("woModeDark", "深色")}
              </button>
              <Show when={systemThemeEnabled()}>
                <button
                  type="button"
                  class={styles.woSegmentBtn}
                  classList={{ [styles.woSegmentBtnActive]: activeMode() === "system" }}
                  onClick={() => setAppearanceMode("system")}
                >
                  {t("woModeSystem", "跟随系统")}
                </button>
              </Show>
            </div>
          </div>

          <div class={styles.rowAuto}>
            <span class={styles.rowLabelBlock}>
              {t("woAccentLabel", "Hermes 强调色")}
              <span class={styles.rowDesc}>{t("woAccentDesc", "用于按钮高亮、活动标签、聚焦光谱线及侧栏插件强调色")}</span>
            </span>
            <div class={styles.woAccentRow}>
              <For each={WO_ACCENTS}>
                {(swatch) => {
                  const isSel = () => (settings.woAccent ?? defaultDocCenterPrefs.woAccent) === swatch.id;
                  return (
                    <button
                      type="button"
                      class={styles.woAccentDot}
                      classList={{ [styles.woAccentDotSelected]: isSel() }}
                      style={{ "--swatch-fill": swatch.fill }}
                      title={t(swatch.key, swatch.fallback)}
                      aria-label={t(swatch.key, swatch.fallback)}
                      aria-pressed={isSel()}
                      onClick={() => {
                        setSettings("woAccent", swatch.id);
                        if ((settings.woPalette ?? "hermes") !== "hermes") {
                          setSettings("woPalette", "hermes");
                        }
                      }}
                    >
                      <Show when={isSel()}>
                        <span style={{ color: swatch.onBrand, "font-size": "11px", "font-weight": "700" }}>✓</span>
                      </Show>
                    </button>
                  );
                }}
              </For>
            </div>
          </div>

          <div class={styles.woPaletteSection}>
            <div class={styles.woSectionHead}>
              <span class={styles.rowLabelBlock}>{t("woPalettesLabel", "配色方案（11 套 WO 主题）")}</span>
              <span class={styles.cardSubtitle}>{t("woPalettesHint", "即时预览，点「应用」同步至所有编辑器与插件")}</span>
            </div>
            <div class={styles.woPaletteGrid}>
              <For each={WO_PALETTES}>
                {(pal) => {
                  const isActive = () => (settings.woPalette ?? defaultDocCenterPrefs.woPalette) === pal.id;
                  const accentFill = () =>
                    pal.id === "hermes"
                      ? (WO_ACCENTS.find((a) => a.id === (settings.woAccent ?? "nous"))?.fill ?? pal.light[1])
                      : pal.light[1];
                  return (
                    <button
                      type="button"
                      class={styles.woPaletteCard}
                      classList={{ [styles.woPaletteCardActive]: isActive() }}
                      aria-pressed={isActive()}
                      onClick={() => setSettings("woPalette", pal.id)}
                    >
                      <span class={styles.woPaletteDots}>
                        <span
                          class={styles.woSwatchHalf}
                          style={{
                            background: `linear-gradient(135deg, ${pal.light[0]} 52%, ${accentFill()} 52%)`,
                          }}
                        />
                        <span
                          class={styles.woSwatchHalf}
                          style={{
                            background: `linear-gradient(135deg, ${pal.dark[0]} 52%, ${pal.dark[1]} 52%)`,
                          }}
                        />
                      </span>
                      <span class={styles.woPaletteName}>{pal.label}</span>
                    </button>
                  );
                }}
              </For>
            </div>
          </div>

          <div class={styles.rowAuto}>
            <span class={styles.rowLabelBlock}>
              {t("woGlassScopeLabel", "窗口毛玻璃与透明特效")}
              <span class={styles.rowDesc}>{t("woGlassScopeDesc", "在 macOS 标题栏、浮层与侧栏启用原生毛玻璃透光")}</span>
            </span>
            <div class={styles.woSegment}>
              <For each={GLASS_SCOPES}>
                {(sc) => (
                  <button
                    type="button"
                    class={styles.woSegmentBtn}
                    classList={{
                      [styles.woSegmentBtnActive]: (settings.woGlassScope ?? defaultDocCenterPrefs.woGlassScope) === sc.id,
                    }}
                    onClick={() => setSettings("woGlassScope", sc.id)}
                  >
                    {t(sc.key, sc.fallback)}
                  </button>
                )}
              </For>
            </div>
          </div>

          <Show when={(settings.woGlassScope ?? defaultDocCenterPrefs.woGlassScope) !== "off"}>
            <div class={styles.row}>
              <span class={styles.rowLabelBlock}>{t("woGlassMaterialLabel", "毛玻璃材质风格")}</span>
              <div class={styles.fieldControl}>
                <Select
                  options={glassMaterialOptions()}
                  value={settings.woGlassMaterial ?? defaultDocCenterPrefs.woGlassMaterial}
                  onChange={(v) => setSettings("woGlassMaterial", v)}
                  disallowEmptySelection
                >
                  <Select.Trigger class={styles.fullWidth} />
                  <Select.Content />
                </Select>
              </div>
            </div>

            <div class={styles.rowAuto}>
              <span class={styles.rowLabelBlock}>{t("woGlassIntensityLabel", "透明程度")}</span>
              <div class={styles.woSegment}>
                <For each={GLASS_INTENSITIES}>
                  {(it) => (
                    <button
                      type="button"
                      class={styles.woSegmentBtn}
                      classList={{
                        [styles.woSegmentBtnActive]:
                          String(settings.woGlassIntensity ?? defaultDocCenterPrefs.woGlassIntensity) === it.id,
                      }}
                      onClick={() => setSettings("woGlassIntensity", it.id)}
                    >
                      {t(it.key, it.fallback)}
                    </button>
                  )}
                </For>
              </div>
            </div>
          </Show>

          <div class={styles.rowAuto}>
            <label for="chb-wo-animations" class={styles.rowLabelBlock}>
              {t("woAnimationsLabel", "启用流畅动画与微交互特效")}
              <span class={styles.rowDesc}>
                {t("woAnimationsDesc", "卡片入场、浮层弹性展开、按钮触感反馈与标签平滑过渡（自动遵循系统减弱动态效果）")}
              </span>
            </label>
            <Switch
              id="chb-wo-animations"
              checked={settings.woAnimations !== false}
              onChange={(v) => setSettings("woAnimations", v)}
            />
          </div>
        </div>
      </section>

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
