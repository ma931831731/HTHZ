import React, { useState, useEffect, useRef } from 'react';
import { X, Inbox, Search, SlidersHorizontal, Maximize2, Minimize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertItem } from '../types';
import AlertCard from './AlertCard';
import FilterSheet from './FilterSheet';
import ResultBar from './ResultBar';
import { useSearchDimension, matchesSearch, searchPlaceholder } from '../utils/searchScope';
import SearchDimensionSelect from './SearchDimensionSelect';
import VirtualKeyboard from './VirtualKeyboard';
import { useEscapeClose, useDialogFocus } from '../utils/a11y';
import {
  FeedFilterState,
  defaultFeedFilters,
  filterCapabilitiesOf,
  matchesFeedFilters,
  countActiveFilters,
} from '../utils/advancedFilters';

export interface MetricDrillDownTarget {
  type:
    | '核心指标'
    | '情感倾向'
    | '舆情趋势'
    | '发布区域'
    | 'IP属地'
    | '舆情分类统计'
    | '涉事单位统计'
    | '涉事区域统计'
    | '倾向性分布'
    | '平台分类分布'
    | '平台来源分布';
  value: string;
  count: number | string;
  periodLabel?: string;
  sentimentFilter?: '全部' | '负面' | '中性' | '正面';
}

interface MetricDrillDownSheetProps {
  drillDown: MetricDrillDownTarget | null;
  onClose: () => void;
  alerts: AlertItem[];
  onOpenArticleDetail: (item: AlertItem) => void;
  playingId: string | null;
  onPlayAudio: (id: string, e: React.MouseEvent) => void;
  copiedId: string | null;
  onCopyText: (text: string, id: string, e: React.MouseEvent) => void;
  renderHighlightedTitle: (title: string, words: string[]) => React.ReactNode;
  isStoredInRepo?: (alertId: string) => boolean;
  onOpenRepoDrawer?: (item: AlertItem) => void;
  /** v3.31：是否显示下钻列表最下方的搜索框 + 筛选面板。
   *  实时监测方案的统计下钻=false（数据列表更纯粹）；每日汇总不传，默认 true 保留。 */
  showFilterBar?: boolean;
  /** v3.32：是否显示卡片右下角的仓库入库按钮（数据仓库 / 已入库）。默认 false。 */
  showRepoAction?: boolean;
}

const CATEGORIES = [
  '民生服务类',
  '生态环保类',
  '社会治安类',
  '文旅舆情类',
  '政务作风类',
  '市场监管类',
  '安全生产类',
  '乡村振兴类'
];

const UNITS = [
  '农业农村局',
  '文广旅游局',
  '应急管理局',
  '市场监管局',
  '市政住建局',
  '招商局'
];

const AREAS = ['临泽县', '甘州区', '民乐县', '山丹县', '高台县', '肃南县'];

export default function MetricDrillDownSheet({
  drillDown,
  onClose,
  alerts,
  onOpenArticleDetail,
  playingId,
  onPlayAudio,
  copiedId,
  onCopyText,
  renderHighlightedTitle,
  isStoredInRepo,
  onOpenRepoDrawer,
  showFilterBar = true,
  showRepoAction = false
}: MetricDrillDownSheetProps) {
  /** 无障碍：Esc 关闭 + 焦点管理（微信外接键盘 / PC 微信可用） */
  useEscapeClose(onClose, Boolean(drillDown));
  const dialogRef = useDialogFocus(Boolean(drillDown));
  // false = 80% height (default), true = 100% full screen
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [dragDeltaY, setDragDeltaY] = useState(0);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);

  // Search & Filter states (consistent with “查看全部数据”)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDimension] = useSearchDimension();
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  /** 下钻列表不是精准方案上下文：v3.19 起按精简条件（无智能分析 / 快捷开关等），
   *  与话题汇总「全部数据」保持一致；过滤规则仍与信息列表共用同一份实现 */
  const [feedFilters, setFeedFilters] = useState<FeedFilterState>(defaultFeedFilters);
  const drillFilterCaps = filterCapabilitiesOf(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sheetDragRef = useRef<{
    pointerDown: boolean;
    engaged: boolean;
    fromHeader: boolean;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    initialScrollTop: number;
  }>({
    pointerDown: false,
    engaged: false,
    fromHeader: false,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    initialScrollTop: 0
  });

  const isOpen = Boolean(drillDown);

  // Reset state when a new drill-down target opens
  useEffect(() => {
    if (drillDown) {
      setSheetExpanded(false);
      setDragDeltaY(0);
      setIsDraggingSheet(false);
      setSearchQuery('');
      setIsKeyboardOpen(false);
      setIsFilterSheetOpen(false);
      // 预选情感：下钻目标自带条件，或点击预警数据量 / 情感倾向 / 倾向性分布卡片
      const nextFilters = defaultFeedFilters();
      if (drillDown.sentimentFilter) {
        nextFilters.sentiment = [drillDown.sentimentFilter];
      } else if (drillDown.type === '核心指标' && (drillDown.value === '预警数据量' || drillDown.value === '负面声量')) {
        nextFilters.sentiment = ['负面'];
      } else if (
        (drillDown.type === '情感倾向' || drillDown.type === '倾向性分布') &&
        (drillDown.value === '负面' || drillDown.value === '中性' || drillDown.value === '正面')
      ) {
        nextFilters.sentiment = [drillDown.value];
      }
      setFeedFilters(nextFilters);

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [drillDown]);

  // Global pointer move / up listeners for 3-stage drag interaction:
  // (a) Drag up -> 100% full screen
  // (b) Drag down (when at 100%) -> restore to 80% height
  // (c) Continue dragging down (when at 80%) -> close directly
  useEffect(() => {
    if (!isOpen) return;

    const handleWindowPointerMove = (e: PointerEvent) => {
      const state = sheetDragRef.current;
      if (!state.pointerDown) return;

      const dy = e.clientY - state.startY;
      const now = performance.now();
      const dt = now - state.lastTime;
      if (dt > 0) {
        const instantVel = (e.clientY - state.lastY) / dt;
        state.velocityY = state.velocityY * 0.35 + instantVel * 0.65;
        state.lastY = e.clientY;
        state.lastTime = now;
      }

      if (!state.engaged) {
        if (Math.abs(dy) < 6) return;

        if (state.fromHeader) {
          state.engaged = true;
          setIsDraggingSheet(true);
        } else {
          const currentScrollTop = scrollContainerRef.current?.scrollTop ?? 0;
          // At 80%, dragging up expands to full screen before scrolling
          const canExpandFromBody = !sheetExpanded && dy < -8 && state.initialScrollTop <= 5;
          // At top of scroll list, dragging down shrinks (100% -> 80%) or closes (80% -> close)
          const canPullDownFromBody = dy > 8 && currentScrollTop <= 2 && state.initialScrollTop <= 2;

          if (canExpandFromBody || canPullDownFromBody) {
            state.engaged = true;
            setIsDraggingSheet(true);
          } else {
            state.pointerDown = false;
            return;
          }
        }
      }

      if (state.engaged) {
        setDragDeltaY(dy);
      }
    };

    const finishDrag = () => {
      const state = sheetDragRef.current;
      if (!state.pointerDown) return;
      const wasEngaged = state.engaged;
      const dy = state.lastY - state.startY;
      const vy = state.velocityY;

      state.pointerDown = false;
      state.engaged = false;
      setIsDraggingSheet(false);
      setDragDeltaY(0);

      if (!wasEngaged) return;

      // (a) 向上拖动：变为满屏展示 (100%)
      if (dy < -25 || vy < -0.3) {
        setSheetExpanded(true);
        return;
      }

      // (b) & (c) 向下拖动：
      if (dy > 25 || vy > 0.3) {
        if (sheetExpanded) {
          // (b) 当前在满屏状态，向下拖动：恢复到 80% 高度
          setSheetExpanded(false);
        } else {
          // (c) 当前在 80% 高度，继续向下拖动：直接关闭
          onClose();
        }
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [isOpen, sheetExpanded, onClose]);

  const handleSheetPointerDown = (e: React.PointerEvent, fromHeader: boolean) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea, [data-no-sheet-drag="true"]')) {
      return;
    }
    sheetDragRef.current = {
      pointerDown: true,
      engaged: false,
      fromHeader,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
      initialScrollTop: scrollContainerRef.current?.scrollTop ?? 0
    };
  };

  if (!drillDown) return null;

  // Filter alerts for the current drill-down target (matching “查看全部数据” search & filter logic)
  const filteredAlerts = alerts.filter((alert, idx) => {
    // 1. Dimension match for the drilled metric
    if (drillDown.type === '舆情分类统计') {
      if (CATEGORIES[idx % CATEGORIES.length] !== drillDown.value) return false;
    } else if (drillDown.type === '涉事单位统计') {
      if (UNITS[idx % UNITS.length] !== drillDown.value) return false;
    } else if (drillDown.type === '涉事区域统计') {
      if (AREAS[idx % AREAS.length] !== drillDown.value) return false;
    } else if (
      drillDown.type === '发布区域' ||
      drillDown.type === 'IP属地' ||
      drillDown.type === '舆情趋势' ||
      drillDown.type === '平台分类分布' ||
      drillDown.type === '平台来源分布'
    ) {
      const exactMatch =
        alert.source.includes(drillDown.value) ||
        drillDown.value.includes(alert.source) ||
        (alert.platformCategory && drillDown.value.includes(alert.platformCategory));
      if (!exactMatch) {
        const hash = drillDown.value.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
        if ((idx + hash) % 3 === 0) return false;
      }
    }

    // 2. 全量高级筛选：与信息列表共用同一份规则（顺带修掉旧版写死 2026-06 时间窗口）
    if (!matchesFeedFilters(alert, feedFilters, drillFilterCaps)) return false;

    // 8. 搜索：与信息列表共用「综合搜索 + 维度」同一条规则
    return matchesSearch(alert, searchQuery, searchDimension);
  });

  // 列表按数据层原有顺序（时间倒序）展示，v3.42 起不再提供排序切换
  const hasActiveFilter = countActiveFilters(feedFilters, drillFilterCaps) > 0;

  // Highlight both original highlighted words and current searchQuery
  const renderDrillDownHighlightedTitle = (title: string, words: string[]) => {
    const trimmed = searchQuery.trim();
    const combinedWords = trimmed ? Array.from(new Set([...(words || []), trimmed])) : words;
    return renderHighlightedTitle(title, combinedWords);
  };

  // Dynamic height calculation: 80% default, 100% expanded, plus live drag delta
  const baseHeightPercent = sheetExpanded ? 100 : 80;
  const sheetDynamicStyle: React.CSSProperties = isDraggingSheet
    ? {
        height: `clamp(25%, calc(${baseHeightPercent}% - ${dragDeltaY}px), 100%)`
      }
    : {
        height: `${baseHeightPercent}%`
      };

  return (
    <AnimatePresence>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="指标明细" className="absolute inset-0 bg-black/55 z-40 flex flex-col justify-end">
        {/* Top 20% backdrop click to close when at 80% height */}
        {!sheetExpanded && (
          <div
            className="absolute inset-x-0 top-0 bottom-[80%]"
            onClick={() => {
              setIsKeyboardOpen(false);
              onClose();
            }}
          />
        )}

        {/* Bottom Sheet Container */}
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 26, stiffness: 220 }}
          style={sheetDynamicStyle}
          className={`w-full bg-[#f7f1e3] flex flex-col overflow-hidden relative shadow-2xl ${
            sheetExpanded && dragDeltaY <= 0 ? 'rounded-t-none' : 'rounded-t-[24px]'
          } ${
            isDraggingSheet
              ? ''
              : 'transition-[height,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
        >
          {/* ================= DRAGGABLE HEADER AREA ================= */}
          <div
            onPointerDown={e => handleSheetPointerDown(e, true)}
            className="shrink-0 bg-white border-b border-neutral-100 flex flex-col cursor-grab active:cursor-grabbing touch-none select-none"
          >
            {/* Drag Handle Pill（手势靠把手条示意，不留文字提示） */}
            <div className="pt-2.5 pb-1 flex flex-col items-center justify-center">
              <div className="w-10 h-1.5 rounded-full bg-neutral-300" />
            </div>

            {/* Header Title & Actions */}
            <div className="px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-[15px] font-black text-neutral-900 truncate">
                  {drillDown.value}
                </h3>
                <span className="text-xs font-bold text-neutral-400 shrink-0">
                  ({typeof drillDown.count === 'number' ? drillDown.count.toLocaleString() : drillDown.count}条)
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSheetExpanded(prev => !prev)}
                  className="tap-44 w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 active:scale-95 transition-all cursor-pointer"
                  title={sheetExpanded ? '恢复 80% 高度' : '满屏展示'}
                >
                  {sheetExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsKeyboardOpen(false);
                    onClose();
                  }}
                  className="tap-44 w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 active:scale-95 transition-all cursor-pointer"
                  title="关闭"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* ================= SCROLLABLE DATA LIST BODY ================= */}
          <div
            ref={scrollContainerRef}
            onPointerDown={e => handleSheetPointerDown(e, false)}
            className={`flex-1 overflow-y-auto p-3.5 space-y-3 transition-all duration-300 ${
              !showFilterBar ? 'pb-3.5' : isKeyboardOpen ? 'pb-[345px]' : 'pb-24'
            }`}
          >
            <ResultBar total={filteredAlerts.length} />
            {filteredAlerts.length === 0 ? (
              <div className="py-12 flex flex-col items-center text-neutral-400">
                <Inbox className="w-12 h-12 stroke-[1.2] mb-2" />
                <p className="text-xs">暂无检索结果，请尝试其他筛选</p>
                {(searchQuery || hasActiveFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFeedFilters(defaultFeedFilters());
                    }}
                    className="mt-3 px-3.5 py-1.5 text-xs font-bold text-[#94600f] bg-[#fdf6e6] rounded-xl border border-[#f2d9a3] cursor-pointer"
                  >
                    重置搜索与筛选
                  </button>
                )}
              </div>
            ) : (
              filteredAlerts.map(item => (
                <AlertCard
                  key={item.id}
                  item={item}
                  onCardClick={() => onOpenArticleDetail(item)}
                  onPlay={onPlayAudio}
                  isPlaying={playingId === item.id}
                  onCopyText={onCopyText}
                  isCopied={copiedId === item.id}
                  renderHighlightedTitle={renderDrillDownHighlightedTitle}
                  hideReporter={true}
                  hideCopy={true}
                  isStoredInRepo={showRepoAction && isStoredInRepo ? isStoredInRepo(item.id) : false}
                  onOpenRepoDrawer={showRepoAction ? onOpenRepoDrawer : undefined}
                />
              ))
            )}
          </div>

          {/* ================= SEARCH BOX (BOTTOM FIXED OVERLAY, 同“查看全部数据”) =================
              v3.31：实时监测下钻隐藏整块搜索/筛选栏，每日汇总保留 */}
          {showFilterBar && (
          <div
            data-no-sheet-drag="true"
            className={`absolute left-0 right-0 w-full px-4 py-2.5 bg-gradient-to-t from-[#f7f1e3] via-[#f7f1e3]/95 to-transparent shrink-0 transition-all duration-300 ease-out ${
              isKeyboardOpen ? 'bottom-[274px] z-50' : 'bottom-0 z-30'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-white border border-neutral-200 shadow-md rounded-2xl flex items-center px-3.5 py-2.5 select-none focus-within:ring-2 focus-within:ring-[#b3771c]/20">
                <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                <SearchDimensionSelect onOpen={() => setIsKeyboardOpen(false)} />
                <span className="w-px h-3.5 bg-black/10 mx-1 shrink-0" />
                <input
                  type="text"
                  data-search-input
                  placeholder={searchPlaceholder(searchDimension)}
                  aria-label={searchPlaceholder(searchDimension)}
                  value={searchQuery}
                  onFocus={() => {
                    setIsKeyboardOpen(true);
                    if (!searchQuery) setSearchQuery('');
                  }}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="flex-1 ml-2 text-xs text-neutral-800 outline-none placeholder-neutral-400 placeholder:text-xs tracking-tight bg-transparent pr-2 font-medium"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="w-5 h-5 rounded-full bg-[#f7f1e3] flex items-center justify-center text-neutral-400 active:bg-neutral-200 mr-1 shrink-0 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
                {isKeyboardOpen && (
                  <button
                    type="button"
                    onClick={() => setIsKeyboardOpen(false)}
                    className="w-6 h-6 rounded-full bg-[#f7f1e3] hover:bg-neutral-200 text-neutral-400 hover:text-[#b3771c] flex items-center justify-center shrink-0 ml-1 transition-all cursor-pointer"
                    title="收起键盘"
                  >
                    <X className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsKeyboardOpen(false);
                  setIsFilterSheetOpen(true);
                }}
                className={`w-[45px] h-[45px] rounded-2xl border flex items-center justify-center transition-all shrink-0 active:scale-95 shadow-md cursor-pointer ${
                  hasActiveFilter
                    ? 'bg-[#fdf6e6] border-[#f2d9a3] text-[#94600f]'
                    : 'bg-white border-neutral-200 text-neutral-500 hover:text-[#b3771c]'
                }`}
                title="筛选条件"
              >
                <SlidersHorizontal className="w-4 h-4 stroke-[2.2]" />
              </button>
            </div>
          </div>
          )}

          {/* ================= VIRTUAL KEYBOARD GRAPHIC PANEL (同“查看全部数据”) ================= */}
          {showFilterBar && (
          <div data-no-sheet-drag="true">
            <VirtualKeyboard
              isOpen={isKeyboardOpen}
              onClose={() => setIsKeyboardOpen(false)}
              onKeyPress={char => {
                if (char === '空格') {
                  setSearchQuery(prev => prev + ' ');
                } else if (
                  char === '选拼音' ||
                  char === '123' ||
                  char === '#' ||
                  char === 'ABC' ||
                  char === 'DEF' ||
                  char === 'GHI' ||
                  char === 'JKL' ||
                  char === 'MNO' ||
                  char === 'PQRS' ||
                  char === 'TUV' ||
                  char === 'WXYZ' ||
                  char === '#@¥' ||
                  char === ',.?!' ||
                  char === '^^'
                ) {
                  setSearchQuery('俞孔坚教授');
                } else {
                  setSearchQuery(prev => prev + char);
                }
              }}
              onDelete={() => {
                setSearchQuery(prev => prev.slice(0, -1));
              }}
              onSend={() => {
                setIsKeyboardOpen(false);
              }}
              inputValue={searchQuery}
            />
          </div>
          )}
        </motion.div>

        {/* ================= ADVANCED FILTER BOTTOM SHEET (同“查看全部数据”) ================= */}
        {showFilterBar && (
        <AnimatePresence>
          {isFilterSheetOpen && (
            <FilterSheet
              isOpen={isFilterSheetOpen}
              onClose={() => setIsFilterSheetOpen(false)}
              filters={feedFilters}
              onApply={setFeedFilters}
            />
          )}
        </AnimatePresence>
        )}
      </div>
    </AnimatePresence>
  );
}
