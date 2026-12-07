import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Smartphone,
  Maximize2,
  Monitor,
  ShieldCheck,
  Search,
  X,
  Plus,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Sparkles,
  UserCheck,
  BarChart3,
  Pencil,
  Copy,
  Check,
  Clock,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Play,
  Pause,
  Inbox,
  Send,
  Briefcase,
  Trash2,
  RotateCcw,
  Download,
  ArrowUpDown,
  Box,
  MessageCircle,
  Flame,
  MapPin,
  SlidersHorizontal,
  Eye,
  Camera,
  History,
} from "lucide-react";
import { Topic } from "../types";
import { initialTopics, initialArticles } from "../data";
import { loadSyncedTopics, saveSyncedTopics } from "../utils/systemSyncStore";

// ---------- Types & Local Storage for Sales Work Orders ----------

type WorkOrderStatus = "pending" | "processing" | "completed";

interface SalesWorkOrder {
  id: string;
  title: string;
  customerName: string;
  industry: string;
  description: string;
  startDate: string;
  endDate: string;
  urgency: "normal" | "urgent";
  status: WorkOrderStatus;
  expertName: string;
  createdAt: string;
  updatedAt: string;
  linkedTopicId?: string;
  timeline: { time: string; label: string; desc: string; done: boolean }[];
}

const WORK_ORDERS_KEY = "diting_wecom_sales_workorders_v1";
const TOPIC_META_KEY = "diting_wecom_topic_sales_meta_v1";

interface TopicSalesMeta {
  customerName?: string;
  keywords?: string;
  enhancedKeywords?: string[];
  excludeKeywords?: string[];
  excludePlatforms?: string[];
  alertEnabled?: boolean;
}

interface WeComCommentItem {
  id: string;
  author: string;
  platform: string;
  content: string;
  sentiment: "positive" | "neutral" | "negative";
  opinionMatched: boolean;
  opinionLabel?: string;
  time: string;
  likes: number;
}

const WECOM_INITIAL_COMMENTS: WeComCommentItem[] = [
  {
    id: "wc-1",
    author: "长安清风",
    platform: "新浪微博",
    content: "相关响应速度很快，公开说明把关键信息讲清楚了，希望能持续跟进落实。",
    sentiment: "positive",
    opinionMatched: true,
    opinionLabel: "肯定响应速度与透明通报",
    time: "2026-12-03 09:12",
    likes: 128,
  },
  {
    id: "wc-2",
    author: "城南旧事",
    platform: "抖音",
    content: "大家更关心后续整改方案什么时候落地，别只停留在表态层面。",
    sentiment: "neutral",
    opinionMatched: true,
    opinionLabel: "关注后续整改落地进度",
    time: "2026-12-03 08:45",
    likes: 86,
  },
  {
    id: "wc-3",
    author: "秦岭行者",
    platform: "今日头条",
    content: "之前类似问题就反映过好几次，日常巡查和监管机制还是存在漏洞。",
    sentiment: "negative",
    opinionMatched: true,
    opinionLabel: "质疑日常监管与长效机制",
    time: "2026-12-02 22:18",
    likes: 204,
  },
  {
    id: "wc-4",
    author: "曲江观察",
    platform: "小红书",
    content: "路过现场看过，目前秩序已经恢复正常，希望后续体验更好。",
    sentiment: "positive",
    opinionMatched: false,
    time: "2026-12-02 19:30",
    likes: 43,
  },
  {
    id: "wc-5",
    author: "西部热评",
    platform: "微信公众号",
    content: "信息发布及时有助于减少猜测，建议同步公布监督反馈渠道。",
    sentiment: "neutral",
    opinionMatched: true,
    opinionLabel: "建议公开监督反馈渠道",
    time: "2026-12-02 16:05",
    likes: 61,
  },
];

const WECOM_MEDIA_OPINION_SLOTS = [
  {
    slot: "12-03 00:00~12:00",
    items: [
      { title: "官方回应及时，公布阶段性核查进展", count: 42, pct: 34 },
      { title: "多家主流媒体跟进解读整改举措", count: 31, pct: 25 },
      { title: "聚焦长效治理与服务质量提升", count: 24, pct: 19 },
      { title: "呼吁加强信息公开与公众沟通", count: 16, pct: 13 },
      { title: "对比多地同类经验提出优化建议", count: 11, pct: 9 },
    ],
  },
  {
    slot: "12-02 12:00~24:00",
    items: [
      { title: "地方媒体实地探访还原事件经过", count: 38, pct: 36 },
      { title: "专家建议建立常态化监测排查机制", count: 29, pct: 27 },
      { title: "行业报道关注涉事主体合规运营", count: 21, pct: 20 },
      { title: "评论文章强调保障群众切身权益", count: 18, pct: 17 },
    ],
  },
];

const WECOM_NETIZEN_OPINION_SLOTS = [
  {
    slot: "12-03 00:00~12:00",
    items: [
      { title: "希望整改措施尽快落地见效", count: 186, pct: 26 },
      { title: "肯定有关部门快速响应与公开透明", count: 142, pct: 20 },
      { title: "质疑日常监管存在盲区与滞后", count: 118, pct: 17 },
      { title: "呼吁公布详细排查清单与责任人", count: 95, pct: 13 },
      { title: "建议畅通群众反馈与监督渠道", count: 78, pct: 11 },
      { title: "关注周边同类场所是否同步排查", count: 54, pct: 8 },
      { title: "期待后续复查结果再次公开通报", count: 36, pct: 5 },
    ],
  },
  {
    slot: "12-02 12:00~24:00",
    items: [
      { title: "要求涉事方正面回应核心关切", count: 164, pct: 31 },
      { title: "热议事件暴露的行业共性短板", count: 129, pct: 24 },
      { title: "支持媒体持续监督推动问题解决", count: 102, pct: 19 },
      { title: "分享个人相似经历引发共鸣讨论", count: 76, pct: 14 },
      { title: "提醒理性看待等待权威核查结论", count: 64, pct: 12 },
    ],
  },
];

const WECOM_HOT_LIST = [
  {
    id: "wh-1",
    platform: "微博热搜榜",
    title: "#重点民生保障专项整治落地进展#",
    onTime: "12-03 08:15",
    offTime: "--",
    duration: "在榜中",
    peakRank: "Top 12",
    peakHeat: "148w+",
    ipLocation: "陕西-西安市",
  },
  {
    id: "wh-2",
    platform: "抖音热点榜",
    title: "实地探访专项整改后的最新变化",
    onTime: "12-02 19:20",
    offTime: "12-03 02:10",
    duration: "6h50m",
    peakRank: "Top 18",
    peakHeat: "216w+",
    ipLocation: "陕西-西安市",
  },
  {
    id: "wh-3",
    platform: "今日头条热榜",
    title: "多部门联合发布专项排查与服务提升清单",
    onTime: "12-02 14:05",
    offTime: "12-02 20:40",
    duration: "6h35m",
    peakRank: "Top 9",
    peakHeat: "92w+",
    ipLocation: "陕西-咸阳市",
  },
];

const WECOM_KEY_MEDIA_LEVELS = [
  { label: "中央级媒体", count: 14, bg: "bg-[#FEE2E2]", text: "text-[#DC2626]" },
  { label: "部委级媒体", count: 8, bg: "bg-[#FFEDD5]", text: "text-[#EA580C]" },
  { label: "省级媒体", count: 36, bg: "bg-[#FEF3C7]", text: "text-[#D97706]" },
  { label: "地市级媒体", count: 52, bg: "bg-[#DBEAFE]", text: "text-[#2563EB]" },
  { label: "区县级媒体", count: 27, bg: "bg-[#E0E7FF]", text: "text-[#4F46E5]" },
  { label: "乡镇级媒体", count: 11, bg: "bg-[#DCFCE7]", text: "text-[#16A34A]" },
];

const WECOM_HOT_WORDS = [
  "专项排查",
  "公开回应",
  "整改清单",
  "服务提升",
  "长效机制",
  "群众反馈",
  "权威通报",
  "现场核查",
  "监督渠道",
  "舆情引导",
];

const WECOM_FIRST_RELEASES = [
  { channel: "短视频", source: "抖音 · 陕视新闻", time: "12-02 09:14", title: "一线直击专项排查现场，多方联合回应关切" },
  { channel: "APP", source: "今日头条 · 西部观察", time: "12-02 09:32", title: "多部门迅速介入核查，公布阶段性整改清单" },
  { channel: "社交媒体", source: "微博 · 陕西热点速递", time: "12-02 10:05", title: "#专项整治进展# 权威通报出炉引发网友热议" },
  { channel: "网站", source: "西部网 · 民生频道", time: "12-02 10:48", title: "聚焦长效治理：相关单位建立常态化巡查机制" },
];

const WECOM_REPOST_RANK = [
  { source: "陕西发布", title: "关于专项核查与整改落实情况的权威通报", reposts: 3420 },
  { source: "西部观察", title: "实地回访：重点整改清单逐项落地见效", reposts: 2180 },
  { source: "秦风微评", title: "从快速响应到长效治理的启示与思考", reposts: 1640 },
  { source: "三秦都市报", title: "多部门联动提升民生服务保障水平", reposts: 1215 },
];

const DEFAULT_WORK_ORDERS: SalesWorkOrder[] = [
  {
    id: "WO-20261202-01",
    title: "西安碑林区垃圾分类与环保低碳生活宣传",
    customerName: "西安市碑林区城管局",
    industry: "政务/国企",
    description:
      "重点监测碑林区垃圾分类示范社区宣传报道、居民反馈及短视频平台正面传播效果，用于客户月度复盘汇报。",
    startDate: "2026-06-11",
    endDate: "2026-06-21",
    urgency: "normal",
    status: "completed",
    expertName: "李明（资深舆情分析师）",
    createdAt: "2026-12-01 10:15",
    updatedAt: "2026-12-02 14:30",
    linkedTopicId: "topic-5",
    timeline: [
      { time: "12-01 10:15", label: "销售提交工单", desc: "已提交客户监测诉求与周期", done: true },
      { time: "12-01 10:42", label: "话题专家已受理", desc: "由李明接单并评估词包维度", done: true },
      { time: "12-01 15:20", label: "词包配置与降噪校验", desc: "完成 3 组核心词与排除词校验", done: true },
      { time: "12-02 14:30", label: "话题汇总已上线", desc: "数据已同步至「我的话题」，可查看汇总数据", done: true },
    ],
  },
  {
    id: "WO-20261203-02",
    title: "陕建集团冬季重点工程安全与品牌声誉专项",
    customerName: "陕西建工控股集团",
    industry: "能源/制造",
    description:
      "覆盖省内重点在建项目安全生产舆情、农民工工资保障动态及央省媒正面报道，要求过滤无关招投标公告。",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    urgency: "urgent",
    status: "processing",
    expertName: "王静（高级数据配置师）",
    createdAt: "2026-12-03 08:40",
    updatedAt: "2026-12-03 09:10",
    timeline: [
      { time: "12-03 08:40", label: "销售提交加急工单", desc: "客户下午需查看阶段性舆情摸底", done: true },
      { time: "12-03 08:55", label: "话题专家已受理", desc: "由王静加急接入处理", done: true },
      { time: "12-03 09:10", label: "词包配置与降噪校验", desc: "正在配置招投标噪点过滤规则，预计 10:30 完成", done: true },
      { time: "预计 10:30", label: "话题汇总上线", desc: "上线后将自动推送企微通知", done: false },
    ],
  },
  {
    id: "WO-20261203-03",
    title: "曲江新区元旦文旅消费季全网传播监测",
    customerName: "西安曲江文旅集团",
    industry: "文旅/消费",
    description:
      "聚焦大唐不夜城、大唐芙蓉园元旦灯会预热宣传、票务预约反馈及抖音/小红书打卡种草声量统计。",
    startDate: "2026-12-15",
    endDate: "2027-01-05",
    urgency: "normal",
    status: "pending",
    expertName: "待分配专家",
    createdAt: "2026-12-03 09:20",
    updatedAt: "2026-12-03 09:20",
    timeline: [
      { time: "12-03 09:20", label: "销售提交工单", desc: "已进入专家排期队列，预计 2 小时内受理", done: true },
      { time: "待处理", label: "话题专家受理", desc: "等待值班专家接单", done: false },
      { time: "待处理", label: "词包配置与校验", desc: "待确认核心词与排除词", done: false },
      { time: "待处理", label: "话题汇总上线", desc: "待生成汇总数据", done: false },
    ],
  },
];

function loadWorkOrders(): SalesWorkOrder[] {
  try {
    const raw = localStorage.getItem(WORK_ORDERS_KEY);
    if (!raw) return DEFAULT_WORK_ORDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_WORK_ORDERS;
  } catch {
    return DEFAULT_WORK_ORDERS;
  }
}

function saveWorkOrders(list: SalesWorkOrder[]) {
  try {
    localStorage.setItem(WORK_ORDERS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function loadTopicSalesMeta(): Record<string, TopicSalesMeta> {
  try {
    const raw = localStorage.getItem(TOPIC_META_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveTopicSalesMeta(map: Record<string, TopicSalesMeta>) {
  try {
    localStorage.setItem(TOPIC_META_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

type WeComSubPage =
  | { type: "list" }
  | { type: "create-choice" }
  | { type: "create-ai" }
  | { type: "create-expert" }
  | { type: "edit-topic"; topicId: string }
  | { type: "topic-detail"; topicId: string }
  | { type: "order-detail"; orderId: string };

const getTopicTypeLabel = (topic: Topic) => {
  if (topic.isExpert) return { label: "专家服务", cls: "text-[#2F7DCD] bg-[#EBF4FF] border-[#C8E1FF]" };
  return { label: "自建汇总", cls: "text-[#576B95] bg-[#F2F4F8] border-[#DFE4EE]" };
};

const getWorkOrderStatusMeta = (status: WorkOrderStatus) => {
  if (status === "completed") {
    return { label: "已完成", cls: "text-[#07C160] bg-[#E8F8EF] border-[#BBEBD0]" };
  }
  if (status === "processing") {
    return { label: "配置中", cls: "text-[#2F7DCD] bg-[#EBF4FF] border-[#C8E1FF]" };
  }
  return { label: "待受理", cls: "text-[#D97706] bg-[#FEF3C7] border-[#FDE68A]" };
};

export const WeComH5View: React.FC = () => {
  const navigate = useNavigate();
  const [frameMode, setFrameMode] = useState<"phone" | "centered">("phone");

  // Core data synced with V8 PC
  const [topics, setTopics] = useState<Topic[]>(() => loadSyncedTopics() || initialTopics);
  const [topicMetaMap, setTopicMetaMap] = useState<Record<string, TopicSalesMeta>>(() =>
    loadTopicSalesMeta()
  );
  const [workOrders, setWorkOrders] = useState<SalesWorkOrder[]>(() => loadWorkOrders());

  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<"topics" | "orders">("topics");
  const [subPage, setSubPage] = useState<WeComSubPage>({ type: "list" });

  // Filters
  const [topicStatusFilter, setTopicStatusFilter] = useState<"all" | "updating" | "stopped">("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all" | WorkOrderStatus>("all");
  const [searchText, setSearchText] = useState("");
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Detail tabs & sub-view states (aligned with V8 PC: 传播分析 / 全部信息 / 评论信息)
  const [detailSubTab, setDetailSubTab] = useState<"propagation" | "all-info" | "comments">("propagation");
  const [detailSentiment, setDetailSentiment] = useState<"all" | "negative" | "neutral" | "positive">("all");
  const [expandedArticleId, setExpandedArticleId] = useState<string | null>(null);
  const [trendMode, setTrendMode] = useState<"total" | "inc" | "platformType">("total");
  const [trendGranularity, setTrendGranularity] = useState<"month" | "day" | "hour">("day");
  const [mediaOpinionIdx, setMediaOpinionIdx] = useState(0);
  const [netizenOpinionIdx, setNetizenOpinionIdx] = useState(0);

  // All-info local list & mobile batch management (修改调性 / 批量删除 仅选中数据可操作)
  const [wecomArticles, setWecomArticles] = useState(() =>
    initialArticles.slice(0, 12).map((a) => ({ ...a }))
  );
  const [selectedArticleIds, setSelectedArticleIds] = useState<string[]>([]);
  const [isAllInfoBatchMode, setIsAllInfoBatchMode] = useState(false);
  const [isAllInfoFilterSheetOpen, setIsAllInfoFilterSheetOpen] = useState(false);
  const [allInfoSearchDraft, setAllInfoSearchDraft] = useState("");
  const [allInfoSort, setAllInfoSort] = useState<"latest" | "earliest" | "reposts" | "likes" | "comments">("latest");
  const [isTonalMenuOpen, setIsTonalMenuOpen] = useState(false);

  // Comments mobile filter states (情感属性 / 观点匹配 / 评论内容 / 来源 / 时间)
  const [isCmtFilterSheetOpen, setIsCmtFilterSheetOpen] = useState(false);
  const [cmtSentiment, setCmtSentiment] = useState<"all" | "positive" | "neutral" | "negative">("all");
  const [cmtOpinionMatch, setCmtOpinionMatch] = useState<"all" | "matched" | "unmatched">("all");
  const [cmtContentDraft, setCmtContentDraft] = useState("");
  const [cmtSourceDraft, setCmtSourceDraft] = useState("");
  const [cmtStartDateDraft, setCmtStartDateDraft] = useState("");
  const [cmtEndDateDraft, setCmtEndDateDraft] = useState("");

  const activeAllInfoFilterCount =
    (detailSentiment !== "all" ? 1 : 0) + (allInfoSort !== "latest" ? 1 : 0);

  const activeCmtFilterCount =
    (cmtSentiment !== "all" ? 1 : 0) +
    (cmtOpinionMatch !== "all" ? 1 : 0) +
    (cmtSourceDraft.trim() ? 1 : 0) +
    (cmtStartDateDraft || cmtEndDateDraft ? 1 : 0);

  const filteredWecomArticles = useMemo(() => {
    const q = allInfoSearchDraft.trim().toLowerCase();
    const list = wecomArticles.filter((a) => {
      if (detailSentiment !== "all" && a.tonal !== detailSentiment) return false;
      if (q && !`${a.title} ${a.snippet} ${a.publisher || ""} ${a.sourceTag || ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (allInfoSort === "earliest") return (a.timestamp || "").localeCompare(b.timestamp || "");
      if (allInfoSort === "reposts") return (b.reposts || 0) - (a.reposts || 0);
      if (allInfoSort === "likes") return (b.likes || 0) - (a.likes || 0);
      if (allInfoSort === "comments") return (b.comments || 0) - (a.comments || 0);
      return (b.timestamp || "").localeCompare(a.timestamp || "");
    });
  }, [wecomArticles, detailSentiment, allInfoSearchDraft, allInfoSort]);

  const filteredWecomComments = useMemo(() => {
    const q = cmtContentDraft.trim().toLowerCase();
    const src = cmtSourceDraft.trim().toLowerCase();
    return WECOM_INITIAL_COMMENTS.filter((c) => {
      if (cmtSentiment !== "all" && c.sentiment !== cmtSentiment) return false;
      if (cmtOpinionMatch === "matched" && !c.opinionMatched) return false;
      if (cmtOpinionMatch === "unmatched" && c.opinionMatched) return false;
      if (q && !`${c.content} ${c.author} ${c.platform}`.toLowerCase().includes(q)) return false;
      if (src && !c.platform.toLowerCase().includes(src)) return false;
      if (cmtStartDateDraft && c.time.slice(0, 10) < cmtStartDateDraft) return false;
      if (cmtEndDateDraft && c.time.slice(0, 10) > cmtEndDateDraft) return false;
      return true;
    });
  }, [cmtSentiment, cmtOpinionMatch, cmtContentDraft, cmtSourceDraft, cmtStartDateDraft, cmtEndDateDraft]);

  const handleWecomBatchTonal = (tonal: "positive" | "neutral" | "negative") => {
    if (selectedArticleIds.length === 0) return;
    setWecomArticles((prev) =>
      prev.map((a) => (selectedArticleIds.includes(a.id) ? { ...a, tonal } : a))
    );
    setIsTonalMenuOpen(false);
    const label = tonal === "positive" ? "正面" : tonal === "neutral" ? "中性" : "负面";
    triggerWeuiToast(`已将 ${selectedArticleIds.length} 条数据调性修改为${label}`);
  };

  const handleWecomBatchDelete = () => {
    if (selectedArticleIds.length === 0) return;
    setWecomArticles((prev) => prev.filter((a) => !selectedArticleIds.includes(a.id)));
    triggerWeuiToast(`已删除 ${selectedArticleIds.length} 条信息`);
    setSelectedArticleIds([]);
  };

  // WeUI Toast message
  const [weuiToast, setWeuiToast] = useState<string | null>(null);
  const [showConvertConfirm, setShowConvertConfirm] = useState(false);

  // 我的话题搜索历史（保留最近 5 条）
  const [topicSearchHistory, setTopicSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("diting_wecom_topic_search_history_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 5);
      }
    } catch {}
    return ["四川消防", "高陵打人", "大唐不夜城", "电动车安全", "新能源"];
  });
  const [showSearchHistory, setShowSearchHistory] = useState(false);
  const recordTopicSearch = (raw: string) => {
    const term = raw.trim();
    if (!term) return;
    setTopicSearchHistory((prev) => {
      const next = [term, ...prev.filter((item) => item !== term)].slice(0, 5);
      try {
        localStorage.setItem("diting_wecom_topic_search_history_v1", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // 创建页单组关键词数据预览弹窗
  const [previewingKeywordGroup, setPreviewingKeywordGroup] = useState<string | null>(null);

  // 话题汇总：事件概述快照 & 媒体首发修改
  const [overviewSnapshots, setOverviewSnapshots] = useState<
    Array<{ id: string; savedAt: string; excerpt: string; fullContent: string }>
  >([]);
  const [viewingOverviewSnapshot, setViewingOverviewSnapshot] = useState<{
    id: string;
    savedAt: string;
    excerpt: string;
    fullContent: string;
  } | null>(null);
  const [overviewCopied, setOverviewCopied] = useState(false);
  const [firstReleases, setFirstReleases] = useState(() => WECOM_FIRST_RELEASES.map((x) => ({ ...x })));
  const [editingFirstReleaseIdx, setEditingFirstReleaseIdx] = useState<number | null>(null);
  const [firstReleaseDraft, setFirstReleaseDraft] = useState({
    channel: "",
    source: "",
    title: "",
    time: "",
  });
  const triggerWeuiToast = (msg: string) => {
    setWeuiToast(msg);
    setTimeout(() => {
      setWeuiToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  // Listen for external sync updates from V8 PC
  useEffect(() => {
    const handler = () => {
      const synced = loadSyncedTopics();
      if (synced) setTopics(synced);
    };
    window.addEventListener("diting-sync-topics", handler);
    return () => window.removeEventListener("diting-sync-topics", handler);
  }, []);

  const persistTopics = (next: Topic[]) => {
    setTopics(next);
    saveSyncedTopics(next);
  };

  const persistMeta = (next: Record<string, TopicSalesMeta>) => {
    setTopicMetaMap(next);
    saveTopicSalesMeta(next);
  };

  const persistOrders = (next: SalesWorkOrder[]) => {
    setWorkOrders(next);
    saveWorkOrders(next);
  };

  // ---------- Form states ----------
  const todayStr = "2026-12-03";
  const nextMonthStr = "2026-12-31";

  // 自建汇总表单（对齐 V8 PC 端结构，同时保留企微端「客户名称」输入）
  const [aiForm, setAiForm] = useState({
    name: "",
    customerName: "",
    prompt: "",
    keywords: "",
    startDate: todayStr,
    endDate: nextMonthStr,
    alertEnabled: true,
  });
  const [kwInputMode, setKwInputMode] = useState<"multiline" | "combo">("multiline");
  const [baseKeywords, setBaseKeywords] = useState<string[]>([]);
  const [enhancedKeywords, setEnhancedKeywords] = useState<string[]>([]);
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>([]);
  const [excludePlatforms, setExcludePlatforms] = useState<string[]>([]);
  const [kwDraft, setKwDraft] = useState("");
  const [mainWordsDraft, setMainWordsDraft] = useState("");
  const [subWordsDraft, setSubWordsDraft] = useState("");
  const [excludeDraft, setExcludeDraft] = useState("");
  const [excludePlatformDraft, setExcludePlatformDraft] = useState("");

  // Expert Work Order Form
  const [expertForm, setExpertForm] = useState({
    title: "",
    customerName: "",
    industry: "政务/国企",
    description: "",
    startDate: todayStr,
    endDate: nextMonthStr,
    urgency: "normal" as "normal" | "urgent",
  });

  // Edit Topic Form
  const [editForm, setEditForm] = useState({
    name: "",
    customerName: "",
    status: "updating" as "updating" | "closed",
    startDate: todayStr,
    endDate: nextMonthStr,
    keywords: "",
    alertEnabled: true,
  });

  const openEditTopic = (topic: Topic) => {
    const meta = topicMetaMap[topic.id] || {};
    const parsedKws = (meta.keywords || `${topic.name.slice(0, 6)} 舆情 回应\n${topic.name.slice(0, 6)} 进展 通报`)
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    setEditForm({
      name: topic.name,
      customerName: meta.customerName || "",
      status: topic.status === "updating" ? "updating" : "closed",
      startDate: topic.startDate,
      endDate: topic.endDate,
      keywords: parsedKws.join("\n"),
      alertEnabled: meta.alertEnabled ?? true,
    });
    setBaseKeywords(parsedKws);
    setExcludeKeywords(meta.excludeKeywords || []);
    setExcludePlatforms(meta.excludePlatforms || []);
    setKwDraft("");
    setMainWordsDraft("");
    setSubWordsDraft("");
    setExcludeDraft("");
    setExcludePlatformDraft("");
    setSubPage({ type: "edit-topic", topicId: topic.id });
  };

  const handleAddDraftKeywords = () => {
    if (kwInputMode === "multiline") {
      const lines = kwDraft
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (lines.length === 0) return;
      setBaseKeywords((prev) => Array.from(new Set([...prev, ...lines])));
      setKwDraft("");
    } else {
      const mains = mainWordsDraft.split(/[\s,，、\n]+/).map((s) => s.trim()).filter(Boolean);
      const subs = subWordsDraft.split(/[\s,，、\n]+/).map((s) => s.trim()).filter(Boolean);
      if (mains.length === 0 || subs.length === 0) {
        triggerWeuiToast("请输入主词与副词");
        return;
      }
      const combos: string[] = [];
      mains.forEach((m) => subs.forEach((s) => combos.push(`${m} ${s}`)));
      setBaseKeywords((prev) => Array.from(new Set([...prev, ...combos])));
      setMainWordsDraft("");
      setSubWordsDraft("");
    }
  };

  const handleAiGenerateKeywords = () => {
    const base = (aiForm.prompt || aiForm.name || aiForm.customerName).trim();
    if (!base) {
      triggerWeuiToast("请先输入原文链接或事件内容描述");
      return;
    }
    const core = base.replace(/[，。！？\s]+/g, " ").split(" ").filter(Boolean).slice(0, 3);
    const mainWord = core[0] || "专项事件";
    const generatedBase = [
      `${mainWord} 舆情 回应`,
      `${mainWord} 整改 进展`,
      `${mainWord} 通报 关注`,
    ];
    const generatedEnhanced = [`${mainWord}专项治理`, `${mainWord}公开通报`];
    setBaseKeywords((prev) => Array.from(new Set([...prev, ...generatedBase])));
    setEnhancedKeywords((prev) => Array.from(new Set([...prev, ...generatedEnhanced])));
    setExcludeKeywords((prev) => Array.from(new Set([...prev, "广告推广", "招聘信息"])));
    setAiForm((prev) => ({
      ...prev,
      name: prev.name || `${mainWord}全网监测汇总`,
      keywords: generatedBase.join("\n"),
    }));
    triggerWeuiToast("已提取事件关键词组");
  };

  const handleSubmitAiTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiForm.name.trim()) {
      triggerWeuiToast("请填写话题名称");
      return;
    }
    const extraDraft = kwDraft
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedKeywords = Array.from(new Set([...baseKeywords, ...extraDraft]));
    const nowTime = "2026-12-03 09:40:00";
    const newId = `topic-wecom-${Date.now()}`;
    const newTopic: Topic = {
      id: newId,
      name: aiForm.name.trim(),
      status: "updating",
      totalCount: Math.floor(Math.random() * 180) + 42,
      isPropagation: false,
      startDate: aiForm.startDate || todayStr,
      endDate: aiForm.endDate || nextMonthStr,
      updateTime: nowTime,
      createdAt: nowTime,
      sourceBreakdown: {
        app: 28,
        social: 35,
        web: 16,
        video: 24,
        longVideo: 9,
        interaction: 11,
      },
    };
    persistTopics([newTopic, ...topics]);
    persistMeta({
      ...topicMetaMap,
      [newId]: {
        customerName: aiForm.customerName.trim() || "企微销售自建客户",
        keywords: mergedKeywords.join("\n") || aiForm.keywords.trim(),
        enhancedKeywords,
        excludeKeywords,
        excludePlatforms,
        alertEnabled: aiForm.alertEnabled,
      },
    });
    setAiForm({
      name: "",
      customerName: "",
      prompt: "",
      keywords: "",
      startDate: todayStr,
      endDate: nextMonthStr,
      alertEnabled: true,
    });
    setBaseKeywords([]);
    setEnhancedKeywords([]);
    setExcludeKeywords([]);
    setExcludePlatforms([]);
    setKwDraft("");
    setActiveTab("topics");
    setSubPage({ type: "list" });
    triggerWeuiToast("话题汇总创建成功");
  };

  const handleSubmitExpertOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expertForm.title.trim() || !expertForm.customerName.trim()) {
      triggerWeuiToast("请填写工单名称与关联客户");
      return;
    }
    const seq = String(workOrders.length + 1).padStart(2, "0");
    const newOrder: SalesWorkOrder = {
      id: `WO-20261203-${seq}`,
      title: expertForm.title.trim(),
      customerName: expertForm.customerName.trim(),
      industry: expertForm.industry,
      description: expertForm.description.trim() || "请专家协助完成核心词与排除词精准配置。",
      startDate: expertForm.startDate || todayStr,
      endDate: expertForm.endDate || nextMonthStr,
      urgency: expertForm.urgency,
      status: "pending",
      expertName: "待分配专家",
      createdAt: "2026-12-03 09:42",
      updatedAt: "2026-12-03 09:42",
      timeline: [
        {
          time: "12-03 09:42",
          label: expertForm.urgency === "urgent" ? "销售提交加急工单" : "销售提交工单",
          desc: `关联客户：${expertForm.customerName.trim()}（${expertForm.industry}）`,
          done: true,
        },
        { time: "待处理", label: "话题专家受理", desc: "等待值班专家接单", done: false },
        { time: "待处理", label: "词包配置与校验", desc: "待确认核心词与噪点过滤", done: false },
        { time: "待处理", label: "话题汇总上线", desc: "上线后同步至「我的话题」", done: false },
      ],
    };
    persistOrders([newOrder, ...workOrders]);
    setExpertForm({
      title: "",
      customerName: "",
      industry: "政务/国企",
      description: "",
      startDate: todayStr,
      endDate: nextMonthStr,
      urgency: "normal",
    });
    setActiveTab("orders");
    setSubPage({ type: "list" });
    triggerWeuiToast("专家创建工单已提交");
  };

  const handleSaveEditTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (subPage.type !== "edit-topic") return;
    if (!editForm.name.trim()) {
      triggerWeuiToast("话题名称不能为空");
      return;
    }
    const nextTopics = topics.map((t) =>
      t.id === subPage.topicId
        ? {
            ...t,
            name: editForm.name.trim(),
            status: editForm.status,
            startDate: editForm.startDate,
            endDate: editForm.endDate,
            updateTime: "2026-12-03 09:45:00",
          }
        : t
    );
    const extraDraft = kwDraft
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedKeywords = Array.from(new Set([...baseKeywords, ...extraDraft]));
    persistTopics(nextTopics);
    persistMeta({
      ...topicMetaMap,
      [subPage.topicId]: {
        customerName: editForm.customerName.trim(),
        keywords: mergedKeywords.join("\n"),
        excludeKeywords,
        excludePlatforms,
        alertEnabled: editForm.alertEnabled,
      },
    });
    setSubPage({ type: "list" });
    triggerWeuiToast("话题修改已保存");
  };

  const handleToggleTopicStatus = (topic: Topic) => {
    const nextStatus = topic.status === "updating" ? "closed" : "updating";
    persistTopics(
      topics.map((t) => (t.id === topic.id ? { ...t, status: nextStatus } : t))
    );
    triggerWeuiToast(nextStatus === "updating" ? "已重新开启汇总" : "已停止该话题汇总");
  };

  // ---------- Filtered lists ----------
  const filteredTopics = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return topics.filter((t) => {
      if (topicStatusFilter === "updating" && t.status !== "updating") return false;
      if (topicStatusFilter === "stopped" && t.status === "updating") return false;
      if (q) {
        const customer = (topicMetaMap[t.id]?.customerName || "").toLowerCase();
        if (!t.name.toLowerCase().includes(q) && !customer.includes(q) && !t.id.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [topics, topicStatusFilter, searchText, topicMetaMap]);

  const filteredOrders = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return workOrders.filter((o) => {
      if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;
      if (q) {
        if (
          !o.title.toLowerCase().includes(q) &&
          !o.id.toLowerCase().includes(q) &&
          !o.customerName.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [workOrders, orderStatusFilter, searchText]);

  const activeTopicDetail = useMemo(() => {
    if (subPage.type !== "topic-detail") return null;
    return topics.find((t) => t.id === subPage.topicId) || null;
  }, [subPage, topics]);

  const activeOrderDetail = useMemo(() => {
    if (subPage.type !== "order-detail") return null;
    return workOrders.find((o) => o.id === subPage.orderId) || null;
  }, [subPage, workOrders]);

  // Helper: build sales summary data for a topic
  const detailMetrics = useMemo(() => {
    if (!activeTopicDetail) return null;
    const total = Math.max(activeTopicDetail.totalCount, 12);
    const negative = Math.max(2, Math.round(total * 0.14));
    const neutral = Math.max(4, Math.round(total * 0.34));
    const positive = Math.max(1, total - negative - neutral);
    const todayNew = Math.max(3, Math.round(total * 0.08));

    const sb = activeTopicDetail.sourceBreakdown || { app: 10, social: 12, web: 8 };
    const channels = [
      { name: "社交媒体", count: sb.social || 0 },
      { name: "APP 客户端", count: sb.app || 0 },
      { name: "短视频", count: sb.video || 0 },
      { name: "长视频", count: sb.longVideo || 0 },
      { name: "问政/互动", count: (sb.interaction || 0) + (sb.interactive || 0) },
      { name: "新闻网站", count: sb.web || 0 },
      { name: "纸媒/广电", count: (sb.print || 0) + (sb.tvLive || 0) + (sb.radioLive || 0) },
    ]
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count);

    const maxChannel = Math.max(...channels.map((c) => c.count), 1);

    const trend = [
      { day: "11-27", val: Math.round(total * 0.09) },
      { day: "11-28", val: Math.round(total * 0.12) },
      { day: "11-29", val: Math.round(total * 0.18) },
      { day: "11-30", val: Math.round(total * 0.22) },
      { day: "12-01", val: Math.round(total * 0.15) },
      { day: "12-02", val: Math.round(total * 0.14) },
      { day: "今日", val: todayNew },
    ];
    const maxTrend = Math.max(...trend.map((d) => d.val), 1);

    const sampleArticles = initialArticles.slice(0, 10).filter((a) => {
      if (detailSentiment === "all") return true;
      return a.tonal === detailSentiment;
    });

    return {
      total,
      todayNew,
      negative,
      neutral,
      positive,
      posPct: Math.round((positive / total) * 100),
      neuPct: Math.round((neutral / total) * 100),
      negPct: Math.round((negative / total) * 100),
      channels,
      maxChannel,
      trend,
      maxTrend,
      sampleArticles,
    };
  }, [activeTopicDetail, detailSentiment]);

  const handleCopyBriefing = () => {
    if (!activeTopicDetail || !detailMetrics) return;
    const customer = topicMetaMap[activeTopicDetail.id]?.customerName;
    const text = [
      `【谛听预警 · 话题汇总简报】`,
      `话题名称：${activeTopicDetail.name}`,
      customer ? `关联客户：${customer}` : null,
      `监测周期：${activeTopicDetail.startDate} ~ ${activeTopicDetail.endDate}`,
      `信息总量：${detailMetrics.total.toLocaleString()} 条（今日新增 ${detailMetrics.todayNew} 条）`,
      `情感占比：正面 ${detailMetrics.posPct}% | 中性 ${detailMetrics.neuPct}% | 负面 ${detailMetrics.negPct}%（${detailMetrics.negative} 条）`,
      `主要渠道：${detailMetrics.channels
        .slice(0, 3)
        .map((c) => `${c.name}(${c.count})`)
        .join("、")}`,
      `最近更新：${activeTopicDetail.updateTime}`,
    ]
      .filter(Boolean)
      .join("\n");

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    triggerWeuiToast("已复制企微汇报简报，可直接粘贴转发");
  };

  // Current filter label for dropdown
  const currentFilterLabel = useMemo(() => {
    if (activeTab === "topics") {
      if (topicStatusFilter === "updating") return "汇总中";
      if (topicStatusFilter === "stopped") return "已停止";
      return "全部";
    }
    if (orderStatusFilter === "pending") return "待受理";
    if (orderStatusFilter === "processing") return "配置中";
    if (orderStatusFilter === "completed") return "已完成";
    return "全部";
  }, [activeTab, topicStatusFilter, orderStatusFilter]);

  // ---------- Render Mobile Screen Content (WeUI Work Style) ----------
  const renderMobileApp = () => {
    const getHeaderTitle = () => {
      if (subPage.type === "create-choice") return "新建话题汇总";
      if (subPage.type === "create-ai") return "自建汇总";
      if (subPage.type === "create-expert") return "双智慧专家服务";
      if (subPage.type === "edit-topic") return "编辑话题汇总";
      if (subPage.type === "topic-detail") return "话题汇总";
      if (subPage.type === "order-detail") return "工单详情";
      return "话题助手 · 企微销售端";
    };

    return (
      <div className="w-full h-full bg-[#F5F5F7] text-[#191919] flex flex-col relative select-none overflow-hidden font-sans">
        {/* Simulated WeCom Status + Navigation Header */}
        <div className="bg-white border-b border-[#E5E5E5] shrink-0 z-20">
          {/* Status bar (subtle mobile chrome) */}
          <div className="h-6 px-4 flex items-center justify-between text-[11px] font-medium text-[#191919]/80">
            <span>09:41</span>
            <div className="flex items-center gap-1.5 text-[10px] text-[#2F7DCD] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#07C160]" />
              <span>企业微信</span>
            </div>
          </div>
          {/* WeUI Nav Title Bar */}
          <div className="h-11 px-3 flex items-center justify-between relative">
            <div className="w-20 flex items-center">
              {subPage.type !== "list" ? (
                <button
                  type="button"
                  onClick={() => {
                    if (subPage.type === "create-ai" || subPage.type === "create-expert") {
                      setSubPage({ type: "create-choice" });
                    } else {
                      setSubPage({ type: "list" });
                    }
                  }}
                  className="inline-flex items-center gap-0.5 text-[14px] text-[#2F7DCD] active:opacity-60 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 -ml-1" />
                  <span>返回</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#2F7DCD] bg-[#EBF4FF] px-2 py-0.5 rounded font-medium">
                  <Briefcase className="w-3 h-3" />
                  销售端
                </span>
              )}
            </div>
            <h1 className="text-[15.5px] font-semibold text-[#191919] truncate max-w-[190px] text-center">
              {getHeaderTitle()}
            </h1>
            <div className="w-20 flex justify-end">
              {subPage.type === "list" && (
                <button
                  type="button"
                  onClick={() => setSubPage({ type: "create-choice" })}
                  className="text-[13px] font-medium text-[#2F7DCD] active:opacity-60 cursor-pointer"
                >
                  + 建题
                </button>
              )}
            </div>
          </div>

          {/* WeUI Work Navbar (Tabs) — visible on main list */}
          {subPage.type === "list" && (
            <>
              <div className="grid grid-cols-2 bg-white border-t border-[#F0F0F0]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("topics");
                    setShowFilterMenu(false);
                    setSearchText("");
                  }}
                  className={`relative py-2.5 text-[14px] transition-colors cursor-pointer ${
                    activeTab === "topics"
                      ? "text-[#2F7DCD] font-semibold"
                      : "text-[#666666] font-normal"
                  }`}
                >
                  <span>我的话题</span>
                  <span className="ml-1 text-[11px] opacity-75">({topics.length})</span>
                  {activeTab === "topics" && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#2F7DCD]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("orders");
                    setShowFilterMenu(false);
                    setSearchText("");
                  }}
                  className={`relative py-2.5 text-[14px] transition-colors cursor-pointer ${
                    activeTab === "orders"
                      ? "text-[#2F7DCD] font-semibold"
                      : "text-[#666666] font-normal"
                  }`}
                >
                  <span>工单列表</span>
                  <span className="ml-1 text-[11px] opacity-75">({workOrders.length})</span>
                  {activeTab === "orders" && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#2F7DCD]" />
                  )}
                </button>
              </div>

              {/* Filter + Search Bar (matching Image 2 layout in clean mobile proportions) */}
              <div className="px-3 py-2 bg-[#FAFAFB] border-t border-[#ECEEF2] flex items-center gap-2 relative">
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowFilterMenu((v) => !v)}
                    className="h-8 px-2.5 bg-white border border-[#E2E6EC] rounded-md text-[12.5px] text-[#333333] flex items-center gap-1 cursor-pointer active:bg-[#F2F4F7]"
                  >
                    <span>{currentFilterLabel}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#888888]" />
                  </button>

                  {showFilterMenu && (
                    <div className="absolute left-0 top-9 w-28 bg-white border border-[#E2E6EC] rounded-lg shadow-lg py-1 z-30 text-[13px]">
                      {activeTab === "topics"
                        ? (
                            [
                              { key: "all", label: "全部" },
                              { key: "updating", label: "汇总中" },
                              { key: "stopped", label: "已停止" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                setTopicStatusFilter(opt.key);
                                setShowFilterMenu(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 flex items-center justify-between cursor-pointer ${
                                topicStatusFilter === opt.key
                                  ? "text-[#2F7DCD] bg-[#EBF4FF]/60 font-medium"
                                  : "text-[#333333] hover:bg-[#F5F7FA]"
                              }`}
                            >
                              <span>{opt.label}</span>
                              {topicStatusFilter === opt.key && <Check className="w-3.5 h-3.5" />}
                            </button>
                          ))
                        : (
                            [
                              { key: "all", label: "全部" },
                              { key: "pending", label: "待受理" },
                              { key: "processing", label: "配置中" },
                              { key: "completed", label: "已完成" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                setOrderStatusFilter(opt.key);
                                setShowFilterMenu(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 flex items-center justify-between cursor-pointer ${
                                orderStatusFilter === opt.key
                                  ? "text-[#2F7DCD] bg-[#EBF4FF]/60 font-medium"
                                  : "text-[#333333] hover:bg-[#F5F7FA]"
                              }`}
                            >
                              <span>{opt.label}</span>
                              {orderStatusFilter === opt.key && <Check className="w-3.5 h-3.5" />}
                            </button>
                          ))}
                    </div>
                  )}
                </div>

                {/* WeUI Search Input + 历史搜索最近 5 条快捷下拉 */}
                <div className="flex-1 relative">
                  <div className="h-8 bg-white border border-[#E2E6EC] focus-within:border-[#2F7DCD] rounded-md px-2.5 flex items-center gap-1.5 transition-colors">
                    <Search className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                    <input
                      type="text"
                      value={searchText}
                      onFocus={() => {
                        if (activeTab === "topics") setShowSearchHistory(true);
                      }}
                      onChange={(e) => setSearchText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && activeTab === "topics") {
                          recordTopicSearch(searchText);
                          setShowSearchHistory(false);
                        }
                      }}
                      placeholder={
                        activeTab === "topics"
                          ? "搜索 例:话题名称/客户模糊搜索"
                          : "搜索 例:工单名称/ID模糊搜索"
                      }
                      className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#191919] placeholder:text-[#A3A8B2] outline-none"
                    />
                    {searchText && (
                      <button
                        type="button"
                        onClick={() => setSearchText("")}
                        className="text-[#999999] hover:text-[#333333] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {activeTab === "topics" && showSearchHistory && topicSearchHistory.length > 0 && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute left-0 right-0 top-9 z-40 bg-white border border-[#E2E6EC] rounded-lg shadow-lg py-1.5 text-[12px]"
                    >
                      <div className="px-3 py-1 flex items-center justify-between text-[11px] text-[#999999] border-b border-[#F2F3F5]">
                        <span className="inline-flex items-center gap-1">
                          <History className="w-3 h-3" />
                          历史搜索（最近 5 条）
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTopicSearchHistory([]);
                            try {
                              localStorage.removeItem("diting_wecom_topic_search_history_v1");
                            } catch {}
                            setShowSearchHistory(false);
                          }}
                          className="text-[#999999] active:text-[#FA5151] cursor-pointer"
                        >
                          清空
                        </button>
                      </div>
                      <div className="divide-y divide-[#F5F6F8]">
                        {topicSearchHistory.slice(0, 5).map((item) => (
                          <div
                            key={item}
                            className="px-3 py-2 flex items-center justify-between gap-2 active:bg-[#F5F7FA]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSearchText(item);
                                recordTopicSearch(item);
                                setShowSearchHistory(false);
                              }}
                              className="flex-1 min-w-0 text-left text-[#333333] truncate flex items-center gap-1.5 cursor-pointer"
                            >
                              <Clock className="w-3 h-3 text-[#B2B2B2] shrink-0" />
                              <span className="truncate">{item}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTopicSearchHistory((prev) => {
                                  const next = prev.filter((x) => x !== item);
                                  try {
                                    localStorage.setItem(
                                      "diting_wecom_topic_search_history_v1",
                                      JSON.stringify(next)
                                    );
                                  } catch {}
                                  return next;
                                });
                              }}
                              className="text-[#B2B2B2] hover:text-[#666666] cursor-pointer shrink-0"
                              aria-label={`删除历史记录 ${item}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Main Scrollable Viewport */}
        <div
          className="flex-1 min-h-0 overflow-y-auto"
          onClick={() => {
            if (showFilterMenu) setShowFilterMenu(false);
            if (showSearchHistory) setShowSearchHistory(false);
          }}
        >
          {/* ========== VIEW 1: MAIN LIST (我的话题 / 工单列表) ========== */}
          {subPage.type === "list" && activeTab === "topics" && (
            <div className="p-3 pb-20 space-y-2.5">
              {/* Mini KPI Summary Bar */}
              <div className="bg-white rounded-lg border border-[#EAECEF] px-3 py-2.5 grid grid-cols-3 divide-x divide-[#F0F2F5] text-center">
                <div>
                  <div className="text-[11px] text-[#888888]">话题总数</div>
                  <div className="text-[16px] font-bold text-[#191919] font-mono mt-0.5">
                    {topics.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#888888]">汇总中</div>
                  <div className="text-[16px] font-bold text-[#07C160] font-mono mt-0.5">
                    {topics.filter((t) => t.status === "updating").length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#888888]">已停止</div>
                  <div className="text-[16px] font-bold text-[#666666] font-mono mt-0.5">
                    {topics.filter((t) => t.status !== "updating").length}
                  </div>
                </div>
              </div>

              {filteredTopics.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-[#EBF4FF] flex items-center justify-center text-[#2F7DCD]/70 mb-3">
                    <Inbox className="w-8 h-8" />
                  </div>
                  <div className="text-[13.5px] text-[#888888]">暂无内容</div>
                  <button
                    type="button"
                    onClick={() => setSubPage({ type: "create-choice" })}
                    className="mt-4 px-4 py-1.5 rounded-md bg-[#2F7DCD] text-white text-[13px] font-medium cursor-pointer active:opacity-80"
                  >
                    立即创建话题
                  </button>
                </div>
              ) : (
                filteredTopics.map((topic) => {
                  const isUpdating = topic.status === "updating";
                  const typeMeta = getTopicTypeLabel(topic);
                  const salesMeta = topicMetaMap[topic.id];

                  return (
                    <div
                      key={topic.id}
                      className="bg-white rounded-lg border border-[#EAECEF] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    >
                      <div
                        onClick={() => {
                          setDetailSentiment("all");
                          setExpandedArticleId(null);
                          setSubPage({ type: "topic-detail", topicId: topic.id });
                        }}
                        className="p-3.5 cursor-pointer active:bg-[#F9FAFC]"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10.5px] px-1.5 py-0.5 rounded border font-medium ${
                                isUpdating
                                  ? "text-[#07C160] bg-[#E8F8EF] border-[#BBEBD0]"
                                  : "text-[#888888] bg-[#F5F6F8] border-[#E2E5EA]"
                              }`}
                            >
                              {isUpdating ? "汇总中" : "已停止"}
                            </span>
                            <span
                              className={`text-[10.5px] px-1.5 py-0.5 rounded border font-medium ${typeMeta.cls}`}
                            >
                              {typeMeta.label}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#999999] font-mono">
                            {topic.startDate.slice(5)} ~ {topic.endDate.slice(5)}
                          </span>
                        </div>

                        <h3 className="text-[14.5px] font-semibold text-[#191919] leading-snug line-clamp-2">
                          {topic.name}
                        </h3>

                        {salesMeta?.customerName && (
                          <div className="mt-1.5 text-[11.5px] text-[#576B95] flex items-center gap-1">
                            <Briefcase className="w-3 h-3 shrink-0" />
                            <span className="truncate">客户：{salesMeta.customerName}</span>
                          </div>
                        )}

                        <div className="mt-2.5 flex items-end justify-between">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-[11px] text-[#888888]">信息总量</span>
                            <span className="text-[20px] font-bold font-mono text-[#2F7DCD] leading-none">
                              {topic.totalCount.toLocaleString()}
                            </span>
                          </div>
                          <span className="text-[10.5px] text-[#999999] font-mono">
                            更新 {topic.updateTime.slice(5, 16)}
                          </span>
                        </div>
                      </div>

                      {/* WeUI Card Footer Actions */}
                      <div className="border-t border-[#F0F2F5] grid grid-cols-3 divide-x divide-[#F0F2F5] bg-[#FAFBFD] text-[12px]">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailSentiment("all");
                            setExpandedArticleId(null);
                            setSubPage({ type: "topic-detail", topicId: topic.id });
                          }}
                          className="py-2.5 flex items-center justify-center gap-1 text-[#2F7DCD] font-medium active:bg-[#EBF4FF] cursor-pointer"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          <span>汇总数据</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditTopic(topic)}
                          className="py-2.5 flex items-center justify-center gap-1 text-[#444444] active:bg-[#F0F2F5] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>修改</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleTopicStatus(topic)}
                          className="py-2.5 flex items-center justify-center gap-1 text-[#555555] active:bg-[#F0F2F5] cursor-pointer"
                        >
                          {isUpdating ? (
                            <>
                              <Pause className="w-3.5 h-3.5 text-[#888888]" />
                              <span>停止</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 text-[#07C160]" />
                              <span className="text-[#07C160]">开启</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ========== VIEW 2: WORK ORDERS LIST (工单列表) ========== */}
          {subPage.type === "list" && activeTab === "orders" && (
            <div className="p-3 pb-20 space-y-2.5">
              {filteredOrders.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-[#EBF4FF] flex items-center justify-center text-[#2F7DCD]/70 mb-3">
                    <Inbox className="w-8 h-8" />
                  </div>
                  <div className="text-[13.5px] text-[#888888]">暂无内容</div>
                  <button
                    type="button"
                    onClick={() => setSubPage({ type: "create-expert" })}
                    className="mt-4 px-4 py-1.5 rounded-md bg-[#2F7DCD] text-white text-[13px] font-medium cursor-pointer active:opacity-80"
                  >
                    提交专家创建工单
                  </button>
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const statusMeta = getWorkOrderStatusMeta(order.status);
                  return (
                    <div
                      key={order.id}
                      onClick={() => setSubPage({ type: "order-detail", orderId: order.id })}
                      className="bg-white rounded-lg border border-[#EAECEF] p-3.5 cursor-pointer active:bg-[#F9FAFC] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[11px] font-mono text-[#888888]">{order.id}</span>
                        <div className="flex items-center gap-1.5">
                          {order.urgency === "urgent" && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFF1F0] text-[#FA5151] border border-[#FFCCC7] font-medium">
                              加急
                            </span>
                          )}
                          <span
                            className={`text-[10.5px] px-1.5 py-0.5 rounded border font-medium ${statusMeta.cls}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-[14.5px] font-semibold text-[#191919] leading-snug">
                        {order.title}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#666666]">
                        <span>客户：{order.customerName}</span>
                        <span>行业：{order.industry}</span>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-[#F2F3F5] flex items-center justify-between text-[11px] text-[#888888]">
                        <span>对接专家：{order.expertName}</span>
                        <span className="inline-flex items-center gap-0.5 text-[#2F7DCD] font-medium">
                          查看进度
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ========== VIEW 3: CREATE CHOICE（对齐 V8 PC 端：自建汇总 / 双智慧专家服务） ========== */}
          {subPage.type === "create-choice" && (
            <div className="p-4 space-y-4">
              {/* Card 1: 自建汇总 */}
              <div
                onClick={() => setSubPage({ type: "create-ai" })}
                className="relative rounded-2xl p-5 overflow-hidden cursor-pointer border border-[#BFDBFE] bg-gradient-to-br from-[#EFF6FF] via-[#E0F2FE] to-[#DBEAFE] shadow-sm active:scale-[0.99] transition-transform"
              >
                <div className="relative z-10">
                  <h2 className="text-[19px] font-bold text-[#1D4ED8] tracking-tight">
                    自建汇总
                  </h2>
                  <p className="text-[12.5px] text-[#3B5998] mt-1.5 leading-relaxed">
                    自主配置话题名称、客户名称与关键词规则，快速开启全网数据汇总。
                  </p>
                  <div className="mt-4">
                    <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#2F7DCD] text-white text-[13px] font-semibold shadow-xs">
                      <span>立即创建</span>
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: 双智慧专家服务 */}
              <div
                onClick={() => setSubPage({ type: "create-expert" })}
                className="relative rounded-2xl p-5 overflow-hidden cursor-pointer border border-[#C7D2FE] bg-gradient-to-br from-[#F0F7FF] via-[#E8F1FF] to-[#E0E7FF] shadow-sm active:scale-[0.99] transition-transform"
              >
                <div className="relative z-10">
                  <h2 className="text-[19px] font-bold text-[#1E40AF] tracking-tight">
                    双智慧专家服务
                  </h2>
                  <p className="text-[12.5px] text-[#3B5998] mt-1.5 leading-relaxed">
                    提交客户监测工单，由专家配置词包与降噪规则，全程追踪进度。
                  </p>
                  <div className="mt-4">
                    <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#2F7DCD] text-white text-[13px] font-semibold shadow-xs">
                      <span>申请服务</span>
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========== VIEW 4: SELF CREATE FORM（对齐 V8 PC 端，保留客户名称） ========== */}
          {subPage.type === "create-ai" && (
            <form onSubmit={handleSubmitAiTopic} className="pb-24">
              {/* 汇总规则配置（提取关键词组位于输入框下方） */}
              <div className="px-4 pt-3 pb-1.5 flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-[#333333]">汇总规则配置</span>
              </div>
              <div className="bg-white border-y border-[#E5E5E5] px-4 py-3 space-y-2.5">
                <textarea
                  rows={2}
                  value={aiForm.prompt}
                  onChange={(e) => setAiForm({ ...aiForm, prompt: e.target.value })}
                  placeholder="支持输入原文链接或输入事件内容描述进行提取事件关键词组"
                  className="w-full outline-none text-[13.5px] text-[#191919] placeholder:text-[#B2B2B2] resize-none"
                />
                <div className="flex justify-end pt-1 border-t border-[#F2F3F5]">
                  <button
                    type="button"
                    onClick={handleAiGenerateKeywords}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#EBF4FF] border border-[#C8E1FF] text-[12px] font-medium text-[#2F7DCD] active:opacity-70 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>提取关键词组</span>
                  </button>
                </div>
              </div>

              {/* 基础信息（保留客户名称） */}
              <div className="px-4 pt-4 pb-1.5 text-[12px] text-[#888888]">基础信息</div>
              <div className="bg-white border-y border-[#E5E5E5] divide-y divide-[#ECEEF2] text-[14px]">
                <label className="flex items-center px-4 py-3 gap-3">
                  <span className="w-20 text-[#333333] shrink-0">
                    话题名称 <span className="text-[#FA5151]">*</span>
                  </span>
                  <input
                    type="text"
                    value={aiForm.name}
                    onChange={(e) => setAiForm({ ...aiForm, name: e.target.value })}
                    placeholder="请输入话题名称"
                    className="flex-1 min-w-0 outline-none text-[#191919] placeholder:text-[#B2B2B2]"
                  />
                </label>
                <label className="flex items-center px-4 py-3 gap-3">
                  <span className="w-20 text-[#333333] shrink-0">
                    客户名称 <span className="text-[#FA5151]">*</span>
                  </span>
                  <input
                    type="text"
                    value={aiForm.customerName}
                    onChange={(e) => setAiForm({ ...aiForm, customerName: e.target.value })}
                    placeholder="请输入客户名称"
                    className="flex-1 min-w-0 outline-none text-[#191919] placeholder:text-[#B2B2B2]"
                  />
                </label>
                <label className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">开始日期</span>
                  <input
                    type="date"
                    value={aiForm.startDate}
                    onChange={(e) => setAiForm({ ...aiForm, startDate: e.target.value })}
                    className="text-[#2F7DCD] text-[13.5px] font-mono outline-none bg-transparent"
                  />
                </label>
                <label className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">结束日期</span>
                  {(() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 3);
                    const maxEndDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                    return (
                      <input
                        type="date"
                        max={maxEndDate}
                        value={aiForm.endDate > maxEndDate ? maxEndDate : aiForm.endDate}
                        onChange={(e) => {
                          if (e.target.value && e.target.value > maxEndDate) {
                            setAiForm({ ...aiForm, endDate: maxEndDate });
                            showToast(`结束日期最晚支持未来3天（${maxEndDate}）`);
                          } else {
                            setAiForm({ ...aiForm, endDate: e.target.value });
                          }
                        }}
                        className="text-[#2F7DCD] text-[13.5px] font-mono outline-none bg-transparent"
                      />
                    );
                  })()}
                </label>
              </div>

              {/* 关键词组（支持多行输入 / 主副词组合输入） */}
              <div className="px-4 pt-4 pb-1.5 flex items-center justify-between">
                <span className="text-[12px] text-[#888888]">关键词组</span>
                <div className="inline-flex rounded bg-[#EAECEF] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setKwInputMode("multiline")}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      kwInputMode === "multiline" ? "bg-white text-[#2F7DCD] font-medium" : "text-[#666666]"
                    }`}
                  >
                    多行输入
                  </button>
                  <button
                    type="button"
                    onClick={() => setKwInputMode("combo")}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      kwInputMode === "combo" ? "bg-white text-[#2F7DCD] font-medium" : "text-[#666666]"
                    }`}
                  >
                    主副词组合输入
                  </button>
                </div>
              </div>
              <div className="bg-white border-y border-[#E5E5E5] px-4 py-3 space-y-3">
                {kwInputMode === "multiline" ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={kwDraft}
                      onChange={(e) => setKwDraft(e.target.value)}
                      placeholder="每行一组，同组词之间用空格隔开"
                      className="w-full p-2.5 rounded border border-[#E5E7EB] outline-none text-[13px] text-[#191919] placeholder:text-[#B2B2B2] resize-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAddDraftKeywords}
                        className="px-3 py-1 rounded bg-[#2F7DCD] text-white text-[12px] font-medium cursor-pointer"
                      >
                        + 添加至词组
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <textarea
                        rows={3}
                        value={mainWordsDraft}
                        onChange={(e) => setMainWordsDraft(e.target.value)}
                        placeholder="输入主关键词"
                        className="w-full p-2.5 rounded border border-[#E5E7EB] outline-none text-[13px] resize-none"
                      />
                      <textarea
                        rows={3}
                        value={subWordsDraft}
                        onChange={(e) => setSubWordsDraft(e.target.value)}
                        placeholder="输入副关键词"
                        className="w-full p-2.5 rounded border border-[#E5E7EB] outline-none text-[13px] resize-none"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAddDraftKeywords}
                        className="px-3 py-1 rounded bg-[#2F7DCD] text-white text-[12px] font-medium cursor-pointer"
                      >
                        生成组合词
                      </button>
                    </div>
                  </div>
                )}

                {/* 基础关键词 (N) */}
                <div>
                  <div className="text-[12px] font-medium text-[#333333] mb-1.5">
                    关键词 <span className="text-[#999999] font-mono">({baseKeywords.length})</span>
                  </div>
                  {baseKeywords.length === 0 ? (
                    <div className="text-[12px] text-[#B2B2B2] py-1">暂未添加关键词</div>
                  ) : (
                    <div className="space-y-1.5">
                      {baseKeywords.map((kw, idx) => (
                        <div
                          key={`${kw}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#FDFCFA] border border-[#EAECEF] text-[13px] text-[#191919]"
                        >
                          <span className="truncate flex-1 min-w-0">{kw}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setPreviewingKeywordGroup(kw)}
                              className="text-[#2F7DCD] active:opacity-70 cursor-pointer"
                              title="预览该组关键词数据"
                              aria-label="预览关键词数据"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setBaseKeywords((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-[#999999] active:text-[#FA5151] cursor-pointer"
                              aria-label="删除关键词"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 排除词与排除平台（直接展示，无折叠，排除词无 - 前缀） */}
              <div className="px-4 pt-4 pb-1.5 text-[12px] text-[#888888]">排除设置</div>
              <div className="bg-white border-y border-[#E5E5E5] divide-y divide-[#ECEEF2] px-4 text-[13px]">
                <div className="py-3 space-y-2">
                  <div className="text-[#333333] font-medium">排除词</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={excludeDraft}
                      onChange={(e) => setExcludeDraft(e.target.value)}
                      placeholder="输入排除词后点击添加"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E5E7EB] outline-none text-[12.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = excludeDraft.trim();
                        if (!v) return;
                        setExcludeKeywords((prev) => Array.from(new Set([...prev, v])));
                        setExcludeDraft("");
                      }}
                      className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#333333] text-[12px] cursor-pointer shrink-0"
                    >
                      添加
                    </button>
                  </div>
                  {excludeKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {excludeKeywords.map((w) => (
                        <span
                          key={w}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FDFCFA] border border-[#E5E7EB] text-[12px] text-[#444444]"
                        >
                          <span>{w}</span>
                          <button
                            type="button"
                            onClick={() => setExcludeKeywords((prev) => prev.filter((item) => item !== w))}
                            className="text-[#999999] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="py-3 space-y-2">
                  <div className="text-[#333333] font-medium">排除平台</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={excludePlatformDraft}
                      onChange={(e) => setExcludePlatformDraft(e.target.value)}
                      placeholder="输入排除来源平台名称"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E5E7EB] outline-none text-[12.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = excludePlatformDraft.trim();
                        if (!v) return;
                        setExcludePlatforms((prev) => Array.from(new Set([...prev, v])));
                        setExcludePlatformDraft("");
                      }}
                      className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#333333] text-[12px] cursor-pointer shrink-0"
                    >
                      添加
                    </button>
                  </div>
                  {excludePlatforms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {excludePlatforms.map((p) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FDFCFA] border border-[#E5E7EB] text-[12px] text-[#444444]"
                        >
                          <span>{p}</span>
                          <button
                            type="button"
                            onClick={() => setExcludePlatforms((prev) => prev.filter((item) => item !== p))}
                            className="text-[#999999] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 mt-6">
                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-[#2F7DCD] active:bg-[#2567AA] text-white text-[15px] font-semibold cursor-pointer shadow-xs"
                >
                  创建并开始汇总
                </button>
              </div>
            </form>
          )}

          {/* ========== VIEW 5: EXPERT WORK ORDER FORM ========== */}
          {subPage.type === "create-expert" && (
            <form onSubmit={handleSubmitExpertOrder} className="pb-24">
              <div className="px-4 pt-3 pb-1.5 text-[12px] text-[#888888]">客户与工单信息</div>
              <div className="bg-white border-y border-[#E5E5E5] divide-y divide-[#ECEEF2] text-[14px]">
                <label className="flex items-center px-4 py-3 gap-3">
                  <span className="w-20 text-[#333333] shrink-0">
                    工单名称 <span className="text-[#FA5151]">*</span>
                  </span>
                  <input
                    type="text"
                    value={expertForm.title}
                    onChange={(e) => setExpertForm({ ...expertForm, title: e.target.value })}
                    placeholder="如：某某集团专项舆情监测"
                    className="flex-1 min-w-0 outline-none text-[#191919] placeholder:text-[#B2B2B2]"
                  />
                </label>
                <label className="flex items-center px-4 py-3 gap-3">
                  <span className="w-20 text-[#333333] shrink-0">
                    客户名称 <span className="text-[#FA5151]">*</span>
                  </span>
                  <input
                    type="text"
                    value={expertForm.customerName}
                    onChange={(e) => setExpertForm({ ...expertForm, customerName: e.target.value })}
                    placeholder="请输入目标客户单位名称"
                    className="flex-1 min-w-0 outline-none text-[#191919] placeholder:text-[#B2B2B2]"
                  />
                </label>
                <label className="flex items-center justify-between px-4 py-3 gap-3">
                  <span className="w-20 text-[#333333] shrink-0">所属行业</span>
                  <select
                    value={expertForm.industry}
                    onChange={(e) => setExpertForm({ ...expertForm, industry: e.target.value })}
                    className="flex-1 text-right outline-none bg-transparent text-[#191919]"
                  >
                    <option value="政务/国企">政务/国企</option>
                    <option value="金融/银行">金融/银行</option>
                    <option value="文旅/消费">文旅/消费</option>
                    <option value="能源/制造">能源/制造</option>
                    <option value="医疗/教育">医疗/教育</option>
                  </select>
                </label>
              </div>

              <div className="px-4 pt-4 pb-1.5 text-[12px] text-[#888888]">需求描述与关注重点</div>
              <div className="bg-white border-y border-[#E5E5E5] px-4 py-3">
                <textarea
                  rows={4}
                  value={expertForm.description}
                  onChange={(e) => setExpertForm({ ...expertForm, description: e.target.value })}
                  placeholder="请描述监测范围、重点关注的风险词/正面宣传点、需要排除的干扰信息等，方便专家快速精准配置..."
                  className="w-full outline-none text-[13.5px] text-[#191919] placeholder:text-[#B2B2B2] resize-none"
                />
              </div>

              <div className="px-4 pt-4 pb-1.5 text-[12px] text-[#888888]">监测周期与优先级</div>
              <div className="bg-white border-y border-[#E5E5E5] divide-y divide-[#ECEEF2] text-[14px]">
                <label className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">开始日期</span>
                  <input
                    type="date"
                    value={expertForm.startDate}
                    onChange={(e) => setExpertForm({ ...expertForm, startDate: e.target.value })}
                    className="text-[#2F7DCD] text-[13.5px] font-mono outline-none bg-transparent"
                  />
                </label>
                <label className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">结束日期</span>
                  <input
                    type="date"
                    value={expertForm.endDate}
                    onChange={(e) => setExpertForm({ ...expertForm, endDate: e.target.value })}
                    className="text-[#2F7DCD] text-[13.5px] font-mono outline-none bg-transparent"
                  />
                </label>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">紧急程度</span>
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <button
                      type="button"
                      onClick={() => setExpertForm({ ...expertForm, urgency: "normal" })}
                      className={`px-3 py-1 rounded-md border cursor-pointer ${
                        expertForm.urgency === "normal"
                          ? "bg-[#EBF4FF] border-[#2F7DCD] text-[#2F7DCD] font-medium"
                          : "bg-white border-[#E2E6EC] text-[#666666]"
                      }`}
                    >
                      普通
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpertForm({ ...expertForm, urgency: "urgent" })}
                      className={`px-3 py-1 rounded-md border cursor-pointer ${
                        expertForm.urgency === "urgent"
                          ? "bg-[#FFF1F0] border-[#FA5151] text-[#FA5151] font-medium"
                          : "bg-white border-[#E2E6EC] text-[#666666]"
                      }`}
                    >
                      加急
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-4 mt-6">
                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-[#2F7DCD] active:bg-[#2567AA] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  <span>提交专家创建工单</span>
                </button>
              </div>
            </form>
          )}

          {/* ========== VIEW 6: EDIT TOPIC FORM（与创建汇总页内容一致，无原文链接和事件内容输入框） ========== */}
          {subPage.type === "edit-topic" && (
            <form onSubmit={handleSaveEditTopic} className="pb-24">
              {/* 基础信息 */}
              <div className="px-4 pt-3 pb-1.5 text-[12px] text-[#888888]">基础信息</div>
              <div className="bg-white border-y border-[#E5E5E5] divide-y divide-[#ECEEF2] text-[14px]">
                <label className="flex items-center px-4 py-3 gap-3">
                  <span className="w-20 text-[#333333] shrink-0">
                    话题名称 <span className="text-[#FA5151]">*</span>
                  </span>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="请输入话题名称"
                    className="flex-1 min-w-0 outline-none text-[#191919] placeholder:text-[#B2B2B2]"
                  />
                </label>
                <label className="flex items-center px-4 py-3 gap-3">
                  <span className="w-20 text-[#333333] shrink-0">
                    客户名称 <span className="text-[#FA5151]">*</span>
                  </span>
                  <input
                    type="text"
                    value={editForm.customerName}
                    onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })}
                    placeholder="请输入客户名称"
                    className="flex-1 min-w-0 outline-none text-[#191919] placeholder:text-[#B2B2B2]"
                  />
                </label>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">运行状态</span>
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, status: "updating" })}
                      className={`px-3 py-1 rounded-md border cursor-pointer ${
                        editForm.status === "updating"
                          ? "bg-[#E8F8EF] border-[#07C160] text-[#07C160] font-medium"
                          : "bg-white border-[#E2E6EC] text-[#666666]"
                      }`}
                    >
                      汇总中
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditForm({ ...editForm, status: "closed" })}
                      className={`px-3 py-1 rounded-md border cursor-pointer ${
                        editForm.status === "closed"
                          ? "bg-[#F5F6F8] border-[#888888] text-[#333333] font-medium"
                          : "bg-white border-[#E2E6EC] text-[#666666]"
                      }`}
                    >
                      已停止
                    </button>
                  </div>
                </div>
                <label className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">开始日期</span>
                  <input
                    type="date"
                    value={editForm.startDate}
                    onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                    className="text-[#2F7DCD] text-[13.5px] font-mono outline-none bg-transparent"
                  />
                </label>
                <label className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#333333]">结束日期</span>
                  {(() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 3);
                    const maxEndDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                    return (
                      <input
                        type="date"
                        max={maxEndDate}
                        value={editForm.endDate > maxEndDate ? maxEndDate : editForm.endDate}
                        onChange={(e) => {
                          if (e.target.value && e.target.value > maxEndDate) {
                            setEditForm({ ...editForm, endDate: maxEndDate });
                            triggerWeuiToast(`结束日期最晚支持未来3天（${maxEndDate}）`);
                          } else {
                            setEditForm({ ...editForm, endDate: e.target.value });
                          }
                        }}
                        className="text-[#2F7DCD] text-[13.5px] font-mono outline-none bg-transparent"
                      />
                    );
                  })()}
                </label>
              </div>

              {/* 关键词组（与创建汇总页完全一致） */}
              <div className="px-4 pt-4 pb-1.5 flex items-center justify-between">
                <span className="text-[12px] text-[#888888]">关键词组</span>
                <div className="inline-flex rounded bg-[#EAECEF] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setKwInputMode("multiline")}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      kwInputMode === "multiline" ? "bg-white text-[#2F7DCD] font-medium" : "text-[#666666]"
                    }`}
                  >
                    多行输入
                  </button>
                  <button
                    type="button"
                    onClick={() => setKwInputMode("combo")}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      kwInputMode === "combo" ? "bg-white text-[#2F7DCD] font-medium" : "text-[#666666]"
                    }`}
                  >
                    主副词组合输入
                  </button>
                </div>
              </div>
              <div className="bg-white border-y border-[#E5E5E5] px-4 py-3 space-y-3">
                {kwInputMode === "multiline" ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={kwDraft}
                      onChange={(e) => setKwDraft(e.target.value)}
                      placeholder="每行一组，同组词之间用空格隔开"
                      className="w-full p-2.5 rounded border border-[#E5E7EB] outline-none text-[13px] text-[#191919] placeholder:text-[#B2B2B2] resize-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAddDraftKeywords}
                        className="px-3 py-1 rounded bg-[#2F7DCD] text-white text-[12px] font-medium cursor-pointer"
                      >
                        + 添加至词组
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <textarea
                        rows={3}
                        value={mainWordsDraft}
                        onChange={(e) => setMainWordsDraft(e.target.value)}
                        placeholder="输入主关键词"
                        className="w-full p-2.5 rounded border border-[#E5E7EB] outline-none text-[13px] resize-none"
                      />
                      <textarea
                        rows={3}
                        value={subWordsDraft}
                        onChange={(e) => setSubWordsDraft(e.target.value)}
                        placeholder="输入副关键词"
                        className="w-full p-2.5 rounded border border-[#E5E7EB] outline-none text-[13px] resize-none"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAddDraftKeywords}
                        className="px-3 py-1 rounded bg-[#2F7DCD] text-white text-[12px] font-medium cursor-pointer"
                      >
                        生成组合词
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-[12px] font-medium text-[#333333] mb-1.5">
                    关键词 <span className="text-[#999999] font-mono">({baseKeywords.length})</span>
                  </div>
                  {baseKeywords.length === 0 ? (
                    <div className="text-[12px] text-[#B2B2B2] py-1">暂未添加关键词</div>
                  ) : (
                    <div className="space-y-1.5">
                      {baseKeywords.map((kw, idx) => (
                        <div
                          key={`${kw}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#FDFCFA] border border-[#EAECEF] text-[13px] text-[#191919]"
                        >
                          <span className="truncate flex-1 min-w-0">{kw}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setPreviewingKeywordGroup(kw)}
                              className="text-[#2F7DCD] active:opacity-70 cursor-pointer"
                              title="预览该组关键词数据"
                              aria-label="预览关键词数据"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setBaseKeywords((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-[#999999] active:text-[#FA5151] cursor-pointer"
                              aria-label="删除关键词"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 排除设置（与创建汇总页完全一致） */}
              <div className="px-4 pt-4 pb-1.5 text-[12px] text-[#888888]">排除设置</div>
              <div className="bg-white border-y border-[#E5E5E5] divide-y divide-[#ECEEF2] px-4 text-[13px]">
                <div className="py-3 space-y-2">
                  <div className="text-[#333333] font-medium">排除词</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={excludeDraft}
                      onChange={(e) => setExcludeDraft(e.target.value)}
                      placeholder="输入排除词后点击添加"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E5E7EB] outline-none text-[12.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = excludeDraft.trim();
                        if (!v) return;
                        setExcludeKeywords((prev) => Array.from(new Set([...prev, v])));
                        setExcludeDraft("");
                      }}
                      className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#333333] text-[12px] cursor-pointer shrink-0"
                    >
                      添加
                    </button>
                  </div>
                  {excludeKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {excludeKeywords.map((w) => (
                        <span
                          key={w}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FDFCFA] border border-[#E5E7EB] text-[12px] text-[#444444]"
                        >
                          <span>{w}</span>
                          <button
                            type="button"
                            onClick={() => setExcludeKeywords((prev) => prev.filter((item) => item !== w))}
                            className="text-[#999999] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="py-3 space-y-2">
                  <div className="text-[#333333] font-medium">排除平台</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={excludePlatformDraft}
                      onChange={(e) => setExcludePlatformDraft(e.target.value)}
                      placeholder="输入排除来源平台名称"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E5E7EB] outline-none text-[12.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = excludePlatformDraft.trim();
                        if (!v) return;
                        setExcludePlatforms((prev) => Array.from(new Set([...prev, v])));
                        setExcludePlatformDraft("");
                      }}
                      className="px-3 py-1.5 rounded bg-[#F5F6F8] text-[#333333] text-[12px] cursor-pointer shrink-0"
                    >
                      添加
                    </button>
                  </div>
                  {excludePlatforms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {excludePlatforms.map((p) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F5F7FA] border border-[#E2E6EC] text-[12px] text-[#2F7DCD]"
                        >
                          <span>{p}</span>
                          <button
                            type="button"
                            onClick={() => setExcludePlatforms((prev) => prev.filter((item) => item !== p))}
                            className="text-[#2F7DCD]/70 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between py-3 text-[14px]">
                  <span className="text-[#333333]">负面企微预警推送</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={editForm.alertEnabled}
                    onClick={() => setEditForm({ ...editForm, alertEnabled: !editForm.alertEnabled })}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                      editForm.alertEnabled ? "bg-[#07C160]" : "bg-[#E5E5E5]"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        editForm.alertEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="px-4 mt-6 space-y-2.5">
                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-[#2F7DCD] active:bg-[#2567AA] text-white text-[15px] font-semibold cursor-pointer shadow-xs"
                >
                  保存修改
                </button>
                <button
                  type="button"
                  onClick={() => setSubPage({ type: "list" })}
                  className="w-full h-10 rounded-lg bg-white border border-[#E2E6EC] text-[#555555] text-[14px] font-medium cursor-pointer"
                >
                  取消
                </button>
              </div>
            </form>
          )}

          {/* ========== VIEW 7: TOPIC DETAIL（对齐 V8 PC 端：传播分析 / 全部信息 / 评论信息） ========== */}
          {subPage.type === "topic-detail" && activeTopicDetail && detailMetrics && (
            <div className="pb-24">
              {/* 话题标题头部 + 3 页签切换（无数量角标） */}
              <div className="bg-white border-b border-[#EAECEF] px-3.5 pt-3 pb-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-[10.5px] px-1.5 py-0.5 rounded border font-medium shrink-0 ${
                        activeTopicDetail.status === "updating"
                          ? "text-[#07C160] bg-[#E8F8EF] border-[#BBEBD0]"
                          : "text-[#888888] bg-[#F5F6F8] border-[#E2E5EA]"
                      }`}
                    >
                      {activeTopicDetail.status === "updating" ? "更新中" : "已关闭"}
                    </span>
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-[#EBF4FF] text-[#2F7DCD] font-medium shrink-0">
                      {activeTopicDetail.isPropagation ? "AI分析" : activeTopicDetail.isExpert ? "专家汇总" : "自建汇总"}
                    </span>
                    {topicMetaMap[activeTopicDetail.id]?.customerName && (
                      <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-[#F5F7FA] text-[#576B95] truncate max-w-[120px]">
                        {topicMetaMap[activeTopicDetail.id].customerName}
                      </span>
                    )}
                  </div>
                  {activeTopicDetail.isPropagation && (
                    <button
                      type="button"
                      onClick={() => setShowConvertConfirm(true)}
                      className="shrink-0 px-2.5 py-1 rounded-md bg-[#2F7DCD] active:bg-[#2567AA] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3 h-3" />
                      一键汇总
                    </button>
                  )}
                </div>
                <h2 className="text-[15px] font-bold text-[#191919] leading-snug">
                  {activeTopicDetail.name}
                </h2>
                <div className="flex items-center justify-between text-[11px] text-[#888888] font-mono">
                  <span>{activeTopicDetail.startDate} ~ {activeTopicDetail.endDate}</span>
                  <span>更新 {activeTopicDetail.updateTime.slice(5, 16)}</span>
                </div>

                {/* 页签（AI分析隐藏评论信息页签） */}
                <div className={`grid gap-1.5 pt-1 ${activeTopicDetail.isPropagation ? "grid-cols-2" : "grid-cols-3"}`}>
                  {(
                    activeTopicDetail.isPropagation
                      ? [
                          { key: "propagation", label: "传播分析" },
                          { key: "all-info", label: "全部信息" },
                        ]
                      : [
                          { key: "propagation", label: "传播分析" },
                          { key: "all-info", label: "全部信息" },
                          { key: "comments", label: "评论信息" },
                        ]
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setDetailSubTab(tab.key as "propagation" | "all-info" | "comments")}
                      className={`py-1.5 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                        detailSubTab === tab.key
                          ? "bg-[#2F7DCD] text-white"
                          : "bg-[#F5F6F8] text-[#555555]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* ---------- TAB 1: 传播分析 ---------- */}
              {detailSubTab === "propagation" && (
                <div className="p-3 space-y-3">
                  {/* 核心指标（与微信H5对齐：总量 / 来源平台 / 热门平台一行展示） */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white rounded-lg border border-[#EAECEF] p-2.5">
                      <div className="text-[11px] text-[#888888]">信息总量</div>
                      <div className="text-[18px] font-bold font-mono text-[#2F7DCD] mt-1 leading-none">
                        {detailMetrics.total.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg border border-[#EAECEF] p-2.5">
                      <div className="text-[11px] text-[#888888]">来源平台</div>
                      <div className="text-[18px] font-bold font-mono text-[#191919] mt-1 leading-none">
                        {detailMetrics.channels.length}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg border border-[#EAECEF] p-2.5">
                      <div className="text-[11px] text-[#888888]">热门平台</div>
                      <div className="text-[16px] font-bold text-[#2F7DCD] mt-1 leading-none truncate">
                        抖音
                      </div>
                    </div>
                  </div>

                  {/* 事件概述（位于媒体首发上方，支持保存快照、查看/删除快照与复制） */}
                  {(() => {
                    const totalNum = detailMetrics.total;
                    const origNum = Math.round(totalNum * 0.707);
                    const repNum = Math.max(0, totalNum - origNum);
                    const p1 = `在${activeTopicDetail.startDate} 至 ${activeTopicDetail.endDate}期间，围绕事件「${activeTopicDetail.name}」，全网共监测到相关信息${totalNum.toLocaleString()}条，其中原创${origNum.toLocaleString()}条（占70.7%），转发${repNum.toLocaleString()}条（占29.3%），覆盖来源平台${detailMetrics.channels.length}个，最热门传播载体为抖音。`;
                    const p2 = `从传播脉络来看，${firstReleases[0]?.source || "华商网"}率先发布相关报道，随后微博、抖音、今日头条及多家新闻客户端陆续跟进扩散。整体声量呈「首发冲高—多端发酵—平稳回落」趋势，短视频与社交媒体为主要传播阵地。`;
                    const fullOverviewText = `${p1}\n\n${p2}`;
                    const firstParagraphCut = `在${activeTopicDetail.startDate} 至 ${activeTopicDetail.endDate}期间，围绕事件「${activeTopicDetail.name}」，全网共监测到相关信息${totalNum.toLocaleString()}条。`;
                    return (
                      <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#191919]">事件概述</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const now = new Date();
                                const pad = (n: number) => String(n).padStart(2, "0");
                                const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
                                setOverviewSnapshots((prev) => [
                                  {
                                    id: `wecom-snap-${Date.now()}`,
                                    savedAt: ts,
                                    excerpt: firstParagraphCut,
                                    fullContent: fullOverviewText,
                                  },
                                  ...prev,
                                ]);
                                triggerWeuiToast("已保存当前事件概述快照");
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-medium text-[#2F7DCD] active:opacity-70 cursor-pointer"
                            >
                              <Camera className="w-3 h-3" />
                              <span>保存快照</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(fullOverviewText).catch(() => {});
                                setOverviewCopied(true);
                                triggerWeuiToast("事件概述已复制");
                                setTimeout(() => setOverviewCopied(false), 1800);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-medium text-[#555555] active:opacity-70 cursor-pointer"
                            >
                              {overviewCopied ? <Check className="w-3 h-3 text-[#07C160]" /> : <Copy className="w-3 h-3" />}
                              <span>{overviewCopied ? "已复制" : "复制"}</span>
                            </button>
                          </div>
                        </div>

                        <div className="rounded-md bg-[#F8FAFC] border border-[#ECEEF2] p-3 space-y-2 text-[12.5px] text-[#333333] leading-relaxed font-normal">
                          <p className="indent-[2em] text-justify">{p1}</p>
                          <p className="indent-[2em] text-justify">{p2}</p>
                        </div>

                        {overviewSnapshots.length > 0 && (
                          <div className="space-y-1.5 pt-1 border-t border-[#F0F2F5]">
                            <div className="text-[11.5px] font-medium text-[#666666] flex items-center gap-1">
                              <Camera className="w-3 h-3 text-[#2F7DCD]" />
                              <span>历史快照（{overviewSnapshots.length}）</span>
                            </div>
                            {overviewSnapshots.map((snap) => (
                              <div
                                key={snap.id}
                                onClick={() => setViewingOverviewSnapshot(snap)}
                                className="rounded-md border border-[#EAECEF] bg-[#FDFDFD] p-2.5 space-y-1 active:bg-[#F5F7FA] cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-mono text-[#2F7DCD] inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {snap.savedAt}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setViewingOverviewSnapshot(snap);
                                      }}
                                      className="text-[#2F7DCD] font-medium cursor-pointer"
                                    >
                                      查看
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOverviewSnapshots((prev) => prev.filter((s) => s.id !== snap.id));
                                        triggerWeuiToast("已删除该快照");
                                      }}
                                      className="text-[#999999] active:text-[#FA5151] cursor-pointer"
                                    >
                                      删除
                                    </button>
                                  </div>
                                </div>
                                <p className="text-[11.5px] text-[#444444] leading-snug">{snap.excerpt}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* 媒体首发（每一条首发右侧均可修改首发，媒体属性/级别与发布时间位于标题下方，与微信H5一致） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5 space-y-2.5">
                    <div className="text-[13px] font-semibold text-[#191919]">媒体首发</div>
                    <div className="divide-y divide-[#F0F2F5]">
                      {firstReleases.map((item, idx) => (
                        <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#2F7DCD] min-w-0 truncate">
                              <span>{item.channel}</span>
                              <span className="text-[#CCCCCC]">·</span>
                              <span className="truncate">{item.source}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFirstReleaseIdx(idx);
                                setFirstReleaseDraft({
                                  channel: item.channel,
                                  source: item.source,
                                  title: item.title,
                                  time: item.time,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#C8E1FF] bg-[#EBF4FF] text-[10.5px] font-medium text-[#2F7DCD] active:opacity-70 shrink-0 cursor-pointer"
                            >
                              <Pencil className="w-2.5 h-2.5" />
                              <span>修改首发</span>
                            </button>
                          </div>
                          <div className="text-[12.5px] font-medium text-[#191919] leading-snug">
                            {item.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#888888]">
                            <span className="px-1.5 py-0.5 rounded bg-[#F5F7FA] border border-[#E2E6EC] text-[#555555]">官媒</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#F5F7FA] border border-[#E2E6EC] text-[#555555]">省部级</span>
                            <span className="font-mono">{item.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 事件趋势（全量 / 增量 / 平台类型，按月/按天/按时切换，无平台分类图例） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[13px] font-semibold text-[#191919]">事件趋势</span>
                      <div className="flex items-center gap-2 text-[11px]">
                        {(
                          [
                            { key: "month", label: "按月" },
                            { key: "day", label: "按天" },
                            { key: "hour", label: "按时" },
                          ] as const
                        ).map((g) => (
                          <button
                            key={g.key}
                            type="button"
                            onClick={() => setTrendGranularity(g.key)}
                            className={`inline-flex items-center gap-1 cursor-pointer ${
                              trendGranularity === g.key ? "text-[#2F7DCD] font-semibold" : "text-[#888888]"
                            }`}
                          >
                            <span
                              className={`w-2.5 h-2.5 rounded-full border flex items-center justify-center ${
                                trendGranularity === g.key ? "border-[#2F7DCD]" : "border-[#CCCCCC]"
                              }`}
                            >
                              {trendGranularity === g.key && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#2F7DCD]" />
                              )}
                            </span>
                            <span>{g.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 mb-2.5 text-[11px]">
                      {(
                        [
                          { key: "total", label: "全量趋势" },
                          { key: "inc", label: "增量趋势" },
                          { key: "platformType", label: "平台类型" },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setTrendMode(m.key)}
                          className={`px-2 py-0.5 rounded cursor-pointer ${
                            trendMode === m.key
                              ? "bg-[#2F7DCD] text-white font-medium"
                              : "bg-[#F5F6F8] text-[#666666]"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <div className="h-24 flex items-end justify-between gap-2 pt-3 border border-[#EFEAE0] rounded-md px-2 pb-2">
                      {detailMetrics.trend.map((d, idx) => {
                        const val =
                          trendMode === "inc"
                            ? Math.max(8, Math.round(d.val * 0.45))
                            : trendMode === "platformType"
                              ? Math.max(10, Math.round(d.val * (0.6 + (idx % 3) * 0.15)))
                              : d.val;
                        const pct = Math.max(14, Math.round((val / detailMetrics.maxTrend) * 100));
                        return (
                          <div key={d.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                            <span className="text-[10px] font-mono text-[#666666]">{val}</span>
                            <div
                              style={{ height: `${pct}%` }}
                              className={`w-full max-w-[20px] rounded-t ${
                                d.day === "今日" ? "bg-[#2F7DCD]" : "bg-[#93C5FD]"
                              }`}
                            />
                            <span className="text-[10px] text-[#888888]">{d.day}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 平台分类与来源统计（与微信H5对齐） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5 space-y-2.5">
                    <div className="text-[13px] font-semibold text-[#191919]">平台分类分析</div>
                    <div className="space-y-2">
                      {detailMetrics.channels.map((ch) => {
                        const pct = Math.max(4, Math.round((ch.count / Math.max(1, detailMetrics.total)) * 100));
                        return (
                          <div key={ch.name} className="space-y-1">
                            <div className="flex items-center justify-between text-[12px]">
                              <span className="text-[#333333]">{ch.name}</span>
                              <span className="font-mono text-[#555555]">
                                {ch.count.toLocaleString()}条 · <b className="text-[#2F7DCD]">{pct}%</b>
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#F0F2F5] overflow-hidden">
                              <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-[#2F7DCD]" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 媒体属性分布（与微信H5对齐） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5 space-y-2.5">
                    <div className="text-[13px] font-semibold text-[#191919]">媒体属性分布</div>
                    <div className="h-2.5 rounded-full overflow-hidden flex">
                      <div className="bg-[#2F7DCD]" style={{ width: "34%" }} />
                      <div className="bg-[#60A5FA]" style={{ width: "24%" }} />
                      <div className="bg-[#93C5FD]" style={{ width: "42%" }} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      {[
                        { label: "官媒", pct: "34%", color: "text-[#2F7DCD]", bg: "bg-[#EBF4FF]" },
                        { label: "商业媒体", pct: "24%", color: "text-[#3B82F6]", bg: "bg-[#F0F7FF]" },
                        { label: "自媒体", pct: "42%", color: "text-[#555555]", bg: "bg-[#F5F6F8]" },
                      ].map((item) => (
                        <div key={item.label} className={`rounded-md py-2 ${item.bg}`}>
                          <div className="text-[11px] text-[#666666]">{item.label}</div>
                          <div className={`text-[14px] font-bold font-mono mt-0.5 ${item.color}`}>{item.pct}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 倾向性分布（与微信H5对齐，无负面峰值与日期） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5 space-y-2.5">
                    <div className="text-[13px] font-semibold text-[#191919]">倾向性分布</div>
                    <div className="h-2.5 rounded-full overflow-hidden flex">
                      <div className="bg-[#07C160]" style={{ width: "31%" }} />
                      <div className="bg-[#94A3B8]" style={{ width: "45%" }} />
                      <div className="bg-[#FA5151]" style={{ width: "24%" }} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      {[
                        { label: "正面", pct: "31%", color: "text-[#07C160]", bg: "bg-[#E8F8EF]" },
                        { label: "中性", pct: "45%", color: "text-[#555555]", bg: "bg-[#F5F6F8]" },
                        { label: "负面", pct: "24%", color: "text-[#FA5151]", bg: "bg-[#FFF1F0]" },
                      ].map((item) => (
                        <div key={item.label} className={`rounded-md py-2 ${item.bg}`}>
                          <div className="text-[11px] text-[#666666]">{item.label}</div>
                          <div className={`text-[14px] font-bold font-mono mt-0.5 ${item.color}`}>{item.pct}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 重点媒体分布（6 级彩色圆标） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                    <div className="text-[13px] font-semibold text-[#191919] mb-2.5">重点媒体分布</div>
                    <div className="grid grid-cols-2 gap-2">
                      {WECOM_KEY_MEDIA_LEVELS.map((m) => (
                        <div
                          key={m.label}
                          className="flex items-center gap-2.5 p-2 rounded-lg border border-[#EFEAE0] bg-[#FDFCFA]"
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${m.bg} ${m.text}`}
                          >
                            {m.label.slice(0, 1)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] text-[#666666] truncate">{m.label}</div>
                            <div className="text-[14px] font-bold font-mono text-[#191919] leading-tight">
                              {m.count}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!activeTopicDetail.isPropagation && (
                    <>
                      {/* 媒体观点（时间轴切换，无「最新」字样、无总数量，数量与百分比区分） */}
                      <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                        <div className="text-[13px] font-semibold text-[#191919] mb-2.5">媒体观点</div>
                        <div className="flex gap-2 mb-2.5 overflow-x-auto">
                          {WECOM_MEDIA_OPINION_SLOTS.map((s, idx) => (
                            <button
                              key={s.slot}
                              type="button"
                              onClick={() => setMediaOpinionIdx(idx)}
                              className={`px-2.5 py-1 rounded text-[11px] font-mono whitespace-nowrap cursor-pointer ${
                                mediaOpinionIdx === idx
                                  ? "bg-[#2F7DCD] text-white font-semibold"
                                  : "bg-[#F5F6F8] text-[#999999]"
                              }`}
                            >
                              {s.slot}
                            </button>
                          ))}
                        </div>
                        <div className="space-y-2">
                          {WECOM_MEDIA_OPINION_SLOTS[mediaOpinionIdx].items.slice(0, 5).map((op, i) => (
                            <div key={i} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[12px]">
                                <span className="text-[#191919] truncate">{op.title.slice(0, 20)}</span>
                                <div className="flex items-center gap-1.5 shrink-0 font-mono">
                                  <span className="px-1.5 py-0.5 rounded bg-[#F5F6F8] text-[#555555] text-[10.5px]">
                                    {op.count}篇
                                  </span>
                                  <span className="text-[#2F7DCD] font-bold text-[12px] w-9 text-right">
                                    {op.pct}%
                                  </span>
                                </div>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#F0F2F5] overflow-hidden">
                                <div
                                  style={{ width: `${op.pct}%` }}
                                  className="h-full rounded-full bg-[#2F7DCD]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 网民观点（最多 5 条可见，超出滚动展示） */}
                      <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                        <div className="text-[13px] font-semibold text-[#191919] mb-2.5">网民观点</div>
                        <div className="flex gap-2 mb-2.5 overflow-x-auto">
                          {WECOM_NETIZEN_OPINION_SLOTS.map((s, idx) => (
                            <button
                              key={s.slot}
                              type="button"
                              onClick={() => setNetizenOpinionIdx(idx)}
                              className={`px-2.5 py-1 rounded text-[11px] font-mono whitespace-nowrap cursor-pointer ${
                                netizenOpinionIdx === idx
                                  ? "bg-[#2F7DCD] text-white font-semibold"
                                  : "bg-[#F5F6F8] text-[#999999]"
                              }`}
                            >
                              {s.slot}
                            </button>
                          ))}
                        </div>
                        <div className="space-y-2 max-h-[215px] overflow-y-auto pr-1">
                          {WECOM_NETIZEN_OPINION_SLOTS[netizenOpinionIdx].items.map((op, i) => (
                            <div key={i} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[12px]">
                                <span className="text-[#191919] truncate">{op.title.slice(0, 20)}</span>
                                <div className="flex items-center gap-1.5 shrink-0 font-mono">
                                  <span className="px-1.5 py-0.5 rounded bg-[#F5F6F8] text-[#555555] text-[10.5px]">
                                    {op.count}条
                                  </span>
                                  <span className="text-[#07C160] font-bold text-[12px] w-9 text-right">
                                    {op.pct}%
                                  </span>
                                </div>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#F0F2F5] overflow-hidden">
                                <div
                                  style={{ width: `${op.pct}%` }}
                                  className="h-full rounded-full bg-[#07C160]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 评论分布分析 */}
                      <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                        <div className="text-[13px] font-semibold text-[#191919] mb-2.5">评论分布分析</div>
                        <div className="space-y-2">
                          {[
                            { platform: "微博", count: 1420, pct: 39 },
                            { platform: "抖音", count: 1095, pct: 30 },
                            { platform: "今日头条", count: 658, pct: 18 },
                            { platform: "小红书", count: 472, pct: 13 },
                          ].map((row) => (
                            <div key={row.platform} className="space-y-1">
                              <div className="flex items-center justify-between text-[12px]">
                                <span className="text-[#191919]">{row.platform}</span>
                                <span className="font-mono text-[#555555]">
                                  {row.count.toLocaleString()}条 · <b className="text-[#2F7DCD]">{row.pct}%</b>
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#F0F2F5] overflow-hidden">
                                <div style={{ width: `${row.pct}%` }} className="h-full rounded-full bg-[#2F7DCD]" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 评论情感分析 */}
                      <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                        <div className="text-[13px] font-semibold text-[#191919] mb-2.5">评论情感分析</div>
                        <div className="h-2.5 rounded-full overflow-hidden flex mb-2.5">
                          <div className="bg-[#07C160]" style={{ width: "26%" }} />
                          <div className="bg-[#94A3B8]" style={{ width: "42%" }} />
                          <div className="bg-[#FA5151]" style={{ width: "32%" }} />
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          {[
                            { label: "积极", pct: "26%", color: "text-[#07C160]", bg: "bg-[#E8F8EF]" },
                            { label: "中立", pct: "42%", color: "text-[#555555]", bg: "bg-[#F5F6F8]" },
                            { label: "消极", pct: "32%", color: "text-[#FA5151]", bg: "bg-[#FFF1F0]" },
                          ].map((item) => (
                            <div key={item.label} className={`rounded-md py-2 ${item.bg}`}>
                              <div className="text-[11px] text-[#666666]">{item.label}</div>
                              <div className={`text-[14px] font-bold font-mono mt-0.5 ${item.color}`}>{item.pct}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 转发量排名分析（无副标题说明、无序号） */}
                      <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                        <div className="text-[13px] font-semibold text-[#191919] mb-2.5">转发量排名分析</div>
                        <div className="space-y-2.5">
                          {WECOM_REPOST_RANK.map((item, idx) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[12px]">
                                <span className="text-[#191919] truncate">{item.title}</span>
                                <span className="font-mono font-semibold text-[#2F7DCD] shrink-0">
                                  {item.reposts.toLocaleString()}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#F0F2F5] overflow-hidden">
                                <div
                                  style={{ width: `${Math.round((item.reposts / WECOM_REPOST_RANK[0].reposts) * 100)}%` }}
                                  className="h-full rounded-full bg-[#60A5FA]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* 热榜分布（非全网热榜分布，无共XX条上榜记录） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                    <div className="text-[13px] font-semibold text-[#191919] mb-2.5">热榜分布</div>
                    <div className="divide-y divide-[#F0F2F5]">
                      {WECOM_HOT_LIST.map((hb) => (
                        <div key={hb.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-[#191919]">{hb.platform}</span>
                            <div className="flex items-center gap-1.5 text-[10.5px]">
                              <span className="px-1.5 py-0.5 rounded bg-[#EBF4FF] text-[#2F7DCD] font-medium">
                                {hb.peakRank}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-[#FFF1F0] text-[#FA5151] font-medium inline-flex items-center gap-0.5">
                                <Flame className="w-3 h-3" />
                                {hb.peakHeat}
                              </span>
                            </div>
                          </div>
                          <div className="text-[12.5px] text-[#333333] leading-snug">{hb.title}</div>
                          <div className="space-y-0.5 text-[10.5px] text-[#888888] font-mono">
                            <div className="flex items-center justify-between gap-2">
                              <span>上榜时间：{hb.onTime}</span>
                              <span>在榜时长：{hb.duration}</span>
                            </div>
                            <div>下榜时间：{hb.offTime}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 热词分析（非全网热词分析排名，无汇总条与底部提示） */}
                  <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                    <div className="text-[13px] font-semibold text-[#191919] mb-2.5">热词分析</div>
                    <div className="flex flex-wrap gap-1.5">
                      {WECOM_HOT_WORDS.map((word, idx) => (
                        <span
                          key={word}
                          className={`px-2.5 py-1 rounded-full text-[12px] border ${
                            idx < 3
                              ? "bg-[#EBF4FF] text-[#2F7DCD] border-[#C8E1FF] font-semibold"
                              : "bg-[#F8F9FB] text-[#555555] border-[#EAECEF]"
                          }`}
                        >
                          {word}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------- TAB 2: 全部信息（移动端原生交互：胶囊搜索 + 底部筛选抽屉 + 批量管理模式） ---------- */}
              {detailSubTab === "all-info" && (
                <div className="bg-white">
                  {/* 移动端顶部搜索 + 筛选 + 管理栏 */}
                  <div className="px-3 pt-2.5 pb-2 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0 h-9 px-3 rounded-full bg-[#F2F3F5] flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                        <input
                          type="text"
                          value={allInfoSearchDraft}
                          onChange={(e) => setAllInfoSearchDraft(e.target.value)}
                          placeholder="搜索标题、作者或来源"
                          className="flex-1 min-w-0 bg-transparent text-[13px] text-[#191919] placeholder:text-[#999999] outline-none"
                        />
                        {allInfoSearchDraft && (
                          <button
                            type="button"
                            onClick={() => setAllInfoSearchDraft("")}
                            className="w-4 h-4 rounded-full bg-[#CCCCCC] text-white flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="清空搜索"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAllInfoFilterSheetOpen(true)}
                        className={`h-9 px-2.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                          activeAllInfoFilterCount > 0
                            ? "bg-[#EBF4FF] text-[#2F7DCD]"
                            : "bg-[#F2F3F5] text-[#555555]"
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>筛选</span>
                        {activeAllInfoFilterCount > 0 && (
                          <span className="min-w-[15px] h-[15px] px-1 rounded-full bg-[#2F7DCD] text-white text-[10px] font-bold flex items-center justify-center">
                            {activeAllInfoFilterCount}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* 单手一键情感快筛胶囊 */}
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {(
                        [
                          { key: "all", label: "全部" },
                          { key: "negative", label: "负面" },
                          { key: "neutral", label: "中性" },
                          { key: "positive", label: "正面" },
                        ] as const
                      ).map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => setDetailSentiment(s.key)}
                          className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                            detailSentiment === s.key
                              ? "bg-[#2F7DCD] text-white"
                              : "bg-[#F5F6F8] text-[#666666]"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 信息列表：仅保留每条数据之间的分隔线 */}
                  <div className="px-3 divide-y divide-[#F0F2F5]">
                    {filteredWecomArticles.length === 0 ? (
                      <div className="py-12 text-center text-[12.5px] text-[#999999]">
                        暂无匹配信息
                      </div>
                    ) : (
                      filteredWecomArticles.map((art) => {
                        const checked = selectedArticleIds.includes(art.id);
                        const expanded = expandedArticleId === art.id;
                        const tonalBadge =
                          art.tonal === "negative"
                            ? "text-[#FA5151] bg-[#FFF1F0]"
                            : art.tonal === "positive"
                              ? "text-[#07C160] bg-[#E8F8EF]"
                              : "text-[#2F7DCD] bg-[#EBF4FF]";
                        const tonalLabel =
                          art.tonal === "negative" ? "负" : art.tonal === "positive" ? "正" : "中";
                        return (
                          <div
                            key={art.id}
                            onClick={() => {
                              if (isAllInfoBatchMode) {
                                setSelectedArticleIds((prev) =>
                                  prev.includes(art.id)
                                    ? prev.filter((id) => id !== art.id)
                                    : [...prev, art.id]
                                );
                              } else {
                                setExpandedArticleId(expanded ? null : art.id);
                              }
                            }}
                            className="py-3 flex items-start gap-2.5 cursor-pointer active:bg-[#FAFBFD]"
                          >
                            {isAllInfoBatchMode && (
                              <span
                                className={`w-5 h-5 mt-0.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                  checked
                                    ? "bg-[#2F7DCD] border-[#2F7DCD] text-white"
                                    : "border-[#CCCCCC] bg-white"
                                }`}
                              >
                                {checked && <Check className="w-3 h-3 stroke-[3]" />}
                              </span>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start gap-1.5">
                                <span className={`text-[10.5px] px-1.5 py-0.5 rounded shrink-0 mt-0.5 font-medium ${tonalBadge}`}>
                                  {tonalLabel}
                                </span>
                                <div className="text-[13.5px] font-medium text-[#191919] leading-snug">
                                  {art.title}
                                </div>
                              </div>
                              {expanded && !isAllInfoBatchMode && (
                                <p className="mt-2 text-[12px] text-[#666666] leading-relaxed bg-[#F7F8FA] p-2.5 rounded-lg">
                                  {art.snippet}
                                </p>
                              )}
                              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#999999]">
                                <span className="truncate">{art.publisher || art.sourceTag}</span>
                                <span className="font-mono shrink-0">{art.timestamp}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* 移动端批量管理底部浮层操作条（修改调性 & 批量删除仅选中数据可操作） */}
                  {isAllInfoBatchMode && (
                    <div className="sticky bottom-0 left-0 right-0 bg-white border-t border-[#EAECEF] px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] z-20">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedArticleIds(
                            selectedArticleIds.length === filteredWecomArticles.length
                              ? []
                              : filteredWecomArticles.map((a) => a.id)
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-[12.5px] text-[#333333] cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            filteredWecomArticles.length > 0 &&
                            selectedArticleIds.length === filteredWecomArticles.length
                              ? "bg-[#2F7DCD] border-[#2F7DCD] text-white"
                              : "border-[#CCCCCC]"
                          }`}
                        >
                          {filteredWecomArticles.length > 0 &&
                            selectedArticleIds.length === filteredWecomArticles.length && (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                        </span>
                        <span>全选({selectedArticleIds.length})</span>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={selectedArticleIds.length === 0}
                          onClick={() => {
                            if (selectedArticleIds.length === 0) return;
                            setIsTonalMenuOpen(true);
                          }}
                          className={`h-8 px-3.5 rounded-full text-[12px] font-medium ${
                            selectedArticleIds.length === 0
                              ? "bg-[#F2F3F5] text-[#BDBDBD] cursor-not-allowed"
                              : "bg-[#EBF4FF] text-[#2F7DCD] cursor-pointer active:opacity-80"
                          }`}
                        >
                          修改调性
                        </button>
                        <button
                          type="button"
                          disabled={selectedArticleIds.length === 0}
                          onClick={handleWecomBatchDelete}
                          className={`h-8 px-3.5 rounded-full text-[12px] font-medium ${
                            selectedArticleIds.length === 0
                              ? "bg-[#F2F3F5] text-[#BDBDBD] cursor-not-allowed"
                              : "bg-[#FA5151] text-white cursor-pointer active:opacity-80"
                          }`}
                        >
                          批量删除
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 移动端底部 ActionSheet：修改调性 */}
                  {isTonalMenuOpen && selectedArticleIds.length > 0 && (
                    <div
                      onClick={() => setIsTonalMenuOpen(false)}
                      className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center"
                    >
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-[398px] bg-[#F5F5F7] rounded-t-2xl overflow-hidden"
                      >
                        <div className="bg-white divide-y divide-[#F0F2F5]">
                          <div className="py-2.5 text-center text-[11.5px] text-[#999999]">
                            将已选 {selectedArticleIds.length} 条数据调性修改为
                          </div>
                          {(
                            [
                              { value: "positive", label: "正面" },
                              { value: "neutral", label: "中性" },
                              { value: "negative", label: "负面" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleWecomBatchTonal(opt.value)}
                              className="w-full py-3.5 text-center text-[15px] font-medium text-[#191919] active:bg-[#F5F6F8] cursor-pointer"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsTonalMenuOpen(false)}
                          className="w-full mt-2 py-3.5 bg-white text-center text-[15px] font-medium text-[#666666] active:bg-[#F5F6F8] cursor-pointer"
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* ---------- TAB 3: 评论信息（移动端原生交互：胶囊搜索 + 底部筛选半屏抽屉） ---------- */}
              {detailSubTab === "comments" && (
                <div className="bg-white">
                  {/* 移动端顶部搜索 + 筛选按钮 */}
                  <div className="px-3 pt-2.5 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0 h-9 px-3 rounded-full bg-[#F2F3F5] flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                        <input
                          type="text"
                          value={cmtContentDraft}
                          onChange={(e) => setCmtContentDraft(e.target.value)}
                          placeholder="搜索评论内容、作者或来源"
                          className="flex-1 min-w-0 bg-transparent text-[13px] text-[#191919] placeholder:text-[#999999] outline-none"
                        />
                        {cmtContentDraft && (
                          <button
                            type="button"
                            onClick={() => setCmtContentDraft("")}
                            className="w-4 h-4 rounded-full bg-[#CCCCCC] text-white flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="清空搜索"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCmtFilterSheetOpen(true)}
                        className={`h-9 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                          activeCmtFilterCount > 0
                            ? "bg-[#EBF4FF] text-[#2F7DCD]"
                            : "bg-[#F2F3F5] text-[#555555]"
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>筛选</span>
                        {activeCmtFilterCount > 0 && (
                          <span className="min-w-[15px] h-[15px] px-1 rounded-full bg-[#2F7DCD] text-white text-[10px] font-bold flex items-center justify-center">
                            {activeCmtFilterCount}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 评论列表：移动端清晰信息层级，仅保留数据间分隔线 */}
                  <div className="px-3 divide-y divide-[#F0F2F5]">
                    {filteredWecomComments.length === 0 ? (
                      <div className="py-12 text-center text-[12.5px] text-[#999999]">
                        <MessageCircle className="w-8 h-8 mx-auto mb-2 text-[#CCCCCC]" />
                        暂无匹配的评论信息
                      </div>
                    ) : (
                      filteredWecomComments.map((cmt) => {
                        const badgeCls =
                          cmt.sentiment === "negative"
                            ? "text-[#FA5151] bg-[#FFF1F0]"
                            : cmt.sentiment === "positive"
                              ? "text-[#07C160] bg-[#E8F8EF]"
                              : "text-[#2F7DCD] bg-[#EBF4FF]";
                        const label =
                          cmt.sentiment === "negative"
                            ? "负面"
                            : cmt.sentiment === "positive"
                              ? "正面"
                              : "中性";
                        return (
                          <div key={cmt.id} className="py-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 h-6 rounded-full bg-[#EBF4FF] text-[#2F7DCD] text-[11px] font-bold flex items-center justify-center shrink-0">
                                  {cmt.author.slice(0, 1)}
                                </span>
                                <span className="text-[12.5px] font-semibold text-[#191919] truncate">
                                  {cmt.author}
                                </span>
                                <span className="text-[11px] text-[#999999] shrink-0">
                                  {cmt.platform}
                                </span>
                              </div>
                              <span className={`text-[10.5px] px-1.5 py-0.5 rounded font-medium shrink-0 ${badgeCls}`}>
                                {label}
                              </span>
                            </div>
                            <p className="text-[13px] text-[#333333] leading-relaxed pl-8">
                              {cmt.content}
                            </p>
                            <div className="pl-8 flex items-center justify-between gap-2 text-[11px]">
                              {cmt.opinionMatched && cmt.opinionLabel ? (
                                <span className="px-2 py-0.5 rounded-full bg-[#F2F7FF] text-[#2F7DCD] truncate">
                                  #{cmt.opinionLabel}
                                </span>
                              ) : (
                                <span />
                              )}
                              <span className="font-mono text-[#999999] shrink-0">{cmt.time}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========== VIEW 8: WORK ORDER DETAIL ========== */}
          {subPage.type === "order-detail" && activeOrderDetail && (
            <div className="p-3 pb-24 space-y-3">
              <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[12px] font-mono text-[#888888]">
                    {activeOrderDetail.id}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded border font-medium ${
                      getWorkOrderStatusMeta(activeOrderDetail.status).cls
                    }`}
                  >
                    {getWorkOrderStatusMeta(activeOrderDetail.status).label}
                  </span>
                </div>
                <h2 className="text-[15.5px] font-bold text-[#191919] leading-snug">
                  {activeOrderDetail.title}
                </h2>
                <p className="mt-2 text-[12.5px] text-[#666666] leading-relaxed">
                  {activeOrderDetail.description}
                </p>
              </div>

              <div className="bg-white rounded-lg border border-[#EAECEF] divide-y divide-[#F0F2F5] text-[13px]">
                <div className="px-3.5 py-2.5 flex justify-between">
                  <span className="text-[#888888]">关联客户</span>
                  <span className="text-[#191919] font-medium">{activeOrderDetail.customerName}</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between">
                  <span className="text-[#888888]">所属行业</span>
                  <span className="text-[#191919]">{activeOrderDetail.industry}</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between">
                  <span className="text-[#888888]">监测周期</span>
                  <span className="text-[#191919] font-mono">
                    {activeOrderDetail.startDate} ~ {activeOrderDetail.endDate}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between">
                  <span className="text-[#888888]">对接专家</span>
                  <span className="text-[#2F7DCD] font-medium">{activeOrderDetail.expertName}</span>
                </div>
              </div>

              {/* Timeline */}
              <div className="bg-white rounded-lg border border-[#EAECEF] p-3.5">
                <div className="text-[13px] font-semibold text-[#191919] mb-3">处理进度</div>
                <div className="space-y-3.5">
                  {activeOrderDetail.timeline.map((step, idx) => (
                    <div key={idx} className="flex gap-3 relative">
                      <div className="flex flex-col items-center">
                        {step.done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#07C160] shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-4 h-4 text-[#CCCCCC] shrink-0 mt-0.5" />
                        )}
                        {idx < activeOrderDetail.timeline.length - 1 && (
                          <div
                            className={`w-px flex-1 mt-1 ${
                              step.done ? "bg-[#07C160]/40" : "bg-[#E5E5E5]"
                            }`}
                          />
                        )}
                      </div>
                      <div className="pb-1 flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[13px] font-medium ${
                              step.done ? "text-[#191919]" : "text-[#999999]"
                            }`}
                          >
                            {step.label}
                          </span>
                          <span className="text-[11px] font-mono text-[#999999] shrink-0">
                            {step.time}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#777777] mt-0.5">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {activeOrderDetail.status === "completed" && activeOrderDetail.linkedTopicId && (
                <button
                  type="button"
                  onClick={() => {
                    const target = topics.find((t) => t.id === activeOrderDetail.linkedTopicId) || topics[0];
                    if (target) {
                      setDetailSentiment("all");
                      setSubPage({ type: "topic-detail", topicId: target.id });
                    }
                  }}
                  className="w-full h-11 rounded-lg bg-[#2F7DCD] text-white text-[14.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>查看关联话题汇总数据</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar on Topic Detail */}
        {subPage.type === "topic-detail" && activeTopicDetail && (
          <div className="bg-white border-t border-[#E5E5E5] px-3 py-2.5 flex items-center gap-2.5 shrink-0 z-20">
            <button
              type="button"
              onClick={handleCopyBriefing}
              className="flex-1 h-10 rounded-lg bg-[#2F7DCD] active:bg-[#2567AA] text-white text-[13.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>复制企微汇报简报</span>
            </button>
            <button
              type="button"
              onClick={() => openEditTopic(activeTopicDetail)}
              className="h-10 px-4 rounded-lg bg-[#F2F4F7] active:bg-[#E5E8EE] text-[#333333] text-[13.5px] font-medium flex items-center justify-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>修改</span>
            </button>
          </div>
        )}

        {/* Floating Action Button (+) on List View — matching Image 2 */}
        {subPage.type === "list" && (
          <button
            type="button"
            onClick={() => setSubPage({ type: "create-choice" })}
            title="创建话题"
            className="absolute right-4 bottom-5 w-12 h-12 rounded-full bg-[#1890FF] hover:bg-[#1677FF] active:scale-95 text-white shadow-[0_4px_14px_rgba(24,144,255,0.45)] flex items-center justify-center transition-transform cursor-pointer z-20"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        )}

        {/* WeUI Toast Overlay */}
        {weuiToast && (
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center pointer-events-none z-50 px-6">
            <div className="bg-[#191919]/85 text-white text-[13px] px-4 py-2.5 rounded-lg shadow-lg text-center max-w-[260px]">
              {weuiToast}
            </div>
          </div>
        )}

        {/* 手机框内底部半屏筛选抽屉：全部信息 */}
        {isAllInfoFilterSheetOpen && (
          <div
            onClick={() => setIsAllInfoFilterSheetOpen(false)}
            className="absolute inset-0 bg-black/45 z-50 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white rounded-t-2xl p-4 space-y-4 max-h-[82%] overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold text-[#191919]">筛选与排序</span>
                <button
                  type="button"
                  onClick={() => setIsAllInfoFilterSheetOpen(false)}
                  className="p-1 text-[#999999] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2">
                <div className="text-[12.5px] font-semibold text-[#555555]">情感属性</div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { key: "all", label: "全部" },
                      { key: "positive", label: "正面" },
                      { key: "neutral", label: "中性" },
                      { key: "negative", label: "负面" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setDetailSentiment(opt.key)}
                      className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                        detailSentiment === opt.key
                          ? "bg-[#EBF4FF] text-[#2F7DCD] border border-[#2F7DCD]"
                          : "bg-[#F5F6F8] text-[#555555]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-[12.5px] font-semibold text-[#555555]">排序规则</div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: "latest", label: "最新发布" },
                      { value: "earliest", label: "最早发布" },
                      { value: "reposts", label: "转发数降序" },
                      { value: "likes", label: "点赞数降序" },
                      { value: "comments", label: "评论数降序" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAllInfoSort(opt.value)}
                      className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                        allInfoSort === opt.value
                          ? "bg-[#EBF4FF] text-[#2F7DCD] border border-[#2F7DCD]"
                          : "bg-[#F5F6F8] text-[#555555]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDetailSentiment("all");
                    setAllInfoSort("latest");
                  }}
                  className="h-10 rounded-full border border-[#D8DCE3] text-[#555555] text-[14px] font-medium cursor-pointer"
                >
                  重置
                </button>
                <button
                  type="button"
                  onClick={() => setIsAllInfoFilterSheetOpen(false)}
                  className="h-10 rounded-full bg-[#2F7DCD] text-white text-[14px] font-semibold cursor-pointer"
                >
                  确定
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 手机框内底部半屏筛选抽屉：评论信息 */}
        {isCmtFilterSheetOpen && (
          <div
            onClick={() => setIsCmtFilterSheetOpen(false)}
            className="absolute inset-0 bg-black/45 z-50 flex items-end justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white rounded-t-2xl p-4 space-y-4 max-h-[82%] overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold text-[#191919]">评论筛选</span>
                <button
                  type="button"
                  onClick={() => setIsCmtFilterSheetOpen(false)}
                  className="p-1 text-[#999999] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-[12.5px] font-semibold text-[#555555]">情感属性</div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { key: "all", label: "全部" },
                      { key: "positive", label: "正面" },
                      { key: "neutral", label: "中性" },
                      { key: "negative", label: "负面" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setCmtSentiment(opt.key)}
                      className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                        cmtSentiment === opt.key
                          ? "bg-[#EBF4FF] text-[#2F7DCD] border border-[#2F7DCD]"
                          : "bg-[#F5F6F8] text-[#555555]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[12.5px] font-semibold text-[#555555]">观点匹配</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "all", label: "全部" },
                      { key: "matched", label: "匹配" },
                      { key: "unmatched", label: "未匹配" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setCmtOpinionMatch(opt.key)}
                      className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                        cmtOpinionMatch === opt.key
                          ? "bg-[#EBF4FF] text-[#2F7DCD] border border-[#2F7DCD]"
                          : "bg-[#F5F6F8] text-[#555555]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[12.5px] font-semibold text-[#555555]">来源平台</div>
                <div className="flex flex-wrap gap-2">
                  {["全部", "新浪微博", "抖音", "今日头条", "小红书", "微信公众号"].map((p) => {
                    const active = (p === "全部" && !cmtSourceDraft) || cmtSourceDraft === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCmtSourceDraft(p === "全部" ? "" : p)}
                        className={`px-3 h-7 rounded-full text-[12px] font-medium cursor-pointer ${
                          active
                            ? "bg-[#EBF4FF] text-[#2F7DCD] border border-[#2F7DCD]"
                            : "bg-[#F5F6F8] text-[#555555]"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[12.5px] font-semibold text-[#555555]">发布时间（精确到时分秒）</div>
                <div className="flex flex-col gap-2">
                  <input
                    type="datetime-local"
                    step="1"
                    value={cmtStartDateDraft}
                    onChange={(e) => setCmtStartDateDraft(e.target.value)}
                    aria-label="开始时间"
                    className="w-full h-9 px-2.5 rounded-lg bg-[#F5F6F8] text-[12px] font-mono outline-none"
                  />
                  <input
                    type="datetime-local"
                    step="1"
                    value={cmtEndDateDraft}
                    onChange={(e) => setCmtEndDateDraft(e.target.value)}
                    aria-label="结束时间"
                    className="w-full h-9 px-2.5 rounded-lg bg-[#F5F6F8] text-[12px] font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCmtSentiment("all");
                    setCmtOpinionMatch("all");
                    setCmtContentDraft("");
                    setCmtSourceDraft("");
                    setCmtStartDateDraft("");
                    setCmtEndDateDraft("");
                  }}
                  className="h-10 rounded-full border border-[#D8DCE3] text-[#555555] text-[14px] font-medium cursor-pointer"
                >
                  重置
                </button>
                <button
                  type="button"
                  onClick={() => setIsCmtFilterSheetOpen(false)}
                  className="h-10 rounded-full bg-[#2F7DCD] text-white text-[14px] font-semibold cursor-pointer"
                >
                  确定 ({filteredWecomComments.length})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 创建页：单组关键词数据预览弹窗 */}
        {previewingKeywordGroup && (
          <div
            className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center"
            onClick={() => setPreviewingKeywordGroup(null)}
          >
            <div
              className="w-full max-h-[78%] bg-white rounded-t-2xl flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-[#ECEEF2] flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <div className="text-[14px] font-bold text-[#191919] truncate">
                    关键词数据预览
                  </div>
                  <div className="text-[11px] text-[#2F7DCD] truncate mt-0.5">
                    词组：{previewingKeywordGroup}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewingKeywordGroup(null)}
                  className="p-1 text-[#999999] active:text-[#333333] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#F5F6F8]">
                {(() => {
                  const tokens = previewingKeywordGroup.split(/\s+/).filter(Boolean);
                  const matched = initialArticles.filter((a) =>
                    tokens.some((t) => a.title.includes(t) || a.content.includes(t))
                  );
                  const list = matched.length > 0 ? matched.slice(0, 8) : initialArticles.slice(0, 5);
                  return list.map((art) => (
                    <div key={art.id} className="bg-white rounded-lg border border-[#EAECEF] p-3 space-y-1.5">
                      <div className="text-[13px] font-medium text-[#191919] truncate">
                        {art.title}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#888888]">
                        <span className="truncate">
                          {art.source} · {art.author}
                        </span>
                        <span className="font-mono shrink-0">{art.publishTime.slice(5, 16)}</span>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        )}

        {/* 事件概述快照详情弹窗 */}
        {viewingOverviewSnapshot && (
          <div
            className="absolute inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            onClick={() => setViewingOverviewSnapshot(null)}
          >
            <div
              className="w-full max-w-[330px] max-h-[75%] bg-white rounded-xl overflow-hidden shadow-xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-[#ECEEF2] flex items-center justify-between gap-2 shrink-0">
                <div className="text-[14px] font-bold text-[#191919]">快照详情</div>
                <button
                  type="button"
                  onClick={() => setViewingOverviewSnapshot(null)}
                  className="text-[#999999] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto space-y-2.5">
                <div className="text-[11px] font-mono text-[#2F7DCD] inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{viewingOverviewSnapshot.savedAt}</span>
                </div>
                <div className="space-y-2 text-[12.5px] text-[#333333] leading-relaxed font-normal">
                  {viewingOverviewSnapshot.fullContent.split(/\n\s*\n/).map((para, i) => (
                    <p key={i} className="indent-[2em] text-justify">
                      {para}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 修改单条媒体首发弹窗（与微信H5一致，针对点击的那一条进行修改） */}
        {editingFirstReleaseIdx !== null && (
          <div
            className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center"
            onClick={() => setEditingFirstReleaseIdx(null)}
          >
            <div
              className="w-full max-h-[78%] bg-white rounded-t-2xl overflow-hidden shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-[#ECEEF2] flex items-center justify-between shrink-0">
                <span className="text-[14px] font-bold text-[#191919]">修改媒体首发</span>
                <button
                  type="button"
                  onClick={() => setEditingFirstReleaseIdx(null)}
                  className="text-[#999999] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 text-[13px]">
                <div className="space-y-1">
                  <label className="text-[12px] text-[#666666] font-medium">渠道类型</label>
                  <input
                    type="text"
                    value={firstReleaseDraft.channel}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, channel: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-[#E2E6EC] outline-none focus:border-[#2F7DCD]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#666666] font-medium">首发媒体/账号</label>
                  <input
                    type="text"
                    value={firstReleaseDraft.source}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, source: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-[#E2E6EC] outline-none focus:border-[#2F7DCD]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#666666] font-medium">首发标题</label>
                  <textarea
                    rows={2}
                    value={firstReleaseDraft.title}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, title: e.target.value }))}
                    className="w-full p-2.5 rounded-lg border border-[#E2E6EC] outline-none focus:border-[#2F7DCD] resize-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#666666] font-medium">发布时间</label>
                  <input
                    type="text"
                    value={firstReleaseDraft.time}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, time: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-[#E2E6EC] font-mono outline-none focus:border-[#2F7DCD]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingFirstReleaseIdx(null)}
                    className="h-10 rounded-full border border-[#D8DCE3] text-[#555555] text-[13.5px] font-medium cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!firstReleaseDraft.source.trim() || !firstReleaseDraft.title.trim()) {
                        triggerWeuiToast("请填写首发媒体与标题");
                        return;
                      }
                      setFirstReleases((prev) =>
                        prev.map((item, i) =>
                          i === editingFirstReleaseIdx ? { ...firstReleaseDraft } : item
                        )
                      );
                      setEditingFirstReleaseIdx(null);
                      triggerWeuiToast("已修改该条媒体首发信息");
                    }}
                    className="h-10 rounded-full bg-[#2F7DCD] text-white text-[13.5px] font-semibold cursor-pointer"
                  >
                    保存修改
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 一键汇总确认转为自建汇总弹窗 */}
        {showConvertConfirm && activeTopicDetail && (
          <div
            className="absolute inset-0 z-50 bg-black/45 flex items-center justify-center p-5"
            onClick={() => setShowConvertConfirm(false)}
          >
            <div
              className="w-full max-w-[300px] bg-white rounded-xl overflow-hidden shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 pt-5 pb-4 text-center space-y-2">
                <div className="text-[15px] font-bold text-[#191919]">确认转为话题汇总</div>
                <p className="text-[12.5px] text-[#666666] leading-relaxed">
                  确定将当前 AI 分析转为自建话题汇总吗？
                </p>
              </div>
              <div className="grid grid-cols-2 border-t border-[#ECEEF2] divide-x divide-[#ECEEF2] text-[14px]">
                <button
                  type="button"
                  onClick={() => setShowConvertConfirm(false)}
                  className="py-3 font-medium text-[#555555] active:bg-[#F5F6F8] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    persistTopics(
                      topics.map((t) =>
                        t.id === activeTopicDetail.id
                          ? { ...t, isPropagation: false, isExpert: false }
                          : t
                      )
                    );
                    setShowConvertConfirm(false);
                    triggerWeuiToast("已成功转为自建汇总");
                  }}
                  className="py-3 font-semibold text-[#2F7DCD] active:bg-[#EBF4FF] cursor-pointer"
                >
                  确认转化
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-screen max-h-screen w-full bg-[#F4F0E8] flex flex-col overflow-hidden">
      {/* Slim Portal Top Bar */}
      <header className="h-12 bg-gradient-to-r from-[#1E3A5F] via-[#1B3354] to-[#152842] border-b border-[#2F7DCD]/35 px-4 flex items-center justify-between gap-3 shrink-0 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[#93C5FD] text-xs font-medium transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回集成入口</span>
          </button>
          <div className="h-4 w-px bg-white/20" />
          <div className="flex items-center gap-2 min-w-0">
            <Briefcase className="w-4 h-4 text-[#60A5FA] shrink-0" />
            <span className="text-[13px] font-semibold truncate">
              企微 H5 · 销售话题助手（WeUI Work）
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Device frame toggle */}
          <div className="hidden sm:flex items-center bg-black/25 border border-white/15 rounded-md p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setFrameMode("phone")}
              className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer ${
                frameMode === "phone"
                  ? "bg-[#2F7DCD] text-white font-semibold"
                  : "text-blue-100/80 hover:text-white"
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>手机框</span>
            </button>
            <button
              type="button"
              onClick={() => setFrameMode("centered")}
              className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer ${
                frameMode === "centered"
                  ? "bg-[#2F7DCD] text-white font-semibold"
                  : "text-blue-100/80 hover:text-white"
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              <span>居中防变形视图</span>
            </button>
          </div>

          <div className="hidden md:block h-4 w-px bg-white/20" />

          <button
            type="button"
            onClick={() => navigate("/h5")}
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-blue-100 text-xs transition-colors cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>H5 预警</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/topics")}
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-blue-100 text-xs transition-colors cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>V8 PC 端</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/mt")}
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-blue-100 text-xs transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>MT 管理端</span>
          </button>
        </div>
      </header>

      {/* Main Preview Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-auto">
        {frameMode === "phone" ? (
          <div className="w-[398px] h-[min(852px,calc(100vh-80px))] bg-[#1F1A17] rounded-[42px] p-[10px] shadow-2xl border-[3px] border-[#3E352F] flex flex-col shrink-0">
            <div className="w-full h-full bg-white rounded-[32px] overflow-hidden relative flex flex-col">
              {renderMobileApp()}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[430px] h-full bg-white rounded-xl border border-[#DCE3EC] shadow-md overflow-hidden flex flex-col">
            {renderMobileApp()}
          </div>
        )}
      </div>
    </div>
  );
};
