import React, { useMemo, useState } from "react";
import { BarChart2, Flame, MapPin } from "lucide-react";
import {
  REPORT_PALETTE,
  TopicChapterCard,
  TopicChartToolbarActions,
  TopicPaginationBar,
  TopicSubsection,
  TopicToastBanner,
} from "./TopicReportPrimitives";
import { TopicModuleSkeleton } from "./TopicModuleSkeleton";

interface HotListItem {
  platform: string;
  title: string;
  rank: number;
  heat: number;
  startTime: string;
  endTime: string;
  highestRank: number;
  highestHeat: number;
  duration: string;
  inList?: boolean;
  region?: string;
}

const HotPlatformIcon: React.FC<{ platform: string }> = ({ platform }) => {
  if (platform.includes("微博")) {
    return (
      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#FFD000] via-[#FF8A00] to-[#E6162D] flex items-center justify-center shrink-0 shadow-2xs">
        <svg viewBox="0 0 24 24" fill="white" className="w-3.5 h-3.5">
          <path d="M12 4c-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm2.5 11c-1.4.8-3.5.7-4.8-.2-1.3-.9-1.5-2.2-.4-3 .8-.6 2.3-.6 3.6.2 1.2.7 1.4 2.1 0 3zm.8-4.5c-.3-.2-.5-.3-.9-.2.5-.5.6-1 .2-1.4-.4-.4-1.1-.3-1.6.2-.2-.4-.3-.7-.9-.4-.3-1.1-.1-1.6.3-1 .9-1.2 2.7-.4 4.1.8 1.4 2.3 2.1 3.5 1.7 1.2-.4 1.7-1.7 1.5-3.8z" />
        </svg>
      </div>
    );
  }
  if (platform.includes("抖音")) {
    return (
      <div className="w-5 h-5 rounded-[5px] bg-[#161823] flex items-center justify-center shrink-0 shadow-2xs">
        <svg viewBox="0 0 24 24" fill="white" className="w-3.5 h-3.5">
          <path d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-5.201 1.743l-.068-.112a2.898 2.898 0 0 1 2.373-4.529c.356 0 .698.064 1.015.182V9.378a6.34 6.34 0 0 0-1.015-.082 6.344 6.344 0 0 0-6.344 6.344 6.344 6.344 0 0 0 10.83 4.493 6.31 6.31 0 0 0 1.858-4.493V8.895a8.217 8.217 0 0 0 4.772 1.517v-3.48a4.836 4.836 0 0 1-1.005-.246z" />
        </svg>
      </div>
    );
  }
  if (platform.includes("头条")) {
    return (
      <div className="w-5 h-5 rounded-[4px] bg-[#ED4040] flex items-center justify-center shrink-0 shadow-2xs text-[9px] font-black text-white leading-none tracking-tighter">
        头条
      </div>
    );
  }
  if (platform.includes("百度")) {
    return (
      <div className="w-5 h-5 rounded-full bg-[#2932E1] flex items-center justify-center shrink-0 shadow-2xs">
        <svg viewBox="0 0 24 24" fill="white" className="w-3.5 h-3.5">
          <circle cx="8" cy="8" r="2" />
          <circle cx="16" cy="8" r="2" />
          <circle cx="6" cy="14" r="1.5" />
          <circle cx="18" cy="14" r="1.5" />
          <path d="M12 11c-2.5 0-4.5 1.8-4.5 4 0 1.7 1.5 3 4.5 3s4.5-1.3 4.5-3c0-2.2-2-4-4-4z" />
        </svg>
      </div>
    );
  }
  if (platform.includes("网易")) {
    return (
      <div className="w-5 h-5 rounded-[4px] bg-[#D43C33] flex items-center justify-center shrink-0 shadow-2xs text-[9px] font-black text-white leading-none tracking-tighter">
        网易
      </div>
    );
  }
  if (platform.includes("腾讯")) {
    return (
      <div className="w-5 h-5 rounded-[4px] bg-[#1E6FFF] flex items-center justify-center shrink-0 shadow-2xs text-[9px] font-black text-white leading-none tracking-tighter">
        腾讯
      </div>
    );
  }
  return (
    <div className="w-5 h-5 rounded-[4px] bg-[#8C6B39] flex items-center justify-center shrink-0 text-[9px] font-bold text-white">
      热
    </div>
  );
};

export function getPlatformShortName(platform: string): string {
  if (!platform) return "热榜";
  if (platform.includes("微博")) return "微博";
  if (platform.includes("抖音")) return "抖音";
  if (platform.includes("头条")) return "头条";
  if (platform.includes("百度")) return "百度";
  if (platform.includes("网易")) return "网易";
  if (platform.includes("腾讯")) return "腾讯";
  if (platform.includes("快手")) return "快手";
  if (platform.includes("知乎")) return "知乎";
  if (platform.includes("哔哩") || platform.includes("B站") || platform.includes("bilibili")) return "B站";
  return platform.replace(/(热搜榜|热榜|热门排行|热门话题|热议榜|社会榜|榜)/g, "").trim() || platform;
}

const formatCompactHeat = (val: number): string => {
  if (!val || val <= 0) return "0";
  if (val >= 10000) {
    return `${(val / 10000).toFixed(1)}w`;
  }
  return val.toLocaleString();
};

const RAW_BASE_HOT_ITEMS: HotListItem[] = [
  {
    platform: "腾讯网热门排行",
    title: "西安警方打掉A级通缉犯及涉民生诈骗犯罪团伙",
    rank: 0,
    heat: 0,
    startTime: "2026-06-18 14:12:35",
    endTime: "2026-06-19 10:30:11",
    highestRank: 12,
    highestHeat: 0,
    duration: "15小时51分钟",
  },
  {
    platform: "网易热议榜",
    title: "西安=武汉，两城高速互通重点工程迎来突破进展",
    rank: 0,
    heat: 0,
    startTime: "2026-06-18 12:05:14",
    endTime: "2026-06-19 09:12:45",
    highestRank: 16,
    highestHeat: 0,
    duration: "7小时51分钟",
  },
  {
    platform: "今日头条热搜",
    title: "周传雄西安演唱会火热开唱 万人现场大合唱泪流满面",
    rank: 0,
    heat: 0,
    startTime: "2026-06-18 09:15:22",
    endTime: "2026-06-18 12:19:26",
    highestRank: 14,
    highestHeat: 3998520,
    duration: "3小时4分钟",
  },
  {
    platform: "抖音社会榜",
    title: "西安警方打掉一涉嫌假冒民生工程非法集资的犯罪团伙",
    rank: 0,
    heat: 0,
    startTime: "2026-06-16 15:10:44",
    endTime: "2026-06-17 05:58:32",
    highestRank: 45,
    highestHeat: 4522948,
    duration: "48分钟",
  },
  {
    platform: "网易热搜榜",
    title: "西安东站基本具备开通条件，新能源公交车专用车场配套完善",
    rank: 0,
    heat: 0,
    startTime: "2026-06-15 15:22:10",
    endTime: "2026-06-15 15:42:30",
    highestRank: 4,
    highestHeat: 2091464,
    duration: "20分钟",
  },
  {
    platform: "今日头条热榜",
    title: "西安东站具备开通运营条件 辐射关中城市群发展",
    rank: 0,
    heat: 0,
    startTime: "2026-06-15 14:50:11",
    endTime: "2026-06-15 15:05:11",
    highestRank: 37,
    highestHeat: 522327,
    duration: "15分钟",
  },
  {
    platform: "微博热搜榜",
    title: "西安震感 陕西渭南发生4.1级轻微地震全省多地有感",
    rank: 0,
    heat: 0,
    startTime: "2026-06-15 02:45:00",
    endTime: "2026-06-15 10:29:44",
    highestRank: 8,
    highestHeat: 188323,
    duration: "7小时44分钟",
  },
  {
    platform: "微博社会榜",
    title: "西安震感 官方发布防震避险安全常识及避难点分布",
    rank: 0,
    heat: 0,
    startTime: "2026-06-15 02:30:11",
    endTime: "2026-06-15 12:28:11",
    highestRank: 2,
    highestHeat: 590322,
    duration: "9小时58分钟",
  },
  {
    platform: "网易热搜榜",
    title: "陕西渭南发生4.1级地震 临近西安震感明显各高校有序疏散",
    rank: 0,
    heat: 0,
    startTime: "2026-06-15 02:15:33",
    endTime: "2026-06-15 07:01:33",
    highestRank: 24,
    highestHeat: 569418,
    duration: "4小时46分钟",
  },
  {
    platform: "今日头条热搜",
    title: "陕西渭南4.1级地震最新情况：消防集结完毕暂无人员伤亡",
    rank: 0,
    heat: 0,
    startTime: "2026-06-15 01:45:12",
    endTime: "2026-06-15 07:45:12",
    highestRank: 2,
    highestHeat: 31429113,
    duration: "6小时",
  },
  {
    platform: "抖音热议榜",
    title: "西安全网热议：老旧小区加装智慧共享充电桩的经验做法",
    rank: 0,
    heat: 0,
    startTime: "2026-06-14 18:00:22",
    endTime: "2026-06-15 02:00:11",
    highestRank: 18,
    highestHeat: 1542294,
    duration: "8小时",
  },
  {
    platform: "百度热搜榜",
    title: "西安推动充电基础配套设施改建 被列入民生十大工程",
    rank: 0,
    heat: 0,
    startTime: "2026-06-14 10:45:00",
    endTime: "2026-06-14 22:50:00",
    highestRank: 33,
    highestHeat: 890123,
    duration: "12小时5分钟",
  },
  {
    platform: "今日头条热榜",
    title: "西安民生工程落地 智慧用电走进千家万户保障消防安全",
    rank: 0,
    heat: 0,
    startTime: "2026-06-13 14:12:00",
    endTime: "2026-06-14 02:12:00",
    highestRank: 29,
    highestHeat: 631412,
    duration: "12小时",
  },
  {
    platform: "微博热议榜",
    title: "西安对住宅区消防应急通道障碍物进行多级实地排查清障",
    rank: 0,
    heat: 0,
    startTime: "2026-06-13 09:15:33",
    endTime: "2026-06-13 18:45:33",
    highestRank: 42,
    highestHeat: 351412,
    duration: "9小时30分钟",
  },
  {
    platform: "腾讯热门话题",
    title: "西安智慧充电桩配套全面提速，新能源车主告别充电难",
    rank: 0,
    heat: 0,
    startTime: "2026-06-12 11:22:10",
    endTime: "2026-06-13 01:22:10",
    highestRank: 15,
    highestHeat: 2195011,
    duration: "14小时",
  },
];

const HOT_REGIONS = [
  "陕西-西安市",
  "陕西-咸阳市",
  "陕西-渭南市",
  "陕西-宝鸡市",
  "陕西-汉中市",
];

// 保留完整榜单名称（如微博社会榜、微博热搜榜、抖音社会榜等），贴合图1展示
const BASE_HOT_ITEMS: HotListItem[] = RAW_BASE_HOT_ITEMS.map((item, idx) => ({
  ...item,
  inList: idx % 5 === 0,
  region: HOT_REGIONS[idx % HOT_REGIONS.length],
}));

const ALL_HOT_ITEMS: HotListItem[] = [];
for (let i = 0; i < 128; i++) {
  const base = BASE_HOT_ITEMS[i % BASE_HOT_ITEMS.length];
  const daysDiff = Math.floor(i / BASE_HOT_ITEMS.length);
  const hourOffset = (i * 3) % 24;
  const minuteOffset = (i * 7) % 60;

  const startTime = `2026-06-${String(18 - daysDiff).padStart(2, "0")} ${String(
    hourOffset,
  ).padStart(2, "0")}:${String(minuteOffset).padStart(2, "0")}:12`;
  const endTime = `2026-06-${String(19 - daysDiff).padStart(2, "0")} ${String(
    (hourOffset + 4) % 24,
  ).padStart(2, "0")}:${String((minuteOffset + 15) % 60).padStart(2, "0")}:45`;

  let customTitle = base.title;
  if (i >= BASE_HOT_ITEMS.length) {
    customTitle =
      base.title.replace("警方", "消防") + ` [数据流#${i + 1}]`;
  }

  ALL_HOT_ITEMS.push({
    ...base,
    title: customTitle,
    startTime,
    endTime,
    highestRank: Math.max(1, (base.highestRank + i * 2) % 50),
    highestHeat:
      base.highestHeat > 0
        ? Math.floor(base.highestHeat * (1 - (i % 10) * 0.08))
        : 0,
  });
}

const WORD_FREQ_DATA = [
  { word: "西安", count: 1172, percent: 100 },
  { word: "工作", count: 784, percent: 67 },
  { word: "岗位", count: 655, percent: 56 },
  { word: "招聘", count: 476, percent: 41 },
  { word: "以上", count: 425, percent: 36 },
  { word: "专业", count: 403, percent: 34 },
  { word: "要求", count: 390, percent: 33 },
  { word: "大学", count: 322, percent: 27 },
  { word: "时间", count: 312, percent: 26 },
  { word: "服务", count: 288, percent: 24 },
  { word: "一个", count: 282, percent: 24 },
  { word: "能力", count: 245, percent: 21 },
  { word: "经验", count: 210, percent: 18 },
  { word: "底薪", count: 198, percent: 17 },
  { word: "薪资", count: 180, percent: 15 },
  { word: "电话", count: 155, percent: 13 },
  { word: "福利", count: 140, percent: 12 },
  { word: "合同", count: 121, percent: 10 },
  { word: "综合", count: 110, percent: 9 },
  { word: "城市", count: 98, percent: 8 },
];

const WORD_CLOUD_WORDS = [
  { text: "西安", size: 36, color: "#5C2B1D", x: 44, y: 46, weight: "font-black" },
  { text: "工作", size: 28, color: REPORT_PALETTE[0], x: 59, y: 37, weight: "font-bold", rotate: -6 },
  { text: "岗位", size: 26, color: REPORT_PALETTE[1], x: 55, y: 56, weight: "font-bold", rotate: 5 },
  { text: "招聘", size: 23, color: REPORT_PALETTE[2], x: 27, y: 56, weight: "font-bold" },
  { text: "以上", size: 21, color: REPORT_PALETTE[3], x: 26, y: 35, weight: "font-bold", rotate: -4 },
  { text: "时间", size: 19, color: REPORT_PALETTE[9], x: 39, y: 23, weight: "font-bold" },
  { text: "专业", size: 19, color: REPORT_PALETTE[2], x: 31, y: 29, weight: "font-semibold" },
  { text: "大学", size: 17, color: REPORT_PALETTE[1], x: 19, y: 46, weight: "font-semibold" },
  { text: "要求", size: 17, color: REPORT_PALETTE[4], x: 63, y: 26, weight: "font-semibold" },
  { text: "服务", size: 15, color: REPORT_PALETTE[2], x: 20, y: 28, weight: "font-medium" },
  { text: "底薪", size: 15, color: REPORT_PALETTE[0], x: 50, y: 72, weight: "font-semibold" },
  { text: "福利", size: 15, color: REPORT_PALETTE[4], x: 65, y: 65, weight: "font-medium", rotate: 8 },
  { text: "薪资", size: 14, color: REPORT_PALETTE[9], x: 44, y: 81, weight: "font-semibold" },
  { text: "能力", size: 14, color: REPORT_PALETTE[1], x: 69, y: 48, weight: "font-medium" },
  { text: "管理", size: 13, color: REPORT_PALETTE[5], x: 75, y: 38, weight: "font-medium" },
  { text: "电话", size: 13, color: REPORT_PALETTE[1], x: 54, y: 16, weight: "font-medium" },
  { text: "合同", size: 13, color: REPORT_PALETTE[0], x: 69, y: 19, weight: "font-medium" },
  { text: "北京", size: 12, color: REPORT_PALETTE[9], x: 31, y: 12, weight: "font-semibold" },
  { text: "学校", size: 12, color: REPORT_PALETTE[5], x: 69, y: 12, weight: "font-medium" },
  { text: "学历", size: 11, color: REPORT_PALETTE[4], x: 71, y: 30, weight: "font-medium" },
  { text: "经验", size: 13, color: REPORT_PALETTE[2], x: 73, y: 58, weight: "font-medium" },
  { text: "核心", size: 11, color: REPORT_PALETTE[5], x: 77, y: 48, weight: "font-normal" },
  { text: "综合", size: 12, color: REPORT_PALETTE[1], x: 78, y: 24, weight: "font-medium" },
  { text: "待遇", size: 11, color: REPORT_PALETTE[2], x: 74, y: 70, weight: "font-normal" },
  { text: "自己", size: 12, color: REPORT_PALETTE[4], x: 44, y: 12, weight: "font-medium" },
  { text: "地址", size: 11, color: REPORT_PALETTE[1], x: 58, y: 80, weight: "font-medium" },
  { text: "我们", size: 12, color: REPORT_PALETTE[2], x: 34, y: 84, weight: "font-medium" },
  { text: "城市", size: 11, color: REPORT_PALETTE[3], x: 50, y: 87, weight: "font-medium" },
  { text: "发展", size: 11, color: REPORT_PALETTE[4], x: 78, y: 16, weight: "font-medium" },
  { text: "陕西", size: 12, color: REPORT_PALETTE[0], x: 17, y: 65, weight: "font-bold" },
  { text: "企业", size: 11, color: REPORT_PALETTE[5], x: 17, y: 75, weight: "font-normal" },
];

export const HotspotSection: React.FC<{ currentStep?: number }> = ({
  currentStep = 35,
}) => {
  // 第 8 步（热点分析：步骤 33~34）之前，完全不展示热点分析模块
  if (currentStep < 33) {
    return null;
  }
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const totalCount = ALL_HOT_ITEMS.length;
  const totalPages = Math.ceil(totalCount / pageSize);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return ALL_HOT_ITEMS.slice(startIndex, startIndex + pageSize);
  }, [currentPage, pageSize]);

  return (
    <>
      <TopicToastBanner message={toastMsg} />

      <TopicChapterCard
        id="热点"
        indexLabel="05"
        title="热点分析"
        subtitle="全网热榜上榜追踪与全网热词分析排名"
      >
        {/* 1. 热榜分布 (第 8 步 步骤 33: 步骤 33 分析中展示骨架，>= 34 分析完成后展示内容) */}
        <TopicSubsection
          id="step-target-33"
          title="热榜分布"
        >
          {currentStep < 34 ? (
            <TopicModuleSkeleton
              type="list"
              title="热榜分布"
              stepName="热点分析中（全网热搜热议榜单采集与追踪）"
              stepIndex={currentStep}
              height={280}
            />
          ) : (
            <>
              {/* 单行横向热榜条带列表（带表头，参照图1） */}
              <div className="border border-[#ECE6DB] rounded-lg bg-white overflow-x-auto">
                <div className="min-w-[1020px]">
                  {/* 表头行 */}
                  <div className="px-4 py-2.5 bg-[#FAF7F0] border-b border-[#ECE6DB] flex items-center gap-x-4 text-xs font-semibold text-[#593E1A]">
                    <span className="w-[136px] shrink-0">上榜平台</span>
                    <span className="flex-1 min-w-[200px]">热搜标题</span>
                    <span className="w-[376px] shrink-0 text-center">上榜退榜时间</span>
                    <span className="w-[126px] shrink-0 text-center">历史最高热搜排名</span>
                    <span className="w-[126px] shrink-0 text-center">历史最高热搜值</span>
                    <span className="w-[104px] shrink-0 text-right">IP属地</span>
                  </div>

                  {/* 数据行 */}
                  <div className="max-h-[560px] overflow-y-auto divide-y divide-[#F2EEE6]">
                    {paginatedItems.map((item, index) => {
                      const isInList = Boolean(item.inList);
                      const heatLabel =
                        item.highestHeat > 0
                          ? `${formatCompactHeat(item.highestHeat)}+`
                          : "12w+";
                      return (
                        <div
                          key={`${item.startTime}-${index}`}
                          className="px-4 py-3 flex items-center gap-x-4 hover:bg-[#FAF8F4] transition-colors group"
                        >
                          {/* 1. 上榜平台（加宽完整展示文字） */}
                          <span
                            className="w-[136px] shrink-0 text-[13px] font-bold text-[#2C2218] whitespace-nowrap"
                            title={item.platform}
                          >
                            {item.platform}
                          </span>

                          {/* 2. 热搜标题 */}
                          <button
                            type="button"
                            onClick={() =>
                              showToast(`【${item.platform}】${item.title}`)
                            }
                            className="flex-1 min-w-[200px] text-[13px] text-[#2C2218] font-medium truncate group-hover:text-[#8C6B39] transition-colors cursor-pointer text-left"
                            title={item.title}
                          >
                            {item.title}
                          </button>

                          {/* 3. 上榜退榜时间 */}
                          <div className="w-[376px] shrink-0 flex items-center justify-center">
                            <div className="flex flex-col items-end text-right w-[126px] shrink-0">
                              <span className="font-mono tabular-nums text-[12px] text-[#2C2218] leading-tight">
                                {item.startTime}
                              </span>
                              <span className="text-[11px] text-gray-400 mt-0.5 leading-tight">
                                上榜时间
                              </span>
                            </div>

                            <div className="w-4 h-px bg-[#F2DFBE] shrink-0" />

                            {isInList ? (
                              <div className="w-[92px] px-2.5 py-1.5 rounded-full bg-[#FCEBD2] text-[#6B4A1E] flex items-center justify-center gap-1 text-[12px] font-medium shrink-0">
                                <Flame className="w-3.5 h-3.5 text-[#8C6B39]" />
                                <span>在榜中</span>
                              </div>
                            ) : (
                              <div className="w-[92px] px-2.5 py-1 rounded-full bg-[#FCEBD2] text-[#6B4A1E] flex flex-col items-center justify-center shrink-0">
                                <span className="font-mono tabular-nums text-[11.5px] font-semibold leading-tight truncate max-w-full">
                                  {item.duration}
                                </span>
                                <span className="text-[10px] text-[#8C6B39] leading-tight mt-0.5">
                                  在榜时长
                                </span>
                              </div>
                            )}

                            <div className="w-4 h-px bg-[#F2DFBE] shrink-0" />

                            <div className="flex flex-col items-start text-left w-[126px] shrink-0">
                              <span className="font-mono tabular-nums text-[12px] text-[#2C2218] leading-tight">
                                {isInList ? "--" : item.endTime}
                              </span>
                              <span className="text-[11px] text-gray-400 mt-0.5 leading-tight">
                                退榜时间
                              </span>
                            </div>
                          </div>

                          {/* 4. 历史最高热搜排名 */}
                          <div className="w-[126px] shrink-0 flex justify-center">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#EDF4FF] text-[#2563EB] text-[12px] font-medium whitespace-nowrap">
                              <span>最高</span>
                              <span className="text-[#BFDBFE]">|</span>
                              <BarChart2 className="w-3.5 h-3.5" />
                              <span className="font-mono tabular-nums font-semibold">
                                Top{item.highestRank}
                              </span>
                            </div>
                          </div>

                          {/* 5. 历史最高热搜值 */}
                          <div className="w-[126px] shrink-0 flex justify-center">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FFF0F0] text-[#E53E3E] text-[12px] font-medium whitespace-nowrap">
                              <span>最高</span>
                              <span className="text-[#FECACA]">|</span>
                              <Flame className="w-3.5 h-3.5 fill-current" />
                              <span className="font-mono tabular-nums font-semibold">
                                {heatLabel}
                              </span>
                            </div>
                          </div>

                          {/* 6. IP属地 */}
                          <div className="w-[104px] shrink-0 inline-flex items-center justify-end gap-1 text-[12px] text-gray-500 whitespace-nowrap">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span className="truncate">{item.region || "陕西-西安市"}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

          <TopicPaginationBar
            variant="clean"
            totalCount={totalCount}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setCurrentPage(1);
            }}
            showJump
          />
        </>
      )}
    </TopicSubsection>

    {/* 2. 热词分析 (第 8 步 步骤 34) */}
    <TopicSubsection
      id="step-target-34"
      title="热词分析"
      actions={
        currentStep >= 35 ? (
          <TopicChartToolbarActions
            title="热词分析"
            targetId="step-target-34"
            onNotify={showToast}
          />
        ) : undefined
      }
    >
      {currentStep < 35 ? (
        <TopicModuleSkeleton
          type="card"
          title="热词分析"
          stepName="热词分析中（TF-IDF 矩阵与语义词频计算）"
          stepIndex={currentStep}
          height={280}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 border border-[#ECE6DB] rounded-md divide-y xl:divide-y-0 xl:divide-x divide-[#ECE6DB]">
            {/* 词云视图 */}
            <div className="xl:col-span-7 p-4 flex items-center justify-center min-h-[320px] relative select-none overflow-hidden bg-[#FCFBF8]">
              <div
                className="absolute w-[260px] h-[260px] rounded-full border border-dashed border-[#E2DCCE]"
                aria-hidden="true"
              />
              <div
                className="absolute w-[160px] h-[160px] rounded-full border border-dashed border-[#ECE6DB]"
                aria-hidden="true"
              />
              <div className="relative w-full h-[300px] max-w-[460px]">
                {WORD_CLOUD_WORDS.map((w) => {
                  const rotation = w.rotate ? `rotate(${w.rotate}deg)` : "none";
                  const isActive = selectedWord === w.text;
                  return (
                    <button
                      type="button"
                      key={w.text}
                      onClick={() => {
                        setSelectedWord(isActive ? null : w.text);
                        showToast(`已选中热词：「${w.text}」`);
                      }}
                      className={`absolute cursor-pointer transition-transform hover:scale-110 ${w.weight} ${
                        isActive ? "underline decoration-[#8C6B39] underline-offset-4" : ""
                      }`}
                      style={{
                        left: `${w.x}%`,
                        top: `${w.y}%`,
                        fontSize: `${w.size}px`,
                        color: w.color,
                        transform: `translate(-50%, -50%) ${rotation}`,
                        lineHeight: "1",
                        whiteSpace: "nowrap",
                      }}
                      title={`${w.text}（点击高亮对应词频）`}
                    >
                      {w.text}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 词频排行 */}
            <div className="xl:col-span-5 p-4 flex flex-col justify-between bg-white">
              <div className="overflow-y-auto max-h-[300px] pr-2 flex flex-col gap-2.5">
                {WORD_FREQ_DATA.map((item) => {
                  const isHighlighted = selectedWord === item.word;
                  return (
                    <div
                      key={item.word}
                      onClick={() =>
                        setSelectedWord(isHighlighted ? null : item.word)
                      }
                      className={`flex items-center gap-3 text-xs px-2 py-1 rounded cursor-pointer transition-colors ${
                        isHighlighted ? "bg-[#FAF6EE]" : "hover:bg-[#FAF7F0]/70"
                      }`}
                    >
                      <span
                        className={`w-10 truncate text-right font-medium ${
                          isHighlighted
                            ? "text-[#5C2B1D] font-bold"
                            : "text-gray-600"
                        }`}
                      >
                        {item.word}
                      </span>
                      <div className="flex-1 h-2 bg-[#F4F0E8] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#8C6B39] rounded-full transition-all duration-300"
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono tabular-nums font-semibold text-gray-700">
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </TopicSubsection>
      </TopicChapterCard>
    </>
  );
};
