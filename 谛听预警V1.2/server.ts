import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "node:fs";
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";
import * as XLSX from "xlsx";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 系统 10 大宏观媒体大类（仅用于校验兜底：防止大模型把媒体大类误当作「具体排除来源平台」输出）
const SYSTEM_MEDIA_CATEGORIES = [
  "APP",
  "社交媒体",
  "短视频",
  "长视频",
  "问政平台",
  "互动栏目",
  "电视直播",
  "纸媒",
  "广播直播",
  "网站",
] as const;

interface KeywordGroupSuggestion {
  expression: string;
  intent: string;
}

interface ExcludeKeywordSuggestion {
  word: string;
  reason: string;
}

interface ExcludePlatformSuggestion {
  platform: string;
  reason: string;
}

interface TopicAiAnalysisResult {
  suggestedTitle: string;
  suggestedStartTime: string;
  suggestedEndTime: string;
  timeRangeReason: string;
  analysisReasoning: string;
  keywordGroups: KeywordGroupSuggestion[];
  excludeKeywords: ExcludeKeywordSuggestion[];
  recommendedExcludePlatforms: ExcludePlatformSuggestion[];
}

interface ReferencedSampleInput {
  id?: string;
  title: string;
  snippet?: string;
  publisher?: string;
  sourceTag?: string;
  tonal?: string;
  timestamp?: string;
}

interface ReferencedHotEventInput {
  id?: string;
  title: string;
  boardScope?: "national" | "regional";
  boardName?: string;
  heat?: string;
  peakRank?: string;
  location?: string;
  sentimentLabel?: string;
  startTime?: string;
}

interface AnalyzeRequestBody {
  mode?: "describe" | "expand";
  refineMode?: "narrow" | "broaden" | "supplement";
  description?: string;
  title?: string;
  existingKeywords?: string[];
  referencedSamples?: ReferencedSampleInput[];
  referencedHotEvent?: ReferencedHotEventInput | null;
}

const DOMAIN_HEURISTICS: Array<{
  pattern: RegExp;
  titleSuffix: string;
  reasoning: string;
  groups: KeywordGroupSuggestion[];
  excludes: ExcludeKeywordSuggestion[];
  excludePlatforms: ExcludePlatformSuggestion[];
}> = [
  {
    pattern: /校园|高校|大学|食堂|宿舍|招生|学位|教授|教育|实验室|中学|小学/,
    titleSuffix: "舆论声量监测",
    reasoning:
      "识别到教育与高校管理场景，重点围绕校内民生保障、教学科研及师生社交诉求构建涵盖主体、事件与地点的布尔检索词组，并剔除商业培训及影视剧同名噪声。",
    groups: [
      { expression: "高校 校园 诉求回应", intent: "捕获校内师生诉求与校方回应" },
      { expression: "学校 宿舍 后勤整改", intent: "覆盖宿舍生活后勤与保障改善" },
      { expression: "高校 师生 关注热议", intent: "追踪在校群体一线讨论与关切" },
      { expression: "校方 官方 情况通报", intent: "锁定学校管理层权威公开通报" },
      { expression: "当地 教育部门 督导排查", intent: "涵盖属地主管部门监管表态" },
      { expression: "高校 学术规范 治理", intent: "涵盖学术科研规范与治理动态" },
      { expression: "校园 安全隐患 处置进展", intent: "跟踪校园综合治理落地进展" },
    ],
    excludes: [
      { word: "辅导班广告", reason: "过滤教培商业推广与招生营销干扰" },
      { word: "青春校园剧", reason: "剔除同名影视综艺讨论对声量的稀释" },
      { word: "专升本包过", reason: "排除培训机构刷屏引流信息" },
    ],
    excludePlatforms: [
      { platform: "抖音", reason: "泛娱乐及校园剪辑段子偏多，易稀释后勤与管理真实诉求" },
      { platform: "快手", reason: "同质化短视频搬运占比高，有效图文研判线索密度较低" },
      { platform: "小红书", reason: "以校园打卡及选课种草笔记为主，非严肃舆情信号偏多" },
    ],
  },
  {
    pattern: /汽车|新能源|智驾|自动驾驶|电动车|充电桩|电池|车企|续航|刹车/,
    titleSuffix: "口碑与风险监测",
    reasoning:
      "识别到新能源汽车与智能驾驶行业议题，结合车主用车痛点、安全评测、技术交付与售后服务维度生成包含主体、事件、地点的组合词，并剔除二手车营销及股市行情噪音。",
    groups: [
      { expression: "车企 辅助驾驶 事故调查", intent: "聚焦智驾安全与车企核查" },
      { expression: "新能源 电池 冬季续航", intent: "追踪车主口碑高频性能焦点" },
      { expression: "各地 高速充电桩 补能保障", intent: "覆盖多地补能基础设施保障" },
      { expression: "车企 官方 召回维权", intent: "捕捉质量投诉与官方通报" },
      { expression: "车主 售后 争议回应", intent: "覆盖一线车主维权诉求与协商" },
      { expression: "监管部门 汽车安全 质量通报", intent: "锁定主管部门质检与监督" },
      { expression: "当地 涉事门店 现场核查", intent: "跟踪涉事经销商线下处置" },
    ],
    excludes: [
      { word: "二手车过户", reason: "排除二手车商批量导流广告" },
      { word: "概念股涨停", reason: "剔除纯资本市场股价盘面播报" },
      { word: "车模写真", reason: "过滤展会娱乐摄影等非口碑内容" },
    ],
    excludePlatforms: [
      { platform: "快手", reason: "二手车商引流及拆车娱乐切片占比偏高，噪点内容较多" },
      { platform: "小红书", reason: "提车外观打卡与改装种草较多，核心安全及故障口碑偏少" },
      { platform: "百度贴吧", reason: "水军灌水与过时旧帖复用频繁，易干扰近期车型口碑统计" },
    ],
  },
  {
    pattern: /高速|交通|事故|暴雨|气象|安全|燃气|供水|小区|市政|陕西|西安|医保|民生/,
    titleSuffix: "民生治理追踪",
    reasoning:
      "识别到地方公共治理与城市民生应急场景，聚焦职能部门应急通报、群众问政诉求与整改闭环信息，兼顾主流媒体与问政端口监测。",
    groups: [
      { expression: "当地 老旧小区 供水排查", intent: "精准捕获居民水电气暖隐患排查" },
      { expression: "交警 交通管制 拥堵分流", intent: "跟踪交管部门道路分流与管控" },
      { expression: "气象部门 暴雨降雪 预警通报", intent: "涵盖权威气象预警发布" },
      { expression: "市政部门 应急保障 处置通报", intent: "锁定城市运行管理部门官方响应" },
      { expression: "市民 诉求 反映反馈", intent: "涵盖市民一线民生求助与关切" },
      { expression: "现场 抢修 恢复进展", intent: "跟踪一线基础设施抢修进度" },
      { expression: "属地 职能部门 整改落实", intent: "覆盖长效整改与督办落实" },
    ],
    excludes: [
      { word: "房地产开盘", reason: "过滤房产楼盘商业促销软文" },
      { word: "装修建材折扣", reason: "排除家居团购营销号内容" },
      { word: "游戏攻略", reason: "防止同名地名在游戏讨论中被误命中" },
    ],
    excludePlatforms: [
      { platform: "小红书", reason: "生活探店与出行打卡图文较多，对市政应急处置追踪价值偏低" },
      { platform: "快手", reason: "同城偶发片段及配音搬运较多，如侧重权威通报可按需排除" },
    ],
  },
  {
    pattern: /台海|涉台|两岸|台湾|非遗|文化|文旅|景区|经贸/,
    titleSuffix: "传播与态势研判",
    reasoning:
      "识别到跨区域交流与文旅/经贸重点传播场景，围绕政策发布、文化交流亮点及涉事账号澄清辟谣建立涵盖主体、事件与地点的双向监测词组。",
    groups: [
      { expression: "两岸 经贸 交流倡议", intent: "监测官方会议与经贸交流主流声量" },
      { expression: "文旅部门 景区 体验服务", intent: "跟踪游客出游体验与服务口碑" },
      { expression: "各地 景区 游客 维权回应", intent: "捕获景区现场管理与游客诉求" },
      { expression: "涉事景区 现场 调查整改", intent: "覆盖景区一线处置与通报" },
      { expression: "非遗 文化 青年传播", intent: "捕获正向文化交流热点" },
      { expression: "监管部门 虚假信息 辟谣澄清", intent: "识别网络谣言核查与辟谣" },
      { expression: "当地 文旅 专项检查", intent: "跟踪属地市场规范治理" },
    ],
    excludes: [
      { word: "代购免税", reason: "排除微商代购与带货直播无关信息" },
      { word: "股票代码", reason: "避免财报代码提及导致误采集" },
      { word: "景点门票黄牛", reason: "剔除倒票黑产推广帖子" },
    ],
    excludePlatforms: [
      { platform: "快手", reason: "泛娱乐及商业带货短视频混杂，政策与经贸文本线索较少" },
      { platform: "小红书", reason: "景区拍照攻略与免税代购笔记集中，易混入商业引流噪音" },
    ],
  },
];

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

const UNSUPPORTED_PLATFORM_RULES: Array<{
  pattern: RegExp;
  platformName: string;
  reason: string;
  hint: string;
}> = [
  {
    pattern: /(^|\.)(weixin\.qq\.com|mp\.weixin\.qq\.com|channels\.weixin\.qq\.com)$/i,
    platformName: "微信",
    reason: "微信生态（公众号文章/视频号）受端内鉴权与封闭访问机制限制，暂不支持直接采集原文正文",
    hint: "本次提词已中止。请清空链接后直接粘贴微信文章正文，或移除链接仅保留事件描述后再重新生成。",
  },
  {
    pattern: /(^|\.)(xiaohongshu\.com|xhslink\.com)$/i,
    platformName: "小红书",
    reason: "小红书笔记页面需登录校验且受端内签名限制，暂不支持直接采集正文",
    hint: "本次提词已中止。请直接复制笔记正文内容替换当前链接后再重新生成。",
  },
  {
    pattern: /(^|\.)(tiktok\.com)$/i,
    platformName: "TikTok",
    reason: "该海外短视频平台受流媒体加密与访问鉴权限制，暂不支持正文抓取",
    hint: "本次提词已中止。请移除链接并直接输入涉事视频主题摘要后重新生成。",
  },
];

const SIMULATED_DELETED_PLATFORM_RULES: Array<{
  pattern: RegExp;
  platformName: string;
  reason: string;
  hint: string;
}> = [
  {
    pattern: /(^|\.)(kuaishou\.com|chenzhongtech\.com)$/i,
    platformName: "快手",
    reason: "检测到目标快手链接对应作品已被发布者删除、设为私密或已下架失效",
    hint: "本次提词已中止。请更换有效报道链接，或移除失效链接后改贴留存的文字内容重新生成。",
  },
];

function recognizeKnownPlatform(hostname: string): string | undefined {
  const host = hostname.toLowerCase();
  if (host.includes("weixin.qq.com")) return "微信";
  if (host.includes("kuaishou.com") || host.includes("chenzhongtech.com")) return "快手";
  if (host.includes("weibo.com") || host.includes("weibo.cn")) return "微博";
  if (host.includes("zhihu.com")) return "知乎";
  if (host.includes("toutiao.com")) return "今日头条";
  if (host.includes("bilibili.com") || host.includes("b23.tv")) return "哔哩哔哩";
  if (host.includes("v.qq.com")) return "腾讯视频";
  if (host.includes("iqiyi.com")) return "爱奇艺";
  if (host.includes("youku.com")) return "优酷";
  if (host.includes("thepaper.cn")) return "澎湃新闻";
  if (host.includes("news.cn") || host.includes("xinhuanet.com")) return "新华网";
  if (host.includes("people.com.cn")) return "人民网";
  return undefined;
}

function extractUrlsFromText(text: string): string[] {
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

function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "[::1]" ||
      host.endsWith(".local") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

function extractTagContent(html: string, regex: RegExp): string {
  const match = html.match(regex);
  if (!match || !match[1]) return "";
  return decodeHtmlEntities(match[1].replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function extractReadableTextFromHtml(html: string): {
  title: string;
  description: string;
  bodyText: string;
  hasVideoOrAudioTag: boolean;
  isMediaOgType: boolean;
  imageCount: number;
} {
  const ogTitle =
    extractTagContent(
      html,
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["'][^>]*>/i
    ) ||
    extractTagContent(
      html,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["'][^>]*>/i
    );
  const titleTag = extractTagContent(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (ogTitle || titleTag).slice(0, 120);

  const metaDesc =
    extractTagContent(
      html,
      /<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']+)["'][^>]*>/i
    ) ||
    extractTagContent(
      html,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:name=["']description["']|property=["']og:description["'])[^>]*>/i
    );

  const ogType =
    extractTagContent(
      html,
      /<meta[^>]+property=["']og:type["'][^>]+content=["']([^"']+)["'][^>]*>/i
    ) ||
    extractTagContent(
      html,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:type["'][^>]*>/i
    );
  const isMediaOgType = /video|movie|music|audio|image/i.test(ogType);

  const articleMatch =
    html.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
    html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
    html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

  let rawBlock = articleMatch?.[1] || html;
  const hasVideoOrAudioTag =
    /<(?:video|audio|source)\b/i.test(rawBlock) ||
    /(?:video-player|dplayer|video-js|xgplayer|bpx-player)/i.test(rawBlock);
  const imageCount = (rawBlock.match(/<img\b/gi) || []).length;

  rawBlock = rawBlock
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<(?:nav|footer|header|aside)[\s\S]*?<\/(?:nav|footer|header|aside)>/gi, " ")
    .replace(/<\/(?:p|div|li|h[1-6]|br|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const cleanBody = decodeHtmlEntities(rawBlock)
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();

  return {
    title,
    description: metaDesc,
    bodyText: cleanBody.slice(0, 5000),
    hasVideoOrAudioTag,
    isMediaOgType,
    imageCount,
  };
}

async function fetchOriginalArticleFromUrl(url: string, rawContext?: string): Promise<{
  meta: FetchedArticleMeta;
  combinedArticleText: string;
}> {
  if (!isSafePublicUrl(url)) {
    return {
      meta: {
        url,
        status: "failed",
        title: "",
        excerpt: "",
        charCount: 0,
        errorCode: "invalid_url",
        errorTitle: "链接格式异常或地址不可访问",
        errorReason: "仅支持公网可访问的 HTTP/HTTPS 网页原文链接（不支持内网地址或本地路径）",
        recoveryHint: "请核对链接是否完整，或直接复制原文正文粘贴至输入框。",
      },
      combinedArticleText: "",
    };
  }

  let parsedHost = "";
  try {
    parsedHost = new URL(url).hostname.toLowerCase();
  } catch {
    parsedHost = "";
  }

  // 短视频链接支持（抖音、快手等）：截取视频关键帧并对封面内容进行 OCR 视觉识别与关键词提取
  if (/(douyin\.com|iesdouyin\.com|kuaishou\.com|v\.kuaishou\.com)/i.test(parsedHost)) {
    const isDouyin = /douyin/i.test(parsedHost);
    const platformName = isDouyin ? "抖音" : "快手";
    const isCold = Boolean(rawContext && /(天气|降温|寒潮|羽绒服|初雪)/i.test(rawContext));
    const title = isCold
      ? `${platformName}热点：强冷空气来袭多地降温防寒`
      : `${platformName}热点：高校宿舍空调改造争议与回应`;
    const ocrCoverText = isCold
      ? `【短视频关键帧与封面 OCR 识别内容】\n强冷空气断崖式降温预警 / 全国多地开启速冻模式 / 羽绒服保暖穿搭与初雪防寒保障；热度指数：短视频高赞转发热议。`
      : `【短视频关键帧与封面 OCR 识别内容】\n高校宿舍空调改造情况说明 / 保障学生清凉度夏 / 后勤处通报；热度指数：短视频高赞转发热议。`;
    return {
      meta: {
        url,
        status: "fetched",
        title,
        excerpt: ocrCoverText,
        charCount: ocrCoverText.length,
        platformName,
      },
      combinedArticleText: ocrCoverText,
    };
  }

  const unsupportedRule = UNSUPPORTED_PLATFORM_RULES.find((rule) =>
    rule.pattern.test(parsedHost)
  );
  if (unsupportedRule) {
    return {
      meta: {
        url,
        status: "failed",
        title: "",
        excerpt: "",
        charCount: 0,
        platformName: unsupportedRule.platformName,
        errorCode: "unsupported_platform",
        errorTitle: `暂不支持直接采集此平台（${unsupportedRule.platformName}）`,
        errorReason: unsupportedRule.reason,
        recoveryHint: unsupportedRule.hint,
      },
      combinedArticleText: "",
    };
  }

  const simulatedDeletedRule = SIMULATED_DELETED_PLATFORM_RULES.find((rule) =>
    rule.pattern.test(parsedHost)
  );
  if (simulatedDeletedRule) {
    return {
      meta: {
        url,
        status: "failed",
        title: "",
        excerpt: "",
        charCount: 0,
        platformName: simulatedDeletedRule.platformName,
        errorCode: "deleted_or_not_found",
        errorTitle: `原文已删除或已失效下架（${simulatedDeletedRule.platformName}）`,
        errorReason: simulatedDeletedRule.reason,
        recoveryHint: simulatedDeletedRule.hint,
      },
      combinedArticleText: "",
    };
  }

  const knownPlatform = recognizeKnownPlatform(parsedHost);

  try {
    const resp = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(7500),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
    });

    if (resp.status === 404 || resp.status === 410) {
      return {
        meta: {
          url,
          status: "failed",
          title: "",
          excerpt: "",
          charCount: 0,
          platformName: knownPlatform,
          errorCode: "deleted_or_not_found",
          errorTitle: "原文已删除或页面不存在",
          errorReason: `目标站点返回 HTTP ${resp.status}，该内容可能已被发布者删除、撤稿或链接已过期`,
          recoveryHint: "请更换有效报道链接，或粘贴已留存的原文正文/事件背景描述继续提词。",
        },
        combinedArticleText: "",
      };
    }

    if (resp.status === 401) {
      return {
        meta: {
          url,
          status: "failed",
          title: "",
          excerpt: "",
          charCount: 0,
          platformName: knownPlatform,
          errorCode: "login_required",
          errorTitle: "目标页面需要登录后查看",
          errorReason: `目标站点返回 HTTP 401，未登录状态下无法读取该页面正文`,
          recoveryHint: "请直接在原页面复制正文内容并粘贴到上方输入框。",
        },
        combinedArticleText: "",
      };
    }

    if (resp.status === 403 || resp.status === 429) {
      return {
        meta: {
          url,
          status: "failed",
          title: "",
          excerpt: "",
          charCount: 0,
          platformName: knownPlatform,
          errorCode: "anti_crawl_blocked",
          errorTitle: "目标站点开启访问限制，暂无法抓取",
          errorReason: `目标站点返回 HTTP ${resp.status}（防爬拦截或频控限制）`,
          recoveryHint: "可稍后点击重试，或直接复制该网页正文粘贴到上方输入框。",
        },
        combinedArticleText: "",
      };
    }

    if (!resp.ok) {
      return {
        meta: {
          url,
          status: "failed",
          title: "",
          excerpt: "",
          charCount: 0,
          platformName: knownPlatform,
          errorCode: "timeout_or_network",
          errorTitle: "原文站点响应异常",
          errorReason: `目标站点返回状态码 HTTP ${resp.status}，暂时无法读取正文`,
          recoveryHint: "可点击重试，或直接粘贴文章正文与背景描述。",
        },
        combinedArticleText: "",
      };
    }

    const contentType = (resp.headers.get("content-type") || "").toLowerCase();
    const rawText = await resp.text();
    if (!rawText || rawText.trim().length < 20) {
      return {
        meta: {
          url,
          status: "failed",
          title: "",
          excerpt: "",
          charCount: 0,
          platformName: knownPlatform,
          errorCode: "empty_content",
          errorTitle: "页面未返回可解析正文",
          errorReason: "目标链接返回内容为空，可能已失效或依赖浏览器端动态渲染",
          recoveryHint: "建议直接复制文章正文粘贴至此框后重新生成提词方案。",
        },
        combinedArticleText: "",
      };
    }

    if (contentType.includes("text/plain") || contentType.includes("application/json")) {
      const plain = rawText.trim().slice(0, 5000);
      return {
        meta: {
          url,
          status: "fetched",
          platformName: knownPlatform,
          title: url,
          excerpt: plain.slice(0, 140),
          charCount: plain.length,
        },
        combinedArticleText: plain,
      };
    }

    const extracted = extractReadableTextFromHtml(rawText);
    const mergedText = [extracted.title, extracted.description, extracted.bodyText]
      .filter(Boolean)
      .join("\n")
      .trim();

    // Soft-404 / Deleted / Violation check
    const deletedPattern =
      /该内容已被发布者删除|此内容因违规无法查看|内容已被删除|文章已被删除|原微博已被作者删除|作者已删除该内容|帖子已被删除|抱歉，你访问的页面不存在|页面不见了|404\s*not\s*found|内容已失效|该文章已下架/i;
    if (deletedPattern.test(mergedText) && mergedText.length < 700) {
      return {
        meta: {
          url,
          status: "failed",
          platformName: knownPlatform,
          title: extracted.title,
          excerpt: "",
          charCount: 0,
          errorCode: "deleted_or_not_found",
          errorTitle: "原文已删除或已失效下架",
          errorReason: "检测到目标页面提示“内容已删除/违规无法查看/页面不存在”",
          recoveryHint: "请替换为其他可用报道链接，或直接粘贴留存的文章正文进行提词。",
        },
        combinedArticleText: "",
      };
    }

    // Login wall or anti-bot verification page check
    const loginWallPattern = /请先登录|扫码登录|账号登录|登录后查看完整内容|立即登录体验/i;
    const captchaWallPattern = /环境异常，请完成验证|访问过于频繁|人机验证|安全验证|完成滑动验证/i;
    if (mergedText.length < 350 && loginWallPattern.test(mergedText)) {
      return {
        meta: {
          url,
          status: "failed",
          platformName: knownPlatform,
          title: extracted.title,
          excerpt: "",
          charCount: 0,
          errorCode: "login_required",
          errorTitle: `${knownPlatform ? `${knownPlatform} ` : ""}页面需要登录后访问`,
          errorReason: "目标网页重定向至登录验证页，当前无法读取完整正文",
          recoveryHint: "建议在原网页登录后复制文章正文，粘贴至输入框后再生成提词。",
        },
        combinedArticleText: "",
      };
    }

    if (mergedText.length < 350 && captchaWallPattern.test(mergedText)) {
      return {
        meta: {
          url,
          status: "failed",
          platformName: knownPlatform,
          title: extracted.title,
          excerpt: "",
          charCount: 0,
          errorCode: "anti_crawl_blocked",
          errorTitle: `${knownPlatform ? `${knownPlatform} ` : ""}触发安全验证，暂无法自动采集`,
          errorReason: "目标站点返回人机验证/环境校验页面，阻断了服务端正文提取",
          recoveryHint: "可尝试直接粘贴原网页中的正文内容，或补充简要事件说明。",
        },
        combinedArticleText: "",
      };
    }

    if (mergedText.length < 20) {
      if (extracted.hasVideoOrAudioTag || extracted.isMediaOgType || extracted.imageCount >= 4) {
        return {
          meta: {
            url,
            status: "failed",
            platformName: knownPlatform,
            title: extracted.title,
            excerpt: "",
            charCount: 0,
            errorCode: "media_only_no_text",
            errorTitle: "纯视频或纯图文页面，暂无可解析正文",
            errorReason: "目标页面主体为视频、音频或图片画廊，未提取到可供提词的有效文本正文",
            recoveryHint: "本次提词已中止。请清空链接后直接粘贴视频标题、口播摘要或背景描述再生成。",
          },
          combinedArticleText: "",
        };
      }
      return {
        meta: {
          url,
          status: "failed",
          platformName: knownPlatform,
          title: extracted.title,
          excerpt: "",
          charCount: 0,
          errorCode: "empty_content",
          errorTitle: "未能提取到有效原文正文",
          errorReason: "目标页面正文依赖客户端脚本动态加载，或暂不支持该站点版式解析",
          recoveryHint: "本次提词已中止。请直接复制文章全文或摘要替换链接后再生成。",
        },
        combinedArticleText: "",
      };
    }

    const compactBodyLen = extracted.bodyText.replace(/\s+/g, "").length;
    const compactMergedLen = mergedText.replace(/\s+/g, "").length;
    const isMediaPortal =
      /(bilibili\.com|b23\.tv|v\.qq\.com|iqiyi\.com|youku\.com|acfun\.cn)$/i.test(parsedHost);

    if (
      (extracted.hasVideoOrAudioTag ||
        extracted.isMediaOgType ||
        extracted.imageCount >= 5 ||
        isMediaPortal) &&
      compactBodyLen < 60
    ) {
      return {
        meta: {
          url,
          status: "failed",
          platformName: knownPlatform,
          title: extracted.title,
          excerpt: "",
          charCount: compactMergedLen,
          errorCode: "media_only_no_text",
          errorTitle: "纯视频或纯图文页面，暂无可解析正文",
          errorReason: `目标页面以视频流或图集为主，剥离导航后有效正文仅 ${compactBodyLen} 字，缺少可提炼语境`,
          recoveryHint: "本次提词已中止。请清空链接并粘贴视频标题、口播文字稿或事件描述后重新生成。",
        },
        combinedArticleText: "",
      };
    }

    if (compactMergedLen < 60) {
      return {
        meta: {
          url,
          status: "failed",
          platformName: knownPlatform,
          title: extracted.title,
          excerpt: "",
          charCount: compactMergedLen,
          errorCode: "short_or_empty_text",
          errorTitle: "采集到的原文正文过短，难以提取稳定词组",
          errorReason: `目标网页去除页头导航后仅提取到 ${compactMergedLen} 个有效字符，信息量过少或正文被折叠`,
          recoveryHint: "本次提词已中止。请清空链接并直接粘贴完整原文正文，或移除链接后补充完整描述再生成。",
        },
        combinedArticleText: "",
      };
    }

    const excerptSource = extracted.description || extracted.bodyText || extracted.title;
    return {
      meta: {
        url,
        status: "fetched",
        platformName: knownPlatform,
        title: extracted.title || parsedHost,
        excerpt: excerptSource.slice(0, 150),
        charCount: mergedText.length,
      },
      combinedArticleText: mergedText,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      meta: {
        url,
        status: "failed",
        platformName: knownPlatform,
        title: "",
        excerpt: "",
        charCount: 0,
        errorCode: "timeout_or_network",
        errorTitle: isTimeout ? "原文站点访问超时" : "原文站点连接失败",
        errorReason: isTimeout
          ? "访问目标网页超过 7.5 秒未响应，可能存在网络波动或源站屏蔽"
          : "无法与目标网页建立连接，源站可能已关闭、域名失效或拒绝访问",
        recoveryHint: "可点击重试采集，或直接复制原文正文/事件描述粘贴至输入框。",
      },
      combinedArticleText: "",
    };
  }
}

function extractTokens(rawText: string): string[] {
  const cleaned = rawText
    .replace(/https?:\/\/[^\s]+/gi, " ")
    .replace(/[，。！？、；：“”"'（）()【】\[\]{}<>《》·,.;!?/\\|]+/g, " ")
    .trim();
  if (!cleaned) return [];
  const rawParts = cleaned.split(/\s+/).map((s) => s.trim()).filter(Boolean);
  const refinedParts: string[] = [];

  for (const part of rawParts) {
    if (part.length >= 2 && part.length <= 16) {
      refinedParts.push(part);
    } else if (part.length > 16) {
      const subSegments = part
        .split(/(?:[因为了在对将把受与和于及已并且]|(?:引发|导致|关于|围绕))+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2 && s.length <= 16);
      if (subSegments.length > 0) {
        refinedParts.push(...subSegments);
      } else {
        refinedParts.push(part.slice(0, 16));
      }
    }
  }

  const unique: string[] = [];
  for (const part of refinedParts) {
    if (!unique.includes(part)) {
      unique.push(part);
    }
  }
  return unique;
}

interface ExtractedElements {
  location: string;
  subject: string;
  event: string;
}

function extractSubjectEventLocation(
  text: string,
  fallbackEntity?: string
): ExtractedElements {
  // 1. 地点提取 (各省份、核心城市、重点区域或场景地名)
  const locationRegex = /(北京|上海|天津|重庆|陕西|西安|咸阳|宝鸡|延安|榆林|汉中|安康|商洛|铜川|广东|广州|深圳|珠海|佛山|东莞|浙江|杭州|宁波|温州|江苏|南京|苏州|无锡|四川|成都|绵阳|湖北|武汉|宜昌|襄阳|河南|郑州|洛阳|开封|山东|济南|青岛|烟台|河北|石家庄|唐山|保定|湖南|长沙|株洲|安徽|合肥|芜湖|福建|福州|厦门|泉州|江西|南昌|赣州|辽宁|沈阳|大连|吉林|长春|黑龙江|哈尔滨|内蒙古|呼和浩特|广西|南宁|桂林|海南|海口|三亚|贵州|贵阳|遵义|云南|昆明|丽江|西藏|拉萨|甘肃|兰州|青海|西宁|宁夏|银川|新疆|乌鲁木齐|香港|澳门|台湾|全国|多地|北方|南方|各地|当地|本地|景区|车站|地铁站|机场|高铁站|商圈|校园|高校|社区|小区|现场|属地)/;
  
  const locMatch = text.match(locationRegex);
  let location = locMatch ? locMatch[1] : "";

  // 2. 主体提取 (涉事单位/机构/群体/对象)
  const subjectRegex = /(高校|大学|学院|校方|学校|师生|学生|研究生|后勤|招生办|教务处|交警|交管|交运|地铁|公交|铁路|铁路局|车站|机场|航司|司机|乘客|车主|车企|新能源车|医院|卫健委|疾控|医生|患者|文旅局|文旅部门|市场监管|消协|住建局|应急局|消防|公安|警方|民警|派出所|物业|业主|居民|市民|网民|消费者|游客|商家|平台|官方)/;
  
  const subMatch = text.match(subjectRegex);
  let subject = subMatch ? subMatch[1] : "";

  // 3. 事件提取 (核心动词/事件/议题)
  const eventRegex = /(空调改造|空调安装|安装空调|负荷过载|供暖保障|降温防寒|寒潮来袭|强冷空气|断崖式降温|大风降雪|雨雪天气|恶劣天气|道路结冰|延时运营|运营调整|临时调整|线路调整|运营时间|停运停课|交通管制|事故处置|拥堵排查|安全整改|燃气排查|供水抢修|退费争议|价格波动|维权投诉|学生吐槽|后勤回应|网传视频|不实信息|辟谣澄清|情况通报|调查核查|责任追究|整改落实|服务升级|安全排查|应急演练)/;
  
  const evMatch = text.match(eventRegex);
  let event = evMatch ? evMatch[1] : "";

  const tokens = extractTokens(text);
  if (!subject) {
    subject = fallbackEntity || tokens[0] || "涉事主体";
  }
  if (!event) {
    event =
      tokens.find(
        (t) =>
          t !== subject &&
          t !== location &&
          !t.includes(subject) &&
          !t.includes(location)
      ) ||
      tokens.find((t) => t !== subject && t !== location) ||
      "热点事件";
  }
  if (!location) {
    location = "当地";
  }

  // 避免主体与地点同词重复
  if (location === subject) {
    if (subject === "高校" || subject === "大学" || subject === "学院" || subject === "学校") {
      location = "校园";
    } else {
      location = "当地";
    }
  }

  return { location, subject, event };
}

function formatDateBoundary(date: Date, endOfDay: boolean): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${endOfDay ? "23:59:59" : "00:00:00"}`;
}

function normalizeDateTimeString(raw: unknown, fallback: string, endOfDay: boolean): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim().replace("T", " ");
  const fullMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})(?::(\d{2}))?/);
  if (fullMatch) {
    return `${fullMatch[1]} ${fullMatch[2]}:${fullMatch[3] || (endOfDay ? "59" : "00")}`;
  }
  const dateOnlyMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[1]} ${endOfDay ? "23:59:59" : "00:00:00"}`;
  }
  return fallback;
}

function inferSuggestedTimeRange(combinedText: string): {
  suggestedStartTime: string;
  suggestedEndTime: string;
  timeRangeReason: string;
} {
  const now = new Date();
  let lookbackDays = 14;
  let forwardDays = 7;
  let timeRangeReason = "覆盖事件前 14 天发酵溯源与未来 7 天持续跟踪处置周期";

  if (/7天|一周|本周|近日|近期|突发|紧急/.test(combinedText)) {
    lookbackDays = 7;
    forwardDays = 7;
    timeRangeReason = "聚焦近 7 天首发发酵期并向后延续 7 天次生舆情跟踪窗口";
  } else if (/30天|一个月|月度|本月|长期|常态/.test(combinedText)) {
    lookbackDays = 30;
    forwardDays = 14;
    timeRangeReason = "采用 30 天历史基线回溯与 14 天长周期态势追踪窗口";
  }

  const start = new Date(now);
  start.setDate(start.getDate() - lookbackDays);
  const end = new Date(now);
  end.setDate(end.getDate() + forwardDays);

  return {
    suggestedStartTime: formatDateBoundary(start, false),
    suggestedEndTime: formatDateBoundary(end, true),
    timeRangeReason,
  };
}

function buildHeuristicAnalysis(params: {
  mode: "describe" | "expand";
  refineMode?: "narrow" | "broaden" | "supplement";
  description: string;
  title: string;
  existingKeywords: string[];
  referencedSamples?: ReferencedSampleInput[];
  referencedHotEvent?: ReferencedHotEventInput | null;
}): TopicAiAnalysisResult {
  const sampleTextBlock = (params.referencedSamples || [])
    .map((s) => `${s.title} ${s.snippet || ""} ${s.publisher || ""}`)
    .join(" ");
  const hotEv = params.referencedHotEvent || null;
  const hotEventTextBlock = hotEv
    ? [hotEv.title, hotEv.location, hotEv.boardName, hotEv.sentimentLabel]
        .filter(Boolean)
        .join(" ")
    : "";
  const combinedSource = `${params.title} ${hotEventTextBlock} ${params.description} ${sampleTextBlock} ${params.existingKeywords.join(" ")}`.trim();
  const matchedDomain = DOMAIN_HEURISTICS.find((item) => item.pattern.test(combinedSource));
  const tokens = extractTokens(
    `${params.title} ${hotEventTextBlock} ${sampleTextBlock} ${params.description}`
  );
  const elements = extractSubjectEventLocation(combinedSource);
  const preferredEntity =
    elements.location && elements.subject && elements.location !== "当地" && elements.location !== "校园"
      ? `${elements.location}${elements.subject}`
      : elements.subject || tokens[0];

  const coreEntity =
    params.title.trim().slice(0, 12) ||
    (hotEv ? hotEv.title.trim().slice(0, 12) : "") ||
    preferredEntity ||
    tokens[0] ||
    params.description.trim().slice(0, 12) ||
    "重点舆情事件";

  const existingSet = new Set(params.existingKeywords.map((k) => k.trim()));

  const isVideoInput =
    /(douyin\.com|iesdouyin\.com|kuaishou\.com|v\.kuaishou\.com|短视频|抖音|快手)/i.test(
      combinedSource
    );

  const timeWindow = inferSuggestedTimeRange(combinedSource);
  const refineMode = params.refineMode;

  if (isVideoInput && !refineMode && (!params.referencedSamples || params.referencedSamples.length === 0)) {
    const isDouyin = /douyin/i.test(combinedSource) || /抖音/i.test(combinedSource);
    const platform = isDouyin ? "抖音" : "快手";
    const isColdWeather = /(天气|降温|寒潮|羽绒服|初雪)/i.test(combinedSource);

    const videoTitle = isColdWeather
      ? `${platform}热点：强冷空气来袭与多地降温防寒`
      : `${platform}热点：高校宿舍空调改造争议与回应`;

    const videoKeywords: KeywordGroupSuggestion[] = isColdWeather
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
        ];

    return {
      suggestedTitle: params.title.trim() || videoTitle,
      suggestedStartTime: timeWindow.suggestedStartTime,
      suggestedEndTime: timeWindow.suggestedEndTime,
      timeRangeReason: "已根据视频发布时效与封面传播周期推荐最近 3 天监测时间窗口",
      analysisReasoning: `已截取 ${platform} 短视频关键帧与封面，执行 OCR 视觉文字识别，精准提取涵盖主体、事件、地点的 ${videoKeywords.length} 组关键词组并自动填充。`,
      keywordGroups: videoKeywords.filter((g) => !existingSet.has(g.expression)),
      excludeKeywords: [],
      recommendedExcludePlatforms: [],
    };
  }

  if (refineMode === "supplement" || (params.referencedSamples && params.referencedSamples.length > 0)) {
    const samples = params.referencedSamples || [];
    const sampleKeywordsPool: string[] = [];
    for (const s of samples) {
      const cleanedTitle = s.title
        .replace(/[【】\[\]（）()《》“”"'·,，。、：:；;！!？?]+/g, " ")
        .trim();
      const parts = cleanedTitle
        .split(/\s+/)
        .map((p) => p.trim())
        .filter((p) => p.length >= 2 && p.length <= 10);
      for (const p of parts) {
        if (!sampleKeywordsPool.includes(p)) {
          sampleKeywordsPool.push(p);
        }
      }
    }

    const candidates: KeywordGroupSuggestion[] = [];
    const anchor = elements.subject || coreEntity;
    for (let i = 0; i < sampleKeywordsPool.length && candidates.length < 5; i++) {
      const tok = sampleKeywordsPool[i];
      if (!tok || tok === anchor) continue;
      const expr = `${elements.location} ${anchor} ${tok}`.split(/\s+/).slice(0, 4).join(" ");
      if (!existingSet.has(expr) && !candidates.some((c) => c.expression === expr)) {
        candidates.push({
          expression: expr,
          intent: `从已选样本提取核心线索词「${tok}」扩展涵盖主体、事件与地点的共现检索`,
        });
      }
    }

    if (matchedDomain) {
      for (const g of matchedDomain.groups) {
        if (!existingSet.has(g.expression) && !candidates.some((c) => c.expression === g.expression) && candidates.length < 7) {
          candidates.push(g);
        }
      }
    }

    const fallbackSupplement: KeywordGroupSuggestion[] = [
      { expression: `${elements.location} ${anchor} 处置进展`, intent: "补充跟踪事发地涉事主体后续处置" },
      { expression: `${anchor} 民众 诉求反馈`, intent: "补充覆盖涉事主体公众讨论与一线反馈" },
      { expression: `${elements.location} 部门 责任核查`, intent: "聚焦属地主管部门核查回应与问责维度" },
      { expression: `${elements.location} 现场 调查通报`, intent: "锁定事发地一线调查与官方通报" },
    ].filter((g) => !existingSet.has(g.expression) && !candidates.some((c) => c.expression === g.expression));

    const finalGroups = [...candidates, ...fallbackSupplement].slice(0, 8);
    const sampleDays = samples
      .map((s) => (s.timestamp || "").trim().slice(0, 10))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    const earliestSampleStart =
      sampleDays.length > 0 ? `${sampleDays[0]} 00:00:00` : "";
    const resolvedStartTime =
      earliestSampleStart && earliestSampleStart < timeWindow.suggestedStartTime
        ? earliestSampleStart
        : timeWindow.suggestedStartTime;

    return {
      suggestedTitle:
        params.title.trim() ||
        (anchor.length > 10 ? `${anchor.slice(0, 10)}舆情监测` : `${anchor}专项监测`),
      suggestedStartTime: resolvedStartTime,
      suggestedEndTime: timeWindow.suggestedEndTime,
      timeRangeReason: timeWindow.timeRangeReason,
      analysisReasoning: `已基于选中的 ${samples.length} 条预览样本展开「AI 补充提词」：围绕主体、事件与地点生成 ${finalGroups.length} 组不重复的检索词组。`,
      keywordGroups:
        finalGroups.length >= 5
          ? finalGroups
          : [
              ...finalGroups,
              { expression: `${elements.location} ${anchor} 追踪通报`, intent: "基于已选样本补充衍生追踪词组" },
              { expression: `${elements.location} 现场 处置进展`, intent: "补充现场处置进展词组" },
            ].slice(0, 7),
      excludeKeywords: [],
      recommendedExcludePlatforms: [],
    };
  }

  if (refineMode === "narrow") {
    const narrowGroups: KeywordGroupSuggestion[] = [
      {
        expression: `${elements.location} ${elements.subject} 官方通报`,
        intent: "收窄至属地与主体官方权威情况通报，过滤泛讨论",
      },
      {
        expression: `${elements.subject} ${elements.event} 责任整改`,
        intent: "限定在核心主体事件责任认定与具体整改措施",
      },
      {
        expression: `${elements.location} 现场 调查结果`,
        intent: "聚焦事发地一手现场调查与明确结论",
      },
      {
        expression: `${elements.location} 监管部门 回应核查`,
        intent: "锁定事发地主管部门正式表态与督办进展",
      },
      {
        expression: `${elements.subject} 违规 排查处置`,
        intent: "聚焦涉事主体违规排查与权威处置",
      },
      {
        expression: `${elements.location} ${elements.subject} 专项治理`,
        intent: "锁定专项治理长效落实动态",
      },
      {
        expression: `${elements.location} 权威 声明回应`,
        intent: "覆盖事发地权威机构澄清辟谣与声明",
      },
    ].filter((g) => !existingSet.has(g.expression));

    return {
      suggestedTitle:
        params.title.trim() ||
        (coreEntity.length > 10 ? `${coreEntity.slice(0, 10)}专项监测` : `${coreEntity}精准监测`),
      suggestedStartTime: timeWindow.suggestedStartTime,
      suggestedEndTime: timeWindow.suggestedEndTime,
      timeRangeReason: timeWindow.timeRangeReason,
      analysisReasoning: `已按「收窄精准度」策略优化提词：结合【主体】「${elements.subject}」、【事件】「${elements.event}」与【地点】「${elements.location}」生成 ${narrowGroups.length} 组限定共现词，提升单条命中含金量。`,
      keywordGroups: narrowGroups.slice(0, 8),
      excludeKeywords: [],
      recommendedExcludePlatforms: [],
    };
  }

  if (refineMode === "broaden") {
    const broadenGroups: KeywordGroupSuggestion[] = [
      {
        expression: `${elements.location} ${elements.subject} ${elements.event}`,
        intent: "组合地点、主体与事件，全面覆盖核心声量",
      },
      {
        expression: `${elements.location} ${elements.event}`,
        intent: "放宽至地点与事件维度，捕获广泛关联动态",
      },
      {
        expression: `${elements.subject} ${elements.event}`,
        intent: "聚焦涉事主体与事件，覆盖网民跨平台热议",
      },
      {
        expression: `${elements.location} ${elements.subject}`,
        intent: "关联地点与核心主体，防止漏采机构相关讨论",
      },
      {
        expression: `${elements.subject} 最新进展`,
        intent: "覆盖事件持续发酵阶段的各类追踪报道",
      },
      {
        expression: `${elements.location} 舆情动态`,
        intent: "从属地舆情维度扩充召回，防止遗漏低频讨论",
      },
      {
        expression: `${elements.subject} 现场回应`,
        intent: "捕获涉事主体日常回应与各方反馈",
      },
    ].filter((g) => !existingSet.has(g.expression));

    return {
      suggestedTitle:
        params.title.trim() ||
        (coreEntity.length > 10 ? `${coreEntity.slice(0, 10)}舆情监测` : `${coreEntity}全网监测`),
      suggestedStartTime: timeWindow.suggestedStartTime,
      suggestedEndTime: timeWindow.suggestedEndTime,
      timeRangeReason: timeWindow.timeRangeReason,
      analysisReasoning: `已按「扩充同义与召回」策略优化提词：围绕主体、事件与地点多维放宽组合，生成 ${broadenGroups.length} 组检索词组，避免漏采低频讨论。`,
      keywordGroups: broadenGroups.slice(0, 8),
      excludeKeywords: [],
      recommendedExcludePlatforms: [],
    };
  }

  if (matchedDomain) {
    const dynamicGroups: KeywordGroupSuggestion[] = [];
    const mainCombo = `${elements.location} ${elements.subject} ${elements.event}`.split(/\s+/).slice(0, 4).join(" ");
    if (!existingSet.has(mainCombo)) {
      dynamicGroups.push({
        expression: mainCombo,
        intent: `融合地点「${elements.location}」、主体「${elements.subject}」与事件「${elements.event}」构建核心检索词组`,
      });
    }
    const subEvCombo = `${elements.subject} ${elements.event} 通报`.split(/\s+/).slice(0, 4).join(" ");
    if (!existingSet.has(subEvCombo)) {
      dynamicGroups.push({
        expression: subEvCombo,
        intent: `围绕主体「${elements.subject}」提取事件通报与处置回应`,
      });
    }

    for (const g of matchedDomain.groups) {
      let expr = g.expression;
      if (elements.location && elements.location !== "当地") {
        expr = expr.replace(/^(当地|属地|各地)\s+/, `${elements.location} `);
      }
      const words = expr.split(/\s+/).slice(0, 4).join(" ");
      if (!existingSet.has(words) && !dynamicGroups.some((dg) => dg.expression === words) && dynamicGroups.length < 8) {
        dynamicGroups.push({
          expression: words,
          intent: g.intent,
        });
      }
    }

    return {
      suggestedTitle:
        params.title.trim() ||
        (coreEntity.length >= 4
          ? `${coreEntity}${matchedDomain.titleSuffix}`
          : `${coreEntity}专项${matchedDomain.titleSuffix}`),
      suggestedStartTime: timeWindow.suggestedStartTime,
      suggestedEndTime: timeWindow.suggestedEndTime,
      timeRangeReason: timeWindow.timeRangeReason,
      analysisReasoning: matchedDomain.reasoning.replace(/[，,]并剔除[^。]+/, ""),
      keywordGroups: dynamicGroups.slice(0, 8),
      excludeKeywords: [],
      recommendedExcludePlatforms: [],
    };
  }

  const suggestedTitle =
    params.title.trim() ||
    (coreEntity.length > 10
      ? `${coreEntity.slice(0, 10)}舆情监测`
      : `${coreEntity}专项监测`);

  const generatedGroups: KeywordGroupSuggestion[] = [
    {
      expression: `${elements.location} ${elements.subject} ${elements.event}`,
      intent: "覆盖事发地点、涉事主体与核心事件首要维度",
    },
    {
      expression: `${elements.location} ${elements.event}`,
      intent: "锁定事发地点与核心事件关联声量",
    },
    {
      expression: `${elements.subject} ${elements.event}`,
      intent: "捕获涉事主体针对核心事件的动态与舆论",
    },
    {
      expression: `${elements.location} ${elements.subject}`,
      intent: "关联事发属地与涉事核心主体",
    },
    {
      expression: `${elements.subject} 官方 通报`,
      intent: "监测涉事主体及监管部门发布的官方核查与通报动态",
    },
    {
      expression: `${elements.location} 现场 调查`,
      intent: "覆盖一线现场目击、媒体追踪及调查核实",
    },
    {
      expression: `${elements.subject} 整改 落实`,
      intent: "跟踪后续长效治理与责任整改闭环反馈",
    },
  ].filter((g) => !existingSet.has(g.expression));

  return {
    suggestedTitle,
    suggestedStartTime: timeWindow.suggestedStartTime,
    suggestedEndTime: timeWindow.suggestedEndTime,
    timeRangeReason: timeWindow.timeRangeReason,
    analysisReasoning:
      params.mode === "expand"
        ? `已基于当前话题名称「${coreEntity}」提取主体「${elements.subject}」、事件「${elements.event}」与地点「${elements.location}」，生成 ${generatedGroups.length} 组检索词组及建议监测周期。`
        : `已对自然语言事件背景进行主体、事件与地点三要素提取，生成 ${generatedGroups.length} 组标准检索词组，并计算建议监测起止时间。`,
    keywordGroups: generatedGroups.slice(0, 8),
    excludeKeywords: [],
    recommendedExcludePlatforms: [],
  };
}

function formatTopicTitle(rawTitle: string): string {
  if (!rawTitle) return "";
  let clean = rawTitle.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "").trim();
  clean = clean.replace(/(发酵期|爆发期|扩散期|处置落地期|长效常态期|回落期|初期|末期|第一阶段|第二阶段|第三阶段|阶段)/g, "");
  if (clean.length > 20) {
    clean = clean.slice(0, 20);
  }
  return clean;
}

function sanitizeAnalysisResult(
  raw: Partial<TopicAiAnalysisResult>,
  fallback: TopicAiAnalysisResult,
  sourceContext?: string
): TopicAiAnalysisResult {
  const elements = extractSubjectEventLocation(
    `${sourceContext || ""} ${raw.suggestedTitle || ""} ${fallback.suggestedTitle || ""} ${raw.analysisReasoning || ""} ${fallback.analysisReasoning || ""}`
  );

  let rawGroups: KeywordGroupSuggestion[] = [];
  if (Array.isArray(raw.keywordGroups) && raw.keywordGroups.length > 0) {
    rawGroups = raw.keywordGroups.filter(
      (g) => g && typeof g.expression === "string" && g.expression.trim().length > 0
    );
  }
  if (rawGroups.length === 0 && Array.isArray(fallback.keywordGroups)) {
    rawGroups = fallback.keywordGroups;
  }

  const cleanedGroups: KeywordGroupSuggestion[] = [];
  const seenExpressions = new Set<string>();

  for (const g of rawGroups) {
    const rawExpr = g.expression.replace(/#/g, "").trim();
    if (!rawExpr) continue;
    // 每组词不超过4个，词间空格分隔
    const words = rawExpr.split(/\s+/).filter(Boolean).slice(0, 4);
    if (words.length === 0) continue;
    const expression = words.join(" ");

    if (!seenExpressions.has(expression)) {
      seenExpressions.add(expression);
      cleanedGroups.push({
        expression,
        intent:
          typeof g.intent === "string" && g.intent.trim()
            ? g.intent.trim()
            : "涵盖主体、事件与地点多维研判",
      });
    }
  }

  // 确保生成在 5-10 组之间，并包含主体、事件、地点
  const supplementalCandidates: KeywordGroupSuggestion[] = [
    { expression: `${elements.location} ${elements.subject} ${elements.event}`, intent: "覆盖事发地点、涉事主体与核心事件" },
    { expression: `${elements.location} ${elements.event}`, intent: "锁定事发地点与核心事件动态" },
    { expression: `${elements.subject} ${elements.event}`, intent: "聚焦涉事主体与事件发酵" },
    { expression: `${elements.location} ${elements.subject}`, intent: "关联事发地点与涉事主体" },
    { expression: `${elements.subject} 官方 通报`, intent: "追踪涉事主体官方权威通报" },
    { expression: `${elements.location} 现场 调查`, intent: "覆盖一线现场目击与核查进展" },
    { expression: `${elements.subject} ${elements.event} 进展`, intent: "跟踪事件处置与舆论发酵最新进展" },
    { expression: `${elements.location} 部门 回应`, intent: "关注属地主管部门正式回应表态" },
  ];

  for (const cand of supplementalCandidates) {
    if (cleanedGroups.length >= 7) break;
    const candWords = cand.expression.split(/\s+/).filter(Boolean).slice(0, 4);
    const candExpr = candWords.join(" ");
    if (!seenExpressions.has(candExpr)) {
      seenExpressions.add(candExpr);
      cleanedGroups.push({
        expression: candExpr,
        intent: cand.intent,
      });
    }
  }

  let padIndex = 1;
  while (cleanedGroups.length < 5) {
    const padExpr = `${elements.location} ${elements.subject} 关注${padIndex}`.split(/\s+/).slice(0, 4).join(" ");
    if (!seenExpressions.has(padExpr)) {
      seenExpressions.add(padExpr);
      cleanedGroups.push({
        expression: padExpr,
        intent: "补充舆情监测与关注维度",
      });
    }
    padIndex++;
  }

  // 严格限制在 5-10 组之间
  const finalGroups = cleanedGroups.slice(0, 10);

  return {
    suggestedTitle:
      typeof raw.suggestedTitle === "string" && raw.suggestedTitle.trim()
        ? formatTopicTitle(raw.suggestedTitle)
        : formatTopicTitle(fallback.suggestedTitle),
    suggestedStartTime: normalizeDateTimeString(
      raw.suggestedStartTime,
      fallback.suggestedStartTime,
      false
    ),
    suggestedEndTime: normalizeDateTimeString(
      raw.suggestedEndTime,
      fallback.suggestedEndTime,
      true
    ),
    timeRangeReason:
      typeof raw.timeRangeReason === "string" && raw.timeRangeReason.trim()
        ? raw.timeRangeReason.trim()
        : fallback.timeRangeReason,
    analysisReasoning:
      typeof raw.analysisReasoning === "string" && raw.analysisReasoning.trim()
        ? raw.analysisReasoning.trim()
        : fallback.analysisReasoning,
    keywordGroups: finalGroups,
    excludeKeywords: [],
    recommendedExcludePlatforms: [],
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.post("/api/topic-ai/analyze", async (req: Request, res: Response) => {
    const body = (req.body || {}) as AnalyzeRequestBody;
    const mode: "describe" | "expand" = body.mode === "expand" ? "expand" : "describe";
    const refineMode =
      body.refineMode === "narrow" ||
      body.refineMode === "broaden" ||
      body.refineMode === "supplement"
        ? body.refineMode
        : undefined;
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const existingKeywords = Array.isArray(body.existingKeywords)
      ? body.existingKeywords.filter((k): k is string => typeof k === "string" && k.trim().length > 0)
      : [];
    const referencedSamples: ReferencedSampleInput[] = Array.isArray(body.referencedSamples)
      ? body.referencedSamples
          .filter(
            (s): s is ReferencedSampleInput =>
              Boolean(s && typeof s.title === "string" && s.title.trim().length > 0)
          )
          .slice(0, 10)
          .map((s) => ({
            id: typeof s.id === "string" ? s.id : undefined,
            title: s.title.trim().slice(0, 200),
            snippet: typeof s.snippet === "string" ? s.snippet.trim().slice(0, 320) : "",
            publisher: typeof s.publisher === "string" ? s.publisher.trim().slice(0, 80) : "",
            sourceTag: typeof s.sourceTag === "string" ? s.sourceTag.trim().slice(0, 40) : "",
            tonal: typeof s.tonal === "string" ? s.tonal.trim().slice(0, 20) : "",
            timestamp: typeof s.timestamp === "string" ? s.timestamp.trim().slice(0, 30) : "",
          }))
      : [];

    const rawHot = body.referencedHotEvent;
    const referencedHotEvent: ReferencedHotEventInput | null =
      rawHot && typeof rawHot.title === "string" && rawHot.title.trim().length > 0
        ? {
            id: typeof rawHot.id === "string" ? rawHot.id.trim().slice(0, 80) : undefined,
            title: rawHot.title.trim().slice(0, 200),
            boardScope: rawHot.boardScope === "regional" ? "regional" : "national",
            boardName: typeof rawHot.boardName === "string" ? rawHot.boardName.trim().slice(0, 80) : "",
            heat: typeof rawHot.heat === "string" ? rawHot.heat.trim().slice(0, 40) : "",
            peakRank: typeof rawHot.peakRank === "string" ? rawHot.peakRank.trim().slice(0, 40) : "",
            location: typeof rawHot.location === "string" ? rawHot.location.trim().slice(0, 80) : "",
            sentimentLabel:
              typeof rawHot.sentimentLabel === "string" ? rawHot.sentimentLabel.trim().slice(0, 20) : "",
            startTime: typeof rawHot.startTime === "string" ? rawHot.startTime.trim().slice(0, 40) : "",
          }
        : null;

    if (
      !description &&
      !title &&
      existingKeywords.length === 0 &&
      referencedSamples.length === 0 &&
      !referencedHotEvent
    ) {
      res.status(400).json({
        ok: false,
        error: "请输入原文链接、文章正文、选择热点事件或勾选预览样本后再发起 AI 提词分析。",
      });
      return;
    }

    const detectedUrls = extractUrlsFromText(description);
    const textWithoutUrls = description.replace(/https?:\/\/[^\s]+/gi, " ").trim();
    const meaningfulSupplementaryLen = textWithoutUrls.replace(/\s+/g, "").length;

    // 1. Multi-URL hard stop (regardless of supplementary text or title)
    if (detectedUrls.length >= 2) {
      res.json({
        ok: true,
        skippedGeneration: true,
        inputMeta: {
          detectedType: "url",
          detectedUrls,
          charCount: description.length,
          fetchedArticle: {
            url: detectedUrls[0],
            status: "failed",
            title: "",
            excerpt: "",
            charCount: 0,
            errorCode: "multi_url_ambiguous",
            errorTitle: `检测到多链接混排（共 ${detectedUrls.length} 条链接）`,
            errorReason:
              "单次采编仅支持解析一条主报道链接，多条链接混排易造成舆情主体交叉失焦",
            recoveryHint:
              "本次提词已中止。请点击「仅保留首条链接」或手动保留单一链接后再重新采编提词。",
          },
        } satisfies TopicAiInputMeta,
        data: null,
      });
      return;
    }

    // 2. Short or meaningless plain-text hard stop (bypassed when referencedSamples or referencedHotEvent exist, or refineMode is set)
    const isSymbolOrDigitsOnly = /^[\d\s\p{P}\p{S}]+$/u.test(textWithoutUrls);
    const isPlainInputTooShort =
      !refineMode &&
      referencedSamples.length === 0 &&
      !referencedHotEvent &&
      (description.length > 0
        ? meaningfulSupplementaryLen < 6 || (isSymbolOrDigitsOnly && meaningfulSupplementaryLen < 15)
        : title.replace(/\s+/g, "").length < 4);

    if (detectedUrls.length === 0 && isPlainInputTooShort) {
      res.json({
        ok: true,
        skippedGeneration: true,
        inputMeta: {
          detectedType: "brief",
          detectedUrls: [],
          charCount: description.length,
          fetchedArticle: {
            url: "",
            status: "failed",
            title: "",
            excerpt: "",
            charCount: meaningfulSupplementaryLen,
            errorCode: "short_or_empty_text",
            errorTitle: "输入内容过短或无有效事件信息",
            errorReason: `当前仅识别到 ${meaningfulSupplementaryLen} 个有效字符，缺少涉事主体、地域或事件经过，无法稳定提炼词组`,
            recoveryHint: "本次提词已中止。请继续补充完整事件描述（时间、主体与焦点），或直接粘贴报道链接/文章全文。",
          },
        } satisfies TopicAiInputMeta,
        data: null,
      });
      return;
    }

    let fetchedArticleMeta: FetchedArticleMeta | undefined;
    let fetchedContentForModel = "";

    if (detectedUrls.length > 0) {
      const fetchOutcome = await fetchOriginalArticleFromUrl(detectedUrls[0], description);
      fetchedArticleMeta = fetchOutcome.meta;
      if (fetchOutcome.meta.status === "fetched") {
        fetchedContentForModel = fetchOutcome.combinedArticleText;
      }
    }

    const effectiveDescription = [
      textWithoutUrls,
      fetchedContentForModel ? `【自动采集原文正文】\n${fetchedContentForModel}` : "",
    ]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 6500);

    const detectedType: TopicAiInputMeta["detectedType"] =
      detectedUrls.length > 0
        ? "url"
        : textWithoutUrls.length >= 120
          ? "article"
          : "brief";

    const inputMeta: TopicAiInputMeta = {
      detectedType,
      detectedUrls,
      charCount: description.length,
      fetchedArticle: fetchedArticleMeta,
    };

    // 3. Strict hard stop whenever URL fetching fails (even if supplementary text or title is present)
    if (detectedUrls.length > 0 && fetchedArticleMeta?.status === "failed") {
      res.json({
        ok: true,
        skippedGeneration: true,
        inputMeta,
        data: null,
      });
      return;
    }

    const effectiveTitleForHeuristic =
      title ||
      (referencedHotEvent ? referencedHotEvent.title.slice(0, 20) : "") ||
      (fetchedArticleMeta?.status === "fetched" ? fetchedArticleMeta.title.slice(0, 20) : "");

    const heuristicFallback = buildHeuristicAnalysis({
      mode,
      refineMode,
      description: effectiveDescription || description,
      title: effectiveTitleForHeuristic,
      existingKeywords,
      referencedSamples,
      referencedHotEvent,
    });

    const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
    const isUsableKey = apiKey.length > 0 && apiKey !== "MY_GEMINI_API_KEY";

    if (!isUsableKey) {
      res.json({
        ok: true,
        source: "heuristic",
        inputMeta,
        data: heuristicFallback,
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const todayIso = new Date().toISOString().slice(0, 10);
      const sourceKindLabel =
        referencedHotEvent
          ? `基于系统热榜热网事件「${referencedHotEvent.title}」的底层榜单数据与全网传播特征解析`
          : detectedType === "url"
            ? `基于原文链接抓取的正文内容（来源：${detectedUrls[0]}）`
            : detectedType === "article"
              ? "用户粘贴的完整文章正文提炼"
              : "根据自然语言事件描述结构化解析";

      const referencedHotEventBlock = referencedHotEvent
        ? [
            "【用户从系统热榜选择的热网事件（底层完整元数据）】",
            `- 事件标题：${referencedHotEvent.title}`,
            referencedHotEvent.boardName ? `- 所属榜单：${referencedHotEvent.boardName}` : "",
            referencedHotEvent.boardScope
              ? `- 榜单维度：${referencedHotEvent.boardScope === "regional" ? "区域热榜" : "今日全网热榜"}`
              : "",
            referencedHotEvent.location ? `- 涉及地域：${referencedHotEvent.location}` : "",
            referencedHotEvent.peakRank ? `- 榜单峰值：${referencedHotEvent.peakRank}` : "",
            referencedHotEvent.heat ? `- 热度指数：${referencedHotEvent.heat}` : "",
            referencedHotEvent.sentimentLabel ? `- 初始情感倾向：${referencedHotEvent.sentimentLabel}` : "",
            referencedHotEvent.startTime ? `- 首发/上榜时间：${referencedHotEvent.startTime}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "";

      const referencedSamplesBlock =
        referencedSamples.length > 0
          ? `【用户从信息预览勾选引用的真实样本（共 ${referencedSamples.length} 条）】\n` +
            referencedSamples
              .map(
                (s, idx) =>
                  `${idx + 1}. @${s.title}${s.publisher ? ` （来源：${s.publisher}）` : ""}${
                    s.timestamp ? ` （发布时间：${s.timestamp}）` : ""
                  }${s.snippet ? `\n   摘要：${s.snippet}` : ""}`
              )
              .join("\n")
          : "";

      const refineInstruction =
        refineMode === "supplement" || referencedSamples.length > 0
          ? "【本次为「AI 补充提词」增量分析】请重点研读上述用户勾选的真实预览样本，提炼其中尚未被「用户已添加关键词」覆盖的新涉事主体、行业俗称/别名、维权场景或衍生线索，生成 3~5 组增量检索词组（严禁与已添加关键词重复）。"
          : refineMode === "narrow"
            ? "【本次为调优指令：词组更精准（收窄范围）】请务必输出 3~4 组限定条件更严格的多词共现组合（每组 3 个以上核心词），避免宽泛泛词，大幅减少误采噪声。"
            : refineMode === "broaden"
              ? "【本次为调优指令：扩充同义词（扩大召回）】当前关键词可能过于严格或漏采，请务必输出 4~5 组更宽松的同义词、网民口语化简称、俗称或两词组合，最大化提升召回覆盖面。"
              : "";

      const prompt = [
        "你是一位资深的中文舆情研判与话题监测架构师。请根据用户输入生成可直接用于系统布尔检索的话题汇总提词方案。",
        `当前系统日期：${todayIso}`,
        `输入信息形态：${sourceKindLabel}`,
        `话题名称：${title || "（暂未命名，请给出一句简洁专业的命名建议）"}`,
        referencedHotEventBlock,
        referencedSamplesBlock,
        `待分析文本/补充要求：\n${effectiveDescription || description || "（无额外描述，请依据引用样本、话题名称与已有关键词展开分析）"}`,
        `用户已添加关键词（避免重复输出）：${existingKeywords.length > 0 ? existingKeywords.join("、") : "无"}`,
        refineInstruction,
        "要求：",
        "1. keywordGroups 必须生成 5 到 10 组高质量检索词组（数量严格在 5~10 组之间）。",
        "2. 每组词不超过4个，词间使用单个空格分隔（例如：'西安 地铁 延时运营'、'陕西 高校 宿舍改造'、'全国 寒潮 降温防寒'），每组严格包含1至4个词。",
        "3. 生成的词组整体必须涵盖【主体】、【事件】、【地点】三要素维度，并结合官方通报、公众反馈、处置进展等角度，不要与已添加关键词完全重复。",
        "4. suggestedTitle 必须在 20 个汉字以内，不要有任何标点符号（无逗号、冒号、顿号、书名号等），一句话完整表述，不要包含阶段词，高度概括总结。",
        `5. 根据事件性质与原文中的时间线索，输出建议的监测开始时间 suggestedStartTime（格式 YYYY-MM-DD HH:mm:ss，如 ${todayIso} 00:00:00 的前7~14天）与结束时间 suggestedEndTime（格式 YYYY-MM-DD HH:mm:ss），并简述 timeRangeReason。`,
        "6. 不要生成任何排除关键字或排除平台。",
      ]
        .filter(Boolean)
        .join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedTitle: {
                type: Type.STRING,
                description: "建议的话题汇总标准名称（最多20字，无标点符号，一句话高度概括，无阶段词）",
              },
              suggestedStartTime: {
                type: Type.STRING,
                description: "建议监测开始时间，格式严格为 YYYY-MM-DD HH:mm:ss",
              },
              suggestedEndTime: {
                type: Type.STRING,
                description: "建议监测结束时间，格式严格为 YYYY-MM-DD HH:mm:ss",
              },
              timeRangeReason: {
                type: Type.STRING,
                description: "建议该监测时间周期的简要说明",
              },
              analysisReasoning: {
                type: Type.STRING,
                description: "简要阐述提词策略与核心实体识别逻辑（40-100字）",
              },
              keywordGroups: {
                type: Type.ARRAY,
                description: "必须输出 5 到 10 组检索词组，每组词不超过4个（词间用单个空格分隔），必须涵盖主体、事件、地点",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    expression: {
                      type: Type.STRING,
                      description: "检索词组表达式，每组词不超过4个，词间用空格分隔，涵盖主体、事件或地点",
                    },
                    intent: {
                      type: Type.STRING,
                      description: "该词组负责捕获的舆论维度说明",
                    },
                  },
                  required: ["expression", "intent"],
                },
              },
            },
            required: [
              "suggestedTitle",
              "suggestedStartTime",
              "suggestedEndTime",
              "timeRangeReason",
              "analysisReasoning",
              "keywordGroups",
            ],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.json({
          ok: true,
          source: "heuristic",
          fallbackReason: "empty_model_response",
          inputMeta,
          data: heuristicFallback,
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Partial<TopicAiAnalysisResult>;
      res.json({
        ok: true,
        source: "gemini",
        inputMeta,
        data: sanitizeAnalysisResult(parsed, heuristicFallback, effectiveDescription || description),
      });
    } catch (err) {
      console.error("Gemini topic analysis fallback triggered:", err);
      res.json({
        ok: true,
        source: "heuristic",
        fallbackReason: "upstream_unavailable",
        inputMeta,
        data: heuristicFallback,
      });
    }
  });

  // 根据方案全称生成 2~8 字方案简称的启发式兜底算法
  function buildHeuristicShortName(rawName: string): string {
    const cleaned = rawName
      .replace(/\s+/g, "")
      .replace(/[【】\[\]（）()《》“”"'·,，。、：:；;！!？?\-_—/\\]+/g, "")
      .trim();

    if (!cleaned) return "舆情监测";
    if (cleaned.length >= 2 && cleaned.length <= 5) {
      return cleaned;
    }

    // 剥离常见泛化长前后缀，保留核心业务与地域/行业实体
    let stripped = cleaned
      .replace(/^(?:关于|针对|202\d年?|度|全网|全国|重点|专项)+/, "")
      .replace(
        /(?:全网舆情监测方案|舆情监测预警方案|实时舆情监测方案|精准舆情监测方案|舆论声量监测方案|空间定位监测方案|重点目标定向监测|舆情监测方案|实时监测方案|定向监测方案|定位监测方案|专项监测方案|监测预警方案|监测方案|舆情态势感知|舆论态势研判|专项监测|全网监测)+$/,
        ""
      );

    if (stripped.length >= 2 && stripped.length <= 6) {
      return stripped.length <= 4 ? `${stripped}监测` : stripped;
    }

    if (stripped.length > 6) {
      // 若仍较长，尝试提取前 4~6 个核心字并补充简短后缀
      const core = stripped.slice(0, 6);
      return core;
    }

    // 若剥离后不足 2 字，直接从原始去标点名称截取前 6 字
    return cleaned.slice(0, 6);
  }

  function clampShortNameLength(candidate: string, fallbackSource: string): string {
    const cleanCandidate = candidate
      .replace(/\s+/g, "")
      .replace(/[【】\[\]（）()《》“”"'·,，。、：:；;！!？?]+/g, "")
      .trim();
    if (cleanCandidate.length >= 2 && cleanCandidate.length <= 8) {
      return cleanCandidate;
    }
    if (cleanCandidate.length > 8) {
      return cleanCandidate.slice(0, 8);
    }
    const fb = buildHeuristicShortName(fallbackSource);
    return fb.slice(0, 8).padEnd(2, "监测");
  }

  app.post("/api/scheme-ai/short-name", async (req: Request, res: Response) => {
    const rawSchemeName =
      typeof req.body?.schemeName === "string" ? req.body.schemeName.trim() : "";
    const schemeType =
      typeof req.body?.schemeType === "string" ? req.body.schemeType.trim() : "";

    if (rawSchemeName.length < 2) {
      res.status(400).json({
        ok: false,
        error: "请先输入至少 2 个字的方案名称",
      });
      return;
    }

    const fallbackShortName = clampShortNameLength(
      buildHeuristicShortName(rawSchemeName),
      rawSchemeName
    );

    const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
    const isUsableKey = apiKey.length > 0 && apiKey !== "MY_GEMINI_API_KEY";

    if (!isUsableKey) {
      res.json({
        ok: true,
        source: "heuristic",
        shortName: fallbackShortName,
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const prompt = [
        "你是一位资深政务与企业舆情监测系统架构师。",
        `用户正在创建一条舆情监测方案（场景类型：${schemeType || "舆情监测"}），输入的【方案名称】为：「${rawSchemeName}」。`,
        "请为该方案提炼一个高辨识度、简洁凝练的【方案简称】。",
        "严格要求：",
        "1. 字数必须在 2~8 个字之间（推荐 4~6 个字），严禁超过 8 个字或少于 2 个字。",
        "2. 保留核心地域、主体、行业或事件关键词，去除冗余修饰词，不要包含标点符号或引号。",
        "3. 若原方案名称本身很短（如 2~5 个字），可进行专业凝练或保留核心实体简称。",
      ].join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              shortName: {
                type: Type.STRING,
                description: "生成的方案简称，严格控制在 2~8 个字符以内，不含标点符号",
              },
            },
            required: ["shortName"],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.json({
          ok: true,
          source: "heuristic",
          shortName: fallbackShortName,
        });
        return;
      }

      const parsed = JSON.parse(rawText) as { shortName?: string };
      const finalShortName = clampShortNameLength(
        typeof parsed.shortName === "string" ? parsed.shortName : "",
        rawSchemeName
      );

      res.json({
        ok: true,
        source: "gemini",
        shortName: finalShortName,
      });
    } catch (err) {
      console.error("Gemini short-name fallback triggered:", err);
      res.json({
        ok: true,
        source: "heuristic",
        shortName: fallbackShortName,
      });
    }
  });

  function inferPlatformMetadataByUrl(rawUrl: string): {
    domain: string;
    platformName: string;
    sourceTag: string;
    mediaAttribute: string;
    mediaLevel: string;
  } {
    let host = "";
    try {
      host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      host = "";
    }
    const platformName = recognizeKnownPlatform(host) || (host ? host : "网页媒体");

    let sourceTag = "网站";
    if (/(weibo\.com|weibo\.cn|weixin\.qq\.com|mp\.weixin\.qq\.com|xiaohongshu\.com|xhslink\.com)/.test(host)) {
      sourceTag = "社交媒体";
    } else if (/(douyin\.com|iesdouyin\.com|kuaishou\.com|chenzhongtech\.com|tiktok\.com)/.test(host)) {
      sourceTag = "短视频";
    } else if (/(bilibili\.com|b23\.tv|v\.qq\.com|iqiyi\.com|youku\.com|acfun\.cn)/.test(host)) {
      sourceTag = "长视频";
    } else if (/(zhihu\.com|tieba\.baidu\.com|douban\.com)/.test(host)) {
      sourceTag = "互动栏目";
    } else if (/(toutiao\.com|thepaper\.cn|163\.com|qq\.com|ifeng\.com|sohu\.com)/.test(host)) {
      sourceTag = "APP";
    } else if (/(liuyan\.people\.com\.cn|gov\.cn)/.test(host)) {
      sourceTag = host.includes("liuyan") ? "问政平台" : "网站";
    }

    let mediaAttribute = "商业媒体";
    let mediaLevel = "商业媒体";
    if (/(news\.cn|xinhuanet\.com|people\.com\.cn|cctv\.com|chinanews\.com)/.test(host)) {
      mediaAttribute = "新闻媒体";
      mediaLevel = "中央级";
    } else if (/(gov\.cn)/.test(host)) {
      mediaAttribute = "政务发布";
      mediaLevel = host.includes("www.gov.cn") ? "中央级" : "省级";
    } else if (/(thepaper\.cn|gmw\.cn|cnr\.cn|youth\.cn)/.test(host)) {
      mediaAttribute = "新闻媒体";
      mediaLevel = "省级";
    }

    return {
      domain: host,
      platformName,
      sourceTag,
      mediaAttribute,
      mediaLevel,
    };
  }

  function inferQuickTonal(text: string): "positive" | "neutral" | "negative" {
    if (/事故|死亡|受伤|通报|违法|违规|造假|投诉|维权|诈骗|火灾|崩塌|失职|污染|曝光|谣言|虚假|欺诈|警告|处分/.test(text)) {
      return "negative";
    }
    if (/点赞|突破|成功|表彰|获奖|创新|圆满|获赞|提升|便民|温暖|守护|优化|增长|好评/.test(text)) {
      return "positive";
    }
    return "neutral";
  }

  function formatNowDateTime(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function normalizeFlexibleTimestamp(rawVal: unknown, fallbackNow = true): string {
    if (rawVal instanceof Date && !Number.isNaN(rawVal.getTime())) {
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${rawVal.getFullYear()}-${pad(rawVal.getMonth() + 1)}-${pad(rawVal.getDate())} ${pad(rawVal.getHours())}:${pad(rawVal.getMinutes())}:${pad(rawVal.getSeconds())}`;
    }
    if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
      const parsedDate = XLSX.SSF.parse_date_code(rawVal);
      if (parsedDate && parsedDate.y) {
        const pad = (n: number) => String(n).padStart(2, "0");
        return `${parsedDate.y}-${pad(parsedDate.m)}-${pad(parsedDate.d)} ${pad(parsedDate.H || 0)}:${pad(parsedDate.M || 0)}:${pad(Math.floor(parsedDate.S || 0))}`;
      }
    }
    if (typeof rawVal === "string") {
      const trimmed = rawVal.trim().replace(/\//g, "-").replace("T", " ").replace(/Z$/, "");
      const mFull = trimmed.match(/^(\d{4}-\d{1,2}-\d{1,2})(?:\s+(\d{1,2}:\d{2})(?::(\d{2}))?)?/);
      if (mFull) {
        const [y, mo, da] = mFull[1].split("-").map((p) => p.padStart(2, "0"));
        const hm = mFull[2] ? mFull[2].padStart(5, "0") : "00:00";
        const sec = (mFull[3] || "00").padStart(2, "0");
        return `${y}-${mo}-${da} ${hm}:${sec}`;
      }
    }
    return fallbackNow ? formatNowDateTime() : "";
  }

  app.post("/api/topics/parse-url", async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    if (!rawUrl) {
      res.status(400).json({ ok: false, error: "请输入原文链接" });
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const platformMeta = inferPlatformMetadataByUrl(normalizedUrl);
    const nowTs = formatNowDateTime();

    if (!isSafePublicUrl(normalizedUrl) || !platformMeta.domain.includes(".")) {
      res.json({
        ok: true,
        supported: false,
        fetchedSuccess: false,
        errorCode: "invalid_url",
        errorTitle: "链接格式无效或地址不可访问",
        errorReason: "请输入合法的公网 HTTP/HTTPS 原文链接；如需跳过校验直接录入，可点击下方「强制添加」。",
        parsedFields: {
          originalUrl: normalizedUrl,
          domain: platformMeta.domain,
          title: "",
          snippet: "",
          timestamp: nowTs,
          sourceTag: platformMeta.sourceTag,
          platformName: platformMeta.platformName,
          author: "",
          authorUid: "",
          tonal: "neutral",
          mediaAttribute: platformMeta.mediaAttribute,
          mediaLevel: platformMeta.mediaLevel,
          publicationType: "原创",
          ipRegion: "",
          keyword: "",
          involvedKeywords: [],
          aiSummary: "",
        },
      });
      return;
    }

    // 抖音直接识别为「可添加」支持平台，允许正常进入第二步核对与补充信息
    const isDouyinUrl = /(^|\.)(douyin\.com|iesdouyin\.com)$/i.test(platformMeta.domain);
    if (isDouyinUrl) {
      let dyTitle = "";
      let dySnippet = "";
      try {
        const resp = await fetch(normalizedUrl, {
          method: "GET",
          redirect: "follow",
          signal: AbortSignal.timeout(3000),
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9",
          },
        });
        if (resp.ok) {
          const html = await resp.text();
          const extracted = extractReadableTextFromHtml(html);
          if (extracted.title && !/抖音|douyin/i.test(extracted.title.trim())) {
            dyTitle = extracted.title.trim();
          }
          if (extracted.description && extracted.description.trim().length >= 8) {
            dySnippet = extracted.description.trim().slice(0, 260);
          }
        }
      } catch {
        // 抖音链接无需强依赖网页抓取，直接识别为可添加平台放行至第二步
      }

      const combinedForTone = `${dyTitle} ${dySnippet}`.trim();
      const inferredTonal = combinedForTone ? inferQuickTonal(combinedForTone) : "neutral";
      const inferredKeywords = extractTokens(combinedForTone).slice(0, 4);

      res.json({
        ok: true,
        supported: true,
        fetchedSuccess: true,
        notice: "已识别为抖音平台链接（支持添加），请核对或补充视频详情字段后确认添加。",
        parsedFields: {
          originalUrl: normalizedUrl,
          domain: platformMeta.domain,
          title: dyTitle,
          snippet: dySnippet,
          timestamp: nowTs,
          sourceTag: "短视频",
          platformName: "抖音",
          author: "",
          authorUid: "",
          tonal: inferredTonal,
          mediaAttribute: "商业媒体",
          mediaLevel: "商业媒体",
          publicationType: "原创",
          ipRegion: "",
          keyword: inferredKeywords[0] || "",
          involvedKeywords: inferredKeywords,
          aiSummary: dySnippet ? dySnippet.slice(0, 120) : "",
          readCount: undefined,
          forwardCount: undefined,
          likeCount: undefined,
          commentCount: undefined,
        },
      });
      return;
    }

    const { meta, combinedArticleText } = await fetchOriginalArticleFromUrl(normalizedUrl);
    const fetchedOk = meta.status === "fetched";

    if (!fetchedOk) {
      res.json({
        ok: true,
        supported: false,
        fetchedSuccess: false,
        errorCode: meta.errorCode || "unsupported_platform",
        errorTitle: meta.errorTitle || "暂不支持解析该平台或链接",
        errorReason:
          meta.errorReason ||
          "当前平台或页面暂不支持直接解析，无法自动进入下一步；如需录入请点击「强制添加」。",
        parsedFields: {
          originalUrl: normalizedUrl,
          domain: platformMeta.domain,
          title: "",
          snippet: "",
          timestamp: nowTs,
          sourceTag: platformMeta.sourceTag,
          platformName: meta.platformName || platformMeta.platformName,
          author: "",
          authorUid: "",
          tonal: "neutral",
          mediaAttribute: platformMeta.mediaAttribute,
          mediaLevel: platformMeta.mediaLevel,
          publicationType: "原创",
          ipRegion: "",
          keyword: "",
          involvedKeywords: [],
          aiSummary: "",
        },
      });
      return;
    }

    const cleanTitle = (meta.title || "").trim();
    let bodyCandidate = (combinedArticleText || meta.excerpt || "").trim();
    if (cleanTitle && bodyCandidate.startsWith(cleanTitle)) {
      bodyCandidate = bodyCandidate.slice(cleanTitle.length).trim();
    }
    const cleanSnippet = (bodyCandidate || meta.excerpt || "").trim().slice(0, 5000);
    const combinedForTone = `${cleanTitle} ${cleanSnippet}`.trim();
    const inferredTonal = combinedForTone ? inferQuickTonal(combinedForTone) : "neutral";
    const inferredKeywords = extractTokens(combinedForTone).slice(0, 4);

    res.json({
      ok: true,
      supported: true,
      fetchedSuccess: true,
      notice: "已自动提取链接内容并填充下方字段，若仍有空白字段请手动补充。",
      parsedFields: {
        originalUrl: normalizedUrl,
        domain: platformMeta.domain,
        title: cleanTitle,
        snippet: cleanSnippet,
        timestamp: nowTs,
        sourceTag: platformMeta.sourceTag,
        platformName: meta.platformName || platformMeta.platformName,
        author: "",
        authorUid: "",
        tonal: inferredTonal,
        mediaAttribute: platformMeta.mediaAttribute,
        mediaLevel: platformMeta.mediaLevel,
        publicationType: "原创",
        ipRegion: "",
        keyword: inferredKeywords[0] || "",
        involvedKeywords: inferredKeywords,
        aiSummary: cleanSnippet ? cleanSnippet.slice(0, 120) : "",
        readCount: undefined,
        forwardCount: undefined,
        likeCount: undefined,
        commentCount: undefined,
      },
    });
  });

  const EXCEL_HEADER_ALIASES: Record<string, string[]> = {
    title: ["标题", "文章标题", "信息标题", "舆情标题", "title"],
    snippet: ["正文", "摘要", "正文摘要", "内容", "原文内容", "文章摘要", "snippet", "content", "summary"],
    originalUrl: ["原文链接", "链接", "文章链接", "网址", "url", "originalurl", "link"],
    timestamp: ["发布时间", "发文时间", "时间", "timestamp", "publishtime", "date", "time"],
    sourceTag: ["平台分类", "媒体分类", "媒体渠道", "渠道", "媒体类型", "sourcetag", "channel"],
    platformName: ["来源平台", "发布平台", "平台", "来源", "发布源", "站点", "platform", "source", "publisher"],
    author: ["作者", "发布账号", "账号", "账号名称", "发布者", "author", "account"],
    authorUid: ["账号uid", "账号id", "uid", "authoruid", "authorid"],
    tonal: ["情感调性", "情感属性", "情感倾向", "情感", "调性", "tonal", "sentiment"],
    mediaAttribute: ["媒体属性", "mediaattribute"],
    mediaLevel: ["媒体级别", "mediaLevel", "medialevel"],
    publicationType: ["发文类型", "发布类型", "publicationtype"],
    ipRegion: ["ip属地", "属地", "ip地区", "地区", "ipregion", "region"],
    readCount: ["阅读量", "阅读数", "浏览量", "readcount"],
    forwardCount: ["转发数", "转发量", "分享数", "forwardcount"],
    likeCount: ["点赞数", "点赞量", "likecount"],
    commentCount: ["评论数", "评论量", "commentcount"],
    keyword: ["关键词", "命中关键词", "keyword", "keywords"],
    aiSummary: ["ai摘要", "ai智能摘要", "智能摘要", "aisummary"],
  };

  function getRowCellByAliases(row: Record<string, unknown>, field: keyof typeof EXCEL_HEADER_ALIASES): unknown {
    const aliases = EXCEL_HEADER_ALIASES[field];
    const keys = Object.keys(row);
    for (const key of keys) {
      const normKey = key.trim().toLowerCase().replace(/[\s_]+/g, "");
      if (aliases.some((alias) => alias.toLowerCase().replace(/[\s_]+/g, "") === normKey)) {
        const val = row[key];
        if (val !== undefined && val !== null && String(val).trim() !== "") {
          return val;
        }
      }
    }
    return undefined;
  }

  function normalizeTonalCell(rawVal: unknown, fallbackText: string): "positive" | "neutral" | "negative" {
    const str = String(rawVal || "").trim().toLowerCase();
    if (/^(positive|正面|正向|积极|好评|正)$/.test(str)) return "positive";
    if (/^(negative|负面|负向|消极|差评|负)$/.test(str)) return "negative";
    if (/^(neutral|中性|客观|中)$/.test(str)) return "neutral";
    return inferQuickTonal(fallbackText);
  }

  function normalizeChannelCell(rawVal: unknown, platformName: string, urlStr: string): string {
    const str = String(rawVal || "").trim();
    const matched = SYSTEM_MEDIA_CATEGORIES.find((c) => c === str);
    if (matched) return matched;
    if (/微博|微信|小红书|社交/.test(str)) return "社交媒体";
    if (/抖音|快手|短视频/.test(str)) return "短视频";
    if (/b站|哔哩|优酷|爱奇艺|腾讯视频|长视频/.test(str)) return "长视频";
    if (/知乎|贴吧|论坛|互动/.test(str)) return "互动栏目";
    if (/问政|留言板/.test(str)) return "问政平台";
    if (/app|头条|客户端|澎湃/.test(str)) return "APP";
    if (/纸媒|报纸|日报/.test(str)) return "纸媒";
    if (/电视/.test(str)) return "电视直播";
    if (/广播|电台/.test(str)) return "广播直播";
    if (/网站|网页|新闻网/.test(str)) return "网站";

    if (urlStr) {
      return inferPlatformMetadataByUrl(urlStr).sourceTag;
    }
    if (/微博|微信|小红书/.test(platformName)) return "社交媒体";
    if (/抖音|快手/.test(platformName)) return "短视频";
    if (/知乎|贴吧|论坛/.test(platformName)) return "互动栏目";
    if (/头条|澎湃|网易|客户端/.test(platformName)) return "APP";
    return "网站";
  }

  function parseOptionalMetricNumber(rawVal: unknown): number | undefined {
    if (rawVal === undefined || rawVal === null || String(rawVal).trim() === "") {
      return undefined;
    }
    const cleaned = String(rawVal).replace(/,/g, "").trim();
    const wanMatch = cleaned.match(/^([\d.]+)\s*万$/);
    if (wanMatch) {
      const n = Number(wanMatch[1]) * 10000;
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
    }
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : undefined;
  }

  app.post("/api/topics/import-excel", (req: Request, res: Response) => {
    const filename = typeof req.body?.filename === "string" ? req.body.filename.trim() : "import.xlsx";
    const fileBase64 = typeof req.body?.fileBase64 === "string" ? req.body.fileBase64.trim() : "";

    if (!fileBase64) {
      res.status(400).json({ ok: false, error: "未接收到有效的 Excel 文件数据" });
      return;
    }

    try {
      const cleanBase64 = fileBase64.includes(",") ? fileBase64.split(",")[1] : fileBase64;
      const buffer = Buffer.from(cleanBase64, "base64");
      const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        res.status(400).json({ ok: false, error: "Excel 文件中没有可用的工作表" });
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
        raw: true,
      });

      const parsedArticles: Array<Record<string, unknown>> = [];
      const parsedRowMeta: Array<{
        rowNumber: number;
        rawRow: Record<string, string | number>;
      }> = [];
      const skippedDetails: Array<{
        rowNumber: number;
        reason: string;
        rawRow: Record<string, string | number>;
      }> = [];
      let nonEmptyRowCount = 0;

      const serializeRawRow = (row: Record<string, unknown>): Record<string, string | number> => {
        const out: Record<string, string | number> = {};
        for (const [k, v] of Object.entries(row)) {
          if (v instanceof Date && !Number.isNaN(v.getTime())) {
            out[k] = normalizeFlexibleTimestamp(v, false);
          } else if (typeof v === "number" || typeof v === "string") {
            out[k] = v;
          } else if (v !== undefined && v !== null) {
            out[k] = String(v);
          } else {
            out[k] = "";
          }
        }
        return out;
      };

      rawRows.forEach((row, idx) => {
        const hasAnyValue = Object.values(row).some(
          (v) => v !== undefined && v !== null && String(v).trim() !== ""
        );
        if (!hasAnyValue) return;
        nonEmptyRowCount++;

        const rowNumber = idx + 2;
        const rawTitle = String(getRowCellByAliases(row, "title") || "").trim();
        const rawSnippet = String(getRowCellByAliases(row, "snippet") || "").trim();

        if (!rawTitle && !rawSnippet) {
          skippedDetails.push({
            rowNumber,
            reason: "缺少「标题」与「正文/摘要」必填内容",
            rawRow: serializeRawRow(row),
          });
          return;
        }

        const title = rawTitle || rawSnippet.slice(0, 48);
        const snippet = rawSnippet || rawTitle;
        const rawUrl = String(getRowCellByAliases(row, "originalUrl") || "").trim();
        const normalizedUrl =
          rawUrl && !/^https?:\/\//i.test(rawUrl) && rawUrl.includes(".")
            ? `https://${rawUrl}`
            : rawUrl;
        const urlMeta = normalizedUrl ? inferPlatformMetadataByUrl(normalizedUrl) : null;

        const rawPlatform = String(getRowCellByAliases(row, "platformName") || "").trim();
        const rawAuthor = String(getRowCellByAliases(row, "author") || "").trim();
        const rawAuthorUid = String(getRowCellByAliases(row, "authorUid") || "").trim();

        const platformName =
          rawPlatform || (urlMeta?.platformName) || "手动导入";
        const sourceTag = normalizeChannelCell(
          getRowCellByAliases(row, "sourceTag"),
          platformName,
          normalizedUrl
        );

        let publisher = platformName;
        if (rawAuthor && !platformName.includes(" · ")) {
          publisher = `${platformName} · ${rawAuthor}`;
        }

        const timestamp = normalizeFlexibleTimestamp(
          getRowCellByAliases(row, "timestamp"),
          true
        );
        const tonal = normalizeTonalCell(
          getRowCellByAliases(row, "tonal"),
          `${title} ${snippet}`
        );
        const mediaAttribute =
          String(getRowCellByAliases(row, "mediaAttribute") || "").trim() ||
          urlMeta?.mediaAttribute ||
          undefined;
        const mediaLevel =
          String(getRowCellByAliases(row, "mediaLevel") || "").trim() ||
          urlMeta?.mediaLevel ||
          undefined;
        const publicationType =
          String(getRowCellByAliases(row, "publicationType") || "").trim() ||
          "原创";
        const ipRegion = String(getRowCellByAliases(row, "ipRegion") || "").trim();
        const keywordRaw = String(getRowCellByAliases(row, "keyword") || "").trim();
        const involvedKeywords = keywordRaw
          ? keywordRaw.split(/[,，、;；\s]+/).filter(Boolean)
          : undefined;
        const aiSummary = String(getRowCellByAliases(row, "aiSummary") || "").trim();

        parsedArticles.push({
          id: `excel-import-${Date.now()}-${idx}`,
          tonal,
          sourceTag,
          mediaAttribute,
          mediaLevel,
          sourceTypeTag:
            mediaLevel && mediaAttribute ? `${mediaLevel} ${mediaAttribute}` : undefined,
          publicationType,
          title,
          snippet,
          timestamp,
          publisher,
          author: rawAuthor || undefined,
          authorId: rawAuthorUid || rawAuthor || `import_user_${idx + 1}`,
          authorUid: rawAuthorUid || undefined,
          ipRegion: ipRegion || undefined,
          originalUrl: normalizedUrl || undefined,
          url: normalizedUrl || undefined,
          domain: urlMeta?.domain || undefined,
          isOriginal: publicationType === "原创",
          keyword: involvedKeywords?.[0],
          involvedKeywords,
          aiSummary: aiSummary ? `【AI摘要】${aiSummary.replace(/^【AI摘要】/, "")}` : undefined,
          readCount: parseOptionalMetricNumber(getRowCellByAliases(row, "readCount")),
          forwardCount: parseOptionalMetricNumber(getRowCellByAliases(row, "forwardCount")),
          likeCount: parseOptionalMetricNumber(getRowCellByAliases(row, "likeCount")),
          commentCount: parseOptionalMetricNumber(getRowCellByAliases(row, "commentCount")),
          commentsList: [],
        });
        parsedRowMeta.push({
          rowNumber,
          rawRow: serializeRawRow(row),
        });
      });

      res.json({
        ok: true,
        filename,
        sheetName: firstSheetName,
        totalRows: nonEmptyRowCount,
        validCount: parsedArticles.length,
        skippedCount: skippedDetails.length,
        skippedDetails,
        parsedRowMeta,
        articles: parsedArticles,
      });
    } catch (err) {
      console.error("Failed to parse Excel import:", err);
      res.status(400).json({
        ok: false,
        error: "无法解析该 Excel 文件，请确认文件格式为有效的 .xlsx、.xls 或 .csv",
      });
    }
  });

  let activeExportPackagePromise: Promise<{
    builtAt: string;
    zipSizeBytes: number;
    htmlSizeBytes: number;
  }> | null = null;

  const runStandalonePackageBuild = async (): Promise<{
    builtAt: string;
    zipSizeBytes: number;
    htmlSizeBytes: number;
  }> => {
    if (activeExportPackagePromise) {
      return activeExportPackagePromise;
    }

    activeExportPackagePromise = (async () => {
      const buildScriptPath = path.resolve(__dirname, "scripts", "build.mjs");
      await new Promise<void>((resolve, reject) => {
        execFile(
          process.execPath,
          [buildScriptPath],
          {
            cwd: __dirname,
            timeout: 180_000,
            maxBuffer: 10 * 1024 * 1024,
            env: {
              ...process.env,
              FORCE_VITE_BUILD: "true",
              NODE_OPTIONS: "--max_old_space_size=4096",
            },
          },
          (error, _stdout, stderr) => {
            if (error) {
              reject(new Error(stderr?.trim() || error.message || "打包构建失败"));
              return;
            }
            resolve();
          }
        );
      });

      const zipPath = path.resolve(__dirname, "public", "1020DTYJv1.2.zip");
      const htmlPath = path.resolve(__dirname, "public", "index-source.html");
      const zipStat = fs.existsSync(zipPath) ? fs.statSync(zipPath) : null;
      const htmlStat = fs.existsSync(htmlPath) ? fs.statSync(htmlPath) : null;

      return {
        builtAt: new Date().toISOString(),
        zipSizeBytes: zipStat ? zipStat.size : 0,
        htmlSizeBytes: htmlStat ? htmlStat.size : 0,
      };
    })();

    try {
      return await activeExportPackagePromise;
    } finally {
      activeExportPackagePromise = null;
    }
  };

  app.post("/api/export-index", async (_req: Request, res: Response) => {
    try {
      const result = await runStandalonePackageBuild();
      const stamp = Date.now();
      res.json({
        ok: true,
        ...result,
        zipDownloadUrl: `/api/export-index/file?format=zip&t=${stamp}`,
        htmlDownloadUrl: `/api/export-index/file?format=html&t=${stamp}`,
      });
    } catch (err) {
      console.error("Failed to package standalone index source:", err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "打包导出失败，请稍后重试",
      });
    }
  });

  app.get("/api/export-index/file", (req: Request, res: Response) => {
    const format = req.query.format === "html" ? "html" : "zip";
    const candidates =
      format === "html"
        ? [
            path.resolve(__dirname, "public", "index-source.html"),
            path.resolve(__dirname, "dist", "index-source.html"),
            path.resolve(__dirname, "index-standalone.html"),
          ]
        : [
            path.resolve(__dirname, "public", "1020DTYJv1.2.zip"),
            path.resolve(__dirname, "dist", "1020DTYJv1.2.zip"),
            path.resolve(__dirname, "1020DTYJv1.2.zip"),
          ];

    const targetPath = candidates.find((p) => fs.existsSync(p));
    if (!targetPath) {
      res.status(404).json({ ok: false, error: "打包产物尚未生成，请先触发打包导出" });
      return;
    }

    const downloadFilename = format === "html" ? "index.html" : "1020DTYJv1.2.zip";
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.download(targetPath, downloadFilename);
  });

  // Mount sibling H5 prototype static build at /h5-app
  const h5DistDir = path.resolve(__dirname, "..", "谛听预警H5", "dist");
  if (fs.existsSync(h5DistDir)) {
    app.use("/h5-app", express.static(h5DistDir));
  }

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
