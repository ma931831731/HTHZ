export type SentimentType = '全部' | '负面' | '正面' | '中性';
export type PlatformCategory = 'APP' | '社交媒体' | '短视频' | '长视频' | '电视' | '广播';
export type MediaLevel = '央级' | '省委' | '省级' | '市级' | '部委级';
export type MediaAttribute = '商业媒体' | '新闻媒体' | '政务媒体';

export interface AlertItem {
  id: string;
  title: string;
  highlightedTitleWords: string[]; // List of words to highlight in red
  sentiment: '负' | '正' | '中';
  sentimentLabel: string;
  platformCategory?: PlatformCategory;
  mediaAttribute?: MediaAttribute;
  mediaLevel?: MediaLevel; // Only present for 新闻媒体 and 政务媒体; undefined for 商业媒体
  tags: string[]; // e.g. ['短视频', '央级', '新闻媒体']
  source: string; // e.g. '抖音', '快手', '新浪微博', 'CCTV-1 综合频道'
  /** 采集来源大类。radio 专指广播音视频，避免用 tv 冒充而把广播误判成视频 */
  sourceType: 'weibo' | 'tv' | 'newspaper' | 'radio';
  author: string;
  authorAvatar?: string;
  uid: string;
  time: string; // e.g. '刚刚', '1天前', '2025-10-30'
  publishTime?: string; // e.g. '2026-10-21 14:32:18'
  date?: string; // e.g. '2026-07-01'
  originalUrl?: string;
  hasInitialAiSummary?: boolean;
  hasInitialDisposal?: boolean;
  hasInitialScreenshot?: boolean;
  customTags?: string[];
  aiSummary?: string;
  disposalAdvice?: string;
  imageLayout: 'three-images' | 'one-image' | 'horizontal-video' | 'vertical-video' | 'plain-text' | 'broadcast' | 'tv' | 'newspaper-with-cover' | 'newspaper-without-cover';
  images: string[];
  audioUrl?: string;
  hasAudio?: boolean;
  province?: string;
  authorIpProvince?: string;
  repoTags?: string[];
  channelType?: 'APP' | '短视频' | '社交媒体' | '网站' | '问政平台' | '纸媒';
  mediaLevel6?: '中央级媒体' | '部委级媒体' | '省级媒体' | '地市级媒体' | '区县级媒体' | '乡镇级媒体';
  /** 入库时间（数据仓库专用）。与 publishTime 不是一回事：默认排序与「今天/近7天」都按这个 */
  collectTime?: string;
  /** 命中的关键词：回答「这条凭什么进我的库」 */
  matchText?: string[];
  /** 命中该条目的监测方案名 */
  schemeName?: string;
  /**
   * 阅读量 / 曝光量（v3.70）：平台回传的原始互动口径。
   * 有值时优先用它（话题数据层的 `clicks` 就是这一项），缺失时由 `engagementOf` 按点赞量派生。
   * 广播等无互动回传的形态恒为 0，列表与详情页整项不渲染。
   */
  readCount?: number;
}

export interface SchemeFeatureConfig {
  hasCategoryStats: boolean; // 舆情分类统计
  hasUnitStats: boolean;     // 涉事单位统计
  hasAreaStats: boolean;     // 涉事区域统计
}

export type TaskVisibilityType = '仅自己可见' | '指定人员可见' | '全员可见';

/** 统计分析的时间窗口 */
export type StatWindow = '今日态势' | '昨日回顾' | '近7日' | '近30日';

export interface WindowStat {
  total: number;
  negative: number;
  neutral: number;
  positive: number;
}

/** 方案级聚合指标：方案入库的是万级数据，列表里只是它命中的当日样本，
 *  所以概览指标必须由方案自己给出，不能用「样本比例 × 总量」外推。
 *  windows 与 totalData / todayNew 同源，保证 Hero 与统计分析页永远不出现两套数字。 */
export interface SchemeStats {
  todayNew: number;
  negCount: number;
  keyMedia: number;
  keyCentral: number;
  windows: Record<StatWindow, WindowStat>;
}

export interface MonitoredTask {
  id: string;
  title: string;
  totalData: number;
  status: '运行中' | '已暂停';
  type: SchemeKind;
  visibility: TaskVisibilityType;
  subTitle?: string; // Parent plan name if any
  createdAt?: string;
  features?: SchemeFeatureConfig;
  description?: string;
  /** 本方案命中的舆情条目（方案详情只看这里面的数据，不再展示全站信息流） */
  itemIds?: string[];
  stats?: SchemeStats;
}

/** 方案可见范围（切换方案面板 / 方案管理统一口径） */
export type SchemeVisibleScope = '仅自己' | '指定人员' | '全员可见';

/** 方案类型 */
export type SchemeKind = '定向方案' | '关键词监测方案' | '精准方案' | '定位方案';

export interface SchemeItem {
  id: string;
  /** 2–8 个字的方案名（全局统一短名） */
  name: string;
  /** 是否开启（开启 / 暂停） */
  enabled: boolean;
  visibility: SchemeVisibleScope;
  schemeType: SchemeKind;
  features?: SchemeFeatureConfig;
}

export interface AudioTrack {
  id: string;
  title: string;
  duration: string; // e.g. "01:30"
  waveData?: number[];
}

export interface SearchHistory {
  id: string;
  query: string;
}

export interface PropagationScheme {
  id: string;
  name: string;
  status: '开启' | '关闭';
  totalData: number;
  type: '专家汇总' | '自建汇总' | 'AI分析';
  createdAt: string;
  /** 话题开启时间（AI 提词回填，格式 YYYY-MM-DD HH:mm:ss） */
  startTime?: string;
  /** 话题结束时间（未填则视为进行中，展示为「至今」；AI 提词默认开启时间 +3 天） */
  endTime?: string;
  /** 今日新增数据量 */
  todayNew?: number;
  keywords?: string[];
  excludeKeywords?: string[];
  /** 排除平台（平台分类，如 APP / 短视频 / 网站 等） */
  excludePlatforms?: string[];
}

export interface OrgMember {
  id: string;
  name: string;
  wechatNickname: string;
  phone: string;
  dept: string;
  avatar: string;
}




