import { For, Show, createMemo, createSignal } from "solid-js";
import styles from "./layout.module.css";
import { t } from "@/services/l10n.js";
import { A, useLocation, useNavigate } from "@solidjs/router";
import { Button } from "@/components";
import {
  isOptsChanged,
  applySettings,
  pendingApplyText,
  resetDocCenterDefaults,
} from "@/services/settings-sync";
import { pluginConfigs } from "@/stores/plugin-settings";

function NavIcon(props) {
  return (
    <svg class={styles.navIcon} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {props.slug === "general" && (
        <>
          <circle cx="8" cy="8" r="2.2" />
          <path d="M8 1.8v1.5M8 12.7v1.5M1.8 8h1.5M12.7 8h1.5M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" />
        </>
      )}
      {props.slug === "appearance" && (
        <>
          <circle cx="8" cy="8" r="5.5" />
          <circle cx="6.2" cy="6.6" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="9.4" cy="5.8" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="10.6" cy="8.4" r="0.8" fill="currentColor" stroke="none" />
          <path d="M7.5 11a1.5 1.5 0 0 1 1.4-2h1.2" />
        </>
      )}
      {props.slug === "view" && (
        <>
          <path d="M1.8 8s2.4-4 6.2-4 6.2 4 6.2 4-2.4 4-6.2 4-6.2-4-6.2-4z" />
          <circle cx="8" cy="8" r="1.8" />
        </>
      )}
      {props.slug === "editing" && (
        <>
          <path d="M11.5 2.5l2 2L5.6 12.4l-2.8.8.8-2.8L11.5 2.5z" />
          <path d="M10 4l2 2" />
        </>
      )}
      {props.slug === "formulas" && (
        <>
          <path d="M12.5 3H5l4.2 5L5 13h7.5" />
        </>
      )}
      {props.slug === "autocorrect" && (
        <>
          <path d="M2.5 12.5l4-9 2.5 5.5 2-2.5 2.5 6" />
          <path d="M9.5 3.5l3 3" />
        </>
      )}
      {props.slug === "proofing" && (
        <>
          <path d="M2.2 11.5l2.6-7h1.4l2.6 7M3.2 9.2h4.6" />
          <path d="M10 9.8l1.5 1.6 2.5-3.2" />
        </>
      )}
      {props.slug === "saving" && (
        <>
          <path d="M3 2.5h7.8L13 4.7V13a.8.8 0 0 1-.8.8H3a.8.8 0 0 1-.8-.8V3.3a.8.8 0 0 1 .8-.8z" />
          <path d="M5.2 2.5v3.2h4.6V2.5M4.8 13.8V9.2h6.4v4.6" />
        </>
      )}
      {props.slug === "review" && (
        <>
          <path d="M2.5 3.2h11v7.2H6.5L3 13v-2.6h-.5V3.2z" />
          <path d="M5.2 6h5.6M5.2 8.2h3.6" />
        </>
      )}
      {props.slug === "plugins" && (
        <>
          <path d="M8 2l5 2.2v3.6c0 3.1-2.1 5.4-5 6.2-2.9-.8-5-3.1-5-6.2V4.2L8 2z" />
          <path d="M5.8 8l1.5 1.5 3-3" />
        </>
      )}
    </svg>
  );
}

const SETTINGS_NAV = [
  { path: "/settings/general", slug: "general", labelKey: "settingsGeneral", fallback: "General", subtitle: "常规" },
  { path: "/settings/appearance", slug: "appearance", labelKey: "settingsAppearance", fallback: "Appearance & Ribbon", subtitle: "外观与功能区" },
  { path: "/settings/view", slug: "view", labelKey: "settingsView", fallback: "View & Display", subtitle: "视图与显示" },
  { path: "/settings/editing", slug: "editing", labelKey: "settingsEditing", fallback: "Editing & Paste", subtitle: "编辑与粘贴" },
  { path: "/settings/formulas", slug: "formulas", labelKey: "settingsFormulas", fallback: "Formulas & Calculation", subtitle: "公式与计算" },
  { path: "/settings/autocorrect", slug: "autocorrect", labelKey: "settingsAutoCorrect", fallback: "AutoCorrect", subtitle: "自动更正" },
  { path: "/settings/proofing", slug: "proofing", labelKey: "settingsProofing", fallback: "Proofing & Language", subtitle: "校对与语言" },
  { path: "/settings/saving", slug: "saving", labelKey: "settingsSaving", fallback: "Saving & Encoding", subtitle: "保存与编码" },
  { path: "/settings/review", slug: "review", labelKey: "settingsReview", fallback: "Review & Comments", subtitle: "审阅与批注" },
  { path: "/settings/plugins", slug: "plugins", labelKey: "settingsPluginsAdvanced", fallback: "Trust Center & Plugins", subtitle: "信任中心与插件" },
];

const SETTINGS_SEARCH_INDEX = [
  { route: "/settings/general", cat: "常规", title: "默认应用与文件关联（一键设为默认）", kw: "default app file association 默认应用 文件关联 扩展名 office word excel ppt docx xlsx pptx pdf vsdx wps" },
  { route: "/settings/general", cat: "常规", title: "用户名", kw: "user name 批注 作者" },
  { route: "/settings/general", cat: "常规", title: "界面语言", kw: "language locale 中文 english" },
  { route: "/settings/general", cat: "常规", title: "文件打开方式", kw: "tab window 标签页 窗口" },
  { route: "/settings/general", cat: "常规", title: "中文默认字体 / 中文默认字号", kw: "chinese font size east asia 微软雅黑 等线 宋体 仿宋 楷体 五号 小四" },
  { route: "/settings/general", cat: "常规", title: "英文默认字体 / 英文默认字号", kw: "english latin font size calibri aptos times new roman arial" },
  { route: "/settings/general", cat: "常规", title: "中文字号显示方式", kw: "五号 小四 chinese western font size" },
  { route: "/settings/general", cat: "常规", title: "字体渲染与缓存", kw: "hinting rendering macos windows native cache" },
  { route: "/settings/general", cat: "常规", title: "度量单位", kw: "unit cm mm in pt 厘米 毫米 英寸" },
  { route: "/settings/appearance", cat: "外观与功能区", title: "界面主题与深色画布", kw: "theme dark light night white paper canvas content" },
  { route: "/settings/appearance", cat: "外观与功能区", title: "界面缩放 / 默认文档缩放", kw: "scaling dpi zoom 100% 上次使用" },
  { route: "/settings/appearance", cat: "外观与功能区", title: "精简工具栏 / 标签页样式", kw: "compact ribbon toolbar tab fill line background" },
  { route: "/settings/appearance", cat: "外观与功能区", title: "编辑器左侧图标边栏", kw: "left sidebar menu icon 宽画布" },
  { route: "/settings/appearance", cat: "外观与功能区", title: "快速访问工具栏 (QAT)", kw: "quick access save undo redo print 快速打印" },
  { route: "/settings/view", cat: "视图与显示", title: "网格线 / 行列标 / 公式栏 / 零值", kw: "gridlines headings formula bar zeros" },
  { route: "/settings/view", cat: "视图与显示", title: "滚动条 / 平滑滚动", kw: "scrollbar horizontal vertical smooth" },
  { route: "/settings/view", cat: "视图与显示", title: "状态栏 / 精简状态栏 / 标尺", kw: "status bar compact ruler" },
  { route: "/settings/view", cat: "视图与显示", title: "编辑标记 / 表格虚线 / 对齐参考线", kw: "paragraph marks table gridlines snap lines" },
  { route: "/settings/view", cat: "视图与显示", title: "演示文稿动画自动预览", kw: "presentation slide animation preview" },
  { route: "/settings/editing", cat: "编辑与粘贴", title: "按 Enter 键移动方向", kw: "enter down right up left none 回车" },
  { route: "/settings/editing", cat: "编辑与粘贴", title: "单元格自动完成 / 扩展新行", kw: "autocomplete expand rows autoformat" },
  { route: "/settings/editing", cat: "编辑与粘贴", title: "函数提示 / 粘贴选项 / 图片跟随复制", kw: "function tooltip paste button image copy" },
  { route: "/settings/editing", cat: "编辑与粘贴", title: "智能选词 / 文档兼容排版 / 数字体系", kw: "smart selection compatible layout numeral arabic hindi" },
  { route: "/settings/formulas", cat: "公式与计算", title: "R1C1 引用样式", kw: "r1c1 reference formula" },
  { route: "/settings/formulas", cat: "公式与计算", title: "工作簿计算模式（自动 / 手动 F9）", kw: "calc mode manual auto f9 recalculate" },
  { route: "/settings/formulas", cat: "公式与计算", title: "默认工作表从右向左 / 1904 日期系统", kw: "rtl 1904 mac date system" },
  { route: "/settings/formulas", cat: "公式与计算", title: "迭代计算 / 最多次数 / 最大误差", kw: "iterative calculation max iterations change circular" },
  { route: "/settings/formulas", cat: "公式与计算", title: "系统小数与千位分隔符", kw: "decimal thousands separator" },
  { route: "/settings/autocorrect", cat: "自动更正", title: "智能引号 / 短横线转破折号", kw: "smart quotes hyphens dash" },
  { route: "/settings/autocorrect", cat: "自动更正", title: "自动识别超链接", kw: "hyperlink url email link" },
  { route: "/settings/autocorrect", cat: "自动更正", title: "自动项目符号与编号列表", kw: "bulleted numbered list" },
  { route: "/settings/autocorrect", cat: "自动更正", title: "句首与表格首字母大写 / 双空格句号", kw: "capitalize sentence table cell double space period" },
  { route: "/settings/proofing", cat: "校对与语言", title: "拼写语言检测 / 键入时检查", kw: "spell check detection as you type" },
  { route: "/settings/proofing", cat: "校对与语言", title: "忽略全大写 / 忽略含数字单词", kw: "ignore uppercase numbers" },
  { route: "/settings/saving", cat: "保存与编码", title: "本地文件自动保存与间隔", kw: "autosave interval minutes recovery" },
  { route: "/settings/saving", cat: "保存与编码", title: "默认本地保存目录", kw: "default save folder directory browse" },
  { route: "/settings/saving", cat: "保存与编码", title: "首选文档格式标准", kw: "ooxml odf legacy docx xlsx" },
  { route: "/settings/saving", cat: "保存与编码", title: "CSV / TXT 默认编码与分隔符", kw: "csv txt encoding utf-8 gbk gb18030 big5 delimiter comma tab" },
  { route: "/settings/review", cat: "审阅与批注", title: "显示实时批注 / 已解决批注", kw: "comments review live resolved" },
  { route: "/settings/plugins", cat: "信任中心与插件", title: "Mail Radar & ShipTrack 插件管理", kw: "plugin mail radar shiptrack folder" },
  { route: "/settings/plugins", cat: "信任中心与插件", title: "宏安全性 / GPU 硬件加速 / 读屏", kw: "macro security gpu hardware alt shortcut screen reader" },
  { route: "/settings/plugins", cat: "信任中心与插件", title: "配置导出与导入 (JSON 备份)", kw: "export import backup json settings" },
];

export default function SettingsLayout(props) {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = createSignal("");

  const searchHits = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return [];
    return SETTINGS_SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.cat.toLowerCase().includes(q) ||
        item.kw.toLowerCase().includes(q),
    ).slice(0, 12);
  });

  const matchingRoutes = createMemo(() => new Set(searchHits().map((h) => h.route)));

  const filteredNav = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return SETTINGS_NAV;
    const routes = matchingRoutes();
    return SETTINGS_NAV.filter((item) => {
      const label = t(item.labelKey, item.fallback).toLowerCase();
      return label.includes(q) || item.subtitle.toLowerCase().includes(q) || routes.has(item.path);
    });
  });

  const headerTitle = () => {
    const parts = location.pathname.split("/");
    if (parts[2] === "plugin") {
      const pluginId = decodeURIComponent(parts[3] ?? "");
      const sectionId = decodeURIComponent(parts[4] ?? "");
      const plugin = pluginConfigs().find((p) => p.id === pluginId);
      const section = plugin?.sections.find((s) => s.id === sectionId);
      return section?.text ?? t("settingsGeneral", "General");
    }
    const nav = SETTINGS_NAV.find((item) => item.slug === parts[2]);
    return nav ? t(nav.labelKey, nav.fallback) : t("settingsGeneral", "General");
  };

  const currentIframeKey = () => {
    const parts = location.pathname.split("/");
    if (parts[2] !== "plugin") return null;
    const pluginId = decodeURIComponent(parts[3] ?? "");
    const sectionId = decodeURIComponent(parts[4] ?? "");
    const plugin = pluginConfigs().find((p) => p.id === pluginId);
    const section = plugin?.sections.find((s) => s.id === sectionId);
    if (!section?.url) return null;
    return `${pluginId}/${sectionId}`;
  };

  const isIframePage = () => currentIframeKey() !== null;

  const iframePages = () => {
    const pages = [];
    for (const plugin of pluginConfigs()) {
      for (const section of plugin.sections) {
        if (section.url) {
          pages.push({ key: `${plugin.id}/${section.id}`, url: section.url });
        }
      }
    }
    return pages;
  };

  return (
    <div class={styles.layout}>
      <nav class={styles.sidebar}>
        <div class={styles.heading}>
          <span>{t("actSettings")}</span>
        </div>
        <div class={styles.searchBox}>
          <input
            type="text"
            class={styles.searchInput}
            placeholder={t("settSearchPlaceholder", "Search 65+ settings...")}
            value={query()}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <Show when={query()}>
            <button
              type="button"
              class={styles.searchClear}
              onClick={() => setQuery("")}
              aria-label="Clear"
            >
              ×
            </button>
          </Show>
        </div>
        <ul class={styles.list}>
          <For each={filteredNav()}>
            {(item) => (
              <li class={styles.item}>
                <A href={item.path} activeClass={styles.selected} end>
                  <NavIcon slug={item.slug} />
                  <span>{t(item.labelKey, item.fallback)}</span>
                </A>
              </li>
            )}
          </For>
          <Show when={filteredNav().length === 0}>
            <li class={styles.emptySearch}>{t("settSearchEmpty", "No matching settings")}</li>
          </Show>
          <For each={pluginConfigs()}>
            {(plugin) => (
              <For each={plugin.sections}>
                {(section) => (
                  <li class={styles.item}>
                    <Show
                      when={!section.disabled}
                      fallback={<span class={styles.itemDisabled}>{section.text}</span>}
                    >
                      <A
                        href={`/settings/plugin/${encodeURIComponent(plugin.id)}/${encodeURIComponent(section.id)}`}
                        activeClass={styles.selected}
                        end
                      >
                        {section.text}
                      </A>
                    </Show>
                  </li>
                )}
              </For>
            )}
          </For>
        </ul>
      </nav>
      <div class={styles.contentWrap}>
        <Show when={!isIframePage()}>
          <header class={styles.header}>
            <div class={styles.headerInner}>
              <h1 class={styles.headerTitle}>{headerTitle()}</h1>
              <span class={styles.headerMeta}>McAllister Doc Center</span>
            </div>
          </header>
        </Show>
        <main class={styles.content}>
          <Show when={query().trim().length > 0 && !isIframePage()}>
            <div class={styles.searchPanel}>
              <div class={styles.searchPanelHeader}>
                <span>{t("settSearchResultsTitle", "Matching settings")} ({searchHits().length})</span>
                <button
                  type="button"
                  style={{ border: "none", background: "none", color: "#2563eb", cursor: "pointer", "font-size": "12px" }}
                  onClick={() => setQuery("")}
                >
                  {t("menuClear", "Clear")}
                </button>
              </div>
              <Show
                when={searchHits().length > 0}
                fallback={<div class={styles.emptySearch}>{t("settSearchEmpty", "No matching settings")}</div>}
              >
                <For each={searchHits()}>
                  {(hit) => (
                    <button
                      type="button"
                      class={styles.searchResultBtn}
                      onClick={() => {
                        navigate(hit.route);
                        setQuery("");
                      }}
                    >
                      <div class={styles.searchResultText}>
                        <span class={styles.searchResultTitle}>{hit.title}</span>
                        <span class={styles.searchResultDesc}>{hit.kw}</span>
                      </div>
                      <span class={styles.searchCatPill}>{hit.cat}</span>
                    </button>
                  )}
                </For>
              </Show>
            </div>
          </Show>
          {props.children}
        </main>
        <Show when={!isIframePage()}>
          <footer class={styles.footer}>
            <div class={styles.footerInner}>
              <Button variant="accent" disabled={!isOptsChanged()} onClick={applySettings}>
                {pendingApplyText() ?? t("setBtnApply")}
              </Button>
              <Button variant="outline" onClick={resetDocCenterDefaults}>
                {t("settResetAllDefaults", "Restore defaults")}
              </Button>
              <span class={styles.footerNote}>{"* — " + t("settAfterRestart")}</span>
            </div>
          </footer>
        </Show>
        <For each={iframePages()}>
          {(page) => (
            <iframe
              src={page.url}
              class={styles.constIframe}
              classList={{ [styles.constIframeActive]: currentIframeKey() === page.key }}
            />
          )}
        </For>
      </div>
    </div>
  );
}
