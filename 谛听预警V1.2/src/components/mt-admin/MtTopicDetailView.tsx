import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Share2,
  FileText,
  Copy,
  Download,
  BarChart3,
  Globe,
  Clock,
  Flame,
  Search,
  RotateCcw,
  Trash2,
  Camera,
  Eye,
  X,
  Loader2,
  MessageSquarePlus,
  Activity,
  Pencil,
  HelpCircle,
  PlusSquare,
  Upload,
  SlidersHorizontal,
} from "lucide-react";
import { TopicImportExcelModal } from "../topic-details/TopicImportExcelModal";
import { SummarySection } from "../topic-details/SummarySection";
import { TimelineSection } from "../topic-details/TimelineSection";
import { MediaSection } from "../topic-details/MediaSection";
import { SentimentSection } from "../topic-details/SentimentSection";
import { HotspotSection } from "../topic-details/HotspotSection";
import { ReportThemeContext } from "../topic-details/TopicReportPrimitives";
import {
  MtTopicItem,
  MT_FIRST_RELEASES,
  INITIAL_MT_ARTICLES,
  MtTopicArticle,
} from "./mtMockData";

interface MtTopicDetailViewProps {
  topic: MtTopicItem;
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

const PLATFORM_CATS = ["全部", "APP", "社交媒体", "短视频", "长视频", "问政平台", "互动栏目", "纸媒", "网站", "电视直播", "广播直播"];
const MEDIA_STAGES = ["全部", "网站", "纸媒", "电视", "微博", "微信公众号", "互动栏目", "移动客户端", "视频"];
const MEDIA_ATTRS = ["全部", "政务发布", "新闻媒体", "商业媒体", "其他"];
const MEDIA_LEVELS = ["全部", "中央级", "部委级", "省级", "地市级", "区县级", "乡镇级"];
const RESULT_FILTERS = ["全部", "已删除", "未删除", "未知"];
const RULE_MATCH_OPTIONS = ["标题", "正文", "定位", "作者名称"];
const FISSION_FILTER_OPTIONS = ["全部", "裂变数据", "非裂变数据"] as const;

const COMMENT_COLLECT_SOURCES = [
  "抖音",
  "微博",
  "搜狐",
  "今日头条",
  "网易云",
  "新浪看点",
  "百度贴吧",
  "快手",
  "百家号",
  "微信",
  "哔哩哔哩",
];

const HEAT_COLLECT_SOURCES = [
  "今日头条",
  "网易云",
  "新浪看点",
  "搜狐",
  "百度贴吧",
  "哔哩哔哩",
  "微信",
  "抖音",
  "快手",
  "百家号",
  "新浪微博",
  "其他",
];

const DIRECT_COLLECT_SOURCES = ["抖音"];

const OVERVIEW_TEMPLATES = [
  {
    id: "tpl-v8-standard",
    name: "通用标准模版",
    build: (topic: MtTopicItem) =>
      `事件“${topic.name}”，截至 ${topic.operateTime}，全网共监测到相关信息 ${topic.dataCount.toLocaleString()} 条，其中 APP 756 条，社交媒体 484 条，短视频 26 条，长视频 4 条，互动栏目 2 条，纸媒 3 条，网站 184 条。\n\n从传播脉络来看，事件首发于地方主流媒体及短视频平台，随后多平台迅速跟进扩散，整体舆情走势平稳可控。`,
  },
  {
    id: "tpl-v8-brief",
    name: "精简快报模版",
    build: (topic: MtTopicItem) =>
      `在 ${topic.startTime} 至 ${topic.endTime} 期间，事件“${topic.name}”全网共监测到相关信息 ${topic.dataCount.toLocaleString()} 条，涉及来源平台 12 个，热门传播媒体为抖音，当前状态为「${topic.status}」。`,
  },
];

const MT_COMMENT_GROUPS = [
  {
    id: "cg-1",
    articleTitle: "河南一小女孩肖像画险被当废品卖掉，诊所医生一眼看中捡回，成功归还画作主人",
    platform: "抖音",
    publishTime: "2026-11-22 10:12:30",
    comments: [
      { id: "cm-1", tonal: "正" as const, matched: true, opinion: "为细心善良的肖医生点赞", author: "豫南微风", text: "幸好遇到肖医生这么细心又有温度的好人，画里的童年记忆得以完整保存！", platform: "抖音", ip: "河南", likes: 1246, time: "2026-11-22 12:04:11" },
      { id: "cm-3", tonal: "中" as const, matched: true, opinion: "期待早日认领画像", author: "北平听雪", text: "希望画中女孩早点看到视频去把画像领回家。", platform: "抖音", ip: "北京", likes: 215, time: "2026-11-22 16:12:55" },
    ],
  },
  {
    id: "cg-2",
    articleTitle: "大河报评：一幅肖像画的意义远大于画框本身的价值",
    platform: "新浪微博",
    publishTime: "2026-11-22 13:20:00",
    comments: [
      { id: "cm-2", tonal: "正" as const, matched: true, opinion: "画的意义大于价值", author: "长安观察员", text: "一幅画承载着十一年前的时光，画的意义确实远大于画框本身的价值。", platform: "新浪微博", ip: "陕西", likes: 682, time: "2026-11-22 14:38:02" },
      { id: "cm-4", tonal: "负" as const, matched: true, opinion: "质疑画室清退流程", author: "江南烟雨", text: "画室闭店清货前应该提前通知老学员来取画，直接当废品处理太草率了。", platform: "新浪微博", ip: "江苏", likes: 94, time: "2026-11-23 09:20:30" },
      { id: "cm-5", tonal: "正" as const, matched: false, opinion: "", author: "齐鲁行者", text: "路过点个赞，人间自有真情在。", platform: "新浪微博", ip: "山东", likes: 53, time: "2026-11-23 11:05:18" },
    ],
  },
];

const MT_SNAPSHOTS = [
  { id: "sp-1", time: "2026-12-02 15:00:00", total: 1459, neg: 86, comments: 328, note: "自动定时快照" },
  { id: "sp-2", time: "2026-12-01 18:00:00", total: 1340, neg: 79, comments: 294, note: "阶段复盘快照" },
  { id: "sp-3", time: "2026-11-28 12:00:00", total: 1120, neg: 68, comments: 241, note: "首次全量快照" },
];

const TREND_DATA = [
  { label: "11-21", total: 120, inc: 120 },
  { label: "11-22", total: 580, inc: 460 },
  { label: "11-23", total: 890, inc: 310 },
  { label: "11-24", total: 1120, inc: 230 },
  { label: "11-25", total: 1265, inc: 145 },
  { label: "11-26", total: 1340, inc: 75 },
  { label: "11-28", total: 1408, inc: 68 },
  { label: "12-02", total: 1459, inc: 51 },
];

const MT_MEDIA_MATRIX = [
  { label: "APP 客户端", count: 756, pct: 51.8, color: "#145bff" },
  { label: "社交媒体", count: 484, pct: 33.2, color: "#0fb4ab" },
  { label: "新闻网站", count: 184, pct: 12.6, color: "#7238f2" },
  { label: "短视频 / 长视频", count: 30, pct: 2.1, color: "#ff7d00" },
  { label: "纸媒 / 互动栏目", count: 5, pct: 0.3, color: "#8192b3" },
];

const MT_HOT_LIST = [
  { id: "hb-1", platform: "微博热搜榜", title: "#小女孩肖像画险被当废品卖掉#", onTime: "2026-11-22 10:15:00", offTime: "2026-11-22 16:35:00", duration: "6h20m", rank: "Top 3", heat: "148.2w+", ip: "河南-信阳市" },
  { id: "hb-2", platform: "抖音热点榜", title: "信阳诊所医生捡回11年前女孩肖像油画", onTime: "2026-11-22 11:00:00", offTime: "--", duration: "在榜中", rank: "Top 5", heat: "212.5w+", ip: "河南-信阳市" },
  { id: "hb-3", platform: "今日头条热榜", title: "画室闭店清货女孩画像险被卖废品 医生寻人", onTime: "2026-11-22 12:20:00", offTime: "2026-11-22 18:00:00", duration: "5h40m", rank: "Top 4", heat: "96.4w+", ip: "河南-郑州市" },
  { id: "hb-4", platform: "百度热搜榜", title: "女孩肖像画险被当废品卖掉牵出暖心故事", onTime: "2026-11-22 14:10:00", offTime: "2026-11-22 18:20:00", duration: "4h10m", rank: "Top 7", heat: "74.8w+", ip: "陕西-西安市" },
  { id: "hb-5", platform: "网易新闻榜", title: "大河报评：一幅肖像画的意义大于价值", onTime: "2026-11-22 15:00:00", offTime: "2026-11-22 18:30:00", duration: "3h30m", rank: "Top 9", heat: "52.1w+", ip: "河南-信阳市" },
];

const MT_KEY_MEDIA_LEVELS = [
  { label: "中央级媒体", count: 12, bg: "#FEE2E2", color: "#DC2626" },
  { label: "部委级媒体", count: 7, bg: "#FFEDD5", color: "#EA580C" },
  { label: "省级媒体", count: 34, bg: "#FEF3C7", color: "#D97706" },
  { label: "地市级媒体", count: 49, bg: "#DBEAFE", color: "#2563EB" },
  { label: "区县级媒体", count: 23, bg: "#E0E7FF", color: "#4F46E5" },
  { label: "乡镇级媒体", count: 9, bg: "#DCFCE7", color: "#16A34A" },
];

const MT_MEDIA_OPINION_SLOTS = [
  {
    slot: "11-23 00:00~12:00",
    items: [
      { title: "肯定基层医生善举传递城市温度", count: 38, pct: 35 },
      { title: "一幅肖像画承载的童年记忆弥足珍贵", count: 29, pct: 27 },
      { title: "呼吁画室闭店前完善学员作品通知机制", count: 22, pct: 20 },
      { title: "多地媒体接力寻人引发正向传播热潮", count: 12, pct: 11 },
      { title: "评论称暖心故事体现社会善意底色", count: 8, pct: 7 },
    ],
  },
  {
    slot: "11-22 12:00~24:00",
    items: [
      { title: "还原医生从废品车救回女孩画像经过", count: 44, pct: 42 },
      { title: "本地媒体联动社区线索协助寻找画中人", count: 31, pct: 30 },
      { title: "关注闭店画室遗留物品合规处置问题", count: 18, pct: 17 },
      { title: "业内建议建立艺培作品归档交付规范", count: 11, pct: 11 },
    ],
  },
];

const MT_NETIZEN_OPINION_SLOTS = [
  {
    slot: "11-23 00:00~12:00",
    items: [
      { title: "为细心善良的肖医生点赞致敬", count: 214, pct: 29 },
      { title: "期待画中女孩早日看到视频认领画像", count: 168, pct: 23 },
      { title: "质疑画室清货前未提前通知家长", count: 112, pct: 15 },
      { title: "感慨十一年前的童年记忆被温柔守护", count: 92, pct: 13 },
      { title: "分享自己小时候画作遗失的类似经历", count: 68, pct: 9 },
      { title: "建议当地媒体置顶寻人线索扩大传播", count: 46, pct: 6 },
      { title: "希望画室负责人出面说明清退流程", count: 35, pct: 5 },
    ],
  },
  {
    slot: "11-22 12:00~24:00",
    items: [
      { title: "直呼画面太暖心被平凡善意打动", count: 192, pct: 34 },
      { title: "转发扩散助力寻找画像中的女孩", count: 145, pct: 26 },
      { title: "讨论油画保存完好足见当年用心绘制", count: 98, pct: 17 },
      { title: "提醒培训机构停业应妥善交接物品", count: 76, pct: 14 },
      { title: "期待后续认领团聚的温暖大结局", count: 51, pct: 9 },
    ],
  },
];

const MT_REPOST_RANK = [
  { title: "河南一小女孩肖像画险被当废品卖掉，诊所医生一眼看中捡回", count: 4280 },
  { title: "大河报评：一幅肖像画的意义远大于画框本身的价值", count: 2960 },
  { title: "全网接力寻人！11年前女孩肖像油画在信阳等待主人认领", count: 1840 },
  { title: "闭店画室遗留学员作品该如何妥善处置引发行业思考", count: 1120 },
];

const MT_INITIAL_COMMENTS = [
  { id: "cm-1", tonal: "正" as const, matched: true, opinion: "为细心善良的肖医生点赞", text: "幸好遇到肖医生这么细心又有温度的好人，画里的童年记忆得以完整保存！", platform: "抖音", ip: "河南", likes: 1246, time: "2026-11-22 12:04:11" },
  { id: "cm-2", tonal: "正" as const, matched: true, opinion: "画的意义大于价值", text: "一幅画承载着十一年前的时光，画的意义确实远大于画框本身的价值。", platform: "新浪微博", ip: "陕西", likes: 682, time: "2026-11-22 14:38:02" },
  { id: "cm-3", tonal: "中" as const, matched: true, opinion: "期待早日认领画像", text: "希望画中女孩早点看到视频去把画像领回家。", platform: "搜狐APP", ip: "北京", likes: 215, time: "2026-11-22 16:12:55" },
  { id: "cm-4", tonal: "负" as const, matched: true, opinion: "质疑画室清退流程", text: "画室闭店清货前应该提前通知老学员来取画，直接当废品处理太草率了。", platform: "化龙巷论坛", ip: "江苏", likes: 94, time: "2026-11-23 09:20:30" },
  { id: "cm-5", tonal: "正" as const, matched: false, opinion: "", text: "路过点个赞，人间自有真情在。", platform: "今日头条", ip: "山东", likes: 53, time: "2026-11-23 11:05:18" },
];

const MT_HOT_WORDS = [
  "肖像画", "诊所医生", "信阳画室", "暖心故事", "童年记忆", "大河报", "废品装车", "寻人启事", "正能量", "油画",
];

const renderTwoLineDateTime = (timeStr: string) => {
  const parts = timeStr.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.35 }}>
        <span style={{ fontFamily: "monospace", fontWeight: 600, fontSize: 12.5, color: "var(--mt-text-title)" }}>
          {parts[0]}
        </span>
        <span style={{ fontFamily: "monospace", fontSize: 11.5, color: "var(--mt-text-muted)" }}>
          {parts[1]}
        </span>
      </div>
    );
  }
  return <span style={{ fontFamily: "monospace" }}>{timeStr}</span>;
};

export const MtTopicDetailView: React.FC<MtTopicDetailViewProps> = ({
  topic,
  onBack,
  onShowToast,
}) => {
  // 一级页签（传播分析 / 话题整理） + 二级页签（对齐参考 HTML）
  const [primaryTab, setPrimaryTab] = useState<"organize" | "propagation">("propagation");
  const [propSubTab, setPropSubTab] = useState<"overview" | "all-info" | "comments" | "entries" | "disposal">("overview");
  const [fissionFilter, setFissionFilter] = useState<"全部" | "裂变数据" | "非裂变数据">("全部");
  const [weiboPostType, setWeiboPostType] = useState<"全部" | "原创" | "转发">("全部");
  const [isCollectingComments, setIsCollectingComments] = useState(false);
  const [isFetchingHeat, setIsFetchingHeat] = useState(false);
  const [mtFirstReleases, setMtFirstReleases] = useState(() => MT_FIRST_RELEASES.map((x) => ({ ...x })));
  const [editingFirstReleaseId, setEditingFirstReleaseId] = useState<string | null>(null);
  const [firstReleaseDraft, setFirstReleaseDraft] = useState({
    platform: "",
    category: "",
    author: "",
    title: "",
    time: "",
  });
  const [activeOrgAnchor, setActiveOrgAnchor] = useState("org-info");
  const [activePropAnchor, setActivePropAnchor] = useState("summary");

  // 补充数据：添加数据弹窗（图5） + 导入数据弹窗 + 查看说明浮层（图4）
  const [isAddDataOpen, setIsAddDataOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showSupplementHelp, setShowSupplementHelp] = useState(false);
  const [showOverviewHelp, setShowOverviewHelp] = useState(false);
  const [addDataForm, setAddDataForm] = useState({
    url: "",
    title: "",
    author: "",
    publishTime: "",
    source: "",
    content: "",
    mediaStage: "",
    mediaCategory: "",
    mediaAttribute: "",
    mediaLevel: "",
  });

  // 事件概述模版配置（参照 V8）
  const [activeOverviewTplId, setActiveOverviewTplId] = useState(OVERVIEW_TEMPLATES[0].id);
  const [customOverviewText, setCustomOverviewText] = useState<string | null>(null);
  const [isOverviewTplOpen, setIsOverviewTplOpen] = useState(false);
  const [overviewDraft, setOverviewDraft] = useState("");

  // 定时汇总列表
  const [timedSummaryList, setTimedSummaryList] = useState([
    "2026-12-04 00:00:00（已完成）",
    "2026-12-04 06:00:00（已完成）",
    "2026-12-04 12:00:00（待执行）",
    "2026-12-04 18:00:00（待执行）",
  ]);

  // 采集评论 / 获取热度 / 数据直采 直采来源勾选与状态（参照图3）
  const [commentSelectedSources, setCommentSelectedSources] = useState<string[]>(["抖音"]);
  const [commentCollectStatus, setCommentCollectStatus] = useState<"未采集" | "采集中" | "已采集">("未采集");
  const [heatSelectedSources, setHeatSelectedSources] = useState<string[]>(["今日头条"]);
  const [heatCollectStatus, setHeatCollectStatus] = useState<"未采集" | "采集中" | "已采集">("未采集");
  const [directSelectedSources, setDirectSelectedSources] = useState<string[]>(["抖音"]);
  const [directCollectStatus, setDirectCollectStatus] = useState<"未采集" | "采集中" | "已采集">("未采集");

  const [chartMetric, setChartMetric] = useState<"total" | "inc" | "platformType">("total");
  const [chartGranularity, setChartGranularity] = useState<"day" | "hour" | "month">("day");
  const [mediaSlotIdx, setMediaSlotIdx] = useState(0);
  const [netizenSlotIdx, setNetizenSlotIdx] = useState(0);
  const [mtSnapshots, setMtSnapshots] = useState<
    { id: string; savedAt: string; excerpt: string; fullContent: string }[]
  >([]);
  const [viewingMtSnapshot, setViewingMtSnapshot] = useState<{
    id: string;
    savedAt: string;
    excerpt: string;
    fullContent: string;
  } | null>(null);

  // 话题整理 → 全部信息完整筛选状态（对齐 话题整理-全部信息.html）
  const [articles, setArticles] = useState<MtTopicArticle[]>(INITIAL_MT_ARTICLES);
  const [platformCat, setPlatformCat] = useState("全部");
  const [mediaStage, setMediaStage] = useState("全部");
  const [mediaAttr, setMediaAttr] = useState("全部");
  const [mediaLevel, setMediaLevel] = useState("全部");
  const [resultFilter, setResultFilter] = useState("未删除");
  const [ruleMatches, setRuleMatches] = useState<string[]>([]);
  const [reverseTitleRule, setReverseTitleRule] = useState(false);
  const [keywordSearch, setKeywordSearch] = useState("");
  const [authorSearch, setAuthorSearch] = useState("");
  const [sourceSearch, setSourceSearch] = useState("");
  const [excludeSearch, setExcludeSearch] = useState("");
  const [regionSearch, setRegionSearch] = useState("");
  const [allStartDate, setAllStartDate] = useState("");
  const [allEndDate, setAllEndDate] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isTonalOpen, setIsTonalOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<"latest" | "earliest">("latest");

  // 话题整理 → 数据整理 补充数据记录
  const [supplementList, setSupplementList] = useState([
    { id: "sup-1", url: "https://weibo.com/1642512402/O9x2k1a", title: "信阳诊所医生捡回11年前小女孩肖像画", platform: "新浪微博", status: "已入库", time: "2026-12-02 11:20:10" },
    { id: "sup-2", url: "https://www.toutiao.com/article/7441928310/", title: "大河报追踪信阳小女孩肖像画寻人记", platform: "今日头条", status: "已入库", time: "2026-12-02 13:45:02" },
  ]);

  // 评论信息筛选状态（与 V8 PC 端一致：情感属性 / 观点匹配 / 评论内容 / 来源 / 时间）
  const [cmtTonal, setCmtTonal] = useState<"all" | "正" | "中" | "负">("all");
  const [cmtMatch, setCmtMatch] = useState<"all" | "matched" | "unmatched">("all");
  const [cmtContent, setCmtContent] = useState("");
  const [cmtSource, setCmtSource] = useState("");
  const [cmtStart, setCmtStart] = useState("");
  const [cmtEnd, setCmtEnd] = useState("");
  const [cmtApplied, setCmtApplied] = useState({ content: "", source: "", start: "", end: "" });

  const filteredComments = useMemo(() => {
    return MT_INITIAL_COMMENTS.filter((cm) => {
      if (cmtTonal !== "all" && cm.tonal !== cmtTonal) return false;
      if (cmtMatch === "matched" && !cm.matched) return false;
      if (cmtMatch === "unmatched" && cm.matched) return false;
      if (cmtApplied.content && !cm.text.toLowerCase().includes(cmtApplied.content.toLowerCase())) return false;
      if (cmtApplied.source && !cm.platform.toLowerCase().includes(cmtApplied.source.toLowerCase())) return false;
      if (cmtApplied.start && cm.time.slice(0, 10) < cmtApplied.start) return false;
      if (cmtApplied.end && cm.time.slice(0, 10) > cmtApplied.end) return false;
      return true;
    });
  }, [cmtTonal, cmtMatch, cmtApplied]);

  const handleBatchTonal = (tonal: "正" | "中" | "负") => {
    if (selectedIds.length === 0) return;
    setArticles((prev) => prev.map((a) => (selectedIds.includes(a.id) ? { ...a, tonal } : a)));
    setIsTonalOpen(false);
    onShowToast(`已将 ${selectedIds.length} 条数据调性修改为「${tonal}」`);
  };

  const filteredArticles = useMemo(() => {
    const list = articles.filter((a) => {
      if (platformCat !== "全部" && a.platformCategory !== platformCat) return false;
      if (mediaAttr !== "全部" && a.mediaAttribute !== mediaAttr) return false;
      if (mediaLevel !== "全部" && a.mediaLevel !== mediaLevel) return false;
      if (resultFilter !== "全部" && a.status !== resultFilter) return false;
      if (fissionFilter === "裂变数据" && !a.isFission) return false;
      if (fissionFilter === "非裂变数据" && a.isFission) return false;
      if (weiboPostType === "原创" && !a.isOriginal) return false;
      if (weiboPostType === "转发" && a.isOriginal) return false;
      if (
        keywordSearch.trim() &&
        !`${a.title} ${a.snippet}`
          .toLowerCase()
          .includes(keywordSearch.trim().toLowerCase())
      ) {
        return false;
      }
      if (authorSearch.trim() && !a.author.toLowerCase().includes(authorSearch.trim().toLowerCase())) {
        return false;
      }
      if (sourceSearch.trim() && !a.platform.toLowerCase().includes(sourceSearch.trim().toLowerCase())) {
        return false;
      }
      if (
        excludeSearch.trim() &&
        `${a.title} ${a.snippet}`.toLowerCase().includes(excludeSearch.trim().toLowerCase())
      ) {
        return false;
      }
      if (allStartDate && a.publishTime.slice(0, 10) < allStartDate) return false;
      if (allEndDate && a.publishTime.slice(0, 10) > allEndDate) return false;
      return true;
    });
    return [...list].sort((a, b) =>
      sortOrder === "earliest"
        ? a.publishTime.localeCompare(b.publishTime)
        : b.publishTime.localeCompare(a.publishTime)
    );
  }, [
    articles,
    platformCat,
    mediaAttr,
    mediaLevel,
    resultFilter,
    fissionFilter,
    weiboPostType,
    keywordSearch,
    authorSearch,
    sourceSearch,
    excludeSearch,
    allStartDate,
    allEndDate,
    sortOrder,
  ]);

  const activeOverviewTpl =
    OVERVIEW_TEMPLATES.find((t) => t.id === activeOverviewTplId) || OVERVIEW_TEMPLATES[0];
  const overviewText = customOverviewText ?? activeOverviewTpl.build(topic);

  const handleSaveOverviewSnapshot = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const savedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const firstPara = (overviewText.split(/\n\s*\n/)[0] || overviewText).trim();
    const m = firstPara.match(
      /^[\s\S]*?(?:全网共监测到相关信息[\s\d,]+条|共扩散信息[\s\d,]+条|全网共监测信息[\s\d,]+条)/
    );
    const excerpt = m ? `${m[0]}。` : `${firstPara.slice(0, 80)}...`;
    setMtSnapshots((prev) => [
      { id: `mt-snap-${Date.now()}`, savedAt, excerpt, fullContent: overviewText },
      ...prev,
    ]);
    onShowToast("已保存当前事件概述快照");
  };

  const handleUrlBackfill = () => {
    const url = addDataForm.url.trim();
    if (!url) {
      onShowToast("请先输入来源网络地址");
      return;
    }
    const isDouyin = /douyin/i.test(url);
    const isWeibo = /weibo/i.test(url);
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const localDt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
    setAddDataForm((prev) => ({
      ...prev,
      title: prev.title || `【回填】${topic.name} 相关现场报道`,
      author: prev.author || (isDouyin ? "现场直击官方号" : isWeibo ? "热点观察员" : "主流媒体记者"),
      publishTime: prev.publishTime || localDt,
      source: prev.source || (isDouyin ? "抖音" : isWeibo ? "新浪微博" : "今日头条"),
      content:
        prev.content ||
        `根据来源地址 ${url} 自动解析回填的正文摘要：围绕「${topic.name}」的现场情况与最新进展，引发网友广泛关注与讨论。`,
      mediaStage: prev.mediaStage || (isDouyin ? "视频" : isWeibo ? "微博" : "移动客户端"),
      mediaCategory: prev.mediaCategory || (isDouyin ? "短视频" : isWeibo ? "社交媒体" : "APP"),
      mediaAttribute: prev.mediaAttribute || "新闻媒体",
      mediaLevel: prev.mediaLevel || "地市级",
    }));
    onShowToast("已根据来源网络地址自动回填字段信息");
  };

  const handleSubmitAddData = () => {
    if (
      !addDataForm.title.trim() ||
      !addDataForm.author.trim() ||
      !addDataForm.publishTime.trim() ||
      !addDataForm.source.trim() ||
      !addDataForm.content.trim() ||
      !addDataForm.mediaStage ||
      !addDataForm.mediaCategory
    ) {
      onShowToast("请完整填写所有带 * 的必填项");
      return;
    }
    const formattedTime = addDataForm.publishTime.replace("T", " ") + (addDataForm.publishTime.length === 16 ? ":00" : "");
    const newArticle: MtTopicArticle = {
      id: `mt-sup-${Date.now()}`,
      title: addDataForm.title.trim(),
      snippet: addDataForm.content.trim(),
      platform: addDataForm.source.trim(),
      platformCategory: addDataForm.mediaCategory,
      mediaAttribute: (addDataForm.mediaAttribute || "新闻媒体") as MtTopicArticle["mediaAttribute"],
      mediaLevel: (addDataForm.mediaLevel || "地市级") as MtTopicArticle["mediaLevel"],
      author: addDataForm.author.trim(),
      publishTime: formattedTime,
      tonal: "中",
      isOriginal: true,
      isFission: false,
      status: "未删除",
    };
    setArticles((prev) => [newArticle, ...prev]);
    setSupplementList((prev) => [
      {
        id: `sup-${Date.now()}`,
        url: addDataForm.url.trim() || "手动录入",
        title: addDataForm.title.trim(),
        platform: addDataForm.source.trim(),
        status: "已入库",
        time: formattedTime,
      },
      ...prev,
    ]);
    setAddDataForm({
      url: "",
      title: "",
      author: "",
      publishTime: "",
      source: "",
      content: "",
      mediaStage: "",
      mediaCategory: "",
      mediaAttribute: "",
      mediaLevel: "",
    });
    setIsAddDataOpen(false);
    onShowToast("单条补充数据已提交并入库");
  };

  const maxTrendVal = Math.max(...TREND_DATA.map((d) => (chartMetric === "total" ? d.total : d.inc)));

  const handleToggleSelectAll = () => {
    if (selectedIds.length === filteredArticles.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredArticles.map((a) => a.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      onShowToast("请先勾选要删除的数据");
      return;
    }
    setArticles((prev) => prev.filter((a) => !selectedIds.includes(a.id)));
    onShowToast(`已移除 ${selectedIds.length} 条数据`);
    setSelectedIds([]);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Top Topic Header */}
      <header className="mt-page-head" style={{ flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div className="mt-title-line">
            <button type="button" className="mt-btn" onClick={onBack}>
              <ArrowLeft size={14} />
              <span>返回话题列表</span>
            </button>
            <h1>{topic.name}</h1>
            <span
              className={`mt-tag ${
                topic.status === "深度更新中"
                  ? "progress"
                  : topic.status === "已完成"
                    ? "success"
                    : "warning"
              }`}
            >
              {topic.status}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              gap: 18,
              fontSize: 12,
              color: "var(--mt-text-muted)",
              flexWrap: "wrap",
            }}
          >
            <span>归属机构：{topic.org}</span>
            <span>历史数据汇总结束时间：{topic.operateTime}</span>
            <span>
              汇总区间：{topic.startTime} - {topic.endTime}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="mt-btn"
            disabled={isCollectingComments}
            onClick={() => {
              if (isCollectingComments) return;
              setIsCollectingComments(true);
              window.setTimeout(() => {
                setIsCollectingComments(false);
                onShowToast(`「${topic.name}」全网评论采集已完成`);
              }, 1600);
            }}
          >
            {isCollectingComments ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <MessageSquarePlus size={14} />
            )}
            <span>采集评论</span>
          </button>
          <button
            type="button"
            className="mt-btn"
            disabled={isFetchingHeat}
            onClick={() => {
              if (isFetchingHeat) return;
              setIsFetchingHeat(true);
              window.setTimeout(() => {
                setIsFetchingHeat(false);
                onShowToast(`「${topic.name}」全网最新热度获取已完成`);
              }, 1600);
            }}
          >
            {isFetchingHeat ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Activity size={14} />
            )}
            <span>获取热度</span>
          </button>
          <button
            type="button"
            className="mt-btn"
            onClick={() => onShowToast("已复制话题分享链接到剪贴板")}
          >
            <Share2 size={14} />
            <span>分享链接</span>
          </button>
          <button
            type="button"
            className="mt-btn primary"
            onClick={() => onShowToast("正在生成事件分析报告...")}
          >
            <FileText size={14} />
            <span>事件报告</span>
          </button>
        </div>
      </header>

      {/* Primary Detail Tabs（对齐 MT 管理端：话题整理 / 传播分析；话题整理下含 数据整理(统计) / 全部信息 / 评论信息） */}
      <div>
        <div className="mt-page-tabs" style={{ marginTop: 0 }}>
          <button
            type="button"
            className={`mt-page-tab ${primaryTab === "organize" ? "active" : ""}`}
            onClick={() => setPrimaryTab("organize")}
          >
            话题整理
          </button>
          <button
            type="button"
            className={`mt-page-tab ${primaryTab === "propagation" ? "active" : ""}`}
            onClick={() => setPrimaryTab("propagation")}
          >
            传播分析
          </button>
        </div>

        {/* 话题整理：默认直接展示数据整理内容（移除二级页签 数据整理/全部信息/评论信息，整体布局参考图6） */}
        {primaryTab === "organize" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "132px minmax(0, 1fr)",
              background: "#fff",
              border: "1px solid var(--mt-border)",
              borderTop: 0,
              borderRadius: "0 0 12px 12px",
              alignItems: "start",
            }}
          >
            {/* 左侧锚点导航（参考图6：事件信息 / 补充数据 / 媒体首发 / 事件概述 / 定时汇总 / 采集评论 / 获取热度 / 数据直采） */}
            <aside
              style={{
                padding: "16px 0",
                borderRight: "1px solid #eef2f7",
                position: "sticky",
                top: 12,
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              {[
                { id: "org-info", label: "事件信息" },
                { id: "org-supplement", label: "补充数据" },
                { id: "org-first", label: "媒体首发" },
                { id: "org-overview", label: "事件概述" },
                { id: "org-timed", label: "定时汇总" },
                { id: "org-comments", label: "采集评论" },
                { id: "org-heat", label: "获取热度" },
                { id: "org-direct", label: "数据直采" },
              ].map((item) => {
                const active = activeOrgAnchor === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveOrgAnchor(item.id);
                      document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    style={{
                      textAlign: "left",
                      padding: "8px 18px",
                      border: 0,
                      borderRight: active ? "3px solid #145bff" : "3px solid transparent",
                      background: active ? "#f4f7ff" : "transparent",
                      color: active ? "#145bff" : "#64748b",
                      fontSize: 13,
                      fontWeight: active ? 600 : 400,
                      cursor: "pointer",
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </aside>

            {/* 右侧数据整理主内容区（参考图6：单底板 + 横向分隔线 + 蓝色竖条标题） */}
            <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
              {/* 1. 事件信息（图6：4张核心指标卡片） */}
              <section id="org-info" style={{ padding: "20px 24px", borderBottom: "1px solid #eef2f7" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                  <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>事件信息</strong>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 14 }}>
                  {[
                    {
                      label: "总信息量",
                      value: topic.dataCount.toLocaleString(),
                      bg: "#edf4ff",
                      iconBg: "#145bff",
                      icon: <BarChart3 size={20} color="#fff" />,
                    },
                    {
                      label: "来源平台",
                      value: "12",
                      bg: "#e9fbf9",
                      iconBg: "#0fb4ab",
                      icon: <Globe size={20} color="#fff" />,
                    },
                    {
                      label: "热门媒体",
                      value: "抖音",
                      bg: "#f3edff",
                      iconBg: "#7238f2",
                      icon: <Flame size={20} color="#fff" />,
                    },
                    {
                      label: "传播时长",
                      value: "14天6小时20分",
                      bg: "#fff4e8",
                      iconBg: "#ff7d00",
                      icon: <Clock size={20} color="#fff" />,
                    },
                  ].map((card) => (
                    <div
                      key={card.label}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 14,
                        padding: "16px 18px",
                        borderRadius: 10,
                        border: "1px solid #eef2f7",
                        background: "#fff",
                        boxShadow: "0 2px 8px rgba(15, 23, 42, 0.03)",
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: "50%",
                          background: card.iconBg,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          boxShadow: `0 6px 14px ${card.bg}`,
                        }}
                      >
                        {card.icon}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12, color: "var(--mt-text-muted)", marginBottom: 4 }}>
                          {card.label}
                        </div>
                        <div
                          style={{
                            fontSize: 20,
                            fontWeight: 700,
                            color: "var(--mt-text-title)",
                            fontFamily: "monospace",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {card.value}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 2. 补充数据（严格按照图4、图5修改：添加数据 / 导入数据 / 查看说明） */}
              <section id="org-supplement" style={{ padding: "20px 24px", borderBottom: "1px solid #eef2f7" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: supplementList.length > 0 ? 12 : 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                    <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>补充数据</strong>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, position: "relative" }}>
                    <button
                      type="button"
                      className="mt-btn"
                      style={{ height: 30, fontSize: 12.5, padding: "0 12px" }}
                      onClick={() => setIsAddDataOpen(true)}
                    >
                      <PlusSquare size={13} />
                      <span>添加数据</span>
                    </button>
                    <button
                      type="button"
                      className="mt-btn"
                      style={{ height: 30, fontSize: 12.5, padding: "0 12px" }}
                      onClick={() => setIsImportModalOpen(true)}
                    >
                      <Upload size={13} />
                      <span>导入数据</span>
                    </button>
                    <div
                      style={{ position: "relative" }}
                      onMouseEnter={() => setShowSupplementHelp(true)}
                      onMouseLeave={() => setShowSupplementHelp(false)}
                    >
                      <button
                        type="button"
                        className="mt-btn"
                        style={{ height: 30, fontSize: 12.5, padding: "0 12px" }}
                        onClick={() => setShowSupplementHelp((v) => !v)}
                      >
                        <HelpCircle size={13} />
                        <span>查看说明</span>
                      </button>
                      {showSupplementHelp && (
                        <div
                          style={{
                            position: "absolute",
                            right: 0,
                            top: 38,
                            zIndex: 40,
                            width: 310,
                            padding: "12px 14px",
                            borderRadius: 8,
                            background: "#fff",
                            border: "1px solid #e2e8f0",
                            boxShadow: "0 10px 28px rgba(15, 23, 42, 0.12)",
                            fontSize: 12.5,
                            color: "#475569",
                            lineHeight: 1.7,
                          }}
                        >
                          <div style={{ marginBottom: 8 }}>
                            <strong style={{ color: "#1e293b" }}>添加数据：</strong>
                            单条数据增加
                          </div>
                          <div>
                            <strong style={{ color: "#1e293b" }}>导入数据：</strong>
                            首次配置模版，之后excel结构相同时默认以配置好的关系进行导入。
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                {supplementList.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {supplementList.map((s) => (
                      <div
                        key={s.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                          padding: "8px 12px",
                          borderRadius: 6,
                          background: "#f8fbff",
                          border: "1px solid var(--mt-border-light)",
                          fontSize: 12.5,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
                          <span className="mt-tag progress">{s.platform}</span>
                          <span style={{ color: "var(--mt-text-title)", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {s.title}
                          </span>
                          <span style={{ fontFamily: "monospace", fontSize: 11.5, color: "#0e72f5", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {s.url}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                          <span className="mt-tag success">{s.status}</span>
                          <span style={{ fontFamily: "monospace", color: "var(--mt-text-muted)", fontSize: 12 }}>{s.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 3. 媒体首发（支持每个首发进行修改，功能参照 V8） */}
              <section id="org-first" style={{ padding: "20px 24px", borderBottom: "1px solid #eef2f7" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                    <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>媒体首发</strong>
                  </div>
                  <button type="button" className="mt-btn" style={{ height: 28, fontSize: 12 }} onClick={() => onShowToast("媒体首发数据已导出")}>
                    <Download size={13} />
                    <span>导出首发</span>
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {mtFirstReleases.map((fr) => (
                    <div
                      key={fr.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 16,
                        padding: "12px 14px",
                        borderRadius: 8,
                        border: "1px solid #eef2f7",
                        background: "#fbfdff",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 16, minWidth: 0, flex: 1 }}>
                        <div style={{ width: 138, flexShrink: 0, textAlign: "right" }}>
                          <div
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: 4,
                              background: "#f1f5f9",
                              fontSize: 11.5,
                              fontFamily: "monospace",
                              color: "#475569",
                              marginBottom: 4,
                            }}
                          >
                            {fr.time}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--mt-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {fr.author}
                          </div>
                        </div>
                        <div
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            background: "#145bff",
                            boxShadow: "0 0 0 3px #dbeafe",
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--mt-text-title)", marginBottom: 4 }}>
                            {fr.title}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--mt-text-muted)" }}>
                            <span>{fr.category}</span>
                            <span>|</span>
                            <span>{fr.platform}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="mt-btn"
                        style={{
                          height: 30,
                          fontSize: 12.5,
                          padding: "0 12px",
                          borderColor: "#bfdbfe",
                          color: "#145bff",
                          background: "#f0f7ff",
                          flexShrink: 0,
                        }}
                        onClick={() => {
                          setEditingFirstReleaseId(fr.id);
                          setFirstReleaseDraft({
                            platform: fr.platform,
                            category: fr.category,
                            author: fr.author,
                            title: fr.title,
                            time: fr.time,
                          });
                        }}
                      >
                        <Pencil size={12} />
                        <span>修改首发</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4. 事件概述（参照 V8 端：配置模版 + 保存快照 + 历史快照列表 + 查看说明） */}
              <section id="org-overview" style={{ padding: "20px 24px", borderBottom: "1px solid #eef2f7" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                    <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>事件概述</strong>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, position: "relative" }}>
                    <button
                      type="button"
                      className="mt-btn"
                      style={{ height: 30, fontSize: 12.5, padding: "0 12px" }}
                      onClick={() => {
                        setOverviewDraft(overviewText);
                        setIsOverviewTplOpen(true);
                      }}
                    >
                      <SlidersHorizontal size={13} />
                      <span>配置模版</span>
                    </button>
                    <button
                      type="button"
                      className="mt-btn"
                      style={{ height: 30, fontSize: 12.5, padding: "0 12px" }}
                      onClick={handleSaveOverviewSnapshot}
                    >
                      <Camera size={13} />
                      <span>保存快照</span>
                    </button>
                    <button
                      type="button"
                      className="mt-btn"
                      style={{ height: 30, fontSize: 12.5, padding: "0 12px" }}
                      onClick={() => {
                        navigator.clipboard?.writeText(overviewText).catch(() => {});
                        onShowToast("已复制事件概述");
                      }}
                    >
                      <Copy size={13} />
                      <span>复制</span>
                    </button>
                    <div
                      style={{ position: "relative" }}
                      onMouseEnter={() => setShowOverviewHelp(true)}
                      onMouseLeave={() => setShowOverviewHelp(false)}
                    >
                      <button
                        type="button"
                        className="mt-btn"
                        style={{ height: 30, fontSize: 12.5, padding: "0 12px" }}
                        onClick={() => setShowOverviewHelp((v) => !v)}
                      >
                        <HelpCircle size={13} />
                        <span>查看说明</span>
                      </button>
                      {showOverviewHelp && (
                        <div
                          style={{
                            position: "absolute",
                            right: 0,
                            top: 38,
                            zIndex: 40,
                            width: 310,
                            padding: "12px 14px",
                            borderRadius: 8,
                            background: "#fff",
                            border: "1px solid #e2e8f0",
                            boxShadow: "0 10px 28px rgba(15, 23, 42, 0.12)",
                            fontSize: 12.5,
                            color: "#475569",
                            lineHeight: 1.7,
                          }}
                        >
                          <div style={{ marginBottom: 8 }}>
                            <strong style={{ color: "#1e293b" }}>配置模版：</strong>
                            选择应用（通用模版与该机构模版）或自定义编辑事件概述。
                          </div>
                          <div>
                            <strong style={{ color: "#1e293b" }}>保存快照：</strong>
                            将当前事件概述进行快照留存，支持随时查看历史快照详情。
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    padding: "14px 16px",
                    borderRadius: 8,
                    background: "#f8fbff",
                    border: "1px solid var(--mt-border-light)",
                    lineHeight: 1.9,
                    fontSize: 13.5,
                    color: "var(--mt-text-body)",
                  }}
                >
                  {overviewText
                    .split(/\n\s*\n/)
                    .map((p) => p.trim())
                    .filter(Boolean)
                    .map((para, idx) => (
                      <p
                        key={idx}
                        style={{
                          margin: idx === 0 ? 0 : "10px 0 0",
                          textIndent: "2em",
                          textAlign: "justify",
                        }}
                      >
                        {para}
                      </p>
                    ))}
                </div>
                {mtSnapshots.length > 0 && (
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--mt-text-muted)" }}>
                      历史快照 ({mtSnapshots.length})
                    </div>
                    {mtSnapshots.map((snap) => (
                      <div
                        key={snap.id}
                        onClick={() => setViewingMtSnapshot(snap)}
                        style={{
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "1px solid var(--mt-border-light)",
                          background: "#fff",
                          display: "flex",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 12,
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 11.5, fontFamily: "monospace", color: "var(--mt-primary)", fontWeight: 600, marginBottom: 4 }}>
                            {snap.savedAt}
                          </div>
                          <div style={{ fontSize: 12.5, color: "var(--mt-text-body)", lineHeight: 1.55 }}>
                            {snap.excerpt}
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="mt-btn"
                            style={{ height: 26, fontSize: 11.5, padding: "0 8px" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingMtSnapshot(snap);
                            }}
                          >
                            <Eye size={12} />
                            <span>查看</span>
                          </button>
                          <button
                            type="button"
                            className="mt-btn text danger-text"
                            style={{ height: 26, fontSize: 11.5, padding: "0 6px" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setMtSnapshots((prev) => prev.filter((x) => x.id !== snap.id));
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 5. 定时汇总 */}
              <section id="org-timed" style={{ padding: "20px 24px", borderBottom: "1px solid #eef2f7" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                    <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>定时汇总</strong>
                  </div>
                  <button
                    type="button"
                    className="mt-btn primary"
                    style={{ height: 28, fontSize: 12 }}
                    onClick={() => {
                      const nextTime = `2026-12-05 ${String(8 + timedSummaryList.length).padStart(2, "0")}:00:00（待执行）`;
                      setTimedSummaryList((prev) => [...prev, nextTime]);
                      onShowToast(`已新增定时汇总任务：${nextTime}`);
                    }}
                  >
                    新增定时汇总
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {timedSummaryList.map((t) => (
                    <span key={t} className="mt-tag progress" style={{ height: 28, padding: "0 12px", fontFamily: "monospace" }}>
                      {t}
                    </span>
                  ))}
                </div>
              </section>

              {/* 6. 采集评论（严格参照图3） */}
              <section id="org-comments" style={{ padding: "20px 24px", borderBottom: "1px solid #eef2f7" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                  <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>采集评论</strong>
                  <span style={{ fontSize: 12.5, color: "var(--mt-text-muted)" }}>({commentCollectStatus})</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px 18px", fontSize: 13, color: "var(--mt-text-body)", marginBottom: 16 }}>
                  <span style={{ color: "var(--mt-text-muted)" }}>直采来源</span>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={commentSelectedSources.length === COMMENT_COLLECT_SOURCES.length}
                      onChange={(e) =>
                        setCommentSelectedSources(e.target.checked ? [...COMMENT_COLLECT_SOURCES] : [])
                      }
                    />
                    <span>全部</span>
                  </label>
                  {COMMENT_COLLECT_SOURCES.map((src) => {
                    const checked = commentSelectedSources.includes(src);
                    return (
                      <label key={src} style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCommentSelectedSources((prev) =>
                              prev.includes(src) ? prev.filter((x) => x !== src) : [...prev, src]
                            )
                          }
                        />
                        <span>{src}</span>
                      </label>
                    );
                  })}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="mt-btn primary"
                    style={{ height: 34, padding: "0 18px" }}
                    disabled={commentCollectStatus === "采集中"}
                    onClick={() => {
                      if (commentSelectedSources.length === 0) {
                        onShowToast("请至少勾选 1 个直采来源");
                        return;
                      }
                      setCommentCollectStatus("采集中");
                      window.setTimeout(() => {
                        setCommentCollectStatus("已采集");
                        onShowToast(`已完成「${commentSelectedSources.join("、")}」评论采集`);
                      }, 1200);
                    }}
                  >
                    {commentCollectStatus === "采集中" ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <MessageSquarePlus size={14} />
                    )}
                    <span>采集评论</span>
                  </button>
                </div>
              </section>

              {/* 7. 获取热度（严格参照图3） */}
              <section id="org-heat" style={{ padding: "20px 24px", borderBottom: "1px solid #eef2f7" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                  <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>获取热度</strong>
                  <span style={{ fontSize: 12.5, color: "var(--mt-text-muted)" }}>({heatCollectStatus})</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px 18px", fontSize: 13, color: "var(--mt-text-body)", marginBottom: 16 }}>
                  <span style={{ color: "var(--mt-text-muted)" }}>直采来源</span>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={heatSelectedSources.length === HEAT_COLLECT_SOURCES.length}
                      onChange={(e) =>
                        setHeatSelectedSources(e.target.checked ? [...HEAT_COLLECT_SOURCES] : [])
                      }
                    />
                    <span>全部</span>
                  </label>
                  {HEAT_COLLECT_SOURCES.map((src) => {
                    const checked = heatSelectedSources.includes(src);
                    return (
                      <label key={src} style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setHeatSelectedSources((prev) =>
                              prev.includes(src) ? prev.filter((x) => x !== src) : [...prev, src]
                            )
                          }
                        />
                        <span>{src}</span>
                      </label>
                    );
                  })}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="mt-btn primary"
                    style={{ height: 34, padding: "0 18px" }}
                    disabled={heatCollectStatus === "采集中"}
                    onClick={() => {
                      if (heatSelectedSources.length === 0) {
                        onShowToast("请至少勾选 1 个直采来源");
                        return;
                      }
                      setHeatCollectStatus("采集中");
                      window.setTimeout(() => {
                        setHeatCollectStatus("已采集");
                        onShowToast(`已完成「${heatSelectedSources.join("、")}」热度获取`);
                      }, 1200);
                    }}
                  >
                    {heatCollectStatus === "采集中" ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Flame size={14} />
                    )}
                    <span>获取热度</span>
                  </button>
                </div>
              </section>

              {/* 8. 数据直采（原数据直达修改为数据直采，严格参照图3） */}
              <section id="org-direct" style={{ padding: "20px 24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <span style={{ width: 3, height: 14, borderRadius: 2, background: "#145bff" }} />
                  <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>数据直采</strong>
                  <span style={{ fontSize: 12.5, color: "var(--mt-text-muted)" }}>({directCollectStatus})</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px 18px", fontSize: 13, color: "var(--mt-text-body)", marginBottom: 16 }}>
                  <span style={{ color: "var(--mt-text-muted)" }}>直采来源</span>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={directSelectedSources.length === DIRECT_COLLECT_SOURCES.length}
                      onChange={(e) =>
                        setDirectSelectedSources(e.target.checked ? [...DIRECT_COLLECT_SOURCES] : [])
                      }
                    />
                    <span>全部</span>
                  </label>
                  {DIRECT_COLLECT_SOURCES.map((src) => {
                    const checked = directSelectedSources.includes(src);
                    return (
                      <label key={src} style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setDirectSelectedSources((prev) =>
                              prev.includes(src) ? prev.filter((x) => x !== src) : [...prev, src]
                            )
                          }
                        />
                        <span>{src}</span>
                      </label>
                    );
                  })}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="mt-btn primary"
                    style={{ height: 34, padding: "0 18px" }}
                    disabled={directCollectStatus === "采集中"}
                    onClick={() => {
                      if (directSelectedSources.length === 0) {
                        onShowToast("请至少勾选 1 个直采来源");
                        return;
                      }
                      setDirectCollectStatus("采集中");
                      window.setTimeout(() => {
                        setDirectCollectStatus("已采集");
                        onShowToast(`已完成「${directSelectedSources.join("、")}」数据直采`);
                      }, 1200);
                    }}
                  >
                    {directCollectStatus === "采集中" ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Flame size={14} />
                    )}
                    <span>数据直采</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* 传播分析二级页签（对齐 数据传播力分析系统（传播分析）.html：事件概述 | 全部信息 | 评论信息 | 话题词条 | 处置建议） */}
        {primaryTab === "propagation" && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              background: "#fff",
              borderLeft: "1px solid var(--mt-border)",
              borderRight: "1px solid var(--mt-border)",
              borderBottom: "1px solid var(--mt-border-light)",
            }}
          >
            {(
              [
                { key: "overview", label: "事件概述" },
                { key: "all-info", label: "全部信息" },
                { key: "comments", label: "评论信息" },
                { key: "entries", label: "话题词条" },
                { key: "disposal", label: "处置建议" },
              ] as const
            ).map((sub) => (
              <button
                key={sub.key}
                type="button"
                onClick={() => setPropSubTab(sub.key)}
                style={{
                  height: 30,
                  padding: "0 14px",
                  borderRadius: 6,
                  border: propSubTab === sub.key ? "1px solid #0e72f5" : "1px solid #dde2e9",
                  background: propSubTab === sub.key ? "#f4f7ff" : "#fff",
                  color: propSubTab === sub.key ? "#0e72f5" : "#42464e",
                  fontSize: 13,
                  fontWeight: propSubTab === sub.key ? 600 : 500,
                  cursor: "pointer",
                }}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {/* TAB 1: 传播分析 → 事件概述（按图1移除报告目录与传播时长，内容与 V8 端完全保持一致） */}
        {primaryTab === "propagation" && propSubTab === "overview" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "152px minmax(0, 1fr)",
              gap: 16,
              alignItems: "start",
              marginTop: 14,
              background: "#fff",
              border: "1px solid var(--mt-border)",
              borderRadius: 12,
              padding: "16px 20px 24px 12px",
            }}
          >
            {/* 左侧极简目录导航（按图1移除「报告目录」标题） */}
            <aside
              style={{
                position: "sticky",
                top: 12,
                display: "flex",
                flexDirection: "column",
                gap: 4,
                borderRight: "1px solid #eef2f7",
                paddingRight: 10,
              }}
            >
              {[
                { id: "summary", label: "事件概览" },
                { id: "脉络", label: "传播脉络" },
                { id: "媒体", label: "媒体分析" },
                { id: "情感", label: "观点分析" },
                { id: "热点", label: "热点分析" },
              ].map((sec) => {
                const active = activePropAnchor === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setActivePropAnchor(sec.id);
                      document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 12px",
                      border: 0,
                      borderRight: active ? "3px solid #145bff" : "3px solid transparent",
                      borderRadius: "6px 0 0 6px",
                      background: active ? "#f4f7ff" : "transparent",
                      color: active ? "#145bff" : "var(--mt-text-body)",
                      fontSize: 13,
                      fontWeight: active ? 600 : 500,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span>{sec.label}</span>
                  </button>
                );
              })}
            </aside>

            {/* 右侧主内容区：复用 V8 端 5 大功能模块，应用 MT 管理端蓝白 UI 皮肤 */}
            <ReportThemeContext.Provider value="mt">
              <div
                className="mt-propagation-theme"
                style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}
              >
                <SummarySection
                  onCopyDesc={(copiedText) => {
                    if (copiedText) {
                      navigator.clipboard?.writeText(copiedText).catch(() => {});
                    }
                    onShowToast("已复制事件概述");
                  }}
                  currentStep={99}
                  topicName={topic.name}
                  startDate={topic.startTime.slice(0, 10)}
                  endDate={topic.endTime.slice(0, 10)}
                />
                <TimelineSection currentStep={99} />
                <MediaSection currentStep={99} />
                <SentimentSection currentStep={99} />
                <HotspotSection currentStep={99} />
              </div>
            </ReportThemeContext.Provider>
          </div>
        )}

        {/* 传播分析 → 全部信息 */}
        {primaryTab === "propagation" && propSubTab === "all-info" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Multi-facet filter panel */}
            <section
              className="mt-query-panel attached-top"
              style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}
            >
              <div className="mt-chip-row">
                <span className="mt-chip-label">平台分类</span>
                <div className="mt-chip-list">
                  {PLATFORM_CATS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`mt-chip ${platformCat === c ? "active" : ""}`}
                      onClick={() => setPlatformCat(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-chip-row">
                <span className="mt-chip-label">媒体环节</span>
                <div className="mt-chip-list">
                  {MEDIA_STAGES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`mt-chip ${mediaStage === s ? "active" : ""}`}
                      onClick={() => setMediaStage(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-chip-row">
                <span className="mt-chip-label">媒体属性</span>
                <div className="mt-chip-list">
                  {MEDIA_ATTRS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      className={`mt-chip ${mediaAttr === a ? "active" : ""}`}
                      onClick={() => setMediaAttr(a)}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-chip-row">
                <span className="mt-chip-label">媒体级别</span>
                <div className="mt-chip-list">
                  {MEDIA_LEVELS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={`mt-chip ${mediaLevel === l ? "active" : ""}`}
                      onClick={() => setMediaLevel(l)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-chip-row">
                <span className="mt-chip-label">结果筛选</span>
                <div className="mt-chip-list">
                  {RESULT_FILTERS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`mt-chip ${resultFilter === r ? "active" : ""}`}
                      onClick={() => setResultFilter(r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-chip-row">
                <span className="mt-chip-label">规则匹配</span>
                <div className="mt-chip-list">
                  {RULE_MATCH_OPTIONS.map((rm) => {
                    const active = ruleMatches.includes(rm);
                    return (
                      <button
                        key={rm}
                        type="button"
                        className={`mt-chip ${active ? "active" : ""}`}
                        onClick={() =>
                          setRuleMatches((prev) =>
                            prev.includes(rm) ? prev.filter((x) => x !== rm) : [...prev, rm]
                          )
                        }
                      >
                        {rm}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className={`mt-chip ${reverseTitleRule ? "active" : ""}`}
                    onClick={() => setReverseTitleRule((v) => !v)}
                    title="点亮则表示不匹配标题"
                  >
                    反向规则：标题
                  </button>
                </div>
              </div>
              <div className="mt-chip-row">
                <span className="mt-chip-label">裂变数据</span>
                <div className="mt-chip-list">
                  {FISSION_FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`mt-chip ${fissionFilter === opt ? "active" : ""}`}
                      onClick={() => setFissionFilter(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-chip-row">
                <span
                  className="mt-chip-label"
                  style={{ display: "inline-flex", alignItems: "center", gap: 3 }}
                  title="仅针对新浪微博平台筛选原创/转发"
                >
                  <HelpCircle size={12} style={{ color: "#8192b3" }} />
                  <span>微博发文</span>
                </span>
                <div className="mt-chip-list">
                  {(["全部", "原创", "转发"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`mt-chip ${weiboPostType === opt ? "active" : ""}`}
                      onClick={() => setWeiboPostType(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* 输入检索行：信息标题 / 作者 / 来源 / 排除词 / 地域匹配 / 时间范围 + 查询 / 重置 */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 8,
                  paddingTop: 10,
                  flexWrap: "wrap",
                }}
              >
                <input
                  type="text"
                  value={keywordSearch}
                  onChange={(e) => setKeywordSearch(e.target.value)}
                  placeholder="信息标题/正文"
                  style={{ width: 170, height: 32, padding: "0 10px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12.5, background: "#fff" }}
                />
                <input
                  type="text"
                  value={authorSearch}
                  onChange={(e) => setAuthorSearch(e.target.value)}
                  placeholder="作者"
                  style={{ width: 110, height: 32, padding: "0 10px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12.5, background: "#fff" }}
                />
                <input
                  type="text"
                  value={sourceSearch}
                  onChange={(e) => setSourceSearch(e.target.value)}
                  placeholder="来源"
                  style={{ width: 110, height: 32, padding: "0 10px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12.5, background: "#fff" }}
                />
                <input
                  type="text"
                  value={excludeSearch}
                  onChange={(e) => setExcludeSearch(e.target.value)}
                  placeholder="排除词"
                  style={{ width: 110, height: 32, padding: "0 10px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12.5, background: "#fff" }}
                />
                <input
                  type="text"
                  value={regionSearch}
                  onChange={(e) => setRegionSearch(e.target.value)}
                  placeholder="地域匹配"
                  style={{ width: 100, height: 32, padding: "0 10px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12.5, background: "#fff" }}
                />
                <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <input
                    type="datetime-local"
                    step="1"
                    value={allStartDate}
                    onChange={(e) => setAllStartDate(e.target.value)}
                    aria-label="发布开始时间"
                    style={{ height: 32, padding: "0 6px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12, fontFamily: "monospace", background: "#fff" }}
                  />
                  <span style={{ color: "var(--mt-text-muted)" }}>-</span>
                  <input
                    type="datetime-local"
                    step="1"
                    value={allEndDate}
                    onChange={(e) => setAllEndDate(e.target.value)}
                    aria-label="发布结束时间"
                    style={{ height: 32, padding: "0 6px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12, fontFamily: "monospace", background: "#fff" }}
                  />
                </div>
                <button
                  type="button"
                  className="mt-btn primary"
                  style={{ height: 32, fontSize: 12.5 }}
                  onClick={() => onShowToast(`已筛选出 ${filteredArticles.length} 条匹配信息`)}
                >
                  <Search size={13} />
                  <span>查询</span>
                </button>
                <button
                  type="button"
                  className="mt-btn"
                  style={{ height: 32, fontSize: 12.5 }}
                  onClick={() => {
                    setPlatformCat("全部");
                    setMediaStage("全部");
                    setMediaAttr("全部");
                    setMediaLevel("全部");
                    setResultFilter("未删除");
                    setRuleMatches([]);
                    setReverseTitleRule(false);
                    setKeywordSearch("");
                    setAuthorSearch("");
                    setSourceSearch("");
                    setExcludeSearch("");
                    setRegionSearch("");
                    setAllStartDate("");
                    setAllEndDate("");
                  }}
                >
                  <RotateCcw size={13} />
                  <span>重置</span>
                </button>
              </div>
            </section>

            {/* Bulk toolbar + Article feed（去掉外框与顶部横线，修改调性/批量删除仅选中可操作） */}
            <section style={{ marginTop: 0, background: "#fff", borderRadius: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 18px", flexWrap: "wrap", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13 }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={
                        filteredArticles.length > 0 &&
                        selectedIds.length === filteredArticles.length
                      }
                      onChange={handleToggleSelectAll}
                    />
                    <span>全部选中</span>
                  </label>
                  <span>
                    共 <strong style={{ color: "var(--mt-primary)" }}>{filteredArticles.length}</strong> 条数据
                    {selectedIds.length > 0 && (
                      <>
                        ，已选中 <strong style={{ color: "var(--mt-primary)" }}>{selectedIds.length}</strong> 条
                      </>
                    )}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  {/* 修改调性（仅选中可操作） */}
                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      className="mt-btn"
                      disabled={selectedIds.length === 0}
                      style={{
                        height: 30,
                        fontSize: 12,
                        opacity: selectedIds.length === 0 ? 0.45 : 1,
                        cursor: selectedIds.length === 0 ? "not-allowed" : "pointer",
                      }}
                      onClick={() => {
                        if (selectedIds.length === 0) return;
                        setIsTonalOpen((v) => !v);
                      }}
                    >
                      修改调性
                    </button>
                    {isTonalOpen && selectedIds.length > 0 && (
                      <div
                        style={{
                          position: "absolute",
                          left: 0,
                          top: "100%",
                          marginTop: 4,
                          width: 88,
                          background: "#fff",
                          border: "1px solid var(--mt-border)",
                          borderRadius: 6,
                          boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
                          padding: "4px 0",
                          zIndex: 30,
                        }}
                      >
                        {(["正", "中", "负"] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => handleBatchTonal(t)}
                            style={{
                              width: "100%",
                              textAlign: "left",
                              padding: "6px 14px",
                              border: 0,
                              background: "transparent",
                              fontSize: 12.5,
                              cursor: "pointer",
                              color: "var(--mt-text-title)",
                            }}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 批量删除（仅选中可操作） */}
                  <button
                    type="button"
                    className="mt-btn danger"
                    disabled={selectedIds.length === 0}
                    style={{
                      height: 30,
                      fontSize: 12,
                      opacity: selectedIds.length === 0 ? 0.45 : 1,
                      cursor: selectedIds.length === 0 ? "not-allowed" : "pointer",
                    }}
                    onClick={() => {
                      if (selectedIds.length === 0) return;
                      handleBulkDelete();
                    }}
                  >
                    <Trash2 size={13} />
                    <span>批量删除</span>
                  </button>

                  {/* 排序规则 */}
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as "latest" | "earliest")}
                    aria-label="排序规则"
                    style={{ height: 30, padding: "0 8px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12, background: "#fff" }}
                  >
                    <option value="latest">最新发布</option>
                    <option value="earliest">最早发布</option>
                  </select>

                  <button
                    type="button"
                    className="mt-btn"
                    style={{ height: 30, fontSize: 12 }}
                    onClick={() => onShowToast("正在生成媒体观点...")}
                  >
                    生成媒体观点
                  </button>

                  <button
                    type="button"
                    className="mt-btn"
                    style={{ height: 30, fontSize: 12 }}
                    onClick={() => onShowToast("正在导出全部信息 Excel...")}
                  >
                    导出数据
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column" }}>
                {filteredArticles.map((art) => {
                  const checked = selectedIds.includes(art.id);
                  return (
                    <div
                      key={art.id}
                      style={{
                        padding: "14px 18px",
                        borderBottom: "1px solid var(--mt-border-light)",
                        display: "flex",
                        gap: 12,
                        alignItems: "flex-start",
                        background: checked ? "#f4f8ff" : "#fff",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(art.id)
                              ? prev.filter((id) => id !== art.id)
                              : [...prev, art.id]
                          )
                        }
                        style={{ marginTop: 4 }}
                      />
                      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span
                            className={`mt-tag ${
                              art.tonal === "正"
                                ? "success"
                                : art.tonal === "负"
                                  ? "danger"
                                  : "progress"
                            }`}
                          >
                            {art.tonal}
                          </span>
                          {art.isOriginal && <span className="mt-tag warning">原创</span>}
                          <strong style={{ fontSize: 14, color: "var(--mt-text-title)" }}>
                            {art.title}
                          </strong>
                        </div>
                        <p style={{ margin: 0, fontSize: 13, color: "var(--mt-text-body)", lineHeight: 1.6 }}>
                          {art.snippet}
                        </p>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 14,
                            fontSize: 12,
                            color: "var(--mt-text-muted)",
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                            <span>平台：{art.platform}（{art.platformCategory}）</span>
                            <span>作者：{art.author}</span>
                            <span>属性：{art.mediaAttribute} · {art.mediaLevel}</span>
                            <span style={{ fontFamily: "monospace" }}>发布时间：{art.publishTime}</span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <button
                              type="button"
                              className="mt-btn text"
                              style={{ fontSize: 12, padding: 0, height: "auto" }}
                              onClick={() => onShowToast("已复制原文链接")}
                            >
                              复制链接
                            </button>
                            <button
                              type="button"
                              className="mt-btn text"
                              style={{ fontSize: 12, padding: 0, height: "auto" }}
                              onClick={() => onShowToast("已打开系统模版预览")}
                            >
                              系统模版
                            </button>
                            <button
                              type="button"
                              className="mt-btn text"
                              style={{ fontSize: 12, padding: 0, height: "auto" }}
                              onClick={() => onShowToast("已生成处置建议")}
                            >
                              处置建议
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {filteredArticles.length === 0 && (
                  <div style={{ padding: 48, textAlign: "center", color: "var(--mt-text-muted)" }}>
                    当前筛选条件下暂无数据
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* 传播分析 → 评论信息 */}
        {primaryTab === "propagation" && propSubTab === "comments" && (
          <section
            style={{ marginTop: 12, background: "#fff", borderRadius: 12, padding: "16px 20px", border: "1px solid var(--mt-border)" }}
          >
            {/* 情感属性与观点匹配卡片式筛选（comment-type / type-box / type-active） */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <span style={{ fontSize: 13.5, color: "#41464a", width: 64, flexShrink: 0 }}>情感属性</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  {(
                    [
                      { key: "all", label: "全部" },
                      { key: "正", label: "正面" },
                      { key: "中", label: "中性" },
                      { key: "负", label: "负面" },
                    ] as const
                  ).map((opt) => {
                    const active = cmtTonal === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setCmtTonal(opt.key)}
                        style={{
                          padding: "5px 16px",
                          borderRadius: 2,
                          border: active ? "1px solid #0e72f5" : "1px solid #dde2e9",
                          background: active ? "#f4f7ff" : "#fff",
                          color: active ? "#0e72f5" : "#42464e",
                          fontSize: 13,
                          cursor: "pointer",
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <span style={{ fontSize: 13.5, color: "#41464a", width: 64, flexShrink: 0 }}>观点匹配</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  {(
                    [
                      { key: "all", label: "全部" },
                      { key: "matched", label: "匹配" },
                      { key: "unmatched", label: "未匹配" },
                    ] as const
                  ).map((opt) => {
                    const active = cmtMatch === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setCmtMatch(opt.key)}
                        style={{
                          padding: "5px 16px",
                          borderRadius: 2,
                          border: active ? "1px solid #0e72f5" : "1px solid #dde2e9",
                          background: active ? "#f4f7ff" : "#fff",
                          color: active ? "#0e72f5" : "#42464e",
                          fontSize: 13,
                          cursor: "pointer",
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 检索条件行 + 导出评论 */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", paddingTop: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <input
                    type="text"
                    value={cmtContent}
                    onChange={(e) => setCmtContent(e.target.value)}
                    placeholder="请输入评论内容"
                    style={{ width: 200, height: 32, padding: "0 10px", border: "1px solid var(--mt-border)", borderRadius: 4, fontSize: 12.5, background: "#fff" }}
                  />
                  <input
                    type="text"
                    value={cmtSource}
                    onChange={(e) => setCmtSource(e.target.value)}
                    placeholder="请输入来源"
                    style={{ width: 150, height: 32, padding: "0 10px", border: "1px solid var(--mt-border)", borderRadius: 4, fontSize: 12.5, background: "#fff" }}
                  />
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <input
                      type="date"
                      value={cmtStart}
                      onChange={(e) => setCmtStart(e.target.value)}
                      aria-label="开始时间"
                      style={{ height: 32, padding: "0 6px", border: "1px solid var(--mt-border)", borderRadius: 4, fontSize: 12, fontFamily: "monospace", background: "#fff" }}
                    />
                    <span style={{ color: "var(--mt-text-muted)" }}>-</span>
                    <input
                      type="date"
                      value={cmtEnd}
                      onChange={(e) => setCmtEnd(e.target.value)}
                      aria-label="结束时间"
                      style={{ height: 32, padding: "0 6px", border: "1px solid var(--mt-border)", borderRadius: 4, fontSize: 12, fontFamily: "monospace", background: "#fff" }}
                    />
                  </div>
                  <button
                    type="button"
                    className="mt-btn primary"
                    style={{ height: 32, fontSize: 12.5 }}
                    onClick={() =>
                      setCmtApplied({
                        content: cmtContent,
                        source: cmtSource,
                        start: cmtStart,
                        end: cmtEnd,
                      })
                    }
                  >
                    <Search size={13} />
                    <span>查询</span>
                  </button>
                  <button
                    type="button"
                    className="mt-btn"
                    style={{ height: 32, fontSize: 12.5 }}
                    onClick={() => {
                      setCmtTonal("all");
                      setCmtMatch("all");
                      setCmtContent("");
                      setCmtSource("");
                      setCmtStart("");
                      setCmtEnd("");
                      setCmtApplied({ content: "", source: "", start: "", end: "" });
                    }}
                  >
                    <RotateCcw size={13} />
                    <span>重置</span>
                  </button>
                </div>

                <button
                  type="button"
                  className="mt-btn"
                  style={{ height: 32, fontSize: 12.5 }}
                  onClick={() => onShowToast("正在导出评论明细（上限受系统参数 XB-HT-PL-DC-1 控制）")}
                >
                  <Download size={13} />
                  <span>导出评论</span>
                </button>
              </div>
            </div>

            {/* 分组文章评论卡片（comment-box -> comment-card -> comment-title + comment-message） */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {MT_COMMENT_GROUPS.map((grp) => {
                const matchedList = grp.comments.filter((cm) => {
                  if (cmtTonal !== "all" && cm.tonal !== cmtTonal) return false;
                  if (cmtMatch === "matched" && !cm.matched) return false;
                  if (cmtMatch === "unmatched" && cm.matched) return false;
                  if (cmtApplied.content && !cm.text.toLowerCase().includes(cmtApplied.content.toLowerCase())) return false;
                  if (cmtApplied.source && !cm.platform.toLowerCase().includes(cmtApplied.source.toLowerCase())) return false;
                  if (cmtApplied.start && cm.time.slice(0, 10) < cmtApplied.start) return false;
                  if (cmtApplied.end && cm.time.slice(0, 10) > cmtApplied.end) return false;
                  return true;
                });
                if (matchedList.length === 0) return null;

                return (
                  <div
                    key={grp.id}
                    style={{
                      border: "1px solid #e4e6eb",
                      borderRadius: 4,
                      overflow: "hidden",
                    }}
                  >
                    {/* 灰底卡片头部（comment-title） */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        background: "#f6f8fa",
                        height: 44,
                        padding: "0 16px",
                        fontSize: 13,
                        color: "#666",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <span>来源平台：<strong style={{ color: "#333" }}>{grp.platform}</strong></span>
                        <span style={{ fontFamily: "monospace" }}>发布时间：{grp.publishTime}</span>
                        <span>评论数：<strong style={{ color: "#0e72f5" }}>{matchedList.length}</strong> 条</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onShowToast("已打开原文链接")}
                        style={{
                          border: 0,
                          background: "transparent",
                          color: "#0e72f5",
                          fontSize: 13,
                          cursor: "pointer",
                          fontWeight: 500,
                        }}
                      >
                        查看原文
                      </button>
                    </div>

                    {/* 卡片正文：文章标题 + 评论明细 */}
                    <div style={{ padding: "0 16px 12px" }}>
                      <div style={{ padding: "14px 0 10px", fontSize: 14.5, fontWeight: 600, color: "#000", borderBottom: "1px solid #f0f2f5" }}>
                        {grp.articleTitle}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        {matchedList.map((cm) => (
                          <div
                            key={cm.id}
                            style={{
                              padding: "12px 0",
                              borderBottom: "1px solid #f0f2f5",
                              display: "flex",
                              flexDirection: "column",
                              gap: 6,
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span
                                  className={`mt-tag ${
                                    cm.tonal === "正"
                                      ? "success"
                                      : cm.tonal === "负"
                                        ? "danger"
                                        : "progress"
                                  }`}
                                >
                                  {cm.tonal}
                                </span>
                                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--mt-text-title)" }}>
                                  {cm.author}
                                </span>
                                <span style={{ fontSize: 12, color: "var(--mt-text-muted)" }}>
                                  IP：{cm.ip}
                                </span>
                                {cm.matched && cm.opinion && (
                                  <span className="mt-tag progress" style={{ fontSize: 11.5 }}>
                                    观点：{cm.opinion}
                                  </span>
                                )}
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12, color: "var(--mt-text-muted)", fontFamily: "monospace" }}>
                                <span>赞 {cm.likes}</span>
                                <span>{cm.time}</span>
                              </div>
                            </div>
                            <div style={{ fontSize: 13, color: "#333", lineHeight: 1.6 }}>
                              {cm.text}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredComments.length === 0 && (
                <div style={{ padding: 40, textAlign: "center", color: "var(--mt-text-muted)", fontSize: 13 }}>
                  当前筛选条件下暂无匹配的评论信息
                </div>
              )}
            </div>
          </section>
        )}
        {/* 传播分析 → 话题词条 */}
        {primaryTab === "propagation" && propSubTab === "entries" && (
          <section
            className="mt-content-section"
            style={{ marginTop: 12, padding: "16px 20px" }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <strong style={{ fontSize: 15, color: "var(--mt-text-title)" }}>话题词条</strong>
              <button
                type="button"
                className="mt-btn"
                onClick={() => onShowToast("已导出话题词条列表")}
              >
                <Download size={14} />
                <span>导出数据</span>
              </button>
            </div>
            <div className="mt-table-wrap">
              <table className="mt-table">
                <thead>
                  <tr>
                    <th style={{ width: 60, textAlign: "center" }}>序号</th>
                    <th>话题词条</th>
                    <th>来源平台</th>
                    <th style={{ textAlign: "right" }}>讨论量</th>
                    <th style={{ textAlign: "right" }}>阅读量</th>
                    <th>首次出现时间</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { tag: "#小女孩肖像画险被当废品卖掉#", platform: "新浪微博", discuss: 4280, reads: "1,482万", time: "2026-11-21 17:26:40" },
                    { tag: "#医生从废品车救回11年前女孩画像#", platform: "抖音", discuss: 3150, reads: "2,125万", time: "2026-11-22 10:12:30" },
                    { tag: "#画的意义大于价值#", platform: "今日头条", discuss: 1840, reads: "964万", time: "2026-11-22 13:20:00" },
                    { tag: "#全网接力寻找画中女孩#", platform: "快手", discuss: 1120, reads: "618万", time: "2026-11-22 15:40:12" },
                  ].map((row, idx) => (
                    <tr key={row.tag}>
                      <td style={{ textAlign: "center", fontFamily: "monospace" }}>{idx + 1}</td>
                      <td style={{ fontWeight: 600, color: "#145bff" }}>{row.tag}</td>
                      <td>{row.platform}</td>
                      <td style={{ textAlign: "right", fontFamily: "monospace" }}>{row.discuss.toLocaleString()}</td>
                      <td style={{ textAlign: "right", fontFamily: "monospace" }}>{row.reads}</td>
                      <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>{row.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 传播分析 → 处置建议 */}
        {primaryTab === "propagation" && propSubTab === "disposal" && (
          <section
            className="mt-content-section"
            style={{ marginTop: 12, padding: "18px 22px", display: "flex", flexDirection: "column", gap: 14 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <strong style={{ fontSize: 15, color: "var(--mt-text-title)" }}>处置建议</strong>
              <button
                type="button"
                className="mt-btn"
                onClick={() => onShowToast("已复制处置建议")}
              >
                <Copy size={14} />
                <span>复制建议</span>
              </button>
            </div>
            <div
              style={{
                background: "#f8fbff",
                border: "1px solid #d6e4ff",
                borderRadius: 10,
                padding: "16px 20px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
                fontSize: 13.5,
                lineHeight: 1.85,
                color: "#25384e",
              }}
            >
              <div>
                <strong>一、舆情研判：</strong>
                当前事件整体以正面暖心传播为主，主流官媒及短视频平台持续跟进，局部评论关注闭店机构物品清退规范。
              </div>
              <div>
                <strong>二、回应指引：</strong>
                建议继续放大正向暖心故事传播声量，联动属地媒体做好后续认领进展通报，及时回应网民对艺培机构退费及物品保管流程的关切。
              </div>
              <div>
                <strong>三、监测重点：</strong>
                持续跟踪微博热搜、抖音热点及属地自媒体评论区，防范不实信息借题炒作或诱导引战。
              </div>
            </div>
          </section>
        )}
        {/* 修改媒体首发弹窗（对齐 V8） */}
        {editingFirstReleaseId && (
          <div
            className="mt-modal-mask"
            onClick={() => setEditingFirstReleaseId(null)}
          >
            <section
              className="mt-modal"
              style={{ width: 520, maxWidth: "92vw" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mt-modal-header">
                <strong>修改媒体首发</strong>
                <button
                  type="button"
                  className="mt-btn text"
                  onClick={() => setEditingFirstReleaseId(null)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="mt-modal-body" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="mt-field" style={{ maxWidth: "none" }}>
                  <label>平台名称</label>
                  <input
                    type="text"
                    value={firstReleaseDraft.platform}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, platform: e.target.value }))}
                  />
                </div>
                <div className="mt-field" style={{ maxWidth: "none" }}>
                  <label>作者 / 媒体</label>
                  <input
                    type="text"
                    value={firstReleaseDraft.author}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, author: e.target.value }))}
                  />
                </div>
                <div className="mt-field" style={{ maxWidth: "none" }}>
                  <label>首发文章标题</label>
                  <input
                    type="text"
                    value={firstReleaseDraft.title}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div className="mt-field" style={{ maxWidth: "none" }}>
                  <label>首发时间</label>
                  <input
                    type="text"
                    value={firstReleaseDraft.time}
                    onChange={(e) => setFirstReleaseDraft((p) => ({ ...p, time: e.target.value }))}
                  />
                </div>
              </div>
              <div className="mt-modal-footer">
                <button
                  type="button"
                  className="mt-btn"
                  onClick={() => setEditingFirstReleaseId(null)}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="mt-btn primary"
                  onClick={() => {
                    setMtFirstReleases((prev) =>
                      prev.map((item) =>
                        item.id === editingFirstReleaseId
                          ? { ...item, ...firstReleaseDraft }
                          : item
                      )
                    );
                    setEditingFirstReleaseId(null);
                    onShowToast("已修改该条媒体首发记录");
                  }}
                >
                  保存修改
                </button>
              </div>
            </section>
          </div>
        )}

        {/* 添加数据弹窗（严格按照图5实现） */}
        {isAddDataOpen && (
          <div className="mt-modal-mask" onClick={() => setIsAddDataOpen(false)}>
            <section
              className="mt-modal"
              style={{ width: 680, maxWidth: "94vw", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mt-modal-header">
                <strong>添加数据</strong>
                <button type="button" className="mt-btn text" onClick={() => setIsAddDataOpen(false)}>
                  <X size={16} />
                </button>
              </div>
              <div
                className="mt-modal-body"
                style={{ padding: "20px 26px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
              >
                {/* 来源网络地址 + 地址回填 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>来源网络地址</label>
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <div style={{ position: "relative", flex: 1 }}>
                      <input
                        type="text"
                        maxLength={255}
                        value={addDataForm.url}
                        onChange={(e) => setAddDataForm((p) => ({ ...p, url: e.target.value.slice(0, 255) }))}
                        placeholder="请输入来源网络地址"
                        style={{
                          width: "100%",
                          height: 36,
                          padding: "0 58px 0 12px",
                          border: "1px solid var(--mt-border)",
                          borderRight: 0,
                          borderRadius: "6px 0 0 6px",
                          fontSize: 13,
                        }}
                      />
                      <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: 11.5, color: "#94a3b8", fontFamily: "monospace" }}>
                        {addDataForm.url.length} / 255
                      </span>
                    </div>
                    <button
                      type="button"
                      className="mt-btn primary"
                      style={{ height: 36, borderRadius: "0 6px 6px 0", padding: "0 16px", flexShrink: 0 }}
                      onClick={handleUrlBackfill}
                    >
                      地址回填
                    </button>
                  </div>
                </div>

                {/* 标题 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>
                    <span style={{ color: "#ef4444", marginRight: 3 }}>*</span>标题
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type="text"
                      maxLength={100}
                      value={addDataForm.title}
                      onChange={(e) => setAddDataForm((p) => ({ ...p, title: e.target.value.slice(0, 100) }))}
                      placeholder="请输入标题"
                      style={{ width: "100%", height: 36, padding: "0 58px 0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13 }}
                    />
                    <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: 11.5, color: "#94a3b8", fontFamily: "monospace" }}>
                      {addDataForm.title.length} / 100
                    </span>
                  </div>
                </div>

                {/* 作者 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>
                    <span style={{ color: "#ef4444", marginRight: 3 }}>*</span>作者
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type="text"
                      maxLength={50}
                      value={addDataForm.author}
                      onChange={(e) => setAddDataForm((p) => ({ ...p, author: e.target.value.slice(0, 50) }))}
                      placeholder="请输入作者"
                      style={{ width: "100%", height: 36, padding: "0 54px 0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13 }}
                    />
                    <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: 11.5, color: "#94a3b8", fontFamily: "monospace" }}>
                      {addDataForm.author.length} / 50
                    </span>
                  </div>
                </div>

                {/* 发布时间 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>
                    <span style={{ color: "#ef4444", marginRight: 3 }}>*</span>发布时间
                  </label>
                  <input
                    type="datetime-local"
                    value={addDataForm.publishTime}
                    onChange={(e) => setAddDataForm((p) => ({ ...p, publishTime: e.target.value }))}
                    style={{ width: "100%", height: 36, padding: "0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13 }}
                  />
                </div>

                {/* 来源 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>
                    <span style={{ color: "#ef4444", marginRight: 3 }}>*</span>来源
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type="text"
                      maxLength={50}
                      value={addDataForm.source}
                      onChange={(e) => setAddDataForm((p) => ({ ...p, source: e.target.value.slice(0, 50) }))}
                      placeholder="请输入来源"
                      style={{ width: "100%", height: 36, padding: "0 54px 0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13 }}
                    />
                    <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: 11.5, color: "#94a3b8", fontFamily: "monospace" }}>
                      {addDataForm.source.length} / 50
                    </span>
                  </div>
                </div>

                {/* 正文 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "start", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155", paddingTop: 8 }}>
                    <span style={{ color: "#ef4444", marginRight: 3 }}>*</span>正文
                  </label>
                  <div style={{ position: "relative" }}>
                    <textarea
                      rows={4}
                      maxLength={2000}
                      value={addDataForm.content}
                      onChange={(e) => setAddDataForm((p) => ({ ...p, content: e.target.value.slice(0, 2000) }))}
                      placeholder="请输入正文"
                      style={{ width: "100%", padding: "8px 12px 24px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13, resize: "vertical" }}
                    />
                    <span style={{ position: "absolute", right: 10, bottom: 8, fontSize: 11.5, color: "#94a3b8", fontFamily: "monospace" }}>
                      {addDataForm.content.length} / 2000
                    </span>
                  </div>
                </div>

                {/* 媒体环节 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>
                    <span style={{ color: "#ef4444", marginRight: 3 }}>*</span>媒体环节
                  </label>
                  <select
                    value={addDataForm.mediaStage}
                    onChange={(e) => setAddDataForm((p) => ({ ...p, mediaStage: e.target.value }))}
                    style={{ width: "100%", height: 36, padding: "0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13, background: "#fff" }}
                  >
                    <option value="">请选择媒体环节</option>
                    {MEDIA_STAGES.filter((x) => x !== "全部").map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                {/* 媒体分类 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>
                    <span style={{ color: "#ef4444", marginRight: 3 }}>*</span>媒体分类
                  </label>
                  <select
                    value={addDataForm.mediaCategory}
                    onChange={(e) => setAddDataForm((p) => ({ ...p, mediaCategory: e.target.value }))}
                    style={{ width: "100%", height: 36, padding: "0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13, background: "#fff" }}
                  >
                    <option value="">请选择媒体分类</option>
                    {PLATFORM_CATS.filter((x) => x !== "全部").map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                {/* 媒体属性 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>媒体属性</label>
                  <select
                    value={addDataForm.mediaAttribute}
                    onChange={(e) => setAddDataForm((p) => ({ ...p, mediaAttribute: e.target.value }))}
                    style={{ width: "100%", height: 36, padding: "0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13, background: "#fff" }}
                  >
                    <option value="">请选择媒体属性</option>
                    {MEDIA_ATTRS.filter((x) => x !== "全部").map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                {/* 媒体级别 */}
                <div style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "center", gap: 12 }}>
                  <label style={{ textAlign: "right", fontSize: 13, color: "#334155" }}>媒体级别</label>
                  <select
                    value={addDataForm.mediaLevel}
                    onChange={(e) => setAddDataForm((p) => ({ ...p, mediaLevel: e.target.value }))}
                    style={{ width: "100%", height: 36, padding: "0 12px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 13, background: "#fff" }}
                  >
                    <option value="">请选择媒体级别</option>
                    {MEDIA_LEVELS.filter((x) => x !== "全部").map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-modal-footer">
                <button type="button" className="mt-btn" onClick={() => setIsAddDataOpen(false)}>
                  取消
                </button>
                <button type="button" className="mt-btn primary" onClick={handleSubmitAddData}>
                  提交
                </button>
              </div>
            </section>
          </div>
        )}

        {/* 导入数据弹窗（复用 Excel 导入） */}
        <TopicImportExcelModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onStartBackgroundImport={(res) => {
            setIsImportModalOpen(false);
            onShowToast(`已导入「${res.filename}」中 ${res.validCount} 条有效补充数据`);
          }}
        />

        {/* 事件概述模版配置弹窗（参照 V8） */}
        {isOverviewTplOpen && (
          <div className="mt-modal-mask" onClick={() => setIsOverviewTplOpen(false)}>
            <section
              className="mt-modal"
              style={{ width: 640, maxWidth: "94vw" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mt-modal-header">
                <strong>配置事件概述模版</strong>
                <button type="button" className="mt-btn text" onClick={() => setIsOverviewTplOpen(false)}>
                  <X size={16} />
                </button>
              </div>
              <div className="mt-modal-body" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {OVERVIEW_TEMPLATES.map((tpl) => {
                    const active = activeOverviewTplId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        className={`mt-btn ${active ? "primary" : ""}`}
                        style={{ height: 30, fontSize: 12.5 }}
                        onClick={() => {
                          setActiveOverviewTplId(tpl.id);
                          setOverviewDraft(tpl.build(topic));
                        }}
                      >
                        {tpl.name}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={7}
                  value={overviewDraft}
                  onChange={(e) => setOverviewDraft(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: "1px solid var(--mt-border)",
                    borderRadius: 8,
                    fontSize: 13,
                    lineHeight: 1.75,
                    resize: "vertical",
                  }}
                />
              </div>
              <div className="mt-modal-footer">
                <button
                  type="button"
                  className="mt-btn"
                  onClick={() => {
                    setCustomOverviewText(null);
                    setIsOverviewTplOpen(false);
                    onShowToast("已恢复默认模版内容");
                  }}
                >
                  恢复默认
                </button>
                <button type="button" className="mt-btn" onClick={() => setIsOverviewTplOpen(false)}>
                  取消
                </button>
                <button
                  type="button"
                  className="mt-btn primary"
                  onClick={() => {
                    setCustomOverviewText(overviewDraft.trim() || null);
                    setIsOverviewTplOpen(false);
                    onShowToast("事件概述内容已更新");
                  }}
                >
                  应用修改
                </button>
              </div>
            </section>
          </div>
        )}

        {/* 事件概述快照详情弹窗（通用：数据整理 & 传播分析共用） */}
        {viewingMtSnapshot && (
          <div
            onClick={() => setViewingMtSnapshot(null)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 260,
              background: "rgba(15, 23, 42, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 720,
                maxHeight: "82vh",
                background: "#fff",
                borderRadius: 12,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 20px 50px rgba(15,23,42,0.22)",
              }}
            >
              <div style={{ padding: "12px 18px", borderBottom: "1px solid var(--mt-border-light)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <strong style={{ fontSize: 14.5, color: "var(--mt-text-title)" }}>
                  事件概述快照详情（{viewingMtSnapshot.savedAt}）
                </strong>
                <button type="button" className="mt-btn text" onClick={() => setViewingMtSnapshot(null)}>
                  <X size={16} />
                </button>
              </div>
              <div style={{ padding: 18, overflowY: "auto", lineHeight: 1.9, fontSize: 13.5, color: "var(--mt-text-body)" }}>
                {viewingMtSnapshot.fullContent.split(/\n\s*\n/).map((p, i) => (
                  <p key={i} style={{ margin: i === 0 ? 0 : "10px 0 0", textIndent: "2em", textAlign: "justify" }}>
                    {p.trim()}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
