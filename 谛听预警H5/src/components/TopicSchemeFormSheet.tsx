import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Plus, Sparkles, Tag, Clock, CalendarDays, Loader2,
  Eye, Trash2, CheckSquare, Square, Search, Hash,
} from 'lucide-react';
import { PropagationScheme, AlertItem } from '../types';
import { useEscapeClose, useDialogFocus } from '../utils/a11y';
import { MOCK_ALERTS } from '../data';
import MonitorFeedCard from './MonitorFeedCard';
import DatePickerHalfSheet from './DatePickerHalfSheet';

const MAX_AI_INPUT_LENGTH = 2000;
const MAX_KEYWORD_GROUPS = 10;

/** 把 YYYY-MM-DD HH:mm:ss 拆给日期/时间输入框（返回 'YYYY-MM-DD' / 'HH:mm'） */
function splitDateTime(value: string): { date: string; time: string } {
  if (!value) return { date: '', time: '' };
  const [d, t = ''] = value.split(' ');
  return { date: d || '', time: t.slice(0, 5) };
}

/** 仅按空格拆分（兼容全角/半角空格），与 V8 PC 端保持完全一致 */
function splitBySpaceOnly(val: string): string[] {
  return Array.from(new Set(val.trim().split(/[\s\u3000]+/).filter(Boolean)));
}

/**
 * 与 V8 PC 端一致的 AI 提词规则：
 * 生成 5-10 组词，每组不超过 4 个词，覆盖主体、事件、地点。
 */
function buildV8AlignedKeywordGroups(raw: string): {
  title: string;
  groups: string[];
  topicTags: string[];
} {
  const quoted = raw.match(/[「“《【]([^」”》】]{2,30})[」”》】]/);
  const firstLine = raw
    .split(/[\n。！？；;]/)
    .map((s) => s.trim())
    .find((s) => s.length >= 4);
  let extractedName = '';
  if (quoted && quoted[1]) extractedName = quoted[1];
  else if (firstLine) extractedName = firstLine;
  else {
    const urlTail = raw.match(/[^/=?&#\s]{3,}/g);
    extractedName = urlTail && urlTail.length ? urlTail[urlTail.length - 1] : raw;
  }
  extractedName = extractedName.replace(/^https?:\/\//, '').slice(0, 24);

  const locationMatch = raw.match(/(陕西|西安|咸阳|宝鸡|汉中|渭南|延安|榆林|安康|商洛|铜川|河南|信阳|四川|雅安|北京|上海|广州|深圳)/);
  const loc = locationMatch ? locationMatch[1] : '陕西';

  let groups: string[];
  let topicTags: string[];
  if (/高校|大学|校园|食堂|宿舍|学生|教育/.test(raw)) {
    groups = [
      `${loc} 高校 校园 诉求`,
      `${loc} 大学 食堂 整改`,
      `高校 后勤 保障 回应`,
      `${loc} 师生 舆情 发酵`,
      `校园 管理 调查 通报`,
      `高校 焦点 网友 热议`,
    ];
    topicTags = ['高校后勤整改', '校园食品安全'];
  } else if (/高速|交通|车祸|事故|交警|出行|道路/.test(raw)) {
    groups = [
      `${loc} 高速 交通 事故`,
      `${loc} 交警 现场 处置`,
      `道路 通行 拥堵 疏导`,
      `${loc} 司机 安全 隐患`,
      `交通 部门 通报 回应`,
      `出行 热点 网友 关注`,
    ];
    topicTags = ['高速出行安全', '交警紧急处置'];
  } else if (/景区|文旅|游客|门票|酒店|餐饮/.test(raw)) {
    groups = [
      `${loc} 景区 游客 争议`,
      `${loc} 文旅 市场 监管`,
      `景区 消费 体验 吐槽`,
      `${loc} 官方 调查 回应`,
      `文旅 热点 传播 发酵`,
      `景区 整改 进展 通报`,
    ];
    topicTags = ['景区服务热议', '文旅体验调查'];
  } else {
    const core = (extractedName || '焦点事件').slice(0, 4);
    groups = [
      `${loc} ${core} 事件 发酵`,
      `${loc} ${core} 官方 回应`,
      `${core} 现场 调查 进展`,
      `${loc} 部门 介入 核查`,
      `${core} 网友 热议 关注`,
      `${loc} 舆论 关注 走势`,
    ];
    topicTags = [`${core}最新进展`, `${loc}民生关注`];
  }

  // 确保每组不超过 4 个词，总数在 5-10 组之间
  const normalized = groups
    .map((g) => g.split(/\s+/).filter(Boolean).slice(0, 4).join(' '))
    .slice(0, 10);

  return {
    title: extractedName || `${loc}热点舆情汇总`,
    groups: normalized,
    topicTags,
  };
}

interface TopicSchemeFormSheetProps {
  isOpen: boolean;
  onClose: () => void;
  editingScheme: PropagationScheme | null;
  /** 从监测信息列表发起 AI 分析时传入的源数据 */
  sourceAlert?: AlertItem | null;
  /** 隐藏链接及原文输入 AI 识别区 */
  hideAiInput?: boolean;
  /** 隐藏数据预览功能（监测信息发起 AI 分析时使用） */
  hidePreview?: boolean;
  /** 自定义提交按钮文案（如「开始分析」） */
  submitLabelOverride?: string;
  onSaveScheme: (schemeData: {
    id?: string;
    name: string;
    type: '自建汇总' | '专家汇总' | 'AI分析';
    status: '开启' | '关闭';
    startTime: string;
    endTime: string;
    keywords: string[];
    excludeKeywords: string[];
    excludePlatforms: string[];
  }) => void;
}

export default function TopicSchemeFormSheet({
  isOpen,
  onClose,
  editingScheme,
  sourceAlert = null,
  hideAiInput = false,
  hidePreview = false,
  submitLabelOverride,
  onSaveScheme,
}: TopicSchemeFormSheetProps) {
  useEscapeClose(onClose, isOpen);
  const dialogRef = useDialogFocus(isOpen);

  const [name, setName] = useState('');
  const [keywordInput, setKeywordInput] = useState('');
  const [kwInputMode, setKwInputMode] = useState<'multiline' | 'combo'>('multiline');
  const [primaryKwInput, setPrimaryKwInput] = useState('');
  const [secondaryKwInput, setSecondaryKwInput] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [topicKeywords, setTopicKeywords] = useState<string[]>([]);

  // 排除关键字 & 排除平台（与 V8 一致：仅支持空格拆分，展示可单独删除的标签，无批量排除/清空按钮）
  const [excludeInput, setExcludeInput] = useState('');
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>([]);
  const [excludePlatformInput, setExcludePlatformInput] = useState('');
  const [excludePlatforms, setExcludePlatforms] = useState<string[]>([]);

  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // AI 智能体输入框（上限 2000 字，与 V8 一致）
  const [promptText, setPromptText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);

  // 关键词多选预览
  const [checkedKeywords, setCheckedKeywords] = useState<number[]>([]);

  // 数据预览抽屉 & 匹配话题（与 V8 对齐：关键词匹配话题 + 数据匹配话题）
  const [previewWords, setPreviewWords] = useState<string[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewPanelTab, setPreviewPanelTab] = useState<'preview' | 'topics'>('preview');
  const [previewTonal, setPreviewTonal] = useState<'all' | '正面' | '中性' | '负面'>('all');
  const [previewSort, setPreviewSort] = useState<'desc' | 'asc'>('desc');
  const [linkedTopicTags, setLinkedTopicTags] = useState<string[]>([]);
  const [dataTopicTags, setDataTopicTags] = useState<string[]>([]);

  // 话题时间选择器
  const [timePickerTab, setTimePickerTab] = useState<'start' | 'end' | null>(null);

  // 未来 3 天上限（今天 + 3 天，如今天 12-07 -> 12-10 23:59:59）
  const maxFuture3DayDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, []);

  useEffect(() => {
    if (isOpen) {
      if (editingScheme) {
        setName(editingScheme.name);
        setKeywords(editingScheme.keywords || [editingScheme.name.slice(0, 6)]);
        setTopicKeywords([]);
        setExcludeKeywords(editingScheme.excludeKeywords || []);
        setExcludePlatforms(editingScheme.excludePlatforms || []);
        const s = splitDateTime(editingScheme.startTime || '');
        const e = splitDateTime(editingScheme.endTime || '');
        setStartDate(s.date);
        setStartTime(s.time);
        setEndDate(e.date);
        setEndTime(e.time);
      } else if (sourceAlert) {
        // 从监测信息发起 AI 分析：自动提取话题名称、关键词组与时间（结束时间默认为未来 3 天上限）
        const extracted = buildV8AlignedKeywordGroups(
          `${sourceAlert.title || ''}\n${sourceAlert.summary || ''}`
        );
        const now = new Date();
        const startObj = new Date(now);
        startObj.setDate(startObj.getDate() - 3);
        const pad = (n: number) => String(n).padStart(2, '0');
        const startD = `${startObj.getFullYear()}-${pad(startObj.getMonth() + 1)}-${pad(startObj.getDate())}`;
        setName(extracted.title);
        setKeywords(extracted.groups);
        setTopicKeywords([]);
        setExcludeKeywords([]);
        setExcludePlatforms([]);
        setStartDate(startD);
        setStartTime('00:00');
        setEndDate(maxFuture3DayDate);
        setEndTime('23:59');
      } else {
        setName('');
        setKeywords([]);
        setTopicKeywords([]);
        setExcludeKeywords([]);
        setExcludePlatforms([]);
        setStartDate('');
        setStartTime('');
        setEndDate('');
        setEndTime('');
      }
      setKeywordInput('');
      setExcludeInput('');
      setExcludePlatformInput('');
      setPromptText('');
      setErrorMessage('');
      setIsExtracting(false);
      setCheckedKeywords([]);
      setPreviewWords([]);
      setPreviewTonal('all');
      setPreviewSort('desc');
      setIsPreviewOpen(false);
      setTimePickerTab(null);
    }
  }, [isOpen, editingScheme]);

  const previewAlerts: AlertItem[] = useMemo(() => {
    const base = !previewWords.length
      ? MOCK_ALERTS.slice(0, 20)
      : (() => {
          const matched = MOCK_ALERTS.filter((item) => {
            const hay = `${item.title} ${item.aiSummary || ''} ${item.author || ''} ${(item.matchText || []).join(' ')}`;
            return previewWords.some((w) =>
              w.split(/\s+/).some((tok) => tok && hay.includes(tok)),
            );
          });
          return matched.length ? matched.slice(0, 20) : MOCK_ALERTS.slice(0, 20);
        })();

    const filtered = base.filter((item) => {
      if (previewTonal !== 'all') {
        const s = item.sentiment || '中性';
        if (previewTonal === '正面' && s !== '正') return false;
        if (previewTonal === '中性' && s !== '中' && s !== '中性') return false;
        if (previewTonal === '负面' && s !== '负') return false;
      }
      if (excludeKeywords.length > 0) {
        const hay = `${item.title} ${item.aiSummary || ''}`;
        if (excludeKeywords.some((ex) => hay.includes(ex))) return false;
      }
      if (excludePlatforms.length > 0) {
        const src = `${item.source || ''} ${item.author || ''}`;
        if (excludePlatforms.some((p) => src.includes(p))) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const ta = a.time || '';
      const tb = b.time || '';
      return previewSort === 'desc' ? tb.localeCompare(ta) : ta.localeCompare(tb);
    });
  }, [previewWords, previewTonal, previewSort, excludeKeywords, excludePlatforms]);

  if (!isOpen) return null;

  const handleAddKeyword = () => {
    const val = keywordInput.trim();
    if (!val) return;
    if (keywords.includes(val)) {
      setErrorMessage('该关键词组已存在');
      return;
    }
    if (keywords.length >= MAX_KEYWORD_GROUPS) {
      setErrorMessage(`最多支持添加 ${MAX_KEYWORD_GROUPS} 组关键词`);
      return;
    }
    setKeywords([...keywords, val]);
    setKeywordInput('');
    setErrorMessage('');
  };

  const commitExcludeKeywords = () => {
    const tokens = splitBySpaceOnly(excludeInput);
    if (!tokens.length) return;
    setExcludeKeywords((prev) => Array.from(new Set([...prev, ...tokens])));
    setExcludeInput('');
  };

  const commitExcludePlatforms = () => {
    const tokens = splitBySpaceOnly(excludePlatformInput);
    if (!tokens.length) return;
    setExcludePlatforms((prev) => Array.from(new Set([...prev, ...tokens])));
    setExcludePlatformInput('');
  };

  const handleKeywordChange = (index: number, val: string) => {
    setKeywords((prev) => prev.map((k, i) => (i === index ? val : k)));
  };

  const handleKeywordRemove = (index: number) => {
    setKeywords((prev) => prev.filter((_, i) => i !== index));
    setCheckedKeywords((prev) =>
      prev.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i)),
    );
  };

  const toggleKeywordChecked = (index: number) => {
    setCheckedKeywords((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    );
  };

  const openDataPreview = (words: string[]) => {
    commitExcludeKeywords();
    commitExcludePlatforms();
    const cleaned = Array.from(new Set(words.map((w) => w.trim()).filter(Boolean)));
    setPreviewWords(cleaned.length ? cleaned : keywords.filter((k) => k.trim()));
    setIsPreviewOpen(true);
  };

  const openCheckedPreview = () => {
    const picked = checkedKeywords.map((i) => keywords[i]).filter((w) => w && w.trim());
    openDataPreview(picked);
  };

  const handleAddTopicTag = (tag: string) => {
    const clean = tag.replace(/#/g, '').trim();
    if (!clean) return;
    setTopicKeywords((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  };

  const renderHighlightedTitle = (title: string, words: string[]) => {
    const tokens = Array.from(
      new Set(words.flatMap((w) => w.split(/\s+/)).filter((t) => t.length > 0)),
    );
    if (!tokens.length) return title;
    const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    return title.split(regex).map((part, index) =>
      tokens.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
        <span key={index} className="text-red-600 font-bold">
          {part}
        </span>
      ) : (
        part
      ),
    );
  };

  /** AI 识别：与 V8 PC 端一致，提取标题、起止时间、5-10 组词（每组 ≤ 4 词含主体/事件/地点）及话题关键词 */
  const handleAiExtract = () => {
    const raw = promptText.trim();
    if (!raw) {
      setErrorMessage('请先输入原文链接或事件内容描述');
      return;
    }
    setErrorMessage('');
    setIsExtracting(true);

    window.setTimeout(() => {
      const { title, groups, topicTags } = buildV8AlignedKeywordGroups(raw);
      if (title) setName(title);

      const now = new Date();
      const end = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      setStartDate(now.toISOString().slice(0, 10));
      setStartTime(
        `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      );
      setEndDate(end.toISOString().slice(0, 10));
      setEndTime(
        `${end.getHours().toString().padStart(2, '0')}:${end.getMinutes().toString().padStart(2, '0')}`,
      );

      setKeywords((prev) => Array.from(new Set([...prev, ...groups])).slice(0, MAX_KEYWORD_GROUPS));
      setTopicKeywords((prev) => Array.from(new Set([...prev, ...topicTags])));
      setIsExtracting(false);
    }, 600);
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('请输入话题名称');
      return;
    }
    if (trimmedName.length > 25) {
      setErrorMessage('话题名称最多25个字');
      return;
    }
    const finalKeywords = [...keywords, ...topicKeywords].filter((k) => k.trim());
    if (finalKeywords.length === 0) {
      setErrorMessage('请至少配置 1 组关键词或话题关键词');
      return;
    }
    if (!startDate || !endDate) {
      setErrorMessage('请填写话题开始时间与结束时间');
      return;
    }
    if (endDate > maxFuture3DayDate) {
      setErrorMessage(`结束日期不可超过未来3天（最晚 ${maxFuture3DayDate} 23:59:59）`);
      return;
    }

    const finalExcludes = Array.from(
      new Set([...excludeKeywords, ...splitBySpaceOnly(excludeInput)]),
    );
    const finalExcludePlatforms = Array.from(
      new Set([...excludePlatforms, ...splitBySpaceOnly(excludePlatformInput)]),
    );

    const toFull = (d: string, t: string) => `${d} ${t || '00:00'}:00`;
    onSaveScheme({
      id: editingScheme?.id,
      name: trimmedName,
      type: editingScheme?.type || (sourceAlert ? 'AI分析' : '自建汇总'),
      status: editingScheme?.status || '开启',
      startTime: toFull(startDate, startTime),
      endTime: toFull(endDate, endTime),
      keywords: finalKeywords,
      excludeKeywords: finalExcludes,
      excludePlatforms: finalExcludePlatforms,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="新建话题汇总"
        className="absolute inset-0 z-55 flex flex-col justify-end select-none"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        />

        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full h-full bg-white shadow-2xl flex flex-col overflow-hidden z-10"
        >
          <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

          {/* Drawer Header */}
          <div className="px-5 py-2.5 border-b border-neutral-100 flex items-center justify-between shrink-0">
            <span className="text-[16px] font-bold text-neutral-900">
              {editingScheme
                ? '编辑话题汇总'
                : sourceAlert
                  ? 'AI分析汇总配置'
                  : '新建话题汇总'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="tap-44 w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-500 hover:bg-neutral-200 active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMessage && (
            <div className="mx-5 mt-2.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold shrink-0">
              {errorMessage}
            </div>
          )}

          {/* Form Scrollable Fields */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-left">
            {/* 0. 汇总规则配置（从监测信息发起 AI 分析时隐藏链接/原文输入区，直接展示已提取结果） */}
            {!hideAiInput ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#5C2B1D]">汇总规则配置</span>
                </div>
                <div className="relative">
                  <textarea
                    value={promptText}
                    maxLength={MAX_AI_INPUT_LENGTH}
                    onChange={(e) => {
                      setPromptText(e.target.value.slice(0, MAX_AI_INPUT_LENGTH));
                      setErrorMessage('');
                    }}
                    rows={3}
                    placeholder="支持输入原文链接或输入事件内容描述进行提取事件关键词组"
                    aria-label="汇总规则配置输入框"
                    className="w-full resize-none px-3 py-2 pb-6 rounded-xl bg-white border border-[#E2DCCE] text-xs text-neutral-800 placeholder-neutral-400 outline-none focus:border-[#8C6B39] transition-all font-medium leading-relaxed"
                  />
                  <div className="absolute right-2.5 bottom-1.5 text-[10.5px] font-mono tabular-nums text-neutral-400 pointer-events-none">
                    <span className={promptText.length >= MAX_AI_INPUT_LENGTH ? 'text-rose-600 font-bold' : ''}>
                      {promptText.length}
                    </span>
                    <span> / {MAX_AI_INPUT_LENGTH}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAiExtract}
                  disabled={isExtracting || !promptText.trim()}
                  className="w-full h-[38px] rounded-xl bg-[#593E1A] hover:bg-[#3B2810] disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-all"
                >
                  {isExtracting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{isExtracting ? '提取中…' : '提取关键词组'}</span>
                </button>
              </div>
            ) : null}

            {/* 1. 话题名称 */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 flex items-center gap-1">
                <span className="text-rose-500">*</span>
                <span>话题名称</span>
              </label>
              <input
                type="text"
                maxLength={25}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMessage('');
                }}
                placeholder="例如：陕西省老旧小区供水排查整治"
                aria-label="话题名称"
                className="w-full h-[40px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium"
              />
            </div>

            {/* 2. 开始时间 & 结束时间 */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#8C6B39]" />
                <span className="text-xs font-bold text-neutral-700">汇总时间</span>
                <span className="text-rose-500">*</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTimePickerTab('start');
                    setErrorMessage('');
                  }}
                  className="text-left p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-[#e6d4ae] active:scale-[0.98] transition-all cursor-pointer"
                  aria-label="选择开始时间"
                >
                  <div className="flex items-center gap-1 text-[10px] font-bold text-neutral-500">
                    <CalendarDays className="w-3 h-3" />
                    <span>开始时间</span>
                  </div>
                  <div className="mt-1 text-[12.5px] font-bold text-neutral-800 tabular-nums">
                    {startDate || '未设置'} <span className="text-[#8C6B39]">{startTime || '00:00'}</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimePickerTab('end');
                    setErrorMessage('');
                  }}
                  className="text-left p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-[#e6d4ae] active:scale-[0.98] transition-all cursor-pointer"
                  aria-label="选择结束时间"
                >
                  <div className="flex items-center gap-1 text-[10px] font-bold text-neutral-500">
                    <CalendarDays className="w-3 h-3" />
                    <span>结束时间</span>
                  </div>
                  <div className="mt-1 text-[12.5px] font-bold text-neutral-800 tabular-nums">
                    {endDate || '未设置'} <span className="text-[#8C6B39]">{endTime || '00:00'}</span>
                  </div>
                </button>
              </div>
            </div>

            {/* 3. 关键词组（与 V8 一致：支持多行输入与主副词组合输入两种形式） */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-neutral-700 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-[#8C6B39]" />
                  <span>关键词组</span>
                  <span className="text-rose-500">*</span>
                  <span className="text-[11px] font-normal text-neutral-400">
                    ({keywords.length}/{MAX_KEYWORD_GROUPS})
                  </span>
                </label>
                <div className="inline-flex rounded-lg bg-[#f3eee4] p-0.5 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => setKwInputMode('multiline')}
                    className={`px-2 py-0.5 rounded-md font-bold cursor-pointer transition-colors ${
                      kwInputMode === 'multiline'
                        ? 'bg-white text-[#593E1A] shadow-2xs'
                        : 'text-neutral-500'
                    }`}
                  >
                    多行输入
                  </button>
                  <button
                    type="button"
                    onClick={() => setKwInputMode('combo')}
                    className={`px-2 py-0.5 rounded-md font-bold cursor-pointer transition-colors ${
                      kwInputMode === 'combo'
                        ? 'bg-white text-[#593E1A] shadow-2xs'
                        : 'text-neutral-500'
                    }`}
                  >
                    主副词组合
                  </button>
                </div>
              </div>

              {kwInputMode === 'multiline' ? (
                <div className="space-y-1.5">
                  <textarea
                    rows={3}
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    placeholder="支持多行输入，一行一组词（同组词用空格隔开）"
                    aria-label="多行输入关键词组"
                    className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium resize-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!keywordInput.trim()}
                      onClick={() => {
                        const lines = keywordInput
                          .split(/[\r\n]+/)
                          .map((l) => l.trim().replace(/\s+/g, ' '))
                          .filter(Boolean);
                        if (lines.length === 0) return;
                        setKeywords((prev) =>
                          Array.from(new Set([...prev, ...lines])).slice(0, MAX_KEYWORD_GROUPS)
                        );
                        setKeywordInput('');
                        setErrorMessage('');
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
                      value={primaryKwInput}
                      onChange={(e) => setPrimaryKwInput(e.target.value)}
                      placeholder="输入主关键词"
                      aria-label="主关键词"
                      className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium resize-none"
                    />
                    <textarea
                      rows={3}
                      value={secondaryKwInput}
                      onChange={(e) => setSecondaryKwInput(e.target.value)}
                      placeholder="输入副关键词"
                      aria-label="副关键词"
                      className="w-full p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium resize-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!primaryKwInput.trim() || !secondaryKwInput.trim()}
                      onClick={() => {
                        const primaries = Array.from(
                          new Set(primaryKwInput.split(/[\r\n]+/).map((s) => s.trim()).filter(Boolean))
                        );
                        const secondaries = Array.from(
                          new Set(secondaryKwInput.split(/[\r\n]+/).map((s) => s.trim()).filter(Boolean))
                        );
                        const combined: string[] = [];
                        for (const p of primaries) {
                          for (const s of secondaries) {
                            combined.push(`${p} ${s}`);
                          }
                        }
                        if (combined.length > 0) {
                          setKeywords((prev) =>
                            Array.from(new Set([...prev, ...combined])).slice(0, MAX_KEYWORD_GROUPS)
                          );
                          setPrimaryKwInput('');
                          setSecondaryKwInput('');
                          setErrorMessage('');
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

              {keywords.length > 0 && (
                <div className="space-y-1.5 pt-0.5">
                  {keywords.map((kw, idx) => {
                    const checked = checkedKeywords.includes(idx);
                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-1.5 px-1.5 py-1 rounded-xl border transition-colors ${
                          !hidePreview && checked ? 'bg-[#FAF6EE] border-[#e6d4ae]' : 'bg-neutral-50 border-neutral-200'
                        }`}
                      >
                        {!hidePreview && (
                          <button
                            type="button"
                            onClick={() => toggleKeywordChecked(idx)}
                            aria-label={checked ? `取消选中第${idx + 1}组` : `选中第${idx + 1}组`}
                            className="shrink-0 p-0.5 cursor-pointer text-[#8C6B39]"
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 text-neutral-400" />
                            )}
                          </button>
                        )}
                        <input
                          type="text"
                          value={kw}
                          onChange={(e) => handleKeywordChange(idx, e.target.value)}
                          aria-label={`关键词组${idx + 1}`}
                          className="flex-1 min-w-0 h-[32px] px-2 rounded-lg bg-white border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] transition-all font-medium"
                        />
                        {!hidePreview && (
                          <button
                            type="button"
                            onClick={() => openDataPreview([kw])}
                            disabled={!kw.trim()}
                            aria-label={`预览第${idx + 1}组关键词数据`}
                            title="预览该组关键词数据"
                            className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-[#8C6B39] hover:bg-[#FAF6EE] active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleKeywordRemove(idx)}
                          aria-label={`删除第${idx + 1}组关键词`}
                          className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-rose-500 hover:bg-rose-50 active:scale-95 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}

                  {!hidePreview && (
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[10.5px] text-neutral-400">
                        已选 {checkedKeywords.length} 组
                      </span>
                      <button
                        type="button"
                        onClick={openCheckedPreview}
                        disabled={keywords.length === 0}
                        className="h-7 px-2.5 rounded-lg bg-[#FAF6EE] border border-[#e6d4ae] text-[#593E1A] text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#8C6B39]" />
                        <span>匹配数据{checkedKeywords.length ? `(${checkedKeywords.length})` : ''}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 5. 排除词（无 AI 备注、无 - 前缀） */}
            <div className="space-y-1.5 pt-2 border-t border-neutral-100">
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <label className="text-xs font-bold text-neutral-700">
                  排除词 ({excludeKeywords.length})
                </label>
              </div>
              <input
                type="text"
                value={excludeInput}
                onChange={(e) => setExcludeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitExcludeKeywords();
                  }
                }}
                onBlur={commitExcludeKeywords}
                placeholder="输入排除关键词后按回车，支持空格批量输入"
                aria-label="排除词"
                className="w-full h-[38px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium"
              />
              {excludeKeywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {excludeKeywords.map((ex) => (
                    <span
                      key={ex}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-medium text-rose-700"
                    >
                      <span>{ex}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExcludeKeywords((prev) => prev.filter((k) => k !== ex))
                        }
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

            {/* 6. 排除平台（无 AI 备注、无 - 前缀） */}
            <div className="space-y-1.5 pt-2 border-t border-neutral-100">
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <label className="text-xs font-bold text-neutral-700">
                  排除平台 ({excludePlatforms.length})
                </label>
              </div>
              <input
                type="text"
                value={excludePlatformInput}
                onChange={(e) => setExcludePlatformInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitExcludePlatforms();
                  }
                }}
                onBlur={commitExcludePlatforms}
                placeholder="输入具体来源网站或平台后按回车，支持空格批量输入"
                aria-label="排除平台"
                className="w-full h-[38px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 outline-none focus:border-[#8C6B39] focus:bg-white transition-all font-medium"
              />
              {excludePlatforms.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {excludePlatforms.map((plat) => (
                    <span
                      key={plat}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FDFCFA] border border-[#D9C6A3] text-[11px] font-medium text-[#5C2B1D]"
                    >
                      <span>{plat}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExcludePlatforms((prev) => prev.filter((p) => p !== plat))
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

          {/* Bottom Action Footer */}
          <div className="px-5 py-3 border-t border-neutral-100 bg-white grid grid-cols-2 gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-[42px] rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold cursor-pointer transition-colors"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="h-[42px] rounded-xl bg-[#593E1A] hover:bg-[#3B2810] text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
            >
              {submitLabelOverride || (editingScheme ? '保存修改' : '开始汇总')}
            </button>
          </div>
        </motion.div>

        {/* 数据预览抽屉（精简展示：调性、标题、平台作者、发布时间 + 底部固定「匹配话题」按钮） */}
        <AnimatePresence>
          {isPreviewOpen && (
            <div
              className="absolute inset-0 z-[60] flex flex-col justify-end"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="absolute inset-0 bg-black/50"
                onClick={() => {
                  setIsPreviewOpen(false);
                  setPreviewPanelTab('preview');
                }}
              />
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 260 }}
                className="relative w-full h-[84%] bg-[#f7f1e3] rounded-t-[24px] shadow-2xl flex flex-col overflow-hidden"
              >
                <div className="w-9 h-1 rounded-full bg-[#d9cdb4] mx-auto mt-2.5 shrink-0" />
                <div className="px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-[#e8dec9]">
                  <div className="min-w-0 flex items-center gap-2">
                    {previewPanelTab === 'topics' ? (
                      <button
                        type="button"
                        onClick={() => setPreviewPanelTab('preview')}
                        className="text-xs font-bold text-[#8C6B39] px-2 py-1 rounded-lg bg-white border border-[#e5dcc8] cursor-pointer"
                      >
                        返回预览
                      </button>
                    ) : (
                      <Eye className="w-[17px] h-[17px] text-[#8C6B39]" />
                    )}
                    <div>
                      <h3 className="text-[15px] font-bold text-[#2c2012]">
                        {previewPanelTab === 'topics' ? '匹配话题' : '信息预览'}
                      </h3>
                      {previewPanelTab === 'preview' && (
                        <p className="text-[11px] text-[#8c7d63]">
                          总量 <strong className="text-[#c44536] font-mono text-[13px]">{previewAlerts.length}</strong> 条
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPreviewOpen(false);
                      setPreviewPanelTab('preview');
                    }}
                    aria-label="关闭信息预览"
                    className="tap-44 shrink-0 w-8 h-8 rounded-full bg-[#e7e1d2] flex items-center justify-center text-[#6d5f48] active:scale-95 transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {previewPanelTab === 'preview' ? (
                  <>
                    {/* 顶行筛选：调性 + 发布时间排序 */}
                    <div className="px-4 py-2 bg-[#fbf8f0] border-b border-[#e8dec9] flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        {(['all', '正面', '中性', '负面'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setPreviewTonal(t)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              previewTonal === t
                                ? 'bg-[#593E1A] text-white'
                                : 'bg-white text-[#6d5f48] border border-[#e5dcc8]'
                            }`}
                          >
                            {t === 'all' ? '全部' : t}
                          </button>
                        ))}
                      </div>
                      <select
                        value={previewSort}
                        onChange={(e) => setPreviewSort(e.target.value as 'desc' | 'asc')}
                        className="h-7 px-2 rounded-lg bg-white border border-[#e5dcc8] text-[11px] text-[#593E1A] outline-none"
                      >
                        <option value="desc">发布时间倒序</option>
                        <option value="asc">发布时间正序</option>
                      </select>
                    </div>

                    {/* 精简列表：仅展示调性、标题、平台作者、发布时间 */}
                    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
                      {previewAlerts.length === 0 ? (
                        <div className="py-16 flex flex-col items-center text-[#8c7d63]">
                          <Search className="w-10 h-10 text-[#c4b79c] mb-2" />
                          <p className="text-xs font-bold text-[#593E1A]">未查询到数据</p>
                        </div>
                      ) : (
                        previewAlerts.map((item) => {
                          const sentLabel =
                            item.sentiment === '正'
                              ? '正面'
                              : item.sentiment === '负'
                                ? '负面'
                                : '中性';
                          const sentCls =
                            item.sentiment === '正'
                              ? 'bg-[#e9f6ee] text-[#1b673d] border-[#a9dcbc]'
                              : item.sentiment === '负'
                                ? 'bg-[#fdeae4] text-[#b53220] border-[#f4c5b9]'
                                : 'bg-[#f5efe0] text-[#7a6a52] border-[#e6dbc4]';
                          return (
                            <article
                              key={item.id}
                              className="bg-white rounded-xl p-3 border border-[#eae1cf] shadow-2xs space-y-2"
                            >
                              <div className="flex items-start gap-1.5">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 mt-0.5 ${sentCls}`}>
                                  {sentLabel}
                                </span>
                                <h4 className="text-[13px] font-bold text-[#2c2012] leading-snug line-clamp-1 flex-1 min-w-0">
                                  {renderHighlightedTitle(
                                    item.title,
                                    previewWords.length ? previewWords : item.highlightedTitleWords || []
                                  )}
                                </h4>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[#8c7d63]">
                                <span className="truncate">
                                  {item.source}{item.author ? ` · ${item.author}` : ''}
                                </span>
                                <span className="font-mono tabular-nums shrink-0">
                                  {item.time}
                                </span>
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>

                    {/* 底部固定「匹配话题」按钮 */}
                    <div className="px-4 py-3 bg-white border-t border-[#e8dec9] shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const platforms = ['抖音', '微博', '快手', '小红书'];
                          const linked = Array.from(
                            new Set(
                              (keywords.length ? keywords : [name || '热点事件'])
                                .slice(0, 5)
                                .map((k, idx) => `${platforms[idx % platforms.length]}#${k.replace(/\s+/g, '')}#`)
                            )
                          );
                          const similar = [
                            '新浪微博#官方通报最新进展#',
                            '抖音#实地探访整改现场#',
                            '小红书#市民热议长效机制#',
                            '快手#多部门联合专项排查#',
                            '新浪微博#权威回应公众关切#',
                          ].filter((t) => !linked.includes(t));
                          setLinkedTopicTags(linked);
                          setDataTopicTags(similar);
                          setPreviewPanelTab('topics');
                        }}
                        className="w-full h-10 rounded-xl bg-[#593E1A] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer shadow-xs"
                      >
                        <Hash className="w-4 h-4" />
                        <span>匹配话题</span>
                      </button>
                    </div>
                  </>
                ) : (
                  /* 匹配话题视图：上「关键词匹配话题」+ 下「数据匹配话题」，统一滚动，功能与 V8 一致 */
                  <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
                    {/* 上半部分：关键词匹配话题 */}
                    <div className="bg-white rounded-2xl p-3.5 border border-[#eae1cf] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[#2c2012]">
                          关键词匹配话题（{linkedTopicTags.length}）
                        </span>
                      </div>
                      {linkedTopicTags.length === 0 ? (
                        <div className="py-5 text-center text-xs text-[#8c7d63]">
                          暂无关键词匹配话题，可从下方添加
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {linkedTopicTags.map((tag) => {
                            const cleanKw = tag.replace(/^[^#]*#/, '').replace(/#$/, '').trim();
                            const href = tag.includes('微博')
                              ? `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${cleanKw}#`)}`
                              : tag.includes('抖音')
                                ? `https://www.douyin.com/search/${encodeURIComponent(cleanKw)}`
                                : tag.includes('小红书')
                                  ? `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(cleanKw)}`
                                  : `https://www.kuaishou.com/search/video?searchKey=${encodeURIComponent(cleanKw)}`;
                            return (
                              <div
                                key={tag}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#faf6ec] border border-[#eae1cf] text-xs"
                              >
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#2c2012] font-semibold truncate flex-1"
                                >
                                  {tag}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLinkedTopicTags((prev) => prev.filter((x) => x !== tag));
                                    setDataTopicTags((prev) => (prev.includes(tag) ? prev : [tag, ...prev]));
                                    setKeywords((prev) => prev.filter((k) => k.replace(/\s+/g, '') !== cleanKw));
                                  }}
                                  className="text-rose-600 text-[11px] font-bold px-2 py-0.5 rounded bg-rose-50 cursor-pointer shrink-0"
                                >
                                  删除
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* 下半部分：数据匹配话题 */}
                    <div className="bg-white rounded-2xl p-3.5 border border-[#eae1cf] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[#2c2012]">
                          数据匹配话题（{dataTopicTags.length}）
                        </span>
                      </div>
                      {dataTopicTags.length === 0 ? (
                        <div className="py-5 text-center text-xs text-[#8c7d63]">
                          暂无相似的数据匹配话题
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {dataTopicTags.map((tag) => {
                            const cleanKw = tag.replace(/^[^#]*#/, '').replace(/#$/, '').trim();
                            const href = tag.includes('微博')
                              ? `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${cleanKw}#`)}`
                              : tag.includes('抖音')
                                ? `https://www.douyin.com/search/${encodeURIComponent(cleanKw)}`
                                : tag.includes('小红书')
                                  ? `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(cleanKw)}`
                                  : `https://www.kuaishou.com/search/video?searchKey=${encodeURIComponent(cleanKw)}`;
                            return (
                              <div
                                key={tag}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#fdfbf7] border border-[#efe6d4] text-xs"
                              >
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#2c2012] truncate flex-1"
                                >
                                  {tag}
                                </a>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDataTopicTags((prev) => prev.filter((x) => x !== tag));
                                      setLinkedTopicTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
                                      if (cleanKw) {
                                        setKeywords((prev) =>
                                          prev.includes(cleanKw) ? prev : [...prev, cleanKw]
                                        );
                                      }
                                    }}
                                    className="text-[#2563EB] text-[11px] font-bold cursor-pointer"
                                  >
                                    添加
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDataTopicTags((prev) => prev.filter((x) => x !== tag))}
                                    className="text-rose-600 text-[11px] font-bold cursor-pointer"
                                  >
                                    删除
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {timePickerTab && (
          <DatePickerHalfSheet
            startDate={startDate}
            endDate={endDate}
            startTime={startTime}
            endTime={endTime}
            allowFuture
            initialTab={timePickerTab}
            onCancel={() => setTimePickerTab(null)}
            onConfirm={(range) => {
              setStartDate(range.startDate);
              setStartTime(range.startTime);
              setEndDate(range.endDate);
              setEndTime(range.endTime);
              setErrorMessage('');
              setTimePickerTab(null);
            }}
          />
        )}
      </div>
    </AnimatePresence>
  );
}
