import React from "react";
import {
  Clock,
  Pencil,
  CheckCircle2,
  XCircle,
  Trash2,
  FileText,
  MessageCircle,
  Sparkles,
  Flame,
  BarChart2,
  Monitor,
  MessageSquarePlus,
  Activity,
  Loader2,
} from "lucide-react";
import { Topic } from "../../types/topic";
import { SummarySection } from "../topic-details/SummarySection";
import { TimelineSection } from "../topic-details/TimelineSection";
import { MediaSection } from "../topic-details/MediaSection";
import { SentimentSection } from "../topic-details/SentimentSection";
import { HotspotSection } from "../topic-details/HotspotSection";
import { TopicAllInfoView } from "../topic-details/TopicAllInfoView";
import { AiSummaryAssistantPanel } from "../topic-details/AiSummaryAssistantPanel";

interface TopicDetailViewProps {
  selectedTopic: Topic;
  detailSubMode: "propagation" | "all-info" | "comments";
  detailTab: string;
  currentAggStep: number;
  isAggregating: boolean;
  isAiPanelOpen: boolean;
  onBackToList: () => void;
  onChangeSubMode: (mode: "propagation" | "all-info" | "comments") => void;
  onTabClick: (tabId: string) => void;
  onEditTopic: () => void;
  onAttemptOpenTopic: () => void;
  onCloseTopic: () => void;
  onDeleteTopic: () => void;
  onConvertAiToHub?: () => void;
  hideAiStudio?: boolean;
  onToggleAiPanel: () => void;
  onStartAggregation: () => void;
  onStepComplete: (step: number) => void;
  onFinishAggregation: () => void;
  onOpenReportModal: () => void;
  onCopyEventDescription: (text?: string) => void;
  onShowToast: (msg: string) => void;
}

export const TopicDetailView: React.FC<TopicDetailViewProps> = ({
  selectedTopic,
  detailSubMode,
  detailTab,
  currentAggStep,
  isAggregating,
  isAiPanelOpen,
  onBackToList,
  onChangeSubMode,
  onTabClick,
  onEditTopic,
  onAttemptOpenTopic,
  onCloseTopic,
  onDeleteTopic,
  onConvertAiToHub,
  hideAiStudio = false,
  onToggleAiPanel,
  onStartAggregation,
  onStepComplete,
  onFinishAggregation,
  onOpenReportModal,
  onCopyEventDescription,
  onShowToast,
}) => {
  const [isCollectingComments, setIsCollectingComments] = React.useState(false);
  const [isFetchingHeat, setIsFetchingHeat] = React.useState(false);
  const [showConvertConfirm, setShowConvertConfirm] = React.useState(false);

  const handleCollectComments = () => {
    if (isCollectingComments) return;
    setIsCollectingComments(true);
    window.setTimeout(() => {
      setIsCollectingComments(false);
      onShowToast(`「${selectedTopic.name}」全网评论采集已完成`);
    }, 1800);
  };

  const handleFetchHeat = () => {
    if (isFetchingHeat) return;
    setIsFetchingHeat(true);
    window.setTimeout(() => {
      setIsFetchingHeat(false);
      onShowToast(`「${selectedTopic.name}」全网最新热度数据获取已完成`);
    }, 1800);
  };

  // 确保 body 和 html 均允许整页自然滚动（同时清除热更新可能残留的 overflow: hidden）
  React.useEffect(() => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    window.scrollTo(0, 0);
  }, [detailSubMode, selectedTopic.id]);

  // 随右侧鱼骨图步骤自动跟随滚动至对应分析模块
  // 垃圾清理时（第 3 步：step 7~8）定位到最上面的事件总览与事件概述（block: "start"）看数值实时变化
  React.useEffect(() => {
    // 垃圾清理阶段：定位到顶部事件总览和事件概述
    if (currentAggStep >= 7 && currentAggStep <= 8) {
      const summaryEl = document.getElementById("summary");
      if (summaryEl) {
        summaryEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    // 各步骤映射的精准模块 DOM ID（8 大主骨 34 项子任务）
    const stepTargetMap: Record<number, string> = {
      1: "summary",                       // 多元数据拉取采集汇总
      2: "step-target-summary-overview",  // 事件概述汇总
      3: "step-target-timeline-first",    // 数据抽样
      4: "step-target-timeline-first",    // 确认监测范围
      5: "step-target-timeline-first",    // 确认首发相关
      6: "step-target-timeline-first",    // 识别各平台首发时间
      9: "step-target-9",                 // 全量趋势分析
      10: "step-target-10",               // 增量趋势分析
      11: "step-target-11",               // 环节趋势分析
      12: "step-target-12",               // 平台分类分析
      13: "step-target-13",               // 来源统计
      14: "step-target-14",               // 属性分布
      15: "step-target-15",               // 倾向性分布
      16: "step-target-16",               // 倾向性分析
      17: "step-target-17",               // 活跃平台 Top 10
      18: "step-target-18",               // 活跃作者 Top 10
      19: "step-target-19",               // 重点媒体分布
      20: "step-target-20",               // 开始媒体观点分析
      21: "step-target-20",               // 确认分析目标范围
      22: "step-target-20",               // 开始提取媒体观点
      23: "step-target-20",               // 媒体观点提取完成
      24: "step-target-24",               // 开始网民观点分析
      25: "step-target-24",               // 分析采集目标
      26: "step-target-24",               // 开始评论采集
      27: "step-target-24",               // 评论入库归档
      28: "step-target-24",               // 开始提取网民观点
      29: "step-target-24",               // 网民观点提取完成
      30: "step-target-30",               // 评论分布分析
      31: "step-target-31",               // 评论情感分析
      32: "step-target-32",               // 转发量排名分析
      33: "step-target-33",               // 全网热榜分布
      34: "step-target-34",               // 全网热词分析排名
    };

    const targetId = stepTargetMap[currentAggStep];
    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    }
  }, [currentAggStep]);

  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = React.useState(false);

  const isTopicOpen = selectedTopic.status === "updating";
  const isAllInfoOrComments =
    detailSubMode === "all-info" || detailSubMode === "comments";

  const hasRightDockOpen = isAiPanelOpen || (isAllInfoOrComments && isFilterDrawerOpen);

  const breadcrumbCurrentLabel =
    isAllInfoOrComments && detailSubMode === "all-info"
      ? "全部信息"
      : isAllInfoOrComments && detailSubMode === "comments"
        ? "评论信息"
        : "传播分析";

  return (
    <div className="w-full min-h-[calc(100vh-108px)] flex flex-row items-start bg-[#F8F6F0] relative">
      {/* 左侧主区域：随整个窗口自然滚动（系统 logo 栏与导航栏一并向上滚动） */}
      <div
        id="topic-detail-scroll-container"
        className="flex-1 min-w-0 transition-all duration-200"
      >
        <div className="w-full px-4 pt-3 pb-10 flex flex-col gap-3 select-none">
          {/* 第 1 行：左（面包屑 话题汇总 / 当前视图） + 右（汇总区间胶囊） */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[13px] font-sans">
              <button
                type="button"
                onClick={onBackToList}
                className="text-gray-500 hover:text-[#8C6B39] hover:underline font-medium transition-colors cursor-pointer"
              >
                话题汇总
              </button>
              <span className="text-gray-400">/</span>
              <span className="text-[#2C2218] font-semibold">{breadcrumbCurrentLabel}</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFE7DB]/90 border border-[#E5D9C5] text-[12px] text-[#6A471C] font-sans">
              <Clock className="w-3.5 h-3.5 text-[#8C6B39] shrink-0" />
              <span className="font-medium">汇总区间：</span>
              <span className="font-mono tabular-nums text-[#593E1A]">
                {selectedTopic.startDate} 00:00:00 - {selectedTopic.endDate} 00:00:00
              </span>
            </div>
          </div>

          {/* 第 2 行（统一头部栏：传播分析 / 全部信息 / 评论信息完全一致） */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 flex-wrap min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#EFE7DB] border border-[#E3D5BF] flex items-center justify-center text-[#7A5424] shrink-0">
                <FileText className="w-4 h-4" />
              </div>

              <h2 className="font-bold text-[18px] text-[#2C2218] tracking-tight truncate max-w-[340px]">
                {selectedTopic.name === "XI_AN" || selectedTopic.name === "西安"
                  ? "西安"
                  : selectedTopic.name}
              </h2>

              {isTopicOpen ? (
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 font-semibold text-[11.5px] px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  更新中
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-[#EFE7DB] text-[#9A7B56] font-medium text-[11.5px] px-2.5 py-0.5 rounded-full border border-[#E3D6C3] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B49570]" />
                  已关闭
                </span>
              )}

              <span className="h-4 w-px bg-[#DED5C6] mx-0.5 hidden sm:inline-block" />

              {/* 图标化快捷管理按钮（传播分析 / 全部信息 / 评论信息位置与图标完全一致） */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onEditTopic}
                  title="编辑话题"
                  className="p-1.5 rounded-md text-[#7B6B58] hover:text-[#593E1A] hover:bg-[#EFE7DB]/80 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                {!isTopicOpen ? (
                  <button
                    type="button"
                    onClick={onAttemptOpenTopic}
                    title="开启汇总"
                    className="p-1.5 rounded-md text-[#7B6B58] hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onCloseTopic}
                    title="关闭汇总"
                    className="p-1.5 rounded-md text-[#7B6B58] hover:text-[#593E1A] hover:bg-[#EFE7DB]/80 transition-colors cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDeleteTopic}
                  title="删除话题"
                  className="p-1.5 rounded-md text-[#D9534F] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onShowToast(`正在跳转「${selectedTopic.name}」可视化大屏...`)
                  }
                  title="跳转大屏"
                  className="p-1.5 rounded-md text-[#593E1A] hover:text-[#342411] hover:bg-[#EFE7DB]/80 transition-colors cursor-pointer"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 右侧靠右操作按钮组：传播分析 | 全部信息 | (AI分析显示一键汇总，否则显示评论信息/采集评论/获取热度) | 事件报告 | 数解Aistudio */}
            <div className="flex items-center justify-end gap-2 flex-wrap shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => onChangeSubMode("propagation")}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  !isAllInfoOrComments
                    ? "bg-[#5C3B1E] hover:bg-[#472D16] text-white shadow-xs"
                    : "border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-[#593E1A]"
                }`}
              >
                <BarChart2 className={`w-3.5 h-3.5 ${!isAllInfoOrComments ? "text-white" : "text-[#8C6B39]"}`} />
                <span>传播分析</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeSubMode("all-info")}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  detailSubMode === "all-info"
                    ? "bg-[#5C3B1E] hover:bg-[#472D16] text-white shadow-xs"
                    : "border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-[#593E1A]"
                }`}
              >
                <FileText
                  className={`w-3.5 h-3.5 ${
                    detailSubMode === "all-info" ? "text-white" : "text-[#8C6B39]"
                  }`}
                />
                <span>全部信息</span>
              </button>

              {selectedTopic.isPropagation ? (
                onConvertAiToHub && (
                  <button
                    type="button"
                    onClick={() => setShowConvertConfirm(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md bg-[#8C6B39] hover:bg-[#72542B] text-white transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>一键汇总</span>
                  </button>
                )
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onChangeSubMode("comments")}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      detailSubMode === "comments"
                        ? "bg-[#5C3B1E] hover:bg-[#472D16] text-white shadow-xs"
                        : "border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-[#593E1A]"
                    }`}
                  >
                    <MessageCircle
                      className={`w-3.5 h-3.5 ${
                        detailSubMode === "comments" ? "text-white" : "text-[#8C6B39]"
                      }`}
                    />
                    <span>评论信息</span>
                  </button>

                  <button
                    type="button"
                    disabled={isCollectingComments}
                    onClick={handleCollectComments}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-[#E2DCCE] bg-white text-[#593E1A] transition-colors whitespace-nowrap ${
                      isCollectingComments
                        ? "opacity-80 cursor-wait bg-[#FAF7F0]"
                        : "hover:bg-[#FAF7F0] cursor-pointer"
                    }`}
                  >
                    {isCollectingComments ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#8C6B39] animate-spin" />
                    ) : (
                      <MessageSquarePlus className="w-3.5 h-3.5 text-[#8C6B39]" />
                    )}
                    <span>采集评论</span>
                  </button>

                  <button
                    type="button"
                    disabled={isFetchingHeat}
                    onClick={handleFetchHeat}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-[#E2DCCE] bg-white text-[#593E1A] transition-colors whitespace-nowrap ${
                      isFetchingHeat
                        ? "opacity-80 cursor-wait bg-[#FAF7F0]"
                        : "hover:bg-[#FAF7F0] cursor-pointer"
                    }`}
                  >
                    {isFetchingHeat ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#8C6B39] animate-spin" />
                    ) : (
                      <Activity className="w-3.5 h-3.5 text-[#8C6B39]" />
                    )}
                    <span>获取热度</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onOpenReportModal}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-[#593E1A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5 text-[#8C6B39]" />
                <span>事件报告</span>
              </button>

              {!hideAiStudio && (
                <button
                  type="button"
                  onClick={onToggleAiPanel}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md transition-all cursor-pointer shadow-xs whitespace-nowrap ${
                    isAiPanelOpen
                      ? "bg-[#0891B2] text-white"
                      : "bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0E7490] border border-[#BAE6FD]"
                  }`}
                  title="在右侧展开/收起 数解Aistudio"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isAiPanelOpen ? "text-amber-300" : "text-[#0891B2]"}`} />
                  <span>数解Aistudio</span>
                  {currentAggStep <= 34 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* 第 3 行：内容区（传播分析 / 全部信息 / 评论信息全部保持完全相同的居中宽度） */}
          {isAllInfoOrComments ? (
            <TopicAllInfoView
              selectedTopic={selectedTopic}
              activeSubMode={detailSubMode}
              onChangeSubMode={onChangeSubMode}
              onBackToList={onBackToList}
              onSwitchToPropagation={() => onChangeSubMode("propagation")}
              onEditTopic={onEditTopic}
              onOpenCloseTopic={() => {
                if (!isTopicOpen) {
                  onAttemptOpenTopic();
                } else {
                  onCloseTopic();
                }
              }}
              onDeleteTopic={onDeleteTopic}
              onConvertToHub={() => {}}
              onOpenReportModal={onOpenReportModal}
              onOpenAiStudio={onToggleAiPanel}
              onFilterDrawerOpenChange={setIsFilterDrawerOpen}
              hideHeader={true}
            />
          ) : (
            <div className="bg-white rounded-xl flex flex-col md:flex-row items-start">
              {/* 左侧极简时间轴样式大纲目录（页面往下滚动时牢固吸顶固定在左上角） */}
              <aside className="w-full md:w-[138px] lg:w-[152px] shrink-0 px-3 py-4 md:py-6 md:sticky md:top-3 md:self-start z-10 bg-white md:rounded-tl-xl">
                <nav
                  aria-label="报告目录"
                  className="flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-visible relative"
                >
                  {/* 桌面端竖向连接线 */}
                  <div className="hidden md:block absolute left-[11px] top-3 bottom-3 w-px bg-[#E5DDD0]" />

                  {[
                    { id: "summary", label: "事件概览", unlockStep: 1 },
                    { id: "脉络", label: "传播脉络", unlockStep: 3 },
                    { id: "媒体", label: "媒体分析", unlockStep: 12 },
                    ...(!selectedTopic.isPropagation
                      ? [{ id: "情感", label: "观点分析", unlockStep: 20 }]
                      : []),
                    { id: "热点", label: "热点分析", unlockStep: 33 },
                  ].map((tab) => {
                    const isUnlocked = currentAggStep >= tab.unlockStep;
                    const isActive = detailTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          if (!isUnlocked) {
                            onShowToast(`【${tab.label}】将在鱼骨图对应分析阶段解锁呈现`);
                            return;
                          }
                          onTabClick(tab.id);
                        }}
                        className={`relative shrink-0 md:w-full text-left pl-2 md:pl-7 pr-2.5 py-2 rounded-md transition-colors flex items-center gap-2 font-sans cursor-pointer whitespace-nowrap ${
                          !isUnlocked
                            ? "opacity-45 text-gray-400 cursor-not-allowed"
                            : isActive
                              ? "text-[#5C3B1E] font-bold bg-[#FAF6EE]/80 md:bg-transparent"
                              : "text-gray-600 hover:text-[#2C2218] font-medium"
                        }`}
                      >
                        {/* 桌面端左侧圆点（激活态为空心棕圆点，与图2一致） */}
                        <span
                          className={`hidden md:block absolute left-[7.5px] top-1/2 -translate-y-1/2 rounded-full transition-all ${
                            isActive
                              ? "w-2 h-2 bg-white border-2 border-[#7A5424]"
                              : "w-1.5 h-1.5 left-[8.5px] bg-[#D5C9B6]"
                          }`}
                        />
                        <span className="text-[13px] tracking-wide">{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* 右侧主报告内容区 */}
              <div
                className="flex-1 min-w-0 w-full p-4 sm:p-5 md:pl-2 md:pr-6 md:py-5 flex flex-col gap-6 scroll-smooth"
                id="detail-dashboard-container"
              >
                <SummarySection
                  onCopyDesc={onCopyEventDescription}
                  currentStep={currentAggStep}
                  topicName={selectedTopic.name}
                  startDate={selectedTopic.startDate}
                  endDate={selectedTopic.endDate}
                />
                <TimelineSection currentStep={currentAggStep} />
                <MediaSection currentStep={currentAggStep} />
                {!selectedTopic.isPropagation && (
                  <SentimentSection currentStep={currentAggStep} />
                )}
                <HotspotSection currentStep={currentAggStep} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 右侧停靠插槽：用于「全部信息 -> 更多筛选」抽屉从右侧外推填充右侧空白，不挤压中间列表 */}
      <div id="topic-right-drawer-portal" className="contents" />

      {/* 右侧：数解Aistudio（宽屏吸顶固定在视口右侧；小屏右侧抽屉） */}
      {!hideAiStudio && isAiPanelOpen && (
        <div className="fixed top-0 right-0 bottom-0 xl:sticky xl:top-0 xl:h-screen xl:shrink-0 z-40 flex shadow-[-12px_0_36px_rgba(15,23,42,0.12)] xl:shadow-[-4px_0_20px_rgba(15,23,42,0.06)] animate-in slide-in-from-right duration-200">
          <AiSummaryAssistantPanel
            topic={selectedTopic}
            currentStep={currentAggStep}
            isAggregating={isAggregating}
            onStepComplete={onStepComplete}
            onFinishAggregation={onFinishAggregation}
            onToggleCollapse={onToggleAiPanel}
          />
        </div>
      )}
      {/* 一键汇总转为自建汇总确认弹窗 */}
      {showConvertConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setShowConvertConfirm(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-xl border border-[#EAE5DC] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#EFEBE4] flex items-center justify-between">
              <div className="flex items-center gap-2 text-[15px] font-bold text-[#342411]">
                <Sparkles className="w-4 h-4 text-[#8C6B39]" />
                <span>确认转为话题汇总</span>
              </div>
              <button
                type="button"
                onClick={() => setShowConvertConfirm(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-4 text-[13px] text-gray-600 leading-relaxed">
              <p>
                确定将当前 AI 分析话题 <span className="font-semibold text-[#342411]">「{selectedTopic.name}」</span> 转为自建话题汇总吗？
              </p>
            </div>
            <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-[#EFEBE4] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowConvertConfirm(false)}
                className="px-4 py-1.5 rounded-md border border-[#DED5C6] bg-white hover:bg-[#FAF7F0] text-xs font-medium text-[#593E1A] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConvertConfirm(false);
                  onConvertAiToHub?.();
                }}
                className="px-4 py-1.5 rounded-md bg-[#5C3B1E] hover:bg-[#472D16] text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                确认转为自建汇总
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
