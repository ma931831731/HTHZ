import {publicAsset} from '../utils/asset';
import React from 'react';
import { X, Check, Clock, ArrowLeft, ArrowUp, Edit3, Shuffle, Plus, Trash2, Search, SlidersHorizontal, Inbox, ChevronDown, AlertTriangle, Database, TrendingUp, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as ReTooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

import { PropagationScheme, AlertItem } from '../types';
import { mockTime, MOCK_TODAY } from '../data';
import { distribute, parseCountText } from '../utils/feed';
import MonitorFeedCard from './MonitorFeedCard';
import DetailSheet from './DetailSheet';
import FilterSheet from './FilterSheet';
import ResultBar from './ResultBar';
import RegionalHeatmapCard from './RegionalHeatmapCard';
import {
  TopicOverviewCard,
  TopicSummaryCard,
  TopicTotalTrendCard,
  TopicDeltaTrendCard,
  TopicChannelTrendCard,
  TopicSentimentTrendCard,
  TopicTimelineCard,
} from './topic/TopicOverviewTrend';
import { TopicProvinceSheet, ProvinceSelection } from './topic/TopicGeo';
import {
  TopicChannelPlatformCard,
  TopicMediaAttrCard,
  TopicSentimentCard,
  TopicActorsCard,
  TopicKeyMediaCard,
} from './topic/TopicStructureActors';
import { TopicOpinionCard, TopicHotListCard, TopicHotWordCard } from './topic/TopicContent';
import {
  computeTopicTrend,
  computeDuration,
  computeTopicStructure,
  computeTopicActors,
  computeTopicContent,
} from '../utils/topicStats';
import { useSearchDimension, matchesSearch, searchPlaceholder } from '../utils/searchScope';
import SearchDimensionSelect from './SearchDimensionSelect';
import VirtualKeyboard from './VirtualKeyboard';
import {
  FeedFilterState,
  defaultFeedFilters,
  topicFilterCapabilities,
  matchesFeedFilters,
  countActiveFilters,
} from '../utils/advancedFilters';

interface GroupKeywordsInputProps {
  initialWords: string[];
  onChange: (words: string[]) => void;
}

function GroupKeywordsInput({ initialWords, onChange }: GroupKeywordsInputProps) {
  const [text, setText] = React.useState(() => initialWords.join(' '));

  React.useEffect(() => {
    const currentJoined = initialWords.join(' ');
    const sanitizedTextWords = text.split(/[\s,，、]+/).filter(Boolean).join(' ');
    if (currentJoined !== sanitizedTextWords) {
      setText(currentJoined);
    }
  }, [initialWords]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setText(val);
    const words = val.split(/[\s,，、]+/).filter(Boolean);
    onChange(words);
  };

  return (
    <div className="w-full">
      <input
        type="text"
        value={text}
        onChange={handleChange}
        placeholder="输入该组的关键词，用空格或逗号等分隔"
        aria-label="输入该组的关键词，用空格或逗号等分隔"
        className="w-full bg-white border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold text-neutral-800 placeholder-neutral-400 outline-none focus:border-blue-500 transition-all shadow-xs"
      />
      <p className="text-[10.5px] text-neutral-400 font-medium mt-1.5 leading-normal">
        💡 直接输入或编辑词语，用<b>空格</b>、<b>逗号</b>或<b>顿号</b>分隔不同的词语
      </p>
    </div>
  );
}

interface PropagationAnalysisDetailProps {
  isOpen: boolean;
  onClose: () => void;
  scheme: PropagationScheme | null;
  /** 收藏＝入库：与预警列表共用 App 级仓库抽屉，话题列表也保留同一套操作 */
  onOpenRepoDrawer?: (item: AlertItem) => void;
  /** 该条是否已在任一仓库（决定星标实心态） */
  isInRepo?: (id: string) => boolean;
  /** AI分析话题一键转为话题汇总（解锁媒体观点、网民观点、评论分布/情感、转发量排名分析） */
  onConvertToHub?: (schemeId: string) => void;
}

// v3.41：分布数据不再写死 2378 —— 以下都是权重/形状，
// 实际数值在组件内从 scheme.totalData 派生（合计严格等于话题总量，与 Hero 同源）
const MOCK_DONUT_BASE = [
  { name: '微博', weight: 812, color: '#c9881c' },
  { name: '微信', weight: 428, color: '#2e9e5f' },
  { name: '新闻客户端', weight: 356, color: '#b3771c' },
  { name: '网站', weight: 246, color: '#b3771c' },
  { name: '短视频', weight: 214, color: '#d8432f' },
  { name: '互动栏目', weight: 132, color: '#c9881c' },
  { name: '综合视频', weight: 118, color: '#b3771c' },
  { name: '报刊', weight: 72, color: '#d8432f' }
];

// 列表行的取数规则：baseIndex 对应环形图平台，ratio 为子集比例（如微博原创占微博的 43.8%）
const MOCK_STATS_LABELS: { label: string; baseIndex: number; ratio?: number }[] = [
  { label: '微博', baseIndex: 0 },
  { label: '微博原创', baseIndex: 0, ratio: 356 / 812 },
  { label: '微信公众号', baseIndex: 1 },
  { label: '网站', baseIndex: 3 },
  { label: '互动栏目', baseIndex: 5 },
  { label: '移动客户端', baseIndex: 2 },
  { label: '视频', baseIndex: 6 },
  { label: '问答', baseIndex: 7 }
];

// 事件进展曲线的形状（0-80 指数），量级在组件内按总量缩放
const MOCK_LINE_BASE = [
  { time: '09:00', value: 65 },
  { time: '', value: 64 },
  { time: '03:00', value: 62 },
  { time: '', value: 60 },
  { time: '04:00', value: 58 },
  { time: '', value: 56 },
  { time: '06:00', value: 54 },
  { time: '', value: 52 },
  { time: '07:00', value: 50 },
  { time: '', value: 48 },
  { time: '08:00', value: 46 }
];

const MOCK_MEDIA = [
  {
    id: 1,
    platform: '微博',
    iconColor: '#d8432f',
    time: '2026-11-07 08:42',
    title: '网传西安高陵某路段行车纠纷引发肢体冲突 警方通报已依法介入调查',
    level: '省部级',
    type: '官媒',
    author: '华商网'
  },
  {
    id: 2,
    platform: '今日头条',
    iconColor: '#d8432f',
    time: '2026-11-07 09:15',
    title: '高陵警方通报：涉事双方已接受调查 伤者伤情稳定无生命危险',
    level: '省部级',
    type: '官媒',
    author: '西安公安'
  },
  {
    id: 3,
    platform: '今日头条',
    iconColor: '#94600f',
    time: '2026-11-07 10:03',
    title: '本地自媒体跟进报道：事发路段监控已调取 周边商户称双方因剐蹭争执',
    level: '地市级',
    type: '商业媒体',
    author: '陕西都市快报'
  }
];

const MOCK_ALL_DATA_RECORDS = [
  {
    id: 'rec-1',
    title: '官方通报关于近期涉高陵网络传言事件的核查与处置说明',
    platform: '微信公众号',
    color: 'bg-emerald-500',
    iconColor: '#2e9e5f',
    time: mockTime(0, '10:30:15'),
    author: '高陵宣传部',
    sentiment: '正面',
    clicks: '12.4万',
    type: '自建渠道'
  },
  {
    id: 'rec-2',
    title: '高陵事件多平台传播特征与网民情绪走势研判分析',
    platform: '移动客户端',
    color: 'bg-blue-500',
    iconColor: '#b3771c',
    time: mockTime(0, '09:15:00'),
    author: '西部网',
    sentiment: '中性',
    clicks: '8.5万',
    type: '省部级媒体'
  },
  {
    id: 'rec-3',
    title: '网络并非法外之地！对散布高陵谣言、煽动对立的账号依法依规关闭',
    platform: '微博',
    color: 'bg-red-500',
    iconColor: '#d8432f',
    time: mockTime(1, '16:45:10'),
    author: '陕西网警巡查执法',
    sentiment: '正面',
    clicks: '22.8万',
    type: '官方通报'
  },
  {
    id: 'rec-4',
    title: '如何理性看待自媒体热点炒作？以高陵事件多平台矩阵传播为例',
    platform: '知乎',
    color: 'bg-blue-600',
    iconColor: '#94600f',
    time: mockTime(1, '14:10:05'),
    author: '舆情观察员-张明',
    sentiment: '中性',
    clicks: '4.2万',
    type: '自媒体'
  },
  {
    id: 'rec-5',
    title: '突发！高陵多部门联合发声，还原打人事件真相，打脸造谣博主',
    platform: '今日头条',
    color: 'bg-red-600',
    iconColor: '#d8432f',
    time: mockTime(2, '18:22:40'),
    author: '环球舆情监测',
    sentiment: '正面',
    clicks: '15.6万',
    type: '中央主流'
  },
  {
    id: 'rec-6',
    title: '网民关注度持续下降：高陵事件传播热度分析与降温趋势预测',
    platform: '综合视频',
    color: 'bg-sky-500',
    iconColor: '#b3771c',
    time: mockTime(2, '11:45:00'),
    author: '融媒体数据中心',
    sentiment: '中性',
    clicks: '3.1万',
    type: '专业评估'
  },
  {
    id: 'rec-7',
    title: '个别博主借高陵打人事件恶意引流，被多方平台封禁处理',
    platform: '抖音',
    color: 'bg-neutral-900',
    iconColor: '#1f1810',
    time: mockTime(3, '14:05:12'),
    author: '封面新闻',
    sentiment: '负面',
    clicks: '32.1万',
    type: '大众媒体'
  }
];

/** 卡片补齐字段（v3.47）：与预警 / 实时监测共用同一张信息流卡片，需要摘要、媒体属性、媒体级别与平台分类 */
const RECORD_MEDIA_META: Record<string, {
  aiSummary: string;
  mediaAttribute: '新闻媒体' | '政务媒体' | '商业媒体';
  mediaLevel6?: '中央级媒体' | '部委级媒体' | '省级媒体' | '地市级媒体' | '区县级媒体' | '乡镇级媒体';
  mediaLevel?: '央级' | '省委' | '省级' | '市级' | '部委级';
  platformCategory: '短视频' | '长视频' | '社交媒体' | 'APP' | '广播' | '电视';
}> = {
  'rec-1': {
    aiSummary: '高陵区宣传部就网络传言发布核查说明，逐条回应事发经过、伤者情况与已采取措施，并提示以官方发布为准。',
    mediaAttribute: '政务媒体',
    mediaLevel6: '区县级媒体',
    mediaLevel: '市级',
    platformCategory: '社交媒体',
  },
  'rec-2': {
    aiSummary: '从平台分布、传播层级与情绪结构三条线复盘扩散过程，指出「短视频首发、资讯号二次放大」的典型路径。',
    mediaAttribute: '新闻媒体',
    mediaLevel6: '省级媒体',
    mediaLevel: '省级',
    platformCategory: 'APP',
  },
  'rec-3': {
    aiSummary: '陕西网警通报依法关闭一批散布谣言、煽动对立的账号，公布处置依据与账号数量，提醒网民不信谣不传谣。',
    mediaAttribute: '政务媒体',
    mediaLevel6: '省级媒体',
    mediaLevel: '省级',
    platformCategory: '社交媒体',
  },
  'rec-4': {
    aiSummary: '以本次事件为例讨论自媒体热点炒作的生成机制，提出「等通报、核信源、不二次传播」的阅读建议。',
    mediaAttribute: '商业媒体',
    platformCategory: 'APP',
  },
  'rec-5': {
    aiSummary: '多部门联合发布调查结论，回放事发时段监控与执法记录，对网传拼接视频逐段比对说明。',
    mediaAttribute: '新闻媒体',
    mediaLevel6: '中央级媒体',
    mediaLevel: '央级',
    platformCategory: 'APP',
  },
  'rec-6': {
    aiSummary: '监测数据显示事件讨论量连续三日回落，新增信息以评论转发为主，判断热度进入自然衰减阶段。',
    mediaAttribute: '新闻媒体',
    mediaLevel6: '地市级媒体',
    mediaLevel: '市级',
    platformCategory: '长视频',
  },
  'rec-7': {
    aiSummary: '平台披露违规账号处置结果：借事件发布不实内容、导流引战的账号被限流或封禁，并公示申诉渠道。',
    mediaAttribute: '新闻媒体',
    mediaLevel6: '省级媒体',
    mediaLevel: '省级',
    platformCategory: '短视频',
  },
};

export default function PropagationAnalysisDetail({ isOpen, onClose, scheme, onOpenRepoDrawer, isInRepo, onConvertToHub }: PropagationAnalysisDetailProps) {
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [showScrollTop, setShowScrollTop] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<'stats' | 'allData' | 'comments'>('stats');
  const [selectedRecordIds, setSelectedRecordIds] = React.useState<string[]>([]);
  const [isBatchManageMode, setIsBatchManageMode] = React.useState(false);
  const [recordTonalOverrides, setRecordTonalOverrides] = React.useState<Record<string, '正面' | '中性' | '负面'>>({});
  const [isTonalPickerOpen, setIsTonalPickerOpen] = React.useState(false);

  // 评论信息移动端筛选状态（情感属性 / 观点匹配 / 评论内容 / 来源 / 时间）
  const [isCmtFilterSheetOpen, setIsCmtFilterSheetOpen] = React.useState(false);
  const [cmtSentiment, setCmtSentiment] = React.useState<'all' | '正面' | '中性' | '负面'>('all');
  const [cmtOpinionMatch, setCmtOpinionMatch] = React.useState<'all' | 'matched' | 'unmatched'>('all');
  const [cmtContentDraft, setCmtContentDraft] = React.useState('');
  const [cmtSourceDraft, setCmtSourceDraft] = React.useState('');
  const [cmtStartDate, setCmtStartDate] = React.useState('');
  const [cmtEndDate, setCmtEndDate] = React.useState('');
  const activeCmtFilterCount =
    (cmtSentiment !== 'all' ? 1 : 0) +
    (cmtOpinionMatch !== 'all' ? 1 : 0) +
    (cmtSourceDraft.trim() ? 1 : 0) +
    (cmtStartDate || cmtEndDate ? 1 : 0);
  const H5_COMMENTS = React.useMemo(
    () => [
      { id: 'hc-1', tonal: '正面' as const, matched: true, opinion: '肯定警方快速响应通报', author: '长安清风', platform: '新浪微博', content: '通报把来龙去脉讲得很清楚，官方响应速度值得肯定。', time: '2026-12-01 16:40' },
      { id: 'hc-2', tonal: '中性' as const, matched: true, opinion: '关注后续依法处置结果', author: '城南观察', platform: '抖音', content: '希望后续处理结果也能及时公开，给公众一个明确交代。', time: '2026-12-01 15:18' },
      { id: 'hc-3', tonal: '负面' as const, matched: true, opinion: '呼吁加强路面秩序管理', author: '三秦行者', platform: '今日头条', content: '类似行车剐蹭纠纷并不少见，日常交通疏导和普法还要加强。', time: '2026-12-01 13:52' },
      { id: 'hc-4', tonal: '正面' as const, matched: false, opinion: '', author: '曲江夜话', platform: '小红书', content: '理性看待不信谣不传谣，等权威部门进一步通报。', time: '2026-12-01 11:25' },
    ],
    [],
  );
  /* 吸顶与监测方案详情同规则（DESIGN §6.12.2）：
     「分段页签 + 搜索筛选」作为一整组 sticky top-0；深色工具栏承载话题名称，
     随 Hero 一起滚走，不再长期占用列表高度。stuck 判定用 rect 比对 + rAF 节流，
     不写死 scrollTop 阈值（键盘弹出会收起 Hero、不同页签组高也不同）。 */
  const [filtersStuck, setFiltersStuck] = React.useState(false);
  const filtersStuckRef = React.useRef(false);
  const stickyRafRef = React.useRef(0);
  const filterGroupRef = React.useRef<HTMLDivElement>(null);
  /** 非分页签方案（AI分析）没有吸顶组，工具栏滚走后需要一枚浮动的返回键 */
  const [toolbarHidden, setToolbarHidden] = React.useState(false);

  const [localSchemeName, setLocalSchemeName] = React.useState(scheme?.name || '');
  const [isEditKeywordsOpen, setIsEditKeywordsOpen] = React.useState(false);
  const [isTransferTopicOpen, setIsTransferTopicOpen] = React.useState(false);
  const [transferStep, setTransferStep] = React.useState<'quota' | 'form'>('quota');
  const [runningTopics, setRunningTopics] = React.useState<Array<{ id: number; name: string; status: '运行中' | '已关闭' }>>([
    { id: 1, name: '高陵打人事件多平台传播矩阵评估', status: '运行中' },
    { id: 2, name: '西安市网约车运营规范网络舆情分析', status: '运行中' },
    { id: 3, name: '陕西非物质文化遗产网络传播热度监测', status: '运行中' }
  ]);

  const openTransferModal = () => {
    setTransferStep('quota');
    setRunningTopics([
      { id: 1, name: '高陵打人事件多平台传播矩阵评估', status: '运行中' },
      { id: 2, name: '西安市网约车运营规范网络舆情分析', status: '运行中' },
      { id: 3, name: '陕西非物质文化遗产网络传播热度监测', status: '运行中' }
    ]);
    setIsTransferTopicOpen(true);
  };

  const [keywordGroups, setKeywordGroups] = React.useState<string[][]>([
    ['巴西', '遇难', '抢劫'],
    ['安全', '学者', '打人']
  ]);
  const [excludeKeyword, setExcludeKeyword] = React.useState<string>('广告 垃圾营销 辟谣');
  const [excludePlatforms, setExcludePlatforms] = React.useState<string[]>([]);
  const [tempExcludeKeyword, setTempExcludeKeyword] = React.useState<string>('');
  const [tempGroups, setTempGroups] = React.useState<string[][]>([]);
  const [editKwInputMode, setEditKwInputMode] = React.useState<'multiline' | 'combo'>('multiline');
  const [editKwDraft, setEditKwDraft] = React.useState('');
  const [editPrimaryKwDraft, setEditPrimaryKwDraft] = React.useState('');
  const [editSecondaryKwDraft, setEditSecondaryKwDraft] = React.useState('');
  const [tempExcludeList, setTempExcludeList] = React.useState<string[]>([]);
  const [tempExcludeInput, setTempExcludeInput] = React.useState('');
  const [tempExcludePlatforms, setTempExcludePlatforms] = React.useState<string[]>([]);
  const [tempExcludePlatformInput, setTempExcludePlatformInput] = React.useState('');
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = React.useState(false);
  const [showConvertConfirm, setShowConvertConfirm] = React.useState(false);

  const handleConvertAiToHub = () => {
    if (!scheme) return;
    onConvertToHub?.(scheme.id);
    setToastMessage('已一键转为话题汇总，已解锁媒体观点、网民观点、评论与转发分析');
  };

  const commitTempExcludeKeywords = () => {
    const tokens = tempExcludeInput.split(/[\s,，、]+/).map((s) => s.trim()).filter(Boolean);
    if (tokens.length === 0) return;
    setTempExcludeList((prev) => Array.from(new Set([...prev, ...tokens])));
    setTempExcludeInput('');
  };

  const commitTempExcludePlatforms = () => {
    const tokens = tempExcludePlatformInput.split(/[\s,，、]+/).map((s) => s.trim()).filter(Boolean);
    if (tokens.length === 0) return;
    setTempExcludePlatforms((prev) => Array.from(new Set([...prev, ...tokens])));
    setTempExcludePlatformInput('');
  };
  
  const today = new Date();
  const formatDateString = (d: Date) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };
  
  const minDate = formatDateString(today);
  const maxDate = formatDateString(new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000));
  const [selectedConfirmDate, setSelectedConfirmDate] = React.useState(
    formatDateString(new Date(today.getTime() + 1 * 24 * 60 * 60 * 1000))
  );
  const [selectedTransferDate, setSelectedTransferDate] = React.useState(
    formatDateString(new Date(today.getTime() + 1 * 24 * 60 * 60 * 1000))
  );

  const [tempTopic, setTempTopic] = React.useState('');
  const [groupInputs, setGroupInputs] = React.useState<Record<number, string>>({});
  const [editingWord, setEditingWord] = React.useState<{ groupIdx: number; wordIdx: number } | null>(null);
  const [editingValue, setEditingValue] = React.useState('');
  const [toastMessage, setToastMessage] = React.useState('');
  const [deleteConfirmIndex, setDeleteConfirmIndex] = React.useState<number | null>(null);
  
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchDimension] = useSearchDimension();
  const [isKeyboardOpen, setIsKeyboardOpen] = React.useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = React.useState(false);
  /** 话题「全部信息」不是精准方案上下文：按精简条件处理（v3.19，
   *  没有智能分析 / 快捷开关 / 重复·历史数据 / 信息类型，DESIGN §6.12.18）；
   *  v3.24 起再去掉预警状态——PC 端该上下文没有这一项。
   *  这份 caps 同时喂给列表过滤、生效计数和筛选抽屉，保证隐藏项既不显示也不参与过滤。 */
  const [feedFilters, setFeedFilters] = React.useState<FeedFilterState>(defaultFeedFilters);
  const propFilterCaps = topicFilterCapabilities();
  const [selectedDetailAlert, setSelectedDetailAlert] = React.useState<AlertItem | null>(null);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = React.useState(false);
  const [deletedRecordIds, setDeletedRecordIds] = React.useState<string[]>([]);
  /** v3.43：地域卡点省份后的明细抽屉（发布区域 / IP 属地两种口径共用） */
  const [provinceSelection, setProvinceSelection] = React.useState<ProvinceSelection | null>(null);

  const renderHighlightedTitle = (title: string, highlightedWords: string[]) => {
    if (!highlightedWords || highlightedWords.length === 0) return title;
    const regex = new RegExp(`(${highlightedWords.join('|')})`, 'gi');
    const parts = title.split(regex);
    return (
      <>
        {parts.map((part, index) => {
          const isHighlighted = highlightedWords.some(w => w.toLowerCase() === part.toLowerCase());
          return isHighlighted ? (
            <span key={index} className="text-red-600 font-bold">
              {part}
            </span>
          ) : (
            part
          );
        })}
      </>
    );
  };

  const mapRecordToAlertItem = (record: typeof MOCK_ALL_DATA_RECORDS[0]): AlertItem => {
    let sourceType: 'weibo' | 'tv' | 'newspaper' = 'newspaper';
    if (record.platform === '微博') {
      sourceType = 'weibo';
    } else if (record.platform === '电视') {
      sourceType = 'tv';
    }

    let imageLayout: AlertItem['imageLayout'] = 'plain-text';
    let images: string[] = [publicAsset('/mock/meeting-room.jpg')];

    if (record.id === 'rec-1') {
      imageLayout = 'one-image';
      images = [publicAsset('/mock/site-inspect.jpg')];
    } else if (record.id === 'rec-2') {
      imageLayout = 'three-images';
      images = [
        publicAsset('/mock/meeting-room.jpg'),
        publicAsset('/mock/market-check.jpg'),
        publicAsset('/mock/factory.jpg')
      ];
    } else if (record.id === 'rec-3') {
      imageLayout = 'plain-text';
      images = [publicAsset('/mock/press-conf.jpg')];
    } else if (record.id === 'rec-4') {
      imageLayout = 'plain-text';
      images = [publicAsset('/mock/meeting-room.jpg')];
    } else if (record.id === 'rec-5') {
      imageLayout = 'newspaper-with-cover';
      images = [publicAsset('/mock/meeting-room.jpg')];
    } else if (record.id === 'rec-6') {
      imageLayout = 'horizontal-video';
      images = [publicAsset('/mock/city-night.jpg')];
    } else if (record.id === 'rec-7') {
      imageLayout = 'vertical-video';
      images = [publicAsset('/mock/street-vertical.jpg')];
    }

    const meta = RECORD_MEDIA_META[record.id];

    return {
      id: record.id,
      title: record.title,
      aiSummary: meta?.aiSummary,
      mediaAttribute: meta?.mediaAttribute,
      mediaLevel6: meta?.mediaLevel6,
      mediaLevel: meta?.mediaLevel,
      platformCategory: meta?.platformCategory,
      highlightedTitleWords: ['高陵', '传言', '打人', '谣言'],
      sentiment: record.sentiment === '正面' ? '正' : record.sentiment === '负面' ? '负' : '中',
      sentimentLabel: record.sentiment,
      tags: [record.platform, record.type],
      source: record.platform,
      sourceType,
      author: record.author,
      uid: '4561354',
      time: record.time,
      date: record.time.substring(0, 10),
      imageLayout,
      images,
      // v3.70：话题数据层本来就有阅读量（clicks，如「12.4万」），此前只躺在记录里没上卡片；
      // 解析成数值交给 engagementOf 优先使用，列表与详情页读到同一个阅读量。
      readCount: parseCountText(record.clicks),
    };
  };

  const isTabbed = scheme?.type === '专家汇总' || scheme?.type === '自建汇总';

  React.useEffect(() => {
    if (scheme) {
      setLocalSchemeName(scheme.name);
    }
  }, [scheme]);

  React.useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage('');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  React.useEffect(() => {
    if (isEditKeywordsOpen) {
      setTempGroups(keywordGroups.map(group => [...group]));
      setTempExcludeKeyword(excludeKeyword);
      setTempExcludeList(excludeKeyword.split(/[\s,，、]+/).map((s) => s.trim()).filter(Boolean));
      setTempExcludeInput('');
      setTempExcludePlatforms([...excludePlatforms]);
      setTempExcludePlatformInput('');
      setEditKwInputMode('multiline');
      setEditKwDraft('');
      setEditPrimaryKwDraft('');
      setEditSecondaryKwDraft('');
    }
  }, [isEditKeywordsOpen, keywordGroups, excludeKeyword, excludePlatforms]);

  React.useEffect(() => {
    if (isTransferTopicOpen) {
      setTempTopic(localSchemeName);
    }
  }, [isTransferTopicOpen, localSchemeName]);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab('stats');
      // 换话题 / 重新进入时回到顶部，吸顶状态一并归位
      filtersStuckRef.current = false;
      setFiltersStuck(false);
      setToolbarHidden(false);
      if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
    }
  }, [isOpen, scheme]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollTop, clientHeight } = el;

    // Check if scrolled past one screen height (clientHeight)
    setShowScrollTop(scrollTop > clientHeight);
    setToolbarHidden(scrollTop > 52);

    // 吸顶判定：直接比对吸顶组与滚动容器的 top（与监测方案详情一致）
    if (stickyRafRef.current) return;
    stickyRafRef.current = window.requestAnimationFrame(() => {
      stickyRafRef.current = 0;
      const group = filterGroupRef.current;
      if (!el || !group) return;
      const stuck = group.getBoundingClientRect().top <= el.getBoundingClientRect().top + 1;
      if (stuck !== filtersStuckRef.current) {
        filtersStuckRef.current = stuck;
        setFiltersStuck(stuck);
      }
    });
  };

  React.useEffect(() => {
    // 切页签会改变吸顶组高度（「数据统计」没有搜索行）、键盘弹出会收起 Hero，
    // 两者都会让吸顶阈值变化，重算一次避免投影 / 返回键状态滞留
    handleScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, isKeyboardOpen]);

  const scrollToTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!isOpen) return null;

  /** 时间只保留到分钟，避免首屏被秒级数字占满 */
  const fmtTime = (t?: string) => (t ? t.slice(0, 16) : '');
  const rawTopicTitle = localSchemeName || scheme?.name || '话题详情';
  /** 顶部只展示话题名称本身，去掉方案模板后缀「多平台传播矩阵评估」 */
  const topicTitle = rawTopicTitle.replace(/多平台传播矩阵评估\s*$/, '').trim() || rawTopicTitle;
  const total = scheme?.totalData ?? 0;
  const todayNew = scheme?.todayNew ?? 0;
  /** 时间范围终点：运行中的话题统计到「至今」，关闭的取结束时间 */
  const isRunning = (scheme?.status ?? '开启') === '开启';

  /** v3.43：地域卡点省份 → 明细抽屉（地区条数由热力图按 target 派生，占比与总量同源） */
  const handleProvinceSelect = (mode: '发布区域' | 'IP属地', name: string, count: number) => {
    setProvinceSelection({
      mode,
      name,
      count,
      percent: total > 0 ? (count / total) * 100 : 0,
    });
  };

  // v3.41：统计分布从话题总量派生 —— 环形图 / 列表 / 曲线全部与 Hero 总量同源
  // v3.43：数据统计页扩为 15 张卡，全部从同一锚点派生（见 utils/topicStats.ts）
  const rangeEnd = isRunning ? `${MOCK_TODAY} 23:59:59` : (scheme?.endTime ?? '');
  const trend = computeTopicTrend(total, scheme?.createdAt, rangeEnd, todayNew);
  const structure = computeTopicStructure(total);
  const actors = computeTopicActors(total, structure.mediaLevels);
  const contentData = computeTopicContent(total);

  return (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 220 }}
      role="region"
      aria-label="话题传播分析详情"
      className="absolute inset-0 bg-[#f7f1e3] z-[100] flex flex-col overflow-hidden text-neutral-800"
    >
      {/* 深色工具栏滚走后的返回入口：分页签方案由吸顶组内的返回键接管，
          非分页签方案（AI分析）没有吸顶组，这里补一枚左上浮动返回键。 */}
      <AnimatePresence>
        {!isTabbed && toolbarHidden && (
          <motion.button
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onClick={onClose}
            aria-label="返回话题列表"
            title="返回话题列表"
            className="absolute left-4 top-3 z-[110] w-9 h-9 rounded-full bg-white/95 shadow-[0_4px_12px_rgba(0,0,0,0.18)] border border-neutral-100 flex items-center justify-center text-[#6d5f48] active:bg-neutral-50 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Floating Buttons Container：只留「回顶」 */}
      <div className="absolute right-6 flex flex-col gap-3 z-[110]" style={{ bottom: '20%' }}>
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              onClick={scrollToTop}
              aria-label="回到顶部"
              title="回到顶部"
              className="w-12 h-12 bg-white rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] flex items-center justify-center border border-neutral-100 text-neutral-600 active:bg-neutral-50 transition-colors"
            >
              <ArrowUp className="w-5 h-5 stroke-[2.5]" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* 2. Scrollable Body */}
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto scrollbar-none pb-12 relative"
      >
        {/* Dark Toolbar：话题名称与深色 Hero 同属「随内容滚走」区块（对齐监测方案 Hero）。
            不再 sticky —— 滚过后 52px 全数还给数据列表，返回入口由吸顶筛选组接管。 */}
        <div id="prop-topic-toolbar" className="relative h-[52px] bg-[#31200e] px-4 flex items-center justify-between shrink-0">
          <button 
            onClick={onClose}
            aria-label="返回话题列表"
            className="tap-44 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 active:bg-white/20 transition-colors"
            title="返回话题列表"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
          <h1 className="absolute left-1/2 -translate-x-1/2 max-w-[62%] truncate text-[13.5px] font-bold tracking-tight text-white/90">
            {topicTitle}
          </h1>
          <div className="w-8 h-8" />
        </div>

        {/* Hero 概览卡（深咖渐变，与主页同源）；「全部信息」聚焦搜索时收起，把空间让给结果列表 */}
        <div className={`relative overflow-hidden bg-gradient-to-br from-[#3a2410] via-[#31200e] to-[#4a2d13] px-4 pt-3 pb-10 ${
          isKeyboardOpen && activeTab === 'allData' ? 'hidden' : ''
        }`}>
          {/* 装饰层：右上暖金光晕 + 两枚细环，纯视觉，不进读屏 */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-10 -top-14 w-40 h-40 rounded-full bg-[#ffd98c]/[0.12] blur-2xl" />
            <div className="absolute -left-14 -bottom-4 w-36 h-36 rounded-full border border-[#ffd98c]/10" />
          </div>

          <div className="relative">
            {/* 状态 + 类型 */}
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 h-[22px] px-2 rounded-full text-[10.5px] font-bold border ${
                isRunning
                  ? 'bg-[#3ec981]/12 border-[#3ec981]/30 text-[#7fe0ab]'
                  : 'bg-white/[0.07] border-white/12 text-white/55'
              }`}>
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    isRunning ? 'bg-[#3ec981] animate-pulse' : 'bg-white/35'
                  }`}
                />
                {scheme?.status || '开启'}
              </span>
              <span className="inline-flex items-center h-[22px] px-2 rounded-full bg-white/10 border border-white/15 text-[10.5px] font-bold text-[#ffd98c]">
                {scheme?.type || '专家汇总'}
              </span>
            </div>

            {/* 三个核心指标一行展示：总量 / 来源平台 / 热门平台 */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-3 py-2.5">
                <div className="flex items-center gap-1 text-[10.5px] font-bold text-white/60">
                  <Database className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>总量</span>
                </div>
                <div className="mt-1 flex items-baseline gap-0.5">
                  <span className="text-[19px] leading-none font-black text-white tabular-nums tracking-tight truncate">
                    {total.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-bold text-white/40">条</span>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-3 py-2.5">
                <div className="text-[10.5px] font-bold text-white/60 truncate">
                  来源平台
                </div>
                <div className="mt-1 flex items-baseline gap-0.5">
                  <span className="text-[19px] leading-none font-black text-white tabular-nums tracking-tight">
                    8
                  </span>
                  <span className="text-[10px] font-bold text-white/40">个</span>
                </div>
              </div>

              <div className="rounded-2xl bg-[#ffd98c]/[0.10] border border-[#ffd98c]/25 px-3 py-2.5">
                <div className="text-[10.5px] font-bold text-[#ffd98c]/75 truncate">
                  热门平台
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-[18px] leading-none font-black text-[#ffd98c] tracking-tight truncate">
                    抖音
                  </span>
                </div>
              </div>
            </div>

            {/* 时间范围：单独一行，完整展示起止时间 */}
            <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-white/60">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate tabular-nums">
                {fmtTime(scheme?.createdAt) || mockTime(6, '10:30')}
                <span className="text-white/30 mx-1">→</span>
                {isRunning ? '至今' : (fmtTime(scheme?.endTime) || '至今')}
              </span>
            </div>

            {/* 企微 H5 / 微信 H5 专属：单行展示当前汇总进度（无鱼骨图） */}
            <div
              className="mt-2.5 flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-white/[0.08] border border-white/12"
              aria-label="当前汇总进度"
            >
              <span className="text-[10.5px] font-bold text-[#ffd98c] shrink-0 whitespace-nowrap">
                汇总进度
              </span>
              <div className="flex-1 min-w-0 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#3ec981] to-[#ffd98c] transition-all duration-500"
                  style={{ width: isRunning ? '78%' : '100%' }}
                />
              </div>
              <span className="text-[10.5px] font-semibold text-white/85 shrink-0 whitespace-nowrap tabular-nums">
                {isRunning ? '7/9 媒体分布分析中 · 78%' : '已完成 9/9 · 100%'}
              </span>
            </div>

            {scheme?.type === 'AI分析' && (
              <div className="flex gap-2.5 mt-3">
                <button 
                  onClick={() => setIsEditKeywordsOpen(true)}
                  className="flex-1 py-2 px-3 bg-white/10 border border-white/15 text-white/85 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all hover:bg-white/20"
                >
                  <Edit3 className="w-3.5 h-3.5 text-white/60 stroke-[2.5]" />
                  <span>编辑关键词</span>
                </button>
                <button 
                  onClick={() => setShowConvertConfirm(true)}
                  className="flex-1 py-2 px-3 bg-[#ffd98c]/15 border border-[#ffd98c]/35 text-[#ffd98c] font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all hover:bg-[#ffd98c]/25 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#ffd98c] stroke-[2.5]" />
                  <span>一键汇总</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Content Sheet（米色圆角托起） */}
        <div className={`bg-[#f7f1e3] rounded-t-[20px] relative ${
          isKeyboardOpen && activeTab === 'allData' ? '' : '-mt-5'
        }`}>
        {/* ===== 吸顶组：分段页签 + 搜索筛选（与「监测方案详情」v3.0 完全同规则）=====
            整组 sticky top-0；深色工具栏承载话题名称，随 Hero 一起滚走。
            吸顶时页签行左侧淡入返回键（常驻 32px 占位，避免页签宽度跳变）。 */}
        {isTabbed && (
          <div ref={filterGroupRef} className="sticky top-0 z-30 shrink-0">
            {/* v3.30：页签改为白底纯文字 + 短下划线，对齐实时监测（去 iOS 分段底色/圆角） */}
            <div className={`bg-white flex border-b border-[#eadfc8] px-2 items-center transition-shadow ${
              filtersStuck ? 'shadow-[0_2px_10px_rgba(49,32,14,0.08)]' : ''
            }`}>
              {/* 返回键常驻占位（32px），仅吸顶时淡入：避免跨阈值时页签宽度跳变 */}
              <button
                aria-label="返回话题列表"
                aria-hidden={!filtersStuck}
                tabIndex={filtersStuck ? 0 : -1}
                title="返回话题列表"
                onClick={onClose}
                className={`tap-44 w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#6d5f48] active:bg-[#f5eddd] shrink-0 cursor-pointer transition-opacity duration-150 ${
                  filtersStuck ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
              </button>
              <button
                id="topic-subtab-stats"
                data-tab-key="stats"
                aria-pressed={activeTab === 'stats'}
                onClick={() => setActiveTab('stats')}
                className={`flex-1 py-2.5 text-[14px] font-bold text-center transition-all relative ${
                  activeTab === 'stats' ? 'text-[#b3771c]' : 'text-neutral-500 hover:text-neutral-700'
                }`}
              >
                传播分析
                {activeTab === 'stats' && (
                  <div className="absolute bottom-0 left-[30%] right-[30%] h-[3px] bg-[#b3771c] rounded-full" />
                )}
              </button>
              <button
                id="topic-subtab-allInfo"
                data-tab-key="allInfo"
                aria-pressed={activeTab === 'allData'}
                onClick={() => setActiveTab('allData')}
                className={`flex-1 py-2.5 text-[14px] font-bold text-center transition-all relative ${
                  activeTab === 'allData' ? 'text-[#b3771c]' : 'text-neutral-500 hover:text-neutral-700'
                }`}
              >
                全部信息
                {activeTab === 'allData' && (
                  <div className="absolute bottom-0 left-[30%] right-[30%] h-[3px] bg-[#b3771c] rounded-full" />
                )}
              </button>
              <button
                id="topic-subtab-comments"
                data-tab-key="comments"
                aria-pressed={activeTab === 'comments'}
                onClick={() => setActiveTab('comments')}
                className={`flex-1 py-2.5 text-[14px] font-bold text-center transition-all relative ${
                  activeTab === 'comments' ? 'text-[#b3771c]' : 'text-neutral-500 hover:text-neutral-700'
                }`}
              >
                评论信息
                {activeTab === 'comments' && (
                  <div className="absolute bottom-0 left-[30%] right-[30%] h-[3px] bg-[#b3771c] rounded-full" />
                )}
              </button>
            </div>

            {/* 全部信息搜筛栏（无底部分隔线） */}
            {activeTab === 'allData' && (
              <div className="bg-[#f7f1e3] px-3.5 pt-1.5 pb-1.5">
                <div className="flex items-center gap-2">
                  <div className={`flex-1 h-[34px] bg-white rounded-[10px] flex items-center px-2.5 border transition-all ${
                    isKeyboardOpen
                      ? 'border-[#dccdb0]'
                      : 'border-[#e8dcc2] focus-within:border-[#b3771c]'
                  }`}>
                    <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <SearchDimensionSelect onOpen={() => setIsKeyboardOpen(false)} />
                    <span className="w-px h-3.5 bg-black/10 mx-1 shrink-0" />
                    <input
                      type="text"
                      data-search-input
                      placeholder={searchPlaceholder(searchDimension)}
                      aria-label={searchPlaceholder(searchDimension)}
                      enterKeyHint="search"
                      onFocus={() => setIsKeyboardOpen(true)}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 ml-2 text-[12.5px] text-neutral-800 outline-none placeholder-neutral-400 tracking-tight bg-transparent pr-1 font-medium"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        aria-label="清空搜索内容"
                        className="w-4 h-4 rounded-full bg-neutral-300 flex items-center justify-center text-white shrink-0 cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>

                  <button
                    id="prop-filter-sheet-toggle-btn"
                    aria-label={`高级筛选${countActiveFilters(feedFilters, propFilterCaps) > 0 ? `，已生效 ${countActiveFilters(feedFilters, propFilterCaps)} 项` : ''}`}
                    onClick={() => setIsFilterSheetOpen(true)}
                    className={`relative h-[34px] px-2.5 rounded-[10px] border flex items-center justify-center gap-1 text-[12px] font-bold shrink-0 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                      countActiveFilters(feedFilters, propFilterCaps) > 0
                        ? 'bg-[#faf1dc] border-[#eccf9a] text-[#94600f]'
                        : 'bg-white border-[#e8dcc2] text-[#6d5f48]'
                    }`}
                    title="高级筛选"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 stroke-[2.2]" />
                    <span>筛选</span>
                    {countActiveFilters(feedFilters, propFilterCaps) > 0 && (
                      <span className="ml-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#b3771c] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                        {countActiveFilters(feedFilters, propFilterCaps)}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {(!isTabbed || activeTab === 'stats') && (
          <div className="px-4 pt-3 pb-4">
            {/* 01 事件概览（核心指标已合并至顶部 Hero 一行，此处直接展示事件概述） */}
            <div className="space-y-3">
              <TopicSummaryCard structure={structure} total={total} />
            </div>

            {/* 02 传播脉络（与 V8 PC 端顺序一致：媒体首发 → 全量 → 增量 → 环节） */}
            <div className="space-y-3 mt-5">
              <TopicTimelineCard media={MOCK_MEDIA} />
              <TopicTotalTrendCard trend={trend} />
              <TopicDeltaTrendCard trend={trend} />
              <TopicChannelTrendCard trend={trend} />
            </div>

            {/* 03 媒体分析（与 V8 PC 端顺序一致，已删除发布区域热力分布模块） */}
            <div className="space-y-3 mt-5">
              <TopicChannelPlatformCard structure={structure} total={total} />
              <TopicMediaAttrCard structure={structure} />
              <TopicSentimentCard structure={structure} />
              <TopicSentimentTrendCard trend={trend} />
              <TopicActorsCard actors={actors} />
              <TopicKeyMediaCard actors={actors} />
            </div>

            {/* 04 观点分析（AI分析模式不展示媒体观点/网民观点/评论分布/评论情感/转发量排名，一键汇总确认转化后展示） */}
            {scheme?.type !== 'AI分析' && (
              <div className="space-y-3 mt-5">
                <TopicOpinionCard content={contentData} />
              </div>
            )}

            {/* 05 热点分析（全网热榜分布 + 全网热词分析排名） */}
            <div className="space-y-3 mt-5">
              <TopicHotListCard />
              <TopicHotWordCard content={contentData} />
            </div>
          </div>
        )}

        {/* Tab 2 Panel: 全部信息（搜索与筛选已上移到吸顶组，这里只放结果列表） */}
        {isTabbed && activeTab === 'allData' && (
          <div id="prop-alldata-panel" className={`animate-fade-in flex flex-col transition-all duration-300 ${isKeyboardOpen ? 'pb-[340px]' : 'pb-6'}`}>
            {/* List of Data Records */}
            <div className="px-4 space-y-3">
              {(() => {
                const filtered = MOCK_ALL_DATA_RECORDS.filter((item) => {
                  if (deletedRecordIds.includes(item.id)) return false;
                  const alertItem = mapRecordToAlertItem(item);
                  
                  // 0. 搜索：与信息列表共用「综合搜索 + 维度」同一条规则
                  if (!matchesSearch(alertItem, searchQuery, searchDimension)) return false;

                  // 0.5 Exclude keyword filter
                  if (excludeKeyword.trim() !== '') {
                    const words = excludeKeyword.split(/[\s,，、]+/).filter(Boolean);
                    if (words.length > 0) {
                      const titleLower = alertItem.title.toLowerCase();
                      const authorLower = alertItem.author.toLowerCase();
                      const sourceLower = alertItem.source.toLowerCase();
                      const hasExcluded = words.some(w => {
                        const wordLower = w.toLowerCase();
                        return titleLower.includes(wordLower) || authorLower.includes(wordLower) || sourceLower.includes(wordLower);
                      });
                      if (hasExcluded) return false;
                    }
                  }

                  // 全量高级筛选：与信息列表共用同一份规则（顺带修掉旧版写死 2026-06 时间窗口）
                  if (!matchesFeedFilters(alertItem, feedFilters, propFilterCaps)) return false;

                  return true;
                });

                // 按数据层原有顺序（时间倒序）展示，v3.42 起不再提供排序切换
                const sorted = filtered;

                return (
                  <>
                    <div className="flex items-center justify-between gap-2 py-1 text-[11.5px]">
                      <span className="text-[#8c7d63] font-bold">共 {sorted.length} 条</span>
                    </div>
                    <div className="space-y-2.5">
                      {sorted.length === 0 ? (
                        <div className="bg-white rounded-2xl py-12 flex flex-col items-center text-neutral-400">
                          <Inbox className="w-12 h-12 stroke-[1.2] mb-2 text-neutral-300" />
                          <p className="text-xs font-bold text-neutral-400">抱歉！暂无数据...</p>
                        </div>
                      ) : (
                        sorted.map((item) => {
                          const baseAlert = mapRecordToAlertItem(item);
                          const overrideTonal = recordTonalOverrides[item.id];
                          const alertItem = overrideTonal
                            ? { ...baseAlert, sentiment: overrideTonal }
                            : baseAlert;
                          const sentLabel =
                            alertItem.sentiment === '正'
                              ? '正面'
                              : alertItem.sentiment === '负'
                                ? '负面'
                                : '中性';
                          const sentCls =
                            alertItem.sentiment === '正'
                              ? 'bg-[#e9f6ee] text-[#1b673d] border-[#a9dcbc]'
                              : alertItem.sentiment === '负'
                                ? 'bg-[#fdeae4] text-[#b53220] border-[#f4c5b9]'
                                : 'bg-[#f5efe0] text-[#7a6a52] border-[#e6dbc4]';
                          return (
                            <article
                              key={item.id}
                              onClick={() => {
                                setSelectedDetailAlert(alertItem);
                                setIsDetailSheetOpen(true);
                              }}
                              className="bg-white rounded-xl p-3 border border-[#eae1cf] shadow-2xs space-y-2 active:bg-[#faf6ec] cursor-pointer"
                            >
                              <div className="flex items-start gap-1.5">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 mt-0.5 ${sentCls}`}>
                                  {sentLabel}
                                </span>
                                <h4 className="text-[13px] font-bold text-[#2c2012] leading-snug line-clamp-1 flex-1 min-w-0">
                                  {renderHighlightedTitle(alertItem.title, alertItem.highlightedTitleWords || [])}
                                </h4>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[#8c7d63]">
                                <span className="truncate">
                                  {alertItem.source}{alertItem.author ? ` · ${alertItem.author}` : ''}
                                </span>
                                <span className="font-mono tabular-nums shrink-0">
                                  {alertItem.time}
                                </span>
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>

                    {/* 移动端批量管理底部操作条（修改调性 & 批量删除仅选中数据可操作） */}
                    {isBatchManageMode && (
                      <div className="sticky bottom-2 mt-3 bg-white/95 backdrop-blur border border-[#e8dcc2] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-lg z-30">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedRecordIds(
                              selectedRecordIds.length === sorted.length
                                ? []
                                : sorted.map((r) => r.id)
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#593E1A] cursor-pointer"
                        >
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                              sorted.length > 0 && selectedRecordIds.length === sorted.length
                                ? 'bg-[#b3771c] border-[#b3771c] text-white'
                                : 'border-[#d6cab3]'
                            }`}
                          >
                            {sorted.length > 0 && selectedRecordIds.length === sorted.length && (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                          </span>
                          <span>全选({selectedRecordIds.length})</span>
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={selectedRecordIds.length === 0}
                            onClick={() => {
                              if (selectedRecordIds.length === 0) return;
                              setIsTonalPickerOpen(true);
                            }}
                            className={`h-8 px-3.5 rounded-full text-[12px] font-bold ${
                              selectedRecordIds.length === 0
                                ? 'bg-neutral-100 text-neutral-300 cursor-not-allowed'
                                : 'bg-[#faf1dc] text-[#94600f] cursor-pointer active:scale-95'
                            }`}
                          >
                            修改调性
                          </button>
                          <button
                            type="button"
                            disabled={selectedRecordIds.length === 0}
                            onClick={() => {
                              if (selectedRecordIds.length === 0) return;
                              setDeletedRecordIds((prev) => Array.from(new Set([...prev, ...selectedRecordIds])));
                              setToastMessage(`已删除 ${selectedRecordIds.length} 条信息`);
                              setSelectedRecordIds([]);
                            }}
                            className={`h-8 px-3.5 rounded-full text-[12px] font-bold ${
                              selectedRecordIds.length === 0
                                ? 'bg-neutral-100 text-neutral-300 cursor-not-allowed'
                                : 'bg-rose-500 text-white cursor-pointer active:scale-95'
                            }`}
                          >
                            批量删除
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 移动端底部 ActionSheet：修改调性 */}
                    {isTonalPickerOpen && selectedRecordIds.length > 0 && (
                      <div
                        onClick={() => setIsTonalPickerOpen(false)}
                        className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center"
                      >
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="w-full max-w-[430px] bg-[#f7f1e3] rounded-t-2xl overflow-hidden"
                        >
                          <div className="bg-white divide-y divide-[#efe6d4]">
                            <div className="py-2.5 text-center text-[11.5px] text-[#8c7d63]">
                              将已选 {selectedRecordIds.length} 条数据调性修改为
                            </div>
                            {(['正面', '中性', '负面'] as const).map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => {
                                  setRecordTonalOverrides((prev) => {
                                    const next = { ...prev };
                                    selectedRecordIds.forEach((id) => {
                                      next[id] = t;
                                    });
                                    return next;
                                  });
                                  setIsTonalPickerOpen(false);
                                  setToastMessage(`已将 ${selectedRecordIds.length} 条数据调性修改为${t}`);
                                }}
                                className="w-full py-3.5 text-center text-[14.5px] font-bold text-[#2c2012] active:bg-[#faf6ec] cursor-pointer"
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsTonalPickerOpen(false)}
                            className="w-full mt-2 py-3.5 bg-white text-center text-[14.5px] font-bold text-[#8c7d63] cursor-pointer"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Tab 3 Panel: 评论信息（移动端原生交互：胶囊搜索 + 单手快筛胶囊 + 底部筛选半屏抽屉） */}
        {isTabbed && activeTab === 'comments' && (() => {
          const filteredCmts = H5_COMMENTS.filter((c) => {
            const q = cmtContentDraft.trim().toLowerCase();
            const src = cmtSourceDraft.trim().toLowerCase();
            if (cmtSentiment !== 'all' && c.tonal !== cmtSentiment) return false;
            if (cmtOpinionMatch === 'matched' && !c.matched) return false;
            if (cmtOpinionMatch === 'unmatched' && c.matched) return false;
            if (q && !`${c.content} ${c.author} ${c.platform}`.toLowerCase().includes(q)) return false;
            if (src && !c.platform.toLowerCase().includes(src)) return false;
            if (cmtStartDate && c.time.slice(0, 10) < cmtStartDate) return false;
            if (cmtEndDate && c.time.slice(0, 10) > cmtEndDate) return false;
            return true;
          });

          return (
            <div id="prop-comments-panel" className="px-3.5 pt-1.5 pb-8 space-y-2">
              {/* 顶部移动端搜索 + 筛选按钮（高度与圆角与全部信息保持 100% 一致：h-[34px] rounded-[10px]） */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-[34px] bg-white rounded-[10px] flex items-center px-2.5 border border-[#e8dcc2] focus-within:border-[#b3771c]">
                  <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <input
                    type="text"
                    value={cmtContentDraft}
                    onChange={(e) => setCmtContentDraft(e.target.value)}
                    placeholder="搜索评论内容、作者或来源"
                    className="flex-1 min-w-0 ml-2 text-[12.5px] text-neutral-800 placeholder-neutral-400 bg-transparent outline-none"
                  />
                  {cmtContentDraft && (
                    <button
                      type="button"
                      onClick={() => setCmtContentDraft('')}
                      aria-label="清空搜索"
                      className="w-4 h-4 rounded-full bg-neutral-300 flex items-center justify-center text-white shrink-0 cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsCmtFilterSheetOpen(true)}
                  className={`h-[34px] px-2.5 rounded-[10px] border flex items-center justify-center gap-1 text-[12px] font-bold shrink-0 whitespace-nowrap cursor-pointer active:scale-95 ${
                    activeCmtFilterCount > 0
                      ? 'bg-[#faf1dc] border-[#eccf9a] text-[#94600f]'
                      : 'bg-white border-[#e8dcc2] text-[#6d5f48]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 stroke-[2.2]" />
                  <span>筛选</span>
                  {activeCmtFilterCount > 0 && (
                    <span className="ml-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#b3771c] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {activeCmtFilterCount}
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 py-0.5 text-[11.5px]">
                <span className="text-[#8c7d63] font-bold">共 {filteredCmts.length} 条</span>
              </div>

              {/* 评论列表：无平台 logo，上原文标题，下评论调性+内容+来源平台+作者+评论时间 */}
              <div className="bg-white rounded-2xl px-3.5 divide-y divide-[#efe6d4]">
                {filteredCmts.length === 0 ? (
                  <div className="py-12 flex flex-col items-center text-neutral-400">
                    <Inbox className="w-10 h-10 stroke-[1.2] mb-2 text-neutral-300" />
                    <p className="text-xs font-bold text-neutral-400">暂无匹配的评论信息</p>
                  </div>
                ) : (
                  filteredCmts.map((c) => (
                    <div key={c.id} className="py-3 space-y-1.5">
                      {/* 最上面：原文标题 */}
                      <div className="text-[12px] font-bold text-[#2c2012] bg-[#faf6ec] rounded-lg px-2.5 py-1.5 line-clamp-1">
                        {scheme?.name || '事件核心报道原文'}
                      </div>
                      {/* 中间：评论调性 + 评论内容 */}
                      <div className="flex items-start gap-1.5 pt-0.5">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 mt-0.5 ${
                            c.tonal === '负面'
                              ? 'bg-rose-50 text-rose-600'
                              : c.tonal === '正面'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-[#faf6ec] text-[#8c6a2f]'
                          }`}
                        >
                          {c.tonal}
                        </span>
                        <p className="text-[12.5px] text-neutral-700 leading-relaxed flex-1 min-w-0">
                          {c.content}
                        </p>
                      </div>
                      {/* 底部：来源平台、作者、评论时间 */}
                      <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400 pt-0.5">
                        <span className="truncate">
                          {c.platform} · {c.author}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">{c.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* 移动端底部半屏筛选抽屉：评论信息 */}
              {isCmtFilterSheetOpen && (
                <div
                  onClick={() => setIsCmtFilterSheetOpen(false)}
                  className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[430px] bg-white rounded-t-2xl p-4 space-y-4 max-h-[80vh] overflow-y-auto"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[15px] font-black text-[#2c2012]">评论筛选</span>
                      <button
                        type="button"
                        onClick={() => setIsCmtFilterSheetOpen(false)}
                        className="p-1 text-neutral-400 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[12px] font-bold text-[#6d5f48]">情感属性</div>
                      <div className="grid grid-cols-4 gap-2">
                        {(['all', '正面', '中性', '负面'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setCmtSentiment(t)}
                            className={`h-8 rounded-lg text-[12px] font-bold cursor-pointer ${
                              cmtSentiment === t
                                ? 'bg-[#faf1dc] text-[#94600f] border border-[#b3771c]'
                                : 'bg-[#f6f3ec] text-neutral-600'
                            }`}
                          >
                            {t === 'all' ? '全部' : t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[12px] font-bold text-[#6d5f48]">观点匹配</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { key: 'all', label: '全部' },
                            { key: 'matched', label: '匹配' },
                            { key: 'unmatched', label: '未匹配' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setCmtOpinionMatch(opt.key)}
                            className={`h-8 rounded-lg text-[12px] font-bold cursor-pointer ${
                              cmtOpinionMatch === opt.key
                                ? 'bg-[#faf1dc] text-[#94600f] border border-[#b3771c]'
                                : 'bg-[#f6f3ec] text-neutral-600'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[12px] font-bold text-[#6d5f48]">来源平台</div>
                      <div className="flex flex-wrap gap-2">
                        {['全部', '新浪微博', '抖音', '今日头条', '小红书'].map((p) => {
                          const active = (p === '全部' && !cmtSourceDraft) || cmtSourceDraft === p;
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setCmtSourceDraft(p === '全部' ? '' : p)}
                              className={`px-3 h-7 rounded-full text-[11.5px] font-bold cursor-pointer ${
                                active
                                  ? 'bg-[#faf1dc] text-[#94600f] border border-[#b3771c]'
                                  : 'bg-[#f6f3ec] text-neutral-600'
                              }`}
                            >
                              {p}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[12px] font-bold text-[#6d5f48]">发布时间</div>
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={cmtStartDate}
                          onChange={(e) => setCmtStartDate(e.target.value)}
                          aria-label="开始时间"
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-[#f6f3ec] text-[12px] font-mono outline-none"
                        />
                        <span className="text-neutral-400">至</span>
                        <input
                          type="date"
                          value={cmtEndDate}
                          onChange={(e) => setCmtEndDate(e.target.value)}
                          aria-label="结束时间"
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-[#f6f3ec] text-[12px] font-mono outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCmtSentiment('all');
                          setCmtOpinionMatch('all');
                          setCmtContentDraft('');
                          setCmtSourceDraft('');
                          setCmtStartDate('');
                          setCmtEndDate('');
                        }}
                        className="h-10 rounded-full border border-[#d8cbb4] text-[#6d5f48] text-[13.5px] font-bold cursor-pointer"
                      >
                        重置
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCmtFilterSheetOpen(false)}
                        className="h-10 rounded-full bg-[#593E1A] text-white text-[13.5px] font-bold cursor-pointer"
                      >
                        确定 ({filteredCmts.length})
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
        </div>

      </div>

      {/* Edit Keywords bottom sheet */}
      <AnimatePresence>
        {isEditKeywordsOpen && (
          <div className="absolute inset-0 bg-black/60 z-[120] flex flex-col justify-end">
            <div className="absolute inset-x-0 top-0 bottom-[65%]" onClick={() => setIsEditKeywordsOpen(false)} />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full bg-white rounded-t-[24px] overflow-hidden flex flex-col select-none border-t border-neutral-100 shadow-2xl z-50 h-[75%] relative pb-0"
            >
              {/* Header */}
              <div className="flex items-center justify-center px-6 py-4 border-b border-neutral-100 shrink-0 relative">
                <span className="text-[15px] font-extrabold text-neutral-900">编辑关键词</span>
                <button 
                   onClick={() => setIsEditKeywordsOpen(false)}
                   className="absolute right-4 w-7 h-7 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 hover:text-neutral-600 transition-all active:scale-90"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Content（与创建话题汇总页面关键词组展示一致，无多余备注信息） */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {/* 1. 关键词组 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-neutral-700 flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-[#8C6B39]" />
                      <span>关键词组</span>
                      <span className="text-rose-500">*</span>
                      <span className="text-[11px] font-normal text-neutral-400">
                        ({tempGroups.length}/10)
                      </span>
                    </label>
                    <div className="inline-flex rounded-lg bg-[#f3eee4] p-0.5 text-[10.5px]">
                      <button
                        type="button"
                        onClick={() => setEditKwInputMode('multiline')}
                        className={`px-2 py-0.5 rounded-md font-bold cursor-pointer transition-colors ${
                          editKwInputMode === 'multiline'
                            ? 'bg-white text-[#593E1A] shadow-2xs'
                            : 'text-neutral-500'
                        }`}
                      >
                        多行输入
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditKwInputMode('combo')}
                        className={`px-2 py-0.5 rounded-md font-bold cursor-pointer transition-colors ${
                          editKwInputMode === 'combo'
                            ? 'bg-white text-[#593E1A] shadow-2xs'
                            : 'text-neutral-500'
                        }`}
                      >
                        主副词组合
                      </button>
                    </div>
                  </div>

                  {editKwInputMode === 'multiline' ? (
                    <div className="space-y-1.5">
                      <textarea
                        rows={3}
                        value={editKwDraft}
                        onChange={(e) => setEditKwDraft(e.target.value)}
                        placeholder="一行一组词"
                        aria-label="多行输入关键词组"
                        className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium resize-none"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={!editKwDraft.trim()}
                          onClick={() => {
                            const lines = editKwDraft
                              .split(/[\r\n]+/)
                              .map((l) => l.trim().split(/[\s,，、]+/).filter(Boolean))
                              .filter((arr) => arr.length > 0);
                            if (lines.length === 0) return;
                            setTempGroups((prev) => [...prev, ...lines].slice(0, 10));
                            setEditKwDraft('');
                          }}
                          className="h-8 px-3 rounded-lg bg-[#593E1A] disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>添加词组</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <textarea
                          rows={3}
                          value={editPrimaryKwDraft}
                          onChange={(e) => setEditPrimaryKwDraft(e.target.value)}
                          placeholder="输入主关键词"
                          aria-label="主关键词"
                          className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium resize-none"
                        />
                        <textarea
                          rows={3}
                          value={editSecondaryKwDraft}
                          onChange={(e) => setEditSecondaryKwDraft(e.target.value)}
                          placeholder="输入副关键词"
                          aria-label="副关键词"
                          className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium resize-none"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={!editPrimaryKwDraft.trim() || !editSecondaryKwDraft.trim()}
                          onClick={() => {
                            const primaries = Array.from(
                              new Set(editPrimaryKwDraft.split(/[\r\n]+/).map((s) => s.trim()).filter(Boolean))
                            );
                            const secondaries = Array.from(
                              new Set(editSecondaryKwDraft.split(/[\r\n]+/).map((s) => s.trim()).filter(Boolean))
                            );
                            const combined: string[][] = [];
                            for (const p of primaries) {
                              for (const s of secondaries) {
                                combined.push([p, s]);
                              }
                            }
                            if (combined.length > 0) {
                              setTempGroups((prev) => [...prev, ...combined].slice(0, 10));
                              setEditPrimaryKwDraft('');
                              setEditSecondaryKwDraft('');
                            }
                          }}
                          className="h-8 px-3 rounded-lg bg-[#593E1A] disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>生成组合词组</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {tempGroups.length > 0 && (
                    <div className="space-y-1.5 pt-0.5">
                      {tempGroups.map((group, groupIdx) => (
                        <div
                          key={groupIdx}
                          className="flex items-center gap-1.5 px-1.5 py-1 rounded-xl border bg-neutral-50 border-neutral-200"
                        >
                          <input
                            type="text"
                            value={group.join(' ')}
                            onChange={(e) => {
                              const words = e.target.value.split(/[\s,，、]+/).filter(Boolean);
                              setTempGroups((prev) =>
                                prev.map((g, i) => (i === groupIdx ? words : g))
                              );
                            }}
                            aria-label={`关键词组${groupIdx + 1}`}
                            className="flex-1 min-w-0 h-[32px] px-2 rounded-lg bg-white border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] transition-all font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmIndex(groupIdx)}
                            aria-label={`删除第${groupIdx + 1}组关键词`}
                            className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-rose-500 hover:bg-rose-50 active:scale-95 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. 排除关键词 */}
                <div className="space-y-1.5 pt-2 border-t border-neutral-100">
                  <label className="text-xs font-bold text-neutral-700 block">
                    排除关键词 ({tempExcludeList.length})
                  </label>
                  <input
                    type="text"
                    value={tempExcludeInput}
                    onChange={(e) => setTempExcludeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitTempExcludeKeywords();
                      }
                    }}
                    onBlur={commitTempExcludeKeywords}
                    placeholder="输入排除关键词"
                    aria-label="排除关键词"
                    className="w-full h-[38px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium"
                  />
                  {tempExcludeList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {tempExcludeList.map((ex) => (
                        <span
                          key={ex}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-medium text-rose-700"
                        >
                          <span>{ex}</span>
                          <button
                            type="button"
                            onClick={() => setTempExcludeList((prev) => prev.filter((k) => k !== ex))}
                            aria-label={`移除排除词 ${ex}`}
                            className="text-rose-400 hover:text-rose-700 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. 排除平台 */}
                <div className="space-y-1.5 pt-2 border-t border-neutral-100">
                  <label className="text-xs font-bold text-neutral-700 block">
                    排除平台 ({tempExcludePlatforms.length})
                  </label>
                  <input
                    type="text"
                    value={tempExcludePlatformInput}
                    onChange={(e) => setTempExcludePlatformInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitTempExcludePlatforms();
                      }
                    }}
                    onBlur={commitTempExcludePlatforms}
                    placeholder="输入排除平台"
                    aria-label="排除平台"
                    className="w-full h-[38px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium"
                  />
                  {tempExcludePlatforms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {tempExcludePlatforms.map((plat) => (
                        <span
                          key={plat}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FDFCFA] border border-[#D9C6A3] text-[11px] font-medium text-[#5C2B1D]"
                        >
                          <span>{plat}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setTempExcludePlatforms((prev) => prev.filter((p) => p !== plat))
                            }
                            aria-label={`移除排除平台 ${plat}`}
                            className="text-[#8C6B39] hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Footer Actions */}
              <div className="p-4 border-t border-neutral-100 bg-white shrink-0 flex gap-3">
                <button
                  onClick={() => setIsEditKeywordsOpen(false)}
                  className="flex-1 py-3 text-center text-xs font-bold text-neutral-500 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-all active:scale-95 cursor-pointer"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    const finalExcludeList = tempExcludeInput.trim()
                      ? Array.from(
                          new Set([
                            ...tempExcludeList,
                            ...tempExcludeInput.split(/[\s,，、]+/).map((s) => s.trim()).filter(Boolean),
                          ])
                        )
                      : tempExcludeList;
                    const finalExcludePlatforms = tempExcludePlatformInput.trim()
                      ? Array.from(
                          new Set([
                            ...tempExcludePlatforms,
                            ...tempExcludePlatformInput.split(/[\s,，、]+/).map((s) => s.trim()).filter(Boolean),
                          ])
                        )
                      : tempExcludePlatforms;
                    setKeywordGroups(tempGroups.filter((g) => g.length > 0).map((g) => [...g]));
                    setExcludeKeyword(finalExcludeList.join(' '));
                    setExcludePlatforms(finalExcludePlatforms);
                    setIsEditKeywordsOpen(false);
                    setToastMessage('关键词已修改，并成功更新方案！');
                  }}
                  className="flex-1 py-3 text-center text-xs font-bold text-white bg-[#593E1A] hover:bg-[#473114] rounded-xl transition-all active:scale-95 shadow-sm cursor-pointer"
                >
                  保存
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Transfer Topic bottom sheet (converted to Confirmation Dialog) */}
      <AnimatePresence>
        {isTransferTopicOpen && (
          <div className="absolute inset-0 bg-black/60 z-[140] flex items-center justify-center p-6 animate-fade-in">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full max-w-[320px] bg-white rounded-3xl overflow-hidden shadow-2xl border border-neutral-100 p-6 flex flex-col"
            >
              {transferStep === 'quota' ? (
                <>
                  <div className="flex flex-col items-center mb-4">
                    <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-3">
                      <AlertTriangle className="w-6 h-6 text-red-500 animate-pulse" />
                    </div>
                    <h3 className="text-sm font-extrabold text-neutral-900 text-center leading-relaxed">
                      暂无额度可以进行汇总
                    </h3>
                    <p className="text-[11px] text-neutral-500 font-bold mt-1 text-center leading-relaxed px-1">
                      需要手动关闭运行中话题才可继续创建
                    </p>
                  </div>

                  {/* List of user created topics */}
                  <div className="space-y-2 my-2 max-h-[180px] overflow-y-auto pr-1">
                    {runningTopics.map((topic) => (
                      <div 
                        key={topic.id} 
                        className="p-3 rounded-2xl border border-neutral-100 bg-neutral-50 flex items-center justify-between gap-2.5 hover:border-neutral-200/80 transition-all"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-neutral-800 truncate leading-normal">
                            {topic.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${topic.status === '运行中' ? 'bg-[#d8432f] animate-pulse' : 'bg-neutral-400'}`} />
                            <span className={`text-[9px] font-extrabold ${topic.status === '运行中' ? 'text-red-500' : 'text-neutral-500'}`}>
                              {topic.status}
                            </span>
                          </div>
                        </div>
                        
                        {topic.status === '运行中' ? (
                          <button
                            onClick={() => {
                              setRunningTopics(prev => prev.map(t => t.id === topic.id ? { ...t, status: '已关闭' } : t));
                              setToastMessage(`已成功关闭：${topic.name}`);
                            }}
                            className="px-2.5 py-1.5 rounded-xl border border-red-200 hover:border-red-300 text-red-500 text-[10.5px] font-extrabold bg-red-50/50 hover:bg-red-50 active:scale-95 transition-all shrink-0 shadow-xs"
                          >
                            关闭
                          </button>
                        ) : (
                          <span className="text-[10.5px] text-neutral-400 font-extrabold px-2.5 py-1.5 rounded-xl bg-neutral-100 shrink-0 select-none">
                            已关闭
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2.5 mt-4">
                    <button
                      onClick={() => setIsTransferTopicOpen(false)}
                      className="flex-1 py-2.5 text-center text-xs font-bold text-neutral-500 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-all active:scale-95"
                    >
                      取消
                    </button>
                    <button
                      disabled={runningTopics.some(t => t.status === '运行中')}
                      onClick={() => setTransferStep('form')}
                      className={`flex-1 py-2.5 text-center text-xs font-bold rounded-xl transition-all active:scale-95 shadow-sm ${
                        runningTopics.some(t => t.status === '运行中')
                          ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed border border-neutral-200/50'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      下一步
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="text-sm font-extrabold text-neutral-900 mb-4 text-justify leading-relaxed">
                    是否将当前AI分析转化为自建汇总？
                  </h3>
                  
                  <div className="mb-4">
                    <label className="block text-[10.5px] text-neutral-400 font-extrabold mb-1.5">
                      结束日期（限未来3天）
                    </label>
                    <input
                      type="date"
                      min={minDate}
                      max={maxDate}
                      value={selectedTransferDate}
                      onChange={(e) => setSelectedTransferDate(e.target.value)}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs font-bold text-neutral-800 outline-none focus:border-blue-500 focus:bg-white transition-all"
                    />
                  </div>

                  <div className="bg-[#f9ecd0] border border-[#f2d9a3]/50 rounded-xl p-3 mb-5">
                    <p className="text-[10.5px] text-[#94600f] font-bold leading-normal text-justify">
                      生成的自建汇总名称将与AI分析方案名称保持一致
                    </p>
                  </div>

                  <div className="flex gap-2.5">
                    <button
                      onClick={() => setIsTransferTopicOpen(false)}
                      className="flex-1 py-2.5 text-center text-xs font-bold text-neutral-500 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-all active:scale-95"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => {
                        setIsTransferTopicOpen(false);
                        handleConvertAiToHub();
                      }}
                      className="flex-1 py-2.5 text-center text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all active:scale-95 shadow-sm"
                    >
                      确定
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-neutral-900/90 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-lg z-[150] flex items-center gap-1.5 whitespace-nowrap"
          >
            <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10.5px] font-black">✓</div>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>



      {/* Detail Sheet Overlay */}
      <DetailSheet
        isOpen={isDetailSheetOpen}
        onClose={() => setIsDetailSheetOpen(false)}
        item={selectedDetailAlert}
        showComments={false}
        hideSimilar
        onDeleteItem={(itemId) => {
          setDeletedRecordIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
          setToastMessage('已删除该条舆情信息');
        }}
      />

      {/* 省份明细抽屉（v3.43 地域卡） */}
      <TopicProvinceSheet
        selection={provinceSelection}
        total={total}
        records={MOCK_ALL_DATA_RECORDS.map(r => ({ id: r.id, title: r.title, platform: r.platform }))}
        onClose={() => setProvinceSelection(null)}
      />

      {/* Filter Sheet Overlay（话题全部信息精简模式） */}
      <FilterSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        filters={feedFilters}
        schemeType={null}
        capabilities={propFilterCaps}
        scopeLabel="话题汇总 · 精简条件"
        topicAllInfoMode
        onApply={(next) => {
          setFeedFilters(next);
          setToastMessage('筛选条件已更新');
        }}
      />

      {/* Virtual Keyboard */}
      <VirtualKeyboard 
        isOpen={isKeyboardOpen}
        onClose={() => setIsKeyboardOpen(false)}
        onKeyPress={(char) => {
          if (char === '空格') {
            setSearchQuery(prev => prev + ' ');
          } else if (char === '选拼音' || char === '123' || char === '#' || char === 'ABC' || char === 'DEF' || char === 'GHI' || char === 'JKL' || char === 'MNO' || char === 'PQRS' || char === 'TUV' || char === 'WXYZ' || char === '#@¥' || char === ',.?!' || char === '^^') {
            // Typing simulator pre-fill key word!
            setSearchQuery('陕西涉警');
          } else {
            setSearchQuery(prev => prev + char);
          }
        }}
        onDelete={() => {
          setSearchQuery(prev => prev.slice(0, -1));
        }}
        onSend={() => {
          setIsKeyboardOpen(false);
        }}
        inputValue={searchQuery}
      />

      {/* Delete Group confirmation dialog */}
      <AnimatePresence>
        {deleteConfirmIndex !== null && (
          <div className="absolute inset-0 bg-black/60 z-[150] flex items-center justify-center p-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full max-w-[280px] bg-white rounded-3xl overflow-hidden shadow-2xl border border-neutral-100 p-6 flex flex-col items-center"
            >
              <h3 className="text-sm font-extrabold text-neutral-900 mb-6 text-center leading-relaxed">
                是否删除当前关键词组？
              </h3>
              
              <div className="flex gap-2.5 w-full">
                <button
                  onClick={() => setDeleteConfirmIndex(null)}
                  className="flex-1 py-2.5 text-center text-xs font-bold text-neutral-500 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-all active:scale-95"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    const idxToDelete = deleteConfirmIndex;
                    setDeleteConfirmIndex(null);
                    setTempGroups(tempGroups.filter((_, i) => i !== idxToDelete));
                    setToastMessage(`已删除关键词组 ${idxToDelete + 1}`);
                  }}
                  className="flex-1 py-2.5 text-center text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all active:scale-95 shadow-sm"
                >
                  确认
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 一键汇总确认转为自建汇总弹窗 */}
      <AnimatePresence>
        {showConvertConfirm && (
          <div
            className="absolute inset-0 bg-black/60 z-[150] flex items-center justify-center p-6"
            onClick={() => setShowConvertConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[300px] bg-white rounded-3xl overflow-hidden shadow-2xl border border-neutral-100 p-6 flex flex-col items-center text-center"
            >
              <div className="w-11 h-11 rounded-full bg-[#faf1dc] text-[#94600f] flex items-center justify-center mb-3">
                <Shuffle className="w-5 h-5 stroke-[2.3]" />
              </div>
              <h3 className="text-sm font-extrabold text-neutral-900 mb-2">
                确认转为话题汇总
              </h3>
              <p className="text-[11.5px] text-neutral-500 leading-relaxed mb-5">
                确定将当前 AI 分析转为自建话题汇总吗？
              </p>
              <div className="flex gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => setShowConvertConfirm(false)}
                  className="flex-1 py-2.5 text-center text-xs font-bold text-neutral-500 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-all active:scale-95 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowConvertConfirm(false);
                    handleConvertAiToHub();
                  }}
                  className="flex-1 py-2.5 text-center text-xs font-bold text-white bg-[#593E1A] hover:bg-[#473114] rounded-xl transition-all active:scale-95 shadow-sm cursor-pointer"
                >
                  确认转化
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
