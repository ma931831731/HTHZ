export type KeywordPackCategory = "region" | "entity" | "event" | "minority" | "exclude";

export type KeywordSlotType =
  | "mainKeywords"
  | "subKeywords"
  | "secondaryKeywords"
  | "ignoreKeywords"
  | "excludeKeywords";

export type RegionUnitKind = "district" | "zone" | "subdistrict";

export interface RegionDivisionNode {
  id: string;
  /** 行政区划名称（级联列表中直接展示，如 "陕西省"、"西安市"、"雁塔区"、"灵沼街道"） */
  name: string;
  level: "province" | "city" | "district";
  /** 细粒度行政层级分类：常规区县(district) / 开发区与新区(zone) / 第四级街道乡镇(subdistrict) */
  unitKind?: RegionUnitKind;
  /** 若为第四级街道/乡镇，可关联所属区县名称（如 "长安区"） */
  parentDistrictName?: string;
  /** 对应的唯一词包引用编码，如 "@陕西省地域词包"、"@西安市地域词包"、"@西安市雁塔区地域词包" */
  code: string;
  /** 词包完整中文名称（不含 @） */
  packName: string;
  /** 历史兼容编码（保证旧方案表达式或标签无缝识别） */
  legacyCodes?: string[];
  /** 检索简称或拼音别名 */
  aliases?: string[];
  /** 词包覆盖词条总数 */
  totalWordCount: number;
  /** 词包覆盖范围说明 */
  description: string;
  /** 代表性示例词（3~4个） */
  sampleKeywords: string[];
  /** 是否在空 `@` 联想时作为高频代表地域词包展示 */
  featuredInMention?: boolean;
  /** 下辖行政区划子节点 */
  children?: RegionDivisionNode[];
}

export interface KeywordPackItem {
  /** Chinese pack reference token used in expressions & inputs, e.g. "@陕西省地域词包" */
  code: string;
  /** Legacy codes for silent backward compatibility */
  legacyCode?: string;
  legacyCodes?: string[];
  /** Display name in UI (Chinese name without leading @) */
  name: string;
  /** Short administrative division label for regional packs, e.g. "陕西省", "西安市", "雁塔区", "灵沼街道" */
  divisionName?: string;
  /** Fine-grained unit kind for 3rd/4th level nodes */
  unitKind?: RegionUnitKind;
  /** Category of the pack */
  category: KeywordPackCategory;
  /** Category label */
  categoryLabel: string;
  /** Default recommended target slot */
  recommendedSlot: KeywordSlotType;
  /** Total word count in full production dictionary */
  totalWordCount: number;
  /** Description of the pack */
  description: string;
  /** 3~5 representative sample keywords for preview (full dictionary is protected server-side) */
  sampleKeywords: string[];
  /** Administrative path for regional packs, e.g. ["陕西省", "西安市", "雁塔区"] */
  regionPath?: string[];
  /** Node IDs for jumping directly to the cascade position */
  regionNodeIds?: {
    provinceId: string;
    cityId?: string;
    districtId?: string;
  };
  /** Search aliases inherited from administrative hierarchy */
  searchAliases?: string[];
  /** Division-own aliases only (excluding parent province/city aliases) for strict self-level `@` matching */
  ownAliases?: string[];
  /** Featured in default `@` mention list when query is empty */
  featuredInMention?: boolean;
}

export const KEYWORD_PACK_CATEGORIES: {
  id: KeywordPackCategory;
  label: string;
  badgeColor: string;
  defaultSlotLabel: string;
}[] = [
  {
    id: "region",
    label: "地域词包",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    defaultSlotLabel: "对应主词",
  },
  {
    id: "entity",
    label: "主体/行业词包",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    defaultSlotLabel: "对应主词/副词",
  },
  {
    id: "event",
    label: "事件/风险词包",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-200",
    defaultSlotLabel: "对应副词/次词",
  },
  {
    id: "minority",
    label: "小语种词包",
    badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
    defaultSlotLabel: "对应副词/次词",
  },
  {
    id: "exclude",
    label: "噪音排除词包",
    badgeColor: "bg-rose-50 text-rose-700 border-rose-200",
    defaultSlotLabel: "对应排除词",
  },
];

// ============================================================================
// 行政区划节点 -> 地域词包（1:1 对应构建辅助函数）
// ============================================================================

export function inferRegionUnitKind(name: string): RegionUnitKind {
  if (/(街道|镇|乡|办|站前广场|斗门)$/.test(name)) {
    return "subdistrict";
  }
  if (/(新区|开发区|生态区|港务区|管委会|新城|合作区|工业园区|高新区|经开区)$/.test(name)) {
    return "zone";
  }
  return "district";
}

interface DistSpec {
  id: string;
  name: string;
  words?: number;
  samples?: string[];
  aliases?: string[];
  legacyCodes?: string[];
  unitKind?: RegionUnitKind;
  parentDistrictName?: string;
}

function makeDist(
  cityPrefix: string,
  spec: DistSpec | string,
  idx: number
): RegionDivisionNode {
  const s: DistSpec =
    typeof spec === "string"
      ? { id: `dist-${cityPrefix}-${idx}`, name: spec }
      : spec;
  const shortCity = cityPrefix;
  const shortCityBare = shortCity.replace(/(市|地区|自治州|盟)$/, "");
  const packName = `${shortCity}${s.name}地域词包`;
  const shortNoSuffix = s.name.replace(/(街道|镇|乡|办|开发区|生态区|港务区|管委会|新城|新区|自治县|区|县|市|旗)$/, "");
  const unitKind = s.unitKind ?? inferRegionUnitKind(s.name);
  const mergedSamples = Array.from(
    new Set([
      ...(s.samples || []),
      s.name,
      shortNoSuffix.length >= 2 ? shortNoSuffix : s.name,
      `${shortCityBare}${s.name}`,
      `${shortCity}${s.name}`,
      unitKind === "subdistrict" ? `${s.name}社区` : `${shortNoSuffix}城区`,
      unitKind === "subdistrict" ? `${shortNoSuffix}片区` : `${shortNoSuffix}街道`,
    ])
  ).slice(0, 7);

  return {
    id: s.id,
    name: s.name,
    level: "district",
    unitKind,
    parentDistrictName: s.parentDistrictName,
    code: `@${packName}`,
    packName,
    legacyCodes: [
      `@${s.name}全域地域词包`,
      `@${packName}`,
      ...(s.legacyCodes || []),
    ],
    aliases: s.aliases,
    totalWordCount: s.words ?? (unitKind === "subdistrict" ? 26 + ((idx * 5) % 18) : 42 + ((idx * 7) % 28)),
    description: "",
    sampleKeywords: mergedSamples,
  };
}

interface CitySpec {
  id: string;
  name: string;
  words?: number;
  samples?: string[];
  aliases?: string[];
  featuredInMention?: boolean;
  legacyCodes?: string[];
  districts?: (DistSpec | string)[];
  /** 直辖市下辖区作为二级末级节点时使用父级直辖市名拼接词包名 */
  municipalityParentName?: string;
}

function makeCity(spec: CitySpec): RegionDivisionNode {
  const isMunicipalityDistrict = Boolean(spec.municipalityParentName);
  const packName = isMunicipalityDistrict
    ? `${spec.municipalityParentName}${spec.name}地域词包`
    : `${spec.name}地域词包`;
  const shortName = spec.name.replace(/(市|地区|自治州|盟|区|新区)$/, "");
  const parentShort = (spec.municipalityParentName || "").replace(/市$/, "");
  const children = (spec.districts || []).map((d, idx) =>
    makeDist(spec.name, d, idx)
  );
  const mergedSamples = isMunicipalityDistrict
    ? Array.from(
        new Set([
          ...(spec.samples || []),
          spec.name,
          shortName.length >= 2 ? shortName : spec.name,
          `${parentShort}${spec.name}`,
          `${spec.municipalityParentName}${spec.name}`,
          `${shortName}街道`,
        ])
      ).slice(0, 7)
    : Array.from(
        new Set([
          shortName.length >= 2 ? shortName : spec.name,
          spec.name,
          ...(spec.samples || []),
          ...children.slice(0, 6).map((c) => c.name),
        ])
      ).slice(0, 8);

  return {
    id: spec.id,
    name: spec.name,
    level: isMunicipalityDistrict ? "district" : "city",
    unitKind: isMunicipalityDistrict ? inferRegionUnitKind(spec.name) : undefined,
    code: `@${packName}`,
    packName,
    legacyCodes: [
      `@${spec.name}全域地域词包`,
      `@${spec.name}`,
      ...(spec.legacyCodes || []),
    ],
    aliases: spec.aliases,
    totalWordCount:
      spec.words ?? (isMunicipalityDistrict ? 56 : Math.max(88, children.length * 14 + 36)),
    description: "",
    sampleKeywords: mergedSamples,
    featuredInMention: spec.featuredInMention,
    children: children.length > 0 ? children : undefined,
  };
}

interface ProvSpec {
  id: string;
  name: string;
  words: number;
  samples: string[];
  description: string;
  aliases?: string[];
  featuredInMention?: boolean;
  legacyCodes?: string[];
  cities: CitySpec[];
}

function makeProv(spec: ProvSpec): RegionDivisionNode {
  const packName = `${spec.name}地域词包`;
  const builtCities = spec.cities.map(makeCity);
  const shortProv = spec.name.replace(/(省|市|维吾尔自治区|壮族自治区|回族自治区|自治区)$/, "");
  const mergedSamples = Array.from(
    new Set([
      shortProv,
      spec.name,
      ...spec.samples,
      ...builtCities.slice(0, 6).map((c) => c.name),
    ])
  ).slice(0, 8);

  return {
    id: spec.id,
    name: spec.name,
    level: "province",
    code: `@${packName}`,
    packName,
    legacyCodes: [
      `@${spec.name}全域地域词包`,
      `@${spec.name}`,
      ...(spec.legacyCodes || []),
    ],
    aliases: spec.aliases,
    totalWordCount: spec.words,
    description: "",
    sampleKeywords: mergedSamples,
    featuredInMention: spec.featuredInMention,
    children: builtCities,
  };
}

/**
 * 全国省 / 市 / 区县及重点街镇四级行政区划树（每一级行政区域本身即对应一个地域词包）
 */
export const REGION_ADMINISTRATIVE_TREE: RegionDivisionNode[] = [
  makeProv({
    id: "prov-shaanxi",
    name: "陕西省",
    words: 486,
    samples: ["陕西", "西安", "汉中", "咸阳"],
    description: "涵盖陕西省10个地级市、各区县、重点开发区及基层街道乡镇标准地名",
    aliases: ["陕", "秦", "三秦", "shaanxi", "关中"],
    featuredInMention: true,
    legacyCodes: ["@RGN_SHAANXI", "@陕西省全域地域词包", "@关中平原城市群词包"],
    cities: [
      {
        id: "city-xian",
        name: "西安市",
        words: 268,
        samples: ["西安", "高新区", "雁塔区", "长安区"],
        aliases: ["长安", "镐京", "xian"],
        featuredInMention: true,
        districts: [
          { id: "dist-xa-gaoxin", name: "高新区", words: 52, samples: ["西安高新", "锦业路", "唐延路", "软件新城"], legacyCodes: ["@西安高新区全域地域词包"] },
          { id: "dist-xa-baqiao", name: "灞桥区", words: 44, samples: ["灞桥区", "纺织城", "十里铺", "洪庆"] },
          { id: "dist-xa-lianhu", name: "莲湖区", words: 48, samples: ["莲湖区", "北院门", "洒金桥", "土门"] },
          { id: "dist-xa-yanliang", name: "阎良区", words: 38, samples: ["阎良区", "凤凰路", "新华路", "航空城"] },
          { id: "dist-xa-yanta", name: "雁塔区", words: 58, samples: ["雁塔区", "小寨", "大雁塔", "长延堡"] },
          { id: "dist-xa-changan", name: "长安区", words: 62, samples: ["长安区", "韦曲", "郭杜", "太乙宫"] },
          { id: "dist-xa-gaoling", name: "高陵区", words: 39, samples: ["高陵区", "鹿苑街道", "泾渭街道", "崇皇街道"] },
          { id: "dist-xa-weiyang", name: "未央区", words: 54, samples: ["未央区", "张家堡", "徐家湾", "西安北站"] },
          { id: "dist-xa-beilin", name: "碑林区", words: 46, samples: ["碑林区", "南稍门", "书院门", "太乙路"] },
          { id: "dist-xa-xincheng", name: "新城区", words: 45, samples: ["新城区", "长乐路", "胡家庙", "太华路"] },
          { id: "dist-xa-xixian", name: "西咸新区", words: 64, samples: ["西咸新区", "沣东新城", "沣西新城", "空港新城"], legacyCodes: ["@西咸新区全域地域词包"] },
          { id: "dist-xa-lintong", name: "临潼区", words: 46, samples: ["临潼区", "骊山", "华清池", "代王街道"] },
          { id: "dist-xa-huyi", name: "鄠邑区", words: 42, samples: ["鄠邑区", "甘亭街道", "户县", "草堂"] },
          { id: "dist-xa-zhouzhi", name: "周至县", words: 45, samples: ["周至县", "二曲街道", "楼观台", "哑柏镇"] },
          { id: "dist-xa-lantian", name: "蓝田县", words: 44, samples: ["蓝田县", "蓝关街道", "汤峪", "白鹿原"] },
          { id: "dist-xa-jingkai", name: "经济技术开发区", words: 42, samples: ["西安经开区", "凤城八路", "文景路", "泾渭新城"] },
          { id: "dist-xa-chanba", name: "浐灞生态区", words: 40, samples: ["浐灞生态区", "世博园", "桃花潭", "欧亚大道"] },
          { id: "dist-xa-qujiang", name: "曲江新区", words: 48, samples: ["曲江新区", "大唐不夜城", "芙蓉园", "雁翔路"] },
          { id: "dist-xa-hangkong", name: "航空开发区", words: 34, samples: ["航空开发区", "西安航空基地", "蓝天路"] },
          { id: "dist-xa-hangtian", name: "航天管委会", words: 36, samples: ["航天管委会", "西安航天基地", "神舟四路"] },
          { id: "dist-xa-gangwu", name: "西安国际港务区", words: 42, samples: ["西安国际港务区", "奥体中心", "港务大道"] },
          { id: "dist-xa-zhanqian", name: "站前广场", unitKind: "subdistrict", parentDistrictName: "新城区", words: 28, samples: ["西安站前广场", "火车站广场", "尚德门"] },
          { id: "dist-xa-lingzhao", name: "灵沼街道", unitKind: "subdistrict", parentDistrictName: "长安区", words: 26, samples: ["灵沼街道", "灵沼街办", "长安灵沼"] },
          { id: "dist-xa-ducheng", name: "杜城街道", unitKind: "subdistrict", parentDistrictName: "雁塔区", words: 30, samples: ["杜城街道", "杜城街办", "竹园路"] },
          { id: "dist-xa-changning", name: "常宁新区", unitKind: "zone", parentDistrictName: "长安区", words: 34, samples: ["常宁新区", "常宁宫", "神禾二路"] },
          { id: "dist-xa-luyuan", name: "鹿苑街道", unitKind: "subdistrict", parentDistrictName: "高陵区", words: 28, samples: ["鹿苑街道", "鹿苑街办", "高陵城区"] },
          { id: "dist-xa-jingwei", name: "泾渭街道", unitKind: "subdistrict", parentDistrictName: "高陵区", words: 28, samples: ["泾渭街道", "泾渭工业园", "泾环北路"] },
          { id: "dist-xa-chonghuang", name: "崇皇街道", unitKind: "subdistrict", parentDistrictName: "高陵区", words: 26, samples: ["崇皇街道", "崇皇街办", "渭阳一路"] },
          { id: "dist-xa-tongyuan", name: "通远镇", unitKind: "subdistrict", parentDistrictName: "高陵区", words: 26, samples: ["通远镇", "通远街办", "通远坊"] },
          { id: "dist-xa-gengzhen", name: "耿镇", unitKind: "subdistrict", parentDistrictName: "高陵区", words: 24, samples: ["耿镇", "耿镇街办", "渭河桥"] },
          { id: "dist-xa-zhangbu", name: "张卜镇", unitKind: "subdistrict", parentDistrictName: "高陵区", words: 24, samples: ["张卜镇", "张卜街办", "张卜村"] },
          { id: "dist-xa-jijia", name: "姬家街道", unitKind: "subdistrict", parentDistrictName: "高陵区", words: 26, samples: ["姬家街道", "姬家街办", "泾渭路"] },
          { id: "dist-xa-fengdong", name: "沣东新城", unitKind: "zone", parentDistrictName: "西咸新区", words: 42, samples: ["沣东新城", "昆明池", "三桥新街"] },
          { id: "dist-xa-fengxi", name: "沣西新城", unitKind: "zone", parentDistrictName: "西咸新区", words: 40, samples: ["沣西新城", "西部科技创新港", "翱翔小镇"] },
          { id: "dist-xa-konggang", name: "空港新城", unitKind: "zone", parentDistrictName: "西咸新区", words: 36, samples: ["空港新城", "咸阳机场T5", "临空经济区"] },
          { id: "dist-xa-qinhan", name: "秦汉新城", unitKind: "zone", parentDistrictName: "西咸新区", words: 36, samples: ["秦汉新城", "兰池大道", "渭河北岸"] },
          { id: "dist-xa-jinghe", name: "泾河新城", unitKind: "zone", parentDistrictName: "西咸新区", words: 36, samples: ["泾河新城", "茯茶镇", "泾河大道"] },
          { id: "dist-xa-doumen", name: "斗门", unitKind: "subdistrict", parentDistrictName: "长安区", words: 26, samples: ["斗门街道", "斗门镇", "沣京工业园"] },
          { id: "dist-xa-jianzhanglu", name: "建章路街道", unitKind: "subdistrict", parentDistrictName: "未央区", words: 28, samples: ["建章路街道", "建章路街办", "八兴滩"] },
          { id: "dist-xa-shanglin", name: "上林街道", unitKind: "subdistrict", parentDistrictName: "西咸新区", words: 26, samples: ["上林街道", "上林街办", "奥林匹克花园"] },
          { id: "dist-xa-gaoqiao", name: "高桥街道", unitKind: "subdistrict", parentDistrictName: "长安区", words: 26, samples: ["高桥街道", "高桥街办", "曹坊"] },
        ],
      },
      {
        id: "city-hanzhong",
        name: "汉中市",
        words: 136,
        samples: ["汉中", "汉台区", "南郑区", "城固县"],
        districts: [
          "佛坪县",
          "汉台区",
          "南郑区",
          "城固县",
          "洋县",
          "西乡县",
          "勉县",
          "宁强县",
          "略阳县",
          "镇巴县",
          "留坝县",
          { id: "dist-hz-xinghan", name: "兴汉新区", unitKind: "zone", words: 34, samples: ["兴汉新区", "兴汉胜境", "汉中高铁北"] },
          { id: "dist-hz-binjiang", name: "滨江新区", unitKind: "zone", words: 32, samples: ["汉中滨江新区", "天汉湿地公园", "滨江路"] },
          { id: "dist-hz-jingkai", name: "汉中经济开发区", unitKind: "zone", words: 34, samples: ["汉中经开区", "汉中经济开发区", "铺镇园区"] },
          { id: "dist-hz-xuwang", name: "徐望镇", unitKind: "subdistrict", parentDistrictName: "汉台区", words: 24, samples: ["徐望镇", "汉台徐望", "徐望镇政府"] },
        ],
      },
      {
        id: "city-xianyang",
        name: "咸阳市",
        words: 148,
        samples: ["咸阳", "秦都区", "渭城区", "兴平市"],
        districts: [
          "秦都区",
          "渭城区",
          "兴平市",
          "三原县",
          "泾阳县",
          "武功县",
          "乾县",
          "礼泉县",
          "永寿县",
          "彬州市",
          "长武县",
          "旬邑县",
          "淳化县",
          { id: "dist-xy-gaoxin", name: "高新区", unitKind: "zone", words: 36, samples: ["咸阳高新区", "星火大道", "高新一路"] },
          { id: "dist-xy-qinlingban", name: "秦岭办", unitKind: "subdistrict", words: 24, samples: ["秦岭办", "秦岭社区", "咸阳秦岭办"] },
          "杨陵区",
        ],
      },
      {
        id: "city-baoji",
        name: "宝鸡市",
        words: 124,
        samples: ["宝鸡", "渭滨区", "金台区", "眉县"],
        districts: [
          "渭滨区",
          "金台区",
          "陈仓区",
          "凤翔区",
          "岐山县",
          "扶风县",
          "眉县",
          "陇县",
          "千阳县",
          "麟游县",
          "凤县",
          "太白县",
          "蔡家坡镇",
        ],
      },
      {
        id: "city-tongchuan",
        name: "铜川市",
        words: 68,
        samples: ["铜川", "耀州区", "王益区", "印台区"],
        districts: ["王益区", "印台区", "耀州区", "宜君县", "照金镇"],
      },
      {
        id: "city-weinan",
        name: "渭南市",
        words: 128,
        samples: ["渭南", "临渭区", "韩城市", "华阴市"],
        districts: [
          "临渭区",
          "华州区",
          "韩城市",
          "华阴市",
          "潼关县",
          "大荔县",
          "合阳县",
          "澄城县",
          "蒲城县",
          "白水县",
          "富平县",
          "卤阳湖开发区",
        ],
      },
      {
        id: "city-yanan",
        name: "延安市",
        words: 126,
        samples: ["延安", "宝塔区", "安塞区", "黄陵县"],
        districts: [
          "宝塔区",
          "安塞区",
          "子长市",
          "延长县",
          "延川县",
          "志丹县",
          "吴起县",
          "甘泉县",
          "富县",
          "洛川县",
          "宜川县",
          "黄龙县",
          "黄陵县",
          "枣园街道",
        ],
      },
      {
        id: "city-yulin",
        name: "榆林市",
        words: 134,
        samples: ["榆林", "榆阳区", "神木市", "府谷县"],
        districts: [
          "榆阳区",
          "横山区",
          "神木市",
          "府谷县",
          "靖边县",
          "定边县",
          "绥德县",
          "米脂县",
          "佳县",
          "吴堡县",
          "清涧县",
          "子洲县",
          "大柳塔镇",
        ],
      },
      {
        id: "city-ankang",
        name: "安康市",
        words: 112,
        samples: ["安康", "汉滨区", "旬阳市", "汉阴县"],
        districts: [
          "汉滨区",
          "旬阳市",
          "汉阴县",
          "石泉县",
          "宁陕县",
          "紫阳县",
          "岚皋县",
          "平利县",
          "镇坪县",
          "白河县",
          "恒口示范区",
        ],
      },
      {
        id: "city-shangluo",
        name: "商洛市",
        words: 92,
        samples: ["商洛", "商州区", "洛南县", "柞水县"],
        districts: [
          "商州区",
          "洛南县",
          "丹凤县",
          "商南县",
          "山阳县",
          "镇安县",
          "柞水县",
          "营盘镇",
        ],
      },
    ],
  }),

  makeProv({
    id: "prov-beijing",
    name: "北京市",
    words: 216,
    samples: ["北京", "朝阳区", "海淀区", "通州区"],
    description: "涵盖北京市16个市辖区、亦庄经开区及全市重点街道片区地名",
    aliases: ["京", "首都", "beijing"],
    featuredInMention: true,
    legacyCodes: ["@RGN_BEIJING", "@北京市属地政务词包", "@北京市全域地域词包", "@京津冀协同发展区词包"],
    cities: [
      { id: "dist-bj-dongcheng", name: "东城区", municipalityParentName: "北京市", words: 54, samples: ["东城区", "王府井", "东直门", "前门"] },
      { id: "dist-bj-xicheng", name: "西城区", municipalityParentName: "北京市", words: 56, samples: ["西城区", "金融街", "西单", "什刹海"] },
      { id: "dist-bj-chaoyang", name: "朝阳区", municipalityParentName: "北京市", words: 78, samples: ["朝阳区", "望京", "国贸", "三里屯"], legacyCodes: ["@朝阳区全域地域词包"] },
      { id: "dist-bj-haidian", name: "海淀区", municipalityParentName: "北京市", words: 74, samples: ["海淀区", "中关村", "五道口", "清河"], legacyCodes: ["@海淀区全域地域词包"] },
      { id: "dist-bj-fengtai", name: "丰台区", municipalityParentName: "北京市", words: 58, samples: ["丰台区", "丽泽", "方庄", "南苑"] },
      { id: "dist-bj-shijingshan", name: "石景山区", municipalityParentName: "北京市", words: 44, samples: ["石景山区", "首钢园", "八角", "苹果园"] },
      { id: "dist-bj-tongzhou", name: "通州区", municipalityParentName: "北京市", words: 62, samples: ["通州区", "城市副中心", "梨园", "宋庄"] },
      { id: "dist-bj-changping", name: "昌平区", municipalityParentName: "北京市", words: 60, samples: ["昌平区", "回龙观", "天通苑", "沙河"] },
      { id: "dist-bj-daxing", name: "大兴区", municipalityParentName: "北京市", words: 58, samples: ["大兴区", "亦庄", "黄村", "西红门"] },
      { id: "dist-bj-shunyi", name: "顺义区", municipalityParentName: "北京市", words: 52, samples: ["顺义区", "后沙峪", "天竺", "仁和"] },
      { id: "dist-bj-fangshan", name: "房山区", municipalityParentName: "北京市", words: 50, samples: ["房山区", "良乡", "长阳", "窦店"] },
      { id: "dist-bj-mentougou", name: "门头沟区", municipalityParentName: "北京市", words: 42, samples: ["门头沟区", "永定镇", "大峪", "潭柘寺"] },
      { id: "dist-bj-huairou", name: "怀柔区", municipalityParentName: "北京市", words: 44, samples: ["怀柔区", "雁栖湖", "怀柔科学城", "桥梓"] },
      { id: "dist-bj-pinggu", name: "平谷区", municipalityParentName: "北京市", words: 40, samples: ["平谷区", "滨河街道", "马坊", "金海湖"] },
      { id: "dist-bj-miyun", name: "密云区", municipalityParentName: "北京市", words: 44, samples: ["密云区", "鼓楼街道", "古北口", "密云水库"] },
      { id: "dist-bj-yanqing", name: "延庆区", municipalityParentName: "北京市", words: 42, samples: ["延庆区", "百泉街道", "八达岭", "康庄"] },
    ],
  }),

  makeProv({
    id: "prov-shanghai",
    name: "上海市",
    words: 224,
    samples: ["上海", "浦东新区", "黄浦区", "徐汇区"],
    description: "涵盖上海市16个市辖区、临港新片区及全市重点街镇地名",
    aliases: ["沪", "申", "shanghai", "长三角"],
    featuredInMention: true,
    legacyCodes: ["@上海市全域地域词包", "@RGN_YRD", "@长三角核心城市群词包"],
    cities: [
      { id: "dist-sh-pudong", name: "浦东新区", municipalityParentName: "上海市", words: 88, samples: ["浦东新区", "陆家嘴", "张江", "临港"], legacyCodes: ["@浦东新区全域地域词包"] },
      { id: "dist-sh-huangpu", name: "黄浦区", municipalityParentName: "上海市", words: 56, samples: ["黄浦区", "外滩", "人民广场", "新天地"] },
      { id: "dist-sh-xuhui", name: "徐汇区", municipalityParentName: "上海市", words: 58, samples: ["徐汇区", "徐家汇", "漕河泾", "衡复"] },
      { id: "dist-sh-changning", name: "长宁区", municipalityParentName: "上海市", words: 48, samples: ["长宁区", "中山公园", "虹桥", "古北"] },
      { id: "dist-sh-jingan", name: "静安区", municipalityParentName: "上海市", words: 54, samples: ["静安区", "静安寺", "南京西路", "大宁"] },
      { id: "dist-sh-putuo", name: "普陀区", municipalityParentName: "上海市", words: 50, samples: ["普陀区", "真如", "长风", "曹杨"] },
      { id: "dist-sh-hongkou", name: "虹口区", municipalityParentName: "上海市", words: 48, samples: ["虹口区", "北外滩", "四川北路", "曲阳"] },
      { id: "dist-sh-yangpu", name: "杨浦区", municipalityParentName: "上海市", words: 52, samples: ["杨浦区", "五角场", "新江湾城", "控江路"] },
      { id: "dist-sh-minhang", name: "闵行区", municipalityParentName: "上海市", words: 68, samples: ["闵行区", "莘庄", "七宝", "紫竹"] },
      { id: "dist-sh-baoshan", name: "宝山区", municipalityParentName: "上海市", words: 58, samples: ["宝山区", "吴淞", "顾村", "大场"] },
      { id: "dist-sh-jiading", name: "嘉定区", municipalityParentName: "上海市", words: 56, samples: ["嘉定区", "安亭", "南翔", "江桥"] },
      { id: "dist-sh-songjiang", name: "松江区", municipalityParentName: "上海市", words: 56, samples: ["松江区", "松江大学城", "九亭", "泗泾"] },
      { id: "dist-sh-qingpu", name: "青浦区", municipalityParentName: "上海市", words: 54, samples: ["青浦区", "徐泾", "朱家角", "赵巷"] },
      { id: "dist-sh-fengxian", name: "奉贤区", municipalityParentName: "上海市", words: 50, samples: ["奉贤区", "南桥", "奉城", "海湾"] },
      { id: "dist-sh-jinshan", name: "金山区", municipalityParentName: "上海市", words: 46, samples: ["金山区", "石化街道", "朱泾", "枫泾"] },
      { id: "dist-sh-chongming", name: "崇明区", municipalityParentName: "上海市", words: 48, samples: ["崇明区", "城桥镇", "长兴岛", "横沙岛"] },
    ],
  }),

  makeProv({
    id: "prov-tianjin",
    name: "天津市",
    words: 184,
    samples: ["天津", "滨海新区", "和平区", "南开区"],
    description: "涵盖天津市16个市辖区及重点园区街镇标准地名",
    aliases: ["津", "tianjin"],
    cities: [
      { id: "dist-tj-heping", name: "和平区", municipalityParentName: "天津市", words: 44 },
      { id: "dist-tj-hedong", name: "河东区", municipalityParentName: "天津市", words: 46 },
      { id: "dist-tj-hexi", name: "河西区", municipalityParentName: "天津市", words: 48 },
      { id: "dist-tj-nankai", name: "南开区", municipalityParentName: "天津市", words: 50 },
      { id: "dist-tj-hebei", name: "河北区", municipalityParentName: "天津市", words: 46 },
      { id: "dist-tj-hongqiao", name: "红桥区", municipalityParentName: "天津市", words: 42 },
      { id: "dist-tj-binhai", name: "滨海新区", municipalityParentName: "天津市", words: 74, samples: ["滨海新区", "塘沽", "泰达", "生态城"] },
      { id: "dist-tj-xiqing", name: "西青区", municipalityParentName: "天津市", words: 50 },
      { id: "dist-tj-jinnan", name: "津南区", municipalityParentName: "天津市", words: 48 },
      { id: "dist-tj-dongli", name: "东丽区", municipalityParentName: "天津市", words: 48 },
      { id: "dist-tj-beichen", name: "北辰区", municipalityParentName: "天津市", words: 48 },
      { id: "dist-tj-wuqing", name: "武清区", municipalityParentName: "天津市", words: 52 },
      { id: "dist-tj-baodi", name: "宝坻区", municipalityParentName: "天津市", words: 46 },
      { id: "dist-tj-jinghai", name: "静海区", municipalityParentName: "天津市", words: 46 },
      { id: "dist-tj-ninghe", name: "宁河区", municipalityParentName: "天津市", words: 42 },
      { id: "dist-tj-jizhou", name: "蓟州区", municipalityParentName: "天津市", words: 48 },
    ],
  }),

  makeProv({
    id: "prov-chongqing",
    name: "重庆市",
    words: 248,
    samples: ["重庆", "渝中区", "江北区", "两江新区"],
    description: "涵盖重庆市主城都市区及渝东北、渝东南各区县标准地名",
    aliases: ["渝", "山城", "chongqing"],
    cities: [
      { id: "dist-cq-yuzhong", name: "渝中区", municipalityParentName: "重庆市", words: 52, samples: ["渝中区", "解放碑", "朝天门", "洪崖洞"] },
      { id: "dist-cq-jiangbei", name: "江北区", municipalityParentName: "重庆市", words: 56, samples: ["江北区", "观音桥", "江北嘴", "寸滩"] },
      { id: "dist-cq-nanan", name: "南岸区", municipalityParentName: "重庆市", words: 54, samples: ["南岸区", "南坪", "弹子石", "茶园"] },
      { id: "dist-cq-shapingba", name: "沙坪坝区", municipalityParentName: "重庆市", words: 58, samples: ["沙坪坝区", "三峡广场", "大学城", "磁器口"] },
      { id: "dist-cq-jiulongpo", name: "九龙坡区", municipalityParentName: "重庆市", words: 56, samples: ["九龙坡区", "杨家坪", "石桥铺", "二郎"] },
      { id: "dist-cq-yubei", name: "渝北区", municipalityParentName: "重庆市", words: 64, samples: ["渝北区", "两路", "照母山", "中央公园"] },
      { id: "dist-cq-banan", name: "巴南区", municipalityParentName: "重庆市", words: 52 },
      { id: "dist-cq-dadukou", name: "大渡口区", municipalityParentName: "重庆市", words: 42 },
      { id: "dist-cq-beibei", name: "北碚区", municipalityParentName: "重庆市", words: 48 },
      { id: "dist-cq-wanzhou", name: "万州区", municipalityParentName: "重庆市", words: 58 },
      { id: "dist-cq-fuling", name: "涪陵区", municipalityParentName: "重庆市", words: 54 },
      { id: "dist-cq-yongchuan", name: "永川区", municipalityParentName: "重庆市", words: 50 },
      { id: "dist-cq-jiangjin", name: "江津区", municipalityParentName: "重庆市", words: 52 },
      { id: "dist-cq-hechuan", name: "合川区", municipalityParentName: "重庆市", words: 50 },
    ],
  }),

  makeProv({
    id: "prov-sichuan",
    name: "四川省",
    words: 412,
    samples: ["四川", "成都", "绵阳", "天府新区"],
    description: "涵盖四川省21个市（州）、183个县（市、区）标准地名与简称",
    aliases: ["川", "蜀", "sichuan", "成渝"],
    featuredInMention: true,
    legacyCodes: ["@RGN_SICHUAN", "@四川省全域地域词包", "@成渝地区双城经济圈词包"],
    cities: [
      {
        id: "city-chengdu",
        name: "成都市",
        words: 196,
        samples: ["成都", "武侯区", "锦江区", "天府新区"],
        aliases: ["蓉", "chengdu"],
        featuredInMention: true,
        districts: [
          "锦江区",
          "青羊区",
          "金牛区",
          "武侯区",
          "成华区",
          "龙泉驿区",
          "青白江区",
          "新都区",
          "温江区",
          "双流区",
          "郫都区",
          "新津区",
          "高新区",
          "天府新区",
          "都江堰市",
          "彭州市",
          "简阳市",
        ],
      },
      {
        id: "city-mianyang",
        name: "绵阳市",
        words: 112,
        districts: ["涪城区", "游仙区", "安州区", "江油市", "三台县", "盐亭县", "梓潼县", "北川县", "平武县"],
      },
      {
        id: "city-deyang",
        name: "德阳市",
        words: 92,
        districts: ["旌阳区", "罗江区", "广汉市", "什邡市", "绵竹市", "中江县"],
      },
      {
        id: "city-yibin",
        name: "宜宾市",
        words: 108,
        districts: ["翠屏区", "南溪区", "叙州区", "江安县", "长宁县", "高县", "珙县", "筠连县", "兴文县", "屏山县"],
      },
      {
        id: "city-nanchong",
        name: "南充市",
        words: 104,
        districts: ["顺庆区", "高坪区", "嘉陵区", "阆中市", "南部县", "营山县", "蓬安县", "仪陇县", "西充县"],
      },
      {
        id: "city-luzhou",
        name: "泸州市",
        words: 88,
        districts: ["江阳区", "纳溪区", "龙马潭区", "泸县", "合江县", "叙永县", "古蔺县"],
      },
      {
        id: "city-leshan",
        name: "乐山市",
        words: 98,
        districts: ["市中区", "沙湾区", "五通桥区", "金口河区", "峨眉山市", "犍为县", "井研县", "夹江县"],
      },
    ],
  }),

  makeProv({
    id: "prov-guangdong",
    name: "广东省",
    words: 398,
    samples: ["广东", "广州", "深圳", "佛山"],
    description: "涵盖广东省21个地级市及珠三角、粤东西北全部区县标准地名",
    aliases: ["粤", "岭南", "大湾区", "guangdong"],
    featuredInMention: true,
    legacyCodes: ["@广东省全域地域词包", "@RGN_GBA", "@粤港澳大湾区属地词包"],
    cities: [
      {
        id: "city-guangzhou",
        name: "广州市",
        words: 168,
        aliases: ["穗", "羊城"],
        districts: ["越秀区", "海珠区", "荔湾区", "天河区", "白云区", "黄埔区", "番禺区", "花都区", "南沙区", "从化区", "增城区"],
      },
      {
        id: "city-shenzhen",
        name: "深圳市",
        words: 158,
        aliases: ["鹏城", "深"],
        districts: ["福田区", "罗湖区", "南山区", "盐田区", "宝安区", "龙岗区", "龙华区", "坪山区", "光明区", "大鹏新区", "前海合作区"],
      },
      {
        id: "city-foshan",
        name: "佛山市",
        words: 108,
        districts: ["禅城区", "南海区", "顺德区", "三水区", "高明区"],
      },
      {
        id: "city-dongguan",
        name: "东莞市",
        words: 116,
        districts: ["南城街道", "东城街道", "莞城街道", "万江街道", "松山湖", "虎门镇", "长安镇", "厚街镇", "塘厦镇"],
      },
      {
        id: "city-zhuhai",
        name: "珠海市",
        words: 82,
        districts: ["香洲区", "斗门区", "金湾区", "横琴粤澳深度合作区"],
      },
      {
        id: "city-huizhou",
        name: "惠州市",
        words: 88,
        districts: ["惠城区", "惠阳区", "博罗县", "惠东县", "龙门县", "大亚湾区"],
      },
    ],
  }),

  makeProv({
    id: "prov-zhejiang",
    name: "浙江省",
    words: 326,
    samples: ["浙江", "杭州", "宁波", "温州"],
    description: "涵盖浙江省11个地级市及全部90个县（市、区）标准地名",
    aliases: ["浙", "zhejiang"],
    legacyCodes: ["@浙江省全域地域词包"],
    cities: [
      {
        id: "city-hangzhou",
        name: "杭州市",
        words: 156,
        districts: ["上城区", "拱墅区", "西湖区", "滨江区", "萧山区", "余杭区", "临平区", "钱塘区", "富阳区", "临安区", "建德市", "桐庐县", "淳安县"],
      },
      {
        id: "city-ningbo",
        name: "宁波市",
        words: 138,
        districts: ["海曙区", "江北区", "北仑区", "镇海区", "鄞州区", "奉化区", "余姚市", "慈溪市", "象山县", "宁海县"],
      },
      {
        id: "city-wenzhou",
        name: "温州市",
        words: 132,
        districts: ["鹿城区", "龙湾区", "瓯海区", "洞头区", "瑞安市", "乐清市", "龙港市", "永嘉县", "平阳县", "苍南县"],
      },
      {
        id: "city-jiaxing",
        name: "嘉兴市",
        words: 96,
        districts: ["南湖区", "秀洲区", "海宁市", "平湖市", "桐乡市", "嘉善县", "海盐县"],
      },
      {
        id: "city-shaoxing",
        name: "绍兴市",
        words: 94,
        districts: ["越城区", "柯桥区", "上虞区", "诸暨市", "嵊州市", "新昌县"],
      },
      {
        id: "city-jinhua",
        name: "金华市",
        words: 106,
        districts: ["婺城区", "金东区", "义乌市", "东阳市", "兰溪市", "永康市", "浦江县", "武义县", "磐安县"],
      },
    ],
  }),

  makeProv({
    id: "prov-jiangsu",
    name: "江苏省",
    words: 348,
    samples: ["江苏", "南京", "苏州", "无锡"],
    description: "涵盖江苏省13个设区市及95个县（市、区）标准地名",
    aliases: ["苏", "jiangsu"],
    legacyCodes: ["@江苏省全域地域词包"],
    cities: [
      {
        id: "city-nanjing",
        name: "南京市",
        words: 154,
        districts: ["玄武区", "秦淮区", "建邺区", "鼓楼区", "浦口区", "栖霞区", "雨花台区", "江宁区", "六合区", "溧水区", "高淳区", "江北新区"],
      },
      {
        id: "city-suzhou",
        name: "苏州市",
        words: 158,
        districts: ["姑苏区", "虎丘区", "吴中区", "相城区", "吴江区", "苏州工业园区", "常熟市", "张家港市", "昆山市", "太仓市"],
      },
      {
        id: "city-wuxi",
        name: "无锡市",
        words: 108,
        districts: ["梁溪区", "锡山区", "惠山区", "滨湖区", "新吴区", "江阴市", "宜兴市"],
      },
      {
        id: "city-changzhou",
        name: "常州市",
        words: 96,
        districts: ["天宁区", "钟楼区", "新北区", "武进区", "金坛区", "溧阳市"],
      },
      {
        id: "city-xuzhou",
        name: "徐州市",
        words: 112,
        districts: ["鼓楼区", "云龙区", "贾汪区", "泉山区", "铜山区", "新沂市", "邳州市", "沛县", "睢宁县"],
      },
      {
        id: "city-nantong",
        name: "南通市",
        words: 104,
        districts: ["崇川区", "通州区", "海门区", "启东市", "如皋市", "海安市", "如东县"],
      },
    ],
  }),

  makeProv({
    id: "prov-shandong",
    name: "山东省",
    words: 368,
    samples: ["山东", "济南", "青岛", "烟台"],
    description: "涵盖山东省16个地级市及136个县级政区标准地名",
    aliases: ["鲁", "齐鲁", "shandong"],
    cities: [
      {
        id: "city-jinan",
        name: "济南市",
        words: 142,
        districts: ["历下区", "市中区", "槐荫区", "天桥区", "历城区", "长清区", "章丘区", "济阳区", "莱芜区", "钢城区"],
      },
      {
        id: "city-qingdao",
        name: "青岛市",
        words: 148,
        districts: ["市南区", "市北区", "李沧区", "崂山区", "西海岸新区", "城阳区", "即墨区", "胶州市", "平度市", "莱西市"],
      },
      {
        id: "city-yantai",
        name: "烟台市",
        words: 118,
        districts: ["芝罘区", "福山区", "牟平区", "莱山区", "蓬莱区", "龙口市", "莱阳市", "招远市", "海阳市"],
      },
      {
        id: "city-weifang",
        name: "潍坊市",
        words: 116,
        districts: ["奎文区", "潍城区", "寒亭区", "坊子区", "青州市", "诸城市", "寿光市", "安丘市"],
      },
      {
        id: "city-weihai",
        name: "威海市",
        words: 92,
        districts: ["环翠区", "文登区", "荣成市", "乳山市"],
      },
      {
        id: "city-zibo",
        name: "淄博市",
        words: 96,
        districts: ["张店区", "淄川区", "博山区", "临淄区", "周村区", "桓台县", "高青县", "沂源县"],
      },
      {
        id: "city-linyi",
        name: "临沂市",
        words: 112,
        districts: ["兰山区", "罗庄区", "河东区", "沂南县", "郯城县", "兰陵县", "沂水县", "费县"],
      },
    ],
  }),

  makeProv({
    id: "prov-hubei",
    name: "湖北省",
    words: 312,
    samples: ["湖北", "武汉", "宜昌", "襄阳"],
    description: "涵盖湖北省13个市州及103个县级行政区标准地名",
    aliases: ["鄂", "荆楚", "hubei"],
    legacyCodes: ["@湖北省全域地域词包"],
    cities: [
      {
        id: "city-wuhan",
        name: "武汉市",
        words: 162,
        districts: ["江岸区", "江汉区", "硚口区", "汉阳区", "武昌区", "青山区", "洪山区", "东西湖区", "江夏区", "黄陂区", "新洲区", "东湖高新区", "武汉经开区"],
      },
      {
        id: "city-yichang",
        name: "宜昌市",
        words: 108,
        districts: ["西陵区", "伍家岗区", "点军区", "猇亭区", "夷陵区", "宜都市", "当阳市", "枝江市", "秭归县"],
      },
      {
        id: "city-xiangyang",
        name: "襄阳市",
        words: 104,
        districts: ["襄城区", "樊城区", "襄州区", "老河口市", "枣阳市", "宜城市", "南漳县", "谷城县"],
      },
      {
        id: "city-jingzhou",
        name: "荆州市",
        words: 96,
        districts: ["沙市区", "荆州区", "石首市", "洪湖市", "松滋市", "监利市", "公安县", "江陵县"],
      },
    ],
  }),

  makeProv({
    id: "prov-henan",
    name: "河南省",
    words: 376,
    samples: ["河南", "郑州", "洛阳", "开封"],
    description: "涵盖河南省17个地级市、济源示范区及157个县级政区标准地名",
    aliases: ["豫", "中原", "henan"],
    legacyCodes: ["@河南省全域地域词包"],
    cities: [
      {
        id: "city-zhengzhou",
        name: "郑州市",
        words: 158,
        districts: ["中原区", "二七区", "管城回族区", "金水区", "上街区", "惠济区", "郑东新区", "航空港区", "巩义市", "荥阳市", "新密市", "新郑市", "登封市", "中牟县"],
      },
      {
        id: "city-luoyang",
        name: "洛阳市",
        words: 126,
        districts: ["老城区", "西工区", "瀍河回族区", "涧西区", "偃师区", "孟津区", "洛龙区", "伊川县", "宜阳县", "栾川县", "嵩县"],
      },
      {
        id: "city-kaifeng",
        name: "开封市",
        words: 94,
        districts: ["龙亭区", "顺河回族区", "鼓楼区", "禹王台区", "祥符区", "杞县", "通许县", "尉氏县", "兰考县"],
      },
      {
        id: "city-nanyang",
        name: "南阳市",
        words: 122,
        districts: ["宛城区", "卧龙区", "邓州市", "南召县", "方城县", "西峡县", "镇平县", "内乡县", "淅川县"],
      },
    ],
  }),

  makeProv({
    id: "prov-hunan",
    name: "湖南省",
    words: 318,
    samples: ["湖南", "长沙", "株洲", "衡阳"],
    description: "涵盖湖南省14个市州及122个县级行政区标准地名",
    aliases: ["湘", "hunan"],
    cities: [
      {
        id: "city-changsha",
        name: "长沙市",
        words: 146,
        districts: ["芙蓉区", "天心区", "岳麓区", "开福区", "雨花区", "望城区", "湘江新区", "浏阳市", "宁乡市", "长沙县"],
      },
      {
        id: "city-zhuzhou",
        name: "株洲市",
        words: 96,
        districts: ["荷塘区", "芦淞区", "石峰区", "天元区", "渌口区", "醴陵市", "攸县", "茶陵县"],
      },
      {
        id: "city-xiangtan",
        name: "湘潭市",
        words: 82,
        districts: ["雨湖区", "岳塘区", "湘乡市", "韶山市", "湘潭县"],
      },
      {
        id: "city-hengyang",
        name: "衡阳市",
        words: 112,
        districts: ["珠晖区", "雁峰区", "石鼓区", "蒸湘区", "南岳区", "耒阳市", "常宁市", "衡阳县", "衡南县"],
      },
    ],
  }),

  makeProv({
    id: "prov-hebei",
    name: "河北省",
    words: 334,
    samples: ["河北", "石家庄", "唐山", "雄安新区"],
    description: "涵盖河北省11个地级市、雄安新区及167个县级政区标准地名",
    aliases: ["冀", "hebei"],
    cities: [
      {
        id: "city-shijiazhuang",
        name: "石家庄市",
        words: 142,
        districts: ["长安区", "桥西区", "新华区", "裕华区", "井陉矿区", "藁城区", "鹿泉区", "栾城区", "正定县", "晋州市", "新乐市"],
      },
      {
        id: "city-tangshan",
        name: "唐山市",
        words: 124,
        districts: ["路南区", "路北区", "古冶区", "开平区", "丰南区", "丰润区", "曹妃甸区", "遵化市", "迁安市"],
      },
      {
        id: "city-baoding",
        name: "保定市",
        words: 132,
        districts: ["竞秀区", "莲池区", "满城区", "清苑区", "徐水区", "涿州市", "定州市", "高碑店市"],
      },
      {
        id: "city-xiongan",
        name: "雄安新区",
        words: 68,
        districts: ["容城县", "安新县", "雄县"],
      },
    ],
  }),

  makeProv({
    id: "prov-shanxi",
    name: "山西省",
    words: 286,
    samples: ["山西", "太原", "大同", "运城"],
    description: "涵盖山西省11个地级市及117个县（市、区）标准地名",
    aliases: ["晋", "三晋", "shanxi"],
    cities: [
      {
        id: "city-taiyuan",
        name: "太原市",
        words: 118,
        districts: ["小店区", "迎泽区", "杏花岭区", "尖草坪区", "万柏林区", "晋源区", "古交市", "清徐县", "阳曲县", "娄烦县"],
      },
      {
        id: "city-datong",
        name: "大同市",
        words: 98,
        districts: ["平城区", "云冈区", "新荣区", "云州区", "阳高县", "天镇县", "广灵县", "浑源县"],
      },
      {
        id: "city-yuncheng",
        name: "运城市",
        words: 112,
        districts: ["盐湖区", "永济市", "河津市", "临猗县", "万荣县", "闻喜县", "新绛县", "芮城县"],
      },
    ],
  }),

  makeProv({
    id: "prov-gansu",
    name: "甘肃省",
    words: 268,
    samples: ["甘肃", "兰州", "天水", "酒泉"],
    description: "涵盖甘肃省14个市州、兰州新区及86个县级政区标准地名",
    aliases: ["甘", "陇", "gansu"],
    cities: [
      {
        id: "city-lanzhou",
        name: "兰州市",
        words: 112,
        districts: ["城关区", "七里河区", "西固区", "安宁区", "红古区", "兰州新区", "永登县", "皋兰县", "榆中县"],
      },
      {
        id: "city-tianshui",
        name: "天水市",
        words: 88,
        districts: ["秦州区", "麦积区", "清水县", "秦安县", "甘谷县", "武山县", "张家川回族自治县"],
      },
      {
        id: "city-qingyang",
        name: "庆阳市",
        words: 86,
        districts: ["西峰区", "庆城县", "环县", "华池县", "合水县", "正宁县", "宁县", "镇原县"],
      },
      {
        id: "city-jiuquan",
        name: "酒泉市",
        words: 84,
        districts: ["肃州区", "玉门市", "敦煌市", "金塔县", "瓜州县"],
      },
    ],
  }),

  makeProv({
    id: "prov-anhui",
    name: "安徽省",
    words: 298,
    samples: ["安徽", "合肥", "芜湖", "蚌埠"],
    description: "涵盖安徽省16个地级市及104个县（市、区）标准地名",
    aliases: ["皖", "anhui"],
    cities: [
      {
        id: "city-hefei",
        name: "合肥市",
        words: 128,
        districts: ["瑶海区", "庐阳区", "蜀山区", "包河区", "巢湖市", "长丰县", "肥东县", "肥西县", "庐江县"],
      },
      {
        id: "city-wuhu",
        name: "芜湖市",
        words: 92,
        districts: ["镜湖区", "鸠江区", "弋江区", "湾沚区", "繁昌区", "无为市", "南陵县"],
      },
    ],
  }),

  makeProv({
    id: "prov-fujian",
    name: "福建省",
    words: 276,
    samples: ["福建", "福州", "厦门", "泉州"],
    description: "涵盖福建省9个设区市、平潭综合实验区及84个县级政区标准地名",
    aliases: ["闽", "fujian"],
    cities: [
      {
        id: "city-fuzhou",
        name: "福州市",
        words: 124,
        districts: ["鼓楼区", "台江区", "仓山区", "晋安区", "马尾区", "长乐区", "福清市", "闽侯县", "连江县"],
      },
      {
        id: "city-xiamen",
        name: "厦门市",
        words: 96,
        districts: ["思明区", "湖里区", "集美区", "海沧区", "同安区", "翔安区"],
      },
      {
        id: "city-quanzhou",
        name: "泉州市",
        words: 118,
        districts: ["鲤城区", "丰泽区", "洛江区", "泉港区", "石狮市", "晋江市", "南安市", "惠安县", "安溪县"],
      },
    ],
  }),

  makeProv({
    id: "prov-xinjiang",
    name: "新疆维吾尔自治区",
    words: 264,
    samples: ["新疆", "乌鲁木齐", "喀什", "伊犁"],
    description: "涵盖新疆各地州市、县市区及重点口岸垦区标准地名",
    aliases: ["新", "新疆", "xinjiang"],
    legacyCodes: ["@新疆全域地域词包"],
    cities: [
      {
        id: "city-urumqi",
        name: "乌鲁木齐市",
        words: 106,
        districts: ["天山区", "沙依巴克区", "新市区", "水磨沟区", "头屯河区", "达坂城区", "米东区", "乌鲁木齐县"],
      },
      {
        id: "city-ili",
        name: "伊犁哈萨克自治州",
        words: 96,
        districts: ["伊宁市", "奎屯市", "霍尔果斯市", "伊宁县", "霍城县", "新源县", "特克斯县"],
      },
      {
        id: "city-kashgar",
        name: "喀什地区",
        words: 98,
        districts: ["喀什市", "疏附县", "疏勒县", "莎车县", "叶城县", "巴楚县", "塔什库尔干塔吉克自治县"],
      },
      {
        id: "city-aksu",
        name: "阿克苏地区",
        words: 88,
        districts: ["阿克苏市", "库车市", "温宿县", "沙雅县", "新和县", "拜城县"],
      },
    ],
  }),

  makeProv({
    id: "prov-xizang",
    name: "西藏自治区",
    words: 186,
    samples: ["西藏", "拉萨", "日喀则", "林芝"],
    description: "涵盖西藏7个地市及74个县（区、市）标准地名",
    aliases: ["藏", "西藏", "xizang"],
    legacyCodes: ["@西藏全域地域词包"],
    cities: [
      {
        id: "city-lhasa",
        name: "拉萨市",
        words: 84,
        districts: ["城关区", "堆龙德庆区", "达孜区", "林周县", "当雄县", "尼木县", "曲水县", "墨竹工卡县"],
      },
      {
        id: "city-shigatse",
        name: "日喀则市",
        words: 86,
        districts: ["桑珠孜区", "江孜县", "定日县", "萨迦县", "拉孜县", "亚东县"],
      },
      {
        id: "city-nyingchi",
        name: "林芝市",
        words: 72,
        districts: ["巴宜区", "工布江达县", "米林市", "墨脱县", "波密县", "察隅县", "朗县"],
      },
    ],
  }),

  makeProv({
    id: "prov-neimenggu",
    name: "内蒙古自治区",
    words: 246,
    samples: ["内蒙古", "呼和浩特", "包头", "鄂尔多斯"],
    description: "涵盖内蒙古12个盟市及103个旗县区标准地名",
    aliases: ["蒙", "内蒙", "neimenggu"],
    cities: [
      {
        id: "city-hohhot",
        name: "呼和浩特市",
        words: 96,
        districts: ["新城区", "回民区", "玉泉区", "赛罕区", "土默特左旗", "托克托县", "和林格尔县"],
      },
      {
        id: "city-baotou",
        name: "包头市",
        words: 92,
        districts: ["东河区", "昆都仑区", "青山区", "石拐区", "九原区", "土默特右旗", "固阳县"],
      },
      {
        id: "city-ordos",
        name: "鄂尔多斯市",
        words: 94,
        districts: ["东胜区", "康巴什区", "达拉特旗", "准格尔旗", "伊金霍洛旗", "乌审旗"],
      },
    ],
  }),

  makeProv({
    id: "prov-guangxi",
    name: "广西壮族自治区",
    words: 274,
    samples: ["广西", "南宁", "桂林", "柳州"],
    description: "涵盖广西14个设区市及111个县级政区标准地名",
    aliases: ["桂", "广西", "guangxi"],
    cities: [
      {
        id: "city-nanning",
        name: "南宁市",
        words: 118,
        districts: ["兴宁区", "青秀区", "江南区", "西乡塘区", "良庆区", "邕宁区", "武鸣区", "横州市", "宾阳县"],
      },
      {
        id: "city-guilin",
        name: "桂林市",
        words: 114,
        districts: ["秀峰区", "叠彩区", "象山区", "七星区", "雁山区", "临桂区", "全州县", "阳朔县", "灵川县"],
      },
      {
        id: "city-liuzhou",
        name: "柳州市",
        words: 96,
        districts: ["城中区", "鱼峰区", "柳南区", "柳北区", "柳江区", "鹿寨县", "柳城县"],
      },
      {
        id: "city-yulin-gx",
        name: "玉林市",
        words: 94,
        districts: ["玉州区", "福绵区", "北流市", "容县", "陆川县", "博白县", "兴业县"],
      },
      {
        id: "city-beihai",
        name: "北海市",
        words: 78,
        districts: ["海城区", "银海区", "铁山港区", "合浦县"],
      },
      {
        id: "city-chongzuo",
        name: "崇左市",
        words: 82,
        districts: ["江州区", "凭祥市", "扶绥县", "宁明县", "龙州县", "大新县", "天等县"],
      },
      {
        id: "city-fangchenggang",
        name: "防城港市",
        words: 72,
        districts: ["港口区", "防城区", "东兴市", "上思县"],
      },
      {
        id: "city-qinzhou",
        name: "钦州市",
        words: 76,
        districts: ["钦南区", "钦北区", "灵山县", "浦北县"],
      },
      {
        id: "city-guigang",
        name: "贵港市",
        words: 80,
        districts: ["港北区", "港南区", "覃塘区", "桂平市", "平南县"],
      },
      {
        id: "city-wuzhou",
        name: "梧州市",
        words: 82,
        districts: ["万秀区", "长洲区", "龙圩区", "岑溪市", "苍梧县", "藤县", "蒙山县"],
      },
      {
        id: "city-baise",
        name: "百色市",
        words: 92,
        districts: ["右江区", "田阳区", "靖西市", "平果市", "田东县", "德保县", "乐业县"],
      },
      {
        id: "city-hezhou",
        name: "贺州市",
        words: 74,
        districts: ["八步区", "平桂区", "昭平县", "钟山县", "富川瑶族自治县"],
      },
      {
        id: "city-hechi",
        name: "河池市",
        words: 86,
        districts: ["金城江区", "宜州区", "南丹县", "天峨县", "东兰县", "巴马瑶族自治县", "大化瑶族自治县"],
      },
      {
        id: "city-laibin",
        name: "来宾市",
        words: 74,
        districts: ["兴宾区", "合山市", "象州县", "武宣县", "忻城县", "金秀瑶族自治县"],
      },
    ],
  }),

  makeProv({
    id: "prov-qinghai",
    name: "青海省",
    words: 176,
    samples: ["青海", "西宁", "海东", "格尔木"],
    description: "涵盖青海省2个地级市、6个自治州及45个县级政区标准地名",
    aliases: ["青", "青海", "qinghai"],
    cities: [
      {
        id: "city-xining",
        name: "西宁市",
        words: 92,
        districts: ["城东区", "城中区", "城西区", "城北区", "湟中区", "大通回族土族自治县", "湟源县"],
      },
      {
        id: "city-haidong",
        name: "海东市",
        words: 78,
        districts: ["乐都区", "平安区", "民和回族土族自治县", "互助土族自治县", "化隆回族自治县", "循化撒拉族自治县"],
      },
      {
        id: "city-haixi",
        name: "海西蒙古族藏族自治州",
        words: 74,
        districts: ["格尔木市", "德令哈市", "茫崖市", "乌兰县", "都兰县", "天峻县"],
      },
    ],
  }),

  makeProv({
    id: "prov-guizhou",
    name: "贵州省",
    words: 268,
    samples: ["贵州", "贵阳", "遵义", "六盘水"],
    description: "涵盖贵州省6个地级市、3个自治州及88个县级政区标准地名",
    aliases: ["贵", "黔", "guizhou"],
    cities: [
      {
        id: "city-guiyang",
        name: "贵阳市",
        words: 118,
        districts: ["南明区", "云岩区", "花溪区", "乌当区", "白云区", "观山湖区", "贵安新区", "清镇市", "修文县", "息烽县", "开阳县"],
      },
      {
        id: "city-zunyi",
        name: "遵义市",
        words: 112,
        districts: ["红花岗区", "汇川区", "播州区", "仁怀市", "赤水市", "桐梓县", "绥阳县", "习水县"],
      },
      {
        id: "city-liupanshui",
        name: "六盘水市",
        words: 82,
        districts: ["钟山区", "六枝特区", "水城区", "盘州市"],
      },
    ],
  }),

  makeProv({
    id: "prov-ningxia",
    name: "宁夏回族自治区",
    words: 162,
    samples: ["宁夏", "银川", "石嘴山", "吴忠"],
    description: "涵盖宁夏5个地级市及22个县（市、区）标准地名",
    aliases: ["宁", "宁夏", "ningxia"],
    cities: [
      {
        id: "city-yinchuan",
        name: "银川市",
        words: 88,
        districts: ["兴庆区", "西夏区", "金凤区", "灵武市", "永宁县", "贺兰县"],
      },
      {
        id: "city-wuzhong",
        name: "吴忠市",
        words: 72,
        districts: ["利通区", "红寺堡区", "青铜峡市", "盐池县", "同心县"],
      },
      {
        id: "city-guyuan",
        name: "固原市",
        words: 70,
        districts: ["原州区", "西吉县", "隆德县", "泾源县", "彭阳县"],
      },
    ],
  }),

  makeProv({
    id: "prov-jiangxi",
    name: "江西省",
    words: 292,
    samples: ["江西", "南昌", "吉安", "赣州"],
    description: "涵盖江西省11个设区市及100个县级政区标准地名",
    aliases: ["赣", "江西", "jiangxi"],
    cities: [
      {
        id: "city-nanchang",
        name: "南昌市",
        words: 126,
        districts: ["东湖区", "西湖区", "青云谱区", "青山湖区", "新建区", "红谷滩区", "南昌县", "安义县", "进贤县"],
      },
      {
        id: "city-jian",
        name: "吉安市",
        words: 98,
        districts: ["吉州区", "青原区", "井冈山市", "吉安县", "吉水县", "泰和县", "万安县"],
      },
      {
        id: "city-ganzhou",
        name: "赣州市",
        words: 128,
        districts: ["章贡区", "南康区", "赣县区", "瑞金市", "龙南市", "信丰县", "于都县", "兴国县"],
      },
      {
        id: "city-jiujiang",
        name: "九江市",
        words: 108,
        districts: ["浔阳区", "濂溪区", "柴桑区", "瑞昌市", "共青城市", "庐山市", "永修县"],
      },
      {
        id: "city-jingdezhen",
        name: "景德镇市",
        words: 76,
        districts: ["昌江区", "珠山区", "乐平市", "浮梁县"],
      },
      {
        id: "city-shangrao",
        name: "上饶市",
        words: 104,
        districts: ["信州区", "广丰区", "广信区", "德兴市", "玉山县", "鄱阳县", "婺源县"],
      },
    ],
  }),

  makeProv({
    id: "prov-yunnan",
    name: "云南省",
    words: 288,
    samples: ["云南", "昆明", "大理", "丽江"],
    description: "涵盖云南省16个州市及129个县级政区标准地名",
    aliases: ["云", "滇", "yunnan"],
    cities: [
      {
        id: "city-kunming",
        name: "昆明市",
        words: 132,
        districts: ["五华区", "盘龙区", "官渡区", "西山区", "东川区", "呈贡区", "晋宁区", "安宁市", "嵩明县"],
      },
      {
        id: "city-qujing",
        name: "曲靖市",
        words: 96,
        districts: ["麒麟区", "沾益区", "马龙区", "宣威市", "陆良县", "富源县", "会泽县"],
      },
      {
        id: "city-yuxi",
        name: "玉溪市",
        words: 82,
        districts: ["红塔区", "江川区", "澄江市", "通海县", "新平县"],
      },
      {
        id: "city-dali",
        name: "大理白族自治州",
        words: 94,
        districts: ["大理市", "祥云县", "宾川县", "弥渡县", "洱源县", "剑川县"],
      },
      {
        id: "city-lijiang",
        name: "丽江市",
        words: 74,
        districts: ["古城区", "玉龙纳西族自治县", "永胜县", "华坪县", "宁蒗彝族自治县"],
      },
      {
        id: "city-xishuangbanna",
        name: "西双版纳傣族自治州",
        words: 72,
        districts: ["景洪市", "勐海县", "勐腊县"],
      },
    ],
  }),

  makeProv({
    id: "prov-hainan",
    name: "海南省",
    words: 168,
    samples: ["海南", "海口", "三亚", "儋州"],
    description: "涵盖海南省4个地级市、省直辖县级行政区及重点自贸港园区地名",
    aliases: ["琼", "海南", "hainan"],
    cities: [
      {
        id: "city-haikou",
        name: "海口市",
        words: 94,
        districts: ["秀英区", "龙华区", "琼山区", "美兰区"],
      },
      {
        id: "city-sanya",
        name: "三亚市",
        words: 88,
        districts: ["海棠区", "吉阳区", "天涯区", "崖州区"],
      },
      {
        id: "city-danzhou",
        name: "儋州市",
        words: 72,
        districts: ["那大镇", "洋浦经济开发区", "白马井镇", "海花岛"],
      },
      {
        id: "city-sansha",
        name: "三沙市",
        words: 54,
        districts: ["西沙区", "南沙区"],
      },
    ],
  }),

  makeProv({
    id: "prov-liaoning",
    name: "辽宁省",
    words: 296,
    samples: ["辽宁", "沈阳", "大连", "鞍山"],
    description: "涵盖辽宁省14个地级市及100个县级政区标准地名",
    aliases: ["辽", "辽宁", "liaoning"],
    cities: [
      {
        id: "city-shenyang",
        name: "沈阳市",
        words: 138,
        districts: ["和平区", "沈河区", "大东区", "皇姑区", "铁西区", "苏家屯区", "浑南区", "沈北新区", "于洪区", "新民市"],
      },
      {
        id: "city-dalian",
        name: "大连市",
        words: 134,
        districts: ["中山区", "西岗区", "沙河口区", "甘井子区", "旅顺口区", "金州区", "普兰店区", "瓦房店市", "庄河市"],
      },
      {
        id: "city-anshan",
        name: "鞍山市",
        words: 88,
        districts: ["铁东区", "铁西区", "立山区", "千山区", "海城市", "台安县", "岫岩县"],
      },
      {
        id: "city-dandong",
        name: "丹东市",
        words: 78,
        districts: ["元宝区", "振兴区", "振安区", "东港市", "凤城市", "宽甸县"],
      },
    ],
  }),

  makeProv({
    id: "prov-jilin",
    name: "吉林省",
    words: 242,
    samples: ["吉林", "长春", "延边", "通化"],
    description: "涵盖吉林省8个地级市、1个自治州及60个县级政区标准地名",
    aliases: ["吉", "吉林", "jilin"],
    cities: [
      {
        id: "city-changchun",
        name: "长春市",
        words: 124,
        districts: ["南关区", "宽城区", "朝阳区", "二道区", "绿园区", "双阳区", "九台区", "公主岭市", "榆树市"],
      },
      {
        id: "city-jilin-city",
        name: "吉林市",
        words: 96,
        districts: ["昌邑区", "龙潭区", "船营区", "丰满区", "桦甸市", "蛟河市", "舒兰市", "磐石市"],
      },
      {
        id: "city-yanbian",
        name: "延边朝鲜族自治州",
        words: 84,
        districts: ["延吉市", "图们市", "敦化市", "珲春市", "龙井市", "和龙市"],
      },
      {
        id: "city-siping",
        name: "四平市",
        words: 74,
        districts: ["铁西区", "铁东区", "双辽市", "梨树县", "伊通县"],
      },
    ],
  }),

  makeProv({
    id: "prov-heilongjiang",
    name: "黑龙江省",
    words: 278,
    samples: ["黑龙江", "哈尔滨", "齐齐哈尔", "大庆"],
    description: "涵盖黑龙江省12个地级市、大兴安岭地区及121个县级政区标准地名",
    aliases: ["黑", "龙江", "heilongjiang"],
    cities: [
      {
        id: "city-harbin",
        name: "哈尔滨市",
        words: 146,
        districts: ["道里区", "南岗区", "道外区", "平房区", "松北区", "香坊区", "呼兰区", "阿城区", "双城区", "尚志市", "五常市"],
      },
      {
        id: "city-qiqihar",
        name: "齐齐哈尔市",
        words: 102,
        districts: ["龙沙区", "建华区", "铁锋区", "昂昂溪区", "富拉尔基区", "梅里斯区", "讷河市"],
      },
      {
        id: "city-daqing",
        name: "大庆市",
        words: 92,
        districts: ["萨尔图区", "龙凤区", "让胡路区", "红岗区", "大同区", "肇州县", "林甸县"],
      },
      {
        id: "city-mudanjiang",
        name: "牡丹江市",
        words: 88,
        districts: ["东安区", "阳明区", "爱民区", "西安区", "绥芬河市", "海林市", "宁安市"],
      },
    ],
  }),
];

/**
 * 除地域词包外的 4 类通用预置词包（主体/行业、事件/风险、小语种、噪音排除）
 */
export const NON_REGION_KEYWORD_PACKS: KeywordPackItem[] = [
  // 2. 主体/行业词包 (Entity Packs)
  {
    code: "@党政机关与公职职务词包",
    legacyCode: "@ENT_GOV_ORG",
    name: "党政机关与公职职务词包",
    category: "entity",
    categoryLabel: "主体/行业词包",
    recommendedSlot: "subKeywords",
    totalWordCount: 85,
    description: "涵盖各级党委、政府、委办局名称及主要行政职务称谓",
    sampleKeywords: [
      "市委市政府",
      "市委书记",
      "区委区政府",
      "住建局",
      "市场监管局",
      "城管局",
      "街道办",
      "政务服务中心",
    ],
    featuredInMention: true,
  },
  {
    code: "@教育系统与院校师资词包",
    legacyCode: "@ENT_EDU_SYS",
    name: "教育系统与院校师资词包",
    category: "entity",
    categoryLabel: "主体/行业词包",
    recommendedSlot: "subKeywords",
    totalWordCount: 142,
    description: "涵盖教育主管部门、高校、中小学幼儿园、食堂后勤及教职工群体词汇",
    sampleKeywords: [
      "教育局",
      "高校",
      "中小学",
      "公办幼儿园",
      "学校食堂",
      "校外培训",
      "班主任",
      "教职工",
    ],
    featuredInMention: true,
  },
  {
    code: "@医疗卫生与医院医保词包",
    legacyCode: "@ENT_MED_HEALTH",
    name: "医疗卫生与医院医保词包",
    category: "entity",
    categoryLabel: "主体/行业词包",
    recommendedSlot: "subKeywords",
    totalWordCount: 128,
    description: "涵盖卫健委、医保局、各级公立民营医院、科室及医护医药核心词汇",
    sampleKeywords: [
      "卫健委",
      "医保局",
      "疾控中心",
      "三甲医院",
      "急诊科",
      "社区卫生院",
      "民营医院",
      "门诊统筹",
    ],
    featuredInMention: true,
  },
  {
    code: "@金融银行与国企地产词包",
    legacyCode: "@ENT_FIN_BANK",
    name: "金融银行与国企地产词包",
    category: "entity",
    categoryLabel: "主体/行业词包",
    recommendedSlot: "subKeywords",
    totalWordCount: 165,
    description: "涵盖金融机构、城投平台、地方银行、房企楼盘及资本市场核心主体词汇",
    sampleKeywords: [
      "城投集团",
      "城商行",
      "村镇银行",
      "国资国企",
      "开发商",
      "保交楼",
      "物业公司",
      "理财产品",
    ],
    featuredInMention: true,
  },

  // 3. 事件/风险词包 (Event / Risk Packs)
  {
    code: "@安全生产与突发灾害词包",
    legacyCode: "@EVT_SAFETY",
    name: "安全生产与突发灾害词包",
    category: "event",
    categoryLabel: "事件/风险词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 156,
    description: "涵盖火灾爆炸、施工坍塌、矿山危化事故、自然灾害及伤亡救援高危风险词",
    sampleKeywords: [
      "火灾爆炸",
      "施工坍塌",
      "燃气泄漏",
      "高空坠落",
      "矿山事故",
      "山体滑坡",
      "被困失联",
      "伤亡救援",
    ],
    featuredInMention: true,
  },
  {
    code: "@民生维权与突发聚集词包",
    legacyCode: "@EVT_RIGHTS",
    name: "民生维权与突发聚集词包",
    category: "event",
    categoryLabel: "事件/风险词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 134,
    description: "涵盖群众投诉举报、讨薪停工、烂尾退费、聚集拉横幅等社会稳定风险词",
    sampleKeywords: [
      "实名举报",
      "讨薪欠薪",
      "延期交房",
      "停工烂尾",
      "退费难",
      "集体维权",
      "拉横幅",
      "围堵大门",
    ],
    featuredInMention: true,
  },
  {
    code: "@廉政风纪与作风违纪词包",
    legacyCode: "@EVT_CORRUPTION",
    name: "廉政风纪与作风违纪词包",
    category: "event",
    categoryLabel: "事件/风险词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 98,
    description: "涵盖贪腐受贿、违规吃喝、公车私用、不作为乱作为、吃拿卡要等作风风险词",
    sampleKeywords: [
      "被查双开",
      "利益输送",
      "违规吃喝",
      "公车私用",
      "吃拿卡要",
      "不作为",
      "推诿扯皮",
      "暗箱操作",
    ],
    featuredInMention: true,
  },
  {
    code: "@食药安全与生态环保词包",
    legacyCode: "@EVT_FOOD_ENV",
    name: "食药安全与生态环保词包",
    category: "event",
    categoryLabel: "事件/风险词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 112,
    description: "涵盖食堂异物、食物中毒、假药劣药、偷排污水、异味扰民等公共安全词汇",
    sampleKeywords: [
      "食物中毒",
      "食堂异物",
      "变质过期",
      "非法添加",
      "假药劣药",
      "偷排污水",
      "黑臭水体",
      "异味扰民",
    ],
    featuredInMention: true,
  },

  // 4. 小语种词包 (Minority Language Packs)
  {
    code: "@突发聚集维语词包",
    legacyCode: "@MIN_UYG_GATHER",
    name: "突发聚集维语词包",
    category: "minority",
    categoryLabel: "小语种词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 168,
    description: "覆盖维吾尔语中关于突发人员聚集、游行示威、群体诉求、举牌拉横幅及阻断交通等社会稳定敏感词",
    sampleKeywords: [
      "توپلىنىش",
      "نامايىش",
      "ھوقۇق قوغداش",
      "پىلاكات كۆتۈرۈش",
      "قارشىلىق بىلدۈرۈش",
      "قاتناشنى توسۇش",
      "جىددىي ۋەقە",
    ],
    featuredInMention: true,
  },
  {
    code: "@涉稳风险与安全维语词包",
    legacyCode: "@MIN_UYG_SECURITY",
    name: "涉稳风险与安全维语词包",
    category: "minority",
    categoryLabel: "小语种词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 145,
    description: "覆盖维吾尔语中关于涉稳事件、冲突对抗、违规串联、信访申诉及现场处置等治安与涉稳监测词汇",
    sampleKeywords: [
      "توقۇنۇش",
      "بىخەتەرلىك",
      "ئەرز قىلىش",
      "تەپتىش قىلىش",
      "مۇقىملىق خەۋپى",
      "نەق مەيدان بىر تەرەپ قىلىش",
    ],
  },
  {
    code: "@突发聚集与事件诉求藏语词包",
    legacyCode: "@MIN_TIB_GATHER",
    name: "突发聚集与事件诉求藏语词包",
    category: "minority",
    categoryLabel: "小语种词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 152,
    description: "覆盖藏语中关于突发聚集、群体维权、抗议反对、工程阻工及突发事件关键表述",
    sampleKeywords: [
      "འདུ་འཛོམས།",
      "ངོ་རྒོལ།",
      "དབང་ཆ་སྲུང་སྐྱོབ།",
      "གློ་བུར་དོན་རྐྱེན།",
      "ཞུ་གཏུག",
      "ལས་མཚམས་བཞག་པ།",
    ],
    featuredInMention: true,
  },
  {
    code: "@草场生态与民生诉求蒙语词包",
    legacyCode: "@MIN_MON_RIGHTS",
    name: "草场生态与民生诉求蒙语词包",
    category: "minority",
    categoryLabel: "小语种词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 138,
    description: "覆盖蒙古语（传统蒙文及规范转写）关于草场纠纷、矿区污染、群体上访及维权诉求重点词汇",
    sampleKeywords: [
      "ᠪᠡᠯᠴᠢᠭᠡᠷ ᠤᠨ ᠮᠠᠷᠭᠤᠭᠠᠨ",
      "ᠡᠷᠬᠡ ᠠᠰᠢᠭ ᠢᠶᠠᠨ ᠬᠠᠮᠠᠭᠠᠯᠠᠬᠤ",
      "ᠴᠢᠭᠤᠯᠤᠯᠳᠠ",
      "ᠵᠠᠷᠭᠤ ᠮᠡᠳᠡᠭᠦᠯᠬᠦ",
      "ᠪᠠᠶᠢᠭᠠᠯᠢ ᠣᠷᠴᠢᠨ",
      "ᠨᠡᠬᠡᠮᠵᠢᠯᠡᠯ",
    ],
  },
  {
    code: "@边境涉稳与边贸纠纷哈萨克语词包",
    legacyCode: "@MIN_KAZ_EVENT",
    name: "边境涉稳与边贸纠纷哈萨克语词包",
    category: "minority",
    categoryLabel: "小语种词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 120,
    description: "覆盖哈萨克语中关于边境通关、边贸纠纷、外籍劳工诉求及突发紧急事件高频词",
    sampleKeywords: [
      "توتەنشە جاعداي",
      "شاعىم ادەمى",
      "جيىن",
      "شەكارا داۋى",
      "ساۋدا داۋى",
      "قۇقىق قورعاۋ",
    ],
  },
  {
    code: "@朝文社群热点与突发事件词包",
    legacyCode: "@MIN_KOR_EVENT",
    name: "朝文社群热点与突发事件词包",
    category: "minority",
    categoryLabel: "小语种词包",
    recommendedSlot: "secondaryKeywords",
    totalWordCount: 140,
    description: "覆盖朝鲜语中关于社群集会抗议、欠薪讨薪、突发工伤及跨境劳工权益维权词汇",
    sampleKeywords: [
      "집회 및 시위",
      "권익 옹호",
      "임금 체불",
      "긴급 사건",
      "집단 민원",
      "안전 사고",
      "노사 분쟁",
    ],
  },

  // 5. 噪音排除词包 (Exclude Packs)
  {
    code: "@营销广告与电商招嫖排除包",
    legacyCode: "@EXC_AD_SPAM",
    name: "营销广告与电商招嫖排除包",
    category: "exclude",
    categoryLabel: "噪音排除词包",
    recommendedSlot: "excludeKeywords",
    totalWordCount: 210,
    description: "自动剔除全网带货促销、优惠券、兼职招聘、房产中介等商业噪音信息",
    sampleKeywords: [
      "领券满减",
      "直播间下单",
      "限时秒杀",
      "高薪兼职",
      "日结包吃住",
      "免中介费",
      "精装现房",
      "加微私聊",
    ],
    featuredInMention: true,
  },
  {
    code: "@影视小说与游戏娱乐排除包",
    legacyCode: "@EXC_ENT_GAME",
    name: "影视小说与游戏娱乐排除包",
    category: "exclude",
    categoryLabel: "噪音排除词包",
    recommendedSlot: "excludeKeywords",
    totalWordCount: 175,
    description: "自动剔除古装剧、网络小说剧情、游戏帮派、剧本杀等虚构语境下的重名干扰",
    sampleKeywords: [
      "全集在线",
      "小说番外",
      "短剧热播",
      "剧本杀",
      "副本攻略",
      "帮派联赛",
      "角色扮演",
      "超前点播",
    ],
    featuredInMention: true,
  },
];

function flattenRegionTreeToPacks(tree: RegionDivisionNode[]): KeywordPackItem[] {
  const result: KeywordPackItem[] = [];

  tree.forEach((prov) => {
    const provPath = [prov.name];
    const provAliases = [prov.name, ...(prov.aliases || [])];

    result.push({
      code: prov.code,
      legacyCode: prov.legacyCodes?.[0],
      legacyCodes: prov.legacyCodes,
      name: prov.packName,
      divisionName: prov.name,
      category: "region",
      categoryLabel: "地域词包",
      recommendedSlot: "mainKeywords",
      totalWordCount: prov.totalWordCount,
      description: prov.description,
      sampleKeywords: prov.sampleKeywords,
      regionPath: provPath,
      regionNodeIds: { provinceId: prov.id },
      searchAliases: provAliases,
      ownAliases: prov.aliases,
      featuredInMention: prov.featuredInMention,
    });

    (prov.children || []).forEach((cityOrDist) => {
      const cityPath = [prov.name, cityOrDist.name];
      const cityAliases = [...provAliases, cityOrDist.name, ...(cityOrDist.aliases || [])];

      result.push({
        code: cityOrDist.code,
        legacyCode: cityOrDist.legacyCodes?.[0],
        legacyCodes: cityOrDist.legacyCodes,
        name: cityOrDist.packName,
        divisionName: cityOrDist.name,
        unitKind: cityOrDist.unitKind,
        category: "region",
        categoryLabel: "地域词包",
        recommendedSlot: "mainKeywords",
        totalWordCount: cityOrDist.totalWordCount,
        description: cityOrDist.description,
        sampleKeywords: cityOrDist.sampleKeywords,
        regionPath: cityPath,
        regionNodeIds: { provinceId: prov.id, cityId: cityOrDist.id },
        searchAliases: cityAliases,
        ownAliases: cityOrDist.aliases,
        featuredInMention: cityOrDist.featuredInMention,
      });

      (cityOrDist.children || []).forEach((dist) => {
        const distPath = dist.parentDistrictName
          ? [prov.name, cityOrDist.name, dist.parentDistrictName, dist.name]
          : [prov.name, cityOrDist.name, dist.name];
        const distAliases = [
          ...cityAliases,
          ...(dist.parentDistrictName ? [dist.parentDistrictName] : []),
          dist.name,
          ...(dist.aliases || []),
        ];

        result.push({
          code: dist.code,
          legacyCode: dist.legacyCodes?.[0],
          legacyCodes: dist.legacyCodes,
          name: dist.packName,
          divisionName: dist.name,
          unitKind: dist.unitKind,
          category: "region",
          categoryLabel: "地域词包",
          recommendedSlot: "mainKeywords",
          totalWordCount: dist.totalWordCount,
          description: dist.description,
          sampleKeywords: dist.sampleKeywords,
          regionPath: distPath,
          regionNodeIds: {
            provinceId: prov.id,
            cityId: cityOrDist.id,
            districtId: dist.id,
          },
          searchAliases: distAliases,
          ownAliases: dist.aliases,
          featuredInMention: dist.featuredInMention,
        });
      });
    });
  });

  return result;
}

export const REGION_KEYWORD_PACKS: KeywordPackItem[] = flattenRegionTreeToPacks(
  REGION_ADMINISTRATIVE_TREE
);

export const PRESET_KEYWORD_PACKS: KeywordPackItem[] = [
  ...REGION_KEYWORD_PACKS,
  ...NON_REGION_KEYWORD_PACKS,
];

// Fast O(1) lookup maps
const PACK_BY_LOWER_CODE = new Map<string, KeywordPackItem>();
const PACK_BY_NAME = new Map<string, KeywordPackItem>();

PRESET_KEYWORD_PACKS.forEach((pack) => {
  PACK_BY_LOWER_CODE.set(pack.code.toLowerCase(), pack);
  if (pack.legacyCode) {
    PACK_BY_LOWER_CODE.set(pack.legacyCode.toLowerCase(), pack);
  }
  (pack.legacyCodes || []).forEach((lc) => {
    if (!PACK_BY_LOWER_CODE.has(lc.toLowerCase())) {
      PACK_BY_LOWER_CODE.set(lc.toLowerCase(), pack);
    }
  });
  PACK_BY_NAME.set(pack.name, pack);
  if (pack.divisionName && !PACK_BY_NAME.has(pack.divisionName)) {
    PACK_BY_NAME.set(pack.divisionName, pack);
  }
});

/**
 * Finds a preset keyword pack by `@中文词包名`, `@省市区名`, raw中文名, or legacy `@CODE`.
 */
export function findKeywordPack(tokenOrCode: string): KeywordPackItem | undefined {
  if (!tokenOrCode) return undefined;
  const trimmed = tokenOrCode
    .trim()
    .replace(/^＠/, "@")
    .replace(/(?:\(\)|（）)$/, "");
  if (!trimmed) return undefined;

  const normalized = trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
  const byCodeOrLegacy = PACK_BY_LOWER_CODE.get(normalized.toLowerCase());
  if (byCodeOrLegacy) return byCodeOrLegacy;

  const cleanName = trimmed.replace(/^[@＠#]/, "");
  return PACK_BY_NAME.get(cleanName);
}

/**
 * Checks whether a tag string in a keyword array represents a Keyword Pack token.
 */
export function isKeywordPackToken(token: string): boolean {
  return !!findKeywordPack(token);
}

/**
 * Searches keyword packs across both administrative hierarchy paths and pack metadata.
 */
export function matchesKeywordPackSearch(pack: KeywordPackItem, rawQuery: string): boolean {
  const q = rawQuery.trim().replace(/^[@＠]/, "").toLowerCase();
  if (!q) return true;

  if (pack.name.toLowerCase().includes(q)) return true;
  if (pack.code.toLowerCase().includes(q)) return true;
  if (pack.divisionName && pack.divisionName.toLowerCase().includes(q)) return true;
  if (pack.categoryLabel.toLowerCase().includes(q)) return true;
  if (pack.regionPath && pack.regionPath.some((seg) => seg.toLowerCase().includes(q))) {
    return true;
  }
  if (pack.searchAliases && pack.searchAliases.some((a) => a.toLowerCase().includes(q))) {
    return true;
  }
  if (pack.sampleKeywords.some((kw) => kw.toLowerCase().includes(q))) {
    return true;
  }
  return false;
}

function stripMentionAdminSuffix(name: string): string {
  return name.replace(
    /(维吾尔自治区|壮族自治区|回族自治区|特别行政区|自治区|自治州|自治县|省|市|地区|盟|新区|区|县|旗)$/g,
    ""
  );
}

/**
 * 专为 `@` 快捷联想设计的地域词包「本级行政区划」精准匹配算法：
 * - 严格匹配当前节点自身区划名称、去后缀核心名、本级简称别名；
 * - 仅当查询词同时包含本级核心名时才允许跨级连写消歧（如 `@北京朝阳`、`@西安市雁塔区`），
 *   绝不因为输入了父级省/市名（如 `@陕西`、`@西安`）而连带刷出下辖几十上百个子级区县。
 */
function matchRegionPackOwnDivisionForMention(
  pack: KeywordPackItem,
  rawQuery: string
): { matched: boolean; rank: number } {
  const coreQ = rawQuery
    .trim()
    .replace(/^[@＠]+/, "")
    .replace(/(地域词包|全域词包|词包)$/g, "")
    .trim()
    .toLowerCase();

  if (!coreQ || coreQ === "地域") {
    return { matched: false, rank: 99 };
  }

  const divFull = (pack.divisionName || pack.name).toLowerCase();
  const divBare = stripMentionAdminSuffix(divFull);
  const ownAliases = (pack.ownAliases || []).map((a) => a.toLowerCase());

  // Rank 0: 本级区划全称、去后缀核心名或本级简称精确一致（如 `@西安`、`@西安市`、`@秦`）
  if (
    divFull === coreQ ||
    (divBare.length >= 1 && divBare === coreQ) ||
    ownAliases.some((a) => a === coreQ)
  ) {
    return { matched: true, rank: 0 };
  }

  // Rank 1: 本级区划全称、核心名或本级简称前缀命中
  if (
    divFull.startsWith(coreQ) ||
    (divBare.length >= 2 && divBare.startsWith(coreQ)) ||
    ownAliases.some((a) => a.startsWith(coreQ))
  ) {
    return { matched: true, rank: 1 };
  }

  // Rank 2: 本级区划名称或本级简称包含命中
  if (divFull.includes(coreQ) || ownAliases.some((a) => a.includes(coreQ))) {
    return { matched: true, rank: 2 };
  }

  // Rank 3: 跨级路径连写消歧（如 `@北京朝阳`、`@西安雁塔`、`@北京市朝阳区地域词包`）
  // 必须确保查询词中包含当前节点的本级核心名（防止搜父级省/市名时连带命中下辖子级）
  const compactQ = coreQ.replace(/[\s/·,，、\-]+/g, "");
  if (divBare.length >= 2 && compactQ.includes(divBare)) {
    const pathSegs = (pack.regionPath || []).map((s) => s.toLowerCase());
    const fullPathCompact = pathSegs.join("");
    const barePathCompact = pathSegs.map(stripMentionAdminSuffix).join("");
    const mixedPathCompact =
      pathSegs.slice(0, -1).map(stripMentionAdminSuffix).join("") + divFull;
    const cityDistCompact =
      pathSegs.length >= 2 ? pathSegs.slice(-2).join("") : fullPathCompact;
    const cityBareDistCompact =
      pathSegs.length >= 2
        ? stripMentionAdminSuffix(pathSegs[pathSegs.length - 2]) + divFull
        : fullPathCompact;

    if (
      fullPathCompact.includes(compactQ) ||
      barePathCompact.includes(compactQ) ||
      mixedPathCompact.includes(compactQ) ||
      cityDistCompact.includes(compactQ) ||
      cityBareDistCompact.includes(compactQ) ||
      pack.name.toLowerCase().includes(compactQ)
    ) {
      return { matched: true, rank: 3 };
    }
  }

  return { matched: false, rank: 99 };
}

function matchGeneralPackForMention(
  pack: KeywordPackItem,
  qLower: string
): { matched: boolean; rank: number } {
  const coreName = pack.name.replace(/词包$/g, "").toLowerCase();
  const fullName = pack.name.toLowerCase();

  if (fullName === qLower || coreName === qLower) {
    return { matched: true, rank: 0 };
  }
  if (fullName.startsWith(qLower) || coreName.startsWith(qLower)) {
    return { matched: true, rank: 1 };
  }
  if (
    fullName.includes(qLower) ||
    pack.code.toLowerCase().includes(qLower) ||
    pack.categoryLabel.toLowerCase().includes(qLower)
  ) {
    return { matched: true, rank: 2 };
  }
  if (pack.sampleKeywords.some((kw) => kw.toLowerCase().includes(qLower))) {
    return { matched: true, rank: 3 };
  }
  return { matched: false, rank: 99 };
}

/**
 * Filters & orders preset keyword packs for `@` autocomplete dropdown:
 * - Bare `@` (empty query): returns ONLY the 4 general non-region categories (`entity`, `event`, `minority`, `exclude`),
 *   keeping the regional hierarchy strictly inside the 3-column cascade tree.
 * - Non-empty `@query` (e.g. `@西安`, `@朝阳`, `@安全`): matches general packs + strictly self-level administrative divisions
 *   (capped at top 8 regional hits with full province/city/district disambiguation, never flooding subordinate districts).
 */
export function filterKeywordPacksForMention(
  query: string,
  preferredSlot?: KeywordSlotType
): KeywordPackItem[] {
  const q = query.trim().replace(/^[@＠]+/, "").toLowerCase();

  const slotCategoryPriority: Record<KeywordSlotType, KeywordPackCategory[]> = {
    mainKeywords: ["region", "entity", "event", "minority", "exclude"],
    subKeywords: ["entity", "event", "region", "minority", "exclude"],
    secondaryKeywords: ["event", "entity", "minority", "region", "exclude"],
    ignoreKeywords: ["exclude", "event", "entity", "region", "minority"],
    excludeKeywords: ["exclude", "event", "entity", "region", "minority"],
  };

  const priorityOrder = preferredSlot
    ? slotCategoryPriority[preferredSlot]
    : ["region", "entity", "event", "exclude", "minority"];

  // 1. 空 `@`：仅展示四类通用业务词包，不混排零散省市区
  if (!q) {
    return [...NON_REGION_KEYWORD_PACKS].sort((a, b) => {
      const idxA = priorityOrder.indexOf(a.category);
      const idxB = priorityOrder.indexOf(b.category);
      return idxA - idxB;
    });
  }

  // 2. 非空 `@查询词`：通用词包匹配 + 地域本级区划精准匹配（最多精选前 8 条地域词包防刷屏）
  const generalHits = NON_REGION_KEYWORD_PACKS.map((pack) => ({
    pack,
    ...matchGeneralPackForMention(pack, q),
  })).filter((item) => item.matched);

  const regionHits = REGION_KEYWORD_PACKS.map((pack) => ({
    pack,
    ...matchRegionPackOwnDivisionForMention(pack, q),
  }))
    .filter((item) => item.matched)
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      const aDepth = a.pack.regionPath?.length ?? 99;
      const bDepth = b.pack.regionPath?.length ?? 99;
      return aDepth - bDepth;
    })
    .slice(0, 8);

  return [...generalHits, ...regionHits]
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      const idxA = priorityOrder.indexOf(a.pack.category);
      const idxB = priorityOrder.indexOf(b.pack.category);
      if (idxA !== idxB) return idxA - idxB;
      if (a.pack.category === "region" && b.pack.category === "region") {
        const aDepth = a.pack.regionPath?.length ?? 99;
        const bDepth = b.pack.regionPath?.length ?? 99;
        return aDepth - bDepth;
      }
      return 0;
    })
    .map((item) => item.pack);
}
