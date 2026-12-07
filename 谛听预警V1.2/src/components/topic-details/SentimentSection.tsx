import React, { useState } from "react";
import {
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  DISTRIBUTION_MODE_OPTIONS,
  DistributionChartMode,
  MultiModeDistributionChart,
  REPORT_PALETTE,
  TopicActionButton,
  TopicChapterCard,
  TopicChartToolbarActions,
  TopicSegmentedControl,
  TopicToastBanner,
} from "./TopicReportPrimitives";
import { TopicModuleSkeleton } from "./TopicModuleSkeleton";

interface ChannelData {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

interface EmotionData {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

type EvolutionBadge =
  | { type: "new"; label: string }
  | { type: "up"; label: string }
  | { type: "down"; label: string }
  | { type: "flat"; label: string };

interface MediaOpinionCardItem {
  code: string; // MV_01
  text: string; // <=20字
  count: number; // 篇数
  percentage: number;
  evolution?: EvolutionBadge;
  relatedItems: { title: string; source: string; time: string }[];
}

interface NetizenOpinionCardItem {
  code: string; // NV_01
  text: string; // <=20字
  count: number; // 条数 / 支持声量
  percentage: number;
  evolution?: EvolutionBadge;
  relatedItems: { content: string; author: string; platform: string; time: string; likes: number }[];
}

interface PeriodSnapshot {
  id: string;
  timeLabel: string;
  isLatest?: boolean;
  mediaTotal: number;
  netizenTotal: number;
  mediaOpinions: MediaOpinionCardItem[];
  netizenOpinions: NetizenOpinionCardItem[];
}

const INITIAL_PERIOD_SNAPSHOTS: PeriodSnapshot[] = [
  {
    id: "p-1",
    timeLabel: "12-01 10:00~12:00",
    mediaTotal: 142,
    netizenTotal: 426,
    mediaOpinions: [
      {
        code: "MV_01",
        text: "通报废弃景区疑似违规建会所线索",
        count: 64,
        percentage: 45.1,
        relatedItems: [
          { title: "网传百丈湖废弃景区现高档木屋会所，多方关注核查进展", source: "川观新闻", time: "12-01 09:12" },
          { title: "四川雅安废弃景区内现封闭园区，当地表示已介入了解", source: "封面新闻", time: "12-01 09:45" },
        ],
      },
      {
        code: "MV_02",
        text: "实地探访核实园区封闭管理现状",
        count: 38,
        percentage: 26.8,
        relatedItems: [
          { title: "记者实探百丈湖核心区：铁门紧锁且谢绝普通游客入内", source: "红星新闻", time: "12-01 09:30" },
        ],
      },
      {
        code: "MV_03",
        text: "呼吁有关部门公开景区规划与权属",
        count: 24,
        percentage: 16.9,
        relatedItems: [
          { title: "公共生态景区为何设消费门槛？规划权属亟待公开说明", source: "澎湃新闻", time: "12-01 09:50" },
        ],
      },
      {
        code: "MV_04",
        text: "梳理百丈湖历史康养项目审批脉络",
        count: 16,
        percentage: 11.2,
        relatedItems: [
          { title: "百丈湖十年开发复盘：历史遗留康养项目如何演变为现状", source: "四川在线", time: "12-01 09:58" },
        ],
      },
    ],
    netizenOpinions: [
      {
        code: "NV_01",
        text: "公共景区资源绝不能变相沦为私人会所",
        count: 168,
        percentage: 39.4,
        relatedItems: [
          { content: "好好的公共景区绿地，凭什么拦起来只给少数高消费人群用？必须查清楚！", author: "川西老陈", platform: "抖音", time: "12-01 09:20", likes: 432 },
        ],
      },
      {
        code: "NV_02",
        text: "希望官方尽快发布权威情况通报",
        count: 115,
        percentage: 27.0,
        relatedItems: [
          { content: "先等官方调查结果吧，到底是不是违建、有没有合法手续，尽快给个明白交代。", author: "理性吃瓜群众", platform: "微博", time: "12-01 09:35", likes: 218 },
        ],
      },
      {
        code: "NV_03",
        text: "质疑前期审批与日常巡查存在监管盲区",
        count: 82,
        percentage: 19.2,
        relatedItems: [
          { content: "这么大一片木屋建起来不是一天两天，之前巡查怎么没发现？", author: "山野清风", platform: "今日头条", time: "12-01 09:41", likes: 164 },
        ],
      },
      {
        code: "NV_04",
        text: "普通游客消费门槛过高引发强烈不满",
        count: 61,
        percentage: 14.4,
        relatedItems: [
          { content: "听说里面一晚要大几千，普通老百姓连湖边栈道都走不进去。", author: "爱旅行的小林", platform: "小红书", time: "12-01 09:52", likes: 97 },
        ],
      },
    ],
  },
  {
    id: "p-2",
    timeLabel: "12-01 12:00~14:00",
    mediaTotal: 218,
    netizenTotal: 690,
    mediaOpinions: [
      {
        code: "MV_01",
        text: "多部门联合进驻现场开展用地合规核查",
        count: 98,
        percentage: 45.0,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { title: "雅安名山区文旅、自规等多部门联合进驻百丈湖核查建筑合规性", source: "四川日报", time: "12-01 16:10" },
        ],
      },
      {
        code: "MV_02",
        text: "呼吁有关部门公开景区规划与权属",
        count: 52,
        percentage: 23.9,
        evolution: { type: "up", label: "占比 +7.0% ↑" },
        relatedItems: [
          { title: "回应社会关切：景区租赁与运营主体信息应全面透明化", source: "澎湃新闻", time: "12-01 16:45" },
        ],
      },
      {
        code: "MV_03",
        text: "通报废弃景区疑似违规建会所线索",
        count: 35,
        percentage: 16.1,
        evolution: { type: "down", label: "占比 -29.0% ↓" },
        relatedItems: [
          { title: "百丈湖争议建筑持续发酵，多家媒体追踪最新处置动向", source: "新京报", time: "12-01 17:02" },
        ],
      },
      {
        code: "MV_04",
        text: "关注生态保护红线与景区合规开发平衡",
        count: 21,
        percentage: 9.6,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { title: "专家评百丈湖事件：文旅开发必须在生态红线与公益属性框架内", source: "中国新闻网", time: "12-01 17:30" },
        ],
      },
      {
        code: "MV_05",
        text: "实地探访核实园区封闭管理现状",
        count: 12,
        percentage: 5.4,
        evolution: { type: "down", label: "占比 -21.4% ↓" },
        relatedItems: [
          { title: "再探百丈湖：周边步道已设立临时提示牌", source: "红星新闻", time: "12-01 17:45" },
        ],
      },
    ],
    netizenOpinions: [
      {
        code: "NV_01",
        text: "公共景区资源绝不能变相沦为私人会所",
        count: 252,
        percentage: 36.5,
        evolution: { type: "down", label: "占比 -2.9% ↓" },
        relatedItems: [
          { content: "公共风景区的核心景观带就应该面向全体市民开放！", author: "蜀道行者", platform: "微博", time: "12-01 16:15", likes: 521 },
        ],
      },
      {
        code: "NV_02",
        text: "支持联合调查组依法严查并追责问责",
        count: 179,
        percentage: 25.9,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "联合调查组动作很快，希望能查清审批链条，有违规坚决问责！", author: "正义蓝天", platform: "今日头条", time: "12-01 16:40", likes: 388 },
        ],
      },
      {
        code: "NV_03",
        text: "希望官方尽快发布权威情况通报",
        count: 112,
        percentage: 16.2,
        evolution: { type: "down", label: "占比 -10.8% ↓" },
        relatedItems: [
          { content: "期待官方给出详细核查时间表，不要虎头蛇尾。", author: "城南旧事", platform: "抖音", time: "12-01 17:05", likes: 210 },
        ],
      },
      {
        code: "NV_04",
        text: "建议全面排查全省类似闲置景区资产",
        count: 78,
        percentage: 11.3,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "举一反三吧，把其他闲置老景区也排查一下，别让国有资产流失。", author: "观察员小周", platform: "微博", time: "12-01 17:20", likes: 145 },
        ],
      },
      {
        code: "NV_05",
        text: "质疑前期审批与日常巡查存在监管盲区",
        count: 42,
        percentage: 6.1,
        evolution: { type: "down", label: "占比 -13.1% ↓" },
        relatedItems: [
          { content: "当初怎么批的、谁签的字，必须给公众一个说明。", author: "明察秋毫", platform: "今日头条", time: "12-01 17:38", likes: 112 },
        ],
      },
      {
        code: "NV_06",
        text: "普通游客消费门槛过高引发强烈不满",
        count: 27,
        percentage: 4.0,
        evolution: { type: "down", label: "占比 -10.4% ↓" },
        relatedItems: [
          { content: "普通家庭周末想带娃去湖边转转都进不去，实在说不过去。", author: "周末出游记", platform: "小红书", time: "12-01 17:50", likes: 74 },
        ],
      },
    ],
  },
  {
    id: "p-3",
    timeLabel: "12-01 14:00~16:00",
    mediaTotal: 275,
    netizenTotal: 892,
    mediaOpinions: [
      {
        code: "MV_01",
        text: "依法严肃追究违规截留与侵占责任",
        count: 124,
        percentage: 45.1,
        evolution: { type: "up", label: "占比 +11.4% ↑" },
        relatedItems: [
          { title: "官方阶段性核查通报：对违规围挡与超范围经营责令限期整改", source: "央视网", time: "12-02 08:30" },
        ],
      },
      {
        code: "MV_02",
        text: "多部门联合进驻现场开展用地合规核查",
        count: 68,
        percentage: 24.7,
        evolution: { type: "down", label: "占比 -20.3% ↓" },
        relatedItems: [
          { title: "核查组完成首批建筑测绘与规划档案比对工作", source: "四川日报", time: "12-02 09:00" },
        ],
      },
      {
        code: "MV_03",
        text: "推进景区公共区域恢复免费向市民开放",
        count: 42,
        percentage: 15.3,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { title: "百丈湖滨水公共步道拟于本周内拆除违规围挡恢复开放", source: "封面新闻", time: "12-02 09:25" },
        ],
      },
      {
        code: "MV_04",
        text: "健全常态化安全巡查与应急响应机制",
        count: 25,
        percentage: 9.1,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { title: "当地部署景区资产动态巡查长效机制，杜绝变相圈地", source: "人民网", time: "12-02 09:40" },
        ],
      },
      {
        code: "MV_05",
        text: "关注生态保护红线与景区合规开发平衡",
        count: 16,
        percentage: 5.8,
        evolution: { type: "down", label: "占比 -3.8% ↓" },
        relatedItems: [
          { title: "专家建言：盘活存量文旅资源需坚守公益底线", source: "光明日报", time: "12-02 09:55" },
        ],
      },
    ],
    netizenOpinions: [
      {
        code: "NV_01",
        text: "关注后续整改通报与问责落实情况",
        count: 294,
        percentage: 33.0,
        evolution: { type: "up", label: "占比 +7.1% ↑" },
        relatedItems: [
          { content: "阶段性通报态度很明确，关键看后续拆除和问责能不能真正落地！", author: "长安夜话", platform: "微博", time: "12-02 08:45", likes: 615 },
        ],
      },
      {
        code: "NV_02",
        text: "支持依法查处还生态绿地于人民群众",
        count: 214,
        percentage: 24.0,
        evolution: { type: "up", label: "占比 +6.2% ↑" },
        relatedItems: [
          { content: "早该这样了！绿水青山属于全体老百姓，支持彻底整改还湖于民。", author: "绿水长流", platform: "抖音", time: "12-02 09:05", likes: 482 },
        ],
      },
      {
        code: "NV_03",
        text: "建议全面排查类似景区闲置资产管理",
        count: 142,
        percentage: 15.9,
        evolution: { type: "up", label: "占比 +4.6% ↑" },
        relatedItems: [
          { content: "希望趁这次机会把各地类似闲置度假村都理顺，透明招标规范运营。", author: "财经观察客", platform: "今日头条", time: "12-02 09:18", likes: 276 },
        ],
      },
      {
        code: "NV_04",
        text: "呼吁文旅规划兼顾生态保护与民生普惠",
        count: 89,
        percentage: 10.0,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "景区可以有高品质商业配套，但核心湖景必须免费惠民。", author: "旅行规划师", platform: "小红书", time: "12-02 09:26", likes: 193 },
        ],
      },
      {
        code: "NV_05",
        text: "要求公开历史审批细节与涉事责任主体",
        count: 58,
        percentage: 6.5,
        evolution: { type: "flat", label: "持平" },
        relatedItems: [
          { content: "整改之外，更想知道当年违规建设是谁放行的。", author: "追光者", platform: "微博", time: "12-02 09:34", likes: 144 },
        ],
      },
      {
        code: "NV_06",
        text: "点赞当地响应迅速主动回应社会关切",
        count: 42,
        percentage: 4.7,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "24小时内出阶段通报并启动拆除围挡，这个处置效率值得肯定。", author: "本地市民老张", platform: "抖音", time: "12-02 09:42", likes: 120 },
        ],
      },
      {
        code: "NV_07",
        text: "担心整改流于形式呼吁引入公众监督",
        count: 31,
        percentage: 3.5,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "建议开放后邀请媒体和市民代表一起去现场验收打卡！", author: "监督小能手", platform: "今日头条", time: "12-02 09:50", likes: 88 },
        ],
      },
      {
        code: "NV_08",
        text: "普通游客消费门槛过高引发强烈不满",
        count: 22,
        percentage: 2.4,
        evolution: { type: "down", label: "占比 -1.6% ↓" },
        relatedItems: [
          { content: "希望能保留平价便民餐饮和茶座，方便普通游客休憩。", author: "雅安茶客", platform: "小红书", time: "12-02 09:56", likes: 56 },
        ],
      },
    ],
  },
  {
    id: "p-4",
    timeLabel: "12-01 16:00~18:00",
    isLatest: true,
    mediaTotal: 320,
    netizenTotal: 1079,
    mediaOpinions: [
      {
        code: "MV_01",
        text: "依法严肃追究违规截留与侵占责任",
        count: 185,
        percentage: 57.8,
        evolution: { type: "up", label: "占比 +12.7% ↑" },
        relatedItems: [
          { title: "官方正式通报处置结果：拆除违规围挡并对涉事主体立案查处", source: "人民日报客户端", time: "12-02 15:20" },
          { title: "央媒评论：坚决守住公共资源与生态保护双重底线", source: "新华网", time: "12-02 16:05" },
          { title: "百丈湖违规围挡已启动拆除，相关责任人接受调查", source: "四川日报", time: "12-02 16:40" },
        ],
      },
      {
        code: "MV_02",
        text: "推进景区公共区域恢复免费向市民开放",
        count: 64,
        percentage: 20.0,
        evolution: { type: "up", label: "占比 +4.7% ↑" },
        relatedItems: [
          { title: "百丈湖环湖步道明日恢复开放，市民可免费入园游览", source: "封面新闻", time: "12-02 16:15" },
          { title: "还湖于民！雅安百丈湖整改现场直击", source: "红星新闻", time: "12-02 17:10" },
        ],
      },
      {
        code: "MV_03",
        text: "健全常态化安全巡查与长效治理机制",
        count: 36,
        percentage: 11.3,
        evolution: { type: "up", label: "占比 +2.2% ↑" },
        relatedItems: [
          { title: "雅安建立全市景区公共资源常态化巡查与群众监督专线", source: "川观新闻", time: "12-02 17:20" },
        ],
      },
      {
        code: "MV_04",
        text: "公开核查报告主动回应社会关切",
        count: 22,
        percentage: 6.9,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { title: "信息公开透明是最好的定心丸：百丈湖处置赢得舆论正向反馈", source: "澎湃新闻", time: "12-02 17:35" },
        ],
      },
      {
        code: "MV_05",
        text: "多部门联合进驻现场开展用地合规核查",
        count: 13,
        percentage: 4.0,
        evolution: { type: "down", label: "占比 -20.7% ↓" },
        relatedItems: [
          { title: "联合核查进入收尾归档阶段，后续将定期开展回头看", source: "四川在线", time: "12-02 17:50" },
        ],
      },
    ],
    netizenOpinions: [
      {
        code: "NV_01",
        text: "关注后续整改通报与问责落实情况",
        count: 410,
        percentage: 38.0,
        evolution: { type: "up", label: "占比 +5.0% ↑" },
        relatedItems: [
          { content: "处置通报很扎实，希望把最终问责结果也一并向社会公开！", author: "长安夜话", platform: "微博", time: "12-02 16:12", likes: 984 },
          { content: "整改不能止于拆围挡，必须确保长效开放不反弹。", author: "山河见证", platform: "今日头条", time: "12-02 16:45", likes: 562 },
        ],
      },
      {
        code: "NV_02",
        text: "支持依法查处还生态绿地于人民群众",
        count: 237,
        percentage: 22.0,
        evolution: { type: "down", label: "占比 -2.0% ↓" },
        relatedItems: [
          { content: "大快人心！周末就能免费带家人去百丈湖散步看风景了！", author: "绿水长流", platform: "抖音", time: "12-02 16:28", likes: 742 },
        ],
      },
      {
        code: "NV_03",
        text: "点赞当地响应迅速主动回应社会关切",
        count: 129,
        percentage: 12.0,
        evolution: { type: "up", label: "占比 +7.3% ↑" },
        relatedItems: [
          { content: "从曝光到拆围挡开放不到48小时，不回避不护短，必须点赞！", author: "本地市民老张", platform: "抖音", time: "12-02 16:55", likes: 518 },
        ],
      },
      {
        code: "NV_04",
        text: "建议全面排查类似景区闲置资产管理",
        count: 97,
        percentage: 9.0,
        evolution: { type: "down", label: "占比 -6.9% ↓" },
        relatedItems: [
          { content: "建议全省开展一次景区公共空间专项清理，形成示范效应。", author: "财经观察客", platform: "微博", time: "12-02 17:02", likes: 312 },
        ],
      },
      {
        code: "NV_05",
        text: "呼吁文旅规划兼顾生态保护与民生普惠",
        count: 65,
        percentage: 6.0,
        evolution: { type: "down", label: "占比 -4.0% ↓" },
        relatedItems: [
          { content: "希望重新规划后增加亲民休闲步道和免费停车场。", author: "旅行规划师", platform: "小红书", time: "12-02 17:10", likes: 245 },
        ],
      },
      {
        code: "NV_06",
        text: "要求公开历史审批细节与涉事责任主体",
        count: 43,
        percentage: 4.0,
        evolution: { type: "down", label: "占比 -2.5% ↓" },
        relatedItems: [
          { content: "期待纪委监委后续公布审批环节的具体核查结论。", author: "追光者", platform: "今日头条", time: "12-02 17:18", likes: 196 },
        ],
      },
      {
        code: "NV_07",
        text: "期待周末实地打卡验收环湖步道开放",
        count: 34,
        percentage: 3.1,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "周六就去百丈湖现场直播打卡，看看开放后的新面貌！", author: "航拍小王子", platform: "抖音", time: "12-02 17:26", likes: 184 },
        ],
      },
      {
        code: "NV_08",
        text: "担心整改流于形式呼吁引入公众监督",
        count: 26,
        percentage: 2.4,
        evolution: { type: "down", label: "占比 -1.1% ↓" },
        relatedItems: [
          { content: "开通市民监督热线很好，希望长期有效运行下去。", author: "监督小能手", platform: "微博", time: "12-02 17:32", likes: 112 },
        ],
      },
      {
        code: "NV_09",
        text: "建议完善周边平价便民服务配套设施",
        count: 21,
        percentage: 1.9,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "开放后游客肯定会变多，卫生间和饮水点要提前配齐。", author: "雅安茶客", platform: "小红书", time: "12-02 17:40", likes: 89 },
        ],
      },
      {
        code: "NV_10",
        text: "讨论闲置资产合法盘活与政企边界",
        count: 17,
        percentage: 1.6,
        evolution: { type: "new", label: "新增" },
        relatedItems: [
          { content: "依法依规盘活闲置资源没错，但前提是不能侵害公共利益。", author: "法学观察", platform: "知乎", time: "12-02 17:48", likes: 73 },
        ],
      },
    ],
  },
];

export const SentimentSection: React.FC<{ currentStep?: number }> = ({
  currentStep = 35,
}) => {
  // 第 7 步（观点分析：步骤 20~32）之前，完全不展示观点分析模块
  if (currentStep < 20) {
    return null;
  }

  const [snapshots, setSnapshots] = useState<PeriodSnapshot[]>(INITIAL_PERIOD_SNAPSHOTS);
  const [activeMediaPeriodId, setActiveMediaPeriodId] = useState<string>(
    INITIAL_PERIOD_SNAPSHOTS[INITIAL_PERIOD_SNAPSHOTS.length - 1].id
  );
  const [activeNetizenPeriodId, setActiveNetizenPeriodId] = useState<string>(
    INITIAL_PERIOD_SNAPSHOTS[INITIAL_PERIOD_SNAPSHOTS.length - 1].id
  );
  const [isUpdatingOpinions, setIsUpdatingOpinions] = useState<boolean>(false);

  const [leftLayout, setLeftLayout] = useState<DistributionChartMode>("环形");
  const [rightLayout, setRightLayout] = useState<DistributionChartMode>("环形");
  const [leftHoverIdx, setLeftHoverIdx] = useState<number | null>(null);
  const [rightHoverIdx, setRightHoverIdx] = useState<number | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  // 最新时间段排在最上面
  const orderedSnapshots = React.useMemo(
    () => [...snapshots].reverse(),
    [snapshots]
  );

  const activeMediaPeriod =
    snapshots.find((s) => s.id === activeMediaPeriodId) ||
    snapshots[snapshots.length - 1];
  const activeNetizenPeriod =
    snapshots.find((s) => s.id === activeNetizenPeriodId) ||
    snapshots[snapshots.length - 1];

  const handleUpdateOpinions = () => {
    if (isUpdatingOpinions) return;
    setIsUpdatingOpinions(true);
    showToast("正在手动触发观点分析，提取最新时段媒体与网民观点...");
    setTimeout(() => {
      const now = new Date();
      const endH = String(now.getHours()).padStart(2, "0");
      const endM = String(now.getMinutes()).padStart(2, "0");
      const startH = String(Math.max(0, now.getHours() - 2)).padStart(2, "0");
      const dateStr = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const newLabel = `${dateStr} ${startH}:00~${endH}:${endM}`;
      const newId = `p-update-${Date.now()}`;
      const latest = snapshots[snapshots.length - 1];
      const nextMediaTotal = latest.mediaTotal + Math.floor(Math.random() * 18) + 6;
      const nextNetizenTotal = latest.netizenTotal + Math.floor(Math.random() * 65) + 20;
      const newSnap: PeriodSnapshot = {
        ...latest,
        id: newId,
        timeLabel: newLabel,
        isLatest: true,
        mediaTotal: nextMediaTotal,
        netizenTotal: nextNetizenTotal,
        mediaOpinions: latest.mediaOpinions.map((m, idx) => ({
          ...m,
          count: m.count + (idx === 0 ? 5 : idx === 1 ? 3 : 1),
        })),
        netizenOpinions: latest.netizenOpinions.map((n, idx) => ({
          ...n,
          count: n.count + (idx === 0 ? 14 : idx < 3 ? 6 : 2),
        })),
      };
      const updated: PeriodSnapshot[] = [
        ...snapshots.map((s) => ({
          ...s,
          isLatest: false,
          timeLabel: s.timeLabel.replace("（最新）", ""),
        })),
        newSnap,
      ];
      setSnapshots(updated);
      setActiveMediaPeriodId(newId);
      setActiveNetizenPeriodId(newId);
      setIsUpdatingOpinions(false);
      showToast(`观点分析已更新，生成时段：${newLabel}`);
    }, 900);
  };

  // 评论渠道分布
  const leftData: ChannelData[] = [
    { name: "微博", value: 1174, percentage: 55.0, color: REPORT_PALETTE[0] },
    { name: "今日头条", value: 384, percentage: 18.0, color: REPORT_PALETTE[1] },
    { name: "网易号", value: 213, percentage: 10.0, color: REPORT_PALETTE[2] },
    { name: "抖音", value: 171, percentage: 8.0, color: REPORT_PALETTE[3] },
    { name: "新浪看点", value: 107, percentage: 5.0, color: REPORT_PALETTE[4] },
    { name: "百度贴吧", value: 86, percentage: 4.0, color: REPORT_PALETTE[5] },
  ];

  // 评论情感分析（积极、中立、消极）
  const rightData: EmotionData[] = [
    { name: "积极", value: 418, percentage: 22.0, color: "#2E7D5B" },
    { name: "中立", value: 854, percentage: 45.0, color: "#4A6B82" },
    { name: "消极", value: 627, percentage: 33.0, color: "#C44536" },
  ];

  // 转发量排名数据
  const repostRanking = [
    { name: "新浪微博", count: 9000 },
    { name: "今日头条", count: 5600 },
    { name: "微信", count: 2300 },
    { name: "抖音", count: 1600 },
    { name: "百家号", count: 700 },
    { name: "知乎", count: 350 },
    { name: "微信视频号", count: 300 },
    { name: "网易", count: 250 },
    { name: "搜狐APP", count: 200 },
    { name: "小红书", count: 100 },
  ];

  const totalReposts = repostRanking.reduce((sum, item) => sum + item.count, 0);

  const formatOpinionTitle = (text: string) =>
    text.length > 20 ? text.slice(0, 20) : text;

  const renderOpinionHeaderActions = (
    label: string,
    onExport: () => void,
  ) => (
    <div className="inline-flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={handleUpdateOpinions}
        disabled={isUpdatingOpinions}
        title="更新观点"
        aria-label={`更新${label}`}
        className="relative group p-1.5 rounded text-gray-500 hover:text-[#593E1A] hover:bg-[#FAF7F0] disabled:opacity-50 transition-colors cursor-pointer"
      >
        <RefreshCw
          className={`w-4 h-4 ${isUpdatingOpinions ? "animate-spin text-[#8C6B39]" : ""}`}
        />
        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#2C2218] text-white text-[11px] px-2 py-0.5 rounded shadow-sm z-30">
          {isUpdatingOpinions ? "更新中..." : "更新观点"}
        </span>
      </button>
      <button
        type="button"
        onClick={onExport}
        title="导出数据"
        aria-label={`导出${label}数据`}
        className="relative group p-1.5 rounded text-gray-500 hover:text-[#593E1A] hover:bg-[#FAF7F0] transition-colors cursor-pointer"
      >
        <ExternalLink className="w-4 h-4" />
        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#2C2218] text-white text-[11px] px-2 py-0.5 rounded shadow-sm z-30">
          导出数据
        </span>
      </button>
    </div>
  );

  return (
    <>
      <TopicToastBanner message={toastMsg} />

      <TopicChapterCard
        id="情感"
        indexLabel="04"
        title="观点分析"
        subtitle="媒体与网民观点时段快照、评论分布、情感倾向及转发排名"
      >
        {/* ================= 1. 媒体观点（左侧时间轴，最新在最上默认高亮；右侧观点列表，仅展示数量与直观占比） ================= */}
        <div id="step-target-20" className="px-4 py-3 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13.5px] font-bold text-[#3F342A]">媒体观点</h4>
            {currentStep >= 24 &&
              renderOpinionHeaderActions("媒体观点", () =>
                showToast(`正在导出「${activeMediaPeriod.timeLabel}」媒体观点数据...`)
              )}
          </div>

          {currentStep < 24 ? (
            <TopicModuleSkeleton
              type="list"
              title="媒体观点分析"
              stepName={
                currentStep === 20
                  ? "开始媒体观点分析"
                  : currentStep === 21
                    ? "确认分析目标范围"
                    : currentStep === 22
                      ? "开始提取媒体观点"
                      : "媒体观点提取完成校验中"
              }
              stepIndex={currentStep}
              height={260}
            />
          ) : (
            <div className="border border-[#ECE6DB] rounded-lg bg-white flex flex-col md:flex-row overflow-hidden">
              {/* 左侧：竖向时间段轴（最新时间段在最上面默认高亮，其余时段暗淡） */}
              <div className="w-full md:w-[200px] shrink-0 bg-[#FCFBF8] border-b md:border-b-0 md:border-r border-[#ECE6DB] p-3.5">
                <div className="relative flex flex-row md:flex-col gap-1.5 overflow-x-auto md:overflow-visible">
                  <div className="hidden md:block absolute left-[11px] top-4 bottom-4 w-px bg-[#E5DDD0]" />
                  {orderedSnapshots.map((snap) => {
                    const isSelected = snap.id === activeMediaPeriod.id;
                    return (
                      <button
                        key={`media-tl-${snap.id}`}
                        type="button"
                        onClick={() => setActiveMediaPeriodId(snap.id)}
                        className={`relative shrink-0 md:w-full text-left pl-3 md:pl-7 pr-2.5 py-2 rounded-md transition-all cursor-pointer font-mono tabular-nums text-[12px] whitespace-nowrap ${
                          isSelected
                            ? "bg-[#FAF3E6] text-[#593E1A] font-bold shadow-2xs"
                            : "text-gray-400 hover:text-gray-600 hover:bg-[#F6F3ED]/70 font-normal"
                        }`}
                      >
                        <span
                          className={`hidden md:block absolute left-[7px] top-1/2 -translate-y-1/2 rounded-full transition-all ${
                            isSelected
                              ? "w-2.5 h-2.5 bg-[#8C6B39] ring-3 ring-[#8C6B39]/20"
                              : "w-2 h-2 left-[8px] bg-[#D5CBB9]"
                          }`}
                        />
                        <span>{snap.timeLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 右侧：对应时间段观点内容（最多 5 条，每条最多 20 字；数据量与直观占比进度条清晰区分） */}
              <div className="flex-1 min-w-0 divide-y divide-[#F5F1E9]">
                {activeMediaPeriod.mediaOpinions.slice(0, 5).map((item) => (
                  <div
                    key={`${activeMediaPeriod.id}-${item.code}`}
                    className="px-5 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-[#FAF8F4]/70 transition-colors"
                  >
                    <span
                      className="text-[13px] font-medium text-[#2C2218] truncate flex-1 min-w-[180px]"
                      title={item.text}
                    >
                      {formatOpinionTitle(item.text)}
                    </span>

                    <div className="flex items-center gap-4 shrink-0">
                      {/* 数据量（独立浅底区分） */}
                      <span className="inline-flex items-baseline gap-1 px-2.5 py-0.5 rounded bg-[#FAF7F0] border border-[#EDE6D8] font-mono tabular-nums text-[12px] text-[#593E1A] min-w-[68px] justify-center">
                        <strong className="font-bold">{item.count.toLocaleString()}</strong>
                        <span className="text-[10.5px] font-sans text-gray-400">篇</span>
                      </span>

                      {/* 占比可视化进度条 + 百分比 */}
                      <div className="flex items-center gap-2.5 w-[170px] shrink-0">
                        <div className="flex-1 h-2 bg-[#F3EFE6] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#8C6B39] rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(2, item.percentage))}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono tabular-nums text-[12.5px] font-bold text-[#8C6B39] shrink-0">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ================= 2. 网民观点（左侧时间轴，最新在最上默认高亮；右侧观点列表，最多 20 条） ================= */}
        <div id="step-target-24" className="px-4 py-3 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13.5px] font-bold text-[#3F342A]">网民观点</h4>
            {currentStep >= 30 &&
              renderOpinionHeaderActions("网民观点", () =>
                showToast(`正在导出「${activeNetizenPeriod.timeLabel}」网民观点数据...`)
              )}
          </div>

          {currentStep < 30 ? (
            <TopicModuleSkeleton
              type="list"
              title="网民观点分析"
              stepName={
                currentStep < 24
                  ? "等待媒体观点完成后启动网民观点分析"
                  : currentStep === 24
                    ? "开始网民观点分析"
                    : currentStep === 25
                      ? "分析采集目标"
                      : currentStep === 26
                        ? "开始评论采集"
                        : currentStep === 27
                          ? "评论入库归档"
                          : currentStep === 28
                            ? "开始提取网民观点"
                            : "网民观点提取完成校验中"
              }
              stepIndex={currentStep}
              height={280}
            />
          ) : (
            <div className="border border-[#ECE6DB] rounded-lg bg-white flex flex-col md:flex-row overflow-hidden">
              {/* 左侧：竖向时间段轴（最新时间段在最上面默认高亮，其余时段暗淡） */}
              <div className="w-full md:w-[200px] shrink-0 bg-[#FCFBF8] border-b md:border-b-0 md:border-r border-[#ECE6DB] p-3.5">
                <div className="relative flex flex-row md:flex-col gap-1.5 overflow-x-auto md:overflow-visible">
                  <div className="hidden md:block absolute left-[11px] top-4 bottom-4 w-px bg-[#E5DDD0]" />
                  {orderedSnapshots.map((snap) => {
                    const isSelected = snap.id === activeNetizenPeriod.id;
                    return (
                      <button
                        key={`netizen-tl-${snap.id}`}
                        type="button"
                        onClick={() => setActiveNetizenPeriodId(snap.id)}
                        className={`relative shrink-0 md:w-full text-left pl-3 md:pl-7 pr-2.5 py-2 rounded-md transition-all cursor-pointer font-mono tabular-nums text-[12px] whitespace-nowrap ${
                          isSelected
                            ? "bg-[#EDF4F8] text-[#2F4F66] font-bold shadow-2xs"
                            : "text-gray-400 hover:text-gray-600 hover:bg-[#F4F7F9]/70 font-normal"
                        }`}
                      >
                        <span
                          className={`hidden md:block absolute left-[7px] top-1/2 -translate-y-1/2 rounded-full transition-all ${
                            isSelected
                              ? "w-2.5 h-2.5 bg-[#4A6B82] ring-3 ring-[#4A6B82]/20"
                              : "w-2 h-2 left-[8px] bg-[#CBD5DF]"
                          }`}
                        />
                        <span>{snap.timeLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 右侧：对应时间段网民观点内容（可视区最多展示 5 个观点，超出纵向滚动） */}
              <div className="flex-1 min-w-0 divide-y divide-[#F5F1E9] max-h-[225px] overflow-y-auto">
                {activeNetizenPeriod.netizenOpinions.slice(0, 20).map((item) => (
                  <div
                    key={`${activeNetizenPeriod.id}-${item.code}`}
                    className="px-5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-[#F7FAFC]/70 transition-colors"
                  >
                    <span
                      className="text-[13px] font-medium text-[#2C2218] truncate flex-1 min-w-[180px]"
                      title={item.text}
                    >
                      {formatOpinionTitle(item.text)}
                    </span>

                    <div className="flex items-center gap-4 shrink-0">
                      {/* 数据量（独立浅底区分） */}
                      <span className="inline-flex items-baseline gap-1 px-2.5 py-0.5 rounded bg-[#F3F7FA] border border-[#DFE8EF] font-mono tabular-nums text-[12px] text-[#35556C] min-w-[68px] justify-center">
                        <strong className="font-bold">{item.count.toLocaleString()}</strong>
                        <span className="text-[10.5px] font-sans text-gray-400">条</span>
                      </span>

                      {/* 占比可视化进度条 + 百分比 */}
                      <div className="flex items-center gap-2.5 w-[170px] shrink-0">
                        <div className="flex-1 h-2 bg-[#EEF3F7] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#4A6B82] rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(2, item.percentage))}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono tabular-nums text-[12.5px] font-bold text-[#4A6B82] shrink-0">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ================= 评论分布分析(30) & 评论情感分析(31) ================= */}
        {currentStep >= 30 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 px-4 py-2">
            {/* 左：评论分布分析 */}
            <div id="step-target-30" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-3 flex-wrap min-w-0">
                  <h4 className="text-[13.5px] font-bold text-[#3F342A] whitespace-nowrap">
                    评论分布分析
                  </h4>
                  <TopicSegmentedControl<DistributionChartMode>
                    size="xs"
                    value={leftLayout}
                    onChange={setLeftLayout}
                    options={DISTRIBUTION_MODE_OPTIONS}
                  />
                </div>
                {currentStep >= 31 && (
                  <TopicChartToolbarActions
                    title="评论分布分析"
                    targetId="step-target-30"
                    onNotify={showToast}
                  />
                )}
              </div>

              {currentStep < 31 ? (
                <TopicModuleSkeleton
                  type="chart"
                  title="评论分布分析"
                  stepName="评论分布分析中"
                  stepIndex={30}
                  height={220}
                />
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-5 flex-1">
                  <div className="flex-1 w-full">
                    <MultiModeDistributionChart
                      mode={leftLayout}
                      data={leftData}
                      totalLabel="2,135"
                      height={220}
                      showInlineLegend={false}
                      onSegmentHover={setLeftHoverIdx}
                    />
                  </div>

                  <div className="w-full sm:w-[148px] shrink-0 flex flex-col gap-1 border-t sm:border-t-0 sm:border-l border-[#ECE6DB] pt-3 sm:pt-0 sm:pl-4 select-none">
                    {leftData.map((d, index) => {
                      const isHovered = leftHoverIdx === index;
                      return (
                        <div
                          key={d.name}
                          onMouseEnter={() => setLeftHoverIdx(index)}
                          onMouseLeave={() => setLeftHoverIdx(null)}
                          className={`flex items-center justify-between text-xs px-2 py-1 rounded transition-colors cursor-pointer ${
                            isHovered
                              ? "bg-[#FAF6EE] font-semibold text-[#593E1A]"
                              : "text-gray-600 hover:bg-[#FAF7F0]"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: d.color }}
                            />
                            <span className="truncate">{d.name}</span>
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-gray-500">
                            {d.percentage.toFixed(0)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 右：评论情感分析（积极 / 中立 / 消极） */}
            <div id="step-target-31" className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-3 flex-wrap min-w-0">
                  <h4 className="text-[13.5px] font-bold text-[#3F342A] whitespace-nowrap">
                    评论情感分析
                  </h4>
                  <TopicSegmentedControl<DistributionChartMode>
                    size="xs"
                    value={rightLayout}
                    onChange={setRightLayout}
                    options={DISTRIBUTION_MODE_OPTIONS}
                  />
                </div>
                {currentStep >= 32 && (
                  <TopicChartToolbarActions
                    title="评论情感分析"
                    targetId="step-target-31"
                    onNotify={showToast}
                  />
                )}
              </div>

              {currentStep < 32 ? (
                <TopicModuleSkeleton
                  type="chart"
                  title="评论情感分析"
                  stepName="评论情感分析中（积极 / 中立 / 消极）"
                  stepIndex={31}
                  height={220}
                />
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-5 flex-1">
                  <div className="flex-1 w-full">
                    <MultiModeDistributionChart
                      mode={rightLayout}
                      data={rightData}
                      totalLabel="1,899"
                      height={220}
                      showInlineLegend={false}
                      onSegmentHover={setRightHoverIdx}
                    />
                  </div>

                  <div className="w-full sm:w-[148px] shrink-0 flex flex-col gap-1.5 border-t sm:border-t-0 sm:border-l border-[#ECE6DB] pt-3 sm:pt-0 sm:pl-4 select-none">
                    {rightData.map((d, index) => {
                      const isHovered = rightHoverIdx === index;
                      return (
                        <div
                          key={d.name}
                          onMouseEnter={() => setRightHoverIdx(index)}
                          onMouseLeave={() => setRightHoverIdx(null)}
                          className={`flex items-center justify-between text-xs px-2 py-1 rounded transition-colors cursor-pointer ${
                            isHovered
                              ? "bg-[#FAF6EE] font-semibold text-[#593E1A]"
                              : "text-gray-600 hover:bg-[#FAF7F0]"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: d.color }}
                            />
                            <span className="truncate">{d.name}</span>
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-gray-500">
                            {d.percentage}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= 转发量排名分析(32)：整体横向拉长，独立排成一整行 ================= */}
        {currentStep >= 32 && (
          <div id="step-target-32" className="px-4 py-3 flex flex-col w-full">
            <div className="border border-[#ECE6DB] rounded-lg p-5 bg-white flex flex-col w-full">
              <div className="flex items-center justify-between gap-2 mb-5 flex-nowrap">
                <div className="flex items-center gap-2.5">
                  <h4 className="text-[14px] font-bold text-[#3F342A] whitespace-nowrap">
                    转发量排名分析
                  </h4>
                </div>
                {currentStep >= 33 && (
                  <TopicChartToolbarActions
                    title="转发量排名分析"
                    targetId="step-target-32"
                    onNotify={showToast}
                  />
                )}
              </div>

              {currentStep < 33 ? (
                <TopicModuleSkeleton
                  type="chart"
                  title="转发量排名分析"
                  stepName="转发量排名分析中"
                  stepIndex={32}
                  height={260}
                />
              ) : (
                <div className="w-full flex flex-col gap-3 text-xs">
                  {repostRanking.map((item) => {
                    const percent = (item.count / 10000) * 100;
                    const share = ((item.count / totalReposts) * 100).toFixed(1);
                    return (
                      <div key={item.name} className="flex items-center gap-4 w-full">
                        <span className="w-24 text-right font-medium text-gray-700 truncate shrink-0">
                          {item.name}
                        </span>
                        <div className="flex-1 h-3.5 bg-[#F4F0E8] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#4A6B82] to-[#688CA5] hover:from-[#3A566B] hover:to-[#4A6B82] rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(1.5, percent)}%` }}
                            title={`${item.name}: ${item.count.toLocaleString()} 次（占比 ${share}%）`}
                          />
                        </div>
                        <span className="w-28 text-right font-mono tabular-nums font-semibold text-[#2C2218] shrink-0">
                          {item.count.toLocaleString()}{" "}
                          <span className="text-[11px] font-normal text-gray-400">({share}%)</span>
                        </span>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between text-[10.5px] text-gray-400 font-mono tabular-nums pl-[112px] pr-[128px] mt-1 select-none">
                    <span>0</span>
                    <span>2,500</span>
                    <span>5,000</span>
                    <span>7,500</span>
                    <span>10,000</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </TopicChapterCard>
    </>
  );
};
