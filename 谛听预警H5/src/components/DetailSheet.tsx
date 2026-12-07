import {publicAsset} from '../utils/asset';
import React, { useState, useEffect, useRef } from 'react';
import { copyText } from '../utils/clipboard';
import {
  X,
  Play,
  Pause,
  Share2,
  Trash2,
  Info,
  Calendar,
  Download,
  RefreshCw,
  ExternalLink,
  Sparkles,
  FolderMinus,
  Tag,
  Check,
  Plus,
  Maximize2,
  ChevronRight,
  Lock,
  Heart,
  ClipboardList,
  Star,
  MoreHorizontal,
  Copy,
  Link2,
} from 'lucide-react';
import { MOCK_DETAIL_DATA, MOCK_ALERTS, ORG_MEMBERS, initialsAvatar } from '../data';
import { motion, AnimatePresence } from 'motion/react';
import { AlertItem, PlatformCategory, MediaLevel, MediaAttribute } from '../types';
import InstructionFlow from './InstructionFlow';
import { useEscapeClose, useDialogFocus } from '../utils/a11y';
import { hasOriginalLink, copyDigestOf, downloadMediaKind, downloadActionLabel, engagementOf, formatEngagement } from '../utils/feed';
import { commentsOf } from '../utils/comments';

type DetailAnchorTab = 'AI摘要' | '处置建议' | '截图' | '网页快照' | '相似信息';

interface SpeedDialActionItem {
  id: string;
  label: string;
  circleBgClass: string;
  icon: React.ReactNode;
  onClick: () => void;
  /** v3.64 圆环浮层专用：白色线性图标 + 渐变底色，无值则退回 icon */
  ringIcon?: React.ReactNode;
  ringGradient?: string;
}

const PRESET_BUSINESS_TAGS = [
  '重点关注',
  '待核实',
  '涉敏风险',
  '已转办',
  '民生诉求',
  '不实谣言',
  '正面典型',
  '持续跟进',
];

const PUSH_CHANNEL_OPTIONS = ['站内预警', '政务微信群', '短信简报'] as const;

// Session-persistent tag map per alert item ID
const PERSISTED_ITEM_TAGS = new Map<string, string[]>();

interface DetailSheetProps {
  isOpen: boolean;
  onClose: () => void;
  item?: AlertItem | null;
  onRedirectToPropagation?: (schemeId?: string) => void;
  isStoredInRepo?: boolean;
  sourceRepoId?: string | null;
  onOpenRepoDrawer?: (item: AlertItem) => void;
  onRemoveFromSourceRepo?: (itemId: string, repoId: string) => void;
  onOpenMigrateDrawer?: (item: AlertItem, sourceRepoId: string) => void;
  onDeleteItem?: (itemId: string) => void;
  /** 评论区（v3.47）：话题「全部信息」的详情页在底部展示评论，其他入口不传则不渲染 */
  showComments?: boolean;
  /**
   * 隐藏「相似信息」（v3.48）：话题「全部信息」入口专用。
   * 话题的全部信息是「命中该话题」的闭集，而相似信息是在全库按标题近似匹配，
   * 会出现「相似但不在话题内」的越界条目 —— 从话题口径看属于 bug，因此该入口不展示。
   * 预警 / 实时监测 / 资料库等无话题边界的入口不传，保留原有相似信息。
   */
  hideSimilar?: boolean;
  /** 实时监测详情页传入：在「展开操作」中展示「AI分析」，点击走引导 -> 3步加载 -> 精简规则配置弹窗 */
  onAiAnalyze?: (item: AlertItem) => void;
}

export default function DetailSheet({
  isOpen,
  onClose,
  item,
  onRedirectToPropagation,
  isStoredInRepo = false,
  sourceRepoId = null,
  onOpenRepoDrawer,
  onRemoveFromSourceRepo,
  onOpenMigrateDrawer,
  onDeleteItem,
  showComments = true,
  hideSimilar = false,
  onAiAnalyze,
}: DetailSheetProps) {
  /** 无障碍：Esc 关闭 + 焦点管理 */
  useEscapeClose(onClose, isOpen);
  const dialogRef = useDialogFocus(isOpen);
  // Support switching to a similar article inside the detail sheet seamlessly
  const [overrideItem, setOverrideItem] = useState<AlertItem | null>(null);
  const currentItem = overrideItem || item;

  /** 评论按信息 id 稳定派生：同一条信息每次打开都是同一批评论 */
  const comments = React.useMemo(
    () => (showComments && currentItem ? commentsOf(currentItem.id, currentItem.time) : []),
    [showComments, currentItem],
  );

  /**
   * v3.70：互动数据四件套（阅读 / 转发 / 评论 / 点赞）。
   * 与列表卡片共用 engagementOf，同一条信息在列表和详情页的数字必须一模一样；
   * 平台没回传的项（值为 0）不渲染，四项全缺（广播）时整条数据条隐藏。
   */
  const engagement = React.useMemo(
    () => (currentItem ? engagementOf(currentItem) : null),
    [currentItem],
  );
  const engagementMetrics = React.useMemo(() => {
    if (!engagement) return [] as { key: string; label: string; value: number }[];
    return [
      { key: 'reads', label: '阅读', value: engagement.reads },
      { key: 'forwards', label: '转发', value: engagement.forwards },
      { key: 'comments', label: '评论', value: engagement.comments },
      { key: 'likes', label: '点赞', value: engagement.likes },
    ].filter((m) => m.value > 0);
  }, [engagement]);

  const [activeTab, setActiveTab] = useState<DetailAnchorTab>('AI摘要');
  const [confirmRemoveFromRepo, setConfirmRemoveFromRepo] = useState(false);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(false);

  // v3.72：AI 摘要 / 处置建议 / 截图默认就位，进详情页即完整呈现；
  // 「展开操作」里的三枚按钮语义改为「重新生成」，不再承担首次生成。
  const [hasAiSummary, setHasAiSummary] = useState(true);
  const [isFetchingSummary, setIsFetchingSummary] = useState(false);
  const [hasDisposal, setHasDisposal] = useState(true);
  const [isFetchingDisposal, setIsFetchingDisposal] = useState(false);
  const [hasScreenshot, setHasScreenshot] = useState(true);
  const [isFetchingScreenshot, setIsFetchingScreenshot] = useState(false);
  const [isScreenshotLightboxOpen, setIsScreenshotLightboxOpen] = useState(false);

  // v3.63 方案 A：C 弧 FAB 与主开关整块下线，改为底部常驻主操作条。
  // 这里只保留 setter，让 allDialActions 里 13 个 onClick 与 handleOpenTagDrawer
  // 零改动（调用它不再驱动任何 UI）；读取端已全部删除。
  const [, setIsSpeedDialOpen] = useState(false);
  // v3.64「展开操作」改为右侧双环浮层：中心「收起操作」+ 外圈操作钮
  const [isActionRingOpen, setIsActionRingOpen] = useState(false);

  // 环打开时 Esc 只收起浮层，不连带关闭整个详情页
  useEffect(() => {
    if (!isActionRingOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsActionRingOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isActionRingOpen]);
  const [isPushSheetOpen, setIsPushSheetOpen] = useState(false);
  const [isTagSheetOpen, setIsTagSheetOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isInstructionFlowOpen, setIsInstructionFlowOpen] = useState(false);
  const [commentsExpanded, setCommentsExpanded] = useState(false);

  // Push drawer states
  const [pushChannels, setPushChannels] = useState<string[]>([
    '站内预警',
    '政务微信群',
  ]);
  const [pushMemberIds, setPushMemberIds] = useState<string[]>([
    'mem-1',
    'mem-3',
  ]);
  const [pushNote, setPushNote] = useState('');

  // Tag management drawer states
  const [itemTags, setItemTags] = useState<string[]>([]);
  const [tempTags, setTempTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');

  // Propagation Analysis State
  const [propagationStep, setPropagationStep] = useState<'intro' | 'config' | 'analyzing' | 'success' | 'failure' | null>(null);
  const [selectedDate, setSelectedDate] = useState('2026-03-13');
  const [hasFailedOnce, setHasFailedOnce] = useState(false);
  const [earliestTime, setEarliestTime] = useState('2026-03-15 15:24:16');
  const [isCustomCalendarOpen, setIsCustomCalendarOpen] = useState(false);
  const [pickerMonth, setPickerMonth] = useState<'02' | '03'>('03');

  // Video Download Feature States
  const [downloadStep, setDownloadStep] = useState<'downloading' | 'success' | 'failed' | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadErrorType, setDownloadErrorType] = useState<'network' | 'permission'>('network');
  const [hasDownloadFailedOnce, setHasDownloadFailedOnce] = useState(false);
  const [isWeChatShareOpen, setIsWeChatShareOpen] = useState(false);
  const downloadTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Media Playback simulation
  const [isMediaPlaying, setIsMediaPlaying] = useState(false);
  const [mediaSeconds, setMediaSeconds] = useState(14);
  const mediaIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // v3.72：标题块 ref + 标题缩略显示状态（标题滚出视口后在工具条淡入缩略）
  const titleBlockRef = useRef<HTMLDivElement>(null);
  const [showCompactTitle, setShowCompactTitle] = useState(false);

  // Scroll anchor Refs (5 anchors)
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const videoAudioRef = useRef<HTMLDivElement>(null);
  const aiSummaryRef = useRef<HTMLDivElement>(null);
  const disposalRef = useRef<HTMLDivElement>(null);
  const screenshotRef = useRef<HTMLDivElement>(null);
  const snapshotRef = useRef<HTMLDivElement>(null);
  const similarRef = useRef<HTMLDivElement>(null);
  const isScrollingRef = useRef(false);

  // Sheet drawer height & gesture states:
  // false = 80% default height, true = 100% full screen
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [dragDeltaY, setDragDeltaY] = useState(0);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const sheetDragRef = useRef<{
    pointerDown: boolean;
    engaged: boolean;
    fromHeader: boolean;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    initialScrollTop: number;
  }>({
    pointerDown: false,
    engaged: false,
    fromHeader: false,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    initialScrollTop: 0,
  });

  // Reset overrideItem whenever external item prop or open state changes
  useEffect(() => {
    setOverrideItem(null);
  }, [isOpen, item]);

  // Reset tab, drawers, and fetched states whenever currentItem changes or modal opens
  useEffect(() => {
    if (isOpen) {
      if (!overrideItem) {
        setSheetExpanded(false);
        setDragDeltaY(0);
        setIsDraggingSheet(false);
      }
      // v3.72：三块内容默认常驻，进详情即完整呈现；展开操作里改为「重新生成」。
      const initSummary = true;
      const initDisposal = true;
      const initScreenshot = true;

      setHasAiSummary(initSummary);
      setIsFetchingSummary(false);
      setHasDisposal(initDisposal);
      setIsFetchingDisposal(false);
      setHasScreenshot(initScreenshot);
      setIsFetchingScreenshot(false);
      setIsScreenshotLightboxOpen(false);

      // Load bound tags for this item
      const itemId = currentItem?.id || 'default-item';
      const savedTags =
        PERSISTED_ITEM_TAGS.get(itemId) ?? currentItem?.customTags ?? [];
      setItemTags(savedTags);
      setTempTags(savedTags);
      setCustomTagInput('');

      setIsMediaPlaying(false);
      setMediaSeconds(14);
      setConfirmDeleteItem(false);
      setIsSpeedDialOpen(false);
      setIsActionRingOpen(false);
      setIsPushSheetOpen(false);
      setIsTagSheetOpen(false);
      setIsInstructionFlowOpen(false);
      setPropagationStep(null);
      setSelectedDate('2026-03-13');
      setHasFailedOnce(false);
      setIsCustomCalendarOpen(false);

      // Determine initial highlighted anchor
      // v3.63 方案 A：三区块常驻（未生成时是占位卡 + 生成入口），默认落在正文第一项，
      // 不再默认跳到「网页快照」——否则吸顶锚点栏与正文顶部会对不上。
      if (initSummary) {
        setActiveTab('AI摘要');
      } else if (initDisposal) {
        setActiveTab('处置建议');
      } else if (initScreenshot) {
        setActiveTab('截图');
      } else {
        setActiveTab('AI摘要');
      }

      // Reset Video Download states
      setDownloadStep(null);
      setDownloadProgress(0);
      setHasDownloadFailedOnce(false);
      setIsWeChatShareOpen(false);
      if (downloadTimerRef.current) {
        clearInterval(downloadTimerRef.current);
      }

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      setShowCompactTitle(false);
    }
  }, [isOpen, currentItem, overrideItem]);

  // Global pointer move / up listeners for smooth drawer dragging & swipe detection
  useEffect(() => {
    if (!isOpen) return;

    const handleWindowPointerMove = (e: PointerEvent) => {
      const state = sheetDragRef.current;
      if (!state.pointerDown) return;

      const dy = e.clientY - state.startY;
      const now = performance.now();
      const dt = now - state.lastTime;
      if (dt > 0) {
        const instantVel = (e.clientY - state.lastY) / dt; // px/ms, >0 is downward
        state.velocityY = state.velocityY * 0.35 + instantVel * 0.65;
        state.lastY = e.clientY;
        state.lastTime = now;
      }

      if (!state.engaged) {
        if (Math.abs(dy) < 6) return;

        if (state.fromHeader) {
          state.engaged = true;
          setIsDraggingSheet(true);
        } else {
          const currentScrollTop = scrollContainerRef.current?.scrollTop ?? 0;
          // Dragging up when at 80% expands to full screen
          const canExpandFromBody = !sheetExpanded && dy < -8 && state.initialScrollTop <= 5;
          // Dragging down when scroll is at top shrinks to 80% or closes
          const canPullDownFromBody = dy > 8 && currentScrollTop <= 2 && state.initialScrollTop <= 2;

          if (canExpandFromBody || canPullDownFromBody) {
            state.engaged = true;
            setIsDraggingSheet(true);
          } else {
            // Let normal content scrolling proceed
            state.pointerDown = false;
            return;
          }
        }
      }

      if (state.engaged) {
        setDragDeltaY(dy);
      }
    };

    const finishDrag = () => {
      const state = sheetDragRef.current;
      if (!state.pointerDown) return;
      const wasEngaged = state.engaged;
      const dy = state.lastY - state.startY;
      const vy = state.velocityY;

      state.pointerDown = false;
      state.engaged = false;
      setIsDraggingSheet(false);
      setDragDeltaY(0);

      if (!wasEngaged) return;

      // 1. 向上拖动：手往上一拖，拖到全屏 (100%)
      if (dy < -28 || vy < -0.35) {
        setSheetExpanded(true);
        return;
      }

      // 2. 向下拖动 & 用力下滑
      if (dy > 28 || vy > 0.35) {
        // 判断是否为“用力下滑”（速度快或下滑距离大）：直接关闭详情页返回上个页面
        const isForcefulSwipe =
          vy > 0.68 ||
          dy > 165 ||
          (!sheetExpanded && (dy > 75 || vy > 0.42));

        if (isForcefulSwipe) {
          onClose();
        } else if (sheetExpanded) {
          // 在全屏状态下普通向下拖动：回到 80% 的区域
          setSheetExpanded(false);
        }
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [isOpen, sheetExpanded, onClose]);

  const handleSheetPointerDown = (e: React.PointerEvent, fromHeader: boolean) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea')) {
      return;
    }
    sheetDragRef.current = {
      pointerDown: true,
      engaged: false,
      fromHeader,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
      initialScrollTop: scrollContainerRef.current?.scrollTop ?? 0,
    };
  };

  // Auto handle toast timer
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 1500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Synchronize internal picker active month with the currently selectedDate when calendar is opened
  useEffect(() => {
    if (isCustomCalendarOpen) {
      const monthPart = selectedDate.substring(5, 7);
      if (monthPart === '02' || monthPart === '03') {
        setPickerMonth(monthPart);
      }
    }
  }, [isCustomCalendarOpen, selectedDate]);

  // Propagation Analysis flow simulated backend computation timer
  useEffect(() => {
    if (propagationStep !== 'analyzing') return;

    const timer = setTimeout(() => {
      if (!hasFailedOnce) {
        setHasFailedOnce(true);
        setPropagationStep('failure');
      } else {
        setPropagationStep('success');
      }
    }, 2200);

    return () => clearTimeout(timer);
  }, [propagationStep, hasFailedOnce]);

  // Media playback ticker
  useEffect(() => {
    if (isMediaPlaying) {
      mediaIntervalRef.current = setInterval(() => {
        setMediaSeconds((prev) => (prev >= 90 ? 0 : prev + 1));
      }, 1000);
    } else {
      if (mediaIntervalRef.current) {
        clearInterval(mediaIntervalRef.current);
      }
    }
    return () => {
      if (mediaIntervalRef.current) {
        clearInterval(mediaIntervalRef.current);
      }
    };
  }, [isMediaPlaying]);

  // Video download interval ticker cleanup on unmount
  useEffect(() => {
    return () => {
      if (downloadTimerRef.current) {
        clearInterval(downloadTimerRef.current);
      }
    };
  }, []);

  const startDownloadSimulation = (isRetry = false) => {
    if (downloadTimerRef.current) {
      clearInterval(downloadTimerRef.current);
    }
    setDownloadStep('downloading');
    setDownloadProgress(0);

    let currentProgress = 0;
    downloadTimerRef.current = setInterval(() => {
      currentProgress += Math.floor(Math.random() * 8) + 5;
      if (currentProgress >= 100) {
        currentProgress = 100;
        setDownloadProgress(100);
        if (downloadTimerRef.current) {
          clearInterval(downloadTimerRef.current);
        }
        
        if (!hasDownloadFailedOnce && !isRetry) {
          setHasDownloadFailedOnce(true);
          setDownloadErrorType(Math.random() > 0.5 ? 'network' : 'permission');
          setTimeout(() => {
            setDownloadStep('failed');
          }, 400);
        } else {
          setTimeout(() => {
            setDownloadStep('success');
            triggerToast('视频下载成功');
          }, 400);
        }
      } else {
        setDownloadProgress(currentProgress);
        if (!hasDownloadFailedOnce && !isRetry && currentProgress > 68 && currentProgress < 85) {
          if (downloadTimerRef.current) {
            clearInterval(downloadTimerRef.current);
          }
          setHasDownloadFailedOnce(true);
          setDownloadErrorType(Math.random() > 0.5 ? 'network' : 'permission');
          setTimeout(() => {
            setDownloadStep('failed');
          }, 400);
        }
      }
    }, 150);
  };

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const jumpToTime = (seconds: number) => {
    setMediaSeconds(seconds);
    setIsMediaPlaying(true);
    triggerToast(`媒体进度已跳转至 ${formatTime(seconds)}`);
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
  };

  const handleFetchSummary = () => {
    setIsFetchingSummary(true);
    setTimeout(() => {
      setIsFetchingSummary(false);
      setHasAiSummary(true);
      setActiveTab('AI摘要');
      setTimeout(() => scrollToSection('AI摘要'), 60);
    }, 750);
  };

  const handleFetchDisposal = () => {
    setIsFetchingDisposal(true);
    setTimeout(() => {
      setIsFetchingDisposal(false);
      setHasDisposal(true);
      setActiveTab('处置建议');
      setTimeout(() => scrollToSection('处置建议'), 60);
    }, 750);
  };

  const handleFetchScreenshot = () => {
    setIsFetchingScreenshot(true);
    setTimeout(() => {
      setIsFetchingScreenshot(false);
      setHasScreenshot(true);
      setActiveTab('截图');
      setTimeout(() => scrollToSection('截图'), 60);
    }, 800);
  };

  // Dynamically map properties based on currentItem or fallback to defaults
  const sentiment = currentItem ? currentItem.sentiment : '负';
  const sentimentLabel = currentItem
    ? currentItem.sentimentLabel
    : sentiment === '正'
    ? '正面'
    : sentiment === '中'
    ? '中性'
    : '负面';
  const source = currentItem ? currentItem.source : '抖音';
  const sourceType = currentItem ? currentItem.sourceType : 'weibo';
  const author = currentItem ? currentItem.author : '七七有话说';
  const authorAvatar =
    currentItem?.authorAvatar || initialsAvatar(author);
  const uid = currentItem ? currentItem.uid : 'DY_29847834';
  const publishTime =
    currentItem?.publishTime ||
    (currentItem ? currentItem.time : '2026-10-21 14:32:18');
  const originalUrl =
    currentItem?.originalUrl || 'https://www.douyin.com/video/742819304819203';
  const title = currentItem
    ? currentItem.title
    : '律师带空姐小三孕检偶遇原配！身份被扒更讽刺，吃软饭还敢这么狂';
  const highlightWords = currentItem
    ? currentItem.highlightedTitleWords
    : ['律师'];
  const imageLayout = currentItem ? currentItem.imageLayout : 'three-images';

  // Helper variables to classify media types
  // 形态只认 imageLayout（DESIGN §6.12.7）：来源大类是采集口径，不等于内容形态，
  // 用来源判断会给电视平台的文字稿凭空加「下载视频」。
  const mediaKind = downloadMediaKind(currentItem);
  const isVideo = mediaKind === 'video';
  const isAudio = mediaKind === 'audio';
  // 广播 / 电视没有对外原文网页：模板不写「原文链接」，详情页不显示「原文 ↗」
  const hasOriginal = hasOriginalLink(currentItem);
  const isNewspaper =
    imageLayout === 'newspaper-with-cover' ||
    imageLayout === 'newspaper-without-cover';
  const hasVisualMedia =
    isVideo ||
    isAudio ||
    isNewspaper ||
    (imageLayout !== 'plain-text' &&
      !!(currentItem?.images && currentItem.images.length > 0));

  // Derive standardized media taxonomy fields
  const platformCategory: PlatformCategory =
    currentItem?.platformCategory ||
    (sourceType === 'tv' || imageLayout === 'tv'
      ? '电视'
      : imageLayout === 'vertical-video'
      ? '短视频'
      : imageLayout === 'horizontal-video'
      ? '长视频'
      : source.includes('抖音') || source.includes('快手')
      ? '短视频'
      : source.includes('微博')
      ? '社交媒体'
      : 'APP');

  const mediaAttribute: MediaAttribute =
    currentItem?.mediaAttribute ||
    (sourceType === 'tv' || sourceType === 'newspaper'
      ? '新闻媒体'
      : '商业媒体');

  const mediaLevel: MediaLevel | undefined =
    mediaAttribute === '商业媒体'
      ? undefined
      : currentItem?.mediaLevel || '央级';

  // Compute genuinely matching cross-platform similar articles for Anchor 5 (相似信息)
  // If no matching articles exist, both the section and its top anchor stay hidden
  const similarArticles = React.useMemo(() => {
    const activeId = currentItem?.id;
    const keyTokens = highlightWords.filter((kw) => kw && kw.length >= 2);
    const seenSourceAuthor = new Set<string>([`${source}__${author}`]);
    const matched: AlertItem[] = [];

    for (const candidate of MOCK_ALERTS) {
      if (candidate.id === activeId) continue;
      const isRelated =
        (keyTokens.length > 0 &&
          keyTokens.some((kw) => candidate.title.includes(kw))) ||
        candidate.title.slice(0, 6) === title.slice(0, 6);
      if (!isRelated) continue;

      const dedupKey = `${candidate.source}__${candidate.author}`;
      if (seenSourceAuthor.has(dedupKey)) continue;
      seenSourceAuthor.add(dedupKey);
      matched.push(candidate);
      if (matched.length >= 4) break;
    }

    return matched;
  }, [currentItem?.id, highlightWords, title, source, author]);

  // Item-specific plain text AI Summary (根据具体信息展示一段文字)
  const aiSummaryText = React.useMemo(() => {
    if (currentItem?.aiSummary) return currentItem.aiSummary;
    if (title.includes('俞孔坚')) {
      return `监测到【${source}】账号“${author}”发布关于北京大学博雅特聘教授俞孔坚在巴西访问期间不幸遭遇意外遇难的信息。事件在风景园林及海绵城市规划学界引发高度关注，主流舆论以缅怀其学术成就为主，个别自媒体伴有不实揣测，整体传播范围以${platformCategory}为主并向多平台扩散。`;
    }
    if (title.includes('食堂外包')) {
      return `监测到【${source}】账号“${author}”发布《${title}》。内容聚焦北京市高级人民法院机关食堂及二审区食堂外包服务公开招标，重点涉及食品安全全链路溯源、后勤人员健康审查及严禁二次转包等合规条款，当前舆论整体平稳，属常规政务公开信息。`;
    }
    if (title.includes('献血')) {
      return `监测到【${source}】账号“${author}”发布《${title}》。内容围绕首都成分献血公益宣传与志愿者招募服务公开招标展开，旨在提升高校及企事业单位成分献血宣传覆盖率与应急保障能力，舆论倾向积极正面。`;
    }
    return `监测到【${source}】账号“${author}”（ID: ${uid}）发布《${title}》。内容反映上海一家妇婴医院停车场发生的家庭情感纠纷现场视频，涉事人员职业身份被网民关联爆料并经多账号剪辑传播，引发关于个人私德与职业形象的广泛讨论，存在一定群体标签化与个人隐私泄露风险。`;
  }, [currentItem, title, source, author, uid, platformCategory]);

  // Item-specific plain text Disposal Advice (根据具体信息展示一段文字)
  const disposalAdviceText = React.useMemo(() => {
    if (currentItem?.disposalAdvice) return currentItem.disposalAdvice;
    if (title.includes('俞孔坚')) {
      return `建议迅速对接校方与涉外核实渠道发布权威通告，挤压【${source}】等平台不实猜测与阴谋论传播空间；同时加强对“${author}”等首发及高赞账号评论区的情感监测，梳理逝者生平代表成果与正面报道矩阵，引导网民客观缅怀学者贡献。`;
    }
    if (title.includes('食堂外包')) {
      return `建议针对【${source}】平台由“${author}”发布的招标流转信息，同步做好采购预算及评审标准说明备查；突出宣传本次招标中“全产业链可溯源、严禁二次转包”的食品安全高标准要求，持续监测跟帖评论，防范个别自媒体对机关后勤采购进行断章取义。`;
    }
    if (title.includes('献血')) {
      return `建议依托【${source}】（${platformCategory}）传播矩阵，联动主流媒体转发成分献血科普内容；针对“${author}”发布的招募服务招标信息，主动公开第三方宣教考核指标，并联动高校及企事业单位团委社群共同提升正面公益互动声量。`;
    }
    return `建议重点追踪【${source}】账号“${author}”（ID: ${uid}）的传播链条，对涉及公民个人隐私曝光（人肉搜索）的违规内容及时固证并协调平台限流；同时防范个体家庭情感纠纷向特定职业群体泛化演变为标签化负面舆情，指导关联机构备好内部核查与客观回应口径。`;
  }, [currentItem, title, source, author, uid, platformCategory]);

  // Structuring modular transcript segments for high fidelity and perfect interactive callbacks
  interface TranscriptSegment {
    type: 'text' | 'keyword';
    text: string;
    timestampSeconds?: number;
    timestampLabel?: string;
  }

  const YuSegments: TranscriptSegment[] = [
    { type: 'text', text: '【重大舆情跟踪】北京大学博雅特聘教授' },
    { type: 'keyword', text: '俞孔坚', timestampSeconds: 15, timestampLabel: '00:15' },
    { type: 'text', text: '在外国开展学术访问行程期间，在巴西不幸发生了重大意外。目前，中国风景园林学界下午发布官方哀悼，' },
    { type: 'keyword', text: '不幸遇难', timestampSeconds: 48, timestampLabel: '00:48' },
    { type: 'text', text: '的消息已得到相关部门的核实证实。俞教授长期致力于' },
    { type: 'keyword', text: '海绵城市', timestampSeconds: 65, timestampLabel: '01:05' },
    { type: 'text', text: '学说的创立和生态文明实践。其曾经一手创办了' },
    { type: 'keyword', text: '北京大学', timestampSeconds: 84, timestampLabel: '01:24' },
    { type: 'text', text: '建筑与景观设计学院，在行业有着无可替代的影响力。各平台舆情热度攀升，亟待官方舆引支持。' }
  ];

  const DietSegments: TranscriptSegment[] = [
    { type: 'text', text: '【采购公告流转】本次采购关于' },
    { type: 'keyword', text: '北京市高级人民法院', timestampSeconds: 21, timestampLabel: '00:21' },
    { type: 'text', text: '机关食堂及二审区食堂外包服务项目。由于当前各界对社会化食堂后勤保障以及相关的' },
    { type: 'keyword', text: '食品安全' },
    { type: 'text', text: '指数提升了前所未有的门槛，该法院食堂向社会进行' },
    { type: 'keyword', text: '公开招标', timestampSeconds: 45, timestampLabel: '00:45' },
    { type: 'text', text: '程序。该采购项目对于投标主体的后勤人员健康档案、全产业链物料可溯安全提供了十分严苛的' },
    { type: 'keyword', text: '服务项目', timestampSeconds: 54, timestampLabel: '00:54' },
    { type: 'text', text: '规则，并禁止一切形式的隐瞒挂靠与二次转包行为。' }
  ];

  const BloodSegments: TranscriptSegment[] = [
    { type: 'text', text: '【公益通告动员】本公开项目就' },
    { type: 'keyword', text: '首都成分献血', timestampSeconds: 18, timestampLabel: '00:18' },
    { type: 'text', text: '宣传招募活动推进。为了进一步落实北京市公办血站对于血清成分与全血的统备应急存量，官方推进自媒体志愿者进行' },
    { type: 'keyword', text: '招募服务', timestampSeconds: 45, timestampLabel: '00:45' },
    { type: 'text', text: '，并公开委托第三方机构针对各大平台的宣教影响力及品牌覆盖层级开展' },
    { type: 'keyword', text: '公开招标', timestampSeconds: 65, timestampLabel: '01:05' },
    { type: 'text', text: '。以便保障各大学园区及企业单位的重点宣传覆盖。' }
  ];

  const DefaultSegments: TranscriptSegment[] = [
    { type: 'text', text: '【社会事件跟踪】网民通过' },
    { type: 'keyword', text: '刷抖音' },
    { type: 'text', text: '流媒体发布了关于上海市闵行区一家妇婴医院停车场发生的现实版原配撕扯情感戏码，随即涉事男子律师身份遭人搜寻爆料，爆出' },
    { type: 'keyword', text: '奇闻怪事' },
    { type: 'text', text: '。画面里该名涉事' },
    { type: 'keyword', text: '妙龄女子', timestampSeconds: 14, timestampLabel: '00:14' },
    { type: 'text', text: '身着' },
    { type: 'keyword', text: '短款连衣裙', timestampSeconds: 35, timestampLabel: '00:35' },
    { type: 'text', text: '，在做完孕检与原配巧合撞击，涉事各方在大街上公开发生激烈争吵冲突。原配怒骂其吃软饭，女方身份遭全网公开。引发了网民对于职业伦理教育与不良社会情感热点的广泛' },
    { type: 'keyword', text: '怪事', timestampSeconds: 62, timestampLabel: '01:02' },
    { type: 'text', text: '讨论。自媒体账号对该视频进行了过度的猎奇剪辑加工与大范围传播扩散。' }
  ];

  // Map segments based on the current active item title
  const activeSegments = React.useMemo(() => {
    if (title.includes('俞孔坚')) return YuSegments;
    if (title.includes('食堂外包')) return DietSegments;
    if (title.includes('献血')) return BloodSegments;
    return DefaultSegments;
  }, [title]);

  // Only show top anchors whose corresponding content section actually has data
  const hasSnapshotContent = Boolean(activeSegments.length > 0 || hasVisualMedia);
  // v3.48：话题入口下强制不展示相似信息（区块与锚点同步隐藏），避免越出话题边界
  const hasSimilarContent = !hideSimilar && similarArticles.length > 0;

  const visibleAnchors = React.useMemo<DetailAnchorTab[]>(() => {
    // v3.69：三区块改为「有内容才渲染」——未生成时整块不出现（连标题都没有），
    // 锚点也随 hasXxx 动态出现，不再有「尚未生成」的缺失态占位卡。
    const list: DetailAnchorTab[] = [];
    if (hasAiSummary) list.push('AI摘要');
    if (hasDisposal) list.push('处置建议');
    if (hasSnapshotContent) list.push('网页快照');
    if (hasScreenshot) list.push('截图');
    if (hasSimilarContent) list.push('相似信息');
    return list;
  }, [hasAiSummary, hasDisposal, hasScreenshot, hasSnapshotContent, hasSimilarContent]);

  // Keep activeTab always aligned with currently visible anchors
  useEffect(() => {
    if (visibleAnchors.length > 0 && !visibleAnchors.includes(activeTab)) {
      setActiveTab(visibleAnchors[0]);
    }
  }, [visibleAnchors, activeTab]);

  // Smoothly scroll container to any visible anchor section
  const scrollToSection = (tabName: DetailAnchorTab) => {
    setActiveTab(tabName);

    let targetRef: React.RefObject<HTMLDivElement | null>;
    if (tabName === 'AI摘要') {
      targetRef = aiSummaryRef;
    } else if (tabName === '处置建议') {
      targetRef = disposalRef;
    } else if (tabName === '截图') {
      targetRef = screenshotRef;
    } else if (tabName === '网页快照') {
      targetRef = snapshotRef;
    } else {
      targetRef = similarRef;
    }

    if (scrollContainerRef.current && targetRef.current) {
      const parent = scrollContainerRef.current;
      const child = targetRef.current;

      const parentRect = parent.getBoundingClientRect();
      const childRect = child.getBoundingClientRect();
      const targetScrollTop = parent.scrollTop + childRect.top - parentRect.top;

      isScrollingRef.current = true;
      // v3.72：锚点栏改为吸顶后，跳转需为它让出 ~48px，否则区块标题被遮住
      parent.scrollTo({
        top: Math.max(0, targetScrollTop - 48),
        behavior: 'smooth',
      });

      setTimeout(() => {
        isScrollingRef.current = false;
      }, 500);
    }
  };

  // Bidirectional Scroll-Spy across currently visible anchors
  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = () => {
      if (isScrollingRef.current) return;

      const scrollContainer = scrollContainerRef.current;
      if (!scrollContainer) return;

      const parentRect = scrollContainer.getBoundingClientRect();

      // v3.72：标题块滚出视口后，在固定工具条淡入缩略标题
      if (titleBlockRef.current) {
        const titleBottom = titleBlockRef.current.getBoundingClientRect().bottom;
        setShowCompactTitle(titleBottom < parentRect.top + 12);
      }

      const offsets: Array<{ tab: DetailAnchorTab; offset: number }> = [];

      // v3.63：三区块常驻（含未生成的占位卡），scroll-spy 不再按 hasXxx 过滤
      if (aiSummaryRef.current) {
        const rect = aiSummaryRef.current.getBoundingClientRect();
        offsets.push({
          tab: 'AI摘要',
          offset: scrollContainer.scrollTop + rect.top - parentRect.top,
        });
      }
      if (disposalRef.current) {
        const rect = disposalRef.current.getBoundingClientRect();
        offsets.push({
          tab: '处置建议',
          offset: scrollContainer.scrollTop + rect.top - parentRect.top,
        });
      }
      if (hasSnapshotContent && snapshotRef.current) {
        const rect = snapshotRef.current.getBoundingClientRect();
        offsets.push({
          tab: '网页快照',
          offset: scrollContainer.scrollTop + rect.top - parentRect.top,
        });
      }
      if (screenshotRef.current) {
        const rect = screenshotRef.current.getBoundingClientRect();
        offsets.push({
          tab: '截图',
          offset: scrollContainer.scrollTop + rect.top - parentRect.top,
        });
      }
      if (hasSimilarContent && similarRef.current) {
        const rect = similarRef.current.getBoundingClientRect();
        offsets.push({
          tab: '相似信息',
          offset: scrollContainer.scrollTop + rect.top - parentRect.top,
        });
      }

      if (offsets.length === 0) return;

      // v3.63：三区块常驻后首屏内容高度较大，挂载瞬间可能尚未完成布局，
      // 会被下面的「已滚到底」分支误判成最后一项。顶部位置直接锁第一项。
      if (scrollContainer.scrollTop <= 8) {
        setActiveTab(offsets[0].tab);
        return;
      }

      // If scrolled to the very bottom, highlight the last visible anchor
      if (
        scrollContainer.scrollHeight -
          (scrollContainer.scrollTop + scrollContainer.clientHeight) <=
        20
      ) {
        setActiveTab(offsets[offsets.length - 1].tab);
        return;
      }

      let matchedTab: DetailAnchorTab = offsets[0].tab;
      for (const edge of offsets) {
        if (scrollContainer.scrollTop >= edge.offset - 56) {
          matchedTab = edge.tab;
        }
      }
      setActiveTab(matchedTab);
    };

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll, { passive: true });
    }
    return () => {
      if (container) {
        container.removeEventListener('scroll', handleScroll);
      }
    };
  }, [
    isOpen,
    hasAiSummary,
    hasDisposal,
    hasScreenshot,
    hasSnapshotContent,
    hasSimilarContent,
  ]);

  // Action helpers for Copy, Copy Link, Tag Management, and Push
  const handleCopyContent = async () => {
    // 列表卡片与详情页共用同一份通报模板；电视 / 广播少「原文链接」一行
    const digest = currentItem
      ? copyDigestOf(currentItem)
      : `【${sentimentLabel}】${title}\n来源：${source}（${author}）\n时间：${publishTime}\n原文链接：${originalUrl}`;
    const ok = await copyText(digest);
    triggerToast(ok ? '已复制信息内容' : '复制失败，请长按选择文字');
  };

  const handleCopyLink = async () => {
    const ok = await copyText(originalUrl);
    triggerToast(ok ? '已复制原文链接' : '复制失败，请长按复制链接');
  };

  const handleOpenTagDrawer = () => {
    setTempTags([...itemTags]);
    setCustomTagInput('');
    setIsSpeedDialOpen(false);
    setIsTagSheetOpen(true);
  };

  const handleToggleTempTag = (tagLabel: string) => {
    setTempTags((prev) =>
      prev.includes(tagLabel)
        ? prev.filter((t) => t !== tagLabel)
        : [...prev, tagLabel]
    );
  };

  const handleAddCustomTag = () => {
    const val = customTagInput.trim();
    if (!val) return;
    if (!tempTags.includes(val)) {
      setTempTags((prev) => [...prev, val]);
    }
    setCustomTagInput('');
  };

  const handleSaveTags = () => {
    const itemId = currentItem?.id || 'default-item';
    PERSISTED_ITEM_TAGS.set(itemId, [...tempTags]);
    setItemTags([...tempTags]);
    setIsTagSheetOpen(false);
    triggerToast(
      tempTags.length > 0
        ? `已保存 ${tempTags.length} 个标签`
        : '已清空标签'
    );
  };

  const handleConfirmPush = () => {
    if (pushMemberIds.length === 0 || pushChannels.length === 0) return;
    setIsPushSheetOpen(false);
    setPushNote('');
    triggerToast(
      `已通过${pushChannels.join('、')}推送至 ${pushMemberIds.length} 人`
    );
  };

  if (!isOpen) return null;

  // Title highlighter helper
  const renderTitle = (titleText: string, highlightList: string[]) => {
    if (!highlightList || highlightList.length === 0) return titleText;
    try {
      const escaped = highlightList.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const pattern = new RegExp(`(${escaped.join('|')})`, 'g');
      const pieces = titleText.split(pattern);
      return pieces.map((piece, i) => 
        highlightList.includes(piece) ? (
          <span key={i} className="text-red-600 font-extrabold">{piece}</span>
        ) : (
          piece
        )
      );
    } catch {
      return titleText;
    }
  };

  // Render clean body paragraph with keyword highlights and optional media timestamp chips
  const renderTranscriptParagraph = (options?: { showTimestamps?: boolean }) => {
    return (
      <div className="text-[14px] text-neutral-800 leading-[1.75] text-left">
        <p className="indent-0">
          {activeSegments.map((seg, idx) => {
            if (seg.type === 'keyword') {
              return (
                <span key={idx} className="inline font-semibold">
                  <span className="text-[#d8432f] select-all font-bold">{seg.text}</span>
                  {options?.showTimestamps && seg.timestampSeconds !== undefined && (
                    <button
                      type="button"
                      onClick={() => jumpToTime(seg.timestampSeconds!)}
                      className="inline-flex items-center gap-[2px] mx-1 px-1.5 py-0.5 font-bold text-[#b3771c] bg-indigo-50 border border-indigo-150 hover:bg-indigo-100/80 active:scale-95 rounded text-[10.5px] transition-all cursor-pointer tabular-nums"
                    >
                      <span>{seg.timestampLabel || '00:00'}</span>
                    </button>
                  )}
                </span>
              );
            }
            return <span key={idx} className="text-neutral-700">{seg.text}</span>;
          })}
        </p>
      </div>
    );
  };

  // Modern video player container
  const renderVideoPlayer = () => {
    const imageUrl = (currentItem && currentItem.images && currentItem.images.length > 0) 
      ? currentItem.images[0] 
      : publicAsset('/mock/city-night.jpg');
    return (
      <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-800 select-none shadow-md group shrink-0">
        <img 
          src={imageUrl} 
          alt="" 
          className={`w-full h-full object-cover transition-all duration-300 ${
            isMediaPlaying ? 'brightness-90 filter hue-rotate-1' : 'brightness-75 blur-xs'
          }`} 
        />
        
        {/* Audio active sound spectrum bars overlay */}
        {isMediaPlaying && (
          <div className="absolute top-3 right-3 flex items-end gap-[1.5px] h-3.5 bg-black/55 px-1.5 py-0.5 rounded backdrop-blur-xs select-none">
            <div className="w-[1px] bg-red-500 animate-[bounce_800ms_ease-in-out_infinite]" style={{ height: '70%', animationDelay: '0.1s' }} />
            <div className="w-[1px] bg-red-500 animate-[bounce_1000ms_ease-in-out_infinite]" style={{ height: '40%', animationDelay: '0.3s' }} />
            <div className="w-[1px] bg-red-500 animate-[bounce_1200ms_ease-in-out_infinite]" style={{ height: '90%', animationDelay: '0.5s' }} />
            <div className="w-[1px] bg-red-500 animate-[bounce_900ms_ease-in-out_infinite]" style={{ height: '50%', animationDelay: '0.2s' }} />
          </div>
        )}

        {/* Play/Pause center big button */}
        <div className="absolute inset-0 flex items-center justify-center bg-transparent group-hover:bg-black/15 transition-all">
          <button 
            type="button"
            onClick={() => setIsMediaPlaying(!isMediaPlaying)}
            className="w-12 h-12 rounded-full bg-white/95 backdrop-blur-xs flex items-center justify-center text-neutral-900 active:scale-90 transition-all duration-200 shadow-xl border border-white/20 hover:bg-neutral-50"
          >
            {isMediaPlaying ? (
              <Pause className="w-4.5 h-4.5 fill-current text-neutral-850" />
            ) : (
              <Play className="w-4.5 h-4.5 fill-current text-neutral-850 translate-x-0.5" />
            )}
          </button>
        </div>

        {/* Video tags watermarks */}
        <div className="absolute top-3 left-3 bg-[#d8432f] text-[8.5px] font-black tracking-widest text-white px-1.5 py-0.5 rounded shadow-sm select-none">
          {sourceType === 'tv' ? 'CCTV 直播抓轨' : 'AI 监控解码频段'}
        </div>

        {/* Controls progress bar */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 flex flex-col gap-1.5">
          <div className="relative flex items-center cursor-pointer select-none">
            <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden">
              <div 
                className="h-full bg-red-500 rounded-full" 
                style={{ width: `${(mediaSeconds / 90) * 100}%` }}
              />
            </div>
            <div 
              className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white rounded-full shadow border border-red-500"
              style={{ left: `calc(${(mediaSeconds / 90) * 100}% - 5px)` }}
            />
          </div>

          <div className="flex items-center justify-between text-white text-[9.5px] select-none">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-neutral-200">{formatTime(mediaSeconds)}</span>
              <span className="text-white/40">/</span>
              <span className="text-white/50">01:30</span>
            </div>
            <span className="text-white/40 text-[9px] tracking-wide">自动提取关键帧画面</span>
          </div>
        </div>
      </div>
    );
  };

  // Modern Audio player console
  const renderAudioPlayer = () => {
    const imageUrl = (currentItem && currentItem.images && currentItem.images.length > 0)
      ? currentItem.images[0]
      : publicAsset('/mock/meeting-room.jpg');
    return (
      <div className="p-4 bg-neutral-900 border border-neutral-850 text-white rounded-2xl shadow-lg flex flex-col space-y-4 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Spinning disk artwork cover */}
            <div className={`w-12 h-12 rounded-full border border-neutral-700 bg-neutral-950 flex items-center justify-center relative overflow-hidden shrink-0 shadow-inner ${
              isMediaPlaying ? 'animate-spin-slow' : ''
            }`}>
              <img 
                src={imageUrl} 
                alt="" 
                className="w-full h-full object-cover filter brightness-90 contrast-105" 
              />
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                <div className="w-3 h-3 bg-neutral-900 rounded-full border border-dashed border-amber-500" />
              </div>
            </div>
            
            <div className="text-left">
              <h4 className="text-[12px] font-bold text-neutral-100 tracking-wide">电台音频流转分析段</h4>
              <span className="text-[10.5px] text-neutral-400 tracking-wider">{isMediaPlaying ? '音频播放中' : '已暂停'} • {formatTime(mediaSeconds)} / 01:30</span>
            </div>
          </div>

          <button 
            type="button"
            onClick={() => setIsMediaPlaying(!isMediaPlaying)}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 flex items-center justify-center text-neutral-950 shadow shadow-amber-500/10 active:scale-90 transition-transform cursor-pointer"
          >
            {isMediaPlaying ? (
              <Pause className="w-4 h-4 fill-current text-neutral-950" />
            ) : (
              <Play className="w-4 h-4 fill-current text-neutral-950 ml-0.5" />
            )}
          </button>
        </div>

        {/* Audio Wave spectrum graphics columns */}
        <div className="flex items-end justify-between h-8 px-1 gap-[3px] select-none">
          {Array.from({ length: 28 }).map((_, idx) => {
            const delay = (idx % 3) * 120;
            const styleHeight = isMediaPlaying 
              ? `${Math.max(8, Math.floor(Math.sin((idx + mediaSeconds) * 0.9) * 10) + 18)}px`
              : '6px';
            return (
              <div 
                key={idx} 
                className={`w-[4px] rounded-t-xs transition-all duration-300 ${
                  isMediaPlaying ? 'bg-gradient-to-t from-orange-500 via-amber-400 to-yellow-300' : 'bg-neutral-750'
                }`}
                style={{ 
                  height: styleHeight,
                  transitionDelay: `${delay}ms` 
                }}
              />
            );
          })}
        </div>

        {/* Progress scrub and durations */}
        <div className="space-y-1 select-none">
          <div className="relative cursor-pointer">
            <div className="w-full h-1 bg-neutral-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-amber-500 rounded-full" 
                style={{ width: `${(mediaSeconds / 90) * 100}%` }}
              />
            </div>
            <div 
              className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white border-2 border-amber-500 rounded-full shadow"
              style={{ left: `calc(${(mediaSeconds / 90) * 100}% - 5px)` }}
            />
          </div>

          <div className="flex justify-between items-center text-[9px] text-neutral-500">
            <span>{formatTime(mediaSeconds)}</span>
            <span className="text-[#b3a488]">同步监测电台音谱时差进度</span>
            <span>01:30</span>
          </div>
        </div>
      </div>
    );
  };

  const renderPlatformBadge = (platformName: string) => {
    if (platformName.includes('抖音')) {
      return <span className="w-4 h-4 rounded-full bg-neutral-900 text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">抖</span>;
    }
    if (platformName.includes('快手')) {
      return <span className="w-4 h-4 rounded-full bg-[#c9881c] text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">快</span>;
    }
    if (platformName.includes('微博')) {
      return <span className="w-4 h-4 rounded-full bg-[#d8432f] text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">微</span>;
    }
    if (platformName.includes('哔哩')) {
      return <span className="w-4 h-4 rounded-full bg-[#d8432f] text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">B</span>;
    }
    if (sourceType === 'radio' || platformName.includes('广播')) {
      return <span className="w-4 h-4 rounded-full bg-[#a8342a] text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">广</span>;
    }
    if (sourceType === 'tv' || platformName.includes('CCTV')) {
      return <span className="w-4 h-4 rounded-full bg-[#d8432f] text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">视</span>;
    }
    if (sourceType === 'newspaper' || platformName.includes('报')) {
      return <span className="w-4 h-4 rounded-full bg-[#d8432f] text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">报</span>;
    }
    return <span className="w-4 h-4 rounded-full bg-[#b3771c] text-white text-[9px] font-black inline-flex items-center justify-center shrink-0">端</span>;
  };

  // Calculate dynamic drawer height based on 80% default / 100% full-screen state and live drag offset
  const baseHeightPercent = sheetExpanded ? 100 : 80;
  const sheetDynamicStyle: React.CSSProperties = isDraggingSheet
    ? {
        height: `clamp(25%, calc(${baseHeightPercent}% - ${dragDeltaY}px), 100%)`,
      }
    : {
        height: `${baseHeightPercent}%`,
      };

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="信息详情" className="absolute inset-0 bg-black/60 z-50 flex flex-col justify-end">
      {/* Top 20% Black click overlay when in 80% mode */}
      {!sheetExpanded && (
        <div className="absolute inset-x-0 top-0 bottom-[80%]" onClick={onClose} />
      )}

      {/* Main Bottom Sheet Body (80% default -> drag up to 100% -> drag down to 80% -> forceful swipe down to close) */}
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        style={sheetDynamicStyle}
        className={`w-full bg-white flex flex-col overflow-hidden relative ${
          sheetExpanded && dragDeltaY <= 0 ? 'rounded-t-none' : 'rounded-t-[24px]'
        } ${
          isDraggingSheet
            ? ''
            : 'transition-[height,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
      >
        {/* ================= FIXED HEADER AREA (Draggable Handle & Header) ================= */}
        <div
          onPointerDown={(e) => handleSheetPointerDown(e, true)}
          className="shrink-0 bg-white border-b border-neutral-100 flex flex-col cursor-grab active:cursor-grabbing touch-none select-none"
        >
          {/* Visual Pill Drag Handle Bar */}
          <div className="pt-2.5 pb-1 flex flex-col items-center justify-center">
            <div className="w-10 h-1.5 rounded-full bg-neutral-300" />
          </div>

          {/* Top Sheet Drag & Close Header Line（v3.72：标题滚走后此处淡入缩略） */}
          <div className="flex items-center justify-between px-5 pt-1 pb-2 gap-2">
            <div className="w-[68px] shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 flex flex-col items-center justify-center">
              <AnimatePresence initial={false}>
                {showCompactTitle ? (
                  <motion.div
                    key="compact"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="max-w-full text-[13px] font-bold text-neutral-900 truncate leading-tight text-center"
                  >
                    {title}
                  </motion.div>
                ) : (
                  <motion.div
                    key="label"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="text-[16px] font-bold text-neutral-900"
                  >
                    信息详情
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="w-[68px] flex justify-end">
              <button
                id="close-detail-sheet-btn"
                onClick={onClose}
                className="tap-44 w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-500 active:bg-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* v3.72：固定头部只留拖拽条 + 信息详情 + 关闭。
              标题 / 标签 / 来源 / 作者 / 互动条 / 锚点栏全部移入下方滚动容器，
              上滑时整体滚走，不再钉死占半屏。 */}
        </div>

        {/* ================= 信息区域 (SCROLLABLE CONTENT STREAM) =================
            v3.72：整条信息流（主信息 + 锚点 + 正文）在同一个容器里整体滚动。 */}
        <div
          ref={scrollContainerRef}
          onPointerDown={(e) => handleSheetPointerDown(e, false)}
          className="flex-1 overflow-y-auto px-5 pt-4 pb-28 select-text relative"
        >
          {/* ---- 主信息块：标题 / 标签 / 来源 / 作者 / 互动条（随滚动滚走） ---- */}
          <div ref={titleBlockRef} className="flex flex-col space-y-2 text-left">
            {/* 1. 标题 */}
            <div>
              <h1 className="text-[16.5px] font-bold text-neutral-900 leading-snug">
                {renderTitle(title, highlightWords)}
              </h1>
            </div>

            {/* 2. 媒体信息与业务标签回显行 */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                title="信息调性"
                className={`px-2 py-0.5 font-bold rounded text-white leading-tight ${
                  sentiment === '正'
                    ? 'bg-emerald-500'
                    : sentiment === '中'
                    ? 'bg-blue-500'
                    : 'bg-red-500'
                }`}
              >
                {sentimentLabel}
              </span>

              <span
                title="平台分类"
                className="px-2 py-0.5 border border-neutral-200 text-neutral-700 bg-neutral-50 font-semibold rounded leading-tight"
              >
                {platformCategory}
              </span>

              {mediaAttribute !== '商业媒体' && mediaLevel && (
                <span
                  title="媒体级别"
                  className="px-2 py-0.5 border border-amber-200 text-amber-800 bg-amber-50/80 font-bold rounded leading-tight"
                >
                  {mediaLevel}
                </span>
              )}

              <span
                title="媒体属性"
                className={`px-2 py-0.5 border font-semibold rounded leading-tight ${
                  mediaAttribute === '新闻媒体'
                    ? 'border-blue-200 text-blue-700 bg-blue-50/70'
                    : mediaAttribute === '政务媒体'
                    ? 'border-indigo-200 text-indigo-700 bg-indigo-50/70'
                    : 'border-purple-200 text-purple-700 bg-purple-50/70'
                }`}
              >
                {mediaAttribute}
              </span>

              {itemTags.map((tg) => (
                <span
                  key={tg}
                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-[#fdf6e6] text-[#94600f] border border-[#f2d9a3] font-bold leading-tight"
                >
                  <Tag className="w-2.5 h-2.5" />
                  <span>{tg}</span>
                </span>
              ))}
            </div>

            {/* 来源行 */}
            <div className="flex items-center text-xs pt-0.5 gap-2 min-w-0">
              {renderPlatformBadge(source)}
              <span className="font-bold text-[12.5px] truncate text-neutral-800">{source}</span>
            </div>

            {/* 作者 | UID 与发布时间行 */}
            <div className="flex items-center justify-between text-[11.5px] text-neutral-400 pb-0.5 gap-2">
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span className="truncate text-neutral-500">{author}</span>
                <span className="text-neutral-300">|</span>
                <span className="tabular-nums truncate">
                  UID: {uid}
                </span>
              </div>
              <span className="tabular-nums shrink-0">
                {publishTime}
              </span>
            </div>

            {/* 互动数据条（v3.70）：阅读 / 转发 / 评论 / 点赞 */}
            {engagementMetrics.length > 0 && (
              <div
                id="detail-engagement"
                className="flex items-stretch rounded-xl border border-[#efe4cc] bg-[#fbf7ee] overflow-hidden"
              >
                {engagementMetrics.map((m, i) => (
                  <div
                    key={m.key}
                    data-engagement-key={m.key}
                    className={`flex-1 min-w-0 py-[7px] text-center ${i > 0 ? 'border-l border-[#efe4cc]' : ''}`}
                  >
                    <div className="text-[14px] font-extrabold text-neutral-900 leading-none tabular-nums">
                      {formatEngagement(m.value)}
                    </div>
                    <div className="text-[10px] text-[#8c7d63] leading-none mt-1">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ---- 吸顶锚点栏：随内容上滚，到顶后 sticky 贴住工具条下沿 ---- */}
          {visibleAnchors.length > 0 && (
            <div className="sticky -top-4 z-20 flex items-center bg-[#faf6ec] border-y border-neutral-100 -mx-5 px-3 select-none mt-4">
              {visibleAnchors.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => scrollToSection(tab)}
                    className={`flex-1 min-h-[42px] py-2 text-[12.5px] text-center relative transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                      isActive
                        ? 'text-neutral-900 font-extrabold'
                        : 'text-neutral-400 font-medium hover:text-neutral-700'
                    }`}
                  >
                    {tab === 'AI摘要' && isActive && (
                      <Sparkles className="w-3.5 h-3.5 text-[#b3771c] shrink-0" />
                    )}
                    <span>{tab}</span>
                    {isActive && (
                      <motion.div
                        layoutId="detail-visible-anchor-underline"
                        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] rounded-full bg-[#b3771c]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* ---- 正文内容流：各区块之间保持 24px 间距 ---- */}
          <div className="space-y-6 pt-4">
          {/* v3.69：三区块改为「有内容才渲染」—— 未生成时连标题都不出现，
              不再有「尚未生成」的占位卡；生成动作在「展开操作」弧内，点完才长出区块。
              锚点栏同步按 hasXxx 动态出现，正文不会留下空的导航项。 */}

          {/* ======================= 锚点 1：AI摘要 ======================= */}
          {hasAiSummary && (
            <div ref={aiSummaryRef} className="scroll-mt-2 space-y-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-extrabold text-neutral-900 tracking-tight">
                  AI摘要
                </h3>
              </div>
              <p className="text-[14px] text-neutral-700 leading-[1.75]">
                {aiSummaryText}
              </p>
            </div>
          )}

          {/* ======================= 锚点 2：处置建议 ======================= */}
          {hasDisposal && (
            <div ref={disposalRef} className="scroll-mt-2 space-y-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-extrabold text-neutral-900 tracking-tight">
                  处置建议
                </h3>
              </div>
              <p className="text-[14px] text-neutral-700 leading-[1.75]">
                {disposalAdviceText}
              </p>
            </div>
          )}

          {/* ======================= 锚点 3：网页快照 ======================= */}
          <div ref={snapshotRef} className="scroll-mt-2 space-y-3 text-left">
            <h3 className="text-[15px] font-extrabold text-neutral-900 tracking-tight">
              网页快照
            </h3>

            {hasVisualMedia && (
              <div ref={videoAudioRef}>
                {isVideo ? (
                  renderVideoPlayer()
                ) : isAudio ? (
                  renderAudioPlayer()
                ) : imageLayout === 'three-images' &&
                  currentItem &&
                  currentItem.images &&
                  currentItem.images.length >= 2 ? (
                  <div className="grid grid-cols-3 gap-2 py-0.5 select-none">
                    {currentItem.images.slice(0, 3).map((img, idx) => (
                      <div
                        key={idx}
                        className="aspect-[4/3] rounded-xl overflow-hidden border border-neutral-200/80"
                      >
                        <img
                          src={img}
                          alt={`快照图片 ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative w-full rounded-xl overflow-hidden border border-neutral-200/80 aspect-[16/10] bg-neutral-50">
                    <img
                      src={
                        currentItem &&
                        currentItem.images &&
                        currentItem.images.length > 0
                          ? currentItem.images[0]
                          : MOCK_DETAIL_DATA.imageSnapshot
                      }
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover select-none"
                    />
                  </div>
                )}
              </div>
            )}

            {renderTranscriptParagraph({ showTimestamps: isVideo || isAudio })}
          </div>

          {/* ======================= 锚点 4：截图（原文页面长图预览） ======================= */}
          {hasScreenshot && (
            <div ref={screenshotRef} className="scroll-mt-2 space-y-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-extrabold text-neutral-900 tracking-tight">
                  截图
                </h3>
              </div>

              <div
                onClick={() => setIsScreenshotLightboxOpen(true)}
                className="w-full rounded-xl border border-neutral-200/90 bg-[#faf6ec] overflow-hidden cursor-pointer active:scale-[0.99] transition-transform select-none"
              >
                <div className="p-3.5 bg-white space-y-2 max-h-[190px] overflow-hidden relative">
                  <div className="text-[13px] font-bold text-neutral-900 leading-snug line-clamp-2">
                    {title}
                  </div>
                  {currentItem?.images && currentItem.images.length > 0 && (
                    <div className="w-full h-24 rounded-lg overflow-hidden bg-neutral-100">
                      <img
                        src={currentItem.images[0]}
                        alt="原文截图画面"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <p className="text-xs text-neutral-600 leading-relaxed line-clamp-2">
                    {activeSegments.map((s) => s.text).join('')}
                  </p>
                  <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white via-white/90 to-transparent" />
                </div>
              </div>
            </div>
          )}

          {/* ======================= 锚点 5：相似信息（仅当有相似信息时展示该区块与顶部锚点） ======================= */}
          {hasSimilarContent && (
            <div ref={similarRef} className="scroll-mt-2 space-y-3 text-left">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-extrabold text-neutral-900 tracking-tight">
                  相似信息
                </h3>
                <span className="text-xs text-neutral-400 tabular-nums">
                  {similarArticles.length} 条
                </span>
              </div>

              <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200/80 bg-white overflow-hidden">
                {similarArticles.map((sim) => {
                  const simSentimentColor =
                    sim.sentiment === '正'
                      ? 'text-emerald-600'
                      : sim.sentiment === '中'
                      ? 'text-blue-600'
                      : 'text-rose-600';
                  return (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => {
                        setOverrideItem(sim);
                        triggerToast('已切换查看该条相似信息');
                      }}
                      className="w-full p-3.5 text-left hover:bg-neutral-50 active:bg-neutral-100/80 transition-colors cursor-pointer space-y-1.5 block"
                    >
                      <div className="text-[13.5px] font-bold text-neutral-850 leading-snug line-clamp-2">
                        {sim.title}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-neutral-400 gap-2">
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          <span className={`font-bold shrink-0 ${simSentimentColor}`}>
                            {sim.sentimentLabel}
                          </span>
                          <span>·</span>
                          <span className="text-neutral-600 font-medium shrink-0">
                            {sim.source}
                          </span>
                          <span>·</span>
                          <span className="truncate">{sim.author}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 tabular-nums">
                          <span>{sim.publishTime || sim.time}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-neutral-300" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ======================= 评论区（v3.47：放在详情页最下方，独立成块） ======================= */}
          {comments.length > 0 && (
            <div className="space-y-3 text-left">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-extrabold text-neutral-900 tracking-tight">
                  评论
                </h3>
                {/* v3.70：上方互动条给的是平台评论总量，这里展示的是抽样条数，
                    写清「展示最新」避免出现「评论 92」与「7 条」两个数字打架 */}
                <span className="text-xs text-neutral-400 tabular-nums">
                  展示最新 {comments.length} 条
                </span>
              </div>

              <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200/80 bg-white overflow-hidden">
                {(commentsExpanded ? comments : comments.slice(0, 4)).map((c) => {
                  const tone =
                    c.sentiment === '正'
                      ? 'bg-emerald-500'
                      : c.sentiment === '负'
                      ? 'bg-rose-500'
                      : 'bg-blue-500';
                  return (
                    <div key={c.id} className="p-3.5 space-y-2">
                      <div className="flex items-start gap-2.5">
                        <span
                          aria-label={`${c.sentiment === '正' ? '正面' : c.sentiment === '负' ? '负面' : '中性'}评论`}
                          className={`w-[18px] h-[18px] rounded-[5px] ${tone} text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-[3px]`}
                        >
                          {c.sentiment}
                        </span>
                        <p className="text-[13px] leading-[1.7] text-neutral-800 flex-1 min-w-0">
                          {c.content}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 pl-[28px] text-[10.5px] text-neutral-400">
                        <span className="text-neutral-600 font-semibold truncate max-w-[84px]">
                          {c.author}
                        </span>
                        <span className="text-neutral-300 shrink-0">·</span>
                        <span className="shrink-0">IP属地：{c.ipLocation}</span>
                        <span className="text-neutral-300 shrink-0">·</span>
                        <span className="tabular-nums shrink-0" title={c.time}>
                          {c.time.slice(5)}
                        </span>
                        <span className="ml-auto inline-flex items-center gap-1 tabular-nums shrink-0">
                          <Heart className="w-3 h-3" />
                          {c.likes.toLocaleString('zh-CN')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {comments.length > 4 && (
                <button
                  type="button"
                  onClick={() => setCommentsExpanded((v) => !v)}
                  className="w-full h-9 rounded-xl bg-[#faf6ec] text-[11.5px] font-bold text-[#8c6a2f] flex items-center justify-center gap-1 active:scale-[0.99] cursor-pointer"
                >
                  {commentsExpanded ? '收起评论' : `展开全部 ${comments.length} 条评论`}
                </button>
              )}
            </div>
          )}
          </div>
        </div>

        {/* v3.63 方案 A：C 弧 FAB 与主开关整块下线。操作拆成三层 ——
            L1 页内常驻（来源行复制 + 正文生成占位卡）、L2 底部固定主操作条、L3「更多」分组抽屉。 */}
        {(() => {
          /** v3.22：从数据仓库进入的详情页，这条信息已在库中，星标主按钮翻转为「移出数仓」。
           *  普通详情页保持「加入数仓」→ 打开归档抽屉。两态按「入口语境」而非 isStoredInRepo
           *  判定：只有带 sourceRepoId 时才知道要从哪个仓库移出，不会产生无处下手的假动作。 */
          const inRepoContext = !!sourceRepoId;
          const allDialActions: SpeedDialActionItem[] = [
            {
              id: 'action-transmit-btn',
              label: '指令',
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#CEF6EE_0%,#EAFCF8_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[24px] h-[24px]">
                  <rect x="4" y="5" width="20" height="4" rx="2" fill="#2e9e5f" />
                  <rect x="5.5" y="8" width="17" height="15" rx="3.5" fill="#2e9e5f" />
                  <path
                    d="M14 11.5v6.5m0 0l-2.8-2.8M14 18l2.8-2.8"
                    stroke="#fffdf8"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ),
              onClick: () => {
                setIsSpeedDialOpen(false);
                setIsInstructionFlowOpen(true);
              },
            },
            {
              id: 'action-push-btn',
              label: '推送',
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#E6D6FF_0%,#F5EEFF_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[24px] h-[24px]">
                  <circle cx="13.5" cy="14.5" r="8.5" fill="#dca94b" />
                  <path
                    d="M10.2 14.3l6.8-3.1-2.5 7-1.3-2.5-3-1.4z"
                    fill="#fffdf8"
                  />
                  <path
                    d="M21.5 5.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z"
                    fill="#b3771c"
                  />
                </svg>
              ),
              onClick: () => {
                setIsSpeedDialOpen(false);
                setIsPushSheetOpen(true);
              },
            },
            {
              id: 'action-repo-btn',
              label: inRepoContext ? '移出仓库' : '加入仓库',
              circleBgClass: inRepoContext
                ? 'bg-[radial-gradient(circle_at_50%_54%,#FFDECD_0%,#FFF1E7_65%,#fffdf8_100%)]'
                : 'bg-[radial-gradient(circle_at_50%_54%,#DDD9FF_0%,#F0EEFF_65%,#fffdf8_100%)]',
              icon: inRepoContext ? (
                <svg viewBox="0 0 28 28" className="w-[24px] h-[24px]">
                  <rect x="5.5" y="7" width="17" height="14.5" rx="3.8" fill="#c9881c" />
                  <path
                    d="M10.5 14.2h7"
                    stroke="#fffdf8"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 28 28" className="w-[24px] h-[24px]">
                  <path
                    d="M14 4.8l2.6 5.1 5.6.85-4.05 3.95.95 5.6L14 17.65l-5.1 2.65.95-5.6L5.8 10.75l5.6-.85L14 4.8z"
                    fill="#b3771c"
                    stroke="#b3771c"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M11.8 14.2c.6.8 1.4 1.2 2.2 1.2s1.6-.4 2.2-1.2"
                    stroke="#fffdf8"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              ),
              onClick: () => {
                setIsSpeedDialOpen(false);
                if (inRepoContext) {
                  // 复用原来那枚独立移出动作的二次确认，避免同一页两枚重复动作
                  setConfirmRemoveFromRepo(true);
                  return;
                }
                if (currentItem && onOpenRepoDrawer) {
                  onOpenRepoDrawer(currentItem);
                } else {
                  triggerToast(
                    isStoredInRepo ? '该信息已在数仓中' : '已加入数仓'
                  );
                }
              },
            },
            {
              id: 'action-tag-btn',
              label: itemTags.length > 0 ? `标签(${itemTags.length})` : '标签',
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#CFE6FF_0%,#EDF6FF_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                  <path
                    d="M7 7.5A2.5 2.5 0 019.5 5h5.2a2.5 2.5 0 011.77.73l5.8 5.8a2.5 2.5 0 010 3.54l-5.2 5.2a2.5 2.5 0 01-3.54 0l-5.8-5.8A2.5 2.5 0 017 12.7V7.5z"
                    fill="#b3771c"
                  />
                  <circle cx="11.2" cy="10.2" r="1.8" fill="#fffdf8" />
                </svg>
              ),
              onClick: handleOpenTagDrawer,
            },
          ];

          // 只有音视频形态才有下载项；纯文字 / 图文 / 图片一律不出现「下载视频」
          if (mediaKind) {
            allDialActions.push({
              id: 'action-download-btn',
              label: downloadActionLabel(currentItem),
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#FFECB5_0%,#FFF9E6_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                  <circle cx="14" cy="14" r="8.8" fill="#c9881c" />
                  <path
                    d="M14 9.8v6.2m0 0l-2.6-2.6M14 16l2.6-2.6M10.5 18.6h7"
                    stroke="#fffdf8"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ),
              onClick: () => {
                setIsSpeedDialOpen(false);
                startDownloadSimulation(false);
              },
            });
          }

          // v3.22：移出动作已由星标主按钮承担，这里只保留「迁移仓库」，
          // 避免数仓详情页同时出现两枚功能重复的移出按钮。
          if (sourceRepoId && currentItem) {
            allDialActions.push({
              id: 'action-repo-migrate-btn',
              label: '迁移仓库',
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#CBEFFF_0%,#ECFAFF_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                  <rect x="5.5" y="6" width="17" height="16" rx="4" fill="#b3771c" />
                  <path
                    d="M10 12h8m0 0l-2.2-2.2M18 12l-2.2 2.2M18 16.5h-8m0 0l2.2-2.2M10 16.5l2.2 2.2"
                    stroke="#fffdf8"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ),
              onClick: () => {
                setIsSpeedDialOpen(false);
                onOpenMigrateDrawer?.(currentItem, sourceRepoId);
              },
            });
          }

          // 核心基础操作：复制（所有形态都有，仅模板字段按形态裁剪）、删除
          allDialActions.push({
              id: 'action-copy-text-btn',
              label: '复制',
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#FFE6D2_0%,#FFF4EB_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                  <rect x="6" y="9.5" width="12" height="12" rx="3.2" fill="#f2d9a3" />
                  <rect x="10.2" y="6" width="12" height="12" rx="3.2" fill="#dca94b" />
                  <rect x="13.2" y="11" width="6" height="2" rx="1" fill="#fffdf8" />
                </svg>
              ),
              ringIcon: <Copy className="w-[21px] h-[21px]" strokeWidth={2.1} />,
              ringGradient: 'linear-gradient(148deg,#FFC08A 0%,#F97316 100%)',
              onClick: () => {
                setIsSpeedDialOpen(false);
                setIsActionRingOpen(false);
                handleCopyContent();
              },
          });
          // 「复制链接」与「打开原文」同口径：电视 / 广播没有对外原文网页，整枚不渲染
          if (hasOriginal) {
            allDialActions.push({
              id: 'action-copy-link-btn',
              label: '复制链接',
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#D0F5E8_0%,#EEFBF6_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                  <path
                    d="M12.5 15.5l3-3a3.5 3.5 0 015 5l-2.2 2.2a3.5 3.5 0 01-5 0M15.5 12.5l-3 3a3.5 3.5 0 01-5-5l2.2-2.2a3.5 3.5 0 015 0"
                    stroke="#2e9e5f"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              ),
              ringIcon: <Link2 className="w-[21px] h-[21px]" strokeWidth={2.2} />,
              ringGradient: 'linear-gradient(148deg,#7EE8C4 0%,#10B981 100%)',
              onClick: () => {
                setIsSpeedDialOpen(false);
                setIsActionRingOpen(false);
                handleCopyLink();
              },
            });
          }
          if (hasOriginal) {
            allDialActions.push({
              id: 'action-open-original-btn',
              label: '打开原文',
              circleBgClass: '',
              icon: <ExternalLink className="w-[23px] h-[23px]" />,
              onClick: () => {
                window.open(originalUrl, '_blank', 'noopener,noreferrer');
              },
            });
          }
          allDialActions.push({
            id: 'action-delete-btn',
            label: '删除',
            circleBgClass:
              'bg-[radial-gradient(circle_at_50%_54%,#FFD5DB_0%,#FFF0F2_65%,#fffdf8_100%)]',
            icon: (
              <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                <rect x="8.5" y="6" width="11" height="2.6" rx="1.3" fill="#eda99a" />
                <rect x="7.5" y="9.2" width="13" height="13.3" rx="3.2" fill="#d8432f" />
                <path
                  d="M12 12.8v6M16 12.8v6"
                  stroke="#fffdf8"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ),
              onClick: () => {
                setIsSpeedDialOpen(false);
                setConfirmDeleteItem(true);
              },
          });

          // v3.61：AI摘要 / 处置建议 / 截图 三枚「内容生成」入口从正文胶囊行迁入展开操作，
          // 与「AI分析」同聚在菜单末段。常驻不隐藏：未生成触发生成并滚到锚点，
          // 已生成再点则直接定位，避免操作入口随内容状态凭空消失。
          allDialActions.push({
            id: 'action-ai-summary-btn',
            label: 'AI摘要',
            circleBgClass:
              'bg-[radial-gradient(circle_at_50%_54%,#EDE4FF_0%,#F7F2FF_65%,#fffdf8_100%)]',
            icon: (
              <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                <rect x="5.5" y="6.5" width="17" height="15" rx="3.5" fill="#9b83dd" />
                <path d="M9 11h10M9 14.5h10M9 18h6.5" stroke="#fffdf8" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M21.5 3.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z" fill="#b3771c" />
              </svg>
            ),
            onClick: () => {
              setIsSpeedDialOpen(false);
              if (isFetchingSummary) return;
              triggerToast('正在重新生成 AI 摘要…');
              handleFetchSummary();
            },
          });

          allDialActions.push({
            id: 'action-disposal-btn',
            label: '处置建议',
            circleBgClass:
              'bg-[radial-gradient(circle_at_50%_54%,#DCE8FF_0%,#F0F5FF_65%,#fffdf8_100%)]',
            icon: (
              <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                <rect x="6" y="4.5" width="16" height="19" rx="3.6" fill="#6d8fe0" />
                <path d="M9.5 10h9M9.5 14h9M9.5 18h4.5" stroke="#fffdf8" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M17 18.3l1.7 1.7 3.2-3.4" stroke="#fffdf8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
            ),
            onClick: () => {
              setIsSpeedDialOpen(false);
              if (isFetchingDisposal) return;
              triggerToast('正在重新生成处置建议…');
              handleFetchDisposal();
            },
          });

          allDialActions.push({
            id: 'action-screenshot-btn',
            label: '截图',
            circleBgClass:
              'bg-[radial-gradient(circle_at_50%_54%,#D6F5E4_0%,#EEFBF3_65%,#fffdf8_100%)]',
            icon: (
              <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                <path d="M10.5 8.5l1.4-2.6h4.2l1.4 2.6" fill="#2e9e5f" />
                <rect x="4" y="8.5" width="20" height="14.5" rx="3.6" fill="#2e9e5f" />
                <circle cx="14" cy="15.8" r="4.2" fill="none" stroke="#fffdf8" strokeWidth="1.9" />
                <circle cx="14" cy="15.8" r="1.6" fill="#fffdf8" />
              </svg>
            ),
            onClick: () => {
              setIsSpeedDialOpen(false);
              if (isFetchingScreenshot) return;
              triggerToast('正在重新抓取原文截图…');
              handleFetchScreenshot();
            },
          });

          // v3.60：展开操作末尾追加「AI分析」入口，接上既有的
          // intro → config → analyzing → success/failure 流程（此前该流程无入口）
          allDialActions.push({
              id: 'action-ai-analysis-btn',
              label: 'AI分析',
              circleBgClass:
                'bg-[radial-gradient(circle_at_50%_54%,#E3DBFF_0%,#F3EFFF_65%,#fffdf8_100%)]',
              icon: (
                <svg viewBox="0 0 28 28" className="w-[23px] h-[23px]">
                  <rect x="5" y="14.5" width="4.2" height="9" rx="1.6" fill="#9b83dd" />
                  <rect x="11.9" y="10" width="4.2" height="13.5" rx="1.6" fill="#b3771c" />
                  <rect x="18.8" y="5.8" width="4.2" height="17.7" rx="1.6" fill="#6d8fe0" />
                    <path
                      d="M14 2.6l.75 1.95 1.95.75-1.95.75L14 8l-.75-1.95-1.95-.75 1.95-.75L14 2.6z"
                      fill="#b3771c"
                    />
                  </svg>
                ),
                ringIcon: <Sparkles className="w-[22px] h-[22px]" strokeWidth={2.1} />,
                ringGradient: 'linear-gradient(148deg,#C6B4FF 0%,#7C3AED 100%)',
                onClick: () => {
                  setIsSpeedDialOpen(false);
                  setIsActionRingOpen(false);
                  if (onAiAnalyze && currentItem) {
                    onAiAnalyze(currentItem);
                  } else {
                    setPropagationStep('intro');
                  }
                },
          });

          // v3.65：所有操作统一收进「展开操作」双层同心弧。
          // 底部固定条、页内散按钮、「更多」分组抽屉全部下线；
          // 详情页正文只剩内容 + 锚点导航，唯一操作入口是右下浮动圆钮。
          const arcFind = (id: string) =>
            allDialActions.find((a) => a.id === id) ?? null;

          // v3.72：按「使用频次梯队」重排圈层。
          // 内圈 4 枚 = 第一梯队高频核心（复制链接 / 推送 / 加入数仓 / 打开原文）；
          // 外圈 10 枚按 内容生成 → 中间操作 → 分享与数据 → 危险操作 顺序铺开。
          // 条件项（复制链接 / 打开原文 / 下载 / 迁移仓库）缺失时自动过滤，
          // 现存按钮在该圈内均分 84° 弧段，保证分布均匀。
          const INNER_IDS = [
            'action-copy-link-btn',
            'action-repo-btn',
            'action-open-original-btn',
          ];
          const OUTER_IDS = [
            'action-ai-summary-btn',
            'action-disposal-btn',
            'action-screenshot-btn',
            ...(onAiAnalyze ? ['action-ai-analysis-btn'] : []),
            'action-copy-text-btn',
            'action-download-btn',
            'action-repo-migrate-btn',
            'action-delete-btn',
          ];

          // 弧上统一视觉：渐变底 + 白色线性图标，按「优先级梯队」分色：
          // 第一梯队高频核心 = 琥珀金 / 内容生成 = 紫 / 中间操作 = 蓝 / 分享与数据 = 青蓝 / 危险 = 红
          const ARC_STYLE: Record<
            string,
            { gradient: string; icon: React.ReactNode }
          > = {
            // 内圈 · 第一梯队「高频核心」：统一琥珀金，靠图标区分
            'action-copy-link-btn': {
              gradient: 'linear-gradient(148deg,#FBBF24 0%,#B45309 100%)',
              icon: <Link2 className="w-[20px] h-[20px]" strokeWidth={2.2} />,
            },
            'action-push-btn': {
              gradient: 'linear-gradient(148deg,#FBBF24 0%,#B45309 100%)',
              icon: <Share2 className="w-[20px] h-[20px]" strokeWidth={2.1} />,
            },
            'action-repo-btn': {
              gradient: 'linear-gradient(148deg,#FBBF24 0%,#B45309 100%)',
              icon: inRepoContext ? (
                <FolderMinus className="w-[20px] h-[20px]" strokeWidth={2.1} />
              ) : (
                <Star className="w-[20px] h-[20px]" strokeWidth={2.1} />
              ),
            },
            'action-open-original-btn': {
              gradient: 'linear-gradient(148deg,#FBBF24 0%,#B45309 100%)',
              icon: <ExternalLink className="w-[20px] h-[20px]" strokeWidth={2.1} />,
            },
            // 外圈 · 第二梯队「内容生成」：紫系
            'action-ai-summary-btn': {
              gradient: 'linear-gradient(148deg,#C4B5FD 0%,#7C3AED 100%)',
              icon: <Sparkles className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            'action-disposal-btn': {
              gradient: 'linear-gradient(148deg,#C4B5FD 0%,#7C3AED 100%)',
              icon: <ClipboardList className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            'action-screenshot-btn': {
              gradient: 'linear-gradient(148deg,#C4B5FD 0%,#7C3AED 100%)',
              icon: <Maximize2 className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            // 外圈 · 第三梯队「中间操作」：蓝系
            'action-transmit-btn': {
              gradient: 'linear-gradient(148deg,#93C5FD 0%,#2563EB 100%)',
              icon: <ClipboardList className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            'action-ai-analysis-btn': {
              gradient: 'linear-gradient(148deg,#93C5FD 0%,#2563EB 100%)',
              icon: <Sparkles className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            'action-copy-text-btn': {
              gradient: 'linear-gradient(148deg,#93C5FD 0%,#2563EB 100%)',
              icon: <Copy className="w-[18px] h-[18px]" strokeWidth={2.2} />,
            },
            // 外圈 · 第四梯队「分享与数据」：青蓝系
            'action-tag-btn': {
              gradient: 'linear-gradient(148deg,#7DD3FC 0%,#0284C7 100%)',
              icon: <Tag className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            'action-download-btn': {
              gradient: 'linear-gradient(148deg,#7DD3FC 0%,#0284C7 100%)',
              icon: <Download className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            'action-repo-migrate-btn': {
              gradient: 'linear-gradient(148deg,#7DD3FC 0%,#0284C7 100%)',
              icon: <FolderMinus className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
            // 外圈 · 第五梯队「危险操作」：红
            'action-delete-btn': {
              gradient: 'linear-gradient(148deg,#FCA5A5 0%,#DC2626 100%)',
              icon: <Trash2 className="w-[18px] h-[18px]" strokeWidth={2.1} />,
            },
          };

          const innerSlots = INNER_IDS.map(arcFind);
          const outerSlots = OUTER_IDS.map(arcFind);
          // v3.66：圆心 = 右下「展开操作」圆钮中心，弧只向 96°~180°（左上）铺开。
          // 这样展开/收起发生在同一颗按钮上，不再出现两处圆钮错位；
          // 弧天然避开屏幕底部，短屏（667）也不会越界，无需整体缩放。
          // 外圈最多 10 槽、内圈最多 4 槽，按实际存在数量均分 84° 弧段。
          const ARC_LAYERS = [
            { slots: outerSlots, radius: 244, start: 96, span: 84, size: 42, layer: 'outer' },
            { slots: innerSlots, radius: 152, start: 96, span: 84, size: 46, layer: 'inner' },
          ];

          return (
            <>
              {/* v3.66：唯一入口兼收起钮 —— 右下 60px 圆钮，展开时原地变黑 X。
                  「展开操作」与「收起操作」是同一颗按钮的两种形态，不存在两处圆钮错位。 */}
              <button
                type="button"
                id={isActionRingOpen ? 'action-ring-close-btn' : 'speed-dial-toggle-btn'}
                data-label={isActionRingOpen ? '收起操作' : '展开操作'}
                aria-label={isActionRingOpen ? '收起操作' : '展开操作'}
                aria-expanded={isActionRingOpen}
                onClick={() => setIsActionRingOpen((prev) => !prev)}
                className={`absolute right-4 bottom-6 z-[60] w-[60px] h-[60px] rounded-full flex flex-col items-center justify-center gap-[3px] cursor-pointer active:scale-95 transition-[background-color,box-shadow] duration-200 select-none ${
                  isActionRingOpen
                    ? 'bg-[#1c1c1e] text-white shadow-[0_8px_26px_rgba(0,0,0,0.48)]'
                    : 'bg-[#b3771c] text-white shadow-[0_6px_20px_rgba(179,119,28,0.42)]'
                }`}
              >
                {isActionRingOpen ? (
                  <X className="w-[22px] h-[22px]" strokeWidth={2.4} />
                ) : (
                  <Plus className="w-[22px] h-[22px]" strokeWidth={2.5} />
                )}
                <span className="text-[10px] font-bold leading-none">
                  {isActionRingOpen ? '收起操作' : '展开操作'}
                </span>
              </button>

              {/* 左上扇形：内圈 4 枚（第一梯队高频核心）+ 外圈 10 枚（内容生成 / 中间操作 / 分享与数据 / 危险）两圈展开 */}
              <AnimatePresence>
                {isActionRingOpen && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="展开操作"
                    className="absolute inset-0 z-50 select-none"
                  >
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      onClick={() => setIsActionRingOpen(false)}
                      className="absolute inset-0 bg-black/[0.55] backdrop-blur-[3px]"
                    />

                    {/* 锚点即「展开操作」圆钮中心：right-4(16) + 半径 30 = 46；bottom-6(24) + 30 = 54 */}
                    <div
                      id="action-ring"
                      className="absolute right-[46px] bottom-[54px] w-0 h-0"
                    >
                      {ARC_LAYERS.map(({ slots, radius, start: a0, span, size, layer }) => {
                        // 只对存在的动作均分角度（条件项缺失时不留空档），
                        // 并按弧长反推按钮直径，保证相邻按钮不相互压住。
                        const valid = slots.filter(
                          (x): x is NonNullable<typeof x> => Boolean(x),
                        );
                        const step = valid.length > 1 ? span / (valid.length - 1) : 0;
                        const arcLen = (radius * step * Math.PI) / 180;
                        const btnSize = Math.min(size, Math.floor(arcLen) - 2);
                        return valid.map((act, i) => {
                          const rad = ((a0 + i * step) * Math.PI) / 180;
                          const x = Math.cos(rad) * radius;
                          const y = -Math.sin(rad) * radius;
                          const style = ARC_STYLE[act.id];
                          // 标签沿射线向外：偏移量按「文字包围盒沿射线方向的半投影」计算，
                          // 保证 180°（最左水平）时文字不会压回自己或邻位的按钮。
                          // 外圈标签朝外、内圈标签朝圆心：两圈文字各占按钮带的一侧，
                          // 既不会压到邻居，也不会和另一圈的字混在一起。
                          const labelDir = layer === 'outer' ? 1 : -1;
                          const labelOffset =
                            labelDir *
                            (btnSize / 2 +
                              5 +
                              Math.abs(Math.cos(rad)) * 20 +
                              Math.abs(Math.sin(rad)) * 6);
                          return (
                            <motion.button
                              key={act.id}
                              type="button"
                              id={act.id}
                              data-label={act.label}
                              data-arc-item="true"
                              data-arc-layer={layer}
                              onClick={() => {
                                setIsActionRingOpen(false);
                                act.onClick();
                              }}
                              initial={{ opacity: 0, scale: 0.4 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.12 } }}
                              transition={{
                                type: 'spring',
                                stiffness: 460,
                                damping: 26,
                                delay: 0.02 + i * 0.022,
                              }}
                              style={{
                                left: `${x}px`,
                                top: `${y}px`,
                                translate: '-50% -50%',
                                width: btnSize,
                                height: btnSize,
                                background:
                                  style?.gradient ??
                                  'linear-gradient(148deg,#CBD5E1 0%,#64748B 100%)',
                              }}
                              className="absolute rounded-full flex items-center justify-center text-white border-[2.5px] border-white/95 shadow-[0_7px_18px_rgba(0,0,0,0.28)] cursor-pointer"
                            >
                              {style?.icon ?? act.ringIcon ?? act.icon}
                              {/* 外圈标签沿射线向外（相邻 10.5°，只有径向排布才不会互相压）；
                                 内圈间距大但斜向排列，标签放按钮正下方归属最清楚。 */}
                              <span
                                style={{
                                  left: `calc(50% + ${Math.cos(rad) * labelOffset}px)`,
                                  top: `calc(50% + ${-Math.sin(rad) * labelOffset}px)`,
                                }}
                                className="absolute -translate-x-1/2 -translate-y-1/2 text-[10px] font-bold text-white whitespace-nowrap [text-shadow:0_1px_2px_rgba(0,0,0,0.78),0_0_7px_rgba(0,0,0,0.5)]"
                              >
                                {act.label}
                              </span>
                            </motion.button>
                          );
                        });
                      })}
                    </div>
                  </div>
                )}
              </AnimatePresence>
            </>
          );
        })()}

        {/* ================= H5 半屏抽屉 2：「推送」配置抽屉 ================= */}
        <AnimatePresence>
          {isPushSheetOpen && (
            <div className="absolute inset-0 z-50 flex flex-col justify-end select-none">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setIsPushSheetOpen(false)}
                className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
              />

              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full max-h-[82%] bg-white rounded-t-3xl shadow-2xl overflow-hidden flex flex-col z-10"
              >
                <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mt-2.5 mb-0.5 shrink-0" />
                <div className="px-5 py-2.5 border-b border-neutral-100 flex items-center justify-between shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPushSheetOpen(false)}
                    className="text-xs font-medium text-neutral-400 hover:text-neutral-600 min-w-[44px] min-h-[36px] flex items-center cursor-pointer"
                  >
                    取消
                  </button>
                  <span className="text-[15px] font-bold text-neutral-900">
                    信息推送
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPushMemberIds(
                        pushMemberIds.length === ORG_MEMBERS.length
                          ? []
                          : ORG_MEMBERS.map((m) => m.id)
                      )
                    }
                    className="text-xs font-bold text-[#b3771c] min-w-[44px] min-h-[36px] flex items-center justify-end cursor-pointer"
                  >
                    {pushMemberIds.length === ORG_MEMBERS.length
                      ? '清空'
                      : '全选'}
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-left">
                  {/* 推送渠道选择 */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-neutral-500">
                      推送方式
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {PUSH_CHANNEL_OPTIONS.map((ch) => {
                        const checked = pushChannels.includes(ch);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() =>
                              setPushChannels((prev) =>
                                prev.includes(ch)
                                  ? prev.filter((c) => c !== ch)
                                  : [...prev, ch]
                              )
                            }
                            className={`min-h-[38px] px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                              checked
                                ? 'bg-[#fdf6e6] border-[#f2d9a3] text-[#94600f]'
                                : 'bg-neutral-50 border-neutral-200/80 text-neutral-600'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 接收人员列表 */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-neutral-500">
                        接收人员
                      </span>
                      <span className="text-neutral-400 tabular-nums">
                        已选 {pushMemberIds.length}/{ORG_MEMBERS.length} 人
                      </span>
                    </div>
                    <div className="divide-y divide-neutral-100 border border-neutral-150 rounded-2xl overflow-hidden">
                      {ORG_MEMBERS.map((mem) => {
                        const isSelected = pushMemberIds.includes(mem.id);
                        return (
                          <button
                            key={mem.id}
                            type="button"
                            onClick={() =>
                              setPushMemberIds((prev) =>
                                prev.includes(mem.id)
                                  ? prev.filter((id) => id !== mem.id)
                                  : [...prev, mem.id]
                              )
                            }
                            className="w-full min-h-[50px] px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-neutral-50 active:bg-neutral-100/70 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={mem.avatar}
                                alt={mem.name}
                                referrerPolicy="no-referrer"
                                className="tap-44 w-8 h-8 rounded-full object-cover bg-neutral-100 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-[13px] font-bold text-neutral-850 truncate">
                                  {mem.name}
                                </div>
                                <div className="text-[11px] text-neutral-400 truncate">
                                  {mem.dept}
                                </div>
                              </div>
                            </div>
                            <div
                              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                isSelected
                                  ? 'bg-[#b3771c] border-[#b3771c] text-white'
                                  : 'border-neutral-300 bg-white'
                              }`}
                            >
                              {isSelected && (
                                <Check className="w-3 h-3 stroke-[3]" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 推送附言 */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-neutral-500">
                      推送附言（选填）
                    </div>
                    <input
                      type="text"
                      value={pushNote}
                      onChange={(e) => setPushNote(e.target.value)}
                      placeholder="补充研判提示或关注重点..."
                      aria-label="补充研判提示或关注重点..."
                      className="w-full h-[40px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#b3771c]"
                    />
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-neutral-100 bg-white shrink-0">
                  <button
                    type="button"
                    disabled={
                      pushMemberIds.length === 0 || pushChannels.length === 0
                    }
                    onClick={handleConfirmPush}
                    className="w-full min-h-[44px] rounded-xl bg-[#b3771c] hover:bg-[#8f5d12] disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-sm font-bold transition-all active:scale-[0.99] cursor-pointer"
                  >
                    立即推送
                    {pushMemberIds.length > 0
                      ? `（${pushMemberIds.length}人）`
                      : ''}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ================= H5 半屏抽屉 3：「标签」管理抽屉（保存后回显在媒体属性旁） ================= */}
        <AnimatePresence>
          {isTagSheetOpen && (
            <div className="absolute inset-0 z-50 flex flex-col justify-end select-none">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setIsTagSheetOpen(false)}
                className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
              />

              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full bg-white rounded-t-3xl shadow-2xl overflow-hidden flex flex-col z-10"
              >
                <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mt-2.5 mb-0.5 shrink-0" />
                <div className="px-5 py-2.5 border-b border-neutral-100 flex items-center justify-between shrink-0">
                  <button
                    type="button"
                    onClick={() => setTempTags([])}
                    className="text-xs font-bold text-neutral-400 hover:text-neutral-600 min-w-[44px] min-h-[36px] flex items-center cursor-pointer"
                  >
                    清空
                  </button>
                  <span className="text-[15px] font-bold text-neutral-900">
                    标签设置
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsTagSheetOpen(false)}
                    className="w-8 h-8 -mr-1 flex items-center justify-center text-neutral-400 hover:text-neutral-600 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="px-5 py-4 space-y-4 text-left max-h-[65vh] overflow-y-auto">
                  {/* 常用业务标签 */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-neutral-500">
                      常用标签（多选）
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Array.from(
                        new Set([...PRESET_BUSINESS_TAGS, ...tempTags])
                      ).map((tg) => {
                        const selected = tempTags.includes(tg);
                        return (
                          <button
                            key={tg}
                            type="button"
                            onClick={() => handleToggleTempTag(tg)}
                            className={`min-h-[36px] px-3.5 rounded-full border text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                              selected
                                ? 'bg-[#fdf6e6] border-[#f2d9a3] text-[#94600f]'
                                : 'bg-neutral-50 border-neutral-200/80 text-neutral-600 hover:bg-neutral-100'
                            }`}
                          >
                            {tg}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 新增自定义标签 */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-neutral-500">
                      自定义标签
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={10}
                        value={customTagInput}
                        onChange={(e) => setCustomTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomTag();
                          }
                        }}
                        placeholder="输入自定义标签名称（最多10字）"
                        aria-label="输入自定义标签名称（最多10字）"
                        className="flex-1 h-[40px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#b3771c]"
                      />
                      <button
                        type="button"
                        disabled={!customTagInput.trim()}
                        onClick={handleAddCustomTag}
                        className="h-[40px] px-3.5 rounded-xl bg-neutral-900 disabled:bg-neutral-200 text-white disabled:text-neutral-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>添加</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-neutral-100 bg-white shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveTags}
                    className="w-full min-h-[44px] rounded-xl bg-[#b3771c] hover:bg-[#8f5d12] text-white text-sm font-bold transition-all active:scale-[0.99] cursor-pointer"
                  >
                    保存标签
                    {tempTags.length > 0 ? `（已选 ${tempTags.length} 个）` : ''}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ================= 原文截图纯净全屏查看（仅展示图片，点击任意处关闭） ================= */}
        <AnimatePresence>
          {isScreenshotLightboxOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[280] bg-black/95 flex items-center justify-center p-2 cursor-pointer"
              onClick={() => setIsScreenshotLightboxOpen(false)}
            >
              <button
                type="button"
                onClick={() => setIsScreenshotLightboxOpen(false)}
                aria-label="关闭全屏图片"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer z-10"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={
                  currentItem?.images?.[0] ||
                  'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1080&q=80'
                }
                alt="全屏截图预览"
                referrerPolicy="no-referrer"
                onClick={(e) => e.stopPropagation()}
                className="max-w-full max-h-full object-contain select-none"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Confirm Remove From Source Repository Modal inside DetailSheet */}
        <AnimatePresence>
          {confirmRemoveFromRepo && currentItem && sourceRepoId && (
            <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-6">
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                className="bg-white rounded-2xl p-5 w-full max-w-xs text-center space-y-4 shadow-2xl"
              >
                <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <FolderMinus className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-extrabold text-neutral-900">
                    移出数仓确认
                  </h4>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    确认将该条信息移出数仓？移出后该仓库内将不再显示此条。
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveFromRepo(false)}
                    className="py-2.5 rounded-xl bg-neutral-100 text-neutral-700 font-bold text-xs cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFromSourceRepo?.(currentItem.id, sourceRepoId);
                      setConfirmRemoveFromRepo(false);
                      onClose();
                    }}
                    className="py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs cursor-pointer"
                  >
                    确认移出
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Confirm Delete Information Modal inside DetailSheet */}
        <AnimatePresence>
          {confirmDeleteItem && (
            <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-6">
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                className="bg-white rounded-2xl p-5 w-full max-w-xs text-center space-y-4 shadow-2xl"
              >
                <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-extrabold text-neutral-900">
                    删除信息确认
                  </h4>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    确认删除该条舆情信息？删除后将从当前列表中移除。
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    id="cancel-delete-alert-btn"
                    onClick={() => setConfirmDeleteItem(false)}
                    className="py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold text-xs cursor-pointer transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    id="confirm-delete-alert-btn"
                    onClick={() => {
                      if (currentItem) {
                        onDeleteItem?.(currentItem.id);
                      }
                      setConfirmDeleteItem(false);
                      triggerToast('该条信息已删除');
                      onClose();
                    }}
                    className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer transition-colors"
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
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-neutral-900/90 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg z-60 flex items-center gap-1.5 whitespace-nowrap"
            >
              <div className="w-4 h-4 rounded-full bg-amber-500 text-neutral-900 flex items-center justify-center text-[10.5px]">
                ✓
              </div>
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================= PROPAGATION ANALYSIS STEP FLOW OVERLAYS ================= */}
        <AnimatePresence>
          {propagationStep && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
              onClick={() => {
                // Clicking backdrop in analyzing loading state should NOT close it
                if (propagationStep !== 'analyzing') {
                  setPropagationStep(null);
                }
              }}
            >
              {/* Content box */}
              <motion.div 
                initial={{ scale: 0.92, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 15 }}
                transition={{ type: 'spring', damping: 24, stiffness: 220 }}
                onClick={(e) => e.stopPropagation()}
                className={`${
                  propagationStep === 'analyzing'
                    ? 'bg-transparent text-white'
                    : 'bg-white rounded-[28px] p-6 text-neutral-800'
                } w-full max-w-xs flex flex-col items-center relative shadow-2xl overflow-hidden`}
              >
                {/* 1. STATE: INTRO OVERLAY (Screenshot 2) */}
                {propagationStep === 'intro' && (
                  <div className="w-full flex flex-col items-center select-none text-center">
                    {/* Exquisite 3D Orbit Analytics Mascot Restoration */}
                    <div className="relative w-32 h-32 flex items-center justify-center mb-5 mt-1">
                      {/* Outer dashed track ring */}
                      <div className="absolute w-28 h-28 rounded-full border-2 border-dashed border-indigo-400/25 animate-spin-slow" />
                      {/* Intermediate smooth track */}
                      <div className="absolute w-[92px] h-[92px] rounded-full border border-sky-300/35 animate-spin-reverse" />
                      {/* Soft ambient radial background glow */}
                      <div className="absolute w-20 h-20 rounded-full bg-gradient-to-tr from-sky-400/30 via-purple-500/10 to-indigo-500/30 blur-xl opacity-75" />
                      
                      {/* Central orb with futuristic UI dashboard layout mockup */}
                      <div className="relative w-18 h-18 rounded-2xl bg-white/70 backdrop-blur-md shadow-xl border border-white flex flex-col items-center justify-center gap-1.5 overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-50/80 via-sky-50/85 to-white opacity-95 -z-10" />
                        
                        {/* Interactive miniature chart bar elements representing data */}
                        <div className="flex items-end gap-1 mb-0.5">
                          <div className="w-2 h-4 bg-indigo-400 rounded-xs animate-pulse" />
                          <div className="w-2 h-8 bg-[#b3771c] rounded-xs" />
                          <div className="w-2 h-3 bg-purple-400 rounded-xs animate-bounce" />
                          <div className="w-2 h-6 bg-sky-400 rounded-xs" />
                        </div>
                        
                        {/* Small decorative label pill */}
                        <div className="flex items-center gap-1 text-[8px] font-black tracking-widest text-[#b3771c] bg-indigo-50 px-1 py-0.5 rounded-full scale-90">
                          <span>3D CHART</span>
                        </div>
                      </div>
                    </div>

                    {/* Headline Title & Subtext */}
                    <h3 className="text-[17px] font-black text-neutral-900 tracking-wide mb-2">AI分析</h3>
                    <p className="text-[12px] font-semibold text-neutral-500 leading-relaxed max-w-[220px] mb-6">
                      可对当前的数据建立AI分析，统计查看相关事件的热度。
                    </p>

                    {/* Action buttons side-by-side */}
                    <div className="grid grid-cols-2 gap-3 w-full mt-1">
                      <button 
                        onClick={() => setPropagationStep(null)}
                        className="py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-bold text-xs rounded-xl transition-all active:scale-95"
                      >
                        取消
                      </button>
                      <button 
                        onClick={() => setPropagationStep('config')}
                        className="py-2.5 px-4 bg-[#b3771c] hover:bg-[#754b0c] text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/15 transition-all active:scale-95"
                      >
                        开始分析
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. STATE: CONFIG PARAMETERS OVERLAY (Screenshot 1) */}
                {propagationStep === 'config' && (
                  <div className="w-full flex flex-col select-none">
                    {/* Header bar section with close cross button on top-right */}
                    <div className="flex items-center justify-between w-full mb-4">
                      <div className="w-4" /> {/* spacing element */}
                      <h3 className="text-sm font-black text-neutral-900">AI分析</h3>
                      <button 
                        onClick={() => setPropagationStep(null)}
                        className="w-6 h-6 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Earliest Post Time block */}
                    <div className="bg-neutral-50/80 border border-neutral-100 rounded-2xl py-3 px-4 flex flex-col items-center justify-center text-center mb-3">
                      <span className="text-[10.5px] uppercase tracking-wider text-neutral-400 font-bold mb-0.5">发布时间</span>
                      <span className="text-[13px] font-bold text-neutral-800 tracking-wide">
                        {earliestTime}
                      </span>
                    </div>

                    {/* Advisory notice details text block */}
                    <p className="text-[10.5px] font-semibold text-neutral-400 mb-4 inline-flex items-center justify-center gap-1 leading-snug">
                      <Info className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span>仅可选前30天，日期控件选择的范围为发布日期的前三十天</span>
                    </p>

                    {/* Interactive Date Picker Input Container */}
                    <div 
                      onClick={() => setIsCustomCalendarOpen(true)}
                      className="relative w-full mb-4.5 bg-neutral-50 hover:bg-neutral-100/80 active:bg-neutral-100 border border-neutral-200/60 hover:border-indigo-300 rounded-2xl py-3 px-4 flex items-center justify-between cursor-pointer select-none transition-all duration-200"
                    >
                      <div className="flex items-center gap-3">
                        <Calendar className="w-4 h-4 text-[#b3771c]" />
                        <div className="flex flex-col text-left">
                          <span className="text-[10.5px] text-neutral-400 font-bold tracking-wide uppercase">选择分析日期</span>
                          <span className="text-[13.5px] font-black text-neutral-800 tracking-wide">
                            {selectedDate}
                          </span>
                        </div>
                      </div>
                      
                      {/* Styled indicator/pill on the right */}
                      <span className="text-[10.5px] font-black text-[#b3771c] bg-indigo-50 px-2.5 py-1 rounded-lg">
                        修改
                      </span>
                    </div>

                    {/* Custom styled modal nested within the Propagation Analysis popup card */}
                    <AnimatePresence>
                      {isCustomCalendarOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          className="absolute inset-0 bg-white rounded-[28px] p-5 flex flex-col z-50 justify-between select-none"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex flex-col h-full justify-between">
                            {/* Header */}
                            <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                              <span className="text-sm font-black text-neutral-800">日期选择器</span>
                              <button
                                type="button"
                                onClick={() => setIsCustomCalendarOpen(false)}
                                className="w-6 h-6 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Month Selector Tabs */}
                            <div className="flex bg-neutral-100 p-1 rounded-xl my-2">
                              <button
                                type="button"
                                onClick={() => setPickerMonth('02')}
                                className={`flex-1 py-1 px-3 text-[11px] font-black rounded-lg transition-all ${
                                  pickerMonth === '02' 
                                    ? 'bg-white text-neutral-800 shadow-xs' 
                                    : 'text-neutral-500 hover:text-neutral-800'
                                }`}
                              >
                                2026年 2月
                              </button>
                              <button
                                type="button"
                                onClick={() => setPickerMonth('03')}
                                className={`flex-1 py-1 px-3 text-[11px] font-black rounded-lg transition-all ${
                                  pickerMonth === '03' 
                                    ? 'bg-white text-neutral-800 shadow-xs' 
                                    : 'text-neutral-500 hover:text-neutral-800'
                                }`}
                              >
                                2026年 3月
                              </button>
                            </div>

                            {/* Day Names Row */}
                            <div className="grid grid-cols-7 text-center text-[10.5px] font-black text-neutral-400 mb-1">
                              {['日', '一', '二', '三', '四', '五', '六'].map((day) => (
                                <div key={day} className="py-1">
                                  {day}
                                </div>
                              ))}
                            </div>

                            {/* Days Grid */}
                            <div className="grid grid-cols-7 gap-1 text-center mb-2 flex-grow items-center">
                              {/* Since both 2026-02-01 and 2026-03-01 start on Sunday, no leading list spacing spacers are required! */}
                              {Array.from({ length: pickerMonth === '02' ? 28 : 31 }).map((_, idx) => {
                                const dayVal = idx + 1;
                                const dayStr = String(dayVal).padStart(2, '0');
                                const fullDateString = `2026-${pickerMonth}-${dayStr}`;
                                
                                // Determine if day is in range (Feb 13 to Mar 15)
                                const isSelectable = pickerMonth === '02' ? dayVal >= 13 : dayVal <= 15;
                                const isChosen = selectedDate === fullDateString;

                                return (
                                  <button
                                    key={dayVal}
                                    type="button"
                                    disabled={!isSelectable}
                                    onClick={() => {
                                      setSelectedDate(fullDateString);
                                      setIsCustomCalendarOpen(false);
                                      triggerToast(`分析日期已设定为: ${fullDateString}`);
                                    }}
                                    className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center text-[11px] transition-all ${
                                      !isSelectable
                                        ? 'text-neutral-200 cursor-not-allowed pointer-events-none'
                                        : isChosen
                                          ? 'bg-[#b3771c] text-white font-extrabold shadow-sm'
                                          : 'text-neutral-700 font-bold hover:bg-indigo-50/50 hover:text-[#b3771c]'
                                    }`}
                                  >
                                    {dayVal}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Info/Hint banner */}
                            <div className="text-[10.5px] font-bold text-center text-[#b3771c] bg-indigo-50/60 py-1.5 px-3 rounded-xl">
                              仅可选：2026-02-13 至 2026-03-15 (前30天)
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Summary starting date announcement block */}
                    <div className="text-center text-[11px] text-neutral-500 font-semibold mb-5 leading-normal">
                      平台将从{' '}
                      <span className="text-emerald-500 font-black tracking-wide bg-emerald-50 px-1.5 py-0.5 rounded-md">
                        {selectedDate}{' '}
                        15:24:16
                      </span>{' '}
                      开始AI分析汇总！
                    </div>

                    {/* Integrated custom text list links acting as actions */}
                    <div className="w-full flex flex-col items-center border-t border-neutral-100 -mx-6 w-[calc(100%+3rem)]">
                      <button 
                        onClick={() => setPropagationStep('analyzing')}
                        className="w-full py-3.5 text-center text-[#b3771c] font-extrabold text-[13px] hover:bg-neutral-50/50 transition-colors active:scale-[0.98]"
                      >
                        开始分析
                      </button>
                      <div className="w-full h-[1px] bg-neutral-100" />
                      <button 
                        onClick={() => setPropagationStep(null)}
                        className="w-full py-3.5 text-center text-neutral-400 font-bold text-[13px] hover:bg-neutral-150 transition-colors active:scale-[0.98]"
                      >
                        取消
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. STATE: COMPUTING LOADING RUNTIME MATRIX (Screenshot 3) */}
                {propagationStep === 'analyzing' && (
                  <div className="w-full flex flex-col items-center text-center select-none">
                    {/* Matrix Digital Falling Binary Particles decoration in backdrop behind circular loader */}
                    <div className="absolute inset-0 select-none overflow-hidden pointer-events-none opacity-40">
                      <span className="absolute text-white text-[10.5px] opacity-60 animate-pulse top-[20%] left-[30%]">0</span>
                      <span className="absolute text-white text-[11px] opacity-35 top-[15%] right-[25%]">1</span>
                      <span className="absolute text-white text-[14px] opacity-50 animate-bounce top-[42%] left-[15%]">1</span>
                      <span className="absolute text-white text-[10.5px] opacity-70 top-[35%] right-[20%] animate-pulse">0</span>
                      <span className="absolute text-white text-[13px] opacity-40 top-[55%] left-[24%]">0</span>
                      <span className="absolute text-white text-[11px] opacity-60 top-[60%] right-[22%]">1</span>
                      <span className="absolute text-white text-[14px] opacity-50 animate-pulse top-[28%] left-[72%]">1</span>
                      <span className="absolute text-white text-[10.5px] opacity-30 top-[48%] right-[75%]">0</span>
                      <span className="absolute text-white text-[13px] opacity-60 top-[70%] left-[35%] animate-bounce">1</span>
                      <span className="absolute text-white text-[11px] opacity-40 top-[75%] right-[40%] animate-pulse">0</span>
                    </div>

                    {/* Gradient Ring Loader Outer Container */}
                    <div className="relative w-36 h-36 flex items-center justify-center mb-6 mt-2">
                      {/* Active rotating rainbow gradient conics */}
                      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500 via-orange-400 to-purple-600 animate-spin opacity-85" style={{ padding: '3.5px' }}>
                        <div className="w-full h-full bg-[#2c2012] rounded-full" />
                      </div>
                      
                      {/* Internal text title indicator overlay */}
                      <span className="absolute text-white font-black text-sm tracking-widest animate-pulse z-10">
                        分析中...
                      </span>
                    </div>

                    {/* Prompt message labels description section */}
                    <p className="text-[11.5px] font-bold text-white/90 leading-relaxed max-w-[240px] px-1 mb-8 tracking-wide">
                      正在为您统计全网{' '}
                      {/* v3.60：原来写死「2026年05月16日」，与上方「仅可选 2026-02-13 至 2026-03-15」矛盾；
                          改为按用户所选日期派生，与 config 页「平台将从 {selectedDate} 15:24:16 开始」同源 */}
                      <span className="text-amber-400 font-extrabold px-0.5">
                        {(() => {
                          const [y, m, d] = selectedDate.split('-');
                          return `${y}年${m}月${d}日 15:24:16`;
                        })()}
                      </span>{' '}
                      之后的有关信息数据
                    </p>

                    {/* Bordered Action Button to run task in background */}
                    <button 
                      onClick={() => {
                        setPropagationStep(null);
                        triggerToast('分析任务已转至后台，稍后将自动推送通知');
                      }}
                      className="py-2.5 px-5 bg-white/5 hover:bg-white/10 text-white font-bold text-[11px] rounded-xl border border-white/30 transition-all active:scale-95"
                    >
                      关闭后台运行
                    </button>
                  </div>
                )}

                {/* 4. STATE: SUCCESS SYSTEM NOTIFICATION (Screenshot 4) */}
                {propagationStep === 'success' && (
                  <div className="w-full flex flex-col items-center text-center select-none">
                    {/* Pulsing cheerful smiling emoji aura */}
                    <div className="relative w-24 h-24 flex items-center justify-center mb-5 mt-2">
                      <div className="absolute w-20 h-20 bg-indigo-500/20 rounded-full animate-ping" />
                      <div className="absolute w-16 h-16 bg-gradient-to-tr from-[#b3771c] to-indigo-600 rounded-full shadow-lg flex items-center justify-center text-3xl select-none relative z-10">
                        😆
                      </div>
                      {/* Floating mini sparkles */}
                      <div className="absolute -top-1 left-2 text-sm animate-bounce">🎉</div>
                      <div className="absolute -bottom-1 right-2 text-xs animate-pulse">✨</div>
                      <div className="absolute top-7 -right-3 text-sm">⭐</div>
                    </div>

                    {/* Titles descriptions layout */}
                    <h3 className="text-sm font-black text-neutral-900 tracking-wide mb-1.5">AI分析创建成功！</h3>
                    <p className="text-[11.5px] font-bold text-neutral-500 bg-neutral-50 border border-neutral-100 rounded-xl px-2.5 py-1.5 leading-snug mb-6 w-full text-ellipsis overflow-hidden whitespace-nowrap">
                      方案名称：【 AI分析_俞孔坚教授（AI生成）】
                    </p>

                    {/* Solid primary action button to dismiss/redirect */}
                    <button 
                      onClick={() => {
                        setPropagationStep(null);
                        onClose();
                        onRedirectToPropagation?.('prop-2'); // Switch to '传播分析' tab and open details for scheme 'prop-2'
                        triggerToast('已为您载入最新的AI分析监测详情');
                      }}
                      className="w-full py-3 bg-[#b3771c] hover:bg-[#754b0c] text-white font-black text-xs rounded-xl shadow-md shadow-indigo-600/20 mb-1 transition-all active:scale-95"
                    >
                      查看
                    </button>
                  </div>
                )}

                {/* 5. STATE: FAILURE ERROR OVERLAY SCREEN (Screenshot 5) */}
                {propagationStep === 'failure' && (
                  <div className="w-full flex flex-col items-center text-center select-none">
                    {/* Sad crying face overlay with dual side blue neon teardrop mock paths */}
                    <div className="relative w-24 h-24 flex items-center justify-center mb-5 mt-2">
                      <div className="absolute w-20 h-20 bg-sky-500/15 rounded-full animate-pulse" />
                      <div className="absolute w-16 h-16 bg-gradient-to-tr from-sky-450 to-blue-500 rounded-full shadow-lg flex items-center justify-center text-3xl select-none relative z-10">
                        😭
                      </div>
                      {/* Decorative drop graphics mimicking running blue tears */}
                      <div className="absolute top-11 left-[28px] w-1.5 h-7 bg-sky-400/90 rounded-full animate-bounce [animation-delay:0.18s]" />
                      <div className="absolute top-11 right-[28px] w-1.5 h-7 bg-sky-400/90 rounded-full animate-bounce" />
                      <div className="absolute -top-1 left-2 text-xs opacity-75">🌧️</div>
                    </div>

                    {/* Failure diagnostic titles layout */}
                    <h3 className="text-sm font-black text-neutral-900 tracking-wide mb-2">AI分析失败！</h3>
                    <p className="text-[11px] font-semibold text-neutral-500 leading-normal max-w-[210px] mb-6">
                      数据解析失败，未能提取到有效关键词信息 请您重新选择数据后，再次进行AI分析统计
                    </p>

                    {/* Secondary bordered retry button action callback hook */}
                    <button 
                      onClick={() => {
                        setPropagationStep(null); // Return to the alert's details page
                        triggerToast('已返回详情页，您可以重新设置参数进行尝试');
                      }}
                      className="w-full py-2.5 bg-white border-2 border-[#b3771c] text-[#b3771c] hover:bg-indigo-50/50 font-black text-xs rounded-xl transition-all active:scale-95 mb-1"
                    >
                      重新再试
                    </button>
                  </div>
                )}
                
                {/* Independent global close outline circle below the popup boxes for Success/Failure */}
                {(propagationStep === 'success' || propagationStep === 'failure') && (
                  <button 
                    onClick={() => setPropagationStep(null)}
                    className="absolute -bottom-16 w-10 h-10 rounded-full border border-white/50 bg-white/10 hover:bg-white/20 flex items-center justify-center text-white active:scale-90 transition-all select-none"
                    style={{ bottom: '-55px' }}
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================= VIDEO DOWNLOAD FLOW OVERLAYS ================= */}
        <AnimatePresence>
          {downloadStep && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in"
              onClick={() => {
                // Background click closes only in static completed / failed states
                if (downloadStep !== 'downloading') {
                  setDownloadStep(null);
                }
              }}
            >
              {/* Content box */}
              <motion.div 
                initial={{ scale: 0.92, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.92, y: 15 }}
                transition={{ type: 'spring', damping: 24, stiffness: 220 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-[28px] p-6 text-neutral-800 w-full max-w-xs flex flex-col items-center relative shadow-2xl overflow-hidden border border-neutral-100"
              >
                {/* 1. STATE: DOWNLOADING PROGRESS BAR */}
                {downloadStep === 'downloading' && (
                  <div className="w-full flex flex-col items-center select-none text-center">
                    {/* Exquisite downloading animation layout */}
                    <div className="relative w-24 h-24 flex items-center justify-center mb-5 mt-2">
                      <div className="absolute w-20 h-20 bg-rose-500/10 rounded-full animate-pulse" />
                      <div className="absolute w-16 h-16 bg-gradient-to-tr from-rose-500 to-pink-600 rounded-full shadow-lg flex items-center justify-center text-white relative z-10 transition-transform">
                        <Download className="w-7 h-7 animate-bounce" />
                      </div>
                      {/* Rotating loading track indicator */}
                      <svg className="absolute w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                        <circle 
                          cx="50" 
                          cy="50" 
                          r="42" 
                          stroke="#f5eddd" 
                          strokeWidth="4" 
                          fill="transparent" 
                        />
                        <circle 
                          cx="50" 
                          cy="50" 
                          r="42" 
                          stroke="#d8432f" 
                          strokeWidth="4.5" 
                          fill="transparent" 
                          strokeDasharray="263.89"
                          strokeDashoffset={263.89 - (263.89 * downloadProgress) / 100}
                          className="transition-all duration-150"
                        />
                      </svg>
                    </div>

                    <h3 className="text-base font-black text-neutral-900 tracking-wide mb-1">正在保存至手机相册...</h3>
                    <div className="text-2xl font-black text-rose-500 mb-4">{downloadProgress}%</div>

                    {/* Progress slider bar */}
                    <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden mb-5 border border-neutral-200">
                      <div 
                        className="bg-gradient-to-r from-rose-500 to-pink-500 h-full rounded-full transition-all duration-155" 
                        style={{ width: `${downloadProgress}%` }}
                      />
                    </div>
                    
                    <p className="text-[11px] font-medium text-neutral-400 max-w-[200px] mb-6 leading-relaxed">
                      {isAudio
                        ? '正在拉取高保真音频资源封包并解码写入本地媒体数据库，请稍候'
                        : '正在拉取1080P高清音视频资源封包并解码写入本地媒体数据库，请稍候'}
                    </p>

                    <button 
                      onClick={() => {
                        if (downloadTimerRef.current) {
                          clearInterval(downloadTimerRef.current);
                        }
                        setDownloadStep(null);
                        triggerToast('下载已取消');
                      }}
                      className="w-full py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-bold text-xs rounded-xl transition-all active:scale-95"
                    >
                      取消下载
                    </button>
                  </div>
                )}

                {/* 2. STATE: DOWNLOAD SUCCESS */}
                {downloadStep === 'success' && (
                  <div className="w-full flex flex-col items-center text-center select-none">
                    {/* Cheery pulsing green check container */}
                    <div className="relative w-20 h-20 flex items-center justify-center mb-5 mt-2">
                      <div className="absolute w-16 h-16 bg-emerald-500/20 rounded-full animate-ping" />
                      <div className="absolute w-14 h-14 bg-gradient-to-tr from-emerald-500 to-teal-600 rounded-full shadow-lg flex items-center justify-center text-white text-2xl font-extrabold select-none relative z-10 border border-emerald-400">
                        ✓
                      </div>
                    </div>

                    <h3 className="text-base font-black text-neutral-900 tracking-wide mb-1.5">
                      {isAudio ? '音频保存成功!' : '视频保存成功!'}
                    </h3>
                    <p className="text-[12.5px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2 leading-relaxed mb-6 w-full max-w-[220px]">
                      {isAudio ? '音频已保存至本地文件夹' : '视频已保存至手机相册'}
                    </p>

                    <p className="text-[11px] font-semibold text-neutral-400 mb-6 leading-relaxed max-w-[200px]">
                      {isAudio
                        ? '音频文件已安全下载至本地文件夹，可离线收听或直传发送。'
                        : '切片文件已安全下载至本地相册。您可以进行本地离线观看或直传发送。'}
                    </p>

                    {/* Standard Action grid (Share to WeChat green button, dismiss button) */}
                    <div className="w-full space-y-2">
                      <button 
                        onClick={() => {
                          setIsWeChatShareOpen(true);
                        }}
                        className="w-full py-3 bg-[#2e9e5f] hover:bg-[#2e9e5f] text-white font-black text-xs rounded-xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition-all active:scale-95"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        一键分享回微信
                      </button>
                      <button 
                        onClick={() => {
                          setDownloadStep(null);
                        }}
                        className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-bold text-xs rounded-xl transition-all"
                      >
                        我知道了
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. STATE: DOWNLOAD FAILED */}
                {downloadStep === 'failed' && (
                  <div className="w-full flex flex-col items-center text-center select-none">
                    {/* Warn Circle Red Layout */}
                    <div className="relative w-20 h-20 flex items-center justify-center mb-4 mt-2">
                      <div className="absolute w-16 h-16 bg-red-500/15 rounded-full animate-pulse" />
                      <div className="absolute w-14 h-14 bg-gradient-to-tr from-[#d8432f] to-red-500 rounded-full shadow-lg flex items-center justify-center text-white text-3xl select-none relative z-10 border border-red-400">
                        !
                      </div>
                    </div>

                    <h3 className="text-base font-black text-neutral-900 tracking-wide mb-2">下载失败</h3>
                    
                    <div className="text-[11px] font-semibold text-left text-neutral-500 bg-red-50 border border-red-100/60 rounded-xl p-3 leading-relaxed mb-6 w-full">
                      <p className="font-bold text-red-650 mb-1">
                        失败原因：{downloadErrorType === 'network' ? '网络连接异常' : '相册写入权限不足'}
                      </p>
                      <p className="text-[10.5px] text-neutral-400 font-medium">
                        {downloadErrorType === 'network' 
                          ? isAudio
                            ? '当前设备音频流分段拉取超时（代码: ERR_TIMEOUT）。请检查您的 Wi-Fi 或 5G 信号顺畅度，然后重新下载。'
                            : '当前设备视频流分段拉取超时（代码: ERR_TIMEOUT）。请检查您的 Wi-Fi 或 5G 信号顺畅度，然后重新下载。'
                          : isAudio
                            ? '系统检测到本应用暂未获得本地文件读写授权。请前往“系统设置-隐私安全”中开通文件权限。'
                            : '系统检测到本应用暂未获得本地相册库的媒体读写写入授权。请前往“系统设置-隐私安全”中开通写入相册权限。'}
                      </p>
                    </div>

                    {/* Retry actions buttons */}
                    <div className="w-full flex gap-2">
                      <button 
                        onClick={() => {
                          setDownloadStep(null);
                        }}
                        className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-bold text-xs rounded-xl transition-all"
                      >
                        取消
                      </button>
                      <button 
                        onClick={() => {
                          startDownloadSimulation(true); // Retry with success-guaranteed flow
                        }}
                        className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-black text-xs rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        重新下载
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================= WECHAT SELECT CONTACT OVERLAY (FOR SHARING PROCESS) ================= */}
        <AnimatePresence>
          {isWeChatShareOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/75 z-55 flex flex-col justify-end pointer-events-auto"
              onClick={() => setIsWeChatShareOpen(false)}
            >
              {/* Main WeChat Panel */}
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 26, stiffness: 220 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-[#f1e9d6] rounded-t-[20px] max-h-[80%] flex flex-col overflow-hidden text-left"
              >
                {/* WeChat top navigation bar header */}
                <div className="bg-[#f1e9d6] flex items-center justify-between px-5 py-4 border-b border-neutral-200 shrink-0">
                  <button 
                    onClick={() => setIsWeChatShareOpen(false)}
                    className="text-neutral-700 font-medium text-[14px]"
                  >
                    取消
                  </button>
                  <span className="text-neutral-900 font-bold text-[16px]">发送给好友</span>
                  <div className="w-8 shrink-0" /> {/* Symmetry spacer */}
                </div>

                {/* WeChat-style Search input */}
                <div className="px-4 py-2 bg-[#f1e9d6] shrink-0">
                  <div className="w-full bg-white rounded-lg px-3 py-1.5 flex items-center gap-1.5 border border-neutral-100">
                    <span className="text-neutral-450 text-xs text-[11px]">🔍</span>
                    <input 
                      type="text" 
                      placeholder="搜索最近好友及群聊" 
                      aria-label="搜索最近好友及群聊"
                      className="w-full bg-transparent text-xs text-neutral-800 outline-none placeholder-neutral-450 font-medium"
                      readOnly
                    />
                  </div>
                </div>

                {/* Contacts list title */}
                <div className="text-[11px] text-neutral-500 font-bold px-5 py-2 select-none uppercase tracking-wider shrink-0">
                  最近聊天联系人
                </div>

                {/* Scrollable contacts container */}
                <div className="flex-1 overflow-y-auto bg-white divide-y divide-neutral-100 pb-12">
                  {[
                    { id: 'wc-1', name: '张大伟 (处长)', desc: '北京市宣传融媒体中心', initial: '张', color: 'bg-emerald-600' },
                    { id: 'wc-2', name: '舆情监测处置第一研判群', isGroup: true, groupCount: 8, desc: '工作决策协同群组', initial: '研', color: 'bg-indigo-600' },
                    { id: 'wc-3', name: '值班主管-李雪', desc: '值班大厅一线指令协调人', initial: '李', color: 'bg-amber-600' },
                    { id: 'wc-4', name: '融媒体视频素材制作组', isGroup: true, groupCount: 14, desc: '微信素材审定专用群', initial: '融', color: 'bg-sky-600' },
                    { id: 'wc-5', name: 'A-信息安全处长_张立', desc: '局办公厅值班室', initial: 'A', color: 'bg-rose-500 font-black' },
                    { id: 'wc-6', name: '周晓晨助理', desc: '新媒体平台特邀联络编辑', initial: '周', color: 'bg-teal-600' }
                  ].map((contact) => (
                    <div 
                      key={contact.id}
                      onClick={() => {
                        triggerToast(`微信分享成功！已发送至：${contact.name}`);
                        setIsWeChatShareOpen(false);
                        setDownloadStep(null); // Return to original card after sharing
                      }}
                      className="flex items-center gap-3.5 px-5 py-3 hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer"
                    >
                      {/* Avatar design */}
                      <div className={`w-10 h-10 rounded-lg ${contact.color} text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0 select-none`}>
                        {contact.initial}
                      </div>

                      {/* Labels */}
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-neutral-900 font-bold text-xs truncate">
                            {contact.name}
                          </span>
                          {contact.isGroup && (
                            <span className="text-[9px] font-black bg-neutral-100 border border-neutral-200 text-neutral-500 px-1 py-0.2 rounded-md">
                              {contact.groupCount}人群
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-neutral-400 truncate max-w-[210px] font-medium leading-normal mt-0.5">
                          {contact.desc}
                        </p>
                      </div>

                      <div className="text-[10.5px] text-neutral-300 font-black shrink-0">发送</div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Stateful full-screen InstructionFlow subview/subpage */}
      <AnimatePresence>
        {isInstructionFlowOpen && (
          <InstructionFlow 
            isOpen={isInstructionFlowOpen}
            onClose={() => setIsInstructionFlowOpen(false)}
            triggerToast={triggerToast}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
