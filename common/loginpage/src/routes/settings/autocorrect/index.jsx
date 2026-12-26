import { t } from "@/services/l10n";
import { Switch } from "@/components";
import { settings, setSettings } from "@/stores/settings";
import styles from "../general/index.module.css";

export default function AutoCorrectSettings() {
  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardAutoReplace", "Replace As You Type")}</h2>
          <span class={styles.cardSubtitle}>{t("settCardAutoReplaceSub", "Applies to documents & presentations")}</span>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="ac-quotes" class={styles.rowLabelBlock}>
              {t("settAutoSmartQuotes", "Replace straight quotes with smart quotes")}
            </label>
            <Switch id="ac-quotes" checked={settings.autoSmartQuotes !== false} onChange={(v) => setSettings("autoSmartQuotes", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="ac-hyphens" class={styles.rowLabelBlock}>
              {t("settAutoHyphens", "Replace hyphens (--) with dashes (—)")}
            </label>
            <Switch id="ac-hyphens" checked={settings.autoHyphens !== false} onChange={(v) => setSettings("autoHyphens", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="ac-links" class={styles.rowLabelBlock}>
              {t("settAutoHyperlinks", "Automatically recognize URLs and emails as hyperlinks")}
              <span class={styles.rowDesc}>{t("settAutoHyperlinksDesc", "Also applies to spreadsheet cells.")}</span>
            </label>
            <Switch id="ac-links" checked={settings.autoHyperlinks !== false} onChange={(v) => setSettings("autoHyperlinks", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="ac-double-space" class={styles.rowLabelBlock}>
              {t("settAutoDoubleSpacePeriod", "Add period with double-space")}
            </label>
            <Switch id="ac-double-space" checked={settings.autoDoubleSpacePeriod !== false} onChange={(v) => setSettings("autoDoubleSpacePeriod", v)} />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardAutoFormat", "AutoFormat Lists & Capitalization")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="ac-bullets" class={styles.rowLabelBlock}>
              {t("settAutoBulletedLists", "Automatic bulleted lists")}
            </label>
            <Switch id="ac-bullets" checked={settings.autoBulletedLists !== false} onChange={(v) => setSettings("autoBulletedLists", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="ac-numbers" class={styles.rowLabelBlock}>
              {t("settAutoNumberedLists", "Automatic numbered lists")}
            </label>
            <Switch id="ac-numbers" checked={settings.autoNumberedLists !== false} onChange={(v) => setSettings("autoNumberedLists", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="ac-cap-sent" class={styles.rowLabelBlock}>
              {t("settAutoCapSentence", "Capitalize first letter of sentences")}
            </label>
            <Switch id="ac-cap-sent" checked={settings.autoCapSentence !== false} onChange={(v) => setSettings("autoCapSentence", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="ac-cap-cell" class={styles.rowLabelBlock}>
              {t("settAutoCapTableCells", "Capitalize first letter of table cells")}
            </label>
            <Switch id="ac-cap-cell" checked={settings.autoCapTableCells !== false} onChange={(v) => setSettings("autoCapTableCells", v)} />
          </div>
        </div>
      </section>
    </div>
  );
}
