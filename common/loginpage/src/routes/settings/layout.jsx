import { For, Show, createMemo, createSignal } from "solid-js";
import styles from "./layout.module.css";
import { t } from "@/services/l10n.js";
import { A, useLocation } from "@solidjs/router";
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
          <rect x="2" y="3" width="12" height="10" rx="1.6" />
          <path d="M2 6.5h12M6 6.5V13" />
        </>
      )}
      {props.slug === "editing" && (
        <>
          <rect x="2" y="2.5" width="12" height="11" rx="1.4" />
          <path d="M2 6.2h12M2 9.8h12M6.5 2.5v11" />
        </>
      )}
      {props.slug === "saving" && (
        <>
          <path d="M3 2.5h7.8L13 4.7V13a.8.8 0 0 1-.8.8H3a.8.8 0 0 1-.8-.8V3.3a.8.8 0 0 1 .8-.8z" />
          <path d="M5.2 2.5v3.2h4.6V2.5M4.8 13.8V9.2h6.4v4.6" />
        </>
      )}
      {props.slug === "proofing" && (
        <>
          <path d="M2.5 11.5l2.8-7h1.4l2.8 7M3.5 9.2h5" />
          <path d="M10.2 10l1.4 1.5 2.4-3" />
        </>
      )}
      {props.slug === "plugins" && (
        <>
          <path d="M6.2 2.5v2.2M9.8 2.5v2.2M4 4.7h8v3.1a4 4 0 0 1-8 0V4.7zM8 11.8V14" />
        </>
      )}
    </svg>
  );
}

const SETTINGS_NAV = [
  {
    path: "/settings/general",
    slug: "general",
    labelKey: "settingsGeneral",
    fallback: "General",
    keywords: "常规 用户名 语言 打开方式 默认字体 字号 单位 general user language font size unit",
  },
  {
    path: "/settings/appearance",
    slug: "appearance",
    labelKey: "settingsAppearance",
    fallback: "Appearance & View",
    keywords: "外观 视图 主题 缩放 标签页 左侧边栏 网格线 行列标 公式栏 零值 滚动条 theme zoom sidebar gridlines headings formula zeros scroll",
  },
  {
    path: "/settings/editing",
    slug: "editing",
    labelKey: "settingsEditing",
    fallback: "Editing & Sheets",
    keywords: "编辑 表格 回车 enter 自动完成 函数 粘贴 r1c1 计算 手动 自动 rtl 1904 迭代 分隔符 calc manual auto decimal",
  },
  {
    path: "/settings/saving",
    slug: "saving",
    labelKey: "settingsSaving",
    fallback: "Saving & Recovery",
    keywords: "保存 恢复 自动保存 间隔 目录 兼容 ooxml odf autosave interval folder save compatibility",
  },
  {
    path: "/settings/proofing",
    slug: "proofing",
    labelKey: "settingsProofing",
    fallback: "Proofing & Language",
    keywords: "校对 语言 拼写 大写 数字 选词 spellcheck uppercase numbers selection",
  },
  {
    path: "/settings/plugins",
    slug: "plugins",
    labelKey: "settingsPluginsAdvanced",
    fallback: "Plugins & Advanced",
    keywords: "插件 高级 安全 mail radar shiptrack gpu 加速 宏 快捷键 alt 读屏 plugins macro security",
  },
];

export default function SettingsLayout(props) {
  const location = useLocation();
  const [query, setQuery] = createSignal("");

  const filteredNav = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return SETTINGS_NAV;
    return SETTINGS_NAV.filter((item) => {
      const label = t(item.labelKey, item.fallback).toLowerCase();
      return label.includes(q) || item.keywords.toLowerCase().includes(q);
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
            placeholder={t("settSearchPlaceholder", "Search settings...")}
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
            <li class={styles.emptySearch}>{t("settSearchEmpty", "No matching categories")}</li>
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
            </div>
          </header>
        </Show>
        <main class={styles.content}>{props.children}</main>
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
