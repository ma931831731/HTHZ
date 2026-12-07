import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Plus,
  PlusCircle,
  X,
  Search,
  Link2,
  Wand2,
  AlertCircle,
  Filter,
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Loader2,
  Pencil,
  Globe,
  Video,
  RefreshCw,
  Trash2,
  HelpCircle,
  ExternalLink,
  Eye,
  ChevronDown,
  ChevronRight,
  Hash,
  XCircle,
} from "lucide-react";
import { Article, Topic } from "../types";
import { getExpandedArticlesPool } from "../utils/mockDataPool";

export interface TopicCreateViewProps {
  onBack: () => void;
  mode?: "create" | "edit" | "convert";
  initialTopic?: Topic | null;
  topicType?: "self" | "expert" | "propagation" | "all";
  existingTopics?: Topic[];
  selfUpdatingCount?: number;
  onCreateTopic?: (topic: Topic) => void;
  onSaveTopic?: (topic: Topic) => void;
  /** 弹窗模式：占满父容器高度并隐藏顶部页面面包屑 */
  isModal?: boolean;
  /** 隐藏链接及原文输入 AI 识别区（如监测方案列表发起 AI 分析场景） */
  hideAiInput?: boolean;
  /** 发起 AI 分析的源数据条目：打开后自动按事件内容提取关键词组并匹配预览数据与话题 */
  sourceArticle?: Article | null;
  /** 隐藏数据预览与话题匹配栏（用于实时监测发起 AI 分析，仅保留规则配置与取消/开始分析） */
  hidePreview?: boolean;
  /** 自定义提交按钮文案（如「开始分析」） */
  submitLabelOverride?: string;
  /** 额外配置插槽（如 MT 管理端的归属机构、机构编辑、数据裂变、定时汇总） */
  extraConfigSlot?: React.ReactNode;
}

interface KeywordGroupSuggestion {
  expression: string;
  intent: string;
}

interface TopicAiAnalysisResult {
  suggestedTitle: string;
  suggestedStartTime: string;
  suggestedEndTime: string;
  timeRangeReason?: string;
  analysisReasoning: string;
  keywordGroups: KeywordGroupSuggestion[];
}

type FetchErrorCode =
  | "unsupported_platform"
  | "deleted_or_not_found"
  | "multi_url_ambiguous"
  | "media_only_no_text"
  | "short_or_empty_text"
  | "login_required"
  | "anti_crawl_blocked"
  | "empty_content"
  | "timeout_or_network"
  | "invalid_url";

interface FetchedArticleMeta {
  url: string;
  status: "fetched" | "failed";
  title: string;
  excerpt: string;
  charCount: number;
  platformName?: string;
  errorCode?: FetchErrorCode;
  errorTitle?: string;
  errorReason?: string;
  recoveryHint?: string;
}

interface TopicAiInputMeta {
  detectedType: "url" | "article" | "brief";
  detectedUrls: string[];
  charCount: number;
  fetchedArticle?: FetchedArticleMeta;
}

interface ReferencedSampleItem {
  id: string;
  title: string;
  snippet: string;
  publisher: string;
  sourceTag: string;
  tonal: string;
  timestamp?: string;
}

const SYSTEM_PLATFORMS = [
  { key: "app", label: "APP" },
  { key: "social", label: "社交媒体" },
  { key: "video", label: "短视频" },
  { key: "longVideo", label: "长视频" },
  { key: "interaction", label: "问政平台" },
  { key: "interactive", label: "互动栏目" },
  { key: "tvLive", label: "电视直播" },
  { key: "print", label: "纸媒" },
  { key: "radioLive", label: "广播直播" },
  { key: "web", label: "网站" },
] as const;

type PlatformKey = (typeof SYSTEM_PLATFORMS)[number]["key"];

const AI_PROGRESS_STEPS_TEXT = [
  "解析核心主体与文本",
  "推荐监测周期",
  "构建检索词组",
];

const AI_PROGRESS_STEPS_URL = [
  "采集原文网页正文",
  "提炼事件实体与时间线索",
  "推荐监测周期",
  "构建检索词组",
];

const AI_PROGRESS_STEPS_VIDEO_OCR = [
  "解析短视频链接与提取封面",
  "封面关键帧 OCR 视觉识别与文字提取",
  "提炼封面关键词并构建词组",
  "推导话题名称与时间范围",
];

function isShortVideoUrl(urlOrText: string): boolean {
  return /(douyin\.com|iesdouyin\.com|kuaishou\.com|v\.kuaishou\.com|tiktok\.com|xiaohongshu\.com|xhslink\.com)/i.test(
    urlOrText
  );
}

const DEFAULT_LINKED_TOPIC_TAGS = [
  "抖音#降温",
  "抖音#西安天气",
  "抖音#小升初",
  "抖音#保暖又好看的羽绒服",
];

const DEFAULT_LOCKED_LINKED_TAGS = ["抖音#降温", "抖音#西安天气"];

const DEFAULT_EXTRACTED_TOPIC_TAGS = [
  "抖音#基诺浦",
  "抖音#小飞象",
  "抖音#降温了大家注意保暖",
  "抖音#冷知识1088问",
  "抖音#蓝田博裳",
  "抖音#人生感悟",
  "抖音#冬季保暖出门",
  "抖音#情感共鸣",
];

function extractUrlsClient(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>"'()（）【】\[\]]+/gi) || [];
  const cleaned: string[] = [];
  for (const raw of matches) {
    const trimmed = raw.replace(/[，。；、！!？?.,;:]+$/, "");
    if (trimmed && !cleaned.includes(trimmed)) {
      cleaned.push(trimmed);
    }
  }
  return cleaned;
}

interface UrlValidationResult {
  isUrlLike: boolean;
  isValid: boolean;
  message?: string;
}

function validateUrlFormat(text: string): UrlValidationResult {
  const trimmed = text.trim();
  if (!trimmed) return { isUrlLike: false, isValid: true };

  const hasSpaces = /\s/.test(trimmed);
  const isHttpPrefix = /^https?:\/\//i.test(trimmed);
  const isWwwPrefix = /^www\./i.test(trimmed);
  const looksLikeUrl =
    !hasSpaces &&
    (isHttpPrefix || isWwwPrefix || /^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(\/.*)?$/i.test(trimmed));

  if (/https?:\/\//i.test(trimmed) && hasSpaces) {
    const urls = extractUrlsClient(trimmed);
    if (urls.length === 0) {
      return {
        isUrlLike: true,
        isValid: false,
        message: "检测到不完整的网址链接，请检查链接格式是否正确。",
      };
    }
    return { isUrlLike: true, isValid: true };
  }

  if (!looksLikeUrl) {
    if (/^(http:|https:|http:\/|https:\/|www)$/i.test(trimmed)) {
      return {
        isUrlLike: true,
        isValid: false,
        message: "请输入以 http:// 或 https:// 开头的完整网址（如 https://www.example.com/news）",
      };
    }
    return { isUrlLike: false, isValid: true };
  }

  let urlToTest = trimmed;
  if (isWwwPrefix) {
    urlToTest = "https://" + trimmed;
  }

  try {
    const urlObj = new URL(urlToTest);
    if (!urlObj.protocol.startsWith("http")) {
      return {
        isUrlLike: true,
        isValid: false,
        message: "仅支持 http:// 或 https:// 协议的网址链接。",
      };
    }
    if (!urlObj.hostname || !urlObj.hostname.includes(".")) {
      return {
        isUrlLike: true,
        isValid: false,
        message: "网址域名格式不正确，缺少有效的二级或顶级域名（如 .com、.cn）。",
      };
    }
    return { isUrlLike: true, isValid: true };
  } catch {
    return {
      isUrlLike: true,
      isValid: false,
      message: "链接格式不正确，请输入有效的完整网址（如 https://www.example.com/article/123）。",
    };
  }
}

function normalizePlatformLabel(sourceTag?: string): string {
  const raw = (sourceTag || "").trim();
  if (raw === "电视") return "电视直播";
  if (raw === "广播") return "广播直播";
  const matched = SYSTEM_PLATFORMS.find((p) => p.label === raw);
  return matched ? matched.label : "网站";
}

function splitBooleanTerms(expression: string): string[] {
  return expression
    .split(/[\s+＋,，]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

function extractSocialTopicsFromArticles(articles: Article[]): string[] {
  const result: string[] = [];
  const targetPlatforms = ["微博", "抖音", "快手", "头条", "今日头条"];

  for (const art of articles) {
    const pub = (art.publisher || "").toLowerCase();
    const tag = (art.sourceTag || "").toLowerCase();
    const isTarget = targetPlatforms.some(
      (p) => pub.includes(p.toLowerCase()) || tag.includes(p.toLowerCase())
    );

    if (isTarget) {
      // 1. 从正文和标题提取 #话题名称#
      const combinedText = `${art.title || ""} ${art.snippet || ""}`;
      const hashMatches = combinedText.match(/#([^#\s\n\r]+)#/g);
      if (hashMatches) {
        for (const m of hashMatches) {
          const clean = m.replace(/#/g, "").trim();
          if (clean && clean.length >= 2 && !result.includes(clean)) {
            result.push(clean);
          }
        }
      }

      // 2. 检查特定字段
      const candidateTopics = [(art as any).topicName, (art as any).socialTopic, (art as any).hotTopic];
      for (const t of candidateTopics) {
        if (t && typeof t === "string") {
          const clean = t.replace(/#/g, "").trim();
          if (clean && clean.length >= 2 && !result.includes(clean)) {
            result.push(clean);
          }
        }
      }

      // 3. 从括号格式提取【#xxx#】
      const bracketMatch = (art.title || "").match(/【#?([^#【】]+)#?】/);
      if (bracketMatch && bracketMatch[1]) {
        const clean = bracketMatch[1].replace(/#/g, "").trim();
        if (clean && clean.length >= 2 && !result.includes(clean)) {
          result.push(clean);
        }
      }
    }
  }

  // 若没有显式 # 话题，从这些平台命中条目的标题中提取核心短语作为话题
  if (result.length === 0) {
    for (const art of articles) {
      const pub = (art.publisher || "").toLowerCase();
      const tag = (art.sourceTag || "").toLowerCase();
      const isTarget = targetPlatforms.some(
        (p) => pub.includes(p.toLowerCase()) || tag.includes(p.toLowerCase())
      );
      if (isTarget && art.title) {
        let clean = art.title.replace(/^[【\[(（].*?[】\])）]/g, "").trim();
        clean = clean.split(/[:：\s,，!！?？]/)[0].trim();
        if (clean.length >= 3 && clean.length <= 16 && !result.includes(clean)) {
          result.push(clean);
          if (result.length >= 3) break;
        }
      }
    }
  }

  return result;
}

function extractTopicNameFromTag(tag: string): string {
  const idx = tag.indexOf("#");
  const body = idx >= 0 ? tag.slice(idx + 1) : tag;
  return body.replace(/#/g, "").trim();
}

/**
 * 格式化 AI 智能体识别出来的话题名称：
 * 1. 字数限制：最多 20 个字
 * 2. 格式要求：不要有标点符号（去除非汉字/字母/数字）
 * 3. 表达要求：一句话说完成，不要有阶段词，尽量高度总结
 */
export function formatTopicTitle(rawTitle: string): string {
  if (!rawTitle) return "";
  let clean = rawTitle.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "").trim();
  clean = clean.replace(/(发酵期|爆发期|扩散期|处置落地期|长效常态期|回落期|初期|末期|第一阶段|第二阶段|第三阶段|阶段)/g, "");
  if (clean.length > 20) {
    clean = clean.slice(0, 20);
  }
  return clean;
}

function getHashtagBody(tag: string): string {
  const idx = tag.indexOf("#");
  return (idx >= 0 ? tag.slice(idx + 1) : tag).trim().toLowerCase();
}

function isTagHitByKeywords(
  tag: string,
  activeKeywords: string[]
): boolean {
  const body = getHashtagBody(tag);
  if (!body || activeKeywords.length === 0) return false;

  const terms = activeKeywords
    .flatMap((expr) => [
      expr.replace(/\s+/g, "").toLowerCase(),
      ...splitBooleanTerms(expr).map((t) => t.toLowerCase()),
    ])
    .filter((t) => t.length >= 2);

  return terms.some((term) => body.includes(term) || term.includes(body));
}

function buildInitialLinkedTopicTags(
  topic?: Topic | null,
  initialKeywords: string[] = []
): string[] {
  if (!topic || initialKeywords.length === 0) {
    return [...DEFAULT_LINKED_TOPIC_TAGS];
  }

  // If the topic's initial keywords already match DEFAULT_LOCKED_LINKED_TAGS (e.g., 西安降温), keep DEFAULT_LINKED_TOPIC_TAGS
  const hitsDefaultLocked = DEFAULT_LOCKED_LINKED_TAGS.some((tag) =>
    isTagHitByKeywords(tag, initialKeywords)
  );
  if (hitsDefaultLocked) {
    return [...DEFAULT_LINKED_TOPIC_TAGS];
  }

  // Otherwise derive 2 platform hashtag entries directly from the topic's initial keywords so they are matched & non-deletable
  const platforms = ["抖音", "微博"];
  const derivedTags: string[] = [];
  for (let i = 0; i < Math.min(2, initialKeywords.length); i++) {
    const compact = initialKeywords[i].replace(/\s+/g, "").trim();
    if (compact) {
      derivedTags.push(`${platforms[i % platforms.length]}#${compact}`);
    }
  }

  return Array.from(
    new Set([...derivedTags, "抖音#小升初", "抖音#保暖又好看的羽绒服"])
  );
}

const CONCRETE_SITE_ALIASES: Record<string, string[]> = {
  b站: ["b站", "哔哩哔哩", "bilibili"],
  哔哩哔哩: ["b站", "哔哩哔哩", "bilibili"],
  bilibili: ["b站", "哔哩哔哩", "bilibili"],
  微博: ["微博", "新浪微博"],
  新浪微博: ["微博", "新浪微博"],
  贴吧: ["贴吧", "百度贴吧"],
  百度贴吧: ["贴吧", "百度贴吧"],
  微信: ["微信", "微信公众号", "微信订阅号"],
  微信公众号: ["微信", "微信公众号", "微信订阅号"],
  头条: ["头条", "今日头条"],
  今日头条: ["头条", "今日头条"],
  知乎: ["知乎", "知乎热议"],
  百度百家号: ["百度百家号", "百家号"],
  百家号: ["百度百家号", "百家号"],
};

function expandConcretePlatformAliases(name: string): string[] {
  const clean = name.trim().toLowerCase();
  if (!clean) return [];
  const mapped = CONCRETE_SITE_ALIASES[clean];
  return mapped ? mapped : [clean];
}

function isPlatformExcluded(
  publisher: string | undefined,
  excludedPlatforms: string[]
): boolean {
  if (excludedPlatforms.length === 0) return false;
  const pubLower = (publisher || "").toLowerCase();
  if (!pubLower) return false;
  return excludedPlatforms.some((ex) => {
    const aliases = expandConcretePlatformAliases(ex);
    return aliases.some((alias) => alias && pubLower.includes(alias));
  });
}


function buildInitialKeywordsForTopic(topic?: Topic | null): string[] {
  if (!topic) return [];
  const displayName =
    topic.name === "XI_AN" || topic.name === "西安" ? "西安" : topic.name.trim();
  if (!displayName) return [];
  if (displayName === "西安") {
    return ["西安 降温 天气", "西安 城市保障", "西安 交通 出行"];
  }
  if (displayName.includes("小江村")) {
    return [
      "洋县 小江村",
      "洋县 小江村 村民",
      "汉中 洋县 小江村旧房改造",
      "磨子桥镇小江村村民",
    ];
  }
  return [
    displayName,
    `${displayName} 最新进展`,
    `${displayName} 官方回应`,
  ];
}

export const TopicCreateView: React.FC<TopicCreateViewProps> = ({
  onBack,
  mode = "create",
  initialTopic = null,
  topicType,
  selfUpdatingCount = 0,
  onCreateTopic,
  onSaveTopic,
  isModal = false,
  hideAiInput = false,
  sourceArticle = null,
  hidePreview = false,
  submitLabelOverride,
  extraConfigSlot,
}) => {
  const isEditMode = mode === "edit";
  const isConvertMode = mode === "convert";

  const initialDisplayName = useMemo(() => {
    if (!initialTopic) return "";
    return initialTopic.name === "XI_AN" || initialTopic.name === "西安"
      ? "西安"
      : initialTopic.name;
  }, [initialTopic]);

  const initialKeywordsList = useMemo(
    () => buildInitialKeywordsForTopic(initialTopic),
    [initialTopic]
  );

  const type: "self" | "expert" | "propagation" = useMemo(() => {
    if (isConvertMode) return "self";
    if (initialTopic) {
      if (initialTopic.isExpert) return "expert";
      if (initialTopic.isPropagation) return "propagation";
      return "self";
    }
    return "self";
  }, [isConvertMode, initialTopic]);

  // 未来 3 天（今天 + 3 天 23:59:59，如今天 12 月 7 日 -> 12 月 10 日 23:59:59）的结束时间上限
  const maxAllowedEndTimeInfo = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return {
      full: `${yyyy}-${mm}-${dd} 23:59:59`,
      localInput: `${yyyy}-${mm}-${dd}T23:59`,
      dateOnly: `${yyyy}-${mm}-${dd}`,
    };
  }, []);

  const clampEndTimeToFuture3Days = (raw?: string): string => {
    if (!raw) return maxAllowedEndTimeInfo.full;
    const normalized = raw.replace("T", " ");
    if (normalized > maxAllowedEndTimeInfo.full) {
      return maxAllowedEndTimeInfo.full;
    }
    return normalized;
  };

  // 图2 风格空态：可爱白色小狗探出灰色文件夹 + 抱歉！暂无数据...
  const renderEmptyPuppyState = (
    message = "抱歉！暂无数据...",
    compact = false
  ) => (
    <div
      className={`flex flex-col items-center justify-center select-none ${
        compact ? "py-4" : "flex-1 py-10"
      }`}
    >
      <svg
        viewBox="0 0 180 155"
        className={compact ? "w-24 h-20" : "w-36 h-32"}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* 底部阴影 */}
        <ellipse cx="90" cy="142" rx="46" ry="7" fill="#E6E7EB" />
        {/* 漂浮小卡片装饰 */}
        <rect
          x="33"
          y="47"
          width="11"
          height="14"
          rx="2.5"
          transform="rotate(-14 33 47)"
          stroke="#C8CCD4"
          strokeWidth="2.5"
          fill="#FFFFFF"
        />
        <rect
          x="139"
          y="85"
          width="11"
          height="14"
          rx="2.5"
          transform="rotate(14 139 85)"
          stroke="#C8CCD4"
          strokeWidth="2.5"
          fill="#FFFFFF"
        />
        {/* 文件夹后页 */}
        <path
          d="M52 40C52 35.5817 55.5817 32 60 32H83L92 42H126C130.418 42 134 45.5817 134 50V116C134 120.418 130.418 124 126 124H60C55.5817 124 52 120.418 52 116V40Z"
          fill="#EAECEF"
          stroke="#C5C9D1"
          strokeWidth="3"
        />
        {/* 倾斜的文件页 */}
        <path
          d="M84 23L126 37L112 96L70 82L84 23Z"
          fill="#F7F8FA"
          stroke="#C5C9D1"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* 白色比熊/小狗头部 */}
        <circle cx="84" cy="54" r="24" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
        {/* 蓬松毛绒耳廓 */}
        <circle cx="62" cy="57" r="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.2" />
        <circle cx="105" cy="57" r="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.2" />
        <circle cx="72" cy="36" r="9" fill="#FFFFFF" />
        <circle cx="95" cy="36" r="9" fill="#FFFFFF" />
        <circle cx="84" cy="33" r="10" fill="#FFFFFF" />
        {/* 眼睛、腮红、鼻子 */}
        <circle cx="75" cy="55" r="2.3" fill="#2C2218" />
        <circle cx="92" cy="55" r="2.3" fill="#2C2218" />
        <ellipse cx="70" cy="60" rx="4.2" ry="2.5" fill="#FDE2E2" />
        <ellipse cx="97" cy="60" rx="4.2" ry="2.5" fill="#FDE2E2" />
        <ellipse cx="83.5" cy="59" rx="2.6" ry="2" fill="#2C2218" />
        <path
          d="M81 62.5C82.2 64 84.8 64 86 62.5"
          stroke="#D96B6B"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* 文件夹前盖 */}
        <path
          d="M46 66C46 61.5817 49.5817 58 54 58H126C130.418 58 134 61.5817 134 66V117C134 121.418 130.418 125 126 125H54C49.5817 125 46 121.418 46 117V66Z"
          fill="#E5E7EB"
        />
        {/* 小狗搭在文件夹边上的两只小爪子 */}
        <ellipse cx="74" cy="67" rx="8.5" ry="5.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
        <ellipse cx="93" cy="67" rx="8.5" ry="5.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
        {/* 文件夹底部两个小白圆点 */}
        <circle cx="62" cy="112" r="3.8" fill="#FFFFFF" />
        <circle cx="75" cy="112" r="3.8" fill="#FFFFFF" />
      </svg>
      <p
        className={`font-semibold text-[#333333] ${
          compact ? "text-[12.5px] mt-1.5" : "text-[14px] mt-2"
        }`}
      >
        {message}
      </p>
    </div>
  );

  // Form states
  const [topicName, setTopicName] = useState(initialDisplayName);
  const [startTime, setStartTime] = useState(
    initialTopic?.startDate ? `${initialTopic.startDate} 00:00:00` : ""
  );
  const [endTime, setEndTime] = useState(
    initialTopic?.endDate ? `${initialTopic.endDate} 23:59:59` : ""
  );
  const [keywords, setKeywords] = useState<string[]>(initialKeywordsList);
  // 单独列出的「话题关键词」状态：不可修改、无预览，但可以删除
  const [topicKeywords, setTopicKeywords] = useState<string[]>([]);
  const allEffectiveKeywords = useMemo(
    () => Array.from(new Set([...keywords, ...topicKeywords])),
    [keywords, topicKeywords]
  );
  const [keywordInput, setKeywordInput] = useState("");
  const [keywordInputMode, setKeywordInputMode] = useState<"group" | "primary-secondary">("group");
  const [primaryKeywordInput, setPrimaryKeywordInput] = useState("");
  const [secondaryKeywordInput, setSecondaryKeywordInput] = useState("");
  const keywordInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const inlineEditOriginRef = useRef<Record<number, string>>({});
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>([]);
  const [excludeInput, setExcludeInput] = useState("");
  const [excludedPlatforms, setExcludedPlatforms] = useState<string[]>([]);
  const [platformInput, setPlatformInput] = useState("");
  const [showExcludeRules, setShowExcludeRules] = useState(true);

  // AI prompt builder states
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastAutoFilledTitleRef = useRef<string>("");
  const lastAutoFilledKeywordsRef = useRef<string[]>([]);
  const [aiDescription, setAiDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [sampleAiLoading, setSampleAiLoading] = useState(false);
  const [aiStepIndex, setAiStepIndex] = useState(0);
  const [aiInputMeta, setAiInputMeta] = useState<TopicAiInputMeta | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedSampleIds, setSelectedSampleIds] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState<"all" | "custom">("all");
  const [titleHighlight, setTitleHighlight] = useState<boolean>(false);
  const [keywordsHighlight, setKeywordsHighlight] = useState<boolean>(false);
  const [timeHighlight, setTimeHighlight] = useState<boolean>(false);
  const [aiStepCustomText, setAiStepCustomText] = useState<string>("");

  const MAX_AI_INPUT_LENGTH = 2000;
  const urlValidation = useMemo(
    () => validateUrlFormat(aiDescription),
    [aiDescription]
  );

  const detectedInputUrls = useMemo(
    () => extractUrlsClient(aiDescription),
    [aiDescription]
  );
  const hasMultipleUrls = detectedInputUrls.length >= 2;
  const supplementaryTextLen = useMemo(() => {
    return aiDescription
      .replace(/https?:\/\/[^\s]+/gi, " ")
      .replace(/\s+/g, "")
      .trim().length;
  }, [aiDescription]);
  const isShortPlainInput =
    detectedInputUrls.length === 0 &&
    aiDescription.trim().length > 0 &&
    supplementaryTextLen < 15 &&
    topicName.trim().length < 2;
  const isShortVideoInput = useMemo(() => {
    return (
      detectedInputUrls.some((u) => isShortVideoUrl(u)) ||
      isShortVideoUrl(aiDescription)
    );
  }, [detectedInputUrls, aiDescription]);

  const detectedInputKind: "video" | "url" | "article" | "brief" = useMemo(() => {
    if (isShortVideoInput) return "video";
    if (detectedInputUrls.length > 0) return "url";
    if (aiDescription.trim().length >= 120) return "article";
    return "brief";
  }, [isShortVideoInput, detectedInputUrls, aiDescription]);
  const activeProgressSteps =
    detectedInputKind === "video"
      ? AI_PROGRESS_STEPS_VIDEO_OCR
      : detectedInputKind === "url"
      ? AI_PROGRESS_STEPS_URL
      : AI_PROGRESS_STEPS_TEXT;

  // Preview matching states (Column 2)
  const [hasMatchedData, setHasMatchedData] = useState<boolean>(
    Boolean(initialTopic && initialKeywordsList.length > 0)
  );
  const [matchedFullRules, setMatchedFullRules] = useState<boolean>(
    Boolean(initialTopic && initialKeywordsList.length > 0)
  );
  const [previewTargetKeywords, setPreviewTargetKeywords] = useState<string[]>(
    () =>
      initialTopic && initialKeywordsList.length > 0
        ? [...initialKeywordsList]
        : []
  );
  const [previewDirty, setPreviewDirty] = useState(false);
  const [matchedArticles, setMatchedArticles] = useState<Article[]>(() => {
    if (initialTopic && initialKeywordsList.length > 0) {
      const pool = getExpandedArticlesPool(200);
      return pool.slice(0, 41);
    }
    return [];
  });
  const [previewTonalFilter, setPreviewTonalFilter] = useState<
    "all" | "positive" | "neutral" | "negative"
  >("all");
  const [previewPlatformFilter, setPreviewPlatformFilter] =
    useState<string>("all");
  const [previewSortOrder, setPreviewSortOrder] = useState<"desc" | "asc">(
    "desc"
  );

  // Column 3: 关键词匹配话题 & 数据匹配话题（默认不展示，点击「匹配话题」后出现）
  const [hasMatchedTopics, setHasMatchedTopics] = useState<boolean>(false);
  const [linkedTopicTags, setLinkedTopicTags] = useState<string[]>(() =>
    initialTopic
      ? buildInitialLinkedTopicTags(initialTopic, initialKeywordsList)
      : []
  );
  const [addedExtractedTags, setAddedExtractedTags] = useState<string[]>(() =>
    initialTopic
      ? buildInitialLinkedTopicTags(initialTopic, initialKeywordsList).filter(
          (tag) => !isTagHitByKeywords(tag, initialKeywordsList)
        )
      : []
  );
  const [extractedTopicTags, setExtractedTopicTags] = useState<string[]>(() =>
    initialTopic ? DEFAULT_EXTRACTED_TOPIC_TAGS : []
  );

  // Validation & Quota banner
  const [formFeedback, setFormFeedback] = useState<{
    kind: "error" | "quota" | "success";
    message: string;
  } | null>(null);

  const markRulesChanged = () => {
    if (hasMatchedData) setPreviewDirty(true);
    setFormFeedback(null);
  };

  // Sync platform hashtag entries when keywords are added or updated (only after 匹配话题 has run)
  const syncKeywordsToLinkedTags = (nextKeywords: string[]) => {
    if (!hasMatchedTopics || nextKeywords.length === 0) return;

    setLinkedTopicTags((prevLinked) => {
      const updatedLinked = [...prevLinked];

      // Move any extracted tags that are now hit by keywords into linkedTopicTags
      for (const extTag of extractedTopicTags) {
        if (
          isTagHitByKeywords(extTag, nextKeywords) &&
          !updatedLinked.includes(extTag)
        ) {
          updatedLinked.unshift(extTag);
        }
      }

      // Ensure each keyword expression that doesn't yet hit an existing tag creates a platform tag
      for (const expr of nextKeywords) {
        const alreadyHits = updatedLinked.some(
          (tag) =>
            !addedExtractedTags.includes(tag) && isTagHitByKeywords(tag, [expr])
        );
        if (!alreadyHits) {
          const compact = expr.replace(/\s+/g, "").trim();
          if (compact.length >= 2) {
            const newTag = `抖音#${compact}`;
            if (!updatedLinked.includes(newTag)) {
              updatedLinked.unshift(newTag);
            }
          }
        }
      }

      return updatedLinked;
    });

    setExtractedTopicTags((prevExtracted) =>
      prevExtracted.filter((tag) => !isTagHitByKeywords(tag, nextKeywords))
    );
  };

  // Add / Remove Keyword Rules (多行输入，每行一组，同组词之间空格隔开)
  const appendKeywordGroups = (candidates: string[]) => {
    const normalized = candidates
      .map((line) => line.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (normalized.length === 0) return;

    const added: string[] = [];
    for (const line of normalized) {
      if (!keywords.includes(line) && !added.includes(line)) {
        added.push(line);
      }
    }

    if (added.length > 0) {
      const nextKeywords = [...keywords, ...added];
      setKeywords(nextKeywords);
      if (hasMatchedTopics) {
        syncKeywordsToLinkedTags(nextKeywords);
      }
      if (hasMatchedData) {
        if (matchedFullRules) {
          runDataMatch(
            nextKeywords,
            excludeKeywords,
            excludedPlatforms,
            nextKeywords,
            true
          );
        } else if (previewTargetKeywords.length > 0) {
          runDataMatch(
            previewTargetKeywords,
            excludeKeywords,
            excludedPlatforms,
            previewTargetKeywords,
            false
          );
        } else {
          runDataMatch(
            nextKeywords,
            excludeKeywords,
            excludedPlatforms,
            nextKeywords,
            true
          );
        }
      } else {
        setFormFeedback(null);
      }
    }
  };

  const handleAddKeyword = (raw?: string) => {
    const rawVal = (raw ?? keywordInput).trim();
    if (!rawVal) return;
    const lines = rawVal
      .split(/[\r\n]+/)
      .map((line) => line.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (lines.length === 0) return;

    appendKeywordGroups(lines);
    if (raw === undefined) setKeywordInput("");
  };

  const primaryKeywordTerms = useMemo(
    () =>
      Array.from(
        new Set(
          primaryKeywordInput
            .split(/[\r\n]+/)
            .map((t) => t.trim())
            .filter(Boolean)
        )
      ),
    [primaryKeywordInput]
  );

  const secondaryKeywordTerms = useMemo(
    () =>
      Array.from(
        new Set(
          secondaryKeywordInput
            .split(/[\r\n]+/)
            .map((t) => t.trim())
            .filter(Boolean)
        )
      ),
    [secondaryKeywordInput]
  );

  const handleAddPrimarySecondaryKeywords = () => {
    if (primaryKeywordTerms.length === 0 || secondaryKeywordTerms.length === 0) {
      return;
    }
    const combined: string[] = [];
    for (const p of primaryKeywordTerms) {
      for (const s of secondaryKeywordTerms) {
        combined.push(`${p} ${s}`);
      }
    }
    appendKeywordGroups(combined);
    setPrimaryKeywordInput("");
    setSecondaryKeywordInput("");
  };

  // 检测输入框中是否有尚未点击「添加」的草稿词，供防呆自动纳入匹配
  const hasDraftKeywords =
    keywordInputMode === "group"
      ? keywordInput.trim().length > 0
      : primaryKeywordTerms.length > 0 && secondaryKeywordTerms.length > 0;

  const handleMatchDataClick = () => {
    let nextKeywords = [...keywords];
    if (keywordInputMode === "group" && keywordInput.trim()) {
      const lines = keywordInput
        .trim()
        .split(/[\r\n]+/)
        .map((line) => line.trim().replace(/\s+/g, " "))
        .filter(Boolean);
      for (const line of lines) {
        if (!nextKeywords.includes(line)) nextKeywords.push(line);
      }
      setKeywords(nextKeywords);
      setKeywordInput("");
    } else if (
      keywordInputMode === "primary-secondary" &&
      primaryKeywordTerms.length > 0 &&
      secondaryKeywordTerms.length > 0
    ) {
      for (const p of primaryKeywordTerms) {
        for (const s of secondaryKeywordTerms) {
          const expr = `${p} ${s}`;
          if (!nextKeywords.includes(expr)) nextKeywords.push(expr);
        }
      }
      setKeywords(nextKeywords);
      setPrimaryKeywordInput("");
      setSecondaryKeywordInput("");
    }

    const effectiveNext = Array.from(new Set([...nextKeywords, ...topicKeywords]));
    if (effectiveNext.length === 0) return;

    runDataMatch(
      effectiveNext,
      excludeKeywords,
      excludedPlatforms,
      effectiveNext,
      true
    );
  };

  const handleTogglePreviewKeyword = (rawExpr: string) => {
    const clean = rawExpr.trim();
    if (!clean) return;
    const isSelected = previewTargetKeywords.includes(clean);
    const nextTargets = isSelected
      ? previewTargetKeywords.filter((k) => k !== clean)
      : [...previewTargetKeywords, clean];

    if (nextTargets.length > 0) {
      runDataMatch(
        nextTargets,
        excludeKeywords,
        excludedPlatforms,
        nextTargets,
        false
      );
    } else {
      setPreviewTargetKeywords([]);
      setMatchedFullRules(false);
      setHasMatchedData(false);
      setMatchedArticles([]);
      setPreviewDirty(false);
      setSelectedSampleIds([]);
    }
  };

  const handleRemoveKeywordAtIndex = (idx: number, fallbackTarget?: string) => {
    const target = keywords[idx] ?? fallbackTarget ?? "";
    const next = keywords.filter((_, i) => i !== idx);
    const nextTargets = previewTargetKeywords.filter(
      (k) => k !== target && k !== fallbackTarget
    );
    setKeywords(next);

    if (next.length === 0) {
      setMatchedFullRules(false);
      if (nextTargets.length > 0) {
        runDataMatch(
          nextTargets,
          excludeKeywords,
          excludedPlatforms,
          nextTargets,
          false
        );
      } else {
        setPreviewTargetKeywords([]);
        setHasMatchedData(false);
        setMatchedArticles([]);
        setPreviewDirty(false);
        setSelectedSampleIds([]);
      }
      return;
    }

    if (hasMatchedData) {
      if (matchedFullRules) {
        runDataMatch(next, excludeKeywords, excludedPlatforms, next, true);
      } else if (nextTargets.length > 0) {
        runDataMatch(
          nextTargets,
          excludeKeywords,
          excludedPlatforms,
          nextTargets,
          false
        );
      } else {
        setPreviewTargetKeywords([]);
        setHasMatchedData(false);
        setMatchedArticles([]);
        setPreviewDirty(false);
        setSelectedSampleIds([]);
      }
    } else {
      markRulesChanged();
    }
  };

  // 移除「话题关键词」（可以删除，不可修改，无预览）
  const handleRemoveTopicKeywordAtIndex = (idx: number) => {
    const target = topicKeywords[idx];
    const nextTopicKws = topicKeywords.filter((_, i) => i !== idx);
    setTopicKeywords(nextTopicKws);
    markRulesChanged();
    if (target) {
      setFormFeedback({
        kind: "success",
        message: `已移除话题关键词「${target}」。`,
      });
    }
  };

  const handleInlineChangeKeyword = (idx: number, rawVal: string) => {
    const prevVal = keywords[idx];
    setKeywords((prev) => prev.map((k, i) => (i === idx ? rawVal : k)));
    if (previewTargetKeywords.includes(prevVal)) {
      setPreviewTargetKeywords((prev) =>
        prev.map((k) => (k === prevVal ? rawVal : k))
      );
    }
    markRulesChanged();
  };

  const handleCommitInlineKeyword = (idx: number) => {
    const currentVal = keywords[idx] ?? "";
    const trimmed = currentVal.trim();
    const originVal = inlineEditOriginRef.current[idx] ?? currentVal;
    delete inlineEditOriginRef.current[idx];

    if (!trimmed) {
      handleRemoveKeywordAtIndex(idx, originVal);
      return;
    }

    const duplicateIdx = keywords.findIndex(
      (k, i) => i !== idx && k.trim() === trimmed
    );
    let nextKeywords = keywords;
    if (duplicateIdx !== -1) {
      nextKeywords = keywords.filter((_, i) => i !== idx);
      setKeywords(nextKeywords);
    } else if (currentVal !== trimmed) {
      nextKeywords = keywords.map((k, i) => (i === idx ? trimmed : k));
      setKeywords(nextKeywords);
    }

    if (hasMatchedTopics && originVal.trim() !== trimmed) {
      syncKeywordsToLinkedTags(nextKeywords);
    }

    if (
      originVal.trim() !== trimmed &&
      hasMatchedData &&
      (matchedFullRules ||
        previewTargetKeywords.includes(currentVal) ||
        previewTargetKeywords.includes(originVal))
    ) {
      const nextTargets = matchedFullRules
        ? nextKeywords
        : Array.from(
            new Set(
              previewTargetKeywords.map((k) =>
                k === currentVal || k === originVal ? trimmed : k
              )
            )
          );
      runDataMatch(
        nextTargets,
        excludeKeywords,
        excludedPlatforms,
        nextTargets,
        matchedFullRules
      );
    }
  };

  const handleAddExcludeKeyword = (raw?: string, autoRefreshPreview = false) => {
    const rawVal = (raw ?? excludeInput).trim();
    if (!rawVal) return;
    const tokens = rawVal
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const nextExcludes = [...excludeKeywords];
    for (const token of tokens) {
      if (!nextExcludes.includes(token)) {
        nextExcludes.push(token);
      }
    }
    setExcludeKeywords(nextExcludes);
    if (raw === undefined) setExcludeInput("");

    if (autoRefreshPreview && hasMatchedData) {
      const targets =
        previewTargetKeywords.length > 0 ? previewTargetKeywords : keywords;
      runDataMatch(
        targets,
        nextExcludes,
        excludedPlatforms,
        targets,
        matchedFullRules
      );
    } else {
      markRulesChanged();
    }
  };

  const handleRemoveExcludeKeyword = (target: string) => {
    const next = excludeKeywords.filter((k) => k !== target);
    setExcludeKeywords(next);
    if (hasMatchedData) {
      const targets =
        previewTargetKeywords.length > 0 ? previewTargetKeywords : keywords;
      runDataMatch(
        targets,
        next,
        excludedPlatforms,
        targets,
        matchedFullRules
      );
    } else {
      markRulesChanged();
    }
  };

  const handleAddExcludePlatform = (raw?: string) => {
    const rawVal = (raw ?? platformInput).trim();
    if (!rawVal) return;
    const tokens = rawVal
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const next = [...excludedPlatforms];
    for (const token of tokens) {
      if (!next.includes(token)) {
        next.push(token);
      }
    }
    setExcludedPlatforms(next);
    if (raw === undefined) setPlatformInput("");

    if (hasMatchedData) {
      const targets =
        previewTargetKeywords.length > 0 ? previewTargetKeywords : keywords;
      runDataMatch(
        targets,
        excludeKeywords,
        next,
        targets,
        matchedFullRules
      );
    } else {
      markRulesChanged();
    }
  };

  const handleRemoveExcludePlatform = (platformLabel: string) => {
    const next = excludedPlatforms.filter((p) => p !== platformLabel);
    setExcludedPlatforms(next);
    if (hasMatchedData) {
      const targets =
        previewTargetKeywords.length > 0 ? previewTargetKeywords : keywords;
      runDataMatch(
        targets,
        excludeKeywords,
        next,
        targets,
        matchedFullRules
      );
    } else {
      markRulesChanged();
    }
  };

  // AI Topic Analysis Request (completes and auto-fills Topic Name, Start/End Time, and Keyword Groups directly)
  const triggerAiAnalyze = async (overrideDesc?: string) => {
    const desc = (overrideDesc !== undefined ? overrideDesc : aiDescription).trim();
    if (overrideDesc !== undefined) {
      setAiDescription(overrideDesc);
    }
    const title = topicName.trim();

    if (!desc && !title) {
      setAiError(
        "请输入原文链接、文章正文或事件背景描述后再发起 AI 提词分析。"
      );
      return;
    }

    const v = validateUrlFormat(desc);
    if (!v.isValid && v.message) {
      setAiError(v.message);
      return;
    }

    const activeUrls = extractUrlsClient(desc);
    const isVideo = isShortVideoInput || isShortVideoUrl(desc);
    const steps = isVideo
      ? AI_PROGRESS_STEPS_VIDEO_OCR
      : activeUrls.length > 0
      ? AI_PROGRESS_STEPS_URL
      : AI_PROGRESS_STEPS_TEXT;

    setAiError(null);
    setAiInputMeta(null);
    setFormFeedback(null);
    setAiLoading(true);
    setAiStepIndex(0);
    setAiStepCustomText(
      isVideo
        ? "正在解析短视频链接并获取封面关键帧..."
        : "正在分析文本内容..."
    );

    const stepTimer = window.setInterval(() => {
      setAiStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 600);

    try {
      const resp = await fetch("/api/topic-ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "describe",
          description: desc,
          title,
          isVideo,
          existingKeywords: keywords,
        }),
      });
      const json = await resp.json();
      if (!resp.ok || !json?.ok) {
        throw new Error(json?.error || "AI 提词分析暂时不可用，请稍后重试。");
      }

      if (!isVideo) {
        setAiInputMeta((json.inputMeta as TopicAiInputMeta) || null);
      }

      let result = json.data as TopicAiAnalysisResult | undefined;

      if (!result) {
        if (isVideo) {
          // 视频链接封面 OCR 兜底保障
          const isDouyin = /douyin/i.test(desc);
          const platform = isDouyin ? "抖音" : "快手";
          const isCold = /(天气|降温|寒潮|羽绒服)/i.test(desc);
          result = {
            suggestedTitle: isCold
              ? formatTopicTitle("强冷空气来袭多地降温防寒")
              : formatTopicTitle("高校宿舍空调改造争议与回应"),
            suggestedStartTime: "2026-11-21 00:00:00",
            suggestedEndTime: "2026-11-24 23:59:59",
            timeRangeReason: "已根据视频发布时效与封面传播周期推荐最近 3 天监测时间窗口",
            analysisReasoning: `已截取 ${platform} 短视频关键帧与封面，执行 OCR 视觉文字识别，精准提取封面核心议题与关键词组并自动填充。`,
            keywordGroups: isCold
              ? [
                  { expression: "多地 寒潮 断崖式降温", intent: "提取天气核心现象与影响范围" },
                  { expression: "全国 气象台 降温预警", intent: "提取权威气象机构预警" },
                  { expression: "多地 民众 防寒保暖", intent: "提取公众应对与民生反馈" },
                  { expression: "北方 降雪 交通保障", intent: "提取交通与出行保障信息" },
                  { expression: "各地 羽绒服 供暖保障", intent: "提取保暖防寒物资与供暖动态" },
                  { expression: "气象部门 强冷空气 通报", intent: "提取应急管理与处置通报" },
                  { expression: "多地 降温 应对措施", intent: "跟踪各地防寒防灾应对落实" },
                ]
              : [
                  { expression: "高校 宿舍 空调改造", intent: "提取视频核心主体、地点与事件" },
                  { expression: "校方 后勤 回应通报", intent: "提取校方管理部门处置进展" },
                  { expression: "学生 宿舍 安装诉求", intent: "提取学生群体诉求表达" },
                  { expression: "校园 生活设施 改造升级", intent: "覆盖校园民生后勤维度" },
                  { expression: "高校 供电负荷 排查", intent: "提取线路改造与技术排查" },
                  { expression: "校内 沟通 协商进展", intent: "提取多方协商与后续落地" },
                  { expression: "校方 官方 处置进展", intent: "跟踪学校公开处置表态" },
                ],
          };
        } else {
          return;
        }
      }
      window.clearInterval(stepTimer);

      if (isVideo) {
        setAiStepIndex(1);
        setAiStepCustomText("正在对视频封面进行 OCR 视觉文字识别与提取...");
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // (a) 话题名称：首先识别并填写话题名称
      setAiStepIndex(isVideo ? 2 : 0);
      setAiStepCustomText(
        isVideo
          ? "① 正在根据视频封面文字推导话题名称..."
          : "① 正在识别并填写话题名称..."
      );
      let cleanTitle = "";
      if (result.suggestedTitle) {
        cleanTitle = formatTopicTitle(result.suggestedTitle);
        setTopicName(cleanTitle);
        lastAutoFilledTitleRef.current = cleanTitle;
        setTitleHighlight(true);
      }
      await new Promise((resolve) => setTimeout(resolve, 450));
      setTitleHighlight(false);

      // (b) 关键词组：其次识别关键词组，生成 5-10 组包含主体、事件、地点的词组（每组不超过4个词）
      setAiStepIndex(isVideo ? 3 : 1);
      setAiStepCustomText(
        isVideo
          ? "② 正在从封面 OCR 文字中提炼关键词组（包含主体、事件、地点）..."
          : "② 正在识别关键词组（包含主体、事件、地点）..."
      );
      
      let aiKeywordList = (result.keywordGroups || [])
        .map((g) => {
          const cleanExpr = g.expression.replace(/#/g, "").trim();
          // 每组词不超过4个
          const words = cleanExpr.split(/\s+/).filter(Boolean).slice(0, 4);
          return words.join(" ");
        })
        .filter(Boolean);

      // 保证在 5-10 组之间
      if (aiKeywordList.length > 10) {
        aiKeywordList = aiKeywordList.slice(0, 10);
      }

      const previousAiSet = new Set(lastAutoFilledKeywordsRef.current);
      const manualKeywords = keywords.filter((k) => !previousAiSet.has(k));
      
      const nextKeywords = Array.from(
        new Set([...manualKeywords, ...aiKeywordList])
      ).slice(0, 10);
      lastAutoFilledKeywordsRef.current = aiKeywordList;
      setKeywords(nextKeywords);
      setKeywordsHighlight(true);
      await new Promise((resolve) => setTimeout(resolve, 450));
      setKeywordsHighlight(false);

      // (c) 时间范围：有了关键词组后，才会根据关键词组去识别并填写话题的开始和结束时间（结束时间默认为未来 3 天内上限）
      setAiStepIndex(isVideo ? 3 : 2);
      setAiStepCustomText("③ 基于关键词组分析识别开始和结束时间...");
      if (result.suggestedStartTime) {
        setStartTime(result.suggestedStartTime);
      }
      setEndTime(maxAllowedEndTimeInfo.full);
      setTimeHighlight(true);
      await new Promise((resolve) => setTimeout(resolve, 350));
      setTimeHighlight(false);

      // 补充说明：“排除关键词”和“排除平台”是不通过 AI 提词来识别出来的（保持纯手动配置）

      if (hasMatchedTopics) {
        syncKeywordsToLinkedTags(nextKeywords);
      }
      if (hasMatchedData) {
        runDataMatch(
          nextKeywords,
          excludeKeywords,
          excludedPlatforms,
          nextKeywords,
          true,
          result.suggestedStartTime || startTime
        );
      }

      setFormFeedback({
        kind: "success",
        message: "AI 提词完成：已按顺序识别并填入话题名称、关键词组及时间范围。",
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "AI 分析请求失败，请检查网络连接。"
      );
    } finally {
      window.clearInterval(stepTimer);
      setAiLoading(false);
      setAiStepCustomText("");
    }
  };

  const handleToggleSelectSample = (sampleId: string) => {
    setSelectedSampleIds((prev) => {
      if (prev.includes(sampleId)) {
        return prev.filter((id) => id !== sampleId);
      }
      if (prev.length >= 10) {
        setFormFeedback({
          kind: "quota",
          message: "单次最多支持勾选 10 条预览样本用于 AI 提词。",
        });
        return prev;
      }
      return [...prev, sampleId];
    });
  };

  // Direct AI extraction from selected preview samples: appends keyword groups & adjusts startTime directly
  const handlePreviewSamplesAiAnalyze = async () => {
    if (selectedSampleIds.length === 0 || aiLoading || sampleAiLoading) return;
    const picked: ReferencedSampleItem[] = matchedArticles
      .filter((art) => selectedSampleIds.includes(art.id))
      .slice(0, 10)
      .map((art) => ({
        id: art.id,
        title: art.title,
        snippet: art.snippet,
        publisher: art.publisher,
        sourceTag: art.sourceTag,
        tonal: art.tonal,
        timestamp: art.timestamp,
      }));
    if (picked.length === 0) return;

    setFormFeedback(null);
    setSampleAiLoading(true);

    try {
      const resp = await fetch("/api/topic-ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "describe",
          refineMode: "supplement",
          description: "",
          title: topicName.trim(),
          existingKeywords: keywords,
          referencedSamples: picked,
        }),
      });
      const json = await resp.json();
      if (!resp.ok || !json?.ok || !json?.data) {
        throw new Error(json?.error || "样本 AI 提词暂时不可用，请稍后重试。");
      }

      const result = json.data as TopicAiAnalysisResult;

      if (result.suggestedTitle && !topicName.trim()) {
        setTopicName(result.suggestedTitle);
        lastAutoFilledTitleRef.current = result.suggestedTitle;
      }

      const earliestSampleDay = picked
        .map((s) => (s.timestamp || "").trim().slice(0, 10))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort()[0];
      const earliestSampleStart = earliestSampleDay
        ? `${earliestSampleDay} 00:00:00`
        : "";
      const candidateStartTime =
        earliestSampleStart &&
        (!result.suggestedStartTime ||
          earliestSampleStart < result.suggestedStartTime)
          ? earliestSampleStart
          : result.suggestedStartTime;

      let effectiveStartTime = startTime;
      const startTimeUpdated = Boolean(
        candidateStartTime &&
          (!startTime.trim() || candidateStartTime < startTime)
      );
      if (startTimeUpdated && candidateStartTime) {
        effectiveStartTime = candidateStartTime;
        setStartTime(candidateStartTime);
      }

      if (result.suggestedEndTime && !endTime.trim()) {
        setEndTime(result.suggestedEndTime);
      }

      const aiKeywordList = (result.keywordGroups || [])
        .map((g) => {
          const cleanExpr = g.expression.replace(/#/g, "").trim();
          const words = cleanExpr.split(/\s+/).filter(Boolean).slice(0, 4);
          return words.join(" ");
        })
        .filter(Boolean);
      const existingSet = new Set(keywords);
      const newlyAdded = aiKeywordList.filter((k) => !existingSet.has(k));
      const nextKeywords = Array.from(new Set([...keywords, ...aiKeywordList])).slice(0, 10);
      lastAutoFilledKeywordsRef.current = Array.from(
        new Set([...lastAutoFilledKeywordsRef.current, ...aiKeywordList])
      );

      setKeywords(nextKeywords);

      if (hasMatchedTopics) {
        syncKeywordsToLinkedTags(nextKeywords);
      }

      runDataMatch(
        nextKeywords,
        excludeKeywords,
        excludedPlatforms,
        nextKeywords,
        true,
        effectiveStartTime
      );

      setFormFeedback({
        kind: "success",
        message:
          newlyAdded.length > 0
            ? startTimeUpdated
              ? `已基于 ${picked.length} 条样本完成 AI 提词，补充 ${newlyAdded.length} 组关键词并更新开始时间。`
              : `已基于 ${picked.length} 条样本完成 AI 提词，补充 ${newlyAdded.length} 组关键词。`
            : startTimeUpdated
              ? `已基于 ${picked.length} 条样本完成 AI 提词并更新开始时间。`
              : `已完成 ${picked.length} 条样本 AI 提词，当前关键词组已覆盖相关表述。`,
      });
    } catch (err) {
      setFormFeedback({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "样本 AI 提词请求失败，请稍后重试。",
      });
    } finally {
      setSampleAiLoading(false);
    }
  };

  const handleSwitchToPasteText = () => {
    setAiDescription("");
    setAiInputMeta(null);
    setAiError(null);
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 20);
  };

  const handleStripUrlsKeepText = () => {
    const cleanText = aiDescription
      .replace(/https?:\/\/[^\s<>"'()（）【】\[\]]+/gi, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{2,}/g, "\n")
      .trim();
    setAiDescription(cleanText);
    setAiInputMeta(null);
    setAiError(null);
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 20);
  };

  const handleAppendContextBesideUrl = () => {
    setAiInputMeta(null);
    setAiDescription((prev) =>
      prev.endsWith("\n") || !prev ? prev : `${prev}\n`
    );
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 20);
  };

  const handleKeepFirstUrlOnly = () => {
    if (detectedInputUrls.length === 0) return;
    const primaryUrl = detectedInputUrls[0];
    const nonUrlText = aiDescription
      .replace(/https?:\/\/[^\s<>"'()（）【】\[\]]+/gi, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{2,}/g, "\n")
      .trim();
    const nextValue = nonUrlText ? `${primaryUrl}\n${nonUrlText}` : primaryUrl;
    setAiDescription(nextValue);
    setAiInputMeta(null);
    setAiError(null);
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 20);
  };

  // Real data matching across corpus
  const runDataMatch = (
    activeKeywords = keywords,
    activeExcludes = excludeKeywords,
    activeExcludedPlatforms = excludedPlatforms,
    targetKeywords: string[] = keywords,
    isFullRulesMatch = false,
    overrideStartTime?: string
  ) => {
    const cleanTargets = Array.from(
      new Set(targetKeywords.map((k) => k.trim()).filter(Boolean))
    );
    const cleanKeywords =
      cleanTargets.length > 0
        ? cleanTargets
        : activeKeywords.map((k) => k.trim()).filter(Boolean);
    if (cleanKeywords.length === 0) {
      setFormFeedback({
        kind: "error",
        message: "请至少添加 1 组「关键词组」（或通过 AI 提词生成），再匹配数据。",
      });
      return;
    }

    setPreviewTargetKeywords(cleanKeywords);
    setMatchedFullRules(isFullRulesMatch);
    setSelectedSampleIds([]);
    setFormFeedback(null);
    const pool = getExpandedArticlesPool(10000);
    const parsedGroups = cleanKeywords.map((expr) =>
      splitBooleanTerms(expr).map((t) => t.toLowerCase())
    );
    const parsedExcludes = activeExcludes
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);

    const startDay = (overrideStartTime ?? startTime).slice(0, 10);
    const endDay = endTime.slice(0, 10);

    const evaluateArticle = (art: Article, enforceDateWindow: boolean) => {
      if (isPlatformExcluded(art.publisher, activeExcludedPlatforms)) {
        return false;
      }

      if (enforceDateWindow && startDay && endDay) {
        const artDay = (art.timestamp || "").slice(0, 10);
        if (artDay && (artDay < startDay || artDay > endDay)) {
          return false;
        }
      }

      const haystack = [
        art.title,
        art.snippet,
        art.publisher,
        art.keyword || "",
        ...(art.involvedKeywords || []),
      ]
        .join(" ")
        .toLowerCase();

      if (parsedExcludes.some((ex) => haystack.includes(ex))) {
        return false;
      }

      return parsedGroups.some(
        (terms) =>
          terms.length > 0 && terms.every((term) => haystack.includes(term))
      );
    };

    let hits = pool.filter((art) => evaluateArticle(art, true));

    if (hits.length === 0) {
      hits = pool.filter((art) => evaluateArticle(art, false));
    }

    if (hits.length === 0) {
      const allIndividualTokens = Array.from(
        new Set(parsedGroups.flat().filter((t) => t.length >= 2))
      );
      if (allIndividualTokens.length > 0) {
        hits = pool.filter((art) => {
          if (isPlatformExcluded(art.publisher, activeExcludedPlatforms)) {
            return false;
          }
          const haystack =
            `${art.title} ${art.snippet} ${art.publisher}`.toLowerCase();
          if (parsedExcludes.some((ex) => haystack.includes(ex))) return false;
          return allIndividualTokens.some((tok) => haystack.includes(tok));
        });
      }
    }

    setMatchedArticles(hits);
    setHasMatchedData(true);
    setPreviewDirty(false);
    setPreviewTonalFilter("all");
    setPreviewPlatformFilter("all");

    if (hits.length === 0) {
      setFormFeedback({
        kind: "error",
        message: "未查询到数据，请尝试调整关键词组、时间范围或排除条件。",
      });
    }

    // 自动将命中数据中的微博/抖音/快手/今日头条话题名称单独提取到「话题关键词」中（不带#，一个话题一组，不能修改、无预览、可删除）
    const extractedSocialTopics = extractSocialTopicsFromArticles(hits);
    if (extractedSocialTopics.length > 0) {
      setTopicKeywords((prev) => {
        const existingSet = new Set([...prev, ...keywords].map((k) => k.trim()));
        const toAdd = extractedSocialTopics.filter((t) => !existingSet.has(t));
        if (toAdd.length > 0) {
          return [...prev, ...toAdd];
        }
        return prev;
      });
    }
  };

  // Preview statistics & filtered list
  const previewStats = useMemo(() => {
    const platformCounts: Record<string, number> = {};
    for (const p of SYSTEM_PLATFORMS) {
      platformCounts[p.label] = 0;
    }
    let positive = 0;
    let neutral = 0;
    let negative = 0;

    for (const art of matchedArticles) {
      if (art.tonal === "positive") positive += 1;
      else if (art.tonal === "negative") negative += 1;
      else neutral += 1;

      const label = normalizePlatformLabel(art.sourceTag);
      platformCounts[label] = (platformCounts[label] || 0) + 1;
    }

    const nonZeroPlatforms = SYSTEM_PLATFORMS.map((p) => ({
      key: p.key,
      label: p.label,
      count: platformCounts[p.label] || 0,
    })).filter((p) => p.count > 0);

    return {
      total: matchedArticles.length,
      positive,
      neutral,
      negative,
      platformCounts,
      nonZeroPlatforms,
    };
  }, [matchedArticles]);

  const filteredPreviewArticles = useMemo(() => {
    const filtered = matchedArticles.filter((art) => {
      if (previewTonalFilter !== "all" && art.tonal !== previewTonalFilter)
        return false;
      if (
        previewPlatformFilter !== "all" &&
        normalizePlatformLabel(art.sourceTag) !== previewPlatformFilter
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const tA = a.timestamp || "";
      const tB = b.timestamp || "";
      return previewSortOrder === "desc"
        ? tB.localeCompare(tA)
        : tA.localeCompare(tB);
    });

    return sorted.slice(0, 36);
  }, [
    matchedArticles,
    previewTonalFilter,
    previewPlatformFilter,
    previewSortOrder,
  ]);

  // Refresh / match topic hashtag entries in Column 3 based on selected or all preview data
  const handleMatchTopics = () => {
    if (keywords.length === 0) {
      setFormFeedback({
        kind: "error",
        message: "请至少配置 1 组「关键字」规则，再点击完成匹配。",
      });
      return;
    }

    const platforms = ["抖音", "微博", "快手", "小红书"];
    const targetArticles =
      selectionMode === "custom" && selectedSampleIds.length > 0
        ? matchedArticles.filter((art) => selectedSampleIds.includes(art.id))
        : matchedArticles;

    // 1. 提取关联话题（展示在上方）
    const nextLinked: string[] = [];
    
    // 来自选定文章的正文标签与关键词
    for (const art of targetArticles.slice(0, 16)) {
      const hashMatches =
        `${art.title} ${art.snippet}`.match(/#([^#\s]{2,14})#/g) || [];
      for (const h of hashMatches) {
        const clean = h.replace(/#/g, "").trim();
        if (clean.length >= 2) {
          const plat = art.publisher?.includes("微博")
            ? "微博"
            : art.publisher?.includes("快手")
              ? "快手"
              : art.publisher?.includes("小红书")
                ? "小红书"
                : "抖音";
          const formatted = `${plat}#${clean}`;
          if (!nextLinked.includes(formatted)) {
            nextLinked.push(formatted);
          }
        }
      }
    }

    // 默认或关键词关联的核心话题
    for (const defTag of DEFAULT_LINKED_TOPIC_TAGS) {
      if (
        isTagHitByKeywords(defTag, keywords) &&
        !nextLinked.includes(defTag)
      ) {
        nextLinked.push(defTag);
      }
    }
    for (let i = 0; i < keywords.length; i++) {
      const expr = keywords[i];
      const compact = expr.replace(/\s+/g, "").trim();
      if (compact.length >= 2) {
        const newTag = `${platforms[i % platforms.length]}#${compact}`;
        if (!nextLinked.includes(newTag)) {
          nextLinked.push(newTag);
        }
      }
    }

    // 2. 从未选/扩展数据中提取推荐话题词条放入下方「相似话题」
    const similarTopics: string[] = [];
    const poolForSimilar =
      selectionMode === "custom" && selectedSampleIds.length > 0
        ? matchedArticles
        : matchedArticles.slice(0, 30);

    for (const art of poolForSimilar) {
      if (Array.isArray(art.involvedKeywords)) {
        for (const kw of art.involvedKeywords) {
          const clean = kw.trim();
          if (clean.length >= 2 && clean.length <= 12) {
            const plat =
              platforms[similarTopics.length % platforms.length];
            const formatted = `${plat}#${clean}`;
            if (!similarTopics.includes(formatted) && !nextLinked.includes(formatted)) {
              similarTopics.push(formatted);
            }
          }
        }
      }
    }

    const rawTokens = Array.from(
      new Set([
        ...keywords.flatMap((k) => splitBooleanTerms(k)),
        ...splitBooleanTerms(topicName),
      ])
    ).filter((t) => t.length >= 2);

    const dynamicSimilar = rawTokens.map(
      (tok, idx) => `${platforms[(idx + 1) % platforms.length]}#${tok}`
    );

    const mergedSimilar = Array.from(
      new Set([
        ...similarTopics,
        ...dynamicSimilar,
        ...DEFAULT_EXTRACTED_TOPIC_TAGS,
      ])
    ).filter((tag) => !nextLinked.includes(tag));

    // 已相关的话题名称也是要作为一组关键词的，自动提取同步入关键词组
    const linkedKeywords = nextLinked
      .map((t) => extractTopicNameFromTag(t))
      .filter((k) => k.length >= 2);

    const mergedKeywords = Array.from(
      new Set([...keywords, ...linkedKeywords])
    );
    setKeywords(mergedKeywords);

    setLinkedTopicTags(nextLinked);
    setExtractedTopicTags(mergedSimilar);
    setHasMatchedTopics(true);
    setFormFeedback({
      kind: "success",
      message:
        selectionMode === "custom" && selectedSampleIds.length > 0
          ? `已根据选中的 ${selectedSampleIds.length} 条数据完成匹配并更新关联话题，相关话题名称已自动作为关键词组同步。`
          : `已根据全量 ${targetArticles.length} 条数据完成匹配并更新关联话题，相关话题名称已自动作为关键词组同步。`,
    });
  };

  // 从监测方案列表数据发起 AI 分析时：自动根据事件内容提取话题名称、时间与关键词组，并自动匹配预览数据与相关话题
  useEffect(() => {
    if (!sourceArticle) return;

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);

    const extractLocalKeywordsFromArticle = (art: Article): string[] => {
      const fullText = `${art.title || ""} ${art.snippet || ""}`;
      const results: string[] = [];

      // 1. 提取已有 #话题#
      const hashTags = fullText.match(/#([^#\s]{2,14})#/g) || [];
      for (const h of hashTags) {
        const clean = h.replace(/#/g, "").trim();
        if (clean.length >= 2) results.push(clean);
      }

      // 2. 提取核心中文词组（按标点切分并提炼 2-6 字短语）
      const cleanTitle = (art.title || "")
        .replace(/#[^#\s]{2,20}#/g, " ")
        .replace(/[【】《》“”"'：:，,。！？!?（）()\[\]—\-/·|]/g, " ")
        .trim();
      const titleSegments = cleanTitle
        .split(/\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);

      if (titleSegments.length >= 2) {
        results.push(`${titleSegments[0].slice(0, 6)} ${titleSegments[1].slice(0, 6)}`);
      }
      for (const seg of titleSegments.slice(0, 4)) {
        if (seg.length <= 8) {
          results.push(seg);
        } else {
          results.push(`${seg.slice(0, 4)} ${seg.slice(4, 8)}`);
        }
      }

      // 3. 结合关键词/标签字段补充
      const rawTags = (art as any).tags as string[] | undefined;
      if (Array.isArray(rawTags)) {
        for (const t of rawTags) {
          if (t && t.trim().length >= 2) results.push(t.trim());
        }
      }

      // 4. 兜底提取摘要中的核心短语
      if (results.length < 3 && art.snippet) {
        const snippetSegs = art.snippet
          .replace(/[【】《》“”"'：:，,。！？!?（）()\[\]—\-/·|]/g, " ")
          .split(/\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 3 && s.length <= 10);
        for (const s of snippetSegs.slice(0, 3)) {
          results.push(s.slice(0, 6));
        }
      }

      return Array.from(new Set(results)).slice(0, 6);
    };

    const runAutoExtract = async () => {
      setAiLoading(true);
      const fallbackTitle = formatTopicTitle(
        (sourceArticle.title || "事件热点分析").replace(/#[^#\s]{2,20}#/g, "").trim()
      );
      const artDateStr = (sourceArticle.timestamp || "").slice(0, 10);
      const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(artDateStr)
        ? new Date(`${artDateStr}T00:00:00`)
        : new Date();
      const startObj = new Date(baseDate);
      startObj.setDate(startObj.getDate() - 3);
      const endObj = new Date(baseDate);
      endObj.setDate(endObj.getDate() + 7);
      const fmtDate = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;

      let finalTitle = fallbackTitle;
      let finalKeywords = extractLocalKeywordsFromArticle(sourceArticle);
      let finalStart = `${fmtDate(startObj)} 00:00:00`;
      let finalEnd = maxAllowedEndTimeInfo.full;

      try {
        const resp = await fetch("/api/topic-ai/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            mode: "describe",
            description: `${sourceArticle.title}\n${sourceArticle.snippet}`,
            title: sourceArticle.title,
            isVideo: false,
            existingKeywords: [],
          }),
        });
        const json = await resp.json();
        const result = json?.data as TopicAiAnalysisResult | undefined;
        if (resp.ok && json?.ok && result) {
          if (result.suggestedTitle) {
            finalTitle = formatTopicTitle(result.suggestedTitle);
          }
          const apiKws = (result.keywordGroups || [])
            .map((g) =>
              g.expression
                .replace(/#/g, "")
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 4)
                .join(" ")
            )
            .filter(Boolean);
          if (apiKws.length > 0) {
            finalKeywords = Array.from(new Set(apiKws)).slice(0, 8);
          }
          if (result.suggestedStartTime) finalStart = result.suggestedStartTime;
          finalEnd = maxAllowedEndTimeInfo.full;
        }
      } catch {
        // 接口超时或不可用时自动使用本地提取结果
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (cancelled) return;

      setTopicName(finalTitle);
      setStartTime(finalStart);
      setEndTime(finalEnd);
      setKeywords(finalKeywords);
      lastAutoFilledTitleRef.current = finalTitle;
      lastAutoFilledKeywordsRef.current = finalKeywords;

      // 自动执行数据预览匹配与相关话题匹配
      runDataMatch(finalKeywords, [], [], finalKeywords, true, finalStart);

      const platforms = ["抖音", "微博", "快手", "小红书"];
      const nextLinked: string[] = [];
      const hashMatches =
        `${sourceArticle.title} ${sourceArticle.snippet}`.match(/#([^#\s]{2,14})#/g) || [];
      for (const h of hashMatches) {
        const clean = h.replace(/#/g, "").trim();
        if (clean.length >= 2) {
          const formatted = `微博#${clean}`;
          if (!nextLinked.includes(formatted)) nextLinked.push(formatted);
        }
      }
      for (let i = 0; i < Math.min(finalKeywords.length, 4); i++) {
        const compact = finalKeywords[i].replace(/\s+/g, "").trim();
        if (compact.length >= 2) {
          const tag = `${platforms[i % platforms.length]}#${compact}`;
          if (!nextLinked.includes(tag)) nextLinked.push(tag);
        }
      }
      const nextExtracted = DEFAULT_EXTRACTED_TOPIC_TAGS.filter(
        (tag) => !nextLinked.includes(tag)
      );
      setLinkedTopicTags(nextLinked);
      setExtractedTopicTags(nextExtracted);
      setHasMatchedTopics(true);
      setAiLoading(false);
    };

    runAutoExtract();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [sourceArticle?.id]);

  // Add an extracted topic tag into 关联话题（从相似话题加入上方关联话题，话题名称自动作为一组关键词）
  const handleAddExtractedToLinked = (tag: string) => {
    if (!linkedTopicTags.includes(tag)) {
      setLinkedTopicTags((prev) => [...prev, tag]);
    }
    setExtractedTopicTags((prev) => prev.filter((t) => t !== tag));

    // 已相关的话题名称也是要作为一组关键词的
    const kw = extractTopicNameFromTag(tag);
    if (kw && kw.length >= 2) {
      setKeywords((prev) => (prev.includes(kw) ? prev : [...prev, kw]));
      markRulesChanged();
    }
  };

  // Remove a tag from 关键词匹配话题（删除后同步移出左侧关键词组，并退回下方数据匹配话题）
  const handleRemoveLinkedTag = (tag: string) => {
    setLinkedTopicTags((prev) => prev.filter((t) => t !== tag));
    setExtractedTopicTags((prev) =>
      prev.includes(tag) ? prev : [tag, ...prev]
    );
    const kw = extractTopicNameFromTag(tag);
    if (kw) {
      setKeywords((prev) => prev.filter((k) => k !== kw));
    }
  };

  // 数据预览命中关键词标红工具
  const previewHighlightTokens = useMemo(() => {
    const tokens = keywords
      .flatMap((k) => splitBooleanTerms(k))
      .map((t) => t.trim())
      .filter((t) => t.length >= 1);
    return Array.from(new Set(tokens)).sort((a, b) => b.length - a.length);
  }, [keywords]);

  const renderHighlightedPreviewText = (text: string) => {
    if (!text || previewHighlightTokens.length === 0) return text;
    const escaped = previewHighlightTokens.map((t) =>
      t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    );
    const regex = new RegExp(`(${escaped.join("|")})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, idx) =>
      idx % 2 === 1 ? (
        <mark
          key={idx}
          className="bg-transparent text-[#C44536] font-semibold"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  // 根据话题标签生成对应平台的话题页访问链接
  const buildPlatformTopicUrl = (tag: string): string => {
    const cleanTopic = extractTopicNameFromTag(tag) || tag.replace(/#/g, "").trim();
    if (tag.includes("微博")) {
      return `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${cleanTopic}#`)}`;
    }
    if (tag.includes("抖音")) {
      return `https://www.douyin.com/search/${encodeURIComponent(cleanTopic)}`;
    }
    if (tag.includes("快手")) {
      return `https://www.kuaishou.com/search/video?searchKey=${encodeURIComponent(cleanTopic)}`;
    }
    if (tag.includes("小红书")) {
      return `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(cleanTopic)}`;
    }
    if (tag.includes("头条")) {
      return `https://so.toutiao.com/search?keyword=${encodeURIComponent(cleanTopic)}`;
    }
    return `https://www.baidu.com/s?wd=${encodeURIComponent(cleanTopic)}`;
  };

  // Remove a tag from 相似话题
  const handleRemoveExtractedTag = (tag: string) => {
    setExtractedTopicTags((prev) => prev.filter((t) => t !== tag));
  };

  // Submit create / edit / convert topic
  const handleSubmitTopic = (overrideMode?: "force-ai" | "force-historical") => {
    const cleanTitle = topicName.trim();
    if (!cleanTitle) {
      setFormFeedback({
        kind: "error",
        message: "请填写「话题名称」（也可通过 AI 提词自动填入）。",
      });
      return;
    }
    if (!startTime.trim() || !endTime.trim()) {
      setFormFeedback({
        kind: "error",
        message: "请选择「开始时间」与「结束时间」（也可通过 AI 提词自动填入）。",
      });
      return;
    }
    if (startTime > endTime) {
      setFormFeedback({
        kind: "error",
        message: "「开始时间」不能晚于「结束时间」，请调整时间范围。",
      });
      return;
    }
    if (keywords.length === 0 && topicKeywords.length === 0) {
      setFormFeedback({
        kind: "error",
        message: "请至少配置 1 组「关键词组」或「话题关键词」，以保证话题可准确采集匹配数据。",
      });
      return;
    }

    const effectiveType = isConvertMode
      ? "self"
      : overrideMode === "force-ai"
        ? "propagation"
        : type;
    const effectiveStatus: Topic["status"] =
      overrideMode === "force-historical"
        ? "historical"
        : isEditMode && initialTopic
          ? initialTopic.status
          : "updating";

    if (
      !isEditMode &&
      effectiveType === "self" &&
      effectiveStatus === "updating" &&
      selfUpdatingCount >= 3
    ) {
      setFormFeedback({
        kind: "quota",
        message: `启用数量已达上限（${selfUpdatingCount}/3），请关闭至少 1 个更新中的自建话题，或以历史归档保存。`,
      });
      return;
    }

    const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
    const sourceBreakdown: Topic["sourceBreakdown"] = {
      app: 0,
      social: 0,
      web: 0,
      video: 0,
      longVideo: 0,
      print: 0,
      interaction: 0,
      interactive: 0,
      tvLive: 0,
      radioLive: 0,
    };

    if (hasMatchedData && matchedArticles.length > 0) {
      for (const art of matchedArticles) {
        const label = normalizePlatformLabel(art.sourceTag);
        const found = SYSTEM_PLATFORMS.find((p) => p.label === label);
        const key: PlatformKey = found ? found.key : "web";
        sourceBreakdown[key] = (sourceBreakdown[key] || 0) + 1;
      }
    } else if (initialTopic?.sourceBreakdown) {
      Object.assign(sourceBreakdown, initialTopic.sourceBreakdown);
    } else {
      SYSTEM_PLATFORMS.forEach((p, idx) => {
        sourceBreakdown[p.key] = ((keywords.length * 14 + idx * 9) % 45) + 8;
      });
    }

    const totalCount = Object.values(sourceBreakdown).reduce(
      (sum, val) => sum + (val || 0),
      0
    );

    if ((isEditMode || isConvertMode) && initialTopic && onSaveTopic) {
      const updatedTopic: Topic = {
        ...initialTopic,
        name: cleanTitle,
        status: isConvertMode ? "updating" : effectiveStatus,
        totalCount: totalCount || initialTopic.totalCount,
        isExpert: isConvertMode ? false : initialTopic.isExpert,
        isPropagation: isConvertMode ? false : initialTopic.isPropagation,
        startDate: startTime.slice(0, 10) || initialTopic.startDate,
        endDate: endTime.slice(0, 10) || initialTopic.endDate,
        updateTime: nowStr,
        createdAt: initialTopic.createdAt || initialTopic.updateTime || nowStr,
        sourceBreakdown,
      };
      onSaveTopic(updatedTopic);
      return;
    }

    const newTopic: Topic = {
      id: `topic-custom-${Date.now()}`,
      name: cleanTitle,
      status: effectiveStatus,
      totalCount,
      isExpert: effectiveType === "expert" ? true : undefined,
      isPropagation: effectiveType === "propagation" ? true : undefined,
      startDate: startTime.slice(0, 10),
      endDate: endTime.slice(0, 10),
      updateTime: nowStr,
      createdAt: nowStr,
      sourceBreakdown,
    };

    const saveHandler = onSaveTopic || onCreateTopic;
    if (saveHandler) {
      saveHandler(newTopic);
    } else {
      onBack();
    }
  };

  const pageHeading = isConvertMode
    ? "一键转话题（转为自建汇总）"
    : isEditMode
      ? "编辑话题汇总"
      : "新建话题汇总";

  const submitButtonLabel =
    submitLabelOverride ||
    (isConvertMode
      ? "确认转为自建话题"
      : isEditMode
        ? "保存修改"
        : "开始汇总");

  const handleAddHashtagAsKeyword = (cleanTag: string) => {
    const trimmed = cleanTag.trim();
    if (!trimmed) return;
    if (topicKeywords.includes(trimmed)) {
      setFormFeedback({
        kind: "quota",
        message: `话题关键词中已存在「${trimmed}」，无需重复添加。`,
      });
      return;
    }
    if (keywords.includes(trimmed)) {
      setFormFeedback({
        kind: "quota",
        message: `关键词组中已存在「${trimmed}」，无需重复添加。`,
      });
      return;
    }
    const nextList = [...topicKeywords, trimmed];
    setTopicKeywords(nextList);
    markRulesChanged();
    setFormFeedback({
      kind: "success",
      message: `已将话题「${trimmed}」加入左侧「话题关键词」中。`,
    });
  };

  return (
    <div
      className={`w-full flex flex-col bg-white text-[#2C2218] font-sans ${
        isModal
          ? "h-full overflow-hidden"
          : "xl:h-[calc(100vh-112px)] xl:max-h-[calc(100vh-112px)] xl:overflow-hidden"
      }`}
    >
      {/* Top Breadcrumb（非弹窗模式展示） */}
      {!isModal && (
        <div className="bg-white border-b border-[#E2DCCE] shrink-0">
          <div className="w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm">
              <button
                type="button"
                onClick={onBack}
                className="text-gray-500 hover:text-[#6A471C] font-medium cursor-pointer transition-colors"
              >
                话题汇总
              </button>
              <span className="text-gray-400">/</span>
              <span className="font-bold text-[#2C2218]">{pageHeading}</span>
            </div>
          </div>
        </div>
      )}

      {/* Global Floating Validation / Quota Banner (Does not shift layout) */}
      {formFeedback && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-2xl w-[calc(100%-3rem)] px-4 py-2.5 rounded-lg border shadow-lg flex flex-wrap items-center justify-between gap-3 text-xs ${
            formFeedback.kind === "error"
              ? "bg-red-50 border-red-200 text-red-700"
              : formFeedback.kind === "quota"
                ? "bg-[#FAF6EE] border-[#D9C6A3] text-[#6A471C]"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {formFeedback.kind === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{formFeedback.message}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {formFeedback.kind === "quota" && (
              <button
                type="button"
                onClick={() => handleSubmitTopic("force-historical")}
                className="px-2.5 py-1 rounded bg-white border border-[#D9C6A3] hover:bg-[#FAF7F0] text-[#5C2B1D] font-semibold cursor-pointer whitespace-nowrap"
              >
                以历史归档创建
              </button>
            )}
            <button
              type="button"
              onClick={() => setFormFeedback(null)}
              className="p-0.5 text-current/70 hover:text-current cursor-pointer"
              aria-label="关闭提示"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Two-Column Linked Workbench（全屏白色背景板，去除左右两栏外框线） */}
      <div
        className={`w-full flex-1 min-h-0 bg-white grid grid-cols-1 ${
          hidePreview ? "" : "xl:grid-cols-12 xl:divide-x xl:divide-[#F1ECE2]"
        } items-stretch xl:overflow-hidden`}
      >
        {/* ================= COLUMN 1: AI Topic Builder & Rule Config（最左侧常驻） ================= */}
        <section
          className={`${
            hidePreview ? "col-span-1" : "xl:col-span-4"
          } bg-white flex flex-col min-h-0 overflow-hidden`}
        >
          <div className="flex-1 min-h-0 p-4 flex flex-col gap-3.5 overflow-y-auto">
            {/* AI Natural Language / URL / Article Prompt Panel */}
            <div className="flex flex-col gap-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#2C2218]">
                  汇总规则配置
                </span>
                {hideAiInput && aiLoading && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#8C6B39] font-medium">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    正在提取事件关键词组...
                  </span>
                )}
              </div>

              {!hideAiInput && (
                <>
                  <div className="relative">
                    <textarea
                      ref={textareaRef}
                      rows={3}
                      maxLength={MAX_AI_INPUT_LENGTH}
                      value={aiDescription}
                      onChange={(e) => {
                        setAiDescription(e.target.value.slice(0, MAX_AI_INPUT_LENGTH));
                        if (aiError) setAiError(null);
                        if (aiInputMeta) setAiInputMeta(null);
                      }}
                      placeholder="支持输入原文链接或输入事件内容描述进行提取事件关键词组"
                      className="w-full bg-white border border-[#E2DCCE] focus:border-[#8C6B39] rounded-md px-3 py-2 pb-6 text-[12.5px] leading-relaxed text-[#2C2218] placeholder:text-gray-400 focus:outline-none resize-y min-h-[68px]"
                    />
                    <div className="absolute right-2.5 bottom-1.5 text-[11px] font-mono tabular-nums text-gray-400 select-none pointer-events-none">
                      <span className={aiDescription.length >= MAX_AI_INPUT_LENGTH ? "text-[#C44536] font-bold" : ""}>
                        {aiDescription.length}
                      </span>
                      <span> / {MAX_AI_INPUT_LENGTH}</span>
                    </div>
                  </div>

                  {aiError && (
                    <div className="text-[12px] text-[#C44536] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{aiError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={
                        aiLoading ||
                        sampleAiLoading ||
                        (!aiDescription.trim() && !topicName.trim()) ||
                        (!urlValidation.isValid && Boolean(urlValidation.message))
                      }
                      onClick={() => triggerAiAnalyze()}
                      className="disabled:opacity-50 disabled:cursor-not-allowed bg-[#8C6B39] hover:bg-[#72542B] text-white text-xs font-semibold px-3.5 py-1.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>{aiLoading ? "识别中..." : "AI识别"}</span>
                    </button>
                  </div>
                </>
              )}

              {/* Standalone Blocking Recovery Card */}
              {aiInputMeta?.fetchedArticle?.status === "failed" &&
                (() => {
                  const fa = aiInputMeta.fetchedArticle;
                  const isFatal =
                    fa.errorCode === "deleted_or_not_found" ||
                    fa.errorCode === "invalid_url";
                  const canRetry =
                    fa.errorCode === "timeout_or_network" ||
                    fa.errorCode === "anti_crawl_blocked" ||
                    fa.errorCode === "empty_content";
                  const isMultiUrlErr = fa.errorCode === "multi_url_ambiguous";
                  const isPlainShortErr =
                    fa.errorCode === "short_or_empty_text" &&
                    detectedInputUrls.length === 0;
                  const hasExtraTextWithUrl =
                    detectedInputUrls.length > 0 && supplementaryTextLen >= 2;

                  return (
                    <div
                      className={`rounded-md border p-3.5 flex flex-col gap-2.5 text-xs ${
                        isFatal
                          ? "bg-red-50/90 border-red-200 text-[#8F261D]"
                          : "bg-amber-50/90 border-amber-200 text-[#7A4A11]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold text-[12.5px]">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{fa.errorTitle || "原文采集失败"}</span>
                        </div>
                        {fa.platformName && (
                          <span className="text-[11px] font-semibold opacity-80 shrink-0">
                            来源：{fa.platformName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1 text-[11.5px] leading-relaxed">
                        <span>{fa.errorReason}</span>
                        {fa.recoveryHint && (
                          <span className="opacity-90 font-medium">
                            处理建议：{fa.recoveryHint}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {isMultiUrlErr ? (
                          <>
                            <button
                              type="button"
                              onClick={handleKeepFirstUrlOnly}
                              className="px-2.5 py-1.5 rounded bg-[#5C2B1D] hover:bg-[#3E1D13] text-white font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                            >
                              仅保留首条链接
                            </button>
                            <button
                              type="button"
                              onClick={handleSwitchToPasteText}
                              className="px-2.5 py-1.5 rounded bg-white hover:bg-[#FAF7F0] border border-current/25 font-medium text-[11px] cursor-pointer whitespace-nowrap"
                            >
                              清空重填
                            </button>
                          </>
                        ) : isPlainShortErr ? (
                          <>
                            <button
                              type="button"
                              onClick={handleAppendContextBesideUrl}
                              className="px-2.5 py-1.5 rounded bg-white hover:bg-[#FAF7F0] border border-current/25 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                            >
                              继续补充事件描述
                            </button>
                            <button
                              type="button"
                              onClick={handleSwitchToPasteText}
                              className="px-2.5 py-1.5 rounded bg-white/70 hover:bg-white border border-current/20 font-medium text-[11px] cursor-pointer whitespace-nowrap"
                            >
                              清空重新输入
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={handleSwitchToPasteText}
                              className="px-2.5 py-1.5 rounded bg-white hover:bg-[#FAF7F0] border border-current/25 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                            >
                              {isFatal
                                ? "清空失效链接并重填"
                                : "清空链接并粘贴正文"}
                            </button>
                            {hasExtraTextWithUrl && (
                              <button
                                type="button"
                                onClick={handleStripUrlsKeepText}
                                className="px-2.5 py-1.5 rounded bg-[#5C2B1D] hover:bg-[#3E1D13] text-white font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                仅移除链接并保留文字
                              </button>
                            )}
                            {canRetry && (
                              <button
                                type="button"
                                onClick={() => triggerAiAnalyze()}
                                className="px-2.5 py-1.5 rounded bg-[#5C2B1D] hover:bg-[#3E1D13] text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>重试采集</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })()}
            </div>

            {/* Form Fields */}
            <div className="flex flex-col gap-3">
              {/* Field 1: Topic Name */}
              <div className="flex flex-col gap-1">
                <label className="text-[13px] font-semibold text-[#2C2218] flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="text-[#C44536] mr-1">*</span>话题名称
                  </span>
                </label>
                <input
                  type="text"
                  value={topicName}
                  onChange={(e) => {
                    setTopicName(e.target.value);
                    markRulesChanged();
                  }}
                  placeholder="例如：陕西省老旧小区供水排查整治"
                  className={`w-full border rounded-md px-3 h-[36px] text-[13px] bg-white focus:outline-none transition-all ${
                    titleHighlight
                      ? "border-[#8C6B39] ring-2 ring-[#8C6B39]/40 bg-amber-50/50 text-[#5C2B1D] font-medium"
                      : "border-[#E2DCCE] focus:border-[#8C6B39] text-[#2C2218]"
                  }`}
                />
              </div>

              {/* Field 2: Start / End Time (调整到关键词组上方) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-[#2C2218] flex items-center justify-between">
                    <span className="flex items-center">
                      <span className="text-[#C44536] mr-1">*</span>开始时间
                    </span>
                  </label>
                  <div
                    className={`relative flex items-center border rounded-md bg-white h-[36px] overflow-hidden transition-all ${
                      timeHighlight
                        ? "border-[#8C6B39] ring-2 ring-[#8C6B39]/40 bg-amber-50/50"
                        : "border-[#E2DCCE] focus-within:border-[#8C6B39]"
                    }`}
                  >
                    <input
                      type="datetime-local"
                      value={startTime.replace(" ", "T").substring(0, 16)}
                      onChange={(e) => {
                        const val = e.target.value
                          ? e.target.value.replace("T", " ") + ":00"
                          : "";
                        setStartTime(val);
                        markRulesChanged();
                      }}
                      className="flex-1 px-2.5 h-full text-[12.5px] font-mono tabular-nums focus:outline-none bg-transparent cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-[#2C2218] flex items-center justify-between">
                    <span className="flex items-center">
                      <span className="text-[#C44536] mr-1">*</span>结束时间
                    </span>
                  </label>
                  <div
                    className={`relative flex items-center border rounded-md bg-white h-[36px] overflow-hidden transition-all ${
                      timeHighlight
                        ? "border-[#8C6B39] ring-2 ring-[#8C6B39]/40 bg-amber-50/50"
                        : "border-[#E2DCCE] focus-within:border-[#8C6B39]"
                    }`}
                  >
                    <input
                      type="datetime-local"
                      max={maxAllowedEndTimeInfo.localInput}
                      value={endTime.replace(" ", "T").substring(0, 16)}
                      onChange={(e) => {
                        const rawVal = e.target.value
                          ? e.target.value.replace("T", " ") + ":59"
                          : "";
                        if (rawVal && rawVal > maxAllowedEndTimeInfo.full) {
                          setEndTime(maxAllowedEndTimeInfo.full);
                          setFormFeedback({
                            kind: "error",
                            message: `结束时间不可超过未来3天（最晚 ${maxAllowedEndTimeInfo.full}）`,
                          });
                        } else {
                          setEndTime(rawVal);
                        }
                        markRulesChanged();
                      }}
                      className="flex-1 px-2.5 h-full text-[12.5px] font-mono tabular-nums focus:outline-none bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Field 3: Keywords Rule Builder (支持「关键词组」和「主副关键词输入」两种模式切换) */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-[13px] font-semibold text-[#2C2218] flex items-center gap-1.5">
                    <span className="text-[#C44536] mr-0.5">*</span>
                    <span>关键词组</span>
                  </label>

                  {/* 输入模式切换：多行输入 / 主副词组合输入 */}
                  <div
                    className="inline-flex items-center rounded-md border border-[#E2DCCE] bg-[#FAF7F0] p-0.5 text-[11.5px]"
                    role="tablist"
                    aria-label="关键词输入模式"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={keywordInputMode === "group"}
                      onClick={() => setKeywordInputMode("group")}
                      className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                        keywordInputMode === "group"
                          ? "bg-[#593E1A] text-white font-semibold shadow-2xs"
                          : "text-[#593E1A] hover:bg-white/70 font-medium"
                      }`}
                    >
                      多行输入
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={keywordInputMode === "primary-secondary"}
                      onClick={() => setKeywordInputMode("primary-secondary")}
                      className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                        keywordInputMode === "primary-secondary"
                          ? "bg-[#593E1A] text-white font-semibold shadow-2xs"
                          : "text-[#593E1A] hover:bg-white/70 font-medium"
                      }`}
                    >
                      主副词组合输入
                    </button>
                  </div>
                </div>

                <div
                  className={`rounded-md transition-all ${
                    keywordsHighlight
                      ? "p-1 ring-2 ring-[#8C6B39]/40 bg-amber-50/40"
                      : ""
                  }`}
                >
                  {keywordInputMode === "group" ? (
                    <div className="flex flex-col gap-2">
                      <textarea
                        rows={3}
                        value={keywordInput}
                        onChange={(e) => setKeywordInput(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                            e.preventDefault();
                            handleAddKeyword();
                          }
                        }}
                        placeholder={"支持多行关键词组输入，每行一组，同组词之间用空格隔开，例如：\n高校 后勤 整改\n校园 食堂 卫生"}
                        className="w-full border border-[#E2DCCE] focus:border-[#8C6B39] rounded-md px-3 py-2 text-[12.5px] leading-relaxed text-[#2C2218] placeholder:text-gray-400 bg-white focus:outline-none resize-y min-h-[72px] transition-colors"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#2C2218] flex items-center gap-1.5">
                          <span>关键词</span>
                          <span className="ml-0.5 font-mono text-[11px] font-normal text-gray-400">
                            ({keywords.length})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddKeyword()}
                          disabled={!keywordInput.trim()}
                          className="h-[30px] px-3.5 rounded-md bg-[#8C6B39] hover:bg-[#72542B] disabled:bg-[#C8BCAA] disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>添加至词组</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <span className="text-[11.5px] font-medium text-gray-600">
                            主关键词
                          </span>
                          <textarea
                            rows={3}
                            value={primaryKeywordInput}
                            onChange={(e) => setPrimaryKeywordInput(e.target.value)}
                            onKeyDown={(e) => {
                              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                                e.preventDefault();
                                handleAddPrimarySecondaryKeywords();
                              }
                            }}
                            placeholder="请输入主关键词，支持多行输入"
                            className="w-full border border-[#E2DCCE] focus:border-[#8C6B39] rounded-md px-3 py-2 text-[12.5px] leading-relaxed text-[#2C2218] placeholder:text-gray-400 bg-white focus:outline-none resize-y min-h-[72px] transition-colors"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[11.5px] font-medium text-gray-600">
                            副关键词
                          </span>
                          <textarea
                            rows={3}
                            value={secondaryKeywordInput}
                            onChange={(e) => setSecondaryKeywordInput(e.target.value)}
                            onKeyDown={(e) => {
                              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                                e.preventDefault();
                                handleAddPrimarySecondaryKeywords();
                              }
                            }}
                            placeholder="请输入副关键词，支持多行输入"
                            className="w-full border border-[#E2DCCE] focus:border-[#8C6B39] rounded-md px-3 py-2 text-[12.5px] leading-relaxed text-[#2C2218] placeholder:text-gray-400 bg-white focus:outline-none resize-y min-h-[72px] transition-colors"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#2C2218] flex items-center gap-1.5">
                          <span>关键词</span>
                          <span className="ml-0.5 font-mono text-[11px] font-normal text-gray-400">
                            ({keywords.length})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={handleAddPrimarySecondaryKeywords}
                          disabled={
                            primaryKeywordTerms.length === 0 ||
                            secondaryKeywordTerms.length === 0
                          }
                          className="h-[30px] px-3.5 rounded-md bg-[#8C6B39] hover:bg-[#72542B] disabled:bg-[#C8BCAA] disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>
                            {primaryKeywordTerms.length > 0 && secondaryKeywordTerms.length > 0
                              ? `组合添加 (${primaryKeywordTerms.length * secondaryKeywordTerms.length} 组)`
                              : "组合添加"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 基础关键词列表 */}
                {keywords.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    {keywords.map((kw, idx) => {
                      const isPreviewSelected =
                        hasMatchedData && previewTargetKeywords.includes(kw);
                      return (
                        <div
                          key={`kw-row-${idx}`}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            ref={(el) => {
                              keywordInputRefs.current[idx] = el;
                            }}
                            type="text"
                            value={kw}
                            onFocus={() => {
                              inlineEditOriginRef.current[idx] = kw;
                            }}
                            onChange={(e) =>
                              handleInlineChangeKeyword(idx, e.target.value)
                            }
                            onBlur={() => handleCommitInlineKeyword(idx)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                e.currentTarget.blur();
                              }
                            }}
                            placeholder="输入关键词组，空格表「且」"
                            className={`flex-1 min-w-0 border rounded-md px-3 h-[34px] text-[12.5px] font-medium focus:outline-none transition-colors ${
                              isPreviewSelected
                                ? "bg-[#FDFCFA] border-[#D8CBB8] text-[#2C2218] ring-1 ring-[#8C6B39]/10"
                                : "bg-[#FDFDFC] border-[#ECE9E3] focus:border-[#C9B69A] text-[#2C2218]"
                            }`}
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = kw.trim();
                                if (!trimmed) return;
                                setPreviewTargetKeywords([trimmed]);
                                setHasMatchedData(true);
                                runDataMatch(
                                  [trimmed],
                                  excludeKeywords,
                                  excludedPlatforms,
                                  [trimmed],
                                  false
                                );
                              }}
                              className={`p-1.5 rounded border cursor-pointer transition-colors ${
                                isPreviewSelected && previewTargetKeywords.length === 1
                                  ? "bg-[#593E1A] border-[#593E1A] text-white"
                                  : "bg-[#FAF6EE] border-[#EADFCB] text-[#8C6B39] hover:text-[#593E1A] hover:bg-[#F3E9D6]"
                              }`}
                              aria-label={`预览关键词组 ${kw} 数据`}
                              title="预览该组关键词数据"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveKeywordAtIndex(idx)}
                              className="p-1.5 rounded border bg-[#FAF6EE] border-[#EADFCB] text-[#8C6B39] hover:text-[#C44536] hover:bg-red-50 hover:border-red-200 cursor-pointer transition-colors"
                              aria-label={`删除关键词组 ${kw}`}
                              title="删除"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Exclude Keywords */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-[#2C2218] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <span>排除关键字</span>
                    <span className="ml-0.5 font-mono text-[11px] font-normal text-gray-400">
                      ({excludeKeywords.length})
                    </span>
                  </span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={excludeInput}
                    onChange={(e) => setExcludeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddExcludeKeyword();
                      }
                    }}
                    onBlur={() => {
                      if (excludeInput.trim()) {
                        handleAddExcludeKeyword();
                      }
                    }}
                    placeholder="输入排除关键词后按回车确认，支持空格批量输入，如：营销广告 加盟 刷单"
                    className="flex-1 border border-[#E2DCCE] focus:border-[#8C6B39] rounded-md px-3 h-[36px] text-[13px] bg-white focus:outline-none transition-colors"
                  />
                </div>
                {excludeKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {excludeKeywords.map((ex) => (
                      <span
                        key={ex}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50/70 border border-red-200/80 text-xs font-medium text-[#A3372A]"
                      >
                        <span>{ex}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExcludeKeyword(ex)}
                          className="text-red-400 hover:text-red-700 cursor-pointer"
                          aria-label={`移除排除词 ${ex}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Exclude Platforms */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-[#2C2218] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <span>排除平台</span>
                    <span className="ml-0.5 font-mono text-[11px] font-normal text-gray-400">
                      ({excludedPlatforms.length})
                    </span>
                  </span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={platformInput}
                    onChange={(e) => setPlatformInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddExcludePlatform();
                      }
                    }}
                    onBlur={() => {
                      if (platformInput.trim()) {
                        handleAddExcludePlatform();
                      }
                    }}
                    placeholder="输入来源网站或平台后按回车确认，支持空格批量输入，如：抖音 快手 懂车帝 贴吧"
                    className="flex-1 border border-[#E2DCCE] focus:border-[#8C6B39] rounded-md px-3 h-[36px] text-[13px] bg-white focus:outline-none transition-colors"
                  />
                </div>
                {excludedPlatforms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {excludedPlatforms.map((plat) => (
                      <span
                        key={plat}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAF7F0] border border-[#D9C6A3] text-xs font-medium text-[#5C2B1D]"
                      >
                        <span>{plat}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExcludePlatform(plat)}
                          className="text-[#8C6B39] hover:text-[#C44536] cursor-pointer"
                          aria-label={`移除排除平台 ${plat}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 额外配置插槽（MT 管理端：机构编辑、数据裂变、定时汇总） */}
              {extraConfigSlot}
            </div>
          </div>

          {/* Column 1 Sticky Footer */}
          <div className="px-4 py-2.5 border-t border-[#ECE6DB] bg-[#FCFBF8] flex items-center justify-end gap-3 shrink-0">
            {hidePreview ? (
              <>
                <button
                  type="button"
                  onClick={onBack}
                  className="bg-white hover:bg-[#FAF7F0] text-gray-700 border border-[#E2DCCE] text-[13px] font-medium px-4 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={keywords.length === 0}
                  onClick={() => handleSubmitTopic()}
                  className={`text-[13px] font-semibold px-4 py-1.5 rounded-md flex items-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap ${
                    keywords.length === 0
                      ? "bg-[#C8BCAA] text-white cursor-not-allowed"
                      : "bg-[#593E1A] hover:bg-[#342411] text-white cursor-pointer"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{submitButtonLabel}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={keywords.length === 0 && topicKeywords.length === 0 && !hasDraftKeywords}
                onClick={handleMatchDataClick}
                title={
                  keywords.length === 0 && topicKeywords.length === 0 && !hasDraftKeywords
                    ? "请先输入至少 1 组关键词"
                    : "按当前关键词规则在右侧预览命中信息"
                }
                className={`text-[13px] font-semibold px-4 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  keywords.length === 0 && topicKeywords.length === 0 && !hasDraftKeywords
                    ? "bg-[#C8BCAA] text-white cursor-not-allowed"
                    : hasMatchedData && previewDirty
                      ? "bg-[#8C6B39] hover:bg-[#72542B] text-white cursor-pointer shadow-2xs ring-2 ring-amber-300/60"
                      : "bg-[#593E1A] hover:bg-[#342411] text-white cursor-pointer shadow-2xs"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>匹配数据</span>
              </button>
            )}
          </div>
        </section>

        {/* ================= COLUMN 2: 数据预览（非精简模式常驻） ================= */}
        {!hidePreview && (
        <section className="xl:col-span-5 bg-white flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between bg-white gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-[14.5px] text-[#2C2218]">数据预览</h2>
            </div>
          </div>

          <div className="flex-1 min-h-0 p-3.5 flex flex-col gap-2.5 overflow-hidden">
            {!hasMatchedData ? (
              renderEmptyPuppyState("抱歉！暂无数据...")
              ) : (
                <>
                  {/* 顶行紧凑传统下拉筛选栏（不占大面积区域） */}
                  <div className="bg-[#FAF7F0] border border-[#ECE6DB] rounded-md px-2.5 py-2 flex items-center justify-between gap-2 flex-wrap shrink-0">
                    <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
                      {/* 信息调性下拉 */}
                      <select
                        value={previewTonalFilter}
                        onChange={(e) =>
                          setPreviewTonalFilter(
                            e.target.value as
                              | "all"
                              | "positive"
                              | "neutral"
                              | "negative"
                          )
                        }
                        aria-label="信息调性筛选"
                        className="h-7 px-2 rounded border border-[#DED6C6] bg-white text-xs text-[#2C2218] focus:outline-none focus:border-[#8C6B39] cursor-pointer"
                      >
                        <option value="all">
                          信息调性 ({previewStats.total})
                        </option>
                        <option value="positive">
                          正面 ({previewStats.positive})
                        </option>
                        <option value="neutral">
                          中性 ({previewStats.neutral})
                        </option>
                        <option value="negative">
                          负面 ({previewStats.negative})
                        </option>
                      </select>

                      {/* 平台来源下拉 */}
                      <select
                        value={previewPlatformFilter}
                        onChange={(e) =>
                          setPreviewPlatformFilter(e.target.value)
                        }
                        aria-label="平台来源筛选"
                        className="h-7 px-2 rounded border border-[#DED6C6] bg-white text-xs text-[#2C2218] focus:outline-none focus:border-[#8C6B39] cursor-pointer"
                      >
                        <option value="all">全部平台</option>
                        {SYSTEM_PLATFORMS.map((p) => {
                          const count = previewStats.platformCounts[p.label] || 0;
                          return (
                            <option key={p.key} value={p.label}>
                              {p.label} ({count})
                            </option>
                          );
                        })}
                      </select>

                      {/* 排序方式平铺切换（默认选中发布时间倒序） */}
                      <div
                        className="inline-flex items-center rounded border border-[#DED6C6] bg-[#FAF7F0] p-0.5 text-xs shrink-0"
                        role="group"
                        aria-label="排序方式"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewSortOrder("desc")}
                          className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                            previewSortOrder === "desc"
                              ? "bg-[#5C3B1E] text-white font-semibold shadow-3xs"
                              : "text-[#593E1A] hover:bg-white/70"
                          }`}
                        >
                          发布时间倒序
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewSortOrder("asc")}
                          className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                            previewSortOrder === "asc"
                              ? "bg-[#5C3B1E] text-white font-semibold shadow-3xs"
                              : "text-[#593E1A] hover:bg-white/70"
                          }`}
                        >
                          发布时间正序
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {(previewTonalFilter !== "all" ||
                        previewPlatformFilter !== "all") && (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewTonalFilter("all");
                            setPreviewPlatformFilter("all");
                          }}
                          className="text-[11px] text-[#8C6B39] hover:text-[#5C2B1D] font-medium cursor-pointer shrink-0"
                        >
                          重置
                        </button>
                      )}
                      <span className="text-[13.5px] text-gray-600 whitespace-nowrap flex items-baseline gap-1">
                        <span>总量:</span>
                        <strong className="font-mono tabular-nums text-[19px] text-[#C44536] font-extrabold leading-none">
                          {previewStats.total.toLocaleString()}
                        </strong>
                        <span>条</span>
                      </span>
                    </div>
                  </div>

                  {/* Matched Article Feed (Fills full remaining height of Column 2 with zero bottom gap) */}
                  <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto pr-0.5">
                    {filteredPreviewArticles.length === 0 ? (
                      renderEmptyPuppyState(
                        matchedArticles.length === 0
                          ? "未查询到数据"
                          : "当前筛选条件下未查询到数据"
                      )
                    ) : (
                      filteredPreviewArticles.map((art) => {
                        const platLabel = normalizePlatformLabel(art.sourceTag);
                        const articleHref =
                          art.originalUrl ||
                          art.url ||
                          `https://www.baidu.com/s?wd=${encodeURIComponent(
                            art.title
                          )}`;

                        return (
                          <article
                            key={art.id}
                            className="border border-[#E2DCCE] hover:border-[#8C6B39] rounded-lg p-3 transition-colors flex items-start gap-2.5 shrink-0 bg-white hover:bg-[#FAF9F5] shadow-3xs"
                          >
                            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                              <div className="text-[12.5px] font-bold text-[#2C2218] leading-snug flex items-start gap-1.5">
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
                                  onClick={(e) => e.stopPropagation()}
                                  title="点击在新标签页打开原文"
                                  className="hover:text-[#8C6B39] hover:underline inline-flex items-center gap-1 group cursor-pointer min-w-0"
                                >
                                  <span className="break-words">
                                    {renderHighlightedPreviewText(
                                      art.title.replace(/#[^#\s]{2,20}#/g, "").trim()
                                    )}
                                  </span>
                                  <ExternalLink className="w-3 h-3 text-gray-400 group-hover:text-[#8C6B39] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </a>
                              </div>

                              <p className="text-[11.5px] text-gray-500 leading-relaxed line-clamp-2">
                                {renderHighlightedPreviewText(art.snippet)}
                              </p>

                              <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="px-1.5 py-0.5 rounded bg-[#FAF7F0] border border-[#ECE6DB] text-[#6A471C] font-medium shrink-0">
                                    {platLabel}
                                  </span>
                                  <span className="text-gray-400 truncate">
                                    {art.publisher}
                                  </span>
                                </div>
                                <span className="font-mono tabular-nums text-gray-400 shrink-0">
                                  {art.timestamp.slice(5, 16)}
                                </span>
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>

          {/* Column 2 Sticky Footer: 匹配话题（点击后右侧填充关键字匹配话题 & 数据匹配话题） */}
          <div className="px-4 py-2.5 border-t border-[#ECE6DB] bg-[#FCFBF8] flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              disabled={!hasMatchedData || keywords.length === 0}
              onClick={handleMatchTopics}
              title={
                !hasMatchedData
                  ? "请先点击左侧「匹配数据」后再匹配话题"
                  : "从预览数据中匹配相关话题与相似话题"
              }
              className={`text-[13px] font-semibold px-4 py-1.5 rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                !hasMatchedData || keywords.length === 0
                  ? "bg-[#C8BCAA] text-white cursor-not-allowed"
                  : "bg-[#8C6B39] hover:bg-[#72542B] text-white cursor-pointer shadow-2xs"
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              <span>匹配话题</span>
            </button>
          </div>
        </section>
        )}

        {/* ================= COLUMN 3: 关键字匹配话题 & 数据匹配话题（非精简模式常驻） ================= */}
        {!hidePreview && (
        <section className="xl:col-span-3 bg-white flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 p-3.5 flex flex-col gap-4 overflow-y-auto">
            {/* 上半部分：关键词匹配话题 */}
            <div className="flex flex-col gap-2 shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-[14px] text-[#2C2218]">
                  关键词匹配话题
                </h2>
                {hasMatchedTopics && (
                  <span className="font-mono text-[11.5px] text-gray-400">
                    ({linkedTopicTags.length})
                  </span>
                )}
              </div>
              {!hasMatchedTopics ? (
                renderEmptyPuppyState("抱歉！暂无数据...", true)
              ) : linkedTopicTags.length === 0 ? (
                renderEmptyPuppyState("抱歉！暂无数据...", true)
              ) : (
                <div className="flex flex-col gap-1.5">
                  {linkedTopicTags.map((tag) => {
                    const displayTag = tag.endsWith("#") ? tag : `${tag}#`;
                    return (
                      <div
                        key={`linked-${tag}`}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#F8F6F1] border border-[#ECE6DB] hover:border-[#C9B69A] text-[12px] transition-colors"
                      >
                        <a
                          href={buildPlatformTopicUrl(tag)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2C2218] hover:text-[#8C6B39] hover:underline font-medium truncate flex-1 min-w-0 cursor-pointer"
                          title={`点击前往对应平台查看：${displayTag}`}
                        >
                          {displayTag}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveLinkedTag(tag)}
                          className="text-[#C44536] hover:bg-red-50 rounded-full p-0.5 shrink-0 cursor-pointer transition-colors"
                          title="删除（删除后退回下方数据匹配话题）"
                          aria-label={`删除关键词匹配话题 ${displayTag}`}
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 下半部分：数据匹配话题（与上方共享同一滚动容器，支持点击话题跳转对应平台） */}
            <div className="flex flex-col gap-2 pt-3 border-t border-[#F1ECE2] shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-[14px] text-[#2C2218]">
                  数据匹配话题
                </h2>
                {hasMatchedTopics && (
                  <span className="font-mono text-[11.5px] text-gray-400">
                    ({extractedTopicTags.length})
                  </span>
                )}
              </div>
              {!hasMatchedTopics ? (
                renderEmptyPuppyState("抱歉！暂无数据...", true)
              ) : extractedTopicTags.length === 0 ? (
                renderEmptyPuppyState("抱歉！暂无数据...", true)
              ) : (
                <div className="flex flex-col gap-1.5">
                  {extractedTopicTags.map((tag) => {
                    const displayTag = tag.endsWith("#") ? tag : `${tag}#`;
                    return (
                      <div
                        key={`extracted-${tag}`}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#FAF9F6] border border-[#EFECE6] hover:border-[#D8CBB8] text-[12px] transition-colors"
                      >
                        <a
                          href={buildPlatformTopicUrl(tag)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2C2218] hover:text-[#8C6B39] hover:underline truncate flex-1 min-w-0 cursor-pointer"
                          title={`点击前往对应平台查看：${displayTag}`}
                        >
                          {displayTag}
                        </a>
                        <div className="flex items-center gap-2 shrink-0 text-[11.5px] font-medium">
                          <button
                            type="button"
                            onClick={() => handleAddExtractedToLinked(tag)}
                            className="text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                          >
                            添加
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveExtractedTag(tag)}
                            className="text-[#C44536] hover:text-[#A33224] cursor-pointer"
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

          {/* Column 3 Sticky Footer: 取消、创建话题/开始汇总 */}
          <div className="px-4 py-2.5 border-t border-[#ECE6DB] bg-[#FCFBF8] flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="bg-white hover:bg-[#FAF7F0] text-gray-700 border border-[#E2DCCE] text-[13px] font-medium px-3.5 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              取消
            </button>
            <button
              type="button"
              disabled={keywords.length === 0}
              onClick={() => handleSubmitTopic()}
              className={`text-[13px] font-semibold px-4 py-1.5 rounded-md flex items-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap ${
                keywords.length === 0
                  ? "bg-[#C8BCAA] text-white cursor-not-allowed"
                  : "bg-[#593E1A] hover:bg-[#342411] text-white cursor-pointer"
              }`}
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>{submitButtonLabel}</span>
            </button>
          </div>
        </section>
        )}
      </div>
    </div>
  );
};
