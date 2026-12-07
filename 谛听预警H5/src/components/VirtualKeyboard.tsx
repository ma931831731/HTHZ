import React from 'react';
import { Delete, Globe, Mic, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VirtualKeyboardProps {
  isOpen: boolean;
  onClose: () => void;
  onKeyPress: (char: string) => void;
  onDelete: () => void;
  onSend: () => void;
  inputValue: string;
}

export default function VirtualKeyboard({
  isOpen,
  onClose,
  onKeyPress,
  onDelete,
  onSend,
  inputValue
}: VirtualKeyboardProps) {
  const predictions = ['我', '你', '这', '在', '不', '好', '一', '是', '俞', '孔', '坚', '有'];

  return (
    <AnimatePresence>
      {isOpen && (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 26, stiffness: 260 }}
      role="group"
      aria-label="微信键盘示意（仅原型演示，真机由微信调起系统键盘）"
      className="relative shrink-0 w-full bg-[#dccdb0] border-t border-neutral-300 z-50 flex flex-col pt-1 pb-4 select-none"
    >
      {/* 示意标识：真机上键盘由系统绘制，此键盘仅用于原型演示，不属于交付设计 */}
      <div className="text-center text-[10.5px] font-bold text-neutral-600/60 pb-1 leading-none">
        系统键盘示意 · 真机由微信调起
      </div>
      {/* Search predictions row */}
      <div className="flex items-center justify-between px-3 py-1 bg-[#f1e9d6] border-b border-neutral-300 text-[14px] text-neutral-800 scrollbar-none overflow-x-auto whitespace-nowrap min-h-[36px]">
        <div className="flex items-center gap-4 px-2">
          {predictions.map((p, idx) => (
            <span
              key={idx}
              id={`prediction-key-${p}`}
              role="button"
              tabIndex={-1}
              aria-label={`候选词 ${p}`}
              onClick={() => {
                // 「俞」作为词组候选整体上屏（真实输入法里点首字常带出整词），
                // 其余候选按单字上屏，避免点任何键都塞同一句话
                onKeyPress(p === '俞' ? '俞孔坚' : p);
              }}
              className="cursor-pointer active:scale-90 font-medium text-[15px]"
            >
              {p}
            </span>
          ))}
        </div>
        <button
          id="keyboard-collapse-btn"
          onClick={onClose}
          aria-label="收起键盘"
          className="p-1 text-neutral-500 hover:text-neutral-700 tap-44"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {/* Main Keyboard Keys Container */}
      <div className="p-1 px-1.5 grid grid-cols-5 gap-1.5 text-neutral-800 text-[14px]">
        {/* Row 1 */}
        <button 
          onClick={() => onKeyPress('123')}
          className="h-[43px] bg-[#b3a488] rounded-[5px] flex items-center justify-center font-semibold active:bg-[#8c7d63] shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          123
        </button>
        <button 
          onClick={() => onKeyPress(',.?!')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center font-medium active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[13px] font-bold">,.?!</span>
        </button>
        <button 
          onClick={() => onKeyPress('ABC')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">1</span>
          <span className="text-[14px] font-bold -mt-0.5">ABC</span>
        </button>
        <button 
          onClick={() => onKeyPress('DEF')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">2</span>
          <span className="text-[14px] font-bold -mt-0.5">DEF</span>
        </button>
        {/* Backspace */}
        <button 
          onClick={onDelete}
          className="h-[43px] bg-[#b3a488] rounded-[5px] flex items-center justify-center active:bg-[#8c7d63] shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <Delete className="w-5 h-5 text-neutral-800" />
        </button>

        {/* Row 2 */}
        <button 
          onClick={() => onKeyPress('#@¥')}
          className="h-[43px] bg-[#b3a488] rounded-[5px] flex items-center justify-center font-semibold active:bg-[#8c7d63] shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          #@¥
        </button>
        <button 
          onClick={() => onKeyPress('GHI')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">3</span>
          <span className="text-[14px] font-bold -mt-0.5">GHI</span>
        </button>
        <button 
          onClick={() => onKeyPress('JKL')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">4</span>
          <span className="text-[14px] font-bold -mt-0.5">JKL</span>
        </button>
        <button 
          onClick={() => onKeyPress('MNO')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">5</span>
          <span className="text-[14px] font-bold -mt-0.5">MNO</span>
        </button>
        <button 
          onClick={() => onKeyPress('^^')}
          className="h-[43px] bg-[#b3a488] rounded-[5px] flex items-center justify-center font-semibold active:bg-[#8c7d63] shadow-[0_1px_0_rgba(0,0,0,0.2)] animate-pulse"
        >
          ^^
        </button>

        {/* Row 3 */}
        <button 
          onClick={() => onKeyPress('ABC')}
          className="h-[43px] bg-[#b3a488] rounded-[5px] flex items-center justify-center font-semibold active:bg-[#8c7d63] shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          ABC
        </button>
        <button 
          onClick={() => onKeyPress('PQRS')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">6</span>
          <span className="text-[14px] font-bold -mt-0.5">PQRS</span>
        </button>
        <button 
          onClick={() => onKeyPress('TUV')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">7</span>
          <span className="text-[14px] font-bold -mt-0.5">TUV</span>
        </button>
        <button 
          onClick={() => onKeyPress('WXYZ')}
          className="h-[43px] bg-white rounded-[5px] flex flex-col items-center justify-center active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          <span className="text-[11px] text-neutral-400">8</span>
          <span className="text-[14px] font-bold -mt-0.5">WXYZ</span>
        </button>
        {/* 回车键：搜索场景下微信键盘显示「搜索」（绿色为微信输入法配色） */}
        <button 
          onClick={onSend}
          aria-label="搜索"
          className="h-[43px] bg-[#07c160] rounded-[5px] flex items-center justify-center font-bold text-white text-[14px] active:bg-[#06ad56] shadow-[0_1px_0_rgba(0,0,0,0.2)] col-span-1"
        >
          搜索
        </button>

        {/* Row 4 */}
        <button 
          className="h-[43px] bg-[#b3a488] rounded-[5px] flex items-center justify-center text-[19px] active:bg-[#8c7d63] shadow-[0_1px_0_rgba(0,0,0,0.2)]"
        >
          😊
        </button>
        <button 
          onClick={() => onKeyPress('选拼音')}
          className="h-[43px] bg-[#b3a488] rounded-[5px] flex items-center justify-center text-[11px] font-bold active:bg-[#8c7d63] shadow-[0_1px_0_rgba(0,0,0,0.2)] col-span-1"
        >
          选拼音
        </button>
        {/* Spacebar */}
        <button 
          onClick={() => onKeyPress(' ')}
          className="h-[43px] bg-white rounded-[5px] flex items-center justify-center font-semibold active:bg-neutral-100 shadow-[0_1px_0_rgba(0,0,0,0.2)] col-span-3 text-xs text-neutral-400"
        >
          空格
        </button>
      </div>

      {/* Mic and Globe Icons */}
      <div className="flex items-center justify-between px-10 pt-2 text-[#52452f]">
        <button className="p-1 active:scale-95">
          <Globe className="w-6 h-6 stroke-[1.5]" />
        </button>
        <button className="p-1 active:scale-95">
          <Mic className="w-6 h-6 stroke-[1.5]" />
        </button>
      </div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}
