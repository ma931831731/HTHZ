import React, { useState } from "react";
import {
  FileText,
  Smartphone,
  RefreshCw,
  Edit3,
  CheckCircle2,
  X,
  Sparkles,
  ExternalLink,
  Clock,
  Building2,
  AlertTriangle,
  Flame,
  Layers,
  ChevronRight,
  ShieldAlert,
  Send,
  SlidersHorizontal,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export interface PushTemplate {
  id: string;
  name: string;
  tag: string;
  tagColor: string;
  desc: string;
  isRecommended?: boolean;
  messageType: "card" | "text" | "urgent" | "digest";
  previewData: {
    badge: string;
    badgeBg: string;
    badgeText: string;
    title: string;
    level: string;
    levelColor: string;
    sentiment: string;
    sentimentBg: string;
    sentimentColor: string;
    media: string;
    author: string;
    publishTime: string;
    schemeName: string;
    summary: string;
    advice: string;
    url: string;
  };
}

export const PUSH_TEMPLATES: PushTemplate[] = [
  {
    id: "tpl_standard",
    name: "预警推送标准卡片模板",
    tag: "系统推荐",
    tagColor: "bg-amber-50 text-amber-800 border-amber-200",
    desc: "包含标题、风险调性、发文媒体、摘要、处置建议及原文链接的结构化富文本卡片",
    isRecommended: true,
    messageType: "card",
    previewData: {
      badge: "谛听预警·实时通报",
      badgeBg: "bg-[#593E1A]",
      badgeText: "text-white",
      title: "关于某地网络热点涉企舆情讨论及情绪扩散态势监测预警",
      level: "高危预警",
      levelColor: "bg-rose-50 text-rose-700 border-rose-200",
      sentiment: "负面敏感",
      sentimentBg: "bg-red-50",
      sentimentColor: "text-red-700",
      media: "全网重点社交媒体平台",
      author: "综合观察哨 (认证博主)",
      publishTime: "2026-08-30 09:42:15",
      schemeName: "全网涉企重点舆情全天候监测方案",
      summary:
        "监测到某短视频平台出现关于相关事项的集中讨论，2小时内互动量突破5.6万次，涉及热度上升较快，建议加强关注并启动联动响应机制。",
      advice: "建议协调属地网信与当事单位核查具体情况，视情发布权威通报澄清事实。",
      url: "https://yuqing.cn/detail/warn-20260830-8891",
    },
  },
  {
    id: "tpl_urgent",
    name: "突发舆情高危速报模板",
    tag: "应急响应",
    tagColor: "bg-rose-50 text-rose-800 border-rose-200",
    desc: "高对比度警示红标、强调爆发速度与首发媒体，专用于突发舆情高频速报",
    messageType: "urgent",
    previewData: {
      badge: "【突发高危响应】",
      badgeBg: "bg-rose-700",
      badgeText: "text-white",
      title: "【紧急速报】关于某突发网络舆情事件热度脉冲式攀升通报",
      level: "一级紧急",
      levelColor: "bg-rose-600 text-white border-rose-700",
      sentiment: "高度敏感",
      sentimentBg: "bg-rose-100",
      sentimentColor: "text-rose-900",
      media: "微博热搜 / 抖音热榜",
      author: "网络爆料客",
      publishTime: "2026-08-30 09:45:00",
      schemeName: "突发网络安全与敏感事件应急监测方案",
      summary:
        "15分钟内发帖量激增320%，进入区域热搜前三名。相关话题下网民跟帖情绪以质疑为主，需立即采取应急研判与导控措施。",
      advice: "请值班领导与应急小组即刻就位，核实涉事源头并做好导控准备。",
      url: "https://yuqing.cn/emergency/action-9921",
    },
  },
  {
    id: "tpl_structured",
    name: "多维态势结构化研判模板",
    tag: "研判分析",
    tagColor: "bg-blue-50 text-blue-800 border-blue-200",
    desc: "整合情感占比、重点发文源、智能处置建议与决策参考要素，适合领导及研判人员",
    messageType: "card",
    previewData: {
      badge: "谛听智研·多维研判",
      badgeBg: "bg-[#2A3B4C]",
      badgeText: "text-white",
      title: "专题舆情综合研判快讯：主要阵地传播脉络与情绪倾向分析",
      level: "中度预警",
      levelColor: "bg-amber-50 text-amber-700 border-amber-200",
      sentiment: "中性偏负",
      sentimentBg: "bg-amber-50",
      sentimentColor: "text-amber-700",
      media: "微信公众号 / 今日头条 / 行业论坛",
      author: "政经热点观察室",
      publishTime: "2026-08-30 09:30:20",
      schemeName: "省市联合监测研判协作方案",
      summary:
        "全网相关声量共计1,420篇，负面情绪占比42.3%，中性51.2%。主流央媒暂未介入，自媒体扩散占比86%。",
      advice: "建议持续跟踪自媒体关键意见领袖动态，储备官方正面回应素材。",
      url: "https://yuqing.cn/analysis/report-6672",
    },
  },
  {
    id: "tpl_concise",
    name: "极简精要文本模板",
    tag: "轻量简报",
    tagColor: "bg-emerald-50 text-emerald-800 border-emerald-200",
    desc: "去除多余视觉装饰，仅保留关键标题、出处、核心摘要与原文直达链接，阅读效率极高",
    messageType: "text",
    previewData: {
      badge: "舆情简报",
      badgeBg: "bg-emerald-700",
      badgeText: "text-white",
      title: "【简讯】关于某公共议题的网络讨论最新进展速览",
      level: "常规提醒",
      levelColor: "bg-gray-100 text-gray-700 border-gray-200",
      sentiment: "中性",
      sentimentBg: "bg-gray-100",
      sentimentColor: "text-gray-700",
      media: "澎湃新闻 / 新浪网",
      author: "前线采编部",
      publishTime: "2026-08-30 09:15:00",
      schemeName: "常态化全网生态巡查方案",
      summary: "权威媒体发布调查跟进报道，网民舆论趋于理性稳定，暂无二次衍生舆情风险。",
      advice: "保持日常轮巡监测即可，无需特殊干预。",
      url: "https://yuqing.cn/news/brief-4412",
    },
  },
  {
    id: "tpl_digest",
    name: "聚合摘要周期汇总模板",
    tag: "周期聚合",
    tagColor: "bg-purple-50 text-purple-800 border-purple-200",
    desc: "支持多篇舆情聚合成清单流推送，适合定时推送、早晚报及例行巡查汇总",
    messageType: "digest",
    previewData: {
      badge: "谛听预警·周期汇总",
      badgeBg: "bg-[#4A2D4B]",
      badgeText: "text-white",
      title: "【早报汇总】今日全网涉辖区重点舆情及热点态势合集（共 3 条）",
      level: "综合汇总",
      levelColor: "bg-purple-50 text-purple-700 border-purple-200",
      sentiment: "多态混合",
      sentimentBg: "bg-purple-50",
      sentimentColor: "text-purple-700",
      media: "全网多渠道聚合",
      author: "系统自动汇编",
      publishTime: "2026-08-30 09:00:00",
      schemeName: "全天候晨间早报汇总方案",
      summary: "1. 某公共管理议题跟进进展（媒体关注度高）\n2. 辖区网络正能量传播效果评估\n3. 突发事件辟谣情况通报",
      advice: "点击底部链接可一键穿透至智研简报系统导出 PDF 公文简报。",
      url: "https://yuqing.cn/digest/morning-20260830",
    },
  },
];

interface PushTemplateModalProps {
  isOpen?: boolean;
  onClose: () => void;
  selectedTemplateId?: string | null;
  onSelectTemplate: (template: PushTemplate) => void;
  channelName?: string;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
}

export const PushTemplateModal: React.FC<PushTemplateModalProps> = ({
  isOpen = true,
  onClose,
  selectedTemplateId,
  onSelectTemplate,
  channelName = "当前推送渠道",
  showToast,
}) => {
  const navigate = useNavigate();
  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    selectedTemplateId || PUSH_TEMPLATES[0].id
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentTemplate =
    PUSH_TEMPLATES.find((t) => t.id === activeTemplateId) || PUSH_TEMPLATES[0];

  // Refresh template list action
  const handleRefreshTemplates = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      if (showToast) {
        showToast("已刷新获取最新舆情推送模板库", "success");
      }
    }, 450);
  };

  // Jump to edit template page
  const handleEditTemplatePage = () => {
    onClose();
    if (showToast) {
      showToast("正在跳转至「配置管理 - 模板配置」页面...", "loading");
    }
    navigate("/settings/templates");
  };

  // Confirm selection
  const handleConfirmSelect = () => {
    onSelectTemplate(currentTemplate);
    onClose();
    if (showToast) {
      showToast(`已为「${channelName}」成功选用模板「${currentTemplate.name}」`, "success");
    }
  };

  return (
    <div className="fixed inset-0 z-[220] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-[#FAF8F5] rounded-2xl border border-[#E2DCCE] shadow-2xl max-w-5xl w-full flex flex-col max-h-[90vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-center justify-between gap-4 flex-wrap shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#593E1A] text-white shadow-3xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-gray-900 tracking-tight">
                  舆情推送模板
                </h3>
                <span className="text-xs px-2 py-0.5 rounded-md bg-[#F2DFBA]/50 text-[#593E1A] border border-[#E0CC9F] font-medium">
                  为【{channelName}】选择数据推送模板
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                左侧选择模板样式，右侧实时预览在手机消息端、群聊及私信中的呈现效果
              </p>
            </div>
          </div>

          {/* Top Right Action Buttons: Refresh & Edit */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefreshTemplates}
              disabled={isRefreshing}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-[#DCD5C9] transition shadow-3xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="重新获取最新的模板定义"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-gray-600 ${
                  isRefreshing ? "animate-spin text-[#593E1A]" : ""
                }`}
              />
              <span>刷新模板</span>
            </button>

            <button
              type="button"
              onClick={handleEditTemplatePage}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-[#593E1A] bg-[#F2DFBA]/40 hover:bg-[#F2DFBA]/70 border border-[#E0CC9F] transition shadow-3xs flex items-center gap-1.5 cursor-pointer"
              title="跳转至模板配置管理页面编辑字段与格式"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>编辑模板</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center cursor-pointer transition ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Main Body: 2 Columns */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-0 bg-[#FAF8F5]">
          {/* Left Column: Template List (5 Cols) */}
          <div className="lg:col-span-5 border-r border-[#EAE4D6] p-4.5 overflow-y-auto space-y-3 bg-white/70">
            <div className="flex items-center justify-between pb-2 border-b border-[#EAE4D6]">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#593E1A]" />
                <span>可选模板列表（共 {PUSH_TEMPLATES.length} 款）</span>
              </span>
              <span className="text-[11px] text-gray-400">点击切换预览</span>
            </div>

            <div className="space-y-2.5">
              {PUSH_TEMPLATES.map((tpl) => {
                const isCurrentActive = activeTemplateId === tpl.id;
                const isPreviouslySelected = selectedTemplateId === tpl.id;

                return (
                  <div
                    key={tpl.id}
                    onClick={() => setActiveTemplateId(tpl.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer relative ${
                      isCurrentActive
                        ? "bg-[#FAF8F3] border-[#593E1A] shadow-md ring-1 ring-[#593E1A]"
                        : "bg-white border-[#E2DCCE] hover:border-[#C4B79D] hover:shadow-xs"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4
                          className={`text-xs font-bold ${
                            isCurrentActive ? "text-[#593E1A]" : "text-gray-800"
                          }`}
                        >
                          {tpl.name}
                        </h4>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-medium border ${tpl.tagColor}`}
                        >
                          {tpl.tag}
                        </span>
                      </div>

                      {isCurrentActive && (
                        <span className="w-4 h-4 rounded-full bg-[#593E1A] text-white flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <p className="text-[11.5px] text-gray-500 mt-1.5 leading-relaxed">
                      {tpl.desc}
                    </p>

                    {isPreviouslySelected && (
                      <div className="mt-2 inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>当前渠道正在使用此模板</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Simulated Mobile Phone Interface (7 Cols) */}
          <div className="lg:col-span-7 p-5 lg:p-6 flex flex-col items-center justify-center bg-[#F2EDE4]/60 overflow-y-auto">
            <div className="flex items-center gap-2 mb-3 text-xs text-gray-500">
              <Smartphone className="w-4 h-4 text-[#593E1A]" />
              <span className="font-medium text-gray-700">
                终端推送效果模拟器（消息体真机实时渲染）
              </span>
            </div>

            {/* Mobile Phone Mockup Frame */}
            <div className="w-full max-w-[370px] bg-white rounded-[36px] border-[7px] border-[#2E2822] shadow-2xl overflow-hidden flex flex-col relative shrink-0">
              {/* Phone Speaker Notch */}
              <div className="w-full bg-[#2E2822] py-1 flex items-center justify-center">
                <div className="w-16 h-3.5 bg-black rounded-b-xl flex items-center justify-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-gray-900 border border-gray-700"></div>
                  <div className="w-7 h-1 rounded-full bg-gray-800"></div>
                </div>
              </div>

              {/* Status Bar */}
              <div className="px-5 py-1.5 bg-[#FAF9F6] flex items-center justify-between text-[11px] text-gray-800 font-medium border-b border-gray-100">
                <span>09:41</span>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="font-mono">5G</span>
                  <div className="w-4 h-2 border border-gray-700 rounded-xs p-0.2 flex items-center">
                    <div className="w-2.5 h-full bg-gray-800"></div>
                  </div>
                </div>
              </div>

              {/* Chat App Header */}
              <div className="px-4 py-2.5 bg-[#F5F2EA] border-b border-[#E8E1D5] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#593E1A] text-white text-[10px] font-bold flex items-center justify-center shadow-3xs">
                    谛
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-900 leading-tight">
                      谛听预警·推送机器人
                    </div>
                    <div className="text-[9.5px] text-emerald-600 flex items-center gap-0.5 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
                      <span>在线推送中</span>
                    </div>
                  </div>
                </div>
                <div className="text-[10px] text-gray-400 font-mono">
                  {channelName.includes("微信") ? "微信群消息" : "密信消息"}
                </div>
              </div>

              {/* Message Body Content Area */}
              <div className="p-3.5 bg-[#ECE6DC]/40 space-y-3 min-h-[380px] max-h-[440px] overflow-y-auto text-left">
                <div className="text-center">
                  <span className="text-[10px] text-gray-500 bg-white/70 px-2 py-0.5 rounded-full">
                    今天 09:42
                  </span>
                </div>

                {/* Message Bubble Card */}
                <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-md overflow-hidden text-xs transition-all animate-in fade-in duration-200">
                  {/* Card Badge Banner */}
                  <div
                    className={`px-3 py-1.5 ${currentTemplate.previewData.badgeBg} ${currentTemplate.previewData.badgeText} flex items-center justify-between text-[11px] font-bold`}
                  >
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      <span>{currentTemplate.previewData.badge}</span>
                    </span>
                    <span className="text-[10px] opacity-85 font-mono">
                      {currentTemplate.name.replace("模板", "")}
                    </span>
                  </div>

                  {/* Card Content Body */}
                  <div className="p-3.5 space-y-2.5">
                    {/* Title & Level Tag */}
                    <div className="space-y-1.5">
                      <div className="flex items-start gap-1.5">
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-bold shrink-0 mt-0.5 border ${currentTemplate.previewData.levelColor}`}
                        >
                          {currentTemplate.previewData.level}
                        </span>
                        <h4 className="font-bold text-gray-900 leading-snug text-[12.5px]">
                          {currentTemplate.previewData.title}
                        </h4>
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="bg-[#FAF8F5] rounded-lg p-2.5 border border-[#EAE4D6] space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">监测方案：</span>
                        <span className="font-bold text-[#593E1A]">
                          {currentTemplate.previewData.schemeName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">风险调性：</span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${currentTemplate.previewData.sentimentBg} ${currentTemplate.previewData.sentimentColor}`}
                        >
                          {currentTemplate.previewData.sentiment}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">发文媒体：</span>
                        <span className="text-gray-800 font-medium">
                          {currentTemplate.previewData.media}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">预警时间：</span>
                        <span className="font-mono text-gray-700">
                          {currentTemplate.previewData.publishTime}
                        </span>
                      </div>
                    </div>

                    {/* Summary */}
                    <div className="space-y-1">
                      <span className="text-[10.5px] font-bold text-gray-700">
                        【核心摘要】
                      </span>
                      <p className="text-[11px] text-gray-600 leading-relaxed bg-[#FAF9F6] p-2 rounded border border-gray-100">
                        {currentTemplate.previewData.summary}
                      </p>
                    </div>

                    {/* Action Advice (if present) */}
                    {currentTemplate.previewData.advice && (
                      <div className="space-y-1">
                        <span className="text-[10.5px] font-bold text-amber-800 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>【处置建议】</span>
                        </span>
                        <p className="text-[11px] text-amber-900 bg-amber-50/70 p-2 rounded border border-amber-200/80 leading-relaxed">
                          {currentTemplate.previewData.advice}
                        </p>
                      </div>
                    )}

                    {/* Footer URL Link */}
                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-[#593E1A] font-medium">
                      <span>点击穿透查看态势研判报告</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Home Indicator Bar */}
              <div className="w-full bg-[#2E2822] py-2 flex items-center justify-center">
                <div className="w-28 h-1 bg-gray-500 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Bar */}
        <div className="px-6 py-3.5 bg-white border-t border-[#EAE4D6] flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-gray-600 flex items-center gap-2">
            <span className="text-gray-400">已选中模板：</span>
            <strong className="text-[#593E1A] font-bold">
              {currentTemplate.name}
            </strong>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
              {currentTemplate.tag}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleConfirmSelect}
              className="px-6 py-2 rounded-lg text-xs font-bold text-white bg-[#593E1A] hover:bg-[#463013] border border-[#593E1A] transition cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>确认使用该模板</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PushTemplateSelectorBlockProps {
  selectedTemplate: PushTemplate | null;
  onOpenModal: () => void;
  channelName?: string;
}

export const PushTemplateSelectorBlock: React.FC<PushTemplateSelectorBlockProps> = ({
  selectedTemplate,
  onOpenModal,
  channelName,
}) => {
  return (
    <div className="border border-[#E2DCCE] rounded-xl bg-[#FAF8F3] p-4 shadow-3xs flex items-center justify-between gap-4 flex-wrap">
      {/* Left: Icon & Description */}
      <div className="flex items-center gap-3">
        <div
          className={`p-2 rounded-lg shrink-0 ${
            selectedTemplate
              ? "bg-[#593E1A] text-white shadow-3xs"
              : "bg-gray-100 text-gray-400 border border-gray-200"
          }`}
        >
          <FileText className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-gray-900">
              选择数据推送的模板
            </span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200 font-medium">
              必选配置
            </span>
          </div>
          <div className="text-[11.5px] text-gray-500 mt-0.5">
            {selectedTemplate ? (
              <span className="text-gray-700 flex items-center gap-1.5">
                <span>当前已选：</span>
                <strong className="text-[#593E1A] font-bold">
                  {selectedTemplate.name}
                </strong>
                <span className="text-[10.5px] text-gray-400">
                  （{selectedTemplate.tag}）
                </span>
              </span>
            ) : (
              <span className="text-amber-800 font-medium">
                默认未选择任何模板，请点击右侧「选择模板」按钮配置推送消息格式
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Button */}
      <div className="flex items-center gap-2.5">
        {selectedTemplate ? (
          <button
            type="button"
            onClick={onOpenModal}
            className="px-4 py-2 rounded-lg text-xs font-bold text-[#593E1A] bg-white hover:bg-[#F2DFBA]/40 border border-[#DCD5C9] transition shadow-3xs flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>更换模板</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenModal}
            className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-[#593E1A] hover:bg-[#463013] border border-[#593E1A] transition shadow-3xs flex items-center gap-1.5 cursor-pointer animate-pulse"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>选择模板</span>
          </button>
        )}
      </div>
    </div>
  );
};
