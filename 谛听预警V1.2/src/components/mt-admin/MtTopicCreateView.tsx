import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Plus,
  Trash2,
  Search,
  Eye,
  X,
  XCircle,
  Clock,
  Hash,
} from "lucide-react";
import { MtTopicItem, buildDefaultExecutionTasks } from "./mtMockData";

interface MtTopicCreateViewProps {
  initialTopic?: MtTopicItem | null;
  onCancel: () => void;
  onSave: (topic: MtTopicItem) => void;
  onShowToast: (msg: string) => void;
}

const MAX_AI_INPUT_LENGTH = 2000;

const ORG_OPTIONS = [
  "中共陕西省委网络安全和信息化委员会办公室",
  "中共信阳市委网络安全和信息化委员会办公室",
  "康奈网络——总部",
  "北京市公安局东城分局",
  "中国医科大学",
  "康定市公安局",
  "台湾省网信办",
];

const ORG_OFFICIAL_ACCOUNTS: Record<string, string[]> = {
  "中共陕西省委网络安全和信息化委员会办公室": ["网信陕西", "陕西发布", "三秦网信观察"],
  "中共信阳市委网络安全和信息化委员会办公室": ["网信信阳", "信阳政务发布"],
  "康奈网络——总部": ["康奈舆情研究院", "谛听预警服务号"],
  "北京市公安局东城分局": ["平安东城", "北京东城警务"],
  "中国医科大学": ["中国医科大学官微", "红医先锋"],
  "康定市公安局": ["平安康定", "甘孜警方"],
  "台湾省网信办": ["海峡资讯观察"],
};

const PREVIEW_SAMPLES = [
  {
    id: "pv-1",
    platform: "微信公众号",
    tonal: "正" as const,
    author: "深度财经观察",
    time: "2026-12-02 14:20:15",
    title: "致敬股神巴菲特，善聚财亦善散财",
    hashtags: ["价值投资", "财富传承"],
    snippet:
      "早上看新闻，沃伦·巴菲特离世，享年九十六岁，一生积攒约一千六百亿美元的个人财富，世人尊之为“股神”。古人云：“静者寿，俭者安”，他数十年坚守价值投资...",
  },
  {
    id: "pv-2",
    platform: "搜狐APP",
    tonal: "正" as const,
    author: "潇湘晨报",
    time: "2026-12-02 12:16:27",
    title: "河南一小女孩肖像画险被当废品卖掉，诊所医生一眼看中捡回",
    hashtags: ["小女孩肖像画险被当废品卖掉", "信阳暖心故事"],
    snippet:
      "近日，河南信阳一画室闭店后，一幅小女孩画像被误当作废品装车，差点被卖掉。画室隔壁的诊所医生肖先生看到后，觉得惋惜，便把它捡回并发布视频寻找画中人。",
  },
  {
    id: "pv-3",
    platform: "新浪微博",
    tonal: "负" as const,
    author: "逐浪新闻",
    time: "2026-12-02 10:05:40",
    title: "【热议】高校食堂食品安全专项排查启动，多地公布整改清单",
    hashtags: ["高校后勤整改", "校园食品安全"],
    snippet:
      "针对近期师生反映的食堂卫生与食材溯源问题，教育部门联合市场监管部门开展全覆盖突击检查，并向社会公开整改台账。",
  },
  {
    id: "pv-4",
    platform: "今日头条",
    tonal: "中" as const,
    author: "民生聚焦",
    time: "2026-12-01 19:44:12",
    title: "高速司机徒手搬离行车道遗落铁架，获交警与全网点赞",
    hashtags: ["高速正能量", "司机徒手搬铁架"],
    snippet:
      "监控画面显示，货车遗落的金属铁架横亘在快车道中央，后方小车司机果断靠边开启双闪，迅速将障碍物移至应急车道，避免连环追尾事故。",
  },
];

function formatDateTimeFull(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export const MtTopicCreateView: React.FC<MtTopicCreateViewProps> = ({
  initialTopic,
  onCancel,
  onSave,
  onShowToast,
}) => {
  const isEdit = Boolean(initialTopic);
  const [org, setOrg] = useState(initialTopic?.org || ORG_OPTIONS[0]);
  const [name, setName] = useState(initialTopic?.name || "");
  const [startTime, setStartTime] = useState(
    initialTopic?.startTime?.slice(0, 10) || "2026-11-25"
  );
  const [endTime, setEndTime] = useState(
    initialTopic?.endTime?.slice(0, 10) || "2026-12-05"
  );

  // 汇总规则配置（上限 2000 字）
  const [aiInput, setAiInput] = useState("");

  // 关键词组（支持多行输入 / 主副词组合输入）+ 增强关键词
  const [kwInputMode, setKwInputMode] = useState<"multiline" | "combo">("multiline");
  const [mainWordsInput, setMainWordsInput] = useState("");
  const [subWordsInput, setSubWordsInput] = useState("");
  const [keywords, setKeywords] = useState<string[]>(
    initialTopic?.keywords || []
  );
  const [kwInput, setKwInput] = useState("");
  const [topicKeywords, setTopicKeywords] = useState<string[]>(
    initialTopic?.creationParams?.topicKeywords || []
  );

  // 排除关键字 & 排除平台（与 V8 一致：仅空格拆分，无批量排除/清空按钮）
  const [excludeInput, setExcludeInput] = useState("");
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>(
    initialTopic?.excludeKeywords || []
  );
  const [platformInput, setPlatformInput] = useState("");
  const [excludePlatforms, setExcludePlatforms] = useState<string[]>(
    initialTopic?.excludePlatforms || []
  );

  // MT 管理端专属 3 项特殊配置
  const [orgEditable, setOrgEditable] = useState(initialTopic?.orgEditable ?? false);
  const [dataFission, setDataFission] = useState(initialTopic?.dataFission ?? true);
  const [scheduledSummary, setScheduledSummary] = useState(
    initialTopic?.scheduledSummary ?? false
  );

  // 定时汇总展开配置（严格按参考图实现）
  const [scheduleDateTimeInput, setScheduleDateTimeInput] = useState("2026-12-04T05:00");
  const [intervalHours, setIntervalHours] = useState(2);
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [scheduledTimes, setScheduledTimes] = useState<string[]>([
    "2026-12-04 00:00:00",
    "2026-12-04 02:30:00",
  ]);
  const [groupChatQuery, setGroupChatQuery] = useState("");
  const [selectedOaOrg, setSelectedOaOrg] = useState<string>("");
  const [selectedOaAccounts, setSelectedOaAccounts] = useState<string[]>([]);
  const [summaryTimeBasis, setSummaryTimeBasis] = useState<"ingest" | "publish">("ingest");

  // 右侧信息预览 & 第3步匹配话题状态（与 V8 3步创建流程一致）
  const [hasMatchedData, setHasMatchedData] = useState(isEdit);
  const [hasMatchedTopics, setHasMatchedTopics] = useState(isEdit);
  const [linkedTopicTags, setLinkedTopicTags] = useState<string[]>(
    initialTopic?.creationParams?.topicKeywords?.length
      ? initialTopic.creationParams.topicKeywords
      : ["抖音#降温", "抖音#西安天气", "微博#小女孩肖像画险被当废品卖掉", "抖音#信阳暖心故事"]
  );
  const [extractedTopicTags, setExtractedTopicTags] = useState<string[]>([
    "抖音#热点追踪",
    "微博#高校后勤整改",
    "抖音#校园食品安全",
    "今日头条#高速正能量",
    "微博#民生聚焦",
    "抖音#官方回应",
  ]);
  const [activePreviewKeyword, setActivePreviewKeyword] = useState<string | null>(null);
  const [previewTonal, setPreviewTonal] = useState<"all" | "正" | "中" | "负">("all");
  const [previewPlatform, setPreviewPlatform] = useState("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  const buildPlatformTopicUrl = (tag: string) => {
    const clean = tag.replace(/^(抖音|微博|快手|今日头条|小红书)#?/, "").replace(/#/g, "").trim();
    if (tag.startsWith("微博")) return `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${clean}#`)}`;
    if (tag.startsWith("抖音")) return `https://www.douyin.com/search/${encodeURIComponent(clean)}`;
    return `https://www.baidu.com/s?wd=${encodeURIComponent(clean)}`;
  };

  const handleMatchTopics = () => {
    if (!hasMatchedData || keywords.length === 0) {
      onShowToast("请先完成第1步并点击「匹配数据」");
      return;
    }
    const kwDerived = keywords
      .slice(0, 4)
      .map((kw, i) => `${i % 2 === 0 ? "抖音" : "微博"}#${kw.split(/\s+/)[0]}`);
    const sampleTags = Array.from(
      new Set(
        PREVIEW_SAMPLES.flatMap((s) =>
          s.hashtags.map((h) => `${s.platform.includes("微博") ? "微博" : "抖音"}#${h}`)
        )
      )
    );
    setLinkedTopicTags((prev) => Array.from(new Set([...kwDerived, ...prev])).slice(0, 6));
    setExtractedTopicTags((prev) =>
      Array.from(new Set([...sampleTags, ...prev])).filter((t) => !kwDerived.includes(t))
    );
    setTopicKeywords(Array.from(new Set([...kwDerived, ...linkedTopicTags])));
    setHasMatchedTopics(true);
    onShowToast("已完成关键词匹配话题与数据匹配话题");
  };

  const handleRemoveLinkedTag = (tag: string) => {
    setLinkedTopicTags((prev) => prev.filter((t) => t !== tag));
    setExtractedTopicTags((prev) => (prev.includes(tag) ? prev : [tag, ...prev]));
    setTopicKeywords((prev) => prev.filter((t) => t !== tag));
  };

  const handleAddExtractedToLinked = (tag: string) => {
    setExtractedTopicTags((prev) => prev.filter((t) => t !== tag));
    setLinkedTopicTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
    setTopicKeywords((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
  };

  const handleRemoveExtractedTag = (tag: string) => {
    setExtractedTopicTags((prev) => prev.filter((t) => t !== tag));
  };

  const splitBySpaceOnly = (val: string) =>
    Array.from(new Set(val.trim().split(/[\s\u3000]+/).filter(Boolean)));

  const commitExcludeKeywords = () => {
    const tokens = splitBySpaceOnly(excludeInput);
    if (!tokens.length) return;
    setExcludeKeywords((prev) => Array.from(new Set([...prev, ...tokens])));
    setExcludeInput("");
  };

  const commitExcludePlatforms = () => {
    const tokens = splitBySpaceOnly(platformInput);
    if (!tokens.length) return;
    setExcludePlatforms((prev) => Array.from(new Set([...prev, ...tokens])));
    setPlatformInput("");
  };

  const handleAiExtract = () => {
    const raw = aiInput.trim() || name.trim();
    if (!raw) {
      onShowToast("请先输入原文链接或事件内容描述");
      return;
    }
    const locMatch = raw.match(/(陕西|西安|信阳|河南|四川|雅安|北京|上海)/);
    const loc = locMatch ? locMatch[1] : "陕西";
    const core = raw.replace(/^https?:\/\/\S+/, "").slice(0, 4) || "热点事件";
    const generated = [
      `${loc} ${core} 舆情 发酵`,
      `${loc} ${core} 官方 回应`,
      `${core} 现场 调查 进展`,
      `${loc} 部门 介入 核查`,
      `${core} 网友 热议 关注`,
      `${loc} 民生 焦点 处置`,
    ].map((g) => g.split(/\s+/).slice(0, 4).join(" "));

    setKeywords((prev) => Array.from(new Set([...prev, ...generated])).slice(0, 10));
    if (!name.trim()) {
      setName(raw.replace(/^https?:\/\//, "").slice(0, 22));
    }
    setTopicKeywords((prev) => Array.from(new Set([...prev, `${core}最新进展`])));
    onShowToast(`已提取 ${generated.length} 组关键词`);
  };

  const handleAddKeyword = () => {
    const val = kwInput.trim();
    if (!val) return;
    if (!keywords.includes(val)) {
      setKeywords((prev) => [...prev, val]);
    }
    setKwInput("");
  };

  const handleAddSingleScheduleTime = () => {
    if (!scheduleDateTimeInput) {
      onShowToast("请先选择汇总时间");
      return;
    }
    const formatted = `${scheduleDateTimeInput.replace("T", " ")}:00`;
    if (!scheduledTimes.includes(formatted)) {
      setScheduledTimes((prev) => [...prev, formatted]);
    }
    onShowToast(`已添加定时汇总时间：${formatted}`);
  };

  const handleAddIntervalScheduleTime = () => {
    const addMs = (Math.max(0, intervalHours) * 60 + Math.max(0, intervalMinutes)) * 60 * 1000;
    if (addMs <= 0) {
      onShowToast("请设置大于 0 的间隔时间");
      return;
    }
    const baseStr = scheduledTimes[scheduledTimes.length - 1] || "2026-12-04 00:00:00";
    const baseDate = new Date(baseStr.replace(" ", "T"));
    const nextDate = new Date((Number.isNaN(baseDate.getTime()) ? Date.now() : baseDate.getTime()) + addMs);
    const formatted = formatDateTimeFull(nextDate);
    if (!scheduledTimes.includes(formatted)) {
      setScheduledTimes((prev) => [...prev, formatted]);
    }
    onShowToast(`已按间隔 ${intervalHours}小时${intervalMinutes}分钟 追加汇总时间：${formatted}`);
  };

  const handleMatchData = () => {
    commitExcludeKeywords();
    commitExcludePlatforms();
    const draftLines = kwInput
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...keywords, ...draftLines]));
    if (draftLines.length > 0) {
      setKeywords(merged);
      setKwInput("");
    }
    if (merged.length === 0 && topicKeywords.length === 0) {
      onShowToast("请先配置关键词组");
      return;
    }
    setHasMatchedData(true);
    onShowToast("已按当前规则匹配样本数据");
  };

  const handleSubmit = () => {
    const finalExcludes = Array.from(
      new Set([...excludeKeywords, ...splitBySpaceOnly(excludeInput)])
    );
    const finalExcludePlatforms = Array.from(
      new Set([...excludePlatforms, ...splitBySpaceOnly(platformInput)])
    );

    if (!name.trim()) {
      onShowToast("请先填写话题名称");
      return;
    }
    if (keywords.length === 0 && topicKeywords.length === 0) {
      onShowToast("请至少配置 1 组关键词");
      return;
    }
    const nowStr = formatDateTimeFull(new Date());
    const creationParams = {
      appId: initialTopic?.creationParams?.appId || "APP_DITING_V8_PC",
      orgId: initialTopic?.orgId || "ORG_SX_CAC_001",
      keywords,
      topicKeywords,
      excludeKeywords: finalExcludes,
      excludePlatforms: finalExcludePlatforms,
      startTime: `${startTime} 00:00:00`,
      endTime: `${endTime} 00:00:00`,
      enableDataFission: dataFission,
      enableFirstRelease: true,
      enableTrendAnalysis: true,
      enableMediaAnalysis: true,
      enableSentimentAndOpinion: true,
      enableAiReport: true,
      commentLimit: 10000,
      exportLimit: 100000,
    };
    const saved: MtTopicItem = {
      id: initialTopic?.id || `mt-t-${Date.now()}`,
      name: name.trim(),
      org,
      orgId: initialTopic?.orgId || "ORG_SX_CAC_001",
      appSystem: initialTopic?.appSystem || "谛听预警 V8",
      startTime: `${startTime} 00:00:00`,
      endTime: `${endTime} 00:00:00`,
      status: initialTopic?.status || "深度更新中",
      source: initialTopic?.source || "PC端",
      creatorType: initialTopic?.creatorType || "MT创建",
      creatorName: initialTopic?.creatorName || "马言言",
      creatorDept: initialTopic?.creatorDept || "康奈网络 · 研发部",
      operator: "马言言",
      operateTime: nowStr,
      dataCount: initialTopic?.dataCount ?? 148,
      keywords,
      excludeKeywords: finalExcludes,
      excludePlatforms: finalExcludePlatforms,
      orgEditable,
      dataFission,
      scheduledSummary,
      creationParams,
      executionTasks:
        initialTopic?.executionTasks ||
        buildDefaultExecutionTasks(nowStr, creationParams, 148, true),
    };
    onSave(saved);
  };

  const filteredSamples = useMemo(() => {
    return [...PREVIEW_SAMPLES]
      .filter((s) => {
        if (previewTonal !== "all" && s.tonal !== previewTonal) return false;
        if (previewPlatform !== "all" && s.platform !== previewPlatform) return false;
        return true;
      })
      .sort((a, b) =>
        sortOrder === "desc" ? b.time.localeCompare(a.time) : a.time.localeCompare(b.time)
      );
  }, [previewTonal, previewPlatform, sortOrder]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Page Head */}
      <header className="mt-page-head">
        <div className="mt-title-line">
          <button type="button" className="mt-btn" onClick={onCancel}>
            <ArrowLeft size={14} />
            <span>返回话题列表</span>
          </button>
          <h1>{isEdit ? `编辑话题：${initialTopic?.name}` : "新建话题汇总"}</h1>
        </div>
      </header>

      {/* 3-Step Linked Workbench（参照 V8 端创建分 3 步：汇总规则配置 -> 信息预览 -> 匹配话题 & 底部取消/开始汇总） */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(380px, 4fr) minmax(360px, 5fr) minmax(260px, 3fr)",
          gap: 14,
          alignItems: "stretch",
          height: "calc(100vh - 136px)",
          minHeight: 620,
        }}
      >
        {/* Step 1 / Column 1: 汇总规则配置 */}
        <section
          style={{
            background: "#fff",
            border: "1px solid var(--mt-border)",
            borderRadius: 14,
            overflow: "hidden",
            boxShadow: "0 8px 22px rgba(31, 65, 112, 0.04)",
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              background: "var(--mt-table-head)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <strong style={{ fontSize: 14, color: "var(--mt-text-title)" }}>
              汇总规则配置
            </strong>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "14px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
            {/* 汇总规则配置输入区（无外框卡片与 AI 备注） */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ position: "relative" }}>
                <textarea
                  rows={3}
                  maxLength={MAX_AI_INPUT_LENGTH}
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value.slice(0, MAX_AI_INPUT_LENGTH))}
                  placeholder="支持输入原文链接或输入事件内容描述进行提取事件关键词组"
                  style={{
                    width: "100%",
                    padding: "8px 12px 24px",
                    border: "1px solid var(--mt-border)",
                    borderRadius: 8,
                    background: "#fff",
                    fontSize: 13,
                    color: "var(--mt-text-title)",
                    resize: "vertical",
                    outline: "none",
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    right: 10,
                    bottom: 8,
                    fontSize: 11,
                    color:
                      aiInput.length >= MAX_AI_INPUT_LENGTH
                        ? "var(--mt-danger)"
                        : "var(--mt-text-muted)",
                    fontFamily: "monospace",
                  }}
                >
                  {aiInput.length} / {MAX_AI_INPUT_LENGTH}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="mt-btn primary"
                  style={{ height: 32, padding: "0 14px", fontSize: 12.5 }}
                  onClick={handleAiExtract}
                >
                  <Sparkles size={13} />
                  <span>提取关键词组</span>
                </button>
              </div>
            </div>

            {/* 选择机构 & 话题名称 */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="mt-field" style={{ maxWidth: "none" }}>
                <label>
                  <span style={{ color: "var(--mt-danger)" }}>* </span>选择机构
                </label>
                <select value={org} onChange={(e) => setOrg(e.target.value)}>
                  {ORG_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-field" style={{ maxWidth: "none" }}>
                <label>
                  <span style={{ color: "var(--mt-danger)" }}>* </span>话题名称
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：陕西省老旧小区供水排查整治"
                />
              </div>
            </div>

            {/* 开始时间 & 结束时间（结束时间上限为未来 3 天，如今天 12-07 -> 12-10） */}
            {(() => {
              const d = new Date();
              d.setDate(d.getDate() + 3);
              const maxEndDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
              return (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="mt-field" style={{ maxWidth: "none" }}>
                    <label>
                      <span style={{ color: "var(--mt-danger)" }}>* </span>开始时间
                    </label>
                    <input
                      type="date"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                  <div className="mt-field" style={{ maxWidth: "none" }}>
                    <label>
                      <span style={{ color: "var(--mt-danger)" }}>* </span>结束时间
                    </label>
                    <input
                      type="date"
                      max={maxEndDate}
                      value={endTime > maxEndDate ? maxEndDate : endTime}
                      onChange={(e) => {
                        if (e.target.value && e.target.value > maxEndDate) {
                          setEndTime(maxEndDate);
                          onShowToast(`结束时间不可超过未来3天（最晚 ${maxEndDate} 23:59:59）`);
                        } else {
                          setEndTime(e.target.value);
                        }
                      }}
                    />
                  </div>
                </div>
              );
            })()}

            {/* 关键词组（多行输入 / 主副词组合输入） */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "#25384e",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>
                  <span style={{ color: "var(--mt-danger)" }}>* </span>关键词组
                </span>
                <div
                  style={{
                    display: "inline-flex",
                    background: "#eef2f7",
                    borderRadius: 6,
                    padding: 2,
                    gap: 2,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setKwInputMode("multiline")}
                    style={{
                      border: 0,
                      borderRadius: 4,
                      padding: "3px 10px",
                      fontSize: 11.5,
                      cursor: "pointer",
                      background: kwInputMode === "multiline" ? "#145bff" : "transparent",
                      color: kwInputMode === "multiline" ? "#fff" : "#5a6b84",
                      fontWeight: kwInputMode === "multiline" ? 600 : 400,
                    }}
                  >
                    多行输入
                  </button>
                  <button
                    type="button"
                    onClick={() => setKwInputMode("combo")}
                    style={{
                      border: 0,
                      borderRadius: 4,
                      padding: "3px 10px",
                      fontSize: 11.5,
                      cursor: "pointer",
                      background: kwInputMode === "combo" ? "#145bff" : "transparent",
                      color: kwInputMode === "combo" ? "#fff" : "#5a6b84",
                      fontWeight: kwInputMode === "combo" ? 600 : 400,
                    }}
                  >
                    主副词组合输入
                  </button>
                </div>
              </div>

              {kwInputMode === "multiline" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <textarea
                    rows={3}
                    value={kwInput}
                    onChange={(e) => setKwInput(e.target.value)}
                    placeholder="支持多行关键词组输入，每行一组，同组词之间用空格隔开"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid var(--mt-border)",
                      borderRadius: 8,
                      background: "#fff",
                      fontSize: 13,
                      resize: "vertical",
                      outline: "none",
                    }}
                  />
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="mt-btn primary"
                      onClick={() => {
                        const lines = kwInput
                          .split(/\r?\n/)
                          .map((s) => s.trim())
                          .filter(Boolean);
                        if (lines.length === 0) return;
                        setKeywords((prev) => Array.from(new Set([...prev, ...lines])));
                        setKwInput("");
                      }}
                    >
                      <Plus size={14} />
                      <span>添加至词组</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <textarea
                      rows={3}
                      value={mainWordsInput}
                      onChange={(e) => setMainWordsInput(e.target.value)}
                      placeholder="输入主词（空格或换行分隔）"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        border: "1px solid var(--mt-border)",
                        borderRadius: 8,
                        background: "#fff",
                        fontSize: 12.5,
                        resize: "vertical",
                        outline: "none",
                      }}
                    />
                    <textarea
                      rows={3}
                      value={subWordsInput}
                      onChange={(e) => setSubWordsInput(e.target.value)}
                      placeholder="输入副词（空格或换行分隔）"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        border: "1px solid var(--mt-border)",
                        borderRadius: 8,
                        background: "#fff",
                        fontSize: 12.5,
                        resize: "vertical",
                        outline: "none",
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="mt-btn primary"
                      onClick={() => {
                        const mains = mainWordsInput.split(/[\s,，、\n]+/).map((s) => s.trim()).filter(Boolean);
                        const subs = subWordsInput.split(/[\s,，、\n]+/).map((s) => s.trim()).filter(Boolean);
                        if (mains.length === 0 || subs.length === 0) {
                          onShowToast("请同时输入主词和副词");
                          return;
                        }
                        const combos: string[] = [];
                        mains.forEach((m) => subs.forEach((s) => combos.push(`${m} ${s}`)));
                        setKeywords((prev) => Array.from(new Set([...prev, ...combos])));
                        setMainWordsInput("");
                        setSubWordsInput("");
                      }}
                    >
                      <Plus size={14} />
                      <span>生成组合词</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 基础关键词 (N) */}
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--mt-text-title)" }}>
                关键词 <span style={{ color: "var(--mt-text-muted)", fontWeight: 400 }}>({keywords.length})</span>
              </div>
              {keywords.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {keywords.map((kw, idx) => (
                    <div
                      key={`${kw}-${idx}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        padding: "6px 12px",
                        borderRadius: 6,
                        border:
                          activePreviewKeyword === kw
                            ? "1px solid #145bff"
                            : "1px solid var(--mt-border-light)",
                        background: activePreviewKeyword === kw ? "#f4f7ff" : "#FDFCFA",
                        fontSize: 13,
                      }}
                    >
                      <span style={{ color: "var(--mt-text-title)", fontWeight: 500, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {kw}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="mt-btn text"
                          style={{ color: activePreviewKeyword === kw ? "#145bff" : "#5a6b84" }}
                          onClick={() => {
                            setActivePreviewKeyword(kw);
                            setHasMatchedData(true);
                            onShowToast(`正在预览关键词组「${kw}」匹配数据`);
                          }}
                          title="预览该组关键词数据"
                          aria-label={`预览关键词组 ${kw} 数据`}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="mt-btn text danger-text"
                          onClick={() => {
                            if (activePreviewKeyword === kw) setActivePreviewKeyword(null);
                            setKeywords((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          title="删除"
                          aria-label={`删除关键词组 ${kw}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 排除词（去掉 AI 备注与 - 前缀） */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: "#25384e" }}>
                排除词 ({excludeKeywords.length})
              </span>
              <input
                type="text"
                value={excludeInput}
                onChange={(e) => setExcludeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitExcludeKeywords();
                  }
                }}
                onBlur={commitExcludeKeywords}
                placeholder="输入排除关键词后按回车确认，支持空格批量输入"
                style={{
                  width: "100%",
                  height: 36,
                  padding: "0 12px",
                  border: "1px solid var(--mt-border)",
                  borderRadius: 8,
                  background: "#fff",
                  fontSize: 13,
                }}
              />
              {excludeKeywords.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {excludeKeywords.map((ex) => (
                    <span
                      key={ex}
                      className="mt-tag danger"
                      style={{ gap: 6 }}
                    >
                      <span>{ex}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExcludeKeywords((prev) => prev.filter((k) => k !== ex))
                        }
                        style={{ border: 0, background: "transparent", color: "inherit", cursor: "pointer", padding: 0 }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 排除平台（去掉 AI 备注） */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: "#25384e" }}>
                排除平台 ({excludePlatforms.length})
              </span>
              <input
                type="text"
                value={platformInput}
                onChange={(e) => setPlatformInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitExcludePlatforms();
                  }
                }}
                onBlur={commitExcludePlatforms}
                placeholder="输入来源网站或平台后按回车确认，支持空格批量输入"
                style={{
                  width: "100%",
                  height: 36,
                  padding: "0 12px",
                  border: "1px solid var(--mt-border)",
                  borderRadius: 8,
                  background: "#fff",
                  fontSize: 13,
                }}
              />
              {excludePlatforms.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {excludePlatforms.map((plat) => (
                    <span
                      key={plat}
                      className="mt-tag progress"
                      style={{ gap: 6 }}
                    >
                      <span>{plat}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExcludePlatforms((prev) => prev.filter((p) => p !== plat))
                        }
                        style={{ border: 0, background: "transparent", color: "inherit", cursor: "pointer", padding: 0 }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* MT 管理端专属 3 项特殊配置：机构是否可编辑 / 数据是否裂变 / 定时汇总 */}
            <div
              style={{
                paddingTop: 14,
                borderTop: "1px solid var(--mt-border-light)",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                {[
                  {
                    label: "机构编辑",
                    desc: "机构是否可编辑",
                    value: orgEditable,
                    toggle: () => setOrgEditable((v) => !v),
                  },
                  {
                    label: "数据裂变",
                    desc: "数据是否裂变",
                    value: dataFission,
                    toggle: () => setDataFission((v) => !v),
                  },
                  {
                    label: "定时汇总",
                    desc: "开启定时汇总",
                    value: scheduledSummary,
                    toggle: () => setScheduledSummary((v) => !v),
                  },
                ].map((sw) => (
                  <div
                    key={sw.label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: `1px solid ${sw.value ? "#b7d4ff" : "var(--mt-border-light)"}`,
                      background: sw.value ? "#f4f8ff" : "#fbfdff",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--mt-text-title)" }}>
                        {sw.label}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--mt-text-muted)" }}>{sw.desc}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sw.value}
                      onClick={sw.toggle}
                      aria-label={sw.label}
                      style={{
                        position: "relative",
                        width: 54,
                        height: 28,
                        borderRadius: 999,
                        border: `1.5px solid ${sw.value ? "#145bff" : "#94a3b8"}`,
                        background: sw.value ? "#145bff" : "#94a3b8",
                        cursor: "pointer",
                        transition: "background 0.2s ease, border-color 0.2s ease",
                        padding: 0,
                        flexShrink: 0,
                        boxShadow: sw.value
                          ? "inset 0 1px 2px rgba(0, 0, 0, 0.12), 0 0 0 2px rgba(20, 91, 255, 0.14)"
                          : "inset 0 1px 3px rgba(15, 23, 42, 0.18)",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: "50%",
                          transform: "translateY(-50%)",
                          left: sw.value ? 8 : "auto",
                          right: sw.value ? "auto" : 8,
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: "#fff",
                          lineHeight: 1,
                          userSelect: "none",
                        }}
                      >
                        {sw.value ? "开" : "关"}
                      </span>
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: sw.value ? 28 : 2,
                          width: 21,
                          height: 21,
                          borderRadius: "50%",
                          background: "#fff",
                          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.3)",
                          transition: "left 0.2s ease",
                        }}
                      />
                    </button>
                  </div>
                ))}
              </div>

              {/* 定时汇总展开配置区（完全按用户截图结构实现） */}
              {scheduledSummary && (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 10,
                    border: "1px solid #c5dcfb",
                    background: "#f8fbff",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  {/* 汇总时间 */}
                  <div style={{ display: "grid", gridTemplateColumns: "82px 1fr auto", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#25384e" }}>汇总时间</span>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                      <Clock size={14} color="#8192b3" style={{ position: "absolute", left: 10, pointerEvents: "none" }} />
                      <input
                        type="datetime-local"
                        value={scheduleDateTimeInput}
                        onChange={(e) => setScheduleDateTimeInput(e.target.value)}
                        style={{
                          width: "100%",
                          height: 34,
                          padding: "0 10px 0 30px",
                          border: "1px solid var(--mt-border)",
                          borderRadius: 6,
                          background: "#fff",
                          fontSize: 13,
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="mt-btn primary"
                      style={{ height: 34, padding: "0 16px" }}
                      onClick={handleAddSingleScheduleTime}
                    >
                      添加
                    </button>
                  </div>

                  {/* 间隔时间 */}
                  <div style={{ display: "grid", gridTemplateColumns: "82px 1fr auto", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#25384e" }}>间隔时间</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <input
                        type="number"
                        min={0}
                        max={72}
                        value={intervalHours}
                        onChange={(e) => setIntervalHours(Number(e.target.value) || 0)}
                        style={{
                          width: 74,
                          height: 34,
                          padding: "0 10px",
                          border: "1px solid var(--mt-border)",
                          borderRadius: 6,
                          background: "#fff",
                          textAlign: "center",
                          fontSize: 13,
                        }}
                      />
                      <span style={{ fontSize: 13, color: "var(--mt-text-body)" }}>小时</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={intervalMinutes}
                        onChange={(e) => setIntervalMinutes(Number(e.target.value) || 0)}
                        style={{
                          width: 74,
                          height: 34,
                          padding: "0 10px",
                          border: "1px solid var(--mt-border)",
                          borderRadius: 6,
                          background: "#fff",
                          textAlign: "center",
                          fontSize: 13,
                        }}
                      />
                      <span style={{ fontSize: 13, color: "var(--mt-text-body)" }}>分钟</span>
                    </div>
                    <button
                      type="button"
                      className="mt-btn primary"
                      style={{ height: 34, padding: "0 16px" }}
                      onClick={handleAddIntervalScheduleTime}
                    >
                      添加
                    </button>
                  </div>

                  {/* 已添加的定时时间点列表 */}
                  {scheduledTimes.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingLeft: 92 }}>
                      {scheduledTimes.map((ts) => (
                        <span
                          key={ts}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "5px 10px",
                            borderRadius: 4,
                            background: "#eef3fa",
                            border: "1px solid var(--mt-border)",
                            fontFamily: "monospace",
                            fontSize: 12.5,
                            color: "var(--mt-text-title)",
                          }}
                        >
                          <span>{ts}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setScheduledTimes((prev) => prev.filter((item) => item !== ts))
                            }
                            style={{
                              width: 16,
                              height: 16,
                              borderRadius: "50%",
                              border: "1px solid #f53f3f",
                              background: "#fff",
                              color: "#f53f3f",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                              padding: 0,
                            }}
                            title="移除该定时点"
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* 选择群聊 */}
                  <div style={{ display: "grid", gridTemplateColumns: "82px 1fr", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#25384e" }}>选择群聊</span>
                    <input
                      type="text"
                      value={groupChatQuery}
                      onChange={(e) => setGroupChatQuery(e.target.value)}
                      placeholder="请搜索群聊ID"
                      style={{
                        width: "100%",
                        height: 34,
                        padding: "0 12px",
                        border: "1px solid var(--mt-border)",
                        borderRadius: 6,
                        background: "#fff",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  {/* 选择公众号（左右双栏联动：左选机构，右选公众号） */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#25384e" }}>选择公众号</span>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        border: "1px solid var(--mt-border)",
                        borderRadius: 6,
                        background: "#fff",
                        minHeight: 136,
                        overflow: "hidden",
                      }}
                    >
                      {/* 左侧机构列表 */}
                      <div
                        style={{
                          borderRight: "1px solid var(--mt-border-light)",
                          maxHeight: 160,
                          overflowY: "auto",
                          padding: 6,
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                        }}
                      >
                        {ORG_OPTIONS.map((o) => {
                          const active = selectedOaOrg === o;
                          return (
                            <button
                              key={o}
                              type="button"
                              onClick={() => setSelectedOaOrg(o)}
                              style={{
                                textAlign: "left",
                                padding: "6px 8px",
                                border: 0,
                                borderRadius: 4,
                                fontSize: 12,
                                cursor: "pointer",
                                background: active ? "#edf5ff" : "transparent",
                                color: active ? "var(--mt-primary)" : "var(--mt-text-body)",
                                fontWeight: active ? 600 : 400,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={o}
                            >
                              {o}
                            </button>
                          );
                        })}
                      </div>

                      {/* 右侧公众号选择 */}
                      <div
                        style={{
                          padding: 10,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: selectedOaOrg ? "flex-start" : "center",
                          alignItems: selectedOaOrg ? "stretch" : "center",
                          gap: 6,
                        }}
                      >
                        {!selectedOaOrg ? (
                          <span style={{ fontSize: 12.5, color: "var(--mt-text-muted)" }}>
                            请先选择左侧机构
                          </span>
                        ) : (
                          (ORG_OFFICIAL_ACCOUNTS[selectedOaOrg] || []).map((oa) => {
                            const checked = selectedOaAccounts.includes(oa);
                            return (
                              <label
                                key={oa}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  fontSize: 12.5,
                                  color: "var(--mt-text-title)",
                                  cursor: "pointer",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedOaAccounts((prev) =>
                                      prev.includes(oa)
                                        ? prev.filter((x) => x !== oa)
                                        : [...prev, oa]
                                    )
                                  }
                                />
                                <span>{oa}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 按入库时间汇总 / 按发布时间汇总 */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingTop: 6,
                      borderTop: "1px solid var(--mt-border-light)",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 13 }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", color: summaryTimeBasis === "ingest" ? "var(--mt-primary)" : "var(--mt-text-body)", fontWeight: summaryTimeBasis === "ingest" ? 600 : 400 }}>
                        <input
                          type="radio"
                          name="mtSummaryTimeBasis"
                          checked={summaryTimeBasis === "ingest"}
                          onChange={() => setSummaryTimeBasis("ingest")}
                        />
                        <span>按入库时间汇总</span>
                      </label>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", color: summaryTimeBasis === "publish" ? "var(--mt-primary)" : "var(--mt-text-body)", fontWeight: summaryTimeBasis === "publish" ? 600 : 400 }}>
                        <input
                          type="radio"
                          name="mtSummaryTimeBasis"
                          checked={summaryTimeBasis === "publish"}
                          onChange={() => setSummaryTimeBasis("publish")}
                        />
                        <span>按发布时间汇总</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Left Column Footer: 匹配数据 */}
          <div
            style={{
              padding: "12px 18px",
              borderTop: "1px solid var(--mt-border-light)",
              background: "#f8fbff",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 12, color: "var(--mt-text-muted)", fontFamily: "monospace" }}>
              已配置 {keywords.length} 组关键词 · {excludeKeywords.length} 排除词
            </span>
            <button type="button" className="mt-btn primary" onClick={handleMatchData}>
              <Search size={14} />
              <span>匹配数据</span>
            </button>
          </div>
        </section>

        {/* Step 2 / Column 2: 信息预览 */}
        <section
          style={{
            background: "#fff",
            border: "1px solid var(--mt-border)",
            borderRadius: 14,
            overflow: "hidden",
            boxShadow: "0 8px 22px rgba(31, 65, 112, 0.04)",
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              background: "var(--mt-table-head)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Eye size={16} color="#145bff" />
              <strong style={{ fontSize: 14, color: "var(--mt-text-title)" }}>
                信息预览
              </strong>
            </div>
          </div>

          {!hasMatchedData ? (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                padding: "48px 24px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
              }}
            >
              <svg viewBox="0 0 180 155" width="132" height="114" fill="none" aria-hidden="true">
                <ellipse cx="90" cy="142" rx="46" ry="7" fill="#E6E7EB" />
                <path d="M52 40C52 35.5817 55.5817 32 60 32H83L92 42H126C130.418 42 134 45.5817 134 50V116C134 120.418 130.418 124 126 124H60C55.5817 124 52 120.418 52 116V40Z" fill="#EAECEF" stroke="#C5C9D1" strokeWidth="3" />
                <path d="M84 23L126 37L112 96L70 82L84 23Z" fill="#F7F8FA" stroke="#C5C9D1" strokeWidth="3" strokeLinejoin="round" />
                <circle cx="84" cy="54" r="24" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
                <circle cx="62" cy="57" r="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.2" />
                <circle cx="105" cy="57" r="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.2" />
                <circle cx="75" cy="55" r="2.3" fill="#2C2218" />
                <circle cx="92" cy="55" r="2.3" fill="#2C2218" />
                <ellipse cx="70" cy="60" rx="4.2" ry="2.5" fill="#FDE2E2" />
                <ellipse cx="97" cy="60" rx="4.2" ry="2.5" fill="#FDE2E2" />
                <ellipse cx="83.5" cy="59" rx="2.6" ry="2" fill="#2C2218" />
                <path d="M46 66C46 61.5817 49.5817 58 54 58H126C130.418 58 134 61.5817 134 66V117C134 121.418 130.418 125 126 125H54C49.5817 125 46 121.418 46 117V66Z" fill="#E5E7EB" />
                <ellipse cx="74" cy="67" rx="8.5" ry="5.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
                <ellipse cx="93" cy="67" rx="8.5" ry="5.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
                <circle cx="62" cy="112" r="3.8" fill="#FFFFFF" />
                <circle cx="75" cy="112" r="3.8" fill="#FFFFFF" />
              </svg>
              <strong style={{ fontSize: 14, color: "#333", marginTop: 8 }}>
                抱歉！暂无数据...
              </strong>
            </div>
          ) : (
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              {/* 顶行筛选 + 右侧放大总量 */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  flexWrap: "wrap",
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: "#f8fbff",
                  border: "1px solid var(--mt-border-light)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <select
                    value={previewTonal}
                    onChange={(e) => setPreviewTonal(e.target.value as "all" | "正" | "中" | "负")}
                    style={{ height: 28, padding: "0 8px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12, background: "#fff" }}
                  >
                    <option value="all">全部调性</option>
                    <option value="正">正面</option>
                    <option value="中">中性</option>
                    <option value="负">负面</option>
                  </select>
                  <select
                    value={previewPlatform}
                    onChange={(e) => setPreviewPlatform(e.target.value)}
                    style={{ height: 28, padding: "0 8px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12, background: "#fff" }}
                  >
                    <option value="all">全部平台</option>
                    <option value="微信公众号">微信公众号</option>
                    <option value="搜狐APP">搜狐APP</option>
                    <option value="新浪微博">新浪微博</option>
                    <option value="今日头条">今日头条</option>
                  </select>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as "desc" | "asc")}
                    style={{ height: 28, padding: "0 8px", border: "1px solid var(--mt-border)", borderRadius: 6, fontSize: 12, background: "#fff" }}
                  >
                    <option value="desc">发布时间倒序</option>
                    <option value="asc">发布时间正序</option>
                  </select>
                </div>
                <span style={{ fontSize: 13, color: "var(--mt-text-body)", display: "inline-flex", alignItems: "baseline", gap: 4 }}>
                  <span>总量:</span>
                  <strong style={{ fontSize: 19, color: "#cf1322", fontFamily: "monospace", fontWeight: 800 }}>
                    {filteredSamples.length}
                  </strong>
                  <span>条</span>
                </span>
              </div>

              {filteredSamples.length === 0 ? (
                <div style={{ padding: "40px 16px", textAlign: "center", color: "#666", fontSize: 13.5, fontWeight: 600 }}>
                  未查询到数据
                </div>
              ) : (
                filteredSamples.map((s) => (
                  <article
                    key={s.id}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      border: "1px solid var(--mt-border-light)",
                      background: "#fbfdff",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span className={`mt-tag ${s.tonal === "正" ? "success" : s.tonal === "负" ? "danger" : "progress"}`}>
                        {s.tonal}
                      </span>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--mt-text-title)" }}>
                        {s.title}
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: 12.5, color: "var(--mt-text-body)", lineHeight: 1.55 }}>
                      {s.snippet}
                    </p>
                    {/* 来源平台、作者、发布时间放到内容下面 */}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 12, paddingTop: 2 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span className="mt-tag progress">{s.platform}</span>
                        <span style={{ color: "var(--mt-text-muted)" }}>{s.author}</span>
                      </div>
                      <span style={{ color: "var(--mt-text-muted)", fontFamily: "monospace" }}>{s.time}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* Column 2 Sticky Footer: 匹配话题 */}
          <div
            style={{
              padding: "12px 16px",
              borderTop: "1px solid var(--mt-border-light)",
              background: "#f8fbff",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              className="mt-btn primary"
              disabled={!hasMatchedData || keywords.length === 0}
              onClick={handleMatchTopics}
              style={{
                opacity: !hasMatchedData || keywords.length === 0 ? 0.5 : 1,
                cursor: !hasMatchedData || keywords.length === 0 ? "not-allowed" : "pointer",
              }}
              title={
                !hasMatchedData
                  ? "请先点击左侧「匹配数据」后再匹配话题"
                  : "从预览数据中匹配相关话题与相似话题"
              }
            >
              <Hash size={14} />
              <span>匹配话题</span>
            </button>
          </div>
        </section>

        {/* Step 3 / Column 3: 关键词匹配话题 & 数据匹配话题 + 底部取消/开始汇总 */}
        <section
          style={{
            background: "#fff",
            border: "1px solid var(--mt-border)",
            borderRadius: 14,
            overflow: "hidden",
            boxShadow: "0 8px 22px rgba(31, 65, 112, 0.04)",
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          <div
            style={{
              padding: "12px 16px",
              background: "var(--mt-table-head)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Hash size={15} color="#145bff" />
              <strong style={{ fontSize: 14, color: "var(--mt-text-title)" }}>
                话题匹配
              </strong>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {/* 上半部分：关键词匹配话题 */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <strong style={{ fontSize: 13.5, color: "var(--mt-text-title)" }}>
                  关键词匹配话题
                </strong>
                {hasMatchedTopics && (
                  <span style={{ fontSize: 12, color: "var(--mt-text-muted)", fontFamily: "monospace" }}>
                    ({linkedTopicTags.length})
                  </span>
                )}
              </div>
              {!hasMatchedTopics || linkedTopicTags.length === 0 ? (
                <div
                  style={{
                    padding: "28px 12px",
                    textAlign: "center",
                    fontSize: 12.5,
                    color: "var(--mt-text-muted)",
                    background: "#fafcff",
                    borderRadius: 8,
                    border: "1px dashed var(--mt-border)",
                  }}
                >
                  抱歉！暂无数据...
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {linkedTopicTags.map((tag) => {
                    const displayTag = tag.endsWith("#") ? tag : `${tag}#`;
                    return (
                      <div
                        key={`linked-${tag}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          padding: "6px 10px",
                          borderRadius: 6,
                          background: "#f4f8ff",
                          border: "1px solid #d5e4ff",
                          fontSize: 12.5,
                        }}
                      >
                        <a
                          href={buildPlatformTopicUrl(tag)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "var(--mt-text-title)",
                            fontWeight: 500,
                            textDecoration: "none",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            flex: 1,
                            minWidth: 0,
                          }}
                          title={`点击前往对应平台查看：${displayTag}`}
                        >
                          {displayTag}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveLinkedTag(tag)}
                          style={{
                            border: 0,
                            background: "transparent",
                            color: "#cf1322",
                            cursor: "pointer",
                            padding: 2,
                            display: "inline-flex",
                            alignItems: "center",
                            flexShrink: 0,
                          }}
                          title="删除（删除后退回下方数据匹配话题）"
                          aria-label={`删除关键词匹配话题 ${displayTag}`}
                        >
                          <XCircle size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 下半部分：数据匹配话题 */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                paddingTop: 12,
                borderTop: "1px solid var(--mt-border-light)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <strong style={{ fontSize: 13.5, color: "var(--mt-text-title)" }}>
                  数据匹配话题
                </strong>
                {hasMatchedTopics && (
                  <span style={{ fontSize: 12, color: "var(--mt-text-muted)", fontFamily: "monospace" }}>
                    ({extractedTopicTags.length})
                  </span>
                )}
              </div>
              {!hasMatchedTopics || extractedTopicTags.length === 0 ? (
                <div
                  style={{
                    padding: "28px 12px",
                    textAlign: "center",
                    fontSize: 12.5,
                    color: "var(--mt-text-muted)",
                    background: "#fafcff",
                    borderRadius: 8,
                    border: "1px dashed var(--mt-border)",
                  }}
                >
                  抱歉！暂无数据...
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {extractedTopicTags.map((tag) => {
                    const displayTag = tag.endsWith("#") ? tag : `${tag}#`;
                    return (
                      <div
                        key={`extracted-${tag}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          padding: "6px 10px",
                          borderRadius: 6,
                          background: "#fbfdff",
                          border: "1px solid var(--mt-border-light)",
                          fontSize: 12.5,
                        }}
                      >
                        <a
                          href={buildPlatformTopicUrl(tag)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "var(--mt-text-title)",
                            textDecoration: "none",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            flex: 1,
                            minWidth: 0,
                          }}
                          title={`点击前往对应平台查看：${displayTag}`}
                        >
                          {displayTag}
                        </a>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, fontSize: 12 }}>
                          <button
                            type="button"
                            onClick={() => handleAddExtractedToLinked(tag)}
                            style={{ border: 0, background: "transparent", color: "#145bff", cursor: "pointer", padding: 0, fontWeight: 500 }}
                          >
                            添加
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveExtractedTag(tag)}
                            style={{ border: 0, background: "transparent", color: "#cf1322", cursor: "pointer", padding: 0, fontWeight: 500 }}
                          >
                            删除
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Column 3 Sticky Footer: 取消、开始汇总 */}
          <div
            style={{
              padding: "12px 16px",
              borderTop: "1px solid var(--mt-border-light)",
              background: "#f8fbff",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 8,
              flexShrink: 0,
            }}
          >
            <button type="button" className="mt-btn" onClick={onCancel}>
              取消
            </button>
            <button
              type="button"
              className="mt-btn primary"
              disabled={keywords.length === 0}
              onClick={handleSubmit}
              style={{
                opacity: keywords.length === 0 ? 0.5 : 1,
                cursor: keywords.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              <ArrowRight size={14} />
              <span>{isEdit ? "保存修改" : "开始汇总"}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
