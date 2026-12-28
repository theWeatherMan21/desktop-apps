import { createSignal, createMemo, For, Show, onMount, onCleanup } from "solid-js";
import styles from "./ShortcutsModal.module.css";

const [shortcutsOpen, setShortcutsOpen] = createSignal(false);

export function openShortcutsModal() {
  setShortcutsOpen(true);
}

export function closeShortcutsModal() {
  setShortcutsOpen(false);
}

export function toggleShortcutsModal() {
  setShortcutsOpen((v) => !v);
}

const GROUPS = [
  {
    title: "工作台与窗口导航",
    items: [
      ["搜索最近文件 / 目录", "⌘K"],
      ["打开本地文件", "⌘O"],
      ["偏好设置", "⌘,"],
      ["键盘快捷键速查", "⌘/"],
      ["切换上一 / 下一标签页", "⌘⇧[ / ⌘⇧]"],
      ["循环切换标签页", "⌃Tab / ⌃⇧Tab"],
      ["重新打开关闭的标签页", "⌘⇧T"],
      ["在访达中显示当前文件", "⌃⌘R"],
    ],
  },
  {
    title: "表格核心（MS Excel 对齐）",
    items: [
      ["编辑单元格 / 换行", "⌃U / ⌥↵"],
      ["向下填充 / 向右填充", "⌘D / ⌘R"],
      ["仅粘贴数值", "⌘⇧V"],
      ["设置单元格格式", "⌘1"],
      ["自动求和 / 切换 $ 引用", "⌥= / ⌘T"],
      ["开关自动筛选", "⌘⇧L"],
      ["插入当前日期 / 时间", "⌘; / ⌘⇧;"],
      ["选中整列 / 整行", "⌃Space / ⇧Space"],
    ],
  },
  {
    title: "文档与演示（Word / PPT 对齐）",
    items: [
      ["加粗 / 斜体 / 下划线", "⌘B / ⌘I / ⌘U"],
      ["左 / 居中 / 右 / 两端对齐", "⌘L / ⌘E / ⌘R / ⌘J"],
      ["复制 / 粘贴格式", "⌥⌘C / ⌥⌘V"],
      ["标题 1 / 2 / 3（Word）", "⌥⌘1 / 2 / 3"],
      ["新建幻灯片 / 放映（PPT）", "⌘⇧N / ⌘⇧↵"],
      ["撤销 / 重做", "⌘Z / ⌘⇧Z"],
    ],
  },
  {
    title: "通用文件、查找与批注",
    items: [
      ["保存 / 另存为", "⌘S / ⌘⇧S"],
      ["打印", "⌘P"],
      ["查找 / 查找和替换", "⌘F / ⌘⇧H"],
      ["新建批注 / 批注面板", "⌥⌘A / ⌃⌥H"],
      ["插入超链接", "⌘K"],
      ["缩放 100% / 放大 / 缩小", "⌘0 / ⌘+ / ⌘-"],
    ],
  },
];

export function ShortcutsModal() {
  const [query, setQuery] = createSignal("");
  let inputRef;

  const filteredGroups = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return GROUPS;
    return GROUPS.map((g) => ({
      title: g.title,
      items: g.items.filter(
        ([label, keys]) =>
          label.toLowerCase().includes(q) ||
          keys.toLowerCase().includes(q) ||
          g.title.toLowerCase().includes(q),
      ),
    })).filter((g) => g.items.length > 0);
  });

  onMount(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && shortcutsOpen()) {
        e.preventDefault();
        closeShortcutsModal();
        return;
      }
      if (e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && (e.key === "/" || e.code === "Slash")) {
        e.preventDefault();
        toggleShortcutsModal();
        if (shortcutsOpen()) {
          setTimeout(() => inputRef?.focus(), 20);
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    onCleanup(() => window.removeEventListener("keydown", onKey, true));
  });

  return (
    <Show when={shortcutsOpen()}>
      <div
        class={styles.backdrop}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeShortcutsModal();
        }}
      >
        <div class={styles.card} role="dialog" aria-modal="true" aria-label="键盘快捷键">
          <div class={styles.head}>
            <div>
              <div class={styles.titleRow}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10" />
                </svg>
                <h2 class={styles.title}>键盘快捷键</h2>
                <span class={styles.badge}>MS Office for Mac 对齐 · 零冲突</span>
              </div>
              <p class={styles.sub}>已全面对齐 MS Office for Mac 与 macOS 原生习惯，并移除全部键位冲突。</p>
            </div>
            <button type="button" class={styles.closeBtn} onClick={closeShortcutsModal} aria-label="关闭">
              ×
            </button>
          </div>
          <div class={styles.searchWrap}>
            <input
              ref={(el) => {
                inputRef = el;
                setTimeout(() => el?.focus(), 20);
              }}
              type="text"
              class={styles.searchInput}
              placeholder="搜索功能或快捷键（如 填充 / 筛选 / 替换 / ⌘1）..."
              value={query()}
              onInput={(e) => setQuery(e.currentTarget.value)}
            />
          </div>
          <div class={styles.body}>
            <Show
              when={filteredGroups().length > 0}
              fallback={<div class={styles.empty}>未找到匹配的快捷键</div>}
            >
              <div class={styles.grid}>
                <For each={filteredGroups()}>
                  {(group) => (
                    <section class={styles.group}>
                      <h3>{group.title}</h3>
                      <dl class={styles.list}>
                        <For each={group.items}>
                          {([label, keys]) => (
                            <div class={styles.row}>
                              <dt>{label}</dt>
                              <dd>
                                <kbd>{keys}</kbd>
                              </dd>
                            </div>
                          )}
                        </For>
                      </dl>
                    </section>
                  )}
                </For>
              </div>
            </Show>
          </div>
          <div class={styles.foot}>
            <span>按 Esc 或 ⌘/ 关闭 · 在编辑器内打开将按当前文档类型展示专属快捷键</span>
          </div>
        </div>
      </div>
    </Show>
  );
}
