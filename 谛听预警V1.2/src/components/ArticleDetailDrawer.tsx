import React, { useState, useEffect } from "react";
import {
  X,
  Clock,
  Bookmark,
  QrCode,
  MapPin,
  Download,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Check,
  Copy,
  FolderPlus,
  FolderMinus,
  Sparkles,
  Send,
  ArrowRightLeft,
  Trash2,
  Compass,
  Plus,
  ZoomIn,
  Radio as RadioIcon,
  Tv as TvIcon,
  FileText,
  ImageIcon,
  Network,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Map,
  ShieldAlert,
  Filter,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Heart,
  ArrowUpDown,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Article } from "../types";
import { getMediaChannelLabel, getMediaClassificationInfo, parsePublisherInfo, PlatformIcon } from "../utils/articleConstants";
import { TagManagementModal } from "./common/TagManagementModal";
import { ArticleEngagementMetrics } from "./common/ArticleEngagementMetrics";
import {
  COMMENT_SORT_OPTIONS,
  CommentSortOption,
  sortArticleComments,
} from "../utils/commentSort";

export type DetailLayoutType = "image_text" | "epaper" | "tv" | "radio";

interface ArticleDetailDrawerProps {
  article: Article;
  onClose: () => void;
  onAiAnalysis: (article: Article) => void;
  onPush: (article: Article) => void;
  onInstruction: (article: Article) => void;
  onSpecialIntelligence?: (article: Article) => void;
  onDelete: (articleId: string) => void;
  isSavedToDatabase: boolean;
  onToggleDatabase: (article: Article) => void;
  isWarehouseMode?: boolean;
  customTags?: string[];
  onAddTag?: (articleId: string, tag: string) => void;
  onRemoveTag?: (articleId: string, tag: string) => void;
  onSetTags?: (articleId: string, tags: string[]) => void;
  onUpdateArticle?: (articleId: string, updates: Partial<Article>) => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
  topOffset?: number;
  hasSuspendedFilterDrawer?: boolean;
  activeFiltersCount?: number;
  onSwitchToFilterDrawer?: () => void;
  onCloseAllDrawers?: () => void;
  onPrevArticle?: () => void;
  onNextArticle?: () => void;
  currentIndex?: number;
  totalCount?: number;
  hideAlertBadge?: boolean;
}

export const ArticleDetailDrawer: React.FC<ArticleDetailDrawerProps> = ({
  article,
  onClose,
  onAiAnalysis: _onAiAnalysis,
  onPush,
  onInstruction,
  onSpecialIntelligence,
  onDelete,
  isSavedToDatabase,
  onToggleDatabase,
  isWarehouseMode = false,
  customTags = [],
  onAddTag,
  onRemoveTag,
  onSetTags,
  onUpdateArticle,
  showToast,
  topOffset = 0,
  hasSuspendedFilterDrawer = false,
  activeFiltersCount = 0,
  onSwitchToFilterDrawer,
  onCloseAllDrawers,
  onPrevArticle,
  onNextArticle,
  currentIndex,
  totalCount,
  hideAlertBadge = false,
}) => {
  // Determine layout mode: Default from article or user switcher
  const getInitialLayoutType = (): DetailLayoutType => {
    const pt = (article.publicationType || "").toLowerCase();
    const mt = (article.mediaType || "").toLowerCase();
    const st = (article.sourceTag || "").toLowerCase();
    const pub = (article.publisher || "").toLowerCase();

    if (
      mt === "video" ||
      mt === "short_video" ||
      st.includes("电视") ||
      st.includes("视频") ||
      pub.includes("cctv") ||
      pub.includes("电视") ||
      !!article.videoUrl
    ) {
      return "tv";
    }

    if (
      mt === "audio" ||
      st.includes("广播") ||
      st.includes("电台") ||
      pub.includes("cnr") ||
      pub.includes("广播") ||
      pub.includes("电台") ||
      !!article.audioUrl
    ) {
      return "radio";
    }

    if (
      mt === "paper" ||
      mt === "epaper" ||
      pt === "电子报" ||
      st.includes("报") ||
      pub.includes("日报") ||
      pub.includes("晚报") ||
      pub.includes("报社")
    ) {
      return "epaper";
    }

    return "image_text";
  };

  const [layoutType, setLayoutType] = useState<DetailLayoutType>(getInitialLayoutType());
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Sync layoutType when switching between articles via Prev/Next
  useEffect(() => {
    setLayoutType(getInitialLayoutType());
    setCopiedLink(false);
  }, [article.id]);

  // Keyboard shortcuts (ArrowLeft/ArrowRight) for continuous article inspection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft" && onPrevArticle) {
        e.preventDefault();
        onPrevArticle();
      } else if (e.key === "ArrowRight" && onNextArticle) {
        e.preventDefault();
        onNextArticle();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onPrevArticle, onNextArticle]);

  // Interactive Video Player State
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);
  const [videoProgress, setVideoProgress] = useState<number>(14); // 00:14
  const [videoSpeed, setVideoSpeed] = useState<string>("1.0X");
  const [isVideoMuted, setIsVideoMuted] = useState<boolean>(false);

  // Interactive Audio Player State
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const [audioDuration] = useState<number>(5405); // 01:30:05 in seconds

  // Tag addition state
  const [isAddingTag, setIsAddingTag] = useState<boolean>(false);
  const [tagInput, setTagInput] = useState<string>("");
  const [commentSortOption, setCommentSortOption] =
    useState<CommentSortOption>("likeDesc");

  // Newspaper image modal zoom
  const [showNewspaperZoom, setShowNewspaperZoom] = useState<boolean>(false);

  // Map location modal
  const [showLocationModal, setShowLocationModal] = useState<boolean>(false);

  // Original Screenshot Preview Modal State (原文截图预览弹窗)
  const [showScreenshotPreviewModal, setShowScreenshotPreviewModal] = useState<boolean>(false);
  const [activeSimilarItemTitle, setActiveSimilarItemTitle] = useState<string | null>(null);

  // Local corrections state for media info (allows instant preview & update on error reporting)
  const [customMediaLevel, setCustomMediaLevel] = useState<string | null>(null);
  const [customMediaAttribute, setCustomMediaAttribute] = useState<string | null>(null);
  const [customPlatformCategory, setCustomPlatformCategory] = useState<string | null>(null);

  // Error Report Modal State
  const [showErrorReportModal, setShowErrorReportModal] = useState<boolean>(false);
  const [reportErrorFields, setReportErrorFields] = useState<{
    level: boolean;
    attribute: boolean;
    platform: boolean;
  }>({ level: false, attribute: false, platform: false });
  const [targetLevel, setTargetLevel] = useState<string>("省级");
  const [targetAttribute, setTargetAttribute] = useState<string>("商业媒体");
  const [targetPlatform, setTargetPlatform] = useState<string>("APP");
  const [reportReason, setReportReason] = useState<string>("");
  const [isSubmittingReport, setIsSubmittingReport] = useState<boolean>(false);

  // AI 智能摘要 & 处置建议 & 原文截图 状态管理
  const [hasCapturedScreenshot, setHasCapturedScreenshot] = useState<boolean>(false);
  const [isCapturingScreenshot, setIsCapturingScreenshot] = useState<boolean>(false);
  const [screenshotCountdown, setScreenshotCountdown] = useState<number>(2);

  const [localAiSummary, setLocalAiSummary] = useState<string | null>(
    article.aiSummary ? article.aiSummary.replace(/^【AI摘要】/, "") : null
  );
  const [isGeneratingSummary, setIsGeneratingSummary] = useState<boolean>(false);
  const [summaryCountdown, setSummaryCountdown] = useState<number>(3);

  const [localDisposalSuggestion, setLocalDisposalSuggestion] = useState<string | null>(
    article.disposalSuggestion || null
  );
  const [isGeneratingDisposal, setIsGeneratingDisposal] = useState<boolean>(false);
  const [disposalCountdown, setDisposalCountdown] = useState<number>(3);

  useEffect(() => {
    setHasCapturedScreenshot(false);
    setIsCapturingScreenshot(false);
    setScreenshotCountdown(2);
    setLocalAiSummary(
      article.aiSummary ? article.aiSummary.replace(/^【AI摘要】/, "") : null
    );
    setIsGeneratingSummary(false);
    setSummaryCountdown(3);
    setLocalDisposalSuggestion(article.disposalSuggestion || null);
    setIsGeneratingDisposal(false);
    setDisposalCountdown(3);
  }, [article.id]);

  useEffect(() => {
    if (!isCapturingScreenshot) return;
    setScreenshotCountdown(2);
    const countdownInterval = setInterval(() => {
      setScreenshotCountdown((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    const timer = setTimeout(() => {
      setHasCapturedScreenshot(true);
      setIsCapturingScreenshot(false);
      showToast("原文网页截图已成功抓取并完成取证固证", "success");
    }, 2000);

    return () => {
      clearInterval(countdownInterval);
      clearTimeout(timer);
    };
  }, [isCapturingScreenshot, article.id]);

  useEffect(() => {
    if (!isGeneratingSummary) return;
    setSummaryCountdown(3);
    const countdownInterval = setInterval(() => {
      setSummaryCountdown((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    const timer = setTimeout(() => {
      const regionStr = article.ipRegion || "陕西";
      const pubStr = article.publisher || article.sourceTag || "网络媒体";
      const kwStr =
        article.involvedKeywords && article.involvedKeywords.length > 0
          ? article.involvedKeywords.slice(0, 3).join("、")
          : article.keyword || "公共热点";
      const generatedText = `围绕《${article.title}》，${pubStr}于${article.timestamp}发布相关内容，核心聚焦${regionStr}地区“${kwStr}”议题。${
        article.snippet
          ? `文中重点反映：${article.snippet.slice(0, 72)}${article.snippet.length > 72 ? "..." : ""}`
          : "相关部门已对该事件展开跟踪研判与事实核查。"
      }`;
      setLocalAiSummary(generatedText);
      setIsGeneratingSummary(false);
      onUpdateArticle?.(article.id, { aiSummary: `【AI摘要】${generatedText}` });
      showToast("AI 智能摘要已生成完毕", "success");
    }, 3000);

    return () => {
      clearInterval(countdownInterval);
      clearTimeout(timer);
    };
  }, [isGeneratingSummary, article]);

  useEffect(() => {
    if (!isGeneratingDisposal) return;
    setDisposalCountdown(3);
    const countdownInterval = setInterval(() => {
      setDisposalCountdown((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    const timer = setTimeout(() => {
      const regionStr = article.ipRegion || "陕西";
      const pubStr = article.publisher || article.sourceTag || "首发平台";
      const isNeg = article.tonal === "negative";
      const generatedDisposal = isNeg
        ? `1. 【迅速介入与事实核查】：建议属地（${regionStr}）网信及涉事业务主管部门在 2 小时内针对《${article.title}》反映的问题线索开展线下核实，固定原始图文与音视频证据。\n2. 【权威发声与精准回应】：主动对接“${pubStr}”及当事诉求人，实事求是通报调查进展与整改措施，挤压不实猜测空间。\n3. 【协同监测与防扩散】：密切跟踪跨平台二次转载及评论区情绪走向，严防恶意关联炒作引发次生舆情。`
        : article.tonal === "positive"
        ? `1. 【正面宣传放大】：该信息情感基调积极正面，建议组织属地（${regionStr}）政务新媒体矩阵及主流媒体进行二次转发与专题提炼，扩大正向声量。\n2. 【典型案例沉淀】：将相关经验做法归入年度民生服务与政务示范优秀案例库，持续巩固区域良好舆论生态。`
        : `1. 【常态化跟踪观察】：该信息目前以客观资讯陈述为主，情绪趋于平稳，建议维持每 4 小时一次的常规热度巡检。\n2. 【便民政策答疑】：针对评论区网民可能提出的关联咨询，提前备好标准化政策口径，及时做好互动解答与正向引导。`;
      setLocalDisposalSuggestion(generatedDisposal);
      setIsGeneratingDisposal(false);
      onUpdateArticle?.(article.id, { disposalSuggestion: generatedDisposal });
      showToast("处置建议已获取完毕", "success");
    }, 3000);

    return () => {
      clearInterval(countdownInterval);
      clearTimeout(timer);
    };
  }, [isGeneratingDisposal, article]);

  // 第一层级（固定）：AI 智能摘要
  const renderAiSummaryModule = () => {
    if (localAiSummary) {
      return (
        <div
          id="detail-level-1-summary"
          className="bg-[#F0F7FF] border border-[#BFDBFE] rounded-xl p-4 text-[13px] text-[#1E3A8A] leading-relaxed shadow-2xs animate-in fade-in duration-300 font-sans"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 font-bold text-[#1D4ED8] text-[14px]">
              <div className="w-5 h-5 rounded-md bg-[#2563EB] text-white flex items-center justify-center shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span>AI 智能摘要</span>
            </div>
          </div>
          <p className="text-[#1E40AF] leading-relaxed">{localAiSummary}</p>
        </div>
      );
    }

    if (isGeneratingSummary) {
      return (
        <div
          id="detail-level-1-summary"
          className="bg-[#F0F7FF] border border-[#93C5FD] rounded-xl p-4 text-[13px] text-[#1E3A8A] shadow-xs animate-in fade-in duration-200 font-sans"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5 font-bold text-[#1D4ED8] text-[14px]">
              <div className="w-6 h-6 rounded-md bg-[#2563EB] text-white flex items-center justify-center shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
              </div>
              <span>正在生成 AI 智能摘要...</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#2563EB] bg-white px-2.5 py-0.5 rounded border border-[#BFDBFE] shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-ping" />
              <span>AI 深度提炼中 · 预计 {summaryCountdown}s</span>
            </span>
          </div>
          <div className="space-y-2.5 py-1">
            <div className="h-3 bg-[#DBEAFE] rounded-full w-11/12 animate-pulse" />
            <div className="h-3 bg-[#DBEAFE] rounded-full w-4/5 animate-pulse" />
            <div className="w-full bg-[#DBEAFE]/70 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-[#2563EB] h-full rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${((4 - summaryCountdown) / 3) * 100}%` }}
              />
            </div>
          </div>
        </div>
      );
    }

    return (
      <button
        id="detail-level-1-summary"
        type="button"
        onClick={() => setIsGeneratingSummary(true)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r from-[#F0F7FF] via-[#F5F9FF] to-[#EBF3FF] hover:from-[#E5F0FF] hover:to-[#DBEAFE] border border-[#BFDBFE] hover:border-[#60A5FA] text-left transition-all cursor-pointer shadow-2xs hover:shadow-xs group font-sans"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[#2563EB] text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-[14px] text-[#1D4ED8] shrink-0">
            AI 智能摘要
          </span>
          <span className="text-[12px] text-[#3B82F6] truncate">
            当前暂无摘要内容，点击按钮一键提炼全文核心摘要
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] group-hover:bg-[#1D4ED8] text-white text-[12px] font-bold shadow-2xs transition-colors shrink-0 ml-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>生成AI智能摘要</span>
        </span>
      </button>
    );
  };

  // 第二层级（固定）：处置建议
  const renderDisposalSuggestionModule = () => {
    if (localDisposalSuggestion) {
      return (
        <div
          id="detail-level-2-disposal"
          className="bg-[#FFFBF2] border border-[#F5D996] rounded-xl p-4 text-[13px] text-[#593E1A] leading-relaxed shadow-2xs animate-in fade-in duration-300 font-sans"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 font-bold text-[#8C6B39] text-[14px]">
              <div className="w-5 h-5 rounded-md bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs">
                <ShieldAlert className="w-3.5 h-3.5" />
              </div>
              <span>处置建议</span>
            </div>
          </div>
          <div className="text-[#4A3519] leading-relaxed whitespace-pre-line">
            {localDisposalSuggestion}
          </div>
        </div>
      );
    }

    if (isGeneratingDisposal) {
      return (
        <div
          id="detail-level-2-disposal"
          className="bg-[#FFFBF2] border border-[#E6C373] rounded-xl p-4 text-[13px] text-[#593E1A] shadow-xs animate-in fade-in duration-200 font-sans"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5 font-bold text-[#8C6B39] text-[14px]">
              <div className="w-6 h-6 rounded-md bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
              </div>
              <span>正在获取处置建议...</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#8C6B39] bg-white px-2.5 py-0.5 rounded border border-[#EADFCB] shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#8C6B39] animate-ping" />
              <span>研判策略生成中 · 预计 {disposalCountdown}s</span>
            </span>
          </div>
          <div className="space-y-2.5 py-1">
            <div className="h-3 bg-[#F3E5C8] rounded-full w-11/12 animate-pulse" />
            <div className="h-3 bg-[#F3E5C8] rounded-full w-5/6 animate-pulse" />
            <div className="h-3 bg-[#F3E5C8] rounded-full w-3/4 animate-pulse" />
            <div className="w-full bg-[#F3E5C8]/70 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-[#8C6B39] h-full rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${((4 - disposalCountdown) / 3) * 100}%` }}
              />
            </div>
          </div>
        </div>
      );
    }

    return (
      <button
        id="detail-level-2-disposal"
        type="button"
        onClick={() => setIsGeneratingDisposal(true)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r from-[#FFFBF2] via-[#FFFDF7] to-[#FAF3E3] hover:from-[#FEF5E1] hover:to-[#F7E8CA] border border-[#EED6A1] hover:border-[#D4B062] text-left transition-all cursor-pointer shadow-2xs hover:shadow-xs group font-sans"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform shrink-0">
            <ShieldAlert className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-[14px] text-[#593E1A] shrink-0">
            处置建议
          </span>
          <span className="text-[12px] text-[#9A7B4F] truncate">
            当前暂无处置建议，点击按钮获取针对性舆情应对策略
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#8C6B39] group-hover:bg-[#72542B] text-white text-[12px] font-bold shadow-2xs transition-colors shrink-0 ml-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>获取处置建议</span>
        </span>
      </button>
    );
  };

  // 第四层级（固定）：原文截图
  const renderScreenshotModule = () => {
    if (hasCapturedScreenshot) {
      return (
        <div
          id="detail-level-4-screenshot"
          className="bg-[#FAF8F5] border border-[#E2D5C1] rounded-xl p-4 text-[13px] text-[#593E1A] leading-relaxed shadow-2xs animate-in fade-in duration-300 font-sans"
        >
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div className="flex items-center gap-2 font-bold text-[#593E1A] text-[14px]">
              <div className="w-5 h-5 rounded-md bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs">
                <ImageIcon className="w-3.5 h-3.5" />
              </div>
              <span>原文截图</span>
              <span className="text-[11.5px] font-normal text-[#8C6B39] ml-1">
                已抓取原始发布网页快照并完成时间戳固证，点击图片可放大查看
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowScreenshotPreviewModal(true)}
                className="inline-flex items-center gap-1 text-[11.5px] text-[#8C6B39] hover:text-[#593E1A] bg-white border border-[#E2D5C1] hover:border-[#8C6B39] px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>放大查看</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  showToast("已导出原文高清取证长图（含时间戳与哈希校验）", "success");
                }}
                className="inline-flex items-center gap-1 text-[11.5px] text-white bg-[#8C6B39] hover:bg-[#72542B] px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下载截图</span>
              </button>
            </div>
          </div>

          <div
            onClick={() => setShowScreenshotPreviewModal(true)}
            className="border border-[#D8CBB8] rounded-lg p-1.5 bg-white shadow-2xs cursor-pointer group overflow-hidden"
            title="点击放大查看完整原文取证截图"
          >
            <div className="bg-[#F4F1EA] rounded-md p-3.5 flex flex-col">
              <div className="bg-white rounded-md h-7 px-3 flex items-center justify-between gap-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E59849]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8C6B39]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                </div>
                <span className="text-[11px] text-gray-400 font-mono truncate max-w-[420px]">
                  {article.originalUrl || article.url || "https://weibo.com/3884046381/status_snapshot"}
                </span>
                <span className="text-[10.5px] text-[#0D9468] bg-[#E8FBF4] border border-[#A5E9D2] px-1.5 py-0.2 rounded font-medium">
                  已实时固证
                </span>
              </div>

              <div className="mt-2.5 bg-white rounded-md border border-[#EAE3D5] p-4 relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5 mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#8C6B39] text-white flex items-center justify-center text-xs font-bold">
                      {authorName.slice(0, 1)}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-800">{authorName}</div>
                      <div className="text-[10.5px] text-gray-400">
                        {sourcePlatform} · {article.timestamp || "2026-01-12 12:22:33"}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold text-[#8C6B39] border border-[#8C6B39]/40 bg-[#FAF6EE] px-2 py-0.5 rounded">
                    原文取证截图
                  </span>
                </div>

                <div className="text-[13.5px] font-bold text-gray-900 mb-2 line-clamp-1">
                  {article.title || "我的探秘，才刚刚开始，俞孔坚教授巴西坠机遇难"}
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-4">
                    <img
                      src={
                        article.image ||
                        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80"
                      }
                      alt="原文网页截图画面"
                      className="w-full h-24 object-cover rounded border border-gray-100"
                    />
                  </div>
                  <div className="col-span-8 text-[12px] text-gray-600 leading-relaxed line-clamp-4">
                    {article.snippet ||
                      `近日，围绕《${article.title}》的现场报道与权威核实信息已在发布端完成全页长图截取。系统已自动保存发布账号、正文排版、配图与时间戳信息。`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (isCapturingScreenshot) {
      return (
        <div
          id="detail-level-4-screenshot"
          className="bg-[#FAF8F5] border border-[#D8C29D] rounded-xl p-4 text-[13px] text-[#593E1A] shadow-xs animate-in fade-in duration-200 font-sans"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5 font-bold text-[#593E1A] text-[14px]">
              <div className="w-6 h-6 rounded-md bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
              </div>
              <span>正在实时抓取原文截图...</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#8C6B39] bg-white px-2.5 py-0.5 rounded border border-[#EADFCB] shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#8C6B39] animate-ping" />
              <span>正在访问原网页并生成快照 · 预计 {screenshotCountdown}s</span>
            </span>
          </div>
          <div className="space-y-2.5 py-1">
            <div className="h-3 bg-[#EDE3D0] rounded-full w-11/12 animate-pulse" />
            <div className="h-3 bg-[#EDE3D0] rounded-full w-4/5 animate-pulse" />
            <div className="w-full bg-[#EDE3D0]/70 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-[#8C6B39] h-full rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${((3 - screenshotCountdown) / 2) * 100}%` }}
              />
            </div>
          </div>
        </div>
      );
    }

    return (
      <button
        id="detail-level-4-screenshot"
        type="button"
        onClick={() => setIsCapturingScreenshot(true)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r from-[#FAF6EE] via-[#FCF9F3] to-[#F5EFE2] hover:from-[#F5EFE2] hover:to-[#EDE3D0] border border-[#E2D5C1] hover:border-[#C5AD89] text-left transition-all cursor-pointer shadow-2xs hover:shadow-xs group font-sans"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform shrink-0">
            <ImageIcon className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-[14px] text-[#593E1A] shrink-0">
            原文截图
          </span>
          <span className="text-[12px] text-[#8C6B39] truncate">
            当前暂未截取原文网页，点击按钮实时抓取原始发布页面快照并固证存档（防止原帖删除或篡改）
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#8C6B39] group-hover:bg-[#72542B] text-white text-[12px] font-bold shadow-2xs transition-colors shrink-0 ml-3">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>获取原文截图</span>
        </span>
      </button>
    );
  };

  // Derive UID and Account details (such as "司法达州" and UID numeric string)
  const publisherAccount = article.publisher || "司法达州";
  const publisherUid =
    article.accountProfile?.uid ||
    article.authorUid ||
    article.authorId ||
    (article.id
      ? `58${(Math.abs(article.id.split("").reduce((a, b) => (a << 5) - a + b.charCodeAt(0), 0)) % 90000000) + 10000000}`
      : "5829104721");

  // Region text
  const currentRegion = article.ipRegion || "陕西";

  // Audio simulation timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isAudioPlaying) {
      interval = setInterval(() => {
        setAudioProgress((prev) => (prev >= audioDuration ? 0 : prev + 1));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isAudioPlaying, audioDuration]);

  // Video simulation timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isVideoPlaying) {
      interval = setInterval(() => {
        setVideoProgress((prev) => (prev >= 131 ? 0 : prev + 1));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isVideoPlaying]);

  // Format seconds to HH:MM:SS or MM:SS
  const formatTime = (seconds: number, includeHours = false) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (includeHours || h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Structured Copy Function
  const handleCopyContent = () => {
    const baseText = `【${article.title}】\n发布时间：${article.timestamp || "2026-01-12 12:22:33"}\n发布来源：${publisherAccount} (UID: ${publisherUid})\nIP属地：${currentRegion}\n关键词：#${article.keyword || "人工智能"}\n\n${article.snippet || "近日，北京28岁的小林在父母陪同下，神色恍惚地走进派出所报案..."}`;
    const textToCopy = isTvOrRadio
      ? baseText
      : `${baseText}\n\n原文链接：${article.originalUrl || article.url || "https://news.cctv.com"}`;
    navigator.clipboard.writeText(textToCopy);
    showToast("全文结构化信息已成功复制到剪贴板", "success");
  };

  // Tonal Badge Color
  const getTonalBadge = () => {
    if (article.tonal === "positive") return { label: "正", color: "bg-[#10B981]" };
    if (article.tonal === "negative") return { label: "负", color: "bg-[#EF4444]" };
    return { label: "中", color: "bg-[#3B82F6]" };
  };
  const tonalBadge = getTonalBadge();

  // Media Classification (媒体级别, 媒体属性, 平台分类)
  const classification = getMediaClassificationInfo(article);
  const pubInfo = parsePublisherInfo(article.publisher, article.sourceTag);

  // 1. 媒体级别 (Media Level): custom override -> explicit field -> classification level -> default fallback
  const mediaLevel =
    customMediaLevel ||
    article.mediaLevel ||
    classification.level ||
    (article.ipRegion && article.ipRegion.includes("省") ? "省级" : "地市级");

  // 2. 媒体属性 (Media Attribute): custom override -> explicit field -> classification category -> default fallback
  const mediaAttribute =
    customMediaAttribute ||
    article.mediaAttribute ||
    classification.category ||
    "商业媒体";

  // 3. 平台分类 (Platform Category: APP、电视、广播、社交媒体、短视频、长视频、网站、纸媒等)
  const getPlatformCategoryLabel = (): string => {
    if (customPlatformCategory) return customPlatformCategory;
    if (layoutType !== getInitialLayoutType()) {
      if (layoutType === "tv") return "电视";
      if (layoutType === "radio") return "广播";
      if (layoutType === "epaper") return "纸媒";
    }
    const rawTag = (article.sourceTag || "").trim();
    const pub = (article.publisher || "").trim();
    if (rawTag.includes("电视") || pub.includes("CCTV") || pub.includes("电视台") || pub.includes("卫视")) {
      return "电视";
    }
    if (rawTag.includes("广播") || rawTag.includes("电台") || article.mediaType === "audio") {
      return "广播";
    }
    if (
      rawTag.includes("纸媒") ||
      rawTag.includes("报纸") ||
      rawTag.includes("日报") ||
      rawTag.includes("晚报") ||
      article.mediaType === "newspaper" ||
      article.mediaType === "epaper"
    ) {
      return "纸媒";
    }
    if (
      rawTag.includes("APP") ||
      rawTag.includes("客户端") ||
      pub.includes("头条") ||
      pub.includes("客户端") ||
      pub.includes("澎湃") ||
      pub.includes("网易") ||
      pub.includes("搜狐")
    ) {
      return "APP";
    }
    if (rawTag.includes("短视频") || article.mediaType === "short_video") {
      return "短视频";
    }
    if (rawTag.includes("长视频") || article.mediaType === "video") {
      return "长视频";
    }
    if (rawTag.includes("社交") || rawTag === "社交媒体") {
      return "社交媒体";
    }
    if (rawTag.includes("问政")) {
      return "问政平台";
    }
    if (rawTag.includes("互动") || rawTag.includes("栏目")) {
      return "互动栏目";
    }
    if (rawTag.includes("网站")) {
      return "网站";
    }
    const channel = getMediaChannelLabel(rawTag, article.mediaType);
    if (channel === "电视直播") return "电视";
    if (channel === "广播直播") return "广播";
    return channel || "APP";
  };

  const platformCategory = getPlatformCategoryLabel();
  const isTvChannel =
    platformCategory === "电视" ||
    (article.sourceTag || "").includes("电视");
  const isRadioChannel =
    platformCategory === "广播" ||
    layoutType === "radio" ||
    article.mediaType === "audio" ||
    (article.sourceTag || "").includes("广播") ||
    (article.sourceTag || "").includes("电台");
  const isTvOrRadio = isTvChannel || isRadioChannel;
  const isVideoContent =
    article.mediaType === "video" ||
    article.mediaType === "short_video" ||
    Boolean(article.videoUrl) ||
    platformCategory === "短视频" ||
    platformCategory === "长视频" ||
    platformCategory.includes("视频") ||
    (article.sourceTag || "").includes("视频");
  const canDownloadVideo = !isRadioChannel && (isTvChannel || isVideoContent || layoutType === "tv");
  const canDownloadAudio = isRadioChannel;

  // 分别解析: 1. 来源平台, 2. 作者名称, 3. UID
  const sourcePlatform =
    article.accountProfile?.platform ||
    pubInfo.platform ||
    article.sourceTag ||
    "新浪微博";

  const authorName =
    article.accountProfile?.name ||
    (pubInfo.hasSeparate ? pubInfo.author : article.publisher) ||
    pubInfo.author ||
    "达州司法";

  // Combined tags list
  const defaultPresetTags = ["重要舆情", "待研判"];
  const [localOverriddenTags, setLocalOverriddenTags] = useState<string[] | null>(null);
  useEffect(() => {
    setLocalOverriddenTags(null);
  }, [article.id]);
  const allTags =
    localOverriddenTags !== null
      ? localOverriddenTags
      : Array.from(new Set([...(article.tags && article.tags.length > 0 ? article.tags : defaultPresetTags), ...customTags]));

  return (
    <div
      id="backdrop-overlay"
      style={{
        top: `${topOffset}px`,
        height: `calc(100vh - ${topOffset}px)`,
      }}
      className="fixed left-0 right-0 bottom-0 z-[100] flex justify-end bg-black/35 backdrop-blur-[1.5px] pointer-events-auto transition-all"
      onClick={onClose}
    >
      <div
        id="detail-drawer-slide"
        className="relative flex h-full w-[920px] max-w-[96vw] flex-col border-l border-[#E2DCCE] bg-white shadow-2xl duration-300 ease-out pointer-events-auto animate-in slide-in-from-right-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= 1. Top Bar with Layout Switcher & Drawer Slot Handoff ================= */}
        <div className="flex items-center justify-between border-b border-[#E2DCCE] px-8 py-3 bg-[#FAF8F4] shrink-0 gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            {hasSuspendedFilterDrawer && onSwitchToFilterDrawer ? (
              <div className="inline-flex items-center bg-[#EFEAE0] p-0.5 rounded-lg border border-[#D8CEBE] text-xs">
                <button
                  type="button"
                  onClick={onSwitchToFilterDrawer}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[#6E421A] hover:bg-white/80 hover:text-[#8C6B39] transition-all cursor-pointer font-medium"
                  title="当前「更多筛选抽屉」已自动挂起让位，点击可切回筛选抽屉；关闭详情后也会自动恢复筛选抽屉"
                >
                  <Filter className="w-3.5 h-3.5 text-[#8C6B39]" />
                  <span>更多筛选 (已挂起)</span>
                  {activeFiltersCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#8C6B39] text-white text-[10px] font-bold">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-white text-[#593E1A] font-bold shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8C6B39]" />
                  <span>信息详情</span>
                </div>
              </div>
            ) : (
              <>
                <span className="font-bold text-[18px] text-gray-900 leading-none font-sans">
                  信息详情
                </span>
                <span className="text-[12px] text-gray-400 font-sans border-l border-gray-200 pl-3">
                  多维度全媒体监测与研判
                </span>
              </>
            )}
            {hasSuspendedFilterDrawer && (
              <span className="text-[11px] text-[#8C6B39] bg-[#FAF6EE] border border-[#E6DBC8] px-2 py-0.5 rounded hidden xl:inline-flex items-center gap-1">
                <span>关闭详情后自动恢复筛选抽屉</span>
                {onCloseAllDrawers && (
                  <>
                    <span className="text-[#D5CBB9]">·</span>
                    <button
                      type="button"
                      onClick={onCloseAllDrawers}
                      className="underline hover:text-[#593E1A] cursor-pointer font-medium"
                      title="同时关闭信息详情与挂起的筛选抽屉"
                    >
                      全部关闭
                    </button>
                  </>
                )}
              </span>
            )}
          </div>

          {/* Right layout toggler, Prev/Next navigation & Close */}
          <div className="flex items-center gap-3">
            {(onPrevArticle || onNextArticle) && (
              <div
                className="inline-flex items-center bg-white border border-[#D8CEBE] rounded-lg p-0.5 text-xs shadow-3xs"
                title="支持键盘 ← / → 方向键快速切换上一篇/下一篇"
              >
                <button
                  type="button"
                  onClick={onPrevArticle}
                  disabled={!onPrevArticle}
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-gray-700 hover:bg-[#FAF6EE] hover:text-[#8C6B39] disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer font-medium"
                  title="上一篇 (快捷键: ←)"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>上一篇</span>
                </button>
                {typeof currentIndex === "number" &&
                  typeof totalCount === "number" &&
                  totalCount > 0 && (
                    <span className="px-2 text-[11px] font-mono text-gray-400 border-x border-gray-100 select-none">
                      {currentIndex + 1}/{totalCount}
                    </span>
                  )}
                <button
                  type="button"
                  onClick={onNextArticle}
                  disabled={!onNextArticle}
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-gray-700 hover:bg-[#FAF6EE] hover:text-[#8C6B39] disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer font-medium"
                  title="下一篇 (快捷键: →)"
                >
                  <span>下一篇</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* 4-Layout Style Switcher Pills */}
            <div className="flex items-center bg-gray-100 p-1 rounded-lg text-xs text-gray-600 font-medium">
              <button
                onClick={() => setLayoutType("image_text")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  layoutType === "image_text"
                    ? "bg-white text-[#8C6B39] font-bold shadow-xs"
                    : "hover:text-gray-900"
                }`}
                title="图文版式"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>图文</span>
              </button>
              <button
                onClick={() => setLayoutType("epaper")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  layoutType === "epaper"
                    ? "bg-white text-[#8C6B39] font-bold shadow-xs"
                    : "hover:text-gray-900"
                }`}
                title="电子报版式"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>电子报</span>
              </button>
              <button
                onClick={() => setLayoutType("tv")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  layoutType === "tv"
                    ? "bg-white text-[#8C6B39] font-bold shadow-xs"
                    : "hover:text-gray-900"
                }`}
                title="电视版式"
              >
                <TvIcon className="w-3.5 h-3.5" />
                <span>电视</span>
              </button>
              <button
                onClick={() => setLayoutType("radio")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  layoutType === "radio"
                    ? "bg-white text-[#8C6B39] font-bold shadow-xs"
                    : "hover:text-gray-900"
                }`}
                title="广播版式"
              >
                <RadioIcon className="w-3.5 h-3.5" />
                <span>广播</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 transition-colors p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================= 2. Scrollable Body Content ================= */}
        <div className="flex-1 min-h-0 overflow-y-auto px-8 py-6 bg-white scrollbar-thin">
          {/* Article Title */}
          <h1 className="text-[22px] font-bold text-gray-900 leading-[1.35] tracking-tight mb-3 font-sans">
            <span>
              {article.title || "连日来多次降雨，事发地地势险峻水流湍急，目前事故正在调查中"}
            </span>
            {!hideAlertBadge && article.isAlerted && (
              <span className="inline-flex items-center gap-1 align-middle ml-2 -translate-y-[1px] bg-[#EF4444] text-white text-[11px] font-bold px-2 py-0.5 rounded leading-tight shadow-2xs">
                <AlertTriangle className="w-3 h-3" />
                <span>已预警</span>
              </span>
            )}
          </h1>

          <ArticleEngagementMetrics
            article={article}
            variant="detail"
            className="-mt-1 mb-2.5"
            onCommentClick={
              article.commentsList && article.commentsList.length > 0
                ? () =>
                    document
                      .getElementById("detail-level-6-comments")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                : undefined
            }
          />

          {/* Sub-meta Bar Line 1 */}
          <div className="flex items-center justify-between text-[12px] text-gray-500 mb-3 flex-wrap gap-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Tonal badge */}
              <span
                className={`px-2 py-0.5 rounded text-white font-bold text-[11px] leading-tight ${tonalBadge.color}`}
              >
                {tonalBadge.label}
              </span>

              {/* History / Duplicate tags */}
              <div className="flex items-center gap-1.5 text-gray-400 text-[11.5px]">
                <span className="border border-gray-200 bg-gray-50 px-1.5 py-0.5 rounded text-gray-500">
                  历史
                </span>
                <span className="text-gray-300">/</span>
                <span className="border border-gray-200 bg-gray-50 px-1.5 py-0.5 rounded text-gray-500">
                  重复
                </span>
              </div>

              {/* Timestamp */}
              <div className="flex items-center gap-1 text-gray-400 font-mono ml-1">
                <Clock className="w-3.5 h-3.5 text-gray-400" />
                <span>{article.timestamp || "2026-01-12 12:22:33"}</span>
              </div>

              {/* Source Bookmark */}
              <div className="flex items-center gap-1 text-gray-500 font-medium ml-1">
                <Bookmark className="w-3.5 h-3.5 text-gray-400" />
                <span>{article.publisher || article.sourceTag || "西安网络广播电视台"}</span>
              </div>
            </div>

            {/* Right: 打开原文 + 二维码 + 复制链接（电视、广播无此操作项） */}
            {!isTvOrRadio && (
              <div className="flex items-center gap-2 text-gray-500 shrink-0">
                <button
                  onClick={() => {
                    const link =
                      article.originalUrl ||
                      article.url ||
                      "https://news.cctv.com";
                    window.open(link, "_blank", "noopener,noreferrer");
                    showToast("已打开原文链接", "success");
                  }}
                  className="flex items-center gap-1.5 text-[#1D4ED8] hover:text-[#1E40AF] font-bold transition-colors cursor-pointer text-[12px] bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-md"
                  title="打开原文"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                  <span>打开原文</span>
                </button>

                <div className="relative group/qr inline-flex items-center">
                  <button
                    onClick={() => {
                      const link =
                        article.originalUrl ||
                        article.url ||
                        "https://news.cctv.com";
                      window.open(link, "_blank", "noopener,noreferrer");
                    }}
                    className="p-1 text-gray-400 hover:text-[#8C6B39] transition-colors cursor-pointer"
                    title="扫码在手机上查看"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <div className="absolute right-0 top-full mt-2 hidden group-hover/qr:flex flex-col items-center bg-white p-3 rounded-xl shadow-2xl border border-gray-200 z-50 min-w-[130px]">
                    <QRCodeSVG
                      value={
                        article.originalUrl ||
                        article.url ||
                        "https://news.cctv.com"
                      }
                      size={96}
                    />
                    <span className="text-[10.5px] text-gray-500 mt-1.5 font-sans">
                      扫码查看原文
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const link =
                      article.originalUrl ||
                      article.url ||
                      "https://news.cctv.com";
                    navigator.clipboard?.writeText(link);
                    setCopiedLink(true);
                    showToast("已复制原文链接", "success");
                    window.setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className={`flex items-center gap-1 font-medium transition-colors cursor-pointer text-[12px] border px-2.5 py-1 rounded-md ${
                    copiedLink
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-[#FAF8F4] hover:bg-[#F3EEE4] text-[#593E1A] border-[#E2DCCE]"
                  }`}
                  title="复制原文链接"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#8C6B39]" />
                      <span>复制链接</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Sub-meta Bar Line 2: 关键字 & 标签 */}
          <div className="flex items-center justify-between text-[12px] text-gray-500 mb-5 flex-wrap gap-3">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-gray-400">关键字：</span>
                <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-[11.5px] font-medium">
                  #{article.keyword || "人工智能"}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-gray-400">标签：</span>
                {allTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] px-2 py-0.5 rounded text-[11.5px] font-medium"
                  >
                    <span>{tag}</span>
                    <button
                      onClick={() => {
                        const next = allTags.filter((t) => t !== tag);
                        setLocalOverriddenTags(next);
                        if (onRemoveTag) onRemoveTag(article.id, tag);
                        if (onSetTags) onSetTags(article.id, next);
                      }}
                      className="hover:text-red-500 font-bold ml-0.5 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}

                <button
                  type="button"
                  onClick={() => setIsAddingTag(true)}
                  className="border border-[#EADFCB] text-[#8C6B39] hover:bg-[#FAF6EE] px-2 py-0.5 rounded-full text-[11.5px] font-medium flex items-center gap-1 transition-colors cursor-pointer bg-white shadow-3xs"
                  title="添加与调整标签"
                >
                  <Plus className="w-3 h-3" />
                  <span>添加标签</span>
                </button>
              </div>
            </div>
          </div>

          {/* ================= 3. Publisher Banner Card (3 Columns: 来源与作者 / 媒体信息 / IP属地) ================= */}
          <div className="bg-[#FAF8F5] border border-[#EFE8DC] rounded-xl p-4 mb-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center font-sans">
            {/* Col 1: 头像 + 3行分别放置: 1. 来源平台, 2. 作者名称, 3. UID */}
            <div className="lg:col-span-5 flex items-center gap-3.5 min-w-0">
              {layoutType === "tv" ? (
                <div className="w-12 h-12 rounded-lg bg-[#E02424] flex flex-col items-center justify-center text-white font-bold text-[10px] shrink-0 shadow-xs leading-none">
                  <span className="tracking-tight font-black">CCTV</span>
                  <span className="text-[8px] bg-white text-[#E02424] px-1 py-0.2 rounded font-black mt-0.5">
                    1 综合
                  </span>
                </div>
              ) : layoutType === "radio" ? (
                <div className="w-12 h-12 rounded-lg bg-[#C81E1E] flex flex-col items-center justify-center text-white font-bold text-[11px] shrink-0 shadow-xs leading-none">
                  <span className="font-black text-[13px] tracking-tight">CNR</span>
                  <span className="text-[7.5px] scale-90 tracking-tighter mt-0.5">中国之声</span>
                </div>
              ) : layoutType === "epaper" ? (
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-red-600 to-amber-600 flex flex-col items-center justify-center text-white shrink-0 shadow-xs leading-none p-1">
                  <span className="text-[12px] font-black">株洲日报</span>
                  <span className="text-[7px] opacity-90 scale-90 mt-0.5">新闻网</span>
                </div>
              ) : article.accountProfile?.avatar ? (
                <img
                  src={article.accountProfile.avatar}
                  alt={authorName}
                  className="w-12 h-12 rounded-full object-cover shrink-0 border border-[#EADFCB] shadow-xs"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#E59849] flex items-center justify-center text-white font-bold shrink-0 shadow-xs">
                  <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </div>
              )}

              {/* 3行分别放置: 1. 来源平台, 2. 作者名称, 3. UID */}
              <div className="flex flex-col gap-1 min-w-0 font-sans">
                {/* 1. 来源平台 */}
                <div className="flex items-center gap-1.5 text-[12px] min-w-0">
                  <span className="text-gray-400 shrink-0">来源平台：</span>
                  <span
                    onClick={() => {
                      navigator.clipboard.writeText(sourcePlatform);
                      showToast(`已复制来源平台「${sourcePlatform}」`, "success");
                    }}
                    className="inline-flex items-center gap-1 text-gray-800 font-medium hover:text-[#8C6B39] transition-colors cursor-pointer truncate"
                    title="点击复制来源平台"
                  >
                    <PlatformIcon
                      publisher={article.publisher}
                      sourceTag={article.sourceTag}
                      mediaType={article.mediaType}
                    />
                    <span className="truncate">{sourcePlatform}</span>
                  </span>
                </div>

                {/* 2. 作者名称 */}
                <div className="flex items-center gap-1.5 text-[12px] min-w-0">
                  <span className="text-gray-400 shrink-0">作者名称：</span>
                  <span
                    onClick={() => {
                      navigator.clipboard.writeText(authorName);
                      showToast(`已复制作者名称「${authorName}」`, "success");
                    }}
                    className="font-bold text-[13.5px] text-gray-900 hover:text-[#8C6B39] transition-colors cursor-pointer truncate"
                    title="点击复制作者名称"
                  >
                    {authorName}
                  </span>
                </div>

                {/* 3. UID */}
                <div className="flex items-center gap-1.5 text-[11.5px] text-gray-500 font-mono min-w-0">
                  <span className="text-gray-400 font-sans shrink-0">UID：</span>
                  <span
                    onClick={() => {
                      navigator.clipboard.writeText(publisherUid);
                      showToast(`已复制 UID 数字「${publisherUid}」`, "success");
                    }}
                    className="text-gray-600 hover:text-[#8C6B39] hover:bg-[#FAF6EE] px-1 rounded transition-colors cursor-pointer truncate"
                    title="点击复制 UID"
                  >
                    {publisherUid}
                  </span>
                </div>
              </div>
            </div>

            {/* Col 2: 媒体信息 (媒体级别 + 媒体属性 + 平台分类 + 报错按钮) */}
            <div className="lg:col-span-4 flex flex-col justify-center border-t lg:border-t-0 lg:border-l border-gray-200/70 pt-2 lg:pt-0 lg:pl-4">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <div className="flex items-center gap-1 text-[12px] text-gray-500 shrink-0 font-medium">
                  <Compass className="w-3.5 h-3.5 text-gray-400" />
                  <span>媒体信息:</span>
                </div>
                {/* 报错按钮 */}
                <button
                  onClick={() => {
                    setTargetLevel(mediaLevel);
                    setTargetAttribute(mediaAttribute);
                    setTargetPlatform(platformCategory);
                    setReportErrorFields({ level: false, attribute: false, platform: false });
                    setReportReason("");
                    setShowErrorReportModal(true);
                  }}
                  className="inline-flex items-center gap-1 text-gray-400 hover:text-red-600 hover:bg-red-50 border border-dashed border-gray-300 hover:border-red-300 px-2 py-0.5 rounded text-[11px] transition-all cursor-pointer shrink-0"
                  title="发现媒体级别、属性或平台分类有偏差？点击报错校准"
                >
                  <AlertCircle className="w-3 h-3 text-red-500" />
                  <span>报错</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {/* 1. 媒体级别 */}
                <span
                  className="bg-gray-100 text-gray-700 border border-gray-200 px-2 py-0.5 rounded text-[11px] font-medium leading-tight shadow-2xs"
                  title="媒体级别"
                >
                  {mediaLevel}
                </span>

                {/* 2. 媒体属性 */}
                {mediaAttribute === "新闻媒体" && (
                  <span
                    className="bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded text-[11px] font-medium leading-tight shadow-2xs"
                    title="媒体属性: 新闻媒体"
                  >
                    新闻媒体
                  </span>
                )}
                {mediaAttribute === "政务发布" && (
                  <span
                    className="bg-blue-50 text-blue-600 border border-blue-200 px-2 py-0.5 rounded text-[11px] font-medium leading-tight shadow-2xs"
                    title="媒体属性: 政务发布"
                  >
                    政务发布
                  </span>
                )}
                {mediaAttribute === "商业媒体" && (
                  <span
                    className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[11px] font-medium leading-tight shadow-2xs"
                    title="媒体属性: 商业媒体"
                  >
                    商业媒体
                  </span>
                )}

                {/* 3. 平台分类 (APP、电视、广播、短视频、社交媒体、网站、纸媒等) */}
                <span
                  className="inline-flex items-center gap-1 bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] px-2 py-0.5 rounded text-[11px] font-medium leading-tight shadow-2xs"
                  title={`平台分类: ${platformCategory}`}
                >
                  <span>{platformCategory}</span>
                </span>
              </div>
            </div>

            {/* Col 3: IP属地 (IP Icon on left, MapPin on right of region) */}
            <div className="lg:col-span-3 flex items-center gap-2 border-t lg:border-t-0 lg:border-l border-gray-200/70 pt-2 lg:pt-0 lg:pl-4">
              <div className="flex items-center gap-1 text-gray-600 shrink-0 text-[12px]">
                <Network className="w-3.5 h-3.5 text-[#2563EB]" />
                <span className="text-gray-500">IP属地:</span>
              </div>

              {/* Region Text */}
              <span className="text-[13px] font-medium text-gray-900 truncate">
                {currentRegion}
              </span>

              {/* Coordinate MapPin Icon placed to the RIGHT of region */}
              <button
                onClick={() => setShowLocationModal(true)}
                className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors cursor-pointer shrink-0"
                title="点击查看具体地理坐标与地图位置"
              >
                <MapPin className="w-3.5 h-3.5 text-red-500" />
              </button>
            </div>
          </div>

          {/* ================= 4. 固定五层级版式排列（1.AI智能摘要 -> 2.处置建议 -> 3.网页快照 -> 4.原文截图 -> 5.相似信息） ================= */}
          <div className="flex flex-col space-y-6">
            {/* 【第一层级】AI 智能摘要（按钮态与内容态固定在此层级） */}
            {renderAiSummaryModule()}

            {/* 【第二层级】处置建议（按钮态与内容态固定在此层级） */}
            {renderDisposalSuggestionModule()}

            {/* 【第三层级】网页快照（各版式主体内容） */}
            <section id="detail-level-3-snapshot" className="pt-1 font-sans">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EFE8DC] flex-wrap gap-2">
                <div className="flex items-center gap-2 text-[16px] font-bold text-[#2D1810]">
                  <div className="w-6 h-6 rounded-md bg-[#FAF6EE] border border-[#EADFCB] flex items-center justify-center text-[#8C6B39]">
                    <FileText className="w-4 h-4 stroke-[2]" />
                  </div>
                  <span>网页快照</span>
                </div>

                {/* 电视版式顶部视频信息与下载 */}
                {layoutType === "tv" && (
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <span>全长: 02分11秒</span>
                      <span className="text-gray-300">|</span>
                      <span>视频大小: 1.3M</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast("已开始下载该电视报道高清视频片段", "info")}
                      className="flex items-center gap-1.5 border border-[#EADFCB] text-[#8C6B39] hover:bg-[#FAF6EE] px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>下载视频</span>
                    </button>
                  </div>
                )}

                {/* 广播版式顶部音频信息与下载音频按钮 */}
                {layoutType === "radio" && (
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <span>全长: 02分11秒</span>
                      <span className="text-gray-300">|</span>
                      <span>音频大小: 1.3M</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast("已开始下载该广播音频原片文件", "success")}
                      className="flex items-center gap-1.5 border border-[#EADFCB] bg-[#FAF6EE] text-[#8C6B39] hover:bg-[#F2E8D5] px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>下载音频</span>
                    </button>
                  </div>
                )}
              </div>

              {/* ----- Layout A: 图文 (Image-Text) ----- */}
              {layoutType === "image_text" && (
                <div className="flex flex-col space-y-5">
                  <div className="relative rounded-xl overflow-hidden border border-gray-100 shadow-sm group">
                    <img
                      src={
                        article.image ||
                        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80"
                      }
                      alt="文章主图"
                      className="w-full max-h-[380px] object-cover"
                    />
                    <div className="absolute bottom-3 left-3 bg-red-600/90 text-white p-1 rounded">
                      <ImageIcon className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <div className="text-[15px] text-gray-700 leading-[1.8] text-justify space-y-4 font-sans">
                    <p className="indent-8">
                      近日，<span className="text-red-600 font-medium">{currentRegion}</span> 28岁的小林在父母陪同下，神色恍惚地走进派出所报案，母亲情绪激动，称儿子被交往两年的女友于婕欺骗、偷窃。据小林初步统计，自己被骗近40万元。
                    </p>
                    <p className="indent-8">
                      小林回忆，他和女友于婕经朋友介绍认识，女友比他小3岁，条件匹配的两人很快确定了恋爱关系。在小林心里，从一开始就是奔着结婚去的，在一起没多久，于婕提出让他每月上交一半工资时，他几乎没有犹豫就答应了。
                    </p>
                    <p className="indent-8">
                      每月发薪日，小林都会按时给女友转账。周末，小林还会驱车200公里来回接送女友，两人见面几小时就主动转账5000元……而这份“甜蜜”，在小林父母眼中却透着反常。据小林母亲说，这个女孩子总让儿子买名牌衣服，买回来以后我们就感觉衣服像假的，但是从来没有拿去鉴定过。
                    </p>
                  </div>
                </div>
              )}

              {/* ----- Layout B: 电子报 (Digital Newspaper / E-Paper) ----- */}
              {layoutType === "epaper" && (
                <div className="flex flex-col space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    <div className="md:col-span-5 flex flex-col">
                      <div
                        onClick={() => setShowNewspaperZoom(true)}
                        className="relative border-2 border-gray-300 bg-white p-2 rounded shadow-md cursor-pointer group hover:border-[#8C6B39] transition-all overflow-hidden"
                      >
                        <div className="border-b border-gray-400 pb-1 mb-2 flex items-center justify-between text-[11px] text-gray-600 font-serif">
                          <span className="font-bold text-red-700">新闻 3</span>
                          <span className="text-[10px] text-gray-400">株洲日报</span>
                        </div>

                        <div className="text-[13px] font-black text-gray-900 border-b border-gray-300 pb-1 mb-2 leading-tight">
                          靶向整治提升基层监督质效
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 mb-2">
                          <img
                            src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=400&q=80"
                            alt="基层农务监督"
                            className="w-full h-24 object-cover rounded border border-gray-200"
                          />
                          <div className="text-[9px] text-gray-500 leading-tight space-y-1 overflow-hidden h-24">
                            <p className="font-bold text-gray-800">助力农耕环境监督</p>
                            <p className="line-clamp-4">
                              深入田间地头开展靶向精准监督，压实各项惠农助农政策落地见效。
                            </p>
                          </div>
                        </div>

                        <div className="text-[8.5px] text-gray-400 leading-tight space-y-1 font-serif line-clamp-3">
                          <p>怪潮来、片红初瘦，半分春事风雨。丹山碧水含离恨，有脚阳春难驻。</p>
                          <p>阳关唱，画鹘徘徊东渚。相逢知又何处。摩挲老剑雄心在，对酒细评今古。</p>
                        </div>

                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-medium">
                          <ZoomIn className="w-4 h-4" />
                          <span>点击放大查看报纸原版</span>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-7 flex flex-col text-[14.5px] text-gray-700 leading-[1.8] font-sans space-y-3">
                      <p className="indent-6">
                        怪潮来、片红初瘦，半分春事风雨。丹山碧水含离恨，有脚阳春难驻。芳草渡。似叫住东君，满树黄鹂语。无端杜宇。报采石矶头，惊涛屋大，寒色要春护。
                      </p>
                      <p className="indent-6">
                        阳关唱，画鹘徘徊东渚。相逢知又何处。摩挲老剑雄心在，对酒细评今古。君此去。几万里东南，只手擎天柱。长生寿母。更稳步安舆，三槐堂上，好看彩衣舞。
                      </p>
                    </div>
                  </div>

                  <div className="text-[15px] text-gray-700 leading-[1.8] text-justify space-y-4 font-sans pt-2 border-t border-gray-100">
                    <p className="indent-8">
                      深入推进党风廉政建设与基层治理相融互促，坚决斩断伸向惠民资金的黑手，让人民群众在每一项政策落实中感受到实实在在的公平正义。
                    </p>
                  </div>
                </div>
              )}

              {/* ----- Layout C: 电视 (TV / Video Broadcast) ----- */}
              {layoutType === "tv" && (
                <div className="flex flex-col space-y-5">
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video shadow-lg group">
                    <img
                      src="https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80"
                      alt="新闻联播演播室"
                      className="w-full h-full object-cover"
                    />

                    <div className="absolute top-4 left-4 flex flex-col leading-none text-white drop-shadow-md select-none">
                      <div className="flex items-center gap-1">
                        <span className="font-black text-sm tracking-tighter">CCTV</span>
                        <span className="bg-red-600 text-white font-black text-[10px] px-1 py-0.2 rounded">
                          1
                        </span>
                      </div>
                      <span className="text-[9px] font-bold tracking-widest mt-0.5 opacity-90">
                        综合
                      </span>
                    </div>

                    {!isVideoPlaying && (
                      <button
                        type="button"
                        onClick={() => setIsVideoPlaying(true)}
                        className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-transform hover:scale-110 cursor-pointer backdrop-blur-xs"
                      >
                        <Play className="w-6 h-6 fill-white ml-0.5" />
                      </button>
                    )}

                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 pt-6 flex items-center justify-between text-white text-xs font-sans">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setIsVideoPlaying(!isVideoPlaying)}
                          className="hover:text-amber-400 transition-colors cursor-pointer"
                        >
                          {isVideoPlaying ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current" />
                          )}
                        </button>
                        <span className="font-mono text-[11.5px]">
                          {formatTime(videoProgress)} / 02:11
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const speeds = ["1.0X", "1.25X", "1.5X", "2.0X"];
                            const nextIdx = (speeds.indexOf(videoSpeed) + 1) % speeds.length;
                            setVideoSpeed(speeds[nextIdx]);
                          }}
                          className="px-1.5 py-0.5 rounded bg-white/20 hover:bg-white/30 text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          {videoSpeed}
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsVideoMuted(!isVideoMuted)}
                          className="hover:text-amber-400 transition-colors cursor-pointer"
                        >
                          {isVideoMuted ? (
                            <VolumeX className="w-4 h-4" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => showToast("已切换全屏播放模式", "info")}
                          className="hover:text-amber-400 transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="text-[15px] text-gray-700 leading-[1.8] text-justify space-y-4 font-sans pt-1">
                    <p className="indent-8">
                      【电视新闻快讯】本台消息，连日来多次降雨，事发地地势险峻水流湍急，现场救援与事故处置工作正紧张有序展开。有关部门已成立专项工作组入驻一线，确保各项调查结论经得起法律与历史检验。
                    </p>
                  </div>
                </div>
              )}

              {/* ----- Layout D: 广播 (Radio / Audio Broadcast) ----- */}
              {layoutType === "radio" && (
                <div className="flex flex-col space-y-5">
                  <div className="bg-gradient-to-r from-[#282F3B] to-[#1E242E] rounded-2xl p-5 text-white shadow-xl flex items-center gap-6 relative overflow-hidden font-sans border border-gray-700">
                    <div className="relative shrink-0 flex items-center justify-center">
                      <div
                        className={`w-20 h-20 rounded-full bg-[#111] border-4 border-gray-700 shadow-2xl flex items-center justify-center transition-transform duration-700 ${
                          isAudioPlaying ? "animate-[spin_6s_linear_infinite]" : ""
                        }`}
                      >
                        <div className="w-16 h-16 rounded-full border border-gray-800 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full border border-gray-800 flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center shadow-inner">
                              <button
                                type="button"
                                onClick={() => setIsAudioPlaying(!isAudioPlaying)}
                                className="w-6 h-6 rounded-full bg-white/90 text-orange-600 flex items-center justify-center hover:scale-110 transition-transform cursor-pointer shadow"
                              >
                                {isAudioPlaying ? (
                                  <Pause className="w-3 h-3 fill-current" />
                                ) : (
                                  <Play className="w-3 h-3 fill-current ml-0.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="text-[15px] font-bold text-gray-100 truncate mb-2">
                        北京新闻广播-整点快报
                      </div>

                      <div className="flex items-center gap-1 h-8 mb-2">
                        <span className="font-mono text-[11px] text-gray-400 mr-2 shrink-0">
                          {formatTime(audioProgress, true)}
                        </span>
                        <div className="flex-1 flex items-center justify-between gap-[2px] h-6 overflow-hidden">
                          {[
                            20, 45, 60, 30, 80, 95, 40, 70, 85, 100, 60, 40, 75,
                            90, 50, 30, 65, 80, 95, 40, 30, 50, 70, 85, 60, 40,
                            30, 20, 15,
                          ].map((height, barIdx) => {
                            const isPlayed = barIdx / 30 <= audioProgress / 100;
                            return (
                              <div
                                key={barIdx}
                                style={{ height: `${height}%` }}
                                className={`w-1 rounded-full transition-all duration-300 ${
                                  isPlayed
                                    ? "bg-gradient-to-t from-orange-500 to-amber-400 shadow-xs"
                                    : "bg-gray-600/80"
                                } ${isAudioPlaying ? "animate-pulse" : ""}`}
                              />
                            );
                          })}
                        </div>
                        <span className="font-mono text-[11px] text-gray-400 ml-2 shrink-0">
                          01:30:05
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10.5px] text-gray-400 font-mono">
                        <span>{formatTime(audioProgress, true)}</span>
                        <span className="text-gray-500">44.1kHz · 128kbps 立体声</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-[15px] text-gray-700 leading-[1.8] text-justify space-y-4 font-sans pt-1">
                    <p className="indent-8">
                      【广播电台现场录音转写】观众朋友大家好，欢迎收听整点新闻快报。针对近期网络高度聚焦的舆情事件，我们联系到了现场前方采访调查员，为您带来第一手核实与权威通报。
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* 【第四层级】原文截图（按钮态与内容态固定在此层级） */}
            {renderScreenshotModule()}
          </div>

          {/* ================= 【第五层级】相似信息 模块（固定在最底部） ================= */}
          <div id="detail-level-5-similar" className="mt-8 pt-6 border-t border-[#EFE8DC] font-sans">
            <section>
              <div className="flex items-center gap-2 text-[16px] font-bold text-[#2D1810]">
                <div className="w-6 h-6 rounded-md bg-[#FAF6EE] border border-[#EADFCB] flex items-center justify-center text-[#8C6B39]">
                  <FileText className="w-4 h-4 stroke-[2]" />
                </div>
                <span>相似信息 (3)</span>
              </div>

              <div className="mt-3.5 divide-y divide-[#F0ECE4]">
                {[
                  {
                    id: "sim-1",
                    tone: "负",
                    platformTag: "电视",
                    levelTag: "中央级",
                    attrTag: "新闻媒体",
                    title: article.title || "我的探秘，才刚刚开始，俞孔坚教授巴西坠机遇难",
                    source: "新浪微博",
                    author: "儒风儒动",
                    authorId: "3884046381",
                    time: article.timestamp || "2026-01-12 12:22:33",
                  },
                  {
                    id: "sim-2",
                    tone: "负",
                    platformTag: "电视",
                    levelTag: "中央级",
                    attrTag: "新闻媒体",
                    title: article.title || "我的探秘，才刚刚开始，俞孔坚教授巴西坠机遇难",
                    source: "新浪微博",
                    author: "儒风儒动",
                    authorId: "3884046381",
                    time: article.timestamp || "2026-01-12 12:22:33",
                  },
                  {
                    id: "sim-3",
                    tone: "负",
                    platformTag: "电视",
                    levelTag: "中央级",
                    attrTag: "新闻媒体",
                    title: article.title || "我的探秘，才刚刚开始，俞孔坚教授巴西坠机遇难",
                    source: "新浪微博",
                    author: "儒风儒动",
                    authorId: "3884046381",
                    time: article.timestamp || "2026-01-12 12:22:33",
                  },
                ].map((simItem) => {
                  const detailHref = `#/monitor/detail/${encodeURIComponent(
                    article.id || "1"
                  )}?simId=${encodeURIComponent(simItem.id)}&title=${encodeURIComponent(
                    simItem.title
                  )}&source=${encodeURIComponent(simItem.source)}&author=${encodeURIComponent(
                    simItem.author
                  )}&uid=${encodeURIComponent(simItem.authorId)}&time=${encodeURIComponent(
                    simItem.time
                  )}&platform=${encodeURIComponent(
                    simItem.platformTag
                  )}&level=${encodeURIComponent(simItem.levelTag)}&attr=${encodeURIComponent(
                    simItem.attrTag
                  )}`;

                  return (
                    <a
                      key={simItem.id}
                      href={detailHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        setActiveSimilarItemTitle(simItem.title);
                        showToast(`已在新浏览器页签打开相似信息详情：${simItem.source} · ${simItem.author}`, "info");
                      }}
                      className="block py-3.5 first:pt-1 hover:bg-[#FAF8F5] rounded-lg px-2 -mx-2 transition-colors cursor-pointer group"
                      title="点击在新浏览器页签中打开该条相似信息的完整详情页"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="bg-[#F04438] text-white text-[12px] font-medium px-2 py-0.5 rounded leading-tight">
                          {simItem.tone}
                        </span>
                        <span className="bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] text-[12px] font-medium px-2 py-0.5 rounded leading-tight">
                          {simItem.platformTag}
                        </span>
                        <span className="bg-[#8C6B39] text-white text-[12px] font-medium px-2 py-0.5 rounded leading-tight">
                          {simItem.levelTag}
                        </span>
                        <span className="bg-[#F4F1EA] text-[#6D5135] border border-[#E2DCCE] text-[12px] font-medium px-2 py-0.5 rounded leading-tight">
                          {simItem.attrTag}
                        </span>
                        <span className="text-[15px] font-bold text-[#1a1105] ml-1 group-hover:text-[#8C6B39] transition-colors inline-flex items-center gap-1.5">
                          <span>{simItem.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#8C6B39] transition-opacity" />
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-4 text-[13px] text-[#8C7A6B]">
                        <span>
                          {simItem.source} · {simItem.author} (作者ID: {simItem.authorId})
                        </span>
                        <span>{simItem.time}</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          </div>

          {/* ================= 【第六层级】评论信息 模块（置于相似信息最下方，评论数为 0 时不展示） ================= */}
          {article.commentsList && article.commentsList.length > 0 && (
            <div
              id="detail-level-6-comments"
              className="mt-8 pt-6 border-t border-[#EFE8DC] font-sans"
            >
              <section>
                <div className="flex items-center justify-between gap-3 flex-wrap mb-3.5">
                  <div className="flex items-center gap-2 text-[16px] font-bold text-[#2D1810]">
                    <div className="w-6 h-6 rounded-md bg-[#FAF6EE] border border-[#EADFCB] flex items-center justify-center text-[#8C6B39]">
                      <MessageCircle className="w-4 h-4 stroke-[2]" />
                    </div>
                    <span>评论信息 ({article.commentsList.length})</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-xs">
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#8C6B39]" />
                    <div className="flex items-center gap-0.5 bg-[#FAF8F5] border border-[#E2DCCE] rounded p-0.5 text-[11px]">
                      {COMMENT_SORT_OPTIONS.map((opt) => {
                        const isActive = commentSortOption === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setCommentSortOption(opt.value)}
                            className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                              isActive
                                ? "bg-[#8C6B39] text-white font-semibold"
                                : "text-gray-600 hover:text-[#8C6B39] hover:bg-white"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E5DFD3] bg-white divide-y divide-[#F1EDE4]">
                  {sortArticleComments(
                    article.commentsList,
                    commentSortOption,
                  ).map((cmt) => {
                    const toneBadge =
                      cmt.tonal === "positive"
                        ? { label: "正", cls: "bg-[#10B981]" }
                        : cmt.tonal === "negative"
                        ? { label: "负", cls: "bg-[#EF4444]" }
                        : { label: "中", cls: "bg-[#2B7FFF]" };
                    return (
                      <div
                        key={cmt.id}
                        className="px-4 py-3.5 flex items-start justify-between gap-4 hover:bg-[#FAF8F4] transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-start gap-2.5">
                            <span
                              className={`mt-0.5 w-5 h-5 rounded text-[11px] font-bold text-white flex items-center justify-center shrink-0 ${toneBadge.cls}`}
                            >
                              {toneBadge.label}
                            </span>
                            <p className="text-[13.5px] text-gray-800 leading-relaxed break-words">
                              {cmt.content}
                            </p>
                          </div>
                          <div className="pl-7 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                            <span>{cmt.source}</span>
                            <span>IP属地： {cmt.ipRegion}</span>
                            <span className="font-mono tabular-nums">
                              {cmt.timestamp}
                            </span>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-1 text-xs text-gray-500 font-mono tabular-nums shrink-0 pt-0.5">
                          <Heart className="w-3.5 h-3.5 text-gray-400" />
                          <span>{cmt.likeCount}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* ================= 5. Fixed Bottom Action Bar ================= */}
        <div className="border-t border-gray-200 bg-white py-2.5 px-6 shrink-0 flex items-center justify-around shadow-lg font-sans">
          {/* 1. 复制 */}
          <button
            onClick={handleCopyContent}
            className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
          >
            <Copy className="w-5 h-5 text-[#E67E22]" />
            <span className="text-[12px] text-gray-700 font-medium leading-none">复制</span>
          </button>

          {/* 2. 数仓操作：在数据仓库中为"移出数仓"，在监测方案中为"加入数仓" */}
          {isWarehouseMode ? (
            <button
              onClick={() => onToggleDatabase(article)}
              className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
              title="从当前数据仓库移出"
            >
              <FolderMinus className="w-5 h-5 text-[#EF4444]" />
              <span className="text-[12px] text-[#EF4444] font-medium leading-none">
                移出数仓
              </span>
            </button>
          ) : (
            <button
              onClick={() => onToggleDatabase(article)}
              className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
            >
              <FolderPlus
                className={`w-5 h-5 ${
                  isSavedToDatabase ? "text-[#10B981]" : "text-[#2563EB]"
                }`}
              />
              <span className="text-[12px] text-gray-700 font-medium leading-none">
                {isSavedToDatabase ? "已在数仓" : "加入数仓"}
              </span>
            </button>
          )}

          {/* 3. AI分析 */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
            }}
            className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
          >
            <Sparkles className="w-5 h-5 text-[#9333EA]" />
            <span className="text-[12px] text-gray-700 font-medium leading-none">AI分析</span>
          </button>

          {/* 4. 推送 */}
          <button
            onClick={() => onPush(article)}
            className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
          >
            <Send className="w-5 h-5 text-[#10B981]" />
            <span className="text-[12px] text-gray-700 font-medium leading-none">推送</span>
          </button>

          {/* 5. 指令流转 */}
          <button
            onClick={() => onInstruction(article)}
            className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
          >
            <ArrowRightLeft className="w-5 h-5 text-[#0D9488]" />
            <span className="text-[12px] text-gray-700 font-medium leading-none">指令流转</span>
          </button>



          {/* 6. 删除 */}
          <button
            onClick={() => onDelete(article.id)}
            className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
          >
            <Trash2 className="w-5 h-5 text-[#EF4444]" />
            <span className="text-[12px] text-gray-700 font-medium leading-none">删除</span>
          </button>

          {/* 7. 下载视频（视频内容、电视才有此按钮） */}
          {canDownloadVideo && (
            <button
              onClick={() =>
                showToast(
                  isTvChannel
                    ? "已开始下载该电视视频文件"
                    : "已开始下载视频文件",
                  "success",
                )
              }
              className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
            >
              <Download className="w-5 h-5 text-[#8C6B39]" />
              <span className="text-[12px] text-gray-700 font-medium leading-none">下载视频</span>
            </button>
          )}

          {/* 8. 下载音频（广播数据下展示此按钮） */}
          {canDownloadAudio && (
            <button
              onClick={() =>
                showToast("已开始下载该广播音频原片文件", "success")
              }
              className="flex flex-col items-center justify-center gap-1 group hover:opacity-80 transition-opacity cursor-pointer p-1.5"
            >
              <Download className="w-5 h-5 text-[#8C6B39]" />
              <span className="text-[12px] text-gray-700 font-medium leading-none">下载音频</span>
            </button>
          )}
        </div>

        {/* ================= 6. Map Location Modal (点击坐标位置图标弹出) ================= */}
        {showLocationModal && (
          <div
            className="fixed inset-0 z-[130] bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setShowLocationModal(false)}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-gray-100 font-sans"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">地理位置定位详情</h3>
                    <p className="text-xs text-gray-400">IP解析与物理归属地核验</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLocationModal(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3.5 mb-6 text-sm">
                <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">归属省份/城市:</span>
                    <span className="font-bold text-gray-800">{currentRegion} · 西安市</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">经纬度坐标:</span>
                    <span className="font-mono text-gray-700 font-semibold">108.9398° E, 34.3416° N</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">网络运营商:</span>
                    <span className="text-gray-700">中国电信骨干网节点</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">解析精度:</span>
                    <span className="text-emerald-600 font-medium">城市级（置信度 99.2%）</span>
                  </div>
                </div>

                <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-800 leading-relaxed">
                  💡 提示：该归属地由权威 IP 库基于数据包网络路由节点解析，可直接点击下方跳转外部地图查看地理位置实况。
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    const mapUrl = `https://ditu.amap.com/search?query=${encodeURIComponent(
                      `${currentRegion} 西安市`,
                    )}`;
                    window.open(mapUrl, "_blank", "noopener,noreferrer");
                  }}
                  className="flex-1 bg-[#8C6B39] hover:bg-[#78482A] text-white py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                >
                  <Map className="w-4 h-4" />
                  <span>跳转外部地图查看</span>
                </button>
                <button
                  onClick={() => setShowLocationModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-medium transition-colors cursor-pointer"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Newspaper Full Page Zoom Modal */}
        {showNewspaperZoom && (
          <div
            className="fixed inset-0 z-[120] bg-black/75 flex items-center justify-center p-4 backdrop-blur-xs"
            onClick={() => setShowNewspaperZoom(false)}
          >
            <div
              className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b pb-3 mb-4">
                <div className="font-bold text-gray-900 text-lg">
                  株洲日报 · 第1版 · 报纸原版高清快照
                </div>
                <button
                  onClick={() => setShowNewspaperZoom(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="border border-gray-300 p-4 rounded bg-[#FAF8F5]">
                <div className="border-b-2 border-red-700 pb-2 mb-3 flex justify-between items-end">
                  <div className="text-2xl font-black text-red-700 font-serif">
                    株洲日报
                  </div>
                  <div className="text-xs text-gray-500">2026年1月12日 星期一 · 新闻3版</div>
                </div>
                <h3 className="text-xl font-black text-gray-900 mb-3">
                  靶向整治提升基层监督质效
                </h3>
                <img
                  src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=800&q=80"
                  alt="全版大图"
                  className="w-full h-64 object-cover rounded mb-4"
                />
                <p className="text-sm text-gray-700 leading-relaxed indent-6">
                  怪潮来、片红初瘦，半分春事风雨。丹山碧水含离恨，有脚阳春难驻。芳草渡。似叫住东君，满树黄鹂语。无端杜宇。报采石矶头，惊涛屋大，寒色要春护。阳关唱，画鹘徘徊东渚。相逢知又何处。摩挲老剑雄心在，对酒细评今古。
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ===================== 媒体信息报错反馈弹窗 (z-[120]) ===================== */}
        {showErrorReportModal && (
          <div
            className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
            onClick={() => setShowErrorReportModal(false)}
          >
            <div
              className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-200 overflow-hidden animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-red-50/70 via-white to-amber-50/50 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold text-gray-900 leading-tight">
                      媒体信息纠错与报错
                    </h3>
                    <p className="text-[11.5px] text-gray-500 mt-0.5">
                      若系统自动识别的媒体级别、属性或分类存在误差，欢迎纠错反馈
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowErrorReportModal(false)}
                  className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* 1. 当前系统识别信息展示 */}
                <div className="bg-[#FAF8F5] border border-[#EFE8DC] rounded-xl p-3.5">
                  <span className="text-[11.5px] font-bold text-gray-600 block mb-2">
                    当前系统识别信息
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-white border border-gray-200/80 rounded-lg p-2 shadow-2xs">
                      <span className="text-gray-400 text-[11px] block mb-0.5">媒体级别</span>
                      <span className="font-semibold text-gray-800">{mediaLevel}</span>
                    </div>
                    <div className="bg-white border border-gray-200/80 rounded-lg p-2 shadow-2xs">
                      <span className="text-gray-400 text-[11px] block mb-0.5">媒体属性</span>
                      <span className="font-semibold text-amber-700">{mediaAttribute}</span>
                    </div>
                    <div className="bg-white border border-gray-200/80 rounded-lg p-2 shadow-2xs">
                      <span className="text-gray-400 text-[11px] block mb-0.5">平台分类</span>
                      <span className="font-semibold text-[#8C6B39] truncate block" title={platformCategory}>
                        {platformCategory}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. 选择报错项 */}
                <div>
                  <label className="text-[13px] font-bold text-gray-800 block mb-2">
                    请选择存在偏差的字段（可多选）：
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { key: "level", label: "媒体级别有误" },
                      { key: "attribute", label: "媒体属性有误" },
                      { key: "platform", label: "平台分类有误" },
                    ].map((item) => {
                      const isChecked = reportErrorFields[item.key as keyof typeof reportErrorFields];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() =>
                            setReportErrorFields((prev) => ({
                              ...prev,
                              [item.key]: !prev[item.key as keyof typeof reportErrorFields],
                            }))
                          }
                          className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                            isChecked
                              ? "bg-red-50 text-red-700 border-red-300 font-bold shadow-2xs"
                              : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                          }`}
                        >
                          <div
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] border ${
                              isChecked
                                ? "bg-red-600 border-red-600 text-white"
                                : "border-gray-300 bg-white"
                            }`}
                          >
                            {isChecked ? "✓" : ""}
                          </div>
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. 动态纠错输入项 */}
                {reportErrorFields.level && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800">更正媒体级别为：</span>
                      <span className="text-[11px] text-gray-400">请选择实际适用的级别</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {["中央级", "部委级", "中央级部委级", "省级", "地市级", "区县级", "乡镇级"].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setTargetLevel(lvl)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer ${
                            targetLevel === lvl
                              ? "bg-[#8C6B39] text-white border-[#8C6B39] shadow-xs"
                              : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {reportErrorFields.attribute && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800">更正媒体属性为：</span>
                      <span className="text-[11px] text-gray-400">请选择正确的属性性质</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { name: "新闻媒体", color: "text-red-600" },
                        { name: "政务发布", color: "text-blue-600" },
                        { name: "商业媒体", color: "text-amber-700" },
                      ].map((attr) => (
                        <button
                          key={attr.name}
                          type="button"
                          onClick={() => setTargetAttribute(attr.name)}
                          className={`px-3 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer ${
                            targetAttribute === attr.name
                              ? "bg-[#8C6B39] text-white border-[#8C6B39] shadow-xs"
                              : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          {attr.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {reportErrorFields.platform && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800">更正平台分类为：</span>
                      <span className="text-[11px] text-gray-400">快速点选或手动输入</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "APP",
                        "电视",
                        "广播",
                        "社交媒体",
                        "短视频",
                        "长视频",
                        "网站",
                        "纸媒",
                        "问政平台",
                        "互动栏目",
                      ].map((plat) => (
                        <button
                          key={plat}
                          type="button"
                          onClick={() => setTargetPlatform(plat)}
                          className={`px-2.5 py-1 rounded text-[11.5px] font-medium border transition-all cursor-pointer ${
                            targetPlatform === plat
                              ? "bg-[#8C6B39] text-white border-[#8C6B39] shadow-xs"
                              : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          {plat}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={targetPlatform}
                      onChange={(e) => setTargetPlatform(e.target.value)}
                      placeholder="或输入自定义平台分类（如：APP、电视、广播、纸媒等）"
                      className="w-full mt-1.5 text-xs bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-[#8C6B39]"
                    />
                  </div>
                )}

                {/* 4. 理由说明 */}
                <div>
                  <label className="text-[12.5px] font-bold text-gray-800 block mb-1">
                    报错补充说明（选填）：
                  </label>
                  <textarea
                    rows={2}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="请输入纠错说明或依据（如：该账号为省级主流融媒体官方认证号，非普通商业自媒体）..."
                    className="w-full text-xs border border-gray-200 rounded-xl p-2.5 outline-none focus:border-[#8C6B39] resize-none"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-3.5 bg-gray-50 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowErrorReportModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-200/60 transition-colors cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={isSubmittingReport}
                  onClick={() => {
                    const hasSelected =
                      reportErrorFields.level ||
                      reportErrorFields.attribute ||
                      reportErrorFields.platform;
                    if (!hasSelected) {
                      showToast("请至少勾选一项需要纠错的字段（如媒体级别、属性或分类）", "error");
                      return;
                    }
                    setIsSubmittingReport(true);
                    setTimeout(() => {
                      if (reportErrorFields.level) setCustomMediaLevel(targetLevel);
                      if (reportErrorFields.attribute) setCustomMediaAttribute(targetAttribute);
                      if (reportErrorFields.platform) setCustomPlatformCategory(targetPlatform);

                      setIsSubmittingReport(false);
                      setShowErrorReportModal(false);
                      showToast("媒体信息报错已提交，系统已即时校准并记录反馈！", "success");
                    }, 300);
                  }}
                  className="flex items-center gap-1.5 bg-[#8C6B39] hover:bg-[#78482A] text-white px-5 py-2 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSubmittingReport ? "提交中..." : "提交报错"}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= 8. 原文截图高清预览弹窗 ================= */}
        {showScreenshotPreviewModal && (
          <div
            className="fixed inset-0 z-[145] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
            onClick={() => setShowScreenshotPreviewModal(false)}
          >
            <div
              className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-gray-200 font-sans animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Browser Header */}
              <div className="bg-[#FAF8F5] border-b border-[#E2DCCE] px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#E59849]" />
                  <span className="w-3 h-3 rounded-full bg-[#8C6B39]" />
                  <span className="w-3 h-3 rounded-full bg-[#10B981]" />
                  <span className="ml-2 text-xs font-bold text-[#593E1A]">原文网页实时取证快照</span>
                </div>
                <div className="flex-1 max-w-md bg-white border border-[#E2DCCE] rounded-md px-3 py-1 text-[11px] text-gray-500 font-mono truncate">
                  {article.originalUrl || article.url || "https://weibo.com/3884046381/status_snapshot"}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      showToast("已导出原文高清取证长图（含时间戳与哈希校验）", "success");
                    }}
                    className="inline-flex items-center gap-1 bg-[#8C6B39] hover:bg-[#72542B] text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>下载取证截图</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowScreenshotPreviewModal(false)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Snapshot Body */}
              <div className="p-8 max-h-[75vh] overflow-y-auto bg-[#F8FAFC]">
                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span className="font-bold text-gray-800">{sourcePlatform}</span>
                      <span>·</span>
                      <span>{authorName} (ID: {publisherUid})</span>
                    </div>
                    <span className="text-xs font-mono text-gray-400">
                      取证存证时间：{article.timestamp || "2026-01-12 12:22:33"}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {activeSimilarItemTitle || article.title || "我的探秘，才刚刚开始，俞孔坚教授巴西坠机遇难"}
                  </h2>
                  {article.image && (
                    <img
                      src={article.image}
                      alt="原文配图"
                      className="w-full max-h-[300px] object-cover rounded-lg border border-gray-100"
                    />
                  )}
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                    {article.snippet ||
                      `围绕「${article.title}」的原始网页发布内容已完成全页面固证存档。系统已自动保存发布者账号、原始排版样式、正文段落及发布时间戳，防止原帖删除或篡改。`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 添加与调整标签弹窗 */}
        {isAddingTag && (
          <TagManagementModal
            article={article}
            initialTags={allTags}
            onClose={() => setIsAddingTag(false)}
            onSaveTags={(newTags) => {
              setLocalOverriddenTags(newTags);
              if (onSetTags) {
                onSetTags(article.id, newTags);
              } else {
                const removed = allTags.filter((t) => !newTags.includes(t));
                const added = newTags.filter((t) => !allTags.includes(t));
                removed.forEach((t) => onRemoveTag?.(article.id, t));
                added.forEach((t) => onAddTag?.(article.id, t));
              }
            }}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
};
