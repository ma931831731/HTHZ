import { Article } from "../types";

export const ALL_SENTIMENTS = ["正面", "中性", "负面"];
export const ALL_INFO_TYPES = ["精准", "精选", "优选"];
export const ALL_MEDIA_CHANNELS = [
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
];
export const ALL_MEDIA_ATTRIBUTES = ["政务发布", "新闻媒体", "商业媒体"];
export const ALL_MEDIA_LEVELS = ["中央级", "部委级", "省级", "地市级", "区县级", "乡镇级"];
export const ALL_READ_STATUSES = ["未读", "已读"];
export const ALL_COMMON_SOURCES = [
  "新浪微博",
  "抖音",
  "微信",
  "快手",
  "小红书",
  "今日头条",
  "哔哩哔哩",
  "微信视频号",
];
export const ALL_PUB_PROPERTIES = ["原创", "转发"];

export const ALL_CHINA_PROVINCES = [
  "全部省份",
  "陕西省",
  "北京市",
  "上海市",
  "广东省",
  "四川省",
  "浙江省",
  "江苏省",
  "山东省",
  "河南省",
  "河北省",
  "湖北省",
  "湖南省",
  "重庆市",
  "天津市",
  "福建省",
  "安徽省",
  "江西省",
  "辽宁省",
  "吉林省",
  "黑龙江省",
  "山西省",
  "内蒙古自治区",
  "广西壮族自治区",
  "海南省",
  "贵州省",
  "云南省",
  "西藏自治区",
  "甘肃省",
  "青海省",
  "宁夏回族自治区",
  "新疆维吾尔自治区",
  "台湾省",
  "香港特别行政区",
  "澳门特别行政区",
  "海外",
];

export const ALL_DATA_WAREHOUSES = [
  "秦岭生态保护数据库",
  "涉陕重点民生舆情库",
  "高校突发事件案例库",
  "重点人物言论追踪库",
  "旅游景区口碑监测库",
  "新能源汽车产业舆情库",
];

export const ALL_DATA_TAGS = [
  "重大敏感",
  "已核实",
  "待跟进",
  "首发信源",
  "不实谣言",
  "重点高校",
  "民生诉求",
  "生态环保",
  "文旅热点",
  "正面宣传",
];

export const getArticleHash = (idStr: string): number => {
  let hash = 0;
  for (let i = 0; i < idStr.length; i++) {
    hash = (hash * 31 + idStr.charCodeAt(i)) >>> 0;
  }
  return hash;
};

export const getArticleInfoType = (article: Article): string => {
  const text = `${article.title || ""} ${article.snippet || ""} ${article.keyword || ""}`;
  if (
    article.isAlerted ||
    text.includes("陕西") ||
    text.includes("西安") ||
    text.includes("咸阳")
  ) {
    return "精准";
  }
  if (
    article.tonal === "negative" ||
    article.mediaType === "video" ||
    article.mediaType === "short_video"
  ) {
    return "精选";
  }
  const num = parseInt(String(article.id).replace(/\D/g, "") || "0", 10);
  return ALL_INFO_TYPES[num % 3];
};

export const isSuspectedAi = (article: Article): boolean => {
  const text = `${article.title || ""} ${article.snippet || ""}`;
  if (
    text.includes("AI") ||
    text.includes("人工智能") ||
    text.includes("智能生成") ||
    text.includes("合成") ||
    (article.aiRecognitionTags && article.aiRecognitionTags.length > 0)
  ) {
    return true;
  }
  const num = parseInt(String(article.id).replace(/\D/g, "") || "0", 10);
  return num % 5 === 0;
};

export const isHistoricalData = (article: Article): boolean => {
  const ts = article.timestamp || "";
  if (ts.includes("2025") || ts.includes("2024") || ts.includes("2023")) {
    return true;
  }
  const num = parseInt(String(article.id).replace(/\D/g, "") || "0", 10);
  return num % 4 === 0;
};

export const getArticleWarehouses = (
  article: Article,
  articleWarehousesMap: Record<string, string[]>,
): string[] => {
  const result = new Set<string>(articleWarehousesMap[article.id] || []);
  const content = `${article.title || ""} ${article.snippet || ""} ${article.keyword || ""}`.toLowerCase();

  if (
    content.includes("秦岭") ||
    content.includes("生态") ||
    content.includes("环保") ||
    content.includes("水质") ||
    content.includes("降雨") ||
    content.includes("防汛")
  ) {
    result.add("秦岭生态保护数据库");
  }
  if (
    content.includes("民生") ||
    content.includes("小区") ||
    content.includes("物业") ||
    content.includes("供水") ||
    content.includes("地铁") ||
    content.includes("交通") ||
    content.includes("车祸") ||
    content.includes("便民")
  ) {
    result.add("涉陕重点民生舆情库");
  }
  if (
    content.includes("高校") ||
    content.includes("大学") ||
    content.includes("毕业生") ||
    content.includes("校园") ||
    content.includes("食堂") ||
    content.includes("学位") ||
    content.includes("实验室")
  ) {
    result.add("高校突发事件案例库");
  }
  if (
    content.includes("名嘴") ||
    content.includes("智库") ||
    content.includes("书记") ||
    content.includes("代表") ||
    content.includes("账号") ||
    content.includes("通报")
  ) {
    result.add("重点人物言论追踪库");
  }
  if (
    content.includes("景区") ||
    content.includes("旅游") ||
    content.includes("兵马俑") ||
    content.includes("华山") ||
    content.includes("大唐不夜城") ||
    content.includes("非遗") ||
    content.includes("博览会")
  ) {
    result.add("旅游景区口碑监测库");
  }
  if (
    content.includes("新能源") ||
    content.includes("汽车") ||
    content.includes("纯电") ||
    content.includes("智驾") ||
    content.includes("充电桩") ||
    content.includes("电池") ||
    content.includes("车企") ||
    content.includes("乘联会") ||
    content.includes("摩托车")
  ) {
    result.add("新能源汽车产业舆情库");
  }

  const hash = getArticleHash(String(article.id || ""));
  if (result.size === 0 && hash % 5 < 3) {
    result.add(ALL_DATA_WAREHOUSES[hash % ALL_DATA_WAREHOUSES.length]);
  }

  return Array.from(result);
};

export const getArticleDataTags = (
  article: Article,
  customTagsMap: Record<string, string[]>,
  legacyTagsMap: Record<string, string[]> = {},
): string[] => {
  const result = new Set<string>([
    ...(article.tags || []),
    ...(customTagsMap[article.id] || []),
    ...(legacyTagsMap[article.id] || []),
  ]);
  const content = `${article.title || ""} ${article.snippet || ""} ${article.keyword || ""}`.toLowerCase();

  if (article.tonal === "negative" || article.isAlerted) {
    result.add("重大敏感");
  }
  if (article.tonal === "positive") {
    result.add("正面宣传");
  }
  if (
    content.includes("谣言") ||
    content.includes("不实") ||
    content.includes("澄清") ||
    content.includes("歪曲") ||
    content.includes("虚假")
  ) {
    result.add("不实谣言");
  }
  if (
    content.includes("高校") ||
    content.includes("大学") ||
    content.includes("毕业生") ||
    content.includes("学院") ||
    content.includes("校园")
  ) {
    result.add("重点高校");
  }
  if (
    content.includes("民生") ||
    content.includes("物业") ||
    content.includes("业主") ||
    content.includes("食堂") ||
    content.includes("供水") ||
    content.includes("交通") ||
    content.includes("便民")
  ) {
    result.add("民生诉求");
  }
  if (
    content.includes("生态") ||
    content.includes("秦岭") ||
    content.includes("环保") ||
    content.includes("绿色") ||
    content.includes("新能源")
  ) {
    result.add("生态环保");
  }
  if (
    content.includes("文旅") ||
    content.includes("旅游") ||
    content.includes("华山") ||
    content.includes("兵马俑")
  ) {
    result.add("文旅热点");
  }

  const hash = getArticleHash(String(article.id || ""));
  if (result.size === 0) {
    result.add(ALL_DATA_TAGS[hash % ALL_DATA_TAGS.length]);
  }

  return Array.from(result);
};

export const doesArticleMatchCommonSource = (article: Article, sourceName: string): boolean => {
  const s = sourceName.trim().toLowerCase();
  if (!s) return false;
  const p = `${article.publisher || ""} ${article.sourceTag || ""} ${article.accountProfile?.platform || ""} ${article.domain || ""}`.toLowerCase();

  if (s === "新浪微博" || s === "微博") return p.includes("微博") || p.includes("weibo") || p.includes("wb");
  if (s === "抖音") return p.includes("抖音") || p.includes("douyin");
  if (s === "微信") return (p.includes("微信") && !p.includes("视频号")) || p.includes("公众号") || p.includes("订阅号");
  if (s === "微信视频号") return p.includes("视频号");
  if (s === "快手") return p.includes("快手") || p.includes("kuaishou");
  if (s === "小红书") return p.includes("小红书");
  if (s === "今日头条") return p.includes("头条") || p.includes("toutiao");
  if (s === "哔哩哔哩") return p.includes("哔哩哔哩") || p.includes("b站") || p.includes("bilibili");
  if (s === "知乎") return p.includes("知乎") || p.includes("zhihu");
  if (s === "澎湃新闻") return p.includes("澎湃");
  if (s === "人民网") return p.includes("人民网") || p.includes("人民日报");
  return p.includes(s);
};

import React from "react";
import { Newspaper, Tv, Radio, MessageSquare, Globe } from "lucide-react";

export interface MediaClassificationResult {
  category: "新闻媒体" | "政务发布" | "商业媒体" | null;
  level: string | null;
}

export const getMediaChannelLabel = (
  sourceTag: string,
  mediaType?: string,
): string => {
  const tag = sourceTag || "";
  if (
    tag.includes("社交") ||
    tag.includes("微博") ||
    tag.includes("微信") ||
    tag === "社交媒体"
  ) {
    return "社交媒体";
  }
  if (tag.includes("短视频") || mediaType === "short_video") {
    return "短视频";
  }
  if (
    tag.includes("长视频") ||
    tag.includes("视频网络") ||
    mediaType === "video"
  ) {
    return "长视频";
  }
  if (tag.includes("问政")) {
    return "问政平台";
  }
  if (tag.includes("互动") || tag.includes("栏目")) {
    return "互动栏目";
  }
  if (tag.includes("电视") || tag.includes("cctv") || tag.includes("CCTV")) {
    return "电视直播";
  }
  if (
    tag.includes("报纸") ||
    tag.includes("纸媒") ||
    tag.includes("新闻周刊") ||
    tag.includes("华商报") ||
    tag.includes("南方周末")
  ) {
    return "纸媒";
  }
  if (
    tag.includes("网站") ||
    tag.includes("新华社") ||
    tag === "网站" ||
    tag === "新华社官网"
  ) {
    return "网站";
  }
  if (
    tag.includes("APP") ||
    tag.includes("app") ||
    tag.includes("客户端") ||
    tag === "APP客户端"
  ) {
    return "APP";
  }
  if (tag.includes("广播") || tag.includes("电台") || mediaType === "audio") {
    return "广播直播";
  }

  const directMaps: { [key: string]: string } = {
    广播: "广播直播",
    电视: "电视直播",
    社交媒体: "社交媒体",
    网站: "网站",
    视频网络: "长视频",
    报纸: "纸媒",
    新闻周刊: "纸媒",
    短视频: "短视频",
    APP客户端: "APP",
    APP: "APP",
  };
  if (directMaps[tag]) return directMaps[tag];
  return tag || "网站";
};

export const getMediaClassificationInfo = (article: Article): MediaClassificationResult => {
  let category: "新闻媒体" | "政务发布" | "商业媒体" | null = null;
  let level: string | null = article.mediaLevel || null;

  if (article.mediaAttribute === "新闻媒体" || article.mediaAttribute === "政务发布" || article.mediaAttribute === "商业媒体") {
    category = article.mediaAttribute;
  }

  if (!category && article.sourceTypeTag) {
    if (article.sourceTypeTag.includes("新闻媒体")) category = "新闻媒体";
    else if (article.sourceTypeTag.includes("政务发布") || article.sourceTypeTag.includes("政府机构")) category = "政务发布";
    else if (article.sourceTypeTag.includes("商业媒体")) category = "商业媒体";

    if (!level) {
      if (article.sourceTypeTag.includes("中央级部委级") || article.sourceTypeTag.includes("部委级")) level = "中央级部委级";
      else if (article.sourceTypeTag.includes("中央级")) level = "中央级";
      else if (article.sourceTypeTag.includes("省级")) level = "省级";
      else if (article.sourceTypeTag.includes("地市级")) level = "地市级";
      else if (article.sourceTypeTag.includes("区县级")) level = "区县级";
      else if (article.sourceTypeTag.includes("乡镇级")) level = "乡镇级";
    }
  }

  const pub = (article.publisher || "").toLowerCase();
  const title = (article.title || "").toLowerCase();
  const snippet = (article.snippet || "").toLowerCase();
  const text = `${pub} ${title} ${snippet}`;

  if (!category) {
    if (
      pub.includes("司法") || pub.includes("交警") || pub.includes("政府") || pub.includes("发布") ||
      pub.includes("公安") || pub.includes("网信") || pub.includes("教育局") || pub.includes("宣传部") ||
      pub.includes("应急") || pub.includes("住建") || pub.includes("纪检")
    ) {
      category = "政务发布";
    } else if (
      pub.includes("日报") || pub.includes("晚报") || pub.includes("晨报") || pub.includes("时报") ||
      pub.includes("cctv") || pub.includes("新华社") || pub.includes("人民网") || pub.includes("央视") ||
      pub.includes("电视台") || pub.includes("广播") || pub.includes("黄河") || pub.includes("社会报") ||
      pub.includes("新闻") || pub.includes("报社") || article.mediaType === "newspaper"
    ) {
      category = "新闻媒体";
    } else if (
      pub.includes("今日头条") || pub.includes("网易") || pub.includes("新浪") || pub.includes("搜狐") ||
      pub.includes("凤凰") || pub.includes("腾讯") || pub.includes("消费保") || pub.includes("澎湃") ||
      pub.includes("商业") || pub.includes("经济观察") || pub.includes("虎嗅") || pub.includes("36氪")
    ) {
      category = "商业媒体";
    }
  }

  if (!category) {
    return { category: null, level: null };
  }

  if (category === "商业媒体") {
    return { category, level: null };
  }

  if (!level) {
    if (text.includes("部委") || text.includes("中央级部委级") || pub.includes("部委")) {
      level = "中央级部委级";
    } else if (pub.includes("cctv") || pub.includes("央视") || pub.includes("新华社") || pub.includes("人民网") || text.includes("国家级") || text.includes("全国")) {
      level = "中央级";
    } else if (pub.includes("省") || text.includes("陕西省") || text.includes("江苏") || pub.includes("陕西广播") || pub.includes("陕西电视台")) {
      level = "省级";
    } else if (pub.includes("市") || text.includes("西安") || text.includes("郑州") || text.includes("达州") || text.includes("榆林") || text.includes("南昌") || text.includes("桂林")) {
      level = "地市级";
    } else if (pub.includes("区") || pub.includes("县") || text.includes("澄城县") || text.includes("雁塔区") || text.includes("碑林区") || text.includes("长安区")) {
      level = "区县级";
    } else if (pub.includes("镇") || pub.includes("村") || pub.includes("乡") || text.includes("街道") || text.includes("乡镇")) {
      level = "乡镇级";
    } else {
      level = "地市级";
    }
  }

  return { category, level };
};

export function parsePublisherInfo(publisher: string = "", sourceTag?: string) {
  if (!publisher) {
    return { platform: sourceTag || "全网媒体", author: "佚名", hasSeparate: false };
  }
  const parts = publisher.split(/\s*[·・]\s*/);
  if (parts.length > 1 && parts[0]?.trim() && parts[1]?.trim()) {
    return {
      platform: parts[0].trim(),
      author: parts.slice(1).join(" · ").trim(),
      hasSeparate: true,
    };
  }
  return {
    platform: sourceTag || publisher.trim(),
    author: publisher.trim(),
    hasSeparate: false,
  };
}

export function PlatformIcon({
  publisher = "",
  sourceTag = "",
  mediaType = "",
}: {
  publisher?: string;
  sourceTag?: string;
  mediaType?: string;
}) {
  const p = (publisher || "").toLowerCase();
  const s = (sourceTag || "").toLowerCase();
  const m = (mediaType || "").toLowerCase();

  if (
    p.includes("微博") ||
    s.includes("微博") ||
    p.includes("达州司法") ||
    p.includes("乖乖她妈") ||
    p.includes("西安交警")
  ) {
    return (
      <span
        title="新浪微博"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#FA2F2F] text-white shrink-0 shadow-2xs"
      >
        <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-current" aria-label="新浪微博">
          <path d="M9.8 19.3c-4.4 0-8-2.6-8-5.8 0-3.3 3.7-5.9 8.2-5.9 4.6 0 8.1 2.6 8.1 5.9 0 3.2-3.6 5.8-8.3 5.8zm-.1-10.2c-3.7 0-6.7 2-6.7 4.5 0 2.4 2.9 4.4 6.6 4.4s6.7-2 6.7-4.4c0-2.5-3-4.5-6.6-4.5zm11.5-2.7c-.5-.2-1-.4-1.6-.5.4-.7.6-1.5.6-2.4 0-2.5-2.2-4.5-4.9-4.5-.7 0-1.4.1-2 .4-.4-.5-.9-.9-1.5-1.1-.3-.1-.6-.2-.9-.2-2.1 0-3.8 1.4-3.8 3.1 0 .6.2 1.2.6 1.7-2.6.4-4.8 1.9-5.9 3.9-.3.5-.1 1.2.4 1.5.5.3 1.2.1 1.5-.4.8-1.5 2.5-2.6 4.6-2.9.3.2.7.3 1.1.3 1.5 0 2.8-.9 3.1-2.2.4-.2.9-.3 1.4-.3 1.8 0 3.2 1.3 3.2 2.9 0 .8-.4 1.5-1 2-.2.2-.4.4-.6.6-.4.4-.4 1 0 1.4.2.2.5.3.7.3.3 0 .5-.1.7-.3.3-.3.6-.6.9-.9.4.1.8.3 1.2.5.5.3 1.2.1 1.4-.4.3-.5.1-1.2-.4-1.5z" />
        </svg>
      </span>
    );
  }

  if (
    p.includes("抖音") ||
    s.includes("抖音") ||
    s.includes("短视频") ||
    m === "short_video" ||
    p.includes("快手") ||
    p.includes("视频号")
  ) {
    return (
      <span
        title="抖音短视频"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-black text-white shrink-0 shadow-2xs"
      >
        <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-current" aria-label="抖音">
          <path d="M19.5 7.5a6.5 6.5 0 0 1-4.5-1.9v8.9a5.5 5.5 0 1 1-5.5-5.5c.3 0 .7 0 1 .1v3.2a2.5 2.5 0 1 0 2 2.4V2h3.5a6.5 6.5 0 0 0 3.5 5.5z" />
        </svg>
      </span>
    );
  }

  if (
    p.includes("报") ||
    s.includes("报") ||
    s.includes("纸媒") ||
    m === "newspaper" ||
    p.includes("社") ||
    p.includes("早读")
  ) {
    return (
      <span
        title="中国社会报 / 纸媒期刊"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#78350F] text-amber-50 shrink-0 shadow-2xs"
      >
        <Newspaper className="w-2.5 h-2.5" />
      </span>
    );
  }

  if (
    p.includes("电视") ||
    p.includes("cctv") ||
    p.includes("电视台") ||
    s.includes("电视")
  ) {
    return (
      <span
        title="电视直播"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#4F46E5] text-white shrink-0 shadow-2xs"
      >
        <Tv className="w-2.5 h-2.5" />
      </span>
    );
  }

  if (
    p.includes("广播") ||
    p.includes("fm") ||
    s.includes("广播") ||
    m === "audio"
  ) {
    return (
      <span
        title="广播电台"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#059669] text-white shrink-0 shadow-2xs"
      >
        <Radio className="w-2.5 h-2.5" />
      </span>
    );
  }

  if (p.includes("微信") || p.includes("公众号")) {
    return (
      <span
        title="微信公众平台"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#10B981] text-white shrink-0 shadow-2xs"
      >
        <MessageSquare className="w-2.5 h-2.5" />
      </span>
    );
  }

  return (
    <span
      title="互联网网站平台"
      className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#2563EB] text-white shrink-0 shadow-2xs"
    >
      <Globe className="w-2.5 h-2.5" />
    </span>
  );
}


export function formatIpProvinceCity(article: { ipRegion?: string; ipAddressDesc?: string; [key: string]: any }): string {
  if (article.ipRegion && article.ipAddressDesc) {
    return `${article.ipRegion}·${article.ipAddressDesc}`;
  }
  return article.ipRegion || article.ipAddressDesc || "-";
}

export function getArticlePubProperty(article: { publicationType?: string; isOriginal?: boolean; [key: string]: any }): string {
  if (article.publicationType) return article.publicationType;
  if (article.isOriginal) return "原创";
  return "转发";
}

export const HighlightedText: React.FC<{
  text?: string;
  highlightKeywords?: any;
  className?: string;
}> = ({ text = "", highlightKeywords = [], className = "" }) => {
  if (!text) return null;
  let kwList: string[] = [];
  if (Array.isArray(highlightKeywords)) {
    kwList = highlightKeywords;
  } else if (typeof highlightKeywords === "string") {
    kwList = [highlightKeywords];
  } else if (highlightKeywords && typeof highlightKeywords === "object") {
    if (typeof (highlightKeywords as any)[Symbol.iterator] === "function") {
      kwList = Array.from(highlightKeywords as any);
    }
  }
  const validKeywords = kwList
    .filter((kw) => typeof kw === "string" && kw.trim().length > 0)
    .map((kw) => kw.trim());

  if (validKeywords.length === 0) {
    return <span className={className}>{text}</span>;
  }
  try {
    const escaped = validKeywords.map((kw) => kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "gi");
    const parts = text.split(regex);
    return (
      <span className={className}>
        {parts.map((part, i) =>
          validKeywords.some((kw) => kw.toLowerCase() === part.toLowerCase()) ? (
            <mark key={i} className="bg-amber-200 text-amber-900 px-0.5 rounded font-medium">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </span>
    );
  } catch {
    return <span className={className}>{text}</span>;
  }
};
