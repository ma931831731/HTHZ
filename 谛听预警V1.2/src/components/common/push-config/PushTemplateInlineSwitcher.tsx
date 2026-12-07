import React, { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  ChevronDown,
  Check,
  RotateCcw,
  Smartphone,
  ExternalLink,
  AlertTriangle,
  FileText,
  Building2,
  ShieldAlert,
  Send,
  SlidersHorizontal,
} from "lucide-react";
import { PushTemplate, PUSH_TEMPLATES } from "./PushTemplateModal";

interface InlineTemplateBadgeSwitcherProps {
  currentTemplate: PushTemplate;
  globalTemplate: PushTemplate;
  itemCustomTemplate?: PushTemplate | null;
  onSelectTemplate: (template: PushTemplate | null) => void;
  itemName?: string;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
  compact?: boolean;
}

export const InlineTemplateBadgeSwitcher: React.FC<InlineTemplateBadgeSwitcherProps> = ({
  currentTemplate,
  globalTemplate,
  itemCustomTemplate,
  onSelectTemplate,
  itemName = "当前对象",
  showToast,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isCustomized = !!itemCustomTemplate && itemCustomTemplate.id !== globalTemplate.id;

  // Close popover on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const activeTpl = itemCustomTemplate || globalTemplate;

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {/* Badge Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`inline-flex items-center gap-1.5 rounded-full text-[11px] font-medium transition cursor-pointer select-none shadow-3xs ${
          compact ? "px-2 py-0.5" : "px-2.5 py-1"
        } ${
          isCustomized
            ? "bg-purple-50 text-purple-800 border border-purple-300 hover:bg-purple-100"
            : "bg-amber-50/90 text-[#593E1A] border border-[#E0CC9F] hover:bg-[#F2DFBA]/50"
        }`}
        title="点击快捷切换该对象的推送模板"
      >
        <span className="flex items-center gap-1">
          {isCustomized ? (
            <Sparkles className="w-3 h-3 text-purple-600 shrink-0" />
          ) : (
            <FileText className="w-3 h-3 text-[#593E1A] shrink-0" />
          )}
          <span className="font-semibold">
            {isCustomized ? "自定义:" : "默认:"}
          </span>
          <span className="max-w-[110px] sm:max-w-[140px] truncate">
            {activeTpl.name.replace("模板", "")}
          </span>
        </span>
        <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 mt-1.5 w-72 bg-white rounded-xl border border-[#E2DCCE] shadow-xl z-[250] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="px-3.5 py-2.5 bg-[#FAF8F3] border-b border-[#EAE4D6] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#593E1A]" />
              <span className="text-xs font-bold text-gray-900">
                微调推送模板 [{itemName}]
              </span>
            </div>
            {isCustomized && (
              <button
                type="button"
                onClick={() => {
                  onSelectTemplate(null);
                  setIsOpen(false);
                  if (showToast) {
                    showToast(`已将「${itemName}」重置为跟随全局默认模板`, "success");
                  }
                }}
                className="text-[10.5px] text-amber-800 hover:underline flex items-center gap-1 cursor-pointer font-medium"
              >
                <RotateCcw className="w-3 h-3" />
                <span>恢复默认</span>
              </button>
            )}
          </div>

          {/* Template Choices List */}
          <div className="p-1.5 space-y-1 max-h-64 overflow-y-auto">
            {/* Reset option */}
            <div
              onClick={() => {
                onSelectTemplate(null);
                setIsOpen(false);
                if (showToast) {
                  showToast(`已设为跟随全局默认模板（${globalTemplate.name}）`, "success");
                }
              }}
              className={`p-2 rounded-lg text-xs cursor-pointer transition flex items-center justify-between ${
                !isCustomized
                  ? "bg-amber-50 text-[#593E1A] font-bold border border-amber-200"
                  : "hover:bg-gray-50 text-gray-700"
              }`}
            >
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span>跟随全局默认</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100/70 text-amber-900">
                    全局
                  </span>
                </div>
                <span className="text-[10.5px] text-gray-500 font-normal truncate max-w-[180px] mt-0.5">
                  {globalTemplate.name}
                </span>
              </div>
              {!isCustomized && <Check className="w-4 h-4 text-[#593E1A]" />}
            </div>

            <div className="border-t border-gray-100 my-1"></div>

            {/* All 5 template items */}
            {PUSH_TEMPLATES.map((tpl) => {
              const isSelected = itemCustomTemplate?.id === tpl.id;

              return (
                <div
                  key={tpl.id}
                  onClick={() => {
                    onSelectTemplate(tpl);
                    setIsOpen(false);
                    if (showToast) {
                      showToast(`已为「${itemName}」切换模板为「${tpl.name}」`, "success");
                    }
                  }}
                  className={`p-2 rounded-lg text-xs cursor-pointer transition flex items-center justify-between ${
                    isSelected
                      ? "bg-purple-50 text-purple-900 font-bold border border-purple-200"
                      : "hover:bg-gray-50 text-gray-800"
                  }`}
                >
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span>{tpl.name}</span>
                      <span className={`text-[10px] px-1 py-0.2 rounded border ${tpl.tagColor}`}>
                        {tpl.tag}
                      </span>
                    </div>
                    <span className="text-[10.5px] text-gray-500 font-normal truncate max-w-[200px] mt-0.5">
                      {tpl.desc}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-purple-700 shrink-0" />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface LivePushPreviewCardProps {
  template: PushTemplate;
  channelName?: string;
  receiverName?: string;
  className?: string;
}

export const LivePushPreviewCard: React.FC<LivePushPreviewCardProps> = ({
  template,
  channelName = "点点密信",
  receiverName,
  className = "",
}) => {
  const preview = template.previewData;

  const getChannelBadge = () => {
    if (channelName.includes("企微") || channelName.includes("企业微信")) return "企业微信群机器人";
    if (channelName.includes("钉钉")) return "钉钉预警机器人";
    if (channelName.includes("飞书")) return "飞书互动卡片";
    if (channelName.includes("微信")) return "微信公众号/群助手";
    if (channelName.includes("邮件") || channelName.includes("Email")) return "邮件通报卡片";
    if (channelName.includes("五道杠")) return "五道杠 Web 专网";
    return "点点密信·高安全加密";
  };

  return (
    <div className={`w-full max-w-[360px] bg-white rounded-2xl border border-[#E2DCCE] shadow-lg overflow-hidden flex flex-col font-sans transition-all ${className}`}>
      {/* Phone status & App bar header */}
      <div className="px-3.5 py-2 bg-[#F5F2EA] border-b border-[#E8E1D5] flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-[#593E1A] text-white text-[10px] font-bold flex items-center justify-center">
            谛
          </div>
          <div>
            <div className="text-[11.5px] font-bold text-gray-900 leading-tight">
              谛听舆情预警助手
            </div>
            <div className="text-[9px] text-emerald-600 font-medium flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
              <span>实时推送中</span>
            </div>
          </div>
        </div>
        <div className="text-[10px] text-gray-500 font-medium bg-white/80 px-2 py-0.5 rounded border border-gray-200">
          {getChannelBadge()}
        </div>
      </div>

      {/* Receiver indicator if provided */}
      {receiverName && (
        <div className="px-3.5 py-1.5 bg-[#FAF8F3] border-b border-gray-100 text-[11px] text-gray-600 flex items-center justify-between">
          <span>接收对象：<strong className="text-[#593E1A]">{receiverName}</strong></span>
          <span className="text-[10px] text-gray-400">实时渲染</span>
        </div>
      )}

      {/* Card Content Body */}
      <div className="p-3.5 space-y-2.5 text-xs bg-[#FAF9F6]">
        {/* Header Badge Banner */}
        <div className={`px-3 py-1.5 ${preview.badgeBg} ${preview.badgeText} rounded-lg flex items-center justify-between text-[11px] font-bold shadow-3xs`}>
          <span className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{preview.badge}</span>
          </span>
          <span className="text-[10px] opacity-80 font-mono">
            {template.name.replace("模板", "")}
          </span>
        </div>

        {/* Title & Level Tag */}
        <div className="space-y-1 bg-white p-3 rounded-xl border border-[#EAE4D6] shadow-3xs">
          <div className="flex items-start gap-1.5">
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold shrink-0 mt-0.5 border ${preview.levelColor}`}>
              {preview.level}
            </span>
            <h4 className="font-bold text-gray-900 leading-snug text-[12px]">
              {preview.title}
            </h4>
          </div>

          <div className="mt-2 pt-2 border-t border-gray-100 grid grid-cols-2 gap-1.5 text-[10.5px]">
            <div>
              <span className="text-gray-400">风险调性：</span>
              <span className={`px-1 py-0.2 rounded font-bold ${preview.sentimentBg} ${preview.sentimentColor}`}>
                {preview.sentiment}
              </span>
            </div>
            <div>
              <span className="text-gray-400">发文媒体：</span>
              <span className="text-gray-700 font-medium truncate inline-block max-w-[80px] align-bottom">
                {preview.media.split("/")[0]}
              </span>
            </div>
          </div>
        </div>

        {/* Summary Block */}
        <div className="space-y-1 bg-white p-3 rounded-xl border border-[#EAE4D6] shadow-3xs">
          <span className="text-[10.5px] font-bold text-gray-700 block">
            【核心摘要】
          </span>
          <p className="text-[11px] text-gray-600 leading-relaxed">
            {preview.summary}
          </p>
        </div>

        {/* Advice Block if exists */}
        {preview.advice && (
          <div className="space-y-1 bg-amber-50/80 p-3 rounded-xl border border-amber-200/80 shadow-3xs">
            <span className="text-[10.5px] font-bold text-amber-900 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-700" />
              <span>【处置建议】</span>
            </span>
            <p className="text-[11px] text-amber-950 leading-relaxed">
              {preview.advice}
            </p>
          </div>
        )}

        {/* Penetration Link */}
        <div className="pt-1.5 flex items-center justify-between text-[11px] text-[#593E1A] font-bold bg-white p-2.5 rounded-xl border border-[#EAE4D6]">
          <span>点击穿透查看实时研判报告</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};
