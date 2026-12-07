import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  X,
  RotateCcw,
  Copy,
  ExternalLink,
  QrCode,
  ArrowUpRight,
  Database,
  Radio,
  Send,
  BarChart2,
  Sparkles,
  Play,
  Mic,
  Camera,
  Bot,
  MapPin,
  Plus,
  BookmarkPlus,
  ShieldAlert,
  AlertTriangle,
  AlertCircle,
  Check,
  ArrowLeft,
  RefreshCw,
  MessageCircle,
  Flame,
  FileText,
  Star,
  Tag,
  TrendingUp,
  Calendar,
  AudioLines,
  ScanText,
  FolderPlus,
  Heart,
  EyeOff,
  ArrowUpDown,
  FileSpreadsheet,
  Box,
  HelpCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Article, ArticleCommentItem } from "../../types";
import { getExpandedArticlesPool } from "../../utils/mockDataPool";
import { usePlatformSources } from "../../utils/platformSources";
import { ScrollableInlineFilterPanel } from "../common/ScrollableInlineFilterPanel";
import { ArticleEngagementMetrics } from "../common/ArticleEngagementMetrics";
import {
  COMMENT_SORT_OPTIONS,
  CommentSortOption,
  sortArticleComments,
} from "../../utils/commentSort";
import {
  HighlightedText,
  getMediaChannelLabel,
  getMediaClassificationInfo,
  getArticlePubProperty,
  formatIpProvinceCity,
  parsePublisherInfo,
  PlatformIcon,
  ALL_SENTIMENTS,
  ALL_MEDIA_CHANNELS,
  ALL_COMMON_SOURCES,
  ALL_MEDIA_ATTRIBUTES,
  ALL_MEDIA_LEVELS,
  ALL_READ_STATUSES,
  ALL_PUB_PROPERTIES,
  ALL_DATA_WAREHOUSES,
  ALL_DATA_TAGS,
  ALL_CHINA_PROVINCES,
  isSuspectedAi,
  getArticleWarehouses,
  getArticleDataTags,
  doesArticleMatchCommonSource,
} from "../../utils/articleConstants";
import { MonitorScopeDateTimePicker } from "../common/MonitorScopeDateTimePicker";
import { ArticleDetailDrawer } from "../ArticleDetailDrawer";
import { AddToWarehouseModal } from "../common/AddToWarehouseModal";
import { TagManagementModal } from "../common/TagManagementModal";
import { PushModal } from "../common/PushModal";
import { SpecialIntelligenceModal } from "../common/SpecialIntelligenceModal";
import { AnalysisResultModal } from "../common/AnalysisResultModal";
import { ReceiverPicker } from "../common/ReceiverPicker";
import { TopicAddArticleModal } from "./TopicAddArticleModal";
import {
  TopicImportExcelModal,
  ImportParseResponse,
} from "./TopicImportExcelModal";
import {
  useNotifications,
  FailedImportRow,
} from "../../context/NotificationContext";
import {
  useInfoListDisplayMode,
  ListDisplayModeToggle,
  CompactArticleTitleWithPreview,
  CompactRowMoreMenu,
} from "../common/InfoListDisplayControls";

function hashArticleId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getArticleCommentCount(article: Article): number {
  if (Array.isArray(article.commentsList)) return article.commentsList.length;
  if (typeof article.commentCount === "number") return article.commentCount;
  return (hashArticleId(article.id) % 1800) + 18;
}

export function getArticleLikeCount(article: Article): number {
  if (typeof article.likeCount === "number") return article.likeCount;
  return ((hashArticleId(article.id) * 7) % 9500) + 65;
}

export function getArticleForwardCount(article: Article): number {
  if (typeof article.forwardCount === "number") return article.forwardCount;
  return ((hashArticleId(article.id) * 3) % 920) + 6;
}

export type TopicSortByField =
  | "publishTime"
  | "commentCount"
  | "likeCount"
  | "forwardCount"
  | "readCount";

export type TopicSortOption =
  | "forwardDesc"
  | "commentDesc"
  | "readDesc"
  | "likeDesc"
  | "timeDesc"
  | "timeAsc"
  | "collectDesc";

const TOPIC_SORT_OPTIONS: Array<{
  value: TopicSortOption;
  label: string;
}> = [
  { value: "timeDesc", label: "最新发布" },
  { value: "timeAsc", label: "最早发布" },
  { value: "collectDesc", label: "最新采集" },
  { value: "forwardDesc", label: "转发数降序" },
  { value: "likeDesc", label: "点赞数降序" },
  { value: "commentDesc", label: "评论数降序" },
];

function getValidEngagementMetric(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null;
}

function getSortableArticleMetric(
  article: Article,
  metric: "forwardCount" | "commentCount" | "readCount" | "likeCount",
): number | null {
  switch (metric) {
    case "forwardCount":
      return getValidEngagementMetric(article.forwardCount);
    case "readCount":
      return getValidEngagementMetric(article.readCount);
    case "likeCount":
      return getValidEngagementMetric(article.likeCount);
    case "commentCount": {
      const explicit = getValidEngagementMetric(article.commentCount);
      if (explicit !== null) return explicit;
      if (Array.isArray(article.commentsList)) {
        return article.commentsList.length;
      }
      return null;
    }
  }
}

interface TopicAllInfoViewProps {
  selectedTopic: any;
  activeSubMode?: "propagation" | "all-info" | "comments";
  onChangeSubMode?: (mode: "propagation" | "all-info" | "comments") => void;
  onBackToList?: () => void;
  onSwitchToPropagation?: () => void;
  onEditTopic?: () => void;
  onOpenCloseTopic?: () => void;
  onDeleteTopic?: () => void;
  onConvertToHub?: () => void;
  onOpenReportModal?: () => void;
  onOpenAiStudio?: () => void;
  onFilterDrawerOpenChange?: (isOpen: boolean) => void;
  hideHeader?: boolean;
}

interface QuickSearchPreset {
  id: string;
  name: string;
  filters: {
    sentimentFilters: string[];
    mediaChannelFilters: string[];
    commonSourceFilters: string[];
    mediaAttributeFilters: string[];
    mediaLevelFilters: string[];
    pubPropertyFilters: string[];
    ipFilterType: "全部" | "有 IP 属地" | "无 IP 属地";
    ipFilterKeyword: string;
    pubLocationQuery: string;
    readStatusFilters: string[];
    suspectedAiFilter: string;
    dataWarehouseFilters: string[];
    dataTagFilters: string[];
  };
}

export const TopicAllInfoView: React.FC<TopicAllInfoViewProps> = ({
  selectedTopic,
  activeSubMode = "all-info",
  onChangeSubMode,
  onBackToList,
  onSwitchToPropagation,
  onEditTopic,
  onOpenCloseTopic,
  onDeleteTopic,
  onConvertToHub,
  onOpenReportModal,
  onOpenAiStudio,
  onFilterDrawerOpenChange,
  hideHeader = false,
}) => {
  // 数据删除状态（支持展示「未删除 / 已删除」并切换）
  const [deletedStatusMap, setDeletedStatusMap] = useState<Record<string, boolean>>({});
  const [deletedStatusFilter, setDeletedStatusFilter] = useState<
    "all" | "not_deleted" | "deleted"
  >("all");
  const isArticleDeleted = (articleId: string) =>
    deletedStatusMap[articleId] ?? hashArticleId(articleId) % 7 === 0;
  const handleToggleDeletedStatus = (articleId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextDeleted = !isArticleDeleted(articleId);
    setDeletedStatusMap((prev) => ({ ...prev, [articleId]: nextDeleted }));
    showToast(nextDeleted ? "已标记为已删除" : "已恢复为未删除", "info");
  };
  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<
    "success" | "info" | "loading" | "error"
  >("success");

  const showToast = (
    msg: string,
    type: "success" | "info" | "loading" | "error" = "success",
  ) => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const [displayMode, setDisplayMode] = useInfoListDisplayMode();

  // Articles pool (enriched with commentsList for topic comments tab & detail drawer)
  const [articles, setArticles] = useState<Article[]>(() => {
    const basePool = getExpandedArticlesPool(150);
    const seedCommentArticles: Article[] = [
      {
        ...(basePool[0] || {}),
        id: "topic-cmt-art-1",
        tonal: "neutral",
        sourceTag: "新浪微博",
        publisher: "新浪微博 · 中国天气",
        authorId: "weather_cn",
        ipRegion: "北京",
        timestamp: "2026-11-17 17:10:00",
        title:
          "寒潮开启“破冰行动”哪天到你家？宝子们，寒潮开足马力冲过来啦！中东部冷冻套餐上线，从西北东部→",
        snippet:
          "寒潮开启“破冰行动”哪天到你家？受强冷空气东移南下影响，中东部多地将迎来大风降温及雨雪天气，请各地公众提前做好防寒保暖准备。",
        commentCount: 1,
        commentsList: [
          {
            id: "cmt-101",
            tonal: "neutral",
            content: "关注",
            source: "微博-是伊伊伊呀",
            ipRegion: "北京",
            timestamp: "2026-11-17 17:19:41",
            likeCount: 0,
            viewpointMatched: true,
          },
        ],
      },
      {
        ...(basePool[1] || {}),
        id: "topic-cmt-art-2",
        tonal: "positive",
        sourceTag: "短视频",
        publisher: "抖音 · 民生气象站",
        authorId: "dy_weather01",
        ipRegion: "广东",
        timestamp: "2026-11-17 17:18:15",
        title: "降温了，大家注意保暖。",
        snippet:
          "新一轮降温天气过程已经抵达，早晚温差明显加大，提醒广大市民朋友外出及时添衣保暖，谨防感冒。",
        commentCount: 1,
        commentsList: [
          {
            id: "cmt-102",
            tonal: "positive",
            content: "[玫瑰][玫瑰][玫瑰][比心][比心][比心]",
            source: "抖音-延芝",
            ipRegion: "广东",
            timestamp: "2026-11-17 17:25:06",
            likeCount: 0,
            viewpointMatched: false,
          },
        ],
      },
      {
        ...(basePool[2] || {}),
        id: "topic-cmt-art-3",
        tonal: "neutral",
        sourceTag: "短视频",
        publisher: "抖音 · 乡野纪实",
        authorId: "dy_countryside",
        ipRegion: "陕西",
        timestamp: "2026-11-17 16:58:00",
        title:
          "🤪🤪🤪#百变天气 #大风中雪降温 #大雪过后乡村的麦田 #雪花飘落田间地头",
        snippet:
          "大风中雪降温来袭，大雪过后乡村的麦田披上一层银装，雪花飘落田间地头，瑞雪兆丰年。",
        commentCount: 3,
        commentsList: [
          {
            id: "cmt-103",
            tonal: "neutral",
            content: "下雪啦",
            source: "抖音-钱多多",
            ipRegion: "江苏",
            timestamp: "2026-11-17 17:34:30",
            likeCount: 0,
            viewpointMatched: true,
          },
          {
            id: "cmt-104",
            tonal: "neutral",
            content: "这去年的吧[看]",
            source: "抖音-波妞宗介",
            ipRegion: "陕西",
            timestamp: "2026-11-17 17:20:56",
            likeCount: 0,
            viewpointMatched: false,
          },
          {
            id: "cmt-105",
            tonal: "neutral",
            content: "下雪了？",
            source: "抖音-@小唐卡斯罗护卫犬",
            ipRegion: "陕西",
            timestamp: "2026-11-17 17:05:20",
            likeCount: 0,
            viewpointMatched: true,
          },
        ],
      },
    ];

    const enrichedPool = basePool.map((art, index) => {
      if (index === 0) {
        const list: ArticleCommentItem[] = [
          {
            id: `cmt-pool-${art.id}-1`,
            tonal: "negative",
            content: "希望相关部门尽快核查清楚，及时向社会公布调查结果。",
            source: "微博-长安观察员",
            ipRegion: "陕西",
            timestamp: "2026-11-17 16:42:18",
            likeCount: 15,
            viewpointMatched: true,
          },
          {
            id: `cmt-pool-${art.id}-2`,
            tonal: "neutral",
            content: "等待官方进一步通报，不信谣不传谣。",
            source: "抖音-秦岭清风",
            ipRegion: "陕西",
            timestamp: "2026-11-17 16:30:05",
            likeCount: 6,
            viewpointMatched: true,
          },
        ];
        return { ...art, commentCount: list.length, commentsList: list };
      }
      if (index === 1) {
        const list: ArticleCommentItem[] = [
          {
            id: `cmt-pool-${art.id}-1`,
            tonal: "positive",
            content: "处置响应很迅速，为一线工作人员点赞！",
            source: "微博-曲江热心市民",
            ipRegion: "陕西",
            timestamp: "2026-11-17 15:18:22",
            likeCount: 8,
            viewpointMatched: true,
          },
        ];
        return { ...art, commentCount: list.length, commentsList: list };
      }
      if (index === 3) {
        const list: ArticleCommentItem[] = [
          {
            id: `cmt-pool-${art.id}-1`,
            tonal: "negative",
            content: "现场配套引导还需要再加强，高峰期确实容易拥堵。",
            source: "快手-关中行者",
            ipRegion: "山西",
            timestamp: "2026-11-17 14:50:11",
            likeCount: 4,
            viewpointMatched: false,
          },
        ];
        return { ...art, commentCount: list.length, commentsList: list };
      }
      // 其余部分文章评论列表置空（测试评论信息为 0 时在网页快照下方不展示）
      // 仅当原文章本身包含任意互动指标时保留 commentCount: 0，全空则保持 undefined
      const hasOriginalMetrics =
        art.readCount !== undefined ||
        art.forwardCount !== undefined ||
        art.likeCount !== undefined ||
        art.commentCount !== undefined;
      return {
        ...art,
        commentCount: hasOriginalMetrics ? 0 : undefined,
        commentsList: [],
      };
    });

    return [...seedCommentArticles, ...enrichedPool];
  });
  const articlesRef = useRef<Article[]>(articles);
  useEffect(() => {
    articlesRef.current = articles;
  }, [articles]);
  const { addNotification } = useNotifications();
  const [, setRecycleBinArticles] = useState<Article[]>([]);

  // =========================================================================
  // 「评论信息」页签专属筛选状态（情感属性 / 观点匹配 / 评论内容 / 来源 / 时间）
  // =========================================================================
  const [commentSortOption, setCommentSortOption] =
    useState<CommentSortOption>("likeDesc");
  const [cmtSentimentFilter, setCmtSentimentFilter] = useState<
    "all" | "positive" | "neutral" | "negative"
  >("all");
  const [cmtOpinionMatchFilter, setCmtOpinionMatchFilter] = useState<
    "all" | "matched" | "unmatched"
  >("all");
  const [cmtContentDraft, setCmtContentDraft] = useState<string>("");
  const [cmtSourceDraft, setCmtSourceDraft] = useState<string>("");
  const [cmtStartDateDraft, setCmtStartDateDraft] = useState<string>("");
  const [cmtEndDateDraft, setCmtEndDateDraft] = useState<string>("");

  const [appliedCmtContent, setAppliedCmtContent] = useState<string>("");
  const [appliedCmtSource, setAppliedCmtSource] = useState<string>("");
  const [appliedCmtStartDate, setAppliedCmtStartDate] = useState<string>("");
  const [appliedCmtEndDate, setAppliedCmtEndDate] = useState<string>("");

  // 「全部信息」批量修改调性下拉状态
  const [isTonalDropdownOpen, setIsTonalDropdownOpen] = useState(false);

  const handleBatchChangeTonal = (tonal: "positive" | "neutral" | "negative") => {
    setIsTonalDropdownOpen(false);
    if (selectedArticleIds.length === 0) {
      showToast("请先勾选需要修改调性的信息", "info");
      return;
    }
    const labelMap = { positive: "正面", neutral: "中性", negative: "负面" };
    setArticles((prev) =>
      prev.map((a) =>
        selectedArticleIds.includes(a.id) ? { ...a, tonal } : a
      )
    );
    showToast(`已将选中的 ${selectedArticleIds.length} 条信息调性修改为「${labelMap[tonal]}」`);
  };

  const handleQueryComments = () => {
    setAppliedCmtContent(cmtContentDraft.trim());
    setAppliedCmtSource(cmtSourceDraft.trim());
    setAppliedCmtStartDate(cmtStartDateDraft);
    setAppliedCmtEndDate(cmtEndDateDraft);
    showToast("已更新评论信息筛选结果", "info");
  };

  const handleResetCommentsFilters = () => {
    setCommentSortOption("likeDesc");
    setCmtSentimentFilter("all");
    setCmtOpinionMatchFilter("all");
    setCmtContentDraft("");
    setCmtSourceDraft("");
    setCmtStartDateDraft("");
    setCmtEndDateDraft("");
    setAppliedCmtContent("");
    setAppliedCmtSource("");
    setAppliedCmtStartDate("");
    setAppliedCmtEndDate("");
    showToast("已重置评论筛选条件", "info");
  };

  // 按主文章聚合筛选并排序后的评论列表
  const filteredCommentGroups = useMemo(() => {
    const groups: { article: Article; comments: ArticleCommentItem[] }[] = [];

    for (const art of articles) {
      if (!art.commentsList || art.commentsList.length === 0) continue;

      const matchedComments = art.commentsList.filter((cmt, cmtIdx) => {
        if (cmtSentimentFilter !== "all" && cmt.tonal !== cmtSentimentFilter) {
          return false;
        }
        if (cmtOpinionMatchFilter !== "all") {
          const isMatched = Boolean((cmt as any).opinionTag) || cmtIdx % 2 === 0;
          if (cmtOpinionMatchFilter === "matched" && !isMatched) return false;
          if (cmtOpinionMatchFilter === "unmatched" && isMatched) return false;
        }
        if (
          appliedCmtContent &&
          !cmt.content.toLowerCase().includes(appliedCmtContent.toLowerCase()) &&
          !art.title.toLowerCase().includes(appliedCmtContent.toLowerCase())
        ) {
          return false;
        }

        if (
          appliedCmtSource &&
          !cmt.source.toLowerCase().includes(appliedCmtSource.toLowerCase())
        ) {
          return false;
        }

        const cmtDateOnly = cmt.timestamp.slice(0, 10);
        if (appliedCmtStartDate && cmtDateOnly < appliedCmtStartDate) {
          return false;
        }
        if (appliedCmtEndDate && cmtDateOnly > appliedCmtEndDate) {
          return false;
        }

        return true;
      });

      if (matchedComments.length > 0) {
        groups.push({
          article: art,
          comments: sortArticleComments(matchedComments, commentSortOption),
        });
      }
    }

    return groups;
  }, [
    articles,
    commentSortOption,
    cmtSentimentFilter,
    cmtOpinionMatchFilter,
    appliedCmtContent,
    appliedCmtSource,
    appliedCmtStartDate,
    appliedCmtEndDate,
  ]);

  const totalCommentsCount = useMemo(() => {
    return articles.reduce(
      (sum, art) => sum + (art.commentsList ? art.commentsList.length : 0),
      0
    );
  }, [articles]);

  // Track visible height of top dark navigation bar for ArticleDetailDrawer
  const [headerVisibleHeight, setHeaderVisibleHeight] = useState<number>(64);
  useEffect(() => {
    const updateHeaderOffset = () => {
      const headerEl = document.querySelector("header");
      if (headerEl) {
        const rect = headerEl.getBoundingClientRect();
        const visible = Math.max(0, Math.min(rect.bottom, rect.height));
        setHeaderVisibleHeight(visible);
      } else {
        setHeaderVisibleHeight(0);
      }
    };
    updateHeaderOffset();
    window.addEventListener("scroll", updateHeaderOffset, { passive: true });
    window.addEventListener("resize", updateHeaderOffset, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateHeaderOffset);
      window.removeEventListener("resize", updateHeaderOffset);
    };
  }, []);

  // Sync common sources from platform management
  const { sources: platformSourcesList } = usePlatformSources();
  const availableCommonSources = useMemo(() => {
    const activeNames = platformSourcesList
      .filter((s) => s.enabled !== false && s.name.trim() !== "")
      .map((s) => s.name.trim());
    return activeNames.length > 0 ? Array.from(new Set(activeNames)) : ALL_COMMON_SOURCES;
  }, [platformSourcesList]);

  // Filter expansion mode states (sync with MonitorView via localStorage)
  const stickySearchBarRef = useRef<HTMLDivElement>(null);
  const [showFilterSidebar, setShowFilterSidebar] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [preferredFilterMode, setPreferredFilterMode] = useState<
    "inline" | "drawer"
  >(() => {
    try {
      const saved = localStorage.getItem("monitor_preferred_filter_mode");
      if (saved === "inline" || saved === "drawer") return saved;
    } catch {
      // ignore storage errors
    }
    return "inline";
  });

  const updatePreferredFilterMode = (mode: "inline" | "drawer") => {
    setPreferredFilterMode(mode);
    try {
      localStorage.setItem("monitor_preferred_filter_mode", mode);
    } catch {
      // ignore storage errors
    }
  };

  const [collapsedDrawerGroups, setCollapsedDrawerGroups] = useState<
    Record<string, boolean>
  >({
    core: false,
    media: false,
    status: false,
    warehouse: false,
  });

  // Search, Time & Quick Checkboxes (1:1 aligned with 实时监测 MonitorView)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<
    "组合搜索" | "标题" | "摘要" | "作者" | "来源" | "平台" | "账号 ID" | "域名"
  >("组合搜索");
  const [monitorScopeStartTime, setMonitorScopeStartTime] =
    useState<string>("");
  const [monitorScopeEndTime, setMonitorScopeEndTime] = useState<string>("");
  const [hideDuplicates, setHideDuplicates] = useState<boolean>(false);

  const searchPlaceholder =
    {
      "组合搜索": "请输入：标题、摘要、作者、来源、正文关键词",
      "标题": "请输入标题关键词",
      "摘要": "请输入摘要关键词",
      "作者": "请输入作者名称",
      "来源": "请输入发布来源",
      "平台": "请输入平台名称",
      "账号 ID": "请输入账号 ID",
      "域名": "请输入域名/网址",
    }[searchScope] || "请输入：标题、摘要、作者、来源、正文关键词";

  // Multi-dimension filter states (1:1 aligned with 实时监测 real-time scheme)
  const [sentimentFilters, setSentimentFilters] = useState<string[]>([
    ...ALL_SENTIMENTS,
  ]);
  const [mediaChannelFilters, setMediaChannelFilters] = useState<string[]>([
    ...ALL_MEDIA_CHANNELS,
  ]);
  const [commonSourceFilters, setCommonSourceFilters] = useState<string[]>([]);
  const [mediaAttributeFilters, setMediaAttributeFilters] = useState<string[]>(
    [],
  );
  const [mediaLevelFilters, setMediaLevelFilters] = useState<string[]>([]);
  const [pubPropertyFilters, setPubPropertyFilters] = useState<string[]>([]);
  const [ipFilterType, setIpFilterType] = useState<
    "全部" | "有 IP 属地" | "无 IP 属地"
  >("全部");
  const [ipFilterKeyword, setIpFilterKeyword] = useState("");
  const [pubLocationQuery, setPubLocationQuery] = useState("");
  const [readStatusFilters, setReadStatusFilters] = useState<string[]>([
    ...ALL_READ_STATUSES,
  ]);
  const [suspectedAiFilter, setSuspectedAiFilter] = useState("全部");
  const [dataWarehouseFilters, setDataWarehouseFilters] = useState<string[]>(
    [],
  );
  const [dataTagFilters, setDataTagFilters] = useState<string[]>([]);

  // 发文类型显隐联动规则：
  // 只有在「平台分类」包含“社交媒体”，或者「常见来源」里面包含“新浪微博”的时候，发文类型才会出现
  const isMediaChannelNarrowed =
    mediaChannelFilters.length > 0 &&
    mediaChannelFilters.length < ALL_MEDIA_CHANNELS.length;
  const isCommonSourceNarrowed = commonSourceFilters.length > 0;

  const showPubPropertyFilter = useMemo(() => {
    if (!isMediaChannelNarrowed && !isCommonSourceNarrowed) {
      return true;
    }
    if (isMediaChannelNarrowed && !isCommonSourceNarrowed) {
      return mediaChannelFilters.includes("社交媒体");
    }
    if (!isMediaChannelNarrowed && isCommonSourceNarrowed) {
      return commonSourceFilters.includes("新浪微博");
    }
    return (
      mediaChannelFilters.includes("社交媒体") ||
      commonSourceFilters.includes("新浪微博")
    );
  }, [
    isMediaChannelNarrowed,
    isCommonSourceNarrowed,
    mediaChannelFilters,
    commonSourceFilters,
  ]);

  // Saved Quick Filters (快速搜索预设)
  const [savedQuickFilters, setSavedQuickFilters] = useState<
    QuickSearchPreset[]
  >([
    {
      id: "qf-topic-1",
      name: "负面新闻媒体",
      filters: {
        sentimentFilters: ["负面"],
        mediaChannelFilters: [...ALL_MEDIA_CHANNELS],
        commonSourceFilters: [],
        mediaAttributeFilters: ["新闻媒体"],
        mediaLevelFilters: [],
        pubPropertyFilters: [],
        ipFilterType: "全部",
        ipFilterKeyword: "",
        pubLocationQuery: "",
        readStatusFilters: [...ALL_READ_STATUSES],
        suspectedAiFilter: "全部",
        dataWarehouseFilters: [],
        dataTagFilters: [],
      },
    },
    {
      id: "qf-topic-2",
      name: "陕西本地信源",
      filters: {
        sentimentFilters: [...ALL_SENTIMENTS],
        mediaChannelFilters: [...ALL_MEDIA_CHANNELS],
        commonSourceFilters: [],
        mediaAttributeFilters: [],
        mediaLevelFilters: [],
        pubPropertyFilters: [],
        ipFilterType: "有 IP 属地",
        ipFilterKeyword: "陕西",
        pubLocationQuery: "",
        readStatusFilters: [...ALL_READ_STATUSES],
        suspectedAiFilter: "全部",
        dataWarehouseFilters: [],
        dataTagFilters: [],
      },
    },
  ]);
  const [activeQuickFilterId, setActiveQuickFilterId] = useState<string | null>(
    null,
  );
  const [showSaveFilterModal, setShowSaveFilterModal] = useState(false);
  const [saveFilterNameInput, setSaveFilterNameInput] = useState("");

  // Pagination, sort & selection states
  const [sortOption, setSortOption] = useState<TopicSortOption>("timeDesc");
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [publishStartTime, setPublishStartTime] = useState("");
  const [publishEndTime, setPublishEndTime] = useState("");
  const [selectedArticleIds, setSelectedArticleIds] = useState<string[]>([]);
  const [readArticleIds, setReadArticleIds] = useState<string[]>(["2"]);

  useEffect(() => {
    if (!isSortDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(event.target as Node)
      ) {
        setIsSortDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSortDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isSortDropdownOpen]);

  // Database & Custom Tags states
  const [databaseArticleIds, setDatabaseArticleIds] = useState<string[]>([
    "1",
    "3",
  ]);
  const [articleWarehouses, setArticleWarehouses] = useState<
    Record<string, string[]>
  >({});
  const [articleCustomTags, setArticleCustomTags] = useState<
    Record<string, string[]>
  >({
    "1": ["重点高校", "已核实"],
    "2": ["民生诉求", "待跟进"],
  });
  const [customCreatedTags, setCustomCreatedTags] = useState<string[]>([]);
  const [addingTagArticleId, setAddingTagArticleId] = useState<string | null>(
    null,
  );
  const [newTagInput, setNewTagInput] = useState("");

  // Bulk Tag Modal states
  const [showBulkTagModal, setShowBulkTagModal] = useState(false);
  const [bulkSelectedTags, setBulkSelectedTags] = useState<string[]>([]);
  const [bulkCustomTagInput, setBulkCustomTagInput] = useState("");

  const availableDataWarehouses = useMemo(() => {
    const customWh = Object.values(articleWarehouses).flat();
    return Array.from(new Set([...ALL_DATA_WAREHOUSES, ...customWh]));
  }, [articleWarehouses]);

  const availableDataTags = useMemo(
    () => Array.from(new Set([...ALL_DATA_TAGS, ...customCreatedTags])),
    [customCreatedTags],
  );

  // Detail Drawer & Modals states
  const [selectedDetailedArticle, setSelectedDetailedArticle] =
    useState<Article | null>(null);
  const [isAddArticleModalOpen, setIsAddArticleModalOpen] = useState(false);
  const [isImportExcelModalOpen, setIsImportExcelModalOpen] = useState(false);

  // 打开文章详情抽屉时，自动收起顶部下拉浮层抽屉避免多层浮层叠压
  useEffect(() => {
    if (selectedDetailedArticle && showFilterSidebar) {
      setShowFilterSidebar(false);
    }
  }, [selectedDetailedArticle, showFilterSidebar]);
  const [warehouseModalArticle, setWarehouseModalArticle] =
    useState<Article | null>(null);
  const [tagModalArticle, setTagModalArticle] = useState<Article | null>(null);
  const [isPushModalOpen, setIsPushModalOpen] = useState(false);
  const [pushTargetArticle, setPushTargetArticle] = useState<Article | null>(
    null,
  );
  const [isSpecialIntelligenceModalOpen, setIsSpecialIntelligenceModalOpen] =
    useState(false);
  const [
    specialIntelligenceTargetArticle,
    setSpecialIntelligenceTargetArticle,
  ] = useState<Article | null>(null);
  const [activeLocationArticle, setActiveLocationArticle] =
    useState<Article | null>(null);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);

  // Instruction Modal states
  const [isInstructionModalOpen, setIsInstructionModalOpen] = useState(false);
  const [instructionTargetArticle, setInstructionTargetArticle] =
    useState<Article | null>(null);
  const [instructionTitle, setInstructionTitle] = useState("");
  const [instructionReq, setInstructionReq] = useState("限时回执");
  const [instructionDeadline, setInstructionDeadline] = useState("");
  const [instructionReceiver, setInstructionReceiver] =
    useState("涉事高校党委网信工作办公室");
  const [instructionRemark, setInstructionRemark] = useState("");
  const [instructionDesc, setInstructionDesc] = useState("");
  const [showReceiverPickerModal, setShowReceiverPickerModal] = useState(false);

  // AI Propagation Analysis Modal states
  const [isPropagationModalOpen, setIsPropagationModalOpen] = useState(false);
  const [propagationTargetArticle, setPropagationTargetArticle] =
    useState<Article | null>(null);
  const [isAnalysisResultModalOpen, setIsAnalysisResultModalOpen] =
    useState(false);

  // Handle multi-select toggle (identical to MonitorView.tsx)
  const handleToggleMultiSelect = (
    option: string,
    selectedValues: string[],
    setValues: React.Dispatch<React.SetStateAction<string[]>>,
    allOptions: string[],
    allowEmptyDefault = false,
  ) => {
    setActiveQuickFilterId(null);
    if (option === "全部") {
      if (allowEmptyDefault) {
        if (selectedValues.length === allOptions.length) {
          setValues([]);
          showToast("已取消全选，恢复为默认不选状态（不过滤数据）");
        } else {
          setValues([...allOptions]);
          showToast("已全选该维度所有选项（将过滤无此属性的数据）");
        }
      } else {
        setValues([...allOptions]);
        showToast("已选择全部");
      }
      return;
    }

    if (allowEmptyDefault) {
      if (selectedValues.includes(option)) {
        const next = selectedValues.filter((v) => v !== option);
        setValues(next);
        showToast(
          next.length === 0
            ? `已取消选择: ${option}（恢复为默认不选）`
            : `筛选更新: ${next.join("、")}`,
        );
      } else {
        const next = [...selectedValues, option];
        setValues(next);
        showToast(`筛选更新: ${next.join("、")}`);
      }
      return;
    }

    if (
      selectedValues.length === allOptions.length ||
      selectedValues.length === 0
    ) {
      setValues([option]);
      showToast(`已选择: ${option}`);
      return;
    }

    if (selectedValues.includes(option)) {
      const next = selectedValues.filter((v) => v !== option);
      if (next.length === 0 || next.length === allOptions.length) {
        setValues([...allOptions]);
        showToast("已选择全部");
      } else {
        setValues(next);
        showToast(`筛选更新: ${next.join(", ")}`);
      }
    } else {
      const next = [...selectedValues, option];
      if (next.length === allOptions.length) {
        setValues([...allOptions]);
        showToast("已选择全部");
      } else {
        setValues(next);
        showToast(`筛选更新: ${next.join(", ")}`);
      }
    }
  };

  const handleResetFilters = () => {
    setActiveQuickFilterId(null);
    setSentimentFilters([...ALL_SENTIMENTS]);
    setMediaChannelFilters([...ALL_MEDIA_CHANNELS]);
    setCommonSourceFilters([]);
    setMediaAttributeFilters([]);
    setMediaLevelFilters([]);
    setPubPropertyFilters([]);
    setIpFilterType("全部");
    setIpFilterKeyword("");
    setPubLocationQuery("");
    setReadStatusFilters([...ALL_READ_STATUSES]);
    setSuspectedAiFilter("全部");
    setDataWarehouseFilters([]);
    setDataTagFilters([]);
    setHideDuplicates(false);
    setSearchQuery("");
    setSearchScope("组合搜索");
    setMonitorScopeStartTime("");
    setMonitorScopeEndTime("");
    setSortOption("timeDesc");
    setCurrentPage(1);
    showToast("已重置全部筛选条件");
  };

  const handleApplyQuickFilter = (qf: QuickSearchPreset) => {
    setActiveQuickFilterId(qf.id);
    setSentimentFilters([...qf.filters.sentimentFilters]);
    setMediaChannelFilters([...qf.filters.mediaChannelFilters]);
    setCommonSourceFilters([...(qf.filters.commonSourceFilters || [])]);
    setMediaAttributeFilters([...qf.filters.mediaAttributeFilters]);
    setMediaLevelFilters([...qf.filters.mediaLevelFilters]);
    setPubPropertyFilters([...qf.filters.pubPropertyFilters]);
    setIpFilterType(qf.filters.ipFilterType);
    setIpFilterKeyword(qf.filters.ipFilterKeyword);
    setPubLocationQuery(qf.filters.pubLocationQuery || "");
    setReadStatusFilters([...qf.filters.readStatusFilters]);
    setSuspectedAiFilter(qf.filters.suspectedAiFilter);
    setDataWarehouseFilters([...qf.filters.dataWarehouseFilters]);
    setDataTagFilters([...qf.filters.dataTagFilters]);
    setCurrentPage(1);
    showToast(`已应用快速搜索「${qf.name}」条件`, "success");
  };

  const handleSaveCurrentFilter = () => {
    const trimmed = saveFilterNameInput.trim().slice(0, 8);
    if (!trimmed) {
      showToast("请输入筛选方案名称", "error");
      return;
    }
    const newId = `qf-${Date.now()}`;
    const newQuickFilter: QuickSearchPreset = {
      id: newId,
      name: trimmed,
      filters: {
        sentimentFilters: [...sentimentFilters],
        mediaChannelFilters: [...mediaChannelFilters],
        commonSourceFilters: [...commonSourceFilters],
        mediaAttributeFilters: [...mediaAttributeFilters],
        mediaLevelFilters: [...mediaLevelFilters],
        pubPropertyFilters: [...pubPropertyFilters],
        ipFilterType,
        ipFilterKeyword,
        pubLocationQuery,
        readStatusFilters: [...readStatusFilters],
        suspectedAiFilter,
        dataWarehouseFilters: [...dataWarehouseFilters],
        dataTagFilters: [...dataTagFilters],
      },
    };
    setSavedQuickFilters((prev) => [...prev, newQuickFilter]);
    setActiveQuickFilterId(newId);
    setShowSaveFilterModal(false);
    setSaveFilterNameInput("");
    setShowFilterSidebar(false);
    setShowFilterDrawer(false);
    setCurrentPage(1);
    showToast(`已成功保存并应用快速搜索「${trimmed}」`, "success");
  };

  // Active filter counts & group counts (1:1 aligned with 实时监测)
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (
      sentimentFilters.length > 0 &&
      sentimentFilters.length < ALL_SENTIMENTS.length
    )
      count++;
    if (suspectedAiFilter !== "全部") count++;
    if (
      mediaChannelFilters.length > 0 &&
      mediaChannelFilters.length < ALL_MEDIA_CHANNELS.length
    )
      count++;
    if (commonSourceFilters.length > 0) count++;
    if (mediaAttributeFilters.length > 0) count++;
    if (
      !(
        mediaAttributeFilters.length === 1 &&
        mediaAttributeFilters[0] === "商业媒体"
      ) &&
      mediaLevelFilters.length > 0
    )
      count++;
    if (showPubPropertyFilter && pubPropertyFilters.length > 0) count++;
    if (ipFilterType !== "全部") count++;
    if (pubLocationQuery.trim() !== "") count++;
    if (
      readStatusFilters.length > 0 &&
      readStatusFilters.length < ALL_READ_STATUSES.length
    )
      count++;
    if (dataWarehouseFilters.length > 0) count++;
    if (dataTagFilters.length > 0) count++;
    return count;
  }, [
    sentimentFilters,
    suspectedAiFilter,
    mediaChannelFilters,
    commonSourceFilters,
    mediaAttributeFilters,
    mediaLevelFilters,
    showPubPropertyFilter,
    pubPropertyFilters,
    ipFilterType,
    pubLocationQuery,
    readStatusFilters,
    dataWarehouseFilters,
    dataTagFilters,
  ]);

  const filterGroupCounts = useMemo(() => {
    let core = 0;
    if (
      sentimentFilters.length > 0 &&
      sentimentFilters.length < ALL_SENTIMENTS.length
    )
      core++;
    if (suspectedAiFilter !== "全部") core++;

    let media = 0;
    if (
      mediaChannelFilters.length > 0 &&
      mediaChannelFilters.length < ALL_MEDIA_CHANNELS.length
    )
      media++;
    if (commonSourceFilters.length > 0) media++;
    if (mediaAttributeFilters.length > 0) media++;
    if (
      !(
        mediaAttributeFilters.length === 1 &&
        mediaAttributeFilters[0] === "商业媒体"
      ) &&
      mediaLevelFilters.length > 0
    )
      media++;
    if (showPubPropertyFilter && pubPropertyFilters.length > 0) media++;
    if (ipFilterType !== "全部") media++;
    if (pubLocationQuery.trim() !== "") media++;

    let status = 0;
    if (
      readStatusFilters.length > 0 &&
      readStatusFilters.length < ALL_READ_STATUSES.length
    )
      status++;

    let warehouse = 0;
    if (dataWarehouseFilters.length > 0) warehouse++;
    if (dataTagFilters.length > 0) warehouse++;

    return { core, media, status, warehouse };
  }, [
    sentimentFilters,
    suspectedAiFilter,
    mediaChannelFilters,
    commonSourceFilters,
    mediaAttributeFilters,
    mediaLevelFilters,
    showPubPropertyFilter,
    pubPropertyFilters,
    ipFilterType,
    pubLocationQuery,
    readStatusFilters,
    dataWarehouseFilters,
    dataTagFilters,
  ]);

  // Active filter chips (1:1 aligned with MonitorView.tsx "已生效筛选:")
  const activeFilterChips = useMemo(() => {
    const chips: Array<{
      id: string;
      label: string;
      onRemove: () => void;
    }> = [];

    if (activeQuickFilterId) {
      const qf = savedQuickFilters.find((q) => q.id === activeQuickFilterId);
      if (qf) {
        chips.push({
          id: "quick-filter",
          label: `快速搜索: ${qf.name}`,
          onRemove: () => handleResetFilters(),
        });
      }
    }

    if (searchQuery.trim()) {
      chips.push({
        id: "search-query",
        label: `${searchScope}: ${searchQuery.trim()}`,
        onRemove: () => setSearchQuery(""),
      });
    }

    if (monitorScopeStartTime || monitorScopeEndTime) {
      chips.push({
        id: "monitor-scope-time",
        label: `时间范围: ${monitorScopeStartTime || "起始"} ~ ${monitorScopeEndTime || "截止"}`,
        onRemove: () => {
          setMonitorScopeStartTime("");
          setMonitorScopeEndTime("");
        },
      });
    }

    if (hideDuplicates) {
      chips.push({
        id: "hide-duplicates",
        label: "去重",
        onRemove: () => setHideDuplicates(false),
      });
    }

    if (
      sentimentFilters.length > 0 &&
      sentimentFilters.length < ALL_SENTIMENTS.length
    ) {
      chips.push({
        id: "sentiment",
        label: `情感调性: ${sentimentFilters.join("、")}`,
        onRemove: () => setSentimentFilters([...ALL_SENTIMENTS]),
      });
    }

    if (suspectedAiFilter !== "全部") {
      chips.push({
        id: "suspected-ai",
        label: `疑似 AI: ${suspectedAiFilter}`,
        onRemove: () => setSuspectedAiFilter("全部"),
      });
    }

    if (
      mediaChannelFilters.length > 0 &&
      mediaChannelFilters.length < ALL_MEDIA_CHANNELS.length
    ) {
      chips.push({
        id: "media-channel",
        label:
          mediaChannelFilters.length > 3
            ? `平台分类: ${mediaChannelFilters.slice(0, 3).join("、")} 等${mediaChannelFilters.length}项`
            : `平台分类: ${mediaChannelFilters.join("、")}`,
        onRemove: () => setMediaChannelFilters([...ALL_MEDIA_CHANNELS]),
      });
    }

    if (commonSourceFilters.length > 0) {
      chips.push({
        id: "common-source",
        label:
          commonSourceFilters.length === availableCommonSources.length
            ? "常见来源: 全部 (已全选)"
            : commonSourceFilters.length > 3
              ? `常见来源: ${commonSourceFilters.slice(0, 3).join("、")} 等${commonSourceFilters.length}项`
              : `常见来源: ${commonSourceFilters.join("、")}`,
        onRemove: () => setCommonSourceFilters([]),
      });
    }

    if (mediaAttributeFilters.length > 0) {
      chips.push({
        id: "media-attr",
        label:
          mediaAttributeFilters.length === ALL_MEDIA_ATTRIBUTES.length
            ? "媒体属性: 全部 (已全选)"
            : `媒体属性: ${mediaAttributeFilters.join("、")}`,
        onRemove: () => setMediaAttributeFilters([]),
      });
    }

    if (
      !(
        mediaAttributeFilters.length === 1 &&
        mediaAttributeFilters[0] === "商业媒体"
      ) &&
      mediaLevelFilters.length > 0
    ) {
      chips.push({
        id: "media-level",
        label:
          mediaLevelFilters.length === ALL_MEDIA_LEVELS.length
            ? "媒体级别: 全部 (已全选)"
            : `媒体级别: ${mediaLevelFilters.join("、")}`,
        onRemove: () => setMediaLevelFilters([]),
      });
    }

    if (showPubPropertyFilter && pubPropertyFilters.length > 0) {
      chips.push({
        id: "pub-prop",
        label:
          pubPropertyFilters.length === ALL_PUB_PROPERTIES.length
            ? "发文类型: 全部 (已全选)"
            : `发文类型: ${pubPropertyFilters.join("、")}`,
        onRemove: () => setPubPropertyFilters([]),
      });
    }

    if (ipFilterType !== "全部") {
      chips.push({
        id: "ip-filter",
        label:
          ipFilterType === "有 IP 属地" && ipFilterKeyword.trim()
            ? `IP 属地: 有 IP 属地 (${ipFilterKeyword.trim()})`
            : `IP 属地: ${ipFilterType}`,
        onRemove: () => {
          setIpFilterType("全部");
          setIpFilterKeyword("");
        },
      });
    }

    if (pubLocationQuery.trim() !== "") {
      chips.push({
        id: "pub-location",
        label: `发文位置: ${pubLocationQuery.trim()}`,
        onRemove: () => setPubLocationQuery(""),
      });
    }

    if (
      readStatusFilters.length > 0 &&
      readStatusFilters.length < ALL_READ_STATUSES.length
    ) {
      chips.push({
        id: "read-status",
        label: `阅读状态: ${readStatusFilters.join("、")}`,
        onRemove: () => setReadStatusFilters([...ALL_READ_STATUSES]),
      });
    }

    if (dataWarehouseFilters.length > 0) {
      chips.push({
        id: "data-warehouse",
        label:
          dataWarehouseFilters.length === availableDataWarehouses.length
            ? "数据仓库: 全部 (已全选)"
            : `数据仓库: ${dataWarehouseFilters.join("、")}`,
        onRemove: () => setDataWarehouseFilters([]),
      });
    }

    if (dataTagFilters.length > 0) {
      chips.push({
        id: "data-tag",
        label:
          dataTagFilters.length === availableDataTags.length
            ? "数据标签: 全部 (已全选)"
            : `数据标签: ${dataTagFilters.join("、")}`,
        onRemove: () => setDataTagFilters([]),
      });
    }

    return chips;
  }, [
    activeQuickFilterId,
    savedQuickFilters,
    searchQuery,
    searchScope,
    monitorScopeStartTime,
    monitorScopeEndTime,
    hideDuplicates,
    sentimentFilters,
    suspectedAiFilter,
    mediaChannelFilters,
    commonSourceFilters,
    availableCommonSources.length,
    mediaAttributeFilters,
    mediaLevelFilters,
    showPubPropertyFilter,
    pubPropertyFilters,
    ipFilterType,
    ipFilterKeyword,
    pubLocationQuery,
    readStatusFilters,
    dataWarehouseFilters,
    dataTagFilters,
    availableDataWarehouses.length,
    availableDataTags.length,
  ]);

  // Filter & Sort evaluation (1:1 aligned with MonitorView.tsx real-time scheme)
  const filteredArticles = useMemo(() => {
    const result = articles.filter((article) => {
      // 1. Time Range Filter
      if (monitorScopeStartTime && article.timestamp < monitorScopeStartTime) {
        return false;
      }
      if (monitorScopeEndTime && article.timestamp > monitorScopeEndTime) {
        return false;
      }

      // 2. Top-bar Quick Checkboxes: 去重
      if (
        hideDuplicates &&
        (article.sourceTypeTag === "重复" ||
          article.id === "7" ||
          article.tags?.includes("重复"))
      ) {
        return false;
      }

      // 3. Sentiment Filter
      const sentimentMap: Record<string, string> = {
        positive: "正面",
        neutral: "中性",
        negative: "负面",
      };
      if (
        sentimentFilters.length > 0 &&
        sentimentFilters.length < ALL_SENTIMENTS.length &&
        !sentimentFilters.includes(sentimentMap[article.tonal])
      ) {
        return false;
      }

      // 5. Deleted Status Filter (全部 / 未删除 / 已删除)
      const isDeleted = isArticleDeleted(article.id);
      if (deletedStatusFilter === "not_deleted" && isDeleted) return false;
      if (deletedStatusFilter === "deleted" && !isDeleted) return false;

      // 6. Publish Time Range Filter (发布时间：开始~结束，精确到时分秒)
      if (publishStartTime || publishEndTime) {
        const artTs = (article.timestamp || "").trim();
        const normStart = publishStartTime
          ? publishStartTime.replace("T", " ").length === 16
            ? `${publishStartTime.replace("T", " ")}:00`
            : publishStartTime.replace("T", " ")
          : "";
        const normEnd = publishEndTime
          ? publishEndTime.replace("T", " ").length === 16
            ? `${publishEndTime.replace("T", " ")}:59`
            : publishEndTime.replace("T", " ")
          : "";
        if (normStart && artTs < normStart) return false;
        if (normEnd && artTs > normEnd) return false;
      }

      // 7. Search Scope & Query Filter
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        const pubParts = parsePublisherInfo(
          article.publisher,
          article.sourceTag,
        );
        const uid = (article.authorUid || article.authorId || "").toLowerCase();
        const url = (article.url || article.originalUrl || "").toLowerCase();

        if (searchScope === "标题") {
          if (!article.title.toLowerCase().includes(q)) return false;
        } else if (searchScope === "摘要") {
          if (!article.snippet.toLowerCase().includes(q)) return false;
        } else if (searchScope === "作者") {
          const authorText =
            `${pubParts.author} ${article.publisher || ""}`.toLowerCase();
          if (!authorText.includes(q)) return false;
        } else if (searchScope === "来源") {
          const sourceText =
            `${pubParts.platform} ${article.sourceTag || ""} ${article.publisher || ""}`.toLowerCase();
          if (!sourceText.includes(q)) return false;
        } else if (searchScope === "平台") {
          const platText =
            `${pubParts.platform} ${article.sourceTag || ""}`.toLowerCase();
          if (!platText.includes(q)) return false;
        } else if (searchScope === "账号 ID") {
          if (!uid.includes(q)) return false;
        } else if (searchScope === "域名") {
          const domainText =
            `${url} ${article.publisher || ""} ${article.sourceTag || ""}`.toLowerCase();
          if (!domainText.includes(q)) return false;
        } else {
          const terms = q
            .split(/[\s+]+/)
            .map((t) => t.trim())
            .filter(Boolean);
          const fullText =
            `${article.title} ${article.snippet} ${article.publisher} ${article.keyword || ""}`.toLowerCase();
          if (!terms.every((t) => fullText.includes(t))) return false;
        }
      }

      // 8. Media Channel & Common Source joint filtering
      if (mediaChannelFilters.length === 0 && commonSourceFilters.length === 0)
        return false;
      const hasChannelRestriction =
        mediaChannelFilters.length > 0 &&
        mediaChannelFilters.length < ALL_MEDIA_CHANNELS.length;
      const hasSourceRestriction = commonSourceFilters.length > 0;

      if (hasChannelRestriction || hasSourceRestriction) {
        const articleChannel = getMediaChannelLabel(
          article.sourceTag,
          article.mediaType,
        );
        const matchesChannel = mediaChannelFilters.includes(articleChannel);
        const matchesSource = commonSourceFilters.some((src) =>
          doesArticleMatchCommonSource(article, src),
        );

        if (hasChannelRestriction && !hasSourceRestriction) {
          if (!matchesChannel) return false;
        } else if (!hasChannelRestriction && hasSourceRestriction) {
          if (!matchesSource) return false;
        } else {
          const selectedSourceChannels = platformSourcesList
            .filter((item) => commonSourceFilters.includes(item.name))
            .map((item) => item.channelLabel);
          const hasChannelOverlap = selectedSourceChannels.some((ch) =>
            mediaChannelFilters.includes(ch),
          );
          if (hasChannelOverlap) {
            if (!matchesChannel || !matchesSource) return false;
          } else {
            if (!matchesChannel && !matchesSource) return false;
          }
        }
      }

      // 9. Media Attribute Filter
      if (mediaAttributeFilters.length > 0) {
        const classInfo = getMediaClassificationInfo(article);
        if (
          !classInfo.category ||
          !mediaAttributeFilters.includes(classInfo.category)
        ) {
          return false;
        }
      }

      // 10. Media Level Filter
      const isOnlyCommercialSelected =
        mediaAttributeFilters.length === 1 &&
        mediaAttributeFilters[0] === "商业媒体";
      if (!isOnlyCommercialSelected && mediaLevelFilters.length > 0) {
        const classInfo = getMediaClassificationInfo(article);
        if (!classInfo.level || classInfo.category === "商业媒体") return false;
        const matchLevel = mediaLevelFilters.some(
          (l) => l === classInfo.level || classInfo.level.includes(l.replace("级", "")),
        );
        if (!matchLevel) return false;
      }

      // 11. Pub Property Filter (仅当发文类型显示时生效)
      if (showPubPropertyFilter && pubPropertyFilters.length > 0) {
        const prop = getArticlePubProperty(article);
        if (!prop || !pubPropertyFilters.includes(prop)) return false;
      }

      // 12. IP Location Filter (IP 属地)
      if (ipFilterType === "无 IP 属地") {
        if (article.ipRegion || article.ipAddressDesc) return false;
      } else if (ipFilterType === "有 IP 属地") {
        if (!article.ipRegion && !article.ipAddressDesc) return false;
        if (ipFilterKeyword.trim() !== "") {
          const kw = ipFilterKeyword.trim().toLowerCase();
          const ipStr =
            `${article.ipRegion || ""} ${article.ipAddressDesc || ""} ${formatIpProvinceCity(article)}`.toLowerCase();
          if (!ipStr.includes(kw)) return false;
        }
      }

      // 13. Pub Location Query Filter (发文位置)
      if (pubLocationQuery.trim() !== "") {
        const locKw = pubLocationQuery.trim().toLowerCase();
        const locText =
          `${article.ipRegion || ""} ${article.ipAddressDesc || ""} ${formatIpProvinceCity(article)} ${article.title || ""} ${article.snippet || ""}`.toLowerCase();
        if (!locText.includes(locKw)) return false;
      }

      // 14. Data Warehouse Filter
      if (dataWarehouseFilters.length > 0) {
        const artWarehouses = getArticleWarehouses(article, articleWarehouses);
        if (!artWarehouses.some((w) => dataWarehouseFilters.includes(w))) {
          return false;
        }
      }

      // 15. Data Tag Filter
      if (dataTagFilters.length > 0) {
        const artTags = getArticleDataTags(article, articleCustomTags, {});
        if (!artTags.some((t) => dataTagFilters.includes(t))) {
          return false;
        }
      }

      return true;
    });

    const compareMetricDesc = (
      a: Article,
      b: Article,
      metric: "forwardCount" | "commentCount" | "readCount" | "likeCount",
    ) => {
      const valA = getSortableArticleMetric(a, metric);
      const valB = getSortableArticleMetric(b, metric);
      if (valA !== null && valB === null) return -1;
      if (valA === null && valB !== null) return 1;
      if (valA !== null && valB !== null && valA !== valB) {
        return valB - valA;
      }
      return (b.timestamp || "").localeCompare(a.timestamp || "");
    };

    result.sort((a, b) => {
      switch (sortOption) {
        case "forwardDesc":
          return compareMetricDesc(a, b, "forwardCount");
        case "commentDesc":
          return compareMetricDesc(a, b, "commentCount");
        case "readDesc":
          return compareMetricDesc(a, b, "readCount");
        case "likeDesc":
          return compareMetricDesc(a, b, "likeCount");
        case "timeAsc":
          return (a.timestamp || "").localeCompare(b.timestamp || "");
        case "timeDesc":
        default:
          return (b.timestamp || "").localeCompare(a.timestamp || "");
      }
    });

    return result;
  }, [
    articles,
    monitorScopeStartTime,
    monitorScopeEndTime,
    hideDuplicates,
    sentimentFilters,
    readStatusFilters,
    readArticleIds,
    suspectedAiFilter,
    searchQuery,
    searchScope,
    mediaChannelFilters,
    commonSourceFilters,
    platformSourcesList,
    mediaAttributeFilters,
    mediaLevelFilters,
    showPubPropertyFilter,
    pubPropertyFilters,
    ipFilterType,
    ipFilterKeyword,
    pubLocationQuery,
    dataWarehouseFilters,
    articleWarehouses,
    dataTagFilters,
    articleCustomTags,
    sortOption,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / pageSize));
  const paginatedArticles = filteredArticles.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  // Selection & batch handlers
  const handleToggleSelectAll = () => {
    if (selectedArticleIds.length === filteredArticles.length) {
      setSelectedArticleIds([]);
    } else {
      setSelectedArticleIds(filteredArticles.map((a) => a.id));
    }
  };

  const handleToggleSelectArticle = (id: string) => {
    setSelectedArticleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const markArticleAsRead = (id: string) => {
    setReadArticleIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleToggleReadStatus = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isCurrentlyRead = readArticleIds.includes(id);
    setReadArticleIds((prev) =>
      isCurrentlyRead ? prev.filter((item) => item !== id) : [...prev, id],
    );
    showToast(isCurrentlyRead ? "已标为未读" : "已标为已读", "success");
  };

  const handleBatchReadStatus = (markRead: boolean) => {
    if (selectedArticleIds.length === 0) {
      showToast("请先勾选需要操作的舆情信息", "info");
      return;
    }
    setReadArticleIds((prev) => {
      if (markRead) {
        return Array.from(new Set([...prev, ...selectedArticleIds]));
      }
      return prev.filter((id) => !selectedArticleIds.includes(id));
    });
    showToast(
      markRead
        ? `已将 ${selectedArticleIds.length} 条信息标为已读`
        : `已将 ${selectedArticleIds.length} 条信息标为未读`,
      "success",
    );
  };

  const openArticleDetail = (article: Article) => {
    markArticleAsRead(article.id);
    setSelectedDetailedArticle(article);
  };

  const handleBatchDeleteArticles = () => {
    if (selectedArticleIds.length === 0) {
      showToast("请先勾选需要删除的舆情信息", "info");
      return;
    }
    const toDelete = articles.filter((a) => selectedArticleIds.includes(a.id));
    setRecycleBinArticles((prev) => [...toDelete, ...prev]);
    setArticles((prev) =>
      prev.filter((a) => !selectedArticleIds.includes(a.id)),
    );
    const count = selectedArticleIds.length;
    setSelectedArticleIds([]);
    showToast(`已将 ${count} 条舆情信息移至垃圾箱`, "success");
  };

  const handleApplyBulkTags = () => {
    if (bulkSelectedTags.length === 0) {
      showToast("请至少选择一个标签", "error");
      return;
    }
    setArticleCustomTags((prev) => {
      const next = { ...prev };
      selectedArticleIds.forEach((id) => {
        const existing = next[id] || [];
        next[id] = Array.from(new Set([...existing, ...bulkSelectedTags]));
      });
      return next;
    });
    setCustomCreatedTags((prev) =>
      Array.from(new Set([...prev, ...bulkSelectedTags])),
    );
    showToast(
      `已为选中的 ${selectedArticleIds.length} 条信息批量添加 ${bulkSelectedTags.length} 个标签`,
      "success",
    );
    setShowBulkTagModal(false);
    setBulkSelectedTags([]);
    setBulkCustomTagInput("");
  };

  const handleExportData = () => {
    const targetList =
      selectedArticleIds.length > 0
        ? filteredArticles.filter((a) => selectedArticleIds.includes(a.id))
        : filteredArticles;
    if (targetList.length === 0) {
      showToast("当前无可导出的数据", "error");
      return;
    }
    const headers = [
      "序号",
      "情感调性",
      "平台分类",
      "标题",
      "发布源",
      "发布时间",
      "IP属地",
      "摘要",
    ];
    const rows = targetList.map((art, i) => [
      i + 1,
      art.tonal === "positive"
        ? "正面"
        : art.tonal === "negative"
          ? "负面"
          : "中性",
      getMediaChannelLabel(art.sourceTag, art.mediaType),
      `"${(art.title || "").replace(/"/g, '""')}"`,
      `"${(art.publisher || "").replace(/"/g, '""')}"`,
      art.timestamp,
      formatIpProvinceCity(art),
      `"${(art.snippet || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `${selectedTopic?.name || "话题"}_全部信息_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`已成功导出 ${targetList.length} 条舆情数据！`, "success");
  };

  const handleAiAnalysisTrigger = (article: Article) => {
    setPropagationTargetArticle(article);
    setIsPropagationModalOpen(true);
  };

  const handleTriggerInstruction = (article: Article) => {
    setInstructionTargetArticle(article);
    setInstructionTitle(`关于舆情事件【${article.title}】的处置指令`);
    setInstructionReq("限时回执");
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const pad = (n: number) => n.toString().padStart(2, "0");
    setInstructionDeadline(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
    );
    setInstructionReceiver("涉事高校党委网信工作办公室");
    setInstructionRemark(
      "请该单位网信办牵头，重点排查社交群组，严防次生负面炒作。",
    );
    setInstructionDesc(
      "针对该事件，请贵单位立即核实信源身份及完整内容。做好线上舆论正面引导，稳妥应对可能出现的炒作，并在2小时内反馈初步核实与处置情况。",
    );
    setIsInstructionModalOpen(true);
  };

  // Render Filter Row Helpers (1:1 identical to MonitorView.tsx)
  const renderFilterChip = (
    label: string,
    isSelected: boolean,
    onClick: () => void,
    variant: "default" | "sentiment" | "level" = "default",
  ) => {
    let activeClass = "bg-[#8C6B39] text-white font-medium shadow-3xs";
    if (variant === "sentiment") {
      if (label === "正面") activeClass = "bg-[#10B981] text-white font-medium shadow-3xs";
      else if (label === "中性") activeClass = "bg-[#3B82F6] text-white font-medium shadow-3xs";
      else if (label === "负面") activeClass = "bg-[#EF4444] text-white font-medium shadow-3xs";
    }

    return (
      <button
        key={label}
        type="button"
        onClick={onClick}
        className={`px-3 py-1 text-xs rounded transition-all cursor-pointer select-none leading-none ${
          isSelected
            ? activeClass
            : "bg-[#F4F1EA]/80 hover:bg-[#EAE4D7] text-gray-700 border border-[#E5E0D5]/70"
        }`}
      >
        {label}
      </button>
    );
  };

  const renderFilterRow = (
    label: string,
    options: string[],
    selectedValues: string[],
    setValues: React.Dispatch<React.SetStateAction<string[]>>,
    allOptions: string[],
    variant: "default" | "sentiment" | "level" = "default",
    extraBadge?: React.ReactNode,
    allowEmptyDefault: boolean = false,
  ) => {
    const isAllSelected = allowEmptyDefault
      ? allOptions.length > 0 && selectedValues.length === allOptions.length
      : selectedValues.length === allOptions.length || selectedValues.length === 0;
    const isPartialSelected =
      allowEmptyDefault &&
      selectedValues.length > 0 &&
      selectedValues.length < allOptions.length;

    return (
      <div className="flex items-start gap-2.5 py-0.5">
        <div className="w-[84px] shrink-0 pt-1 text-right text-xs font-medium text-gray-600 flex items-center justify-end gap-1">
          {extraBadge}
          <span>{label}</span>
          <span className="text-gray-300">:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 flex-1">
          {allowEmptyDefault ? (
            <button
              type="button"
              onClick={() =>
                handleToggleMultiSelect(
                  "全部",
                  selectedValues,
                  setValues,
                  allOptions,
                  true,
                )
              }
              title={
                isAllSelected
                  ? `已全选「${label}」所有分类（点击可取消全选并恢复默认不选）`
                  : `点击全选「${label}」所有分类（默认不选即不限，勾选全部将过滤掉无此属性的数据）`
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded transition-all cursor-pointer select-none leading-none ${
                isAllSelected
                  ? "bg-[#8C6B39] text-white font-medium shadow-3xs border border-[#8C6B39]"
                  : isPartialSelected
                    ? "bg-[#FAF6EE] text-[#8C6B39] border border-[#8C6B39]/60 font-medium"
                    : "bg-[#F4F1EA]/80 hover:bg-[#EAE4D7] text-gray-700 border border-[#E5E0D5]/70"
              }`}
            >
              <span
                className={`w-3 h-3 rounded-[2px] flex items-center justify-center border text-[9px] leading-none transition-colors ${
                  isAllSelected
                    ? "bg-white border-white text-[#8C6B39] font-bold"
                    : isPartialSelected
                      ? "bg-[#8C6B39]/15 border-[#8C6B39] text-[#8C6B39] font-bold"
                      : "bg-white/80 border-gray-400 text-transparent"
                }`}
              >
                {isAllSelected ? "✓" : isPartialSelected ? "−" : ""}
              </span>
              <span>全部</span>
            </button>
          ) : (
            renderFilterChip(
              "全部",
              isAllSelected,
              () =>
                handleToggleMultiSelect(
                  "全部",
                  selectedValues,
                  setValues,
                  allOptions,
                  false,
                ),
              variant,
            )
          )}
          {options.map((item) =>
            renderFilterChip(
              item,
              allowEmptyDefault
                ? selectedValues.includes(item)
                : selectedValues.includes(item) && !isAllSelected,
              () =>
                handleToggleMultiSelect(
                  item,
                  selectedValues,
                  setValues,
                  allOptions,
                  allowEmptyDefault,
                ),
              variant,
            ),
          )}
        </div>
      </div>
    );
  };

  const renderSingleSelectRow = (
    label: string,
    options: { label: string; value: string }[],
    selectedValue: string,
    onSelect: (val: string) => void,
  ) => {
    return (
      <div className="flex items-start gap-2.5 py-0.5">
        <div className="w-[84px] shrink-0 pt-1 text-right text-xs font-medium text-gray-600 flex items-center justify-end gap-1">
          <span>{label}</span>
          <span className="text-gray-300">:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 flex-1">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSelect(opt.value)}
              className={`px-3 py-1 text-xs rounded transition-all cursor-pointer select-none leading-none ${
                selectedValue === opt.value
                  ? "bg-[#8C6B39] text-white font-medium shadow-3xs"
                  : "bg-[#F4F1EA]/80 hover:bg-[#EAE4D7] text-gray-700 border border-[#E5E0D5]/70"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  // Render Multi-tag & AI recognition row inside article item (1:1 aligned with MonitorView.tsx)
  const renderRecognitionAndKeywords = (article: Article) => {
    const hasTags =
      (article.aiRecognitionTags && article.aiRecognitionTags.length > 0) ||
      (article.involvedKeywords && article.involvedKeywords.length > 0) ||
      Boolean(article.keyword);
    if (!hasTags) return null;

    return (
      <div className="flex items-center gap-3 text-[11.5px] flex-wrap mt-1.5">
        {article.aiRecognitionTags && article.aiRecognitionTags.length > 0 && (
          <div className="flex items-center gap-1.5">
            {article.aiRecognitionTags.map((tag, tIdx) => {
              const isSpeech =
                tag === "ASR" ||
                tag === "语音" ||
                tag.includes("语音");
              const isMultimodal =
                tag === "多模态 AI" ||
                tag === "多模态" ||
                tag.includes("多模态");
              const isOcr =
                tag === "OCR" ||
                tag.includes("图文") ||
                tag.includes("图片");

              let displayLabel = tag;
              let iconNode: React.ReactNode = (
                <Sparkles className="w-3 h-3 shrink-0" />
              );
              let colorClasses =
                "bg-[#FAF6EE] text-[#8C6B39] border-[#E9DEC9] font-medium";

              if (isSpeech) {
                displayLabel = "ASR";
                iconNode = (
                  <AudioLines className="w-3 h-3 shrink-0 text-[#8C6B39]" />
                );
                colorClasses =
                  "bg-[#FAF6EE] text-[#8C6B39] border-[#E9DEC9] font-mono font-semibold";
              } else if (isOcr) {
                displayLabel = "OCR";
                iconNode = (
                  <ScanText className="w-3 h-3 shrink-0 text-[#2563EB]" />
                );
                colorClasses =
                  "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE] font-mono font-semibold";
              } else if (isMultimodal) {
                displayLabel = "多模态";
                iconNode = (
                  <Sparkles className="w-3 h-3 shrink-0 text-[#7C3AED]" />
                );
                colorClasses =
                  "bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE] font-medium";
              } else if (tag.includes("双智慧")) {
                iconNode = (
                  <Bot className="w-3 h-3 shrink-0 text-[#D97706]" />
                );
                colorClasses =
                  "bg-[#FFFBEB] text-[#D97706] border-[#FDE68A] font-medium";
              }

              return (
                <span
                  key={tIdx}
                  className={`inline-flex items-center gap-1 border rounded px-1.5 py-0.5 text-[11px] leading-tight select-none cursor-default whitespace-nowrap ${colorClasses}`}
                >
                  {iconNode}
                  <span>{displayLabel}</span>
                </span>
              );
            })}
          </div>
        )}
        {article.involvedKeywords && article.involvedKeywords.length > 0 ? (
          <div className="flex items-center gap-1.5 text-gray-400">
            <span className="text-gray-400 font-normal">关键词:</span>
            <span className="text-gray-500 font-normal">
              {article.involvedKeywords.join(" ")}
            </span>
          </div>
        ) : article.keyword ? (
          <div className="flex items-center gap-1.5 text-gray-400">
            <span className="text-gray-400 font-normal">关键词:</span>
            <span className="text-gray-500 font-normal">{article.keyword}</span>
          </div>
        ) : null}
      </div>
    );
  };

  // 80% centered container width in normal mode; smooth full-column fit when right filter drawer is docked or embedded inside unified header container
  const isDockedFilterOpen = showFilterDrawer && !selectedDetailedArticle;

  useEffect(() => {
    onFilterDrawerOpenChange?.(isDockedFilterOpen);
    return () => {
      onFilterDrawerOpenChange?.(false);
    };
  }, [isDockedFilterOpen, onFilterDrawerOpenChange]);
  const pageWidthClass = hideHeader
    ? "w-full"
    : isDockedFilterOpen
      ? "w-full px-5"
      : "w-full";

  return (
    <div className={`flex-1 flex items-start w-full relative bg-[#F8F6F0] select-none ${hideHeader ? "" : "min-h-[calc(100vh-112px)]"}`}>
      {/* 1. 左侧主工作区（与话题汇总主页面宽度保持一致） */}
      <div className="flex-1 min-w-0 flex flex-col pb-8">
        {/* 第 1 层（随页面滚动自然收起）：面包屑 + 话题身份/汇总区间 + 话题生命周期管理按钮 */}
        {!hideHeader && (
        <div className="w-full bg-white border-b border-[#EAE3D5]">
          <div className={`${pageWidthClass} pt-3 pb-3 flex flex-col gap-2.5`}>
            {/* 面包屑微导览 */}
            <div className="flex items-center gap-1.5 text-xs text-gray-500 font-sans">
              <span
                className="cursor-pointer hover:text-[#8C6B39] hover:underline font-medium transition-colors"
                onClick={onBackToList}
              >
                话题汇总
              </span>
              <span className="text-gray-300">/</span>
              <span className="text-gray-700 font-semibold">
                {selectedTopic?.isExpert
                  ? "专家汇总"
                  : selectedTopic?.isPropagation
                    ? "AI分析"
                    : "自建汇总"}
              </span>
            </div>

            {/* 话题核心身份行：左（返回 + 标题 + 状态 + 汇总区间） / 右（编辑 · 关闭 · 删除） */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap min-w-0">
                <button
                  onClick={onBackToList}
                  className="p-1.5 rounded-md border border-[#E2DCCE] bg-white hover:bg-[#FAF8F4] text-gray-600 hover:text-[#5C2B1D] transition-colors cursor-pointer shadow-3xs shrink-0"
                  title="返回话题列表"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <h3 className="font-black text-lg md:text-xl text-gray-900 font-sans tracking-tight truncate max-w-[420px]">
                  {selectedTopic?.name === "XI_AN" ||
                  selectedTopic?.name === "西安"
                    ? "西安"
                    : selectedTopic?.name}
                </h3>

                {!selectedTopic?.isPropagation && (
                  selectedTopic?.status === "updating" ? (
                    <span className="bg-emerald-50 text-emerald-700 font-bold text-[11px] px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      更新中
                    </span>
                  ) : (
                    <span className="bg-[#FAF9F6] text-[#8C6B39] text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-[#DECEB0] shrink-0">
                      已关闭
                    </span>
                  )
                )}

                <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500 pl-2 border-l border-[#EAE3D5] font-sans">
                  <Calendar className="w-3.5 h-3.5 text-[#8C6B39] shrink-0" />
                  <span>汇总区间：</span>
                  <span className="font-mono tabular-nums text-gray-700 font-medium">
                    {selectedTopic?.startDate} 00:00:00 ~{" "}
                    {selectedTopic?.endDate} 00:00:00
                  </span>
                </div>
              </div>

              {/* 右侧：话题生命周期管理操作组 */}
              <div className="flex items-center gap-2 shrink-0">
                {selectedTopic?.isPropagation ? (
                  <>
                    {onConvertToHub && (
                      <button
                        onClick={onConvertToHub}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#593E1A] hover:bg-[#342411] px-3 py-1.5 rounded-md transition-colors cursor-pointer shadow-3xs whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>一键转话题</span>
                      </button>
                    )}
                    {onDeleteTopic && (
                      <button
                        onClick={onDeleteTopic}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200/80 bg-red-50/40 px-2.5 py-1 rounded-md transition-colors cursor-pointer shadow-3xs whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>删除</span>
                      </button>
                    )}
                  </>
                ) : selectedTopic?.isExpert ? (
                  <>
                    <button
                      onClick={() => {
                        if (onEditTopic) {
                          onEditTopic();
                        } else {
                          showToast("请联系客服开放权限", "info");
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-[#8C6B39] border border-gray-200 bg-gray-50 px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        className="w-3.5 h-3.5"
                      >
                        <path d="M12 20h9"></path>
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                      </svg>
                      <span>编辑</span>
                    </button>
                    <button
                      onClick={() => {
                        if (onOpenCloseTopic) {
                          onOpenCloseTopic();
                        } else {
                          showToast("请联系客服开放权限", "info");
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-[#8C6B39] border border-gray-200 bg-gray-50 px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>
                        {selectedTopic?.status === "closed" ? "开启" : "关闭"}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        if (onDeleteTopic) {
                          onDeleteTopic();
                        } else {
                          showToast("请联系客服开放权限", "info");
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-[#8C6B39] border border-gray-200 bg-gray-50 px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>删除</span>
                    </button>
                  </>
                ) : (
                  <>
                    {onEditTopic && (
                      <button
                        onClick={onEditTopic}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 hover:text-[#6F4C23] border border-[#E2DCCE] bg-[#FAF8F5] hover:bg-[#F3EDE2] px-2.5 py-1 rounded-md transition-colors cursor-pointer shadow-3xs whitespace-nowrap"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          className="w-3.5 h-3.5"
                        >
                          <path d="M12 20h9"></path>
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                        </svg>
                        <span>编辑</span>
                      </button>
                    )}
                    {onOpenCloseTopic && (
                      <button
                        onClick={onOpenCloseTopic}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 hover:text-[#6F4C23] border border-[#E2DCCE] bg-[#FAF8F5] hover:bg-[#F3EDE2] px-2.5 py-1 rounded-md transition-colors cursor-pointer shadow-3xs whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5 text-gray-400" />
                        <span>
                          {selectedTopic?.status === "closed" ? "开启" : "关闭"}
                        </span>
                      </button>
                    )}
                    {onDeleteTopic && (
                      <button
                        onClick={onDeleteTopic}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200/80 bg-red-50/40 px-2.5 py-1 rounded-md transition-colors cursor-pointer shadow-3xs whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>删除</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* 第 2 层（独立吸顶）：左侧底线式视图页签（对齐监测中心） + 右侧业务动作工具栏（80% 内容对齐） */}
        {!hideHeader && !selectedTopic?.isPropagation && (
          <div className="sticky top-0 z-30 w-full bg-white border-b border-[#E2DCCE] shadow-2xs">
            <div
              className={`${pageWidthClass} h-[46px] flex items-center justify-between gap-4`}
            >
              {/* 左侧：视图切换底线页签（传播分析 | 全部信息 | 评论信息） */}
              <div className="flex items-center gap-7 h-full">
                <button
                  type="button"
                  onClick={() => {
                    if (onChangeSubMode) {
                      onChangeSubMode("propagation");
                    } else if (onSwitchToPropagation) {
                      onSwitchToPropagation();
                    }
                  }}
                  className="h-full px-0.5 text-xs md:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border-b-2 border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300 whitespace-nowrap"
                >
                  <TrendingUp className="w-4 h-4 text-gray-400" />
                  <span>传播分析</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeSubMode?.("all-info")}
                  className={`h-full px-0.5 text-xs md:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border-b-2 whitespace-nowrap ${
                    activeSubMode === "all-info"
                      ? "border-[#8C6B39] text-[#6A471C]"
                      : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"
                  }`}
                >
                  <FileText
                    className={`w-4 h-4 ${
                      activeSubMode === "all-info"
                        ? "text-[#8C6B39]"
                        : "text-gray-400"
                    }`}
                  />
                  <span>全部信息</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono tabular-nums transition-colors ${
                      activeSubMode === "all-info"
                        ? "bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] font-semibold"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {filteredArticles.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeSubMode?.("comments")}
                  className={`h-full px-0.5 text-xs md:text-[13px] font-bold flex items-center gap-2 transition-all cursor-pointer border-b-2 whitespace-nowrap ${
                    activeSubMode === "comments"
                      ? "border-[#8C6B39] text-[#6A471C]"
                      : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"
                  }`}
                >
                  <MessageCircle
                    className={`w-4 h-4 ${
                      activeSubMode === "comments"
                        ? "text-[#8C6B39]"
                        : "text-gray-400"
                    }`}
                  />
                  <span>评论信息</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono tabular-nums transition-colors ${
                      activeSubMode === "comments"
                        ? "bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] font-semibold"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {totalCommentsCount}
                  </span>
                </button>
              </div>

              {/* 右侧：业务动作按钮组（次级辅助动作 + 主产出 CTA） */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    showToast("正在智能采集社交网络最新评论数据...", "info")
                  }
                  className="bg-white hover:bg-[#FAF7F0] border border-[#DED6C6] hover:border-[#C5B59B] rounded-md px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-[#6A471C] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#8C6B39]" />
                  <span>采集评论</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    showToast("已触发获取当前事件的全网最新热度趋势...", "info")
                  }
                  className="bg-white hover:bg-[#FAF7F0] border border-[#DED6C6] hover:border-[#C5B59B] rounded-md px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-[#6A471C] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-3.5 h-3.5 text-[#8C6B39]" />
                  <span>获取热度</span>
                </button>

                {onOpenReportModal && (
                  <>
                    <span className="w-px h-4 bg-[#E2DCCE] mx-1 shrink-0" />
                    <button
                      type="button"
                      onClick={onOpenReportModal}
                      className="bg-[#8C6B39] hover:bg-[#72542B] text-white rounded-md px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-white/95" />
                      <span>事件报告</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 第三部分：与话题汇总主页面同宽居中容器 — 根据 activeSubMode 切换「全部信息」或「评论信息」 */}
        <div className={`${pageWidthClass} ${hideHeader ? "" : "mt-4"} flex flex-col`}>
          {activeSubMode === "comments" ? (
            <div className="flex-1 flex flex-col w-full bg-white rounded-lg p-5 space-y-4">
              {/* 筛选项区域：全部筛选条件放在同一行，整体靠右与查询按钮紧挨 */}
              <div className="text-xs">
                <div className="flex items-center justify-end gap-2 flex-nowrap overflow-x-auto">
                  <div className="flex items-center gap-2 flex-nowrap shrink-0">
                    {/* 情感属性 */}
                    <div className="flex items-center h-8 border border-[#D8D0C0] rounded bg-white px-2.5 shrink-0 focus-within:border-[#8C6B39]">
                      <span className="text-xs text-gray-600 shrink-0 mr-1.5 whitespace-nowrap">
                        情感属性
                      </span>
                      <select
                        value={cmtSentimentFilter}
                        onChange={(e) =>
                          setCmtSentimentFilter(
                            e.target.value as "all" | "positive" | "neutral" | "negative"
                          )
                        }
                        aria-label="情感属性"
                        className="text-xs text-[#2C2218] bg-transparent outline-none cursor-pointer pr-1"
                      >
                        <option value="all">全部</option>
                        <option value="positive">正面</option>
                        <option value="neutral">中性</option>
                        <option value="negative">负面</option>
                      </select>
                    </div>

                    {/* 观点匹配 */}
                    <div className="flex items-center h-8 border border-[#D8D0C0] rounded bg-white px-2.5 shrink-0 focus-within:border-[#8C6B39]">
                      <span className="text-xs text-gray-600 shrink-0 mr-1.5 whitespace-nowrap">
                        观点匹配
                      </span>
                      <select
                        value={cmtOpinionMatchFilter}
                        onChange={(e) =>
                          setCmtOpinionMatchFilter(
                            e.target.value as "all" | "matched" | "unmatched"
                          )
                        }
                        aria-label="观点匹配"
                        className="text-xs text-[#2C2218] bg-transparent outline-none cursor-pointer pr-1"
                      >
                        <option value="all">全部</option>
                        <option value="matched">匹配</option>
                        <option value="unmatched">未匹配</option>
                      </select>
                    </div>

                    {/* 评论内容 */}
                    <div className="flex items-center h-8 border border-[#D8D0C0] rounded bg-white px-2.5 w-[210px] shrink-0 focus-within:border-[#8C6B39]">
                      <span className="text-xs text-gray-600 shrink-0 mr-2 whitespace-nowrap">
                        评论内容
                      </span>
                      <input
                        type="text"
                        maxLength={50}
                        value={cmtContentDraft}
                        onChange={(e) => setCmtContentDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleQueryComments();
                        }}
                        placeholder="请输入评论内容"
                        className="flex-1 min-w-0 text-xs outline-none text-gray-800 placeholder:text-gray-400"
                      />
                      <span className="text-[11px] text-gray-400 font-mono tabular-nums ml-1 shrink-0">
                        {cmtContentDraft.length}/50
                      </span>
                    </div>

                    {/* 来源 */}
                    <div className="flex items-center h-8 border border-[#D8D0C0] rounded bg-white px-2.5 w-[170px] shrink-0 focus-within:border-[#8C6B39]">
                      <span className="text-xs text-gray-600 shrink-0 mr-2 whitespace-nowrap">
                        来源
                      </span>
                      <input
                        type="text"
                        maxLength={50}
                        value={cmtSourceDraft}
                        onChange={(e) => setCmtSourceDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleQueryComments();
                        }}
                        placeholder="请输入来源"
                        className="flex-1 min-w-0 text-xs outline-none text-gray-800 placeholder:text-gray-400"
                      />
                      <span className="text-[11px] text-gray-400 font-mono tabular-nums ml-1 shrink-0">
                        {cmtSourceDraft.length}/50
                      </span>
                    </div>

                    {/* 时间 */}
                    <div className="flex items-center h-8 border border-[#D8D0C0] rounded bg-white px-2.5 w-[265px] shrink-0 focus-within:border-[#8C6B39]">
                      <span className="text-xs text-gray-600 shrink-0 mr-1.5 whitespace-nowrap">
                        时间
                      </span>
                      <input
                        type="date"
                        value={cmtStartDateDraft}
                        onChange={(e) => setCmtStartDateDraft(e.target.value)}
                        aria-label="开始时间"
                        className="flex-1 min-w-0 text-xs outline-none text-gray-700 bg-transparent font-mono tabular-nums"
                      />
                      <span className="mx-1 text-gray-400">-</span>
                      <input
                        type="date"
                        value={cmtEndDateDraft}
                        onChange={(e) => setCmtEndDateDraft(e.target.value)}
                        aria-label="结束时间"
                        className="flex-1 min-w-0 text-xs outline-none text-gray-700 bg-transparent font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  {/* 右侧查询与重置按钮 */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleQueryComments}
                      className="h-8 px-4 bg-[#5C3A21] hover:bg-[#472C18] text-white rounded text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>查询</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCommentsFilters}
                      className="h-8 px-3.5 bg-white hover:bg-[#FAF8F4] text-gray-700 border border-[#D8D0C0] rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                      <span>重置</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 评论列表：去除卡片外框线，只保留每条数据之间的一条分隔线 */}
              {filteredCommentGroups.length === 0 ? (
                <div className="py-16 text-center flex flex-col items-center justify-center gap-3">
                  <MessageCircle className="w-10 h-10 text-gray-300 stroke-[1.5]" />
                  <p className="text-xs font-medium text-gray-500">
                    当前筛选条件下暂无匹配的评论信息
                  </p>
                  <button
                    type="button"
                    onClick={handleResetCommentsFilters}
                    className="px-3.5 py-1.5 bg-[#FAF8F4] text-[#593E1A] border border-[#D8D0C0] rounded text-xs font-medium hover:bg-[#F2EDE2] cursor-pointer"
                  >
                    重置筛选
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#EFEAE0]">
                  {filteredCommentGroups.map(({ article, comments }) => (
                    <div
                      key={article.id}
                      className="bg-white py-2"
                    >
                      {/* 主数据标题行：点击直接打开该条主数据的右侧详情页抽屉 */}
                      <div
                        onClick={() => openArticleDetail(article)}
                        className="bg-[#F6F7F9] hover:bg-[#EFEFF3] rounded px-4 py-2.5 cursor-pointer transition-colors flex items-center gap-2"
                      >
                        <h4 className="text-[13.5px] truncate font-bold text-gray-900">
                          {article.title}
                        </h4>
                      </div>

                      {/* 该主数据下的评论列表 */}
                      <div className="divide-y divide-[#F1EDE4]">
                        {comments.map((cmt) => {
                          const badge =
                            cmt.tonal === "positive"
                              ? { label: "正", cls: "bg-[#10B981]" }
                              : cmt.tonal === "negative"
                              ? { label: "负", cls: "bg-[#EF4444]" }
                              : { label: "中", cls: "bg-[#2B7FFF]" };
                          return (
                            <div
                              key={cmt.id}
                              className="px-4 py-3.5 flex items-start justify-between gap-4 hover:bg-[#FAF8F5]/60 transition-colors"
                            >
                              <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex items-start gap-2.5">
                                  <span
                                    className={`mt-0.5 w-5 h-5 rounded text-[11px] font-bold text-white flex items-center justify-center shrink-0 ${badge.cls}`}
                                  >
                                    {badge.label}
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
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
          <div className="flex-1 flex flex-col w-full bg-white rounded-lg">
            {/* 顶部检索工具栏（随页面自然滚动，不固定） */}
            <div
              ref={stickySearchBarRef}
              className="bg-white rounded-t-lg"
            >
              {/* 1. 顶部检索工具栏（查询条件整体靠右与更多筛选放一起） */}
              <div className="p-3.5 flex flex-col gap-3 w-full bg-white rounded-t-lg text-xs text-gray-500">
                <div className="flex items-center justify-end gap-2.5 flex-wrap w-full">
                  {/* (0) 全部 / 未删除 / 已删除 筛选 */}
                  <div className="inline-flex items-center rounded border border-[#D5CBB9] bg-[#FAF8F5] p-0.5 shrink-0 select-none">
                    {(
                      [
                        { key: "all", label: "全部" },
                        { key: "not_deleted", label: "未删除" },
                        { key: "deleted", label: "已删除" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setDeletedStatusFilter(opt.key);
                          setCurrentPage(1);
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                          deletedStatusFilter === opt.key
                            ? "bg-[#5C3A21] text-white font-semibold shadow-2xs"
                            : "text-gray-600 hover:text-[#5C3A21]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* (a) 组合搜索框 */}
                  <div className="flex items-center min-w-[260px] w-full sm:w-[360px] bg-[#FAF8F5] border border-[#D5CBB9] rounded overflow-hidden focus-within:border-[#8C6B39] transition-all">
                    <select
                      value={searchScope}
                      onChange={(e) => setSearchScope(e.target.value as any)}
                      className="bg-transparent text-gray-700 text-xs px-2.5 py-1.5 border-r border-[#D5CBB9] outline-none font-medium cursor-pointer shrink-0"
                    >
                      <option value="组合搜索">组合搜索</option>
                      <option value="标题">标题</option>
                      <option value="摘要">摘要</option>
                      <option value="作者">作者</option>
                      <option value="来源">来源</option>
                      <option value="平台">平台</option>
                    </select>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder={searchPlaceholder}
                      className="flex-1 min-w-0 bg-transparent px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 outline-none"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setCurrentPage(1);
                        }}
                        className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer shrink-0 mr-1"
                        title="清空搜索"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* (c) 查询与重置按钮 */}
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage(1);
                      if (showFilterSidebar) {
                        showToast("已按当前筛选条件查询");
                      }
                    }}
                    className="px-3.5 py-1.5 rounded text-xs font-medium transition flex items-center gap-1.5 shrink-0 bg-[#5C3A21] hover:bg-[#472C18] text-white cursor-pointer shadow-3xs"
                    title="点击查询"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>查询</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeletedStatusFilter("all");
                      setPublishStartTime("");
                      setPublishEndTime("");
                      handleResetFilters();
                    }}
                    className="px-3.5 py-1.5 rounded text-xs font-medium bg-white hover:bg-[#FAF8F4] text-gray-700 border border-[#D5CBB9] hover:border-[#8C6B39] transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                    title="重置筛选条件"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                    <span>重置</span>
                  </button>

                  {/* (d) 更多筛选（仅保留单一展开/收起按钮，移除独立抽屉与下展/抽屉切换） */}
                  <button
                    type="button"
                    onClick={() => setShowFilterSidebar((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-semibold transition cursor-pointer shrink-0 select-none ${
                      showFilterSidebar
                        ? "border-[#8C6B39] bg-[#FAF6EE] text-[#6E421A]"
                        : "border-[#D5CBB9] bg-[#FAF8F5] text-gray-700 hover:text-[#6E421A] hover:border-[#8C6B39]"
                    }`}
                    title={showFilterSidebar ? "点击收起更多筛选" : "点击展开更多筛选"}
                  >
                    <Filter className="w-3.5 h-3.5 text-[#8C6B39]" />
                    <span>更多筛选</span>
                    {activeFiltersCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#8C6B39] text-white leading-tight">
                        {activeFiltersCount}
                      </span>
                    )}
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#8C6B39] transition-transform duration-200 ${
                        showFilterSidebar ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
                </div>
            </div>

                {/* 模式一：文档流自由滚动筛选面板 — 位于吸顶检索栏正下方，不锁屏不遮挡，滚出后静默无跳动自动收起 */}
                <ScrollableInlineFilterPanel
                  isOpen={showFilterSidebar}
                  onClose={() => setShowFilterSidebar(false)}
                  stickyAnchorRef={stickySearchBarRef}
                  disableEscClose={showSaveFilterModal}
                  contentClassName="px-3.5 py-3 bg-white"
                  footer={
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="text-gray-700 font-bold shrink-0 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-[#8C6B39]" />
                          快速搜索:
                        </span>
                        {savedQuickFilters.length === 0 ? (
                          <span className="text-gray-400 text-[11px]">
                            暂无预设，配置条件后可点击右侧「保存筛选并搜索」
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {savedQuickFilters.map((qf) => (
                              <div
                                key={qf.id}
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium transition cursor-pointer border ${
                                  activeQuickFilterId === qf.id
                                    ? "bg-[#8C6B39] text-white border-[#8C6B39] shadow-3xs"
                                    : "bg-white text-gray-700 border-[#D5CBB9] hover:border-[#8C6B39] hover:text-[#8C6B39]"
                                }`}
                                onClick={() => handleApplyQuickFilter(qf)}
                                title="点击应用此筛选条件"
                              >
                                <span>{qf.name}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSavedQuickFilters((prev) =>
                                      prev.filter((item) => item.id !== qf.id),
                                    );
                                    if (activeQuickFilterId === qf.id) {
                                      setActiveQuickFilterId(null);
                                    }
                                    showToast(
                                      `已删除快速搜索「${qf.name}」`,
                                      "success",
                                    );
                                  }}
                                  className="w-3.5 h-3.5 rounded-full hover:bg-black/10 flex items-center justify-center text-current ml-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                                  title="删除此快速搜索"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 右侧：重置筛选 + 保存筛选并搜索 + 确定搜索 + 收起 */}
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-gray-600 hover:text-[#8C6B39] bg-white hover:bg-[#F5F2EA] border border-gray-200 hover:border-[#8C6B39]/50 rounded transition cursor-pointer font-medium"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>重置筛选</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowFilterSidebar(false);
                            setCurrentPage(1);
                            showToast("已按最新筛选条件检索");
                          }}
                          className="flex items-center gap-1.5 px-4 py-1.5 text-xs text-white bg-[#8C6B39] hover:bg-[#72542B] rounded transition cursor-pointer font-medium shadow-3xs"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>确定搜索</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowFilterSidebar(false)}
                          className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded text-xs text-gray-500 hover:text-gray-800 hover:bg-gray-200/50 transition cursor-pointer"
                          title="收起更多筛选抽屉"
                        >
                          <span>收起</span>
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  }
                >
                  <div className="rounded-lg border border-[#E2DCCE] bg-white overflow-hidden divide-y divide-[#ECE6DB] shadow-3xs">
                      {/* 分组 1: 信息属性 */}
                      <div className="flex items-stretch">
                        <div className="w-[118px] shrink-0 bg-[#FAF7F0] border-r border-[#ECE6DB] px-3 py-2.5 flex flex-col justify-center gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-3 bg-[#8C6B39] rounded-full shrink-0" />
                            <span className="text-xs font-bold text-[#593E1A]">
                              信息属性
                            </span>
                          </div>
                          {filterGroupCounts.core > 0 && (
                            <span className="ml-3 self-start px-1.5 py-0.2 rounded-full bg-[#8C6B39]/15 text-[#8C6B39] text-[10px] font-bold">
                              已选 {filterGroupCounts.core} 项
                            </span>
                          )}
                        </div>
                        <div className="flex-1 px-3.5 py-2 flex flex-col gap-1.5 bg-white">
                          {renderFilterRow(
                            "情感调性",
                            ALL_SENTIMENTS,
                            sentimentFilters,
                            setSentimentFilters,
                            ALL_SENTIMENTS,
                            "sentiment",
                          )}
                          {/* 发布时间（精确到时分秒） */}
                          <div className="flex items-center gap-2.5 py-0.5 flex-wrap">
                            <div className="w-[84px] shrink-0 text-right text-xs font-medium text-gray-600 flex items-center justify-end gap-1">
                              <span>发布时间</span>
                              <span className="text-gray-300">:</span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap flex-1">
                              <input
                                type="datetime-local"
                                step="1"
                                value={publishStartTime}
                                onChange={(e) => {
                                  setPublishStartTime(e.target.value);
                                  setCurrentPage(1);
                                }}
                                aria-label="发布开始时间"
                                className="h-7 px-2 rounded border border-[#D5CBB9] focus:border-[#8C6B39] bg-white text-xs text-gray-800 font-mono outline-none cursor-pointer"
                              />
                              <span className="text-gray-400 text-xs">至</span>
                              <input
                                type="datetime-local"
                                step="1"
                                value={publishEndTime}
                                onChange={(e) => {
                                  setPublishEndTime(e.target.value);
                                  setCurrentPage(1);
                                }}
                                aria-label="发布结束时间"
                                className="h-7 px-2 rounded border border-[#D5CBB9] focus:border-[#8C6B39] bg-white text-xs text-gray-800 font-mono outline-none cursor-pointer"
                              />
                              {(publishStartTime || publishEndTime) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPublishStartTime("");
                                    setPublishEndTime("");
                                    setCurrentPage(1);
                                  }}
                                  className="text-[11px] text-[#8C6B39] hover:text-[#5C2B1D] underline cursor-pointer"
                                >
                                  清空时间
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 分组 2: 媒体与信源 */}
                      <div className="flex items-stretch">
                        <div className="w-[118px] shrink-0 bg-[#FAF7F0] border-r border-[#ECE6DB] px-3 py-2.5 flex flex-col justify-center gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-3 bg-[#8C6B39] rounded-full shrink-0" />
                            <span className="text-xs font-bold text-[#593E1A]">
                              媒体与信源
                            </span>
                          </div>
                          {filterGroupCounts.media > 0 && (
                            <span className="ml-3 self-start px-1.5 py-0.2 rounded-full bg-[#8C6B39]/15 text-[#8C6B39] text-[10px] font-bold">
                              已选 {filterGroupCounts.media} 项
                            </span>
                          )}
                        </div>
                        <div className="flex-1 px-3.5 py-2 flex flex-col gap-1.5 bg-white">
                          {renderFilterRow(
                            "平台分类",
                            ALL_MEDIA_CHANNELS,
                            mediaChannelFilters,
                            setMediaChannelFilters,
                            ALL_MEDIA_CHANNELS,
                          )}
                          {renderFilterRow(
                            "常见来源",
                            availableCommonSources,
                            commonSourceFilters,
                            setCommonSourceFilters,
                            availableCommonSources,
                            "default",
                            undefined,
                            true,
                          )}
                          {renderFilterRow(
                            "媒体属性",
                            ALL_MEDIA_ATTRIBUTES,
                            mediaAttributeFilters,
                            setMediaAttributeFilters,
                            ALL_MEDIA_ATTRIBUTES,
                            "default",
                            undefined,
                            true,
                          )}
                          {!(
                            mediaAttributeFilters.length === 1 &&
                            mediaAttributeFilters[0] === "商业媒体"
                          ) &&
                            renderFilterRow(
                              "媒体级别",
                              ALL_MEDIA_LEVELS,
                              mediaLevelFilters,
                              setMediaLevelFilters,
                              ALL_MEDIA_LEVELS,
                              "level",
                              undefined,
                              true,
                            )}
                          {showPubPropertyFilter &&
                            renderFilterRow(
                              "微博发文",
                              ALL_PUB_PROPERTIES,
                              pubPropertyFilters,
                              setPubPropertyFilters,
                              ALL_PUB_PROPERTIES,
                              "default",
                              <span className="relative group/weibo-tip inline-flex items-center cursor-help">
                                <HelpCircle className="w-3.5 h-3.5 text-gray-400 hover:text-[#8C6B39] transition-colors" />
                                <span className="pointer-events-none opacity-0 group-hover/weibo-tip:opacity-100 transition-opacity absolute left-0 bottom-full mb-1.5 z-50 whitespace-nowrap rounded-md bg-[#2C2218] text-white text-[11px] px-2.5 py-1.5 shadow-lg font-normal">
                                  仅针对新浪微博平台筛选原创/转发
                                </span>
                              </span>,
                              true,
                            )}
                        </div>
                      </div>
                    </div>
                </ScrollableInlineFilterPanel>

              {/* 2. 批量操作栏（去除外框底色与底部分隔线） */}
              <div className="flex flex-wrap justify-between items-center gap-3 w-full px-4 py-2.5 bg-white text-xs text-gray-600 transition-colors">
                <div className="flex items-center gap-4 flex-wrap">
                  <label className="flex items-center gap-2 cursor-pointer text-[13px] text-gray-600 hover:text-gray-800 transition-colors">
                    <input
                      type="checkbox"
                      checked={
                        selectedArticleIds.length === filteredArticles.length &&
                        filteredArticles.length > 0
                      }
                      onChange={handleToggleSelectAll}
                      className="w-3.5 h-3.5 rounded-[2px] border-gray-300 text-[#8C6B39] focus:ring-[#8C6B39] outline-none cursor-pointer"
                    />
                    <span>
                      共{" "}
                      <span className="font-semibold text-gray-800">
                        {filteredArticles.length.toLocaleString()}
                      </span>{" "}
                      条舆情信息
                      {(monitorScopeStartTime || monitorScopeEndTime) && (
                        <span className="text-emerald-700 font-normal text-[11px] ml-1.5 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-mono">
                          (时间范围: {monitorScopeStartTime || "起始"} ~{" "}
                          {monitorScopeEndTime || "截止"})
                        </span>
                      )}
                      {selectedArticleIds.length > 0 && (
                        <span className="text-[#8C6B39] font-medium ml-1.5">
                          (已选 {selectedArticleIds.length} 项)
                        </span>
                      )}
                    </span>
                  </label>
                </div>

                {/* 右侧列表控制区（参照图1、图2）：修改调性 | 批量删除 | 排序规则 | 导出数据 */}
                <div className="flex items-center gap-4 flex-wrap shrink-0 text-[12.5px] text-[#593E1A]">
                  {/* 1. 修改调性下拉（正 / 中 / 负，仅选中数据时可操作） */}
                  <div className="relative">
                    <button
                      type="button"
                      disabled={selectedArticleIds.length === 0}
                      title={
                        selectedArticleIds.length === 0
                          ? "请先勾选需要修改调性的数据"
                          : "批量修改已选数据调性"
                      }
                      onClick={() => {
                        if (selectedArticleIds.length === 0) return;
                        setIsSortDropdownOpen(false);
                        setIsTonalDropdownOpen((prev) => !prev);
                      }}
                      className={`inline-flex items-center gap-1.5 transition-colors py-1 ${
                        selectedArticleIds.length === 0
                          ? "text-gray-300 cursor-not-allowed"
                          : "hover:text-[#8C6B39] cursor-pointer"
                      }`}
                    >
                      <Box
                        className={`w-4 h-4 shrink-0 ${
                          selectedArticleIds.length === 0
                            ? "text-gray-300"
                            : "text-[#8C6B39]"
                        }`}
                      />
                      <span>修改调性</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          selectedArticleIds.length === 0
                            ? "text-gray-300"
                            : isTonalDropdownOpen
                              ? "rotate-180 text-[#8C6B39]"
                              : "text-gray-500"
                        }`}
                      />
                    </button>

                    {isTonalDropdownOpen && selectedArticleIds.length > 0 && (
                      <div
                        role="menu"
                        className="absolute left-0 top-full mt-1.5 w-28 bg-white border border-[#ECE6DB] rounded-md shadow-lg py-1.5 z-30"
                      >
                        {(
                          [
                            { value: "positive", label: "正" },
                            { value: "neutral", label: "中" },
                            { value: "negative", label: "负" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => handleBatchChangeTonal(opt.value)}
                            className="w-full px-4 py-1.5 text-left text-[13px] text-gray-700 hover:bg-[#FAF6EE] hover:text-[#593E1A] transition-colors cursor-pointer"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <span className="w-px h-3.5 bg-[#E2DCCE] shrink-0" />

                  {/* 2. 批量删除（仅选中数据时可操作） */}
                  <button
                    type="button"
                    disabled={selectedArticleIds.length === 0}
                    title={
                      selectedArticleIds.length === 0
                        ? "请先勾选需要删除的数据"
                        : "批量删除已选数据"
                    }
                    onClick={() => {
                      if (selectedArticleIds.length === 0) return;
                      setShowBatchDeleteModal(true);
                    }}
                    className={`inline-flex items-center gap-1.5 transition-colors py-1 ${
                      selectedArticleIds.length === 0
                        ? "text-gray-300 cursor-not-allowed"
                        : "hover:text-[#C44536] cursor-pointer"
                    }`}
                  >
                    <Trash2
                      className={`w-4 h-4 shrink-0 ${
                        selectedArticleIds.length === 0
                          ? "text-gray-300"
                          : "text-[#6B5B4B]"
                      }`}
                    />
                    <span>批量删除</span>
                  </button>

                  {/* 3. 排序规则下拉（参照图2：最新发布 / 最早发布 / 最新采集 / 转发数降序 / 点赞数降序 / 评论数降序） */}
                  <div ref={sortDropdownRef} className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setIsTonalDropdownOpen(false);
                        setIsSortDropdownOpen((prev) => !prev);
                      }}
                      aria-haspopup="listbox"
                      aria-expanded={isSortDropdownOpen}
                      className="inline-flex items-center gap-1.5 hover:text-[#8C6B39] transition-colors cursor-pointer py-1"
                    >
                      <ArrowUpDown className="w-4 h-4 text-[#8C6B39] shrink-0" />
                      <span>排序规则</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-gray-500 transition-transform duration-150 ${
                          isSortDropdownOpen ? "rotate-180 text-[#8C6B39]" : ""
                        }`}
                      />
                    </button>

                    {isSortDropdownOpen && (
                      <div
                        role="listbox"
                        aria-label="排序规则"
                        className="absolute right-0 top-full mt-1.5 w-36 bg-white border border-[#ECE6DB] rounded-md shadow-lg py-1.5 z-30"
                      >
                        {TOPIC_SORT_OPTIONS.map((opt) => {
                          const isSelected = sortOption === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSortOption(opt.value);
                                setCurrentPage(1);
                                setIsSortDropdownOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-4 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-[#FAF6EE] text-[#8C6B39] font-semibold"
                                  : "text-gray-700 hover:bg-[#FAF8F5] hover:text-[#593E1A]"
                              }`}
                            >
                              <span>{opt.label}</span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-[#8C6B39] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 4. 导出数据 */}
                  <button
                    type="button"
                    onClick={handleExportData}
                    className="inline-flex items-center gap-1.5 hover:text-[#8C6B39] transition-colors cursor-pointer py-1"
                  >
                    <ExternalLink className="w-4 h-4 text-[#8C6B39] shrink-0" />
                    <span>导出数据</span>
                  </button>

                  <ListDisplayModeToggle mode={displayMode} onChange={setDisplayMode} />
                </div>
              </div>

              {/* 2.1 已生效筛选条件展示栏（1:1 复刻实时监测 MonitorView） */}
              {activeFilterChips.length > 0 && (
                <div className="flex items-center justify-between gap-3 w-full px-4 py-2 bg-[#FAF6EE]/90 border-b border-[#EFE8DC] text-xs font-sans animate-in fade-in duration-150">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span className="text-[#8C6B39] font-bold shrink-0 flex items-center gap-1 text-[12px]">
                      <Filter className="w-3.5 h-3.5 text-[#8C6B39]" />
                      <span>已生效筛选:</span>
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activeFilterChips.map((chip) => (
                        <span
                          key={chip.id}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white text-[#6E421A] border border-[#DFCEB3] text-[11.5px] font-medium shadow-3xs hover:border-[#8C6B39] transition-colors"
                        >
                          <span>{chip.label}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveQuickFilterId(null);
                              chip.onRemove();
                              setCurrentPage(1);
                              showToast(`已移除筛选: ${chip.label}`);
                            }}
                            className="w-3.5 h-3.5 rounded-full hover:bg-red-50 hover:text-red-600 flex items-center justify-center text-gray-400 hover:font-bold ml-0.5 cursor-pointer transition-colors"
                            title="取消此项筛选"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="flex items-center gap-1 text-gray-500 hover:text-red-600 hover:bg-white px-2 py-1 rounded transition-colors text-[11.5px] font-medium shrink-0 cursor-pointer border border-transparent hover:border-red-200"
                    title="一键重置所有已生效的筛选条件"
                  >
                    <X className="w-3.5 h-3.5 text-red-500" />
                    <span>重置筛选</span>
                  </button>
                </div>
              )}

            {/* 3. 舆情信息列表（只保留每条数据之间的一条分隔线） */}
            <div className="w-full divide-y divide-[#EFEAE0]">
              {filteredArticles.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center justify-center gap-3 w-full bg-white">
                  <ShieldAlert className="w-10 h-10 text-gray-400" />
                  <h4 className="font-bold text-gray-700 text-sm">
                    抱歉！暂无数据...
                  </h4>
                  <button
                    onClick={handleResetFilters}
                    className="mt-2 text-xs bg-[#593E1A] text-white rounded px-4 py-1.5 hover:bg-[#342411] cursor-pointer"
                  >
                    重置搜索
                  </button>
                </div>
              ) : displayMode === "compact" ? (
                <div className="divide-y divide-[#E2DCCE] w-full bg-white">
                  {paginatedArticles.map((article) => {
                    const isSelected = selectedArticleIds.includes(article.id);
                    const isRead = readArticleIds.includes(article.id);
                    const isInDatabase =
                      databaseArticleIds.includes(article.id) ||
                      Boolean(article.inDatabase);
                    const tonalBadge =
                      article.tonal === "positive"
                        ? { label: "正", color: "bg-[#10B981] text-white" }
                        : article.tonal === "negative"
                          ? { label: "负", color: "bg-[#EF4444] text-white" }
                          : { label: "中", color: "bg-[#3B82F6] text-white" };
                    const channelLabel = getMediaChannelLabel(
                      article.sourceTag,
                      article.mediaType,
                    );
                    const pubInfo = parsePublisherInfo(
                      article.publisher,
                      article.sourceTag,
                    );
                    const highlightKw =
                      article.keyword ||
                      searchQuery ||
                      selectedTopic?.name ||
                      "";
                    const originalLink =
                      article.url ||
                      article.originalUrl ||
                      `https://${(article.sourceTag || article.publisher || "weibo").toLowerCase().includes("微博") ? "weibo.com" : "news.cctv.com"}/detail/${article.id}`;

                    return (
                      <article
                        key={article.id}
                        className={`px-4 py-2.5 min-h-[42px] transition-colors duration-150 flex items-center justify-between gap-3 w-full select-text ${
                          isSelected
                            ? "bg-[#FFFDF9] ring-1 ring-inset ring-[#8C6B39]/25 hover:bg-[#FAF6EE]/80"
                            : isRead
                              ? "bg-[#FAF9F6] hover:bg-[#F5F2EB]/70"
                              : "bg-white hover:bg-[#FAF8F5]/70"
                        }`}
                      >
                        {/* 左侧核心字段 */}
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() =>
                              handleToggleSelectArticle(article.id)
                            }
                            className="w-3.5 h-3.5 rounded border-gray-300 text-[#8C6B39] focus:ring-[#8C6B39] cursor-pointer shrink-0"
                          />
                          <span
                            className={`w-4.5 h-4.5 rounded text-[11px] font-bold flex items-center justify-center shrink-0 ${tonalBadge.color}`}
                          >
                            {tonalBadge.label}
                          </span>
                          <span className="bg-[#FEF4E8] text-[#D97706] border border-[#FDE3B8] px-1.5 py-0.5 rounded text-[10.5px] font-medium shrink-0 leading-tight">
                            {channelLabel}
                          </span>
                          <CompactArticleTitleWithPreview
                            titleText={article.title}
                            renderedTitle={
                              <HighlightedText
                                text={article.title}
                                highlightKeywords={highlightKw}
                              />
                            }
                            summary={article.aiSummary || article.snippet}
                            isRead={false}
                            onClick={() => openArticleDetail(article)}
                          />
                          {(article.isOriginal ||
                            article.publicationType === "原创") && (
                            <span className="border border-gray-300 text-gray-400 text-[10px] px-1 py-0 rounded font-normal shrink-0 leading-tight">
                              原创
                            </span>
                          )}
                          {(article.duplicateCount ?? 0) > 1 && (
                            <span className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] shrink-0">
                              相似 {article.duplicateCount}
                            </span>
                          )}
                        </div>

                        {/* 右侧元信息：来源平台、作者、发布时间 */}
                        <div className="flex items-center gap-2.5 shrink-0 text-[11.5px] text-gray-500">
                          <div className="inline-flex items-center gap-1 max-w-[200px] min-w-0">
                            <PlatformIcon
                              publisher={article.publisher}
                              sourceTag={article.sourceTag}
                              mediaType={article.mediaType}
                            />
                            {pubInfo.hasSeparate ? (
                              <>
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(pubInfo.platform);
                                    showToast(
                                      `已复制平台名称：${pubInfo.platform}`,
                                      "success",
                                    );
                                  }}
                                  className="text-gray-500 hover:text-[#8C6B39] hover:underline cursor-pointer truncate max-w-[84px] transition-colors"
                                  title={`来源平台：${pubInfo.platform}（点击复制）`}
                                >
                                  {pubInfo.platform}
                                </span>
                                <span className="text-gray-300 select-none">·</span>
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(pubInfo.author);
                                    showToast(
                                      `已复制作者名称：${pubInfo.author}`,
                                      "success",
                                    );
                                  }}
                                  className="font-medium text-gray-700 hover:text-[#8C6B39] hover:underline cursor-pointer truncate max-w-[96px] transition-colors"
                                  title={`作者：${pubInfo.author}（点击复制）`}
                                >
                                  {pubInfo.author}
                                </span>
                              </>
                            ) : (
                              <>
                                {article.sourceTag &&
                                  article.sourceTag !== pubInfo.author && (
                                    <>
                                      <span
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          navigator.clipboard.writeText(
                                            pubInfo.platform,
                                          );
                                          showToast(
                                            `已复制平台名称：${pubInfo.platform}`,
                                            "success",
                                          );
                                        }}
                                        className="text-gray-500 hover:text-[#8C6B39] hover:underline cursor-pointer truncate max-w-[84px] transition-colors"
                                        title={`来源平台：${pubInfo.platform}（点击复制）`}
                                      >
                                        {pubInfo.platform}
                                      </span>
                                      <span className="text-gray-300 select-none">
                                        ·
                                      </span>
                                    </>
                                  )}
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(pubInfo.author);
                                    showToast(
                                      `已复制作者名称：${pubInfo.author}`,
                                      "success",
                                    );
                                  }}
                                  className="font-medium text-gray-700 hover:text-[#8C6B39] hover:underline cursor-pointer truncate max-w-[116px] transition-colors"
                                  title={`来源/作者：${pubInfo.author}（点击复制）`}
                                >
                                  {pubInfo.author}
                                </span>
                              </>
                            )}
                          </div>

                          <span className="font-mono text-[11px] text-gray-400 shrink-0">
                            {article.timestamp}
                          </span>
                        </div>

                        {/* 行末纯 Icon 操作栏 */}
                        <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-[#EFE8DC] select-none">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const platformName =
                                article.sourceTag ||
                                article.publisher ||
                                "网络媒体";
                              const copyText = `【标题】${article.title}\n【平台】${platformName}\n【发文时间】${article.timestamp}\n【原文链接】${originalLink}`;
                              navigator.clipboard.writeText(copyText);
                              showToast(
                                "已复制信息（含标题、平台、发文时间及网址）！",
                                "success",
                              );
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-gray-900 hover:bg-[#FAF6EE] transition-colors cursor-pointer"
                            title="复制信息"
                            aria-label="复制信息"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openArticleDetail(article);
                              showToast(
                                `已为您打开「${article.publisher}」原文快照详情`,
                                "info",
                              );
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-gray-900 hover:bg-[#FAF6EE] transition-colors cursor-pointer"
                            title="查看原文内容"
                            aria-label="查看原文内容"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setWarehouseModalArticle(article);
                            }}
                            className={`w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
                              isInDatabase
                                ? "text-amber-600 bg-amber-50 border border-amber-300"
                                : "text-gray-400 hover:text-amber-600 hover:bg-[#FAF6EE]"
                            }`}
                            title={
                              isInDatabase ? "已入数仓 (点击管理)" : "加入数仓"
                            }
                            aria-label="加入数仓"
                          >
                            <FolderPlus className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setArticles((prev) =>
                                prev.filter((a) => a.id !== article.id),
                              );
                              setRecycleBinArticles((prev) => [
                                article,
                                ...prev,
                              ]);
                              showToast("舆情信息已移入回收站", "success");
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                            title="移入回收站"
                            aria-label="移入回收站"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          <CompactRowMoreMenu
                            items={[
                              {
                                key: "detail",
                                label: "查看详情",
                                icon: <ArrowUpRight className="w-3.5 h-3.5" />,
                                onClick: () => openArticleDetail(article),
                              },
                              {
                                key: "qr",
                                label: "复制原文链接",
                                icon: <QrCode className="w-3.5 h-3.5" />,
                                onClick: () => {
                                  navigator.clipboard.writeText(originalLink);
                                  showToast(
                                    "已复制原文链接，可扫码或粘贴访问",
                                    "success",
                                  );
                                },
                              },
                              {
                                key: "analysis",
                                label: "智能分析",
                                icon: <BarChart2 className="w-3.5 h-3.5" />,
                                onClick: () => openArticleDetail(article),
                              },
                            ]}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="divide-y divide-[#E2DCCE] w-full bg-white">
                  {paginatedArticles.map((article) => {
                    const isSelected = selectedArticleIds.includes(article.id);
                    const isRead = readArticleIds.includes(article.id);
                    const isInDatabase =
                      databaseArticleIds.includes(article.id) ||
                      Boolean(article.inDatabase);

                    const tonalBadge =
                      article.tonal === "positive"
                        ? { label: "正", color: "bg-[#10B981] text-white" }
                        : article.tonal === "negative"
                          ? { label: "负", color: "bg-[#EF4444] text-white" }
                          : { label: "中", color: "bg-[#3B82F6] text-white" };

                    const channelLabel = getMediaChannelLabel(
                      article.sourceTag,
                      article.mediaType,
                    );
                    const mediaClassInfo = getMediaClassificationInfo(article);
                    const tagsList = [
                      ...(article.tags || []),
                      ...(articleCustomTags[article.id] || []),
                    ];
                    const isAddingTag = addingTagArticleId === article.id;
                    const hasVideo =
                      article.mediaType === "video" ||
                      article.mediaType === "short_video" ||
                      Boolean(article.videoUrl);
                    const hasImage = !hasVideo && Boolean(article.image);
                    const highlightKw =
                      article.keyword ||
                      searchQuery ||
                      selectedTopic?.name ||
                      "";

                    return (
                      <article
                        key={article.id}
                        className={`p-4 transition-colors duration-150 flex flex-col justify-between w-full select-text ${
                          isSelected
                            ? "bg-[#FFFDF9] ring-1 ring-inset ring-[#8C6B39]/25 hover:bg-[#FAF6EE]/80"
                            : isRead
                              ? "bg-[#FAF9F6] hover:bg-[#F5F2EB]/70"
                              : "bg-white hover:bg-[#FAF8F5]/70"
                        }`}
                      >
                        <div className="flex flex-col gap-2">
                          {/* 1. 顶部第一行：复选框 + 情感标识 + 媒体渠道标签 + 标题 + [原创] + 右侧 8 项快捷操作区 */}
                          <div className="flex items-center justify-between gap-3 w-full">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() =>
                                  handleToggleSelectArticle(article.id)
                                }
                                className="w-3.5 h-3.5 rounded border-gray-300 text-[#8C6B39] focus:ring-[#8C6B39] cursor-pointer shrink-0"
                              />

                              <span
                                className={`w-4.5 h-4.5 rounded text-[11px] font-bold flex items-center justify-center shrink-0 ${tonalBadge.color}`}
                              >
                                {tonalBadge.label}
                              </span>

                              <span className="bg-[#FEF4E8] text-[#D97706] border border-[#FDE3B8] px-2 py-0.5 rounded text-[11px] font-medium shrink-0 leading-tight">
                                {channelLabel}
                              </span>

                              <h3
                                onClick={() => openArticleDetail(article)}
                                className="text-[14px] leading-snug hover:text-[#8C6B39] transition-colors truncate cursor-pointer font-bold text-gray-900"
                                title={article.title}
                              >
                                <HighlightedText
                                  text={article.title}
                                  highlightKeywords={highlightKw}
                                />
                              </h3>

                              {(article.isOriginal ||
                                article.publicationType === "原创") && (
                                <span className="border border-gray-300 text-gray-400 text-[10.5px] px-1 py-0 rounded font-normal shrink-0 leading-tight">
                                  原创
                                </span>
                              )}
                            </div>

                            {/* 右侧工具操作区：复制、原文、二维码、详情、收藏、推送、指令、分析（1:1 复刻实时监测） */}
                            <div className="flex items-center gap-2.5 shrink-0 text-[12px] text-gray-500 select-none">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const originalLink =
                                    article.url ||
                                    article.originalUrl ||
                                    `https://${(article.sourceTag || article.publisher || "weibo").toLowerCase().includes("微博") ? "weibo.com" : "news.cctv.com"}/detail/${article.id}`;
                                  const platformName =
                                    article.sourceTag ||
                                    article.publisher ||
                                    "网络媒体";
                                  const copyText = `【标题】${article.title}\n【平台】${platformName}\n【发文时间】${article.timestamp}\n【原文链接】${originalLink}`;
                                  navigator.clipboard.writeText(copyText);
                                  showToast(
                                    "已复制信息（含标题、平台、发文时间及网址）！",
                                    "success",
                                  );
                                }}
                                className="flex items-center gap-1 hover:text-gray-900 transition-colors cursor-pointer"
                                title="复制信息（标题、平台、发文时间及网址）"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>复制</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openArticleDetail(article);
                                  showToast(
                                    `已为您打开「${article.publisher}」原文快照详情`,
                                    "info",
                                  );
                                }}
                                className="flex items-center gap-1 hover:text-gray-900 transition-colors cursor-pointer"
                                title="查看原文内容"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>原文</span>
                              </button>

                              {/* 原文右侧的二维码图标及悬浮展示二维码 */}
                              <div className="relative group/qrcode inline-flex items-center">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    markArticleAsRead(article.id);
                                    const originalLink =
                                      article.url ||
                                      article.originalUrl ||
                                      `https://${(article.sourceTag || article.publisher || "weibo").toLowerCase().includes("微博") ? "weibo.com" : "news.cctv.com"}/detail/${article.id}`;
                                    navigator.clipboard.writeText(originalLink);
                                    showToast(
                                      "已复制原文链接，可扫码或粘贴访问",
                                      "success",
                                    );
                                  }}
                                  className="p-1 rounded text-gray-400 hover:text-[#8C6B39] hover:bg-gray-100 transition-colors cursor-pointer flex items-center justify-center -ml-1"
                                  title="手机扫码查看原文"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                </button>

                                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover/qrcode:flex flex-col items-center bg-white p-3 rounded-xl shadow-2xl border border-gray-200 z-50 pointer-events-auto min-w-[140px] animate-in fade-in zoom-in-95 duration-150">
                                  <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-t border-l border-gray-200 rotate-45"></div>
                                  <div className="relative z-10 bg-white p-1.5 rounded-lg border border-gray-100 shadow-3xs flex items-center justify-center">
                                    <QRCodeSVG
                                      value={
                                        article.url ||
                                        article.originalUrl ||
                                        `https://${(article.sourceTag || article.publisher || "weibo").toLowerCase().includes("微博") ? "weibo.com" : "news.cctv.com"}/detail/${article.id}`
                                      }
                                      size={100}
                                      level="M"
                                      marginSize={1}
                                    />
                                  </div>
                                  <span className="relative z-10 mt-2 text-[11.5px] font-bold text-gray-800 text-center leading-tight">
                                    手机扫码查看原文
                                  </span>
                                  <span className="relative z-10 text-[10.5px] text-gray-400 text-center mt-0.5 max-w-[120px] truncate">
                                    {article.publisher}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openArticleDetail(article);
                                  showToast("正在右侧抽屉展示详情", "info");
                                }}
                                className="flex items-center gap-1 hover:text-gray-900 transition-colors cursor-pointer"
                                title="查看详情"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" />
                                <span>详情</span>
                              </button>

                              {/* 数仓功能（与实时监测及详情页完全一致：FolderPlus 图标 + 琥珀金高亮，点击打开加入数据仓库弹窗） */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setWarehouseModalArticle(article);
                                }}
                                className={`flex items-center gap-1 transition-all cursor-pointer ${
                                  isInDatabase
                                    ? "border border-amber-500 text-amber-600 font-bold px-1.5 py-0.5 rounded shadow-xs bg-amber-50/70"
                                    : "hover:text-amber-600"
                                }`}
                                title={
                                  isInDatabase ? "已入数仓 (点击管理)" : "加入数仓"
                                }
                              >
                                <FolderPlus
                                  className={`w-3.5 h-3.5 ${
                                    isInDatabase
                                      ? "text-amber-600"
                                      : ""
                                  }`}
                                />
                                <span>数仓</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onOpenAiStudio) {
                                    onOpenAiStudio();
                                  } else {
                                    handleAiAnalysisTrigger(article);
                                  }
                                }}
                                className="flex items-center gap-1 text-[#0E7490] hover:text-[#0891B2] font-medium transition-colors cursor-pointer"
                                title="打开 AI Studio"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-[#0891B2]" />
                                <span>AI Studio</span>
                              </button>
                            </div>
                          </div>

                          {/* 2. 中间内容区：文本/图片/视频自适应布局（AI 摘要与关键词均与右侧正文左对齐，1:1 复刻实时监测） */}
                          <div className="text-[13px] text-gray-700 leading-relaxed">
                            {hasVideo ? (
                              <div className="flex items-start gap-3.5">
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openArticleDetail(article);
                                  }}
                                  className="relative w-36 h-20 rounded overflow-hidden shrink-0 group cursor-pointer bg-black/10 border border-gray-200"
                                >
                                  <img
                                    src={
                                      article.image ||
                                      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&auto=format&fit=crop&q=80"
                                    }
                                    alt="video thumbnail"
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-black/25 flex items-center justify-center group-hover:bg-black/40 transition-colors">
                                    <div className="w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center shadow-md">
                                      <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
                                    </div>
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col">
                                  {article.aiSummary && (
                                    <div
                                      onClick={() => openArticleDetail(article)}
                                      className="group/aisummary my-1 px-3 py-1.5 rounded-r-md rounded-l-xs bg-gradient-to-r from-[#FAF6EE] via-[#FCFAF5] to-[#F5EEDF]/40 border-l-[3px] border-l-[#8C6B39] border-y border-r border-[#EFE5D5] hover:border-l-[#73562C] hover:border-[#E0D3BE] hover:bg-[#FAF4E8] hover:shadow-2xs transition-all cursor-pointer flex items-start gap-2"
                                      title="AI 智能摘要（点击可查看详情）"
                                    >
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-bold bg-[#8C6B39] text-white shadow-3xs shrink-0 select-none mt-0.5">
                                        <Sparkles className="w-3 h-3 text-[#FFEBBF]" />
                                        <span>AI 摘要</span>
                                      </span>
                                      <span className="flex-1 min-w-0 text-[12.5px] text-[#3D3021] font-medium leading-relaxed group-hover/aisummary:text-[#231A12] transition-colors">
                                        {article.aiSummary.replace(
                                          /^【AI摘要】/,
                                          "",
                                        )}
                                      </span>
                                    </div>
                                  )}
                                  <p
                                    onClick={() => openArticleDetail(article)}
                                    className="cursor-pointer line-clamp-2 hover:text-gray-900 text-justify text-gray-500 text-[12.5px] leading-relaxed transition-colors mt-0.5 flex items-start gap-1.5"
                                  >
                                    <span className="text-gray-400 font-normal shrink-0 select-none">
                                      [原文]
                                    </span>
                                    <span className="flex-1 min-w-0">
                                      <HighlightedText
                                        text={article.snippet}
                                        highlightKeywords={highlightKw}
                                      />
                                    </span>
                                  </p>
                                  {renderRecognitionAndKeywords(article)}
                                  <ArticleEngagementMetrics article={article} variant="list" />
                                </div>
                              </div>
                            ) : hasImage ? (
                              <div className="flex items-start gap-3.5">
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openArticleDetail(article);
                                  }}
                                  className="relative w-36 h-20 rounded overflow-hidden shrink-0 group cursor-pointer bg-black/5 border border-gray-200"
                                >
                                  <img
                                    src={article.image}
                                    alt="preview"
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col">
                                  {article.aiSummary && (
                                    <div
                                      onClick={() => openArticleDetail(article)}
                                      className="group/aisummary my-1 px-3 py-1.5 rounded-r-md rounded-l-xs bg-gradient-to-r from-[#FAF6EE] via-[#FCFAF5] to-[#F5EEDF]/40 border-l-[3px] border-l-[#8C6B39] border-y border-r border-[#EFE5D5] hover:border-l-[#73562C] hover:border-[#E0D3BE] hover:bg-[#FAF4E8] hover:shadow-2xs transition-all cursor-pointer flex items-start gap-2"
                                      title="AI 智能摘要（点击可查看详情）"
                                    >
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-bold bg-[#8C6B39] text-white shadow-3xs shrink-0 select-none mt-0.5">
                                        <Sparkles className="w-3 h-3 text-[#FFEBBF]" />
                                        <span>AI 摘要</span>
                                      </span>
                                      <span className="flex-1 min-w-0 text-[12.5px] text-[#3D3021] font-medium leading-relaxed group-hover/aisummary:text-[#231A12] transition-colors">
                                        {article.aiSummary.replace(
                                          /^【AI摘要】/,
                                          "",
                                        )}
                                      </span>
                                    </div>
                                  )}
                                  <p
                                    onClick={() => openArticleDetail(article)}
                                    className="cursor-pointer line-clamp-2 hover:text-gray-900 text-justify text-gray-500 text-[12.5px] leading-relaxed transition-colors mt-0.5 flex items-start gap-1.5"
                                  >
                                    <span className="text-gray-400 font-normal shrink-0 select-none">
                                      [原文]
                                    </span>
                                    <span className="flex-1 min-w-0">
                                      <HighlightedText
                                        text={article.snippet}
                                        highlightKeywords={highlightKw}
                                      />
                                    </span>
                                  </p>
                                  {renderRecognitionAndKeywords(article)}
                                  <ArticleEngagementMetrics article={article} variant="list" />
                                </div>
                              </div>
                            ) : (
                              <div className="flex-1 min-w-0 flex flex-col">
                                {article.aiSummary && (
                                  <div
                                    onClick={() => openArticleDetail(article)}
                                    className="group/aisummary my-1 px-3 py-1.5 rounded-r-md rounded-l-xs bg-gradient-to-r from-[#FAF6EE] via-[#FCFAF5] to-[#F5EEDF]/40 border-l-[3px] border-l-[#8C6B39] border-y border-r border-[#EFE5D5] hover:border-l-[#73562C] hover:border-[#E0D3BE] hover:bg-[#FAF4E8] hover:shadow-2xs transition-all cursor-pointer flex items-start gap-2"
                                    title="AI 智能摘要（点击可查看详情）"
                                  >
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-bold bg-[#8C6B39] text-white shadow-3xs shrink-0 select-none mt-0.5">
                                      <Sparkles className="w-3 h-3 text-[#FFEBBF]" />
                                      <span>AI 摘要</span>
                                    </span>
                                    <span className="flex-1 min-w-0 text-[12.5px] text-[#3D3021] font-medium leading-relaxed group-hover/aisummary:text-[#231A12] transition-colors">
                                      {article.aiSummary.replace(
                                        /^【AI摘要】/,
                                        "",
                                      )}
                                    </span>
                                  </div>
                                )}
                                <p
                                  onClick={() => openArticleDetail(article)}
                                  className="cursor-pointer line-clamp-2 hover:text-gray-900 text-justify text-gray-500 text-[12.5px] leading-relaxed transition-colors mt-0.5 flex items-start gap-1.5"
                                >
                                  <span className="text-gray-400 font-normal shrink-0 select-none">
                                    [原文]
                                  </span>
                                  <span className="flex-1 min-w-0">
                                    <HighlightedText
                                      text={article.snippet}
                                      highlightKeywords={highlightKw}
                                    />
                                  </span>
                                </p>
                                {renderRecognitionAndKeywords(article)}
                                <ArticleEngagementMetrics article={article} variant="list" />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 3. 底部信息行：左侧(发布时间、媒体属性与级别徽标、平台图标+发布者/UID、IP属地) + 右侧(胶囊标签列表、+标签按钮、删除按钮) */}
                        <div className="mt-2.5 flex items-center justify-between gap-3 text-[12px] font-sans">
                          <div className="flex items-center gap-3 text-gray-400 flex-wrap">
                            <span className="font-mono text-gray-400">
                              {article.timestamp}
                            </span>

                            {(() => {
                              const deleted = isArticleDeleted(article.id);
                              return (
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleDeletedStatus(article.id, e)}
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] transition-colors cursor-pointer shrink-0 border ${
                                    deleted
                                      ? "text-[#C44536] bg-red-50 border-red-200 hover:bg-red-100/70 font-medium"
                                      : "text-[#2E7D5B] bg-emerald-50/70 border-emerald-200/80 hover:bg-emerald-50 font-medium"
                                  }`}
                                  title={deleted ? "当前数据已删除（点击恢复未删除）" : "当前数据未删除（点击标记已删除）"}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      deleted ? "bg-[#C44536]" : "bg-[#2E7D5B]"
                                    }`}
                                  />
                                  <span>{deleted ? "已删除" : "未删除"}</span>
                                </button>
                              );
                            })()}

                            {mediaClassInfo.category && (
                              <div className="flex items-center gap-1 shrink-0">
                                {mediaClassInfo.level && (
                                  <span className="bg-gray-100 text-gray-700 border border-gray-200 px-1.5 py-0.2 rounded-full text-[10.5px] font-medium leading-tight">
                                    {mediaClassInfo.level}
                                  </span>
                                )}
                                {mediaClassInfo.category === "新闻媒体" && (
                                  <span className="bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.2 rounded-full text-[10.5px] font-medium leading-tight">
                                    新闻媒体
                                  </span>
                                )}
                                {mediaClassInfo.category === "政务发布" && (
                                  <span className="bg-blue-50 text-blue-600 border border-blue-200 px-1.5 py-0.2 rounded-full text-[10.5px] font-medium leading-tight">
                                    政务发布
                                  </span>
                                )}
                                {mediaClassInfo.category === "商业媒体" && (
                                  <span className="bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.2 rounded-full text-[10.5px] font-medium leading-tight">
                                    商业媒体
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="flex items-center gap-1.5 text-gray-600">
                              {(() => {
                                const pubInfo = parsePublisherInfo(
                                  article.publisher,
                                  article.sourceTag,
                                );
                                return (
                                  <>
                                    {pubInfo.hasSeparate ? (
                                      <>
                                        <span
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            navigator.clipboard.writeText(
                                              pubInfo.platform,
                                            );
                                            showToast(
                                              `已复制平台名称：${pubInfo.platform}`,
                                              "success",
                                            );
                                          }}
                                          className="inline-flex items-center gap-1 cursor-pointer group/platform hover:text-[#8C6B39] transition-colors"
                                          title="点击复制平台名称"
                                        >
                                          <PlatformIcon
                                            publisher={article.publisher}
                                            sourceTag={article.sourceTag}
                                            mediaType={article.mediaType}
                                          />
                                          <span className="text-gray-600 group-hover/platform:text-[#8C6B39] hover:underline">
                                            {pubInfo.platform}
                                          </span>
                                        </span>
                                        <span className="text-gray-300 select-none mx-0.5">
                                          ·
                                        </span>
                                        <span
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            navigator.clipboard.writeText(
                                              pubInfo.author,
                                            );
                                            showToast(
                                              `已复制作者名称：${pubInfo.author}`,
                                              "success",
                                            );
                                          }}
                                          className="font-medium text-gray-700 hover:text-[#8C6B39] hover:underline cursor-pointer transition-colors"
                                          title="点击复制作者名称"
                                        >
                                          {pubInfo.author}
                                        </span>
                                      </>
                                    ) : (
                                      <span
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          navigator.clipboard.writeText(
                                            pubInfo.author,
                                          );
                                          showToast(
                                            `已复制作者名称：${pubInfo.author}`,
                                            "success",
                                          );
                                        }}
                                        className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-gray-700 hover:text-[#8C6B39] hover:underline transition-colors"
                                        title="点击复制作者名称"
                                      >
                                        <PlatformIcon
                                          publisher={article.publisher}
                                          sourceTag={article.sourceTag}
                                          mediaType={article.mediaType}
                                        />
                                        <span>{pubInfo.author}</span>
                                      </span>
                                    )}

                                    {(article.authorUid ||
                                      article.authorId) && (
                                      <span
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const uid =
                                            article.authorUid ||
                                            article.authorId ||
                                            "";
                                          navigator.clipboard.writeText(uid);
                                          showToast(
                                            `已复制 UID：${uid}`,
                                            "success",
                                          );
                                        }}
                                        className="text-gray-400 hover:text-[#8C6B39] hover:underline font-mono cursor-pointer transition-colors"
                                        title="点击复制 UID"
                                      >
                                        (UID:
                                        {article.authorUid || article.authorId})
                                      </span>
                                    )}
                                  </>
                                );
                              })()}
                            </div>

                            <div
                              className="flex items-center gap-1 text-gray-400 hover:text-[#8C6B39] transition-colors cursor-pointer"
                              title="IP 属地"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (article.ipCoordinates) {
                                  setActiveLocationArticle(article);
                                } else {
                                  showToast(
                                    `IP 属地：${formatIpProvinceCity(article)}`,
                                    "success",
                                  );
                                }
                              }}
                            >
                              <MapPin className="w-3.5 h-3.5 text-gray-400 hover:text-[#8C6B39] shrink-0" />
                              <span>{formatIpProvinceCity(article)}</span>
                            </div>
                          </div>

                          {/* 右侧胶囊标签与操作 */}
                          <div className="flex items-center gap-2 shrink-0">
                            {tagsList.map((tag, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] px-2.5 py-0.5 rounded-full text-[11.5px] font-medium leading-tight group/tag shadow-3xs"
                              >
                                <span>{tag}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setArticleCustomTags((prev) => ({
                                      ...prev,
                                      [article.id]: (
                                        prev[article.id] || []
                                      ).filter((t) => t !== tag),
                                    }));
                                    if (article.tags?.includes(tag)) {
                                      article.tags = article.tags.filter(
                                        (t) => t !== tag,
                                      );
                                    }
                                    showToast(
                                      `已移除标签「${tag}」`,
                                      "success",
                                    );
                                  }}
                                  className="w-3 h-3 rounded-full hover:bg-[#8C6B39]/20 text-[#8C6B39] flex items-center justify-center cursor-pointer transition-colors opacity-60 hover:opacity-100"
                                  title="删除此标签"
                                >
                                  ×
                                </button>
                              </span>
                            ))}

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setArticles((prev) =>
                                  prev.filter((a) => a.id !== article.id),
                                );
                                setRecycleBinArticles((prev) => [
                                  article,
                                  ...prev,
                                ]);
                                showToast("舆情信息已移入回收站", "success");
                              }}
                              className="text-gray-400 hover:text-red-500 p-0.5 transition-colors cursor-pointer ml-1"
                              title="移入回收站"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. 底部翻页控制器（1:1 复刻实时监测） */}
            <div className="flex items-center justify-between text-[13px] text-gray-500 font-sans bg-white rounded-b-lg px-4 py-3 w-full">
              <div className="flex items-center gap-4">
                <span>
                  共 {filteredArticles.length} 条记录，当前显示第{" "}
                  <span className="font-mono">{currentPage}</span> /{" "}
                  <span className="font-mono">{totalPages}</span> 页
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="border border-gray-200 rounded px-2 py-1 outline-none text-[#593E1A] font-medium min-w-[80px] cursor-pointer"
                >
                  <option value={15}>15条/页</option>
                  <option value={20}>20条/页</option>
                  <option value={50}>50条/页</option>
                  <option value={100}>100条/页</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className={`p-1 rounded transition-colors ${
                    currentPage > 1
                      ? "hover:bg-gray-100 text-gray-700 cursor-pointer"
                      : "cursor-not-allowed text-gray-300"
                  }`}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button className="px-2 py-0.5 bg-[#593E1A] text-white rounded font-bold text-xs">
                  {currentPage}
                </button>
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className={`p-1 rounded transition-colors ${
                    currentPage < totalPages
                      ? "hover:bg-gray-100 text-gray-700 cursor-pointer"
                      : "cursor-not-allowed text-gray-300"
                  }`}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* 2. 右侧独立筛选抽屉区域已按需求移除 */}
      {false && showFilterDrawer &&
        !selectedDetailedArticle &&
        (() => {
          const drawerNode = (
            <aside
              id="topic-filter-drawer-region"
              className={`w-[420px] xl:w-[440px] 2xl:w-[460px] shrink-0 bg-[#FAF8F4] border-l border-[#D5CBB9] relative select-none shadow-[-6px_0_20px_rgba(68,46,17,0.06)] animate-in slide-in-from-right-4 duration-200 ${
                hideHeader
                  ? "h-full max-h-full z-30"
                  : "self-stretch"
              }`}
            >
              <div
                className={`${
                  hideHeader ? "h-full" : "sticky top-0 h-[calc(100vh-64px)] max-h-screen"
                } w-full flex flex-col justify-between font-sans text-gray-800 overflow-hidden`}
              >
            {/* 1. 独立抽屉顶部 Header */}
            <div className="min-h-[50px] px-4 py-2 bg-white border-b border-[#E2DCCE] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded bg-[#8C6B39] text-white flex items-center justify-center shrink-0">
                  <Filter className="w-3.5 h-3.5" />
                </div>
                <span className="text-sm font-bold text-[#4A3214] truncate">
                  更多筛选
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FAF6EE] text-[#8C6B39] border border-[#E6DBC8]">
                  独立抽屉区
                </span>
                {activeFiltersCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#8C6B39] text-white">
                    {activeFiltersCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center bg-[#EFEAE0] border border-[#D5CBB9] rounded p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterDrawer(false);
                      setShowFilterSidebar(true);
                      updatePreferredFilterMode("inline");
                      showToast(
                        "已切换为「向下展开」筛选模式并记录偏好",
                        "info",
                      );
                    }}
                    className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] text-[11px] text-[#6E421A] hover:bg-white/80 font-medium transition cursor-pointer select-none"
                    title="切换为在检索栏下方向下展开，并记录此展示模式"
                  >
                    <ChevronDown className="w-3 h-3 text-[#8C6B39]" />
                    <span>下展</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updatePreferredFilterMode("drawer");
                    }}
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] text-[11px] bg-[#8C6B39] text-white font-semibold shadow-3xs cursor-pointer select-none"
                    title="当前为右侧抽屉模式"
                  >
                    <SlidersHorizontal className="w-3 h-3 shrink-0" />
                    <span>抽屉</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowFilterDrawer(false)}
                  className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                  title="收起右侧筛选抽屉区域"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 2. 抽屉次顶栏：快速搜索预设 */}
            <div className="min-h-[44px] px-4 py-2 bg-[#FAF7F0] border-b border-[#E6DFD1] flex items-center gap-2 flex-wrap text-xs shrink-0">
              <span className="text-gray-700 font-bold shrink-0 flex items-center gap-1 text-[11.5px]">
                <Sparkles className="w-3.5 h-3.5 text-[#8C6B39]" />
                快速搜索:
              </span>
              {savedQuickFilters.length === 0 ? (
                <span className="text-gray-400 text-[11px]">
                  暂无预设，可点击底部「保存筛选并搜索」
                </span>
              ) : (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {savedQuickFilters.map((qf) => (
                    <div
                      key={qf.id}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium transition cursor-pointer border ${
                        activeQuickFilterId === qf.id
                          ? "bg-[#8C6B39] text-white border-[#8C6B39] shadow-3xs"
                          : "bg-white text-gray-700 border-[#D5CBB9] hover:border-[#8C6B39] hover:text-[#8C6B39]"
                      }`}
                      onClick={() => handleApplyQuickFilter(qf)}
                      title="点击应用此筛选条件"
                    >
                      <span>{qf.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSavedQuickFilters((prev) =>
                            prev.filter((item) => item.id !== qf.id),
                          );
                          if (activeQuickFilterId === qf.id) {
                            setActiveQuickFilterId(null);
                          }
                          showToast(
                            `已删除快速搜索「${qf.name}」`,
                            "success",
                          );
                        }}
                        className="w-3.5 h-3.5 rounded-full hover:bg-black/10 flex items-center justify-center text-current ml-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                        title="删除此快速搜索"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. 抽屉中部：可独立折叠的四大筛选分组滚动区 */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-2.5 scrollbar-thin">
              {/* 分组 1: 信息属性 */}
              <div className="bg-white rounded-lg border border-[#E6DFD1] shadow-3xs overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedDrawerGroups((prev) => ({
                      ...prev,
                      core: !prev.core,
                    }))
                  }
                  className="w-full px-3 py-2 bg-[#FAF7F0] border-b border-[#EFE9DC] flex items-center justify-between cursor-pointer hover:bg-[#F5EFE2] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-3.5 bg-[#8C6B39] rounded-full" />
                    <span className="text-xs font-bold text-[#593E1A]">
                      信息属性
                    </span>
                    {filterGroupCounts.core > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#8C6B39] text-white text-[10px] font-bold">
                        {filterGroupCounts.core}
                      </span>
                    )}
                  </div>
                  {collapsedDrawerGroups.core ? (
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
                  )}
                </button>
                {!collapsedDrawerGroups.core && (
                  <div className="p-2.5 flex flex-col gap-2">
                    {renderFilterRow(
                      "情感调性",
                      ALL_SENTIMENTS,
                      sentimentFilters,
                      setSentimentFilters,
                      ALL_SENTIMENTS,
                      "sentiment",
                    )}
                    {renderSingleSelectRow(
                      "疑似 AI",
                      [
                        { label: "全部", value: "全部" },
                        { label: "仅显示疑似 AI", value: "仅显示疑似 AI" },
                        { label: "不显示疑似 AI", value: "不显示疑似 AI" },
                      ],
                      suspectedAiFilter,
                      (val) => {
                        setActiveQuickFilterId(null);
                        setSuspectedAiFilter(val);
                      },
                    )}
                  </div>
                )}
              </div>

              {/* 分组 2: 媒体渠道与信源矩阵 */}
              <div className="bg-white rounded-lg border border-[#E6DFD1] shadow-3xs overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedDrawerGroups((prev) => ({
                      ...prev,
                      media: !prev.media,
                    }))
                  }
                  className="w-full px-3 py-2 bg-[#FAF7F0] border-b border-[#EFE9DC] flex items-center justify-between cursor-pointer hover:bg-[#F5EFE2] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-3.5 bg-[#8C6B39] rounded-full" />
                    <span className="text-xs font-bold text-[#593E1A]">
                      媒体渠道与信源矩阵
                    </span>
                    {filterGroupCounts.media > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#8C6B39] text-white text-[10px] font-bold">
                        {filterGroupCounts.media}
                      </span>
                    )}
                  </div>
                  {collapsedDrawerGroups.media ? (
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
                  )}
                </button>
                {!collapsedDrawerGroups.media && (
                  <div className="p-2.5 flex flex-col gap-2">
                    {renderFilterRow(
                      "平台分类",
                      ALL_MEDIA_CHANNELS,
                      mediaChannelFilters,
                      setMediaChannelFilters,
                      ALL_MEDIA_CHANNELS,
                    )}
                    {renderFilterRow(
                      "常见来源",
                      availableCommonSources,
                      commonSourceFilters,
                      setCommonSourceFilters,
                      availableCommonSources,
                      "default",
                      undefined,
                      true,
                    )}
                    {renderFilterRow(
                      "媒体属性",
                      ALL_MEDIA_ATTRIBUTES,
                      mediaAttributeFilters,
                      setMediaAttributeFilters,
                      ALL_MEDIA_ATTRIBUTES,
                      "default",
                      undefined,
                      true,
                    )}
                    {!(
                      mediaAttributeFilters.length === 1 &&
                      mediaAttributeFilters[0] === "商业媒体"
                    ) &&
                      renderFilterRow(
                        "媒体级别",
                        ALL_MEDIA_LEVELS,
                        mediaLevelFilters,
                        setMediaLevelFilters,
                        ALL_MEDIA_LEVELS,
                        "level",
                        undefined,
                        true,
                      )}
                    {showPubPropertyFilter &&
                      renderFilterRow(
                        "发文类型",
                        ALL_PUB_PROPERTIES,
                        pubPropertyFilters,
                        setPubPropertyFilters,
                        ALL_PUB_PROPERTIES,
                        "default",
                        undefined,
                        true,
                      )}
                    {/* IP 属地 */}
                    <div className="flex items-start gap-2.5 py-0.5">
                      <div className="w-[84px] shrink-0 pt-1 text-right text-xs font-medium text-gray-600 flex items-center justify-end gap-1">
                        <span>IP 属地</span>
                        <span className="text-gray-300">:</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 flex-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveQuickFilterId(null);
                            setIpFilterType("全部");
                            setIpFilterKeyword("");
                          }}
                          className={`px-3 py-1 text-xs rounded transition-all cursor-pointer select-none leading-none ${
                            ipFilterType === "全部"
                              ? "bg-[#8C6B39] text-white font-medium shadow-3xs"
                              : "bg-[#F4F1EA]/80 hover:bg-[#EAE4D7] text-gray-700 border border-[#E5E0D5]/70"
                          }`}
                        >
                          全部
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveQuickFilterId(null);
                            setIpFilterType("有 IP 属地");
                          }}
                          className={`px-3 py-1 text-xs rounded transition-all cursor-pointer select-none leading-none ${
                            ipFilterType === "有 IP 属地"
                              ? "bg-[#8C6B39] text-white font-medium shadow-3xs"
                              : "bg-[#F4F1EA]/80 hover:bg-[#EAE4D7] text-gray-700 border border-[#E5E0D5]/70"
                          }`}
                        >
                          有 IP 属地
                        </button>
                        {ipFilterType === "有 IP 属地" && (
                          <div className="relative">
                            <select
                              value={
                                ALL_CHINA_PROVINCES.includes(ipFilterKeyword)
                                  ? ipFilterKeyword
                                  : ipFilterKeyword
                                    ? ""
                                    : "全部省"
                              }
                              onChange={(e) => {
                                setActiveQuickFilterId(null);
                                const val = e.target.value;
                                setIpFilterKeyword(
                                  val === "全部省" ? "" : val,
                                );
                              }}
                              className="text-xs bg-white border border-[#D5CBB9] rounded px-2.5 py-1 text-gray-800 outline-none focus:border-[#8C6B39] transition-all cursor-pointer font-sans shadow-3xs"
                              title="联动选择所属省份"
                            >
                              <option value="全部省">全部省</option>
                              {ALL_CHINA_PROVINCES.filter(
                                (p) => p !== "全部省份" && p !== "全部省",
                              ).map((prov) => (
                                <option key={prov} value={prov}>
                                  {prov}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveQuickFilterId(null);
                            setIpFilterType("无 IP 属地");
                            setIpFilterKeyword("");
                          }}
                          className={`px-3 py-1 text-xs rounded transition-all cursor-pointer select-none leading-none ${
                            ipFilterType === "无 IP 属地"
                              ? "bg-[#8C6B39] text-white font-medium shadow-3xs"
                              : "bg-[#F4F1EA]/80 hover:bg-[#EAE4D7] text-gray-700 border border-[#E5E0D5]/70"
                          }`}
                        >
                          无 IP 属地
                        </button>
                      </div>
                    </div>

                    {/* 发文位置 */}
                    <div className="flex items-center gap-2.5 py-0.5">
                      <div className="w-[84px] shrink-0 text-right text-xs font-medium text-gray-600 flex items-center justify-end gap-1">
                        <span>发文位置</span>
                        <span className="text-gray-300">:</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-1">
                        <div className="flex items-center gap-1.5 bg-white border border-[#D5CBB9] rounded px-2.5 py-1 focus-within:border-[#8C6B39] transition-all flex-1">
                          <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <input
                            type="text"
                            value={pubLocationQuery}
                            onChange={(e) => {
                              setActiveQuickFilterId(null);
                              setPubLocationQuery(e.target.value);
                            }}
                            placeholder="输入发文位置关键词 (如: 西安、未央区)"
                            className="text-xs bg-transparent outline-none flex-1 text-gray-800 placeholder-gray-400 leading-none py-0.5"
                          />
                          {pubLocationQuery && (
                            <button
                              type="button"
                              onClick={() => setPubLocationQuery("")}
                              className="text-gray-400 hover:text-gray-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 分组 4: 标签组 */}
              <div className="bg-white rounded-lg border border-[#E6DFD1] shadow-3xs overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedDrawerGroups((prev) => ({
                      ...prev,
                      warehouse: !prev.warehouse,
                    }))
                  }
                  className="w-full px-3 py-2 bg-[#FAF7F0] border-b border-[#EFE9DC] flex items-center justify-between cursor-pointer hover:bg-[#F5EFE2] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-3.5 bg-[#8C6B39] rounded-full" />
                    <span className="text-xs font-bold text-[#593E1A]">
                      标签组
                    </span>
                    {filterGroupCounts.warehouse > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#8C6B39] text-white text-[10px] font-bold">
                        {filterGroupCounts.warehouse}
                      </span>
                    )}
                  </div>
                  {collapsedDrawerGroups.warehouse ? (
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
                  )}
                </button>
                {!collapsedDrawerGroups.warehouse && (
                  <div className="p-2.5 flex flex-col gap-2">
                    {renderFilterRow(
                      "数据标签",
                      availableDataTags,
                      dataTagFilters,
                      setDataTagFilters,
                      availableDataTags,
                      "default",
                      undefined,
                      true,
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 4. 抽屉吸底 Footer：实时匹配条数反馈 + 重置 / 保存筛选 / 确定搜索 */}
            <div className="px-4 py-3 bg-white border-t border-[#E2DCCE] flex flex-col gap-2 shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-gray-600">
                  <Database className="w-3.5 h-3.5 text-[#8C6B39]" />
                  <span>实时匹配结果:</span>
                  <span className="font-bold font-mono text-sm text-[#8C6B39]">
                    {filteredArticles.length.toLocaleString()}
                  </span>
                  <span>条舆情</span>
                </div>
                <span className="text-[11px] text-gray-400">
                  {activeFiltersCount > 0
                    ? `${activeFiltersCount} 项规则生效`
                    : "默认展示全量"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs text-gray-600 hover:text-[#8C6B39] bg-[#FAF8F4] hover:bg-[#F5F2EA] border border-[#E2DCCE] hover:border-[#8C6B39]/50 rounded transition cursor-pointer font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重置</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSaveFilterNameInput("");
                      setShowSaveFilterModal(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#8C6B39] hover:bg-[#FAF6EE] bg-white border border-[#D5CBB9] hover:border-[#8C6B39] rounded transition cursor-pointer font-medium shadow-3xs"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>保存筛选并搜索</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage(1);
                      showToast("已按最新筛选条件检索");
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs text-white bg-[#8C6B39] hover:bg-[#72542B] rounded transition cursor-pointer font-medium shadow-3xs"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>确定搜索</span>
                  </button>
                </div>
              </div>
            </div>
              </div>
            </aside>
          );
          const portalTarget = hideHeader
            ? document.getElementById("topic-right-drawer-portal")
            : null;
          return portalTarget ? createPortal(drawerNode, portalTarget) : drawerNode;
        })()}

      {/* 3. 右侧数据详情抽屉 */}
      {selectedDetailedArticle &&
        (() => {
          const curIdx = paginatedArticles.findIndex(
            (a) => a.id === selectedDetailedArticle.id,
          );
          return (
            <ArticleDetailDrawer
              article={selectedDetailedArticle}
              hideAlertBadge={true}
              topOffset={headerVisibleHeight}
              hasSuspendedFilterDrawer={false}
              activeFiltersCount={activeFiltersCount}
              currentIndex={curIdx >= 0 ? curIdx : undefined}
              totalCount={curIdx >= 0 ? paginatedArticles.length : undefined}
              onPrevArticle={
                curIdx > 0
                  ? () => openArticleDetail(paginatedArticles[curIdx - 1])
                  : undefined
              }
              onNextArticle={
                curIdx >= 0 && curIdx < paginatedArticles.length - 1
                  ? () => openArticleDetail(paginatedArticles[curIdx + 1])
                  : undefined
              }
              onSwitchToFilterDrawer={() => {
                setSelectedDetailedArticle(null);
                showToast("已切回右侧「更多筛选」抽屉区域", "info");
              }}
              onCloseAllDrawers={() => {
                setSelectedDetailedArticle(null);
                setShowFilterDrawer(false);
              }}
              onClose={() => setSelectedDetailedArticle(null)}
              onAiAnalysis={(art) => {
                handleAiAnalysisTrigger(art);
              }}
              onPush={(art) => {
                setPushTargetArticle(art);
                setIsPushModalOpen(true);
              }}
              onInstruction={(art) => {
                handleTriggerInstruction(art);
              }}
              onSpecialIntelligence={(art) => {
                setSpecialIntelligenceTargetArticle(art);
                setIsSpecialIntelligenceModalOpen(true);
              }}
              onDelete={(artId) => {
                setArticles((prev) => prev.filter((a) => a.id !== artId));
                const target =
                  articles.find((a) => a.id === artId) ||
                  selectedDetailedArticle;
                if (target) {
                  setRecycleBinArticles((prev) => [target, ...prev]);
                }
                setSelectedDetailedArticle(null);
                showToast("舆情信息已移入回收站", "success");
              }}
              isSavedToDatabase={databaseArticleIds.includes(
                selectedDetailedArticle.id,
              )}
              onToggleDatabase={(art) => {
                setWarehouseModalArticle(art);
              }}
              customTags={articleCustomTags[selectedDetailedArticle.id] || []}
              onAddTag={(artId, tag) => {
                setArticleCustomTags((prev) => ({
                  ...prev,
                  [artId]: [...(prev[artId] || []), tag],
                }));
                showToast(`已添加标签「${tag}」`, "success");
              }}
              onRemoveTag={(artId, tag) => {
                setArticleCustomTags((prev) => ({
                  ...prev,
                  [artId]: (prev[artId] || []).filter((t) => t !== tag),
                }));
                showToast(`已移除标签「${tag}」`, "info");
              }}
              onSetTags={(artId, newTags) => {
                setArticleCustomTags((prev) => ({
                  ...prev,
                  [artId]: newTags,
                }));
              }}
              onUpdateArticle={(artId, updates) => {
                setArticles((prev) =>
                  prev.map((a) => (a.id === artId ? { ...a, ...updates } : a)),
                );
                setSelectedDetailedArticle((prev) =>
                  prev && prev.id === artId ? { ...prev, ...updates } : prev,
                );
              }}
              showToast={showToast}
            />
          );
        })()}

      {/* Bulk Tag Modal（批量标签弹窗） */}
      {showBulkTagModal && (
        <TagManagementModal
          article={{
            id: "bulk-topic",
            title: `批量选中的 ${selectedArticleIds.length} 条话题信息`,
          }}
          initialTags={[]}
          onClose={() => setShowBulkTagModal(false)}
          onSaveTags={(newTags) => {
            setArticleCustomTags((prev) => {
              const next = { ...prev };
              selectedArticleIds.forEach((id) => {
                next[id] = Array.from(
                  new Set([...(next[id] || []), ...newTags]),
                );
              });
              return next;
            });
            setCustomCreatedTags((prev) =>
              Array.from(new Set([...prev, ...newTags])),
            );
          }}
          showToast={showToast}
        />
      )}

      {/* Save Filter Modal */}
      {showSaveFilterModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-5 max-w-sm w-full shadow-2xl border border-gray-200 flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2 text-[#8C6B39] font-bold text-sm">
                <BookmarkPlus className="w-4 h-4" />
                <span>保存筛选并搜索</span>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveFilterModal(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-700 flex justify-between">
                <span>快速搜索名称</span>
                <span className="text-gray-400 text-[11px]">
                  {saveFilterNameInput.length}/8 字
                </span>
              </label>
              <input
                type="text"
                maxLength={8}
                value={saveFilterNameInput}
                onChange={(e) =>
                  setSaveFilterNameInput(e.target.value.slice(0, 8))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSaveCurrentFilter();
                  }
                }}
                placeholder="请输入名称 (最多 8 个汉字)"
                autoFocus
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded focus:border-[#8C6B39] focus:ring-1 focus:ring-[#8C6B39] outline-none"
              />
              <p className="text-[11px] text-gray-500">
                保存后将自动收起筛选面板、执行检索，并沉淀为“快速搜索”标签以便后续一键复用。
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowSaveFilterModal(false)}
                className="px-4 py-1.5 border border-gray-300 text-gray-700 rounded text-xs hover:bg-gray-50 cursor-pointer transition font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveCurrentFilter}
                className="px-4 py-1.5 bg-[#8C6B39] hover:bg-[#72542B] text-white rounded text-xs cursor-pointer font-medium transition shadow-3xs"
              >
                保存并搜索
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {showBatchDeleteModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full shadow-2xl border border-gray-200 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-red-600 font-bold text-base">
              <AlertTriangle className="w-5 h-5" /> 批量删除
            </div>
            <p className="text-sm text-gray-600">
              确定要将选中的 {selectedArticleIds.length} 条信息移入垃圾箱吗？
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowBatchDeleteModal(false)}
                className="px-4 py-1.5 border border-gray-300 text-gray-700 rounded text-xs hover:bg-gray-50 cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => {
                  handleBatchDeleteArticles();
                  setShowBatchDeleteModal(false);
                }}
                className="px-4 py-1.5 bg-red-600 text-white rounded text-xs hover:bg-red-700 cursor-pointer font-medium"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location Coordinates Modal */}
      {activeLocationArticle && (
        <div
          className="fixed inset-0 z-[220] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveLocationArticle(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-[#D5CBB9] w-full max-w-md overflow-hidden text-gray-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#FAF8F5] px-5 py-4 border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#8C6B39]/15 text-[#8C6B39] flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-[#8C6B39]" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-900">
                    地理位置与 IP 经纬度坐标
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    IP 坐标解析与电子地图定位服务
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveLocationArticle(null)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-[#FAF9F6] border border-[#EAE2D2] rounded-lg p-3.5 space-y-2">
                <div className="flex items-start gap-2 text-xs">
                  <span className="text-gray-400 font-medium shrink-0 w-20">
                    IP 属地描述:
                  </span>
                  <span className="font-semibold text-gray-900 flex-1">
                    {activeLocationArticle.ipAddressDesc ||
                      activeLocationArticle.ipRegion ||
                      "陕西省西安市未央区"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-gray-400 font-medium shrink-0 w-20">
                    经纬度坐标:
                  </span>
                  <span className="font-mono font-bold text-[#8C6B39] bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded text-xs">
                    {activeLocationArticle.ipCoordinates || "108.9398, 34.3416"}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#FAF8F5] px-5 py-3.5 border-t border-[#E2DCCE] flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  const coords =
                    activeLocationArticle.ipCoordinates || "108.9398, 34.3416";
                  navigator.clipboard.writeText(coords);
                  showToast(`已复制坐标: ${coords}`, "success");
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs bg-white border border-[#D5CBB9] text-gray-700 hover:bg-gray-100 cursor-pointer font-medium"
              >
                <Copy className="w-3.5 h-3.5 text-gray-500" />
                <span>复制坐标</span>
              </button>
              <button
                onClick={() => setActiveLocationArticle(null)}
                className="px-4 py-1.5 rounded text-xs bg-[#8C6B39] text-white font-medium cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Special Intelligence Modal */}
      {isSpecialIntelligenceModalOpen && (
        <SpecialIntelligenceModal
          article={specialIntelligenceTargetArticle}
          onClose={() => setIsSpecialIntelligenceModalOpen(false)}
          showToast={showToast}
        />
      )}

      {/* Push Modal */}
      {isPushModalOpen && (
        <PushModal
          onClose={() => {
            setIsPushModalOpen(false);
            setPushTargetArticle(null);
          }}
          articleTitle={
            pushTargetArticle?.title || selectedDetailedArticle?.title
          }
          articleId={pushTargetArticle?.id || selectedDetailedArticle?.id}
          isAlerted={false}
          onSuccess={() =>
            showToast("已成功向协同账号与关联通道派发推送数据！")
          }
        />
      )}

      {/* Add To Warehouse / Favorite Modal */}
      {warehouseModalArticle && (
        <AddToWarehouseModal
          article={warehouseModalArticle}
          onClose={() => setWarehouseModalArticle(null)}
          onSuccess={(selectedWarehouseNames) => {
            if (warehouseModalArticle) {
              setDatabaseArticleIds((prev) =>
                prev.includes(warehouseModalArticle.id)
                  ? prev
                  : [...prev, warehouseModalArticle.id],
              );
              setArticleWarehouses((prev) => {
                const existing = prev[warehouseModalArticle.id] || [];
                const merged = Array.from(
                  new Set([...existing, ...selectedWarehouseNames]),
                );
                return {
                  ...prev,
                  [warehouseModalArticle.id]: merged,
                };
              });
              try {
                const rawArts = localStorage.getItem(
                  "diting_synced_warehouse_articles_v1",
                );
                const list: Article[] = rawArts ? JSON.parse(rawArts) : [];
                const idx = list.findIndex(
                  (a) => a.id === warehouseModalArticle.id,
                );
                const enriched = { ...warehouseModalArticle, inDatabase: true };
                if (idx >= 0) list[idx] = enriched;
                else list.unshift(enriched);
                localStorage.setItem(
                  "diting_synced_warehouse_articles_v1",
                  JSON.stringify(list.slice(0, 200)),
                );
                window.dispatchEvent(new CustomEvent("diting-sync-warehouse"));
              } catch {
                // ignore
              }
            }
          }}
          showToast={showToast}
        />
      )}

      {/* Tag Management Modal */}
      {tagModalArticle && (
        <TagManagementModal
          article={tagModalArticle}
          initialTags={
            articleCustomTags[tagModalArticle.id] || tagModalArticle.tags || []
          }
          onClose={() => setTagModalArticle(null)}
          onSaveTags={(newTags) => {
            setArticleCustomTags((prev) => ({
              ...prev,
              [tagModalArticle.id]: newTags,
            }));
            setCustomCreatedTags((prev) =>
              Array.from(new Set([...prev, ...newTags])),
            );
          }}
          showToast={showToast}
        />
      )}

      {/* Instruction Delivery Modal */}
      {isInstructionModalOpen && instructionTargetArticle && (
        <div
          className="fixed inset-0 z-[220] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsInstructionModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-[#D5CBB9] w-full max-w-xl overflow-hidden text-gray-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#FAF8F5] px-6 py-4 border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#593E1A] font-bold text-base">
                <Send className="w-4 h-4 text-[#8C6B39]" />
                <span>下发处置指令</span>
              </div>
              <button
                onClick={() => setIsInstructionModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  指令标题
                </label>
                <input
                  type="text"
                  value={instructionTitle}
                  onChange={(e) => setInstructionTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded outline-none focus:border-[#8C6B39]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    处置要求
                  </label>
                  <select
                    value={instructionReq}
                    onChange={(e) => setInstructionReq(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded outline-none focus:border-[#8C6B39]"
                  >
                    <option value="限时回执">限时回执</option>
                    <option value="立即核查">立即核查</option>
                    <option value="网评引导">网评引导</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    反馈时限
                  </label>
                  <input
                    type="text"
                    value={instructionDeadline}
                    onChange={(e) => setInstructionDeadline(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded outline-none focus:border-[#8C6B39] font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  接收单位/人员
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={instructionReceiver}
                    onChange={(e) => setInstructionReceiver(e.target.value)}
                    placeholder="请输入或选择接收人员"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded outline-none focus:border-[#8C6B39] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowReceiverPickerModal(true)}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded text-xs font-medium cursor-pointer"
                  >
                    选择人员
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  指令详情与处置说明
                </label>
                <textarea
                  rows={4}
                  value={instructionDesc}
                  onChange={(e) => setInstructionDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded outline-none focus:border-[#8C6B39]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  督办备注
                </label>
                <input
                  type="text"
                  value={instructionRemark}
                  onChange={(e) => setInstructionRemark(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded outline-none focus:border-[#8C6B39]"
                />
              </div>
            </div>
            <div className="px-6 py-3.5 bg-gray-50 border-t border-[#E2DCCE] flex justify-end gap-2">
              <button
                onClick={() => setIsInstructionModalOpen(false)}
                className="px-4 py-1.5 border border-gray-300 bg-white text-gray-700 rounded text-xs hover:bg-gray-50 cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => {
                  setIsInstructionModalOpen(false);
                  showToast("处置指令已成功下发至目标单位！", "success");
                }}
                className="px-4 py-1.5 bg-[#8C6B39] hover:bg-[#72542B] text-white rounded text-xs font-medium cursor-pointer"
              >
                确认下发指令
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Propagation & Sentiment Analysis Modal */}
      {isPropagationModalOpen && propagationTargetArticle && (
        <div
          className="fixed inset-0 z-[220] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsPropagationModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-[#D5CBB9] w-full max-w-md overflow-hidden text-gray-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[#8C6B39]" />
                <span>传播与情绪深度分析</span>
              </h4>
              <button
                onClick={() => setIsPropagationModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              确认对「
              <span className="font-semibold text-gray-900">
                {propagationTargetArticle.title}
              </span>
              」发起跨平台首发溯源、传播路径与情绪演化分析？
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsPropagationModalOpen(false)}
                className="px-4 py-1.5 border border-gray-300 rounded text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => {
                  setIsPropagationModalOpen(false);
                  setIsAnalysisResultModalOpen(true);
                }}
                className="px-4 py-1.5 bg-[#8C6B39] hover:bg-[#72542B] text-white rounded text-xs font-medium cursor-pointer"
              >
                开始分析
              </button>
            </div>
          </div>
        </div>
      )}

      {isAnalysisResultModalOpen && (
        <AnalysisResultModal
          isOpen={isAnalysisResultModalOpen}
          inputLines={
            propagationTargetArticle ? [propagationTargetArticle.title] : []
          }
          onConfirm={() => setIsAnalysisResultModalOpen(false)}
          onClose={() => setIsAnalysisResultModalOpen(false)}
        />
      )}

      {showReceiverPickerModal && (
        <ReceiverPicker
          onClose={() => setShowReceiverPickerModal(false)}
          onConfirm={(name) => {
            setInstructionReceiver(name);
            setShowReceiverPickerModal(false);
          }}
        />
      )}

      <TopicAddArticleModal
        isOpen={isAddArticleModalOpen}
        onClose={() => setIsAddArticleModalOpen(false)}
        onConfirmAdd={(newArticle) => {
          setArticles((prev) => [newArticle, ...prev]);
          setCurrentPage(1);
          showToast("已成功添加 1 条舆情信息", "success");
        }}
      />

      <TopicImportExcelModal
        isOpen={isImportExcelModalOpen}
        onClose={() => setIsImportExcelModalOpen(false)}
        onStartBackgroundImport={(parseResult: ImportParseResponse) => {
          const topicName =
            (selectedTopic &&
              typeof selectedTopic.name === "string" &&
              selectedTopic.name.trim()) ||
            "当前话题";

          showToast(
            `已提交后台导入「${topicName}」（共 ${parseResult.totalRows} 条），完成后将通过右上角铃铛通知您`,
            "info",
          );

          window.setTimeout(() => {
            const currentArticles = articlesRef.current;
            const normStr = (v?: string) =>
              (v || "").trim().toLowerCase().replace(/\s+/g, " ");
            const normUrl = (v?: string) =>
              (v || "").trim().toLowerCase().replace(/\/+$/, "");

            const seenUrls = new Set<string>();
            const seenTitleSnippets = new Set<string>();
            const seenTitleTimePubs = new Set<string>();

            for (const existing of currentArticles) {
              const uKey = normUrl(existing.originalUrl || existing.url);
              const tKey = normStr(existing.title);
              const sKey = normStr(existing.snippet);
              const tsKey = normStr(existing.timestamp || existing.time);
              const pKey = normStr(existing.publisher);

              if (uKey) seenUrls.add(uKey);
              if (tKey && sKey) seenTitleSnippets.add(`${tKey}||${sKey}`);
              if (tKey && tsKey)
                seenTitleTimePubs.add(`${tKey}||${tsKey}||${pKey}`);
            }

            const uniqueArticles: Article[] = [];
            const failedRows: FailedImportRow[] = (
              parseResult.skippedDetails || []
            ).map((s) => ({
              rowNumber: s.rowNumber,
              reason: s.reason,
              rawRow: s.rawRow,
            }));

            parseResult.articles.forEach((item, idx) => {
              const rowMeta = parseResult.parsedRowMeta?.[idx];
              const uKey = normUrl(item.originalUrl || item.url);
              const tKey = normStr(item.title);
              const sKey = normStr(item.snippet);
              const tsKey = normStr(item.timestamp || item.time);
              const pKey = normStr(item.publisher);

              const isDuplicate =
                (Boolean(uKey) && seenUrls.has(uKey)) ||
                (Boolean(tKey && sKey) &&
                  seenTitleSnippets.has(`${tKey}||${sKey}`)) ||
                (Boolean(tKey && tsKey) &&
                  seenTitleTimePubs.has(`${tKey}||${tsKey}||${pKey}`));

              if (isDuplicate) {
                failedRows.push({
                  rowNumber: rowMeta?.rowNumber ?? idx + 2,
                  reason: "数据重复（与当前话题已有信息或同文件内前序记录重复）",
                  rawRow: rowMeta?.rawRow,
                });
                return;
              }

              if (uKey) seenUrls.add(uKey);
              if (tKey && sKey) seenTitleSnippets.add(`${tKey}||${sKey}`);
              if (tKey && tsKey)
                seenTitleTimePubs.add(`${tKey}||${tsKey}||${pKey}`);
              uniqueArticles.push(item);
            });

            failedRows.sort((a, b) => a.rowNumber - b.rowNumber);

            if (uniqueArticles.length > 0) {
              setArticles((prev) => [...uniqueArticles, ...prev]);
              setCurrentPage(1);
            }

            const successCount = uniqueArticles.length;
            const failedCount = failedRows.length;

            addNotification({
              title: `【数据导入完成】话题「${topicName}」原始 ${parseResult.totalRows} 条，成功 ${successCount} 条，失败 ${failedCount} 条`,
              scheme: `话题：${topicName}`,
              level:
                failedCount === 0
                  ? "导入成功"
                  : successCount > 0
                    ? "部分成功"
                    : "导入失败",
              targetView: "topics",
              importSummary: {
                topicName,
                filename: parseResult.filename,
                totalRows: parseResult.totalRows,
                successCount,
                failedCount,
                failedRows,
              },
            });

            showToast(
              `话题「${topicName}」导入完成（成功 ${successCount} 条，失败 ${failedCount} 条），请点击右上角铃铛查看`,
              successCount > 0 ? "success" : "info",
            );
          }, 750);
        }}
      />

      {/* Global Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[300] flex items-center gap-2.5 px-4 py-2.5 bg-gray-900/90 backdrop-blur-md text-white rounded-lg shadow-xl border border-gray-800 text-xs animate-in fade-in slide-in-from-bottom-3 duration-200 pointer-events-none">
          {toastType === "loading" ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
          ) : toastType === "error" ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : toastType === "info" ? (
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
