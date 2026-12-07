import React, { useEffect, useState } from "react";
import { Sparkles, X, ArrowRight, FileText, Loader2, CheckCircle2 } from "lucide-react";
import { Article, Topic } from "../../types";
import { initialTopics } from "../../data";
import { TopicCreateView } from "../TopicCreateView";
import { useToast } from "../common/Toast";

export interface AiAnalysisFromArticleModalProps {
  article: Article | null;
  onClose: () => void;
}

const EXTRACT_STEPS = [
  "正在解析事件核心主体与内容...",
  "正在提取话题名称与事件关键词组...",
  "正在智能推导开始与结束时间...",
];

export const AiAnalysisFromArticleModal: React.FC<
  AiAnalysisFromArticleModalProps
> = ({ article, onClose }) => {
  const { success } = useToast();
  const [stage, setStage] = useState<"confirm" | "loading" | "config">("confirm");
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);

  useEffect(() => {
    if (article) {
      setStage("confirm");
      setLoadingStepIdx(0);
    }
  }, [article?.id]);

  useEffect(() => {
    if (stage !== "loading") return;
    setLoadingStepIdx(0);
    const t1 = window.setTimeout(() => setLoadingStepIdx(1), 420);
    const t2 = window.setTimeout(() => setLoadingStepIdx(2), 840);
    const t3 = window.setTimeout(() => setStage("config"), 1300);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [stage]);

  if (!article) return null;

  const handleTopicCreated = (newTopic: Topic) => {
    const aiTopic: Topic = {
      ...newTopic,
      status: "updating",
      isPropagation: true,
    };

    try {
      const savedRaw = localStorage.getItem("diting_topics_list_v1");
      const currentList: Topic[] = savedRaw ? JSON.parse(savedRaw) : initialTopics;
      const deduped = currentList.filter((t) => t.id !== aiTopic.id);
      localStorage.setItem(
        "diting_topics_list_v1",
        JSON.stringify([aiTopic, ...deduped])
      );
    } catch {}

    success("创建AI分析成功", "可在话题汇总菜单查看");
    onClose();
  };

  // 第一步：点击 AI 分析后的引导提示弹窗
  if (stage === "confirm") {
    return (
      <div
        className="fixed inset-0 z-[260] bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[480px] bg-white rounded-xl border border-[#E2DCCE] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#EFEAE0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#FAF3E4] border border-[#E5D5B7] flex items-center justify-center text-[#8C6B39]">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-[15px] font-bold text-[#2C2218]">AI分析</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
              aria-label="关闭弹窗"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 flex flex-col gap-3.5">
            <p className="text-[14px] text-[#2C2218] font-medium leading-relaxed">
              可对当前的数据建立AI分析，统计查看相关事件热度。
            </p>

            <div className="rounded-lg border border-[#ECE6DB] bg-[#FAF9F5] p-3.5 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[11.5px] text-gray-500">
                <FileText className="w-3.5 h-3.5 text-[#8C6B39] shrink-0" />
                <span className="font-medium text-[#6A471C] truncate">
                  {article.publisher || "全网来源"}
                </span>
                <span>·</span>
                <span className="font-mono tabular-nums shrink-0">
                  {article.timestamp}
                </span>
              </div>
              <div className="text-[13px] font-bold text-[#2C2218] leading-snug line-clamp-2">
                {article.title}
              </div>
              {article.snippet && (
                <p className="text-[12px] text-gray-500 leading-relaxed line-clamp-2">
                  {article.snippet}
                </p>
              )}
            </div>
          </div>

          <div className="px-5 py-3 bg-[#FCFBF8] border-t border-[#EFEAE0] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-md border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-gray-700 text-[13px] font-medium cursor-pointer transition-colors"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => setStage("loading")}
              className="px-4 py-1.5 rounded-md bg-[#593E1A] hover:bg-[#3E2A11] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>开始分析</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 第二步：AI 加载提取动画（提取话题名称、关键词组、开始时间、结束时间）
  if (stage === "loading") {
    return (
      <div className="fixed inset-0 z-[260] bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4">
        <div className="w-full max-w-[440px] bg-white rounded-xl border border-[#E2DCCE] shadow-2xl p-6 flex flex-col items-center text-center gap-4 animate-in fade-in zoom-in-95 duration-150">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF3E4] border border-[#E5D5B7] flex items-center justify-center text-[#8C6B39]">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-[#2C2218]">
              AI 正在智能提取分析规则
            </h3>
            <p className="text-xs text-gray-500 mt-1 line-clamp-1">
              {article.title}
            </p>
          </div>
          <div className="w-full space-y-2 text-left bg-[#FAF9F5] border border-[#ECE6DB] rounded-lg p-3.5">
            {EXTRACT_STEPS.map((step, idx) => {
              const done = idx < loadingStepIdx;
              const active = idx === loadingStepIdx;
              return (
                <div
                  key={step}
                  className={`flex items-center gap-2 text-xs transition-colors ${
                    done
                      ? "text-[#2E7D5B] font-medium"
                      : active
                        ? "text-[#5C2B1D] font-semibold"
                        : "text-gray-400"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#2E7D5B]" />
                  ) : active ? (
                    <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin text-[#8C6B39]" />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded-full border border-gray-300 shrink-0 inline-block" />
                  )}
                  <span>{step}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 第三步：AI 分析创建配置弹窗（无预览功能，仅保留规则字段与取消/开始分析）
  return (
    <div
      className="fixed inset-0 z-[260] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[94vw] max-w-[680px] h-[86vh] max-h-[86vh] bg-white rounded-xl border border-[#E2DCCE] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="px-5 py-3 bg-[#FCFBF8] border-b border-[#E2DCCE] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#FAF3E4] border border-[#E5D5B7] flex items-center justify-center text-[#8C6B39] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-[15px] font-bold text-[#2C2218] shrink-0">
              创建 AI 分析
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer shrink-0"
            aria-label="关闭弹窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <TopicCreateView
            onBack={onClose}
            mode="create"
            isModal
            hideAiInput
            hidePreview
            submitLabelOverride="开始分析"
            sourceArticle={article}
            onCreateTopic={handleTopicCreated}
            onSaveTopic={handleTopicCreated}
          />
        </div>
      </div>
    </div>
  );
};
