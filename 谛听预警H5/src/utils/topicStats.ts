import { distribute } from './feed';

/* ────────────────────────────────────────────────────────────────────────────
 * 话题「数据统计」页派生层（v3.43，DESIGN 规则 30）
 *
 * 唯一锚点：scheme.totalData = T。
 * 所有卡片 / 图 / 榜单都从这里按权重派生，合计严格对齐：
 *   · 8 天增量序列（列合计）= T，累计末端 = T
 *   · 环节 8 类合计 = T；平台 TOP10 = 92%·T（余下归「其他平台」）
 *   · 情感 正+中+负 = T；媒体属性 = 14.9%·T（新闻 + 政务）
 *   · 6 级媒体「条数」合计 = 媒体属性量（PC 端 99+5+504+363+67+10 = 1,048 的关系）
 *   · 活跃作者 TOP10 合计 = 6.9%·T（子集口径）
 *   · 热词为「词频」独立口径，不参与 T
 *   · 地域两模式（发布区域 / IP 属地）各自合计 = T（见 RegionalHeatmapCard target）
 * ──────────────────────────────────────────────────────────────────────────── */

export interface TopicDayPoint {
  /** 轴标签 MM-DD */
  label: string;
  /** 当日增量 */
  delta: number;
  /** 截至当日累计 */
  cumulative: number;
  pos: number;
  neu: number;
  neg: number;
}

export interface TopicChannel {
  name: string;
  value: number;
  color: string;
  /** 8 天日序列，列和 = 当日增量 */
  daily: number[];
}

export interface TopicPlatform {
  name: string;
  value: number;
  color: string;
}

export interface TopicMediaLevel {
  level: string;
  short: string;
  outlets: number;
  count: number;
  color: string;
}

export interface TopicAuthor {
  name: string;
  value: number;
  badge: string;
  region: string;
}

export interface TopicHotWord {
  word: string;
  value: number;
}

export interface TopicOpinion {
  text: string;
  meta: string;
  share?: number;
}

export interface TopicTrend {
  days: TopicDayPoint[];
  /** 环节多线（TOP4 + 其他），每条含 8 天序列 */
  channels: TopicChannel[];
  peak: { label: string; value: number };
  /** 累计曲线 */
  cumulativeTotal: number;
}

export interface TopicStructure {
  channels: TopicChannel[];
  platforms: TopicPlatform[];
  platformCoverage: number;
  otherPlatform: number;
  platformTotal: number;
  mediaAttr: { news: number; gov: number; total: number };
  mediaLevels: TopicMediaLevel[];
  sentiment: { pos: number; neu: number; neg: number };
  sentimentPercent: { pos: number; neu: number; neg: number };
}

export interface TopicActors {
  platforms: TopicPlatform[];
  authors: TopicAuthor[];
  authorTotal: number;
  mediaLevels: TopicMediaLevel[];
  /** 媒体榜（按发布量），与活跃账号是两份名单 */
  mediaRank: { name: string; value: number; region: string }[];
  /** 榜上 11 家合计条数 */
  mediaRankTotal: number;
  /** 参与话题的媒体总家数（= 6 级家数之和） */
  mediaOutlets: number;
}

export interface TopicContent {
  mediaOpinions: TopicOpinion[];
  netOpinions: TopicOpinion[];
  hotWords: TopicHotWord[];
  hotWordCount: number;
}

/* ── 形状常量（来自 PC 参考图，只做权重，不做绝对值） ─────────────────── */

/** PC 端 8 天增量：1,056 / 961 / 838 / 797 / 768 / 935 / 1,117 / 556，合计 7,028 */
const DAY_SHAPE = [1056, 961, 838, 797, 768, 935, 1117, 556];

/** 每天内部的情感比例（正 / 中 / 负），让三条线不同形状而不是同比例缩放 */
const DAY_SENTIMENT_SHAPE: number[][] = [
  [30, 59, 11], [28, 60, 12], [33, 57, 10], [35, 55, 10],
  [32, 57, 11], [29, 59, 12], [30, 60, 10], [34, 55, 11],
];

/** 环节 8 类权重（PC 环节分布）；颜色拉开色相，避免 5 条线全是深浅不一的棕 */
const CHANNEL_SHAPE: { name: string; weight: number; color: string; peakDay: number }[] = [
  { name: '短视频', weight: 3800, color: '#b3771c', peakDay: 6 },
  { name: '社交媒体', weight: 1780, color: '#d8432f', peakDay: 0 },
  { name: 'APP', weight: 900, color: '#185fa5', peakDay: 5 },
  { name: '网站', weight: 470, color: '#2e9e5f', peakDay: 2 },
  { name: '广电', weight: 260, color: '#7f77dd', peakDay: 4 },
  { name: '电视直播', weight: 120, color: '#c9881c', peakDay: 1 },
  { name: '报纸', weight: 90, color: '#94600f', peakDay: 3 },
  { name: '互动栏目', weight: 70, color: '#dcc493', peakDay: 7 },
];

/** 平台 TOP10（PC 来源统计：合计 6,467 / 总量 7,028 = 92.0%） */
const PLATFORM_SHAPE: { name: string; weight: number; color: string }[] = [
  { name: '抖音', weight: 2822, color: '#d8432f' },
  { name: '微信公众号', weight: 1761, color: '#2e9e5f' },
  { name: '今日头条', weight: 834, color: '#d8432f' },
  { name: '新浪微博', weight: 261, color: '#c9881c' },
  { name: '百家号', weight: 232, color: '#b3771c' },
  { name: '搜狐号', weight: 172, color: '#94600f' },
  { name: '腾讯新闻', weight: 166, color: '#185fa5' },
  { name: '抖音号', weight: 92, color: '#d8432f' },
  { name: '微信视频号', weight: 66, color: '#2e9e5f' },
  { name: '网易号', weight: 61, color: '#8c6a2f' },
];

/** 平台可识别覆盖率（92.0%）与媒体属性占比（1,048 / 7,028 = 14.9%） */
const PLATFORM_COVERAGE = 0.92;
const MEDIA_SHARE = 0.149;

/** 6 级媒体：家数为 PC 实际家数，条数权重来自 PC 各级条数 */
const MEDIA_LEVEL_SHAPE: { level: string; short: string; outlets: number; weight: number; color: string }[] = [
  { level: '中央级媒体', short: '中央', outlets: 17, weight: 99, color: '#185fa5' },
  { level: '部委级媒体', short: '部委', outlets: 4, weight: 5, color: '#d4537e' },
  { level: '省级媒体', short: '省级', outlets: 99, weight: 504, color: '#b3771c' },
  { level: '地市级媒体', short: '地市', outlets: 79, weight: 363, color: '#2e9e5f' },
  { level: '区县级媒体', short: '区县', outlets: 43, weight: 67, color: '#7f77dd' },
  { level: '乡镇级媒体', short: '乡镇', outlets: 10, weight: 10, color: '#d85a30' },
];

/** 活跃作者 TOP10（v3.46：由 11 收敛为 10，账号榜与其他 TOP10 榜对齐） */
const AUTHOR_SHAPE: { name: string; weight: number; badge: string; region: string }[] = [
  { name: '新浪财经', weight: 125, badge: '蓝V', region: '北京' },
  { name: '九派观天下', weight: 52, badge: '媒体', region: '湖北' },
  { name: '九派快讯', weight: 48, badge: '媒体', region: '湖北' },
  { name: '光明网', weight: 39, badge: '媒体', region: '北京' },
  { name: '华商网', weight: 39, badge: '媒体', region: '陕西' },
  { name: '陕西都市快报', weight: 36, badge: '媒体', region: '陕西' },
  { name: '九派天气通', weight: 34, badge: '媒体', region: '湖北' },
  { name: '陕西新闻广播', weight: 32, badge: '媒体', region: '陕西' },
  { name: '陕西网', weight: 31, badge: '媒体', region: '陕西' },
  { name: '起点新闻', weight: 27, badge: '媒体', region: '陕西' },
];

/** 媒体榜（按发布量）：与活跃账号分开，避免两张卡出现同一批名字 */
const MEDIA_RANK_SHAPE: { name: string; region: string; weight: number }[] = [
  { name: '华商网', region: '陕西', weight: 163 },
  { name: '陕西都市快报', region: '陕西', weight: 121 },
  { name: '起点新闻', region: '陕西', weight: 98 },
  { name: '西部网', region: '陕西', weight: 86 },
  { name: '陕西网', region: '陕西', weight: 74 },
  { name: '新京报', region: '北京', weight: 66 },
  { name: '人民网舆情', region: '北京', weight: 58 },
  { name: '澎湃新闻', region: '上海', weight: 47 },
  { name: '央视新闻', region: '北京', weight: 41 },
  { name: '九派新闻', region: '湖北', weight: 35 },
  { name: '极目新闻', region: '湖北', weight: 28 },
];

/** 榜上 11 家占媒体类总量的比例，其余为未上榜媒体 */
const MEDIA_RANK_SHARE = 0.59;

/** 热词 TOP10（PC 词频） */
const HOT_WORD_TOP = [
  { word: '价格', value: 2217 }, { word: '网暴', value: 1822 }, { word: '工作', value: 1618 },
  { word: '岗位', value: 1504 }, { word: '西安', value: 1168 }, { word: '中国', value: 1147 },
  { word: '降温', value: 1127 }, { word: '招聘', value: 1094 }, { word: '地区', value: 1049 },
  { word: '天气', value: 997 },
];

const HOT_WORD_REST = [
  '高陵', '打人', '警方', '通报', '视频', '冲突', '调查', '伤者', '处置', '回应',
  '舆情', '媒体', '网友', '关注', '热议', '路段', '行车', '剐蹭', '争执', '肢体',
  '监控', '商户', '事发', '传言', '核查', '说明', '官方', '介入', '稳定', '医院',
  '治疗', '家属', '责任', '道歉', '赔偿', '法律', '交通', '安全', '执法', '辟谣',
];

/* ── 派生 ──────────────────────────────────────────────────────────────── */

/** 把总量按形状分配到 8 天，返回每天增量；合计严格等于 total */
function splitByDays(total: number): number[] {
  return distribute(total, DAY_SHAPE);
}

/** 把 8 点基础形状线性重采样到 n 点，保证窗口天数变化时曲线形态还在 */
function resample(shape: number[], n: number): number[] {
  if (shape.length === n) return [...shape];
  if (n === 1) return [shape[shape.length - 1]];
  return Array.from({ length: n }, (_, i) => {
    const pos = (i * (shape.length - 1)) / (n - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(shape.length - 1, lo + 1);
    const w = pos - lo;
    return shape[lo] * (1 - w) + shape[hi] * w;
  });
}

const DEFAULT_LABELS = ['11-10', '11-11', '11-12', '11-13', '11-14', '11-15', '11-16', '11-17'];

/** 由方案的实际起止时间生成轴标签，避免出现「范围到 11-11、轴却画到 11-17」 */
export function buildDayLabels(start?: string, end?: string): string[] {
  if (!start || !end) return DEFAULT_LABELS;
  const s = new Date(`${start.slice(0, 10)}T00:00:00`);
  const e = new Date(`${end.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return DEFAULT_LABELS;
  const days = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  if (days < 2 || days > 31) return DEFAULT_LABELS;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(s.getTime() + i * 86400000);
    return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
}

/** 传播时长：起止时间差，取「X 天 Y 时」 */
export function computeDuration(start?: string, end?: string): string {
  if (!start || !end) return '7 天 17 时';
  const s = new Date(start.replace(' ', 'T'));
  const e = new Date(end.replace(' ', 'T'));
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) return '7 天 17 时';
  const hours = Math.max(1, Math.round((e.getTime() - s.getTime()) / 3600000));
  return `${Math.floor(hours / 24)} 天 ${hours % 24} 时`;
}

/** 每天内部按比例再拆（列和 = 当天增量，严格） */
function splitWithinDay(dayTotal: number, weights: number[]): number[] {
  return distribute(dayTotal, weights);
}

export function computeTopicTrend(total: number, start?: string, end?: string, todayNew = 0): TopicTrend {
  const labels = buildDayLabels(start, end);
  const n = labels.length;
  // 最后一天是「今日」：增量直接取 Hero 的今日新增，柱顶数字与 Hero 对得上；其余天数分摊剩余量
  const useToday = todayNew > 0 && todayNew < total && n >= 2;
  const deltas = useToday
    ? [...distribute(total - todayNew, resample(DAY_SHAPE, n - 1)), todayNew]
    : distribute(total, resample(DAY_SHAPE, n));

  // 情感三条线：先定全局正/中/负（与情感倾向卡同一份 distribute），再按「当天增量 × 当天占比」铺到 n 天，
  // 这样三条线的合计严格等于情感卡的数字，不会出现 1,005 与 1,017 打架
  const [totalPos, totalNeu, totalNeg] = distribute(total, [31, 58, 11]);
  const ratioOf = (idx: number) => resample(DAY_SENTIMENT_SHAPE.map(r => r[idx]), n);
  const posRatio = ratioOf(0);
  const neuRatio = ratioOf(1);
  const negRatio = ratioOf(2);
  const posDays = distribute(totalPos, deltas.map((d, i) => d * posRatio[i]));
  const neuDays = distribute(totalNeu, deltas.map((d, i) => d * neuRatio[i]));
  const negDays = distribute(totalNeg, deltas.map((d, i) => d * negRatio[i]));

  let acc = 0;
  const days: TopicDayPoint[] = deltas.map((delta, i) => {
    acc += delta;
    return { label: labels[i], delta, cumulative: acc, pos: posDays[i], neu: neuDays[i], neg: negDays[i] };
  });

  // 环节：先算 n 天总量，再按「渠道 × 日」的峰谷形状铺到每天（列和 = 当天增量）
  const channelTotals = distribute(total, CHANNEL_SHAPE.map(c => c.weight));
  const grid = channelTotals.map((_, ci) =>
    deltas.map((_, di) => {
      const peak = Math.round((CHANNEL_SHAPE[ci].peakDay * (n - 1)) / 7);
      const dist = Math.abs(di - peak);
      return dist === 0 ? 1.6 : dist === 1 ? 1.15 : 0.72;
    }),
  );
  // 列归一：保证每天总量与 deltas 一致
  const dailyMatrix = deltas.map((_, di) => {
    const colWeights = grid.map(row => row[di]);
    return splitWithinDay(deltas[di], colWeights);
  });

  const channels: TopicChannel[] = CHANNEL_SHAPE.map((c, ci) => ({
    name: c.name,
    value: channelTotals[ci],
    color: c.color,
    daily: dailyMatrix.map(col => col[ci]),
  }));

  const peakIdx = deltas.indexOf(Math.max(...deltas));

  return {
    days,
    channels,
    peak: { label: labels[peakIdx], value: deltas[peakIdx] },
    cumulativeTotal: total,
  };
}

export function computeTopicStructure(total: number): TopicStructure {
  const channelTotals = distribute(total, CHANNEL_SHAPE.map(c => c.weight));
  const channels: TopicChannel[] = CHANNEL_SHAPE.map((c, i) => ({
    name: c.name,
    value: channelTotals[i],
    color: c.color,
    daily: [],
  }));

  const platformTotal = Math.round(total * PLATFORM_COVERAGE);
  const platformValues = distribute(platformTotal, PLATFORM_SHAPE.map(p => p.weight));
  const platforms: TopicPlatform[] = PLATFORM_SHAPE.map((p, i) => ({
    name: p.name,
    value: platformValues[i],
    color: p.color,
  }));

  const mediaTotal = Math.round(total * MEDIA_SHARE);
  const news = Math.round(mediaTotal * 0.8);
  const gov = mediaTotal - news;

  const levelCounts = distribute(mediaTotal, MEDIA_LEVEL_SHAPE.map(m => m.weight));
  const mediaLevels: TopicMediaLevel[] = MEDIA_LEVEL_SHAPE.map((m, i) => ({
    level: m.level,
    short: m.short,
    outlets: m.outlets,
    count: levelCounts[i],
    color: m.color,
  }));

  const [pos, neu, neg] = distribute(total, [31, 58, 11]);

  return {
    channels,
    platforms,
    platformCoverage: platformTotal,
    otherPlatform: total - platformTotal,
    platformTotal,
    mediaAttr: { news, gov, total: mediaTotal },
    mediaLevels,
    sentiment: { pos, neu, neg },
    sentimentPercent: {
      pos: (pos / total) * 100,
      neu: (neu / total) * 100,
      neg: (neg / total) * 100,
    },
  };
}

export function computeTopicActors(total: number, mediaLevels: TopicMediaLevel[]): TopicActors {
  const authorTotal = Math.round(total * 0.069);
  const authorValues = distribute(authorTotal, AUTHOR_SHAPE.map(a => a.weight));
  const authors: TopicAuthor[] = AUTHOR_SHAPE.map((a, i) => ({
    name: a.name,
    value: authorValues[i],
    badge: a.badge,
    region: a.region,
  }));

  // 媒体榜：从媒体类总量里切出榜上 11 家的份额，其余归未上榜媒体
  const mediaTotal = mediaLevels.reduce((s, l) => s + l.count, 0);
  const mediaRankTotal = Math.round(mediaTotal * MEDIA_RANK_SHARE);
  const rankValues = distribute(mediaRankTotal, MEDIA_RANK_SHAPE.map(m => m.weight));
  const mediaRank = MEDIA_RANK_SHAPE.map((m, i) => ({
    name: m.name,
    value: rankValues[i],
    region: m.region,
  })).sort((a, b) => b.value - a.value);

  const platformTotal = Math.round(total * PLATFORM_COVERAGE);
  const platformValues = distribute(platformTotal, PLATFORM_SHAPE.map(p => p.weight));
  const platforms: TopicPlatform[] = PLATFORM_SHAPE.map((p, i) => ({
    name: p.name,
    value: platformValues[i],
    color: p.color,
  }));

  return {
    platforms,
    authors,
    authorTotal,
    mediaLevels,
    mediaRank,
    mediaRankTotal: mediaRank.reduce((s, m) => s + m.value, 0),
    mediaOutlets: mediaLevels.reduce((s, l) => s + l.outlets, 0),
  };
}

export function computeTopicContent(total: number): TopicContent {
  // 词频口径：以 T 为量纲缩放，但明确不属于「信息量」
  const factor = total / 7028;
  const hotWords: TopicHotWord[] = [
    ...HOT_WORD_TOP.map(w => ({ word: w.word, value: Math.round(w.value * factor) })),
    ...HOT_WORD_REST.map((word, i) => ({
      word,
      value: Math.max(3, Math.round((950 - i * 18) * factor)),
    })),
  ];

  const mediaOpinions: TopicOpinion[] = [
    { text: '警方通报措辞克制但信息量不足，伤者伤情与处置流程仍是舆论追问的焦点。', meta: '华商网 · 11-07 09:20' },
    { text: '短视频首发两小时后本地资讯号密集转载，传播路径呈现「先视频、后图文」的典型特征。', meta: '陕西都市快报 · 11-07 11:05' },
    { text: '跨省媒体介入报道明显早于属地回应，说明响应时效与信息发布节奏仍有提升空间。', meta: '新京报 · 11-08 08:40' },
    { text: '舆情峰值出现在通报发布当晚，通报本身成为二次传播的引爆点，而非降温手段。', meta: '人民网舆情 · 11-11 21:15' },
  ];

  const netShares = [18.18, 12.12, 10.61, 9.09, 7.58];
  const netTexts = [
    '关注伤者伤情与后续处置结果，希望尽快公布完整时间线',
    '质疑现场处置是否存在执法不当，要求公开执法记录',
    '认为通报应说明处置过程而非只给结论',
    '呼吁公布完整监控视频以回应质疑',
    '讨论事发路段交通秩序与日常管理问题',
  ];

  return {
    mediaOpinions,
    netOpinions: netTexts.map((text, i) => ({
      text,
      meta: `${netShares[i].toFixed(2)}%`,
      share: netShares[i],
    })),
    hotWords,
    hotWordCount: hotWords.length,
  };
}

/** 概览四宫格：总信息量 / 来源平台 / 热门平台 / 传播时长 */
export function computeTopicOverview(total: number) {
  const platformCount = 99;
  const hotPlatform = PLATFORM_SHAPE[0].name;
  return {
    total,
    platformCount,
    hotPlatform,
    duration: '7 天 17 小时',
  };
}

/**
 * 话题级累计互动量（v3.71，DESIGN 规则 57）。
 *
 * 与「数据统计」15 张卡同源，唯一锚点仍是 scheme.totalData = T。
 * 口径是「该话题全部信息的累计互动」，绝不是「全部信息」里 3~22 条样本的和 ——
 * 否则会与 Hero 的 9,245 条总量打架（样本求和看起来只有几百）。
 *
 * 固定漏斗系数保证：阅读恒为四项最大，点赞 > 评论 > 转发，永不倒挂；
 * 同一个 T 每次派生结果完全一致，不随页签 / 搜索 / 键盘态抖动。
 * 返回顺序即展示顺序：阅读 → 转发 → 评论 → 点赞（与列表卡片一致）。
 */
export interface TopicEngagement {
  reads: number;
  forwards: number;
  comments: number;
  likes: number;
}

export function computeTopicEngagement(total: number): TopicEngagement {
  const t = Math.max(0, Math.round(total));
  const reads = Math.round(t * 356);
  const likes = Math.round(reads * 0.14);
  const comments = Math.round(likes * 0.19);
  const forwards = Math.round(likes * 0.13);
  return { reads, forwards, comments, likes };
}

/** 省份抽屉用：把一个省的条数拆成平台 TOP3（合计 = 该省条数） */
export function computeProvinceBreakdown(count: number) {
  const values = distribute(count, PLATFORM_SHAPE.map(p => p.weight));
  const platforms = PLATFORM_SHAPE.map((p, i) => ({ name: p.name, value: values[i], color: p.color }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  return { platforms };
}
