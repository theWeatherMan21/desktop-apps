import { Show, createMemo, createSignal, onCleanup, onMount } from "solid-js";
import { createStore, reconcile } from "solid-js/store";
import { t } from "@/services/l10n.js";
import {
  listRecents,
  onRecentsChanged,
  onRecoversChanged,
  onNativeMessage,
  parseRecent,
  pinRecent,
  removeRecent,
  clearRecents,
  checkFiles,
  listRecovers,
  removeRecover,
  clearRecovers,
  openRecoveryFile,
  appReady,
} from "@/sdk";
import { openShortcutsModal } from "@/components/shortcuts-modal/ShortcutsModal";
import { DocTypeGrid } from "./components/DocTypeGrid.jsx";
import { RecentList } from "./components/RecentList.jsx";
import { RecoverList } from "./components/RecoverList.jsx";
import { FileDropZone } from "./components/FileDropZone.jsx";
import { aichat, openFullAIPanel, openSidePanel } from "@/stores/aichat.js";
import { command } from "@/sdk/bridge.js";
import "@/styles/components/home.css";
import {
  sendChatRecentsChanged,
  sendFileStatusToChat,
  sendFileToChat,
  sendPluginVisibility,
} from "@/services/ai-panel.js";

const toArray = (v) => (Array.isArray(v) ? v : []);

function sortByPin(arr) {
  arr.sort((a, b) => a.pinid - b.pinid);
  return arr;
}

const CELL_FORMATS = new Set(["xlsx", "xls", "xlsm", "xlsb", "xltx", "xltm", "ods", "fods", "ots", "csv", "numbers"]);
const WORD_FORMATS = new Set(["docx", "doc", "docm", "dotx", "dotm", "odt", "fodt", "ott", "rtf", "txt", "md", "pages", "hwpx", "hwp", "html", "mht", "xml", "epub", "fb2"]);
const SLIDE_FORMATS = new Set(["pptx", "ppt", "pptm", "ppsx", "ppsm", "potx", "potm", "odp", "fodp", "otp", "odg", "key"]);
const PDF_FORMATS = new Set(["pdf", "djvu", "xps", "oform", "docxf"]);

function fileCategory(model) {
  const fmt = String(model.format || "").toLowerCase();
  if (CELL_FORMATS.has(fmt)) return "cell";
  if (WORD_FORMATS.has(fmt)) return "word";
  if (SLIDE_FORMATS.has(fmt)) return "slide";
  if (PDF_FORMATS.has(fmt)) return "pdf";
  return "other";
}

async function probeService(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1500);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return { online: false, version: "" };
    const data = await res.json().catch(() => ({}));
    return { online: true, version: data.version || data.ver || "" };
  } catch {
    return { online: false, version: "" };
  } finally {
    clearTimeout(timer);
  }
}

const BATCH = 40;

export default function Index() {
  const [recents, setRecents] = createStore([]);
  const [recovers, setRecovers] = createSignal([]);
  const [loaded, setLoaded] = createSignal(false);
  const [visibleCount, setVisibleCount] = createSignal(BATCH);
  const [searchQuery, setSearchQuery] = createSignal("");
  const [typeFilter, setTypeFilter] = createSignal("all");
  const [mailStatus, setMailStatus] = createSignal({ online: false, version: "", checked: false });
  const [shipStatus, setShipStatus] = createSignal({ online: false, version: "", checked: false });
  let searchInputRef;
  let revealId = 0;

  const hasFiles = () => recents.length > 0;
  const hasRecovers = () => recovers().length > 0;

  const categoryCounts = createMemo(() => {
    const counts = { all: recents.length, cell: 0, word: 0, slide: 0, pdf: 0, pinned: 0 };
    for (const r of recents) {
      const cat = fileCategory(r);
      if (counts[cat] !== undefined) counts[cat]++;
      if (r.pinned) counts.pinned++;
    }
    return counts;
  });

  const filteredRecents = createMemo(() => {
    const q = searchQuery().trim().toLowerCase();
    const f = typeFilter();
    const list = recents.filter((r) => {
      if (f === "pinned" && !r.pinned) return false;
      if (f !== "all" && f !== "pinned" && fileCategory(r) !== f) return false;
      if (q) {
        const hay = `${r.fullName || ""} ${r.descr || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return q || f !== "all" ? list : list.slice(0, visibleCount());
  });

  async function refreshServices() {
    const [mail, ship] = await Promise.all([
      probeService("http://127.0.0.1:8793/health"),
      probeService("http://127.0.0.1:8791/health"),
    ]);
    setMailStatus({ ...mail, checked: true });
    setShipStatus({ ...ship, checked: true });
  }

  function loadRecents(raw) {
    const id = ++revealId;
    const sorted = sortByPin(parseRecent(toArray(raw)));
    setVisibleCount(Math.min(BATCH, sorted.length));
    setRecents(reconcile(sorted, { key: "uid" }));

    if (sorted.length > BATCH) {
      let shown = BATCH;
      function reveal() {
        if (id !== revealId) return;
        shown = Math.min(shown + BATCH, sorted.length);
        setVisibleCount(shown);
        if (shown < sorted.length) requestAnimationFrame(reveal);
        else sendCheckFiles();
      }
      requestAnimationFrame(reveal);
    }
  }

  function sendCheckFiles() {
    const pathByHash = {};
    recents.forEach((f) => {
      pathByHash[f.hash] = f.path;
    });
    Object.keys(pathByHash).length && checkFiles(pathByHash);
  }

  function togglePin(fileid) {
    const arr = recents.map((r) => {
      if (r.fileid === fileid) {
        const newPinned = !r.pinned;
        pinRecent(fileid, newPinned);
        return { ...r, pinned: newPinned, pinid: newPinned ? -r.fileid : r.fileid };
      }
      return r;
    });
    setRecents(reconcile(sortByPin(arr), { key: "uid" }));
  }

  function markFileRemoved(fileid) {
    removeRecent(fileid);
    setRecents(
      reconcile(
        recents.map((r) => (r.fileid === fileid ? { ...r, exist: false } : r)),
        { key: "uid" },
      ),
    );
  }

  function clearAll() {
    clearRecents();
    setRecents(reconcile([], { key: "uid" }));
  }

  function loadRecovers(raw) {
    setRecovers(parseRecent(toArray(raw)));
  }

  function openRecover(model) {
    openRecoveryFile(model);
  }

  function removeRecoverItem(fileid) {
    removeRecover(fileid);
    setRecovers(recovers().filter((r) => r.fileid !== fileid));
  }

  function clearAllRecovers() {
    clearRecovers();
    setRecovers([]);
  }

  function addToChat(model) {
    if (aichat.available) {
      sendFileToChat(model.path, model.type, model.fullName);
      if (!aichat.expanded) {
        sendPluginVisibility("minimized");
        openSidePanel();
      } else {
        sendPluginVisibility("expanded");
        openFullAIPanel();
      }
    } else {
      command("addon:action", "intro");
    }
  }

  onMount(() => {
    refreshServices();

    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (searchInputRef) {
          e.preventDefault();
          searchInputRef.focus();
          searchInputRef.select();
        }
      }
    };
    window.addEventListener("keydown", onKey);

    listRecents()
      .then((raw) => {
        loadRecents(raw);
        setLoaded(true);
        if (appReady()) sendCheckFiles();
      })
      .catch(() => setLoaded(true));

    listRecovers().then(loadRecovers).catch(() => {});

    const unsubRecents = onRecentsChanged((p) => {
      loadRecents(p);
      sendChatRecentsChanged();
      if (!loaded()) setLoaded(true);
    });

    const unsubRecovers = onRecoversChanged(loadRecovers);

    const unsubCommonMsgs = onNativeMessage((msg, param) => {
      if (msg === "app:ready") {
        sendCheckFiles();
      } else if (msg === "files:checked") {
        let checked;
        try {
          checked = JSON.parse(param);
        } catch {
          return;
        }
        if (!checked || typeof checked !== "object") return;
        setRecents(
          reconcile(
            recents.map((r) => {
              if (r.hash in checked) {
                const m = { ...r, exist: checked[r.hash] };
                sendFileStatusToChat(m);
                return m;
              }
              return r;
            }),
            { key: "uid" },
          ),
        );
      }
    });

    onCleanup(() => {
      ++revealId;
      window.removeEventListener("keydown", onKey);
      unsubRecents();
      unsubRecovers();
      unsubCommonMsgs();
    });
  });

  const filterItems = () => [
    { id: "all", label: t("wbFilterAll", "All"), count: categoryCounts().all },
    { id: "cell", label: t("tplSpreadsheet", "Spreadsheets"), count: categoryCounts().cell },
    { id: "word", label: t("tplDocument", "Documents"), count: categoryCounts().word },
    { id: "slide", label: t("tplPresentation", "Presentations"), count: categoryCounts().slide },
    { id: "pdf", label: t("tplPDF", "PDF"), count: categoryCounts().pdf },
    { id: "pinned", label: t("wbFilterPinned", "Pinned"), count: categoryCounts().pinned },
  ];

  return (
    <div class="home-page">
      <div class="cnt-title wb-title-row">
        <h1>{t("actCreateNew")}</h1>
        <div class="wb-services">
          <button
            type="button"
            class="wb-service-pill"
            classList={{ "is-online": mailStatus().online }}
            onClick={refreshServices}
            title={t("wbServiceRefreshHint", "Click to refresh local service status")}
          >
            <span class="wb-dot" />
            <span>
              Mail Bridge · {mailStatus().online ? t("wbServiceOnline", "Online") : t("wbServiceOffline", "Offline")}
            </span>
          </button>
          <button
            type="button"
            class="wb-service-pill"
            classList={{ "is-online": shipStatus().online }}
            onClick={refreshServices}
            title={t("wbServiceRefreshHint", "Click to refresh local service status")}
          >
            <span class="wb-dot" />
            <span>
              {t("wbShipService", "ShipTrack")} · {shipStatus().online ? t("wbServiceOnline", "Online") : t("wbServiceOffline", "Offline")}
            </span>
          </button>
          <button
            type="button"
            class="wb-service-pill"
            onClick={openShortcutsModal}
            title="键盘快捷键 · ⌘/"
            aria-label="键盘快捷键"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="20" height="16" x="2" y="4" rx="2" />
              <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10" />
            </svg>
            <span>快捷键 ⌘/</span>
          </button>
        </div>
      </div>

      <section class="new-doc-section">
        <DocTypeGrid />
      </section>

      <Show when={loaded() && !hasFiles()}>
        <section class="file-drop-section">
          <FileDropZone />
        </section>
      </Show>

      <section class="file-list-section">
        <RecoverList
          recovers={recovers()}
          onOpen={openRecover}
          onRemove={removeRecoverItem}
          onClear={clearAllRecovers}
        />

        <Show when={hasFiles()}>
          <div class="wb-toolbar">
            <div class="wb-search-wrap">
              <input
                ref={searchInputRef}
                type="text"
                class="wb-search-input"
                placeholder={t("wbSearchPlaceholder", "Search recent files or folders... (⌘K)")}
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.currentTarget.value)}
              />
              <Show when={searchQuery()}>
                <button
                  type="button"
                  class="wb-search-clear"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear"
                >
                  ×
                </button>
              </Show>
            </div>
            <div class="wb-filters">
              {filterItems().map((it) => (
                <button
                  type="button"
                  class="wb-pill"
                  classList={{ "is-active": typeFilter() === it.id }}
                  onClick={() => setTypeFilter(it.id)}
                >
                  <span>{it.label}</span>
                  <span class="wb-pill-count">{it.count}</span>
                </button>
              ))}
            </div>
          </div>
        </Show>

        <Show
          when={filteredRecents().length > 0 || !hasFiles()}
          fallback={
            <div class="wb-empty-filter">
              {t("wbNoMatchingFiles", "No recent files match the current search or filter.")}
            </div>
          }
        >
          <RecentList
            recents={filteredRecents()}
            heading={hasRecovers() ? t("listRecentFileTitle", "Recents") : undefined}
            onTogglePin={togglePin}
            onRemove={markFileRemoved}
            onClear={clearAll}
            onAddToChat={addToChat}
          />
        </Show>
      </section>
    </div>
  );
}
