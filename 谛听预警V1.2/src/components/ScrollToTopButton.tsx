import React, { useState, useEffect } from 'react';
import { Rocket } from 'lucide-react';

export const ScrollToTopButton: React.FC = () => {
  const [show, setShow] = useState(false);
  const [scrollTarget, setScrollTarget] = useState<HTMLElement | Window>(window);

  useEffect(() => {
    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement | Document | Window;
      
      let scrollTop = 0;
      if (target === document || target === window) {
        scrollTop = window.scrollY || document.documentElement.scrollTop;
        if (scrollTop > 500) {
          setShow(true);
          setScrollTarget(window);
          return;
        }
      } else if (target instanceof HTMLElement) {
        // Only consider it the main scroll area if it's quite large (e.g. at least 400px tall)
        if (target.clientHeight > 400) {
          scrollTop = target.scrollTop;
          if (scrollTop > 500) {
            setShow(true);
            setScrollTarget(target);
            return;
          }
        }
      }
      
      setShow(false);
    };

    window.addEventListener('scroll', handleScroll, true);
    
    // Initial check
    handleScroll({ target: document } as unknown as Event);

    return () => window.removeEventListener('scroll', handleScroll, true);
  }, []);

  if (!show) return null;

  return (
    <button
      onClick={() => {
        if (scrollTarget === window) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (scrollTarget instanceof HTMLElement) {
          scrollTarget.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }}
      className="fixed bottom-[80px] right-[40px] z-[9999] flex flex-col items-center justify-center w-[54px] h-[54px] bg-white rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.1)] border border-gray-100/80 text-[#B0B0B0] hover:text-[#5C2B1D] transition-all hover:-translate-y-1"
      title="回到顶部"
    >
      <Rocket className="w-5 h-5 mb-[3px] fill-current" />
      <span className="text-[11px] font-medium leading-none tracking-wide">顶部</span>
    </button>
  );
};
