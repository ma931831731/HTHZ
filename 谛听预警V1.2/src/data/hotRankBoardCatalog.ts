import { CHINA_REGIONS } from "./hotRankRegionData";

export type HotRankPlatformType =
  | "baidu"
  | "sina"
  | "toutiao"
  | "douyin"
  | "kuaishou"
  | "weibo"
  | "xiaohongshu"
  | "netease"
  | "tencent";

export interface HotRankEntry {
  rank: number;
  text: string;
  heat: string;
}

export interface HotRankBoardDefinition {
  id: string;
  scope: "national" | "local";
  platform: HotRankPlatformType;
  /** 左侧选区中的清晰名称，例如「百度热搜榜」「抖音地区榜」 */
  name: string;
  /** 左侧卡片中的完整副标题，例如「全国热榜」或「湖南 · 邵阳市」 */
  subLabel: string;
  /** 右侧排序列表及热榜卡片标题，例如「百度热搜榜 - 全国」「抖音地区榜 - 邵阳」 */
  displayTitle: string;
  province?: string;
  city?: string;
  /** 用于关键词模糊检索（含简称/全称/拼音首字母辅助） */
  searchIndex: string;
}

export interface HotRankBoardCardData {
  id: string;
  title: string;
  icon: HotRankPlatformType;
  scope: "national" | "local";
  subLabel: string;
  items: HotRankEntry[];
}

export const MAX_SELECTED_HOT_RANK_BOARDS = 9;

export const HOT_RANK_BOARDS_STORAGE_KEY = "hot_rank_selected_board_ids_v1";

/** 根据平台类型与热榜标题生成原平台跳转链接 */
export function getHotRankOriginalUrl(platformType: string, title: string): string {
  const cleanTitle = title.replace(/^#+|#+$/g, "").trim();
  const encoded = encodeURIComponent(cleanTitle);

  switch (platformType) {
    case "weibo":
      return `https://s.weibo.com/weibo?q=${encoded}`;
    case "baidu":
      return `https://www.baidu.com/s?wd=${encoded}`;
    case "sina":
      return `https://search.sina.com.cn/?q=${encoded}&c=news`;
    case "toutiao":
      return `https://so.toutiao.com/search?keyword=${encoded}`;
    case "douyin":
      return `https://www.douyin.com/search/${encoded}`;
    case "kuaishou":
      return `https://www.kuaishou.com/search/video?searchKey=${encoded}`;
    case "xiaohongshu":
      return `https://www.xiaohongshu.com/search_result?keyword=${encoded}`;
    case "netease":
      return `https://www.163.com/search?keyword=${encoded}`;
    case "tencent":
      return `https://news.qq.com/search?query=${encoded}`;
    case "zhihu":
      return `https://www.zhihu.com/search?type=content&q=${encoded}`;
    default:
      return `https://www.baidu.com/s?wd=${encoded}`;
  }
}

/** 全国榜单 (共 14 个核心热榜，与实际榜单平台数据字典一致) */
export const NATIONAL_HOT_RANK_BOARDS: HotRankBoardDefinition[] = [
  {
    id: "baidu-hot",
    scope: "national",
    platform: "baidu",
    name: "百度",
    subLabel: "全国热搜",
    displayTitle: "百度 - 全国",
    searchIndex: "百度 baidu 热搜榜 全国 综合 热搜",
  },
  {
    id: "baidu-minsheng",
    scope: "national",
    platform: "baidu",
    name: "百度民生榜",
    subLabel: "全国民生热点",
    displayTitle: "百度民生榜 - 全国",
    searchIndex: "百度 民生榜 baidu 全国 民生",
  },
  {
    id: "sina-hot",
    scope: "national",
    platform: "sina",
    name: "新浪",
    subLabel: "全国综合热点",
    displayTitle: "新浪 - 全国",
    searchIndex: "新浪 sina 新浪网 全国 热榜 热点",
  },
  {
    id: "toutiao-hot",
    scope: "national",
    platform: "toutiao",
    name: "今日头条热榜",
    subLabel: "全国综合热榜",
    displayTitle: "今日头条热榜 - 全国",
    searchIndex: "今日头条 头条 toutiao 全国 热榜",
  },
  {
    id: "douyin-hot",
    scope: "national",
    platform: "douyin",
    name: "抖音热榜",
    subLabel: "全国综合热榜",
    displayTitle: "抖音热榜 - 全国",
    searchIndex: "抖音 douyin 全国 热榜",
  },
  {
    id: "douyin-society",
    scope: "national",
    platform: "douyin",
    name: "抖音社会榜",
    subLabel: "全国社会热点",
    displayTitle: "抖音社会榜 - 全国",
    searchIndex: "抖音 社会榜 douyin 全国 社会",
  },
  {
    id: "kuaishou-hot",
    scope: "national",
    platform: "kuaishou",
    name: "快手热榜",
    subLabel: "全国综合热榜",
    displayTitle: "快手热榜 - 全国",
    searchIndex: "快手 kuaishou 全国 热榜",
  },
  {
    id: "weibo-hot",
    scope: "national",
    platform: "weibo",
    name: "微博热搜榜",
    subLabel: "全国综合热搜",
    displayTitle: "微博热搜榜 - 全国",
    searchIndex: "微博 热搜榜 weibo 全国",
  },
  {
    id: "weibo-society",
    scope: "national",
    platform: "weibo",
    name: "微博社会榜",
    subLabel: "全国社会热点",
    displayTitle: "微博社会榜 - 全国",
    searchIndex: "微博 社会榜 weibo 全国 社会",
  },
  {
    id: "xiaohongshu-hot",
    scope: "national",
    platform: "xiaohongshu",
    name: "小红书",
    subLabel: "全国热点趋势",
    displayTitle: "小红书 - 全国",
    searchIndex: "小红书 xiaohongshu xhs 红书 全国 热搜",
  },
  {
    id: "netease-search",
    scope: "national",
    platform: "netease",
    name: "网易热搜榜",
    subLabel: "全国热点热搜",
    displayTitle: "网易热搜榜 - 全国",
    searchIndex: "网易 热搜榜 netease 全国 热搜",
  },
  {
    id: "netease-discuss",
    scope: "national",
    platform: "netease",
    name: "网易热议榜",
    subLabel: "全国评论热议",
    displayTitle: "网易热议榜 - 全国",
    searchIndex: "网易 热议榜 netease 全国 热议",
  },
  {
    id: "netease-hot",
    scope: "national",
    platform: "netease",
    name: "网易热闻榜",
    subLabel: "全国新闻热点",
    displayTitle: "网易热闻榜 - 全国",
    searchIndex: "网易 热闻榜 netease 全国 新闻",
  },
  {
    id: "tencent-hot",
    scope: "national",
    platform: "tencent",
    name: "腾讯网热点榜",
    subLabel: "全国热点资讯",
    displayTitle: "腾讯网热点榜 - 全国",
    searchIndex: "腾讯 腾讯网 热点榜 tencent 全国",
  },
];

interface LocalCitySeed {
  slug: string;
  city: string;
  province: string;
}

const FEATURED_LOCAL_CITY_SEEDS: LocalCitySeed[] = [
  { slug: "shaoyang", city: "邵阳市", province: "湖南" },
  { slug: "jian", city: "吉安市", province: "江西" },
  { slug: "taiyuan", city: "太原市", province: "山西" },
  { slug: "dehong", city: "德宏州", province: "云南" },
  { slug: "zhenjiang", city: "镇江市", province: "江苏" },
  { slug: "hainanzhou", city: "海南藏族自治州", province: "青海" },
  { slug: "xuchang", city: "许昌市", province: "河南" },
  { slug: "linfen", city: "临汾市", province: "山西" },
  { slug: "xinyang", city: "信阳市", province: "河南" },
  { slug: "fushun", city: "抚顺市", province: "辽宁" },
  { slug: "chaozhou", city: "潮州市", province: "广东" },
  { slug: "quzhou", city: "衢州市", province: "浙江" },
  { slug: "ganzi", city: "甘孜藏族自治州", province: "四川" },
  { slug: "dali", city: "大理白族自治州", province: "云南" },
  { slug: "xinxiang", city: "新乡市", province: "河南" },
  { slug: "luoyang", city: "洛阳市", province: "河南" },
  { slug: "xianning", city: "咸宁市", province: "湖北" },
  { slug: "huludao", city: "葫芦岛市", province: "辽宁" },
  { slug: "chongzuo", city: "崇左市", province: "广西" },
  { slug: "hengshui", city: "衡水市", province: "河北" },
];

function stripCitySuffix(city: string): string {
  return city.replace(/(市|自治州|地区|盟)$/u, "");
}

function buildLocalHotRankBoards(): HotRankBoardDefinition[] {
  const seenKeys = new Set<string>();
  const orderedSeeds: LocalCitySeed[] = [];

  const pushSeed = (seed: LocalCitySeed) => {
    const cleanName = stripCitySuffix(seed.city);
    if (seenKeys.has(cleanName)) return;
    seenKeys.add(cleanName);
    orderedSeeds.push(seed);
  };

  // 1. 优先保留精选常见地方榜城市（含截图及高频城市）
  FEATURED_LOCAL_CITY_SEEDS.forEach(pushSeed);

  // 2. 自动补充全国主要省市地级市（涵盖广西、陕西、四川、广东、浙江、北京等全量城市）
  CHINA_REGIONS.forEach((prov) => {
    prov.cities.slice(0, 6).forEach((city, idx) => {
      pushSeed({
        slug: `${prov.shortName}-${idx}-${stripCitySuffix(city)}`,
        city,
        province: prov.shortName,
      });
    });
  });

  const result: HotRankBoardDefinition[] = [];
  orderedSeeds.forEach((seed) => {
    const cityShort = stripCitySuffix(seed.city);
    const baseKey = seed.slug;

    result.push({
      id: `douyin-local-${baseKey}`,
      scope: "local",
      platform: "douyin",
      name: "抖音地区榜",
      subLabel: `${seed.province} · ${seed.city}`,
      displayTitle: `抖音地区榜 - ${cityShort}`,
      province: seed.province,
      city: seed.city,
      searchIndex: `抖音 地区榜 douyin ${seed.province} ${seed.city} ${cityShort}`,
    });

    result.push({
      id: `toutiao-local-${baseKey}`,
      scope: "local",
      platform: "toutiao",
      name: "今日头条城市榜",
      subLabel: `${seed.province} · ${seed.city}`,
      displayTitle: `今日头条城市榜 - ${cityShort}`,
      province: seed.province,
      city: seed.city,
      searchIndex: `今日头条 头条 城市榜 toutiao ${seed.province} ${seed.city} ${cityShort}`,
    });
  });

  return result;
}

/** 地方榜单（仅今日头条城市榜和抖音地区榜） */
export const LOCAL_HOT_RANK_BOARDS: HotRankBoardDefinition[] =
  buildLocalHotRankBoards();

/** 全量可选榜单字典 */
export const ALL_HOT_RANK_BOARDS: HotRankBoardDefinition[] = [
  ...NATIONAL_HOT_RANK_BOARDS,
  ...LOCAL_HOT_RANK_BOARDS,
];

const BOARD_MAP = new Map<string, HotRankBoardDefinition>(
  ALL_HOT_RANK_BOARDS.map((b) => [b.id, b])
);

export function getHotRankBoardById(
  id: string
): HotRankBoardDefinition | undefined {
  return BOARD_MAP.get(id);
}

/** 默认展示与排序的榜单 ID 列表 */
export const DEFAULT_SELECTED_BOARD_IDS: string[] = [
  "weibo-hot",
  "kuaishou-hot",
  "douyin-society",
  "douyin-hot",
  "toutiao-hot",
  "baidu-hot",
  "baidu-minsheng",
  "douyin-local-jian",
];

export function getSavedHotRankBoardIds(): string[] {
  try {
    const raw = localStorage.getItem(HOT_RANK_BOARDS_STORAGE_KEY);
    if (!raw) return DEFAULT_SELECTED_BOARD_IDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_SELECTED_BOARD_IDS;
    const valid = parsed.filter(
      (id): id is string => typeof id === "string" && BOARD_MAP.has(id)
    );
    return valid.length > 0
      ? valid.slice(0, MAX_SELECTED_HOT_RANK_BOARDS)
      : DEFAULT_SELECTED_BOARD_IDS;
  } catch {
    return DEFAULT_SELECTED_BOARD_IDS;
  }
}

export function saveHotRankBoardIds(ids: string[]): void {
  try {
    const sanitized = ids
      .filter((id) => BOARD_MAP.has(id))
      .slice(0, MAX_SELECTED_HOT_RANK_BOARDS);
    localStorage.setItem(
      HOT_RANK_BOARDS_STORAGE_KEY,
      JSON.stringify(sanitized)
    );
  } catch {
    // ignore storage errors
  }
}

const STATIC_BOARD_ENTRIES: Record<string, HotRankEntry[]> = {
  "weibo-hot": [
    { rank: 1, text: "#习近平主席推动上海精神焕发时代光彩#", heat: "980w+" },
    { rank: 2, text: "#吉隆口岸小邬警官确认平安#", heat: "140w+" },
    { rank: 3, text: "#樊振东2比3户上隼辅#", heat: "132w+" },
    { rank: 4, text: "#中国成功研制近200项AI关键标准#", heat: "66w+" },
    { rank: 5, text: "#黄景瑜疯狂拥抱宋亚东#", heat: "84w+" },
    { rank: 6, text: "长大后先对什么怯魅了", heat: "64w+" },
    { rank: 7, text: "#房子薄成这样原来真的有人住在里面#", heat: "63w+" },
    { rank: 8, text: "#宋亚东KO乌马尔#", heat: "32w+" },
    { rank: 9, text: "#樊振东无缘德国杯8强#", heat: "31w+" },
    { rank: 10, text: "#早春晴朗要开虐了#", heat: "30w+" },
  ],
  "weibo-society": [
    { rank: 1, text: "#全国多地启动秋季校园交通安全护航行动#", heat: "245w+" },
    { rank: 2, text: "#西藏吉隆口岸受灾群众安置点物资充足#", heat: "218w+" },
    { rank: 3, text: "#深圳无人机跨海物资配送航线常态化运营#", heat: "192w+" },
    { rank: 4, text: "#各地医保跨省直接结算覆盖再扩围#", heat: "164w+" },
    { rank: 5, text: "#广西崇左防汛救灾一线青年突击队#", heat: "148w+" },
    { rank: 6, text: "#外卖骑手友好社区配套充电驿站落地#", heat: "126w+" },
    { rank: 7, text: "#上海一面包店货架全摆照片引消费者讨论#", heat: "110w+" },
    { rank: 8, text: "#高校新生报到数字化一站式办理#", heat: "96w+" },
    { rank: 9, text: "#多地博物馆延时闭馆满足夜游需求#", heat: "84w+" },
    { rank: 10, text: "#社区嵌入式养老食堂口碑调研#", heat: "72w+" },
  ],
  "kuaishou-hot": [
    { rank: 1, text: "习近平将出席上海合作组织峰会", heat: "1280w+" },
    { rank: 2, text: "王毅同尼泊尔外长通电话", heat: "1237w+" },
    { rank: 3, text: "西藏泥石流救援抢险通道全面抢通", heat: "1236w+" },
    { rank: 4, text: "直击解析吉隆泥石流灾害救援进展", heat: "1243w+" },
    { rank: 5, text: "西藏吉隆泥石流救援现场", heat: "1230w+" },
    { rank: 6, text: "宋亚东KO乌马尔", heat: "1211w+" },
    { rank: 7, text: "常冰玉10比7战胜赵心童夺冠", heat: "1144w+" },
    { rank: 8, text: "LGD3比2战胜TES", heat: "1138w+" },
    { rank: 9, text: "平陆运河枢纽工程建设最新进展", heat: "1105w+" },
    { rank: 10, text: "北方海域开海季渔港丰收直击", heat: "1082w+" },
  ],
  "douyin-society": [
    { rank: 1, text: "华为三折叠外观曝光", heat: "1025w+" },
    { rank: 2, text: "西藏泥石流救援现场", heat: "910w+" },
    { rank: 3, text: "重庆辟谣外卖饮料被加百草枯", heat: "810w+" },
    { rank: 4, text: "泥石流为何破坏力如此之强", heat: "800w+" },
    { rank: 5, text: "城市防汛应急演练提升地下空间抗灾力", heat: "758w+" },
    { rank: 6, text: "医疗保障法2027年1月1日起施行", heat: "481w+" },
    { rank: 7, text: "国产新能源汽车海外交付再创新高", heat: "483w+" },
    { rank: 8, text: "消防员深入受灾核心区拉网式搜救", heat: "472w+" },
    { rank: 9, text: "杭州西湖景区启动秋季智慧巡航疏导游客", heat: "472w+" },
    { rank: 10, text: "暑期研学市场规范治理持续推进", heat: "471w+" },
  ],
  "douyin-hot": [
    { rank: 1, text: "习主席即将出访 这些要点值得关注", heat: "1210w+" },
    { rank: 2, text: "高新救援装备紧急驰援西藏吉隆", heat: "1158w+" },
    { rank: 3, text: "LGD 3:2战胜TES", heat: "1128w+" },
    { rank: 4, text: "最后一公里挺进吉隆口岸", heat: "1110w+" },
    { rank: 5, text: "成都蓉城2:1辽宁铁人", heat: "1104w+" },
    { rank: 6, text: "宋亚东KO乌马尔", heat: "1048w+" },
    { rank: 7, text: "华为三折叠外观曝光", heat: "1016w+" },
    { rank: 8, text: "西藏泥石流救援现场", heat: "909w+" },
    { rank: 9, text: "樊振东2:3惜败户上隼辅", heat: "831w+" },
    { rank: 10, text: "赣超吉安队1:0景德镇队", heat: "806w+" },
  ],
  "toutiao-hot": [
    { rank: 1, text: "上合之“合” 命运与共", heat: "3920w+" },
    { rank: 2, text: "刚入警一年的女警在吉隆口岸确认平安", heat: "3765w+" },
    { rank: 3, text: "台风「沙德尔」将继续深入内陆", heat: "3406w+" },
    { rank: 4, text: "一批高新装备投入西藏吉隆受灾核心区", heat: "2347w+" },
    { rank: 5, text: "樊振东无缘德国杯8强", heat: "2575w+" },
    { rank: 6, text: "宋亚东KO击败乌马尔", heat: "2374w+" },
    { rank: 7, text: "奔驰车停地下库两年没开 车内长毛发霉", heat: "2070w+" },
    { rank: 8, text: "华为苹果折叠屏9月对决", heat: "2136w+" },
    { rank: 9, text: "中国女排晋级亚锦赛决赛", heat: "1933w+" },
    { rank: 10, text: "上海一面包店货架全照片没有面包", heat: "1749w+" },
  ],
  "baidu-hot": [
    { rank: 1, text: "弘扬“上海精神” 凝聚“上合力量”", heat: "790w+" },
    { rank: 2, text: "刚入警一年的她在吉隆口岸确认平安", heat: "780w+" },
    { rank: 3, text: "民办教育正在“洗牌”", heat: "771w+" },
    { rank: 4, text: "中国汽车何以全球圈粉", heat: "761w+" },
    { rank: 5, text: "上半年重点险企净利同比稳健增长", heat: "752w+" },
    { rank: 6, text: "常冰玉10-7击败世界第一赵心童夺冠", heat: "742w+" },
    { rank: 7, text: "用这种微信头像或被封号", heat: "733w+" },
    { rank: 8, text: "多地明确新学期校园数字管理规范", heat: "723w+" },
    { rank: 9, text: "全国铁路暑运客流持续保持高位", heat: "714w+" },
    { rank: 10, text: "秋季高校迎新季智慧校园服务上线", heat: "703w+" },
  ],
  "baidu-minsheng": [
    { rank: 1, text: "用这种微信头像或被封号", heat: "560w+" },
    { rank: 2, text: "多地明确新学期校园数字管理规范", heat: "518w+" },
    { rank: 3, text: "秋季换季食材科学搭配指南", heat: "496w+" },
    { rank: 4, text: "市场监管部门严查农贸市场违禁保鲜剂", heat: "472w+" },
    { rank: 5, text: "民办教育正在“洗牌”", heat: "450w+" },
    { rank: 6, text: "社区生鲜直供点覆盖率进一步提升", heat: "428w+" },
    { rank: 7, text: "地下车库长期停放车辆养护提醒", heat: "405w+" },
    { rank: 8, text: "城市道路乱设路障联合执法通报", heat: "389w+" },
    { rank: 9, text: "医保个人账户家庭共济办理流程优化", heat: "366w+" },
    { rank: 10, text: "多地推进中小学课间时长延展落实", heat: "342w+" },
  ],
  "sina-hot": [
    { rank: 1, text: "上合组织峰会开启合作共赢新篇章", heat: "642w+" },
    { rank: 2, text: "今年我国新能源汽车产销规模再创新高", heat: "588w+" },
    { rank: 3, text: "多地推出秋季惠民消费券激发文旅活力", heat: "516w+" },
    { rank: 4, text: "台风「沙德尔」路径预报与多省防御响应", heat: "472w+" },
    { rank: 5, text: "国产商业航天火箭完成高密度发射演练", heat: "438w+" },
    { rank: 6, text: "国内重点城市加快推进老旧管网更新改造", heat: "396w+" },
    { rank: 7, text: "高校秋季开学智慧报到服务覆盖率提升", heat: "354w+" },
    { rank: 8, text: "长三角跨省医保定点医院结算进一步提速", heat: "318w+" },
    { rank: 9, text: "中国女排全力冲刺亚锦赛冠军", heat: "286w+" },
    { rank: 10, text: "全国秋粮长势良好丰收基础持续稳固", heat: "252w+" },
  ],
  "xiaohongshu-hot": [
    { rank: 1, text: "早秋城市漫步Citywalk小众路线合集", heat: "820w+" },
    { rank: 2, text: "西安城墙光影夜游拍照出片机位分享", heat: "745w+" },
    { rank: 3, text: "开学季宿舍收纳好物清单实测", heat: "692w+" },
    { rank: 4, text: "成都绿道骑行打卡与咖啡小店推荐", heat: "618w+" },
    { rank: 5, text: "景德镇非遗手作陶瓷体验预约攻略", heat: "564w+" },
    { rank: 6, text: "南宁夜市地道粉类美食摊位测评", heat: "512w+" },
    { rank: 7, text: "换季敏感肌精简护肤实操笔记", heat: "468w+" },
    { rank: 8, text: "杭州西湖初秋错峰赏桂时间表", heat: "421w+" },
    { rank: 9, text: "周末两日游高铁直达宝藏小城盘点", heat: "386w+" },
    { rank: 10, text: "打工人自制低脂高蛋白便当食谱", heat: "349w+" },
  ],
  "netease-search": [
    { rank: 1, text: "台风「沙德尔」将继续深入内陆 多省迎强降雨", heat: "356w+" },
    { rank: 2, text: "刚入警一年的女警在吉隆口岸确认平安", heat: "322w+" },
    { rank: 3, text: "国产大型邮轮航线暑期上座率创新高", heat: "288w+" },
    { rank: 4, text: "华为苹果折叠屏旗舰新机迎来同台竞逐", heat: "264w+" },
    { rank: 5, text: "全国多地明确新学期校园电子产品管理规范", heat: "238w+" },
    { rank: 6, text: "新能源重卡干线物流充换电网络加速成网", heat: "212w+" },
    { rank: 7, text: "中国女排晋级亚洲锦标赛决赛引热议", heat: "194w+" },
    { rank: 8, text: "低空经济示范航线向长三角大湾区延伸", heat: "172w+" },
    { rank: 9, text: "城市轨道交通夜间延时服务助力夜经济", heat: "154w+" },
    { rank: 10, text: "秋粮主产区农技专家深入田间指导稳产", heat: "138w+" },
  ],
  "netease-discuss": [
    { rank: 1, text: "上海一面包店货架全摆照片没有面包引网友热议", heat: "310w+" },
    { rank: 2, text: "成都秋季公园绿道荧光夜跑吸引万名市民参与", heat: "276w+" },
    { rank: 3, text: "民办教育规范洗牌背景下的家长择校趋势", heat: "248w+" },
    { rank: 4, text: "地下车库长期停放车辆养护与物业管理责任探讨", heat: "216w+" },
    { rank: 5, text: "国内多城发布住宅旧改适老化改造补贴细则", heat: "195w+" },
    { rank: 6, text: "外卖骑手友好社区配套设施建设如何常态化", heat: "174w+" },
    { rank: 7, text: "城市博物馆延时闭馆与夜游预约体验测评", heat: "152w+" },
    { rank: 8, text: "中小学课间时长延展落实情况家长反馈", heat: "136w+" },
    { rank: 9, text: "人工智能赋能制造业质检对一线岗位的影响", heat: "118w+" },
    { rank: 10, text: "高校科研团队固态电池最新测试突破解读", heat: "102w+" },
  ],
  "netease-hot": [
    { rank: 1, text: "双预警齐发！12省区将迎大到暴雨及强对流", heat: "328w+" },
    { rank: 2, text: "西藏吉隆泥石流灾害抢险通道全面抢通", heat: "294w+" },
    { rank: 3, text: "我国成功研制近200项人工智能关键技术标准", heat: "268w+" },
    { rank: 4, text: "广州白云国际机场三期扩建航站楼顺利封顶", heat: "242w+" },
    { rank: 5, text: "粤港澳大湾区跨市通勤公交实现一码通乘", heat: "215w+" },
    { rank: 6, text: "平陆运河枢纽工程建设迎来关键进度节点", heat: "194w+" },
    { rank: 7, text: "全国铁路暑运收官客流保持高位运行", heat: "176w+" },
    { rank: 8, text: "医疗保障法公布并将于2027年1月1日起施行", heat: "158w+" },
    { rank: 9, text: "中国汽车出口规模及海外本地化交付稳步提升", heat: "141w+" },
    { rank: 10, text: "秋季开学多地推行校园食品安全透明厨房监管", heat: "126w+" },
  ],
  "tencent-hot": [
    { rank: 1, text: "双预警齐发！12省区将迎大到暴雨", heat: "612w+" },
    { rank: 2, text: "西安城墙秋季夜游光影演艺焕新开放", heat: "548w+" },
    { rank: 3, text: "北京亮马河国际风情水岸夜游航线全线贯通", heat: "492w+" },
    { rank: 4, text: "广州白云国际机场三期扩建航站楼顺利封顶", heat: "446w+" },
    { rank: 5, text: "粤港澳大湾区跨市通勤公交实现一码通乘", heat: "408w+" },
    { rank: 6, text: "多地文旅部门发布秋季错峰出游惠民联票", heat: "362w+" },
    { rank: 7, text: "中国女排备战亚洲锦标赛决赛训练直击", heat: "329w+" },
    { rank: 8, text: "数字人民币跨境结算试点应用场景持续拓宽", heat: "295w+" },
    { rank: 9, text: "全国秋茶产区进入采摘与电商直播旺季", heat: "264w+" },
    { rank: 10, text: "新能源汽车下乡充换电基础设施补短板提速", heat: "238w+" },
  ],
  "douyin-local-jian": [
    { rank: 1, text: "赣超吉安队1:0景德镇队", heat: "406w+" },
    { rank: 2, text: "慢慢就戒掉江西反向出圈", heat: "404w+" },
    { rank: 3, text: "江西文旅“奇兵”开始空降全国", heat: "404w+" },
    { rank: 4, text: "江西一小区高层起火众人合力救人", heat: "404w+" },
    { rank: 5, text: "台风沙德尔外围云系影响赣中南", heat: "403w+" },
    { rank: 6, text: "烟火里的江西之红烧花鲢", heat: "403w+" },
    { rank: 7, text: "井冈山秋季生态康养季吸引大批游客", heat: "403w+" },
    { rank: 8, text: "2026赣超首个点球大战落幕", heat: "317w+" },
    { rank: 9, text: "跟着非遗传承人在吉州窑体验陶瓷手作", heat: "315w+" },
    { rank: 10, text: "后河·梦回庐陵夜游光影秀场场爆满", heat: "314w+" },
  ],
};

function generateLocalBoardItems(
  board: HotRankBoardDefinition
): HotRankEntry[] {
  const cityFull = board.city || "本地";
  const cityShort = stripCitySuffix(cityFull);
  const prov = board.province || "";

  if (board.platform === "douyin") {
    return [
      { rank: 1, text: `${cityShort}夜市烟火气持续升温 特色小吃成打卡标配`, heat: "428w+" },
      { rank: 2, text: `${prov}${cityShort}秋季文旅推荐路线火热出圈`, heat: "396w+" },
      { rank: 3, text: `${cityFull}智慧交通微改造助力早晚高峰提速`, heat: "374w+" },
      { rank: 4, text: `${cityShort}网友镜头里的城市晚霞刷屏朋友圈`, heat: "352w+" },
      { rank: 5, text: `${cityFull}消防安全宣讲走进老旧小区获点赞`, heat: "329w+" },
      { rank: 6, text: `${cityShort}非遗民俗文化集市周末迎来大客流`, heat: "305w+" },
      { rank: 7, text: `${cityFull}公园绿道夜间荧光跑活动气氛热烈`, heat: "284w+" },
      { rank: 8, text: `${prov}${cityShort}本土农产品直播带货销量创新高`, heat: "261w+" },
      { rank: 9, text: `${cityShort}校园迎新季暖心志愿者团队走红`, heat: "238w+" },
      { rank: 10, text: `${cityFull}便民服务驿站上线24小时自助政务办理`, heat: "212w+" },
    ];
  }

  return [
    { rank: 1, text: `${cityFull}公布秋季重点民生工程推进时间表`, heat: "516w+" },
    { rank: 2, text: `${prov}${cityShort}高新区新增新能源产业配套项目投产`, heat: "482w+" },
    { rank: 3, text: `${cityShort}气象部门发布最新强对流及降雨防范提示`, heat: "445w+" },
    { rank: 4, text: `${cityFull}优化公共交通接驳线路方便市民通勤`, heat: "412w+" },
    { rank: 5, text: `${cityShort}老旧小区加装电梯惠民补贴政策解读`, heat: "386w+" },
    { rank: 6, text: `${prov}${cityShort}举办金秋高校毕业生专场招聘会`, heat: "354w+" },
    { rank: 7, text: `${cityFull}重点景区上线错峰预约与智慧导览系统`, heat: "328w+" },
    { rank: 8, text: `${cityShort}多部门联合开展秋季食品安全专项检查`, heat: "294w+" },
    { rank: 9, text: `${cityFull}新建社区体育公园向周边居民免费开放`, heat: "268w+" },
    { rank: 10, text: `${prov}${cityShort}政务服务热线响应满意率创年度新高`, heat: "241w+" },
  ];
}

export function buildHotRankBoardCardData(
  board: HotRankBoardDefinition
): HotRankBoardCardData {
  const staticItems = STATIC_BOARD_ENTRIES[board.id];
  return {
    id: board.id,
    title: board.displayTitle,
    icon: board.platform,
    scope: board.scope,
    subLabel: board.subLabel,
    items: staticItems || generateLocalBoardItems(board),
  };
}
