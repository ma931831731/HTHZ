import type { AlertItem, PlatformCategory, SchemeStats, StatWindow, WindowStat } from '../types';
import { MOCK_TODAY } from '../data';

/**
 * 实时监测信息流 · 派生规则
 *
 * 设计原则：所有数值都必须能从既有 mock 字段推导出来，不新增「看起来像真的」的假字段。
 * 1) 内容形态 ← imageLayout（数据层已有 9 种版式）
 * 2) 热度指数 ← id 的稳定哈希 + 媒体级别 + 情感（同一篇文章每次进页面数值一致）
 * 3) 发布时间 ← date + publishTime（比「3天前」更适合值班判断）
 * 4) 方案级指标 ← 方案圈定的样本 × totalData 折算，比例真实、量级与总量自洽
 */

export type FeedForm = '全部' | '短视频' | '图文' | '图片' | '文字';
export type FeedQuick = '全部' | '负面' | '重点媒体' | '已入库';

export const FEED_FORMS: FeedForm[] = ['全部', '短视频', '图文', '图片', '文字'];

/** 省部级以上 = 政企最需要盯的一档，快捷筛选与 Hero 指标共用 */
const KEY_LEVELS = ['中央级媒体', '部委级媒体', '省级媒体'];

export function isKeyMedia(item: AlertItem): boolean {
  return !!item.mediaLevel6 && KEY_LEVELS.includes(item.mediaLevel6);
}

export function isCentralMedia(item: AlertItem): boolean {
  return item.mediaLevel6 === '中央级媒体';
}

/** 9 种版式收敛成 4 类（+ 全部），对应规范 §5 的五形态 */
export function feedFormOf(item: AlertItem): Exclude<FeedForm, '全部'> {
  switch (item.imageLayout) {
    case 'horizontal-video':
    case 'vertical-video':
    case 'tv':
    case 'broadcast':
      return '短视频';
    case 'three-images':
      return '图片';
    case 'plain-text':
      return '文字';
    default:
      return '图文';
  }
}

/** 稳定哈希，保证同一 id 每次得到同一热度，不会刷新就跳 */
function hashCode(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) % 100000;
  }
  return h;
}

/**
 * 平台分类（标签行第 2 位）。
 * 后端字段 platformCategory 优先；缺失时按「版式 + 来源」兜底。
 * 不用 sourceType 兜底：央视新闻客户端的 sourceType 也是 tv，按它判断会把图文误标成电视。
 */
export function platformCategoryOf(item: AlertItem): PlatformCategory {
  if (item.platformCategory) return item.platformCategory;
  const s = item.source;
  if (item.imageLayout === 'broadcast' || /广播|电台/.test(s)) return '广播';
  if (item.imageLayout === 'tv' || /CCTV|卫视|电视台|综合频道/.test(s)) return '电视';
  if (/抖音|快手|视频号/.test(s)) return '短视频';
  if (/哔哩|B站/.test(s)) return '长视频';
  if (/微博|微信|小红书/.test(s)) return '社交媒体';
  return 'APP';
}

/**
 * 发文位置（地域）：v3.18 起只服务综合搜索的「发文位置」维度与地域标签，
 * 筛选面板不再设该条件。所有地域判定共用这一份派生，避免同义不同源。
 * 优先取采集侧地域字段，缺失时回落作者 IP 属地，两者都无则为空串。
 */
export function postLocationOf(item: AlertItem): string {
  return item.province ?? item.authorIpProvince ?? '';
}

export interface Engagement {
  /** 阅读量 / 曝光量（v3.70）。0 = 平台没有回传，卡片与详情页整项不渲染 */
  reads: number;
  forwards: number;
  comments: number;
  likes: number;
}

/**
 * 「12.4万」「1.2亿」「3,120」→ 数字（v3.70）。
 * 话题数据层把阅读量存成了中文量级字符串，这里统一解析成数值，
 * 再交给 formatEngagement 反向格式化，保证列表与详情页显示同一个写法。
 */
export function parseCountText(text?: string): number | undefined {
  if (!text) return undefined;
  const raw = text.trim().replace(/,/g, '');
  const m = raw.match(/^(\d+(?:\.\d+)?)\s*(亿|万)?/);
  if (!m) return undefined;
  const n = Number.parseFloat(m[1]);
  if (!Number.isFinite(n)) return undefined;
  const unit = m[2] === '亿' ? 1e8 : m[2] === '万' ? 1e4 : 1;
  return Math.round(n * unit);
}

/**
 * 转发 / 评论 / 点赞。
 * 原型里没有真实的平台互动数据，按 id 稳定派生（同一篇每次进来数字一致），
 * 量级跟媒体级别挂钩：央级最高、乡镇级最低，比值接近真实平台的「评论≈5%、转发≈2%」。
 */
export function engagementOf(item: AlertItem): Engagement {
  // 广播没有可回传的互动数据：不编数字，底部四项按「全 0 整组隐藏」处理
  if (item.imageLayout === 'broadcast') return { reads: 0, forwards: 0, comments: 0, likes: 0 };
  const h = hashCode(item.id + 'eng');
  const mult =
    item.mediaLevel6 === '中央级媒体' ? 6
      : item.mediaLevel6 === '部委级媒体' ? 5
        : item.mediaLevel6 === '省级媒体' ? 3
          : item.mediaLevel6 === '地市级媒体' ? 1.8
            : item.mediaLevel6 === '区县级媒体' ? 1
              : 0.7;
  const likes = Math.round((50 + (h % 100) * 18) * mult);
  const comments = Math.max(0, Math.round(likes * (0.03 + (h % 7) / 200)));
  const forwards = Math.max(0, Math.round(likes * (0.01 + (h % 5) / 400)));
  // v3.70：阅读量优先取平台回传值（话题数据层的 clicks），没有就按点赞量派生。
  // 比例落在真实平台的 12~30 倍区间：阅读永远是这四个数里最大的一项，
  // 不会出现「点赞 5000、阅读 300」这种一眼假的倒挂。
  const reads = item.readCount && item.readCount > 0
    ? item.readCount
    : Math.round(likes * (12 + (h % 19)));
  return { reads, forwards, comments, likes };
}

/** 4126 / 1.2万 —— 卡片底部一行放得下的写法 */
export function formatEngagement(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`;
  return n.toLocaleString('zh-CN');
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** 今天 14:32 / 昨天 09:12 / 11-06 15:40 —— 比「3天前」更能判断时效 */
export function formatFeedTime(item: AlertItem): string {
  if (!item.publishTime) return item.time;
  const [datePart, timePart = ''] = item.publishTime.split(' ');
  const hm = timePart.slice(0, 5);
  // 时间基准统一跟随数据层的 MOCK_TODAY，避免系统日期漂移导致「今天」全变成历史
  if (datePart === MOCK_TODAY) return `今天 ${hm}`;

  const t = new Date(`${MOCK_TODAY}T00:00:00`);
  t.setDate(t.getDate() - 1);
  const yesterday = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
  if (datePart === yesterday) return `昨天 ${hm}`;

  return `${datePart.slice(5)} ${hm}`;
}

/** 来源角标：一个汉字/字母 + 品牌色，代替 logo 图（无外链依赖） */
export function sourceBadge(item: AlertItem): { text: string; bg: string } {
  const s = item.source;
  if (s.includes('广播') || item.sourceType === 'radio') return { text: '广', bg: '#a8342a' };
  if (s.includes('抖音')) return { text: '抖', bg: '#1c1a17' };
  if (s.includes('快手')) return { text: '快', bg: '#c9881c' };
  if (s.includes('微博')) return { text: '微', bg: '#d8432f' };
  if (s.includes('头条')) return { text: '头', bg: '#b53220' };
  if (s.includes('小红书')) return { text: '红', bg: '#a81f18' };
  if (s.includes('哔哩')) return { text: 'B', bg: '#d8432f' };
  if (s.includes('微信')) return { text: '微', bg: '#2e9e5f' };
  if (item.sourceType === 'newspaper') return { text: '报', bg: '#6d5f48' };
  if (item.sourceType === 'tv') return { text: '视', bg: '#6d5f48' };
  return { text: s.slice(0, 1), bg: '#b3771c' };
}

/** 视频时长角标（原型模拟值，由 id 稳定派生，避免每次刷新跳变） */
export function videoDuration(item: AlertItem): string {
  const total = 15 + (hashCode(item.id + 'd') % 170);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/* ────────────────────────────────────────────────────────────────────────────
 * 形态 → 可用操作与字段（DESIGN §6.12.7）
 *
 * 唯一判定入口：**只看 imageLayout（内容形态）**，不看 sourceType / platformCategory。
 * 形态与来源是两个维度：电视台客户端也会发文字稿，广播既有音频也有转写稿。
 * mock 数据层已把广播的 sourceType 独立为 'radio'，此处仍只认版式，避免两处规则打架。
 *
 * 广播 / 电视照样有「复制」按钮：它们只是没有对外原文网页，
 * 所以通报文本里不写「原文链接」字段，详情页既没有「原文 ↗」跳转，
 * 展开操作里也没有「复制链接」—— 链接相关的三处入口统一由 hasOriginalLink 关闭。
 * ──────────────────────────────────────────────────────────────────────────── */

/** 广播 / 电视：音视频与转写稿形态，没有对外原文网页 */
export function isBroadcastOrTv(item: AlertItem): boolean {
  return item.imageLayout === 'broadcast' || item.imageLayout === 'tv';
}

/**
 * 是否有对外原文网页：同时决定三处入口 ——
 * ① 通报模板末行「原文链接」② 详情页「原文 ↗」跳转 ③ 展开操作「复制链接」。
 * 电视 / 广播一律 false；普通形态缺 originalUrl 时也视为没有链接。
 * 未绑定条目的默认示例按普通图文处理。
 */
export function hasOriginalLink(item: AlertItem | null): boolean {
  if (!item) return true;
  return !isBroadcastOrTv(item) && !!item.originalUrl;
}

/**
 * 统一的通报文本模板（列表卡片「复制」与详情页展开操作「复制」共用）。
 * 电视 / 广播少一行「原文链接」，其余字段完全一致，不新增别的形态专属字段。
 */
export function copyDigestOf(item: AlertItem): string {
  const lines = [
    `【${item.sentimentLabel}】${item.title}`,
    `来源：${item.source}（${item.author}）`,
    `时间：${item.publishTime ?? item.time}`,
  ];
  if (hasOriginalLink(item)) lines.push(`原文链接：${item.originalUrl}`);
  return lines.join('\n');
}

export type DownloadMediaKind = 'video' | 'audio' | null;

/**
 * 是否存在可下载的媒体文件。
 * 文字、图文、图片一律 null —— 展开操作里不会出现「下载视频」。
 */
export function downloadMediaKind(item: AlertItem | null): DownloadMediaKind {
  if (!item) return null;
  switch (item.imageLayout) {
    case 'broadcast':
      return 'audio';
    case 'vertical-video':
    case 'horizontal-video':
    case 'tv':
      return 'video';
    default:
      return null;
  }
}

/**
 * 详情页下载项的文案（v3.21）：只按内容形态命名，入口上下文不改变动作语义。
 * 短视频 / 长视频 / 电视 → 下载视频；广播 → 下载音频。
 * 从数据仓库进入的详情页同样沿用这套命名，不再改叫「下载数据」——
 * 那条是仓库列表里「导出归档正文及快照」的独立管理动作，不走这里。
 */
export function downloadActionLabel(item: AlertItem | null): string {
  const kind = downloadMediaKind(item);
  if (!kind) return '';
  return kind === 'audio' ? '下载音频' : '下载视频';
}

export interface SchemeMetrics {
  total: number;
  todayNew: number;
  todayShare: number;
  negRatio: number;
  negCount: number;
  keyMedia: number;
  keyCentral: number;
}

/**
 * 方案级指标。
 * 数据层给每个方案只圈了几十条样本，而方案头标注的是万级总量——
 * 两者不是一回事，所以指标以方案自身的 stats 为准，
 * 只有在方案未配置时，才退回按样本比例折算（保证页面上永远不会出现空指标）。
 */
export function schemeMetrics(totalData: number, items: AlertItem[], stats?: SchemeStats): SchemeMetrics {
  const sample = Math.max(1, items.length);

  if (stats) {
    return {
      total: totalData,
      todayNew: stats.todayNew,
      todayShare: totalData ? (stats.todayNew / totalData) * 100 : 0,
      negCount: stats.negCount,
      negRatio: totalData ? (stats.negCount / totalData) * 100 : 0,
      keyMedia: stats.keyMedia,
      keyCentral: stats.keyCentral,
    };
  }

  const scale = totalData / sample;
  const todayCount = items.filter((a) => a.date === MOCK_TODAY).length;

  const neg = items.filter((a) => a.sentiment === '负').length;
  const key = items.filter(isKeyMedia).length;
  const central = items.filter(isCentralMedia).length;

  return {
    total: totalData,
    todayNew: Math.round(todayCount * scale),
    todayShare: (todayCount / sample) * 100,
    negRatio: (neg / sample) * 100,
    negCount: Math.round(neg * scale),
    keyMedia: Math.round(key * scale),
    keyCentral: Math.round(central * scale),
  };
}

/** 928,000 / 92.8万 —— 十万以上走万，避免 Hero 四等分格子里数字撑破 */
export function formatMetric(n: number): string {
  if (n >= 100000) return `${(n / 10000).toFixed(1)}万`;
  return n.toLocaleString('zh-CN');
}

/**
 * 统计分析页的时间窗口数据。
 * 与 Hero 的累计指标同源（同一个 SchemeStats），窗口内总量按天数放大，
 * 所以「今日新增」在 Hero、统计页两张卡、情感三卡里永远是同一个数。
 * 方案没配 windows 时按日均折算兜底，保证页面上不出现空白。
 */
export function schemeWindowStat(
  m: SchemeMetrics,
  win: StatWindow,
  stats?: SchemeStats,
): WindowStat {
  const configured = stats?.windows?.[win];
  if (configured) return configured;

  const days = win === '今日态势' || win === '昨日回顾' ? 1 : win === '近7日' ? 7 : 30;
  const total = Math.max(0, Math.round(m.todayNew * days * (win === '昨日回顾' ? 0.96 : 1)));
  const negative = Math.min(total, Math.round(total * (m.negRatio / 100)));
  const rest = total - negative;
  const positive = Math.round(rest * 0.2);
  return { total, negative, neutral: rest - positive, positive };
}

export interface TrendPoint {
  name: string;
  负面: number;
  中性: number;
  正面: number;
}

/** 把总量按权重拆到各时间桶，且合计严格等于总量（余数按小数位补齐，不四舍五入丢数据） */
export function distribute(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map((v) => Math.floor(v));
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < rest; k++) out[order[k % order.length].i] += 1;
  return out;
}

/** 日内节律：凌晨低、上午爬坡、午后与晚间两个高峰。原型里所有窗口共用这一条曲线。 */
function dayCurve(n: number): number[] {
  return Array.from({ length: n }).map((_, i) => {
    const x = n === 1 ? 0.5 : i / (n - 1);
    const morning = Math.exp(-((x - 0.42) ** 2) / 0.024) * 0.7;
    const evening = Math.exp(-((x - 0.78) ** 2) / 0.03) * 1;
    return 0.18 + morning + evening;
  });
}

/**
 * 趋势序列。
 * 关键约束：每根柱子的情感量之和 = 当前窗口的总量。
 * 以前这里用 sin 随机生成，图上一根中性柱就有 600，而卡片写总量 186，两处数字当场打架。
 */
export function buildTrendSeries(win: StatWindow, stat: WindowStat): TrendPoint[] {
  const pad = (n: number) => String(n).padStart(2, '0');
  const base = new Date(`${MOCK_TODAY}T00:00:00`);

  let labels: string[] = [];
  let weights: number[] = [];

  if (win === '今日态势') {
    // 按当前时间截断：凌晨进来的值班员不该看到一整天的数据
    const n = Math.max(8, Math.min(24, new Date().getHours() + 1));
    labels = Array.from({ length: n }).map((_, i) => `${pad(i)}:00`);
    weights = dayCurve(n);
  } else if (win === '昨日回顾') {
    const n = 12;
    labels = Array.from({ length: n }).map((_, i) => `${pad(i * 2)}:00`);
    weights = dayCurve(n);
  } else if (win === '近7日') {
    labels = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(base);
      d.setDate(d.getDate() - (6 - i));
      return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    });
    // 工作日高、周末低，让 7 日图有可读的节律
    weights = labels.map((_, i) => {
      const d = new Date(base);
      d.setDate(d.getDate() - (6 - i));
      const wd = d.getDay();
      return wd === 0 || wd === 6 ? 0.72 : 1;
    });
  } else {
    labels = Array.from({ length: 10 }).map((_, i) => {
      const d = new Date(base);
      d.setDate(d.getDate() - (9 - i) * 3);
      return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    });
    weights = labels.map((_, i) => 0.85 + (i / 9) * 0.3);
  }

  const neg = distribute(stat.negative, weights);
  const neu = distribute(stat.neutral, weights);
  const pos = distribute(stat.positive, weights);

  return labels.map((name, i) => ({ name, 负面: neg[i], 中性: neu[i], 正面: pos[i] }));
}
