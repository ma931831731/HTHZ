import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { MOCK_TODAY, dateOffset } from '../data';
import { CustomTimeRange } from '../utils/advancedFilters';

/* ────────────────────────────────────────────────────────────────────────────
 * 自定义时间：WeUI half-screen-dialog + picker（DESIGN §6.12.14 / §6.12.19）
 *
 * v3.15 用「年 / 月 / 日」三列滚轮替换了整页月历。v3.20 按「日期和时间都要
 * 选」扩为「年 / 月 / 日 ‖ 时 / 分」五列：一列一组、中间 1px 分隔线、共用一条
 * 贯穿的中央选中框，仍保持 58% 半屏与 176px 滚轮高度，不加第二行、不摞高面板。
 * 起止 tab 各自持有完整的「日期 + 时刻」，反向交换时整组一起换，避免出现
 * 「开始 23:00 / 结束 01:00」这种日期对了但时刻倒挂的区间。
 *
 * 未来日期不靠「置灰禁用」，而是从词表源头截断：年份只到 MOCK_TODAY 所在年，
 * 当年只生成到当月、当月只生成到当天。时刻列不额外截断——mock 的当天入库时间
 * 可到 23:59，按某个固定「当前时刻」截断反而会漏掉当天真实数据。
 * ──────────────────────────────────────────────────────────────────────────── */

interface DatePickerHalfSheetProps extends CustomTimeRange {
  onCancel: () => void;
  onConfirm: (range: CustomTimeRange) => void;
  /** 是否允许选择未来日期：筛选场景保持 false（截到 MOCK_TODAY），话题时间等场景传 true 放开 */
  allowFuture?: boolean;
  /** 初始 tab：话题里点「结束时间」打开时直接从 end 进入 */
  initialTab?: 'start' | 'end';
}

interface Val { y: number; m: number; d: number; h: number; i: number }
interface Cell { value: number; label: string }
type WheelKind = 'year' | 'month' | 'day' | 'hour' | 'minute';

const ROW = 44;
const VISIBLE = 4;
const PAD = ((VISIBLE - 1) / 2) * ROW; // 66px：让首尾项也能滚到中央
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (v: Val) => `${v.y}-${pad(v.m)}-${pad(v.d)}`;
const clock = (v: Val) => `${pad(v.h)}:${pad(v.i)}`;
/** 定长补零：`YYYY-MM-DD HH:mm` 字典序即时间先后，起止比较与过滤共用这一格式 */
const stamp = (v: Val) => `${ymd(v)} ${clock(v)}`;
const shortStamp = (v: Val) => `${v.m}/${v.d} ${clock(v)}`;

const parseDate = (s: string): Val => {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d, h: 0, i: 0 };
};
const parseClock = (s: string) => {
  const hit = /^(\d{1,2}):(\d{2})$/.exec(s || '');
  if (!hit) return { h: 0, i: 0 };
  return {
    h: Math.min(23, Math.max(0, Number(hit[1]))),
    i: Math.min(59, Math.max(0, Number(hit[2]))),
  };
};
const withClock = (v: Val, c: { h: number; i: number }): Val => ({ ...v, ...c });

const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();

const TODAY = parseDate(MOCK_TODAY);
const YEAR_MIN = TODAY.y - 4;
const maxMonth = (y: number) => (y === TODAY.y ? TODAY.m : 12);
const maxDay = (y: number, m: number) =>
  y === TODAY.y && m === TODAY.m ? TODAY.d : daysIn(y, m);

/** 单列滚轮：value 变化时把 scrollTop 对齐；滚动停止 130ms 后回写选中项 */
function Wheel({
  kind, cells, value, onChange,
}: {
  kind: WheelKind;
  cells: Cell[];
  value: number;
  onChange: (v: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const i = Math.max(0, cells.findIndex((c) => c.value === value));
    if (Math.abs(el.scrollTop - i * ROW) > 2) el.scrollTop = i * ROW;
  }, [value, cells]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleScroll = () => {
    const el = ref.current;
    if (!el) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const i = Math.min(cells.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)));
      const next = cells[i]?.value;
      if (next !== undefined && next !== value) onChange(next);
    }, 130);
  };

  return (
    <div className="flex-1 min-w-0">
      <div
        ref={ref}
        data-date-wheel={kind}
        onScroll={handleScroll}
        style={{
          WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 26%, #000 74%, transparent 100%)',
          maskImage: 'linear-gradient(180deg, transparent 0%, #000 26%, #000 74%, transparent 100%)',
        }}
        className="h-[176px] overflow-y-auto scrollbar-none snap-y snap-mandatory"
      >
        <div style={{ height: PAD }} />
        {cells.map((c) => (
          <div
            key={c.value}
            data-date-cell={c.value}
            className={`h-11 snap-center flex items-center justify-center tabular-nums text-[15px] whitespace-nowrap ${
              c.value === value ? 'font-bold text-[#94600f]' : 'text-neutral-400'
            }`}
          >
            {c.label}
          </div>
        ))}
        <div style={{ height: PAD }} />
      </div>
    </div>
  );
}

export default function DatePickerHalfSheet({
  startDate, endDate, startTime, endTime, onCancel, onConfirm,
  allowFuture = false, initialTab = 'start',
}: DatePickerHalfSheetProps) {
  const [which, setWhich] = useState<'start' | 'end'>(initialTab);
  const [start, setStart] = useState<Val>(() =>
    withClock(parseDate(startDate || dateOffset(6)), parseClock(startTime || '00:00')));
  const [end, setEnd] = useState<Val>(() =>
    withClock(parseDate(endDate || MOCK_TODAY), parseClock(endTime || '23:59')));
  const cur = which === 'start' ? start : end;

  // allowFuture：话题时间可往后选，年份上限放宽到今年+2，月份/日期按自然月
  const YEAR_MAX = allowFuture ? TODAY.y + 2 : TODAY.y;
  const capMonth = (y: number) => (allowFuture ? 12 : maxMonth(y));
  const capDay = (y: number, m: number) => (allowFuture ? daysIn(y, m) : maxDay(y, m));

  /** 函数式更新：连滚多列、切 tab 期间都以最新 state 为基准，不丢前一次的改动 */
  const update = (patch: Partial<Val>) => {
    const apply = (v: Val): Val => {
      const next = { ...v, ...patch };
      const mm = Math.min(Math.max(next.m, 1), capMonth(next.y));
      return { ...next, m: mm, d: Math.min(Math.max(next.d, 1), capDay(next.y, mm)) };
    };
    if (which === 'start') setStart(apply);
    else setEnd(apply);
  };

  const years: Cell[] = Array.from(
    { length: YEAR_MAX - YEAR_MIN + 1 },
    (_, i) => ({ value: YEAR_MIN + i, label: `${YEAR_MIN + i}年` }),
  );
  const months: Cell[] = Array.from(
    { length: capMonth(cur.y) },
    (_, i) => ({ value: i + 1, label: `${pad(i + 1)}月` }),
  );
  const days: Cell[] = Array.from(
    { length: capDay(cur.y, cur.m) },
    (_, i) => ({ value: i + 1, label: `${pad(i + 1)}日` }),
  );
  const hours: Cell[] = Array.from({ length: 24 }, (_, i) => ({ value: i, label: `${pad(i)}时` }));
  const minutes: Cell[] = Array.from({ length: 60 }, (_, i) => ({ value: i, label: `${pad(i)}分` }));

  // 起止反向时整组交换（日期 + 时刻），与 v3.12 月历的行为一致
  const s = stamp(start);
  const e = stamp(end);
  const from = s <= e ? start : end;
  const to = s <= e ? end : start;
  const dayCount = Math.round((Date.parse(ymd(to)) - Date.parse(ymd(from))) / 86400000) + 1;

  return (
    <div data-date-halfsheet className="absolute inset-0 z-[55] flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40" data-date-backdrop onClick={onCancel} />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative w-full h-[58%] bg-white rounded-t-xl overflow-hidden flex flex-col border-t border-[#eae2cd]"
      >
        <div className="shrink-0 flex items-center justify-between px-4 h-12 border-b border-[#f1efe8]">
          <button
            type="button"
            data-date-cancel
            onClick={onCancel}
            className="h-11 px-1 text-[14px] text-neutral-500 active:opacity-60"
          >
            取消
          </button>
          <span className="text-[15px] font-bold text-neutral-800">自定义时间</span>
          <button
            type="button"
            data-date-close
            aria-label="关闭"
            onClick={onCancel}
            className="w-11 h-11 flex items-center justify-center text-neutral-400 active:opacity-60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="shrink-0 grid grid-cols-2 gap-2 px-4 pt-3">
          {(['start', 'end'] as const).map((w) => {
            const on = which === w;
            return (
              <button
                key={w}
                type="button"
                data-date-tab={w}
                aria-pressed={on}
                onClick={() => setWhich(w)}
                className={`h-11 rounded-lg border text-[13px] font-bold transition-colors ${
                  on
                    ? 'bg-[#fdf6e6] border-[#b3771c] text-[#94600f]'
                    : 'bg-white border-[#e8e0cc] text-neutral-600 active:bg-[#faf6ec]'
                }`}
              >
                {w === 'start' ? '开始' : '结束'} · {shortStamp(w === 'start' ? start : end)}
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 flex flex-col justify-center px-4">
          {/* 五列一组：日期 ‖ 时刻，共用一条贯穿的中央选中框（微信原生 picker 形态） */}
          <div className="relative flex gap-0.5">
            <Wheel kind="year" cells={years} value={cur.y} onChange={(v) => update({ y: v })} />
            <Wheel kind="month" cells={months} value={cur.m} onChange={(v) => update({ m: v })} />
            <Wheel kind="day" cells={days} value={cur.d} onChange={(v) => update({ d: v })} />
            <div className="w-px shrink-0 self-stretch my-5 mx-1 bg-[#eae2cd]" />
            <Wheel kind="hour" cells={hours} value={cur.h} onChange={(v) => update({ h: v })} />
            <Wheel kind="minute" cells={minutes} value={cur.i} onChange={(v) => update({ i: v })} />
            <div className="pointer-events-none absolute left-0 right-0 top-[66px] h-11 border-y border-[#e5ded0]" />
          </div>
        </div>

        <div
          data-date-summary
          className="mx-4 mb-2 px-3 py-2.5 rounded-lg border border-[#eae2cd] flex items-center gap-2 text-[12px] text-neutral-500"
        >
          <span className="flex-1 min-w-0 truncate">
            当前区间 · <b className="text-[#94600f]">{shortStamp(from)} – {shortStamp(to)}</b>
          </span>
          <span className="font-bold shrink-0">共 {dayCount} 天</span>
        </div>

        <div
          className="px-4 pt-2.5 border-t border-[#f1efe8]"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            data-date-confirm
            onClick={() => onConfirm({
              startDate: ymd(from),
              endDate: ymd(to),
              startTime: clock(from),
              endTime: clock(to),
            })}
            className="w-full h-11 bg-[#b3771c] text-white text-[14px] font-bold rounded-lg active:bg-[#8f5d12]"
          >
            确定（共 {dayCount} 天）
          </button>
        </div>
      </motion.div>
    </div>
  );
}
