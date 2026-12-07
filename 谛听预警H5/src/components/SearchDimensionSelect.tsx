import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SearchDimension, useSearchDimension } from '../utils/searchScope';
import SearchDimensionSheet from './SearchDimensionSheet';

/* ────────────────────────────────────────────────────────────────────────────
 * 综合搜索维度入口（DESIGN §6.12.16 / v3.17）
 *
 * v3.12 是 PC 原生 <select>：11px 字、约 20px 触控高度、系统下拉不受页面控制。
 * v3.17 换成微信 H5 / WeUI Actionsheet：
 *   · 触发控件仍是搜索框内一枚紧凑标签，不新增一行、不增加吸顶组高度；
 *     本体 44px 保证拇指热区（父容器固定高度，视觉仍居中不撑高）。
 *   · 点开前先 blur 输入框并通知父级收起虚拟键盘，避免弹层与键盘抢空间。
 *   · 维度是工具栏开关，不是筛选草稿：选中即写全局 store 并收起，
 *     唯一提交出口的「完成」语义只属于 FilterSheet 的预设回填，两者不混。
 * ──────────────────────────────────────────────────────────────────────────── */

interface SearchDimensionSelectProps {
  /** 打开弹层时收起页面自绘键盘（四处调用方各自持有 isKeyboardOpen） */
  onOpen?: () => void;
}

export default function SearchDimensionSelect({ onOpen }: SearchDimensionSelectProps) {
  const [dim, setDim] = useSearchDimension();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        data-search-dimension
        data-dim={dim}
        data-dim-trigger
        aria-label={`搜索范围：${dim}，点击切换`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          (document.activeElement as HTMLElement | null)?.blur?.();
          onOpen?.();
          setOpen(true);
        }}
        className="relative shrink-0 h-11 min-w-[52px] inline-flex items-center justify-center gap-0.5 px-1 rounded-lg text-[13px] font-bold text-[#8c6a2f] active:bg-[#f5eddd]"
      >
        <span className="whitespace-nowrap">{dim}</span>
        <ChevronDown className={`w-3 h-3 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <SearchDimensionSheet
          current={dim}
          onPick={(next: SearchDimension) => {
            setDim(next);
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      )}
    </>
  );
}
