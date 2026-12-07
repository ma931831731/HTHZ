import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Sparkles,
  Send,
  Loader2,
  CheckCircle2,
  ChevronRight,
  Check,
  Bot,
  User,
  Activity,
  ArrowDown,
  Clock,
} from "lucide-react";
import { Topic } from "../../types/topic";
import {
  WORKFLOW_MAJOR_BONES,
  ALL_WORKFLOW_SUB_TASKS,
  TOTAL_WORKFLOW_STEPS,
} from "./TopicWorkflowSteps";
import { AiStudioDrawerModal } from "./AiStudioDrawerModal";

interface UserQaMessage {
  id: string;
  sender: "user" | "ai";
  content: string;
  time: string;
}

interface AiSummaryAssistantPanelProps {
  topic: Topic;
  currentStep: number;
  isAggregating: boolean;
  onStepComplete?: (step: number) => void;
  onFinishAggregation?: () => void;
  onToggleCollapse?: () => void;
}

export const AiSummaryAssistantPanel: React.FC<AiSummaryAssistantPanelProps> = ({
  topic,
  currentStep,
  isAggregating,
  onStepComplete,
  onFinishAggregation,
  onToggleCollapse,
}) => {
  const [inputQuestion, setInputQuestion] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [qaMessages, setQaMessages] = useState<UserQaMessage[]>([]);
  const [isAiStudioDrawerOpen, setIsAiStudioDrawerOpen] = useState(false);

  const fishboneScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const TOTAL_STEPS = TOTAL_WORKFLOW_STEPS; // 31 步
  const isCompleted = currentStep > TOTAL_STEPS;
  const progressPercent = Math.min(100, Math.round(((Math.min(currentStep - 1, TOTAL_STEPS)) / TOTAL_STEPS) * 100));

  // 1. 本地断点续跑：用户关闭页面再次进来时，从上次断点继续执行
  useEffect(() => {
    const storageKey = `diting_topic_agg_state_${topic.id}`;
    let savedStep = 1;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed.currentStep === "number") {
          savedStep = Math.max(1, Math.min(TOTAL_STEPS + 1, parsed.currentStep));
        }
      }
    } catch {}

    if (savedStep > currentStep && onStepComplete) {
      onStepComplete(savedStep);
    }
  }, [topic.id]);

  // 2. 自动汇总定时器：每个子步骤 5~6s 依次执行
  useEffect(() => {
    if (currentStep > TOTAL_STEPS) {
      try {
        localStorage.setItem(
          `diting_topic_agg_state_${topic.id}`,
          JSON.stringify({ topicId: topic.id, currentStep: TOTAL_STEPS + 1, isCompleted: true })
        );
      } catch {}
      return;
    }

    const timer = setTimeout(() => {
      const nextStep = currentStep + 1;
      try {
        localStorage.setItem(
          `diting_topic_agg_state_${topic.id}`,
          JSON.stringify({
            topicId: topic.id,
            currentStep: nextStep,
            isCompleted: nextStep > TOTAL_STEPS,
          })
        );
      } catch {}

      if (onStepComplete) {
        onStepComplete(nextStep);
      }
      if (nextStep > TOTAL_STEPS && onFinishAggregation) {
        onFinishAggregation();
      }
    }, 5500);

    return () => clearTimeout(timer);
  }, [currentStep, topic.id, onStepComplete, onFinishAggregation]);

  // 当任务推进时，自动平滑跟随正在进行的节点
  useEffect(() => {
    if (fishboneScrollRef.current && !isCompleted) {
      const activeEl = fishboneScrollRef.current.querySelector(".is-active-step");
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [currentStep, isCompleted]);

  const handleSendQuestion = (questionToSend?: string) => {
    const q = (questionToSend || inputQuestion).trim();
    if (!q || !isCompleted || isReplying) return;

    const userMsg: UserQaMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      content: q,
      time: new Date().toLocaleTimeString().slice(0, 5),
    };

    setQaMessages((prev) => [...prev, userMsg]);
    setInputQuestion("");
    setIsReplying(true);

    setTimeout(() => {
      let replyContent = "";
      const lower = q.toLowerCase();

      if (lower.includes("观点") || lower.includes("媒体") || lower.includes("态度")) {
        replyContent = `基于当前话题全网 263,603 条数据与观点聚类，主要媒体观点分布如下：\n\n1. 【权威发声】“推进老旧管网改造保障群众用水安全”——压实属地责任，确保底线安全；\n2. 【舆论监督】“依法严肃追究违规截留与侵占责任”——全面公开整改细节；\n3. 【行业反思】“健全长效治理机制，让民生工程真正惠及群众”。\n\n对应左侧已保留观点名称、对应媒体数与所处阶段，并支持切换历史快照查看演化对比。`;
      } else if (lower.includes("趋势") || lower.includes("数据") || lower.includes("走势")) {
        replyContent = `【事件趋势与数据研判】：\n• 全网信息总量达 263,603 条，在 2026-05-22 达到单日传播峰值（3,968 条）；\n• 平台分布中，短视频（抖音、快手）与社交媒体（微博）占总传播量的 78.4%；\n• 经垃圾清理与去重降噪后，有效数据可信度达 98.7%。`;
      } else {
        replyContent = `【数解Aistudio 综合深度研判】\n围绕您提出的「${q}」，已对全网 8 大步骤全部 ${TOTAL_STEPS} 项工作流数据进行交叉穿透分析：\n\n1. 核心态势：事件经过数据汇总、首发定位、垃圾清理、趋势及媒体观点分析，目前进入长效常态化治理阶段；\n2. 情绪特征：中立 45%、积极 22%、消极 33%，理性跟进与积极反馈逐步回升；\n3. 预警建议：紧密跟踪网民对整改通报的反馈，防止次生舆情产生。`;
      }

      const aiMsg: UserQaMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        content: replyContent,
        time: new Date().toLocaleTimeString().slice(0, 5),
      };

      setQaMessages((prev) => [...prev, aiMsg]);
      setIsReplying(false);
    }, 1200);
  };

  // 获取某个子任务的状态：completed | current | pending
  const getSubTaskState = (taskGlobalId: number): "completed" | "current" | "pending" => {
    if (currentStep >= TOTAL_STEPS) return "completed";
    if (currentStep > taskGlobalId) return "completed";
    if (currentStep === taskGlobalId) return "current";
    return "pending";
  };

  return (
    <div className="w-[420px] xl:w-[440px] 2xl:w-[460px] shrink-0 border-l border-[#DCE5EA] bg-white flex flex-col h-full max-h-full min-h-0 z-20 shadow-[-6px_0_24px_rgba(0,0,0,0.04)] select-none overflow-hidden">
      {/* 1. 顶部 Header（展示一行：数解Aistudio 标题 + 跳过等待 + 收起推拉把手） */}
      <div className="px-4 py-3 border-b border-[#E2EAF0] bg-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#0891B2]" />
          <span className="font-bold text-[14.5px] text-[#1E293B] tracking-tight">数解Aistudio</span>
        </div>

        {/* 右侧：收起侧栏推拉把手 */}
        <div className="flex items-center gap-2">
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1 rounded text-gray-400 hover:text-[#0E7490] hover:bg-[#E6F4F7] transition-colors cursor-pointer"
              title="推回并收起数解Aistudio"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. 垂直石川鱼骨图：从上到下直接拉满至输入框上方，去掉底部的分析执行流，箭头朝下，最底部有完成节点 */}
      <div
        ref={fishboneScrollRef}
        className="flex-1 min-h-0 overflow-y-auto p-3.5 bg-[#FAFDFE] flex flex-col gap-3 scrollbar-thin"
      >
        {/* 垂直中轴主脊骨（中央贯穿向下）+ 左右交替 9 根主骨与细分子任务 */}
        <div className="relative flex flex-col gap-4 pb-2">
          {/* 贯穿中央垂直主脊梁骨 (Central Spine with downward directional pulse) */}
          <div className="absolute left-1/2 top-2 bottom-12 -translate-x-1/2 w-1.5 bg-[#E2EAF0] rounded-full z-0 overflow-hidden">
            <div
              className="w-full bg-gradient-to-b from-[#10B981] via-[#0891B2] to-[#06B6D4] rounded-full transition-all duration-500 relative"
              style={{ height: `${progressPercent}%` }}
            >
              {/* 向下的动态脉冲光点 */}
              {!isCompleted && (
                <div className="absolute bottom-0 left-0 right-0 h-4 bg-white/80 animate-pulse rounded-full" />
              )}
            </div>
          </div>

          {/* 9 根主骨左右交替排布（鱼骨拓扑架构） */}
          {WORKFLOW_MAJOR_BONES.map((bone, idx) => {
            const isLeft = idx % 2 === 0;
            const isBoneDone = currentStep > bone.endStep || isCompleted;
            const isBoneCurrent = currentStep >= bone.startStep && currentStep <= bone.endStep && !isCompleted;

            return (
              <div
                key={bone.id}
                className={`relative flex items-center z-10 ${
                  isLeft ? "flex-row pr-[50%]" : "flex-row-reverse pl-[50%]"
                } ${isBoneCurrent ? "is-active-step" : ""}`}
              >
                {/* 主骨任务卡片（紧凑轻盈，左右分布） */}
                <div
                  className={`flex-1 rounded-xl border p-2.5 text-xs transition-all ${
                    isBoneDone
                      ? "bg-emerald-50/70 border-emerald-200/90 shadow-3xs"
                      : isBoneCurrent
                        ? "bg-white border-[#0891B2] shadow-sm ring-2 ring-cyan-100"
                        : "bg-white/85 border-gray-200 opacity-75"
                  }`}
                >
                  {/* 主骨标题栏（名称 + 状态） */}
                  <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#E2EAF0]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isBoneDone
                            ? "bg-emerald-500"
                            : isBoneCurrent
                              ? "bg-[#0891B2] animate-ping"
                              : "bg-gray-300"
                        }`}
                      />
                      <span className="font-bold text-[#1E293B] text-[12.5px] truncate">{bone.name}</span>
                    </div>

                    {/* 主骨状态：正在进行时显示转圈图标 + “分析中”字样 */}
                    <div className="shrink-0 flex items-center gap-1">
                      {isBoneDone ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-100/90 px-1.5 py-0.5 rounded font-medium">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>已完成</span>
                        </span>
                      ) : isBoneCurrent ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#0891B2] bg-cyan-100/90 px-1.5 py-0.5 rounded font-semibold border border-cyan-200 animate-pulse">
                          <Loader2 className="w-3 h-3 text-[#0891B2] animate-spin" />
                          <span>分析中</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded font-normal">
                          <span>○ 未分析</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 子任务节点垂直排列：每一步后带状态，进行时显示转圈图标 + “分析中”字样 */}
                  <div className="flex flex-col gap-1.5">
                    {bone.subTasks.map((taskName, tIdx) => {
                      const taskGlobalId = bone.startStep + tIdx;
                      const taskState = getSubTaskState(taskGlobalId);
                      const isTaskCurrent = taskState === "current";

                      return (
                        <div
                          key={tIdx}
                          className={`flex items-center justify-between px-2 py-1 rounded-md text-[11px] transition-all ${
                            taskState === "completed"
                              ? "bg-white text-emerald-800 border border-emerald-100/80 shadow-3xs"
                              : isTaskCurrent
                                ? "bg-cyan-50 text-[#0E7490] border border-cyan-300 font-semibold shadow-2xs ring-1 ring-cyan-200"
                                : "text-gray-400 bg-gray-50/60 border border-gray-100"
                          }`}
                        >
                          <span className="truncate pr-1">{taskName}</span>

                          {/* 任务状态指示：每一步后带转圈图标和“分析中”字样 */}
                          <div className="shrink-0 flex items-center gap-1 font-mono">
                            {taskState === "completed" ? (
                              <span className="inline-flex items-center gap-0.5 text-emerald-600 text-[10px]">
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>已完成</span>
                              </span>
                            ) : isTaskCurrent ? (
                              <span className="inline-flex items-center gap-1 text-[#0891B2] text-[10px] font-bold">
                                <Loader2 className="w-3 h-3 text-[#0891B2] animate-spin" />
                                <span>分析中</span>
                              </span>
                            ) : (
                              <span className="text-gray-300 text-[10px]">○ 未分析</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 连接至中央脊骨的鱼肋骨斜向支架连线 (从主脊骨分支出斜向连线，线条在边缘绝不遮挡文字) */}
                <div
                  className={`w-6 h-6 border-b-2 shrink-0 self-center transition-colors relative flex items-center ${
                    isLeft ? "border-r-2 rounded-br-lg ml-0.5" : "border-l-2 rounded-bl-lg mr-0.5"
                  } ${
                    isBoneDone
                      ? "border-emerald-500"
                      : isBoneCurrent
                        ? "border-[#0891B2] animate-pulse"
                        : "border-gray-300"
                  }`}
                >
                  {/* 中轴交汇处的脊椎节点骨环 (Vertebra Ring Node) */}
                  <div
                    className={`absolute ${
                      isLeft ? "-right-2.5" : "-left-2.5"
                    } -bottom-1.5 w-3 h-3 rounded-full border-2 bg-white flex items-center justify-center transition-all ${
                      isBoneDone
                        ? "border-emerald-500 bg-emerald-50"
                        : isBoneCurrent
                          ? "border-[#0891B2] bg-cyan-50 ring-2 ring-cyan-200 animate-pulse"
                          : "border-gray-300 bg-gray-100"
                    }`}
                  >
                    <span
                      className={`w-1 h-1 rounded-full ${
                        isBoneDone
                          ? "bg-emerald-500"
                          : isBoneCurrent
                            ? "bg-[#0891B2]"
                            : "bg-gray-300"
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })}

          {/* 底部完成节点 (Complete Node: 箭头朝下，往到最下面的时候，有一个完成的节点) */}
          <div className="relative z-10 flex flex-col items-center justify-center pt-2 pb-1">
            <div className="flex flex-col items-center">
              {/* 向下指引小箭头 */}
              <div
                className={`w-6 h-6 flex items-center justify-center transition-colors ${
                  isCompleted ? "text-emerald-600" : "text-[#0891B2]"
                }`}
              >
                <ArrowDown className="w-4 h-4 animate-bounce" />
              </div>

              {/* 完成节点卡片：未完成时为灰色；完成时只保留“分析汇总已全部完成” */}
              <div
                className={`w-full max-w-[400px] rounded-xl border p-3 flex items-center justify-between gap-3 transition-all ${
                  isCompleted
                    ? "bg-gradient-to-r from-emerald-50 via-teal-50 to-white border-emerald-300 shadow-sm"
                    : "bg-gray-100 border-gray-200 text-gray-400 opacity-60"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isCompleted
                        ? "bg-emerald-500 text-white shadow-2xs"
                        : "bg-gray-200 text-gray-400"
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span
                      className={`text-[13px] font-bold ${
                        isCompleted ? "text-emerald-900" : "text-gray-400"
                      }`}
                    >
                      分析汇总已全部完成
                    </span>
                  </div>
                </div>

                {!isCompleted && (
                  <div className="shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-400 text-[11px] font-medium border border-gray-300/60">
                      未完成
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 问答对话消息流（汇总完成后在输入框上方展开） */}
        {qaMessages.length > 0 && (
          <div className="flex flex-col gap-2.5 pt-2 border-t border-[#E2EAF0]">
            <div className="text-[11px] font-bold text-gray-600 flex items-center gap-1">
              <Bot className="w-3.5 h-3.5 text-[#0891B2]" />
              <span>全网数据交互问答记录</span>
            </div>
            {qaMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-1 ${msg.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div className="flex items-center gap-1.5 text-[10.5px] text-gray-400">
                  {msg.sender === "user" ? (
                    <>
                      <span>您</span>
                      <User className="w-3 h-3 text-gray-500" />
                    </>
                  ) : (
                    <>
                      <Bot className="w-3 h-3 text-[#0891B2]" />
                      <span className="font-semibold text-gray-700">数解Aistudio 研判助手</span>
                    </>
                  )}
                  <span>{msg.time}</span>
                </div>
                <div
                  className={`p-3 rounded-xl text-xs leading-relaxed max-w-[90%] whitespace-pre-wrap ${
                    msg.sender === "user"
                      ? "bg-[#0891B2] text-white shadow-2xs rounded-tr-none"
                      : "bg-white border border-[#D8E6ED] text-gray-800 shadow-2xs rounded-tl-none"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        )}

        {isReplying && (
          <div className="flex items-center gap-2 text-xs text-gray-500 p-2 bg-white rounded-lg border border-[#E2EAF0] shadow-3xs w-fit">
            <Loader2 className="w-3.5 h-3.5 text-[#0891B2] animate-spin" />
            <span>数解Aistudio 正在深度研判全网数据并组织回复...</span>
          </div>
        )}
      </div>

      {/* 3. 底部「数解Aistudio分析」操作按钮（点击从右侧推入占 70% 宽度的数解 AI Studio 对话窗口） */}
      <div className="p-3 border-t border-[#E2EAF0] bg-white shrink-0">
        <button
          type="button"
          onClick={() => setIsAiStudioDrawerOpen(true)}
          className="w-full h-10 rounded-xl text-[13.5px] font-semibold flex items-center justify-center gap-2 transition-all shadow-xs bg-gradient-to-r from-[#0891B2] to-[#0E7490] hover:from-[#0E7490] hover:to-[#155E75] text-white cursor-pointer active:scale-[0.99]"
        >
          <Sparkles className="w-4 h-4" />
          <span>数解Aistudio分析</span>
        </button>
      </div>

      {/* 数解 AI Studio 70% 右侧滑出对话抽屉 */}
      <AiStudioDrawerModal
        isOpen={isAiStudioDrawerOpen}
        onClose={() => setIsAiStudioDrawerOpen(false)}
        topicName={topic.name}
      />
    </div>
  );
};
