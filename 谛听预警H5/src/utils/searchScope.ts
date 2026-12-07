import { useSyncExternalStore } from 'react';
import { AlertItem } from '../types';
import { postLocationOf } from './feed';

/* ────────────────────────────────────────────────────────────────────────────
 * 综合搜索维度（DESIGN §6.12.12 / §6.12.16）
 *
 * 与结果排序同理：维度不是筛选条件，不写进 FeedFilterState、不计入生效数，
 * 由模块级 store 提供给四处列表共用，切页签 / 返回 / 深链接都保持。
 *
 * v3.17：交互由 PC 原生 <select> 换成微信 H5 / WeUI Actionsheet 单选；
 *   词表新增「发文位置」，取值走 feed.ts::postLocationOf()，不另造字段。
 * v3.18：高级筛选不再设「发文位置」条件，地域检索只保留在综合搜索维度里；
 *   提示词表随之精简，综合提示明确点出「发文位置」。
 * ──────────────────────────────────────────────────────────────────────────── */

export const SEARCH_DIMENSIONS = [
  '综合', '标题', '摘要', '作者', '来源',
] as const;
export type SearchDimension = (typeof SEARCH_DIMENSIONS)[number];

/** 搜索框提示随维度联动 */
export const SEARCH_PLACEHOLDERS: Record<SearchDimension, string> = {
  综合: '搜索标题、摘要、作者、来源',
  标题: '搜索标题',
  摘要: '搜索摘要、标签',
  作者: '搜索作者',
  来源: '搜索来源',
};
export function searchPlaceholder(dim: SearchDimension): string {
  return SEARCH_PLACEHOLDERS[dim] ?? SEARCH_PLACEHOLDERS['综合'];
}

let current: SearchDimension = '综合';
const listeners = new Set<() => void>();

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function getSnapshot(): SearchDimension {
  return current;
}

export function setSearchDimension(next: SearchDimension): void {
  if (current === next || !SEARCH_DIMENSIONS.includes(next)) return;
  current = next;
  listeners.forEach((fn) => fn());
}
export function getSearchDimension(): SearchDimension {
  return current;
}
export function useSearchDimension(): readonly [SearchDimension, (next: SearchDimension) => void] {
  const dim = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return [dim, setSearchDimension] as const;
}

/** 按维度匹配搜索词：四处列表共用一条规则；「综合」恒等于所有单维度的并集 */
export function matchesSearch(item: AlertItem, query: string, dim: SearchDimension): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const has = (s?: string) => (s ?? '').toLowerCase().includes(q);
  const tags = item.tags ?? [];
  const body = [item.aiSummary, ...(item.matchText ?? [])].filter(Boolean).join(' ');
  switch (dim) {
    case '标题':
      return has(item.title);
    case '摘要':
      return has(item.aiSummary) || tags.some(has);
    case '作者':
      return has(item.author);
    case '来源':
      return has(item.source);
    default:
      return has(item.title) || has(item.author) || has(item.source) || tags.some(has)
        || has(body) || has(postLocationOf(item));
  }
}
