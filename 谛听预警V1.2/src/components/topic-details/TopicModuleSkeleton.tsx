import React from "react";
import { Loader2, Sparkles } from "lucide-react";

interface TopicModuleSkeletonProps {
  title?: string;
  stepName?: string;
  stepIndex?: number;
  height?: number | string;
  type?: "card" | "chart" | "list" | "overview";
}

export const TopicModuleSkeleton: React.FC<TopicModuleSkeletonProps> = ({
  title,
  stepName,
  stepIndex,
  height = 200,
  type = "card",
}) => {
  return (
    <div
      style={{ minHeight: typeof height === "number" ? `${height}px` : height }}
      className="w-full bg-[#FAF9F5] border border-dashed border-[#DECEB0] rounded-lg p-5 flex flex-col justify-between relative overflow-hidden select-none animate-pulse"
    >
      {/* Shimmer sweep effect */}
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          {title ? (
            <h4 className="text-[13.5px] font-bold text-[#5C2B1D] flex items-center gap-1.5">
              <span>{title}</span>
            </h4>
          ) : (
            <div className="h-4 w-28 bg-[#EAE2D2] rounded" />
          )}
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF2E6] border border-[#ECDCC7] text-xs font-semibold text-[#8C6B39]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>
            {stepName ? `正在执行「${stepName}」` : "智能分析中"}
          </span>
        </div>
      </div>

      {/* Body placeholders based on type */}
      {type === "overview" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-auto">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white/70 border border-[#ECE6DB] rounded-lg p-4 flex flex-col gap-2">
              <div className="h-3 w-16 bg-[#EFE9DC] rounded" />
              <div className="h-7 w-24 bg-[#E2DCCE] rounded mt-1" />
              <div className="h-2.5 w-32 bg-[#F3EDE2] rounded mt-1" />
            </div>
          ))}
        </div>
      )}

      {type === "chart" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 py-6">
          <div className="w-32 h-32 rounded-full border-4 border-dashed border-[#DFD5C3] flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-[#8C6B39]/50 animate-bounce" />
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-16 bg-[#EAE2D2] rounded" />
            <span className="h-2.5 w-16 bg-[#DFD5C3] rounded" />
            <span className="h-2.5 w-16 bg-[#D4C6AF] rounded" />
          </div>
        </div>
      )}

      {type === "list" && (
        <div className="flex flex-col gap-3 my-auto">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 bg-white/60 border border-[#ECE6DB] rounded p-3">
              <div className="w-2.5 h-2.5 rounded-full bg-[#D9CDB8]" />
              <div className="h-3.5 flex-1 bg-[#EAE2D2] rounded" />
              <div className="w-16 h-3 bg-[#EFE9DC] rounded" />
            </div>
          ))}
        </div>
      )}

      {type === "card" && (
        <div className="flex flex-col gap-2.5 my-auto">
          <div className="h-3.5 w-3/4 bg-[#EAE2D2] rounded" />
          <div className="h-3.5 w-5/6 bg-[#EFE9DC] rounded" />
          <div className="h-3.5 w-2/3 bg-[#F3EDE2] rounded" />
        </div>
      )}

      {/* Footer hint */}
      <div className="pt-3 border-t border-dashed border-[#ECE6DB] text-[11px] text-gray-400 flex items-center justify-between">
        <span>等待右侧 AI 汇总工作流执行完毕后展示</span>
        <span className="font-mono text-[10px]">AI AGENT WORKFLOW</span>
      </div>
    </div>
  );
};
