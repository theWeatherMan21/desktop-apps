import { For, Show } from "solid-js";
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

const SETTINGS_NAV = [
  { path: "/settings/general", slug: "general", labelKey: "settingsGeneral", fallback: "General" },
  { path: "/settings/appearance", slug: "appearance", labelKey: "settingsAppearance", fallback: "Appearance & View" },
  { path: "/settings/editing", slug: "editing", labelKey: "settingsEditing", fallback: "Editing & Sheets" },
  { path: "/settings/saving", slug: "saving", labelKey: "settingsSaving", fallback: "Saving & Recovery" },
  { path: "/settings/proofing", slug: "proofing", labelKey: "settingsProofing", fallback: "Proofing & Language" },
  { path: "/settings/plugins", slug: "plugins", labelKey: "settingsPluginsAdvanced", fallback: "Plugins & Advanced" },
];

export default function SettingsLayout(props) {
  const location = useLocation();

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
        <ul class={styles.list}>
          <For each={SETTINGS_NAV}>
            {(item) => (
              <li class={styles.item}>
                <A href={item.path} activeClass={styles.selected} end>
                  {t(item.labelKey, item.fallback)}
                </A>
              </li>
            )}
          </For>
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
