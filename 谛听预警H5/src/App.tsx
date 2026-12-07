import React, { useState, useEffect, useRef } from 'react';
import { 
  Inbox, 
  PieChart, 
  TrendingUp, 
  X, 
  Search, 
  Play, 
  Pause, 
  ChevronDown, 
  ChevronLeft, 
  Volume2, 
  Copy, 
  Check, 
  ExternalLink,
  Plus,
  FileText,
  FolderOpen,
  Target,
  Crosshair,
  MapPin,
  Folder,
  CircleHelp,
  SlidersHorizontal,
  ChevronRight,
  Loader2,
  Sparkles,
  Bell,
  Share2,
  MoreVertical,
  Edit2,
  Trash2,
  Power,
  User,
  Clock,
  Database,
  Flame
} from 'lucide-react';
import { MOCK_ALERTS, MOCK_TASKS, MOCK_STATISTICS, SCHEMES, MOCK_PROPAGATION_SCHEMES } from './data';
import { AlertItem, MonitoredTask, PropagationScheme, SchemeFeatureConfig } from './types';
import PhoneContainer from './components/PhoneContainer';
import { copyText } from './utils/clipboard';
import { shouldShowDemoKeyboard } from './utils/device';
import DetailSheet from './components/DetailSheet';
import MonitorFeedCard from './components/MonitorFeedCard';
import { schemeMetrics, schemeWindowStat, buildTrendSeries, distribute, formatMetric } from './utils/feed';
import {
  FeedFilterState,
  defaultFeedFilters,
  filterCapabilitiesOf,
  matchesFeedFilters,
  countActiveFilters,
} from './utils/advancedFilters';
import SwitchSchemeSheet from './components/SwitchSchemeSheet';
import VirtualKeyboard from './components/VirtualKeyboard';
import PropagationAnalysisDetail from './components/PropagationAnalysisDetail';
import TopicSchemeFormSheet from './components/TopicSchemeFormSheet';
import FilterSheet from './components/FilterSheet';
import SchemePlugConfigDrawer from './components/SchemePlugConfigDrawer';
import RegionalHeatmapCard, { CHINA_HEATMAP_PROVINCES } from './components/RegionalHeatmapCard';
import MetricDrillDownSheet, { MetricDrillDownTarget } from './components/MetricDrillDownSheet';
import ResultBar from './components/ResultBar';
import { useSearchDimension, matchesSearch, searchPlaceholder } from './utils/searchScope';
import SearchDimensionSelect from './components/SearchDimensionSelect';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart as RePieChart, 
  Pie, 
  Cell, 
  BarChart as ReBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';

export default function App() {
  // Navigation tabs for H5（仅保留「实时监测」与「话题汇总」）
  const [activeTab, setActiveTab] = useState<'实时监测' | '传播分析'>('实时监测');

  const [dailySummaryFilter, setDailySummaryFilter] = useState<'今日态势' | '昨日回顾' | '近7日' | '近30日'>('今日态势');
  const [dailySentimentGroup, setDailySentimentGroup] = useState<'全部' | '负面' | '中性' | '正面'>('全部');
  const [activeCategory, setActiveCategory] = useState<string>('民生服务类');
  const [activeArea, setActiveArea] = useState<string>('临泽县');
  const [showAllDepts, setShowAllDepts] = useState<boolean>(false);

  // Drill-down states for '每日汇总' submenu category options
  const [dailyDrillDown, setDailyDrillDown] = useState<MetricDrillDownTarget | null>(null);
  const [drillSentiment, setDrillSentiment] = useState<'全部' | '负面' | '中性' | '正面'>('全部');
  const [drillAspect, setDrillAspect] = useState<string>('全部');
  const [drillSource, setDrillSource] = useState<string>('全部');
  const [drillAttr, setDrillAttr] = useState<string>('全部');
  const [drillLevel, setDrillLevel] = useState<string>('全部');
  const [isDrillFilterOpen, setIsDrillFilterOpen] = useState(false);

  const dailySummaryFilterOptions = ['今日态势', '昨日回顾', '近7日', '近30日'] as const;

  const opinionCategories = [
    { name: '民生服务类', count: 18, percent: 35, barColor: '#c9881c' },
    { name: '生态环保类', count: 8, percent: 15, barColor: '#2e9e5f' },
    { name: '社会治安类', count: 7, percent: 14, barColor: '#b3771c' },
    { name: '政务作风类', count: 5, percent: 10, barColor: '#d8432f' },
    { name: '文旅舆情类', count: 6, percent: 12, barColor: '#b3771c' },
    { name: '市场监管类', count: 4, percent: 7, barColor: '#b3771c' },
    { name: '安全生产类', count: 2, percent: 4, barColor: '#d8432f' },
    { name: '乡村振兴类', count: 2, percent: 3, barColor: '#2e9e5f' }
  ];

  const cityDepartments = [
    { name: '农业农村局', count: 1 },
    { name: '文广旅游局', count: 1 },
    { name: '应急管理局', count: 1 },
    { name: '市场监管局', count: 1 },
    { name: '招商局', count: 1 }
  ];

  const areaStatistics = [
    { name: '临泽县', count: 18, percent: 35, barColor: '#c9881c' },
    { name: '甘州区', count: 12, percent: 23, barColor: '#c9881c' },
    { name: '民乐县', count: 9, percent: 17, barColor: '#b3771c' },
    { name: '山丹县', count: 6, percent: 12, barColor: '#b3771c' },
    { name: '高台县', count: 4, percent: 8, barColor: '#2e9e5f' },
    { name: '肃南县', count: 3, percent: 5, barColor: '#b3771c' }
  ];

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  // Bottom sheets
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [isSchemeSheetOpen, setIsSchemeSheetOpen] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  /** 信息列表筛选：单一状态对象，全量条件（含方案类型专属项）共用一份，避免两套条件打架 */
  const [feedFilters, setFeedFilters] = useState<FeedFilterState>(defaultFeedFilters);
  /** 搜索维度不是筛选条件：与全站列表共用模块级 store，四处列表共用、切页签保持 */
  const [searchDimension] = useSearchDimension();
  
  // Active scheme in local storage
  const [activeSchemeId, setActiveSchemeId] = useState('scheme-1');

  // Task Sub-Navigation (if Drill-Down Details is active)
  const [selectedTask, setSelectedTask] = useState<MonitoredTask | null>(null);
  /** 方案类型决定筛选项集合（DESIGN §6.12.18）：只有精准方案全量；
   *  实时类方案（定向 / 关键词监测 / 定位）与非方案上下文一律精简，隐藏 7 项 */
  const filterCaps = filterCapabilitiesOf(selectedTask?.type ?? null);
  const [taskSubTab, setTaskSubTab] = useState<'全部信息' | '数据统计'>('全部信息');
  // 「子页签 + 搜索筛选」吸顶组：滚过 Hero 后钉在顶部（替代已退役的 44px 迷你条，
  // 返回键在吸顶时收进子页签行左侧，滚后固定占用 82px）。
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const [filtersStuck, setFiltersStuck] = useState(false);
  const filtersStuckRef = useRef(false);
  const stickyRafRef = useRef(0);
  const filterGroupRef = useRef<HTMLDivElement | null>(null);

  // Dynamic scheme feature configurations (Plug & Play attributes: Category, Unit, Area)
  const [schemeFeaturesMap, setSchemeFeaturesMap] = useState<Record<string, SchemeFeatureConfig>>({
    'task-1': { hasCategoryStats: true, hasUnitStats: true, hasAreaStats: true },
    'scheme-1': { hasCategoryStats: true, hasUnitStats: true, hasAreaStats: true },
    'task-2': { hasCategoryStats: false, hasUnitStats: false, hasAreaStats: false },
    'scheme-2': { hasCategoryStats: false, hasUnitStats: false, hasAreaStats: false },
    'task-3': { hasCategoryStats: true, hasUnitStats: true, hasAreaStats: false },
    'scheme-3': { hasCategoryStats: true, hasUnitStats: true, hasAreaStats: false },
    'task-4': { hasCategoryStats: false, hasUnitStats: false, hasAreaStats: false },
  });
  const [isPlugConfigOpen, setIsPlugConfigOpen] = useState(false);
  const [plugConfigTargetScheme, setPlugConfigTargetScheme] = useState<{ id: string; title: string } | null>(null);
  // 监测信息流 / 详情页发起 AI 分析：引导提示 -> 3步 AI 提取加载动画 -> 精简规则配置弹窗（无预览）
  const [aiAnalyzeConfirmAlert, setAiAnalyzeConfirmAlert] = useState<AlertItem | null>(null);
  const [aiAnalyzeLoadingAlert, setAiAnalyzeLoadingAlert] = useState<AlertItem | null>(null);
  const [aiLoadingStepIdx, setAiLoadingStepIdx] = useState(0);
  const [aiAnalyzeSourceAlert, setAiAnalyzeSourceAlert] = useState<AlertItem | null>(null);

  useEffect(() => {
    if (!aiAnalyzeLoadingAlert) return;
    setAiLoadingStepIdx(0);
    const t1 = window.setTimeout(() => setAiLoadingStepIdx(1), 420);
    const t2 = window.setTimeout(() => setAiLoadingStepIdx(2), 840);
    const t3 = window.setTimeout(() => {
      const target = aiAnalyzeLoadingAlert;
      setAiAnalyzeLoadingAlert(null);
      setEditingTopicScheme(null);
      setAiAnalyzeSourceAlert(target);
      setIsTopicFormOpen(true);
    }, 1300);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [aiAnalyzeLoadingAlert]);

  const getSchemeFeatures = (id?: string, fallback?: SchemeFeatureConfig): SchemeFeatureConfig => {
    if (id && schemeFeaturesMap[id]) return schemeFeaturesMap[id];
    if (fallback) return fallback;
    return { hasCategoryStats: true, hasUnitStats: true, hasAreaStats: true };
  };

  const handleSaveSchemeFeatures = (targetId: string, newConfig: SchemeFeatureConfig) => {
    setSchemeFeaturesMap((prev) => ({
      ...prev,
      [targetId]: newConfig,
    }));
    if (targetId.startsWith('task-')) {
      const num = targetId.replace('task-', '');
      setSchemeFeaturesMap((prev) => ({
        ...prev,
        [`scheme-${num}`]: newConfig,
      }));
    } else if (targetId.startsWith('scheme-')) {
      const num = targetId.replace('scheme-', '');
      setSchemeFeaturesMap((prev) => ({
        ...prev,
        [`task-${num}`]: newConfig,
      }));
    }
    setToastMessage('插销配置已生效并重载统计');
  };

  // Audio global play states
  const [globalPlayingAlertId, setGlobalPlayingAlertId] = useState<string | null>(null);
  const [audioSeconds, setAudioSeconds] = useState(0);

  // Clipboard copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [deletedAlertIds, setDeletedAlertIds] = useState<string[]>([]);

  const activeAlerts = MOCK_ALERTS.filter((alert) => !deletedAlertIds.includes(alert.id));

  const handleDeleteAlertItem = (itemId: string) => {
    setDeletedAlertIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
    if (globalPlayingAlertId === itemId) {
      setGlobalPlayingAlertId(null);
    }
    setToastMessage('已删除该条舆情信息');
  };

  // Propagation Schemes list state
  const [propagationSchemes, setPropagationSchemes] = useState<PropagationScheme[]>(MOCK_PROPAGATION_SCHEMES);
  const [propSearchQuery, setPropSearchQuery] = useState('');
  const [propFilterType, setPropFilterType] = useState<string>('全部');

  // Topic Scheme Lifecycle Management States (Add, Edit, Delete, Toggle, Action Menu)
  const [isTopicFormOpen, setIsTopicFormOpen] = useState(false);
  const [editingTopicScheme, setEditingTopicScheme] = useState<PropagationScheme | null>(null);
  const [actionMenuScheme, setActionMenuScheme] = useState<PropagationScheme | null>(null);
  const [confirmDeleteScheme, setConfirmDeleteScheme] = useState<PropagationScheme | null>(null);

  const [isPropagationDetailOpen, setIsPropagationDetailOpen] = useState(false);
  const [selectedPropagationScheme, setSelectedPropagationScheme] = useState<PropagationScheme | null>(null);

  /**
   * 进入模块详情后隐藏底部主导航 tab，实现全屏沉浸体验。覆盖：
   * 实时监测方案详情(selectedTask) / 话题传播详情(isPropagationDetailOpen) / 信息文章详情(isDetailOpen)。
   */
  const isImmersiveDetail = !!selectedTask || isPropagationDetailOpen || isDetailOpen;

  /**
   * 搜索框聚焦：桌面演示环境补一层键盘示意；
   * 真机微信里点输入框由系统键盘接管，再叠自绘键盘就是双键盘，故不显示。
   */
  const handleSearchFocus = () => {
    if (shouldShowDemoKeyboard()) setIsKeyboardOpen(true);
  };

  // 键盘只服务于当前页面的搜索场景：切 tab、进详情、开抽屉时一律收起，避免残留遮挡
  useEffect(() => {
    setIsKeyboardOpen(false);
  }, [activeTab, isDetailOpen, isPropagationDetailOpen, selectedTask, isFilterSheetOpen]);

  // Toggle scheme running status with toast
  const handleToggleSchemeStatus = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setPropagationSchemes(prev => prev.map(s => {
      if (s.id === id) {
        const nextStatus = s.status === '开启' ? '关闭' : '开启';
        setToastMessage(`话题「${s.name}」已${nextStatus === '开启' ? '启动监测' : '暂停监测'}`);
        return { ...s, status: nextStatus };
      }
      return s;
    }));
  };

  // Save (Create or Update) Topic Scheme
  const handleSaveTopicScheme = (data: {
    id?: string;
    name: string;
    type: '自建汇总' | '专家汇总' | 'AI分析';
    status: '开启' | '关闭';
    startTime: string;
    endTime: string;
    keywords: string[];
    excludeKeywords: string[];
    excludePlatforms: string[];
  }) => {
    const now = new Date();
    const formatNum = (n: number) => n.toString().padStart(2, '0');
    const formattedDate = `${now.getFullYear()}-${formatNum(now.getMonth() + 1)}-${formatNum(now.getDate())} ${formatNum(now.getHours())}:${formatNum(now.getMinutes())}:${formatNum(now.getSeconds())}`;

    if (data.id) {
      // Edit existing
      setPropagationSchemes(prev => prev.map(s => {
        if (s.id === data.id) {
          return {
            ...s,
            name: data.name,
            type: data.type,
            status: data.status,
            startTime: data.startTime,
            endTime: data.endTime,
            keywords: data.keywords,
            excludeKeywords: data.excludeKeywords,
            excludePlatforms: data.excludePlatforms,
          };
        }
        return s;
      }));
      setToastMessage(`话题「${data.name}」配置已更新`);
    } else {
      // Create new（赋予合理的初始命中数据量，避免新建后显示 0 条或 NaN%）
      const initialTotalData = Math.max(860, (data.keywords?.length || 1) * 460 + 380);
      const newScheme: PropagationScheme = {
        id: `prop-${Date.now()}`,
        name: data.name,
        type: data.type,
        status: data.status,
        totalData: initialTotalData,
        createdAt: data.startTime || formattedDate,
        startTime: data.startTime,
        endTime: data.endTime,
        keywords: data.keywords,
        excludeKeywords: data.excludeKeywords,
        excludePlatforms: data.excludePlatforms,
      };
      setPropagationSchemes(prev => [newScheme, ...prev]);
      if (aiAnalyzeSourceAlert) {
        setToastMessage('创建AI分析成功，可在话题汇总菜单查看');
      } else {
        setToastMessage(`已新建话题「${data.name}」`);
      }
    }
    setIsTopicFormOpen(false);
    setEditingTopicScheme(null);
    setAiAnalyzeSourceAlert(null);
  };

  // Confirm delete scheme
  const handleConfirmDeleteScheme = () => {
    if (!confirmDeleteScheme) return;
    const targetName = confirmDeleteScheme.name;
    setPropagationSchemes(prev => prev.filter(s => s.id !== confirmDeleteScheme.id));
    setConfirmDeleteScheme(null);
    setToastMessage(`已删除话题「${targetName}」`);
  };

  // Handle auto audio play simulations
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (globalPlayingAlertId) {
      interval = setInterval(() => {
        setAudioSeconds((p) => p + 1);
      }, 1000);
    } else {
      setAudioSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [globalPlayingAlertId]);

  // Utility to find the text of current active scheme
  const currentSchemeName = selectedTask?.title || SCHEMES.find(s => s.id === activeSchemeId)?.name || '实时监测方案';

  // 微信导航栏标题：H5 唯一能控制的部分（背景/按钮均属微信）
  useEffect(() => {
    let next = '谛听预警';
    if (isPropagationDetailOpen && selectedPropagationScheme) next = `${selectedPropagationScheme.name} · 谛听预警`;
    else if (selectedTask) next = `${selectedTask.title} · 谛听预警`;
    else next = `${activeTab === '传播分析' ? '话题汇总' : activeTab} · 谛听预警`;
    if (document.title !== next) document.title = next;
  }, [activeTab, selectedTask, isPropagationDetailOpen, selectedPropagationScheme]);

  // Active features for current selected task or scheme
  const activeTaskFeatures = getSchemeFeatures(
    selectedTask?.id || activeSchemeId,
    selectedTask?.features || SCHEMES.find(s => s.id === activeSchemeId)?.features
  );
  const activePlugsCount =
    (activeTaskFeatures.hasCategoryStats ? 1 : 0) +
    (activeTaskFeatures.hasUnitStats ? 1 : 0) +
    (activeTaskFeatures.hasAreaStats ? 1 : 0);

  // Toggle play/pause for a specific alert item in the list
  const handleTogglePlay = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (globalPlayingAlertId === id) {
      setGlobalPlayingAlertId(null);
    } else {
      setGlobalPlayingAlertId(id);
    }
  };

  /** 信息流卡片版播报：卡片自身已 stopPropagation，这里只关心切换哪个 id */
  const handleTogglePlayById = (id: string) => {
    setGlobalPlayingAlertId((prev) => (prev === id ? null : id));
  };

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 1500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Hash Routing State Sync (Bi-directional)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;

      if (hash.startsWith('#/propagation')) {
        setActiveTab('传播分析');
        setSelectedTask(null);
      } else {
        setActiveTab('实时监测');
        if (hash.startsWith('#/realtime')) {
          const parts = hash.split('/');
          if (parts[2] === 'task' && parts[3]) {
            const taskId = decodeURIComponent(parts[3]);
            const foundTask = MOCK_TASKS.find(t => t.id === taskId);
            setSelectedTask(foundTask ?? null);
          } else {
            setSelectedTask(null);
          }
        } else {
          setSelectedTask(null);
        }
      }
    };

    handleHashChange();

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // hash 模式下 URL 是视图的唯一入口真相。
  const routeSnapshotRef = useRef<string | null>(null);

  // Update URL hash when reactive view states change
  useEffect(() => {
    let expectedHash = '#/realtime';
    if (activeTab === '实时监测') {
      expectedHash = selectedTask
        ? `#/realtime/task/${encodeURIComponent(selectedTask.id)}`
        : '#/realtime';
    } else if (activeTab === '传播分析') {
      expectedHash = '#/propagation';
    }

    const snapshot = [activeTab, selectedTask?.id ?? ''].join('|');
    const previous = routeSnapshotRef.current;
    routeSnapshotRef.current = snapshot;

    if (previous === null || previous === snapshot) return;

    if (window.location.hash !== expectedHash) {
      window.location.hash = expectedHash;
    }
  }, [activeTab, dailyDrillDown, selectedTask]);

  // Safe item copy text feedback
  const handleCopyText = async (text: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyText(text);
    setCopiedId(ok ? id : null);
    setToastMessage(ok ? '复制成功' : '复制失败，请长按选择文字');
    if (ok) setTimeout(() => setCopiedId(null), 1500);
  };

  // Highlight keywords in titles matching screenshots
  const renderHighlightedTitle = (title: string, highlightedWords: string[]) => {
    if (!highlightedWords || highlightedWords.length === 0) return title;
    
    // Create regexp that matches all keywords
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

  // Filter list alerts based on search and advanced filters
  const filteredAlerts = activeAlerts.filter((alert) => {
    // 1. 全量高级筛选：统一由 advancedFilters 判定，方案类型专属项自动跳过
    if (!matchesFeedFilters(alert, feedFilters, filterCaps)) return false;

    // 2. 搜索：维度由 PC「综合搜索」下拉决定，列表共用一条规则
    return matchesSearch(alert, searchQuery, searchDimension);
  });

  /* ================= 方案详情 · 实时监测信息流 =================
   * 先用方案圈定的 itemIds 收窄数据（此前详情页展示的是全站 32 条，与方案名不符）。
   * 形态与快捷条件两行已移除：筛选统一收敛到搜索 + 高级筛选抽屉，顶部不再吸顶，
   * 把纵向空间还给信息流本身。
   */
  const schemeScopedAlerts = selectedTask?.itemIds
    ? filteredAlerts.filter((alert) => selectedTask.itemIds!.includes(alert.id))
    : filteredAlerts;

  // 列表按数据层原有顺序（时间倒序）展示；指标统计与列表同源，不随排序抖动
  const feedAlerts = schemeScopedAlerts;
  const taskMetrics = selectedTask ? schemeMetrics(selectedTask.totalData, schemeScopedAlerts, selectedTask.stats) : null;
  const activeAdvancedFilterCount = countActiveFilters(feedFilters, filterCaps);

  const resetFeedFilters = () => {
    setSearchQuery('');
    setFeedFilters(defaultFeedFilters());
  };

  /* 吸顶判定：不用写死的 scrollTop 阈值（键盘弹出时 Hero 会隐藏、不同方案 Hero
     高度也不同），直接比对筛选组与滚动容器的 top；rAF 节流防 iOS 掉帧。 */
  const handleBodyScroll = () => {
    if (stickyRafRef.current) return;
    stickyRafRef.current = window.requestAnimationFrame(() => {
      stickyRafRef.current = 0;
      const el = bodyScrollRef.current;
      const group = filterGroupRef.current;
      if (!el || !group) return;
      const stuck = group.getBoundingClientRect().top <= el.getBoundingClientRect().top + 1;
      if (stuck !== filtersStuckRef.current) {
        filtersStuckRef.current = stuck;
        setFiltersStuck(stuck);
      }
    });
  };

  useEffect(() => {
    // 换方案 / 进出详情时回到顶部，并把吸顶组状态归位
    filtersStuckRef.current = false;
    setFiltersStuck(false);
    if (bodyScrollRef.current) bodyScrollRef.current.scrollTop = 0;
  }, [selectedTask?.id]);

  useEffect(() => {
    // 切子页签会改变吸顶组高度（数据统计没有搜索行），重算一次 stuck，避免阴影/返回键状态滞留
    handleBodyScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskSubTab]);

  /* ===== 方案详情 Hero（返回 / 方案名 / 状态 + 四指标）=====
   * v2.5：整块搬进滚动区，跟内容一起滚走，首屏不再被 105px 固定头吃掉。
   * 滚过 120px 后由顶部 44px 迷你条接管「返回 + 方案名 + 状态」，
   * 因此「看不看得见返回键」和「方案名还在不在」两件事都保住了。
   * 方案名本身在微信导航栏（document.title）也有一份，所以这里滚走不丢上下文。 */
  const taskHeroNode = selectedTask ? (
    <div
      id="task-hero"
      aria-hidden={isDetailOpen || isPropagationDetailOpen ? true : undefined}
      className="hero-surface px-4 pt-2.5 pb-0 shrink-0"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          id="back-to-realtime-btn"
          aria-label="返回方案列表"
          title="返回方案列表"
          onClick={() => {
            setDailyDrillDown(null);
            setSelectedTask(null);
          }}
          className="tap-44 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/85 active:bg-white/20 shrink-0"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
        </button>

        {/* 方案切换入口：名称 + 下拉箭头，其余信息交给下方指标条，避免头顶信息打架 */}
        <div
          id="scheme-dropdown-trigger"
          role="button"
          tabIndex={0}
          aria-label={`切换监测方案，当前为 ${currentSchemeName}，共 ${selectedTask.totalData} 条记录`}
          onClick={() => setIsSchemeSheetOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsSchemeSheetOpen(true);
            }
          }}
          className="flex-1 flex items-center justify-center gap-1 min-w-0 px-2 py-1 rounded-lg cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffd98c]"
        >
          <span className="text-[14px] text-[#ffd98c] font-bold tracking-tight truncate">
            {currentSchemeName}
          </span>
          <ChevronDown className="w-4 h-4 text-[#ffd98c]/70 shrink-0" />
        </div>

        <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
          selectedTask.status === '运行中'
            ? 'bg-[#2e9e5f]/20 text-[#a9dcbc]'
            : 'bg-white/10 text-white/60'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${selectedTask.status === '运行中' ? 'bg-[#4fb87d] animate-pulse' : 'bg-white/50'}`} />
          {selectedTask.status}
        </span>
      </div>

      {/* 概览指标条：4 等分 + 1px 分隔线，数字等宽。
          随 Hero 一起滚走——首屏该看的时候它在最上面，滚下去就还给内容。 */}
      {taskMetrics && (
        <div role="group" aria-label="方案概览指标" className="mt-1.5 flex items-stretch border-t border-white/15">
          {[
            {
              label: '数据总量',
              value: formatMetric(taskMetrics.total),
              unit: '条',
              note: '累计入库',
            },
            {
              label: '今日新增',
              value: formatMetric(taskMetrics.todayNew),
              unit: '条',
              note: selectedTask.status === '已暂停'
                ? '方案已暂停'
                : `占 ${taskMetrics.todayShare.toFixed(1)}%`,
            },
            {
              label: '负面数据',
              value: formatMetric(taskMetrics.negCount),
              unit: '条',
              note: `占 ${taskMetrics.negRatio.toFixed(1)}%`,
            },
            {
              label: '重点媒体',
              value: formatMetric(taskMetrics.keyMedia),
              unit: '条',
              note: `央级 ${taskMetrics.keyCentral}`,
            },
          ].map((m, i) => (
            <div
              key={m.label}
              className={`flex-1 min-w-0 py-1.5 px-1 text-center ${i > 0 ? 'border-l border-white/15' : ''}`}
            >
              <div className="text-[10px] text-white/55 leading-none truncate">{m.label}</div>
              <div className="mt-1 text-[17px] font-bold text-white leading-none tabular-nums">
                {m.value}
                <span className="text-[10px] font-medium text-white/50 ml-0.5">{m.unit}</span>
              </div>
              <div className="mt-1 text-[9px] text-white/45 leading-none truncate">{m.note}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  ) : null;

  return (
    <PhoneContainer onChromeClose={() => {
      // 清掉可能开着的二级浮层并返回实时监测主列表
      setIsDetailOpen(false);
      setIsPropagationDetailOpen(false);
      setIsKeyboardOpen(false);
      setSelectedTask(null);
      setSearchQuery('');
      setActiveTab('实时监测');
      window.location.hash = '#/realtime';
    }}>
      {/* Main primary container layout (without scroll so overlays stay in place) */}
      <div className="flex-1 flex flex-col relative bg-[#f7f1e3] overflow-hidden select-none">

        {/* ================= SCROLLABLE CONTENT BODY ================= */}
        <div
          id="scrollable-content-body"
          ref={bodyScrollRef}
          onScroll={handleBodyScroll}
          role="main"
          aria-label="内容区"
          aria-hidden={isDetailOpen || isPropagationDetailOpen ? true : undefined}
          className={`flex-1 flex flex-col relative select-text scrollbar-none overflow-y-auto overflow-x-hidden ${
            isImmersiveDetail ? '' : 'pb-[86px]'
          }`}
        >
          {/* 标题条已删，读屏 h1 在此补齐；方案深钻页标题在 Hero 中是按钮组，同样用 sr-only h1 */}
          {selectedTask ? (
            <h1 className="sr-only">{selectedTask.title} 监测方案</h1>
          ) : (
            <h1 className="sr-only">{activeTab === '传播分析' ? '话题汇总' : activeTab}</h1>
          )}

          {/* 方案 Hero：滚动区第一块，跟内容一起滚走（见 taskHeroNode 注释） */}
          {taskHeroNode}

          {/* ================= TAB SPECIFIC VIEW CONTENT ================= */}
          
          {/* VIEW A: SELECTED TASK DETAILED DASHBOARD (IF DRILL DOWN) */}
          {selectedTask ? (
          <div className="flex-1 flex flex-col">
            {/* ===== 吸顶组：子页签 + 搜索筛选（v3.0 恢复吸顶）=====
                滚过 Hero 后整组钉在滚动容器顶部（82px），列表从下方穿过。
                吸顶时子页签行左侧浮现返回键，接管已退役迷你条的返回职责；
                stuck 判定在 handleBodyScroll 里用 rect 比对驱动阴影。 */}
            <div ref={filterGroupRef} className="sticky top-0 z-30 shrink-0">
              {/* Sub-tabs header layout */}
              <div className={`bg-white flex border-b border-[#eadfc8] px-2 items-center transition-shadow ${
                filtersStuck ? 'shadow-[0_2px_10px_rgba(49,32,14,0.08)]' : ''
              }`}>
                {/* 返回键常驻占位（32px），仅在吸顶时淡入：避免跨越吸顶阈值时
                    页签宽度突然跳一下；隐藏时 tabIndex=-1 + aria-hidden，键盘不会撞到 */}
                <button
                  aria-label="返回方案列表"
                  aria-hidden={!filtersStuck}
                  tabIndex={filtersStuck ? 0 : -1}
                  title="返回方案列表"
                  onClick={() => {
                    setDailyDrillDown(null);
                    setSelectedTask(null);
                  }}
                  className={`tap-44 w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#6d5f48] active:bg-[#f5eddd] shrink-0 cursor-pointer transition-opacity duration-150 ${
                    filtersStuck ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                </button>
                {(['全部信息', '数据统计'] as const).map((tab) => {
                  const isActive = taskSubTab === tab;
                  const tabKey = tab === '数据统计' ? 'stats' : 'allInfo';
                  return (
                    <button
                      key={tab}
                      id={`task-subtab-${tabKey}`}
                      data-tab-key={tabKey}
                      aria-pressed={isActive}
                      onClick={() => {
                        setDailyDrillDown(null);
                        setTaskSubTab(tab);
                      }}
                      className={`flex-1 py-2.5 text-[14px] font-bold text-center transition-all relative ${
                        isActive ? 'text-[#b3771c]' : 'text-neutral-500 hover:text-neutral-700'
                      }`}
                    >
                      {tab}
                      {isActive && (
                        <div className="absolute bottom-0 left-[35%] right-[35%] h-[3px] bg-[#b3771c] rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>

              {taskSubTab === '全部信息' && (
                <div className="bg-[#f7f1e3] px-3.5 pt-1.5 pb-1.5 border-b border-[#eadfc8]">
                  {/* 搜索 + 高级筛选（带生效条件计数） */}
                  <div className="flex items-center gap-2">
                    <div className={`flex-1 h-[34px] rounded-[10px] flex items-center px-2.5 border transition-all ${
                      isKeyboardOpen
                        ? 'bg-white border-[#dccdb0]'
                        : 'bg-white border-[#e8dcc2] focus-within:border-[#b3771c]'
                    }`}>
                      <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <SearchDimensionSelect onOpen={() => setIsKeyboardOpen(false)} />
                      <span className="w-px h-3.5 bg-black/10 mx-1 shrink-0" />
                      <input
                        type="text"
                        id="search-input-field"
                        data-search-input
                        placeholder={searchPlaceholder(searchDimension)}
                        aria-label={`监测方案内文章 · ${searchPlaceholder(searchDimension)}`}
                        enterKeyHint="search"
                        onFocus={handleSearchFocus}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1 ml-2 text-[12.5px] text-neutral-800 outline-none placeholder-neutral-400 tracking-tight bg-transparent pr-1 font-medium"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          aria-label="清空搜索"
                          className="w-4 h-4 rounded-full bg-neutral-300 flex items-center justify-center text-white shrink-0 cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => setIsFilterSheetOpen(true)}
                      aria-label={`高级筛选${activeAdvancedFilterCount > 0 ? `，已生效 ${activeAdvancedFilterCount} 项` : ''}`}
                      className={`relative h-[34px] px-2.5 rounded-[10px] border flex items-center justify-center gap-1 text-[12px] font-bold shrink-0 transition-all active:scale-95 cursor-pointer ${
                        activeAdvancedFilterCount > 0
                          ? 'bg-[#faf1dc] border-[#eccf9a] text-[#94600f]'
                          : 'bg-white border-[#e8dcc2] text-[#6d5f48]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 stroke-[2.2]" />
                      <span>筛选</span>
                      {activeAdvancedFilterCount > 0 && (
                        <span className="ml-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#b3771c] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                          {activeAdvancedFilterCount}
                        </span>
                      )}
                    </button>
                  </div>

                </div>
              )}
            </div>

            {/* Dashboard Sub-Tab panels */}
            <div className="flex-1 px-3.5 pt-2.5 pb-2">
              {taskSubTab === '全部信息' ? (
                // 方案命中的舆情信息流（形态五版式，见 MonitorFeedCard）
                <div className="space-y-2.5 pb-2">
                  <ResultBar total={feedAlerts.length} />
                  {feedAlerts.length === 0 ? (
                    <div role="status" className="min-h-[46vh] flex flex-col items-center justify-center text-center px-6">
                      <Inbox className="w-11 h-11 stroke-[1.2] text-neutral-300 mb-3" />
                      <p className="text-[14px] font-semibold text-[#52452f]">当前条件下没有匹配的舆情</p>
                      <p className="mt-1 text-[12px] text-[#8c7d63] leading-relaxed">
                        换个关键词，或放宽情感、级别、时间等筛选条件
                      </p>
                      <button
                        onClick={resetFeedFilters}
                        className="mt-2.5 text-[12px] font-bold text-[#94600f] underline underline-offset-4 cursor-pointer"
                      >
                        重置筛选
                      </button>
                    </div>
                  ) : (
                    feedAlerts.map((item) => (
                      <MonitorFeedCard
                        key={item.id}
                        item={item}
                        onCardClick={() => {
                          setSelectedAlert(item);
                          setIsDetailOpen(true);
                        }}
                        renderHighlightedTitle={renderHighlightedTitle}
                        onDelete={() => handleDeleteAlertItem(item.id)}
                        onAiAnalyze={(art) => setAiAnalyzeConfirmAlert(art)}
                      />
                    ))
                  )}
                </div>
              ) : (() => {
                // SUB-TAB: 数据统计（合并每日汇总与「总—分—源」全景分析）
                /* 数据统计页的 KPI 与 Hero 同源：窗口内数据量由方案 stats.windows 给出，
                   不再用每日汇总那套 25,482 / 负面 6 的硬编码，两页数字必须对得上。 */
                const windowStat = taskMetrics
                  ? schemeWindowStat(taskMetrics, dailySummaryFilter, selectedTask.stats)
                  : { total: 0, negative: 0, neutral: 0, positive: 0 };
                const totalShare = taskMetrics?.total ? (windowStat.total / taskMetrics.total) * 100 : 0;
                const negShare = windowStat.total ? (windowStat.negative / windowStat.total) * 100 : 0;
                // 走势图与卡片同源：每根柱子的情感量之和 = 当前窗口总量
                const trendSeries = buildTrendSeries(dailySummaryFilter, windowStat);

                const currentStats = {
                  total: windowStat.total.toLocaleString('zh-CN'),
                  totalTrend: windowStat.total === 0
                    ? '暂无数据'
                    : `占方案累计 ${totalShare < 1 ? totalShare.toFixed(2) : totalShare.toFixed(1)}%`,
                  alertTotal: windowStat.negative.toLocaleString('zh-CN'),
                  alertTrend: windowStat.total === 0 ? '—' : `负面占比 ${negShare.toFixed(1)}%`,
                  negative: windowStat.negative.toLocaleString('zh-CN'),
                  neutral: windowStat.neutral.toLocaleString('zh-CN'),
                  positive: windowStat.positive.toLocaleString('zh-CN'),
                };

                /* 三块分布（分类 / 单位 / 区域）共用一条规则：
                   权重固定，条数由当前窗口总量分配，各模块合计必须等于窗口总量。
                   以前是「基数 × 倍数」，会出现 186 条总量下面挂着 52 条区域合计。 */
                const groupTarget =
                  dailySentimentGroup === '负面' ? windowStat.negative
                    : dailySentimentGroup === '中性' ? windowStat.neutral
                      : dailySentimentGroup === '正面' ? windowStat.positive
                        : windowStat.total;

                const toShare = (rows: { name: string; count: number; barColor?: string }[]) =>
                  rows
                    .map((r) => ({ ...r, percent: groupTarget ? Math.round((r.count / groupTarget) * 100) : 0 }))
                    .sort((a, b) => b.count - a.count);

                /* 倾向 / 平台 / 来源三块也归到同一个窗口总量上，
                   否则会出现「窗口 186 条、倾向分布合计 2,000 条」这种当场露馅的数字。 */
                const shareOf = (v: number, base: number) => (base ? `${Math.round((v / base) * 100)}%` : '0%');

                const sentimentDist = [
                  { name: '正面', value: windowStat.positive, color: '#2e9e5f' },
                  { name: '中性', value: windowStat.neutral, color: '#b3771c' },
                  { name: '负面', value: windowStat.negative, color: '#d8432f' },
                ].map((d) => ({ ...d, percent: shareOf(d.value, groupTarget) }));

                const mediaDistribution = (() => {
                  const src = MOCK_STATISTICS.mediaDistribution;
                  const pos = distribute(windowStat.positive, src.map((d) => d.正));
                  const neu = distribute(windowStat.neutral, src.map((d) => d.中));
                  const neg = distribute(windowStat.negative, src.map((d) => d.负));
                  return src.map((d, i) => ({ name: d.name, 正: pos[i], 中: neu[i], 负: neg[i] }));
                })();

                const platformDist = (() => {
                  const src = MOCK_STATISTICS.platformTop10;
                  const vals = distribute(groupTarget, src.map((p) => p.value));
                  return src.map((p, i) => ({ ...p, value: vals[i], percent: shareOf(vals[i], groupTarget) }));
                })();

                const getDynamicCategories = () => {
                  const rawList: { name: string; weight: number; barColor: string }[] =
                    dailySentimentGroup === '负面'
                      ? [
                        { name: '民生服务类', weight: 2, barColor: '#d8432f' },
                        { name: '社会治安类', weight: 2, barColor: '#d8432f' },
                        { name: '政务作风类', weight: 1, barColor: '#d8432f' },
                        { name: '文旅舆情类', weight: 1, barColor: '#d8432f' },
                      ]
                      : dailySentimentGroup === '中性'
                        ? [
                          { name: '民生服务类', weight: 12, barColor: '#c9881c' },
                          { name: '生态环保类', weight: 6, barColor: '#2e9e5f' },
                          { name: '社会治安类', weight: 4, barColor: '#b3771c' },
                          { name: '文旅舆情类', weight: 4, barColor: '#b3771c' },
                          { name: '政务作风类', weight: 3, barColor: '#d8432f' },
                          { name: '市场监管类', weight: 2, barColor: '#b3771c' },
                          { name: '安全生产类', weight: 1, barColor: '#d8432f' },
                          { name: '乡村振兴类', weight: 1, barColor: '#2e9e5f' },
                        ]
                        : dailySentimentGroup === '正面'
                          ? [
                            { name: '民生服务类', weight: 5, barColor: '#2e9e5f' },
                            { name: '生态环保类', weight: 2, barColor: '#2e9e5f' },
                            { name: '文旅舆情类', weight: 2, barColor: '#b3771c' },
                            { name: '乡村振兴类', weight: 2, barColor: '#2e9e5f' },
                            { name: '社会治安类', weight: 1, barColor: '#b3771c' },
                          ]
                          : [
                            { name: '民生服务类', weight: 18, barColor: '#c9881c' },
                            { name: '生态环保类', weight: 8, barColor: '#2e9e5f' },
                            { name: '社会治安类', weight: 7, barColor: '#b3771c' },
                            { name: '文旅舆情类', weight: 6, barColor: '#b3771c' },
                            { name: '政务作风类', weight: 5, barColor: '#d8432f' },
                            { name: '市场监管类', weight: 4, barColor: '#b3771c' },
                            { name: '安全生产类', weight: 2, barColor: '#d8432f' },
                            { name: '乡村振兴类', weight: 2, barColor: '#2e9e5f' },
                          ];

                  const counts = distribute(groupTarget, rawList.map((r) => r.weight));
                  return toShare(rawList.map((r, i) => ({ name: r.name, count: counts[i], barColor: r.barColor })));
                };

                const getDynamicDepartments = () => {
                  const depts = ['农业农村局', '文广旅游局', '应急管理局', '市场监管局', '招商局'];
                  const weights = [1.3, 1.1, 1, 0.9, 0.7];
                  const counts = distribute(groupTarget, weights);
                  return depts.map((name, i) => ({ name, count: counts[i] }));
                };

                const getDynamicAreas = () => {
                  const rawList: { name: string; weight: number; barColor: string }[] =
                    dailySentimentGroup === '负面'
                      ? [
                        { name: '临泽县', weight: 2, barColor: '#d8432f' },
                        { name: '甘州区', weight: 1, barColor: '#d8432f' },
                        { name: '民乐县', weight: 1, barColor: '#d8432f' },
                        { name: '山丹县', weight: 1, barColor: '#d8432f' },
                        { name: '高台县', weight: 1, barColor: '#d8432f' },
                      ]
                      : dailySentimentGroup === '中性'
                        ? [
                          { name: '临泽县', weight: 11, barColor: '#c9881c' },
                          { name: '甘州区', weight: 8, barColor: '#c9881c' },
                          { name: '民乐县', weight: 6, barColor: '#b3771c' },
                          { name: '山丹县', weight: 4, barColor: '#b3771c' },
                          { name: '高台县', weight: 2, barColor: '#2e9e5f' },
                          { name: '肃南县', weight: 1, barColor: '#b3771c' },
                        ]
                        : dailySentimentGroup === '正面'
                          ? [
                            { name: '临泽县', weight: 5, barColor: '#2e9e5f' },
                            { name: '甘州区', weight: 3, barColor: '#2e9e5f' },
                            { name: '民乐县', weight: 2, barColor: '#2e9e5f' },
                            { name: '山丹县', weight: 1, barColor: '#2e9e5f' },
                            { name: '高台县', weight: 1, barColor: '#2e9e5f' },
                            { name: '肃南县', weight: 1, barColor: '#2e9e5f' },
                          ]
                          : [
                            { name: '临泽县', weight: 18, barColor: '#c9881c' },
                            { name: '甘州区', weight: 12, barColor: '#c9881c' },
                            { name: '民乐县', weight: 9, barColor: '#b3771c' },
                            { name: '山丹县', weight: 6, barColor: '#b3771c' },
                            { name: '高台县', weight: 4, barColor: '#2e9e5f' },
                            { name: '肃南县', weight: 3, barColor: '#b3771c' },
                          ];

                  const counts = distribute(groupTarget, rawList.map((r) => r.weight));
                  return toShare(rawList.map((r, i) => ({ name: r.name, count: counts[i], barColor: r.barColor })));
                };

                const dynamicCategories = getDynamicCategories();
                const dynamicDepartments = getDynamicDepartments();
                const dynamicAreas = getDynamicAreas();

                const CustomChartTooltip = ({ active, payload, label }: any) => {
                  if (active && payload && payload.length) {
                    const filteredPayload = payload.filter((p: any) => {
                      if (dailySentimentGroup === '全部') return true;
                      return p.name === dailySentimentGroup;
                    });

                    if (filteredPayload.length === 0) return null;

                    return (
                      <div className="bg-neutral-900/95 text-white p-2.5 rounded-xl text-[10.5px] font-bold shadow-lg border border-neutral-800 backdrop-blur-sm">
                        <p className="border-b border-white/10 pb-1 mb-1 text-neutral-300">{label}</p>
                        {filteredPayload.map((p: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
                            <span className="flex items-center gap-1 font-normal">
                              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.stroke || p.fill }} />
                              {p.name}:
                            </span>
                            <span className="text-white tracking-tight">{p.value.toLocaleString()}条</span>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                };

                // Default Panoramic Analysis View ("总—分—源" 三层漏斗结构)
                return (
                  <div className="space-y-4 pb-2 select-none">
                    
                    {/* 顶部时间窗口切换栏 */}
                    <div className="bg-white rounded-2xl p-2.5 border border-neutral-200/80 shadow-xs">
                      <div className="bg-neutral-100 rounded-xl p-1 flex items-center justify-between">
                        {dailySummaryFilterOptions.map((filter) => {
                          const isActive = dailySummaryFilter === filter;
                          return (
                            <button
                              key={filter}
                              onClick={() => setDailySummaryFilter(filter)}
                              className={`py-1.5 px-1 flex-1 text-center text-xs font-bold rounded-lg transition-all ${
                                isActive
                                  ? 'bg-white text-[#b3771c] shadow-sm font-extrabold scale-[1.02]'
                                  : 'text-neutral-500 hover:text-neutral-800'
                              }`}
                            >
                              {filter}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 暂停方案在「今日态势」下必然全 0，直接说明原因，避免被当成数据丢了 */}
                    {selectedTask.status === '已暂停' && windowStat.total === 0 && (
                      <div className="flex items-start gap-1.5 px-1 text-[10.5px] leading-[1.5] text-[#8c7d63]">
                        <span className="mt-[3px] w-1 h-1 rounded-full bg-[#c4b79c] shrink-0" aria-hidden="true" />
                        <span>方案当前为暂停状态，今日无新增数据；切到「昨日回顾」及以上时间档位可看历史量级。</span>
                      </div>
                    )}

                    {/* ==================== 第一层：总览与趋势（Volume & Trend） ==================== */}
                    <div className="grid grid-cols-2 gap-3">
                      {/* Card Left: 数据总量 */}
                      <div
                        onClick={() =>
                          setDailyDrillDown({
                            type: '核心指标',
                            value: '数据总量',
                            count: currentStats.total
                          })
                        }
                        role="button"
                        tabIndex={0}
                        aria-label={`数据总量 ${currentStats.total} 条，查看明细`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setDailyDrillDown({ type: '核心指标', value: '数据总量', count: currentStats.total });
                          }
                        }}
                        className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-150 hover:border-neutral-300 active:scale-[0.98] transition-all cursor-pointer relative overflow-hidden flex flex-col justify-center min-h-[76px] focus-visible:border-amber-500"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <h4 className="text-[11px] text-neutral-500 font-bold tracking-tight">数据总量</h4>
                            <span className="text-[9px] font-bold text-[#8c7d63] bg-[#f7f1e3] px-1.5 py-0.5 rounded tabular-nums">{currentStats.totalTrend}</span>
                          </div>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-xl font-black text-neutral-900 tracking-tight">{currentStats.total}</span>
                            <ChevronRight className="w-4 h-4 text-neutral-400 z-10" />
                          </div>
                        </div>
                        <svg className="absolute right-2 bottom-1.5 w-14 h-9 text-neutral-100/60 pointer-events-none" viewBox="0 0 100 40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M0 25 h15 l10 -15 l8 30 l12 -35 l10 25 L65 15 l8 10 h27" />
                        </svg>
                      </div>

                      {/* Card Right: 负面声量 */}
                      <div
                        onClick={() =>
                          setDailyDrillDown({
                            type: '核心指标',
                            value: '负面声量',
                            count: currentStats.alertTotal
                          })
                        }
                        role="button"
                        tabIndex={0}
                        aria-label={`负面声量 ${currentStats.alertTotal} 条，查看明细`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setDailyDrillDown({ type: '核心指标', value: '负面声量', count: currentStats.alertTotal });
                          }
                        }}
                        className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-150 hover:border-rose-200 active:scale-[0.98] transition-all cursor-pointer relative overflow-hidden flex flex-col justify-center min-h-[76px] focus-visible:border-amber-500"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <h4 className="text-[11px] text-[#b3771c] font-bold tracking-tight">负面声量</h4>
                            <span className="text-[9px] font-bold text-[#b53220] bg-[#fdeae4] px-1.5 py-0.5 rounded tabular-nums">{currentStats.alertTrend}</span>
                          </div>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-xl font-black text-neutral-900 tracking-tight">{currentStats.alertTotal}</span>
                            <ChevronRight className="w-4 h-4 text-[#b3771c]/70 z-10" />
                          </div>
                        </div>
                        <svg className="absolute right-3.5 bottom-1.5 w-8 h-8 text-neutral-100/60 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <circle cx="12" cy="11" r="2" />
                          <path d="M12 13v3" />
                        </svg>
                      </div>
                    </div>

                    {/* 情感分类 3张卡片（点击弹出 80% 高度钻取面板） */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center px-1">
                        <span className="text-[9px] text-neutral-400 font-bold flex items-center gap-1">
                          ⚡ 情感分类
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <motion.div 
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() =>
                            setDailyDrillDown({
                              type: '情感倾向',
                              value: '负面',
                              count: currentStats.negative
                            })
                          }
                          className={`px-2 py-2 text-center rounded-xl transition-all cursor-pointer border relative overflow-hidden ${
                            dailySentimentGroup === '负面'
                              ? 'bg-rose-50/90 border-rose-500 shadow-[0_3px_12px_rgba(239,68,68,0.15)] ring-1 ring-rose-500 font-bold'
                              : 'bg-rose-50/30 border-rose-100 hover:bg-rose-50/60'
                          }`}
                        >
                          <span className="text-[9px] font-bold block mb-0.5 text-rose-500">负面</span>
                          <span className="text-xs font-black text-rose-800">{currentStats.negative}</span>
                        </motion.div>
                        
                        <motion.div 
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() =>
                            setDailyDrillDown({
                              type: '情感倾向',
                              value: '中性',
                              count: currentStats.neutral
                            })
                          }
                          className={`px-2 py-2 text-center rounded-xl transition-all cursor-pointer border relative overflow-hidden ${
                            dailySentimentGroup === '中性'
                              ? 'bg-amber-50/90 border-amber-500 shadow-[0_3px_12px_rgba(245,158,11,0.15)] ring-1 ring-amber-500 font-bold'
                              : 'bg-amber-50/30 border-amber-100 hover:bg-amber-50/60'
                          }`}
                        >
                          <span className="text-[9px] font-bold block mb-0.5 text-amber-500">中性</span>
                          <span className="text-xs font-black text-amber-800">{currentStats.neutral}</span>
                        </motion.div>

                        <motion.div 
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() =>
                            setDailyDrillDown({
                              type: '情感倾向',
                              value: '正面',
                              count: currentStats.positive
                            })
                          }
                          className={`px-2 py-2 text-center rounded-xl transition-all cursor-pointer border relative overflow-hidden ${
                            dailySentimentGroup === '正面'
                              ? 'bg-emerald-50/90 border-emerald-500 shadow-[0_3px_12px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500 font-bold'
                              : 'bg-emerald-50/30 border-emerald-100 hover:bg-emerald-50/60'
                          }`}
                        >
                          <span className="text-[9px] font-bold block mb-0.5 text-emerald-500">正面</span>
                          <span className="text-xs font-black text-[#2e9e5f]">{currentStats.positive}</span>
                        </motion.div>
                      </div>
                    </div>

                    {/* 舆情趋势走势图 */}
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-100">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-4 bg-[#b3771c] rounded-full" />
                          <h3 className="text-xs font-bold text-neutral-800">舆情趋势走势图</h3>
                        </div>
                        <div className="flex items-center gap-1.5 text-[9px] font-extrabold text-neutral-400 select-none">
                          <button
                            type="button"
                            onClick={() =>
                              setDailyDrillDown({
                                type: '舆情趋势',
                                value: `${dailySummaryFilter} · 负面走势`,
                                count: currentStats.negative,
                                sentimentFilter: '负面'
                              })
                            }
                            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-transparent hover:border-red-200 hover:bg-red-50/60 active:scale-95 transition-all cursor-pointer ${dailySentimentGroup === '全部' || dailySentimentGroup === '负面' ? 'opacity-100 font-extrabold text-neutral-700' : 'opacity-40'}`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> 负面
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDailyDrillDown({
                                type: '舆情趋势',
                                value: `${dailySummaryFilter} · 中性走势`,
                                count: currentStats.neutral,
                                sentimentFilter: '中性'
                              })
                            }
                            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-transparent hover:border-amber-200 hover:bg-amber-50/60 active:scale-95 transition-all cursor-pointer ${dailySentimentGroup === '全部' || dailySentimentGroup === '中性' ? 'opacity-100 font-extrabold text-neutral-700' : 'opacity-40'}`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> 中性
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDailyDrillDown({
                                type: '舆情趋势',
                                value: `${dailySummaryFilter} · 正面走势`,
                                count: currentStats.positive,
                                sentimentFilter: '正面'
                              })
                            }
                            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-transparent hover:border-emerald-200 hover:bg-emerald-50/60 active:scale-95 transition-all cursor-pointer ${dailySentimentGroup === '全部' || dailySentimentGroup === '正面' ? 'opacity-100 font-extrabold text-neutral-700' : 'opacity-40'}`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> 正面
                          </button>
                        </div>
                      </div>

                      {windowStat.total === 0 ? (
                        <div className="w-full h-[175px] flex flex-col items-center justify-center gap-1.5 text-[#a8987a]">
                          <div className="text-[11px] font-bold">当前时段没有数据</div>
                          <div className="text-[10px]">换个时间档位，或查看「全部信息」里的历史条目</div>
                        </div>
                      ) : (
                      <div className="w-full h-[175px] text-[8px] -ml-2">
                        <ResponsiveContainer width="100%" height="100%">
                          {dailySummaryFilter === '近7日' || dailySummaryFilter === '近30日' ? (
                            <ReBarChart
                              data={trendSeries}
                              margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                              onClick={(state: any) => {
                                if (state && state.activeLabel) {
                                  const point = trendSeries.find(
                                    (d: any) => d.name === state.activeLabel
                                  );
                                  if (point) {
                                    const total =
                                      Number(point.负面 || 0) +
                                      Number(point.中性 || 0) +
                                      Number(point.正面 || 0);
                                    setDailyDrillDown({
                                      type: '舆情趋势',
                                      value: `${point.name} 时段`,
                                      count: total,
                                      sentimentFilter:
                                        dailySentimentGroup === '全部'
                                          ? '全部'
                                          : dailySentimentGroup
                                    });
                                  }
                                }
                              }}
                            >
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5eddd" />
                              <XAxis dataKey="name" tick={{ fontSize: 7.5 }} stroke="#b3a488" tickLine={false} axisLine={false} />
                              <YAxis tick={{ fontSize: 7.5 }} stroke="#b3a488" tickLine={false} axisLine={false} />
                              <Tooltip content={<CustomChartTooltip />} />
                              {(dailySentimentGroup === '全部' || dailySentimentGroup === '负面') && (
                                <Bar
                                  dataKey="负面"
                                  fill="#d8432f"
                                  radius={[2, 2, 0, 0]}
                                  cursor="pointer"
                                  onClick={(barData: any) => {
                                    const nodeName = barData?.name || barData?.payload?.name || '选定时段';
                                    const val = barData?.负面 ?? barData?.payload?.负面 ?? 0;
                                    setDailyDrillDown({
                                      type: '舆情趋势',
                                      value: `${nodeName} · 负面`,
                                      count: val,
                                      sentimentFilter: '负面'
                                    });
                                  }}
                                />
                              )}
                              {(dailySentimentGroup === '全部' || dailySentimentGroup === '中性') && (
                                <Bar
                                  dataKey="中性"
                                  fill="#c9881c"
                                  radius={[2, 2, 0, 0]}
                                  cursor="pointer"
                                  onClick={(barData: any) => {
                                    const nodeName = barData?.name || barData?.payload?.name || '选定时段';
                                    const val = barData?.中性 ?? barData?.payload?.中性 ?? 0;
                                    setDailyDrillDown({
                                      type: '舆情趋势',
                                      value: `${nodeName} · 中性`,
                                      count: val,
                                      sentimentFilter: '中性'
                                    });
                                  }}
                                />
                              )}
                              {(dailySentimentGroup === '全部' || dailySentimentGroup === '正面') && (
                                <Bar
                                  dataKey="正面"
                                  fill="#2e9e5f"
                                  radius={[2, 2, 0, 0]}
                                  cursor="pointer"
                                  onClick={(barData: any) => {
                                    const nodeName = barData?.name || barData?.payload?.name || '选定时段';
                                    const val = barData?.正面 ?? barData?.payload?.正面 ?? 0;
                                    setDailyDrillDown({
                                      type: '舆情趋势',
                                      value: `${nodeName} · 正面`,
                                      count: val,
                                      sentimentFilter: '正面'
                                    });
                                  }}
                                />
                              )}
                            </ReBarChart>
                          ) : (
                            <LineChart
                              data={trendSeries}
                              margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                              onClick={(state: any) => {
                                if (state && state.activeLabel) {
                                  const point = trendSeries.find(
                                    (d: any) => d.name === state.activeLabel
                                  );
                                  if (point) {
                                    const total =
                                      Number(point.负面 || 0) +
                                      Number(point.中性 || 0) +
                                      Number(point.正面 || 0);
                                    setDailyDrillDown({
                                      type: '舆情趋势',
                                      value: `${point.name} 时段`,
                                      count: total,
                                      sentimentFilter:
                                        dailySentimentGroup === '全部'
                                          ? '全部'
                                          : dailySentimentGroup
                                    });
                                  }
                                }
                              }}
                            >
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5eddd" />
                              <XAxis dataKey="name" tick={{ fontSize: 7.5 }} stroke="#b3a488" tickLine={false} axisLine={false} />
                              <YAxis tick={{ fontSize: 7.5 }} stroke="#b3a488" tickLine={false} axisLine={false} />
                              <Tooltip content={<CustomChartTooltip />} />
                              {(dailySentimentGroup === '全部' || dailySentimentGroup === '负面') && (
                                <Line
                                  type="monotone"
                                  dataKey="负面"
                                  stroke="#d8432f"
                                  strokeWidth={2}
                                  dot={{
                                    r: 2.5,
                                    cursor: 'pointer',
                                    onClick: (_e: any, payload: any) => {
                                      const p = payload?.payload;
                                      if (p) {
                                        setDailyDrillDown({
                                          type: '舆情趋势',
                                          value: `${p.name} · 负面`,
                                          count: p.负面,
                                          sentimentFilter: '负面'
                                        });
                                      }
                                    }
                                  }}
                                  activeDot={{
                                    r: 5,
                                    cursor: 'pointer',
                                    onClick: (_e: any, payload: any) => {
                                      const p = payload?.payload;
                                      if (p) {
                                        setDailyDrillDown({
                                          type: '舆情趋势',
                                          value: `${p.name} · 负面`,
                                          count: p.负面,
                                          sentimentFilter: '负面'
                                        });
                                      }
                                    }
                                  }}
                                />
                              )}
                              {(dailySentimentGroup === '全部' || dailySentimentGroup === '中性') && (
                                <Line
                                  type="monotone"
                                  dataKey="中性"
                                  stroke="#c9881c"
                                  strokeWidth={2}
                                  dot={{
                                    r: 2.5,
                                    cursor: 'pointer',
                                    onClick: (_e: any, payload: any) => {
                                      const p = payload?.payload;
                                      if (p) {
                                        setDailyDrillDown({
                                          type: '舆情趋势',
                                          value: `${p.name} · 中性`,
                                          count: p.中性,
                                          sentimentFilter: '中性'
                                        });
                                      }
                                    }
                                  }}
                                  activeDot={{
                                    r: 5,
                                    cursor: 'pointer',
                                    onClick: (_e: any, payload: any) => {
                                      const p = payload?.payload;
                                      if (p) {
                                        setDailyDrillDown({
                                          type: '舆情趋势',
                                          value: `${p.name} · 中性`,
                                          count: p.中性,
                                          sentimentFilter: '中性'
                                        });
                                      }
                                    }
                                  }}
                                />
                              )}
                              {(dailySentimentGroup === '全部' || dailySentimentGroup === '正面') && (
                                <Line
                                  type="monotone"
                                  dataKey="正面"
                                  stroke="#2e9e5f"
                                  strokeWidth={2}
                                  dot={{
                                    r: 2.5,
                                    cursor: 'pointer',
                                    onClick: (_e: any, payload: any) => {
                                      const p = payload?.payload;
                                      if (p) {
                                        setDailyDrillDown({
                                          type: '舆情趋势',
                                          value: `${p.name} · 正面`,
                                          count: p.正面,
                                          sentimentFilter: '正面'
                                        });
                                      }
                                    }
                                  }}
                                  activeDot={{
                                    r: 5,
                                    cursor: 'pointer',
                                    onClick: (_e: any, payload: any) => {
                                      const p = payload?.payload;
                                      if (p) {
                                        setDailyDrillDown({
                                          type: '舆情趋势',
                                          value: `${p.name} · 正面`,
                                          count: p.正面,
                                          sentimentFilter: '正面'
                                        });
                                      }
                                    }
                                  }}
                                />
                              )}
                            </LineChart>
                          )}
                        </ResponsiveContainer>
                      </div>
                      )}

                      {/* 时段节点快捷栏 */}
                      {windowStat.total > 0 && (
                      <div className="mt-2 pt-2 border-t border-neutral-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                        <span className="text-[9px] font-bold text-neutral-400 shrink-0">时段节点:</span>
                        {trendSeries.map((pt: any) => {
                          const total = Number(pt.负面 || 0) + Number(pt.中性 || 0) + Number(pt.正面 || 0);
                          return (
                            <button
                              key={pt.name}
                              type="button"
                              onClick={() =>
                                setDailyDrillDown({
                                  type: '舆情趋势',
                                  value: `${pt.name} 时段`,
                                  count: total,
                                  sentimentFilter:
                                    dailySentimentGroup === '全部' ? '全部' : dailySentimentGroup
                                })
                              }
                              className="px-2 py-0.5 rounded-md bg-neutral-50 hover:bg-rose-50 text-neutral-600 hover:text-[#b3771c] border border-neutral-200/70 hover:border-rose-200 text-[9px] font-bold shrink-0 transition-colors cursor-pointer"
                            >
                              {pt.name}
                            </button>
                          );
                        })}
                      </div>
                      )}
                    </div>

                    {/* ==================== 第二层：业务归口下钻（Category / Unit / Region Drill-down） ==================== */}

                    {/* 舆情分类统计 (插销 1) */}
                    {activeTaskFeatures.hasCategoryStats && (
                      <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-100">
                        <div className="flex items-center justify-between mb-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-4 bg-[#b3771c] rounded-full" />
                            <h3 className="text-xs font-bold text-neutral-800">舆情分类统计</h3>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {dynamicCategories.map((cat, idx) => {
                            const isActive = activeCategory === cat.name;
                            return (
                              <div 
                                key={idx}
                                onClick={() => {
                                  setActiveCategory(cat.name);
                                  setDailyDrillDown({ type: '舆情分类统计', value: cat.name, count: cat.count });
                                }}
                                className={`p-2.5 rounded-xl transition-all cursor-pointer border ${
                                  isActive 
                                    ? 'border-red-200 bg-rose-50/10 shadow-sm ring-1 ring-red-105' 
                                    : 'border-neutral-100 bg-[#faf6ec] hover:bg-neutral-50'
                                }`}
                              >
                                <div className="flex justify-between items-center mb-1.5">
                                  <span className="text-[11px] font-extrabold text-neutral-800">{cat.name}</span>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${isActive ? 'bg-[#f9ecd0] text-[#94600f]' : 'bg-neutral-100 text-neutral-500'}`}>
                                    {cat.count}条
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden mb-1.5 relative">
                                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${cat.percent}%`, backgroundColor: cat.barColor }} />
                                </div>
                                <div className="flex justify-between items-center text-[9px] font-bold">
                                  <span className="text-neutral-400">占比 {cat.percent}%</span>
                                  <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 涉事单位统计 (插销 2) */}
                    {activeTaskFeatures.hasUnitStats && (
                      <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-100">
                        <div className="flex items-center justify-between mb-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-4 bg-[#b3771c] rounded-full" />
                            <h3 className="text-xs font-bold text-neutral-800">涉事单位统计</h3>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {dynamicDepartments.map((dept, idx) => (
                            <div 
                              key={idx}
                              onClick={() => {
                                setDailyDrillDown({ type: '涉事单位统计', value: dept.name, count: dept.count });
                              }}
                              className="bg-[#fffdf8] border border-red-100 rounded-xl px-2.5 py-2 flex items-center justify-between hover:bg-rose-50/20 transition-all cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.01)]"
                            >
                              <span className="text-[11px] font-extrabold text-neutral-800">{dept.name}</span>
                              <div className="flex items-center gap-1">
                                <span className="bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none scale-[0.9]">
                                  {dept.count}条
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 涉事区域统计 (插销 3) */}
                    {activeTaskFeatures.hasAreaStats && (
                      <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-100">
                        <div className="flex items-center justify-between mb-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-4 bg-[#b3771c] rounded-full" />
                            <h3 className="text-xs font-bold text-neutral-800">涉事区域统计</h3>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {dynamicAreas.map((area, idx) => {
                            const isActive = activeArea === area.name;
                            return (
                              <div 
                                key={idx}
                                onClick={() => {
                                  setActiveArea(area.name);
                                  setDailyDrillDown({ type: '涉事区域统计', value: area.name, count: area.count });
                                }}
                                className={`p-2.5 rounded-xl transition-all cursor-pointer border ${
                                  isActive 
                                    ? 'border-red-200 bg-rose-50/10 shadow-sm ring-1 ring-red-100' 
                                    : 'border-neutral-100 bg-[#faf6ec] hover:bg-neutral-50'
                                }`}
                              >
                                <div className="flex justify-between items-center mb-1.5">
                                  <span className="text-[11px] font-extrabold text-neutral-800">{area.name}</span>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${isActive ? 'bg-[#f9ecd0] text-[#94600f]' : 'bg-neutral-100 text-neutral-500'}`}>
                                    {area.count}条
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden mb-1.5 relative">
                                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${area.percent}%`, backgroundColor: area.barColor }} />
                                </div>
                                <div className="flex justify-between items-center text-[9px] font-bold">
                                  <span className="text-neutral-400">占比 {area.percent}%</span>
                                  <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* ==================== 第三层：地域热力与媒介信源结构 ==================== */}
                    {/* 发布区域 / IP属地 热力地图（合一切换）；v3.41 改为 target 派生，各省合计严格等于档位总量 */}
                    <RegionalHeatmapCard
                      target={windowStat.total}
                      onSelectProvince={(type, provinceName, count) => {
                        setDailyDrillDown({ type, value: provinceName, count });
                      }}
                    />

                    {/* 倾向性分布 */}
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-100">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-4 bg-amber-500 rounded-full" />
                          <h3 className="text-xs font-bold text-neutral-800">倾向性分布</h3>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-2 text-[11px] text-neutral-500 font-medium flex-1 pr-3">
                          {sentimentDist.map((d) => (
                            <div
                              key={d.name}
                              onClick={() =>
                                setDailyDrillDown({
                                  type: '倾向性分布',
                                  value: d.name,
                                  count: d.value,
                                  sentimentFilter: d.name as '正面' | '中性' | '负面'
                                })
                              }
                              className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-neutral-100 bg-[#faf6ec] hover:bg-rose-50/40 hover:border-rose-200 transition-all cursor-pointer active:scale-[0.98]"
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                                <span className="font-bold text-neutral-700">{d.name}: {d.value} ({d.percent})</span>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-neutral-400 ml-2 shrink-0" />
                            </div>
                          ))}
                        </div>
                        <div className="w-[140px] h-[140px] relative shrink-0">
                          <ResponsiveContainer width="100%" height="100%">
                            <RePieChart>
                              <Pie
                                data={sentimentDist}
                                cx="50%"
                                cy="50%"
                                innerRadius={30}
                                outerRadius={60}
                                paddingAngle={2}
                                dataKey="value"
                                cursor="pointer"
                                onClick={(entry: any) => {
                                  if (entry && entry.name) {
                                    setDailyDrillDown({
                                      type: '倾向性分布',
                                      value: entry.name,
                                      count: entry.value,
                                      sentimentFilter: entry.name as '正面' | '中性' | '负面'
                                    });
                                  }
                                }}
                              >
                                {sentimentDist.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} className="cursor-pointer outline-none" />
                                ))}
                              </Pie>
                            </RePieChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* 平台分类分布 */}
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-100">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-4 bg-amber-500 rounded-full" />
                          <h3 className="text-xs font-bold text-neutral-800">平台分类分布</h3>
                        </div>
                      </div>
                      <div className="w-full h-[290px] text-[10.5px] cursor-pointer">
                        <ResponsiveContainer width="100%" height="100%">
                          <ReBarChart
                            layout="vertical"
                            data={mediaDistribution}
                            margin={{ top: 4, right: 12, left: -12, bottom: 0 }}
                            onClick={(state: any) => {
                              if (state && state.activeLabel) {
                                const item = mediaDistribution.find(
                                  (m) => m.name === state.activeLabel
                                );
                                if (item) {
                                  const total = item.正 + item.中 + item.负;
                                  setDailyDrillDown({
                                    type: '平台分类分布',
                                    value: item.name,
                                    count: total,
                                    sentimentFilter: '全部'
                                  });
                                }
                              }
                            }}
                          >
                            <XAxis type="number" tick={{ fontSize: 9, fill: '#b3a488' }} stroke="#eadfc8" tickLine={false} />
                            <YAxis
                              type="category"
                              dataKey="name"
                              width={48}
                              interval={0}
                              tick={{ fontSize: 10, fontWeight: 700, fill: '#3a2c1a' }}
                              stroke="#eadfc8"
                              tickLine={false}
                            />
                            <Tooltip />
                            <Bar
                              dataKey="正"
                              stackId="a"
                              fill="#2e9e5f"
                              barSize={12}
                              cursor="pointer"
                              onClick={(barData: any, _idx: number, e: any) => {
                                e?.stopPropagation?.();
                                const mediaName = barData?.name || barData?.payload?.name;
                                const count = barData?.正 ?? barData?.payload?.正 ?? 0;
                                if (mediaName) {
                                  setDailyDrillDown({
                                    type: '平台分类分布',
                                    value: `${mediaName} · 正向`,
                                    count,
                                    sentimentFilter: '正面'
                                  });
                                }
                              }}
                            />
                            <Bar
                              dataKey="中"
                              stackId="a"
                              fill="#b3771c"
                              barSize={12}
                              cursor="pointer"
                              onClick={(barData: any, _idx: number, e: any) => {
                                e?.stopPropagation?.();
                                const mediaName = barData?.name || barData?.payload?.name;
                                const count = barData?.中 ?? barData?.payload?.中 ?? 0;
                                if (mediaName) {
                                  setDailyDrillDown({
                                    type: '平台分类分布',
                                    value: `${mediaName} · 中性`,
                                    count,
                                    sentimentFilter: '中性'
                                  });
                                }
                              }}
                            />
                            <Bar
                              dataKey="负"
                              stackId="a"
                              fill="#d8432f"
                              radius={[0, 3, 3, 0]}
                              barSize={12}
                              cursor="pointer"
                              onClick={(barData: any, _idx: number, e: any) => {
                                e?.stopPropagation?.();
                                const mediaName = barData?.name || barData?.payload?.name;
                                const count = barData?.负 ?? barData?.payload?.负 ?? 0;
                                if (mediaName) {
                                  setDailyDrillDown({
                                    type: '平台分类分布',
                                    value: `${mediaName} · 负向`,
                                    count,
                                    sentimentFilter: '负面'
                                  });
                                }
                              }}
                            />
                          </ReBarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* 平台分类分布 图例点击钻取 */}
                      <div className="flex items-center justify-center gap-3 text-[10.5px] mt-2.5 pt-2 border-t border-neutral-50 font-bold text-neutral-600">
                        <button
                          type="button"
                          onClick={() => {
                            const sum = windowStat.positive;
                            setDailyDrillDown({
                              type: '平台分类分布',
                              value: '全平台 · 正向',
                              count: sum,
                              sentimentFilter: '正面'
                            });
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50/60 hover:bg-emerald-100/80 border border-emerald-200/70 text-emerald-800 active:scale-95 transition-all cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded bg-emerald-500" /> 正向
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const sum = windowStat.neutral;
                            setDailyDrillDown({
                              type: '平台分类分布',
                              value: '全平台 · 中性',
                              count: sum,
                              sentimentFilter: '中性'
                            });
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50/60 hover:bg-blue-100/80 border border-blue-200/70 text-blue-800 active:scale-95 transition-all cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded bg-blue-500" /> 中性
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const sum = windowStat.negative;
                            setDailyDrillDown({
                              type: '平台分类分布',
                              value: '全平台 · 负向',
                              count: sum,
                              sentimentFilter: '负面'
                            });
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50/60 hover:bg-red-100/80 border border-red-200/70 text-red-800 active:scale-95 transition-all cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded bg-red-500" /> 负向
                        </button>
                      </div>
                    </div>

                    {/* 平台来源分布 Top10（仅保留环形图与图例） */}
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-neutral-100">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-4 bg-amber-500 rounded-full" />
                          <h3 className="text-xs font-bold text-neutral-800">平台来源分布</h3>
                          <span className="text-[10.5px] font-bold px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded">Top10</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="w-[145px] h-[145px] relative shrink-0">
                          <div
                            onClick={() =>
                              setDailyDrillDown({
                                type: '平台来源分布',
                                value: 'Top10 全部来源',
                                count: 2000
                              })
                            }
                            className="absolute inset-0 flex flex-col items-center justify-center text-center cursor-pointer z-10 rounded-full hover:bg-neutral-50/40 transition-colors"
                          >
                            <span className="text-[10.5px] text-neutral-400 font-bold leading-none">总计</span>
                            <span className="text-[18px] font-extrabold text-neutral-800 tracking-tight mt-0.5">2000</span>
                          </div>
                          <ResponsiveContainer width="100%" height="100%">
                            <RePieChart>
                              <Pie
                                data={platformDist}
                                cx="50%"
                                cy="50%"
                                innerRadius={45}
                                outerRadius={62}
                                paddingAngle={1}
                                dataKey="value"
                                cursor="pointer"
                                onClick={(entry: any) => {
                                  if (entry && entry.name) {
                                    setDailyDrillDown({
                                      type: '平台来源分布',
                                      value: entry.name,
                                      count: entry.value
                                    });
                                  }
                                }}
                              >
                                {platformDist.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} className="cursor-pointer outline-none" />
                                ))}
                              </Pie>
                            </RePieChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="flex-1 pl-4 grid grid-cols-1 gap-1 text-[10.5px] text-neutral-500 font-bold max-h-[145px] overflow-y-auto">
                          {platformDist.map((p, idx) => (
                            <div
                              key={idx}
                              onClick={() =>
                                setDailyDrillDown({
                                  type: '平台来源分布',
                                  value: p.name,
                                  count: p.value
                                })
                              }
                              className="flex items-center justify-between border-b border-dashed border-neutral-100 py-1 px-1.5 rounded-lg hover:bg-rose-50/50 hover:text-[#b3771c] transition-colors cursor-pointer active:scale-[0.98]"
                            >
                              <span className="flex items-center gap-1 truncate max-w-[85px]">
                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                                {p.name}
                              </span>
                              <span className="flex items-center gap-1">
                                <span>{p.value} ({p.percent})</span>
                                <ChevronRight className="w-3 h-3 text-neutral-400" />
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          // NO DRILL-DOWN TASK ACTIVE: DISPLAY SELECTED DEFAULT TAB CORES
          <div className="flex-1 flex flex-col min-h-0">

            {/* ========= SCREEN 1: 话题汇总 (Propagation Analysis) ========= */}
            {activeTab === '传播分析' && (() => {
              const list = propagationSchemes
                .filter((scheme) => {
                  const matchesSearch = scheme.name.toLowerCase().includes(propSearchQuery.toLowerCase());
                  const matchesType = propFilterType === '全部' || scheme.type === propFilterType;
                  return matchesSearch && matchesType;
                })
                .sort((a, b) => {
                  const statusA = a.status === '开启' ? 1 : 0;
                  const statusB = b.status === '开启' ? 1 : 0;
                  if (statusA !== statusB) {
                    return statusB - statusA; // '开启' comes first
                  }
                  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); // newest first
                });

              const getVerticalTypeBadge = (type: string) => {
                let bg = '';
                let border = '';
                let text = '';
                let line1 = '';
                let line2 = '';
                
                if (type === '专家汇总') {
                  bg = 'bg-amber-100';
                  border = 'border-amber-200';
                  text = 'text-amber-800';
                  line1 = '专家汇';
                  line2 = '总';
                } else if (type === '自建汇总') {
                  bg = 'bg-amber-50';
                  border = 'border-amber-200/80';
                  text = 'text-amber-700';
                  line1 = '自建汇';
                  line2 = '总';
                } else { // 'AI分析'
                  bg = 'bg-amber-200/70';
                  border = 'border-amber-300';
                  text = 'text-amber-800';
                  line1 = 'AI分';
                  line2 = '析';
                }

                return (
                  <div className={`w-[48px] h-[48px] ${bg} border ${border} rounded-lg flex flex-col items-center justify-center text-center font-bold shrink-0 self-center px-1`}>
                    <span className={`${text} text-[10.5px] leading-tight font-extrabold`}>{line1}</span>
                    <span className={`${text} text-[10.5px] leading-tight font-extrabold`}>{line2}</span>
                  </div>
                );
              };

              return (
                <div className="flex flex-col h-[calc(100vh-170px)] select-none">
                  
                  {/* Fixed Header at the top - Search + Add Button + Type Tabs (Plan A) */}
                  <div className="p-3.5 pb-2 bg-[#faf6ec] z-10 border-b border-neutral-100 space-y-2">
                    {/* Row 1: Search input + Prominent Add Topic Button */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={propSearchQuery}
                          onChange={(e) => setPropSearchQuery(e.target.value)}
                          placeholder="搜索话题方案..."
                          aria-label="搜索话题方案..."
                          className="w-full bg-white pl-8 pr-7 py-2 rounded-xl text-xs border border-neutral-200 focus:outline-none focus:border-[#b3771c] focus:ring-1 focus:ring-[#b3771c]/30 transition-all placeholder:text-neutral-400 font-medium"
                        />
                        {propSearchQuery && (
                          <button
                            onClick={() => setPropSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 p-0.5"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          setEditingTopicScheme(null);
                          setIsTopicFormOpen(true);
                        }}
                        className="flex items-center gap-1.5 px-3.5 py-2 bg-[#b3771c] text-white text-xs font-bold rounded-xl shadow-xs hover:bg-[#8f5d12] active:scale-95 transition-all shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>新建话题</span>
                      </button>
                    </div>

                    {/* Row 2: 话题类型筛选（全部 / 专家汇总 / 自建汇总 / AI分析） */}
                    <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
                      {['全部', '专家汇总', '自建汇总', 'AI分析'].map((type) => {
                        const count = type === '全部'
                          ? propagationSchemes.length
                          : propagationSchemes.filter((s) => s.type === type).length;
                        const label = `${type}(${count})`;
                        const isActive = propFilterType === type;
                        return (
                          <button
                            key={type}
                            onClick={() => setPropFilterType(type)}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all relative whitespace-nowrap border ${
                              isActive
                                ? 'text-[#94600f] bg-[#fdf6e6] border-[#f2d9a3] shadow-2xs'
                                : 'text-neutral-500 bg-white/80 hover:bg-neutral-100 border-neutral-200/80'
                            }`}
                          >
                            <span>{label}</span>
                            {isActive && (
                              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-[3px] bg-[#b3771c] rounded-full" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scrollable Cards Area */}
                  <div className="flex-1 overflow-y-auto p-4 pt-2.5 space-y-3.5 pb-3">
                    {list.length === 0 ? (
                      <div className="bg-white rounded-2xl p-8 border border-neutral-100 text-center text-neutral-400 space-y-2">
                        <p className="text-xs font-semibold">🔍 暂未查找到匹配的话题方案</p>
                        <p className="text-[11px] text-neutral-400">可调整搜索词，或新建话题</p>
                      </div>
                    ) : (
                      list.map((scheme) => {
                        // Badge color styles（金色系三级深浅，与 48px 竖标一致）
                        let typeBg = 'bg-amber-100 text-amber-800 border-amber-200';
                        if (scheme.type === '自建汇总') {
                          typeBg = 'bg-amber-50 text-amber-700 border-amber-200/80';
                        } else if (scheme.type === 'AI分析') {
                          typeBg = 'bg-amber-200/70 text-amber-800 border-amber-300';
                        }

                        return (
                          <div
                            key={scheme.id}
                            role="button"
                            tabIndex={0}
                            aria-label={`${scheme.name}，${scheme.type}，${scheme.status}，查看传播分析`}
                            onClick={() => {
                              setSelectedPropagationScheme(scheme);
                              setIsPropagationDetailOpen(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedPropagationScheme(scheme);
                                setIsPropagationDetailOpen(true);
                              }
                            }}
                            className="bg-white rounded-2xl p-4 border border-neutral-200/90 shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-md flex flex-col gap-3 transition-all cursor-pointer hover:border-[#b3771c]/30 active:bg-neutral-50/80 group focus-visible:border-[#b3771c]"
                          >
                            {/* 第 1 行：话题名称 + 运行状态开关 */}
                            <div className="flex items-start justify-between gap-2.5">
                              <h3 className="flex-1 min-w-0 text-[15px] font-bold text-neutral-900 leading-snug tracking-tight line-clamp-2 group-hover:text-[#b3771c] transition-colors">
                                {scheme.name}
                              </h3>
                              <div onClick={(e) => e.stopPropagation()} className="shrink-0 pt-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleSchemeStatus(scheme.id, e)}
                                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all active:scale-95 ${
                                    scheme.status === '开启'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90 hover:bg-emerald-100'
                                      : 'bg-neutral-100 text-neutral-400 border-neutral-200/80 hover:bg-neutral-200'
                                  }`}
                                  title={scheme.status === '开启' ? '点击暂停' : '点击启动'}
                                >
                                  <div
                                    className={`w-6 h-3.5 rounded-full p-0.5 transition-colors relative flex items-center ${
                                      scheme.status === '开启' ? 'bg-emerald-500' : 'bg-neutral-300'
                                    }`}
                                  >
                                    <div
                                      className={`w-2.5 h-2.5 rounded-full bg-white shadow-xs transition-transform transform ${
                                        scheme.status === '开启' ? 'translate-x-2.5' : 'translate-x-0'
                                      }`}
                                    />
                                  </div>
                                  <span className="text-[10.5px] font-bold tracking-tight">
                                    {scheme.status === '开启' ? '运行中' : '已停止'}
                                  </span>
                                </button>
                              </div>
                            </div>

                            {/* 第 2~3 行：数据总量与汇总时间（扁平化展示，去边框底色与分隔线） */}
                            <div className="space-y-1.5">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[11.5px] text-neutral-400 font-medium">数据总量:</span>
                                <span className="text-[16px] font-extrabold text-neutral-900 font-mono tabular-nums">
                                  {scheme.totalData.toLocaleString()}
                                </span>
                                <span className="text-[11px] text-neutral-400">条</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 font-mono tabular-nums">
                                <Clock className="w-3 h-3 text-neutral-400 shrink-0" />
                                <span className="truncate">
                                  {(scheme.startTime || scheme.createdAt || '2026-11-01 00:00').slice(0, 16)} ~ {(scheme.endTime || '至今').slice(0, 16)}
                                </span>
                              </div>
                            </div>

                            {/* 第 4 行：左下纯文字话题类型（区分于右侧按钮），右下编辑/删除 */}
                            <div
                              className="flex items-center justify-between pt-1 border-t border-neutral-100"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5 text-[11.5px] text-neutral-500 font-medium select-none">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    scheme.type === '专家汇总'
                                      ? 'bg-blue-500'
                                      : scheme.type === 'AI分析'
                                        ? 'bg-purple-500'
                                        : 'bg-[#b3771c]'
                                  }`}
                                />
                                <span>{scheme.type}</span>
                              </div>

                              {/* Prominent, comfortable Edit and Delete Buttons */}
                              <div className="flex items-center gap-2">
                                {/* Edit Topic Button */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingTopicScheme(scheme);
                                    setIsTopicFormOpen(true);
                                  }}
                                  className="h-8 px-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 border border-neutral-200/60 shadow-2xs"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-blue-600" />
                                  <span>编辑</span>
                                </button>

                                {/* Delete Topic Button */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmDeleteScheme(scheme);
                                  }}
                                  className="h-8 px-3 rounded-xl bg-transparent text-neutral-500 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 border border-neutral-200 hover:text-red-600 hover:border-red-200 hover:bg-red-50/60"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>删除</span>
                                </button>
                              </div>
                            </div>

                          </div>
                        );
                      })
                    )}
                  </div>

                </div>
              );
            })()}

            {/* ========= SCREEN 3: 实时监测 (Schemes List) ========= */}
            {activeTab === '实时监测' && (
              <div className="p-4 space-y-3.5">
                {MOCK_TASKS.map((task) => {
                  const visibilityBadgeClass =
                    task.visibility === '全员可见'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                      : task.visibility === '指定人员可见'
                      ? 'bg-[#fdf6e6] text-[#94600f] border-[#f2d9a3]'
                      : 'bg-[#faf6ec] text-[#6d5f48] border-[#eadfc8]';

                  return (
                    <div 
                      key={task.id}
                      id={`task-card-${task.id}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${task.title}，${task.type}，方案数据量 ${task.totalData}，${task.status}，打开监测方案`}
                      onClick={() => {
                        setDailyDrillDown(null);
                        setSelectedTask(task);
                        setTaskSubTab('全部信息');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDailyDrillDown(null);
                          setSelectedTask(task);
                          setTaskSubTab('全部信息');
                        }
                      }}
                      className="bg-[#fffdf8] rounded-[14px] p-4 border border-[#e8dcc2] shadow-[0_1px_3px_rgba(92,62,20,0.07)] flex flex-col gap-3 cursor-pointer hover:border-[#dca94b] active:bg-[#fdfaf2] transition-all focus-visible:border-[#b3771c]"
                    >
                      {/* Row 1: 方案名称 + 方案类型 */}
                      <div className="flex items-start justify-between gap-2.5">
                        <h3 className="text-[14.5px] font-bold text-[#2c2012] tracking-tight leading-snug flex-1 min-w-0">
                          {task.title}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#fdf6e6] text-[#94600f] border border-[#f2d9a3] shrink-0 select-none">
                          {task.type === '定向方案' ? (
                            <Target className="w-3 h-3 text-[#94600f]" />
                          ) : task.type === '关键词监测方案' ? (
                            <Search className="w-3 h-3 text-[#94600f]" />
                          ) : task.type === '精准方案' ? (
                            <Crosshair className="w-3 h-3 text-[#94600f]" />
                          ) : (
                            <MapPin className="w-3 h-3 text-[#94600f]" />
                          )}
                          {task.type}
                        </span>
                      </div>

                      {/* Row 2: 方案数据量 + 创建时间 + 可见范围 */}
                      <div className="pt-2.5 border-t border-[#f3ecda] flex items-center justify-between gap-2 text-xs text-[#8c7d63] flex-wrap">
                        <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                          <span className="font-medium">
                            方案数据量 <strong className="text-[#2c2012] font-bold tabular-nums ml-1">{task.totalData.toLocaleString()}</strong>
                          </span>
                          {task.createdAt && (
                            <>
                              <span className="text-[#eadfc8]">|</span>
                              <span className="inline-flex items-center gap-1 select-none">
                                <Clock className="w-3.5 h-3.5 text-[#b3a488]" />
                                <span className="font-medium">
                                  创建时间 <strong className="text-[#52452f] font-bold tabular-nums ml-0.5">{task.createdAt}</strong>
                                </span>
                              </span>
                            </>
                          )}
                        </div>

                        <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md border shrink-0 select-none ${visibilityBadgeClass}`}>
                          {task.visibility}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}


        </div> {/* End of SCROLLABLE CONTENT BODY */}

        {/* Global Listening sound notification badge overlay (Screenshot 11) */}
        {globalPlayingAlertId && (
          <div 
            onClick={() => {
              const currentAlert = MOCK_ALERTS.find(a => a.id === globalPlayingAlertId) || null;
              setSelectedAlert(currentAlert);
              setIsDetailOpen(true);
            }}
            className="absolute bottom-20 left-4 right-4 bg-[#b3771c] hover:bg-[#8f5d12] text-white p-3 rounded-2xl shadow-xl z-30 flex items-center justify-between border border-amber-600/30 cursor-pointer animate-bounce"
          >
            <div className="flex items-center gap-2.5 max-w-[80%] font-semibold">
              <span className="p-1.5 rounded-full bg-white/10 animate-spin">💿</span>
              <div className="text-xs truncate">
                正在听音频：{MOCK_ALERTS.find(a => a.id === globalPlayingAlertId)?.title}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] bg-black/30 px-1.5 py-0.5 rounded">00:00:14</span>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setGlobalPlayingAlertId(null);
                }}
                className="w-5 h-5 rounded-full bg-white text-red-900 font-bold flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>
          </div>
        )}



        {/* ================= VIRTUAL KEYBOARD GRAPHIC PANEL ================= */}
        <VirtualKeyboard 
          isOpen={isKeyboardOpen}
          onClose={() => setIsKeyboardOpen(false)}
          onKeyPress={(char) => {
            // 九宫格字母/功能键在真机上承担「输入拼音、筛候选」的作用，不直接上屏字符；
            // 原型里点这些键不做输入，真正上屏靠上方候选词，避免出现「点 ABC 冒出四个汉字」的失真。
            const t9Keys = [
              '选拼音', '123', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO',
              'PQRS', 'TUV', 'WXYZ', '#@¥', ',.?!', '^^',
            ];
            if (t9Keys.includes(char)) return;
            if (char === ' ') {
              setSearchQuery(prev => prev + ' ');
            } else {
              setSearchQuery(prev => prev + char);
            }
          }}
          onDelete={() => {
            setSearchQuery(prev => prev.slice(0, -1));
          }}
          onSend={() => {
            // 点「搜索」= 本次输入结束：收起键盘并释放焦点，搜索框回到未激活态
            setIsKeyboardOpen(false);
            (document.activeElement as HTMLElement | null)?.blur?.();
          }}
          inputValue={searchQuery}
        />

        {/* ================= BOTTOM TAB BAR (2 PRIMARY TABS · 60px 单层) ================= */}
        {/* 进入模块详情页后不渲染底部主导航，返回列表自然恢复 */}
        {!isImmersiveDetail && (
        <nav
          aria-label="主导航"
          aria-hidden={isKeyboardOpen || isDetailOpen || isPropagationDetailOpen ? true : undefined}
          className="absolute bottom-0 inset-x-0 h-[60px] bg-white border-t border-neutral-150 flex items-stretch justify-around px-1 select-none z-30 shadow-[0_-2px_10px_rgba(44,32,18,0.06)] shrink-0"
        >
          {([
            { id: '实时监测', label: '实时监测', Icon: TrendingUp },
            { id: '传播分析', label: '话题汇总', Icon: Share2 },
          ] as const).map(({ id, label, Icon }) => {
            const isActive = activeTab === id && !selectedTask;
            return (
              <button
                key={id}
                id={`nav-tab-${id}`}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setDailyDrillDown(null);
                  setSelectedTask(null);
                  setActiveTab(id);
                }}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 tap-44 transition-colors cursor-pointer ${
                  isActive ? 'text-[#94600f]' : 'text-neutral-500'
                }`}
              >
                {/* 选中态：金 tint 胶囊底（形状+颜色双线索，色弱可辨） */}
                <span
                  className={`w-10 h-[22px] rounded-full flex items-center justify-center transition-colors ${
                    isActive ? 'bg-[#f9ecd0]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[19px] h-[19px] stroke-[2.1]" />
                </span>
                <span className="text-[10.5px] font-bold leading-none tracking-tight">{label}</span>
              </button>
            );
          })}
        </nav>
        )}

      </div>

      {/* ================= FLOATING / SLIDE BOTTOM SHEETS ================= */}

      {/* 0. Metric Drill-Down Bottom Sheet (80% -> 100% -> 80% -> Close) */}
      <MetricDrillDownSheet
        drillDown={dailyDrillDown}
        onClose={() => setDailyDrillDown(null)}
        alerts={activeAlerts}
        onOpenArticleDetail={(item) => {
          setSelectedAlert(item);
          setIsDetailOpen(true);
        }}
        playingId={globalPlayingAlertId}
        onPlayAudio={handleTogglePlay}
        copiedId={copiedId}
        onCopyText={handleCopyText}
        renderHighlightedTitle={renderHighlightedTitle}
        showFilterBar={false}
      />
      
      {/* 1. Detail Information Overlay Drawer (80% 底部升起半屏抽屉) */}
      <AnimatePresence>
        {isDetailOpen && (
          <DetailSheet 
            isOpen={isDetailOpen} 
            onClose={() => {
              setIsDetailOpen(false);
              setSelectedAlert(null);
            }} 
            item={selectedAlert}
            onDeleteItem={handleDeleteAlertItem}
            onAiAnalyze={(art) => {
              setIsDetailOpen(false);
              setSelectedAlert(null);
              setAiAnalyzeConfirmAlert(art);
            }}
            onRedirectToPropagation={(schemeId) => {
              setSelectedTask(null);
              setActiveTab('传播分析');
              if (schemeId) {
                const foundScheme = propagationSchemes.find((s) => s.id === schemeId);
                if (foundScheme) {
                  setSelectedPropagationScheme(foundScheme);
                  setIsPropagationDetailOpen(true);
                }
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* 2. Switch Scheme Dialog Wheel Picker */}
      <SwitchSchemeSheet 
        isOpen={isSchemeSheetOpen}
        onClose={() => setIsSchemeSheetOpen(false)}
        selectedSchemeId={activeSchemeId}
        onSelectScheme={(id) => {
          setActiveSchemeId(id);
          const chosenScheme = SCHEMES.find((s) => s.id === id);
          if (chosenScheme && selectedTask) {
            const matchedTask = MOCK_TASKS.find((t) => t.title === chosenScheme.name || t.id === id);
            if (matchedTask) {
              setSelectedTask(matchedTask);
            } else {
              setSelectedTask({
                ...selectedTask,
                title: chosenScheme.name,
                features: chosenScheme.features,
              });
            }
          }
        }}
      />

      {/* 2b. Scheme Plug & Play Configuration Drawer */}
      <AnimatePresence>
        {isPlugConfigOpen && (
          <SchemePlugConfigDrawer
            isOpen={isPlugConfigOpen}
            onClose={() => {
              setIsPlugConfigOpen(false);
              setPlugConfigTargetScheme(null);
            }}
            schemeTitle={plugConfigTargetScheme?.title || currentSchemeName}
            config={getSchemeFeatures(
              plugConfigTargetScheme?.id || selectedTask?.id || activeSchemeId,
              selectedTask?.features || SCHEMES.find(s => s.id === activeSchemeId)?.features
            )}
            onSaveConfig={(newCfg) => {
              const targetId = plugConfigTargetScheme?.id || selectedTask?.id || activeSchemeId;
              handleSaveSchemeFeatures(targetId, newCfg);
            }}
          />
        )}
      </AnimatePresence>

      {/* 3. Advanced Filter Bottom Sheet */}
      <AnimatePresence>
        {isFilterSheetOpen && (
          <FilterSheet
            isOpen={isFilterSheetOpen}
            onClose={() => setIsFilterSheetOpen(false)}
            filters={feedFilters}
            schemeType={selectedTask?.type ?? null}
            onApply={(next) => {
              setFeedFilters(next);
              setToastMessage('筛选条件已更新');
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isPropagationDetailOpen && (
          <PropagationAnalysisDetail 
            isOpen={isPropagationDetailOpen}
            onClose={() => {
              setIsPropagationDetailOpen(false);
              setSelectedPropagationScheme(null);
            }}
            scheme={selectedPropagationScheme}
            onConvertToHub={(schemeId) => {
              setPropagationSchemes((prev) =>
                prev.map((s) => (s.id === schemeId ? { ...s, type: '自建汇总' } : s))
              );
              setSelectedPropagationScheme((prev) =>
                prev && prev.id === schemeId ? { ...prev, type: '自建汇总' } : prev
              );
            }}
          />
        )}
      </AnimatePresence>

      {/* 监测信息发起 AI 分析引导提示弹窗（移动端半屏/居中弹窗规范） */}
      <AnimatePresence>
        {aiAnalyzeConfirmAlert && (
          <div className="absolute inset-0 z-55 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAiAnalyzeConfirmAlert(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="relative z-10 w-full bg-white rounded-t-3xl sm:rounded-2xl p-5 pb-7 shadow-2xl space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-[#fbf1dc] border border-[#f2d9a3] text-[#94600f] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <span className="text-[15px] font-black text-neutral-900">AI分析</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAiAnalyzeConfirmAlert(null)}
                  className="tap-44 w-7 h-7 rounded-full bg-neutral-100 text-neutral-500 flex items-center justify-center cursor-pointer"
                  aria-label="关闭提示"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[13.5px] font-medium text-neutral-800 leading-relaxed">
                可对当前的数据建立AI分析，统计查看相关事件热度。
              </p>
              <div className="rounded-xl bg-[#faf6ec] border border-[#efe6d4] p-3 space-y-1">
                <div className="text-[11px] text-[#8c7d63] font-medium truncate">
                  {aiAnalyzeConfirmAlert.source || '全网来源'} · {aiAnalyzeConfirmAlert.time}
                </div>
                <div className="text-[12.5px] font-bold text-neutral-900 line-clamp-2">
                  {aiAnalyzeConfirmAlert.title}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setAiAnalyzeConfirmAlert(null)}
                  className="h-10 rounded-full border border-neutral-200 bg-white text-neutral-700 text-[13.5px] font-bold active:scale-[0.98] transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = aiAnalyzeConfirmAlert;
                    setAiAnalyzeConfirmAlert(null);
                    setAiAnalyzeLoadingAlert(target);
                  }}
                  className="h-10 rounded-full bg-[#593E1A] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>开始分析</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3 步 AI 提取加载动画弹窗（移动端） */}
      <AnimatePresence>
        {aiAnalyzeLoadingAlert && (
          <div className="absolute inset-0 z-[60] flex items-center justify-center p-5">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="relative z-10 w-full max-w-[320px] bg-white rounded-2xl p-5 shadow-2xl flex flex-col items-center text-center gap-3.5"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#fbf1dc] border border-[#f2d9a3] flex items-center justify-center text-[#94600f]">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div className="text-[14.5px] font-black text-neutral-900">
                AI 正在智能提取分析规则
              </div>
              <div className="w-full space-y-2 text-left bg-[#faf6ec] border border-[#efe6d4] rounded-xl p-3">
                {[
                  '正在解析事件内容...',
                  '正在提取话题名称与关键词组...',
                  '正在推导开始与结束时间...',
                ].map((label, idx) => {
                  const done = idx < aiLoadingStepIdx;
                  const active = idx === aiLoadingStepIdx;
                  return (
                    <div
                      key={label}
                      className={`flex items-center gap-2 text-[11.5px] ${
                        done
                          ? 'text-emerald-700 font-semibold'
                          : active
                            ? 'text-[#593E1A] font-bold'
                            : 'text-neutral-400'
                      }`}
                    >
                      {done ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : active ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#b3771c] shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-neutral-300 shrink-0 inline-block" />
                      )}
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Topic Scheme Create & Edit 80% Height Bottom Sheet Drawer */}
      <TopicSchemeFormSheet
        isOpen={isTopicFormOpen}
        onClose={() => {
          setIsTopicFormOpen(false);
          setEditingTopicScheme(null);
          setAiAnalyzeSourceAlert(null);
        }}
        editingScheme={editingTopicScheme}
        sourceAlert={aiAnalyzeSourceAlert}
        hideAiInput={Boolean(aiAnalyzeSourceAlert)}
        hidePreview={Boolean(aiAnalyzeSourceAlert)}
        submitLabelOverride={aiAnalyzeSourceAlert ? '开始分析' : undefined}
        onSaveScheme={handleSaveTopicScheme}
      />

      {/* Topic Scheme Card More Actions Bottom Sheet (No redundant cancel button; closes on backdrop click) */}
      <AnimatePresence>
        {actionMenuScheme && (
          <div className="absolute inset-0 bg-black/50 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0"
              onClick={() => setActionMenuScheme(null)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="bg-white rounded-t-3xl p-5 pb-8 border-t border-neutral-100 shadow-2xl relative z-10 space-y-3"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  <div className="w-1.5 h-4 bg-[#b3771c] rounded-full shrink-0" />
                  <span className="text-[14px] font-extrabold text-neutral-900 truncate">
                    {actionMenuScheme.name}
                  </span>
                </div>
                <button
                  onClick={() => setActionMenuScheme(null)}
                  className="tap-44 w-7 h-7 rounded-full bg-neutral-100 text-neutral-500 flex items-center justify-center hover:bg-neutral-200 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 pt-1">
                {/* Action 1: 编辑话题 */}
                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenuScheme;
                    setActionMenuScheme(null);
                    setEditingTopicScheme(target);
                    setIsTopicFormOpen(true);
                  }}
                  className="w-full p-3 rounded-2xl bg-white border border-neutral-200 text-left flex items-center justify-between hover:bg-neutral-50 active:scale-[0.99] transition-all cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                      <Edit2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[13px] font-bold text-neutral-900">编辑话题配置</div>
                      <div className="text-[11px] text-neutral-400">修改话题名称、汇总类型及关键词规则</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                {/* Action 2: 切换运行状态 */}
                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenuScheme;
                    setActionMenuScheme(null);
                    handleToggleSchemeStatus(target.id);
                  }}
                  className="w-full p-3 rounded-2xl bg-white border border-neutral-200 text-left flex items-center justify-between hover:bg-neutral-50 active:scale-[0.99] transition-all cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      actionMenuScheme.status === '开启' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      <Power className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[13px] font-bold text-neutral-900">
                        {actionMenuScheme.status === '开启' ? '暂停话题监测' : '开启话题监测'}
                      </div>
                      <div className="text-[11px] text-neutral-400">
                        当前状态: {actionMenuScheme.status === '开启' ? '正在实时汇总中' : '已暂停'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                {/* Action 3: 删除话题 */}
                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenuScheme;
                    setActionMenuScheme(null);
                    setConfirmDeleteScheme(target);
                  }}
                  className="w-full p-3 rounded-2xl bg-red-50/60 border border-red-200/80 text-left flex items-center justify-between hover:bg-red-100/70 active:scale-[0.99] transition-all cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[13px] font-bold text-red-700">删除该话题</div>
                      <div className="text-[11px] text-red-500/80">移除此方案并停止后续所有抓取与分析</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Double-Check Modal */}
      <AnimatePresence>
        {confirmDeleteScheme && (
          <div className="absolute inset-0 bg-black/60 z-[60] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-2xl border border-neutral-100 space-y-4"
            >
              <div className="flex items-center gap-3 text-red-600">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h4 className="text-[15px] font-extrabold text-neutral-900 leading-tight">确认删除话题？</h4>
                  <p className="text-[11px] text-neutral-400 mt-0.5">此操作无法撤销</p>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/70 text-xs text-neutral-600 leading-relaxed">
                确认要删除话题 <span className="font-bold text-neutral-900">「{confirmDeleteScheme.name}」</span> 吗？方案删除后，相关聚合统计及追踪数据将被清除。
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteScheme(null)}
                  className="flex-1 py-2.5 rounded-xl border border-neutral-200 text-neutral-600 font-bold text-xs hover:bg-neutral-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteScheme}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white font-bold text-xs transition-all shadow-xs"
                >
                  确认删除
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Global Floating Toast Indicator */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status" aria-live="polite" className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-neutral-900/90 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg z-50 flex items-center gap-1.5 whitespace-nowrap"
          >
            <div aria-hidden="true" className={`w-4 h-4 rounded-full flex items-center justify-center text-[10.5px] font-bold ${toastMessage?.includes('失败') ? 'bg-rose-500 text-white' : 'bg-amber-500 text-neutral-900'}`}>{toastMessage?.includes('失败') ? '!' : '✓'}</div>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </PhoneContainer>
  );
}
