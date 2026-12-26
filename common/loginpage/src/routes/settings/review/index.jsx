import { t } from "@/services/l10n";
import { Switch } from "@/components";
import { settings, setSettings } from "@/stores/settings";
import styles from "../general/index.module.css";

export default function ReviewSettings() {
  return (
    <div class={styles.page}>
      <section class={styles.card}>
        <div class={styles.cardHeader}>
          <h2 class={styles.cardTitle}>{t("settCardComments", "Comments & Markup")}</h2>
          <span class={styles.cardSubtitle}>{t("settCardCommentsSub", "Applies to documents & spreadsheets")}</span>
        </div>
        <div class={styles.cardBody}>
          <div class={styles.rowAuto}>
            <label for="rev-live" class={styles.rowLabelBlock}>
              {t("settShowLiveComments", "Show live comment indicators")}
              <span class={styles.rowDesc}>{t("settShowLiveCommentsDesc", "Display comment markers directly on cells and document text.")}</span>
            </label>
            <Switch
              id="rev-live"
              checked={settings.showLiveComments !== false}
              onChange={(v) => setSettings("showLiveComments", v)}
            />
          </div>

          <div class={styles.rowAuto}>
            <label for="rev-resolved" class={styles.rowLabelBlock}>
              {t("settShowResolvedComments", "Show resolved comments")}
              <span class={styles.rowDesc}>{t("settShowResolvedCommentsDesc", "Keep resolved comment threads visible for reference.")}</span>
            </label>
            <Switch
              id="rev-resolved"
              checked={settings.showResolvedComments !== false}
              onChange={(v) => setSettings("showResolvedComments", v)}
            />
          </div>
        </div>
      </section>

      <div class={styles.noteBanner}>
        {t("settReviewAuthorNote", "Tip: Your comment author display name is configured under General → User Name.")}
      </div>
    </div>
  );
}
