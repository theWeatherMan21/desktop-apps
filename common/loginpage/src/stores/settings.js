import { batch } from "solid-js";
import { createStore } from "solid-js/store";
import { makePersisted } from "@solid-primitives/storage";

export const defs = {
  THEME_ID_DEFAULT_LIGHT: "theme-white",
  THEME_ID_DEFAULT_DARK: "theme-night",

  THEME_TYPE_LIGHT: "light",
  THEME_TYPE_DARK: "dark",
  THEME_TYPE_SYSTEM: "system",

  EDITOR_MODE_TAB: "tab",
  EDITOR_MODE_WINDOW: "window",
};

export const themesMap = {
  "theme-system": { type: defs.THEME_TYPE_SYSTEM },
  "theme-light": { type: "light" },
  "theme-classic-light": { type: "light" },
  "theme-dark": { type: "dark" },
  "theme-contrast-dark": { type: "dark" },
  "theme-gray": { type: "light" },
  "theme-white": { type: "light" },
  "theme-night": { type: "dark" },
};

export const FONT_VALUE_MIGRATION = Object.freeze({
  "微软雅黑": "Microsoft YaHei",
  "等线": "DengXian",
  "宋体": "SimSun",
  "仿宋": "FangSong",
  "黑体": "SimHei",
  "楷体": "KaiTi",
});

export function normalizeFontValue(val) {
  if (typeof val !== "string") return val;
  const trimmed = val.trim();
  return FONT_VALUE_MIGRATION[trimmed] ?? trimmed;
}

export const defaultDocCenterPrefs = Object.freeze({
  defaultFont: "Calibri",
  defaultFontSize: "11",
  unit: "cm",
  defaultZoom: "100",
  tabStyle: "fill",
  tabBackground: "toolbar",
  showGridlines: true,
  showHeadings: true,
  showFormulaBar: true,
  showZeros: true,
  showHScroll: true,
  showVScroll: true,
  smoothScroll: true,
  showEditorLeftBar: false,
  enterDirection: "down",
  cellAutoComplete: true,
  functionTooltip: true,
  pasteButton: true,
  r1c1: false,
  calcMode: "auto",
  sheetRtl: false,
  date1904: false,
  iterativeCalc: false,
  maxIterations: "100",
  maxChange: "0.001",
  useSystemSeparators: true,
  decimalSeparator: ".",
  thousandsSeparator: ",",
  autoSaveEnabled: true,
  autoSaveInterval: "5",
  defaultSaveDir: "",
  docCompatibleMode: "ooxml",
  ignoreUppercase: true,
  ignoreNumbers: true,
  spellCheckAsYouType: true,
  smartSelection: true,
  macrosMode: "warn",
  useAltKey: false,
  screenReader: false,
});

export const DOC_CENTER_PREF_KEYS = Object.freeze(Object.keys(defaultDocCenterPrefs));

const ALLOW_EMPTY_KEYS = new Set(["userName", "defaultSaveDir"]);

const defaultSettings = Object.freeze({
  userName: "",
  country: "US",
  lang: "en",
  theme: defs.THEME_ID_DEFAULT_LIGHT,
  launchMode: defs.EDITOR_MODE_TAB,
  spellCheck: "auto",
  gpuMode: true,
  useai: false,
  ...defaultDocCenterPrefs,
});

export function mergeWithDefaults(parsed) {
  const merged = { ...defaultSettings };
  if (!parsed || typeof parsed !== "object") {
    return merged;
  }
  for (const [key, raw] of Object.entries(parsed)) {
    if (raw === undefined || raw === null) continue;
    if (raw === "undefined" || raw === "null") continue;
    if (!ALLOW_EMPTY_KEYS.has(key) && typeof raw === "string" && raw.trim() === "") continue;
    if (key === "defaultFont") {
      merged[key] = normalizeFontValue(String(raw));
    } else if (typeof defaultSettings[key] === "boolean") {
      merged[key] = Boolean(raw);
    } else if (typeof defaultSettings[key] === "string") {
      merged[key] = String(raw);
    } else {
      merged[key] = raw;
    }
  }
  return merged;
}

const [settings, setSettings] = makePersisted(createStore({ ...defaultSettings }), {
  name: "settings",
  deserialize: (raw) => {
    try {
      return mergeWithDefaults(JSON.parse(raw));
    } catch {
      return { ...defaultSettings };
    }
  },
});

// Synchronous repair pass: guarantee every key exists even after upgrading from older versions.
batch(() => {
  for (const key of DOC_CENTER_PREF_KEYS) {
    const cur = settings[key];
    const invalid =
      cur === undefined ||
      cur === null ||
      cur === "undefined" ||
      cur === "null" ||
      (!ALLOW_EMPTY_KEYS.has(key) && typeof cur === "string" && cur.trim() === "");
    if (invalid) {
      setSettings(key, defaultDocCenterPrefs[key]);
    } else if (key === "defaultFont" && FONT_VALUE_MIGRATION[cur]) {
      setSettings(key, FONT_VALUE_MIGRATION[cur]);
    }
  }
});

export { settings, setSettings, defaultSettings };
