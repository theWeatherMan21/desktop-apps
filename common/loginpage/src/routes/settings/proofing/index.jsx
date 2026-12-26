import { createMemo } from "solid-js";
import { t } from "@/services/l10n";
import { Select, Switch } from "@/components";
import { settings, setSettings } from "@/stores/settings";
import styles from "../general/index.module.css";

export default function ProofingSettings() {
  const spellOptions = createMemo(() => [
    { value: "auto", label: t("settOptScalingAuto") },
    { value: "enabled", label: t("settOptEnabled") },
    { value: "disabled", label: t("settOptDisabled") },
  ]);

  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardSpellDetection", "Language Detection")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.row}>
            <span class={styles.rowLabelBlock}>{t("settSpellcheckDetection")}</span>
            <div class={styles.fieldControl}>
              <Select
                options={spellOptions()}
                value={settings.spellCheck ?? "auto"}
                onChange={(v) => setSettings("spellCheck", v)}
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
          <h2 class={styles.cardTitle}>{t("settSectionSpellOptions", "When correcting spelling")}</h2>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="chb-spell-type" class={styles.rowLabelBlock}>
              {t("settSpellAsYouType", "Check spelling as you type")}
            </label>
            <Switch
              id="chb-spell-type"
              checked={settings.spellCheckAsYouType !== false}
              onChange={(v) => setSettings("spellCheckAsYouType", v)}
            />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-ignore-upper" class={styles.rowLabelBlock}>
              {t("settIgnoreUppercase", "Ignore words in UPPERCASE")}
            </label>
            <Switch
              id="chb-ignore-upper"
              checked={settings.ignoreUppercase !== false}
              onChange={(v) => setSettings("ignoreUppercase", v)}
            />
          </div>
          <div class={styles.rowAuto}>
            <label for="chb-ignore-num" class={styles.rowLabelBlock}>
              {t("settIgnoreNumbers", "Ignore words that contain numbers")}
            </label>
            <Switch
              id="chb-ignore-num"
              checked={settings.ignoreNumbers !== false}
              onChange={(v) => setSettings("ignoreNumbers", v)}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
