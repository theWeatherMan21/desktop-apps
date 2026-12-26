import { createMemo, Show } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch, TextField } from "@/components";
import { settings, setSettings, defaultDocCenterPrefs } from "@/stores/settings";
import styles from "../general/index.module.css";

export default function FormulasSettings() {
  const calcModeOptions = createMemo(() => [
    { value: "auto", label: t("settCalcAuto", "Automatic") },
    { value: "manual", label: t("settCalcManual", "Manual") },
  ]);

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settSectionCalculation", "Workbook Calculation")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <div class={styles.rowLabelBlock}>
              <span>{t("settCalcMode", "Calculation mode")}</span>
              <span class={styles.rowDesc}>{t("settCalcModeDesc", "In Manual mode, press F9 or click the amber status pill to recalculate.")}</span>
            </div>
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

          <div class={styles.rowAuto}>
            <label for="chb-iter-calc" class={styles.rowLabelBlock}>
              {t("settIterativeCalc", "Enable iterative calculation")}
              <span class={styles.rowDesc}>{t("settIterativeCalcDesc", "Allows circular references to converge automatically.")}</span>
            </label>
            <Switch id="chb-iter-calc" checked={!!settings.iterativeCalc} onChange={(v) => setSettings("iterativeCalc", v)} />
          </div>

          <Show when={settings.iterativeCalc}>
            <div class={styles.row}>
              <span class={styles.rowLabelBlock}>{t("settMaxIterations", "Maximum iterations")}</span>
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
            <div class={styles.row}>
              <span class={styles.rowLabelBlock}>{t("settMaxChange", "Maximum change")}</span>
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
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardWorkingFormulas", "Working with Formulas")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-r1c1" class={styles.rowLabelBlock}>{t("settR1C1", "Use R1C1 reference style")}</label>
            <Switch id="chb-r1c1" checked={!!settings.r1c1} onChange={(v) => setSettings("r1c1", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-sheet-rtl" class={styles.rowLabelBlock}>{t("settSheetRtl", "Default sheet direction right-to-left")}</label>
            <Switch id="chb-sheet-rtl" checked={!!settings.sheetRtl} onChange={(v) => setSettings("sheetRtl", v)} />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-date-1904" class={styles.rowLabelBlock}>{t("settDate1904", "Use 1904 date system")}</label>
            <Switch id="chb-date-1904" checked={!!settings.date1904} onChange={(v) => setSettings("date1904", v)} />
          </div>
        </div>
      </section>

      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settSectionSeparators", "Number Separators")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-sys-sep" class={styles.rowLabelBlock}>{t("settUseSystemSeparators", "Use system separators")}</label>
            <Switch id="chb-sys-sep" checked={settings.useSystemSeparators !== false} onChange={(v) => setSettings("useSystemSeparators", v)} />
          </div>
          <Show when={settings.useSystemSeparators === false}>
            <div class={styles.row}>
              <span class={styles.rowLabelBlock}>{t("settDecimalSeparator", "Decimal separator")}</span>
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
            <div class={styles.row}>
              <span class={styles.rowLabelBlock}>{t("settThousandsSeparator", "Thousands separator")}</span>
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
      </section>
    </div>
  );
}
