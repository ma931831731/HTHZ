import React from 'react';
import { motion } from 'motion/react';
import { X, Check } from 'lucide-react';
import { TIME_RANGE_OPTIONS } from '../utils/advancedFilters';

/* ────────────────────────────────────────────────────────────────────────────
 * 时间范围：WeUI actionsheet 式快捷选择（DESIGN §6.12.15 / v3.16）
 *
 * v3.15 把 6 枚 chips 做成 sticky 固定头，常驻吃掉 87px。v3.16 收回主抽屉的
 * 一行 44px 摘要，点开后才出现本半屏；「自定义」再切到 DatePickerHalfSheet
 * 的年月日滚轮。两个视图同属一层覆盖层切换，不进 pages 栈。
 *
 * 语义：点快捷段只写草稿并收起半屏，仍须主抽屉「完成」才检索。
 * ──────────────────────────────────────────────────────────────────────────── */

interface TimeQuickSheetProps {
  current: string;
  onPick: (opt: string) => void;
  onCustom: () => void;
  onCancel: () => void;
  /** 可选时间词表（v3.27）：数仓归档库传 REPO_TIME_RANGE_OPTIONS，其余上下文用默认 6 档 */
  options?: readonly string[];
}

export default function TimeQuickSheet({
  current, onPick, onCustom, onCancel, options = TIME_RANGE_OPTIONS,
}: TimeQuickSheetProps) {
  return (
    <div data-time-quicksheet className="absolute inset-0 z-[55] flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40" data-time-backdrop onClick={onCancel} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative w-full max-h-[70%] bg-white rounded-t-xl overflow-hidden flex flex-col border-t border-[#eae2cd]"
      >
        <div className="shrink-0 flex items-center justify-between px-4 h-12 border-b border-[#f1efe8]">
          <button
            type="button"
            data-time-cancel
            onClick={onCancel}
            className="h-11 px-1 text-[14px] text-neutral-500 active:opacity-60"
          >
            取消
          </button>
          <span className="text-[15px] font-bold text-neutral-800">时间范围</span>
          <button
            type="button"
            data-time-close
            aria-label="关闭"
            onClick={onCancel}
            className="w-11 h-11 flex items-center justify-center text-neutral-400 active:opacity-60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-4 py-2">
          <div className="border border-[#eae2cd] rounded-lg overflow-hidden">
            {options.map((opt) => {
              const active = current === opt;
              const custom = opt === '自定义';
              return (
                <button
                  key={opt}
                  type="button"
                  data-time-option={opt}
                  data-open-datepicker={custom ? 'true' : undefined}
                  aria-pressed={active}
                  onClick={() => (custom ? onCustom() : onPick(opt))}
                  className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2.5 border-b border-[#f1efe8] last:border-b-0 text-left transition-colors active:bg-[#faf6ec] ${active ? 'bg-[#fdf6e6]' : 'bg-white'}`}
                >
                  <span className={`text-[13px] flex-1 ${active ? 'font-bold text-[#94600f]' : 'text-neutral-700'}`}>
                    {opt}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-[#b3771c]" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} />
      </motion.div>
    </div>
  );
}
