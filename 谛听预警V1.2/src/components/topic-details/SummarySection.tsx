import React, { useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Copy,
  Check,
  Flame,
  Layers,
  Sparkles,
  Filter,
  SlidersHorizontal,
  Plus,
  Trash2,
  X,
  RotateCcw,
  Camera,
  Clock,
  Eye,
} from "lucide-react";
import {
  TopicActionButton,
  TopicChapterCard,
  TopicSubsection,
} from "./TopicReportPrimitives";
import { TopicModuleSkeleton } from "./TopicModuleSkeleton";

interface SummarySectionProps {
  onCopyDesc: (text?: string) => void;
  currentStep?: number;
  topicName?: string;
  startDate?: string;
  endDate?: string;
}

interface OverviewTemplate {
  id: string;
  name: string;
  content: string;
  isPreset?: boolean;
}

interface OverviewSnapshot {
  id: string;
  savedAt: string;
  templateName: string;
  excerpt: string;
  fullContent: string;
}

const STORAGE_KEY_TEMPLATES = "diting_topic_overview_templates_v3";
const STORAGE_KEY_ACTIVE_ID = "diting_topic_overview_active_tpl_v3";
const STORAGE_KEY_SNAPSHOTS_PREFIX = "diting_topic_overview_snapshots_v1_";

function formatSnapshotTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds()
  )}`;
}

// 截取事件概述第一段至“全网共监测到相关信息XXX条”（或同义总信息量表述）结束
function extractSnapshotFirstParagraphExcerpt(plainText: string): string {
  const firstPara = (plainText.split(/\n\s*\n/)[0] || plainText).trim();
  const match = firstPara.match(
    /^[\s\S]*?(?:全网共监测到相关信息[\s\d,]+条|全网共监测信息[\s\d,]+条|共发现舆情[\s\d,]+条)/
  );
  if (match) {
    return `${match[0]}。`;
  }
  const periodIdx = firstPara.indexOf("。");
  if (periodIdx > 0) {
    return firstPara.slice(0, periodIdx + 1);
  }
  return firstPara;
}

const DEFAULT_TEMPLATES: OverviewTemplate[] = [
  {
    id: "tpl-full-modules",
    name: "全模块深度研判模版",
    isPreset: true,
    content:
      "在{{汇总区间}}期间，围绕事件「{{事件名称}}」（截至{{截止时间}}），全网共监测到相关信息{{总信息量}}条，其中原创{{原创数}}条（占{{原创占比}}）、转发{{转发数}}条（占{{转发占比}}），覆盖来源平台{{来源平台数}}个，最热门传播载体为{{热门载体}}。按平台分类统计，{{平台分类明细}}。\n\n从传播脉络来看，{{首发媒体与时间}}，随后多平台迅速跟进扩散。全量与增量趋势显示，该事件日均声量{{日均声量}}条，于{{传播峰值时间}}达到传播峰值，峰值信息量{{峰值信息量}}条，{{趋势演化概况}}；各平台类型传播走势表现为{{平台类型趋势概况}}。\n\n从媒体与信源分布来看，按来源平台统计，{{来源统计全量明细}}；按媒体属性统计，{{属性分布概况}}；按信息倾向性统计，正面信息{{正面信息量}}条（占{{正面占比}}）、中性信息{{中性信息量}}条（占{{中性占比}}）、负面信息{{负面信息量}}条（占{{负面占比}}），{{负面峰值时间与数量}}。头部活跃作者包括{{活跃作者TOP3}}；重点媒体共发布报道{{重点媒体总数}}篇，其中{{重点媒体概况}}。\n\n从观点与互动情况来看，主流媒体核心观点主要集中在{{媒体核心观点}}；网民核心观点主要集中在{{网民核心观点}}。全网累计采集评论{{评论总量}}条，分布于{{评论平台分布}}，评论情感分布为{{评论情感占比}}；转发量排名前列的代表信息为{{高转发信息}}。\n\n从热点传播情况来看，事件累计登上全网热榜{{上榜热搜总数}}次，代表上榜词条包括{{代表热搜词条}}；热词分析显示，全网讨论聚焦的核心高频热词为{{高频热词全量明细}}。",
  },
  {
    id: "tpl-standard",
    name: "标准事件简报模版",
    isPreset: true,
    content:
      "在{{汇总区间}}时间段，事件「{{事件名称}}」截至{{截止时间}}，共发现舆情{{总信息量}}条，其中原创{{原创数}}条（占{{原创占比}}）、转发{{转发数}}条（占{{转发占比}}）；负面{{负面信息量}}条（占{{负面占比}}）、正面{{正面信息量}}条（占{{正面占比}}）、中性{{中性信息量}}条（占{{中性占比}}）。\n\n按平台分类统计，{{平台分类明细}}；按来源平台统计，{{来源统计全量明细}}。",
  },
  {
    id: "tpl-executive",
    name: "领导汇报精简模版",
    isPreset: true,
    content:
      "在{{汇总区间}}期间，「{{事件名称}}」全网共监测信息{{总信息量}}条，正面{{正面信息量}}条（占{{正面占比}}）、中性{{中性信息量}}条（占{{中性占比}}）、负面{{负面信息量}}条（占{{负面占比}}），传播峰值出现在{{传播峰值时间}}（{{峰值信息量}}条）。\n\n重点媒体共报道{{重点媒体总数}}篇（{{重点媒体概况}}）；媒体核心观点为{{媒体核心观点}}，网民核心观点为{{网民核心观点}}；累计上榜热搜{{上榜热搜总数}}次，核心热词包括{{高频热词全量明细}}。",
  },
  {
    id: "tpl-risk",
    name: "风险处置专报模版",
    isPreset: true,
    content:
      "在{{汇总区间}}期间，「{{事件名称}}」共发现舆情{{总信息量}}条，其中负面信息{{负面信息量}}条（占{{负面占比}}），{{负面峰值时间与数量}}；{{首发媒体与时间}}，峰值达{{峰值信息量}}条（{{传播峰值时间}}）。\n\n重点媒体共覆盖{{重点媒体总数}}篇（{{重点媒体概况}}）；累计上榜热搜{{上榜热搜总数}}次（{{代表热搜词条}}）；评论总量{{评论总量}}条（{{评论情感占比}}），网民主要关注与质疑集中在{{网民核心观点}}。",
  },
];

const FIELD_GROUPS = [
  {
    module: "事件概览",
    fields: [
      { key: "事件名称", label: "事件名称" },
      { key: "汇总区间", label: "汇总区间" },
      { key: "截止时间", label: "截止时间" },
      { key: "总信息量", label: "总信息量" },
      { key: "原创数", label: "原创数" },
      { key: "原创占比", label: "原创占比" },
      { key: "转发数", label: "转发数" },
      { key: "转发占比", label: "转发占比" },
      { key: "来源平台数", label: "来源平台数" },
      { key: "热门载体", label: "热门载体" },
      { key: "平台分类明细", label: "平台分类明细" },
    ],
  },
  {
    module: "事件趋势",
    fields: [
      { key: "首发媒体与时间", label: "首发媒体与时间" },
      { key: "传播峰值时间", label: "传播峰值时间" },
      { key: "峰值信息量", label: "峰值信息量" },
      { key: "日均声量", label: "日均声量" },
      { key: "趋势演化概况", label: "趋势演化概况" },
      { key: "平台类型趋势概况", label: "平台类型趋势概况" },
    ],
  },
  {
    module: "媒体分析",
    fields: [
      { key: "来源统计全量明细", label: "来源统计全量明细" },
      { key: "属性分布概况", label: "属性分布概况" },
      { key: "正面信息量", label: "正面信息量" },
      { key: "中性信息量", label: "中性信息量" },
      { key: "负面信息量", label: "负面信息量" },
      { key: "正面占比", label: "正面占比" },
      { key: "中性占比", label: "中性占比" },
      { key: "负面占比", label: "负面占比" },
      { key: "负面峰值时间与数量", label: "负面峰值时间与数量" },
      { key: "活跃作者TOP3", label: "活跃作者TOP3" },
      { key: "重点媒体总数", label: "重点媒体总数" },
      { key: "重点媒体概况", label: "重点媒体概况" },
    ],
  },
  {
    module: "观点分析",
    fields: [
      { key: "媒体核心观点", label: "媒体核心观点" },
      { key: "网民核心观点", label: "网民核心观点" },
      { key: "评论总量", label: "评论总量" },
      { key: "评论平台分布", label: "评论平台分布" },
      { key: "评论情感占比", label: "评论情感占比" },
      { key: "高转发信息", label: "高转发信息" },
    ],
  },
  {
    module: "热点分析",
    fields: [
      { key: "上榜热搜总数", label: "上榜热搜总数" },
      { key: "代表热搜词条", label: "代表热搜词条" },
      { key: "高频热词全量明细", label: "高频热词全量明细" },
    ],
  },
] as const;

function loadTemplates(): OverviewTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TEMPLATES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_TEMPLATES;
}

function loadActiveTemplateId(templates: OverviewTemplate[]): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_ID);
    if (saved && templates.some((t) => t.id === saved)) return saved;
  } catch {}
  return templates[0].id;
}

export const SummarySection: React.FC<SummarySectionProps> = ({
  onCopyDesc,
  currentStep = 30,
  topicName = "#西安#",
  startDate = "2026-05-21",
  endDate = "2026-06-19",
}) => {
  const [copied, setCopied] = useState(false);
  const [snapshotJustSaved, setSnapshotJustSaved] = useState(false);

  const snapshotStorageKey = `${STORAGE_KEY_SNAPSHOTS_PREFIX}${topicName}`;
  const [snapshots, setSnapshots] = useState<OverviewSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(
        `${STORAGE_KEY_SNAPSHOTS_PREFIX}${topicName}`
      );
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [viewingSnapshot, setViewingSnapshot] =
    useState<OverviewSnapshot | null>(null);
  const [snapshotCopied, setSnapshotCopied] = useState(false);

  // 模版配置状态
  const [templates, setTemplates] = useState<OverviewTemplate[]>(() =>
    loadTemplates()
  );
  const [activeTemplateId, setActiveTemplateId] = useState<string>(() =>
    loadActiveTemplateId(loadTemplates())
  );
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string>(() =>
    loadActiveTemplateId(loadTemplates())
  );
  const [draftTemplates, setDraftTemplates] = useState<OverviewTemplate[]>(() =>
    loadTemplates()
  );
  const [activeFieldGroup, setActiveFieldGroup] = useState<string>("事件概览");
  const editorTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // 根据第 3 步 (垃圾清理: 步骤 7~8) 计算动态变化的数据统计
  const isCleaningStage = currentStep >= 7 && currentStep <= 8;
  let dynamicTotalCount = 53950;
  let cleanStatusTip = "";

  if (currentStep < 7) {
    dynamicTotalCount = 68410;
  } else if (currentStep === 7) {
    dynamicTotalCount = 62180;
    cleanStatusTip =
      "正在分析全网垃圾、重复及广告内容清理范围（数值实时校准中）...";
  } else if (currentStep === 8) {
    dynamicTotalCount = 54220;
    cleanStatusTip =
      "正在删除低质营销、水军及重复干扰数据（数值实时扣减中）...";
  } else {
    dynamicTotalCount = 53950;
  }

  // 全模块字段值映射（将所有统计模块完整细化为具体条数与占比）
  const fieldValueMap = useMemo<Record<string, string>>(() => {
    const posCount = Math.round(dynamicTotalCount * 0.42);
    const neuCount = Math.round(dynamicTotalCount * 0.36);
    const negCount = Math.max(0, dynamicTotalCount - posCount - neuCount);
    const origCount = Math.round(dynamicTotalCount * 0.707);
    const repostCount = Math.max(0, dynamicTotalCount - origCount);
    return {
      // 事件概览
      事件名称: topicName,
      汇总区间: `${startDate} 至 ${endDate}`,
      截止时间: "2026-06-19 10:34:07",
      总信息量: dynamicTotalCount.toLocaleString(),
      原创数: origCount.toLocaleString(),
      原创占比: "70.7%",
      转发数: repostCount.toLocaleString(),
      转发占比: "29.3%",
      来源平台数: "8",
      热门载体: "抖音",
      平台分类明细:
        "短视频 23,578 条（占 43.7%）、社交媒体 20,820 条（占 38.6%）、APP 6,866 条（占 12.7%）、网站 1,336 条（占 2.5%）、互动栏目 1,196 条（占 2.2%）、长视频 77 条（占 0.14%）、纸媒 43 条（占 0.08%）、问政平台 32 条（占 0.06%）、电视 2 条（占 0.004%）",
      // 事件趋势
      首发媒体与时间:
        "抖音个人账号「川西行者」于 2025-07-02 12:44:33 首发《实拍雅安百丈湖封闭园区，普通游客被拦门外引发热议》，随后哔哩哔哩（12:38:15）、网站雅安资讯网（12:51:08）、今日头条（13:05:44）、四川问政平台（13:22:19）及新浪微博（13:40:27）陆续跟进",
      传播峰值时间: "2026-06-05 14:00",
      峰值信息量: "4,820",
      日均声量: Math.round(dynamicTotalCount / 30).toLocaleString(),
      趋势演化概况: "整体呈「突发冲高—二次发酵—逐步回落」三阶段演化态势",
      平台类型趋势概况:
        "短视频渠道率先起量并于首日触顶（占比 43.7%），社交媒体次日承接二次发酵（占比 38.6%），APP 与新闻网站随后持续跟进解读（合计占比 15.2%）",
      // 媒体分析
      来源统计全量明细:
        "抖音 23,578 条（占 43.7%）、新浪微博 17,480 条（占 32.4%）、今日头条 6,042 条（占 11.2%）、微信公众号 3,340 条（占 6.2%）、快手 1,890 条（占 3.5%）、小红书 1,080 条（占 2.0%）、其他来源 540 条（占 1.0%）",
      属性分布概况:
        "个人/自媒体 31,399 条（占 58.2%）、新闻媒体 11,599 条（占 21.5%）、商业媒体 6,906 条（占 12.8%）、政务发布 4,046 条（占 7.5%）",
      正面信息量: posCount.toLocaleString(),
      中性信息量: neuCount.toLocaleString(),
      负面信息量: negCount.toLocaleString(),
      正面占比: "42.0%",
      中性占比: "36.0%",
      负面占比: "22.0%",
      负面峰值时间与数量: "负面声量在 2026-06-06 10:00 达到峰值，共 1,186 条（占当日声量 28.4%）",
      活跃作者TOP3: "陕西发布（312 篇）、西部观察（268 篇）、川蜀热点速递（215 篇）",
      重点媒体总数: "148",
      重点媒体概况:
        "中央级媒体 14 篇（占 9.5%）、部委级媒体 8 篇（占 5.4%）、省级媒体 36 篇（占 24.3%）、地市级媒体 52 篇（占 35.1%）、区县级媒体 27 篇（占 18.2%）、乡镇级媒体 11 篇（占 7.4%）",
      // 观点分析
      媒体核心观点:
        "「官方快速响应并公布核查进展」（42 篇，占 34.0%）、「多家主流媒体跟进解读整改举措」（31 篇，占 25.0%）、「聚焦长效治理与服务质量提升」（24 篇，占 19.0%）、「呼吁加强信息公开与公众沟通」（16 篇，占 13.0%）、「对比多地经验提出优化建议」（11 篇，占 9.0%）",
      网民核心观点:
        "「希望整改措施尽快落地见效」（186 条，占 26.0%）、「肯定有关部门快速响应与公开透明」（142 条，占 20.0%）、「质疑日常监管存在盲区与滞后」（118 条，占 17.0%）、「呼吁公布详细排查清单与责任人」（95 条，占 13.0%）、「建议畅通群众反馈与监督渠道」（78 条，占 11.0%）",
      评论总量: "12,684",
      评论平台分布:
        "抖音 6,152 条（占 48.5%）、新浪微博 4,338 条（占 34.2%）、今日头条 1,471 条（占 11.6%）、其他平台 723 条（占 5.7%）",
      评论情感占比:
        "积极 4,997 条（占 39.4%）、中立 4,452 条（占 35.1%）、消极 3,235 条（占 25.5%）",
      高转发信息:
        "《关于专项核查与整改落实情况的权威通报》（转发 3,420 次）、《实地回访：重点整改清单逐项落地见效》（转发 2,180 次）、《从快速响应到长效治理的启示与思考》（转发 1,640 次）",
      // 热点分析
      上榜热搜总数: "12",
      代表热搜词条:
        "微博社会榜「#司机高速开智驾睡着撞围栏起飞#」（最高 Top16，热度 19w+）、抖音热点榜「实地探访专项整改最新变化」（最高 Top18，热度 216w+，在榜 6h50m）、今日头条热榜「多部门联合发布专项排查与服务提升清单」（最高 Top9，热度 92w+，在榜 6h35m）",
      高频热词全量明细:
        "专项排查（4,820 次）、公开回应（3,910 次）、整改清单（3,450 次）、长效机制（2,980 次）、权威通报（2,640 次）、群众反馈（2,190 次）",
    };
  }, [dynamicTotalCount, topicName, startDate, endDate]);

  // 将模版文本渲染为纯文本（用于复制）
  const renderPlainText = (templateContent: string): string => {
    return templateContent.replace(/\{\{([^}]+)\}\}/g, (_, key: string) => {
      const trimmed = key.trim();
      return fieldValueMap[trimmed] ?? `{{${trimmed}}}`;
    });
  };

  // 将模版文本按空行分段渲染（首行缩进 2 字符，去除零碎底色块，用清晰字重层次呈现）
  const renderRichText = (templateContent: string) => {
    const paragraphs = templateContent
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    return (
      <div className="space-y-3.5">
        {paragraphs.map((para, pIdx) => {
          const parts = para.split(/(\{\{[^}]+\}\})/g);
          return (
            <p
              key={pIdx}
              className="indent-[2em] leading-[2] text-[#2C2218] text-justify whitespace-pre-line"
            >
              {parts.map((part, idx) => {
                const match = part.match(/^\{\{([^}]+)\}\}$/);
                if (match) {
                  const key = match[1].trim();
                  const val = fieldValueMap[key];
                  if (val !== undefined) {
                    return (
                      <span
                        key={idx}
                        title={`字段：${key}`}
                        className="font-normal text-[#2C2218]"
                      >
                        {val}
                      </span>
                    );
                  }
                }
                return <React.Fragment key={idx}>{part}</React.Fragment>;
              })}
            </p>
          );
        })}
      </div>
    );
  };

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) || templates[0],
    [templates, activeTemplateId]
  );

  const renderedPlainSummary = useMemo(
    () => renderPlainText(activeTemplate.content),
    [activeTemplate, fieldValueMap]
  );

  const handleCopy = () => {
    setCopied(true);
    onCopyDesc(renderedPlainSummary);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveSnapshot = () => {
    const newSnapshot: OverviewSnapshot = {
      id: `snap-${Date.now()}`,
      savedAt: formatSnapshotTimestamp(new Date()),
      templateName: activeTemplate.name,
      excerpt: extractSnapshotFirstParagraphExcerpt(renderedPlainSummary),
      fullContent: renderedPlainSummary,
    };
    setSnapshots((prev) => {
      const next = [newSnapshot, ...prev];
      try {
        localStorage.setItem(snapshotStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
    setSnapshotJustSaved(true);
    setTimeout(() => setSnapshotJustSaved(false), 1800);
  };

  const handleDeleteSnapshot = (snapId: string) => {
    setSnapshots((prev) => {
      const next = prev.filter((s) => s.id !== snapId);
      try {
        localStorage.setItem(snapshotStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (viewingSnapshot?.id === snapId) {
      setViewingSnapshot(null);
    }
  };

  const handleOpenConfigModal = () => {
    setDraftTemplates(templates.map((t) => ({ ...t })));
    setEditingTemplateId(activeTemplateId);
    setIsConfigModalOpen(true);
  };

  const currentDraftTemplate =
    draftTemplates.find((t) => t.id === editingTemplateId) || draftTemplates[0];

  const handleUpdateDraftTemplate = (
    patch: Partial<Pick<OverviewTemplate, "name" | "content">>
  ) => {
    setDraftTemplates((prev) =>
      prev.map((t) => (t.id === editingTemplateId ? { ...t, ...patch } : t))
    );
  };

  const handleInsertFieldAtCursor = (fieldKey: string) => {
    const token = `{{${fieldKey}}}`;
    const el = editorTextareaRef.current;
    const currentText = currentDraftTemplate?.content || "";
    if (!el) {
      handleUpdateDraftTemplate({ content: currentText + token });
      return;
    }
    const start = el.selectionStart ?? currentText.length;
    const end = el.selectionEnd ?? currentText.length;
    const nextText =
      currentText.slice(0, start) + token + currentText.slice(end);
    handleUpdateDraftTemplate({ content: nextText });
    requestAnimationFrame(() => {
      el.focus();
      const nextPos = start + token.length;
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleAddCustomTemplate = () => {
    const newId = `tpl-custom-${Date.now()}`;
    const newTpl: OverviewTemplate = {
      id: newId,
      name: `自定义模版 ${draftTemplates.length + 1}`,
      content:
        "在{{汇总区间}}时间段，围绕「{{事件名称}}」共发现舆情{{总信息量}}条，正面{{正面信息量}}条、中性{{中性信息量}}条、负面{{负面信息量}}条。",
    };
    setDraftTemplates((prev) => [...prev, newTpl]);
    setEditingTemplateId(newId);
  };

  const handleDeleteDraftTemplate = (id: string) => {
    if (draftTemplates.length <= 1) return;
    const next = draftTemplates.filter((t) => t.id !== id);
    setDraftTemplates(next);
    if (editingTemplateId === id) {
      setEditingTemplateId(next[0].id);
    }
  };

  const handleSaveAndApplyTemplates = () => {
    setTemplates(draftTemplates);
    setActiveTemplateId(editingTemplateId);
    try {
      localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(draftTemplates));
      localStorage.setItem(STORAGE_KEY_ACTIVE_ID, editingTemplateId);
    } catch {}
    setIsConfigModalOpen(false);
  };

  const handleResetDefaultTemplates = () => {
    setDraftTemplates(DEFAULT_TEMPLATES.map((t) => ({ ...t })));
    setEditingTemplateId(DEFAULT_TEMPLATES[0].id);
  };

  const metrics = [
    {
      label: "总信息量",
      value: (
        <div className="flex items-baseline gap-2">
          <span
            className={`font-mono tabular-nums transition-all duration-300 ${
              isCleaningStage ? "text-amber-700 animate-pulse font-extrabold" : ""
            }`}
          >
            {dynamicTotalCount.toLocaleString()}
          </span>
          {isCleaningStage && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 font-sans font-medium flex items-center gap-1 animate-pulse">
              <Filter className="w-2.5 h-2.5" />
              降噪去重中
            </span>
          )}
        </div>
      ),
      sub: (
        <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-0.5 flex-wrap font-mono tabular-nums">
          <span>
            原创 <strong className="text-[#2C2218] font-semibold">41</strong>
          </span>
          <span className="text-gray-300">·</span>
          <span>
            转发 <strong className="text-[#2C2218] font-semibold">17</strong>
          </span>
        </div>
      ),
      icon: BarChart3,
    },
    {
      label: "来源平台",
      value: <span className="font-mono tabular-nums">8</span>,
      sub: null,
      icon: Layers,
    },
    {
      label: "热门载体",
      value: <span>抖音</span>,
      sub: null,
      icon: Flame,
    },
  ];

  return (
    <TopicChapterCard
      id="summary"
      indexLabel="01"
      title="事件概览"
      subtitle="核心传播规模与阶段综述"
    >
      <TopicSubsection title="事件总览">
        {currentStep < 2 ? (
          <TopicModuleSkeleton
            type="overview"
            title="事件总览"
            stepName="数据汇总（多元数据拉取采集汇总中）"
            stepIndex={currentStep}
            height={110}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {isCleaningStage && cleanStatusTip && (
              <div className="px-3 py-1.5 rounded-md bg-amber-50 border border-amber-200/80 text-amber-900 text-xs flex items-center gap-2 animate-fadeIn">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                <span>{cleanStatusTip}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#ECE6DB] rounded-md bg-[#FAF7F0]/70 divide-y sm:divide-y-0 sm:divide-x divide-[#ECE6DB]">
              {metrics.map((m) => {
                const Icon = m.icon;
                return (
                  <div
                    key={m.label}
                    className="px-5 py-4 flex items-start gap-3.5 min-w-0"
                  >
                    <div className="w-9 h-9 rounded-md bg-white border border-[#E2DCCE] flex items-center justify-center text-[#8C6B39] shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-medium text-gray-500">
                        {m.label}
                      </span>
                      <div className="text-xl font-bold text-[#2C2218] tracking-tight mt-1 leading-tight">
                        {m.value}
                      </div>
                      {m.sub && (
                        <span className="text-[11px] text-gray-400 mt-1 truncate">
                          {m.sub}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </TopicSubsection>

      <TopicSubsection
        id="step-target-summary-overview"
        title="事件概述"
        actions={
          <div className="flex items-center gap-2">
            <TopicActionButton onClick={handleSaveSnapshot}>
              {snapshotJustSaved ? (
                <Check className="w-3.5 h-3.5 text-[#2E7D5B]" />
              ) : (
                <Camera className="w-3.5 h-3.5 text-[#8C6B39]" />
              )}
              <span>{snapshotJustSaved ? "已保存快照" : "保存快照"}</span>
            </TopicActionButton>
            <TopicActionButton onClick={handleOpenConfigModal}>
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#8C6B39]" />
              <span>模版配置</span>
            </TopicActionButton>
            <TopicActionButton onClick={handleCopy}>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#2E7D5B]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#8C6B39]" />
              )}
              <span>{copied ? "已复制" : "复制概述"}</span>
            </TopicActionButton>
          </div>
        }
      >
        {currentStep < 3 ? (
          <TopicModuleSkeleton
            type="card"
            title="事件概述"
            stepName="事件概述汇总分析中（AI正在提炼事件脉络与核心摘要）"
            stepIndex={currentStep}
            height={80}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <div
              className={`bg-[#FAF7F0] border rounded-lg px-6 py-5 text-[13.5px] text-[#2C2218] transition-colors ${
                isCleaningStage
                  ? "border-amber-300 bg-amber-50/40"
                  : "border-[#ECE6DB]"
              }`}
            >
              {renderRichText(activeTemplate.content)}
            </div>

            {/* 已保存的历史快照列表 */}
            {snapshots.length > 0 && (
              <div className="flex flex-col gap-2 pt-1">
                <div className="flex items-center justify-between text-xs text-gray-500 px-0.5">
                  <span className="font-semibold text-[#5C2B1D] inline-flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#8C6B39]" />
                    <span>历史快照（{snapshots.length}）</span>
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {snapshots.map((snap) => (
                    <div
                      key={snap.id}
                      onClick={() => setViewingSnapshot(snap)}
                      className="group rounded-lg border border-[#ECE6DB] hover:border-[#C9B38C] bg-white hover:bg-[#FCFBF8] px-4 py-3 transition-colors cursor-pointer flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1 flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-[11.5px] text-gray-500">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#6A471C]">
                            <Clock className="w-3 h-3 text-[#8C6B39]" />
                            {snap.savedAt}
                          </span>
                        </div>
                        <p className="text-[12.5px] text-[#2C2218] leading-relaxed">
                          {snap.excerpt}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingSnapshot(snap);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-[11.5px] font-medium text-[#593E1A] cursor-pointer transition-colors"
                          title="查看快照详情"
                        >
                          <Eye className="w-3 h-3 text-[#8C6B39]" />
                          <span>查看</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSnapshot(snap.id);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-transparent hover:border-red-200 hover:bg-red-50 text-[11.5px] text-gray-400 hover:text-[#C44536] cursor-pointer transition-colors"
                          title="删除快照"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </TopicSubsection>

      {/* 事件概述快照详情弹窗 */}
      {viewingSnapshot && (
        <div
          className="fixed inset-0 z-[265] bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setViewingSnapshot(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[860px] max-h-[86vh] bg-white rounded-xl border border-[#E2DCCE] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-[#EFEAE0] bg-[#FCFBF8] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Camera className="w-4 h-4 text-[#8C6B39] shrink-0" />
                <h3 className="text-[15px] font-bold text-[#2C2218] shrink-0">
                  事件概述快照详情
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-[#6A471C] bg-[#FAF3E4] border border-[#E6D5B8] px-2 py-0.5 rounded">
                  <Clock className="w-3 h-3 text-[#8C6B39]" />
                  {viewingSnapshot.savedAt}
                </span>
                <span className="text-xs text-gray-400 truncate hidden sm:inline">
                  {viewingSnapshot.templateName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingSnapshot(null)}
                className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer shrink-0"
                aria-label="关闭快照详情"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-6">
              <div className="bg-[#FAF7F0] border border-[#ECE6DB] rounded-lg px-6 py-5 text-[13.5px] text-[#2C2218] space-y-3.5">
                {viewingSnapshot.fullContent
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((para, idx) => (
                    <p
                      key={idx}
                      className="indent-[2em] leading-[2] text-justify whitespace-pre-line"
                    >
                      {para}
                    </p>
                  ))}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-[#EFEAE0] bg-[#FCFBF8] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => handleDeleteSnapshot(viewingSnapshot.id)}
                className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-[#C44536] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>删除此快照</span>
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onCopyDesc(viewingSnapshot.fullContent);
                    setSnapshotCopied(true);
                    setTimeout(() => setSnapshotCopied(false), 1800);
                  }}
                  className="px-3.5 py-1.5 rounded-md border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-xs font-medium text-[#593E1A] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {snapshotCopied ? (
                    <Check className="w-3.5 h-3.5 text-[#2E7D5B]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#8C6B39]" />
                  )}
                  <span>{snapshotCopied ? "已复制" : "复制快照内容"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingSnapshot(null)}
                  className="px-4 py-1.5 rounded-md bg-[#593E1A] hover:bg-[#3E2A11] text-white text-xs font-semibold cursor-pointer"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 事件概述模版配置弹窗 */}
      {isConfigModalOpen && (
        <div
          className="fixed inset-0 z-[260] bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
          onClick={() => setIsConfigModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[95vw] max-w-[1280px] h-[92vh] max-h-[92vh] bg-white rounded-xl border border-[#E2DCCE] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* 弹窗标题栏 */}
            <div className="px-5 py-3.5 border-b border-[#EFEAE0] bg-[#FCFBF8] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#8C6B39]" />
                <h3 className="text-[15px] font-bold text-[#2C2218]">
                  事件概述模版配置
                </h3>
                <span className="text-xs text-gray-400">
                  支持多模版切换、自由编辑固定文字及在任意位置插入各模块动态字段
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsConfigModalOpen(false)}
                className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                aria-label="关闭模版配置"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 弹窗主体：左侧模版列表 + 右侧模版编辑与字段插入 */}
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#EFEAE0] overflow-hidden">
              {/* 左侧：模版列表 */}
              <div className="md:col-span-3 bg-[#FAF9F6] p-3 flex flex-col gap-2 overflow-y-auto">
                <div className="flex items-center justify-between px-1 pb-1">
                  <span className="text-xs font-semibold text-gray-600">
                    可选模版 ({draftTemplates.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleAddCustomTemplate}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#8C6B39] hover:text-[#5C2B1D] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>新增模版</span>
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  {draftTemplates.map((tpl) => {
                    const isSelected = tpl.id === editingTemplateId;
                    const isApplied = tpl.id === activeTemplateId;
                    return (
                      <div
                        key={tpl.id}
                        onClick={() => setEditingTemplateId(tpl.id)}
                        className={`group px-3 py-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          isSelected
                            ? "bg-white border-[#8C6B39] shadow-2xs ring-1 ring-[#8C6B39]/15"
                            : "bg-white/60 border-[#ECE6DB] hover:border-[#D5C7B0]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[12.5px] truncate ${
                              isSelected
                                ? "font-bold text-[#5C2B1D]"
                                : "font-medium text-[#2C2218]"
                            }`}
                          >
                            {tpl.name}
                          </div>
                          {isApplied && (
                            <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-[#E8F8EF] text-[#2E7D5B] font-medium">
                              当前使用
                            </span>
                          )}
                        </div>
                        {draftTemplates.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteDraftTemplate(tpl.id);
                            }}
                            className="p-1 rounded text-gray-300 hover:text-[#C44536] hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                            title="删除模版"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 右侧：模版维护、字段插入与实时渲染预览 */}
              {currentDraftTemplate && (
                <div className="md:col-span-9 p-5 flex flex-col gap-4 min-h-0 overflow-y-auto">
                  {/* 模版名称 */}
                  <div className="flex items-center gap-3 shrink-0">
                    <label className="text-xs font-semibold text-[#2C2218] shrink-0">
                      模版名称
                    </label>
                    <input
                      type="text"
                      value={currentDraftTemplate.name}
                      onChange={(e) =>
                        handleUpdateDraftTemplate({ name: e.target.value })
                      }
                      placeholder="请输入模版名称"
                      className="flex-1 h-8.5 px-3 rounded-md border border-[#E2DCCE] focus:border-[#8C6B39] text-[13px] text-[#2C2218] outline-none"
                    />
                  </div>

                  {/* 可插入字段区（无外框，直接展现模块标签页与可插入字段） */}
                  <div className="flex flex-col gap-2.5 shrink-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#EFEAE0]">
                      <div className="flex items-center gap-5 flex-wrap">
                        {FIELD_GROUPS.map((grp) => {
                          const active = activeFieldGroup === grp.module;
                          return (
                            <button
                              key={grp.module}
                              type="button"
                              onClick={() => setActiveFieldGroup(grp.module)}
                              className={`pb-2 -mb-px text-[13px] border-b-2 transition-colors cursor-pointer ${
                                active
                                  ? "border-[#8C6B39] text-[#5C2B1D] font-bold"
                                  : "border-transparent text-gray-500 hover:text-[#2C2218] font-medium"
                              }`}
                            >
                              {grp.module}
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-[11px] text-gray-400 pb-2">
                        点击字段可在下方光标位置插入
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        FIELD_GROUPS.find((g) => g.module === activeFieldGroup)
                          ?.fields || []
                      ).map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => handleInsertFieldAtCursor(f.key)}
                          title={`点击插入 {{${f.key}}}（示例值：${fieldValueMap[f.key] || ""}）`}
                          className="px-2.5 py-1 rounded-md border border-[#E5DAC5] bg-[#FCFBF8] hover:bg-[#F5EFE2] hover:border-[#8C6B39] text-[11.5px] font-medium text-[#5C2B1D] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3 text-[#8C6B39]" />
                          <span>{f.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 模版正文编辑区 + 实时呈现预览（左右并排占满剩余高度，展示更完整） */}
                  <div className="flex-1 min-h-[380px] grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5 min-h-0">
                      <div className="flex items-center justify-between shrink-0">
                        <span className="text-xs font-semibold text-[#2C2218]">
                          模版内容（支持直接编辑固定文字与 {"{{字段名}}"} 混排）
                        </span>
                        <span className="text-[11px] text-gray-400 font-mono">
                          {currentDraftTemplate.content.length} 字
                        </span>
                      </div>
                      <textarea
                        ref={editorTextareaRef}
                        value={currentDraftTemplate.content}
                        onChange={(e) =>
                          handleUpdateDraftTemplate({ content: e.target.value })
                        }
                        placeholder="请输入固定说明文字，并点击上方模块字段在光标位置插入动态指标..."
                        className="w-full flex-1 min-h-[340px] p-3.5 rounded-lg border border-[#E2DCCE] focus:border-[#8C6B39] text-[12.5px] leading-[1.8] text-[#2C2218] outline-none resize-none font-sans overflow-y-auto"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 min-h-0">
                      <div className="flex items-center justify-between shrink-0">
                        <span className="text-xs font-semibold text-[#2C2218]">
                          实时呈现预览
                        </span>
                        <span className="text-[11px] text-gray-400">
                          按当前话题实时统计数据渲染
                        </span>
                      </div>
                      <div className="flex-1 min-h-[340px] p-4 rounded-lg bg-[#FAF7F0] border border-[#ECE6DB] text-[12.5px] leading-[1.8] text-[#3F342A] overflow-y-auto">
                        {renderRichText(currentDraftTemplate.content)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 弹窗底部操作栏 */}
            <div className="px-5 py-3 border-t border-[#EFEAE0] bg-[#FCFBF8] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={handleResetDefaultTemplates}
                className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-[#5C2B1D] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>恢复默认模版</span>
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsConfigModalOpen(false)}
                  className="h-8 px-4 rounded-md border border-[#E2DCCE] bg-white hover:bg-[#FAF7F0] text-xs font-medium text-gray-700 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndApplyTemplates}
                  className="h-8 px-4 rounded-md bg-[#593E1A] hover:bg-[#342411] text-xs font-semibold text-white cursor-pointer shadow-2xs"
                >
                  保存并应用模版
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </TopicChapterCard>
  );
};
