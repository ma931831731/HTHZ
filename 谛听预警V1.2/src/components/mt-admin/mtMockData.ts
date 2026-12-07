export type MtBusinessAppName =
  | "谛听预警 V8"
  | "谛听预警 H5"
  | "舆情工单系统"
  | "热榜智能研判"
  | "全球眼情报系统";

export interface MtTopicCreationParams {
  appId: string;
  orgId: string;
  keywords: string[];
  topicKeywords: string[];
  excludeKeywords: string[];
  excludePlatforms: string[];
  startTime: string;
  endTime: string;
  enableDataFission: boolean;
  enableFirstRelease: boolean;
  enableTrendAnalysis: boolean;
  enableMediaAnalysis: boolean;
  enableSentimentAndOpinion: boolean;
  enableAiReport: boolean;
  commentLimit: number;
  exportLimit: number;
}

export interface MtExecutionTask {
  id: string;
  moduleName: string;
  triggerParam: string;
  paramKey:
    | "keywords"
    | "enableDataFission"
    | "enableFirstRelease"
    | "enableTrendAnalysis"
    | "enableMediaAnalysis"
    | "enableSentimentAndOpinion"
    | "enableAiReport";
  startTime: string;
  endTime: string;
  durationSeconds: number;
  status: "已完成" | "执行中" | "失败" | "已跳过";
  processedCount: number;
}

export interface MtTopicItem {
  id: string;
  name: string;
  org: string;
  orgId: string;
  appSystem: MtBusinessAppName;
  startTime: string;
  endTime: string;
  status: "深度更新中" | "已完成" | "已关闭" | "排队中";
  source: "工单" | "客户端" | "PC端" | "热榜";
  creatorType: "MT创建" | "客户自建";
  creatorName: string;
  creatorDept: string;
  operator: string;
  operateTime: string;
  dataCount: number;
  keywords: string[];
  excludeKeywords: string[];
  excludePlatforms: string[];
  orgEditable: boolean;
  dataFission: boolean;
  scheduledSummary: boolean;
  creationParams: MtTopicCreationParams;
  executionTasks: MtExecutionTask[];
  isRecycled?: boolean;
}

export interface MtBusinessAppRecord {
  id: string;
  appCode: string;
  appName: MtBusinessAppName;
  terminal: "PC Web" | "移动 H5" | "后台服务";
  connectedOrgs: number;
  totalTopics: number;
  todayTopics: number;
  owner: string;
  status: "正常接入" | "维护中";
  apiVersion: string;
}

export interface MtSystemParam {
  id: string;
  name: string;
  code: string;
  value: string;
  unit: string;
  usage: string;
  readonly?: boolean;
}

export interface MtFirstReleaseItem {
  id: string;
  time: string;
  platform: string;
  category: string;
  author: string;
  title: string;
}

export interface MtTopicArticle {
  id: string;
  title: string;
  snippet: string;
  tonal: "正" | "中" | "负";
  isOriginal: boolean;
  platformCategory: string;
  platform: string;
  mediaAttribute: "政务发布" | "新闻媒体" | "商业媒体" | "其他";
  mediaLevel: "中央级" | "部委级" | "省级" | "地市级" | "区县级" | "乡镇级";
  author: string;
  publishTime: string;
  status: "未删除" | "已删除" | "未知";
  isFission: boolean;
}

export interface MtOrgTemplate {
  id: string;
  orgId: string;
  orgName: string;
  appSystem: MtBusinessAppName;
  templateName: string;
  topicLimit: number;
  runningLimit: number;
  fissionEnabled: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface MtWorkOrder {
  id: string;
  orderNo: string;
  topicName: string;
  org: string;
  applicant: string;
  status: "待处理" | "处理中" | "已完成" | "已驳回";
  priority: "紧急" | "高" | "普通";
  createdAt: string;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "-";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}秒`;
  return `${mins}分${secs.toString().padStart(2, "0")}秒`;
}

export function buildDefaultExecutionTasks(
  baseTime: string,
  params: MtTopicCreationParams,
  dataCount: number,
  isRunning = false
): MtExecutionTask[] {
  const datePart = baseTime.slice(0, 10) || "2026-12-02";
  return [
    {
      id: "task-1",
      moduleName: "全网历史数据初筛与去重",
      triggerParam: `keywords(${params.keywords.length}组) + ${params.startTime.slice(0, 10)}~${params.endTime.slice(0, 10)}`,
      paramKey: "keywords",
      startTime: `${datePart} 15:01:02`,
      endTime: `${datePart} 15:01:48`,
      durationSeconds: 46,
      status: "已完成",
      processedCount: Math.max(dataCount, 128),
    },
    {
      id: "task-2",
      moduleName: "数据裂变扩散采集",
      triggerParam: `enableDataFission = ${params.enableDataFission}`,
      paramKey: "enableDataFission",
      startTime: params.enableDataFission ? `${datePart} 15:01:49` : "-",
      endTime: params.enableDataFission ? `${datePart} 15:03:12` : "-",
      durationSeconds: params.enableDataFission ? 83 : 0,
      status: params.enableDataFission ? "已完成" : "已跳过",
      processedCount: params.enableDataFission ? Math.round(dataCount * 0.42) : 0,
    },
    {
      id: "task-3",
      moduleName: "媒体首发溯源定位",
      triggerParam: `enableFirstRelease = ${params.enableFirstRelease}`,
      paramKey: "enableFirstRelease",
      startTime: params.enableFirstRelease ? `${datePart} 15:03:13` : "-",
      endTime: params.enableFirstRelease ? `${datePart} 15:03:55` : "-",
      durationSeconds: params.enableFirstRelease ? 42 : 0,
      status: params.enableFirstRelease ? "已完成" : "已跳过",
      processedCount: params.enableFirstRelease ? 7 : 0,
    },
    {
      id: "task-4",
      moduleName: "事件趋势（全量/增量）建模",
      triggerParam: `enableTrendAnalysis = ${params.enableTrendAnalysis}`,
      paramKey: "enableTrendAnalysis",
      startTime: params.enableTrendAnalysis ? `${datePart} 15:03:56` : "-",
      endTime: params.enableTrendAnalysis ? `${datePart} 15:04:30` : "-",
      durationSeconds: params.enableTrendAnalysis ? 34 : 0,
      status: params.enableTrendAnalysis ? "已完成" : "已跳过",
      processedCount: params.enableTrendAnalysis ? dataCount : 0,
    },
    {
      id: "task-5",
      moduleName: "媒体矩阵与全网热榜分布",
      triggerParam: `enableMediaAnalysis = ${params.enableMediaAnalysis}`,
      paramKey: "enableMediaAnalysis",
      startTime: params.enableMediaAnalysis ? `${datePart} 15:04:31` : "-",
      endTime: params.enableMediaAnalysis ? `${datePart} 15:05:19` : "-",
      durationSeconds: params.enableMediaAnalysis ? 48 : 0,
      status: params.enableMediaAnalysis ? "已完成" : "已跳过",
      processedCount: params.enableMediaAnalysis ? 53 : 0,
    },
    {
      id: "task-6",
      moduleName: "网民评论采集与情感聚类",
      triggerParam: `enableSentimentAndOpinion = ${params.enableSentimentAndOpinion} (上限 ${params.commentLimit})`,
      paramKey: "enableSentimentAndOpinion",
      startTime: params.enableSentimentAndOpinion ? `${datePart} 15:05:20` : "-",
      endTime: !params.enableSentimentAndOpinion
        ? "-"
        : isRunning
          ? "执行中..."
          : `${datePart} 15:07:38`,
      durationSeconds: !params.enableSentimentAndOpinion ? 0 : isRunning ? 64 : 138,
      status: !params.enableSentimentAndOpinion
        ? "已跳过"
        : isRunning
          ? "执行中"
          : "已完成",
      processedCount: params.enableSentimentAndOpinion ? 328 : 0,
    },
    {
      id: "task-7",
      moduleName: "AI 事件概述与观点研判",
      triggerParam: `enableAiReport = ${params.enableAiReport}`,
      paramKey: "enableAiReport",
      startTime: params.enableAiReport ? `${datePart} 15:07:39` : "-",
      endTime: !params.enableAiReport
        ? "-"
        : isRunning
          ? "排队等待"
          : `${datePart} 15:08:25`,
      durationSeconds: !params.enableAiReport ? 0 : isRunning ? 0 : 46,
      status: !params.enableAiReport
        ? "已跳过"
        : isRunning
          ? "执行中"
          : "已完成",
      processedCount: params.enableAiReport ? 1 : 0,
    },
  ];
}

export const MT_BUSINESS_APPS: MtBusinessAppRecord[] = [
  {
    id: "app-1",
    appCode: "APP_DITING_V8_PC",
    appName: "谛听预警 V8",
    terminal: "PC Web",
    connectedOrgs: 186,
    totalTopics: 142680,
    todayTopics: 312,
    owner: "马言言",
    status: "正常接入",
    apiVersion: "v2.4",
  },
  {
    id: "app-2",
    appCode: "APP_DITING_H5",
    appName: "谛听预警 H5",
    terminal: "移动 H5",
    connectedOrgs: 142,
    totalTopics: 54920,
    todayTopics: 128,
    owner: "马言言",
    status: "正常接入",
    apiVersion: "v2.4",
  },
  {
    id: "app-3",
    appCode: "APP_WORKORDER_SYS",
    appName: "舆情工单系统",
    terminal: "后台服务",
    connectedOrgs: 94,
    totalTopics: 48210,
    todayTopics: 86,
    owner: "苏璇",
    status: "正常接入",
    apiVersion: "v2.1",
  },
  {
    id: "app-4",
    appCode: "APP_HOTRANK_AI",
    appName: "热榜智能研判",
    terminal: "后台服务",
    connectedOrgs: 32,
    totalTopics: 19840,
    todayTopics: 64,
    owner: "杨少欢",
    status: "正常接入",
    apiVersion: "v3.0",
  },
  {
    id: "app-5",
    appCode: "APP_GLOBAL_EYE",
    appName: "全球眼情报系统",
    terminal: "PC Web",
    connectedOrgs: 28,
    totalTopics: 11130,
    todayTopics: 19,
    owner: "汪艳琼",
    status: "正常接入",
    apiVersion: "v2.2",
  },
];

function createTopic(
  raw: Omit<MtTopicItem, "creationParams" | "executionTasks"> & {
    topicKeywords?: string[];
    enableSentimentAndOpinion?: boolean;
    enableAiReport?: boolean;
  }
): MtTopicItem {
  const appCodeMap: Record<MtBusinessAppName, string> = {
    "谛听预警 V8": "APP_DITING_V8_PC",
    "谛听预警 H5": "APP_DITING_H5",
    "舆情工单系统": "APP_WORKORDER_SYS",
    "热榜智能研判": "APP_HOTRANK_AI",
    "全球眼情报系统": "APP_GLOBAL_EYE",
  };
  const creationParams: MtTopicCreationParams = {
    appId: appCodeMap[raw.appSystem],
    orgId: raw.orgId,
    keywords: raw.keywords,
    topicKeywords: raw.topicKeywords || [],
    excludeKeywords: raw.excludeKeywords,
    excludePlatforms: raw.excludePlatforms,
    startTime: raw.startTime,
    endTime: raw.endTime,
    enableDataFission: raw.dataFission,
    enableFirstRelease: true,
    enableTrendAnalysis: true,
    enableMediaAnalysis: true,
    enableSentimentAndOpinion: raw.enableSentimentAndOpinion ?? true,
    enableAiReport: raw.enableAiReport ?? true,
    commentLimit: 10000,
    exportLimit: 100000,
  };
  return {
    ...raw,
    creationParams,
    executionTasks: buildDefaultExecutionTasks(
      raw.operateTime,
      creationParams,
      raw.dataCount,
      raw.status === "深度更新中"
    ),
  };
}

export const INITIAL_MT_TOPICS: MtTopicItem[] = [
  createTopic({
    id: "mt-t-0",
    name: "小女孩肖像画险被当废品卖掉",
    org: "中共信阳市委网络安全和信息化委员会办公室",
    orgId: "ORG_XY_CAC_012",
    appSystem: "谛听预警 V8",
    startTime: "2026-11-17 00:00:00",
    endTime: "2026-12-05 00:00:00",
    status: "深度更新中",
    source: "PC端",
    creatorType: "客户自建",
    creatorName: "张建国",
    creatorDept: "信阳市委网信办 · 舆情科",
    operator: "马言言",
    operateTime: "2026-12-02 15:09:49",
    dataCount: 1459,
    keywords: ["小女孩 肖像画 废品", "河南 画室 画像 捡回"],
    topicKeywords: ["小女孩肖像画险被当废品卖掉"],
    excludeKeywords: ["拍卖", "明星"],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: true,
    scheduledSummary: false,
  }),
  createTopic({
    id: "mt-t-1",
    name: "jw中国医科大学",
    org: "中国医科大学",
    orgId: "ORG_CMU_089",
    appSystem: "舆情工单系统",
    startTime: "2026-11-02 00:00:00",
    endTime: "2026-12-02 00:00:00",
    status: "深度更新中",
    source: "工单",
    creatorType: "MT创建",
    creatorName: "苏璇",
    creatorDept: "康奈网络 · 工单运营部",
    operator: "苏璇",
    operateTime: "2026-12-02 14:59:30",
    dataCount: 0,
    keywords: ["中国医科大学 教务"],
    excludeKeywords: [],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: true,
    scheduledSummary: false,
  }),
  createTopic({
    id: "mt-t-2",
    name: "高速司机搬铁架",
    org: "中共信阳市委网络安全和信息化委员会办公室",
    orgId: "ORG_XY_CAC_012",
    appSystem: "谛听预警 H5",
    startTime: "2026-06-05 00:00:00",
    endTime: "2026-12-05 00:00:00",
    status: "深度更新中",
    source: "客户端",
    creatorType: "客户自建",
    creatorName: "李志强",
    creatorDept: "信阳市委网信办 · 移动值班",
    operator: "郭树祺",
    operateTime: "2026-12-02 14:58:27",
    dataCount: 4979,
    keywords: ["高速 司机 搬铁架", "信阳 高速 障碍物"],
    topicKeywords: ["高速正能量", "司机徒手搬铁架"],
    excludeKeywords: ["广告"],
    excludePlatforms: [],
    orgEditable: true,
    dataFission: true,
    scheduledSummary: false,
  }),
  createTopic({
    id: "mt-t-3",
    name: "溯源6",
    org: "北京市公安局东城分局",
    orgId: "ORG_BJ_DCGA_003",
    appSystem: "谛听预警 V8",
    startTime: "2026-11-01 00:00:00",
    endTime: "2026-12-01 00:00:00",
    status: "深度更新中",
    source: "PC端",
    creatorType: "客户自建",
    creatorName: "王琳娜",
    creatorDept: "东城分局 · 指挥中心",
    operator: "王琳娜",
    operateTime: "2026-12-02 14:57:18",
    dataCount: 93,
    keywords: ["东城 溯源 专项"],
    excludeKeywords: [],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: true,
    scheduledSummary: false,
  }),
  createTopic({
    id: "mt-t-4",
    name: "省安办督办虫草垭口车祸",
    org: "康定市公安局",
    orgId: "ORG_SC_KDGA_021",
    appSystem: "舆情工单系统",
    startTime: "2026-11-15 00:00:00",
    endTime: "2026-12-15 00:00:00",
    status: "深度更新中",
    source: "工单",
    creatorType: "MT创建",
    creatorName: "李雨",
    creatorDept: "康奈网络 · 专家研判组",
    operator: "李雨",
    operateTime: "2026-12-02 14:55:47",
    dataCount: 354,
    keywords: ["虫草垭口 车祸 督办", "康定 省安办 事故"],
    excludeKeywords: ["旅游攻略"],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: true,
    scheduledSummary: true,
  }),
  createTopic({
    id: "mt-t-5",
    name: "信阳李树胜",
    org: "中共信阳市委网络安全和信息化委员会办公室",
    orgId: "ORG_XY_CAC_012",
    appSystem: "谛听预警 H5",
    startTime: "2026-05-10 00:00:00",
    endTime: "2026-12-10 00:00:00",
    status: "深度更新中",
    source: "客户端",
    creatorType: "MT创建",
    creatorName: "郭树祺",
    creatorDept: "康奈网络 · 客户成功部",
    operator: "郭树祺",
    operateTime: "2026-12-02 14:55:41",
    dataCount: 1731,
    keywords: ["信阳 李树胜"],
    excludeKeywords: [],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: true,
    scheduledSummary: false,
  }),
  createTopic({
    id: "mt-t-6",
    name: "千里香馄饨回应抹布擦狗屁股事件",
    org: "康奈网络——总部",
    orgId: "ORG_KN_HQ_001",
    appSystem: "热榜智能研判",
    startTime: "2026-12-02 14:53:42",
    endTime: "2026-12-09 14:53:42",
    status: "深度更新中",
    source: "热榜",
    creatorType: "MT创建",
    creatorName: "热榜研判-AI",
    creatorDept: "康奈网络 · AI 自动化引擎",
    operator: "热榜研判-AI",
    operateTime: "2026-12-02 14:53:41",
    dataCount: 19,
    keywords: ["千里香馄饨 抹布 擦狗", "千里香馄饨 回应"],
    topicKeywords: ["千里香馄饨回应"],
    excludeKeywords: ["加盟", "做法"],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: true,
    scheduledSummary: false,
  }),
  createTopic({
    id: "mt-t-7",
    name: "曝豆瓣要实名了",
    org: "康奈网络——总部",
    orgId: "ORG_KN_HQ_001",
    appSystem: "全球眼情报系统",
    startTime: "2026-12-01 00:00:00",
    endTime: "2026-12-08 00:00:00",
    status: "深度更新中",
    source: "PC端",
    creatorType: "MT创建",
    creatorName: "杨少欢",
    creatorDept: "康奈网络 · 情报分析中心",
    operator: "杨少欢",
    operateTime: "2026-12-02 14:49:17",
    dataCount: 1739,
    keywords: ["豆瓣 实名制", "豆瓣 实名 争议"],
    excludeKeywords: ["影评", "书评"],
    excludePlatforms: [],
    orgEditable: true,
    dataFission: true,
    scheduledSummary: false,
  }),
  createTopic({
    id: "mt-t-8",
    name: "永宁二中事件",
    org: "中国共产党永宁县委员会网络安全和信息化委员会办公室",
    orgId: "ORG_NX_YN_045",
    appSystem: "舆情工单系统",
    startTime: "2026-09-01 00:00:00",
    endTime: "2026-12-02 00:00:00",
    status: "已关闭",
    source: "工单",
    creatorType: "MT创建",
    creatorName: "李雨",
    creatorDept: "康奈网络 · 专家研判组",
    operator: "李雨",
    operateTime: "2026-12-02 14:49:10",
    dataCount: 7,
    keywords: ["永宁二中 事件"],
    excludeKeywords: [],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: false,
    scheduledSummary: false,
    enableSentimentAndOpinion: false,
  }),
  createTopic({
    id: "mt-t-9",
    name: "AI-陕西高校学生集体腹泻",
    org: "中共陕西省委网络安全和信息化委员会办公室",
    orgId: "ORG_SX_CAC_001",
    appSystem: "谛听预警 V8",
    startTime: "2026-11-25 00:00:00",
    endTime: "2026-12-05 00:00:00",
    status: "已完成",
    source: "PC端",
    creatorType: "客户自建",
    creatorName: "杨福宾",
    creatorDept: "陕西省网信办 · 应急处",
    operator: "张宇航",
    operateTime: "2026-12-02 14:42:05",
    dataCount: 628,
    keywords: ["陕西 高校 集体腹泻", "高校 食堂 食品安全"],
    topicKeywords: ["陕西高校食品安全"],
    excludeKeywords: ["招生"],
    excludePlatforms: [],
    orgEditable: false,
    dataFission: true,
    scheduledSummary: false,
  }),
];

export const INITIAL_MT_SYSTEM_PARAMS: MtSystemParam[] = [
  { id: "p-1", name: "话题数据导出数量", code: "XB-HT-SJ-DC-1", value: "100000", unit: "条", usage: "控制单次话题数据最大导出条数" },
  { id: "p-2", name: "采集评论投入数量", code: "XB-HT-PL-1", value: "10000", unit: "条", usage: "话题当前数据台账总量>此参数时，只应用此参数量的数据去进行采集。谨慎操作!" },
  { id: "p-3", name: "评论最大导出条数", code: "XB-HT-PL-DC-1", value: "10000", unit: "条", usage: "用于控制评论最大可导出条数" },
  { id: "p-4", name: "情感分析投入评论条数", code: "XB-HT-QG-1", value: "300", unit: "条", usage: "评论数据量>此参数时，只应用此参数量的数据去进行采集。谨慎操作!" },
  { id: "p-5", name: "媒体观点提取投入评论条数", code: "XB-HT-GD-2", value: "100", unit: "条", usage: "迭代用，现模式不符" },
  { id: "p-6", name: "数据清理时限", code: "XB-HT-QL-1", value: "7", unit: "天", usage: "到期后清理数据台账，请勿修改!", readonly: true },
  { id: "p-7", name: "数据直采数量阈值", code: "XB-HT-ZC-1", value: "100", unit: "条", usage: "话题当前数据台账总量>此参数时，此功能不可用。禁止修改!", readonly: true },
  { id: "p-8", name: "网民观点提取投入评论条数", code: "XB-HT-GD-1", value: "100", unit: "条", usage: "评论数据量>此参数时，只应用此参数量的数据去进行采集。谨慎操作!" },
  { id: "p-9", name: "行为日志存储时效", code: "XB-HT-CC-1", value: "30", unit: "天", usage: "用于清理行为日志。" },
  { id: "p-10", name: "自动获取、采集评论与直采阈值", code: "XB-HT-CJ-1", value: "100", unit: "条", usage: "创建或编辑后，历史数据匹配量小于此值时自动进行转赞评数和评论采集、数据直采，谨慎操作!" },
  { id: "p-11", name: "获取热度投入数量", code: "XB-HT-RD-1", value: "20000", unit: "条", usage: "话题当前数据台账总量>此参数时，只应用此参数量的数据去进行采集。谨慎操作!" },
];

export const MT_FIRST_RELEASES: MtFirstReleaseItem[] = [
  { id: "fr-1", time: "2026-11-21 12:16:27", platform: "搜狐APP", category: "APP", author: "潇湘晨报", title: "河南一小女孩肖像画险被当废品卖掉，诊所医生一眼看中捡回，竟牵出一段十多年前的故事" },
  { id: "fr-2", time: "2026-11-21 15:03:01", platform: "搜狐", category: "网站", author: "时光逸趣", title: "河南一女孩肖像画险被当废品卖掉，诊所医生捡回牵出11年前暖心故事" },
  { id: "fr-3", time: "2026-11-21 17:26:40", platform: "新浪微博", category: "社交媒体", author: "潇湘晨报", title: "女孩画像被误扔后医生一眼看中捡回" },
  { id: "fr-4", time: "2026-11-22 08:10:00", platform: "化龙巷论坛", category: "互动栏目", author: "小怪-獸", title: "河南一小女孩肖像画险被当废品卖掉，诊所医生一眼看中捡回" },
  { id: "fr-5", time: "2026-11-22 08:19:01", platform: "优酷", category: "长视频", author: "新万象视频", title: "河南一小女孩肖像画险被当废品卖掉，诊所医生一眼看中捡回" },
  { id: "fr-6", time: "2026-11-22 11:28:21", platform: "抖音", category: "短视频", author: "逐浪新闻", title: "近日，河南信阳一画室闭店后，一幅小女孩画像被误当作废品装车，差点被卖掉。画室隔壁的诊所医生肖先生看到后，觉得惋惜，便把它捡回" },
  { id: "fr-7", time: "2026-11-25 01:19:41", platform: "大河报", category: "纸媒", author: "A07版", title: "“画的意义大于价值”" },
];

export const INITIAL_MT_ARTICLES: MtTopicArticle[] = [
  {
    id: "art-1",
    title: "河南一小女孩肖像画险被当废品卖掉，诊所医生一眼看中捡回，竟牵出一段十多年前的故事",
    snippet: "近日，河南信阳一画室闭店清理时，一幅逼真的小女孩肖像油画被误当作废品装车。隔壁诊所医生肖先生见画作传神惋惜不已，遂将其捡回并发布视频寻找画中人，意外牵出11年前的暖心旧事。",
    tonal: "正",
    isOriginal: true,
    platformCategory: "APP",
    platform: "搜狐APP",
    mediaAttribute: "新闻媒体",
    mediaLevel: "省级",
    author: "潇湘晨报",
    publishTime: "2026-11-21 12:16:27",
    status: "未删除",
    isFission: false,
  },
  {
    id: "art-2",
    title: "“画的意义大于价值”——大河报追踪信阳小女孩肖像画寻人记",
    snippet: "本报记者联系到捡回画作的肖医生及画室原负责人，双方均表示这幅画承载着珍贵的童年记忆。目前画中女孩家属已看到视频并与诊所取得联系，正准备接回画像。",
    tonal: "正",
    isOriginal: true,
    platformCategory: "纸媒",
    platform: "大河报",
    mediaAttribute: "新闻媒体",
    mediaLevel: "省级",
    author: "A07版",
    publishTime: "2026-11-25 01:19:41",
    status: "未删除",
    isFission: false,
  },
  {
    id: "art-3",
    title: "女孩画像被误扔后医生一眼看中捡回，网友热议：幸好遇到了懂画的有心人",
    snippet: "#小女孩肖像画险被当废品卖掉# 话题登上同城热搜，大批网友点赞肖医生的善意举动，评论区纷纷感叹“差点就失去了一份珍贵的童年纪念”。",
    tonal: "中",
    isOriginal: false,
    platformCategory: "社交媒体",
    platform: "新浪微博",
    mediaAttribute: "商业媒体",
    mediaLevel: "省级",
    author: "潇湘晨报",
    publishTime: "2026-11-21 17:26:40",
    status: "未删除",
    isFission: true,
  },
  {
    id: "art-4",
    title: "信阳一画室闭店清货误将学生作品当废品处理，市民呼吁机构妥善保管学员留存作品",
    snippet: "事件引发部分家长讨论，有网友指出培训机构或画室在闭店清退时，应提前通知家长领回学员画作，避免类似遗憾再次发生。",
    tonal: "负",
    isOriginal: true,
    platformCategory: "互动栏目",
    platform: "化龙巷论坛",
    mediaAttribute: "其他",
    mediaLevel: "地市级",
    author: "小怪-獸",
    publishTime: "2026-11-22 08:10:00",
    status: "未删除",
    isFission: false,
  },
  {
    id: "art-5",
    title: "逐浪新闻现场采访：信阳诊所医生谈捡回小女孩肖像画全过程",
    snippet: "抖音短视频播放量突破 120 万次，肖医生在镜头前展示已擦拭干净的油画框，表示会妥善保管直到画中女孩亲自来认领。",
    tonal: "正",
    isOriginal: true,
    platformCategory: "短视频",
    platform: "抖音",
    mediaAttribute: "新闻媒体",
    mediaLevel: "地市级",
    author: "逐浪新闻",
    publishTime: "2026-11-22 11:28:21",
    status: "未删除",
    isFission: true,
  },
  {
    id: "art-6",
    title: "河南一女孩肖像画险被当废品卖掉，诊所医生捡回牵出11年前暖心故事",
    snippet: "百家号及搜狐网多账号同步转载报道，单篇阅读量超 35 万，成为本周河南本地暖心正能量典型案例。",
    tonal: "正",
    isOriginal: false,
    platformCategory: "网站",
    platform: "百家号",
    mediaAttribute: "商业媒体",
    mediaLevel: "省级",
    author: "时光逸趣",
    publishTime: "2026-11-21 15:03:01",
    status: "未删除",
    isFission: true,
  },
];

export const INITIAL_MT_ORG_TEMPLATES: MtOrgTemplate[] = [
  { id: "tpl-1", orgId: "ORG_SX_CAC_001", orgName: "中共陕西省委网络安全和信息化委员会办公室", appSystem: "谛听预警 V8", templateName: "省级网信标准汇总模板", topicLimit: 50, runningLimit: 10, fissionEnabled: true, updatedBy: "马言言", updatedAt: "2026-12-01 16:20:00" },
  { id: "tpl-2", orgId: "ORG_XY_CAC_012", orgName: "中共信阳市委网络安全和信息化委员会办公室", appSystem: "谛听预警 H5", templateName: "地市网信深度研判模板", topicLimit: 30, runningLimit: 6, fissionEnabled: true, updatedBy: "郭树祺", updatedAt: "2026-11-28 10:15:30" },
  { id: "tpl-3", orgId: "ORG_BJ_DCGA_003", orgName: "北京市公安局东城分局", appSystem: "谛听预警 V8", templateName: "公安涉警溯源专用模板", topicLimit: 40, runningLimit: 8, fissionEnabled: true, updatedBy: "王琳娜", updatedAt: "2026-11-25 14:42:11" },
  { id: "tpl-4", orgId: "ORG_KN_HQ_001", orgName: "康奈网络——总部", appSystem: "热榜智能研判", templateName: "总部热榜AI研判模板", topicLimit: 200, runningLimit: 30, fissionEnabled: true, updatedBy: "杨少欢", updatedAt: "2026-12-02 09:00:00" },
  { id: "tpl-5", orgId: "ORG_CMU_089", orgName: "中国医科大学", appSystem: "舆情工单系统", templateName: "高校舆情监测模板", topicLimit: 20, runningLimit: 3, fissionEnabled: false, updatedBy: "苏璇", updatedAt: "2026-11-20 11:30:45" },
];

export const INITIAL_MT_WORKORDERS: MtWorkOrder[] = [
  { id: "wo-1", orderNo: "GD-20261202-001", topicName: "jw中国医科大学", org: "中国医科大学", applicant: "苏璇", status: "处理中", priority: "高", createdAt: "2026-12-02 14:50:12" },
  { id: "wo-2", orderNo: "GD-20261202-002", topicName: "省安办督办虫草垭口车祸", org: "康定市公安局", applicant: "李雨", status: "处理中", priority: "紧急", createdAt: "2026-12-02 14:32:08" },
  { id: "wo-3", orderNo: "GD-20261202-003", topicName: "永宁二中事件", org: "中国共产党永宁县委员会网络安全和信息化委员会办公室", applicant: "李雨", status: "已完成", priority: "普通", createdAt: "2026-12-01 18:10:44" },
  { id: "wo-4", orderNo: "GD-20261201-019", topicName: "某地景区门票涨价争议汇总", org: "中共陕西省委网络安全和信息化委员会办公室", applicant: "张宇航", status: "已驳回", priority: "普通", createdAt: "2026-12-01 11:22:30" },
];
