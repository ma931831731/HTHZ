import { useState, useEffect, useCallback } from "react";

export type SmartClassificationDimension = "units" | "regions" | "categories";

export interface SmartClassificationTag {
  id: string;
  name: string;
  /** 可选：AI 语义判别别名或辅助提示词（顿号/逗号分隔） */
  aliases?: string;
}

export interface SmartClassificationScheme {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  isSystemPreset?: boolean;
  /** 涉事单位标签列表 */
  units: SmartClassificationTag[];
  /** 涉事区域标签列表 */
  regions: SmartClassificationTag[];
  /** 涉事分类标签列表 */
  categories: SmartClassificationTag[];
  updatedBy: string;
  updatedAt: string;
}

/** 绑定 AI 智能分类方案的最大去重后净数据量上限：100,000 条 */
export const SMART_CLASSIFICATION_MAX_VOLUME = 100000;

export const SMART_CLASSIFICATION_STORAGE_KEY =
  "diting_smart_classification_schemes_v1";
export const SMART_CLASSIFICATION_UPDATED_EVENT =
  "diting:smart-classification-updated";

export const QUICK_REGION_OPTIONS: {
  group: string;
  regions: { name: string; aliases: string }[];
}[] = [
  {
    group: "陕西省各地市",
    regions: [
      { name: "西安市", aliases: "西安、长安、曲江、高新、西咸新区" },
      { name: "咸阳市", aliases: "咸阳、秦都、渭城、兴平" },
      { name: "宝鸡市", aliases: "宝鸡、渭滨、金台、陈仓、眉县" },
      { name: "渭南市", aliases: "渭南、临渭、华州、韩城、华阴" },
      { name: "延安市", aliases: "延安、宝塔区、安塞、洛川" },
      { name: "榆林市", aliases: "榆林、榆阳、神木、府谷、靖边" },
      { name: "汉中市", aliases: "汉中、汉台、南郑、城固、勉县" },
      { name: "安康市", aliases: "安康、汉滨、旬阳、平利" },
      { name: "商洛市", aliases: "商洛、商州、洛南、丹凤、柞水" },
      { name: "铜川市", aliases: "铜川、耀州、王益、印台" },
      { name: "杨凌示范区", aliases: "杨凌、杨陵" },
      { name: "省直属", aliases: "省级、全省、省直机关" },
    ],
  },
  {
    group: "西安重点区县 / 开发区",
    regions: [
      { name: "雁塔区", aliases: "雁塔、小寨" },
      { name: "碑林区", aliases: "碑林、南稍门" },
      { name: "莲湖区", aliases: "莲湖、北院门" },
      { name: "新城区", aliases: "新城、解放路" },
      { name: "未央区", aliases: "未央、经开、凤城" },
      { name: "长安区", aliases: "长安、大学城" },
      { name: "高新区", aliases: "西安高新、软件新城" },
      { name: "曲江新区", aliases: "曲江、大雁塔、大唐不夜城" },
      { name: "西咸新区", aliases: "西咸、沣东、沣西、秦汉、空港、泾河" },
    ],
  },
];

export const INITIAL_SMART_CLASSIFICATION_SCHEMES: SmartClassificationScheme[] =
  [
    {
      id: "sc-gov-general",
      name: "政务民生通用分类方案",
      description:
        "适用于全省常态化政务舆情与民生问政综合分析，覆盖常见职能厅局、省内地市及高频民生诉求领域。",
      enabled: true,
      isSystemPreset: true,
      units: [
        { id: "u-1", name: "省发改委", aliases: "发改委、物价局、重大项目办" },
        {
          id: "u-2",
          name: "市生态环境局",
          aliases: "环保局、生态局、环境监察大队",
        },
        {
          id: "u-3",
          name: "市住建局",
          aliases: "住建局、建委、城建局、房管局",
        },
        {
          id: "u-4",
          name: "市政公用局",
          aliases: "市政局、城管局、热力公司、供水集团",
        },
        {
          id: "u-5",
          name: "市场监管总局",
          aliases: "市场监管局、工商局、食药监、12315",
        },
        {
          id: "u-6",
          name: "市交警支队",
          aliases: "交警大队、车管所、交通管理支队",
        },
        { id: "u-7", name: "省文旅厅", aliases: "文旅局、文化旅游厅" },
      ],
      regions: [
        { id: "r-1", name: "陕西·西安", aliases: "西安市、长安、曲江、高新" },
        { id: "r-2", name: "陕西·咸阳", aliases: "咸阳市、秦都、渭城" },
        { id: "r-3", name: "陕西·宝鸡", aliases: "宝鸡市、渭滨、金台" },
        { id: "r-4", name: "陕西·延安", aliases: "延安市、宝塔区" },
        { id: "r-5", name: "陕西·渭南", aliases: "渭南市、临渭、华阴" },
        { id: "r-6", name: "山西·太原", aliases: "太原市、晋源、迎泽" },
        { id: "r-7", name: "北京", aliases: "北京市、部委驻地" },
      ],
      categories: [
        { id: "c-1", name: "政务要闻", aliases: "政策发布、重点工程、政务公开" },
        { id: "c-2", name: "民生诉求", aliases: "噪音扰民、物业纠纷、便民服务" },
        { id: "c-3", name: "市政供暖", aliases: "集中供热、暖气不热、管网改造" },
        { id: "c-4", name: "文化旅游", aliases: "景区客流、非遗展演、文旅推介" },
        { id: "c-5", name: "市场监管", aliases: "食品安全、消费维权、价格监管" },
        { id: "c-6", name: "交通出行", aliases: "道路拥堵、公交地铁、违章执法" },
      ],
      updatedBy: "罗啸",
      updatedAt: "2026-10-21 15:20:00",
    },
    {
      id: "sc-culture-tourism",
      name: "文旅行业舆情分类方案",
      description:
        "针对假日旅游高峰、重点景区口碑监测及文旅消费维权场景构建的三维分类体系。",
      enabled: true,
      isSystemPreset: true,
      units: [
        { id: "ct-u1", name: "省文旅厅", aliases: "文化旅游厅、省旅游局" },
        { id: "ct-u2", name: "市文旅局", aliases: "市文化旅游局、旅游执法队" },
        {
          id: "ct-u3",
          name: "曲江新区管委会",
          aliases: "曲江管委会、曲江文旅",
        },
        {
          id: "ct-u4",
          name: "重点景区管委会",
          aliases: "兵马俑、华山景区、延安革命纪念地、城墙景区",
        },
        { id: "ct-u5", name: "市交通运输局", aliases: "运管处、出租车管理处" },
        { id: "ct-u6", name: "市市场监管局", aliases: "景区工商所、物价稽查" },
      ],
      regions: [
        { id: "ct-r1", name: "陕西·西安", aliases: "西安、曲江、临潼、钟楼" },
        { id: "ct-r2", name: "陕西·延安", aliases: "延安、宝塔山、壶口瀑布" },
        { id: "ct-r3", name: "陕西·渭南", aliases: "渭南、华阴、华山" },
        { id: "ct-r4", name: "陕西·榆林", aliases: "榆林、波浪谷、统万城" },
        { id: "ct-r5", name: "陕西·汉中", aliases: "汉中、龙头山、留坝" },
        { id: "ct-r6", name: "陕西·安康", aliases: "安康、瀛湖、石泉" },
      ],
      categories: [
        { id: "ct-c1", name: "文化旅游", aliases: "文旅演艺、城市夜游、非遗" },
        { id: "ct-c2", name: "票务与预约", aliases: "黄牛倒票、预约难、退票" },
        { id: "ct-c3", name: "景区服务与秩序", aliases: "排队拥挤、摆渡车、导游" },
        { id: "ct-c4", name: "餐饮住宿物价", aliases: "民宿涨价、海鲜宰客、美食" },
        { id: "ct-c5", name: "文旅交通接驳", aliases: "高铁接驳、景区停车、黑车" },
      ],
      updatedBy: "张宇",
      updatedAt: "2026-10-19 10:45:00",
    },
    {
      id: "sc-eco-safety",
      name: "生态环保与公共安全方案",
      description:
        "聚焦秦岭生态保护、大气与水环境治理、夜间施工噪音及市政安全生产隐患专项归类。",
      enabled: true,
      isSystemPreset: false,
      units: [
        { id: "es-u1", name: "省生态环境厅", aliases: "环保督察组、省环保厅" },
        { id: "es-u2", name: "市生态环境局", aliases: "市环保局、环境监测站" },
        { id: "es-u3", name: "秦岭生态保护局", aliases: "秦保局、林政稽查" },
        { id: "es-u4", name: "市应急管理局", aliases: "安监局、防汛办" },
        { id: "es-u5", name: "市水务局", aliases: "河长办、水利局、排水处" },
      ],
      regions: [
        { id: "es-r1", name: "陕西·西安", aliases: "西安、秦岭北麓、长安区" },
        { id: "es-r2", name: "陕西·商洛", aliases: "商洛、柞水、镇安" },
        { id: "es-r3", name: "陕西·宝鸡", aliases: "宝鸡、太白县、秦岭段" },
        { id: "es-r4", name: "陕西·汉中", aliases: "汉中、佛坪、洋县" },
        { id: "es-r5", name: "陕西·安康", aliases: "安康、宁陕、汉江流域" },
      ],
      categories: [
        { id: "es-c1", name: "生态环保", aliases: "秦岭违建、植被修复、水源保护" },
        { id: "es-c2", name: "施工噪音与扬尘", aliases: "夜间施工、渣土车、工地噪音" },
        { id: "es-c3", name: "大气与水质监测", aliases: "雾霾、异味排放、污水直排" },
        { id: "es-c4", name: "防汛与地质安全", aliases: "滑坡预警、河道泄洪、积水" },
      ],
      updatedBy: "李敏",
      updatedAt: "2026-10-18 09:15:00",
    },
  ];

export function loadSmartClassificationSchemes(): SmartClassificationScheme[] {
  try {
    const raw = localStorage.getItem(SMART_CLASSIFICATION_STORAGE_KEY);
    if (!raw) return INITIAL_SMART_CLASSIFICATION_SCHEMES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_SMART_CLASSIFICATION_SCHEMES;
    }
    return parsed;
  } catch {
    return INITIAL_SMART_CLASSIFICATION_SCHEMES;
  }
}

export function saveSmartClassificationSchemes(
  schemes: SmartClassificationScheme[]
): void {
  try {
    localStorage.setItem(
      SMART_CLASSIFICATION_STORAGE_KEY,
      JSON.stringify(schemes)
    );
    window.dispatchEvent(new CustomEvent(SMART_CLASSIFICATION_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getSmartClassificationSchemeById(
  id?: string | null
): SmartClassificationScheme | undefined {
  if (!id) return undefined;
  const all = loadSmartClassificationSchemes();
  return all.find((s) => s.id === id);
}

export function useSmartClassificationSchemes() {
  const [schemes, setSchemes] = useState<SmartClassificationScheme[]>(() =>
    loadSmartClassificationSchemes()
  );

  useEffect(() => {
    const handleSync = () => {
      setSchemes(loadSmartClassificationSchemes());
    };
    window.addEventListener(SMART_CLASSIFICATION_UPDATED_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(
        SMART_CLASSIFICATION_UPDATED_EVENT,
        handleSync
      );
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const updateAllSchemes = useCallback(
    (
      updater:
        | SmartClassificationScheme[]
        | ((prev: SmartClassificationScheme[]) => SmartClassificationScheme[])
    ) => {
      setSchemes((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        saveSmartClassificationSchemes(next);
        return next;
      });
    },
    []
  );

  return {
    schemes,
    enabledSchemes: schemes.filter((s) => s.enabled),
    updateAllSchemes,
  };
}

export interface ClassificationStatRow {
  tagId: string;
  tagName: string;
  aliases?: string;
  isFallback?: boolean;
  total: number;
  ratioPercent: string;
  posCount: number;
  neuCount: number;
  negCount: number;
  posPercent: string;
  neuPercent: string;
  negPercent: string;
}

/**
 * 根据绑定的智能分类方案与任务总净数据量，生成单主标签归类统计（各标签 + 未归类之和 === 100% totalVolume）
 */
export function buildClassificationDimensionStats(
  scheme: SmartClassificationScheme,
  dimension: SmartClassificationDimension,
  totalVolume: number
): ClassificationStatRow[] {
  const safeTotal = Math.max(100, totalVolume || 50000);
  const tags = scheme[dimension] || [];

  if (tags.length === 0) {
    const pos = Math.round(safeTotal * 0.52);
    const neu = Math.round(safeTotal * 0.34);
    const neg = Math.max(0, safeTotal - pos - neu);
    return [
      {
        tagId: "fallback-other",
        tagName: "其他 / 未归类",
        isFallback: true,
        total: safeTotal,
        ratioPercent: "100.0",
        posCount: pos,
        neuCount: neu,
        negCount: neg,
        posPercent: "52.0",
        neuPercent: "34.0",
        negPercent: "14.0",
      },
    ];
  }

  // 为保证单主标签 100% 闭合，预留约 6.5% 作为“其他/未匹配”，其余按衰减权重分配给方案内各标签
  const fallbackRatio = 0.064;
  const classifyPool = Math.round(safeTotal * (1 - fallbackRatio));
  const fallbackTotal = Math.max(0, safeTotal - classifyPool);

  const rawWeights = tags.map((t, idx) => {
    const charCodeSum = t.name
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const jitter = ((charCodeSum % 17) - 8) * 0.012;
    return Math.max(0.25, Math.pow(0.82, idx) + jitter);
  });
  const weightSum = rawWeights.reduce((a, b) => a + b, 0) || 1;

  let allocated = 0;
  const rows: ClassificationStatRow[] = tags.map((tag, idx) => {
    const isLast = idx === tags.length - 1;
    const count = isLast
      ? Math.max(1, classifyPool - allocated)
      : Math.max(1, Math.round((classifyPool * rawWeights[idx]) / weightSum));
    allocated += count;

    // 情感分布：根据标签名稳定生成正/中/负比例
    const seed =
      tag.name.charCodeAt(0) + (tag.name.charCodeAt(tag.name.length - 1) || 0);
    const negRate = Math.min(0.28, Math.max(0.08, ((seed % 19) + 8) / 100));
    const posRate = Math.min(0.64, Math.max(0.38, 0.56 - (idx % 4) * 0.03));
    const posCount = Math.round(count * posRate);
    const negCount = Math.round(count * negRate);
    const neuCount = Math.max(0, count - posCount - negCount);

    return {
      tagId: tag.id,
      tagName: tag.name,
      aliases: tag.aliases,
      total: count,
      ratioPercent: ((count / safeTotal) * 100).toFixed(1),
      posCount,
      neuCount,
      negCount,
      posPercent: ((posCount / count) * 100).toFixed(1),
      neuPercent: ((neuCount / count) * 100).toFixed(1),
      negPercent: ((negCount / count) * 100).toFixed(1),
    };
  });

  // 按命中数据量降序排列
  rows.sort((a, b) => b.total - a.total);

  // 追加“其他 / 未归类”兜底行，确保总和 === 100%
  const fbPos = Math.round(fallbackTotal * 0.48);
  const fbNeg = Math.round(fallbackTotal * 0.11);
  const fbNeu = Math.max(0, fallbackTotal - fbPos - fbNeg);

  rows.push({
    tagId: "fallback-other",
    tagName: "其他 / 未归类",
    aliases: "未命中当前方案已配置标签的其余舆情数据",
    isFallback: true,
    total: fallbackTotal,
    ratioPercent: ((fallbackTotal / safeTotal) * 100).toFixed(1),
    posCount: fbPos,
    neuCount: fbNeu,
    negCount: fbNeg,
    posPercent:
      fallbackTotal > 0 ? ((fbPos / fallbackTotal) * 100).toFixed(1) : "48.0",
    neuPercent:
      fallbackTotal > 0 ? ((fbNeu / fallbackTotal) * 100).toFixed(1) : "41.0",
    negPercent:
      fallbackTotal > 0 ? ((fbNeg / fallbackTotal) * 100).toFixed(1) : "11.0",
  });

  return rows;
}
