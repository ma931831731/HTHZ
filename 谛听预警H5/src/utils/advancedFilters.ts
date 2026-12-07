import { AlertItem, SchemeKind } from '../types';
import { MOCK_TODAY, dateOffset } from '../data';

/* ────────────────────────────────────────────────────────────────────────────
 * 信息列表筛选：单一状态 + 一套判定（DESIGN §6.12.9 / §6.12.11 / §6.12.12）
 *
 * 【一元化】v3.12 起所有「选项型」条件一律 string[]：
 *   单选条件长度只会是 0（不限）或 1，多选条件长度任意。
 *   因此「是否生效」「是否计数」只剩一条规则 —— 数组非空。
 *   '全部' 不再是状态里的哨兵值，只是抽屉里那枚「清空」按钮的文案。
 *   条件内 OR、条件间 AND；隐藏项不参与过滤也不计数。
 *
 * 【方案类型】只有 7 个条件/控件精准方案专属（信息类型 / 重复数据 / 历史数据 /
 *   涉事单位 / 涉事分类 / 涉事区域 / 快捷开关），其余对所有上下文恒可用。
 *   能力按「条件」建模，不按「分组」，避免以后往同组加条件被误隐藏。
 *
 * 【v3.19 单一规则】全量条件只属于「精准方案」；非精准的三类方案、话题汇总
 *   「全部数据」、指标下钻、推送预警及非方案主页面一律精简。原先 null / 缺省
 *   视为「不在方案上下文 → 全量」，会让话题与实时类凭空多出 7 项，已纠正。
 *
 * 【原型层】mock 缺失的字段统一由 facetsOf 按条目 id 稳定派生，
 *   保证「选了条件，列表真的会变」且刷新不跳变；接后端只需替换 facetsOf。
 *
 * 【v3.20】自定义时间由「仅日期」升级为「日期 + 时间」：状态多出 startTime /
 *   endTime，区间端点为 `YYYY-MM-DD HH:mm`，判定统一走 facetsOf.collectAt
 *   （collectTime → publishTime → date+00:00 三级回落），与默认排序、「今天 /
 *   近7天」同口径。信息状态组新增预警状态三态，与「仅预警」开关共用 isWarning。
 *
 * 【v3.24】预警状态虽不属精准专属 7 项，但话题汇总「全部数据」不具备该条件：
 *   能力矩阵增加 warningStatus 开关，话题上下文显式关闭，隐藏 / 不计数 / 不过滤，
 *   其余上下文（含精准方案与其他三类方案）保持可用。
 * ──────────────────────────────────────────────────────────────────────────── */

/** 精准专属 7 项的单一真源：6 个条件 + 1 行快捷开关控件（仅预警 / 去重） */
export const PRECISE_ONLY_FILTER_KEYS = [
  'infoType', 'duplicate', 'history', 'smartUnit', 'smartRegion', 'smartCategory',
  'quickFlags',
] as const;

export type PreciseOnlyFilterKey = (typeof PRECISE_ONLY_FILTER_KEYS)[number];

export const PRECISE_ONLY_FILTERS = [
  '信息类型', '重复数据', '历史数据', '涉事单位', '涉事分类', '涉事区域', '快捷开关',
] as const;

export type FilterCapabilities = Record<PreciseOnlyFilterKey, boolean> & {
  /** 预警状态三态：话题汇总「全部数据」不具备此条件（v3.24） */
  warningStatus: boolean;
};

/** 全量只属于精准方案；缺省 / null / 其余三类方案一律精简（DESIGN §6.12.18） */
export function filterCapabilitiesOf(schemeType?: SchemeKind | null): FilterCapabilities {
  const isPrecise = schemeType === '精准方案';
  return {
    infoType: isPrecise, duplicate: isPrecise, history: isPrecise,
    smartUnit: isPrecise, smartRegion: isPrecise, smartCategory: isPrecise,
    quickFlags: isPrecise,
    warningStatus: true,
  };
}

/** 话题汇总「全部数据」：精简条件之上再去掉预警状态（PC 端该上下文无此筛选项） */
export function topicFilterCapabilities(): FilterCapabilities {
  return { ...filterCapabilitiesOf(null), warningStatus: false };
}

/** 智能分析三项全隐藏时不留空组壳：与逐行裁剪共用同一份判定 */
export const smartAnalysisVisible = (caps: FilterCapabilities): boolean =>
  caps.smartUnit || caps.smartRegion || caps.smartCategory;

/** 隐藏项不参与过滤与计数：精简上下文下 caps[key] 为 false */
function capAllows(key: string, caps: FilterCapabilities): boolean {
  return (caps as Record<string, boolean>)[key] !== false;
}

/* ── 词表（对齐 PC 参考图） ─────────────────────────────────────────────── */

export const INFO_TYPE_OPTIONS = ['全部', '精准', '精选', '优选'] as const;
export const SENTIMENT_OPTIONS = ['全部', '正面', '中性', '负面'] as const;
export const SUSPECTED_AI_OPTIONS = ['全部', '仅显示疑似 AI', '不显示疑似 AI'] as const;
export const DUPLICATE_OPTIONS = ['全部', '仅显示重复数据', '不显示重复数据'] as const;
export const HISTORY_OPTIONS = ['全部', '仅显示历史数据', '不显示历史数据'] as const;
export const PLATFORM_OPTIONS = [
  'APP', '社交媒体', '短视频', '长视频', '问政平台', '互动栏目', '电视直播', '纸媒', '广播直播', '网站',
] as const;
export const COMMON_SOURCE_OPTIONS = [
  '测试', '华商报', '居家日报', '华商网', '西部网', '新浪微博', '抖音', '快手', '小红书',
  '今日头条', '哔哩哔哩', '微信视频号', '知乎', '澎湃新闻', '人民网', '新华网',
] as const;
export const MEDIA_ATTRIBUTE_OPTIONS = ['政务发布', '新闻媒体', '商业媒体'] as const;
export const MEDIA_LEVEL_OPTIONS = ['中央级', '部省级', '省级', '地市级', '区县级', '乡镇级'] as const;
export const POST_TYPE_OPTIONS = ['原创', '转发'] as const;
export const IP_LOCATION_OPTIONS = ['全部', '有 IP 属地', '无 IP 属地'] as const;
/** IP 属地省份词表：31 个省级行政区（省 / 自治区 / 直辖市），简称口径与 authorIpProvince 对齐。
 *  仅在「IP 属地 = 有 IP 属地」时作为子条件出现，支持多选。 */
export const IP_PROVINCE_OPTIONS = [
  '北京', '天津', '上海', '重庆',
  '河北', '山西', '辽宁', '吉林', '黑龙江', '江苏', '浙江', '安徽', '福建', '江西', '山东',
  '河南', '湖北', '湖南', '广东', '海南', '四川', '贵州', '云南', '陕西', '甘肃', '青海',
  '内蒙古', '广西', '西藏', '宁夏', '新疆',
] as const;
export const READ_STATUS_OPTIONS = ['全部', '未读', '已读'] as const;
/** v3.20：预警状态三态，与「仅预警」快捷开关共用 facetsOf.isWarning 派生 */
export const WARNING_STATUS_OPTIONS = ['全部', '已预警', '未预警'] as const;
export const SMART_UNIT_OPTIONS = [
  '教育局', '公安局', '宣传部', '城管大队', '卫健委', '应急管理局',
  '生态环境局', '交通运输局', '住建局', '市场监管局',
] as const;
export const SMART_REGION_OPTIONS = [
  '西安市', '咸阳市', '宝鸡市', '渭南市', '延安市', '榆林市', '汉中市', '安康市', '商洛市', '铜川市',
] as const;
export const SMART_CATEGORY_OPTIONS = [
  '安全环保', '民众聚集', '教育医疗', '市政交通', '执法执纪', '城乡建设', '消费维权', '涉企纠纷',
] as const;
export const REPO_DATABASE_OPTIONS = [
  '高陵涉警监测数据库', '高校突发事件监测库', '涉军重点人员信息监测库',
  '政务景区口碑监测库', '新能源汽车产业舆情库',
] as const;
export const DATA_TAG_OPTIONS = [
  '重大舆情', '已核实', '待跟进', '突发舆情', '不实谣言',
  '重点舆情', '民生诉求', '生态环保', '文旅热点', '正面宣传',
] as const;
export const TIME_RANGE_OPTIONS = ['不限', '今天', '近3天', '近7天', '近30天', '自定义'] as const;
/** 数据仓库外露时间 chips 的词表（v3.27）：归档库多一档「近1年」。
 *  作为可选词表透传给 TimeQuickSheet，让筛选面板首行与外露 chips 逐字同源；
 *  实时 / 话题不传，仍用 TIME_RANGE_OPTIONS。 */
export const REPO_TIME_RANGE_OPTIONS = [
  '今天', '近7天', '近30天', '近1年', '自定义',
] as const;

/** 多选词表不含「全部」：空数组即「不限」 */
export const MULTI_FILTER_KEYS = [
  'platform', 'sources', 'mediaAttribute', 'mediaLevel', 'postType',
  'smartUnit', 'smartRegion', 'smartCategory', 'databases', 'dataTags',
  'ipProvinces',
] as const;

export type MultiFilterKey = (typeof MULTI_FILTER_KEYS)[number];

export interface MultiFilterMeta {
  label: string;
  options: readonly string[];
  preciseOnly?: boolean;
}

/** 单一真源：抽屉摘要行 / 二级选项页 / 过滤 / 计数 / 快捷预设共用 */
export const MULTI_FILTER_META: Record<MultiFilterKey, MultiFilterMeta> = {
  platform: { label: '平台分类', options: PLATFORM_OPTIONS },
  sources: { label: '常见来源', options: COMMON_SOURCE_OPTIONS },
  mediaAttribute: { label: '媒体属性', options: MEDIA_ATTRIBUTE_OPTIONS },
  mediaLevel: { label: '媒体级别', options: MEDIA_LEVEL_OPTIONS },
  postType: { label: '发文类型', options: POST_TYPE_OPTIONS },
  smartUnit: { label: '涉事单位', options: SMART_UNIT_OPTIONS, preciseOnly: true },
  smartRegion: { label: '涉事区域', options: SMART_REGION_OPTIONS, preciseOnly: true },
  smartCategory: { label: '涉事分类', options: SMART_CATEGORY_OPTIONS, preciseOnly: true },
  databases: { label: '数据仓库', options: REPO_DATABASE_OPTIONS },
  dataTags: { label: '数据标签', options: DATA_TAG_OPTIONS },
  ipProvinces: { label: 'IP 属地省份', options: IP_PROVINCE_OPTIONS },
};

export function multiRowVisible(key: MultiFilterKey, caps: FilterCapabilities): boolean {
  if (!MULTI_FILTER_META[key].preciseOnly) return true;
  return capAllows(key, caps);
}

export function multiSummary(values: string[], total: number): string {
  if (values.length === 0) return '不限';
  if (values.length >= total) return '全选';
  return `已选 ${values.length} 项`;
}

/* ── 单一筛选状态 ──────────────────────────────────────────────────────── */

/** 选项型条件：一律 string[]，单选为 0/1 个元素，多选任意长度 */
export type ArrayFilterKey =
  | 'infoType' | 'sentiment' | 'suspectedAi' | 'duplicate' | 'history'
  | 'ipLocation' | 'readStatus' | 'warningStatus'
  | MultiFilterKey;

export const ARRAY_FILTER_KEYS: readonly ArrayFilterKey[] = [
  'infoType', 'sentiment', 'suspectedAi', 'duplicate', 'history', 'ipLocation', 'readStatus',
  'warningStatus',
  ...MULTI_FILTER_KEYS,
] as const;

/** 值匹配型条件：命中逻辑统一为「选项数组 与 条目派生值求交」 */
export const VALUE_FILTER_KEYS: readonly ArrayFilterKey[] = [
  'infoType', 'sentiment', 'ipLocation', 'readStatus', ...MULTI_FILTER_KEYS,
] as const;

/** 自定义时间区间：日期 + 时刻，端点一律 `YYYY-MM-DD` / `HH:mm`（v3.20） */
export interface CustomTimeRange {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
}

export interface FeedFilterState {
  infoType: string[];
  sentiment: string[];
  suspectedAi: string[];
  duplicate: string[];
  history: string[];
  ipLocation: string[];
  readStatus: string[];
  /** 预警状态：三态单选，空数组 = 全部（v3.20） */
  warningStatus: string[];
  platform: string[];
  sources: string[];
  mediaAttribute: string[];
  mediaLevel: string[];
  postType: string[];
  smartUnit: string[];
  smartRegion: string[];
  smartCategory: string[];
  databases: string[];
  dataTags: string[];
  /** IP 属地省份：ipLocation 选中「有 IP 属地」时生效的子条件，多选 */
  ipProvinces: string[];
  /** PC 默认工具栏开关在 H5 的归位：并入「信息状态」组的「快捷开关」行 */
  onlyWarning: boolean;
  /** 与 onlyWarning 同属快捷开关行：v3.19 起两者统一受 caps.quickFlags 裁剪，
   *  精简上下文里不显示、不计数、不过滤，避免旧草稿 / 预设里的值偷偷生效 */
  dedup: boolean;
  timeRange: string;
  /** 仅 timeRange === '自定义' 时生效；默认 00:00 / 23:59 表示整日，兼容旧预设 */
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
}

export const defaultFeedFilters = (): FeedFilterState => ({
  infoType: [], sentiment: [], suspectedAi: [], duplicate: [], history: [],
  ipLocation: [], readStatus: [], warningStatus: [],
  platform: [], sources: [], mediaAttribute: [], mediaLevel: [], postType: [],
  smartUnit: [], smartRegion: [], smartCategory: [], databases: [], dataTags: [],
  ipProvinces: [],
  onlyWarning: false,
  dedup: false,
  timeRange: '近7天',
  startDate: '',
  endDate: '',
  startTime: '00:00',
  endTime: '23:59',
});

/** 深拷贝草稿：全 JSON 安全类型，一处搞定，不再逐字段手写数组复制 */
export const cloneFeedFilters = (f: FeedFilterState): FeedFilterState =>
  JSON.parse(JSON.stringify(f)) as FeedFilterState;

/** 单选条件取唯一值；空数组 = 「全部」 */
export const singleOf = (values: string[]): string => values[0] ?? '全部';

export function timeRangeSummary(f: FeedFilterState): string {
  const short = (s: string) => (s ? `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}` : '…');
  // 跨年区间（如「近1年」）补两位年份：否则起始是去年 11/13、结束是今年 11/12，
  // 只显示月/日会得到「11/13–11/12」这种起止倒挂、缺年份的误读。纯展示，不参与过滤。
  const withYear = (s: string) => (s ? `${s.slice(2, 4)}/${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}` : '…');
  if (f.timeRange === '自定义') {
    if (!f.startDate && !f.endDate) return '自定义 · 未选日期';
    // 旧本机预设可能没有时刻字段：整日兜底，摘要与过滤两端用同一份默认值
    const st = f.startTime || '00:00';
    const et = f.endTime || '23:59';
    return `自定义 · ${short(f.startDate)} ${st} – ${short(f.endDate)} ${et}`;
  }
  const startMap: Record<string, string> = {
    今天: dateOffset(0), 近3天: dateOffset(2), 近7天: dateOffset(6), 近30天: dateOffset(29),
    近1年: dateOffset(364),
  };
  const start = startMap[f.timeRange];
  if (!start) return f.timeRange;
  const fmt = start.slice(0, 4) !== MOCK_TODAY.slice(0, 4) ? withYear : short;
  return `${f.timeRange} · ${fmt(start)}–${fmt(MOCK_TODAY)}`;
}

/* ── 快速搜索预设 + 保存筛选（同一个东西：一组命名条件） ────────────────── */

export interface QuickFilterPreset {
  id: string;
  label: string;
  hint: string;
  patch: Partial<FeedFilterState>;
  custom?: boolean;
}

/** 系统预设刻意不含精准方案专属项，保证对全部方案类型都可用 */
export const QUICK_FILTER_PRESETS: QuickFilterPreset[] = [
  { id: 'negative-media', label: '负面新闻媒体', hint: '负面 · 新闻媒体', patch: { sentiment: ['负面'], mediaAttribute: ['新闻媒体'] } },
  { id: 'local-shaanxi', label: '陕西本地信源', hint: '华商报 / 华商网 / 西部网', patch: { sources: ['华商报', '华商网', '西部网'] } },
  { id: 'central-level', label: '央级重点', hint: '中央级媒体', patch: { mediaLevel: ['中央级'] } },
  { id: 'ai-suspect', label: '疑似 AI', hint: '仅显示疑似 AI', patch: { suspectedAi: ['仅显示疑似 AI'] } },
];

/** 已生效的预设 id：patch 结构化比较，单选数组化后天然适用 */
export function activePresetId(f: FeedFilterState, presets: QuickFilterPreset[]): string | null {
  const record = f as unknown as Record<string, unknown>;
  return (
    presets.find((p) =>
      Object.entries(p.patch).every(
        ([key, value]) => JSON.stringify(record[key]) === JSON.stringify(value),
      ),
    )?.id ?? null
  );
}

export const activeQuickPresetId = (f: FeedFilterState): string | null =>
  activePresetId(f, QUICK_FILTER_PRESETS);

/* ── 条目维度的稳定派生 ────────────────────────────────────────────────── */

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
function pick<T>(list: readonly T[], key: string): T {
  return list[hash(key) % list.length];
}
function bool(key: string, ratio: number): boolean {
  return hash(key) % ratio === 0;
}

const INFO_TYPE_FACETS = INFO_TYPE_OPTIONS.filter((o) => o !== '全部');
const LEVEL_MAP: Record<string, string> = {
  中央级媒体: '中央级', 部委级媒体: '部省级', 省级媒体: '省级',
  地市级媒体: '地市级', 区县级媒体: '区县级', 乡镇级媒体: '乡镇级',
};

export interface AlertFacets {
  infoType: string;
  suspectedAi: boolean;
  duplicate: boolean;
  history: boolean;
  platform: string;
  source: string;
  mediaAttribute: string;
  mediaLevel: string;
  postType: string;
  ipLocation: string;
  /** IP 属地省份：与 IP_PROVINCE_OPTIONS 同口径；无属地时为空串 */
  ipProvince: string;
  readStatus: string;
  smartUnit: string;
  smartRegion: string;
  smartCategory: string;
  databases: string[];
  dataTags: string[];
  isWarning: boolean;
  /** 条目时刻 `YYYY-MM-DD HH:mm`：自定义区间与默认排序、「今天/近7天」同口径 */
  collectAt: string;
}

export function facetsOf(item: AlertItem): AlertFacets {
  const cat = item.platformCategory;
  let platform: string;
  if (cat === '电视') platform = '电视直播';
  else if (cat === '广播') platform = '广播直播';
  else if (cat) platform = cat;
  else if (item.sourceType === 'newspaper') platform = '纸媒';
  else if (item.sourceType === 'radio') platform = '广播直播';
  else if (item.sourceType === 'tv') platform = '电视直播';
  else platform = pick(PLATFORM_OPTIONS, item.id);

  const source =
    COMMON_SOURCE_OPTIONS.find((s) => s !== '测试' && (item.source.includes(s) || s.includes(item.source))) ??
    pick(COMMON_SOURCE_OPTIONS, item.id);

  const attr = item.mediaAttribute;
  const mediaAttribute =
    attr === '政务媒体' ? '政务发布' : attr === '新闻媒体' ? '新闻媒体'
    : attr === '商业媒体' ? '商业媒体' : pick(MEDIA_ATTRIBUTE_OPTIONS, item.id);

  const mediaLevel = (item.mediaLevel6 && LEVEL_MAP[item.mediaLevel6]) || pick(MEDIA_LEVEL_OPTIONS, item.id);
  const history = item.date ? item.date < dateOffset(6) : bool(item.id + 'hist', 4);

  // IP 属地与省份：有 authorIpProvince 直接用；mock 缺字段时在「有 IP 属地」分支里
  // 按 id 稳定派生一个省份，保证「选了省份，列表真的会变」且刷新不跳变。
  const hasIp = !!item.authorIpProvince || bool(item.id + 'ip', 3);
  const ipProvince = item.authorIpProvince
    ? item.authorIpProvince
    : hasIp ? pick(IP_PROVINCE_OPTIONS, item.id + 'ipprov') : '';

  // 单一真源：优先入库时间（默认排序口径），缺则发布时间，再退化到当天 00:00。
  // 统一补零成定长字符串，字典序比较即时间先后，无需 Date 解析与时区处理。
  const rawAt = item.collectTime || item.publishTime || '';
  const at = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(rawAt);
  const collectAt = at ? `${at[1]} ${at[2]}` : item.date ? `${item.date} 00:00` : '';

  return {
    infoType: pick(INFO_TYPE_FACETS, item.id + 'type'),
    suspectedAi: bool(item.id + 'ai', 5),
    duplicate: bool(item.id + 'dup', 5),
    history,
    platform,
    source,
    mediaAttribute,
    mediaLevel,
    postType: bool(item.id + 'post', 4) ? '转发' : '原创',
    ipLocation: hasIp ? '有 IP 属地' : '无 IP 属地',
    ipProvince,
    readStatus: bool(item.id + 'read', 3) ? '已读' : '未读',
    smartUnit: pick(SMART_UNIT_OPTIONS, item.id + 'unit'),
    smartRegion: pick(SMART_REGION_OPTIONS, item.id + 'region'),
    smartCategory: pick(SMART_CATEGORY_OPTIONS, item.id + 'category'),
    databases: [pick(REPO_DATABASE_OPTIONS, item.id + 'db'), pick(REPO_DATABASE_OPTIONS, item.id + 'db2')],
    dataTags: [pick(DATA_TAG_OPTIONS, item.id + 'tag'), pick(DATA_TAG_OPTIONS, item.id + 'tag2')],
    isWarning: bool(item.id + 'warn', 3),
    collectAt,
  };
}

/** 所有值匹配型条件 → 条目派生值；单值用 includes，数组用 some */
function valueFacetsOf(item: AlertItem, x: AlertFacets): Record<ArrayFilterKey, string | string[]> {
  return {
    infoType: x.infoType,
    sentiment: item.sentimentLabel,
    suspectedAi: '',
    duplicate: '',
    history: '',
    ipLocation: x.ipLocation,
    ipProvinces: x.ipProvince,
    readStatus: x.readStatus,
    warningStatus: '', // 布尔派生型：走下方三态分支，不参与值匹配
    platform: x.platform,
    sources: x.source,
    mediaAttribute: x.mediaAttribute,
    mediaLevel: x.mediaLevel,
    postType: x.postType,
    smartUnit: x.smartUnit,
    smartRegion: x.smartRegion,
    smartCategory: x.smartCategory,
    databases: x.databases,
    dataTags: x.dataTags,
  };
}

/* ── 生效条件计数与过滤：一套规则 ──────────────────────────────────────── */

export function countActiveFilters(
  f: FeedFilterState,
  caps: FilterCapabilities,
  /** 中性时间档：默认「近7天」；数仓归档库默认「近1年」，避免初始就误报生效 1 项 */
  neutralTimeRange = '近7天',
): number {
  let n = 0;
  for (const key of ARRAY_FILTER_KEYS) {
    if (!capAllows(key, caps)) continue;
    if (key === 'ipProvinces' && !f.ipLocation.includes('有 IP 属地')) continue;
    if (f[key].length) n++;
  }
  if (capAllows('quickFlags', caps)) {
    if (f.onlyWarning) n++;
    if (f.dedup) n++;
  }
  if (f.timeRange !== neutralTimeRange) n++;
  return n;
}

export function matchesFeedFilters(item: AlertItem, f: FeedFilterState, caps: FilterCapabilities): boolean {
  const x = facetsOf(item);

  // 值匹配型：条件内 OR、条件间 AND，一处循环覆盖 14 项
  const values = valueFacetsOf(item, x);
  for (const key of VALUE_FILTER_KEYS) {
    const selected = f[key];
    if (!selected.length || !capAllows(key, caps)) continue;
    // IP 属地省份是「有 IP 属地」的子条件：父项未选中时旧草稿/预设里的残留值不得偷偷过滤
    if (key === 'ipProvinces' && !f.ipLocation.includes('有 IP 属地')) continue;
    const facet = values[key];
    const hit = Array.isArray(facet)
      ? selected.some((v) => facet.includes(v))
      : selected.includes(facet);
    if (!hit) return false;
  }

  // 布尔派生型三态（疑似 AI / 预警状态 / 重复数据 / 历史数据）
  const ai = singleOf(f.suspectedAi);
  if (ai === '仅显示疑似 AI' && !x.suspectedAi) return false;
  if (ai === '不显示疑似 AI' && x.suspectedAi) return false;
  // 预警状态：与「仅预警」快捷开关共用同一份 isWarning 派生，条件间仍是 AND。
  // v3.24：话题汇总关闭该能力后，旧草稿里残留的值也不能继续影响列表。
  if (capAllows('warningStatus', caps)) {
    const warn = singleOf(f.warningStatus);
    if (warn === '已预警' && !x.isWarning) return false;
    if (warn === '未预警' && x.isWarning) return false;
  }
  if (capAllows('duplicate', caps)) {
    const d = singleOf(f.duplicate);
    if (d === '仅显示重复数据' && !x.duplicate) return false;
    if (d === '不显示重复数据' && x.duplicate) return false;
  }
  if (capAllows('history', caps)) {
    const h = singleOf(f.history);
    if (h === '仅显示历史数据' && !x.history) return false;
    if (h === '不显示历史数据' && x.history) return false;
  }

  // 快捷开关（仅预警 / 去重）：精简上下文隐藏，隐藏项不得偷偷过滤数据
  if (capAllows('quickFlags', caps)) {
    if (f.onlyWarning && !x.isWarning) return false;
    if (f.dedup && x.duplicate) return false;
  }

  if (f.timeRange === '今天') {
    if (item.date && item.date !== MOCK_TODAY) return false;
  } else if (f.timeRange === '近3天') {
    if (item.date && (item.date < dateOffset(2) || item.date > MOCK_TODAY)) return false;
  } else if (f.timeRange === '近7天') {
    if (item.date && (item.date < dateOffset(6) || item.date > MOCK_TODAY)) return false;
  } else if (f.timeRange === '近30天') {
    if (item.date && (item.date < dateOffset(29) || item.date > MOCK_TODAY)) return false;
  } else if (f.timeRange === '近1年') {
    // v3.27 数仓归档库专用档位：覆盖全部 mock 归档（最早仅回溯 39 天），保证默认 22 条不丢
    if (item.date && (item.date < dateOffset(364) || item.date > MOCK_TODAY)) return false;
  } else if (f.timeRange === '自定义') {
    // 端点含时刻：`YYYY-MM-DD HH:mm` 定长补零，字典序即时间先后。
    // 未填时刻的旧预设按整日 00:00 / 23:59 兜底，行为与 v3.19 纯日期一致。
    const from = f.startDate ? `${f.startDate} ${f.startTime || '00:00'}` : '';
    const to = f.endDate ? `${f.endDate} ${f.endTime || '23:59'}` : '';
    const at = x.collectAt;
    if (from && at && at < from) return false;
    if (to && at && at > to) return false;
  }
  return true;
}
