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

const [settings, setSettings] = makePersisted(createStore({ ...defaultSettings }), {
  name: "settings",
});

export { settings, setSettings, defaultSettings };
