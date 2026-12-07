import React from 'react';
import { motion } from 'motion/react';
import { X, Plus } from 'lucide-react';
import { QuickFilterPreset } from '../utils/advancedFilters';

/* ────────────────────────────────────────────────────────────────────────────
 * 常用检索：WeUI half-screen-dialog 选择层（DESIGN §6.12.15 / v3.18）
 *
 * v3.15 把预设做成底部 91px 固定条，挤掉了条件列表的可视高度。v3.16 收进
 * 标题栏「方案 ▾」入口，这里只负责「列出 / 选中 / 保存 / 删除」。
 *
 * 语义边界（重要）：点击预设**只回填草稿**，不检索、不关闭主抽屉；
 * 唯一的应用出口是主抽屉的「完成」。因此本组件不接 onApply / onClose。
 * 交互提示一律不加，反馈交给主抽屉条件行的摘要变化。
 * ──────────────────────────────────────────────────────────────────────────── */

interface PresetHalfSheetProps {
  presets: QuickFilterPreset[];
  activeId: string | null;
  onPick: (preset: QuickFilterPreset) => void;
  onSave: () => void;
  onRemove: (id: string) => void;
  onCancel: () => void;
}

export default function PresetHalfSheet({
  presets, activeId, onPick, onSave, onRemove, onCancel,
}: PresetHalfSheetProps) {
  return (
    <div data-preset-halfsheet className="absolute inset-0 z-[55] flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40" data-preset-backdrop onClick={onCancel} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative w-full max-h-[72%] bg-white rounded-t-xl overflow-hidden flex flex-col border-t border-[#eae2cd]"
      >
        <div className="shrink-0 flex items-center justify-between px-4 h-12 border-b border-[#f1efe8]">
          <button
            type="button"
            data-preset-cancel
            onClick={onCancel}
            className="h-11 px-1 text-[14px] text-neutral-500 active:opacity-60"
          >
            取消
          </button>
          <span className="text-[15px] font-bold text-neutral-800">常用检索</span>
          <button
            type="button"
            data-preset-close
            aria-label="关闭"
            onClick={onCancel}
            className="w-11 h-11 flex items-center justify-center text-neutral-400 active:opacity-60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-4 py-2">
          <div className="border border-[#eae2cd] rounded-lg overflow-hidden">
            {presets.map((preset) => {
              const active = activeId === preset.id;
              return (
                <div key={preset.id} className="flex items-center border-b border-[#f1efe8] last:border-b-0">
                  <button
                    type="button"
                    data-quick-preset={preset.id}
                    data-custom-preset={preset.custom ? 'true' : undefined}
                    aria-pressed={active}
                    title={preset.hint}
                    onClick={() => onPick(preset)}
                    className={`flex-1 min-w-0 min-h-[44px] flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors active:bg-[#faf6ec] ${active ? 'bg-[#fdf6e6]' : 'bg-white'}`}
                  >
                    <span className={`w-1.5 h-1.5 shrink-0 rounded-full ${active ? 'bg-[#b3771c]' : 'bg-transparent'}`} />
                    <span className={`text-[13px] shrink-0 ${active ? 'font-bold text-[#94600f]' : 'font-bold text-neutral-700'}`}>
                      {preset.label}
                    </span>
                    <span className="text-[12px] text-neutral-400 truncate">{preset.hint}</span>
                  </button>
                  {preset.custom && (
                    <button
                      type="button"
                      data-remove-preset={preset.id}
                      aria-label={`删除${preset.label}`}
                      onClick={() => onRemove(preset.id)}
                      className="w-11 h-11 shrink-0 flex items-center justify-center text-neutral-400 active:bg-[#faf6ec]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="shrink-0 px-4 pt-2.5 border-t border-[#f1efe8]"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            data-save-preset
            onClick={onSave}
            className="w-full h-11 inline-flex items-center justify-center gap-1.5 border border-[#e8e0cc] bg-white text-[#94600f] text-[14px] font-bold rounded-lg active:bg-[#faf6ec]"
          >
            <Plus className="w-3.5 h-3.5" /> 存为预设
          </button>
        </div>
      </motion.div>
    </div>
  );
}
