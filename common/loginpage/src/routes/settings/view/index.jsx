import { t } from "@/services/l10n";
import { Switch } from "@/components";
import { settings, setSettings } from "@/stores/settings";
import styles from "../general/index.module.css";

export default function ViewSettings() {
  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardSheetDisplay", "Spreadsheet Display")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-gridlines" class={styles.rowLabelBlock}>{t("settShowGridlines", "Show gridlines")}</label>
            <Switch id="chb-gridlines" checked={settings.showGridlines !== false} onChange={(v) => setSettings("showGridlines", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-headings" class={styles.rowLabelBlock}>{t("settShowHeadings", "Show row and column headings")}</label>
            <Switch id="chb-headings" checked={settings.showHeadings !== false} onChange={(v) => setSettings("showHeadings", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-formulabar" class={styles.rowLabelBlock}>{t("settShowFormulaBar", "Show formula bar")}</label>
            <Switch id="chb-formulabar" checked={settings.showFormulaBar !== false} onChange={(v) => setSettings("showFormulaBar", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-zeros" class={styles.rowLabelBlock}>{t("settShowZeros", "Show a zero in cells that have zero value")}</label>
            <Switch id="chb-zeros" checked={settings.showZeros !== false} onChange={(v) => setSettings("showZeros", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-hscroll" class={styles.rowLabelBlock}>{t("settShowHScroll", "Show horizontal scrollbar")}</label>
            <Switch id="chb-hscroll" checked={settings.showHScroll !== false} onChange={(v) => setSettings("showHScroll", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-vscroll" class={styles.rowLabelBlock}>{t("settShowVScroll", "Show vertical scrollbar")}</label>
            <Switch id="chb-vscroll" checked={settings.showVScroll !== false} onChange={(v) => setSettings("showVScroll", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-smooth-scroll" class={styles.rowLabelBlock}>{t("settSmoothScroll", "Enable smooth scrolling")}</label>
            <Switch id="chb-smooth-scroll" checked={settings.smoothScroll !== false} onChange={(v) => setSettings("smoothScroll", v)} />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardDocDisplay", "Document & Presentation Display")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-status" class={styles.rowLabelBlock}>{t("settShowStatusBar", "Show status bar")}</label>
            <Switch id="chb-status" checked={settings.showStatusBar !== false} onChange={(v) => setSettings("showStatusBar", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-compact-status" class={styles.rowLabelBlock}>{t("settCompactStatusBar", "Compact spreadsheet status bar")}</label>
            <Switch id="chb-compact-status" checked={settings.compactStatusBar !== false} onChange={(v) => setSettings("compactStatusBar", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-rulers" class={styles.rowLabelBlock}>{t("settShowRulers", "Show rulers")}</label>
            <Switch id="chb-rulers" checked={settings.showRulers !== false} onChange={(v) => setSettings("showRulers", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-paramarks" class={styles.rowLabelBlock}>
              {t("settShowParaMarks", "Show paragraph marks & hidden formatting")}
              <span class={styles.rowDesc}>{t("settShowParaMarksDesc", "Shows spaces, tabs, and line breaks in documents.")}</span>
            </label>
            <Switch id="chb-paramarks" checked={!!settings.showParaMarks} onChange={(v) => setSettings("showParaMarks", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-table-grid" class={styles.rowLabelBlock}>{t("settShowTableGridlines", "Show borderless table gridlines")}</label>
            <Switch id="chb-table-grid" checked={settings.showTableGridlines !== false} onChange={(v) => setSettings("showTableGridlines", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-snap" class={styles.rowLabelBlock}>{t("settShowSnapLines", "Show alignment snap lines when dragging objects")}</label>
            <Switch id="chb-snap" checked={settings.showSnapLines !== false} onChange={(v) => setSettings("showSnapLines", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-no-anim" class={styles.rowLabelBlock}>{t("settDisableSlideAnimPreview", "Disable automatic slide animation preview")}</label>
            <Switch id="chb-no-anim" checked={!!settings.disableSlideAnimPreview} onChange={(v) => setSettings("disableSlideAnimPreview", v)} />
          </div>
        </div>
      </section>
    </div>
  );
}
