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
  // 1. General & Separate CN/EN Typography
  defaultCnFont: "Microsoft YaHei",
  defaultCnFontSize: "10.5",
  defaultEnFont: "Calibri",
  defaultEnFontSize: "11",
  defaultFont: "Calibri",
  defaultFontSize: "11",
  chineseFontSizes: true,
  fontRenderMode: "1",
  fontCacheMode: true,
  unit: "cm",

  // 2. Appearance, WO Theme, Glass, Animations, Ribbon & Quick Access Toolbar
  woPalette: "hermes",
  woAccent: "nous",
  woGlassScope: "sidebar",
  woGlassMaterial: "liquid-glass",
  woGlassIntensity: "32",
  woAnimations: true,
  defaultZoom: "100",
  darkContentCanvas: false,
  compactToolbar: false,
  tabStyle: "fill",
  tabBackground: "toolbar",
  showEditorLeftBar: false,
  qatSave: true,
  qatUndo: true,
  qatRedo: true,
  qatPrint: true,
  qatQuickPrint: false,

  // 3. View & Display
  showGridlines: true,
  showHeadings: true,
  showFormulaBar: true,
  showZeros: true,
  showHScroll: true,
  showVScroll: true,
  smoothScroll: true,
  showStatusBar: true,
  compactStatusBar: true,
  showRulers: true,
  showParaMarks: false,
  showTableGridlines: true,
  showSnapLines: true,
  disableSlideAnimPreview: false,

  // 4. Editing & Paste
  enterDirection: "down",
  cellAutoComplete: true,
  autoExpandNewRows: true,
  functionTooltip: true,
  pasteButton: true,
  copyImageWithCells: true,
  smartSelection: true,
  wordCompatibleLayout: false,
  numeralStyle: "0",

  // 5. Formulas & Calculation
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

  // 6. AutoCorrect & AutoFormat As You Type
  autoSmartQuotes: true,
  autoHyphens: true,
  autoHyperlinks: true,
  autoBulletedLists: true,
  autoNumberedLists: true,
  autoCapSentence: true,
  autoCapTableCells: true,
  autoDoubleSpacePeriod: true,

  // 7. Proofing & Language
  spellCheckAsYouType: true,
  ignoreUppercase: true,
  ignoreNumbers: true,

  // 8. Saving & Encoding
  autoSaveEnabled: true,
  autoSaveInterval: "realtime",
  defaultSaveDir: "",
  docCompatibleMode: "ooxml",
  csvEncoding: "65001",
  csvDelimiter: "4",

  // 9. Review & Comments
  showLiveComments: true,
  showResolvedComments: true,

  // 10. Trust Center & Advanced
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
    if (key === "defaultFont" || key === "defaultCnFont") {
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
    } else if ((key === "defaultFont" || key === "defaultCnFont") && FONT_VALUE_MIGRATION[cur]) {
      setSettings(key, FONT_VALUE_MIGRATION[cur]);
    }
  }
  try {
    if (!window.localStorage.getItem("dc-migrated-autosave-realtime")) {
      if (String(settings.autoSaveInterval) === "5" && settings.autoSaveEnabled !== false) {
        setSettings("autoSaveInterval", "realtime");
      }
      window.localStorage.setItem("dc-migrated-autosave-realtime", "1");
    }
  } catch {}
});

export { settings, setSettings, defaultSettings };
