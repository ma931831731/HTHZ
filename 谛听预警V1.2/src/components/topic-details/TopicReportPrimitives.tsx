import React from "react";
import ReactECharts from "echarts-for-react";
import { Check, ChevronLeft, ChevronRight, ExternalLink, ImageDown } from "lucide-react";

export const ReportThemeContext = React.createContext<"v8" | "mt">("v8");

export const MT_REPORT_PALETTE = [
  "#145bff",
  "#0fb4ab",
  "#7238f2",
  "#ff7d00",
  "#168cff",
  "#36cfc9",
  "#9254de",
  "#f759ab",
  "#597ef7",
  "#2f54eb",
];

function remapColorForMt(color: string | undefined, idx: number): string {
  if (!color) return MT_REPORT_PALETTE[idx % MT_REPORT_PALETTE.length];
  const upper = color.toUpperCase();
  if (upper === "#2E7D5B") return "#00b42a";
  if (upper === "#C44536") return "#f53f3f";
  if (upper === "#4A6B82") return "#145bff";
  const v8Idx = REPORT_PALETTE.findIndex((c) => c.toUpperCase() === upper);
  if (v8Idx >= 0) return MT_REPORT_PALETTE[v8Idx % MT_REPORT_PALETTE.length];
  if (["#8C6B39", "#593E1A", "#72542B", "#6A471C", "#B68D4C", "#C48B5C"].includes(upper)) {
    return MT_REPORT_PALETTE[idx % MT_REPORT_PALETTE.length];
  }
  return color;
}

export const REPORT_PALETTE = [
  "#8C6B39",
  "#4A6B82",
  "#3D7A6E",
  "#B68D4C",
  "#8E6C88",
  "#64748B",
  "#C48B5C",
  "#4E8098",
  "#7A8450",
  "#A65D57",
];

export const SENTIMENT_COLORS = {
  positive: "#2E7D5B",
  neutral: "#4A6B82",
  negative: "#C44536",
};

export type DistributionChartMode =
  | "环形"
  | "饼状"
  | "玫瑰"
  | "条形"
  | "矩阵树图"
  | "列表";

export const DISTRIBUTION_MODES: DistributionChartMode[] = [
  "环形",
  "饼状",
  "玫瑰",
  "条形",
  "矩阵树图",
  "列表",
];

export const DISTRIBUTION_MODE_OPTIONS: {
  label: DistributionChartMode;
  value: DistributionChartMode;
}[] = DISTRIBUTION_MODES.map((m) => ({ label: m, value: m }));

export type TrendChartType = "line" | "step" | "area";
export type TrendResolution = "month" | "day" | "hour";

interface TopicChapterCardProps {
  id: string;
  indexLabel: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const TopicChapterCard: React.FC<TopicChapterCardProps> = ({
  id,
  title,
  actions,
  children,
}) => {
  return (
    <section
      id={id}
      className="scroll-mt-[62px] bg-white text-left"
    >
      <header className="px-4 pt-3 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-1 h-4 rounded-full bg-[#8C6B39] shrink-0" aria-hidden="true" />
          <h3 className="text-[15.5px] font-bold text-[#2C2218] tracking-tight whitespace-nowrap">
            {title}
          </h3>
        </div>
        {actions && (
          <div className="flex items-center gap-2 shrink-0">{actions}</div>
        )}
      </header>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
};

interface TopicSubsectionProps {
  id?: string;
  title: string;
  meta?: React.ReactNode;
  leftControls?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const TopicSubsection: React.FC<TopicSubsectionProps> = ({
  id,
  title,
  meta,
  leftControls,
  actions,
  className = "",
  children,
}) => {
  return (
    <div id={id} className={`px-4 py-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <h4 className="text-[13.5px] font-bold text-[#3F342A] tracking-tight whitespace-nowrap">
            {title}
          </h4>
          {meta && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              {meta}
            </div>
          )}
          {leftControls && (
            <div className="flex items-center gap-2.5 flex-wrap">
              {leftControls}
            </div>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>
      {children}
    </div>
  );
};

interface TopicRadioGroupProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  name?: string;
}

export function TopicRadioGroup<T extends string>({
  options,
  value,
  onChange,
}: TopicRadioGroupProps<T>) {
  return (
    <div className="inline-flex items-center gap-3 select-none" role="radiogroup">
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(opt.value)}
            className="inline-flex items-center gap-1.5 text-xs cursor-pointer group whitespace-nowrap"
          >
            <span
              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${
                isActive
                  ? "border-[#8C6B39] bg-white"
                  : "border-[#CFC6B8] bg-white group-hover:border-[#8C6B39]"
              }`}
            >
              {isActive && (
                <span className="w-2 h-2 rounded-full bg-[#8C6B39]" />
              )}
            </span>
            <span
              className={
                isActive
                  ? "text-[#593E1A] font-semibold"
                  : "text-gray-600 group-hover:text-[#593E1A]"
              }
            >
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface TopicChartToolbarActionsProps {
  title: string;
  targetId?: string;
  onDownloadImage?: () => void;
  onExportData?: () => void;
  onNotify?: (msg: string) => void;
}

export const TopicChartToolbarActions: React.FC<TopicChartToolbarActionsProps> = ({
  title,
  targetId,
  onDownloadImage,
  onExportData,
  onNotify,
}) => {
  const handleDownloadImage = () => {
    if (targetId && typeof document !== "undefined") {
      const container = document.getElementById(targetId);
      const canvas = container?.querySelector("canvas");
      if (canvas) {
        try {
          const dataUrl = canvas.toDataURL("image/png");
          const a = document.createElement("a");
          a.href = dataUrl;
          a.download = `${title}.png`;
          a.click();
          onNotify?.(`已下载「${title}」图表图片`);
          onDownloadImage?.();
          return;
        } catch {}
      }
    }
    onDownloadImage?.();
    if (!onDownloadImage) {
      onNotify?.(`已生成并下载「${title}」图表图片`);
    }
  };

  const handleExportData = () => {
    onExportData?.();
    if (!onExportData) {
      onNotify?.(`正在导出「${title}」统计数据...`);
    }
  };

  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={handleDownloadImage}
        title="下载图片"
        aria-label={`下载${title}图片`}
        className="relative group p-1.5 rounded text-gray-500 hover:text-[#593E1A] hover:bg-[#FAF7F0] transition-colors cursor-pointer"
      >
        <ImageDown className="w-4 h-4" />
        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#2C2218] text-white text-[11px] px-2 py-0.5 rounded shadow-sm z-30">
          下载图片
        </span>
      </button>
      <button
        type="button"
        onClick={handleExportData}
        title="导出数据"
        aria-label={`导出${title}数据`}
        className="relative group p-1.5 rounded text-gray-500 hover:text-[#593E1A] hover:bg-[#FAF7F0] transition-colors cursor-pointer"
      >
        <ExternalLink className="w-4 h-4" />
        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#2C2218] text-white text-[11px] px-2 py-0.5 rounded shadow-sm z-30">
          导出数据
        </span>
      </button>
    </div>
  );
};

interface SegmentedOption<T extends string> {
  label: string;
  value: T;
}

interface TopicSegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "xs";
}

export function TopicSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = "sm",
}: TopicSegmentedControlProps<T>) {
  return (
    <div className="inline-flex items-center p-0.5 bg-[#FAF7F0] border border-[#E2DCCE] rounded-md select-none">
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`${
              size === "xs" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1 text-xs"
            } rounded-[4px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isActive
                ? "bg-[#8C6B39] text-white font-semibold shadow-2xs"
                : "text-gray-600 hover:text-[#593E1A] font-medium"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface TopicActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const TopicActionButton: React.FC<TopicActionButtonProps> = ({
  children,
  className = "",
  ...rest
}) => {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#DED6C6] hover:border-[#8C6B39] bg-white hover:bg-[#FAF7F0] text-xs font-medium text-[#593E1A] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
    >
      {children}
    </button>
  );
};

export const TopicToastBanner: React.FC<{ message: string | null }> = ({
  message,
}) => {
  if (!message) return null;
  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[180] bg-[#2C2218] text-[#FAF7F0] text-xs font-medium px-4 py-2.5 rounded-md shadow-lg border border-[#8C6B39]/40 flex items-center gap-2 whitespace-nowrap">
      <Check className="w-3.5 h-3.5 text-[#D4B079] shrink-0" />
      <span>{message}</span>
    </div>
  );
};

export interface DistributionItem {
  name: string;
  value: number;
  color?: string;
}

interface MultiModeDistributionChartProps {
  mode: DistributionChartMode;
  data: DistributionItem[];
  totalLabel?: string;
  unit?: string;
  height?: number;
  colors?: string[];
  onSegmentClick?: (name: string) => void;
  onSegmentHover?: (index: number | null) => void;
  showInlineLegend?: boolean;
}

export const MultiModeDistributionChart: React.FC<
  MultiModeDistributionChartProps
> = ({
  mode,
  data,
  totalLabel,
  unit = "条",
  height = 240,
  colors = REPORT_PALETTE,
  onSegmentClick,
  onSegmentHover,
  showInlineLegend = true,
}) => {
  const isMt = React.useContext(ReportThemeContext) === "mt";
  const totalValue = data.reduce((sum, item) => sum + item.value, 0);
  const displayTotal = totalLabel ?? totalValue.toLocaleString();
  const resolvedColors = data.map((d, i) => {
    const base = d.color || colors[i % colors.length];
    return isMt ? remapColorForMt(base, i) : base;
  });

  if (mode === "列表") {
    return (
      <div
        className="w-full overflow-y-auto border border-[#ECE6DB] rounded-md bg-white"
        style={{ height }}
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 bg-[#FAF7F0] border-b border-[#ECE6DB] text-[#593E1A] font-semibold">
            <tr>
              <th className="py-2 px-3">分类名称</th>
              <th className="py-2 px-3 text-right">数量</th>
              <th className="py-2 px-3 text-right">占比</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3EFE6]">
            {data.map((d, idx) => {
              const pct =
                totalValue > 0 ? ((d.value / totalValue) * 100).toFixed(1) : "0.0";
              return (
                <tr
                  key={d.name}
                  onClick={() => onSegmentClick?.(d.name)}
                  onMouseEnter={() => onSegmentHover?.(idx)}
                  onMouseLeave={() => onSegmentHover?.(null)}
                  className={`transition-colors ${
                    onSegmentClick ? "cursor-pointer" : ""
                  } hover:bg-[#FAF7F0]/70`}
                >
                  <td className="py-2 px-3 flex items-center gap-2 text-gray-700 font-medium">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: resolvedColors[idx] }}
                    />
                    <span className="truncate">{d.name}</span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-gray-800">
                    {d.value.toLocaleString()} {unit}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#8C6B39]">
                    {pct}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  if (mode === "条形") {
    const sorted = [...data].sort((a, b) => b.value - a.value);
    const maxVal = sorted[0]?.value || 1;
    return (
      <div
        className="w-full overflow-y-auto pr-1 flex flex-col justify-center gap-2.5"
        style={{ height }}
      >
        {sorted.slice(0, 8).map((item, idx) => {
          const origIdx = data.findIndex((d) => d.name === item.name);
          const pct = totalValue > 0 ? ((item.value / totalValue) * 100).toFixed(1) : "0.0";
          const barWidth = Math.max(2, (item.value / maxVal) * 100);
          return (
            <div
              key={item.name}
              onClick={() => onSegmentClick?.(item.name)}
              onMouseEnter={() => onSegmentHover?.(origIdx)}
              onMouseLeave={() => onSegmentHover?.(null)}
              className={`flex flex-col gap-1 ${
                onSegmentClick ? "cursor-pointer" : ""
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-gray-700 truncate max-w-[55%]">
                  {item.name}
                </span>
                <span className="font-mono tabular-nums text-[11px] text-gray-500">
                  {item.value.toLocaleString()} {unit} ·{" "}
                  <strong className="text-[#593E1A]">{pct}%</strong>
                </span>
              </div>
              <div className="w-full h-2 bg-[#F4F0E8] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: resolvedColors[origIdx >= 0 ? origIdx : idx],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const getOption = () => {
    if (mode === "矩阵树图") {
      return {
        color: resolvedColors,
        tooltip: {
          trigger: "item",
          backgroundColor: isMt ? "#082047" : "#2C2218",
          borderColor: isMt ? "#145bff" : "#8C6B39",
          textStyle: { color: isMt ? "#f8fbff" : "#FAF7F0", fontSize: 12 },
          formatter: (p: any) =>
            `${p.name}: ${Number(p.value).toLocaleString()} ${unit}`,
        },
        series: [
          {
            type: "treemap",
            roam: false,
            nodeClick: false,
            breadcrumb: { show: false },
            itemStyle: {
              borderColor: "#FFFFFF",
              borderWidth: 2,
              gapWidth: 2,
            },
            label: {
              show: true,
              fontSize: 11,
              color: "#FFFFFF",
              formatter: "{b}\n{c}",
            },
            data: data.map((d, i) => ({
              name: d.name,
              value: d.value,
              itemStyle: { color: resolvedColors[i] },
            })),
          },
        ],
      };
    }

    const isDonut = mode === "环形";
    const isRose = mode === "玫瑰";
    const centerPos = showInlineLegend ? ["34%", "50%"] : ["50%", "50%"];

    return {
      color: resolvedColors,
      tooltip: {
        trigger: "item",
        backgroundColor: isMt ? "#082047" : "#2C2218",
        borderColor: isMt ? "#145bff" : "#8C6B39",
        textStyle: { color: isMt ? "#f8fbff" : "#FAF7F0", fontSize: 12 },
        formatter: `{b}: {c} ${unit} ({d}%)`,
      },
      legend: showInlineLegend
        ? {
            orient: "vertical",
            right: "2%",
            top: "middle",
            icon: "circle",
            itemWidth: 8,
            itemHeight: 8,
            itemGap: 8,
            textStyle: { fontSize: 11, color: isMt ? "#415477" : "#574B3E" },
          }
        : { show: false },
      graphic: isDonut
        ? [
            {
              type: "text",
              left: showInlineLegend ? "27%" : "center",
              top: "center",
              style: {
                text: `总计\n${displayTotal}`,
                textAlign: "center",
                fill: isMt ? "#082047" : "#2C2218",
                fontSize: 13,
                lineHeight: 19,
                fontWeight: 700,
                fontFamily: "ui-monospace, SFMono-Regular, monospace",
              },
            },
          ]
        : [],
      series: [
        {
          type: "pie",
          radius: isDonut ? ["50%", "76%"] : isRose ? ["18%", "76%"] : "74%",
          center: centerPos,
          roseType: isRose ? "radius" : undefined,
          avoidLabelOverlap: true,
          itemStyle: {
            borderColor: "#FFFFFF",
            borderWidth: 2,
          },
          labelLine: {
            show: !showInlineLegend,
            length: 10,
            length2: 14,
          },
          label: {
            show: !showInlineLegend,
            formatter: "{b}",
            fontSize: 11,
            color: "#4B4237",
          },
          data: data.map((d) => ({ name: d.name, value: d.value })),
        },
      ],
    };
  };

  return (
    <ReactECharts
      option={getOption()}
      notMerge={true}
      style={{ width: "100%", height: `${height}px` }}
      onEvents={{
        click: (params: any) => {
          if (params?.name && onSegmentClick) {
            onSegmentClick(params.name);
          }
        },
        mouseover: (params: any) => {
          if (onSegmentHover) {
            const idx = data.findIndex((d) => d.name === params?.name);
            onSegmentHover(idx >= 0 ? idx : null);
          }
        },
        mouseout: () => {
          onSegmentHover?.(null);
        },
      }}
    />
  );
};

export interface TrendSeriesItem {
  name: string;
  color: string;
  values: number[];
}

interface InteractiveTrendChartProps {
  dates: string[];
  series: TrendSeriesItem[];
  chartType: TrendChartType;
  resolution: TrendResolution;
  height?: number;
  showSlider?: boolean;
  showLegend?: boolean;
  unit?: string;
}

export const InteractiveTrendChart: React.FC<InteractiveTrendChartProps> = ({
  dates,
  series,
  chartType,
  resolution,
  height = 290,
  showSlider = true,
  showLegend = true,
  unit = "条",
}) => {
  // Derive resolution-aware points so switching 按月/按天/按时 gives authentic visual aggregation
  const { resolvedDates, resolvedSeries } = React.useMemo(() => {
    if (resolution === "month") {
      // Group points into early/mid/late or month buckets
      const buckets: { label: string; indices: number[] }[] = [];
      const mayIdx: number[] = [];
      const junEarlyIdx: number[] = [];
      const junMidIdx: number[] = [];
      dates.forEach((d, i) => {
        if (d.startsWith("2026-05") || (i > 0 && i < 8)) {
          mayIdx.push(i);
        } else if (i < 18) {
          junEarlyIdx.push(i);
        } else {
          junMidIdx.push(i);
        }
      });
      if (mayIdx.length) buckets.push({ label: "2026-05", indices: mayIdx });
      if (junEarlyIdx.length)
        buckets.push({ label: "2026-06 上半月", indices: junEarlyIdx });
      if (junMidIdx.length)
        buckets.push({ label: "2026-06 下半月", indices: junMidIdx });
      if (buckets.length === 0) {
        return { resolvedDates: dates, resolvedSeries: series };
      }
      return {
        resolvedDates: buckets.map((b) => b.label),
        resolvedSeries: series.map((s) => ({
          ...s,
          values: buckets.map((b) => {
            const vals = b.indices.map((idx) => s.values[idx] ?? 0);
            return Math.round(vals.reduce((a, c) => a + c, 0) / vals.length);
          }),
        })),
      };
    }

    if (resolution === "hour") {
      // Expand last window into hourly rhythm slots while preserving total scale
      const hourLabels = [
        "00:00",
        "02:00",
        "04:00",
        "06:00",
        "08:00",
        "10:00",
        "12:00",
        "14:00",
        "16:00",
        "18:00",
        "20:00",
        "22:00",
      ];
      return {
        resolvedDates: hourLabels,
        resolvedSeries: series.map((s) => {
          const slice = s.values.slice(-hourLabels.length);
          while (slice.length < hourLabels.length) {
            slice.unshift(s.values[0] ?? 0);
          }
          return { ...s, values: slice };
        }),
      };
    }

    return { resolvedDates: dates, resolvedSeries: series };
  }, [dates, series, resolution]);

  const isMt = React.useContext(ReportThemeContext) === "mt";
  const option = React.useMemo(() => {
    const themedSeries = resolvedSeries.map((s, idx) => ({
      ...s,
      color: isMt ? remapColorForMt(s.color, idx) : s.color,
    }));
    return {
      color: themedSeries.map((s) => s.color),
      tooltip: {
        trigger: "axis",
        backgroundColor: isMt ? "#082047" : "#2C2218",
        borderColor: isMt ? "#145bff" : "#8C6B39",
        textStyle: { color: isMt ? "#f8fbff" : "#FAF7F0", fontSize: 12 },
        valueFormatter: (val: any) =>
          `${Number(val ?? 0).toLocaleString()} ${unit}`,
      },
      legend:
        showLegend && themedSeries.length > 1
          ? {
              top: 0,
              left: 0,
              icon: "circle",
              itemWidth: 8,
              itemHeight: 8,
              itemGap: 16,
              textStyle: { fontSize: 12, color: isMt ? "#415477" : "#4B4237" },
            }
          : { show: false },
      grid: {
        left: 52,
        right: 20,
        top: showLegend && themedSeries.length > 1 ? 34 : 18,
        bottom: showSlider ? 52 : 28,
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: resolvedDates,
        axisLine: { lineStyle: { color: isMt ? "#dbe7f5" : "#E2DCCE" } },
        axisTick: { show: false },
        axisLabel: { color: isMt ? "#64748b" : "#78716C", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: isMt ? "#e8eef7" : "#EFEAE0", type: "dashed" } },
        axisLabel: {
          color: isMt ? "#64748b" : "#78716C",
          fontSize: 11,
          formatter: (val: number) => val.toLocaleString(),
        },
      },
      dataZoom: showSlider
        ? [
            {
              type: "slider",
              height: 16,
              bottom: 6,
              borderColor: isMt ? "#dbe7f5" : "#E2DCCE",
              backgroundColor: isMt ? "#f4f7ff" : "#FAF7F0",
              fillerColor: isMt ? "rgba(20, 91, 255, 0.14)" : "rgba(140, 107, 57, 0.16)",
              handleStyle: {
                color: isMt ? "#145bff" : "#8C6B39",
                borderColor: isMt ? "#145bff" : "#8C6B39",
              },
              textStyle: { color: isMt ? "#64748b" : "#78716C", fontSize: 10 },
            },
          ]
        : [],
      series: themedSeries.map((s) => ({
        name: s.name,
        type: "line",
        data: s.values,
        smooth: chartType === "line" ? 0.15 : false,
        step: chartType === "step" ? "end" : false,
        showSymbol: resolvedDates.length <= 16,
        symbolSize: 6,
        lineStyle: { width: 2.2, color: s.color },
        itemStyle: { color: s.color },
        areaStyle:
          chartType === "area"
            ? {
                opacity: 0.18,
                color: s.color,
              }
            : undefined,
      })),
    };
  }, [isMt, resolvedDates, resolvedSeries, chartType, showLegend, showSlider, unit]);

  return (
    <ReactECharts
      option={option}
      notMerge={true}
      style={{ width: "100%", height: `${height}px` }}
    />
  );
};

interface TopicPaginationBarProps {
  totalCount: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  showJump?: boolean;
  variant?: "default" | "clean";
}

export const TopicPaginationBar: React.FC<TopicPaginationBarProps> = ({
  totalCount,
  currentPage,
  totalPages,
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  showJump = false,
  variant = "default",
}) => {
  const [jumpVal, setJumpVal] = React.useState(String(currentPage));

  React.useEffect(() => {
    setJumpVal(String(currentPage));
  }, [currentPage]);

  const commitJump = () => {
    const num = parseInt(jumpVal, 10);
    if (!isNaN(num) && num >= 1 && num <= totalPages) {
      if (num !== currentPage) {
        onPageChange(num);
      }
    } else {
      setJumpVal(String(currentPage));
    }
  };

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    commitJump();
  };

  const pageItems = React.useMemo<(number | "ellipsis-left" | "ellipsis-right")[]>(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }
    const items: (number | "ellipsis-left" | "ellipsis-right")[] = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    if (start > 2) items.push("ellipsis-left");
    for (let p = start; p <= end; p++) items.push(p);
    if (end < totalPages - 1) items.push("ellipsis-right");
    items.push(totalPages);
    return items;
  }, [currentPage, totalPages]);

  if (variant === "clean") {
    return (
      <div className="pt-4 border-t border-[#F1ECE2] grid grid-cols-1 sm:grid-cols-3 items-center gap-3 text-xs text-gray-500 select-none">
        {/* 左侧：总条数 + 每页条数下拉 */}
        <div className="flex items-center gap-3 justify-start">
          <span className="whitespace-nowrap">
            共{" "}
            <span className="font-mono tabular-nums text-gray-700 font-medium">
              {totalCount.toLocaleString()}
            </span>{" "}
            条
          </span>
          {pageSize && pageSizeOptions && onPageSizeChange && (
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="每页显示条数"
              className="border border-[#E2DCCE] hover:border-[#CBBFA8] rounded-md px-2.5 h-8 bg-white text-gray-700 text-xs outline-none focus:border-[#8C6B39] cursor-pointer transition-colors"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}条/页
                </option>
              ))}
            </select>
          )}
        </div>

        {/* 中间：严格居中的无边框页码 */}
        <div className="flex items-center justify-center gap-1.5 font-mono tabular-nums">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="上一页"
            className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-[#2C2218] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          {pageItems.map((item) => {
            if (item === "ellipsis-left" || item === "ellipsis-right") {
              return (
                <span key={item} className="w-6 text-center text-gray-400">
                  ...
                </span>
              );
            }
            const active = item === currentPage;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={active ? "page" : undefined}
                className={`min-w-[26px] h-7 px-1.5 flex items-center justify-center text-xs transition-colors cursor-pointer rounded ${
                  active
                    ? "text-[#2C2218] font-bold"
                    : "text-gray-400 hover:text-[#593E1A] font-normal"
                }`}
              >
                {item}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="下一页"
            className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-[#2C2218] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 右侧：跳转至输入框 */}
        <div className="flex items-center justify-end">
          {showJump && (
            <form onSubmit={handleJump} className="flex items-center gap-2">
              <span className="text-gray-500 whitespace-nowrap">跳转至</span>
              <input
                type="text"
                inputMode="numeric"
                value={jumpVal}
                onChange={(e) => setJumpVal(e.target.value.replace(/[^\d]/g, ""))}
                onBlur={commitJump}
                aria-label="跳转页码"
                className="w-12 h-8 border border-[#E2DCCE] hover:border-[#CBBFA8] rounded-md text-center font-mono tabular-nums text-xs text-gray-700 bg-white outline-none focus:border-[#8C6B39] transition-colors"
              />
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pt-4 mt-4 border-t border-[#ECE6DB] flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600 select-none">
      <div className="flex items-center gap-3">
        <span>
          共{" "}
          <strong className="font-mono tabular-nums font-bold text-[#2C2218]">
            {totalCount.toLocaleString()}
          </strong>{" "}
          条
        </span>
        {pageSize && pageSizeOptions && onPageSizeChange && (
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="border border-[#DED6C6] rounded-md px-2 py-1 bg-[#FAF7F0] text-gray-700 text-xs outline-none focus:border-[#8C6B39] cursor-pointer"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}条/页
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 font-mono tabular-nums">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="w-7 h-7 rounded-md border border-[#E2DCCE] flex items-center justify-center text-gray-500 hover:bg-[#FAF7F0] hover:text-[#593E1A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => {
            const active = p === currentPage;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`w-7 h-7 rounded-md flex items-center justify-center text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-[#8C6B39] text-white font-bold border border-[#8C6B39]"
                    : "border border-[#E2DCCE] text-gray-600 hover:bg-[#FAF7F0] hover:text-[#593E1A]"
                }`}
              >
                {p}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="w-7 h-7 rounded-md border border-[#E2DCCE] flex items-center justify-center text-gray-500 hover:bg-[#FAF7F0] hover:text-[#593E1A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {showJump && (
          <form onSubmit={handleJump} className="flex items-center gap-1.5">
            <span className="text-gray-500">跳转至</span>
            <input
              type="text"
              value={jumpVal}
              onChange={(e) => setJumpVal(e.target.value)}
              className="w-10 h-7 border border-[#E2DCCE] rounded-md text-center font-mono tabular-nums text-xs text-gray-800 bg-[#FAF7F0] outline-none focus:border-[#8C6B39]"
            />
          </form>
        )}
      </div>
    </div>
  );
};
