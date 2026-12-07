import React, { useState } from "react";
import {
  AlertCircle,
  Download,
  Info,
  Pencil,
  Search,
  X,
} from "lucide-react";
import {
  InteractiveTrendChart,
  REPORT_PALETTE,
  TopicActionButton,
  TopicChapterCard,
  TopicChartToolbarActions,
  TopicRadioGroup,
  TopicSegmentedControl,
  TopicSubsection,
  TopicToastBanner,
  TrendChartType,
  TrendResolution,
} from "./TopicReportPrimitives";

import { TopicModuleSkeleton } from "./TopicModuleSkeleton";

interface TimelineItem {
  id: string;
  time: string;
  category: string;
  platform: string;
  author: string;
  mediaAttribute: "新闻媒体" | "商业媒体" | "政务媒体" | "个人"; // 仅 4 类媒体属性
  mediaLevel?: "央级媒体" | "省级主流" | "市级党报" | "商业头部" | "自媒体大V" | "个人认证" | "其他";
  followersCount?: string; // 粉丝数
  title: string;
  snippet: string;
}

interface Candidate {
  id: string;
  title: string;
  snippet: string;
  category: string;
  platform: string;
  author: string;
  mediaAttribute?: "新闻媒体" | "商业媒体" | "政务媒体" | "个人";
  mediaLevel?: "央级媒体" | "省级主流" | "市级党报" | "商业头部" | "自媒体大V" | "个人认证" | "其他";
  followersCount?: string;
  time: string;
}

const renderTwoLineTime = (timeStr: string) => {
  if (!timeStr) return null;
  const parts = timeStr.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (
      <div className="flex flex-col justify-center sm:text-right sm:pr-2.5">
        <span className="font-mono tabular-nums text-xs font-semibold text-gray-700 leading-tight">
          {parts[0]}
        </span>
        <span className="font-mono tabular-nums text-[11px] text-gray-400 leading-tight mt-0.5">
          {parts.slice(1).join(" ")}
        </span>
      </div>
    );
  }
  return (
    <div className="font-mono tabular-nums text-xs text-gray-600 sm:text-right sm:pr-2.5">
      {timeStr}
    </div>
  );
};

export const TimelineSection: React.FC<{ currentStep?: number }> = ({
  currentStep = 30,
}) => {
  // 第 2 步（首发定位：步骤 3~6）之前，完全不展示传播脉络模块
  if (currentStep < 3) {
    return null;
  }
  const [timelineItems, setTimelineItems] = useState<TimelineItem[]>([
    {
      id: "media-1",
      time: "2025-07-02 12:24:32",
      category: "短视频",
      platform: "抖音",
      author: "我是余欢水",
      mediaAttribute: "个人",
      mediaLevel: "自媒体大V",
      followersCount: "128.4万",
      title: "四川雅安废弃百丈湖景区，发现高档“娱乐场所”！普通人消费不起",
      snippet:
        "四川雅安废弃百丈湖景区，发现水面上有高档的木屋会所等娱乐设施，普通老百姓感到消费门槛极高，网友吐槽景区荒废却给特定人群建会所...",
    },
    {
      id: "media-2",
      time: "2025-07-02 12:38:15",
      category: "长视频",
      platform: "哔哩哔哩",
      author: "航拍记录官",
      mediaAttribute: "个人",
      mediaLevel: "自媒体大V",
      followersCount: "66.3万",
      title: "实地航拍四川雅安百丈湖废弃疗养区：数栋高规格木制别墅曝光",
      snippet:
        "极速速递：UP主实地航拍四川雅安神秘百丈湖废弃疗养院区，航拍画面清晰可见数栋高规格奢华木制别墅与观景平台，普通游人望而却步...",
    },
    {
      id: "media-3",
      time: "2025-07-02 12:51:08",
      category: "网站",
      platform: "雅安资讯网",
      author: "雅安本地频道",
      mediaAttribute: "商业媒体",
      mediaLevel: "商业头部",
      followersCount: "18.2万",
      title: "百丈湖废弃风景区内高消费会所引热议，开发商及用地资质受关注",
      snippet:
        "百丈湖废弃风景区内的高额消费娱乐设施，引发了无数网友的热切争论。本地资讯网站深入挖掘背后的开发商以及关联审批资质...",
    },
    {
      id: "media-4",
      time: "2025-07-02 13:05:44",
      category: "APP",
      platform: "今日头条",
      author: "川蜀观察",
      mediaAttribute: "新闻媒体",
      mediaLevel: "省级主流",
      followersCount: "82.5万",
      title: "废弃景区变身高端隐秘会所？记者实地探访雅安百丈湖争议建筑",
      snippet:
        "头条热榜：四川废置景区惊现高端隐秘会所，知情人士直指普通游客难以进入，记者前往现场核实建筑规划与开放情况...",
    },
    {
      id: "media-5",
      time: "2025-07-02 13:22:19",
      category: "问政平台",
      platform: "四川问政平台",
      author: "市民王先生",
      mediaAttribute: "政务媒体",
      mediaLevel: "省级主流",
      followersCount: "45.6万",
      title: "关于反映雅安百丈湖景区公共绿地疑似违规建设私人会所的投诉件",
      snippet:
        "市民在问政平台留言反映：百丈湖风景区本应面向公众开放，现出现高门槛封闭会所，恳请自然资源及文旅部门核查用地合规性并公开回复...",
    },
    {
      id: "media-6",
      time: "2025-07-02 13:40:27",
      category: "社交媒体",
      platform: "微博",
      author: "蜀中热点速递",
      mediaAttribute: "个人",
      mediaLevel: "个人认证",
      followersCount: "34.8万",
      title: "#雅安废弃景区现高档娱乐场所# 生态红线与公共资源归属引发全网热议",
      snippet:
        "【话题热议】废弃多年的百丈湖风景区，本应恢复生态或对公众开放，今日却被曝建起高消费会所，话题在社交媒体迅速升温...",
    },
  ]);

  const [candidatesDb, setCandidatesDb] = useState<Record<string, Candidate[]>>({
    "media-1": [
      { id: "c-1-1", title: "四川雅安废弃百丈湖景区，发现高档“娱乐场所”！普通人消费不起", snippet: "四川雅安废弃百丈湖景区，发现高档“娱乐场所”！普通人消费不起", category: "短视频", platform: "抖音", author: "我是余欢水", time: "2025-07-02 12:24:32" },
      { id: "c-1-2", title: "实拍雅安百丈湖封闭园区，普通游客被拦门外引发热议", snippet: "实拍雅安百丈湖封闭园区，普通游客被拦门外引发热议", category: "短视频", platform: "抖音", author: "川西行者", time: "2025-07-02 12:44:33" },
      { id: "c-1-3", title: "废弃景区里的神秘木屋会所，当地居民这样回应", snippet: "废弃景区里的神秘木屋会所，当地居民这样回应", category: "短视频", platform: "快手", author: "雅安生活录", time: "2025-07-02 15:14:45" },
      { id: "c-1-4", title: "百丈湖景区改造争议持续发酵，航拍对比五年前后变化", snippet: "百丈湖景区改造争议持续发酵，航拍对比五年前后变化", category: "短视频", platform: "抖音", author: "我是余欢水", time: "2025-07-02 18:31:16" },
    ],
    "media-2": [
      { id: "c-2-1", title: "实地航拍四川雅安百丈湖废弃疗养区：数栋高规格木制别墅曝光", snippet: "实地航拍四川雅安百丈湖废弃疗养区：数栋高规格木制别墅曝光", category: "长视频", platform: "哔哩哔哩", author: "航拍记录官", time: "2025-07-02 12:38:15" },
      { id: "c-2-2", title: "【高清探秘】废置多年的疗养庄园里，竟然有上万一晚的奢华木屋？", snippet: "【高清探秘】废置多年的疗养庄园里，竟然有上万一晚的奢华木屋？", category: "长视频", platform: "哔哩哔哩", author: "探访纪实", time: "2025-07-02 14:12:11" },
      { id: "c-2-3", title: "深度回访：雅安百丈湖奢华木屋与周边生态保护区边界实测", snippet: "深度回访：雅安百丈湖奢华木屋与周边生态保护区边界实测", category: "长视频", platform: "西瓜视频", author: "西南纪实", time: "2025-07-02 16:55:00" },
      { id: "c-2-4", title: "百丈湖争议建筑全貌解析：审批历史与现状梳理", snippet: "百丈湖争议建筑全貌解析：审批历史与现状梳理", category: "长视频", platform: "哔哩哔哩", author: "航拍记录官", time: "2025-07-02 20:44:19" },
    ],
    "media-3": [
      { id: "c-3-1", title: "百丈湖废弃风景区内高消费会所引热议，开发商及用地资质受关注", snippet: "百丈湖废弃风景区内高消费会所引热议，开发商及用地资质受关注", category: "网站", platform: "雅安资讯网", author: "雅安本地频道", time: "2025-07-02 12:51:08" },
      { id: "c-3-2", title: "爆料：废弃多年景区大兴土木建神秘别墅，消费极高", snippet: "爆料：废弃多年景区大兴土木建神秘别墅，消费极高", category: "网站", platform: "四川在线", author: "民生记者站", time: "2025-07-02 13:10:05" },
      { id: "c-3-3", title: "雅安主流本地网站聚焦：百丈湖景区的高端会所之谜", snippet: "雅安主流本地网站聚焦：百丈湖景区的高端会所之谜", category: "网站", platform: "雅安资讯网", author: "雅安本地频道", time: "2025-07-02 15:56:40" },
      { id: "c-3-4", title: "百丈湖废置度假村违建事件进一步跟踪报道", snippet: "百丈湖废置度假村违建事件进一步跟踪报道", category: "网站", platform: "封面新闻网", author: "调查新闻部", time: "2025-07-03 09:12:00" },
    ],
    "media-4": [
      { id: "c-4-1", title: "废弃景区变身高端隐秘会所？记者实地探访雅安百丈湖争议建筑", snippet: "废弃景区变身高端隐秘会所？记者实地探访雅安百丈湖争议建筑", category: "APP", platform: "今日头条", author: "川蜀观察", time: "2025-07-02 13:05:44" },
      { id: "c-4-2", title: "废品还是豪邸？客户端热议百丈湖私人别墅高消行为", snippet: "废品还是豪邸？客户端热议百丈湖私人别墅高消行为", category: "APP", platform: "澎湃新闻", author: "澎湃调查", time: "2025-07-02 14:15:30" },
      { id: "c-4-3", title: "网曝四川雅安知名废弃风景区违规建立高档社交聚所", snippet: "网曝四川雅安知名废弃风景区违规建立高档社交聚所", category: "APP", platform: "今日头条", author: "川蜀观察", time: "2025-07-02 17:05:01" },
      { id: "c-4-4", title: "四川百丈湖绿化侵占案后续：当地自然资源局回应核查进展", snippet: "四川百丈湖绿化侵占案后续：当地自然资源局回应核查进展", category: "APP", platform: "川观新闻", author: "政经频道", time: "2025-07-03 11:24:19" },
    ],
    "media-5": [
      { id: "c-5-1", title: "关于反映雅安百丈湖景区公共绿地疑似违规建设私人会所的投诉件", snippet: "关于反映雅安百丈湖景区公共绿地疑似违规建设私人会所的投诉件", category: "问政平台", platform: "四川问政平台", author: "市民王先生", time: "2025-07-02 13:22:19" },
      { id: "c-5-2", title: "百丈湖景区规划用途是否变更？市民在问政平台发起联名咨询", snippet: "百丈湖景区规划用途是否变更？市民在问政平台发起联名咨询", category: "问政平台", platform: "领导留言板", author: "雅安热心市民", time: "2025-07-02 15:00:22" },
      { id: "c-5-3", title: "部门受理回执：雅安名山区文旅及自规部门已介入现场核查", snippet: "部门受理回执：雅安名山区文旅及自规部门已介入现场核查", category: "问政平台", platform: "四川问政平台", author: "问政办回复", time: "2025-07-02 17:28:44" },
      { id: "c-5-4", title: "关于百丈湖历史遗留康养项目整顿方案的公开答复", snippet: "关于百丈湖历史遗留康养项目整顿方案的公开答复", category: "问政平台", platform: "四川问政平台", author: "名山区政府办", time: "2025-07-03 10:09:12" },
    ],
    "media-6": [
      { id: "c-6-1", title: "#雅安废弃景区现高档娱乐场所# 生态红线与公共资源归属引发全网热议", snippet: "#雅安废弃景区现高档娱乐场所# 生态红线与公共资源归属引发全网热议", category: "社交媒体", platform: "微博", author: "蜀中热点速递", time: "2025-07-02 13:40:27" },
      { id: "c-6-2", title: "【深度曝光】百丈湖废置荒野建富豪会所，公共景区为何普通人进不去？", snippet: "【深度曝光】百丈湖废置荒野建富豪会所，公共景区为何普通人进不去？", category: "社交媒体", platform: "微信公众号", author: "西南民生观察", time: "2025-07-02 15:10:00" },
      { id: "c-6-3", title: "小红书网友实地打卡百丈湖周边：湖景很美但核心区确实封闭管理", snippet: "小红书网友实地打卡百丈湖周边：湖景很美但核心区确实封闭管理", category: "社交媒体", platform: "小红书", author: "爱旅行的小陈", time: "2025-07-02 16:58:12" },
      { id: "c-6-4", title: "百丈湖争议会所到底拆不拆？社交媒体评论区观点汇总", snippet: "百丈湖争议会所到底拆不拆？社交媒体评论区观点汇总", category: "社交媒体", platform: "微博", author: "蜀中热点速递", time: "2025-07-02 19:33:04" },
    ],
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<TimelineItem | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingCandidate, setPendingCandidate] = useState<Candidate | null>(
    null,
  );

  // Chart controls
  const [totalChartType, setTotalChartType] = useState<TrendChartType>("line");
  const [incChartType, setIncChartType] = useState<TrendChartType>("line");
  const [segmentChartType, setSegmentChartType] =
    useState<TrendChartType>("line");

  const [totalRes, setTotalRes] = useState<TrendResolution>("day");
  const [incRes, setIncRes] = useState<TrendResolution>("day");
  const [segmentRes, setSegmentRes] = useState<TrendResolution>("day");

  const [totalStartDate, setTotalStartDate] = useState("2026-05-21");
  const [totalEndDate, setTotalEndDate] = useState("2026-06-19");
  const [incStartDate, setIncStartDate] = useState("2026-05-21");
  const [incEndDate, setIncEndDate] = useState("2026-06-19");
  const [segmentStartDate, setSegmentStartDate] = useState("2026-05-21");
  const [segmentEndDate, setSegmentEndDate] = useState("2026-06-19");

  const totalCurveData = [
    { label: "2026-05-21", val: 3477 },
    { label: "05-25", val: 7445 },
    { label: "05-26", val: 10887 },
    { label: "05-27", val: 12370 },
    { label: "05-28", val: 14347 },
    { label: "05-29", val: 17784 },
    { label: "05-30", val: 19269 },
    { label: "05-31", val: 20746 },
    { label: "06-01", val: 22228 },
    { label: "06-02", val: 23711 },
    { label: "06-03", val: 25191 },
    { label: "06-04", val: 26685 },
    { label: "06-05", val: 28179 },
    { label: "06-06", val: 29667 },
    { label: "06-07", val: 31640 },
    { label: "06-08", val: 33122 },
    { label: "06-09", val: 35093 },
    { label: "06-10", val: 36579 },
    { label: "06-11", val: 38061 },
    { label: "06-12", val: 39549 },
    { label: "06-13", val: 41036 },
    { label: "06-14", val: 42513 },
    { label: "06-15", val: 43993 },
    { label: "06-16", val: 45975 },
    { label: "06-17", val: 47449 },
    { label: "06-18", val: 50411 },
    { label: "06-19", val: 53950 },
  ];

  const incCurveData = [
    { label: "2026-05-21", val: 3477 },
    { label: "05-22", val: 3968 },
    { label: "05-23", val: 3442 },
    { label: "05-24", val: 1483 },
    { label: "05-25", val: 1977 },
    { label: "05-26", val: 3437 },
    { label: "05-27", val: 1485 },
    { label: "05-28", val: 1477 },
    { label: "05-29", val: 1482 },
    { label: "05-30", val: 1483 },
    { label: "05-31", val: 1480 },
    { label: "06-01", val: 1494 },
    { label: "06-02", val: 1494 },
    { label: "06-03", val: 1488 },
    { label: "06-04", val: 1973 },
    { label: "06-05", val: 1482 },
    { label: "06-06", val: 1971 },
    { label: "06-07", val: 1486 },
    { label: "06-08", val: 1482 },
    { label: "06-09", val: 1488 },
    { label: "06-10", val: 1487 },
    { label: "06-11", val: 1477 },
    { label: "06-12", val: 1480 },
    { label: "06-13", val: 1982 },
    { label: "06-14", val: 1474 },
    { label: "06-15", val: 1481 },
    { label: "06-16", val: 1481 },
    { label: "06-17", val: 1477 },
    { label: "06-18", val: 0 },
    { label: "2026-06-19", val: 2062 },
  ];

  const segmentDates = [
    "2026-05-21",
    "05-23",
    "05-25",
    "05-27",
    "05-29",
    "05-31",
    "06-02",
    "06-04",
    "06-06",
    "06-08",
    "06-10",
    "06-12",
    "06-14",
    "06-16",
    "06-18",
    "2026-06-19",
  ];
  const segmentSeries = [
    {
      name: "社交媒体",
      color: REPORT_PALETTE[0],
      values: [
        2820, 3410, 2340, 620, 910, 2560, 740, 890, 1480, 960, 720, 1620, 940,
        1020, 480, 1180,
      ],
    },
    {
      name: "短视频",
      color: REPORT_PALETTE[1],
      values: [
        1040, 1180, 1360, 1610, 1480, 1290, 1140, 960, 1080, 1120, 1340, 980,
        1180, 1020, 640, 1320,
      ],
    },
    {
      name: "APP",
      color: REPORT_PALETTE[2],
      values: [
        210, 240, 290, 320, 380, 260, 350, 410, 320, 290, 360, 280, 310, 270,
        180, 430,
      ],
    },
    {
      name: "网站及其他",
      color: REPORT_PALETTE[4],
      values: [
        110, 100, 140, 190, 170, 120, 180, 150, 160, 140, 150, 130, 160, 140,
        90, 210,
      ],
    },
  ];

  const getCandidatesForActiveItem = () => {
    if (!activeItem) return [];
    const rawList = candidatesDb[activeItem.id] || [];
    if (!searchKeyword.trim()) return rawList;
    const kw = searchKeyword.trim().toLowerCase();
    return rawList.filter(
      (c) =>
        c.title.toLowerCase().includes(kw) ||
        c.snippet.toLowerCase().includes(kw) ||
        c.author.toLowerCase().includes(kw) ||
        c.platform.toLowerCase().includes(kw),
    );
  };

  const handleOpenEditModal = (item: TimelineItem) => {
    setActiveItem(item);
    setSearchKeyword("");
    setIsEditModalOpen(true);
  };

  const handleTriggerSetFirst = (candidate: Candidate) => {
    setPendingCandidate(candidate);
    setIsConfirmOpen(true);
  };

  const handleConfirmSetFirstWithDelete = () => {
    if (!activeItem || !pendingCandidate) return;
    const targetTime = new Date(pendingCandidate.time).getTime();
    const allCandidates = candidatesDb[activeItem.id] || [];
    const filteredCandidates = allCandidates.filter(
      (c) => new Date(c.time).getTime() >= targetTime,
    );

    setCandidatesDb((prev) => ({
      ...prev,
      [activeItem.id]: filteredCandidates,
    }));

    setTimelineItems((prev) =>
      prev.map((item) =>
        item.id === activeItem.id
          ? {
              ...item,
              time: pendingCandidate.time,
              title: pendingCandidate.title,
              snippet: pendingCandidate.snippet,
              author: pendingCandidate.author,
              platform: pendingCandidate.platform,
              mediaAttribute: pendingCandidate.mediaAttribute || item.mediaAttribute,
              followersCount: pendingCandidate.followersCount || item.followersCount,
            }
          : item,
      ),
    );

    setIsConfirmOpen(false);
    setIsEditModalOpen(false);
    showToast(
      `已将「${pendingCandidate.platform} · ${pendingCandidate.author}」设为首发，并同步清理更早关联数据`,
    );
  };

  const handleConfirmSetFirstKeepData = () => {
    if (!activeItem || !pendingCandidate) return;
    setTimelineItems((prev) =>
      prev.map((item) =>
        item.id === activeItem.id
          ? {
              ...item,
              time: pendingCandidate.time,
              title: pendingCandidate.title,
              snippet: pendingCandidate.snippet,
              author: pendingCandidate.author,
              platform: pendingCandidate.platform,
              mediaAttribute: pendingCandidate.mediaAttribute || item.mediaAttribute,
              followersCount: pendingCandidate.followersCount || item.followersCount,
            }
          : item,
      ),
    );

    setIsConfirmOpen(false);
    setIsEditModalOpen(false);
    showToast(
      `已将「${pendingCandidate.platform} · ${pendingCandidate.author}」修改为首发发布数据`,
    );
  };

  const getIsCurrentlyFirst = (candidate: Candidate, item: TimelineItem) =>
    candidate.time === item.time && candidate.title === item.title;

  const renderTrendLeftControls = (
    chartType: TrendChartType,
    setChartType: (t: TrendChartType) => void,
  ) => (
    <TopicSegmentedControl
      size="xs"
      value={chartType}
      onChange={setChartType}
      options={[
        { label: "折线图", value: "line" },
        { label: "阶梯图", value: "step" },
        { label: "面积图", value: "area" },
      ]}
    />
  );

  const renderTrendRightActions = (
    res: TrendResolution,
    setRes: (r: TrendResolution) => void,
    start: string,
    setStart: (v: string) => void,
    end: string,
    setEnd: (v: string) => void,
    label: string,
    targetId: string,
  ) => (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1 px-2 py-1 border border-[#DED6C6] rounded-md bg-[#FAF7F0] text-gray-700 focus-within:border-[#8C6B39]">
        <input
          type="date"
          value={start}
          onChange={(e) => {
            setStart(e.target.value);
            showToast(`${label}时间范围已更新：${e.target.value} 至 ${end}`);
          }}
          className="font-mono tabular-nums text-[11px] outline-none bg-transparent text-gray-700 cursor-pointer"
        />
        <span className="text-gray-400 text-[11px]">~</span>
        <input
          type="date"
          value={end}
          onChange={(e) => {
            setEnd(e.target.value);
            showToast(`${label}时间范围已更新：${start} 至 ${e.target.value}`);
          }}
          className="font-mono tabular-nums text-[11px] outline-none bg-transparent text-gray-700 cursor-pointer"
        />
      </div>

      <TopicRadioGroup
        value={res}
        onChange={setRes}
        options={[
          { label: "按月", value: "month" },
          { label: "按天", value: "day" },
          { label: "按时", value: "hour" },
        ]}
      />

      <TopicChartToolbarActions
        title={label}
        targetId={targetId}
        onNotify={showToast}
      />
    </div>
  );

  return (
    <>
      <TopicToastBanner message={toastMessage} />

      <TopicChapterCard
        id="脉络"
        indexLabel="02"
        title="传播脉络"
        subtitle="首发溯源与分时演化趋势"
      >
        {/* 1. 媒体首发 (对应第 2 步: 首发定位，步骤 3~6。步骤 6 分析中展示骨架，>= 7 分析完成后展示内容) */}
        <TopicSubsection
          id="step-target-timeline-first"
          title="媒体首发"
          actions={
            currentStep >= 7 ? (
              <TopicActionButton
                onClick={() =>
                  showToast("媒体首发传播脉络表已开始导出下载...")
                }
              >
                <Download className="w-3.5 h-3.5 text-[#8C6B39]" />
                <span>导出数据</span>
              </TopicActionButton>
            ) : undefined
          }
        >
          {currentStep < 7 ? (
            <TopicModuleSkeleton
              type="list"
              title="媒体首发"
              stepName="首发定位分析中（数据抽样、范围确认、AI首发识别、各平台首发时间确认）"
              stepIndex={currentStep}
              height={220}
            />
          ) : (
            <div className="relative flex flex-col">
              <div
                className="hidden sm:block absolute left-[108px] top-4 bottom-4 w-px bg-[#E2DCCE]"
                aria-hidden="true"
              />

              {timelineItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-0 py-3 px-2 border-b border-dashed border-[#ECE6DB] last:border-b-0 hover:bg-[#FAF7F0]/60 rounded transition-colors relative z-10"
                >
                  <div className="sm:w-[88px] shrink-0">
                    {renderTwoLineTime(item.time)}
                  </div>

                  <div className="hidden sm:flex w-[24px] shrink-0 items-center justify-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#8C6B39]" />
                  </div>

                  <div className="sm:w-[200px] lg:w-[220px] shrink-0 flex flex-col justify-center gap-1.5 pr-3">
                    <div className="flex items-center gap-1.5 text-xs text-gray-700 truncate">
                      <span className="font-bold text-[#593E1A] shrink-0">
                        {item.category}
                      </span>
                      <span className="text-gray-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-gray-800 font-semibold shrink-0">{item.platform}</span>
                      <span className="text-gray-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-gray-600 truncate">{item.author}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] leading-none flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded font-medium shrink-0 border ${
                          item.mediaAttribute === "新闻媒体"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : item.mediaAttribute === "政务媒体"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : item.mediaAttribute === "商业媒体"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-gray-100 text-gray-700 border-gray-200"
                        }`}
                      >
                        {item.mediaAttribute || "个人"}
                      </span>
                      <span className="text-gray-300">|</span>
                      <span className="text-gray-500 font-mono text-[11px] shrink-0">
                        粉丝 {item.followersCount || "10万+"}
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex-1 min-w-0 text-[13px] font-medium text-[#2C2218] truncate pr-4"
                    title={item.title}
                  >
                    {item.title}
                  </div>

                  <div className="shrink-0 flex justify-end">
                    <TopicActionButton
                      onClick={() => handleOpenEditModal(item)}
                      className="py-1 px-2.5"
                    >
                      <Pencil className="w-3 h-3 text-[#8C6B39]" />
                      <span>修改首发</span>
                    </TopicActionButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TopicSubsection>

        {/* 第 4 步: 趋势分析 (步骤 9~11)。每个子任务分析独立解锁展示 */}
        {/* 2. 事件趋势（全量：step 9 全量趋势分析，>= 10 完成展示真实内容） */}
        {currentStep >= 9 && (
          <TopicSubsection
            id="step-target-9"
            title="事件趋势（全量）"
            leftControls={
              currentStep >= 10
                ? renderTrendLeftControls(totalChartType, setTotalChartType)
                : undefined
            }
            actions={
              currentStep >= 10
                ? renderTrendRightActions(
                    totalRes,
                    setTotalRes,
                    totalStartDate,
                    setTotalStartDate,
                    totalEndDate,
                    setTotalEndDate,
                    "事件趋势（全量）",
                    "step-target-9"
                  )
                : undefined
            }
          >
            {currentStep < 10 ? (
              <TopicModuleSkeleton
                type="chart"
                title="事件趋势全量走势"
                stepName="趋势分析（全量趋势分析中）"
                stepIndex={currentStep}
                height={260}
              />
            ) : (
              <div className="border border-[#ECE6DB] rounded-lg p-4 bg-white">
                <InteractiveTrendChart
                  dates={totalCurveData.map((d) => d.label)}
                  series={[
                    {
                      name: "累计信息量",
                      color: REPORT_PALETTE[0],
                      values: totalCurveData.map((d) => d.val),
                    },
                  ]}
                  chartType={totalChartType}
                  resolution={totalRes}
                  height={280}
                />
              </div>
            )}
          </TopicSubsection>
        )}

        {/* 3. 事件趋势（增量：step 10 增量趋势分析，>= 11 完成展示真实内容） */}
        {currentStep >= 10 && (
          <TopicSubsection
            id="step-target-10"
            title="事件趋势（增量）"
            leftControls={
              currentStep >= 11
                ? renderTrendLeftControls(incChartType, setIncChartType)
                : undefined
            }
            actions={
              currentStep >= 11
                ? renderTrendRightActions(
                    incRes,
                    setIncRes,
                    incStartDate,
                    setIncStartDate,
                    incEndDate,
                    setIncEndDate,
                    "事件趋势（增量）",
                    "step-target-10"
                  )
                : undefined
            }
          >
            {currentStep < 11 ? (
              <TopicModuleSkeleton
                type="chart"
                title="事件趋势增量走势"
                stepName="趋势分析（增量分析中）"
                stepIndex={currentStep}
                height={260}
              />
            ) : (
              <>
                <div className="mb-4 bg-[#FAF7F0] border border-[#ECE6DB] rounded-md px-4 py-2.5 text-xs text-[#593E1A] flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#8C6B39] shrink-0" />
                  <span className="leading-relaxed">
                    传播时长共{" "}
                    <strong className="font-mono tabular-nums">30天02小时33分</strong>
                    ，共传播{" "}
                    <strong className="font-mono tabular-nums">53,950</strong> 条。在{" "}
                    <span className="font-mono tabular-nums font-semibold">
                      2026-05-22 00:00:00
                    </span>{" "}
                    达到传播峰值，峰值为{" "}
                    <strong className="font-mono tabular-nums text-[#5C2B1D]">
                      3,968
                    </strong>{" "}
                    条
                  </span>
                </div>

                <div className="border border-[#ECE6DB] rounded-lg p-4 bg-white">
                  <InteractiveTrendChart
                    dates={incCurveData.map((d) => d.label)}
                    series={[
                      {
                        name: "新增信息量",
                        color: REPORT_PALETTE[3],
                        values: incCurveData.map((d) => d.val),
                      },
                    ]}
                    chartType={incChartType}
                    resolution={incRes}
                    height={280}
                  />
                </div>
              </>
            )}
          </TopicSubsection>
        )}

        {/* 4. 事件趋势（平台类型：step 11 平台类型趋势分析，>= 12 完成展示真实内容，不展示平台分类图例） */}
        {currentStep >= 11 && (
          <TopicSubsection
            id="step-target-11"
            title="事件趋势（平台类型）"
            leftControls={
              currentStep >= 12
                ? renderTrendLeftControls(segmentChartType, setSegmentChartType)
                : undefined
            }
            actions={
              currentStep >= 12
                ? renderTrendRightActions(
                    segmentRes,
                    setSegmentRes,
                    segmentStartDate,
                    setSegmentStartDate,
                    segmentEndDate,
                    setSegmentEndDate,
                    "事件趋势（平台类型）",
                    "step-target-11"
                  )
                : undefined
            }
          >
            {currentStep < 12 ? (
              <TopicModuleSkeleton
                type="chart"
                title="事件趋势平台类型走势"
                stepName="趋势分析（平台类型趋势分析中）"
                stepIndex={currentStep}
                height={260}
              />
            ) : (
              <div className="border border-[#ECE6DB] rounded-lg p-4 bg-white">
                <InteractiveTrendChart
                  dates={segmentDates}
                  series={segmentSeries}
                  chartType={segmentChartType}
                  resolution={segmentRes}
                  showLegend={false}
                  height={290}
                />
              </div>
            )}
          </TopicSubsection>
        )}
      </TopicChapterCard>

      {/* 修改首发弹窗 */}
      {isEditModalOpen && activeItem && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-[1.5px] z-[120] flex items-center justify-center p-4"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-5xl rounded-lg shadow-2xl border border-[#E2DCCE] flex flex-col overflow-hidden max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#FAF7F0] px-6 py-4 border-b border-[#E2DCCE] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <h3 className="font-bold text-[#2C2218] text-[15px]">
                  修改首发
                </h3>
                <span className="text-xs text-gray-500">
                  {activeItem.category} · {activeItem.platform}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="检索标题、作者或平台..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#DED6C6] rounded-md outline-none focus:border-[#8C6B39] w-56"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="text-gray-400 hover:text-[#2C2218] p-1 rounded-md hover:bg-[#EFEAE0] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="border border-[#E2DCCE] rounded-md overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF7F0] border-b border-[#E2DCCE] font-bold text-[#593E1A]">
                      <th className="px-4 py-3 w-[25%] border-r border-[#ECE6DB]">
                        标题
                      </th>
                      <th className="px-4 py-3 w-[27%] border-r border-[#ECE6DB]">
                        内容摘要
                      </th>
                      <th className="px-4 py-3 text-center w-[20%] border-r border-[#ECE6DB]">
                        来源 / 作者
                      </th>
                      <th className="px-4 py-3 text-center w-[18%] border-r border-[#ECE6DB]">
                        发布时间
                      </th>
                      <th className="px-4 py-3 text-center w-[10%]">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE6DB]">
                    {getCandidatesForActiveItem().length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-12 text-center text-gray-400 bg-[#FCFBF8]"
                        >
                          暂无符合检索条件的备选首发记录
                        </td>
                      </tr>
                    ) : (
                      getCandidatesForActiveItem().map((cand) => {
                        const isCurrentFirst = getIsCurrentlyFirst(
                          cand,
                          activeItem,
                        );
                        return (
                          <tr
                            key={cand.id}
                            className={`transition-colors ${
                              isCurrentFirst
                                ? "bg-[#FAF6EE]"
                                : "bg-white hover:bg-[#FAF7F0]/50"
                            }`}
                          >
                            <td className="px-4 py-3 font-medium text-[#2C2218] border-r border-[#ECE6DB] align-middle">
                              {cand.title}
                            </td>
                            <td className="px-4 py-3 text-gray-600 leading-relaxed border-r border-[#ECE6DB] align-middle">
                              {cand.snippet}
                            </td>
                            <td className="px-4 py-3 text-center border-r border-[#ECE6DB] align-middle">
                              <div className="text-gray-800 font-semibold">
                                {cand.platform}
                              </div>
                              <div className="text-[11px] text-[#8C6B39] mt-0.5">
                                {cand.author}
                              </div>
                              <div className="flex items-center justify-center gap-1 mt-1 text-[10px]">
                                <span className="px-1.5 py-0.2 rounded bg-[#FAF2E6] text-[#8C6B39] border border-[#ECDCC7]">
                                  {cand.mediaAttribute || "个人"}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center font-mono tabular-nums text-gray-600 border-r border-[#ECE6DB] align-middle">
                              {cand.time}
                            </td>
                            <td className="px-4 py-3 text-center align-middle">
                              {isCurrentFirst ? (
                                <span className="text-gray-400 font-medium">
                                  当前首发
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleTriggerSetFirst(cand)}
                                  className="text-[#8C6B39] hover:text-[#5C2B1D] font-bold cursor-pointer hover:underline transition-colors"
                                >
                                  设为首发
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 二次确认弹窗 */}
      {isConfirmOpen && pendingCandidate && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-[1.5px] z-[160] flex items-center justify-center p-4"
          onClick={() => setIsConfirmOpen(false)}
        >
          <div
            className="bg-white w-full max-w-md rounded-lg shadow-2xl border border-[#E2DCCE] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#FAF7F0] border-b border-[#E2DCCE] flex items-center justify-between">
              <span className="font-bold text-[#2C2218] text-sm">提示</span>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="text-gray-400 hover:text-[#2C2218] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 flex items-start gap-3.5">
              <span className="bg-[#FAF6EE] border border-[#DECEB0] p-2 rounded-full text-[#8C6B39] shrink-0">
                <AlertCircle className="w-5 h-5" />
              </span>
              <div className="text-left flex-1 pt-0.5">
                <p className="font-semibold text-[#2C2218] text-[14px] leading-relaxed">
                  是否将该数据修改为首发数据，并删除此数据发布时间之前的数据？
                </p>
              </div>
            </div>

            <div className="bg-[#FAF7F0] px-5 py-3 border-t border-[#ECE6DB] flex items-center justify-end gap-2.5">
              <TopicActionButton onClick={() => setIsConfirmOpen(false)}>
                再想想
              </TopicActionButton>
              <TopicActionButton onClick={handleConfirmSetFirstKeepData}>
                不删除
              </TopicActionButton>
              <button
                type="button"
                onClick={handleConfirmSetFirstWithDelete}
                className="px-4 py-1.5 bg-[#8C6B39] hover:bg-[#72542B] text-white font-semibold rounded-md text-xs transition-colors cursor-pointer"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
