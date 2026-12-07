import { FeedFilterState, QuickFilterPreset } from './advancedFilters';

/* ────────────────────────────────────────────────────────────────────────────
 * PC「保存筛选」的移动端形态（DESIGN §6.12.12）
 *
 * 系统「快速搜索」与用户「保存筛选」本质是同一个东西：一组命名条件。
 * 因此不新建命名弹窗 / 管理页，直接把当前条件存成一枚 chip，插进快速搜索那一行。
 * 原型阶段本机持久化，接后端时只需替换下面三个函数。
 * ──────────────────────────────────────────────────────────────────────────── */

const STORAGE_KEY = 'dtyj.saved-filter-presets.v1';

export interface SavedFilterPreset {
  id: string;
  label: string;
  filters: FeedFilterState;
}

function read(): SavedFilterPreset[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(list: SavedFilterPreset[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* 隐私模式 / 配额不足时退化为仅本次会话有效，不阻断筛选 */
  }
}

export const loadSavedPresets = (): SavedFilterPreset[] => read();

export function addSavedPreset(filters: FeedFilterState): SavedFilterPreset[] {
  const list = read();
  const next: SavedFilterPreset[] = [
    ...list,
    {
      id: `saved-${Date.now()}`,
      label: `我的预设 ${list.length + 1}`,
      filters: JSON.parse(JSON.stringify(filters)) as FeedFilterState,
    },
  ];
  write(next);
  return next;
}

export function removeSavedPreset(id: string): SavedFilterPreset[] {
  const next = read().filter((p) => p.id !== id);
  write(next);
  return next;
}

/** 自定义预设转成与系统 preset 相同的结构，复用同一套 chip 渲染与高亮比较 */
export function savedPresetsAsQuick(list: SavedFilterPreset[]): QuickFilterPreset[] {
  return list.map((p) => ({
    id: p.id,
    label: p.label,
    hint: '我保存的筛选条件',
    custom: true,
    patch: p.filters as unknown as Partial<FeedFilterState>,
  }));
}
