import React, { useState } from 'react';
import { motion } from 'motion/react';
import { SCHEMES } from '../data';
import { useEscapeClose, useDialogFocus } from '../utils/a11y';

interface SwitchSchemeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSchemeId: string;
  onSelectScheme: (schemeId: string) => void;
}

export default function SwitchSchemeSheet({
  isOpen,
  onClose,
  selectedSchemeId,
  onSelectScheme,
}: SwitchSchemeSheetProps) {
  /** 无障碍：Esc 关闭 + 焦点管理（微信外接键盘 / PC 微信可用） */
  useEscapeClose(onClose, isOpen);
  const dialogRef = useDialogFocus(isOpen);
  const [tempId, setTempId] = useState(selectedSchemeId);

  if (!isOpen) return null;

  const handleConfirm = () => {
    onSelectScheme(tempId);
    onClose();
  };

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="切换方案" className="absolute inset-0 bg-black/60 z-50 flex flex-col justify-end">
      {/* Click backdrop to cancel */}
      <div className="absolute inset-x-0 top-0 bottom-[40%]" onClick={onClose} />

      {/* Sheet Frame bottom */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 220 }}
        className="w-full max-h-[86%] bg-white rounded-t-[24px] overflow-hidden flex flex-col select-none border-t border-neutral-100 shadow-2xl z-50 pb-6 shrink-0"
      >
        {/* Actions header bar with left cancel and right confirm */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 shrink-0">
          <button 
            id="cancel-scheme-btn"
            onClick={onClose} 
            className="text-[15px] text-neutral-400 hover:text-neutral-600 font-medium active:scale-95"
          >
            取消
          </button>
          <span className="text-[16px] font-bold text-neutral-900">切换方案</span>
          <button 
            id="confirm-scheme-btn"
            onClick={handleConfirm} 
            className="text-[15px] text-[#b3771c] hover:text-[#8f5d12] font-bold active:scale-95"
          >
            确定
          </button>
        </div>

        {/* Schemes list — 只保留四项关键信息：名称 / 开启状态 / 可见范围 / 方案类型 */}
        <div className="py-4 px-4 flex flex-col items-center flex-1 min-h-0 overflow-y-auto w-full">
          <div className="w-full flex flex-col gap-2.5">
            {SCHEMES.map((scheme) => {
              const isSelected = tempId === scheme.id;
              return (
                <button
                  key={scheme.id}
                  id={`scheme-item-${scheme.id}`}
                  onClick={() => setTempId(scheme.id)}
                  aria-label={`${scheme.name}，${scheme.enabled ? '已开启' : '已暂停'}，可见范围${scheme.visibility}，${scheme.schemeType}${isSelected ? '，已选中' : ''}`}
                  aria-pressed={isSelected}
                  className={`w-full p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#b3771c] bg-rose-50/40 shadow-xs ring-1 ring-[#b3771c]/20'
                      : 'border-neutral-200/80 bg-neutral-50/50 hover:bg-neutral-100/60'
                  }`}
                >
                  {/* 行 1：方案名 + 开启状态 */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[14px] font-extrabold truncate ${
                      isSelected ? 'text-[#b3771c]' : 'text-neutral-800'
                    }`}>
                      {scheme.name}
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full ${
                          scheme.enabled ? 'bg-emerald-500' : 'bg-neutral-300'
                        }`}
                      />
                      <span className={`text-[11px] font-bold ${
                        scheme.enabled ? 'text-emerald-700' : 'text-neutral-400'
                      }`}>
                        {scheme.enabled ? '已开启' : '已暂停'}
                      </span>
                    </span>
                  </div>

                  {/* 行 2：可见范围 + 方案类型 */}
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-500 border border-neutral-200">
                      {scheme.visibility}
                    </span>
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70">
                      {scheme.schemeType}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
