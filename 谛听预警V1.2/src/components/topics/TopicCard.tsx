import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { Topic } from "../../types";

export const TOPIC_PLATFORM_ITEMS = [
  { key: "app", label: "APP" },
  { key: "social", label: "社交媒体" },
  { key: "video", label: "短视频" },
  { key: "longVideo", label: "长视频" },
  { key: "interaction", label: "问政平台" },
  { key: "interactive", label: "互动栏目" },
  { key: "tvLive", label: "电视直播" },
  { key: "print", label: "纸媒" },
  { key: "radioLive", label: "广播直播" },
  { key: "web", label: "网站" },
] as const;

export const TopicChannelStrip: React.FC<{ breakdown: Topic["sourceBreakdown"] }> = ({
  breakdown,
}) => {
  const channels = TOPIC_PLATFORM_ITEMS.map((item) => ({
    key: item.key,
    label: item.label,
    value: breakdown[item.key] ?? 0,
  })).filter((item) => item.value > 0);

  const visibleCount = 3;
  const canScroll = channels.length > visibleCount;
  const maxOffset = Math.max(0, channels.length - visibleCount);

  const [offset, setOffset] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeOffset = Math.min(offset, maxOffset);

  useEffect(() => {
    if (!canScroll || paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setOffset((prev) => (prev >= maxOffset ? 0 : prev + 1));
    }, 2800);
    return () => window.clearInterval(timer);
  }, [canScroll, paused, maxOffset]);

  if (channels.length === 0) {
    return (
      <div className="bg-[#FAF7F0] border border-[#ECE6DB] rounded-md px-3 py-2.5 text-center text-[11px] text-gray-400 mt-auto">
        暂无平台分类统计
      </div>
    );
  }

  if (!canScroll) {
    const gridColsClass =
      channels.length === 1
        ? "grid-cols-1"
        : channels.length === 2
          ? "grid-cols-2"
          : "grid-cols-3";
    return (
      <div
        className={`bg-[#FAF7F0] border border-[#ECE6DB] rounded-md px-1.5 py-2.5 grid ${gridColsClass} divide-x divide-[#E2DCCE] text-center mt-auto`}
      >
        {channels.map((ch) => (
          <div key={ch.key} className="flex flex-col px-1 min-w-0">
            <span className="font-mono tabular-nums font-bold text-[13px] text-[#2C2218]">
              {ch.value.toLocaleString()}
            </span>
            <span className="text-[10.5px] text-gray-500 mt-0.5 whitespace-nowrap truncate">
              {ch.label}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onClick={(e) => e.stopPropagation()}
      className="bg-[#FAF7F0] border border-[#ECE6DB] rounded-md py-2.5 px-1 flex items-center mt-auto select-none"
      title={`共 ${channels.length} 个有数据平台分类（悬停暂停，点击左右切换）`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOffset((prev) => (prev <= 0 ? maxOffset : prev - 1));
        }}
        className="w-5 h-7 flex items-center justify-center text-gray-400 hover:text-[#8C6B39] transition-colors cursor-pointer shrink-0"
        aria-label="上一平台分类"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>

      <div className="flex-1 overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{
            transform: `translateX(-${(safeOffset * 100) / visibleCount}%)`,
          }}
        >
          {channels.map((ch, idx) => (
            <div
              key={ch.key}
              style={{ flex: `0 0 ${100 / visibleCount}%` }}
              className={`flex flex-col items-center text-center px-1 min-w-0 ${
                idx < channels.length - 1 ? "border-r border-[#E2DCCE]" : ""
              }`}
            >
              <span className="font-mono tabular-nums font-bold text-[13px] text-[#2C2218]">
                {ch.value.toLocaleString()}
              </span>
              <span className="text-[10.5px] text-gray-500 mt-0.5 whitespace-nowrap truncate max-w-full">
                {ch.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOffset((prev) => (prev >= maxOffset ? 0 : prev + 1));
        }}
        className="w-5 h-7 flex items-center justify-center text-gray-400 hover:text-[#8C6B39] transition-colors cursor-pointer shrink-0"
        aria-label="下一平台分类"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
