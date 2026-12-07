export interface RegionProvince {
  province: string;
  shortName: string;
  areaGroup: "华南" | "西南" | "华东" | "华北" | "华中" | "西北" | "东北";
  cities: string[];
}

export const CHINA_REGIONS: RegionProvince[] = [
  // 华南
  {
    province: "广西壮族自治区",
    shortName: "广西",
    areaGroup: "华南",
    cities: [
      "南宁市",
      "柳州市",
      "桂林市",
      "梧州市",
      "北海市",
      "防城港市",
      "钦州市",
      "贵港市",
      "玉林市",
      "百色市",
      "贺州市",
      "河池市",
      "来宾市",
      "崇左市",
    ],
  },
  {
    province: "广东省",
    shortName: "广东",
    areaGroup: "华南",
    cities: [
      "广州市",
      "深圳市",
      "珠海市",
      "汕头市",
      "佛山市",
      "东莞市",
      "中山市",
      "惠州市",
      "江门市",
      "湛江市",
      "茂名市",
      "肇庆市",
    ],
  },
  {
    province: "海南省",
    shortName: "海南",
    areaGroup: "华南",
    cities: ["海口市", "三亚市", "三沙市", "儋州市", "琼海市", "文昌市", "万宁市"],
  },
  // 西南
  {
    province: "四川省",
    shortName: "四川",
    areaGroup: "西南",
    cities: [
      "成都市",
      "绵阳市",
      "自贡市",
      "攀枝花市",
      "泸州市",
      "德阳市",
      "广元市",
      "遂宁市",
      "内江市",
      "乐山市",
      "南充市",
      "宜宾市",
      "达州市",
    ],
  },
  {
    province: "重庆市",
    shortName: "重庆",
    areaGroup: "西南",
    cities: ["渝中区", "江北区", "南岸区", "九龙坡区", "沙坪坝区", "渝北区", "万州区", "涪陵区"],
  },
  {
    province: "云南省",
    shortName: "云南",
    areaGroup: "西南",
    cities: ["昆明市", "曲靖市", "玉溪市", "保山市", "昭通市", "丽江市", "普洱市", "大理州", "西双版纳州"],
  },
  {
    province: "贵州省",
    shortName: "贵州",
    areaGroup: "西南",
    cities: ["贵阳市", "六盘水市", "遵义市", "安顺市", "毕节市", "铜仁市", "黔东南州", "黔南州"],
  },
  {
    province: "西藏自治区",
    shortName: "西藏",
    areaGroup: "西南",
    cities: ["拉萨市", "日喀则市", "昌都市", "林芝市", "山南市", "那曲市", "阿里地区"],
  },
  // 华东
  {
    province: "浙江省",
    shortName: "浙江",
    areaGroup: "华东",
    cities: [
      "杭州市",
      "宁波市",
      "温州市",
      "嘉兴市",
      "湖州市",
      "绍兴市",
      "金华市",
      "衢州市",
      "舟山市",
      "台州市",
      "丽水市",
    ],
  },
  {
    province: "江苏省",
    shortName: "江苏",
    areaGroup: "华东",
    cities: [
      "南京市",
      "无锡市",
      "徐州市",
      "常州市",
      "苏州市",
      "南通市",
      "连云港市",
      "淮安市",
      "盐城市",
      "扬州市",
      "镇江市",
      "泰州市",
      "宿迁市",
    ],
  },
  {
    province: "山东省",
    shortName: "山东",
    areaGroup: "华东",
    cities: [
      "济南市",
      "青岛市",
      "淄博市",
      "枣庄市",
      "东营市",
      "烟台市",
      "潍坊市",
      "济宁市",
      "泰安市",
      "威海市",
      "日照市",
      "临沂市",
    ],
  },
  {
    province: "上海市",
    shortName: "上海",
    areaGroup: "华东",
    cities: ["浦东新区", "黄浦区", "徐汇区", "长宁区", "静安区", "普陀区", "虹口区", "杨浦区", "闵行区"],
  },
  {
    province: "江西省",
    shortName: "江西",
    areaGroup: "华东",
    cities: [
      "南昌市",
      "景德镇市",
      "萍乡市",
      "九江市",
      "新余市",
      "鹰潭市",
      "赣州市",
      "吉安市",
      "宜春市",
      "抚州市",
      "上饶市",
    ],
  },
  {
    province: "福建省",
    shortName: "福建",
    areaGroup: "华东",
    cities: ["福州市", "厦门市", "莆田市", "三明市", "泉州市", "漳州市", "南平市", "龙岩市", "宁德市"],
  },
  {
    province: "安徽省",
    shortName: "安徽",
    areaGroup: "华东",
    cities: ["合肥市", "芜湖市", "蚌埠市", "淮南市", "马鞍山市", "淮北市", "铜陵市", "安庆市", "黄山市", "阜阳市"],
  },
  // 华中
  {
    province: "湖北省",
    shortName: "湖北",
    areaGroup: "华中",
    cities: [
      "武汉市",
      "黄石市",
      "十堰市",
      "宜昌市",
      "襄阳市",
      "鄂州市",
      "荆门市",
      "孝感市",
      "荆州市",
      "黄冈市",
      "咸宁市",
      "恩施州",
    ],
  },
  {
    province: "湖南省",
    shortName: "湖南",
    areaGroup: "华中",
    cities: [
      "长沙市",
      "株洲市",
      "湘潭市",
      "衡阳市",
      "邵阳市",
      "岳阳市",
      "常德市",
      "张家界市",
      "益阳市",
      "郴州市",
      "永州市",
      "怀化市",
    ],
  },
  {
    province: "河南省",
    shortName: "河南",
    areaGroup: "华中",
    cities: [
      "郑州市",
      "开封市",
      "洛阳市",
      "平顶山市",
      "安阳市",
      "鹤壁市",
      "新乡市",
      "焦作市",
      "许昌市",
      "南阳市",
      "信阳市",
      "周口市",
    ],
  },
  // 西北
  {
    province: "陕西省",
    shortName: "陕西",
    areaGroup: "西北",
    cities: [
      "西安市",
      "铜川市",
      "宝鸡市",
      "咸阳市",
      "渭南市",
      "延安市",
      "汉中市",
      "榆林市",
      "安康市",
      "商洛市",
    ],
  },
  {
    province: "甘肃省",
    shortName: "甘肃",
    areaGroup: "西北",
    cities: ["兰州市", "嘉峪关市", "金昌市", "白银市", "天水市", "武威市", "张掖市", "酒泉市", "庆阳市"],
  },
  {
    province: "新疆维吾尔自治区",
    shortName: "新疆",
    areaGroup: "西北",
    cities: ["乌鲁木齐市", "克拉玛依市", "吐鲁番市", "哈密市", "昌吉州", "伊犁州", "喀什地区", "阿克苏地区"],
  },
  {
    province: "宁夏回族自治区",
    shortName: "宁夏",
    areaGroup: "西北",
    cities: ["银川市", "石嘴山市", "吴忠市", "固原市", "中卫市"],
  },
  {
    province: "青海省",
    shortName: "青海",
    areaGroup: "西北",
    cities: ["西宁市", "海东市", "海北州", "黄南州", "海南州", "果洛州", "玉树州", "海西州"],
  },
  // 华北
  {
    province: "北京市",
    shortName: "北京",
    areaGroup: "华北",
    cities: ["东城区", "西城区", "朝阳区", "丰台区", "石景山区", "海淀区", "通州区", "顺义区", "大兴区"],
  },
  {
    province: "天津市",
    shortName: "天津",
    areaGroup: "华北",
    cities: ["和平区", "河东区", "河西区", "南开区", "河北区", "红桥区", "滨海新区", "西青区"],
  },
  {
    province: "河北省",
    shortName: "河北",
    areaGroup: "华北",
    cities: [
      "石家庄市",
      "唐山市",
      "秦皇岛市",
      "邯郸市",
      "邢台市",
      "保定市",
      "张家口市",
      "承德市",
      "沧州市",
      "廊坊市",
      "衡水市",
    ],
  },
  {
    province: "山西省",
    shortName: "山西",
    areaGroup: "华北",
    cities: ["太原市", "大同市", "阳泉市", "长治市", "晋城市", "朔州市", "晋中市", "运城市", "忻州市", "临汾市"],
  },
  {
    province: "内蒙古自治区",
    shortName: "内蒙古",
    areaGroup: "华北",
    cities: ["呼和浩特市", "包头市", "乌海市", "赤峰市", "通辽市", "鄂尔多斯市", "呼伦贝尔市", "巴彦淖尔市"],
  },
  // 东北
  {
    province: "辽宁省",
    shortName: "辽宁",
    areaGroup: "东北",
    cities: ["沈阳市", "大连市", "鞍山市", "抚顺市", "本溪市", "丹东市", "锦州市", "营口市", "盘锦市"],
  },
  {
    province: "吉林省",
    shortName: "吉林",
    areaGroup: "东北",
    cities: ["长春市", "吉林市", "四平市", "辽源市", "通化市", "白山市", "松原市", "白城市", "延边州"],
  },
  {
    province: "黑龙江省",
    shortName: "黑龙江",
    areaGroup: "东北",
    cities: ["哈尔滨市", "齐齐哈尔市", "鸡西市", "鹤岗市", "双鸭山市", "大庆市", "伊春市", "佳木斯市", "牡丹江市"],
  },
];

export const AREA_GROUPS = ["全部区域", "华南", "西南", "华东", "华中", "华北", "西北", "东北"] as const;

export const STORAGE_KEY_SUBSCRIBED_REGIONS = "diting_hotrank_subscribed_regions_v1";

export const DEFAULT_SUBSCRIBED_REGIONS: string[] = [
  "广西",
  "四川",
  "广东",
  "浙江",
  "山东",
  "陕西",
  "湖北",
  "江西",
];

export function getSubscribedRegions(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SUBSCRIBED_REGIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SUBSCRIBED_REGIONS;
}

export function saveSubscribedRegions(regions: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SUBSCRIBED_REGIONS, JSON.stringify(regions));
  } catch {
    // ignore storage errors
  }
}

/**
 * Normalize city/province/district name for fuzzy region matching (e.g. "威海市" -> "威海", "南宁市" -> "南宁")
 */
export function normalizeRegionToken(name: string): string {
  return name
    .replace(
      /(维吾尔自治区|壮族自治区|回族自治区|特别行政区|自治区|自治州|自治县|省|市|地区|盟|区|县|旗|街道|镇|乡|办)$/g,
      ""
    )
    .trim();
}

/**
 * Format province full name to HotRank short name (e.g. "广西壮族自治区" -> "广西", "北京市" -> "北京")
 */
export function formatHotRankProvinceShort(provinceName: string): string {
  return provinceName
    .replace(/(维吾尔自治区|壮族自治区|回族自治区|特别行政区|自治区|省|市)$/g, "")
    .trim();
}

/**
 * Convert an administrative path (e.g. ["广西壮族自治区", "南宁市", "青秀区"])
 * to a canonical HotRank region token (e.g. "广西-南宁市-青秀区").
 */
export function regionPathToHotRankToken(regionPath: string[]): string {
  if (!regionPath || regionPath.length === 0) return "";
  const [prov, ...rest] = regionPath;
  const provShort = formatHotRankProvinceShort(prov);
  if (rest.length === 0) return provShort;
  return [provShort, ...rest].join("-");
}

/**
 * Checks whether a hot rank item's `location` string (e.g. "广西-玉林市", "山东·威海市", "广西-南宁市-青秀区")
 * matches a single selected region token across 1, 2, 3, or 4 administrative levels
 * (e.g. "广西", "广西-玉林市", "广西-南宁市-青秀区", "陕西-西安市-长安区-灵沼街道").
 */
export function itemMatchesSingleRegion(itemLocation: string, selectedRegion: string): boolean {
  if (!itemLocation || !selectedRegion) return false;
  if (selectedRegion === "全部" || selectedRegion === "全国") return true;

  const itemParts = itemLocation
    .split(/[-·/\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const selParts = selectedRegion
    .split("-")
    .map((s) => s.trim())
    .filter(Boolean);

  if (selParts.length === 0) return false;

  if (selParts.length === 1) {
    const seg = selParts[0];
    const normTarget = normalizeRegionToken(seg);
    return (
      itemParts[0] === seg ||
      normalizeRegionToken(itemParts[0] || "") === normTarget ||
      itemLocation.includes(seg) ||
      (normTarget.length > 0 && itemLocation.includes(normTarget))
    );
  }

  // If itemLocation has fewer hierarchical parts than selectedRegion, only match if all selected segments appear
  if (itemParts.length < selParts.length) {
    return selParts.every((seg) => {
      const norm = normalizeRegionToken(seg);
      return itemLocation.includes(seg) || (norm.length >= 2 && itemLocation.includes(norm));
    });
  }

  return selParts.every((seg, idx) => {
    const itemPart = itemParts[idx] || "";
    const normSel = normalizeRegionToken(seg);
    const normItem = normalizeRegionToken(itemPart);
    return (
      itemPart === seg ||
      itemPart.includes(seg) ||
      (normSel.length > 0 && (normItem === normSel || itemPart.includes(normSel)))
    );
  });
}

/**
 * Checks whether a hot rank item's `location` matches ANY of the selectedRegions.
 */
export function itemMatchesRegions(itemLocation: string, selectedRegions: string[]): boolean {
  if (!selectedRegions || selectedRegions.length === 0) return false;
  if (selectedRegions.includes("全部") || selectedRegions.includes("全国")) return true;
  return selectedRegions.some((reg) => itemMatchesSingleRegion(itemLocation, reg));
}

export interface RegionalHotRankItem {
  id: string;
  sentiment: "negative" | "positive" | "neutral";
  sentimentLabel: string;
  sourceType: string;
  sourceName: string;
  title: string;
  startTime: string;
  duration: string;
  endTime: string;
  peakRank: string;
  peakHeat: string;
  location: string;
}

/**
 * Nationwide Today's Regional Hot Rank Monitor dataset
 * Contains the original 5 Guangxi items + rich nationwide regional items across provinces/cities
 */
export const TODAY_REGIONAL_HOT_DATA: RegionalHotRankItem[] = [
  // Original 5 Guangxi items (1:1 preserved)
  {
    id: "reg-1",
    sentiment: "negative",
    sentimentLabel: "负面",
    sourceType: "baidu",
    sourceName: "百度民生榜",
    title: "超市员工光脚踩进散装大米",
    startTime: "2026-08-29 00:27:42",
    duration: "5h24min",
    endTime: "2026-08-29 07:18:57",
    peakRank: "Top9",
    peakHeat: "0",
    location: "广西-玉林市",
  },
  {
    id: "reg-2",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "kuaishou",
    sourceName: "快手热榜",
    title: "广西汛情中的凡人微光",
    startTime: "2026-08-29 01:07:49",
    duration: "10min",
    endTime: "2026-08-29 01:18:20",
    peakRank: "Top48",
    peakHeat: "921w+",
    location: "广西-南宁市-青秀区",
  },
  {
    id: "reg-3",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "kuaishou",
    sourceName: "快手热榜",
    title: "北海警民寻回走失水牛",
    startTime: "2026-08-29 02:36:28",
    duration: "14min",
    endTime: "2026-08-29 08:54:45",
    peakRank: "Top37",
    peakHeat: "944w+",
    location: "广西-北海市",
  },
  {
    id: "reg-4",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "weibo",
    sourceName: "微博社会榜",
    title: "#广西被淹学校加紧修复消杀#",
    startTime: "2026-08-29 08:58:56",
    duration: "10min",
    endTime: "2026-08-29 09:08:58",
    peakRank: "Top48",
    peakHeat: "3w+",
    location: "广西-崇左市",
  },
  {
    id: "reg-5",
    sentiment: "negative",
    sentimentLabel: "负面",
    sourceType: "douyin",
    sourceName: "抖音社会榜",
    title: "广西大化一蛋糕店出现“早产”月饼",
    startTime: "2026-08-29 09:45:29",
    duration: "4h27min",
    endTime: "2026-08-29 14:20:58",
    peakRank: "Top33",
    peakHeat: "462w+",
    location: "广西-河池市",
  },
  // Additional Nationwide Regional Items
  {
    id: "reg-6",
    sentiment: "negative",
    sentimentLabel: "负面",
    sourceType: "toutiao",
    sourceName: "今日头条热榜",
    title: "台风“沙德尔”外围环流影响川东盆地强降雨",
    startTime: "2026-08-29 10:12:18",
    duration: "3h42min",
    endTime: "2026-08-29 13:54:20",
    peakRank: "Top12",
    peakHeat: "618w+",
    location: "四川-成都市",
  },
  {
    id: "reg-7",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "douyin",
    sourceName: "抖音热榜",
    title: "成都蓉城主场2:1战胜辽宁铁人球迷合唱",
    startTime: "2026-08-29 10:35:04",
    duration: "5h15min",
    endTime: "2026-08-29 15:50:11",
    peakRank: "Top5",
    peakHeat: "1104w+",
    location: "四川-成都市",
  },
  {
    id: "reg-8",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "weibo",
    sourceName: "微博热搜榜",
    title: "#深圳无人机跨海物资配送航线常态化运营#",
    startTime: "2026-08-29 11:02:33",
    duration: "2h50min",
    endTime: "2026-08-29 13:52:40",
    peakRank: "Top8",
    peakHeat: "542w+",
    location: "广东-深圳市",
  },
  {
    id: "reg-9",
    sentiment: "neutral",
    sentimentLabel: "中性",
    sourceType: "baidu",
    sourceName: "百度民生榜",
    title: "广州地铁11号线环线全线轨通进入调试阶段",
    startTime: "2026-08-29 11:24:10",
    duration: "3h18min",
    endTime: "2026-08-29 14:42:19",
    peakRank: "Top15",
    peakHeat: "412w+",
    location: "广东-广州市",
  },
  {
    id: "reg-10",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "douyin",
    sourceName: "抖音社会榜",
    title: "杭州西湖景区启动秋季智慧巡航疏导游客",
    startTime: "2026-08-29 11:48:52",
    duration: "2h15min",
    endTime: "2026-08-29 14:03:55",
    peakRank: "Top19",
    peakHeat: "589w+",
    location: "浙江-杭州市",
  },
  {
    id: "reg-11",
    sentiment: "neutral",
    sentimentLabel: "中性",
    sourceType: "kuaishou",
    sourceName: "快手热榜",
    title: "北方人的开海倒计时开始了 千帆竞发",
    startTime: "2026-08-29 12:07:14",
    duration: "2h12min",
    endTime: "2026-08-29 14:19:36",
    peakRank: "Top11",
    peakHeat: "938w+",
    location: "山东-威海市",
  },
  {
    id: "reg-12",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "toutiao",
    sourceName: "今日头条热榜",
    title: "青岛港自动化码头单日集装箱吞吐量破纪录",
    startTime: "2026-08-29 12:30:00",
    duration: "3h05min",
    endTime: "2026-08-29 15:35:12",
    peakRank: "Top22",
    peakHeat: "476w+",
    location: "山东-青岛市",
  },
  {
    id: "reg-13",
    sentiment: "negative",
    sentimentLabel: "负面",
    sourceType: "weibo",
    sourceName: "微博社会榜",
    title: "#陕西多地发布暴雨橙色预警防范山洪#",
    startTime: "2026-08-29 13:18:09",
    duration: "6h14min",
    endTime: "2026-08-29 19:32:58",
    peakRank: "Top14",
    peakHeat: "682w+",
    location: "陕西-西安市",
  },
  {
    id: "reg-14",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "douyin",
    sourceName: "抖音热榜",
    title: "武汉长江大桥落日机位火出圈 交警暖心护航",
    startTime: "2026-08-29 13:45:21",
    duration: "4h10min",
    endTime: "2026-08-29 17:55:30",
    peakRank: "Top7",
    peakHeat: "845w+",
    location: "湖北-武汉市",
  },
  {
    id: "reg-15",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "douyin",
    sourceName: "抖音地区榜",
    title: "赣超吉安队1:0景德镇队 现场球迷沸腾",
    startTime: "2026-08-29 14:10:05",
    duration: "3h50min",
    endTime: "2026-08-29 18:00:12",
    peakRank: "Top1",
    peakHeat: "406w+",
    location: "江西-吉安市",
  },
  {
    id: "reg-16",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "kuaishou",
    sourceName: "快手热榜",
    title: "江西一小区高层起火众人合力破窗救人",
    startTime: "2026-08-29 14:28:40",
    duration: "2h45min",
    endTime: "2026-08-29 17:13:55",
    peakRank: "Top4",
    peakHeat: "780w+",
    location: "江西-南昌市",
  },
  {
    id: "reg-17",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "weibo",
    sourceName: "微博热搜榜",
    title: "#北京中轴线申遗成功后首个暑期接待量创新高#",
    startTime: "2026-08-29 14:50:12",
    duration: "4h30min",
    endTime: "2026-08-29 19:20:45",
    peakRank: "Top6",
    peakHeat: "912w+",
    location: "北京-东城区",
  },
  {
    id: "reg-18",
    sentiment: "negative",
    sentimentLabel: "负面",
    sourceType: "toutiao",
    sourceName: "今日头条热榜",
    title: "上海一面包店货架全摆照片没有实物引热议",
    startTime: "2026-08-29 15:05:33",
    duration: "3h40min",
    endTime: "2026-08-29 18:45:10",
    peakRank: "Top10",
    peakHeat: "1749w+",
    location: "上海-徐汇区",
  },
  {
    id: "reg-19",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "baidu",
    sourceName: "百度",
    title: "苏州工业园区低空经济产业园签约20个重点项目",
    startTime: "2026-08-29 15:22:18",
    duration: "2h20min",
    endTime: "2026-08-29 17:42:30",
    peakRank: "Top16",
    peakHeat: "530w+",
    location: "江苏-苏州市",
  },
  {
    id: "reg-20",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "douyin",
    sourceName: "抖音社会榜",
    title: "重庆辟谣外卖饮料被加百草枯 警方通报造谣者",
    startTime: "2026-08-29 15:40:00",
    duration: "5h12min",
    endTime: "2026-08-29 20:52:18",
    peakRank: "Top3",
    peakHeat: "810w+",
    location: "重庆-江北区",
  },
  {
    id: "reg-21",
    sentiment: "negative",
    sentimentLabel: "负面",
    sourceType: "douyin",
    sourceName: "抖音社会榜",
    title: "记者卧底跟团直击云南部分低价游购物乱象",
    startTime: "2026-08-29 16:05:44",
    duration: "4h05min",
    endTime: "2026-08-29 20:10:50",
    peakRank: "Top10",
    peakHeat: "471w+",
    location: "云南-昆明市",
  },
  {
    id: "reg-22",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "kuaishou",
    sourceName: "快手热榜",
    title: "西藏吉隆口岸小邬警官确认平安 救援持续推进",
    startTime: "2026-08-29 16:20:15",
    duration: "6h30min",
    endTime: "2026-08-29 22:50:30",
    peakRank: "Top2",
    peakHeat: "1236w+",
    location: "西藏-日喀则市",
  },
  {
    id: "reg-23",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "weibo",
    sourceName: "微博热搜榜",
    title: "#长沙夜经济连续三年位居全国网红城市榜首#",
    startTime: "2026-08-29 16:45:00",
    duration: "3h15min",
    endTime: "2026-08-29 20:00:12",
    peakRank: "Top13",
    peakHeat: "620w+",
    location: "湖南-长沙市",
  },
  {
    id: "reg-24",
    sentiment: "neutral",
    sentimentLabel: "中性",
    sourceType: "baidu",
    sourceName: "百度民生榜",
    title: "郑州东站暑运返程高峰单日发送旅客超28万人次",
    startTime: "2026-08-29 17:10:22",
    duration: "2h50min",
    endTime: "2026-08-29 20:00:40",
    peakRank: "Top21",
    peakHeat: "390w+",
    location: "河南-郑州市",
  },
  {
    id: "reg-25",
    sentiment: "positive",
    sentimentLabel: "正面",
    sourceType: "toutiao",
    sourceName: "今日头条热榜",
    title: "厦门筼筜湖生态治理经验获联合国海洋大会推介",
    startTime: "2026-08-29 17:35:10",
    duration: "3h10min",
    endTime: "2026-08-29 20:45:22",
    peakRank: "Top17",
    peakHeat: "445w+",
    location: "福建-厦门市",
  },
  ...buildAdditionalRegionalHotItems(),
];

function buildAdditionalRegionalHotItems(): RegionalHotRankItem[] {
  const boardSources: Array<{ type: string; name: string }> = [
    { type: "baidu", name: "百度" },
    { type: "baidu", name: "百度民生榜" },
    { type: "sina", name: "新浪" },
    { type: "toutiao", name: "今日头条热榜" },
    { type: "douyin", name: "抖音热榜" },
    { type: "douyin", name: "抖音社会榜" },
    { type: "kuaishou", name: "快手热榜" },
    { type: "weibo", name: "微博热搜榜" },
    { type: "weibo", name: "微博社会榜" },
    { type: "xiaohongshu", name: "小红书" },
    { type: "netease", name: "网易热搜榜" },
    { type: "netease", name: "网易热议榜" },
    { type: "netease", name: "网易热闻榜" },
    { type: "tencent", name: "腾讯网热点榜" },
  ];

  const templates: Array<{
    location: string;
    title: string;
    sentiment: "positive" | "negative" | "neutral";
  }> = [
    { location: "广西-南宁市", title: "平陆运河马道枢纽建设迈入关键安装阶段", sentiment: "positive" },
    { location: "广西-桂林市", title: "漓江秋季生态补水后山水倒影画卷引游客赞叹", sentiment: "positive" },
    { location: "广西-柳州市", title: "柳州新能源微型车海外出口单月突破万辆大关", sentiment: "positive" },
    { location: "广西-北海市", title: "北海涠洲岛海域现布氏鲸群捕食罕见画面", sentiment: "positive" },
    { location: "广西-防城港市", title: "防城港冷链海鲜直达高铁专列正式加密开行", sentiment: "neutral" },
    { location: "广西-钦州市", title: "钦州港自动化集装箱泊位吞吐效率创新高", sentiment: "positive" },
    { location: "广西-百色市", title: "百色芒果跨省冷链寄递助农增收再提速", sentiment: "positive" },
    { location: "广西-崇左市", title: "德天跨国瀑布丰水期壮美水幕吸引摄影客", sentiment: "positive" },
    { location: "广西-玉林市", title: "玉林夜市非遗牛巴美食街周末客流创新高", sentiment: "neutral" },
    { location: "广西-贵港市", title: "西江贵港航运枢纽多船联合调度保障通航顺畅", sentiment: "neutral" },
    { location: "广西-梧州市", title: "梧州六堡茶文化节非遗制茶技艺线上直播出圈", sentiment: "positive" },
    { location: "广西-贺州市", title: "贺州黄姚古镇初秋夜游灯笼长廊开启预约", sentiment: "positive" },
    { location: "四川-成都市", title: "成都天府绿道百公里骑行挑战赛报名秒空", sentiment: "positive" },
    { location: "四川-成都市", title: "成都高新区推出AI大模型算力惠企补贴新政", sentiment: "positive" },
    { location: "四川-绵阳市", title: "绵阳科技城低空无人机物流试飞航线获批", sentiment: "positive" },
    { location: "四川-乐山市", title: "乐山大佛景区夜间泛舟观佛项目迎来客流小高峰", sentiment: "neutral" },
    { location: "四川-宜宾市", title: "宜宾动力电池产业集群新增百亿配套项目投产", sentiment: "positive" },
    { location: "四川-南充市", title: "川北高校迎新季暖心志愿接站服务获点赞", sentiment: "positive" },
    { location: "四川-泸州市", title: "泸州长江沿岸生态湿地白鹭栖息数量明显增多", sentiment: "positive" },
    { location: "四川-德阳市", title: "三星堆博物馆新馆文创雪糕日销突破两万支", sentiment: "neutral" },
    { location: "四川-达州市", title: "达州通报部分城区道路积水点改造最新进展", sentiment: "neutral" },
    { location: "四川-眉山市", title: "眉山三苏祠秋季诗词文化研学线路备受青睐", sentiment: "positive" },
    { location: "广东-广州市", title: "广州珠江夜游推出粤剧主题水上光影航班", sentiment: "positive" },
    { location: "广东-深圳市", title: "深圳湾口岸智慧查验通道实现平均8秒快速通关", sentiment: "positive" },
    { location: "广东-佛山市", title: "佛山顺德龙舟夜训备战秋赛水面鼓声震撼", sentiment: "positive" },
    { location: "广东-东莞市", title: "东莞松山湖科学城大科学装置迎来开放周", sentiment: "positive" },
    { location: "广东-珠海市", title: "港珠澳大桥暑期末周末车流量再刷新纪录", sentiment: "neutral" },
    { location: "广东-惠州市", title: "惠州双月湾海岸线志愿净滩行动吸引千人参与", sentiment: "positive" },
    { location: "广东-中山市", title: "深中通道通车后中山早茶文旅消费环比翻倍", sentiment: "positive" },
    { location: "广东-江门市", title: "江门赤坎华侨古镇夜间非遗打铁花惊艳游客", sentiment: "positive" },
    { location: "广东-湛江市", title: "湛江湾海域加强伏季休渔后渔船安全出海巡检", sentiment: "neutral" },
    { location: "广东-潮州市", title: "潮州牌坊街工夫茶非遗体验馆成年轻游客打卡地", sentiment: "positive" },
    { location: "浙江-杭州市", title: "杭州钱塘江潮汐观测站发布近期大潮观潮安全提示", sentiment: "negative" },
    { location: "浙江-宁波市", title: "宁波舟山港绿色甲醇加注业务量稳居全国前列", sentiment: "positive" },
    { location: "浙江-温州市", title: "温州雁荡山悬崖咖啡与夜间光影栈道走红", sentiment: "positive" },
    { location: "浙江-嘉兴市", title: "嘉兴乌镇戏剧节早鸟票开售多场剧目迅速售罄", sentiment: "positive" },
    { location: "浙江-绍兴市", title: "绍兴鲁迅故里景区上线智慧语音导览与错峰预约", sentiment: "neutral" },
    { location: "浙江-金华市", title: "义乌国际商贸城秋季圣诞用品外贸订单交付繁忙", sentiment: "positive" },
    { location: "浙江-台州市", title: "台州临海紫阳街特色小吃入选本地必吃美食榜单", sentiment: "positive" },
    { location: "浙江-湖州市", title: "安吉余村生态露营营地发布秋季低碳旅游公约", sentiment: "positive" },
    { location: "浙江-舟山市", title: "舟山群岛跨海大桥强风预警下加强通行安全管控", sentiment: "negative" },
    { location: "浙江-衢州市", title: "衢州江郎山景区宣布秋季工作日面向全国游客免票", sentiment: "positive" },
    { location: "山东-济南市", title: "济南趵突泉地下水位稳步回升黑虎泉喷涌欢畅", sentiment: "positive" },
    { location: "山东-青岛市", title: "青岛沿海一线夜间灯光秀换装开学季主题画面", sentiment: "positive" },
    { location: "山东-烟台市", title: "烟台长岛海上牧场秋捕丰收渔民喜笑颜开", sentiment: "positive" },
    { location: "山东-潍坊市", title: "潍坊国际风筝放飞场周末巨型软体风筝漫天飞舞", sentiment: "positive" },
    { location: "山东-济宁市", title: "曲阜三孔景区推出沉浸式礼乐迎宾文化体验", sentiment: "positive" },
    { location: "山东-临沂市", title: "临沂商城智慧物流园日均发送快递包裹再攀新高", sentiment: "neutral" },
    { location: "山东-泰安市", title: "泰山景区提醒夜爬游客注意山顶温差与防风保暖", sentiment: "neutral" },
    { location: "山东-淄博市", title: "淄博八大局便民市场新增平价海鲜及水果摊位", sentiment: "positive" },
    { location: "山东-威海市", title: "威海千里山海自驾路沿线增设新能源超充驿站", sentiment: "positive" },
    { location: "山东-日照市", title: "日照万平口海滨晨跑团打卡海上日出走红网络", sentiment: "positive" },
    { location: "陕西-西安市", title: "西安城墙景区秋季光影演艺焕新升级迎客", sentiment: "positive" },
    { location: "陕西-西安市", title: "西安地铁多条线路周末延时运营保障大唐不夜城疏散", sentiment: "positive" },
    { location: "陕西-宝鸡市", title: "宝鸡青铜器博物院特展预约持续火爆一票难求", sentiment: "neutral" },
    { location: "陕西-咸阳市", title: "咸阳渭河生态景观带骑行绿道入选热门锻炼路线", sentiment: "positive" },
    { location: "陕西-渭南市", title: "华山景区发布大风天气索道运行调整应急公告", sentiment: "negative" },
    { location: "陕西-延安市", title: "延安宝塔山红色研学专线迎秋季高校学生团", sentiment: "positive" },
    { location: "陕西-汉中市", title: "汉中朱鹮国家级自然保护区观测到新生幼鸟", sentiment: "positive" },
    { location: "陕西-榆林市", title: "榆林毛乌素沙地防沙治沙生态林带长势喜人", sentiment: "positive" },
    { location: "陕西-安康市", title: "安康瀛湖秋季水上运动公开赛开幕现场热闹非凡", sentiment: "positive" },
    { location: "陕西-商洛市", title: "商洛秦岭山区加强强降雨后地质灾害隐患巡查", sentiment: "negative" },
    { location: "湖北-武汉市", title: "武汉东湖凌波门栈道清晨观日出年轻人排起长队", sentiment: "positive" },
    { location: "湖北-武汉市", title: "武汉光谷空轨开通一周年累计客流突破百万人次", sentiment: "positive" },
    { location: "湖北-宜昌市", title: "三峡大坝水利枢纽泄洪壮观场面引沿岸游客驻足", sentiment: "neutral" },
    { location: "湖北-襄阳市", title: "襄阳古城管家巷历史文化街区夜间非遗市集开市", sentiment: "positive" },
    { location: "湖北-十堰市", title: "十堰武当山云海奇观频现金顶摄影大片刷屏", sentiment: "positive" },
    { location: "湖北-荆州市", title: "荆州方特东方神画烟花秀点亮古城周末夜空", sentiment: "positive" },
    { location: "湖北-黄冈市", title: "黄冈东坡赤壁文化节诗词飞花令吸引中小学生参与", sentiment: "positive" },
    { location: "湖北-恩施州", title: "恩施大峡谷晴日云雾缭绕绝壁栈道如入仙境", sentiment: "positive" },
    { location: "湖北-孝感市", title: "孝感部分路段实施市政管网改造临时交通分流", sentiment: "negative" },
    { location: "湖北-黄石市", title: "黄石矿山公园复绿生态转型成果获点赞", sentiment: "positive" },
    { location: "江西-南昌市", title: "南昌滕王阁背诵《滕王阁序》免门票活动持续火爆", sentiment: "positive" },
    { location: "江西-景德镇市", title: "景德镇陶溪川周末创意集市年轻手艺人云集", sentiment: "positive" },
    { location: "江西-九江市", title: "庐山景区发布秋季错峰游览及缆车维护通知", sentiment: "neutral" },
    { location: "江西-上饶市", title: "上饶望仙谷悬崖民宿夜间亮灯画面似仙侠世界", sentiment: "positive" },
    { location: "江西-赣州市", title: "赣州江南宋城历史街区中秋灯会筹备工作启动", sentiment: "positive" },
    { location: "江西-吉安市", title: "吉安后河夜游光影秀场场爆满带动周边餐饮消费", sentiment: "positive" },
    { location: "江西-宜春市", title: "宜春明月山温泉康养季推出多款惠民联票", sentiment: "positive" },
    { location: "江西-抚州市", title: "抚州文昌里历史街区实景戏曲演出受游客好评", sentiment: "positive" },
    { location: "江西-萍乡市", title: "武功山高山草甸露营基地提醒游客防范夜间阵雨", sentiment: "negative" },
    { location: "江西-新余市", title: "新余仙女湖七夕主题水上文旅活动圆满收官", sentiment: "positive" },
    { location: "广西-南宁市", title: "南宁青秀山兰园新培育珍稀兰花进入盛花期", sentiment: "positive" },
    { location: "广东-深圳市", title: "深圳地铁公布多座枢纽站点早高峰大客流疏导措施", sentiment: "neutral" },
    { location: "四川-成都市", title: "成都大熊猫基地清晨排队看花花游客热情不减", sentiment: "positive" },
    { location: "浙江-杭州市", title: "杭州西溪湿地秋季摇橹船慢游线路预订火热", sentiment: "positive" },
  ];

  return templates.map((tpl, idx) => {
    const src = boardSources[idx % boardSources.length];
    const hour = 6 + (idx % 16);
    const min = (idx * 7) % 60;
    const endHour = Math.min(23, hour + 2 + (idx % 4));
    const pad = (n: number) => String(n).padStart(2, "0");
    const sentimentLabel =
      tpl.sentiment === "negative"
        ? "负面"
        : tpl.sentiment === "positive"
        ? "正面"
        : "中性";
    return {
      id: `reg-${26 + idx}`,
      sentiment: tpl.sentiment,
      sentimentLabel,
      sourceType: src.type,
      sourceName: src.name,
      title: tpl.title,
      startTime: `2026-08-29 ${pad(hour)}:${pad(min)}:12`,
      duration: `${2 + (idx % 4)}h${10 + ((idx * 11) % 45)}min`,
      endTime: `2026-08-29 ${pad(endHour)}:${pad((min + 22) % 60)}:40`,
      peakRank: `Top${2 + ((idx * 3) % 42)}`,
      peakHeat: `${180 + ((idx * 47) % 860)}w+`,
      location: tpl.location,
    };
  });
}
