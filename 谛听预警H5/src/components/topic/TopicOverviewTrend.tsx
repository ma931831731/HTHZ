import React, { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, LabelList,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { ChevronDown, ChevronUp, Camera, Clock, Eye, Trash2, X, Check, Copy, Pencil } from 'lucide-react';
import { copyText } from '../../utils/clipboard';
import { TopicChannel, TopicStructure, TopicTrend } from '../../utils/topicStats';

/* ────────────────────────────────────────────────────────────────────────────
 * 话题「数据统计」页 · 概览 + 走势（v3.43）
 * 01 一眼看懂 / 02 事件概述 / 03 总量 / 04 增量 / 05 环节 / 06 情感 / 07 关键节点
 * 四张走势卡平铺（用户明确不要 tab），共用同一套 8 天时间轴：
 *   03 累计末端 = 04 柱子求和 = 情感三线合计 = 话题总量。
 * ──────────────────────────────────────────────────────────────────────────── */

const GOLD = '#b3771c';
const GOLD_DARK = '#8c6a2f';
const POS = '#2e9e5f';
const NEU = '#b3a488';
const NEG = '#d8432f';

const TOOLTIP_STYLE = {
  borderRadius: 10,
  border: '1px solid #efe6d4',
  boxShadow: '0 6px 16px -8px rgba(90,70,30,.25)',
  fontSize: 11,
  fontWeight: 700,
  padding: '6px 9px',
} as const;

function Card({
  title,
  note,
  children,
  className = '',
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white rounded-2xl p-4 shadow-xs border border-neutral-100 ${className}`}>
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-1.5 h-3.5 rounded-full bg-[#b3771c] shrink-0" />
          <h3 className="text-[13px] font-black text-neutral-900 truncate">{title}</h3>
        </div>
        {note && <span className="text-[10px] font-bold text-neutral-400 shrink-0 tabular-nums">{note}</span>}
      </div>
      {children}
    </div>
  );
}

/** 01 核心指标（与 V8 PC 端事件总览一致：仅保留总信息量 / 来源平台 / 热门平台，去掉传播时长） */
export function TopicOverviewCard({ total }: { total: number; duration?: string }) {
  const items = [
    { label: '总信息量', value: total.toLocaleString('zh-CN'), unit: '条' },
    { label: '来源平台', value: '99', unit: '个' },
    { label: '热门平台', value: '抖音', unit: '' },
  ];
  return (
    <Card title="核心指标">
      <div className="grid grid-cols-3 gap-2">
        {items.map(item => (
          <div key={item.label} className="bg-[#faf6ec] rounded-xl px-2.5 py-2.5">
            <p className="text-[10.5px] font-bold text-[#8c7d63] mb-0.5 truncate">{item.label}</p>
            <p className="text-[15.5px] font-black text-neutral-900 tabular-nums leading-tight truncate">
              {item.value}
              {item.unit && <span className="text-[10px] font-bold text-neutral-400 ml-0.5">{item.unit}</span>}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** 02 事件概述（与 PC V8 保持一致：完整 5 段研判 + 复制概述 + 保存快照 + 0 数据防 NaN%） */
export function TopicSummaryCard({
  structure,
  total,
}: {
  structure: TopicStructure;
  total: number;
}) {
  const safeTotal = Number.isFinite(total) && total > 0 ? total : 0;
  const pct = (v: number) => (safeTotal > 0 ? ((v / safeTotal) * 100).toFixed(1) : '0.0');
  const top1 = structure.channels[0] || { name: '短视频', value: 0 };
  const top2 = structure.channels[1] || { name: '社交媒体', value: 0 };
  const { pos, neu, neg } = structure.sentiment;
  const origCount = Math.round(safeTotal * 0.707);
  const repostCount = Math.max(0, safeTotal - origCount);
  const [snapshots, setSnapshots] = useState<
    { id: string; savedAt: string; excerpt: string; fullContent: string }[]
  >([]);
  const [viewingSnap, setViewingSnap] = useState<{
    id: string;
    savedAt: string;
    excerpt: string;
    fullContent: string;
  } | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  if (safeTotal === 0) {
    return (
      <Card title="事件概述">
        <div className="py-8 text-center text-xs font-semibold text-neutral-400">
          抱歉！暂无数据...
        </div>
      </Card>
    );
  }

  const paragraphs = [
    `围绕当前事件，全网共监测到相关信息 ${safeTotal.toLocaleString('zh-CN')} 条，其中原创 ${origCount.toLocaleString('zh-CN')} 条（占 70.7%）、转发 ${repostCount.toLocaleString('zh-CN')} 条（占 29.3%），最热门传播载体为抖音。按平台分类统计，${top1.name} ${top1.value.toLocaleString('zh-CN')} 条（占 ${pct(top1.value)}%）、${top2.name} ${top2.value.toLocaleString('zh-CN')} 条（占 ${pct(top2.value)}%）为主要传播渠道。`,
    `从传播脉络来看，短视频渠道率先起量并引发多平台跟进扩散，整体呈「突发冲高—二次发酵—逐步回落」三阶段演化态势，日均声量 ${Math.max(1, Math.round(safeTotal / 14)).toLocaleString('zh-CN')} 条。`,
    `从媒体与信源分布来看，按信息倾向性统计，正面信息 ${pos.toLocaleString('zh-CN')} 条（占 ${pct(pos)}%）、中性信息 ${neu.toLocaleString('zh-CN')} 条（占 ${pct(neu)}%）、负面信息 ${neg.toLocaleString('zh-CN')} 条（占 ${pct(neg)}%）；重点媒体与政务发布积极跟进通报进展。`,
    `从观点与互动情况来看，主流媒体聚焦官方快速响应与长效治理，网民重点关注整改落实与信息公开；全网评论情感分布为积极 39.4%、中立 35.1%、消极 25.5%。`,
    `从热点传播情况来看，事件累计多次登上微博、抖音、今日头条热榜，核心高频热词集中在专项排查、公开回应、整改清单与长效机制。`,
  ];
  const fullPlainText = paragraphs.join('\n\n');

  const handleSaveSnapshot = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const savedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const excerpt = `围绕当前事件，全网共监测到相关信息 ${safeTotal.toLocaleString('zh-CN')} 条。`;
    setSnapshots((prev) => [
      { id: `h5-snap-${Date.now()}`, savedAt, excerpt, fullContent: fullPlainText },
      ...prev,
    ]);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1600);
  };

  const handleCopySummary = async () => {
    await copyText(fullPlainText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-100">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-1.5 h-3.5 rounded-full bg-[#b3771c] shrink-0" />
          <h3 className="text-[13px] font-black text-neutral-900 truncate">事件概述</h3>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#faf6ec] border border-[#eadfc8] text-[#854f0b] text-[11px] font-bold active:scale-95 transition cursor-pointer"
          >
            {justSaved ? <Check className="w-3 h-3 text-[#2e9e5f]" /> : <Camera className="w-3 h-3" />}
            <span>{justSaved ? '已保存' : '保存快照'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#faf6ec] border border-[#eadfc8] text-[#854f0b] text-[11px] font-bold active:scale-95 transition cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-[#2e9e5f]" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? '已复制' : '复制概述'}</span>
          </button>
        </div>
      </div>

      <div className="bg-[#faf6ec]/70 border border-[#efe6d4] rounded-xl p-3 space-y-2.5 text-[12.5px] leading-[1.9] text-neutral-700">
        {paragraphs.map((p, idx) => (
          <p key={idx} className="indent-[2em] text-justify">{p}</p>
        ))}
      </div>

      {snapshots.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="text-[11px] font-bold text-[#8c7d63]">
            历史快照（{snapshots.length}）
          </div>
          {snapshots.map((snap) => (
            <div
              key={snap.id}
              onClick={() => setViewingSnap(snap)}
              className="rounded-xl border border-[#efe6d4] bg-[#fdfbf7] px-3 py-2.5 flex items-start justify-between gap-2 active:bg-[#faf6ec] cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-[#94600f]">
                  <Clock className="w-3 h-3" />
                  <span>{snap.savedAt}</span>
                </div>
                <p className="text-[11.5px] text-neutral-700 leading-relaxed mt-0.5">
                  {snap.excerpt}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewingSnap(snap);
                  }}
                  className="p-1.5 rounded-lg text-[#8c6a2f] active:bg-[#f2e8d4] cursor-pointer"
                  aria-label="查看快照详情"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSnapshots((prev) => prev.filter((x) => x.id !== snap.id));
                  }}
                  className="p-1.5 rounded-lg text-neutral-400 active:text-rose-500 cursor-pointer"
                  aria-label="删除快照"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewingSnap && (
        <div
          onClick={() => setViewingSnap(null)}
          className="fixed inset-0 z-[260] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-[390px] max-h-[80vh] bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[14px] font-black text-neutral-900">事件概述快照详情</div>
                <div className="text-[11px] font-mono text-[#94600f]">{viewingSnap.savedAt}</div>
              </div>
              <button
                type="button"
                onClick={() => setViewingSnap(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2.5 text-[12.5px] leading-[1.9] text-neutral-700">
              {viewingSnap.fullContent.split(/\n\s*\n/).map((p, idx) => (
                <p key={idx} className="indent-[2em] text-justify">
                  {p.trim()}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** 03 事件趋势 · 增量（与全量、环节三图保持完全一致的折线风格，右上角仅保留峰值与日期） */
export function TopicDeltaTrendCard({ trend }: { trend: TopicTrend }) {
  const lineMax = Math.max(600, Math.ceil((trend.peak.value * 1.15) / 600) * 600);
  const lineTicks = [0, 1, 2, 3].map(i => (lineMax / 3) * i);
  return (
    <Card title="传播走势 · 增量">
      <div className="h-[180px] -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trend.days} margin={{ top: 12, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5eddd" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 9.5, fill: '#b3a488' }} dy={6} interval={0} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 9.5, fill: '#b3a488' }}
              width={40}
              domain={[0, lineMax]}
              ticks={lineTicks}
              tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `${v}`)}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${Number(v).toLocaleString('zh-CN')} 条`, '当日新增']} />
            <Line
              type="monotone"
              dataKey="delta"
              name="当日新增"
              stroke={GOLD}
              strokeWidth={2}
              dot={{ r: 2.5, fill: GOLD, strokeWidth: 0 }}
              activeDot={{ r: 4, fill: GOLD_DARK, stroke: '#fff', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

/** 04 事件趋势 · 全量（与增量、环节三图保持完全一致的折线风格，右上角仅保留峰值与日期） */
export function TopicTotalTrendCard({ trend }: { trend: TopicTrend }) {
  const lastDay = trend.days[trend.days.length - 1];
  const peakDate = lastDay?.label || trend.peak.label;
  const cumMax = Math.max(1000, Math.ceil((trend.cumulativeTotal * 1.08) / 1000) * 1000);
  const cumTicks = [0, 1, 2, 3, 4].map(i => (cumMax / 4) * i);
  return (
    <Card title="传播走势 · 全量">
      <div className="h-[180px] -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trend.days} margin={{ top: 12, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5eddd" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 9.5, fill: '#b3a488' }} dy={6} interval={0} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 9.5, fill: '#b3a488' }}
              width={40}
              domain={[0, cumMax]}
              ticks={cumTicks}
              tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `${v}`)}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${Number(v).toLocaleString('zh-CN')} 条`, '累计全量']} labelFormatter={(l) => `截至 ${l}`} />
            <Line
              type="monotone"
              dataKey="cumulative"
              name="累计全量"
              stroke={GOLD_DARK}
              strokeWidth={2}
              dot={{ r: 2.5, fill: GOLD_DARK, strokeWidth: 0 }}
              activeDot={{ r: 4, fill: GOLD, stroke: '#fff', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

/** 05 事件趋势 · 环节（与全量、增量三图保持完全一致的折线风格，右上角仅保留峰值与日期） */
export function TopicChannelTrendCard({ trend }: { trend: TopicTrend }) {
  const [hidden, setHidden] = React.useState<string[]>([]);
  const top4 = trend.channels.slice(0, 4);
  const rest = trend.channels.slice(4);
  const data = trend.days.map((d, di) => {
    const row: Record<string, number | string> = { label: d.label };
    top4.forEach(ch => { row[ch.name] = ch.daily[di]; });
    row['其他'] = rest.reduce((sum, ch) => sum + ch.daily[di], 0);
    return row;
  });
  const legend = [...top4.map(c => ({ name: c.name, color: c.color })), { name: '其他', color: '#dcc493' }];

  // 计算各环节单日最高峰值及对应日期
  let channelPeakVal = 0;
  let channelPeakDate = trend.peak.label;
  trend.days.forEach((d, di) => {
    top4.forEach(ch => {
      const val = ch.daily[di] || 0;
      if (val > channelPeakVal) {
        channelPeakVal = val;
        channelPeakDate = d.label;
      }
    });
  });

  return (
    <Card title="事件趋势 · 平台类型">
      <div className="h-[180px] -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5eddd" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 9.5, fill: '#b3a488' }} dy={6} interval={0} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 9.5, fill: '#b3a488' }} width={40} tickCount={4} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            {legend.filter(l => !hidden.includes(l.name)).map(l => (
              <Line
                key={l.name}
                type="monotone"
                dataKey={l.name}
                stroke={l.color}
                strokeWidth={2}
                dot={{ r: 2, fill: l.color, strokeWidth: 0 }}
                activeDot={{ r: 3.5, stroke: '#fff', strokeWidth: 2 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

/** 06 倾向性分析 · 情感趋势（归属 03 媒体分析，与 V8 一致） */
export function TopicSentimentTrendCard({ trend }: { trend: TopicTrend }) {
  let negPeakVal = 0;
  let negPeakDate = trend.peak.label;
  trend.days.forEach(d => {
    if (d.neg > negPeakVal) {
      negPeakVal = d.neg;
      negPeakDate = d.label;
    }
  });
  return (
    <Card title="倾向性分析">
      <div className="flex items-center gap-2.5 mb-1">
        {[{ n: '正面', c: POS }, { n: '中性', c: NEU }, { n: '负面', c: NEG }].map(l => (
          <span key={l.n} className="flex items-center gap-1 text-[10px] font-bold text-neutral-500">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: l.c }} />{l.n}
          </span>
        ))}
      </div>
      <div className="h-[172px] -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trend.days} margin={{ top: 6, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5eddd" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 9.5, fill: '#b3a488' }} dy={6} interval={0} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 9.5, fill: '#b3a488' }} width={40} tickCount={4} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Area type="monotone" dataKey="pos" name="正面" stroke={POS} fill={POS} fillOpacity={0} strokeWidth={1.8} dot={false} />
            <Area type="monotone" dataKey="neu" name="中性" stroke={NEU} fill={NEU} fillOpacity={0} strokeWidth={1.8} dot={false} />
            <Area type="monotone" dataKey="neg" name="负面" stroke={NEG} fill={NEG} fillOpacity={0} strokeWidth={1.8} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

/** 07 媒体首发（与 V8 PC 端一致：支持修改首发，两行时间展示） */
export function TopicTimelineCard({
  media,
}: {
  media: { id: number; platform: string; iconColor: string; time: string; title: string; level: string; type: string; author: string }[];
}) {
  const [expanded, setExpanded] = React.useState(false);
  const [mediaList, setMediaList] = React.useState(media);
  const [editingItem, setEditingItem] = React.useState<(typeof media)[number] | null>(null);
  const [draftTitle, setDraftTitle] = React.useState('');
  const [draftAuthor, setDraftAuthor] = React.useState('');
  const [draftTime, setDraftTime] = React.useState('');

  const shown = expanded ? mediaList : mediaList.slice(0, 3);

  const openEdit = (item: (typeof media)[number]) => {
    setEditingItem(item);
    setDraftTitle(item.title);
    setDraftAuthor(item.author);
    setDraftTime(item.time);
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    setMediaList((prev) =>
      prev.map((m) =>
        m.id === editingItem.id
          ? {
              ...m,
              title: draftTitle.trim() || m.title,
              author: draftAuthor.trim() || m.author,
              time: draftTime.trim() || m.time,
            }
          : m
      )
    );
    setEditingItem(null);
  };

  return (
    <Card title="媒体首发">
      <div className="relative">
        <div className="absolute left-[7px] top-1.5 bottom-1.5 w-px bg-[#efe6d4]" />
        <div className="space-y-3">
          {shown.map((m, idx) => {
            const parts = m.time.trim().split(/\s+/);
            return (
              <div key={m.id} className="relative pl-6">
                <span
                  className="absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white"
                  style={{ background: idx === 0 ? GOLD : '#e2c483' }}
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="text-[9.5px] font-bold text-white px-1.5 py-0.5 rounded shrink-0"
                      style={{ background: m.iconColor }}
                    >
                      {m.platform}
                    </span>
                    <span className="text-[10.5px] font-bold text-neutral-600 truncate">{m.author}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(m)}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#faf6ec] border border-[#eadfc8] text-[10px] font-bold text-[#854f0b] active:scale-95 cursor-pointer shrink-0"
                  >
                    <Pencil className="w-2.5 h-2.5" />
                    <span>修改首发</span>
                  </button>
                </div>
                <p className="text-[12px] font-bold text-neutral-800 leading-snug mt-1 line-clamp-2">{m.title}</p>
                {/* 媒体属性、媒体级别和发布时间展示在标题下方 */}
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-neutral-400">
                  <span className="truncate">{m.type} · {m.level}</span>
                  <span className="font-mono tabular-nums text-[#94600f] shrink-0">{m.time}</span>
                </div>
              </div>
            );
          })}
        </div>
        {mediaList.length > 3 && (
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className="mt-2 w-full h-9 rounded-xl bg-[#faf6ec] text-[11px] font-bold text-[#8c6a2f] flex items-center justify-center gap-1 active:scale-[0.99] transition-all"
          >
            {expanded ? <>收起<ChevronUp className="w-3.5 h-3.5" /></> : <>展开全部 {mediaList.length} 条<ChevronDown className="w-3.5 h-3.5" /></>}
          </button>
        )}
      </div>

      {/* 修改首发移动端弹窗 */}
      {editingItem && (
        <div
          onClick={() => setEditingItem(null)}
          className="fixed inset-0 z-[260] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-[390px] bg-white rounded-t-3xl sm:rounded-2xl p-5 pb-7 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-black text-neutral-900">
                修改首发（{editingItem.platform}）
              </span>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block text-neutral-500 font-bold mb-1">首发标题</label>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:border-[#8C6B39] outline-none"
                />
              </div>
              <div>
                <label className="block text-neutral-500 font-bold mb-1">首发账号 / 作者</label>
                <input
                  type="text"
                  value={draftAuthor}
                  onChange={(e) => setDraftAuthor(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:border-[#8C6B39] outline-none"
                />
              </div>
              <div>
                <label className="block text-neutral-500 font-bold mb-1">首发时间</label>
                <input
                  type="text"
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:border-[#8C6B39] outline-none font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="h-9 rounded-full border border-neutral-200 text-neutral-600 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="h-9 rounded-full bg-[#593E1A] text-white text-xs font-bold cursor-pointer"
              >
                保存修改
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
