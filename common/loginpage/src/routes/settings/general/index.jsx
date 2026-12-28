import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js";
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
import { onNativeMessage } from "@/sdk";
import styles from "./index.module.css";

const DEFAULT_SUITE_META = [
  {
    id: "word",
    title: "Word 文档",
    preview: ".docx · .doc · .docm · .dotx · .dotm · .dot · .rtf · .odt · .wps · .wpt",
  },
  {
    id: "excel",
    title: "Excel 表格",
    preview: ".xlsx · .xls · .xlsm · .xlsb · .xltx · .xltm · .xlt · .csv · .tsv · .ods · .et",
  },
  {
    id: "powerpoint",
    title: "PowerPoint 演示",
    preview: ".pptx · .ppt · .pptm · .ppsx · .ppsm · .pps · .potx · .potm · .pot · .odp · .dps",
  },
  {
    id: "pdf",
    title: "PDF 文档",
    preview: ".pdf（独立可选，默认不影响系统「预览」）",
  },
  {
    id: "visio",
    title: "Visio 绘图",
    preview: ".vsdx · .vsdm · .vssx · .vssm · .vstx · .vstm",
  },
];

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

  const [defaultsStatus, setDefaultsStatus] = createSignal(null);
  const [defaultsBusy, setDefaultsBusy] = createSignal(false);
  const [defaultsFeedback, setDefaultsFeedback] = createSignal("");

  const refreshDefaultApps = () => {
    command("doccenter:defaults:status", "");
  };

  const applyDefaultApps = (target) => {
    setDefaultsBusy(true);
    setDefaultsFeedback("");
    command("doccenter:defaults:set", typeof target === "string" ? target : JSON.stringify(target));
  };

  onMount(() => {
    const off = onNativeMessage((cmd, param) => {
      if (cmd === "doccenter:defaults:status") {
        try {
          setDefaultsStatus(JSON.parse(param));
        } catch {}
        setDefaultsBusy(false);
      } else if (cmd === "doccenter:defaults:result") {
        try {
          const res = JSON.parse(param);
          if (res.status) setDefaultsStatus(res.status);
          if (res.failedCount > 0) {
            setDefaultsFeedback(
              `已设为默认 ${res.updatedCount} 种格式（${res.failedCount} 种受系统限制未变更：${(res.failedExtensions || []).join(", ")}）`,
            );
          } else {
            setDefaultsFeedback(`已成功将 ${res.updatedCount} 种文档格式设为 McAllister Doc Center 默认打开`);
          }
        } catch {}
        setDefaultsBusy(false);
      }
    });
    onCleanup(off);
    refreshDefaultApps();
  });

  const groupMap = createMemo(() => {
    const map = {};
    const list = defaultsStatus()?.groups || [];
    for (const item of list) map[item.id] = item;
    return map;
  });

  const officeAllDefault = createMemo(() => {
    const st = defaultsStatus();
    return Boolean(st && st.officeTotal > 0 && st.officeMatched === st.officeTotal);
  });

  const allSuitesDefault = createMemo(() => {
    const st = defaultsStatus();
    return Boolean(st && st.allTotal > 0 && st.allMatched === st.allTotal);
  });

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <div class={styles.defaultsHeaderLeft}>
            <h2 class={styles.cardTitle}>{t("settCardDefaultApps", "默认应用与文件关联")}</h2>
            <span class={styles.cardSubtitle}>
              <Show
                when={defaultsStatus()}
                fallback="正在检测 macOS 文件默认打开方式…"
              >
                {(st) =>
                  `支持 ${st().declaredTotal || 66} 种文档格式 · Office 套件已默认 ${st().officeMatched}/${st().officeTotal}`
                }
              </Show>
            </span>
          </div>
          <button
            type="button"
            class={styles.resetLink}
            disabled={defaultsBusy()}
            onClick={refreshDefaultApps}
          >
            {t("settRefreshDefaults", "刷新状态")}
          </button>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.defaultsToolbar}>
            <button
              type="button"
              class={styles.defaultsPrimaryBtn}
              disabled={defaultsBusy() || officeAllDefault()}
              onClick={() => applyDefaultApps("office")}
            >
              {officeAllDefault()
                ? "✓ 已设为 Office 套件默认"
                : defaultsBusy()
                  ? "正在设置…"
                  : "一键设为 Office 套件默认（Word / Excel / PPT）"}
            </button>
            <button
              type="button"
              class={styles.defaultsSecondaryBtn}
              disabled={defaultsBusy() || allSuitesDefault()}
              onClick={() => applyDefaultApps("all")}
            >
              {allSuitesDefault() ? "✓ 全部已默认" : "全部设为默认（含 PDF 与 Visio）"}
            </button>
          </div>

          <Show when={defaultsFeedback()}>
            <div class={styles.defaultsFeedback}>{defaultsFeedback()}</div>
          </Show>

          <For each={DEFAULT_SUITE_META}>
            {(meta) => {
              const info = () => groupMap()[meta.id];
              const isDef = () => Boolean(info()?.isDefault);
              const partial = () => Boolean(info() && info().matched > 0 && !info().isDefault);
              const statusText = () => {
                const i = info();
                if (!i) return "检测中…";
                if (i.isDefault) return `✓ 已默认 (${i.matched}/${i.total})`;
                if (i.matched > 0) return `部分默认 (${i.matched}/${i.total})`;
                return i.currentApp ? `当前默认：${i.currentApp}` : "未设为默认";
              };
              return (
                <div class={styles.defaultsSuiteRow}>
                  <div class={styles.defaultsSuiteInfo}>
                    <div class={styles.defaultsSuiteTitleRow}>
                      <span class={styles.defaultsSuiteTitle}>
                        {meta.title}
                        <Show when={info()}>
                          {(i) => <span class={styles.defaultsCount}>（{i().total} 种）</span>}
                        </Show>
                      </span>
                      <span
                        class={styles.defaultsStatusPill}
                        classList={{
                          [styles.defaultsStatusOk]: isDef(),
                          [styles.defaultsStatusWarn]: partial(),
                        }}
                      >
                        {statusText()}
                      </span>
                    </div>
                    <span class={styles.defaultsSuiteExts}>{meta.preview}</span>
                  </div>
                  <button
                    type="button"
                    class={styles.defaultsMiniBtn}
                    disabled={defaultsBusy() || isDef()}
                    onClick={() => applyDefaultApps(meta.id)}
                  >
                    {isDef() ? "已默认" : "设为默认"}
                  </button>
                </div>
              );
            }}
          </For>
        </div>
      </section>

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
