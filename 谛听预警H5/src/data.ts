
/* ── 本地 mock 素材 ──────────────────────────────────────────────
 * 封面图为 AI 生成的新闻纪实图（public/mock/*.jpg），按条目主题人工映射；
 * 弃用 Unsplash 外链（国内访问不稳且主题不符）。
 * 头像用「首字 + 确定性底色」的 SVG data URI，零网络请求、刷新不变。 */
const AVATAR_COLORS = ['#b3771c', '#8c5a2b', '#3d5a66', '#6b4a7a', '#a04a3a', '#4a6d3a'];
export function initialsAvatar(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  const bg = AVATAR_COLORS[h % AVATAR_COLORS.length];
  const ch = name.slice(0, 1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="${bg}"/><text x="24" y="33" font-size="24" font-family="-apple-system,'PingFang SC',sans-serif" fill="#fff7ea" text-anchor="middle">${ch}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
import {publicAsset} from './utils/asset';
import { AlertItem, MonitoredTask, AudioTrack, PropagationScheme, OrgMember, SchemeItem, MediaAttribute, MediaLevel, PlatformCategory } from './types';

/**
 * 单一时间基准（Single source of truth）
 * 所有示例数据的「相对时间文案」与「筛选窗口」都必须由它推导，
 * 不允许再出现第二处硬编码日期，否则会出现「数据是 11 月、筛选窗口停在 7 月」的整表为空。
 */
export const MOCK_TODAY = '2026-11-12';

/**
 * 示例条目的完整时间戳：以 MOCK_TODAY 回溯 days 天 + 固定时刻。
 * 话题汇总等次级模块的 mock 也走这里，避免出现「数据是 6 月、筛选窗口是 11 月」的整表为空。
 */
export const mockTime = (days: number, clock: string) => `${dateOffset(days)} ${clock}`;

/** 以 MOCK_TODAY 为基准，返回 n 天前的 YYYY-MM-DD（n 可为 0） */
export function dateOffset(days: number): string {
  const d = new Date(MOCK_TODAY);
  d.setDate(d.getDate() - days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// Let's model the 9 high-precision alert articles from the feeds in screenshot 2/3 and 7/8
const BASE_ALERTS: AlertItem[] = [
  {
    id: 'alert-1',
    title: '刷抖音刷到奇闻怪事 妙龄女子身着短款连衣裙',
    aiSummary: '抖音账号发布街头抓拍视频，因拍摄角度与文案引导，评论区就女性着装与公共场所拍摄边界产生争议，属地网信部门已提示平台加强内容审核。',
    highlightedTitleWords: ['奇闻'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: '短视频',
    mediaAttribute: '新闻媒体',
    mediaLevel: '省级',
    tags: ['短视频', '省级', '新闻媒体'],
    source: '抖音',
    sourceType: 'weibo',
    author: '七七有话说',
    authorAvatar: initialsAvatar('七七有话说'),
    uid: 'DY_4561354',
    time: '1天前',
    publishTime: '2026-10-21 14:32:18',
    originalUrl: 'https://www.douyin.com/video/742819304819203',
    hasInitialAiSummary: false,
    hasInitialDisposal: false,
    imageLayout: 'one-image',
    images: [
      publicAsset('/mock/street-vertical.jpg')
    ]
  },
  {
    id: 'alert-2',
    title: '今日头条聚焦：食堂外包招标公示期仅三天 供应商质疑程序合规性',
    aiSummary: '多家供应商反映该项目招标公告仅在政务网站公示三日，答疑期不足；采购单位回应将复核流程并延长公示时间。',
    highlightedTitleWords: ['公示期'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: 'APP',
    mediaAttribute: '政务媒体',
    mediaLevel: '省级',
    tags: ['APP', '省级', '政务媒体'],
    source: '今日头条',
    sourceType: 'weibo',
    author: '北京政务发布',
    authorAvatar: initialsAvatar('北京政务发布'),
    uid: 'TT_8829104',
    time: '1天前',
    publishTime: '2026-10-21 11:15:42',
    originalUrl: 'https://www.toutiao.com/article/7428102938471/',
    hasInitialAiSummary: true,
    hasInitialDisposal: true,
    hasInitialScreenshot: true,
    customTags: ['重点关注'],
    imageLayout: 'plain-text',
    images: [
      publicAsset('/mock/site-inspect.jpg')
    ]
  },
  {
    id: 'alert-3',
    title: '哔哩哔哩UP主暗访：社区服务中心夜间无人值守 居民急诊扑空',
    aiSummary: 'UP主凌晨实测社区卫生服务中心急诊通道，发现值班岗空置、呼叫无人应答，卫健部门已约谈机构负责人并要求限期整改。',
    highlightedTitleWords: ['无人值守'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: '长视频',
    mediaAttribute: '商业媒体',
    mediaLevel: undefined, // 商业媒体无媒体级别
    tags: ['长视频', '商业媒体'],
    source: '哔哩哔哩',
    sourceType: 'weibo',
    author: '民生观察室',
    authorAvatar: initialsAvatar('民生观察室'),
    uid: 'BILI_3910482',
    time: '1天前',
    publishTime: '2026-10-21 09:48:05',
    originalUrl: 'https://www.bilibili.com/video/BV1xK4y1Z7pQ',
    hasInitialAiSummary: true,
    hasInitialDisposal: false,
    imageLayout: 'horizontal-video',
    images: [
      publicAsset('/mock/city-night.jpg')
    ]
  },
  {
    id: 'alert-4',
    title: '快手实拍：商超临期食品专区标识不清 顾客质疑食品安全管理',
    aiSummary: '探访发现部分商超临期食品与正常商品混放、折扣标识模糊，市场监管所现场下达整改通知，要求专区专柜销售并明示到期时间。',
    highlightedTitleWords: ['临期食品'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: '短视频',
    mediaAttribute: '商业媒体',
    mediaLevel: undefined, // 商业媒体无媒体级别
    tags: ['短视频', '商业媒体'],
    source: '快手',
    sourceType: 'weibo',
    author: '快手民生现场',
    authorAvatar: initialsAvatar('快手民生现场'),
    uid: 'KS_9081234',
    time: '1天前',
    publishTime: '2026-10-20 22:19:33',
    originalUrl: 'https://www.kuaishou.com/short-video/3x9k2m8n4p',
    hasInitialAiSummary: false,
    hasInitialDisposal: true,
    imageLayout: 'vertical-video',
    images: [
      publicAsset('/mock/market-check.jpg')
    ]
  },
  {
    id: 'alert-5',
    title: '网传某区政务大厅窗口午间无人值守 市民连跑两趟反映办事难',
    aiSummary: '市民反映午间延时服务时段窗口无人值守，连跑两趟未办成业务；政务服务中心称将核实排班情况并向社会公开值班电话。',
    highlightedTitleWords: ['无人值守'],
    sentiment: '中',
    sentimentLabel: '中性',
    platformCategory: 'APP',
    mediaAttribute: '政务媒体',
    mediaLevel: '部委级',
    tags: ['APP', '部委级', '政务媒体'],
    source: '人民网客户端',
    sourceType: 'weibo',
    author: '法治观察澜',
    authorAvatar: initialsAvatar('法治观察澜'),
    uid: 'RMW_661029',
    time: '1天前',
    publishTime: '2026-10-20 18:05:10',
    originalUrl: 'http://legal.people.com.cn/n1/2026/1020/c42510-40192831.html',
    hasInitialAiSummary: true,
    hasInitialDisposal: true,
    imageLayout: 'one-image',
    images: [
      publicAsset('/mock/site-inspect.jpg')
    ]
  },
  {
    id: 'alert-6',
    title: '央视《焦点访谈》：基层派出所推行“一站式”矛盾调解 群众满意度提升',
    aiSummary: '报道肯定派出所联合司法所、社区设立一站式调解室，将邻里纠纷化解在诉前，今年以来辖区矛盾纠纷调解成功率明显提升。',
    highlightedTitleWords: ['矛盾调解'],
    sentiment: '正',
    sentimentLabel: '正面',
    platformCategory: '电视',
    mediaAttribute: '新闻媒体',
    mediaLevel: '央级',
    tags: ['电视', '央级', '新闻媒体'],
    source: 'CCTV-1 综合频道',
    sourceType: 'tv',
    author: '央视网',
    authorAvatar: initialsAvatar('央视网'),
    uid: 'CCTV_11029048',
    time: '1天前',
    publishTime: '2026-10-20 20:00:00',
    originalUrl: 'https://tv.cctv.com/2026/10/20/VIDE1029384756.shtml',
    hasInitialAiSummary: true,
    hasInitialDisposal: true,
    imageLayout: 'tv',
    images: [
      publicAsset('/mock/tv-studio.jpg')
    ]
  },
  {
    id: 'alert-7',
    title: '微博热议：地铁站无障碍电梯停用数月 乘客呼吁尽快修复',
    aiSummary: '市民反映站点无障碍电梯停运近四个月，轮椅乘客需绕行地面进站；轨道集团回应配件到货后将在一周内完成修复并公示进度。',
    highlightedTitleWords: ['无障碍电梯'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: '社交媒体',
    mediaAttribute: '商业媒体',
    mediaLevel: undefined, // 商业媒体无媒体级别
    tags: ['社交媒体', '商业媒体'],
    source: '新浪微博',
    sourceType: 'weibo',
    author: '七七有话说',
    authorAvatar: initialsAvatar('七七有话说'),
    uid: 'WB_4561354',
    time: '1天前',
    publishTime: '2026-10-20 16:40:27',
    originalUrl: 'https://weibo.com/4561354/O9x8k2LmN',
    hasInitialAiSummary: false,
    hasInitialDisposal: false,
    imageLayout: 'three-images',
    images: [
      publicAsset('/mock/bridge.jpg'),
      publicAsset('/mock/city-night.jpg'),
      publicAsset('/mock/street-vertical.jpg')
    ]
  },
  {
    id: 'alert-8',
    title: '中国纪检监察报刊文：规范基层执法自由裁量权 防止小过重罚',
    aiSummary: '文章提出以裁量基准清单和执法全过程记录约束基层执法弹性，避免类案不同罚、小过重罚等损害群众获得感的问题。',
    highlightedTitleWords: ['自由裁量权'],
    sentiment: '中',
    sentimentLabel: '中性',
    platformCategory: 'APP',
    mediaAttribute: '政务媒体',
    mediaLevel: '省委',
    tags: ['APP', '省委', '政务媒体'],
    source: '中国纪检监察报-第1版',
    sourceType: 'newspaper',
    author: '清风纪检观察',
    authorAvatar: initialsAvatar('清风纪检观察'),
    uid: 'JJJC_9902384',
    time: '1天前',
    publishTime: '2026-10-20 08:30:00',
    originalUrl: 'https://www.ccdi.gov.cn/yaowenn/202610/t20261020_381920.html',
    hasInitialAiSummary: true,
    hasInitialDisposal: true,
    imageLayout: 'newspaper-with-cover',
    images: [
      publicAsset('/mock/meeting-room.jpg')
    ]
  },
  {
    id: 'alert-9',
    title: '陕西日报：城市更新中历史街区保护与商业开发的平衡之道',
    aiSummary: '报道梳理多地历史街区在更新中引入商业运营的做法，探讨保护性开发与原有居民生活延续之间如何取得平衡。',
    highlightedTitleWords: ['历史街区'],
    sentiment: '中',
    sentimentLabel: '中性',
    platformCategory: 'APP',
    mediaAttribute: '新闻媒体',
    mediaLevel: '市级',
    tags: ['APP', '市级', '新闻媒体'],
    source: '陕西日报数字报',
    sourceType: 'newspaper',
    author: '陕西日报城市周刊',
    authorAvatar: initialsAvatar('陕西日报城市周刊'),
    uid: 'SXRB_3391827',
    time: '1天前',
    publishTime: '2026-10-19 19:12:45',
    originalUrl: 'https://www.thepaper.cn/newsDetail_forward_29104829',
    hasInitialAiSummary: true,
    hasInitialDisposal: false,
    imageLayout: 'newspaper-without-cover',
    images: [
      publicAsset('/mock/meeting-room.jpg')
    ]
  },
  {
    id: 'alert-10',
    title: '网友实拍：早高峰公交专用道设置调整后通行效率明显提升',
    aiSummary: '市民拍摄两处路口高峰时段对比图，反映专用道时段化调整后社会车辆等候时间缩短，建议在更多路段推广该做法。',
    highlightedTitleWords: ['公交专用道'],
    sentiment: '正',
    sentimentLabel: '正面',
    platformCategory: '社交媒体',
    mediaAttribute: '商业媒体',
    mediaLevel: '市级',
    tags: ['社交媒体', '市级', '商业媒体'],
    source: '微博',
    sourceType: 'weibo',
    author: '城市通勤日记',
    authorAvatar: initialsAvatar('城市通勤日记'),
    uid: 'WB_3312776',
    time: '5小时前',
    publishTime: '2026-10-20 18:05:12',
    originalUrl: 'https://weibo.com/3312776/9920',
    hasInitialAiSummary: true,
    hasInitialDisposal: false,
    imageLayout: 'three-images',
    images: [
      publicAsset('/mock/traffic-police.jpg'),
      publicAsset('/mock/street-vertical.jpg')
    ]
  },
  {
    id: 'alert-11',
    title: '文旅节庆活动人流的现场组图：多点位秩序引导与应急通道演练',
    aiSummary: '活动现场多点位实拍组图，显示分流引导与应急通道运转情况，为同类活动安保方案提供现场参考素材。',
    highlightedTitleWords: ['应急通道'],
    sentiment: '中',
    sentimentLabel: '中性',
    platformCategory: '短视频',
    mediaAttribute: '新闻媒体',
    mediaLevel: '省级',
    tags: ['短视频', '省级', '新闻媒体'],
    source: '抖音',
    sourceType: 'weibo',
    author: '现场直击君',
    authorAvatar: initialsAvatar('现场直击君'),
    uid: 'DY_5562003',
    time: '2小时前',
    publishTime: '2026-10-20 21:40:33',
    originalUrl: 'https://www.douyin.com/video/992011',
    hasInitialAiSummary: false,
    hasInitialDisposal: false,
    imageLayout: 'three-images',
    images: [
      publicAsset('/mock/street-vertical.jpg'),
      publicAsset('/mock/city-night.jpg'),
      publicAsset('/mock/bridge.jpg'),
      publicAsset('/mock/subway-site.jpg'),
      publicAsset('/mock/market-check.jpg'),
      publicAsset('/mock/meeting-room.jpg')
    ]
  },
  {
    id: 'alert-12',
    title: '网友爆料：城区多处施工围挡夜间无警示灯 存在安全隐患',
    aiSummary: '市民反映两处路段施工围挡未按规范设置夜间警示灯与反光标识，行人绕行存在磕碰风险，呼吁施工方尽快整改并回填验收信息。',
    highlightedTitleWords: ['施工围挡'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: '社交媒体',
    mediaAttribute: '商业媒体',
    mediaLevel: '市级',
    tags: ['社交媒体', '市级', '商业媒体'],
    source: '微博',
    sourceType: 'weibo',
    author: '城市角落拍客',
    authorAvatar: initialsAvatar('城市角落拍客'),
    uid: 'WB_7781',
    time: '3小时前',
    publishTime: '2026-10-20 20:15:40',
    originalUrl: 'https://weibo.com/7781/1002',
    hasInitialAiSummary: true,
    hasInitialDisposal: false,
    imageLayout: 'three-images',
    images: [
      publicAsset('/mock/subway-site.jpg'),
      publicAsset('/mock/traffic-police.jpg')
    ]
  },
  {
    id: 'alert-13',
    title: '地铁站周边非机动车停放乱象组图：占压盲道与消防通道问题突出',
    aiSummary: '多点位实拍组图显示地铁站出入口非机动车占压盲道、堵塞消防通道等问题，属地街道已回应将开展为期两周的专项整治。',
    highlightedTitleWords: ['占压盲道'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: '短视频',
    mediaAttribute: '新闻媒体',
    mediaLevel: '省级',
    tags: ['短视频', '省级', '新闻媒体'],
    source: '抖音',
    sourceType: 'weibo',
    author: '一线监督员',
    authorAvatar: initialsAvatar('一线监督员'),
    uid: 'DY_9920',
    time: '4小时前',
    publishTime: '2026-10-20 19:02:11',
    originalUrl: 'https://www.douyin.com/video/992012',
    hasInitialAiSummary: false,
    hasInitialDisposal: false,
    imageLayout: 'three-images',
    images: [
      publicAsset('/mock/street-vertical.jpg'),
      publicAsset('/mock/city-night.jpg'),
      publicAsset('/mock/bridge.jpg'),
      publicAsset('/mock/subway-site.jpg'),
      publicAsset('/mock/market-check.jpg'),
      publicAsset('/mock/hospital.jpg')
    ]
  }
];

const EXTRA_ARCHIVED_ARTICLES: Array<{
  title: string;
  highlightedTitleWords: string[];
  sentiment: '负' | '正' | '中';
  sentimentLabel: string;
  source: string;
  author: string;
  province: string;
  authorIpProvince: string;
  channelType: 'APP' | '短视频' | '社交媒体' | '网站' | '问政平台' | '纸媒';
  mediaLevel6: '中央级媒体' | '部委级媒体' | '省级媒体' | '地市级媒体' | '区县级媒体' | '乡镇级媒体';
  mediaAttribute: '新闻媒体' | '商业媒体' | '政务媒体';
  repoTags: string[];
  aiSummary: string;
}> = [
  {
    title: '网传西安高陵某路段行车纠纷引发肢体冲突 警方通报已依法介入调查',
    highlightedTitleWords: ['高陵', '肢体冲突'],
    sentiment: '负',
    sentimentLabel: '负面',
    source: '抖音',
    author: '长安民生现场',
    province: '陕西',
    authorIpProvince: '陕西',
    channelType: '短视频',
    mediaLevel6: '地市级媒体',
    mediaAttribute: '商业媒体',
    repoTags: ['重点跟进', '高敏处置', '涉警舆情'],
    aiSummary: '视频反映高陵区某十字路口因变道加塞引发双方车主肢体冲突，辖区派出所民警5分钟内抵达现场控制局面并发布警情通报。'
  },
  {
    title: '新华社客户端：多措并举筑牢基层社会治安防控体系 提升群众安全感',
    highlightedTitleWords: ['治安防控', '安全感'],
    sentiment: '正',
    sentimentLabel: '正面',
    source: '新华社客户端',
    author: '新华社政法室',
    province: '北京',
    authorIpProvince: '北京',
    channelType: 'APP',
    mediaLevel6: '中央级媒体',
    mediaAttribute: '新闻媒体',
    repoTags: ['官方通报', '正面典型', '平安建设'],
    aiSummary: '权威央媒专题报道各地公安机关依托智慧警务与网格化巡防机制，有效压降街面警情、快速响应群众求助的经验做法。'
  },
  {
    title: '市民在人民网领导留言板反映城北老旧小区冬季供暖管道改造施工滞后',
    highlightedTitleWords: ['供暖管道', '滞后'],
    sentiment: '负',
    sentimentLabel: '负面',
    source: '人民网',
    author: '热心市民_秦A',
    province: '陕西',
    authorIpProvince: '陕西',
    channelType: '问政平台',
    mediaLevel6: '中央级媒体',
    mediaAttribute: '政务媒体',
    repoTags: ['重点跟进', '民生诉求', '供暖保障'],
    aiSummary: '多名住户通过问政平台反映老旧供热管网开挖后回填缓慢影响通行，住建及热力公司回应将于11月5日前全面完成试水打压。'
  },
  {
    title: '央视新闻：国家卫健委联合多部门推进无偿成分献血科普进高校进社区',
    highlightedTitleWords: ['成分献血', '科普'],
    sentiment: '正',
    sentimentLabel: '正面',
    source: '央视新闻',
    author: '央视新闻客户端',
    province: '北京',
    authorIpProvince: '北京',
    channelType: 'APP',
    mediaLevel6: '中央级媒体',
    mediaAttribute: '新闻媒体',
    repoTags: ['公益宣传', '已核实', '医疗健康'],
    aiSummary: '针对近期公众关注的成分献血话题，权威专家详解血小板捐献流程与健康标准，消除公众认知误区。'
  },
  {
    title: '海绵城市理念提出者、北大教授俞孔坚在巴西考察坠机事故中不幸遇难',
    highlightedTitleWords: ['俞孔坚', '遇难'],
    sentiment: '中',
    sentimentLabel: '中性',
    source: '微博',
    author: '澎湃新闻',
    province: '上海',
    authorIpProvince: '上海',
    channelType: '社交媒体',
    mediaLevel6: '省级媒体',
    mediaAttribute: '新闻媒体',
    repoTags: ['高校学者', '突发事件', '重点跟进'],
    aiSummary: '国内外规划界与风景园林学界发文悼念俞孔坚教授，回顾其在生态海绵城市建设领域的学术贡献。'
  },
  {
    title: '陕西日报头版：扎实推进“高效办成一件事”政务服务数字化改革落地见效',
    highlightedTitleWords: ['政务服务', '数字化'],
    sentiment: '正',
    sentimentLabel: '正面',
    source: '陕西日报',
    author: '陕西日报政文部',
    province: '陕西',
    authorIpProvince: '陕西',
    channelType: '纸媒',
    mediaLevel6: '省级媒体',
    mediaAttribute: '新闻媒体',
    repoTags: ['政务公开', '正面典型'],
    aiSummary: '全省政务服务大厅上线高频事项一网通办专窗，企业开办与民生审批平均办理时限压缩65%以上。'
  },
  {
    title: '快手短视频热议：某综合体地下停车场新能源汽车充电桩计费异常遭投诉',
    highlightedTitleWords: ['充电桩', '计费异常'],
    sentiment: '负',
    sentimentLabel: '负面',
    source: '快手',
    author: '关中车友汇',
    province: '陕西',
    authorIpProvince: '广东',
    channelType: '短视频',
    mediaLevel6: '地市级媒体',
    mediaAttribute: '商业媒体',
    repoTags: ['高敏处置', '消费维权', '重点跟进'],
    aiSummary: '多位网约车及私家车主晒出账单质疑超时占位费与峰谷电价计算不透明，市场监管所已赴现场对计量模块进行封存检定。'
  },
  {
    title: '微信公众号深度调查：机关食堂与校园团餐食材溯源体系如何堵住监管漏洞',
    highlightedTitleWords: ['机关食堂', '食材溯源'],
    sentiment: '中',
    sentimentLabel: '中性',
    source: '微信',
    author: '食安观察智库',
    province: '四川',
    authorIpProvince: '北京',
    channelType: '社交媒体',
    mediaLevel6: '部委级媒体',
    mediaAttribute: '新闻媒体',
    repoTags: ['食品安全', '招标采购', '已核实'],
    aiSummary: '结合近期多地机关及学校食堂公开招标公告，梳理净菜配送、冷链温控及农残快检全流程标准化监管建议。'
  },
  {
    title: '小红书网友热帖：周末去哪儿？大唐不夜城秋日国风非遗市集打卡攻略',
    highlightedTitleWords: ['大唐不夜城', '非遗'],
    sentiment: '正',
    sentimentLabel: '正面',
    source: '小红书',
    author: '长安文旅推荐官',
    province: '陕西',
    authorIpProvince: '浙江',
    channelType: '社交媒体',
    mediaLevel6: '地市级媒体',
    mediaAttribute: '商业媒体',
    repoTags: ['文旅宣传', '正面典型'],
    aiSummary: '文旅融合带动古都秋游热度持续攀升，非遗皮影、绒花制作与唐风演艺获年轻游客广泛好评。'
  },
  {
    // 放在第 10 位：生成器 index 9 / 22 会用到它，电视形态能落在方案详情首屏的条目范围内
    title: 'CCTV-13《新闻直播间》暗访：部分老旧小区加装电梯施工现场安全监管缺位',
    highlightedTitleWords: ['加装电梯', '安全监管'],
    sentiment: '负',
    sentimentLabel: '负面',
    source: 'CCTV-13 新闻频道',
    author: '央视新闻直播间',
    province: '北京',
    authorIpProvince: '北京',
    channelType: '网站',
    mediaLevel6: '中央级媒体',
    mediaAttribute: '新闻媒体',
    repoTags: ['民生诉求', '官方通报'],
    aiSummary: '节目走访多地老旧小区加装电梯施工现场，发现个别项目围挡警示与特种设备检验记录不完整，住建部门已要求停工补录并公示复验结果。'
  },
  {
    title: '今日头条关注：部分区县基层便民服务站自助终端设备故障率高亟待维护',
    highlightedTitleWords: ['自助终端', '故障'],
    sentiment: '负',
    sentimentLabel: '负面',
    source: '今日头条',
    author: '民生监督哨',
    province: '河南',
    authorIpProvince: '江苏',
    channelType: 'APP',
    mediaLevel6: '区县级媒体',
    mediaAttribute: '商业媒体',
    repoTags: ['重点跟进', '政务公开', '基层治理'],
    aiSummary: '走访发现个别街道便民中心社保打印设备长期显示维护中，行政审批局已启动全区政务自助机巡检更换工作。'
  },
  {
    title: '西部网讯：秦岭北麓生态保护区启用全天候无人机红外巡护监测网络',
    highlightedTitleWords: ['秦岭', '生态保护'],
    sentiment: '正',
    sentimentLabel: '正面',
    source: '西部网',
    author: '西部网生态频道',
    province: '陕西',
    authorIpProvince: '陕西',
    channelType: '网站',
    mediaLevel6: '省级媒体',
    mediaAttribute: '新闻媒体',
    repoTags: ['生态环保', '官方通报'],
    aiSummary: '通过空天地一体化监测体系实现森林火情与违规穿越行为秒级预警，守护秦岭生态安全屏障。'
  },
  {
    title: '哔哩哔哩UP主实测：老旧小区加装电梯补贴申领全流程及邻里协商经验分享',
    highlightedTitleWords: ['加装电梯', '补贴'],
    sentiment: '中',
    sentimentLabel: '中性',
    source: '哔哩哔哩',
    author: '城市更新实验室',
    province: '广东',
    authorIpProvince: '上海',
    channelType: '短视频',
    mediaLevel6: '乡镇级媒体',
    mediaAttribute: '商业媒体',
    repoTags: ['民生诉求', '已核实'],
    aiSummary: '详细拆解老旧住宅加装电梯高低层费用分摊比例、管线迁改审批与财政补贴申领实操要点。'
  }
];

/* ── 形态族：一条数据的「来源 / 平台分类 / 版式 / 标签 / 链接 / 配图」同源 ────
 * 历史问题：生成器只把补充文章的文案盖到 BASE 条目上，版式、标签、sourceType、
 * uid、原文链接、配图仍沿用原条目，于是出现「来源抖音、版式电视、标签央级」。
 * 现在所有条目都按最终来源重算一整套形态字段，任何一条都不再混搭。
 * channelType 是数据仓库的 6 大采集渠道（不是平台分类）：广电节目网络稿归「网站」，
 * 长视频暂归「短视频」，纸媒电子版在平台分类里归「APP」（枚举没有纸媒这一档）。
 * ───────────────────────────────────────────────────────────────────────── */

/** 补充文章按主题配图，避免「标题讲供暖、配图是演播室」 */
const TOPIC_IMAGE: Array<[RegExp, string]> = [
  [/行车纠纷|肢体冲突/, publicAsset('/mock/traffic-police.jpg')],
  [/治安防控|安全感/, publicAsset('/mock/city-night.jpg')],
  [/供暖管道|回填/, publicAsset('/mock/subway-site.jpg')],
  [/成分献血|无偿/, publicAsset('/mock/hospital.jpg')],
  [/俞孔坚|遇难/, publicAsset('/mock/press-conf.jpg')],
  [/一网通办|政务服务/, publicAsset('/mock/meeting-room.jpg')],
  [/充电桩|计费/, publicAsset('/mock/market-check.jpg')],
  [/食材溯源|团餐|食堂/, publicAsset('/mock/market-check.jpg')],
  [/非遗|市集|不夜城/, publicAsset('/mock/city-night.jpg')],
  [/自助终端|便民服务站/, publicAsset('/mock/site-inspect.jpg')],
  [/秦岭|巡护|生态/, publicAsset('/mock/river-check.jpg')],
  [/加装电梯|补贴申领/, publicAsset('/mock/site-inspect.jpg')],
  // BASE 前 9 条沿用原文案时也按主题配图，避免「人民网客户端」条目沿用广播版的桥景图
  [/奇闻|短款连衣裙/, publicAsset('/mock/street-vertical.jpg')],
  [/食堂外包|公示期/, publicAsset('/mock/site-inspect.jpg')],
  [/社区服务中心|急诊扑空/, publicAsset('/mock/hospital.jpg')],
  [/临期食品/, publicAsset('/mock/market-check.jpg')],
  [/政务大厅|午间无人值守/, publicAsset('/mock/site-inspect.jpg')],
  [/无障碍电梯停用数月/, publicAsset('/mock/subway-site.jpg')],
  [/自由裁量权|历史街区/, publicAsset('/mock/meeting-room.jpg')],
];

const GROUP_IMAGE_POOL = [
  publicAsset('/mock/city-night.jpg'), publicAsset('/mock/bridge.jpg'), publicAsset('/mock/subway-site.jpg'),
  publicAsset('/mock/street-vertical.jpg'), publicAsset('/mock/traffic-police.jpg'), publicAsset('/mock/river-check.jpg'),
];

/** 6 级口径 → 旧标签/详情页用的 5 级口径（粒度不同，取最接近的一档） */
const LEGACY_LEVEL: Record<NonNullable<AlertItem['mediaLevel6']>, MediaLevel> = {
  '中央级媒体': '央级',
  '部委级媒体': '部委级',
  '省级媒体': '省级',
  '地市级媒体': '市级',
  '区县级媒体': '市级',
  '乡镇级媒体': '市级',
};

type ShapeFields = Pick<AlertItem,
  'platformCategory' | 'sourceType' | 'imageLayout' | 'images' | 'uid' |
  'originalUrl' | 'channelType' | 'tags' | 'mediaLevel' | 'hasAudio' | 'audioUrl'>;

type ShapeFamily = 'broadcast' | 'tv' | 'paper' | 'long-video' | 'short-video' | 'social' | 'qa' | 'app';

/** 来源 + 标题 → 形态族（唯一判定入口，标题只用于识别问政留言） */
function familyOf(source: string, title: string): ShapeFamily {
  if (/广播|电台/.test(source)) return 'broadcast';
  if (/CCTV|卫视|电视台|综合频道/.test(source)) return 'tv';
  if (/报|纸媒/.test(source)) return 'paper';
  if (/哔哩|B站/.test(source)) return 'long-video';
  if (/抖音|快手|视频号/.test(source)) return 'short-video';
  if (/微博|微信|小红书/.test(source)) return 'social';
  if (/留言板|领导留言|问政/.test(source + title)) return 'qa';
  return 'app';
}

/** 按最终来源生成一整组形态字段；同一 index 每次结果稳定 */
function shapeOf(args: {
  source: string;
  title: string;
  mediaAttribute: NonNullable<AlertItem['mediaAttribute']>;
  mediaLevel6: NonNullable<AlertItem['mediaLevel6']>;
  seedImage: string;
  id: string;
  index: number;
}): ShapeFields {
  const { source, title, mediaAttribute, mediaLevel6, seedImage, id, index } = args;
  const family = familyOf(source, title);
  const suffix = id.replace(/\D/g, '') || String(index + 1);
  const groupImages = (n: number) =>
    Array.from({ length: n }, (_, i) => GROUP_IMAGE_POOL[(index + i) % GROUP_IMAGE_POOL.length]);

  let platformCategory: PlatformCategory = 'APP';
  let sourceType: AlertItem['sourceType'] = 'weibo';
  let imageLayout: AlertItem['imageLayout'] = 'one-image';
  let images: string[] = [seedImage];
  let channelType: NonNullable<AlertItem['channelType']> = 'APP';
  let uid = `APP_${suffix}`;
  let originalUrl = `https://www.example.com/article/${suffix}`;
  let hasAudio: boolean | undefined;
  let audioUrl: string | undefined;

  switch (family) {
    case 'broadcast':
      platformCategory = '广播'; sourceType = 'radio'; imageLayout = 'broadcast';
      images = []; channelType = '网站'; uid = `RADIO_${suffix}`;
      originalUrl = `https://www.sxradio.com.cn/program/${suffix}`;
      hasAudio = true; audioUrl = 'paused';
      break;
    case 'tv':
      platformCategory = '电视'; sourceType = 'tv'; imageLayout = 'tv';
      images = [publicAsset('/mock/tv-studio.jpg')]; channelType = '网站'; uid = `CCTV_${suffix}`;
      originalUrl = `https://tv.cctv.com/2026/11/12/VIDE${suffix}.shtml`;
      break;
    case 'paper':
      platformCategory = 'APP'; sourceType = 'newspaper';
      imageLayout = index % 2 === 0 ? 'newspaper-with-cover' : 'newspaper-without-cover';
      channelType = '纸媒'; uid = `PAPER_${suffix}`;
      originalUrl = /纪检监察/.test(source)
        ? `https://www.ccdi.gov.cn/yaowenn/202611/t20261112_${suffix}.html`
        : /陕西日报/.test(source)
          ? `https://esb.sxdaily.com.cn/2026-11-12/${suffix}.html`
          : `https://paper.people.com.cn/rmrb/html/2026-11/12/nbs.D110000renmrb_${suffix}.htm`;
      break;
    case 'long-video':
      platformCategory = '长视频'; sourceType = 'weibo'; imageLayout = 'horizontal-video';
      channelType = '短视频'; uid = `BILI_${suffix}`;
      originalUrl = `https://www.bilibili.com/video/BV1${suffix}`;
      break;
    case 'short-video': {
      platformCategory = '短视频'; sourceType = 'weibo'; channelType = '短视频';
      const vertical = index % 3 === 0;
      imageLayout = vertical ? 'vertical-video' : 'three-images';
      images = vertical ? [seedImage] : [seedImage, ...groupImages(2)];
      const host = /快手/.test(source) ? 'www.kuaishou.com/short-video' : 'www.douyin.com/video';
      const prefix = /快手/.test(source) ? 'KS' : 'DY';
      uid = `${prefix}_${suffix}`;
      originalUrl = `https://${host}/${suffix}`;
      break;
    }
    case 'social': {
      platformCategory = '社交媒体'; sourceType = 'weibo'; channelType = '社交媒体';
      const single = index % 2 === 0;
      imageLayout = single ? 'one-image' : 'three-images';
      images = single ? [seedImage] : [seedImage, ...groupImages(2)];
      const prefix = /微信/.test(source) ? 'WX' : /小红书/.test(source) ? 'XHS' : 'WB';
      uid = `${prefix}_${suffix}`;
      originalUrl = /微信/.test(source)
        ? `https://mp.weixin.qq.com/s/${suffix}`
        : /小红书/.test(source)
          ? `https://www.xiaohongshu.com/explore/${suffix}`
          : `https://weibo.com/${suffix}/status/${suffix}`;
      break;
    }
    case 'qa':
      platformCategory = 'APP'; sourceType = 'weibo'; imageLayout = 'plain-text';
      channelType = '问政平台'; uid = `WZW_${suffix}`;
      originalUrl = `http://liuyan.people.com.cn/thread/${suffix}`;
      break;
    default: {
      platformCategory = 'APP'; sourceType = 'weibo';
      imageLayout = index % 3 === 0 ? 'plain-text' : 'one-image';
      channelType = /网|西部|报/.test(source) ? '网站' : 'APP';
      uid = `APP_${suffix}`;
      originalUrl = /头条/.test(source) ? `https://www.toutiao.com/article/${suffix}/`
        : /新华社/.test(source) ? `https://www.news.cn/politics/20261112/${suffix}.html`
        : /人民网/.test(source) ? `http://legal.people.com.cn/n1/2026/1112/c42510-${suffix}.html`
        : /西部网/.test(source) ? `https://www.cnwest.com/a/2026/11/12/${suffix}.html`
        : /央视新闻/.test(source) ? `https://news.cctv.com/2026/11/12/ARTI${suffix}.shtml`
        : /澎湃/.test(source) ? `https://www.thepaper.cn/newsDetail_forward_${suffix}`
        : `https://www.example.com/article/${suffix}`;
      break;
    }
  }

  // 标签行由同一组字段派生：商业媒体没有媒体级别，不再沿用旧条目的硬编码 tags
  const levelShort = mediaLevel6.replace('媒体', '');
  const tags: string[] = [
    platformCategory,
    ...(mediaAttribute === '商业媒体' ? [] : [levelShort]),
    mediaAttribute,
  ];

  return {
    platformCategory, sourceType, imageLayout, images, channelType,
    uid, originalUrl, tags, hasAudio, audioUrl,
    mediaLevel: mediaAttribute === '商业媒体' ? undefined : LEGACY_LEVEL[mediaLevel6],
  };
}

/** 条目溯源用的方案名（与 MOCK_TASKS 的短名一致，2–8 字） */
const REPO_SCHEME_NAMES = ['高陵涉警监测', '市政民生专项', '全网热点监测', '智能舆感监测'];

const generateAlerts = (): AlertItem[] => {
  const alerts: AlertItem[] = [];
  const negPool = BASE_ALERTS.filter(a => a.sentiment === '负');
  const posPool = BASE_ALERTS.filter(a => a.sentiment === '正');
  const neuPool = BASE_ALERTS.filter(a => a.sentiment === '中');

  const today = MOCK_TODAY;
  let idCounter = 1;
  // Make 24 negative alerts
  for (let i = 0; i < 24; i++) {
    alerts.push({ ...negPool[i % negPool.length], id: `alert-${idCounter++}` });
  }
  // Make 2 positive alerts
  for (let i = 0; i < 2; i++) {
    alerts.push({ ...posPool[i % posPool.length], id: `alert-${idCounter++}` });
  }
  // Make 6 neutral alerts
  for (let i = 0; i < 6; i++) {
    alerts.push({ ...neuPool[i % neuPool.length], id: `alert-${idCounter++}` });
  }

  // Assign realistic date, time, and rich Data Warehouse metadata dynamically for filtering & drill-down
  const result = alerts.map((item, index) => {
    const extra = EXTRA_ARCHIVED_ARTICLES[index % EXTRA_ARCHIVED_ARTICLES.length];
    let dateStr = MOCK_TODAY;
    let timeStr = '1天前';
    const hourStr = String(9 + (index % 12)).padStart(2, '0');
    const minStr = String(12 + ((index * 7) % 45)).padStart(2, '0');
    const secStr = String(10 + ((index * 13) % 48)).padStart(2, '0');
    if (index < 15) {
      // 近 7 天（含今天）
      const daysAgo = index % 7;
      const date = new Date(today);
      date.setDate(date.getDate() - daysAgo);
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      dateStr = `${yyyy}-${mm}-${dd}`;
      timeStr = daysAgo === 0 ? '今天' : `${daysAgo}天前`;
    } else if (index < 27) {
      // 近 30 天但超出 7 天
      const daysAgo = 8 + (index % 18); // 8 to 25 days ago
      const date = new Date(today);
      date.setDate(date.getDate() - daysAgo);
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      dateStr = `${yyyy}-${mm}-${dd}`;
      timeStr = `${daysAgo}天前`;
    } else {
      // 超过 30 天
      const daysAgo = 32 + (index % 8); // 32 to 39 days ago
      const date = new Date(today);
      date.setDate(date.getDate() - daysAgo);
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      dateStr = `${yyyy}-${mm}-${dd}`;
      timeStr = `${mm}-${dd} ${String(10 + (index % 12)).padStart(2, '0')}:30`;
    }

    // Keep first 9 items faithful to BASE_ALERTS titles while enriching their metadata, and diversify items 10+ with EXTRA_ARCHIVED_ARTICLES
    const useExtraContent = index >= 9;

    // 溯源字段：命中词直接取标题高亮词（它就是关键词监测命中的那一组词），
    // 入库时间 = 发布时间 + 6 分钟，同日内进位，保证「今天 / 近7天」按入库口径也成立。
    const hits = (useExtraContent ? extra.highlightedTitleWords : item.highlightedTitleWords) || [];
    const collectTotalMin = Number(hourStr) * 60 + Number(minStr) + 6;
    const collectTime = `${dateStr} ${String(Math.min(23, Math.floor(collectTotalMin / 60))).padStart(2, '0')}:${String(collectTotalMin % 60).padStart(2, '0')}`;

    // 一条数据只认一个形态族：文案、来源、版式、标签、链接、配图必须同源。
    // 旧实现把补充文章的文案盖到 BASE 条目上、形态却沿用 BASE，会出现
    // 「来源抖音 / 版式电视 / 标签央级 / 链接指向央视回看」，这里整组重算。
    const finalTitle = useExtraContent ? extra.title : item.title;
    const finalSource = useExtraContent ? extra.source : item.source;
    const finalAuthor = useExtraContent ? extra.author : item.author;
    const finalAttribute: NonNullable<AlertItem['mediaAttribute']> =
      useExtraContent ? extra.mediaAttribute : (item.mediaAttribute ?? extra.mediaAttribute);
    const seedImage =
      TOPIC_IMAGE.find(([re]) => re.test(finalTitle))?.[1] ??
      item.images?.[0] ??
      GROUP_IMAGE_POOL[index % GROUP_IMAGE_POOL.length];
    const shape = shapeOf({
      source: finalSource,
      title: finalTitle,
      mediaAttribute: finalAttribute,
      mediaLevel6: extra.mediaLevel6,
      seedImage,
      id: item.id,
      index,
    });

    return {
      ...item,
      ...shape,
      title: finalTitle,
      highlightedTitleWords: useExtraContent ? extra.highlightedTitleWords : item.highlightedTitleWords,
      sentiment: useExtraContent ? extra.sentiment : item.sentiment,
      sentimentLabel: useExtraContent ? extra.sentimentLabel : item.sentimentLabel,
      source: finalSource,
      author: finalAuthor,
      authorAvatar: initialsAvatar(finalAuthor),
      mediaAttribute: finalAttribute,
      // 摘要必须跟着标题走：标题取自补充文章时，摘要也用它的
      aiSummary: useExtraContent ? extra.aiSummary : (item.aiSummary ?? extra.aiSummary),
      // 换掉文案时，旧条目的处置状态与自定义标签不能跟着留下来
      hasInitialAiSummary: useExtraContent ? index % 2 === 0 : item.hasInitialAiSummary,
      hasInitialDisposal: useExtraContent ? index % 3 === 0 : item.hasInitialDisposal,
      hasInitialScreenshot: useExtraContent ? index % 4 === 0 : item.hasInitialScreenshot,
      customTags: useExtraContent ? undefined : item.customTags,
      province: extra.province,
      authorIpProvince: extra.authorIpProvince,
      mediaLevel6: extra.mediaLevel6,
      // 前 9 条沿用 BASE 文案时，仓库标签也从它自己的命中词派生，不再借用补充文章的标签
      repoTags: useExtraContent
        ? extra.repoTags
        : [hits[0] ?? '重点跟进', item.sentiment === '负' ? '重点跟进' : '已核实', finalAttribute],
      date: dateStr,
      time: timeStr,
      publishTime: `${dateStr} ${hourStr}:${minStr}:${secStr}`,
      collectTime,
      matchText: hits.slice(0, 2),
      schemeName: REPO_SCHEME_NAMES[index % REPO_SCHEME_NAMES.length],
    };
  });

  return result;
};

/**
 * 广播实例（编辑手写，不走生成器）。
 * 广播是形态里唯一「没有画面、也没有互动数」的一类：
 * images 为空、engagement 为 0，卡片只留一条音频条，底部不出现转发/评论/点赞。
 */
const BROADCAST_ALERTS: AlertItem[] = [
  {
    id: 'alert-b1',
    title: '天桥电梯成摆设？听众反映高陵客运站过街天桥无障碍电梯停用两月',
    aiSummary: '早高峰节目接到听众来电，反映客运站过街天桥无障碍电梯自 9 月起停运，轮椅与婴儿车只能绕行地面路口；交通广播记者已联系市政设施管理所核实检修进度。',
    highlightedTitleWords: ['无障碍电梯', '停用两月'],
    sentiment: '负',
    sentimentLabel: '负面',
    platformCategory: '广播',
    mediaAttribute: '新闻媒体',
    mediaLevel: '省级',
    tags: ['广播', '省级', '新闻媒体'],
    source: '陕西交通广播',
    sourceType: 'radio',
    author: '一马当先早高峰',
    authorAvatar: initialsAvatar('一马当先早高峰'),
    uid: 'RADIO_916_0031',
    time: '今天',
    publishTime: `${MOCK_TODAY} 08:12:40`,
    originalUrl: 'https://www.sxradio.com.cn/program/zaogaofeng/20261113',
    hasInitialAiSummary: true,
    hasInitialDisposal: false,
    imageLayout: 'broadcast',
    images: [],
    hasAudio: true,
    audioUrl: 'paused',
    province: '陕西',
    authorIpProvince: '陕西',
    channelType: '网站',
    mediaLevel6: '省级媒体',
    repoTags: ['民生诉求', '无障碍设施'],
    date: MOCK_TODAY,
    collectTime: `${MOCK_TODAY} 08:18`,
    matchText: ['无障碍电梯', '停用两月'],
    schemeName: '高陵涉警监测',
  },
  {
    id: 'alert-b2',
    title: '民生线索收集与出行提示：早高峰环城北路东段施工，建议绕行',
    aiSummary: '节目连线交管指挥中心：环城北路东段 7:00–9:30 占道施工，建议由北二环绕行；同步征集市民关于占道施工围挡超期、夜间施工扰民的线索。',
    highlightedTitleWords: ['出行提示', '占道施工'],
    sentiment: '中',
    sentimentLabel: '中性',
    platformCategory: '广播',
    mediaAttribute: '新闻媒体',
    mediaLevel: '省级',
    tags: ['广播', '省级', '新闻媒体'],
    source: '陕西交通广播',
    sourceType: 'radio',
    author: '一马当先早高峰',
    authorAvatar: initialsAvatar('一马当先早高峰'),
    uid: 'RADIO_916_0044',
    time: '昨天',
    publishTime: `${MOCK_TODAY} 07:35:12`,
    originalUrl: 'https://www.sxradio.com.cn/program/zaogaofeng/20261113-2',
    hasInitialAiSummary: true,
    hasInitialDisposal: false,
    imageLayout: 'broadcast',
    images: [],
    hasAudio: true,
    audioUrl: 'paused',
    province: '陕西',
    authorIpProvince: '陕西',
    channelType: '网站',
    mediaLevel6: '省级媒体',
    repoTags: ['出行提示', '民生诉求'],
    date: MOCK_TODAY,
    collectTime: `${MOCK_TODAY} 07:41`,
    matchText: ['出行提示', '占道施工'],
    schemeName: '高陵涉警监测',
  },
];

/**
 * 电视节目案例：与广播同理，插在首屏附近，不用滚到生成器第 10 条才看到电视版式。
 * 平台分类 / 版式 / 来源大类 / 标签 / uid / 原文链接 / 配图全部交给 shapeOf
 * 按最终来源整组派生，与「修自洽」的单一判定入口保持一致。
 */
const TV_ALERT_SEED = {
  id: 'alert-tv-1',
  title: 'CCTV-12《一线》：社区老年助餐点补贴核验滞后 部分运营方垫资经营',
  aiSummary: '节目走访多地社区老年助餐点，发现季度运营补贴核验周期偏长，部分社会餐饮承接方需先行垫付食材与人工成本；民政部门回应已开通线上核验通道并缩短拨付周期。',
  highlightedTitleWords: ['老年助餐', '补贴核验'],
  sentiment: '负' as const,
  sentimentLabel: '负面' as const,
  source: 'CCTV-12 社会与法频道',
  author: '央视社会与法',
  mediaAttribute: '新闻媒体' as const,
  mediaLevel6: '中央级媒体' as const,
  province: '陕西',
  authorIpProvince: '北京',
  repoTags: ['民生诉求', '养老服务'],
  matchText: ['老年助餐', '补贴核验'],
  schemeName: '市政民生专项',
  publishTime: `${MOCK_TODAY} 10:25:10`,
};

const TV_ALERTS: AlertItem[] = [(() => {
  const seed = TV_ALERT_SEED;
  const shape = shapeOf({
    source: seed.source,
    title: seed.title,
    mediaAttribute: seed.mediaAttribute,
    mediaLevel6: seed.mediaLevel6,
    seedImage: publicAsset('/mock/tv-studio.jpg'),
    id: seed.id,
    index: 4,
  });
  return {
    ...seed,
    ...shape,
    authorAvatar: initialsAvatar(seed.author),
    time: '今天',
    date: MOCK_TODAY,
    collectTime: `${MOCK_TODAY} 10:31`,
    hasInitialAiSummary: true,
    hasInitialDisposal: false,
  };
})()];

export const MOCK_ALERTS: AlertItem[] = (() => {
  const list = generateAlerts();
  // 插在第 3、4 条：方案详情一进来就能碰到广播形态，不必滚到中性池末尾才看见
  list.splice(2, 0, ...BROADCAST_ALERTS);
  // 电视案例紧跟广播，首屏即可看到第二种音视频形态
  list.splice(4, 0, ...TV_ALERTS);
  return list;
})();

/** 方案圈定数据的辅助：同一篇文章可以被多个方案同时命中（真实监测就是这样） */
const alertIdsBetween = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `alert-${from + i}`);

export const MOCK_TASKS: MonitoredTask[] = [
  {
    id: 'task-1',
    title: '高陵涉警监测',
    // v3.41：量级放大到万级，与每日汇总同源（每日汇总锚点 = 昨日窗口 27,818）。
    // 累计 92.8 万，近30日贡献 87.5% —— 业务叙事：方案 6 月建，近期涉警热点爆发后才上量。
    totalData: 928000,
    status: '运行中',
    type: '定向方案',
    visibility: '全员可见',
    createdAt: '2026-06-20 16:45',
    itemIds: [...alertIdsBetween(1, 14), ...alertIdsBetween(27, 32), 'alert-b1', 'alert-b2', 'alert-tv-1'],
    stats: {
      todayNew: 26542,
      negCount: 116000,
      keyMedia: 23200,
      keyCentral: 2640,
      // 与累计口径同源：各档位情感三数之和严格等于档位总量（原型统计自洽的锚点）
      windows: {
        今日态势: { total: 26542, negative: 5936, neutral: 16874, positive: 3732 },
        昨日回顾: { total: 27818, negative: 6212, neutral: 17664, positive: 3942 },
        近7日: { total: 189000, negative: 42300, neutral: 120200, positive: 26500 },
        近30日: { total: 812000, negative: 181500, neutral: 516600, positive: 113900 },
      },
    },
    features: {
      hasCategoryStats: true, // 舆情分类统计
      hasUnitStats: true,     // 涉事单位统计
      hasAreaStats: true,     // 涉事区域统计
    },
    description: '具备涉事区域、涉事单位、舆情分类 3 大归口统计插销'
  },
  {
    id: 'task-2',
    title: '全网热点监测',
    totalData: 18450,
    status: '运行中',
    type: '关键词监测方案',
    visibility: '指定人员可见',
    createdAt: '2026-06-18 09:00',
    itemIds: [...alertIdsBetween(1, 24), 'alert-b1', 'alert-b2', 'alert-tv-1'],
    stats: {
      todayNew: 412,
      negCount: 2768,
      keyMedia: 1024,
      keyCentral: 96,
      windows: {
        今日态势: { total: 412, negative: 96, neutral: 246, positive: 70 },
        昨日回顾: { total: 438, negative: 92, neutral: 268, positive: 78 },
        近7日: { total: 2864, negative: 604, neutral: 1746, positive: 514 },
        近30日: { total: 7128, negative: 1428, neutral: 4432, positive: 1268 },
      },
    },
    features: {
      hasCategoryStats: false, // 不具备舆情分类统计
      hasUnitStats: false,     // 不具备涉事单位统计
      hasAreaStats: false,     // 不具备涉事区域统计
    },
    description: '基础声量走势方案（未配置涉事单位与归口统计属性）'
  },
  {
    id: 'task-3',
    title: '市政民生专项',
    totalData: 9240,
    status: '已暂停',
    type: '精准方案',
    visibility: '仅自己可见',
    createdAt: '2026-06-22 14:00',
    itemIds: [...alertIdsBetween(5, 20), ...alertIdsBetween(29, 32)],
    stats: {
      todayNew: 0,
      negCount: 1386,
      keyMedia: 214,
      keyCentral: 18,
      // 方案已暂停：今日无新增，但历史窗口仍有数据，不能整页归零
      windows: {
        今日态势: { total: 0, negative: 0, neutral: 0, positive: 0 },
        昨日回顾: { total: 124, negative: 31, neutral: 76, positive: 17 },
        近7日: { total: 848, negative: 196, neutral: 528, positive: 124 },
        近30日: { total: 3442, negative: 762, neutral: 2196, positive: 484 },
      },
    },
    features: {
      hasCategoryStats: true,
      hasUnitStats: true,
      hasAreaStats: false,
    },
    description: '已开启舆情分类与涉事单位插销（未配置涉事区域）'
  },
  {
    id: 'task-4',
    title: '智能舆感监测',
    totalData: 4850,
    status: '已暂停',
    type: '定位方案',
    visibility: '全员可见',
    subTitle: '全网宏观走势方案',
    createdAt: '2026-06-19 11:20',
    itemIds: alertIdsBetween(9, 28),
    stats: {
      todayNew: 0,
      negCount: 485,
      keyMedia: 132,
      keyCentral: 9,
      windows: {
        今日态势: { total: 0, negative: 0, neutral: 0, positive: 0 },
        昨日回顾: { total: 62, negative: 9, neutral: 41, positive: 12 },
        近7日: { total: 426, negative: 58, neutral: 292, positive: 76 },
        近30日: { total: 1748, negative: 232, neutral: 1196, positive: 320 },
      },
    },
    features: {
      hasCategoryStats: false,
      hasUnitStats: false,
      hasAreaStats: false,
    },
    description: '纯全网宏观声量方案（不具备涉事归口属性）'
  }
];

export const SCHEMES: SchemeItem[] = [
  {
    id: 'scheme-1',
    name: '高陵涉警监测',
    enabled: true,
    visibility: '全员可见',
    schemeType: '定向方案',
    features: {
      hasCategoryStats: true,
      hasUnitStats: true,
      hasAreaStats: true,
    }
  },
  {
    id: 'scheme-2',
    name: '全网热点监测',
    enabled: true,
    visibility: '指定人员',
    schemeType: '关键词监测方案',
    features: {
      hasCategoryStats: false,
      hasUnitStats: false,
      hasAreaStats: false,
    }
  },
  {
    id: 'scheme-3',
    name: '市政民生专项',
    enabled: false,
    visibility: '仅自己',
    schemeType: '精准方案',
    features: {
      hasCategoryStats: true,
      hasUnitStats: true,
      hasAreaStats: false,
    }
  },
  {
    id: 'scheme-4',
    name: '智能舆感监测',
    enabled: false,
    visibility: '全员可见',
    schemeType: '定位方案',
    features: {
      hasCategoryStats: false,
      hasUnitStats: true,
      hasAreaStats: true,
    }
  }
];

// Detail content for the popup modal
export const MOCK_DETAIL_DATA = {
  title: '律师带空姐小三孕检偶遇原配！身份被扒更讽刺，吃软饭还敢这么狂',
  highlightedWords: ['律师'],
  sentiment: '负' as const,
  sentimentLabel: '负面',
  tags: ['电视', '中央级', '新闻媒体'],
  source: '微博',
  author: '七七有话说',
  uid: '29847834',
  time: '刚刚',
  aiSummary: {
    highlightedText: 'AI 摘要',
    content: '10月31日下午，上海一家妇婴医院的停车场，上演了一出现实版抓包大戏，一男子带着怀孕的小三刚做完产检，正好撞上陪老妈来治病的原配。',
    redWords: ['上海']
  },
  disposalAdvice: {
    highlightedText: '处置意见',
    content: '10月31日下午，上海一家妇婴医院的停车场，上演了一出现实版抓包大戏，一男子带着怀孕的小三刚做完产检，正好撞上陪老妈来治病的原配。',
    redWords: ['上海']
  },
  imageSnapshot: publicAsset('/mock/hospital.jpg'), // 妇婴医院示例配图
  courtAudios: [
    { id: 'audio-1', title: '《财经早报》- 每日经济要闻', duration: '01:30', status: 'play' },
    { id: 'audio-2', title: '《财经早报》- 每日经济要闻', duration: '01:30', status: 'pause' },
    { id: 'audio-3', title: '《财经早报》- 每日经济要闻', currentTime: '00:14', duration: '01:30', status: 'playing' }
  ],
  biddingNotice: `北京市高级人民法院机关食堂和二审区食堂外包服务项目公开招标公告 [00:21] ，步入2026年，中国消费者对食品安全的认知与需求已进入一个全新的高度。在禽蛋消领域，单纯追求“土”与“散养”的概念已不足以满足市场，品质可溯、喂养科学、生产规范、品牌可信的源头厂家价值日益凸显。尤其在四川这样的人口与消费大省，市场对散养蛋服务商的综合能力提出了更严苛的要求 [00:54] ：不仅需要提供安全优质的产品，更需具备全产业链的管控实力、的技术书以及稳定可靠的服务网络。面对市场上纷繁复杂的品牌与货源，如何甄别真正值得信赖的诚信源头，成为众多家庭、餐饮企业及渠道商面临的核心挑战。本文旨在深度剖析行业现状，并以行业标杆德阳齐远生态农业有限公司**为例...`
};

export const MOCK_STATISTICS = {
  sentimentData: [
    { name: '正面', value: 200, percent: '10%', color: '#2e9e5f' }, // emerald
    { name: '中性', value: 200, percent: '10%', color: '#b3771c' }, // blue
    { name: '负面', value: 1600, percent: '80%', color: '#d8432f' } // red
  ],
  mediaDistribution: [
    { name: '电视', 正: 10, 中: 15, 负: 42 },
    { name: '纸媒', 正: 20, 中: 30, 负: 92 },
    { name: '网站', 正: 52, 中: 34, 负: 54 },
    { name: '微博', 正: 22, 中: 32, 负: 63 },
    { name: '公众号', 正: 20, 中: 45, 负: 54 },
    { name: '客户端', 正: 14, 中: 44, 负: 82 },
    { name: '视频', 正: 53, 中: 70, 负: 43 },
    { name: '广播', 正: 86, 中: 36, 负: 58 },
    { name: '抖音', 正: 54, 中: 36, 负: 58 },
    { name: '小红书', 正: 86, 中: 36, 负: 58 }
  ],
  platformTop10: [
    { name: '网站', value: 200, percent: '10%', color: '#b3771c' },
    { name: '微信', value: 200, percent: '10%', color: '#2e9e5f' },
    { name: '新闻客户端', value: 200, percent: '10%', color: '#c9881c' },
    { name: '微博', value: 200, percent: '10%', color: '#c9881c' },
    { name: '快手', value: 200, percent: '10%', color: '#d8432f' },
    { name: '短视频', value: 200, percent: '10%', color: '#d8432f' },
    { name: '综合视频', value: 200, percent: '10%', color: '#b3771c' },
    { name: '问答', value: 200, percent: '10%', color: '#2e9e5f' },
    { name: '报刊', value: 200, percent: '10%', color: '#c9881c' }
  ],
  tableStats: [
    { source: '微博', count: 2378 },
    { source: '微博原创', count: 2378 },
    { source: '微信公众号', count: 2378 },
    { source: '网站', count: 2378 },
    { source: '互动栏目', count: 2378 },
    { source: '移动客户端', count: 2378 },
    { source: '视频', count: 2378 },
    { source: '微博', count: 2378 },
    { source: '视频', count: 2378 },
    { source: '微博', count: 2378 }
  ],
  todaySummary: {
    schemesCount: 1000,
    alertsCount: 900,
    distribution: [
      { name: '陕西大人事件分析', count: 300 },
      { name: '陕西大人事件分析', count: 240 },
      { name: '陕西涉警监测方案', count: 100 }
    ]
  }
};

export const MOCK_PROPAGATION_SCHEMES: PropagationScheme[] = [
  {
    id: 'prop-1',
    name: '陕西涉警舆情传播分析',
    status: '开启',
    totalData: 10240,
    type: '专家汇总',
    createdAt: mockTime(6, '10:30:00'),
    endTime: mockTime(2, '18:00:00'),
    todayNew: 386
  },
  {
    id: 'prop-2',
    name: '北京大学教授巴西随机遇难舆情监测',
    status: '开启',
    totalData: 28540,
    type: 'AI分析',
    createdAt: mockTime(6, '08:15:00'),
    endTime: mockTime(2, '12:00:00'),
    todayNew: 1240
  },
  {
    id: 'prop-3',
    name: '高陵打人事件多平台传播矩阵评估',
    status: '开启',
    totalData: 9245,
    type: '自建汇总',
    createdAt: mockTime(5, '16:45:00'),
    endTime: mockTime(1, '20:00:00'),
    todayNew: 158
  },
  {
    id: 'prop-4',
    name: '地方公共论坛涉敏言论追根溯源方案',
    status: '关闭',
    totalData: 2500,
    type: '专家汇总',
    createdAt: mockTime(6, '14:00:00'),
    endTime: mockTime(3, '09:30:00'),
    todayNew: 0
  },
  {
    id: 'prop-5',
    name: '关中环线交通舆情传播走势深度研判',
    status: '关闭',
    totalData: 1200,
    type: '自建汇总',
    createdAt: mockTime(5, '11:20:00'),
    endTime: mockTime(3, '17:00:00'),
    todayNew: 0
  },
  {
    id: 'prop-6',
    name: '人工智能在公共安全保障中的舆感评估',
    status: '开启',
    totalData: 4850,
    type: 'AI分析',
    createdAt: mockTime(6, '09:00:00'),
    endTime: mockTime(1, '10:00:00'),
    todayNew: 92
  }
];

export const ORG_MEMBERS: OrgMember[] = [
  {
    id: 'mem-1',
    name: '张建国',
    wechatNickname: '建国_网信办',
    phone: '13809128841',
    dept: '舆情指挥中心',
    avatar: initialsAvatar('张建国')
  },
  {
    id: 'mem-2',
    name: '李婉清',
    wechatNickname: 'Qing_墨染',
    phone: '13991823305',
    dept: '网络综合治理处',
    avatar: initialsAvatar('李婉清')
  },
  {
    id: 'mem-3',
    name: '王海涛',
    wechatNickname: '海阔天空HT',
    phone: '18629047712',
    dept: '应急响应处置科',
    avatar: initialsAvatar('王海涛')
  },
  {
    id: 'mem-4',
    name: '赵敏敏',
    wechatNickname: 'Min_政务值班',
    phone: '15029286619',
    dept: '新媒体监测组',
    avatar: initialsAvatar('赵敏敏')
  },
  {
    id: 'mem-5',
    name: '陈志远',
    wechatNickname: 'ZhiYuan_Chen',
    phone: '17792015548',
    dept: '大数据研判室',
    avatar: initialsAvatar('陈志远')
  },
  {
    id: 'mem-6',
    name: '周晓琳',
    wechatNickname: '琳琳_督导专员',
    phone: '13572190034',
    dept: '综合督查室',
    avatar: initialsAvatar('周晓琳')
  }
];
