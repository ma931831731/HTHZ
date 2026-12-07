import React, { useState, useRef, useEffect } from "react";
import { List, AlignJustify, MoreHorizontal } from "lucide-react";

export type InfoListDisplayMode = "list" | "compact";

export function useInfoListDisplayMode(): [
  InfoListDisplayMode,
  (mode: InfoListDisplayMode) => void
] {
  const [mode, setMode] = useState<InfoListDisplayMode>(() => {
    try {
      const saved = localStorage.getItem("diting_info_list_display_mode");
      if (saved === "compact" || saved === "list") return saved;
    } catch {}
    return "list";
  });

  const updateMode = (newMode: InfoListDisplayMode) => {
    setMode(newMode);
    try {
      localStorage.setItem("diting_info_list_display_mode", newMode);
    } catch {}
  };

  return [mode, updateMode];
}

export const ListDisplayModeToggle: React.FC<{
  mode: InfoListDisplayMode;
  onChange: (mode: InfoListDisplayMode) => void;
}> = ({ mode, onChange }) => {
  return (
    <div className="inline-flex items-center p-0.5 rounded-lg bg-gray-100 border border-gray-200">
      <button
        type="button"
        onClick={() => onChange("list")}
        className={`px-2 py-1 text-xs rounded-md transition-all flex items-center gap-1 font-medium ${
          mode === "list"
            ? "bg-white text-amber-900 shadow-2xs"
            : "text-gray-500 hover:text-gray-900"
        }`}
        title="标准列表视图"
      >
        <List className="w-3.5 h-3.5" />
        <span>标准</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("compact")}
        className={`px-2 py-1 text-xs rounded-md transition-all flex items-center gap-1 font-medium ${
          mode === "compact"
            ? "bg-white text-amber-900 shadow-2xs"
            : "text-gray-500 hover:text-gray-900"
        }`}
        title="紧凑单行视图"
      >
        <AlignJustify className="w-3.5 h-3.5" />
        <span>紧凑</span>
      </button>
    </div>
  );
};

export interface CompactArticleTitleWithPreviewProps {
  titleText?: string;
  renderedTitle: React.ReactNode;
  summary?: string;
  isRead?: boolean;
  onClick?: () => void;
}

export const CompactArticleTitleWithPreview: React.FC<CompactArticleTitleWithPreviewProps> = ({
  titleText,
  renderedTitle,
  summary,
  isRead,
  onClick,
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const timerRef = useRef<any>(null);

  const handleMouseEnter = () => {
    timerRef.current = setTimeout(() => {
      setShowPreview(true);
    }, 300);
  };

  const handleMouseLeave = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowPreview(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div
      className="relative flex-1 min-w-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span
        onClick={onClick}
        title={titleText}
        className={`cursor-pointer truncate block text-sm font-medium transition-colors hover:text-amber-800 hover:underline ${
          isRead ? "text-gray-500" : "text-gray-900"
        }`}
      >
        {renderedTitle}
      </span>

      {showPreview && summary && (
        <div className="absolute left-0 top-full mt-1.5 z-40 w-96 p-3 bg-white rounded-lg shadow-xl border border-amber-100/80 text-xs text-gray-600 leading-relaxed pointer-events-none animate-in fade-in zoom-in-95 duration-150">
          <div className="font-semibold text-gray-800 mb-1 border-b border-gray-100 pb-1">
            内容摘要
          </div>
          <p className="line-clamp-4">{summary}</p>
        </div>
      )}
    </div>
  );
};

export interface CompactRowMoreMenuItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onClick: (e: React.MouseEvent) => void;
  danger?: boolean;
}

export const CompactRowMoreMenu: React.FC<{
  items: CompactRowMoreMenuItem[];
}> = ({ items }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        title="更多操作"
      >
        <MoreHorizontal className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 text-xs">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                item.onClick(e);
              }}
              className={`w-full px-3 py-1.5 flex items-center gap-2 text-left transition-colors ${
                item.danger
                  ? "text-red-600 hover:bg-red-50"
                  : "text-gray-700 hover:bg-amber-50 hover:text-amber-900"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
