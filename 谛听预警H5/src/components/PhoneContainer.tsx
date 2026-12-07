import React from 'react';
import { Wifi, Signal, X, MoreHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';

interface PhoneContainerProps {
  children: React.ReactNode;
  /** 微信导航栏 ✕（真实微信中为关闭 H5 回到聊天；原型里回入口选择页） */
  onChromeClose?: () => void;
}

/**
 * 微信内 H5 真机外壳
 * 顶部 44（系统状态栏）+ 44（微信导航栏）与底部 44（微信工具栏）+ 20（Home 条）
 * 均由系统 / 微信绘制，页面无法控制，仅用于还原真实可用视口。
 * 页面唯一能影响的是导航栏标题 —— 由 document.title 驱动。
 */
export default function PhoneContainer({ children, onChromeClose }: PhoneContainerProps) {
  const [wxTitle, setWxTitle] = React.useState(() => document.title || '谛听预警');

  React.useEffect(() => {
    const titleEl = document.querySelector('title');
    const sync = () => setWxTitle(document.title || '谛听预警');
    sync();
    if (!titleEl) return;
    const observer = new MutationObserver(sync);
    observer.observe(titleEl, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex justify-center items-center min-h-screen bg-neutral-950 p-0 sm:p-4 md:p-6 font-sans select-none">
      {/* Phone Case Simulator —— id 供卡片级弹层 createPortal 定位（absolute 以手机壳为定位祖先，不溢出真机外壳） */}
      <div id="phone-viewport" className="relative w-full max-w-[430px] h-[100dvh] sm:h-[880px] sm:max-h-[96vh] sm:rounded-[48px] sm:shadow-[0_0_0_10px_#241a10,0_25px_60px_rgba(0,0,0,0.65)] bg-white overflow-hidden flex flex-col border-0 sm:border sm:border-neutral-800">
        
        {/* Dynamic Island */}
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-[116px] h-[28px] bg-black rounded-full z-50 pointer-events-none hidden sm:flex items-center justify-between px-3 shadow-xs">
          <div className="w-2.5 h-2.5 rounded-full bg-[#241a10] border border-neutral-800 flex items-center justify-center">
            <div className="w-1 h-1 rounded-full bg-blue-950/60" />
          </div>
          <div className="w-2.5 h-2.5 rounded-full bg-[#2b1f14]" />
        </div>

        {/* iOS Status Bar — 系统绘制，浅底深字恒定，页面不可控 */}
        <div className="h-[44px] bg-[#ededed] flex items-end justify-between px-7 pb-2 select-none z-40 text-neutral-900 shrink-0">
          <div className="text-[13.5px] font-bold tracking-tight">14:56</div>
          <div className="flex items-center gap-1.5 pb-0.5 text-neutral-900">
            <Signal className="w-3.5 h-3.5 stroke-[2.2]" />
            <Wifi className="w-3.5 h-3.5 stroke-[2.2]" />
            {/* Native-style iOS Battery */}
            <div className="flex items-center gap-[1px] ml-1">
              <div className="w-[20px] h-[11px] rounded-[3.5px] border border-neutral-900/90 p-[1.5px] flex items-center">
                <div className="h-full w-[70%] bg-neutral-900/90 rounded-[1.5px]" />
              </div>
              <div className="w-[1.5px] h-[4px] bg-neutral-900/90 rounded-r-[1px]" />
            </div>
          </div>
        </div>

        {/* 微信导航栏 — 微信绘制，背景不可改；标题来自 document.title */}
        <div className="h-[44px] bg-[#ededed] flex items-center justify-between px-3 shrink-0 z-40 relative">
          <div className="w-8 h-8 flex items-center justify-start text-neutral-800">
            <button
              type="button"
              onClick={onChromeClose}
              aria-label={onChromeClose ? '关闭并返回入口选择页' : '关闭'}
              className="w-8 h-8 flex items-center justify-start text-neutral-800 active:opacity-60 transition-opacity cursor-pointer"
            >
              <X className="w-[21px] h-[21px] stroke-[2]" />
            </button>
          </div>
          <div className="absolute left-1/2 -translate-x-1/2 max-w-[60%] flex items-center gap-1">
            <span className="text-[16px] font-medium text-neutral-900 truncate">{wxTitle}</span>
          </div>
          <div className="w-8 h-8 flex items-center justify-end text-neutral-800">
            <MoreHorizontal className="w-[21px] h-[21px] stroke-[2.4]" />
          </div>
        </div>

        {/* Screen Content — 页面真实可用视口；id 供页面级弹层 portal 定位，
            保证 Actionsheet 只盖网页内容、不盖微信导航栏与底部工具栏 */}
        <div id="phone-screen" className="flex-1 overflow-hidden relative flex flex-col bg-[#f7f1e3]">
          {children}
        </div>

        {/* 微信底部工具栏 — 微信绘制，无法隐藏，页面画不进去 */}
        <div className="h-[44px] bg-[#ededed] border-t border-black/5 flex items-center justify-between px-12 shrink-0 z-40 text-neutral-500">
          <ChevronLeft className="w-5 h-5 stroke-[2]" />
          <ChevronRight className="w-5 h-5 stroke-[2] opacity-40" />
        </div>

        {/* iOS Home Indicator */}
        <div className="h-[20px] bg-[#ededed] flex items-center justify-center shrink-0 z-40">
          <div className="w-[134px] h-[4px] bg-neutral-900/60 rounded-full" />
        </div>
      </div>
    </div>
  );
}
