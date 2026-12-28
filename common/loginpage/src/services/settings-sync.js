import { createEffect, createMemo, createSignal, onCleanup, batch } from "solid-js";
import {
  settings,
  setSettings,
  themesMap,
  defs as settDefs,
  defaultDocCenterPrefs,
  DOC_CENTER_PREF_KEYS,
  normalizeFontValue,
  mergeWithDefaults,
} from "@/stores/settings";
import { getPluginSettings } from "@/stores/plugin-settings";
import { onNativeMessage } from "@/sdk/events";
import { applyLocale, getTranslationFor, isRTL, t } from "@/services/l10n";
import { showToast } from "@/components/toast/toastutil";
import { command } from "@/sdk/bridge";
import { htmlDecode } from "@/utils/html";
import { sendPluginSettings } from "@/services/ai-panel";
import { aichat, closeSidePanel } from "@/stores/aichat";
import { sendTemplatesCountry, sendTemplatesTheme } from "@/routes/templates";
import { TemplatesCountrySet } from "@/data/countries";
import { setAddonNeedRestart } from "./about";

function injectCustomThemeCss(id, colors) {
  if (!id || !colors) return;
  const existing = document.querySelector(`style[data-theme-id="${id}"]`);
  if (existing) existing.remove();
  const vars = Object.entries(colors).map(([k, v]) => `--${k}: ${v};`).join(" ");
  const el = document.createElement("style");
  el.setAttribute("data-theme-id", id);
  el.textContent = `:root .${id} { ${vars} }`;
  document.head.appendChild(el);
}

const get_default_theme_for_type = (type) =>
  type == settDefs.THEME_TYPE_DARK ? settDefs.THEME_ID_DEFAULT_DARK : settDefs.THEME_ID_DEFAULT_LIGHT;

const get_system_theme_type = () => {
  const nativevars = window.RendererProcessVariable;
  if (nativevars?.theme && !!nativevars.theme.system) {
    return nativevars.theme.system !== "disabled" ? nativevars.theme.system : settDefs.THEME_TYPE_LIGHT;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? settDefs.THEME_TYPE_DARK
    : settDefs.THEME_TYPE_LIGHT;
};

const is_system_theme_dark = () => get_system_theme_type() == "dark";
const is_theme_system = (id) => id == "theme-system";

const relevant_theme_id = (id) => {
  if (is_theme_system(id)) {
    return get_default_theme_for_type(
      is_system_theme_dark() ? settDefs.THEME_TYPE_DARK : settDefs.THEME_TYPE_LIGHT,
    );
  }
  return id;
};

const WO_ACCENT_HEX = {
  nous: "#0000f2",
  violet: "#6d28d9",
  pink: "#b0124f",
  red: "#c40d0d",
  orange: "#a33f00",
  yellow: "#f2f200",
  green: "#00f279",
  cyan: "#00f2f2",
};

function resolveAppearanceMode(themeId) {
  const resolved = relevant_theme_id(themeId || settings.theme || "theme-system");
  return themesMap[resolved]?.type === "dark" ? "dark" : "light";
}

export function applyWoAppearanceToDom(opts = {}) {
  const palette = String(opts.woPalette ?? settings.woPalette ?? "hermes");
  const accent = String(opts.woAccent ?? settings.woAccent ?? "nous");
  const glassScope = String(opts.woGlassScope ?? settings.woGlassScope ?? "sidebar");
  const glassMaterial = String(opts.woGlassMaterial ?? settings.woGlassMaterial ?? "liquid-glass");
  const rawIntensity = Number(opts.woGlassIntensity ?? settings.woGlassIntensity ?? 32);
  const glassIntensity = Number.isFinite(rawIntensity) ? Math.max(0, Math.min(80, Math.round(rawIntensity))) : 32;
  const animations = (opts.woAnimations ?? settings.woAnimations) !== false;
  const appearance = resolveAppearanceMode(opts.theme ?? settings.theme);

  const root = document.documentElement;
  root.dataset.themePalette = palette;
  root.dataset.themeAppearance = appearance;
  root.dataset.hermesAccent = accent;
  root.dataset.woAnimations = animations ? "true" : "false";
  root.classList.toggle("dark", appearance === "dark");

  const glassActive = glassScope !== "off" && glassIntensity > 0;
  if (!glassActive) {
    delete root.dataset.woGlass;
    delete root.dataset.woGlassScope;
    root.style.removeProperty("--wo-glass-keep");
  } else {
    root.dataset.woGlass = "";
    root.dataset.woGlassScope = glassScope;
    root.style.setProperty("--wo-glass-keep", `${Math.max(24, 100 - glassIntensity)}%`);
  }

  const snapshot = {
    woPalette: palette,
    woAccent: accent,
    woAccentHex: WO_ACCENT_HEX[accent] || "#0000f2",
    woGlassScope: glassScope,
    woGlassMaterial: glassMaterial,
    woGlassIntensity: String(glassIntensity),
    woAnimations: animations,
    appearance,
  };
  try {
    localStorage.setItem("dc-wo-appearance", JSON.stringify(snapshot));
  } catch {
    /* ignore */
  }
  return snapshot;
}

function applyThemeToDom(id) {
  if (id) {
    const theme_id = relevant_theme_id(id);
    const el = document.body;
    el.className = el.className.replace(/theme-[\w-]+/gi, "").trim();
    el.classList.add(theme_id, `theme-type-${themesMap[theme_id] ? themesMap[theme_id].type : "light"}`);
  }
  applyWoAppearanceToDom({ theme: id });
}

function checkScaling() {
  const matches = {
    "pixel-ratio__1": `screen (-webkit-max-device-pixel-ratio: 1.24)`,
    "pixel-ratio__1_25": `screen and (-webkit-min-device-pixel-ratio: 1.25) and (-webkit-max-device-pixel-ratio: 1.49),
                          screen and (min-resolution: 1.25dppx) and (max-resolution: 1.49dppx)`,
    "pixel-ratio__1_5": `screen and (-webkit-min-device-pixel-ratio: 1.5) and (-webkit-max-device-pixel-ratio: 1.74),
                         screen and (min-resolution: 1.5dppx) and (max-resolution: 1.74dppx)`,
    "pixel-ratio__1_75": `screen and (-webkit-min-device-pixel-ratio: 1.75) and (-webkit-max-device-pixel-ratio: 1.99),
                          screen and (min-resolution: 1.75dppx) and (max-resolution: 1.99dppx)`,
    "pixel-ratio__2": `screen and (-webkit-min-device-pixel-ratio: 2) and (-webkit-max-device-pixel-ratio: 2.24),
                       screen and (min-resolution: 2dppx) and (max-resolution: 2.24dppx),
                       screen and (min-resolution: 192dpi) and (max-resolution: 215dpi)`,
    "pixel-ratio__2_5": `screen and (-webkit-min-device-pixel-ratio: 2.25), screen and (min-resolution: 2.25dppx),
                         screen and (min-resolution: 216dpi)`,
  };

  for (const c in matches) {
    const media_query_list = window.matchMedia(matches[c]);
    media_query_list.addEventListener("change", (e) => {
      if (e.matches) {
        document.body.className = document.body.className.replace(/pixel-ratio__[\d_]+/gi, "").trim();
        document.body.classList.add(c);
      }
    });
    if (media_query_list.matches) {
      document.body.classList.add(c);
    }
  }
}

function nativeScalingToStore(raw) {
  if (raw == null) return "auto";
  const value = String(raw).trim();
  return value === "" || value === "0" ? "auto" : value;
}

const [availableLangs, setAvailableLangs] = createSignal([]);
const [langRestartPending, setLangRestartPending] = createSignal(false);
const [customThemes, setCustomThemes] = createSignal([]);
const [systemThemeEnabled, setSystemThemeEnabled] = createSignal(true);
const [isOptsChanged, setIsOptsChanged] = createSignal(false);
const [pendingApplyText, setPendingApplyText] = createSignal(null);
const [userNameError, setUserNameError] = createSignal(false);
const [appliedUseAi, setAppliedUseAi] = createSignal(settings.useai);

export {
  availableLangs,
  langRestartPending,
  customThemes,
  systemThemeEnabled,
  isOptsChanged,
  setIsOptsChanged,
  pendingApplyText,
  userNameError,
  setUserNameError,
  appliedUseAi,
};

let _applySettings = () => {};
let _removeAddon = () => {};
let _textDirectionChanged = () => {};

export const applySettings = () => _applySettings();
export const uninstallAddon = () => _removeAddon();
export const textDirectionChanged = () => _textDirectionChanged();

export function resetDocCenterDefaults() {
  batch(() => {
    for (const [key, value] of Object.entries(defaultDocCenterPrefs)) {
      setSettings(key, value);
    }
    setSettings("theme", settDefs.THEME_ID_DEFAULT_LIGHT);
    setSettings("launchMode", settDefs.EDITOR_MODE_TAB);
    setSettings("spellCheck", "auto");
    setSettings("gpuMode", true);
  });
  applyThemeToDom(settDefs.THEME_ID_DEFAULT_LIGHT);
  setIsOptsChanged(true);
  showToast(t("settResetToast", "Defaults restored. Click Apply to save."));
}

export function exportSettingsJson() {
  const payload = {
    app: "McAllister Doc Center",
    exportedAt: new Date().toISOString(),
    theme: settings.theme,
    launchMode: settings.launchMode,
    spellCheck: settings.spellCheck,
    gpuMode: settings.gpuMode,
    docCenterPrefs: buildDocCenterPrefsPayload(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importSettingsJson(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    const source =
      parsed && typeof parsed === "object"
        ? {
            theme: parsed.theme,
            launchMode: parsed.launchMode,
            spellCheck: parsed.spellCheck,
            gpuMode: parsed.gpuMode,
            ...(parsed.docCenterPrefs && typeof parsed.docCenterPrefs === "object"
              ? parsed.docCenterPrefs
              : parsed),
          }
        : null;
    if (!source) throw new Error("Invalid JSON");
    const merged = mergeWithDefaults(source);
    batch(() => {
      for (const key of DOC_CENTER_PREF_KEYS) {
        setSettings(key, merged[key]);
      }
      if (parsed.theme) setSettings("theme", merged.theme);
      if (parsed.launchMode) setSettings("launchMode", merged.launchMode);
      if (parsed.spellCheck) setSettings("spellCheck", merged.spellCheck);
      if (parsed.gpuMode !== undefined) setSettings("gpuMode", merged.gpuMode);
    });
    applyThemeToDom(settings.theme);
    setIsOptsChanged(true);
    showToast(t("settImportOk", "Settings imported. Click Apply to sync."));
    return true;
  } catch {
    showToast(t("settImportFail", "Invalid settings JSON file."));
    return false;
  }
}

function buildDocCenterPrefsPayload() {
  const payload = { _updatedAt: Date.now() };
  for (const key of DOC_CENTER_PREF_KEYS) {
    payload[key] = settings[key];
  }
  return payload;
}

export function initSettingsSync() {
  const [nativeSnapshot, setNativeSnapshot] = createSignal(null);
  let initialized = false;

  checkScaling();

  const storedUsername = localStorage.getItem("username");
  if (storedUsername) {
    setSettings("userName", storedUsername);
    localStorage.removeItem("username");
  } else if (!settings.userName) {
    command("settings:get", "username");
  }

  const nativevars = window.RendererProcessVariable;
  if (nativevars?.theme?.system === "disabled") setSystemThemeEnabled(false);
  if (nativevars?.localthemes?.length) {
    const loaded = nativevars.localthemes.flatMap((t) => {
      if (!t?.id) return [];
      injectCustomThemeCss(t.id, t.colors);
      return [{ value: t.id, label: t.name || t.id }];
    });
    if (loaded.length) setCustomThemes(loaded);
  }
  applyThemeToDom(settings.theme);

  const nativeCountry = nativevars?.country ? nativevars.country.slice(0, 2) : "en";
  setSettings("country", TemplatesCountrySet.has(nativeCountry) ? nativeCountry : "en");

  _textDirectionChanged = createMemo(() => {
    const snap = nativeSnapshot();
    if (!snap) return false;
    return isRTL(settings.lang) !== isRTL(snap.locale?.current ?? settings.lang);
  });

  _removeAddon = () => {
    command("addon:action", "uninstall");
  };

  createEffect(() => setPendingApplyText(getTranslationFor(settings.lang, "setBtnApply")));

  createEffect(() => {
    const snap = applyWoAppearanceToDom({
      theme: settings.theme,
      woPalette: settings.woPalette,
      woAccent: settings.woAccent,
      woGlassScope: settings.woGlassScope,
      woGlassMaterial: settings.woGlassMaterial,
      woGlassIntensity: settings.woGlassIntensity,
      woAnimations: settings.woAnimations,
    });
    if (initialized) {
      applyThemeToDom(settings.theme);
      command("doccenter:appearance:preview", JSON.stringify(snap));
    }
  });

  createEffect(() => {
    settings.lang;
    settings.scaling;
    settings.theme;
    settings.launchMode;
    settings.spellCheck;
    settings.gpuMode;
    settings.userName;
    settings.useai;
    settings.country;
    for (const key of DOC_CENTER_PREF_KEYS) {
      settings[key];
    }
    if (!initialized) return;
    setIsOptsChanged(true);
  });

  const _validate_user_name = (name) => {
    if (!name || !name.length) return false;
    if (/windows nt 5/i.test(navigator.appVersion)) return true;
    return new RegExp('^[\\p{L}\\p{M}\\p{N}\'"«»()_+=&^%$#@!~*\\/.\\- ]+$', "iu").test(name);
  };

  _applySettings = () => {
    if (!_validate_user_name(settings.userName)) {
      setUserNameError(true);
      return;
    }
    setUserNameError(false);

    const snap = nativeSnapshot();
    const lang = settings.lang;
    const scaling = settings.scaling;
    const launch = settings.launchMode;
    const spell = settings.spellCheck;
    const country = settings.country;

    let restart = false;
    if (snap !== null) {
      restart =
        (aichat.available && settings.useai !== !!snap.useai) ||
        (!!scaling && scaling !== nativeScalingToStore(snap.uiscaling)) ||
        settings.gpuMode !== !!snap.usegpu ||
        textDirectionChanged() ||
        (langRestartPending() && snap.locale?.current != lang);

      if (snap.useai != settings.useai) {
        setAddonNeedRestart(true);
      }
      snap.useai = settings.useai;
      snap.usegpu = settings.gpuMode;
    }

    !langRestartPending() && !_textDirectionChanged() && applyLocale(lang);
    applyThemeToDom(settings.theme);

    const new_settings = {
      username: settings.userName,
      langid: settings.lang,
      uitheme: settings.theme,
      editorwindowmode: launch == settDefs.EDITOR_MODE_WINDOW,
      spellcheckdetect: spell,
      usegpu: settings.gpuMode,
      useai: settings.useai,
      restart: restart,
      country: country,
      docCenterPrefs: buildDocCenterPrefsPayload(),
    };
    if (scaling) {
      new_settings.uiscaling = scaling === "auto" ? "0" : scaling;
    }
    command("settings:apply", JSON.stringify(new_settings));

    sendTemplatesCountry(settings.country);

    const _plugin_opts = getPluginSettings();
    if (_plugin_opts) {
      sendPluginSettings(_plugin_opts);
    }
    if (!settings.useai) closeSidePanel();

    setAppliedUseAi(settings.useai);
    setIsOptsChanged(false);
    showToast(t("settSavedToast", "Settings saved and synced to open editors."));
  };

  const unsub = onNativeMessage((msgCmd, param) => {
    if (msgCmd === "settings:init") {
      let payload;
      try {
        payload = JSON.parse(htmlDecode(param));
      } catch {
        return;
      }

      if (payload.locale?.langs) {
        const langs = Object.entries(payload.locale.langs).map(([code, info]) => ({
          code,
          name: info.name,
          enname: info.enname,
        }));
        if (langs.length > 0) setAvailableLangs(langs);

        if (payload.locale?.current) {
          if (!payload.locale.langs[payload.locale.current]) {
            let l = Object.keys(payload.locale.langs).find(
              (code) => code.startsWith(payload.locale.current) || payload.locale.current.startsWith(code),
            );
            if (l) payload.locale.current = l;
            else {
              const def_lang = "en-US";
              l = Object.keys(payload.locale.langs).find(
                (code) => code.startsWith(def_lang) || def_lang.startsWith(code),
              );
              if (l) payload.locale.current = l;
            }
          }
        }
      }

      batch(() => {
        setSettings("scaling", "uiscaling" in payload ? nativeScalingToStore(payload.uiscaling) : undefined);
        if (payload.uitheme) {
          setSettings("theme", payload.uitheme);
          applyThemeToDom(payload.uitheme);
        }
        if (payload.editorwindowmode != null) {
          setSettings("launchMode", payload.editorwindowmode ? settDefs.EDITOR_MODE_WINDOW : settDefs.EDITOR_MODE_TAB);
        }
        if (payload.spellcheckdetect) setSettings("spellCheck", payload.spellcheckdetect);
        if (payload.usegpu != null) setSettings("gpuMode", !!payload.usegpu);
        if (payload.useai != null) {
          setSettings("useai", !!payload.useai);
          setAppliedUseAi(!!payload.useai);
        }
        const remotePrefs =
          payload.docCenterPrefs && typeof payload.docCenterPrefs === "object"
            ? payload.docCenterPrefs
            : {};
        for (const key of DOC_CENTER_PREF_KEYS) {
          const val = remotePrefs[key];
          if (val !== undefined && val !== null && val !== "undefined" && val !== "null") {
            setSettings(key, (key === "defaultFont" || key === "defaultCnFont") ? normalizeFontValue(String(val)) : val);
          } else if (
            settings[key] === undefined ||
            settings[key] === null ||
            settings[key] === "undefined" ||
            settings[key] === "null"
          ) {
            setSettings(key, defaultDocCenterPrefs[key]);
          }
        }
      });

      if (payload.rtl === true) {
        document.body.setAttribute("dir", "rtl");
        document.body.classList.add("rtl");
      }
      if (payload.locale?.current) {
        setSettings("lang", payload.locale.current);
        if (isRTL(payload.locale.current)) document.body.classList.add("rtl-font");
        document.body.setAttribute("applang", payload.locale.current);
      }

      if (payload.username) setSettings("userName", payload.username);
      if (payload.locale?.restart) setLangRestartPending(true);

      initialized = true;
      setNativeSnapshot(payload);
    } else if (msgCmd === "settings:username") {
      if (param && param.length) {
        setSettings("userName", param);
        setUserNameError(false);
      }
    } else if (msgCmd === "settings:folderpicked") {
      const picked = String(param ?? "").trim();
      if (picked.length > 0) {
        setSettings("defaultSaveDir", picked);
      }
    } else if (msgCmd === "settings:lang") {
      if (param.startsWith("restart:")) setLangRestartPending(param === "restart:true");
    } else if (msgCmd === "addon:action") {
      if (param == "disable") {
        const state = isOptsChanged();
        setSettings("useai", false);
        setAppliedUseAi(false);
        !state && setIsOptsChanged(false);
      }
    } else if (msgCmd === "uitheme:added") {
      let themes;
      try {
        themes = JSON.parse(param);
      } catch {
        return;
      }
      if (!themes) return;
      const arr = Array.isArray(themes) ? themes : [themes];
      const added = [];
      for (const t of arr) {
        if (!t?.id) continue;
        injectCustomThemeCss(t.id, t.colors);
        added.push({ value: t.id, label: t.name || t.id });
      }
      if (added.length) {
        setCustomThemes((prev) => {
          const next = prev.filter((x) => !added.some((a) => a.value === x.value));
          return [...next, ...added];
        });
        setSettings("theme", added[0].value);
      }
    } else if (msgCmd === "renderervars:changed") {
      let opts;
      try {
        opts = JSON.parse(htmlDecode(param));
      } catch {
        return;
      }
      if (opts?.theme?.system) {
        window.RendererProcessVariable.theme.system = opts.theme.system;
        if (is_theme_system(settings.theme)) applyThemeToDom(settings.theme);
      }
    } else if (msgCmd === "uitheme:changed") {
      setSettings("theme", param);
      applyThemeToDom(settings.theme);
      const themeType = themesMap[settings.theme]?.type ?? "light";
      sendTemplatesTheme(themeType);
    }
  });

  onCleanup(unsub);
}
