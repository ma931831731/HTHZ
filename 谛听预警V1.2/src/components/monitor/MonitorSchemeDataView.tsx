import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  Search,
  Sparkles,
  ExternalLink,
  RotateCcw,
  MessageSquare,
  ThumbsUp,
  Share2,
  Eye,
  Clock,
  MapPin,
} from "lucide-react";
import { Article } from "../../types";
import { SchemeItem } from "../../types/scheme";
import { getExpandedArticlesPool } from "../../utils/mockDataPool";
import { AiAnalysisFromArticleModal } from "./AiAnalysisFromArticleModal";

interface MonitorSchemeDataViewProps {
  scheme: SchemeItem;
  onBack: () => void;
}

export const MonitorSchemeDataView: React.FC<MonitorSchemeDataViewProps> = ({
  scheme,
  onBack,
}) => {
  const [searchKeyword, setSearchKeyword] = useState("");
  const [tonalFilter, setTonalFilter] = useState<
    "all" | "positive" | "negative" | "neutral"
  >("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [aiTargetArticle, setAiTargetArticle] = useState<Article | null>(null);

  const allArticles = useMemo(() => getExpandedArticlesPool().slice(0, 60), []);

  const availablePlatforms = useMemo(() => {
    const set = new Set<string>();
    allArticles.forEach((a) => {
      if (a.sourceTag) set.add(a.sourceTag);
    });
    return Array.from(set).slice(0, 8);
  }, [allArticles]);

  const filteredArticles = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    return allArticles.filter((art) => {
      if (tonalFilter !== "all" && art.tonal !== tonalFilter) return false;
      if (platformFilter !== "all" && art.sourceTag !== platformFilter) {
        return false;
      }
      if (kw) {
        const hay = `${art.title} ${art.snippet} ${art.publisher} ${art.sourceTag}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [allArticles, searchKeyword, tonalFilter, platformFilter]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F8F6F0] overflow-hidden">
      {/* 顶部返回与方案标题栏 */}
      <div className="bg-white border-b border-[#E8E2D5] px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-xs font-medium text-[#593E1A] cursor-pointer transition-colors shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>返回方案列表</span>
          </button>
          <div className="h-4 w-px bg-[#E8E2D5] shrink-0" />
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[15px] font-bold text-[#2C2218] truncate">
              {scheme.name}
            </h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FAF3E4] text-[#8C6B39] border border-[#E6D5B8] shrink-0">
              监测列表数据
            </span>
          </div>
        </div>

        <div className="text-xs text-gray-500 font-mono">
          当前匹配{" "}
          <span className="font-bold text-[#593E1A] text-sm">
            {filteredArticles.length}
          </span>{" "}
          条数据
        </div>
      </div>

      {/* 筛选工具条 */}
      <div className="px-5 pt-3.5 pb-2.5 shrink-0">
        <div className="bg-white rounded-xl border border-[#E8E2D5] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-3xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 调性筛选 */}
            <div className="inline-flex items-center rounded-lg border border-[#E2DCCE] bg-[#FAF9F6] p-0.5 text-xs">
              {(
                [
                  { key: "all", label: "全部调性" },
                  { key: "negative", label: "负面" },
                  { key: "neutral", label: "中性" },
                  { key: "positive", label: "正面" },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTonalFilter(item.key)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    tonalFilter === item.key
                      ? "bg-[#593E1A] text-white shadow-2xs"
                      : "text-gray-600 hover:text-[#2C2218]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* 平台筛选 */}
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="h-8 px-2.5 rounded-md border border-[#E2DCCE] bg-white text-xs text-[#2C2218] outline-none focus:border-[#8C6B39] cursor-pointer"
            >
              <option value="all">全部来源平台</option>
              {availablePlatforms.map((plat) => (
                <option key={plat} value={plat}>
                  {plat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索标题、内容、发布者..."
                className="h-8 pl-8 pr-3 w-56 rounded-md border border-[#E2DCCE] focus:border-[#8C6B39] text-xs text-[#2C2218] bg-white outline-none"
              />
            </div>
            {(searchKeyword || tonalFilter !== "all" || platformFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchKeyword("");
                  setTonalFilter("all");
                  setPlatformFilter("all");
                }}
                className="h-8 px-2.5 rounded-md border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-xs text-gray-600 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>重置</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 监测数据列表 */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-5">
        <div className="flex flex-col gap-2.5">
          {filteredArticles.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E8E2D5] py-16 text-center text-sm text-gray-400">
              暂无符合条件的监测数据
            </div>
          ) : (
            filteredArticles.map((art) => {
              const articleHref =
                art.originalUrl ||
                art.url ||
                `https://www.baidu.com/s?wd=${encodeURIComponent(art.title)}`;

              return (
                <article
                  key={art.id}
                  className="bg-white rounded-xl border border-[#E8E2D5] hover:border-[#C9B38C] px-4 py-3.5 transition-colors shadow-3xs flex flex-col gap-2"
                >
                  {/* 第一行：调性 + 标题 + AI分析入口 */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-semibold shrink-0 mt-0.5 ${
                          art.tonal === "positive"
                            ? "bg-emerald-50 text-[#2E7D5B] border border-emerald-200"
                            : art.tonal === "negative"
                              ? "bg-red-50 text-[#C44536] border border-red-200"
                              : "bg-slate-50 text-[#4A6B82] border border-slate-200"
                        }`}
                      >
                        {art.tonal === "positive"
                          ? "正面"
                          : art.tonal === "negative"
                            ? "负面"
                            : "中性"}
                      </span>
                      <a
                        href={articleHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[14px] font-bold text-[#2C2218] hover:text-[#8C6B39] hover:underline leading-snug inline-flex items-center gap-1.5 group min-w-0"
                      >
                        <span className="truncate">{art.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#8C6B39] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAiTargetArticle(art)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FAF3E4] hover:bg-[#593E1A] text-[#6A471C] hover:text-white border border-[#DFC9A3] hover:border-[#593E1A] text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-3xs"
                      title="对当前数据建立 AI 分析，统计查看相关事件热度"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI分析</span>
                    </button>
                  </div>

                  {/* 第二行：正文摘要 */}
                  <p className="text-[12.5px] text-gray-600 leading-relaxed line-clamp-2">
                    {art.snippet}
                  </p>

                  {/* 第三行：来源平台、作者、时间与互动数据 */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#F4EFE6] text-[11.5px] text-gray-500">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="px-1.5 py-0.5 rounded bg-[#FAF7F0] border border-[#ECE6DB] text-[#6A471C] font-medium">
                        {art.sourceTag || "全网来源"}
                      </span>
                      <span className="text-gray-600 font-medium">
                        {art.publisher}
                      </span>
                      {art.ipRegion && (
                        <span className="inline-flex items-center gap-0.5 text-gray-400">
                          <MapPin className="w-3 h-3" />
                          {art.ipRegion}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-gray-400 font-mono tabular-nums">
                        <Clock className="w-3 h-3" />
                        {art.timestamp}
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5 text-gray-400 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {(art.readCount ?? 1280).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3" />
                        {(art.likeCount ?? 86).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {(art.commentCount ?? 34).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Share2 className="w-3 h-3" />
                        {(art.forwardCount ?? 19).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* 监测方案列表数据发起 AI 分析组件（提示弹窗 -> 汇总规则配置大弹窗） */}
      <AiAnalysisFromArticleModal
        article={aiTargetArticle}
        onClose={() => setAiTargetArticle(null)}
      />
    </div>
  );
};
