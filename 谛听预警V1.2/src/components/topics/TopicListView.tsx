import React, { useMemo, useState, useEffect } from "react";
import {
  Layers,
  Flame,
  PauseCircle,
  Search,
  X,
  RotateCw,
  LayoutGrid,
  LayoutList,
  Plus,
  Pencil,
  Check,
  Trash2,
  Hash,
  UserCheck,
} from "lucide-react";
import { Topic } from "../../types/topic";
import { TopicChannelStrip } from "./TopicCard";
import { TopicPaginationBar } from "../topic-details/TopicReportPrimitives";

export type TopicTypeFilter = "all" | "self" | "expert" | "ai";

const getTopicTypeMeta = (topic: Topic) => {
  if (topic.isExpert) {
    return {
      key: "expert" as const,
      label: "专家汇总",
      badgeClass: "text-blue-700 bg-blue-50 border-blue-200",
    };
  }
  if (topic.isPropagation) {
    return {
      key: "ai" as const,
      label: "AI分析",
      badgeClass: "text-purple-700 bg-purple-50 border-purple-200",
    };
  }
  return {
    key: "self" as const,
    label: "自建汇总",
    badgeClass: "text-[#8C6B39] bg-[#FAF6EE] border-[#EADFCB]",
  };
};

interface TopicListViewProps {
  topicsList: Topic[];
  selfTotalLimit?: number;
  selfUpdatingLimit?: number;
  selfTotalCount: number;
  selfUpdatingCount: number;
  selfHistoricalCount: number;
  topicTypeFilter: TopicTypeFilter;
  topicStatusFilter: "all" | "updating" | "historical";
  topicNameFilter: string;
  listPage: number;
  listPageSize: number;
  viewMode: "grid" | "list";
  onSetTypeFilter: (filter: TopicTypeFilter) => void;
  onSetStatusFilter: (filter: "all" | "updating" | "historical") => void;
  onSetNameFilter: (name: string) => void;
  onSetListPage: (page: number) => void;
  onSetListPageSize: (size: number) => void;
  onSetViewMode: (mode: "grid" | "list") => void;
  onSelectTopic: (topic: Topic) => void;
  onOpenCreate: () => void;
  onEditTopic: (topic: Topic) => void;
  onAttemptOpenTopic: (topic: Topic) => void;
  onCloseTopic: (topic: Topic) => void;
  onDeleteTopic: (topic: Topic) => void;
}

export const TopicListView: React.FC<TopicListViewProps> = ({
  topicsList,
  selfTotalLimit = 30,
  selfUpdatingLimit = 10,
  selfTotalCount,
  selfUpdatingCount,
  selfHistoricalCount,
  topicTypeFilter,
  topicStatusFilter,
  topicNameFilter,
  listPage,
  listPageSize,
  viewMode,
  onSetTypeFilter,
  onSetStatusFilter,
  onSetNameFilter,
  onSetListPage,
  onSetListPageSize,
  onSetViewMode,
  onSelectTopic,
  onOpenCreate,
  onEditTopic,
  onAttemptOpenTopic,
  onCloseTopic,
  onDeleteTopic,
}) => {
  const [nameDraft, setNameDraft] = useState(topicNameFilter);

  useEffect(() => {
    setNameDraft(topicNameFilter);
  }, [topicNameFilter]);

  // Type counts across all topics
  const typeCounts = useMemo(() => {
    let self = 0;
    let selfUpdating = 0;
    let expert = 0;
    let ai = 0;
    for (const topic of topicsList) {
      if (topic.isExpert) expert += 1;
      else if (topic.isPropagation) ai += 1;
      else {
        self += 1;
        if (topic.status === "updating") selfUpdating += 1;
      }
    }
    return {
      all: topicsList.length,
      self,
      selfUpdating,
      expert,
      ai,
    };
  }, [topicsList]);

  // Topics matching current type tab
  const topicsInType = useMemo(() => {
    return topicsList.filter((topic) => {
      if (topicTypeFilter === "self") return !topic.isExpert && !topic.isPropagation;
      if (topicTypeFilter === "expert") return Boolean(topic.isExpert);
      if (topicTypeFilter === "ai") return Boolean(topic.isPropagation);
      return true;
    });
  }, [topicsList, topicTypeFilter]);

  // Filtered topics
  const filteredTopics = useMemo(() => {
    return topicsInType.filter((topic) => {
      if (topicStatusFilter === "updating" && topic.status !== "updating") return false;
      if (topicStatusFilter === "historical" && topic.status === "updating") return false;
      if (topicNameFilter.trim() && !topic.name.toLowerCase().includes(topicNameFilter.toLowerCase().trim())) {
        return false;
      }
      return true;
    });
  }, [topicsInType, topicStatusFilter, topicNameFilter]);

  const listTotalPages = Math.max(1, Math.ceil(filteredTopics.length / listPageSize));
  const safeListPage = Math.min(listPage, listTotalPages);

  const paginatedListTopics = useMemo(() => {
    const start = (safeListPage - 1) * listPageSize;
    return filteredTopics.slice(start, start + listPageSize);
  }, [filteredTopics, safeListPage, listPageSize]);

  return (
    <div className="w-full flex-1 flex flex-col">
      {/* Main Content Area（话题汇总列表页居中宽度） */}
      <main className="flex-1 flex flex-col min-w-0 w-full bg-[#F8F6F0] py-6 px-4 sm:px-6 lg:px-8 overflow-y-auto">
        <div className="w-[94%] max-w-[1180px] mx-auto flex flex-col space-y-5">
          {/* Header: Title, Description & Right Quota Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-col">
              <h1 className="text-[20px] font-bold text-[#2C2218] tracking-tight">
                话题汇总
              </h1>
              <p className="text-[13px] text-gray-500 mt-0.5 leading-relaxed">
                以核心主题为导向，对多元来源信息进行筛选、分类、提炼，最终形成结构化集合，实现信息聚合与高效呈现。
              </p>
            </div>

            <div className="flex items-center gap-6 shrink-0">
              {/* 汇总总量 */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#A68B7B] text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <Hash className="w-4.5 h-4.5 stroke-[2.2]" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[12px] text-gray-500 leading-tight">
                    汇总总量
                  </span>
                  <div className="font-mono tabular-nums text-[15px] font-bold text-[#2C2218] mt-0.5 leading-tight">
                    {typeCounts.self}
                    <span className="text-gray-400 font-normal mx-0.5">/</span>
                    <span>{selfTotalLimit}</span>
                  </div>
                </div>
              </div>

              {/* 启用数量 */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#A68B7B] text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <UserCheck className="w-4.5 h-4.5 stroke-[2]" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[12px] text-gray-500 leading-tight">
                    启用数量
                  </span>
                  <div className="font-mono tabular-nums text-[15px] font-bold text-[#2C2218] mt-0.5 leading-tight">
                    {typeCounts.selfUpdating}
                    <span className="text-gray-400 font-normal mx-0.5">/</span>
                    <span>{selfUpdatingLimit}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 统一白色背景板：统计指标、筛选条件、列表及分页全部置于同一白色容器内 */}
          <div className="bg-white border border-[#E2DCCE] rounded-xl p-5 sm:p-6 shadow-xs flex flex-col gap-5">
            {/* 1. 统计指标卡片平铺行（话题总量、汇总中、已停止数量）- 支持点击直接筛选列表数据 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 1.1 话题总量 */}
              <button
                type="button"
                onClick={() => {
                  onSetStatusFilter("all");
                  onSetListPage(1);
                }}
                aria-pressed={topicStatusFilter === "all"}
                className={`text-left rounded-xl p-4 flex items-center justify-between transition-all cursor-pointer relative overflow-hidden ${
                  topicStatusFilter === "all"
                    ? "bg-[#FCF9F3] border-2 border-[#8C6B39] shadow-xs ring-2 ring-[#8C6B39]/12"
                    : "bg-[#FAF9F6] border border-[#E8E2D5] hover:border-[#8C6B39]/70 hover:bg-[#FAF7F0]"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#FAF6EE] border border-[#EADFCB] flex items-center justify-center shrink-0 text-[#8C6B39]">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500 font-medium">话题总量</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-mono tabular-nums font-bold text-[#2C2218] leading-none">
                        {selfTotalCount}
                      </span>
                      <span className="text-xs text-gray-400 font-normal">个话题</span>
                    </div>
                  </div>
                </div>
              </button>

              {/* 1.2 汇总中 */}
              <button
                type="button"
                onClick={() => {
                  onSetStatusFilter(topicStatusFilter === "updating" ? "all" : "updating");
                  onSetListPage(1);
                }}
                aria-pressed={topicStatusFilter === "updating"}
                className={`text-left rounded-xl p-4 flex items-center justify-between transition-all cursor-pointer relative overflow-hidden ${
                  topicStatusFilter === "updating"
                    ? "bg-[#F3FAF6] border-2 border-[#2E7D5B] shadow-xs ring-2 ring-[#2E7D5B]/15"
                    : "bg-[#FAF9F6] border border-[#E8E2D5] hover:border-[#2E7D5B]/60 hover:bg-[#F3FAF6]/40"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#2E7D5B]/10 border border-[#2E7D5B]/20 flex items-center justify-center shrink-0 text-[#2E7D5B]">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500 font-medium">汇总中</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-mono tabular-nums font-bold text-[#2E7D5B] leading-none">
                        {selfUpdatingCount}
                      </span>
                      <span className="text-xs text-gray-400 font-normal">个话题</span>
                    </div>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  <span className="text-[11px] text-[#2E7D5B] bg-[#2E7D5B]/10 border border-[#2E7D5B]/20 px-2 py-0.5 rounded font-medium">
                    实时更新
                  </span>
                </div>
              </button>

              {/* 1.3 已停止数量 */}
              <button
                type="button"
                onClick={() => {
                  onSetStatusFilter(topicStatusFilter === "historical" ? "all" : "historical");
                  onSetListPage(1);
                }}
                aria-pressed={topicStatusFilter === "historical"}
                className={`text-left rounded-xl p-4 flex items-center justify-between transition-all cursor-pointer relative overflow-hidden ${
                  topicStatusFilter === "historical"
                    ? "bg-gray-50 border-2 border-gray-500 shadow-xs ring-2 ring-gray-400/15"
                    : "bg-[#FAF9F6] border border-[#E8E2D5] hover:border-gray-400 hover:bg-gray-50/70"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0 text-gray-500">
                    <PauseCircle className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500 font-medium">已停止数量</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-mono tabular-nums font-bold text-gray-700 leading-none">
                        {selfHistoricalCount}
                      </span>
                      <span className="text-xs text-gray-400 font-normal">个话题</span>
                    </div>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  <span className="text-[11px] text-gray-500 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded font-medium">
                    已暂停
                  </span>
                </div>
              </button>
            </div>

            {/* 2. Filter & Action Toolbar（恢复全部/自建汇总/专家汇总/AI分析切换筛选） */}
            <div className="flex flex-col gap-3.5 pt-3 border-t border-[#F1ECE2]">
              <div className="flex items-center gap-2 flex-wrap">
                {(
                  [
                    { key: "all", label: "全部", count: typeCounts.all },
                    { key: "self", label: "自建汇总", count: typeCounts.self },
                    { key: "expert", label: "专家汇总", count: typeCounts.expert },
                    { key: "ai", label: "AI分析", count: typeCounts.ai },
                  ] as const
                ).map((tab) => {
                  const active = topicTypeFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        onSetTypeFilter(tab.key);
                        onSetListPage(1);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                        active
                          ? "bg-[#EFE6D5] text-[#5C2B1D] border-[#D9C6A3] shadow-3xs"
                          : "bg-white text-gray-600 border-[#E8E2D5] hover:border-[#C9B38C] hover:text-[#5C2B1D]"
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4 items-center">
                <div className="xl:col-span-2 flex items-center gap-2.5 w-full min-w-0">
                  {/* Search */}
                  <div className="flex items-center border border-[#E2DCCE] rounded-md overflow-hidden h-9 flex-1 min-w-0 bg-white focus-within:border-[#8C6B39] transition-colors">
                    <span className="text-xs text-gray-500 pl-3 pr-2 h-full flex items-center shrink-0">
                      话题名称
                    </span>
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          onSetNameFilter(nameDraft.trim());
                          onSetListPage(1);
                        }
                      }}
                      placeholder="请输入话题名称"
                      className="flex-1 min-w-0 pr-2 text-xs text-[#2C2218] placeholder:text-gray-400 outline-none w-full bg-transparent"
                    />
                    {nameDraft && (
                      <button
                        type="button"
                        onClick={() => {
                          setNameDraft("");
                          onSetNameFilter("");
                          onSetListPage(1);
                        }}
                        className="px-2 text-gray-400 hover:text-gray-700 cursor-pointer shrink-0"
                        title="清空检索词"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* 查询按钮（参照图2样式） */}
                  <button
                    type="button"
                    onClick={() => {
                      onSetNameFilter(nameDraft.trim());
                      onSetListPage(1);
                    }}
                    className="bg-[#5C3A21] hover:bg-[#472C18] text-white text-xs font-medium px-4 h-9 rounded-md cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>查询</span>
                  </button>

                  {/* 重置按钮（参照图2样式，右边缘与第二个卡片右边对齐） */}
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft("");
                      onSetTypeFilter("all");
                      onSetNameFilter("");
                      onSetStatusFilter("all");
                      onSetListPage(1);
                    }}
                    className="bg-white hover:bg-[#FAF7F0] text-gray-700 text-xs font-medium px-4 h-9 rounded-md cursor-pointer transition-colors border border-[#DCDFE6] hover:border-[#8C6B39] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-gray-500" />
                    <span>重置</span>
                  </button>
                </div>

                {/* Action right buttons */}
                <div className="xl:col-span-2 flex items-center gap-3 w-full justify-end">
                  <div className="flex items-center gap-1 bg-[#FAF7F0] border border-[#E2DCCE] p-0.5 rounded-md">
                    <button
                      type="button"
                      onClick={() => onSetViewMode("grid")}
                      className={`p-1.5 rounded transition-colors cursor-pointer ${
                        viewMode === "grid"
                          ? "bg-white text-[#8C6B39] border border-[#E2DCCE]"
                          : "text-gray-400 hover:text-[#593E1A] border border-transparent"
                      }`}
                      title="网格视图"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetViewMode("list")}
                      className={`p-1.5 rounded transition-colors cursor-pointer ${
                        viewMode === "list"
                          ? "bg-white text-[#8C6B39] border border-[#E2DCCE]"
                          : "text-gray-400 hover:text-[#593E1A] border border-transparent"
                      }`}
                      title="表格列表"
                    >
                      <LayoutList className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenCreate}
                    className="bg-[#593E1A] hover:bg-[#463013] text-white text-xs px-4 h-9 rounded-md flex items-center gap-1.5 cursor-pointer font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>新建话题汇总</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Cards Grid List / Table List / Empty State */}
            {filteredTopics.length === 0 ? (
              <div className="bg-[#FAF9F6] border border-[#ECE6DB] rounded-lg py-16 px-6 flex flex-col items-center justify-center text-center">
                <div className="w-11 h-11 rounded-full bg-white border border-[#E2DCCE] flex items-center justify-center text-[#8C6B39] mb-3">
                  <Search className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[#2C2218]">
                  当前筛选条件下暂无话题汇总
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  可尝试切换话题状态或清空名称检索条件后重新查看
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSetTypeFilter("all");
                    onSetNameFilter("");
                    onSetStatusFilter("all");
                    onSetListPage(1);
                  }}
                  className="mt-4 px-4 py-1.5 rounded-md border border-[#DED6C6] hover:border-[#8C6B39] bg-white text-xs font-medium text-[#593E1A] cursor-pointer transition-colors"
                >
                  重置筛选条件
                </button>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-4">
                {paginatedListTopics.map((topic) => {
                  const isUpdating = topic.status === "updating";
                  const typeMeta = getTopicTypeMeta(topic);

                  return (
                    <div
                      key={topic.id}
                      onClick={() => onSelectTopic(topic)}
                      className="bg-white border border-[#EAE4D8] hover:border-[#8C6B39] rounded-lg transition-all cursor-pointer group flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md"
                    >
                      <div className="p-4.5 flex flex-col gap-3 flex-1">
                        {/* Top status, type badge & date range */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isUpdating ? (
                              <span className="inline-flex items-center text-[11px] font-semibold text-[#2E7D5B] bg-[#2E7D5B]/8 border border-[#2E7D5B]/20 px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                                更新中
                              </span>
                            ) : (
                              <span className="inline-flex items-center text-[11px] font-semibold text-[#8C6B39] bg-[#FAF7F0] border border-[#E2DCCE] px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                                已关闭
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                                topic.isExpert
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : topic.isPropagation
                                    ? "bg-purple-50 text-purple-700 border-purple-200"
                                    : "bg-[#FAF6EE] text-[#6A471C] border-[#E5D5B7]"
                              }`}
                            >
                              {topic.isExpert
                                ? "专家汇总"
                                : topic.isPropagation
                                  ? "AI分析"
                                  : "自建汇总"}
                            </span>
                          </div>

                          <span
                            className="text-[11px] text-gray-500 font-mono tabular-nums truncate"
                            title={`${topic.startDate} ~ ${topic.endDate}`}
                          >
                            {`${topic.startDate.slice(5)} ~ ${topic.endDate.slice(5)}`}
                          </span>
                        </div>

                        {/* Title */}
                        <h3
                          className="font-bold text-[15px] text-[#2C2218] group-hover:text-[#8C6B39] transition-colors line-clamp-2 leading-snug min-h-[42px]"
                          title={topic.name}
                        >
                          {topic.name}
                        </h3>

                        {/* Primary Volume Metric + Last Updated Time */}
                        <div className="flex items-end justify-between gap-2 pt-0.5">
                          <div className="flex flex-col">
                            <span className="text-[11px] text-gray-400 font-medium">
                              信息总量
                            </span>
                            <strong className="text-[#5C2B1D] text-[25px] font-mono tabular-nums font-bold tracking-tight leading-none mt-1">
                              {topic.totalCount.toLocaleString()}
                            </strong>
                          </div>

                          <div className="flex flex-col items-end text-right">
                            <span className="text-[10.5px] text-gray-400">
                              最近更新
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-gray-500 mt-0.5">
                              {topic.updateTime}
                            </span>
                          </div>
                        </div>

                        {/* Channel Distribution Strip */}
                        <TopicChannelStrip breakdown={topic.sourceBreakdown} />
                      </div>

                      {/* Bottom actions */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-[#FCFBF8] border-t border-[#ECE6DB] grid grid-cols-3 divide-x divide-[#ECE6DB] text-xs text-gray-600 font-medium"
                      >
                        <button
                          type="button"
                          onClick={() => onEditTopic(topic)}
                          className="py-2.5 flex items-center justify-center gap-1.5 hover:bg-[#FAF7F0] hover:text-[#8C6B39] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>编辑</span>
                        </button>
                        {!isUpdating ? (
                          <button
                            type="button"
                            onClick={() => onAttemptOpenTopic(topic)}
                            className="py-2.5 flex items-center justify-center gap-1.5 hover:bg-[#FAF7F0] hover:text-[#2E7D5B] transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>开启</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onCloseTopic(topic)}
                            className="py-2.5 flex items-center justify-center gap-1.5 hover:bg-[#FAF7F0] hover:text-[#8C6B39] transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>关闭</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteTopic(topic)}
                          className="py-2.5 flex items-center justify-center gap-1.5 hover:bg-red-50/50 hover:text-[#C44536] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="border border-[#ECE6DB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF7F0] border-b border-[#ECE6DB] text-[#593E1A] font-semibold">
                        <th className="py-3 px-4 min-w-[240px]">话题名称</th>
                        <th className="py-3 px-4 whitespace-nowrap">创建类型</th>
                        <th className="py-3 px-4 whitespace-nowrap">汇总周期</th>
                        <th className="py-3 px-4 whitespace-nowrap">话题状态</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">信息总量</th>
                        <th className="py-3 px-4 whitespace-nowrap">最近更新</th>
                        <th className="py-3 px-4 text-center whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EFE6] text-gray-700">
                      {paginatedListTopics.map((topic) => {
                        const isUpdating = topic.status === "updating";
                        return (
                          <tr
                            key={topic.id}
                            className="hover:bg-[#FAF7F0]/70 transition-colors cursor-pointer"
                            onClick={() => onSelectTopic(topic)}
                          >
                            <td className="py-3.5 px-4 font-semibold text-[13px] text-[#2C2218]">
                              {topic.name}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded border ${
                                  topic.isExpert
                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                    : topic.isPropagation
                                      ? "bg-purple-50 text-purple-700 border-purple-200"
                                      : "bg-[#FAF6EE] text-[#6A471C] border-[#E5D5B7]"
                                }`}
                              >
                                {topic.isExpert
                                  ? "专家汇总"
                                  : topic.isPropagation
                                    ? "AI分析"
                                    : "自建汇总"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-gray-500 whitespace-nowrap">
                              {topic.startDate} ~ {topic.endDate}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {isUpdating ? (
                                <span className="inline-flex items-center text-[11px] font-semibold text-[#2E7D5B] bg-[#2E7D5B]/8 border border-[#2E7D5B]/20 px-2 py-0.5 rounded">
                                  更新中
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-[11px] font-semibold text-[#8C6B39] bg-[#FAF7F0] border border-[#E2DCCE] px-2 py-0.5 rounded">
                                  已关闭
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#5C2B1D] whitespace-nowrap">
                              {topic.totalCount.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-gray-500 whitespace-nowrap">
                              {topic.updateTime}
                            </td>
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <div
                                className="flex items-center justify-center gap-3 font-medium"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => onEditTopic(topic)}
                                  className="text-gray-600 hover:text-[#8C6B39] transition-colors cursor-pointer"
                                >
                                  编辑
                                </button>
                                {!isUpdating ? (
                                  <button
                                    type="button"
                                    onClick={() => onAttemptOpenTopic(topic)}
                                    className="text-gray-600 hover:text-[#2E7D5B] transition-colors cursor-pointer"
                                  >
                                    开启
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onCloseTopic(topic)}
                                    className="text-gray-600 hover:text-[#8C6B39] transition-colors cursor-pointer"
                                  >
                                    关闭
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDeleteTopic(topic)}
                                  className="text-[#C44536]/80 hover:text-[#C44536] transition-colors cursor-pointer"
                                >
                                  删除
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. 列表底部统一分页条（直接位于白色背景板内，参照截图三段式居中布局） */}
            <TopicPaginationBar
              variant="clean"
              totalCount={filteredTopics.length}
              currentPage={safeListPage}
              totalPages={listTotalPages}
              onPageChange={onSetListPage}
              pageSize={listPageSize}
              pageSizeOptions={[8, 12, 16, 24, 48]}
              onPageSizeChange={(s) => {
                onSetListPageSize(s);
                onSetListPage(1);
              }}
              showJump
            />
          </div>
        </div>
      </main>
    </div>
  );
};
