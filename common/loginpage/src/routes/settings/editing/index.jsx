import { createMemo, Show } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch, TextField } from "@/components";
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

  const calcModeOptions = createMemo(() => [
    { value: "auto", label: t("settCalcAuto", "Automatic") },
    { value: "manual", label: t("settCalcManual", "Manual") },
  ]);

  return (
    <div class={styles.page}>
      <div class={styles.form}>
        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settEnterDirection", "After pressing Enter, move selection")}</span>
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

        <div class={styles.fieldRowAuto}>
          <label for="chb-autocomplete" class={styles.fieldLabelBlock}>
            {t("settCellAutoComplete", "Enable AutoComplete for cell values")}
          </label>
          <Switch
            id="chb-autocomplete"
            checked={settings.cellAutoComplete !== false}
            onChange={(v) => setSettings("cellAutoComplete", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-fn-tooltip" class={styles.fieldLabelBlock}>
            {t("settFunctionTooltip", "Show function tooltips")}
          </label>
          <Switch
            id="chb-fn-tooltip"
            checked={settings.functionTooltip !== false}
            onChange={(v) => setSettings("functionTooltip", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-paste-btn" class={styles.fieldLabelBlock}>
            {t("settPasteButton", "Show Paste Options button when content is pasted")}
          </label>
          <Switch
            id="chb-paste-btn"
            checked={settings.pasteButton !== false}
            onChange={(v) => setSettings("pasteButton", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-r1c1" class={styles.fieldLabelBlock}>
            {t("settR1C1", "Use R1C1 reference style")}
          </label>
          <Switch id="chb-r1c1" checked={!!settings.r1c1} onChange={(v) => setSettings("r1c1", v)} />
        </div>

        <div class={styles.divider} />
        <h2 class={styles.sectionTitle}>{t("settSectionCalculation", "Workbook Calculation")}</h2>

        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settCalcMode", "Calculation mode")}</span>
          <div class={styles.fieldControl}>
            <Select
              options={calcModeOptions()}
              value={settings.calcMode ?? defaultDocCenterPrefs.calcMode}
              onChange={(v) => setSettings("calcMode", v)}
              disallowEmptySelection
            >
              <Select.Trigger class={styles.fullWidth} />
              <Select.Content />
            </Select>
          </div>
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-sheet-rtl" class={styles.fieldLabelBlock}>
            {t("settSheetRtl", "Default sheet direction right-to-left")}
          </label>
          <Switch
            id="chb-sheet-rtl"
            checked={!!settings.sheetRtl}
            onChange={(v) => setSettings("sheetRtl", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-date-1904" class={styles.fieldLabelBlock}>
            {t("settDate1904", "Use 1904 date system")}
          </label>
          <Switch
            id="chb-date-1904"
            checked={!!settings.date1904}
            onChange={(v) => setSettings("date1904", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-iter-calc" class={styles.fieldLabelBlock}>
            {t("settIterativeCalc", "Enable iterative calculation")}
          </label>
          <Switch
            id="chb-iter-calc"
            checked={!!settings.iterativeCalc}
            onChange={(v) => setSettings("iterativeCalc", v)}
          />
        </div>

        <Show when={settings.iterativeCalc}>
          <div class={styles.fieldRow}>
            <span class={styles.fieldLabel}>{t("settMaxIterations", "Maximum iterations")}</span>
            <div class={styles.fieldControl}>
              <TextField
                class={styles.fullWidth}
                value={String(settings.maxIterations ?? defaultDocCenterPrefs.maxIterations)}
                onChange={(v) => setSettings("maxIterations", v)}
              >
                <TextField.Input />
              </TextField>
            </div>
          </div>
          <div class={styles.fieldRow}>
            <span class={styles.fieldLabel}>{t("settMaxChange", "Maximum change")}</span>
            <div class={styles.fieldControl}>
              <TextField
                class={styles.fullWidth}
                value={String(settings.maxChange ?? defaultDocCenterPrefs.maxChange)}
                onChange={(v) => setSettings("maxChange", v)}
              >
                <TextField.Input />
              </TextField>
            </div>
          </div>
        </Show>

        <div class={styles.divider} />
        <h2 class={styles.sectionTitle}>{t("settSectionSeparators", "Number Separators")}</h2>

        <div class={styles.fieldRowAuto}>
          <label for="chb-sys-sep" class={styles.fieldLabelBlock}>
            {t("settUseSystemSeparators", "Use system separators")}
          </label>
          <Switch
            id="chb-sys-sep"
            checked={settings.useSystemSeparators !== false}
            onChange={(v) => setSettings("useSystemSeparators", v)}
          />
        </div>

        <Show when={settings.useSystemSeparators === false}>
          <div class={styles.fieldRow}>
            <span class={styles.fieldLabel}>{t("settDecimalSeparator", "Decimal separator")}</span>
            <div class={styles.fieldControl}>
              <TextField
                class={styles.fullWidth}
                value={settings.decimalSeparator ?? defaultDocCenterPrefs.decimalSeparator}
                onChange={(v) => setSettings("decimalSeparator", v)}
              >
                <TextField.Input />
              </TextField>
            </div>
          </div>
          <div class={styles.fieldRow}>
            <span class={styles.fieldLabel}>{t("settThousandsSeparator", "Thousands separator")}</span>
            <div class={styles.fieldControl}>
              <TextField
                class={styles.fullWidth}
                value={settings.thousandsSeparator ?? defaultDocCenterPrefs.thousandsSeparator}
                onChange={(v) => setSettings("thousandsSeparator", v)}
              >
                <TextField.Input />
              </TextField>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}
