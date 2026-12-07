import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { SEARCH_DIMENSIONS, SearchDimension } from '../utils/searchScope';
import { useDialogFocus } from '../utils/a11y';

/* ────────────────────────────────────────────────────────────────────────────
 * 搜索范围：WeUI Actionsheet 单选层（DESIGN §6.12.16 / v3.17）
 *
 * 替代 PC 原生 <select>：原生下拉在微信 H5 里既不能控制字号，也无法保证
 * 44px 触控目标、选中反馈与安全区；这里按 WeUI actionsheet 规范重做：
 *   · 底部弹层 + 60% 遮罩，顶部 12px 圆角，不占顶部吸顶高度
 *   · 选项 56px 高 / 17px 正文，1px 分隔线，当前项主题色 + 对勾
 *   · 「取消」独立分组，与列表之间 8px 灰间隔，底部让开 Home 条
 *   · 三条关闭通道：选项 / 遮罩 / 取消 / ESC（capture 阶段截断，避免连带
 *     关掉父级 sheet 的 ESC 监听）
 *
 * portal 到 #phone-screen（网页可用视口），因此只盖住网页内容，
 * 微信导航栏与底部工具栏仍由系统绘制并可见，符合真机表现。
 * ──────────────────────────────────────────────────────────────────────────── */

interface SearchDimensionSheetProps {
  current: SearchDimension;
  onPick: (next: SearchDimension) => void;
  onCancel: () => void;
}

export default function SearchDimensionSheet({
  current, onPick, onCancel,
}: SearchDimensionSheetProps) {
  const dialogRef = useDialogFocus(true);

  /* 用 capture 抢在父级弹层的 ESC 监听之前，只收本层 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onCancel();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  const host =
    document.getElementById('phone-screen') ??
    document.getElementById('phone-viewport') ??
    document.body;

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="搜索范围"
      data-dim-sheet
      tabIndex={-1}
      className="absolute inset-0 z-[160] flex flex-col justify-end"
    >
      <div
        data-dim-backdrop
        className="absolute inset-0 bg-black/60"
        onClick={onCancel}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative w-full max-h-[85%] bg-white rounded-t-xl overflow-hidden flex flex-col border-t border-[#ededed]"
      >
        <div className="shrink-0 h-12 flex items-center justify-center border-b border-[#ededed]">
          <span className="text-[13px] text-neutral-500">选择搜索范围</span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none">
          {SEARCH_DIMENSIONS.map((opt) => {
            const on = opt === current;
            return (
              <button
                key={opt}
                type="button"
                data-dim-option={opt}
                aria-pressed={on}
                onClick={() => onPick(opt)}
                className={`relative w-full min-h-[56px] flex items-center justify-center border-b border-[#ededed] last:border-b-0 text-[17px] transition-colors active:bg-[#f7f7f7] ${
                  on ? 'bg-[#fdf8ee] font-bold text-[#94600f]' : 'bg-white text-[#191919]'
                }`}
              >
                {opt}
                {on && <Check className="absolute right-5 w-4 h-4 text-[#b3771c]" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>

        <div className="shrink-0 h-2 bg-[#f7f7f7]" />
        <div className="shrink-0 bg-white">
          <button
            type="button"
            data-dim-cancel
            onClick={onCancel}
            className="w-full min-h-[56px] text-[17px] text-[#191919] active:bg-[#f7f7f7]"
          >
            取消
          </button>
          <div style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} />
        </div>
      </motion.div>
    </div>,
    host,
  );
}
