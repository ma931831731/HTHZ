import React, { useState } from "react";
import { Download, X } from "lucide-react";
import {
  DISTRIBUTION_MODE_OPTIONS,
  DistributionChartMode,
  InteractiveTrendChart,
  MultiModeDistributionChart,
  REPORT_PALETTE,
  SENTIMENT_COLORS,
  TopicChapterCard,
  TopicChartToolbarActions,
  TopicPaginationBar,
  TopicRadioGroup,
  TopicSegmentedControl,
  TopicSubsection,
  TopicToastBanner,
  TrendChartType,
  TrendResolution,
} from "./TopicReportPrimitives";
import { TopicModuleSkeleton } from "./TopicModuleSkeleton";

export const MediaSection: React.FC<{ currentStep?: number }> = ({
  currentStep = 30,
}) => {
  // 第 4 步（媒体分布：步骤 11~14）之前，完全不展示媒体分析模块
  // 第 5 步（媒体分析：步骤 12~16）之前，完全不展示媒体分析模块
  if (currentStep < 12) {
    return null;
  }
  const [activeTabMedia, setActiveTabMedia] =
    useState<DistributionChartMode>("环形");
  const [activeTabSource, setActiveTabSource] =
    useState<DistributionChartMode>("环形");
  const [activeTabAttr, setActiveTabAttr] =
    useState<DistributionChartMode>("环形");
  const [activeTabTrend, setActiveTabTrend] =
    useState<DistributionChartMode>("环形");

  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);
  const [sourceTopLimit, setSourceTopLimit] = useState<"top10" | "top20" | "top50">("top10");

  const [trendChartType, setTrendChartType] = useState<TrendChartType>("line");
  const [trendResolution, setTrendResolution] =
    useState<TrendResolution>("day");
  const [startDate, setStartDate] = useState("2026-05-21");
  const [endDate, setEndDate] = useState("2026-06-19");

  const [toastText, setToastText] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const segmentData = [
    { value: 200000, name: "社交媒体" },
    { value: 30000, name: "APP" },
    { value: 15000, name: "短视频" },
    { value: 10000, name: "网站" },
    { value: 5000, name: "互动栏目" },
    { value: 2000, name: "长视频" },
    { value: 1000, name: "纸媒" },
    { value: 603, name: "电视" },
  ];

  const sourceDataMap: Record<string, { value: number; name: string }[]> = {
    社交媒体: [
      { value: 190000, name: "新浪微博" },
      { value: 6000, name: "知乎" },
      { value: 4000, name: "微信视频号" },
    ],
    APP: [
      { value: 20000, name: "今日头条" },
      { value: 10000, name: "百家号" },
      { value: 2500, name: "搜狐APP" },
    ],
    短视频: [
      { value: 8000, name: "抖音" },
      { value: 7000, name: "快手" },
    ],
    网站: [
      { value: 1000, name: "趣头条" },
      { value: 517, name: "网易" },
    ],
    互动栏目: [{ value: 5000, name: "百度贴吧" }],
    长视频: [
      { value: 1500, name: "优酷" },
      { value: 500, name: "爱奇艺" },
    ],
    纸媒: [
      { value: 800, name: "人民日报" },
      { value: 200, name: "南方周末" },
    ],
    电视: [{ value: 603, name: "CCTV" }],
    默认: [
      { value: 190000, name: "新浪微博" },
      { value: 20000, name: "今日头条" },
      { value: 15000, name: "微信" },
      { value: 10000, name: "百家号" },
      { value: 8000, name: "抖音" },
      { value: 6000, name: "知乎" },
      { value: 4000, name: "微信视频号" },
      { value: 2500, name: "搜狐APP" },
      { value: 1000, name: "趣头条" },
      { value: 517, name: "网易" },
    ],
  };

  const rawSourceData =
    selectedSegment && sourceDataMap[selectedSegment]
      ? sourceDataMap[selectedSegment]
      : sourceDataMap["默认"];
  const sourceLimitNum =
    sourceTopLimit === "top10" ? 10 : sourceTopLimit === "top20" ? 20 : 50;
  const sourceData = rawSourceData.slice(0, sourceLimitNum);

  const attrData = [
    { value: 142560, name: "新闻媒体" },
    { value: 68420, name: "政务媒体" },
    { value: 35180, name: "商务媒体" },
    { value: 17443, name: "其他" },
  ];

  const sentimentDistData = [
    { value: 13603, name: "正", color: SENTIMENT_COLORS.positive },
    { value: 150000, name: "中", color: SENTIMENT_COLORS.neutral },
    { value: 100000, name: "负", color: SENTIMENT_COLORS.negative },
  ];

  const sentimentDates = [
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

  const sentimentTrendSeries = [
    {
      name: "中性",
      color: SENTIMENT_COLORS.neutral,
      values: [
        1350, 1980, 1420, 1280, 1520, 1460, 1490, 1480, 1410, 1460, 1340, 1420,
        1780, 1430, 120, 2060,
      ],
    },
    {
      name: "正面",
      color: SENTIMENT_COLORS.positive,
      values: [
        2280, 2340, 2210, 480, 610, 430, 500, 490, 410, 460, 510, 740, 510, 540,
        60, 290,
      ],
    },
    {
      name: "负面",
      color: SENTIMENT_COLORS.negative,
      values: [
        90, 95, 80, 120, 92, 85, 88, 90, 76, 98, 86, 84, 125, 88, 20, 82,
      ],
    },
  ];

  const topPlatforms = [
    { name: "抖音", count: 22675 },
    { name: "微信", count: 9033 },
    { name: "微视频号", count: 7619 },
    { name: "今日头条", count: 3864 },
    { name: "百家号", count: 3675 },
    { name: "搜狐APP", count: 1700 },
    { name: "知乎", count: 1087 },
    { name: "小红书", count: 856 },
    { name: "UC", count: 625 },
    { name: "百度贴吧", count: 352 },
  ];

  const topAuthors = [
    { name: "可爱的广告君", count: 6270 },
    { name: "木森茗茶坊", count: 201 },
    { name: "木森东山再起", count: 182 },
    { name: "中金财富APP", count: 126 },
    { name: "牧禾剧场", count: 118 },
    { name: "世纪家博会", count: 107 },
    { name: "搜狐焦点西安站", count: 107 },
    { name: "木森好物推荐官", count: 104 },
    { name: "鸿盛祥速食旗舰店", count: 81 },
    { name: "生活放映室", count: 81 },
  ];

  const mediaLevels = [
    { key: "central", title: "中央级媒体", count: 17, docs: 112, bg: "#2578F4" },
    { key: "ministry", title: "部委级媒体", count: 4, docs: 4, bg: "#F43F8E" },
    { key: "province", title: "省级媒体", count: 27, docs: 42, bg: "#EC4899" },
    { key: "city", title: "地市级媒体", count: 34, docs: 93, bg: "#14B8C4" },
    { key: "district", title: "区县级媒体", count: 53, docs: 116, bg: "#A855F7" },
    { key: "town", title: "乡镇级媒体", count: 0, docs: 0, bg: "#F97316" },
  ] as const;

  const renderMediaLevelIcon = (key: (typeof mediaLevels)[number]["key"]) => {
    switch (key) {
      case "central":
        return (
          <svg viewBox="0 0 36 36" className="w-6 h-6 text-white" fill="none">
            <circle cx="18" cy="18" r="12" stroke="currentColor" strokeWidth="1.8" />
            <ellipse cx="18" cy="18" rx="5.5" ry="12" stroke="currentColor" strokeWidth="1.5" />
            <rect x="6" y="13.5" width="24" height="9" rx="2" fill="#2578F4" stroke="currentColor" strokeWidth="1.3" />
            <text x="18" y="20" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="700" fontFamily="sans-serif">
              NEWS
            </text>
          </svg>
        );
      case "ministry":
        return (
          <svg viewBox="0 0 36 36" className="w-6 h-6 text-white" fill="none">
            <path d="M7 15L18 8L29 15H7Z" fill="currentColor" />
            <rect x="9.5" y="17" width="2.8" height="9" rx="0.8" fill="currentColor" />
            <rect x="16.6" y="17" width="2.8" height="9" rx="0.8" fill="currentColor" />
            <rect x="23.7" y="17" width="2.8" height="9" rx="0.8" fill="currentColor" />
            <rect x="7" y="27" width="22" height="2.4" rx="1" fill="currentColor" />
          </svg>
        );
      case "province":
        return (
          <svg viewBox="0 0 36 36" className="w-6 h-6 text-white" fill="none">
            <rect x="7" y="7" width="22" height="22" rx="4" stroke="currentColor" strokeWidth="1.8" />
            <text x="18" y="23" textAnchor="middle" fill="currentColor" fontSize="13.5" fontWeight="700" fontFamily="sans-serif">
              省
            </text>
          </svg>
        );
      case "city":
        return (
          <svg viewBox="0 0 36 36" className="w-6 h-6 text-white" fill="none">
            <circle cx="18" cy="18" r="11.5" stroke="currentColor" strokeWidth="1.8" />
            <text x="18" y="23" textAnchor="middle" fill="currentColor" fontSize="13.5" fontWeight="700" fontFamily="sans-serif">
              市
            </text>
          </svg>
        );
      case "district":
        return (
          <svg viewBox="0 0 36 36" className="w-6 h-6 text-white" fill="none">
            <rect x="6" y="8" width="24" height="20" rx="4" stroke="currentColor" strokeWidth="1.8" />
            <text x="18" y="21.5" textAnchor="middle" fill="currentColor" fontSize="9" fontWeight="700" fontFamily="sans-serif">
              区/县
            </text>
          </svg>
        );
      case "town":
        return (
          <svg viewBox="0 0 36 36" className="w-6 h-6 text-white" fill="none">
            <path d="M27.5 18A9.5 9.5 0 1 1 24 10.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M24 6.5V11H19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="15.5,14 22,18 15.5,22" fill="currentColor" />
          </svg>
        );
    }
  };

  const mediaRankingTable = [
    { index: 1, name: "ZAKER", count: 51, level: "地市级" },
    { index: 2, name: "中国新闻网", count: 31, level: "省级" },
    { index: 3, name: "人民日报", count: 30, level: "央级" },
    { index: 4, name: "中国网", count: 22, level: "央级" },
    { index: 5, name: "金台资讯", count: 21, level: "央级" },
    { index: 6, name: "华商网", count: 20, level: "省级" },
    { index: 7, name: "北京日报", count: 20, level: "省级" },
    { index: 8, name: "中国证券报", count: 17, level: "央级" },
    { index: 9, name: "西安晚报", count: 17, level: "地市级" },
    { index: 10, name: "各界导报", count: 17, level: "省级" },
  ];

  const mediaOpinions = [
    {
      content: "生态修复倒逼产业全面升级",
      tag: "官媒观点",
    },
    {
      content: "加快排查老旧管网安全隐患",
      tag: "政务观点",
    },
    {
      content: "客流断崖倒逼文旅模式转型",
      tag: "行业观点",
    },
    {
      content: "强化全域联动构建文旅新格局",
      tag: "央媒观点",
    },
    {
      content: "压实监管职责严防责任事故",
      tag: "评论观点",
    },
  ];

  return (
    <>
      <TopicToastBanner message={toastText} />

      <TopicChapterCard
        id="媒体"
        indexLabel="03"
        title="媒体分析"
        subtitle="渠道分布、倾向走势、重点媒体与舆论观点"
      >
        {/* 第 5 步: 媒体分析 (步骤 12~16)。按子任务独立解锁展示 */}
        {currentStep >= 12 && (
          <>
            {/* 1. 四维分布矩阵（每个图表区用框线框起，图表切换统一靠左，右上角为下载图片与导出数据图标） */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 px-4 py-2">
              {/* 象限 1: 平台分类分析 (step 12，>= 13 完成展示真实图表) */}
              <div id="step-target-12" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3 flex-wrap min-w-0">
                    <h4 className="text-[13.5px] font-bold text-[#3F342A] whitespace-nowrap">
                      平台分类分析
                    </h4>
                    {currentStep >= 13 && (
                      <TopicSegmentedControl<DistributionChartMode>
                        size="xs"
                        value={activeTabMedia}
                        onChange={setActiveTabMedia}
                        options={DISTRIBUTION_MODE_OPTIONS}
                      />
                    )}
                  </div>
                  {currentStep >= 13 && (
                    <TopicChartToolbarActions
                      title="平台分类分析"
                      targetId="step-target-12"
                      onNotify={triggerToast}
                    />
                  )}
                </div>
                <div className="flex-1 flex items-center">
                  {currentStep < 13 ? (
                    <TopicModuleSkeleton
                      type="chart"
                      title="平台分类分析"
                      stepName="平台分类分析中"
                      stepIndex={12}
                      height={240}
                    />
                  ) : (
                    <MultiModeDistributionChart
                      mode={activeTabMedia}
                      data={segmentData}
                      totalLabel="263,603"
                      height={240}
                      onSegmentClick={(name) => {
                        setSelectedSegment(name);
                        triggerToast(`来源统计已联动筛选平台分类：「${name}」`);
                      }}
                    />
                  )}
                </div>
              </div>

              {/* 象限 2: 来源统计 (step 13，>= 14 完成展示真实图表) */}
              <div id="step-target-13" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                    <h4 className="text-[13.5px] font-bold text-[#3F342A] whitespace-nowrap">
                      来源统计
                    </h4>
                    {currentStep >= 14 && (
                      <select
                        value={sourceTopLimit}
                        onChange={(e) =>
                          setSourceTopLimit(e.target.value as "top10" | "top20" | "top50")
                        }
                        aria-label="来源统计展示数量"
                        className="text-[11px] text-[#593E1A] border border-[#E2DCCE] hover:border-[#8C6B39] rounded px-1.5 py-0.5 bg-[#FAF7F0] outline-none cursor-pointer font-medium"
                      >
                        <option value="top10">Top 10</option>
                        <option value="top20">Top 20</option>
                        <option value="top50">Top 50</option>
                      </select>
                    )}
                    {currentStep >= 14 && (
                      <TopicSegmentedControl<DistributionChartMode>
                        size="xs"
                        value={activeTabSource}
                        onChange={setActiveTabSource}
                        options={DISTRIBUTION_MODE_OPTIONS}
                      />
                    )}
                  </div>
                  {currentStep >= 14 && (
                    <TopicChartToolbarActions
                      title="来源统计"
                      targetId="step-target-13"
                      onNotify={triggerToast}
                    />
                  )}
                </div>
                {currentStep >= 14 && (
                  <div className="mb-2 flex items-center gap-2">
                    {selectedSegment ? (
                      <button
                        type="button"
                        onClick={() => setSelectedSegment(null)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8C6B39] bg-[#FAF6EE] border border-[#DECEB0] px-2 py-0.5 rounded hover:bg-[#F3EBD8] cursor-pointer"
                        title="点击清除并恢复全部平台分类"
                      >
                        <span>{selectedSegment}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center text-[11px] font-medium text-gray-500 bg-[#FAF7F0] border border-[#EAE4D8] px-2 py-0.5 rounded">
                        全部
                      </span>
                    )}
                  </div>
                )}
                <div className="flex-1 flex items-center">
                  {currentStep < 14 ? (
                    <TopicModuleSkeleton
                      type="chart"
                      title="来源统计"
                      stepName={currentStep === 13 ? "来源统计分析中" : "待来源统计分析"}
                      stepIndex={13}
                      height={240}
                    />
                  ) : (
                    <MultiModeDistributionChart
                      mode={activeTabSource}
                      data={sourceData}
                      height={240}
                    />
                  )}
                </div>
              </div>

              {/* 象限 3: 属性分布 (step 14，>= 15 完成展示真实图表) */}
              <div id="step-target-14" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3 flex-wrap min-w-0">
                    <h4 className="text-[13.5px] font-bold text-[#3F342A] whitespace-nowrap">
                      属性分布
                    </h4>
                    {currentStep >= 15 && (
                      <TopicSegmentedControl<DistributionChartMode>
                        size="xs"
                        value={activeTabAttr}
                        onChange={setActiveTabAttr}
                        options={DISTRIBUTION_MODE_OPTIONS}
                      />
                    )}
                  </div>
                  {currentStep >= 15 && (
                    <TopicChartToolbarActions
                      title="属性分布"
                      targetId="step-target-14"
                      onNotify={triggerToast}
                    />
                  )}
                </div>
                <div className="flex-1 flex items-center">
                  {currentStep < 15 ? (
                    <TopicModuleSkeleton
                      type="chart"
                      title="属性分布"
                      stepName={currentStep === 14 ? "媒体属性分布分析中" : "待属性分布分析"}
                      stepIndex={14}
                      height={240}
                    />
                  ) : (
                    <MultiModeDistributionChart
                      mode={activeTabAttr}
                      data={attrData}
                      totalLabel="263,603"
                      height={240}
                      colors={[
                        REPORT_PALETTE[0],
                        REPORT_PALETTE[1],
                        REPORT_PALETTE[2],
                        REPORT_PALETTE[3],
                      ]}
                    />
                  )}
                </div>
              </div>

              {/* 象限 4: 倾向性分布 (step 15，>= 16 完成展示真实图表) */}
              <div id="step-target-15" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3 flex-wrap min-w-0">
                    <h4 className="text-[13.5px] font-bold text-[#3F342A] whitespace-nowrap">
                      倾向性分布
                    </h4>
                    {currentStep >= 16 && (
                      <TopicSegmentedControl<DistributionChartMode>
                        size="xs"
                        value={activeTabTrend}
                        onChange={setActiveTabTrend}
                        options={DISTRIBUTION_MODE_OPTIONS}
                      />
                    )}
                  </div>
                  {currentStep >= 16 && (
                    <TopicChartToolbarActions
                      title="倾向性分布"
                      targetId="step-target-15"
                      onNotify={triggerToast}
                    />
                  )}
                </div>
                <div className="flex-1 flex items-center">
                  {currentStep < 16 ? (
                    <TopicModuleSkeleton
                      type="chart"
                      title="倾向性分布"
                      stepName={currentStep === 15 ? "倾向性分布分析中" : "待倾向性分布分析"}
                      stepIndex={15}
                      height={240}
                    />
                  ) : (
                    <MultiModeDistributionChart
                      mode={activeTabTrend}
                      data={sentimentDistData}
                      totalLabel="263,603"
                      height={240}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* 2. 倾向性分析走势图 (step 16，>= 17 展示真实走势图) */}
            <TopicSubsection
              id="step-target-16"
              title="倾向性分析"
              leftControls={
                currentStep >= 17 ? (
                  <TopicSegmentedControl<TrendChartType>
                    size="xs"
                    value={trendChartType}
                    onChange={setTrendChartType}
                    options={[
                      { label: "折线图", value: "line" },
                      { label: "阶梯图", value: "step" },
                      { label: "面积图", value: "area" },
                    ]}
                  />
                ) : undefined
              }
              actions={
                currentStep >= 17 ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1 px-2 py-1 border border-[#DED6C6] rounded-md bg-[#FAF7F0] text-gray-700">
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          triggerToast(`倾向性开始时间已调整为：${e.target.value}`);
                        }}
                        className="font-mono tabular-nums text-[11px] outline-none bg-transparent cursor-pointer"
                      />
                      <span className="text-gray-400 text-[11px]">~</span>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => {
                          setEndDate(e.target.value);
                          triggerToast(`倾向性结束时间已调整为：${e.target.value}`);
                        }}
                        className="font-mono tabular-nums text-[11px] outline-none bg-transparent cursor-pointer"
                      />
                    </div>
                    <TopicRadioGroup<TrendResolution>
                      value={trendResolution}
                      onChange={setTrendResolution}
                      options={[
                        { label: "按月", value: "month" },
                        { label: "按天", value: "day" },
                        { label: "按时", value: "hour" },
                      ]}
                    />
                    <TopicChartToolbarActions
                      title="倾向性分析"
                      targetId="step-target-16"
                      onNotify={triggerToast}
                    />
                  </div>
                ) : undefined
              }
            >
              {currentStep < 17 ? (
                <TopicModuleSkeleton
                  type="chart"
                  title="倾向性分析"
                  stepName="倾向性分析中"
                  stepIndex={16}
                  height={285}
                />
              ) : (
                <div className="border border-[#ECE6DB] rounded-lg p-4 bg-white">
                  <InteractiveTrendChart
                    dates={sentimentDates}
                    series={sentimentTrendSeries}
                    chartType={trendChartType}
                    resolution={trendResolution}
                    height={285}
                  />
                </div>
              )}
            </TopicSubsection>
          </>
        )}

        {/* 第 6 步: 活跃与重点（1. 活跃平台 Top 10; 2. 活跃作者 Top 10; 3. 重点媒体分布。步骤 17~19） */}
        {currentStep >= 17 && (
          <div className="flex flex-col gap-2">
            {/* 1. 活跃平台 Top 10 (step 17, >= 18 完成展示) & 2. 活跃作者 Top 10 (step 18, >= 19 完成展示) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 px-4 py-2">
              {/* 活跃平台 Top 10 */}
              <div id="step-target-17" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-[13.5px] font-bold text-[#3F342A]">
                    活跃平台 Top 10
                  </h4>
                  {currentStep >= 18 && (
                    <TopicChartToolbarActions
                      title="活跃平台 Top 10"
                      targetId="step-target-17"
                      onNotify={triggerToast}
                    />
                  )}
                </div>

                {currentStep < 18 ? (
                  <TopicModuleSkeleton
                    type="list"
                    title="活跃平台 Top 10"
                    stepName="活跃分析中（活跃平台 Top 10 统计与权重聚类）"
                    stepIndex={currentStep}
                    height={200}
                  />
                ) : (
                  <div className="flex flex-col gap-2.5 text-xs">
                    {topPlatforms.map((plat) => {
                      const widthPerc = (plat.count / 22675) * 100;
                      return (
                        <div key={plat.name} className="flex items-center gap-3">
                          <span className="w-16 truncate text-right text-gray-700 font-medium shrink-0">
                            {plat.name}
                          </span>
                          <div className="flex-1 h-2.5 bg-[#F4F0E8] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#8C6B39] rounded-full transition-all duration-300"
                              style={{ width: `${widthPerc}%` }}
                            />
                          </div>
                          <span className="w-14 text-right font-mono tabular-nums font-semibold text-gray-700 shrink-0">
                            {plat.count.toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 活跃作者 Top 10 */}
              <div id="step-target-18" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-[13.5px] font-bold text-[#3F342A]">
                    活跃作者 Top 10
                  </h4>
                  {currentStep >= 19 && (
                    <TopicChartToolbarActions
                      title="活跃作者 Top 10"
                      targetId="step-target-18"
                      onNotify={triggerToast}
                    />
                  )}
                </div>

                {currentStep < 19 ? (
                  <TopicModuleSkeleton
                    type="list"
                    title="活跃作者 Top 10"
                    stepName="活跃分析中（活跃作者 Top 10 挖掘与影响力评估）"
                    stepIndex={currentStep}
                    height={200}
                  />
                ) : (
                  <div className="flex flex-col gap-2.5 text-xs">
                    {topAuthors.map((author) => {
                      const widthPerc = (author.count / 6270) * 100;
                      return (
                        <div key={author.name} className="flex items-center gap-3">
                          <span
                            className="w-28 truncate text-right text-gray-700 font-medium shrink-0"
                            title={author.name}
                          >
                            {author.name}
                          </span>
                          <div className="flex-1 h-2.5 bg-[#F4F0E8] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#4A6B82] rounded-full transition-all duration-300"
                              style={{ width: `${Math.max(2, widthPerc)}%` }}
                            />
                          </div>
                          <span className="w-12 text-right font-mono tabular-nums font-semibold text-gray-700 shrink-0">
                            {author.count.toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 3. 重点媒体分布 (step 19, >= 20 完成展示) */}
            <TopicSubsection id="step-target-19" title="重点媒体分布">
              {currentStep < 20 ? (
                <TopicModuleSkeleton
                  type="card"
                  title="重点媒体分布"
                  stepName="活跃分析中（重点媒体分级矩阵与发稿排行分析）"
                  stepIndex={currentStep}
                  height={220}
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
                    {mediaLevels.map((lvl) => (
                      <div
                        key={lvl.key}
                        className="border border-[#ECE6DB] rounded-lg bg-white px-3.5 py-3.5 flex items-center gap-3 hover:border-[#D5C9B6] transition-colors"
                      >
                        <div
                          className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-2xs"
                          style={{ backgroundColor: lvl.bg }}
                        >
                          {renderMediaLevelIcon(lvl.key)}
                        </div>
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-[12px] text-gray-500 font-medium truncate">
                            {lvl.title}
                          </span>
                          <div className="flex items-center justify-between gap-2 mt-1 font-mono tabular-nums text-[13px] text-[#2C2218]">
                            <strong className="font-bold">{lvl.count}</strong>
                            <span className="flex items-center gap-1.5 text-[11px] font-sans text-gray-400">
                              <span className="text-gray-200">|</span>
                              <span>家</span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5 font-mono tabular-nums text-[13px] text-[#2C2218]">
                            <strong className="font-bold">{lvl.docs}</strong>
                            <span className="flex items-center gap-1.5 text-[11px] font-sans text-gray-400">
                              <span className="text-gray-200">|</span>
                              <span>条</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border border-[#ECE6DB] rounded-md overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#FAF7F0] border-b border-[#ECE6DB] text-[#593E1A] font-semibold">
                          <th className="py-2.5 px-4 text-center w-16">序号</th>
                          <th className="py-2.5 px-4">媒体名称</th>
                          <th className="py-2.5 px-4 text-right">发布数量</th>
                          <th className="py-2.5 px-4 text-center">媒体级别</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3EFE6]">
                        {mediaRankingTable.map((row) => (
                          <tr
                            key={row.index}
                            className="hover:bg-[#FAF7F0]/60 transition-colors"
                          >
                            <td className="py-2.5 px-4 text-center font-mono tabular-nums text-gray-400 font-semibold">
                              {row.index}
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-[#2C2218]">
                              {row.name}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-gray-700">
                              {row.count}
                            </td>
                            <td className="py-2.5 px-4 text-center text-gray-600">
                              {row.level}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <TopicPaginationBar
                    variant="clean"
                    totalCount={216}
                    currentPage={currentPage}
                    totalPages={3}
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
          </div>
        )}
      </TopicChapterCard>
    </>
  );
};
