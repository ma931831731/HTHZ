import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, Star, Copy, Check, Trash2, Repeat2, MessageCircle, Heart, FolderMinus, Eye, ExternalLink, Sparkles } from 'lucide-react';
import { keyActivate, useEscapeClose } from '../utils/a11y';
import { copyText } from '../utils/clipboard';
import type { AlertItem } from '../types';
import {
  formatFeedTime,
  sourceBadge,
  videoDuration,
  platformCategoryOf,
  engagementOf,
  formatEngagement,
  copyDigestOf,
  hasOriginalLink,
} from '../utils/feed';

export interface MonitorFeedCardProps {
  key?: string;
  item: AlertItem;
  onCardClick: () => void;
  renderHighlightedTitle: (title: string, words: string[]) => React.ReactNode;
  isStoredInRepo?: boolean;
  /** 收藏＝入库：点击后打开仓库选择抽屉 */
  onOpenRepoDrawer?: (item: AlertItem) => void;
  /** 数据仓库列表专用：传了就把「入库星标」换成「移出数仓」按钮，不再显示加入语义的图标。 */
  onRemoveFromRepo?: (item: AlertItem) => void;
  /** 语音播报：只有推送预警会用到，监测信息流不传则不渲染 */
  onPlay?: () => void;
  isPlaying?: boolean;
  /** 溯源行：数据仓库专用，回答「这条凭什么进我的库」。不传则整行不渲染 */
  provenance?: { scheme: string; hits: string[] } | null;
  /** 未读点：机构级未读（一人已读=全员已读），只在数据仓库出现 */
  unread?: boolean;
  /** 把第一行的时间换成入库时间（仓库默认按入库时间排序与筛选，发布时间会误导） */
  showCollectTime?: boolean;
  /** 删除：不传则只渲染按钮不执行（原型里各页面自行决定删除语义） */
  onDelete?: (item: AlertItem) => void;
  /** 监测信息流发起 AI 分析（点击弹出提示 -> 预览与调整关键词/时间 -> 开始汇总） */
  onAiAnalyze?: (item: AlertItem) => void;
  /** 操作区形态：preview 用于「新建话题汇总 - 数据预览」，收起收藏/复制，只留「打开原文」。 */
  actionMode?: 'default' | 'preview';
}

/**
 * 信息流卡片（DESIGN §6.12.3）
 *
 * 版式只决定「文字和图片/视频谁先谁后」，元素集合固定为十一个：
 * 来源 · 作者 · 标题 · 摘要 · 调性 · 平台分类 · 媒体属性 · 媒体级别 ·
 * 转发/评论/点赞 · 收藏/复制/删除 · 发布时间。
 * 广播 / 电视同样有「复制」，只是通报模板里不写「原文链接」（DESIGN §6.12.7）。
 *
 * 四种骨架：
 * 1) 竖版短视频：左竖图（3:4，带播放钮与时长）+ 右文案
 * 2) 横版视频 / 电视：标题摘要全宽，下面是 16:9 通栏播放器
 * 3) 图文 / 图片：文案在左，单图右浮 96×72；多图在文案下方三列
 * 4) 纯文字 / 广播：无图，广播用音频条占媒体位
 */
export default function MonitorFeedCard({
  item,
  onCardClick,
  renderHighlightedTitle,
  isStoredInRepo = false,
  onOpenRepoDrawer,
  onRemoveFromRepo,
  onPlay,
  isPlaying = false,
  provenance,
  unread = false,
  showCollectTime = false,
  onDelete,
  onAiAnalyze,
  actionMode = 'default',
}: MonitorFeedCardProps) {
  const badge = sourceBadge(item);
  const time = formatFeedTime(item);
  const cat = platformCategoryOf(item);
  const eng = engagementOf(item);
  // 无障碍：四项里哪项有值就读哪项，广播（全 0）整段不读，避免"阅读 0，点赞 0"
  const engLabel = [
    eng.reads > 0 ? `阅读 ${formatEngagement(eng.reads)}` : '',
    eng.forwards > 0 ? `转发 ${formatEngagement(eng.forwards)}` : '',
    eng.comments > 0 ? `评论 ${formatEngagement(eng.comments)}` : '',
    eng.likes > 0 ? `点赞 ${formatEngagement(eng.likes)}` : '',
  ].filter(Boolean).join('，');

  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  useEscapeClose(() => setConfirming(false), confirming);
  // 广播的播放在音频条里；调用方传了 onPlay（推送预警的语音播报）就交给它，否则本地起停
  const [audioLocal, setAudioLocal] = useState(false);
  const playing = onPlay ? isPlaying : audioLocal;

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  // 入库时间只到分钟；跨天补月日，当天只给时分——时间位上多一个字就会把来源挤掉
  const collectLabel = showCollectTime && item.collectTime
    ? (() => {
        const [d, t = ''] = item.collectTime.split(' ');
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        return d === todayStr ? `入库 ${t.slice(0, 5)}` : `入库 ${d.slice(5)}`;
      })()
    : null;

  /* ── 标签行：调性 → 平台分类 → 媒体属性 → 媒体级别 ── */
  const tags: { text: string; cls: string }[] = [];
  if (item.sentiment === '负') {
    tags.push({ text: '负面', cls: 'bg-[#fdeae4] text-[#b53220] border-[#f4c5b9]' });
  } else if (item.sentiment === '正') {
    tags.push({ text: '正面', cls: 'bg-[#e9f6ee] text-[#1b673d] border-[#a9dcbc]' });
  } else {
    tags.push({ text: '中性', cls: 'bg-[#f5efe0] text-[#8c7d63] border-[#eadfc8]' });
  }
  tags.push({ text: cat, cls: 'bg-[#f1ece0] text-[#7a6a52] border-[#e6dbc4]' });
  if (item.mediaAttribute) {
    tags.push({ text: item.mediaAttribute, cls: 'bg-[#fdf6e6] text-[#94600f] border-[#f2d9a3]' });
  }
  if (item.mediaLevel6 && item.mediaAttribute !== '商业媒体') {
    tags.push({ text: item.mediaLevel6.replace('媒体', ''), cls: 'bg-transparent text-[#8c7d63] border-[#eadfc8]' });
  }

  const images = item.images ?? [];
  const n = images.length;
  const moreCount = n > 3 ? n - 3 : 0;
  const layout = item.imageLayout;
  const isVertical = layout === 'vertical-video';
  const isHorizontal = layout === 'horizontal-video' || layout === 'tv';
  const isAudio = layout === 'broadcast';
  const isTextOnly = layout === 'plain-text' || layout === 'newspaper-without-cover';
  const isGrid = n >= 2 && !isVertical && !isHorizontal && !isAudio;

  const title = (size: 'lg' | 'md' = 'lg') => (
    <h2
      className={`${size === 'lg' ? 'text-[15px]' : 'text-[13.5px]'} font-semibold text-[#2c2012] leading-[1.45] line-clamp-2 text-left`}
    >
      {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
    </h2>
  );

  const summary = (lines: 2 | 3, size: 'lg' | 'md' = 'lg') => (
    item.aiSummary ? (
      <p
        className={`mt-1 text-[#6d5f48] text-left ${size === 'lg' ? 'text-[13px] leading-[1.6]' : 'text-[12px] leading-[1.55]'} ${
          lines === 3 ? 'line-clamp-3' : 'line-clamp-2'
        }`}
      >
        {item.aiSummary}
      </p>
    ) : null
  );

  /* ── 竖版短视频：左侧 3:4 封面（播放钮 + 右下时长） ── */
  const verticalCover = (
    <div className="relative w-[106px] shrink-0 aspect-[3/4] rounded-[10px] overflow-hidden bg-[#f5eddd]">
      {images[0] && (
        <img src={images[0]} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/[.10] via-transparent to-black/[.30]" aria-hidden="true" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[30px] h-[30px] rounded-full bg-white/[.94] flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.22)]">
          <Play className="w-[11px] h-[11px] text-[#2c2012] fill-current translate-x-[0.5px]" />
        </div>
      </div>
      <span className="absolute right-1 bottom-1 px-1 py-[2px] rounded-[3px] bg-black/65 text-white text-[9.5px] leading-none tabular-nums">
        {videoDuration(item)}
      </span>
    </div>
  );

  /* ── 横版视频 / 电视：16:9 通栏 + 40px 播放钮 + 右下时长 ── */
  const horizontalMedia = (
    <div className="relative mt-2 w-full aspect-video rounded-[10px] overflow-hidden bg-[#f5eddd]">
      {images[0] && (
        <img src={images[0]} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" aria-hidden="true" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[42px] h-[42px] rounded-full bg-white/[.94] flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.22)]">
          <Play className="w-[15px] h-[15px] text-[#2c2012] fill-current translate-x-[1px]" />
        </div>
      </div>
      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-[2px] rounded-[4px] bg-black/60 text-white text-[10px] font-medium tabular-nums">
        {videoDuration(item)}
      </span>
    </div>
  );

  /* ── 广播：深色音频条占媒体位。左侧唱片 + 中间声波 + 右侧时长与唯一的播放键 ── */
  const audioBar = (
    <div className="mt-2 flex items-center gap-2.5 h-[52px] pl-2.5 pr-2 rounded-[12px] bg-[#2c2012]">
      <span className={`w-7 h-7 rounded-full bg-[#4a3a22] flex items-center justify-center shrink-0 ${playing ? 'animate-spin [animation-duration:3s]' : ''}`} aria-hidden="true">
        <span className="relative w-[13px] h-[13px] rounded-full border border-[#ffd98c]/70 flex items-center justify-center">
          <span className="w-[3px] h-[3px] rounded-full bg-[#ffd98c]" />
        </span>
      </span>
      <div className="flex-1 min-w-0 flex items-center gap-[2px] h-6" aria-hidden="true">
        {[9, 15, 22, 12, 18, 26, 14, 8, 19, 28, 16, 10, 23, 13, 7, 20, 27, 11, 17, 9, 21, 14, 24, 10].map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-full transition-colors"
            style={{ height: h, backgroundColor: playing && i < 16 ? '#ffd98c' : '#6b5636' }}
          />
        ))}
      </div>
      <span className="text-[10.5px] text-[#c9b98f] tabular-nums shrink-0">{videoDuration(item)}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (onPlay) onPlay();
          else setAudioLocal((v) => !v);
        }}
        aria-label={playing ? '暂停音频' : '播放音频'}
        aria-pressed={playing}
        className="w-7 h-7 rounded-full border border-[#ffd98c]/45 bg-white/[.06] flex items-center justify-center shrink-0 cursor-pointer active:bg-white/[.14] transition-colors"
      >
        {playing
          ? <Pause className="w-[11px] h-[11px] text-[#ffd98c]" />
          : <Play className="w-[11px] h-[11px] text-[#ffd98c] fill-current translate-x-[0.5px]" />}
      </button>
    </div>
  );

  /* ── 多图：2 张两列 4:3，3 张以上三列 1:1，超过 3 张末格叠 +N ── */
  const imageGrid = (
    <div className={`mt-2 grid gap-1 ${n === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
      {images.slice(0, 3).map((img, idx) => (
        <div
          key={idx}
          className={`relative rounded-[8px] overflow-hidden bg-[#f5eddd] ${n === 2 ? 'aspect-[4/3]' : 'aspect-square'}`}
        >
          <img src={img} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          {idx === 2 && moreCount > 0 && (
            <div className="absolute inset-0 bg-black/45 flex items-center justify-center text-white text-[13px] font-semibold">
              +{moreCount}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <>
    <article
      role="button"
      tabIndex={0}
      aria-label={`${unread ? '未读，' : ''}${item.sentimentLabel}，${item.source}，${item.title}，${cat}，${collectLabel ?? time}${engLabel ? `，${engLabel}` : ''}${provenance?.scheme ? `，来自${provenance.scheme}` : ''}`}
      onClick={onCardClick}
      onKeyDown={keyActivate(onCardClick)}
      className="bg-white rounded-[14px] border border-[#e8dcc2] px-3.5 pt-3 pb-2.5 shadow-[0_1px_3px_rgba(92,62,20,0.06)] active:bg-[#fdfaf2] transition-colors cursor-pointer"
    >
      {/* ── 第一行：未读点 · 来源 · 作者 …… 时间（仓库态换成入库时间） ── */}
      <div className="flex items-center gap-1.5">
        {unread && <span className="w-[5px] h-[5px] rounded-full bg-[#b3771c] shrink-0" aria-hidden="true" />}
        <span
          className="w-[15px] h-[15px] rounded-full flex items-center justify-center text-white text-[8.5px] font-extrabold leading-none shrink-0"
          style={{ backgroundColor: badge.bg }}
          aria-hidden="true"
        >
          {badge.text}
        </span>
        <span className="text-[11.5px] font-semibold text-[#6d5f48] truncate max-w-[38%]">{item.source}</span>
        {item.author && (
          <>
            <span className="text-[10px] text-[#c4b79c]" aria-hidden="true">·</span>
            <span className="text-[10.5px] text-[#a8987a] truncate max-w-[32%]">{item.author}</span>
          </>
        )}
        <span className={`ml-auto text-[10.5px] tabular-nums shrink-0 ${collectLabel ? 'text-[#b3771c] font-semibold' : 'text-[#a8987a]'}`}>
          {collectLabel ?? time}
        </span>
      </div>

      {/* ── 骨架 1：竖版短视频，左图右文 ── */}
      {isVertical && (
        <div className="flex gap-2.5 mt-2 items-start">
          {verticalCover}
          <div className="flex-1 min-w-0">
            {title('md')}
            {summary(2, 'md')}
          </div>
        </div>
      )}

      {/* ── 骨架 2：横版视频 / 电视，文案全宽 + 16:9 播放器 ── */}
      {isHorizontal && (
        <div className="mt-2">
          {title()}
          {summary(2)}
          {horizontalMedia}
        </div>
      )}

      {/* ── 骨架 3：广播，文案 + 音频条 ── */}
      {isAudio && (
        <div className="mt-2">
          {title()}
          {summary(2)}
          {audioBar}
        </div>
      )}

      {/* ── 骨架 4a：图文（单图右浮 96×72） ── */}
      {!isVertical && !isHorizontal && !isAudio && !isTextOnly && n === 1 && (
        <div className="mt-2 flex gap-2.5 items-start">
          <div className="flex-1 min-w-0">
            {title()}
            {summary(2)}
          </div>
          <div className="relative w-24 h-[72px] shrink-0 rounded-[8px] overflow-hidden bg-[#f5eddd]">
            <img src={images[0]} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </div>
        </div>
      )}

      {/* ── 骨架 4b：多图（文案 + 三列宫格） ── */}
      {!isVertical && !isHorizontal && !isAudio && isGrid && (
        <div className="mt-2">
          {title()}
          {summary(2)}
          {imageGrid}
        </div>
      )}

      {/* ── 骨架 4c：纯文字（三行摘要，无媒体位） ── */}
      {isTextOnly && (
        <div className="mt-2">
          {title()}
          {summary(3)}
        </div>
      )}

      {/* ── 标签行：四项，缺项不留空位 ── */}
      <div className="flex items-center gap-1 mt-2 flex-wrap">
        {tags.map((t) => (
          <span key={t.text} className={`px-1.5 py-[1px] rounded-[4px] text-[10px] font-semibold leading-[1.6] border ${t.cls}`}>
            {t.text}
          </span>
        ))}
      </div>

      {/* ── 溯源行：方案 + 命中词。数据仓库与普通收藏夹的分界线 ── */}
      {provenance && (provenance.scheme || provenance.hits.length > 0) && (
        <div className="mt-1.5 flex items-center gap-1 text-[10.5px] leading-tight min-w-0">
          <span className="text-[#b3771c] font-semibold shrink-0">来自</span>
          <span className="text-[#8c7d63] truncate">{provenance.scheme}</span>
          {provenance.hits.length > 0 && (
            <span className="text-[#a8987a] truncate">· 命中「{provenance.hits.join(' ')}」</span>
          )}
        </div>
      )}

      {/* ── 底部行：互动数在左，收藏 / 复制 / 删除在右 ── */}
      <div className="relative flex items-center mt-2 pt-2 border-t border-[#f3ecda]">
        {/* v3.70：互动数据四件套 —— 阅读 / 转发 / 评论 / 点赞。
            顺序按曝光到互动的漏斗走（阅读最大在前），平台没回传的项单项不渲染，
            广播四项全 0 时整组隐藏（与详情页数据条同源同值）。 */}
        <div className="flex items-center gap-2.5 text-[11px] text-[#8c7d63] tabular-nums min-w-0">
          {eng.reads > 0 && (
            <span data-metric="reads" className="flex items-center gap-[3px]">
              <Eye className="w-[11px] h-[11px] stroke-[1.8] text-[#a8987a]" aria-hidden="true" />
              {formatEngagement(eng.reads)}
            </span>
          )}
          {eng.forwards > 0 && (
            <span data-metric="forwards" className="flex items-center gap-[3px]">
              <Repeat2 className="w-[11px] h-[11px] stroke-[1.8] text-[#a8987a]" aria-hidden="true" />
              {formatEngagement(eng.forwards)}
            </span>
          )}
          {eng.comments > 0 && (
            <span data-metric="comments" className="flex items-center gap-[3px]">
              <MessageCircle className="w-[11px] h-[11px] stroke-[1.8] text-[#a8987a]" aria-hidden="true" />
              {formatEngagement(eng.comments)}
            </span>
          )}
          {eng.likes > 0 && (
            <span data-metric="likes" className="flex items-center gap-[3px]">
              <Heart className="w-[11px] h-[11px] stroke-[1.8] text-[#a8987a]" aria-hidden="true" />
              {formatEngagement(eng.likes)}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1 shrink-0">
          {/* 监测信息流快捷发起 AI 分析 */}
          {actionMode !== 'preview' && onAiAnalyze && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAiAnalyze(item);
              }}
              aria-label="发起AI分析"
              title="对当前数据建立AI分析"
              className="h-[26px] px-2 rounded-md inline-flex items-center gap-1 border border-[#f2d9a3] bg-[#fbf1dc] text-[#94600f] active:bg-[#f5e5c4] text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>AI分析</span>
            </button>
          )}
          {/* 数据预览专用形态：收起「收藏 / 复制」，只留「打开原文」。 */}
          {actionMode !== 'preview' && (
            <>
              {onRemoveFromRepo ? (
                /* 数仓列表卡片：这条已经在库里，星标（加入语义）不再适用，
                   统一换成「移出数仓」的 FolderMinus 图标，与仓库操作面板 / 确认弹窗同款。 */
                <button
                  type="button"
                  data-repo-remove-btn
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveFromRepo(item);
                  }}
                  aria-label="移出数仓"
                  title="移出数仓"
                  className="w-[26px] h-[26px] rounded-md flex items-center justify-center border border-rose-200/80 bg-rose-50/70 text-rose-500 active:bg-rose-100 transition-colors cursor-pointer"
                >
                  <FolderMinus className="w-3.5 h-3.5" />
                </button>
              ) : onOpenRepoDrawer ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenRepoDrawer(item);
                  }}
                  aria-label={isStoredInRepo ? '已收藏，管理所在仓库' : '收藏到数据仓库'}
                  aria-pressed={isStoredInRepo}
                  className={`w-[26px] h-[26px] rounded-md flex items-center justify-center border transition-colors cursor-pointer ${
                    isStoredInRepo
                      ? 'bg-[#fdf6e6] text-[#94600f] border-[#f2d9a3]'
                      : 'bg-transparent text-[#8c7d63] border-[#e8dcc2] active:bg-[#faf6ec]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${isStoredInRepo ? 'fill-current' : ''}`} />
                </button>
              ) : null}

              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  // 与详情页「复制」共用同一份通报模板；电视 / 广播模板里没有「原文链接」
                  await copyText(copyDigestOf(item));
                  setCopied(true);
                }}
                aria-label="复制信息内容"
                title="复制信息内容"
                className="w-[26px] h-[26px] rounded-md flex items-center justify-center border border-[#e8dcc2] bg-transparent text-[#8c7d63] active:bg-[#faf6ec] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#2e9e5f]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </>
          )}

          {/* 与详情页「打开原文」同口径：电视 / 广播没有对外原文网页，整枚不渲染 */}
          {actionMode === 'preview' && hasOriginalLink(item) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.open(item.originalUrl, '_blank', 'noopener,noreferrer');
              }}
              aria-label="打开原文"
              title="打开原文"
              className="w-[26px] h-[26px] rounded-md flex items-center justify-center border border-[#f2d9a3] bg-[#fbf1dc] text-[#b3771c] active:bg-[#f5e5c4] transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          {/* v3.69：删除入口按调用方决定 —— 数据仓库列表不传 onDelete，
              只保留「移出数仓」一枚；其余列表（推送/监测/话题）照常显示删除。 */}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirming(true);
              }}
              aria-label="删除这条信息"
              className="w-[26px] h-[26px] rounded-md flex items-center justify-center border border-[#e8dcc2] bg-transparent text-[#8c7d63] active:bg-[#faf6ec] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 复制反馈：不打断卡片点击，就地给一个短提示 */}
        {copied && (
          <span
            role="status"
            className="absolute -top-6 right-0 px-2 py-[3px] rounded-[5px] bg-[#2c2012]/90 text-white text-[10px] leading-none"
          >
            已复制信息内容
          </span>
        )}
      </div>
    </article>

    {/* ── 删除确认：移动端底部抽屉（portal 到手机壳，不随卡片定位） ── */}
    {createPortal(
      <AnimatePresence>
        {confirming && (
          <div
            className="absolute inset-0 z-[60]"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="absolute inset-0 bg-black/55"
              onClick={() => setConfirming(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="确认删除这条信息"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 240 }}
              className="absolute bottom-0 inset-x-0 rounded-t-[20px] bg-[#f7f1e3] px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.18)]"
            >
              <div className="mx-auto mb-3.5 w-9 h-1 rounded-full bg-[#d9cdb4]" aria-hidden="true" />
              <h3 className="text-[15.5px] font-bold text-[#2c2012]">删除这条信息？</h3>
              <p className="mt-1 text-[12px] text-[#8c7d63] leading-[1.5] line-clamp-1 text-left">
                {item.source} · {item.title}
              </p>
              <button
                type="button"
                onClick={() => { setConfirming(false); onDelete?.(item); }}
                className="mt-4 w-full h-[44px] rounded-[12px] bg-[#d8432f] text-white text-[15px] font-semibold active:bg-[#bf3524] transition-colors cursor-pointer"
              >
                确定删除
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="mt-2.5 w-full h-[44px] rounded-[12px] bg-[#e7e1d2] text-[#6d5f48] text-[15px] font-semibold active:bg-[#ddd5c2] transition-colors cursor-pointer"
              >
                取消
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.getElementById('phone-viewport') ?? document.body
    )}
    </>
  );
}
