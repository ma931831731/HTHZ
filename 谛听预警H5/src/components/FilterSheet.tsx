import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { RotateCcw, X, ChevronRight, ChevronLeft, Search, Check } from 'lucide-react';
import { useEscapeClose, useDialogFocus } from '../utils/a11y';
import { SchemeKind } from '../types';
import {
  FeedFilterState,
  FilterCapabilities,
  CustomTimeRange,
  defaultFeedFilters,
  filterCapabilitiesOf,
  cloneFeedFilters,
  QUICK_FILTER_PRESETS,
  QuickFilterPreset,
  MULTI_FILTER_META,
  MultiFilterKey,
  multiRowVisible,
  smartAnalysisVisible,
  multiSummary,
  timeRangeSummary,
  singleOf,
  INFO_TYPE_OPTIONS,
  SENTIMENT_OPTIONS,
  SUSPECTED_AI_OPTIONS,
  DUPLICATE_OPTIONS,
  HISTORY_OPTIONS,
  IP_LOCATION_OPTIONS,
  READ_STATUS_OPTIONS,
  WARNING_STATUS_OPTIONS,
} from '../utils/advancedFilters';
import {
  SavedFilterPreset,
  loadSavedPresets,
  addSavedPreset,
  removeSavedPreset,
  savedPresetsAsQuick,
} from '../utils/savedFilters';
import DatePickerHalfSheet from './DatePickerHalfSheet';
import PresetHalfSheet from './PresetHalfSheet';
import TimeQuickSheet from './TimeQuickSheet';

/* ────────────────────────────────────────────────────────────────────────────
 * 筛选抽屉（DESIGN §6.12.11 ～ §6.12.15）
 *
 * v3.14 几何修复（保留）：进场纯淡入、面板不超容器、下滑关闭不位移面板。
 * v3.15：删快捷条件与 monitorScope；仅预警 / 去重并入「信息状态」；
 *   WeUI 半屏日期 Picker；44px 热区、字号阶梯、1px 边框、安全区。
 *
 * v3.16 第 1 批（DESIGN §6.12.15）：预设语义与结构整改——
 *   · 删底部 91px「常用方案」固定条，收进标题栏「方案 ▾」入口 + 半屏选择层；
 *   · 预设点击只 setDraft 回填草稿，**不 onApply、不关闭主抽屉**，
 *     唯一应用出口是「完成」；
 *   · 选中态改用草稿全量比较：回填即高亮，手改任一条件后自动消失；
 *   · 删「一点即生效」「已生效 N 项」及 countActiveFilters(filters) 依赖；
 *   · 再点已选中预设不清空，清空统一交给「重置」；反馈零文字。
 * v3.16 第 2 批：时间范围从 87px sticky 固定头降为条件列表首行 44px 摘要，
 *   点开 TimeQuickSheet 选 6 个快捷段，「自定义」切到 DatePickerHalfSheet
 *   滚轮；两层都是覆盖层视图切换，不进 pages 栈。面板 82% → 86%，
 *   标题栏 83 → 约 57px，条件列表可视 238px → 约 470px。
 *   几何修复的根因处理（纯淡入、motion.div 直挂 dialog、面板不超容器）保留；
 *   sticky 只是给固定头用的，固定头取消后随之移除，不是回退。
 * 体验不回退：五组手风琴、10 项多选二级页、草稿确认、四通道关闭、
 * 保存 / 删除预设、起止反向交换、结果条、吸顶、hash 路由全部保留。
 *
 * v3.18（DESIGN §6.12.17）：发文位置从筛选条件下线（地域检索统一交给
 *   综合搜索维度）；「聚合与标签组」改「数仓与标签组」并接纳「数据仓库」；
 *   标题栏预设入口文案「方案」改「常用检索」；预设回填按状态键白名单过滤，
 *   兼容下线前保存在本机的旧预设。
 *
 * v3.19（DESIGN §6.12.18）：能力矩阵全量只属于精准方案。精简上下文里
 *   「快捷开关」整行与「智能分析」整组一起隐藏（不是留空组壳），
 *   连同 6 个精准专属条件共 7 项；隐藏项不显示、不计数、不过滤。
 *
 * v3.20（DESIGN §6.12.19）：自定义时间由日期升级为「日期 + 时间」，
 *   TimeSnapshot 与 DatePicker 回传都带 startTime / endTime；信息状态组
 *   新增「预警状态」三态（全部 / 已预警 / 未预警），对所有上下文可用。
 *
 * v3.24：预警状态改由 capabilities.warningStatus 控制，话题汇总「全部数据」
 *   不具备该条件，整行隐藏且不计入信息状态组的生效数。
 * ──────────────────────────────────────────────────────────────────────────── */

interface FilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FeedFilterState;
  onApply: (filters: FeedFilterState) => void;
  schemeType?: SchemeKind | null;
  capabilities?: FilterCapabilities;
  scopeLabel?: string;
  /** 可选时间词表（v3.27）：数仓归档库传 REPO_TIME_RANGE_OPTIONS，与外露 chips 逐字同源 */
  timeOptions?: readonly string[];
  /** 话题汇总「全部信息」精简模式：去疑似AI/IP属地/阅读状态/数仓标签组，媒体属性/级别/微博发文直接展示，关闭不提示放弃且不保存预设 */
  topicAllInfoMode?: boolean;
}

type Page =
  | { kind: 'main' }
  | { kind: 'detail'; view: 'options'; key: MultiFilterKey };

/** 进入时间半屏前的完整快照：快捷段 + 自定义日期 + 时刻（v3.20） */
type TimeSnapshot = CustomTimeRange & { timeRange: string };

/** 取消半屏 Picker 时完整还原进入前的时间状态（避免留下「自定义 · 未选日期」） */
function restoreTime(d: FeedFilterState, snap: TimeSnapshot | null): FeedFilterState {
  return snap ? { ...d, ...snap } : d;
}

/** 预设 = 一组完整条件：默认值 + patch。回填就是把这份状态写进草稿。
 *  按当前状态键白名单过滤 patch：v3.18 下线「发文位置」前保存的本机预设
 *  仍带旧字段，直接 spread 会让草稿多出一个键，导致 stable() 高亮永不匹配。 */
const presetState = (p: QuickFilterPreset): FeedFilterState => {
  const base = defaultFeedFilters();
  const patch = p.patch as Record<string, unknown>;
  const next = { ...base } as Record<string, unknown>;
  Object.keys(base).forEach((k) => {
    if (k in patch) next[k] = patch[k];
  });
  return cloneFeedFilters(next as unknown as FeedFilterState);
};

/** 键序无关的全量比较：手改任一条件（含时间范围）都会让预设高亮消失 */
const stable = (f: FeedFilterState) =>
  JSON.stringify(
    Object.keys(f).sort().map((k) => [k, (f as unknown as Record<string, unknown>)[k]]),
  );

/* ── 通用行控件 ───────────────────────────────────────────────────────── */

function Section({
  title, open, onToggle, activeCount, children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  activeCount: number;
  children: React.ReactNode;
}) {
  return (
    <section data-section={title} className="space-y-2">
      <button
        type="button"
        data-section-toggle={title}
        aria-expanded={open}
        onClick={onToggle}
        className="w-full min-h-[44px] flex items-center justify-between px-0.5 active:opacity-70"
      >
        <span className="text-[12px] font-bold text-[#8c6a2f] tracking-wider flex items-center gap-1.5">
          <span className="w-1 h-3 bg-[#b3771c] rounded-full" />
          {title}
        </span>
        <span className="flex items-center gap-1.5 text-[12px] font-bold text-neutral-400">
          {activeCount > 0 && (
            <span className="text-[#94600f] bg-[#fdf6e6] border border-[#f2d9a3] rounded-full px-1.5 py-0.5">
              已选 {activeCount} 项
            </span>
          )}
          <span>{open ? '收起' : '展开'}</span>
          <ChevronRight className={`w-3 h-3 transition-transform ${open ? 'rotate-90' : ''}`} />
        </span>
      </button>
      {/* 折叠时用 hidden 而非条件渲染：保留 [data-filter-key] 供验收脚本读取 */}
      <div className={open ? 'space-y-2' : 'hidden'}>{children}</div>
    </section>
  );
}

function Row({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5" id={id} data-filter-key={id.replace('filter-row-', '')}>
      <span className="text-[12px] font-bold text-neutral-500">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

const PILL_BASE =
  'h-11 px-2.5 text-center text-[13px] font-bold rounded-lg border transition-colors active:bg-[#faf6ec]';
const PILL_ON = 'bg-[#fdf6e6] border-[#e2c483] text-[#94600f]';
const PILL_OFF = 'bg-white border-[#e8e0cc] text-neutral-600 hover:bg-[#faf6ec]';

/** 单选条件的 UI 与 v3.11 完全一致，只是状态统一成 string[]（「全部」= 清空） */
function PillRow({
  id, label, options, value, onChange,
}: {
  id: string;
  label: string;
  options: readonly string[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const current = singleOf(value);
  return (
    <Row id={id} label={label}>
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          data-option={opt}
          onClick={() => onChange(opt === '全部' ? [] : [opt])}
          aria-pressed={current === opt}
          className={`${PILL_BASE} ${current === opt ? PILL_ON : PILL_OFF}`}
        >
          {opt}
        </button>
      ))}
    </Row>
  );
}

/** 10 项多选条件的统一摘要行：不论选项数多少，一律点进二级页 */
function MultiRow({
  id, label, values, total, visible, onClick,
}: {
  id: string;
  label: string;
  values: string[];
  total: number;
  visible: boolean;
  onClick: () => void;
}) {
  if (!visible) return null;
  return (
    <button
      type="button"
      id={id}
      data-filter-key={id.replace('filter-row-', '')}
      data-multi-row={id.replace('filter-row-', '')}
      onClick={onClick}
      className="w-full min-h-[44px] flex items-center justify-between px-3 bg-white border border-[#eae2cd] rounded-lg active:bg-[#faf6ec] transition-colors"
    >
      <span className="text-[13px] font-bold text-neutral-600">{label}</span>
      <span className="flex items-center gap-1 text-[12px] font-bold">
        <span className={values.length ? 'text-[#94600f]' : 'text-neutral-400'}>{multiSummary(values, total)}</span>
        <ChevronRight className="w-3 h-3 text-neutral-400" />
      </span>
    </button>
  );
}

/** 快捷开关：与胶囊同一套视觉，44px 触摸区 */
function Toggle({
  label, on, onClick, dataKey,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
  dataKey: string;
}) {
  return (
    <button
      type="button"
      data-quick-flag={dataKey}
      aria-pressed={on}
      onClick={onClick}
      className={`h-11 inline-flex items-center gap-1.5 px-3 rounded-lg border text-[13px] font-bold transition-colors active:bg-[#faf6ec] ${on ? 'bg-[#fdf6e6] border-[#e2c483] text-[#94600f]' : 'bg-white border-[#e8e0cc] text-neutral-600'}`}
    >
      <span className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${on ? 'bg-[#b3771c] border-[#b3771c] text-white' : 'bg-white border-neutral-300'}`}>
        {on && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}

/* ── 抽屉 ─────────────────────────────────────────────────────────────── */

export default function FilterSheet({
  isOpen, onClose, filters, onApply, schemeType, capabilities, scopeLabel, timeOptions, topicAllInfoMode = false,
}: FilterSheetProps) {
  const dialogRef = useDialogFocus(isOpen);
  const [draft, setDraft] = useState<FeedFilterState>(() => cloneFeedFilters(filters));
  const [pages, setPages] = useState<Page[]>([{ kind: 'main' }]);
  const [openSections, setOpenSections] = useState<string[]>(['信息属性', '媒体与信源', '信息状态']);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [optionSearch, setOptionSearch] = useState('');
  const [saved, setSaved] = useState<SavedFilterPreset[]>(() => loadSavedPresets());
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [presetSheetOpen, setPresetSheetOpen] = useState(false);
  const [timeQuickOpen, setTimeQuickOpen] = useState(false);
  const timeSnapshot = useRef<TimeSnapshot | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchDelta = useRef(0);

  useEffect(() => {
    if (isOpen) {
      setDraft(cloneFeedFilters(filters));
      setPages([{ kind: 'main' }]);
      setDiscardOpen(false);
      setOptionSearch('');
      touchDelta.current = 0;
      setDatePickerOpen(false);
      setPresetSheetOpen(false);
      setTimeQuickOpen(false);
      timeSnapshot.current = null;
      setSaved(loadSavedPresets());
    }
  }, [isOpen, filters]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(filters);

  const forceClose = () => {
    setDiscardOpen(false);
    onClose();
  };
  /** 四通道 + ESC 的唯一出口：草稿保护只在这一处判断 */
  const requestClose = () => {
    if (presetSheetOpen) {
      setPresetSheetOpen(false);
      return;
    }
    if (timeQuickOpen) {
      const snap = timeSnapshot.current;
      setDraft((d) => restoreTime(d, snap));
      setTimeQuickOpen(false);
      timeSnapshot.current = null;
      return;
    }
    if (datePickerOpen) {
      // 先取值再清空：setDraft 的 updater 在 render 阶段才执行，晚于同步置 null
      const snap = timeSnapshot.current;
      setDraft((d) => restoreTime(d, snap));
      setDatePickerOpen(false);
      timeSnapshot.current = null;
      return;
    }
    if (discardOpen) {
      setDiscardOpen(false);
      return;
    }
    if (dirty && !topicAllInfoMode) {
      setDiscardOpen(true);
      return;
    }
    forceClose();
  };
  useEscapeClose(() => requestClose(), isOpen);

  if (!isOpen) return null;

  const caps = capabilities ?? filterCapabilitiesOf(schemeType);
  const set = <K extends keyof FeedFilterState>(key: K, value: FeedFilterState[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const page = pages[pages.length - 1];
  const push = (p: Page) => {
    setOptionSearch('');
    setPages((s) => [...s, p]);
  };
  const pop = () => setPages((s) => (s.length > 1 ? s.slice(0, -1) : s));

  const handleConfirm = () => {
    onApply(draft);
    forceClose();
  };

  /* 时间范围：一层半屏内切换「快捷段 / 自定义滚轮」，共用一份进入前快照 */
  const openTimeQuick = () => {
    timeSnapshot.current = {
      timeRange: draft.timeRange,
      startDate: draft.startDate, endDate: draft.endDate,
      startTime: draft.startTime, endTime: draft.endTime,
    };
    setTimeQuickOpen(true);
  };
  const cancelTimeQuick = () => {
    const snap = timeSnapshot.current;
    setDraft((d) => restoreTime(d, snap));
    setTimeQuickOpen(false);
    timeSnapshot.current = null;
  };
  const pickTimeQuick = (opt: string) => {
    // 切回快捷段时清掉自定义区间，时刻回到整日默认，避免残留影响下次进入 Picker
    setDraft((d) => ({
      ...d, timeRange: opt, startDate: '', endDate: '', startTime: '00:00', endTime: '23:59',
    }));
    setTimeQuickOpen(false);
    timeSnapshot.current = null;
  };
  const openCustomTime = () => {
    // 保留快照：日期半屏的「取消 / X」会还原到打开时间选择之前
    setTimeQuickOpen(false);
    setDatePickerOpen(true);
  };

  /** 范围标签由实际 caps 判定：capabilities prop 覆盖 schemeType 时也不会说反话 */
  const scopeText = scopeLabel ?? (caps.infoType
    ? `${schemeType ?? '精准方案'} · 全量条件`
    : schemeType ? `${schemeType} · 精简条件` : '精简条件');

  const allPresets: QuickFilterPreset[] = [
    ...QUICK_FILTER_PRESETS,
    ...savedPresetsAsQuick(saved),
  ];
  /** 高亮只看草稿：回填即亮、手改即灭；不读「已应用」状态、不加任何角标 */
  const activePreset = allPresets.find(
    (p) => stable(presetState(p)) === stable(draft),
  )?.id ?? null;

  const singleActive = (v: string[]) => (v.length ? 1 : 0);
  const multiActive = (key: MultiFilterKey) =>
    multiRowVisible(key, caps) && draft[key].length ? 1 : 0;
  /** IP 属地省份是「有 IP 属地」下的子条件，父项未选中时整行隐藏且不计入生效数 */
  const hasIpLocation = singleOf(draft.ipLocation) === '有 IP 属地';
  const toggleSection = (title: string) =>
    setOpenSections((s) => (s.includes(title) ? s.filter((x) => x !== title) : [...s, title]));
  const isOpenSection = (title: string) => openSections.includes(title);

  const pageTitle = page.kind === 'main'
    ? '筛选条件'
    : MULTI_FILTER_META[page.key].label;

  /* 下滑关闭：保留手势通道，但不再 translateY 推走整块面板（v3.14 布局修复）。
   * 只在主抽屉的把手 / 标题区生效，不与内部滚动抢手势。 */
  const onTouchStart = (e: React.TouchEvent) => {
    if (page.kind !== 'main' || discardOpen) return;
    touchStartY.current = e.touches[0].clientY;
    touchDelta.current = 0;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const delta = e.touches[0].clientY - touchStartY.current;
    touchDelta.current = delta > 0 ? Math.min(delta, 240) : 0;
  };
  const onTouchEnd = () => {
    if (touchDelta.current > 80) requestClose();
    touchDelta.current = 0;
    touchStartY.current = null;
  };

  /* ── 主抽屉内容（只含摘要行，五组命名与 PC 逐字对齐） ───────────────── */
  const mainContent = (
    <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-4 pb-4">
      <div className="pt-3.5 space-y-3.5">
      {/* 时间范围降为普通条件行：随列表滚动，不再 sticky 常驻占 87px */}
      <button
        type="button"
        id="filter-row-timeRange"
        data-time-row
        data-open-time
        data-filter-key="timeRange"
        onClick={openTimeQuick}
        className="w-full min-h-[44px] flex items-center justify-between px-3 bg-white border border-[#eae2cd] rounded-lg active:bg-[#faf6ec] transition-colors"
      >
        <span className="shrink-0 text-[13px] font-bold text-neutral-600">时间范围</span>
        {/* 自定义摘要含起止时刻，窄屏用 truncate 兜底，不撑破 44px 条件行 */}
        <span className="flex-1 min-w-0 flex items-center justify-end gap-1 text-[12px] font-bold">
          <span data-time-summary className="min-w-0 truncate text-[#94600f]">{timeRangeSummary(draft)}</span>
          <ChevronRight className="w-3 h-3 shrink-0 text-neutral-400" />
        </span>
      </button>

      <Section
        title="信息属性"
        open={isOpenSection('信息属性')}
        onToggle={() => toggleSection('信息属性')}
        activeCount={(caps.infoType ? singleActive(draft.infoType) : 0) +
          singleActive(draft.sentiment) + singleActive(draft.suspectedAi) +
          (caps.duplicate ? singleActive(draft.duplicate) : 0) +
          (caps.history ? singleActive(draft.history) : 0)}
      >
        {caps.infoType && (
          <PillRow id="filter-row-infoType" label="信息类型" options={INFO_TYPE_OPTIONS} value={draft.infoType} onChange={(v) => set('infoType', v)} />
        )}
        <PillRow id="filter-row-sentiment" label={topicAllInfoMode ? '情感属性' : '情感偏向'} options={SENTIMENT_OPTIONS} value={draft.sentiment} onChange={(v) => set('sentiment', v)} />
        {topicAllInfoMode && (
          <PillRow
            id="filter-row-postType-pill"
            label="微博发文"
            options={['全部', '原创', '转发']}
            value={draft.postType.length === 1 ? [draft.postType[0]] : ['全部']}
            onChange={(v) => {
              const picked = v[0];
              set('postType', !picked || picked === '全部' ? [] : [picked]);
            }}
          />
        )}
        {!topicAllInfoMode && (
          <PillRow id="filter-row-suspectedAi" label="疑似 AI" options={SUSPECTED_AI_OPTIONS} value={draft.suspectedAi} onChange={(v) => set('suspectedAi', v)} />
        )}
        {caps.duplicate && (
          <PillRow id="filter-row-duplicate" label="重复数据" options={DUPLICATE_OPTIONS} value={draft.duplicate} onChange={(v) => set('duplicate', v)} />
        )}
        {caps.history && (
          <PillRow id="filter-row-history" label="历史数据" options={HISTORY_OPTIONS} value={draft.history} onChange={(v) => set('history', v)} />
        )}
      </Section>

      <Section
        title="媒体与信源"
        open={isOpenSection('媒体与信源')}
        onToggle={() => toggleSection('媒体与信源')}
        activeCount={multiActive('platform') + multiActive('sources') + multiActive('mediaAttribute') +
          multiActive('mediaLevel') + (topicAllInfoMode ? 0 : multiActive('postType') + singleActive(draft.ipLocation) +
          (hasIpLocation && multiActive('ipProvinces')))}
      >
        <MultiRow id="filter-row-platform" label="平台分类" values={draft.platform} total={MULTI_FILTER_META.platform.options.length} visible={multiRowVisible('platform', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'platform' })} />
        <MultiRow id="filter-row-sources" label="常见来源" values={draft.sources} total={MULTI_FILTER_META.sources.options.length} visible={multiRowVisible('sources', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'sources' })} />
        <MultiRow id="filter-row-mediaAttribute" label="媒体属性" values={draft.mediaAttribute} total={MULTI_FILTER_META.mediaAttribute.options.length} visible={multiRowVisible('mediaAttribute', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'mediaAttribute' })} />
        <MultiRow id="filter-row-mediaLevel" label="媒体级别" values={draft.mediaLevel} total={MULTI_FILTER_META.mediaLevel.options.length} visible={multiRowVisible('mediaLevel', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'mediaLevel' })} />
        {!topicAllInfoMode && (
          <>
            <MultiRow id="filter-row-postType" label="发文类型" values={draft.postType} total={MULTI_FILTER_META.postType.options.length} visible={multiRowVisible('postType', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'postType' })} />
            <PillRow id="filter-row-ipLocation" label="IP 属地" options={IP_LOCATION_OPTIONS} value={draft.ipLocation} onChange={(v) => {
              // 切离「有 IP 属地」时清掉省份子条件，避免隐藏项继续过滤
              setDraft((d) => ({ ...d, ipLocation: v, ipProvinces: singleOf(v) === '有 IP 属地' ? d.ipProvinces : [] }));
            }} />
            <MultiRow id="filter-row-ipProvinces" label="IP 属地省份" values={draft.ipProvinces} total={MULTI_FILTER_META.ipProvinces.options.length} visible={hasIpLocation && multiRowVisible('ipProvinces', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'ipProvinces' })} />
          </>
        )}
      </Section>

      {!topicAllInfoMode && (
        <Section
          title="信息状态"
          open={isOpenSection('信息状态')}
          onToggle={() => toggleSection('信息状态')}
          activeCount={singleActive(draft.readStatus) +
            (caps.warningStatus ? singleActive(draft.warningStatus) : 0) +
            (caps.quickFlags ? (draft.onlyWarning ? 1 : 0) + (draft.dedup ? 1 : 0) : 0)}
        >
          <PillRow id="filter-row-readStatus" label="阅读状态" options={READ_STATUS_OPTIONS} value={draft.readStatus} onChange={(v) => set('readStatus', v)} />
          {caps.warningStatus && (
            <PillRow id="filter-row-warningStatus" label="预警状态" options={WARNING_STATUS_OPTIONS} value={draft.warningStatus} onChange={(v) => set('warningStatus', v)} />
          )}
          {caps.quickFlags && (
            <Row id="filter-row-quickFlags" label="快捷开关">
              <Toggle label="仅预警" dataKey="onlyWarning" on={draft.onlyWarning} onClick={() => setDraft((d) => ({ ...d, onlyWarning: !d.onlyWarning }))} />
              <Toggle label="去重" dataKey="dedup" on={draft.dedup} onClick={() => setDraft((d) => ({ ...d, dedup: !d.dedup }))} />
            </Row>
          )}
        </Section>
      )}

      {/* 三项全隐藏时整组不渲染：精简上下文不该留一个点开空空的「智能分析」 */}
      {!topicAllInfoMode && smartAnalysisVisible(caps) && (
        <Section
          title="智能分析"
          open={isOpenSection('智能分析')}
          onToggle={() => toggleSection('智能分析')}
          activeCount={multiActive('smartUnit') + multiActive('smartRegion') + multiActive('smartCategory')}
        >
          <MultiRow id="filter-row-smartUnit" label="涉事单位" values={draft.smartUnit} total={MULTI_FILTER_META.smartUnit.options.length} visible={multiRowVisible('smartUnit', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'smartUnit' })} />
          <MultiRow id="filter-row-smartRegion" label="涉事区域" values={draft.smartRegion} total={MULTI_FILTER_META.smartRegion.options.length} visible={multiRowVisible('smartRegion', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'smartRegion' })} />
          <MultiRow id="filter-row-smartCategory" label="涉事分类" values={draft.smartCategory} total={MULTI_FILTER_META.smartCategory.options.length} visible={multiRowVisible('smartCategory', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'smartCategory' })} />
        </Section>
      )}

      {!topicAllInfoMode && (
        <Section
          title="数仓与标签组"
          open={isOpenSection('数仓与标签组')}
          onToggle={() => toggleSection('数仓与标签组')}
          activeCount={multiActive('databases') + multiActive('dataTags')}
        >
          <MultiRow id="filter-row-databases" label="数据仓库" values={draft.databases} total={MULTI_FILTER_META.databases.options.length} visible={multiRowVisible('databases', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'databases' })} />
          <MultiRow id="filter-row-dataTags" label="数据标签" values={draft.dataTags} total={MULTI_FILTER_META.dataTags.options.length} visible={multiRowVisible('dataTags', caps)} onClick={() => push({ kind: 'detail', view: 'options', key: 'dataTags' })} />
        </Section>
      )}

      </div>
    </div>
  );

  /* ── 通用二级壳之一：多选选项（全部 10 项共用这一套交互） ───────────── */
  const optionsContent = page.kind === 'detail' && page.view === 'options' ? (() => {
    const key = page.key as MultiFilterKey;
    const meta = MULTI_FILTER_META[key];
    const values = draft[key] as string[];
    const query = optionSearch.trim();
    const list = meta.options.filter((o) => !query || o.includes(query));
    const toggle = (opt: string) =>
      setDraft((d) => {
        const cur = d[key] as string[];
        return { ...d, [key]: cur.includes(opt) ? cur.filter((v) => v !== opt) : [...cur, opt] };
      });
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {meta.options.length > 8 && (
          <div className="px-4 pt-3">
            <div className="flex items-center gap-2 bg-white border border-[#eae2cd] rounded-lg px-3 py-2">
              <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <input
                type="text"
                data-multi-search
                value={optionSearch}
                onChange={(e) => setOptionSearch(e.target.value)}
                placeholder={`搜索${meta.label}`}
                className="flex-1 min-w-0 text-[12px] outline-none bg-transparent"
              />
            </div>
          </div>
        )}
        <div className="px-4 py-2.5 flex items-center justify-between text-[12px] font-bold">
          <button type="button" data-multi-all onClick={() => set(key, [...meta.options])} className="h-11 px-2 text-[#94600f] rounded-lg active:bg-[#faf6ec]">全选</button>
          <span className="text-neutral-400">已选 {values.length} / {meta.options.length}</span>
          <button type="button" data-multi-clear onClick={() => set(key, [])} className="h-11 px-2 text-[#94600f] rounded-lg active:bg-[#faf6ec]">清空</button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-4">
          <div className="bg-white border border-[#eae2cd] rounded-lg overflow-hidden">
            {list.map((opt) => {
              const on = values.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  data-multi-option={opt}
                  aria-pressed={on}
                  onClick={() => toggle(opt)}
                  className="w-full flex items-center gap-3 px-3 py-3 border-b border-[#f1efe8] last:border-b-0 active:bg-[#faf6ec]"
                >
                  <span className={`w-[18px] h-[18px] shrink-0 rounded-[5px] border flex items-center justify-center ${on ? 'bg-[#b3771c] border-[#b3771c] text-white' : 'bg-white border-neutral-300'}`}>
                    {on && <Check className="w-3 h-3" strokeWidth={3} />}
                  </span>
                  <span className={`text-[12px] ${on ? 'font-bold text-neutral-800' : 'text-neutral-600'}`}>{opt}</span>
                </button>
              );
            })}
            {!list.length && (
              <div className="py-10 text-center text-[12px] text-neutral-400">无匹配选项</div>
            )}
          </div>
        </div>
        <div className="px-4 py-3 border-t border-[#eae2cd] bg-white">
          <button
            type="button"
            data-multi-confirm
            onClick={pop}
            className="w-full h-11 bg-[#b3771c] text-white text-[14px] font-bold rounded-lg active:bg-[#8f5d12]"
          >
            确定（已选 {values.length} 项）
          </button>
        </div>
      </div>
    );
  })() : null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="筛选条件"
      className="absolute inset-0 bg-black/60 z-50 flex flex-col justify-end"
    >
      <div className="absolute inset-0" data-filter-backdrop onClick={requestClose} />

      {/* 位置从首帧固定：淡入替代 y 位移，避免滑入中间态把内容推出屏幕。
       * motion.div 必须直接挂在 dialog 下，86% 才有明确 containing block。 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="w-full z-50 h-[86%] max-h-[86%] bg-[#faf6ec] rounded-t-xl overflow-hidden flex flex-col select-none border-t border-neutral-200/80"
        >
          <div className="shrink-0" data-sheet-header onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
            <div className="w-12 h-1 bg-neutral-300 rounded-full mx-auto mt-2" />
            <div className="flex items-center gap-2 px-3 h-11 border-b border-[#eae2cd] bg-white">
              {page.kind === 'main' ? (
                <button
                  type="button"
                  data-filter-close
                  aria-label="关闭筛选"
                  onClick={requestClose}
                  className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-neutral-500 active:bg-neutral-100"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  data-filter-back
                  onClick={pop}
                  className="h-11 px-2 shrink-0 flex items-center gap-0.5 text-[13px] font-bold text-neutral-500 active:opacity-70"
                >
                  <ChevronLeft className="w-4 h-4" />
                  返回
                </button>
              )}
              <span className="flex-1 text-center text-[14px] font-bold text-neutral-800 tracking-tight truncate">
                {pageTitle}
              </span>
              {page.kind === 'main' ? (
                topicAllInfoMode ? (
                  <span className="w-11 shrink-0" />
                ) : (
                  <button
                    type="button"
                    data-open-presets
                    title={scopeText}
                    data-scope={scopeText}
                    onClick={() => setPresetSheetOpen(true)}
                    className="h-11 px-2.5 shrink-0 inline-flex items-center gap-0.5 rounded-lg border border-[#e8e0cc] bg-white text-[13px] font-bold text-[#94600f] active:bg-[#faf6ec]"
                  >
                    常用检索 <ChevronRight className="w-3 h-3 rotate-90" />
                  </button>
                )
              ) : (
                <button
                  type="button"
                  data-filter-close
                  aria-label="关闭筛选"
                  onClick={requestClose}
                  className="w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-neutral-500 active:bg-neutral-100"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            {page.kind === 'main' && mainContent}
            {page.kind === 'detail' && optionsContent}
          </div>

          {page.kind === 'main' && (
              <div
                className="shrink-0 px-4 pt-2.5 flex gap-2.5 bg-white border-t border-[#eae2cd]"
                style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
              >
                <button
                  id="filter-reset-btn"
                  type="button"
                  onClick={() => {
                    setDraft(defaultFeedFilters());
                    setPages([{ kind: 'main' }]);
                  }}
                  className="flex-1 h-11 bg-neutral-100 text-neutral-600 text-[14px] font-bold rounded-lg active:bg-neutral-200 flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                  重置
                </button>
                <button
                  id="filter-confirm-submit-btn"
                  type="button"
                  onClick={handleConfirm}
                  className="flex-[2] h-11 bg-[#b3771c] text-white text-[14px] font-bold rounded-lg active:bg-[#8f5d12]"
                >
                  完成
                </button>
              </div>
          )}
        </motion.div>

      {presetSheetOpen && (
        <PresetHalfSheet
          presets={allPresets}
          activeId={activePreset}
          onPick={(preset) => {
            // 只回填草稿：不 onApply、不 forceClose，主抽屉保持打开
            setDraft(presetState(preset));
            setPresetSheetOpen(false);
          }}
          onSave={() => setSaved(addSavedPreset(draft))}
          onRemove={(id) => setSaved(removeSavedPreset(id))}
          onCancel={() => setPresetSheetOpen(false)}
        />
      )}

      {timeQuickOpen && (
        <TimeQuickSheet
          current={draft.timeRange}
          onPick={pickTimeQuick}
          onCustom={openCustomTime}
          onCancel={cancelTimeQuick}
          options={timeOptions}
        />
      )}

      {datePickerOpen && (
        <DatePickerHalfSheet
          startDate={draft.startDate}
          endDate={draft.endDate}
          startTime={draft.startTime}
          endTime={draft.endTime}
          onCancel={() => {
            const snap = timeSnapshot.current;
            setDraft((d) => restoreTime(d, snap));
            setDatePickerOpen(false);
            timeSnapshot.current = null;
          }}
          onConfirm={(range) => {
            setDraft((d) => ({ ...d, ...range, timeRange: '自定义' }));
            setDatePickerOpen(false);
            timeSnapshot.current = null;
          }}
        />
      )}

      {discardOpen && (
        <div
          role="alertdialog"
          aria-label="放弃本次修改"
          data-discard-dialog
          className="absolute inset-0 z-[60] flex items-center justify-center bg-black/40 px-8"
        >
          <div className="w-full bg-white rounded-lg px-5 py-5">
            <p className="text-[14px] font-bold text-neutral-800">放弃本次修改？</p>
            <p className="mt-1.5 text-[12px] text-neutral-500 leading-relaxed">已调整的条件不会应用到列表。</p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                data-discard-cancel
                onClick={() => setDiscardOpen(false)}
                className="flex-1 py-2.5 bg-neutral-100 text-neutral-600 text-[13px] font-bold rounded-lg"
              >
                继续编辑
              </button>
              <button
                type="button"
                data-discard-confirm
                onClick={forceClose}
                className="flex-1 py-2.5 bg-[#b3771c] text-white text-[13px] font-bold rounded-lg"
              >
                放弃
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
