import {publicAsset} from '../utils/asset';
import React from 'react';
import { keyActivate } from '../utils/a11y';
import { User, Check, Copy, Play, Pause, Database } from 'lucide-react';
import { AlertItem } from '../types';
import { copyDigestOf } from '../utils/feed';

export interface AlertCardProps {
  key?: string;
  item: AlertItem;
  onCardClick: () => void;
  onPlay: (id: string, e: React.MouseEvent) => void;
  isPlaying: boolean;
  onCopyText: (text: string, id: string, e: React.MouseEvent) => void;
  isCopied: boolean;
  renderHighlightedTitle: (title: string, words: string[]) => React.ReactNode;
  hideReporter?: boolean;
  hideCopy?: boolean;
  isStoredInRepo?: boolean;
  onOpenRepoDrawer?: (item: AlertItem, e: React.MouseEvent) => void;
}

export default function AlertCard({
  item,
  onCardClick,
  onPlay,
  isPlaying,
  onCopyText,
  isCopied,
  renderHighlightedTitle,
  hideReporter = false,
  hideCopy = false,
  isStoredInRepo = false,
  onOpenRepoDrawer,
}: AlertCardProps) {
  const renderSentimentTag = () => {
    let tagText = '中性';
    let colorClasses = 'bg-amber-50 text-amber-600 border border-amber-200'; // Neutral (中)

    if (item.sentiment === '正') {
      tagText = '正面';
      colorClasses = 'bg-emerald-50 text-emerald-600 border border-emerald-200';
    } else if (item.sentiment === '负') {
      tagText = '负面';
      colorClasses = 'bg-rose-50 text-rose-600 border border-rose-200';
    }

    return (
      <span className={`inline-flex items-center px-1.5 py-0.5 text-[9.5px] font-bold rounded-md leading-none scale-[0.95] ${colorClasses}`}>
        {tagText}
      </span>
    );
  };

  const renderSourceTypeTag = () => {
    const attr = item.mediaAttribute || (item.sourceType === 'newspaper' || item.sourceType === 'tv' ? '新闻媒体' : '商业媒体');
    let colorClasses = 'bg-slate-50 text-slate-600 border border-slate-200';

    if (attr === '新闻媒体') {
      colorClasses = 'bg-blue-50 text-blue-600 border border-blue-200';
    } else if (attr === '政务媒体') {
      colorClasses = 'bg-indigo-50 text-indigo-600 border border-indigo-200';
    } else {
      colorClasses = 'bg-amber-50/70 text-amber-700 border border-amber-200';
    }

    return (
      <span className={`inline-flex items-center px-1.5 py-0.5 text-[9.5px] font-bold rounded-md leading-none scale-[0.95] ${colorClasses}`}>
        {attr}
      </span>
    );
  };

  const renderLevelTag = () => {
    const attr = item.mediaAttribute || (item.sourceType === 'newspaper' || item.sourceType === 'tv' ? '新闻媒体' : '商业媒体');
    // 商业媒体没有媒体级别，仅新闻媒体和政务媒体展示媒体级别
    if (attr === '商业媒体') {
      return null;
    }

    const levelText = item.mediaLevel || '省级';

    let colorClasses = '';
    if (levelText === '央级') {
      colorClasses = 'bg-rose-50 text-rose-600 border border-rose-200';
    } else if (levelText === '部委级' || levelText === '省委') {
      colorClasses = 'bg-amber-50 text-amber-600 border border-amber-200';
    } else if (levelText === '省级') {
      colorClasses = 'bg-sky-50 text-sky-600 border border-sky-200';
    } else if (levelText === '市级') {
      colorClasses = 'bg-emerald-50 text-emerald-600 border border-emerald-200';
    } else {
      colorClasses = 'bg-slate-50 text-slate-600 border border-slate-200';
    }

    return (
      <span className={`inline-flex items-center px-1.5 py-0.5 text-[9.5px] font-bold rounded-md leading-none scale-[0.95] ${colorClasses}`}>
        {levelText}
      </span>
    );
  };

  const renderPlatformIcon = () => {
    if (item.source.includes('抖音')) {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-neutral-900 flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">抖</span>
        </div>
      );
    } else if (item.source.includes('快手')) {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-[#c9881c] flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">快</span>
        </div>
      );
    } else if (item.source.includes('微博')) {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-[#d8432f] flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">微</span>
        </div>
      );
    } else if (item.source.includes('哔哩')) {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-[#d8432f] flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">B</span>
        </div>
      );
    } else if (item.sourceType === 'newspaper') {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-[#d8432f] flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">报</span>
        </div>
      );
    } else if (item.sourceType === 'radio' || item.source.includes('广播')) {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-[#a8342a] flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">广</span>
        </div>
      );
    } else if (item.sourceType === 'tv') {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-[#d8432f] flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">视</span>
        </div>
      );
    } else {
      return (
        <div className="w-[15px] h-[15px] rounded-full bg-[#b3771c] flex items-center justify-center shrink-0">
          <span className="text-[8.5px] text-white font-extrabold leading-none scale-[0.85]">端</span>
        </div>
      );
    }
  };

  const renderReporterLine = () => {
    if (hideReporter) return null;
    if (item.sourceType === 'tv' || item.imageLayout === 'tv' || item.imageLayout.startsWith('newspaper')) return null;
    return (
      <div className="flex items-center gap-1 text-[10.5px] text-neutral-400 select-none">
        <User className="w-3 h-3 text-neutral-400 shrink-0" />
        <span>{item.author}</span>
        <span className="text-neutral-400 text-[9px] scale-[0.9] origin-left shrink-0">
          (uid:{item.uid || '4561354'})
        </span>
      </div>
    );
  };

  const renderFooter = (options?: { showListen?: boolean; customBrand?: React.ReactNode; hideLeftMetadata?: boolean }) => {
    return (
      <div className="flex items-center justify-between pt-2.5 border-t border-neutral-100 gap-2">
        {/* Left side metadata */}
        {!options?.hideLeftMetadata ? (
          <div className="flex flex-col space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] text-neutral-500 font-semibold select-none">
              {options?.customBrand ? (
                <div className="flex items-center gap-1.5">
                  {options.customBrand}
                  {renderSentimentTag()}
                  {renderSourceTypeTag()}
                  {renderLevelTag()}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  {renderPlatformIcon()}
                  <span className="text-neutral-500 font-semibold">{item.source} {item.time}</span>
                  {renderSentimentTag()}
                  {renderSourceTypeTag()}
                  {renderLevelTag()}
                </div>
              )}
            </div>
            {renderReporterLine()}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Right side Actions */}
        <div className="flex items-center gap-1.5 shrink-0 select-none">
          {/* 数据仓库 / 已入库 button */}
          {onOpenRepoDrawer && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenRepoDrawer(item, e);
              }}
              className={`px-2 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 transition-all border cursor-pointer ${
                isStoredInRepo
                  ? 'bg-blue-50 text-blue-600 border-blue-200'
                  : 'bg-neutral-50 text-neutral-600 hover:bg-neutral-100 border-neutral-200'
              }`}
              title={isStoredInRepo ? '管理已入库仓库' : '归档至数据仓库'}
            >
              <Database className="w-3 h-3" />
              <span>{isStoredInRepo ? '已入库' : '数据仓库'}</span>
            </button>
          )}

          {/* 复制通报文本（电视 / 广播模板里没有「原文链接」字段） */}
          {!hideCopy && (
            <button 
              id={`copy-alert-text-${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onCopyText(copyDigestOf(item), item.id, e);
              }}
              className="tap-44 p-1 px-[7px] py-[5px] rounded-lg bg-neutral-50 hover:bg-neutral-100 text-neutral-450 active:text-neutral-600 transition-all border border-neutral-200"
              title="复制信息内容"
              aria-label={`复制信息内容：${item.title}`}
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-neutral-500" />}
            </button>
          )}

          {/* Audio listen action pill */}
          {(item.hasAudio || options?.showListen) && (
            <button 
              id={`play-audio-alert-${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onPlay(item.id, e);
              }}
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold flex items-center gap-1 transition-all border select-none ${
                isPlaying 
                  ? 'bg-red-50 text-[#b3771c] border-red-200' 
                  : 'bg-neutral-50 text-neutral-700 hover:bg-neutral-100 border-neutral-200'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3 h-3 fill-current text-red-700" />
                  <span>暂停</span>
                </>
              ) : (
                <>
                  <Play className="w-2.5 h-2.5 fill-current text-neutral-800 ml-0.5" />
                  <span className="text-[10.5px]">收听</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${item.sentimentLabel}预警，${item.platformCategory || '平台'} ${item.source}，${item.title}，${item.time}，查看详情`}
      className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-150 hover:border-amber-300 focus-visible:border-amber-500 transition-all cursor-pointer flex flex-col space-y-3"
      onClick={onCardClick}
      onKeyDown={keyActivate(onCardClick)}
    >
      {/* 1. 图文数据 (1张图) */}
      {item.imageLayout === 'one-image' && (
        <div className="flex flex-col space-y-3">
          <div className="flex justify-between items-start gap-3">
            <h2 className="text-[14px] font-medium text-neutral-900 leading-snug flex-1 text-left">
              {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
            </h2>
            <div className="w-[110px] h-[70px] rounded-lg overflow-hidden bg-neutral-100 border border-neutral-150 shrink-0 select-none">
              <img src={item.images[0]} alt="" className="w-full h-full object-cover" />
            </div>
          </div>
          {renderFooter()}
        </div>
      )}

      {/* 2. 纯文本数据 */}
      {item.imageLayout === 'plain-text' && (
        <div className="flex flex-col space-y-3">
          <div className="flex justify-between items-start gap-4">
            <h2 className="text-[14px] font-medium text-neutral-900 leading-snug flex-1 text-left min-h-[60px]">
              {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
            </h2>
            <div className="w-[110px] h-[70px] rounded-lg overflow-hidden bg-neutral-100 border border-neutral-150 shrink-0 select-none relative flex items-center justify-center">
              <img 
                src={item.images[0] || publicAsset('/mock/site-inspect.jpg')} 
                alt="" 
                className="w-full h-full object-cover filter contrast-[1.02] brightness-95" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent flex items-end justify-end p-1">
                <span className="text-[8px] bg-black/60 text-white px-1.5 py-0.5 rounded-xs font-semibold scale-90 origin-bottom-right font-sans">正文快照</span>
              </div>
            </div>
          </div>
          {renderFooter()}
        </div>
      )}

      {/* 3. 横视频数据 */}
      {item.imageLayout === 'horizontal-video' && (
        <div className="flex flex-col space-y-3">
          <h2 className="text-[14px] font-medium text-neutral-900 leading-snug text-left font-sans">
            {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
          </h2>
          <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-neutral-150 border border-neutral-100 select-none flex items-center justify-center group shrink-0 shadow-xs">
            <img src={item.images[0]} alt="" className="w-full h-full object-cover filter brightness-95" />
            <div className="absolute inset-0 flex items-center justify-center bg-transparent group-hover:bg-black/10 transition-colors">
              <div className="w-12 h-12 rounded-full bg-white/95 flex items-center justify-center text-neutral-800 transition-transform active:scale-95 shadow-md">
                <Play className="w-[15px] h-[15px] text-neutral-850 fill-current translate-x-0.5" />
              </div>
            </div>
            <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-xs text-[10.5px] font-medium text-white px-2 py-0.5 rounded">
              AI 创作
            </div>
          </div>
          {renderFooter()}
        </div>
      )}

      {/* 4. 竖视频内容 */}
      {item.imageLayout === 'vertical-video' && (
        <div className="flex flex-col space-y-3">
          <h2 className="text-[14px] font-medium text-neutral-900 leading-snug text-left font-sans">
            {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
          </h2>
          <div className="flex justify-center w-full py-1">
            <div className="relative aspect-[1/1] w-[220px] rounded-2xl overflow-hidden bg-neutral-150 border border-neutral-100 select-none flex items-center justify-center group shrink-0 shadow-sm">
              <img src={item.images[0]} alt="" className="w-full h-full object-cover filter brightness-95" />
              <div className="absolute inset-0 flex items-center justify-center bg-transparent group-hover:bg-black/10 transition-colors">
                <div className="w-12 h-12 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-neutral-850 transition-transform active:scale-95 shadow-md">
                  <Play className="w-[15px] h-[15px] text-neutral-850 fill-current translate-x-0.5" />
                </div>
              </div>
            </div>
          </div>
          {renderFooter()}
        </div>
      )}

      {/* 5. 广播数据 */}
      {item.imageLayout === 'broadcast' && (
        <div className="flex flex-col space-y-3">
          <div className="flex justify-between items-start gap-4">
            <h2 className="text-[14px] font-medium text-neutral-900 leading-snug flex-1 text-left min-h-[60px] font-sans">
              {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
            </h2>
            <div className="w-[110px] h-[70px] rounded-lg overflow-hidden bg-neutral-900 border border-neutral-850 shrink-0 select-none relative flex items-center justify-center">
              <img 
                src={item.images[0] || publicAsset('/mock/bridge.jpg')} 
                alt="" 
                className="w-full h-full object-cover filter brightness-[0.8] contrast-105" 
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center text-neutral-950 animate-pulse shadow-sm">
                  <Play className="w-2 h-2 fill-current text-neutral-950 ml-[1.5px]" />
                </div>
              </div>
            </div>
          </div>
          {renderFooter({ showListen: true })}
        </div>
      )}

      {/* 6. 电视数据 */}
      {item.imageLayout === 'tv' && (
        <div className="flex flex-col space-y-3">
          <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-neutral-150 border border-neutral-100 select-none flex items-center justify-center group shrink-0 shadow-xs">
            <img src={item.images[0]} alt="" className="w-full h-full object-cover filter brightness-95" />
            <div className="absolute inset-0 flex items-center justify-center bg-transparent group-hover:bg-black/10 transition-colors">
              <div className="w-12 h-12 rounded-full bg-white/95 flex items-center justify-center text-neutral-800 transition-transform active:scale-95 shadow-md">
                <Play className="w-[15px] h-[15px] text-neutral-850 fill-current translate-x-0.5" />
              </div>
            </div>
          </div>
          <h2 className="text-[14px] font-medium text-neutral-900 leading-snug text-left">
            {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
          </h2>
          {renderFooter({ customBrand: (
            <div className="flex items-center gap-1 py-0.5 px-2 bg-neutral-50 border border-neutral-200 rounded text-[10.5px] font-bold text-neutral-700">
              <span className="bg-neutral-800 text-white px-1 py-[1px] rounded-xs text-[7px] font-black tracking-tighter leading-none shrink-0 scale-[0.9] origin-left">CCTV</span>
              <span className="bg-[#d8432f] text-white px-1 py-[0.5px] rounded-full text-[7.5px] font-black flex items-center justify-center w-3 h-3 leading-none scale-[0.75] shrink-0">1</span>
              <span className="text-neutral-600 font-bold text-[9.5px]">综合频道</span>
            </div>
          ) })}
        </div>
      )}

      {/* 7. 图文数据 (3张图) */}
      {item.imageLayout === 'three-images' && (
        <div className="flex flex-col space-y-3">
          <h2 className="text-[14px] font-medium text-neutral-900 leading-snug text-left">
            {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
          </h2>
          <div className="grid grid-cols-3 gap-1.5 shrink-0 select-none">
            {item.images.slice(0, 3).map((img, idx) => (
              <div key={idx} className="aspect-[4/3] rounded-lg overflow-hidden bg-neutral-100 border border-neutral-100 shadow-xs">
                <img src={img} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
          {renderFooter()}
        </div>
      )}

      {/* 8. 报纸数据 (有封面) */}
      {item.imageLayout === 'newspaper-with-cover' && (
        <div className="flex flex-col space-y-3">
          <div className="flex gap-4 items-start">
            {/* Simulated newspaper page left */}
            <div className="w-[75px] aspect-[1/1.3] bg-white rounded shadow-md border border-neutral-200 p-1.5 flex flex-col justify-start shrink-0 select-none relative overflow-hidden">
              <span className="text-[5px] leading-none font-bold text-red-600 border-b border-red-500 pb-0.5 text-center block scale-[0.8] origin-top font-serif">中国纪检监察报</span>
              <div className="w-full h-[1.5px] bg-neutral-100 mt-1" />
              <div className="h-1 bg-neutral-100 mt-[1.5px] w-[80%]" />
              <div className="grid grid-cols-2 gap-1 mt-1.5 flex-1">
                <div className="bg-neutral-50 rounded-xs border border-[0.5px] border-neutral-200 p-0.5 flex flex-col justify-between">
                  <div className="w-full h-[1px] bg-neutral-300" />
                  <div className="w-[70%] h-[1px] bg-neutral-300" />
                  <div className="flex-1 bg-neutral-100 rounded-xs mt-0.5 overflow-hidden">
                    {item.images && item.images[0] && (
                      <img src={item.images[0]} alt="" className="w-full h-full object-cover filter contrast-[1.1] brightness-[0.98]" />
                    )}
                  </div>
                </div>
                <div className="bg-neutral-50 rounded-xs border border-[0.5px] border-neutral-200 p-0.5 space-y-0.5">
                  <div className="w-full h-[1px] bg-neutral-300" />
                  <div className="w-full h-[1px] bg-neutral-300" />
                  <div className="w-[80%] h-[1px] bg-neutral-300" />
                  <div className="w-[90%] h-[1px] bg-neutral-300" />
                </div>
              </div>
            </div>
            {/* Title and newspaper brand label on right */}
            <div className="flex-1 flex flex-col justify-between min-h-[96px]">
              <h2 className="text-[14px] font-medium text-neutral-900 leading-snug text-left">
                {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
              </h2>
              <div className="space-y-1 text-left">
                <div className="text-[11px] font-serif font-extrabold text-red-700 tracking-wider">
                  中国纪检监察报
                </div>
                <div className="text-[10.5px] text-neutral-400 flex items-center gap-1.5 flex-wrap">
                  <span>中国纪检监察报-第1版 <span className="text-neutral-300 mx-0.5">•</span> {item.time}</span>
                  {renderSentimentTag()}
                  {renderSourceTypeTag()}
                  {renderLevelTag()}
                </div>
              </div>
            </div>
          </div>
          {renderFooter({ hideLeftMetadata: true })}
        </div>
      )}

      {/* 9. 报纸数据 (无封面) */}
      {item.imageLayout === 'newspaper-without-cover' && (
        <div className="flex flex-col space-y-3">
          <div className="flex gap-4 items-start">
            {/* Simulated newspaper page left (now fully has loaded cover images scanned beautifully) */}
            <div className="w-[75px] aspect-[1/1.3] bg-white rounded shadow-md border border-neutral-200 p-1.5 flex flex-col justify-start shrink-0 select-none relative overflow-hidden">
              <span className="text-[5px] leading-none font-bold text-red-600 border-b border-red-500 pb-0.5 text-center block scale-[0.8] origin-top font-serif">中国纪检监察报</span>
              <div className="w-full h-[1.5px] bg-neutral-100 mt-1" />
              <div className="h-1 bg-neutral-100 mt-[1.5px] w-[80%]" />
              <div className="grid grid-cols-2 gap-1 mt-1.5 flex-1">
                <div className="bg-neutral-50 rounded-xs border border-[0.5px] border-neutral-200 p-0.5 flex flex-col justify-between">
                  <div className="w-full h-[1px] bg-neutral-300" />
                  <div className="w-[70%] h-[1px] bg-neutral-300" />
                  <div className="flex-1 bg-neutral-100 rounded-xs mt-0.5 overflow-hidden">
                    {item.images && item.images[0] && (
                      <img src={item.images[0]} alt="" className="w-full h-full object-cover filter contrast-[1.1] brightness-[0.98]" />
                    )}
                  </div>
                </div>
                <div className="bg-neutral-50 rounded-xs border border-[0.5px] border-neutral-200 p-0.5 space-y-0.5">
                  <div className="w-full h-[1px] bg-neutral-300" />
                  <div className="w-full h-[1px] bg-neutral-300" />
                  <div className="w-[80%] h-[1px] bg-[#d8432f]/20" />
                  <div className="w-[90%] h-[1px] bg-neutral-300" />
                </div>
              </div>
            </div>
            {/* Title and newspaper brand label on right */}
            <div className="flex-1 flex flex-col justify-between min-h-[96px]">
              <h2 className="text-[14px] font-medium text-neutral-900 leading-snug text-left">
                {renderHighlightedTitle(item.title, item.highlightedTitleWords)}
              </h2>
              <div className="space-y-1 text-left">
                <div className="text-[11px] font-serif font-extrabold text-red-700 tracking-wider">
                  中国纪检监察报
                </div>
                <div className="text-[10.5px] text-neutral-400 font-medium font-sans flex items-center gap-1.5 flex-wrap">
                  <span>中国纪检监察报-第1版 <span className="text-neutral-300 mx-0.5">•</span> {item.time}</span>
                  {renderSentimentTag()}
                  {renderSourceTypeTag()}
                  {renderLevelTag()}
                </div>
              </div>
            </div>
          </div>
          {renderFooter({ hideLeftMetadata: true })}
        </div>
      )}

    </div>
  );
}
