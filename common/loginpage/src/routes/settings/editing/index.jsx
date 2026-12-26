import { createMemo } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import styles from "../general/index.module.css";

export default function EditingSettings() {
  const enterDirOptions = createMemo(() => [
    { value: "down", label: t("settEnterDown", "Down") },
    { value: "right", label: t("settEnterRight", "Right") },
    { value: "up", label: t("settEnterUp", "Up") },
    { value: "left", label: t("settEnterLeft", "Left") },
    { value: "none", label: t("settEnterNone", "Keep selection") },
  ]);

  const numeralOptions = createMemo(() => [
    { value: "0", label: t("settNumeralArabic", "Arabic (1, 2, 3)") },
    { value: "1", label: t("settNumeralHindi", "Hindi (١, ٢, ٣)") },
  ]);

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardCellEdit", "Spreadsheet Editing")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settEnterDirection", "After pressing Enter, move selection")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={enterDirOptions()}
                value={settings.enterDirection ?? defaultDocCenterPrefs.enterDirection}
                onChange={(v) => setSettings("enterDirection", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-autocomplete" class={styles.rowLabelBlock}>{t("settCellAutoComplete", "Enable AutoComplete for cell values")}</label>
            <Switch id="chb-autocomplete" checked={settings.cellAutoComplete !== false} onChange={(v) => setSettings("cellAutoComplete", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-expand-rows" class={styles.rowLabelBlock}>{t("settAutoExpandNewRows", "Auto-expand tables & formulas when adding new rows")}</label>
            <Switch id="chb-expand-rows" checked={settings.autoExpandNewRows !== false} onChange={(v) => setSettings("autoExpandNewRows", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-fn-tooltip" class={styles.rowLabelBlock}>{t("settFunctionTooltip", "Show function tooltips")}</label>
            <Switch id="chb-fn-tooltip" checked={settings.functionTooltip !== false} onChange={(v) => setSettings("functionTooltip", v)} />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardPasteCopy", "Cut, Copy & Paste")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-paste-btn" class={styles.rowLabelBlock}>{t("settPasteButton", "Show Paste Options button when content is pasted")}</label>
            <Switch id="chb-paste-btn" checked={settings.pasteButton !== false} onChange={(v) => setSettings("pasteButton", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-copy-img" class={styles.rowLabelBlock}>{t("settCopyImageWithCells", "Move and copy images with cells")}</label>
            <Switch id="chb-copy-img" checked={settings.copyImageWithCells !== false} onChange={(v) => setSettings("copyImageWithCells", v)} />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardDocEdit", "Document Editing")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-smart-select" class={styles.rowLabelBlock}>{t("settSmartSelection", "When selecting, automatically select entire word")}</label>
            <Switch id="chb-smart-select" checked={settings.smartSelection !== false} onChange={(v) => setSettings("smartSelection", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-compat-layout" class={styles.rowLabelBlock}>
              {t("settWordCompatibleLayout", "Enable legacy layout compatibility")}
              <span class={styles.rowDesc}>{t("settWordCompatibleLayoutDesc", "Improves visual fidelity with older Word documents.")}</span>
            </label>
            <Switch id="chb-compat-layout" checked={!!settings.wordCompatibleLayout} onChange={(v) => setSettings("wordCompatibleLayout", v)} />
          </div>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settNumeralStyle", "Numeral system")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={numeralOptions()}
                value={String(settings.numeralStyle ?? defaultDocCenterPrefs.numeralStyle)}
                onChange={(v) => setSettings("numeralStyle", v)}
                disallowEmptySelection
              >
                <Select.Trigger class={styles.fullWidth} />
                <Select.Content />
              </Select>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
