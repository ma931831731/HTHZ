import React from "react";
import { Eye, Repeat2, ThumbsUp, MessageCircle } from "lucide-react";
import { Article } from "../../types";

export type EngagementMetricKey =
  | "readCount"
  | "forwardCount"
  | "likeCount"
  | "commentCount";

export interface EngagementMetricItem {
  key: EngagementMetricKey;
  shortLabel: string;
  fullLabel: string;
  value: number | null;
  formattedValue: string;
  exactValue: string;
  isEmpty: boolean;
}

function isValidMetricNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/**
 * 格式化展示数值：
 * - 0：直接显示 "0"
 * - < 10,000：千分位整数（如 2,380）
 * - >= 10,000 且 < 100,000,000：保留 1 位小数万级（去末尾 .0，如 12.4万 / 10万）
 * - >= 100,000,000：亿级（如 1.2亿）
 */
export function formatEngagementCount(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "";
  const rounded = Math.floor(value);
  if (rounded === 0) return "0";
  if (rounded >= 100_000_000) {
    const yi = (rounded / 100_000_000).toFixed(1).replace(/\.0$/, "");
    return `${yi}亿`;
  }
  if (rounded >= 10_000) {
    const wan = (rounded / 10_000).toFixed(1).replace(/\.0$/, "");
    return `${wan}万`;
  }
  return rounded.toLocaleString("zh-CN");
}

/**
 * 提取互动指标：
 * - 只要阅读量、转发量、点赞量、评论量中至少有一个数字不为空，则 4 个指标全部展示；
 * - 若 4 个指标全为空，则全部不展示（返回空数组）；
 * - 固定排序：阅读量 -> 转发数 -> 点赞数 -> 评论数。
 * - 当触发展示但其中个别字段为空时，数值以 "-" 补全。
 */
export function getVisibleEngagementItems(
  article: Pick<
    Article,
    "readCount" | "forwardCount" | "likeCount" | "commentCount"
  >,
): EngagementMetricItem[] {
  const specs: Array<{
    key: EngagementMetricKey;
    shortLabel: string;
    fullLabel: string;
    raw: number | undefined;
  }> = [
    {
      key: "readCount",
      shortLabel: "阅读",
      fullLabel: "阅读量",
      raw: article.readCount,
    },
    {
      key: "forwardCount",
      shortLabel: "转发",
      fullLabel: "转发数",
      raw: article.forwardCount,
    },
    {
      key: "likeCount",
      shortLabel: "点赞",
      fullLabel: "点赞数",
      raw: article.likeCount,
    },
    {
      key: "commentCount",
      shortLabel: "评论",
      fullLabel: "评论数",
      raw: article.commentCount,
    },
  ];

  const hasAnyMetric = specs.some((spec) => isValidMetricNumber(spec.raw));
  if (!hasAnyMetric) return [];

  return specs.map((spec) => {
    if (isValidMetricNumber(spec.raw)) {
      const cleanVal = Math.floor(spec.raw);
      return {
        key: spec.key,
        shortLabel: spec.shortLabel,
        fullLabel: spec.fullLabel,
        value: cleanVal,
        formattedValue: formatEngagementCount(cleanVal),
        exactValue: cleanVal.toLocaleString("zh-CN"),
        isEmpty: false,
      };
    }
    return {
      key: spec.key,
      shortLabel: spec.shortLabel,
      fullLabel: spec.fullLabel,
      value: null,
      formattedValue: "-",
      exactValue: "暂无",
      isEmpty: true,
    };
  });
}

function renderMetricIcon(key: EngagementMetricKey, className: string) {
  switch (key) {
    case "readCount":
      return <Eye className={className} />;
    case "forwardCount":
      return <Repeat2 className={className} />;
    case "likeCount":
      return <ThumbsUp className={className} />;
    case "commentCount":
      return <MessageCircle className={className} />;
  }
}

export interface ArticleEngagementMetricsProps {
  article: Pick<
    Article,
    "readCount" | "forwardCount" | "likeCount" | "commentCount"
  >;
  variant?: "list" | "card" | "detail";
  className?: string;
  onCommentClick?: () => void;
}

/**
 * 舆情传播互动指标展示组件（阅读量 / 转发数 / 点赞数 / 评论数）
 * - 任一指标不为空时统一展示全部 4 项，缺省单项显示 "-"；全部为空时不渲染。
 * - 详情页（variant="detail"）采用极简弱化单行文本呈现，避免与核心元信息及正文抢占视觉比重。
 */
export const ArticleEngagementMetrics: React.FC<
  ArticleEngagementMetricsProps
> = ({ article, variant = "list", className = "", onCommentClick }) => {
  const items = getVisibleEngagementItems(article);
  if (items.length === 0) return null;

  if (variant === "card") {
    return (
      <div
        className={`flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-gray-500 font-sans ${className}`}
      >
        {items.map((item) => (
          <span
            key={item.key}
            title={`${item.fullLabel}：${item.exactValue}`}
            className="inline-flex items-center gap-1 text-gray-500 hover:text-[#6A471C] transition-colors select-none"
          >
            {renderMetricIcon(item.key, "w-3 h-3 text-gray-400 shrink-0")}
            <span
              className={`font-mono tabular-nums ${
                item.isEmpty ? "text-gray-400" : "font-medium text-gray-600"
              }`}
            >
              {item.formattedValue}
            </span>
          </span>
        ))}
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div
        className={`flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[12px] text-gray-400 font-sans ${className}`}
      >
        {items.map((item, idx) => {
          const isCommentClickable =
            item.key === "commentCount" &&
            !item.isEmpty &&
            Boolean(onCommentClick);

          return (
            <React.Fragment key={item.key}>
              {idx > 0 && (
                <span className="text-gray-300 select-none">·</span>
              )}
              {isCommentClickable ? (
                <button
                  type="button"
                  onClick={onCommentClick}
                  title={`${item.fullLabel}：${item.exactValue}（点击跳转下方评论信息）`}
                  className="inline-flex items-center gap-1 text-gray-400 hover:text-[#8C6B39] transition-colors cursor-pointer"
                >
                  <span>{item.shortLabel}</span>
                  <span className="tabular-nums text-gray-500 hover:underline">
                    {item.formattedValue}
                  </span>
                </button>
              ) : (
                <span
                  title={`${item.fullLabel}：${item.exactValue}`}
                  className="inline-flex items-center gap-1 select-none"
                >
                  <span>{item.shortLabel}</span>
                  <span
                    className={`tabular-nums ${
                      item.isEmpty ? "text-gray-400" : "text-gray-500"
                    }`}
                  >
                    {item.formattedValue}
                  </span>
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  }

  // Default: variant === "list"
  return (
    <div
      className={`flex items-center flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-gray-500 mt-1.5 font-sans ${className}`}
    >
      {items.map((item) => (
        <span
          key={item.key}
          title={`${item.fullLabel}：${item.exactValue}`}
          className="inline-flex items-center gap-1 text-gray-500 hover:text-[#6A471C] transition-colors select-none"
        >
          {renderMetricIcon(item.key, "w-3.5 h-3.5 text-gray-400 shrink-0")}
          <span className="text-gray-400">{item.shortLabel}</span>
          <span
            className={`font-mono tabular-nums ${
              item.isEmpty ? "text-gray-400" : "font-medium text-gray-700"
            }`}
          >
            {item.formattedValue}
          </span>
        </span>
      ))}
    </div>
  );
};
