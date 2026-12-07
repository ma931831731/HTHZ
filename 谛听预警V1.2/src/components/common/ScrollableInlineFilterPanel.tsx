import React, { useEffect, useLayoutEffect, useRef } from "react";

export interface ScrollableInlineFilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  /** 指向顶部吸顶检索栏容器，用于精确计算面板底边是否已完全滚出视口下方 */
  stickyAnchorRef?: React.RefObject<HTMLElement | null>;
  /** 内部有子弹窗打开时暂缓 ESC 关闭 */
  disableEscClose?: boolean;
  /** 主内容区附加类名 */
  contentClassName?: string;
  /** 外层容器附加类名 */
  className?: string;
  /** 面板底部的操作栏（快速搜索、重置、保存、确定搜索、收起等） */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

function getScrollableAncestors(el: HTMLElement | null): Array<HTMLElement | Window> {
  const targets: Array<HTMLElement | Window> = [];
  let cur = el?.parentElement || null;

  while (cur) {
    if (cur !== document.documentElement && cur !== document.body) {
      const style = window.getComputedStyle(cur);
      const oy = style.overflowY;
      if (oy === "auto" || oy === "scroll" || oy === "overlay") {
        targets.push(cur);
      }
    }
    cur = cur.parentElement;
  }

  targets.push(window);
  return targets;
}

function getTargetScrollTop(target: HTMLElement | Window): number {
  if (target === window) {
    return window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
  }
  return (target as HTMLElement).scrollTop;
}

/**
 * 文档流自由滚动筛选面板：
 * - 不使用绝对定位浮层、遮罩与 max-height 锁屏限制，展开后位于吸顶检索栏正下方并自然撑开；
 * - 即使小屏放不下，也能随页面/列表自由连续向下滚动，无任何滚动锁定；
 * - 当用户向下滚动使整个筛选面板完全滚出吸顶检索栏下方时，静默自动收起并执行零跳动滚动补偿，保留已选条件；
 * - 向上回滑到顶时保持收起，不自动弹出打扰浏览。
 */
export const ScrollableInlineFilterPanel: React.FC<ScrollableInlineFilterPanelProps> = ({
  isOpen,
  onClose,
  stickyAnchorRef,
  disableEscClose = false,
  contentClassName = "px-3.5 py-3 bg-white",
  className = "",
  footer,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const justOpenedUntilRef = useRef<number>(0);
  const prevScrollMapRef = useRef<WeakMap<object, number>>(new WeakMap());
  const pendingCompensationRef = useRef<{
    target: HTMLElement | Window;
    height: number;
  } | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // 支持 ESC 快捷收起
  useEffect(() => {
    if (!isOpen || disableEscClose) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, disableEscClose]);

  // 展开时：若用户此前已在列表深处滚动，自动平滑回滚到面板顶部使其立即可见
  useEffect(() => {
    if (!isOpen) return;

    justOpenedUntilRef.current = performance.now() + 550;
    const panelEl = panelRef.current;
    if (!panelEl) return;

    const rafId = window.requestAnimationFrame(() => {
      const el = panelRef.current;
      if (!el) return;
      const stickyBottom = stickyAnchorRef?.current
        ? stickyAnchorRef.current.getBoundingClientRect().bottom
        : 0;
      const panelRect = el.getBoundingClientRect();

      if (panelRect.top < stickyBottom - 4) {
        const delta = panelRect.top - stickyBottom;
        const targets = getScrollableAncestors(el);
        const activeHost =
          targets.find((t) => getTargetScrollTop(t) > 0) || window;

        if (activeHost === window) {
          window.scrollBy({ top: delta, behavior: "smooth" });
        } else {
          (activeHost as HTMLElement).scrollBy({ top: delta, behavior: "smooth" });
        }
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, stickyAnchorRef]);

  // 监听滚动：当整个面板底边完全滚出吸顶检索栏下沿时，记录当前面板高度并静默收起
  useEffect(() => {
    if (!isOpen) return;
    const panelEl = panelRef.current;
    if (!panelEl) return;

    const targets = getScrollableAncestors(panelEl);
    const scrollMap = new WeakMap<object, number>();
    targets.forEach((t) => {
      scrollMap.set(t, getTargetScrollTop(t));
    });
    prevScrollMapRef.current = scrollMap;

    const handleScroll = (e: Event) => {
      const currentPanel = panelRef.current;
      if (!currentPanel) return;

      // 忽略面板内部子下拉菜单等局部滚动
      if (e.target instanceof Node && currentPanel.contains(e.target)) {
        return;
      }

      const target = e.currentTarget as HTMLElement | Window;
      const currentTop = getTargetScrollTop(target);
      const prevTop = prevScrollMapRef.current.get(target) ?? currentTop;
      prevScrollMapRef.current.set(target, currentTop);

      // 刚展开平滑定位期间不误触发收起
      if (performance.now() < justOpenedUntilRef.current) {
        return;
      }

      // 仅在向下滚动时触发滚出收起
      if (currentTop <= prevTop) {
        return;
      }

      const stickyBottom = stickyAnchorRef?.current
        ? stickyAnchorRef.current.getBoundingClientRect().bottom
        : 0;
      const panelRect = currentPanel.getBoundingClientRect();

      if (panelRect.height > 8 && panelRect.bottom <= stickyBottom + 2) {
        pendingCompensationRef.current = {
          target,
          height: currentPanel.offsetHeight,
        };
        onCloseRef.current();
      }
    };

    targets.forEach((t) => {
      t.addEventListener("scroll", handleScroll, { passive: true });
    });

    return () => {
      targets.forEach((t) => {
        t.removeEventListener("scroll", handleScroll);
      });
    };
  }, [isOpen, stickyAnchorRef]);

  // 同步执行零跳动滚动补偿：在浏览器绘制前扣除被收起面板的高度 H，确保列表阅读位置纹丝不动
  useLayoutEffect(() => {
    if (!isOpen && pendingCompensationRef.current) {
      const { target, height } = pendingCompensationRef.current;
      pendingCompensationRef.current = null;

      if (height > 0) {
        if (target === window) {
          const nextY = Math.max(0, getTargetScrollTop(window) - height);
          window.scrollTo({ top: nextY, behavior: "auto" });
        } else if (target instanceof HTMLElement) {
          target.scrollTop = Math.max(0, target.scrollTop - height);
        }
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label="更多筛选条件"
      className={`w-full bg-white border-b border-[#D5CBB9] flex flex-col font-sans animate-in fade-in duration-150 ${className}`}
    >
      {/* 自由铺开的筛选内容区（不限高、不锁定滚动） */}
      <div className={contentClassName}>{children}</div>

      {/* 面板底部操作栏 */}
      {footer && (
        <div className="bg-[#FAF8F4] border-t border-[#E5DEC9] px-4 py-2.5">
          {footer}
        </div>
      )}
    </div>
  );
};
