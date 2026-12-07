/**
 * 话题汇总 8 大主骨与 34 项细分子任务工作流定义
 */

export interface SubTaskItem {
  id: number;
  name: string;
  majorBoneId: number;
  majorBoneName: string;
  sectionTarget: string; // 关联左侧模块
}

export interface MajorBoneConfig {
  id: number;
  name: string;
  shortName: string;
  subTasks: string[];
  startStep: number;
  endStep: number;
  targetSection: string;
}

export const WORKFLOW_MAJOR_BONES: MajorBoneConfig[] = [
  {
    id: 1,
    name: "数据汇总",
    shortName: "数据汇总",
    subTasks: ["多元数据拉取采集汇总", "事件概述汇总"],
    startStep: 1,
    endStep: 2,
    targetSection: "summary",
  },
  {
    id: 2,
    name: "首发定位",
    shortName: "首发定位",
    subTasks: ["数据抽样", "确认监测范围", "确认首发相关", "识别各平台首发时间"],
    startStep: 3,
    endStep: 6,
    targetSection: "timeline-first",
  },
  {
    id: 3,
    name: "垃圾清理",
    shortName: "垃圾清理",
    subTasks: ["分析清理范围", "删除垃圾数据"],
    startStep: 7,
    endStep: 8,
    targetSection: "summary",
  },
  {
    id: 4,
    name: "趋势分析",
    shortName: "趋势分析",
    subTasks: ["全量趋势分析", "增量趋势分析", "环节趋势分析"],
    startStep: 9,
    endStep: 11,
    targetSection: "timeline-trend",
  },
  {
    id: 5,
    name: "媒体分析",
    shortName: "媒体分析",
    subTasks: ["平台分类分析", "来源统计", "属性分布", "倾向性分布", "倾向性分析"],
    startStep: 12,
    endStep: 16,
    targetSection: "media-dist",
  },
  {
    id: 6,
    name: "活跃与重点",
    shortName: "活跃重点",
    subTasks: ["活跃平台 Top 10", "活跃作者 Top 10", "重点媒体分布"],
    startStep: 17,
    endStep: 19,
    targetSection: "media-active",
  },
  {
    id: 7,
    name: "观点分析",
    shortName: "观点分析",
    subTasks: [
      "开始媒体观点分析",
      "确认分析目标范围",
      "开始提取媒体观点",
      "媒体观点提取完成",
      "开始网民观点分析",
      "分析采集目标",
      "开始评论采集",
      "评论入库归档",
      "开始提取网民观点",
      "网民观点提取完成",
      "评论分布分析",
      "评论情感分析",
      "转发量排名分析",
    ],
    startStep: 20,
    endStep: 32,
    targetSection: "sentiment",
  },
  {
    id: 8,
    name: "热点分析",
    shortName: "热点分析",
    subTasks: ["全网热榜分布", "全网热词分析排名"],
    startStep: 33,
    endStep: 34,
    targetSection: "hotspot",
  },
];

// 展平的所有 34 项子任务列表
export const ALL_WORKFLOW_SUB_TASKS: SubTaskItem[] = WORKFLOW_MAJOR_BONES.flatMap((bone) =>
  bone.subTasks.map((taskName, idx) => ({
    id: bone.startStep + idx,
    name: taskName,
    majorBoneId: bone.id,
    majorBoneName: bone.name,
    sectionTarget: bone.targetSection,
  }))
);

export const TOTAL_WORKFLOW_STEPS = ALL_WORKFLOW_SUB_TASKS.length; // 34

// 细粒度判断某个模块是否应该在页面中出现
export const isWorkflowModuleUnlocked = (moduleId: string, currentStep: number): boolean => {
  switch (moduleId) {
    case "summary":
      return currentStep >= 2;
    case "summary-overview":
      return currentStep >= 3;
    case "timeline-first":
      return currentStep >= 7;
    case "timeline-trend-total":
      return currentStep >= 10;
    case "timeline-trend-incremental":
      return currentStep >= 11;
    case "timeline-trend-segment":
      return currentStep >= 12;
    case "timeline-trend":
      return currentStep >= 9;
    case "media-segment":
      return currentStep >= 13;
    case "media-source":
      return currentStep >= 14;
    case "media-attribute":
      return currentStep >= 15;
    case "media-sentiment":
      return currentStep >= 16;
    case "media-sentiment-trend":
      return currentStep >= 17;
    case "media-dist":
      return currentStep >= 12;
    case "media-active-platforms":
      return currentStep >= 18;
    case "media-active-authors":
      return currentStep >= 19;
    case "media-active-focus":
      return currentStep >= 20;
    case "media-active":
      return currentStep >= 17;
    case "sentiment-media": // 步骤 20~23，完成后（>= 24）展示
      return currentStep >= 24;
    case "sentiment-public": // 步骤 24~29，完成后（>= 30）展示
      return currentStep >= 30;
    case "sentiment-channel": // 步骤 30，完成后（>= 31）展示
      return currentStep >= 31;
    case "sentiment-emotion": // 步骤 31，完成后（>= 32）展示
      return currentStep >= 32;
    case "sentiment-repost": // 步骤 32，完成后（>= 33）展示
      return currentStep >= 33;
    case "sentiment":
      return currentStep >= 20;
    case "hotspot-ranks": // 步骤 33，完成后（>= 34）展示
      return currentStep >= 34;
    case "hotspot-words": // 步骤 34，全部完成后（> 34）展示
      return currentStep > 34;
    case "hotspot":
      return currentStep >= 33;
    default:
      return true;
  }
};
