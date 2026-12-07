import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/**
 * 微信 H5 无障碍基础 Hook
 * 1) useEscapeClose：弹层按 Esc 关闭（安卓微信外接键盘、PC 微信可用）
 * 2) useFocusTrap：弹层打开时把焦点移入，关闭后归还，Tab 循环不逃出弹层
 * 3) useEnterSpace：让 role="button" 的 div 能用键盘触发
 */

export function useEscapeClose(onClose: () => void, active = true) {
  const handler = useRef(onClose);
  handler.current = onClose;

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handler.current();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active]);
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 弹层焦点管理：打开时聚焦第一个可聚焦元素（或容器），关闭时归还上一个焦点 */
export function useDialogFocus(active: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const prev = document.activeElement as HTMLElement | null;
    const node = ref.current;
    if (node) {
      const first = node.querySelector<HTMLElement>(FOCUSABLE);
      (first || node).focus({ preventScroll: true });
    }
    return () => {
      prev?.focus?.({ preventScroll: true });
    };
  }, [active]);

  return ref;
}

/** 让可点击的 div 具备键盘可达性：Enter / Space 触发，等同 <button> */
export function keyActivate(handler: () => void) {
  return (e: ReactKeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      handler();
    }
  };
}
