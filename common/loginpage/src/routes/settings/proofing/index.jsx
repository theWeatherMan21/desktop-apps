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
      <div class={styles.form}>
        <div class={styles.fieldRow}>
          <span class={styles.fieldLabel}>{t("settSpellcheckDetection")}</span>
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

        <div class={styles.divider} />
        <h2 class={styles.sectionTitle}>{t("settSectionSpellOptions", "When correcting spelling")}</h2>

        <div class={styles.fieldRowAuto}>
          <label for="chb-spell-type" class={styles.fieldLabelBlock}>
            {t("settSpellAsYouType", "Check spelling as you type")}
          </label>
          <Switch
            id="chb-spell-type"
            checked={settings.spellCheckAsYouType !== false}
            onChange={(v) => setSettings("spellCheckAsYouType", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-ignore-upper" class={styles.fieldLabelBlock}>
            {t("settIgnoreUppercase", "Ignore words in UPPERCASE")}
          </label>
          <Switch
            id="chb-ignore-upper"
            checked={settings.ignoreUppercase !== false}
            onChange={(v) => setSettings("ignoreUppercase", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-ignore-num" class={styles.fieldLabelBlock}>
            {t("settIgnoreNumbers", "Ignore words that contain numbers")}
          </label>
          <Switch
            id="chb-ignore-num"
            checked={settings.ignoreNumbers !== false}
            onChange={(v) => setSettings("ignoreNumbers", v)}
          />
        </div>

        <div class={styles.fieldRowAuto}>
          <label for="chb-smart-select" class={styles.fieldLabelBlock}>
            {t("settSmartSelection", "When selecting, automatically select entire word")}
          </label>
          <Switch
            id="chb-smart-select"
            checked={settings.smartSelection !== false}
            onChange={(v) => setSettings("smartSelection", v)}
          />
        </div>
      </div>
    </div>
  );
}
