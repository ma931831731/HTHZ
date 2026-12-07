import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { ChevronDown, ChevronUp, BadgeCheck } from 'lucide-react';
import { TopicActors, TopicStructure } from '../../utils/topicStats';

/* ────────────────────────────────────────────────────────────────────────────
 * 话题「数据统计」页 · 结构 + 传播主体（v3.43）
 * 09 渠道与平台 / 10 媒体属性 / 11 情感倾向 / 12 活跃平台·账号 / 13 重点媒体
 * ──────────────────────────────────────────────────────────────────────────── */

const POS = '#2e9e5f';
const NEU = '#b3a488';
const NEG = '#d8432f';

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
    <div className={`bg-white rounded-2xl p-4 shadow-xs border border-neutral-100 h-full ${className}`}>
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

/** 09 平台分类统计（v3.44：原「渠道与平台」更名，环形中心改「合计」；「平台 TOP5」整块删除） */
export function TopicChannelPlatformCard({
  structure,
  total,
}: {
  structure: TopicStructure;
  total: number;
}) {
  const donut = structure.channels.map(c => ({ ...c }));

  return (
    <Card title="平台分类统计">
      <div className="h-[152px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={donut}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius={44}
              outerRadius={68}
              paddingAngle={2}
              stroke="none"
            >
              {donut.map(d => <Cell key={d.name} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[10px] font-bold text-neutral-400">合计</span>
          <span className="text-[17px] font-black text-neutral-900 tabular-nums leading-tight">{total.toLocaleString('zh-CN')}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-1">
        {donut.map(c => (
          <div key={c.name} className="flex items-center gap-1.5 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: c.color }} />
            <span className="text-[10.5px] font-bold text-neutral-600 truncate flex-1">{c.name}</span>
            <span className="text-[10px] font-bold text-neutral-400 tabular-nums shrink-0">
              {((c.value / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** 10 媒体属性（v3.45：与平台分类统计同款版式 —— 大环居中 + 双列图例；挪到活跃与分布下方） */
export function TopicMediaAttrCard({ structure }: { structure: TopicStructure }) {
  const { news, gov, total } = structure.mediaAttr;
  const data = [
    { name: '新闻媒体', value: news, color: '#185fa5' },
    { name: '政务发布', value: gov, color: '#2e9e5f' },
  ];
  return (
    <Card title="媒体属性">
      <div className="h-[152px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius={44}
              outerRadius={68}
              paddingAngle={2}
              stroke="none"
            >
              {data.map(d => <Cell key={d.name} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[10px] font-bold text-neutral-400">媒体类</span>
          <span className="text-[17px] font-black text-neutral-900 tabular-nums leading-tight">{total.toLocaleString('zh-CN')}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-1">
        {data.map(d => (
          <div key={d.name} className="flex items-center gap-1.5 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: d.color }} />
            <span className="text-[10.5px] font-bold text-neutral-600 truncate flex-1">{d.name}</span>
            <span className="text-[10px] font-bold text-neutral-400 tabular-nums shrink-0">
              {((d.value / (total || 1)) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
      <p className="text-[9.5px] text-neutral-400 mt-2 leading-snug">占话题总量 14.9%，其余为网民发布</p>
    </Card>
  );
}

/** 11 情感倾向（v3.45：与平台分类统计同款版式 —— 大环居中 + 双列图例） */
export function TopicSentimentCard({ structure }: { structure: TopicStructure }) {
  const { pos, neu, neg } = structure.sentiment;
  const sentimentTotal = pos + neu + neg;
  const data = [
    { name: '正面', value: pos, color: POS },
    { name: '中性', value: neu, color: NEU },
    { name: '负面', value: neg, color: NEG },
  ];
  return (
    <Card title="情感倾向">
      <div className="h-[152px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius={44}
              outerRadius={68}
              paddingAngle={2}
              stroke="none"
            >
              {data.map(d => <Cell key={d.name} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[10px] font-bold text-neutral-400">合计</span>
          <span className="text-[17px] font-black text-neutral-900 tabular-nums leading-tight">{sentimentTotal.toLocaleString('zh-CN')}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-1">
        {data.map(d => (
          <div key={d.name} className="flex items-center gap-1.5 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: d.color }} />
            <span className="text-[10.5px] font-bold text-neutral-600 truncate flex-1">{d.name}</span>
            <span className="text-[10px] font-bold text-neutral-400 tabular-nums shrink-0">
              {((d.value / (sentimentTotal || 1)) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** 12 活跃平台 · 活跃账号（tab） */
export function TopicActorsCard({ actors }: { actors: TopicActors }) {
  const [tab, setTab] = React.useState<'platform' | 'author'>('platform');
  const list = tab === 'platform'
    ? actors.platforms.map(p => ({ name: p.name, value: p.value, color: p.color, extra: '' }))
    : actors.authors.map(a => ({ name: a.name, value: a.value, color: '#b3771c', extra: a.region }));
  const max = list[0]?.value || 1;

  return (
    <Card title="活跃与分布">
      <div className="flex bg-[#f1efe8] rounded-lg p-0.5 mb-3">
        {[{ k: 'platform' as const, t: '活跃平台' }, { k: 'author' as const, t: '活跃账号' }].map(opt => (
          <button
            key={opt.k}
            type="button"
            onClick={() => setTab(opt.k)}
            aria-pressed={tab === opt.k}
            className={`flex-1 h-7 rounded-md text-[11px] font-bold transition-all active:scale-[0.98] ${
              tab === opt.k ? 'bg-white text-[#94600f] shadow-2xs' : 'text-neutral-500'
            }`}
          >
            {opt.t}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {list.map((item, idx) => (
          <div key={item.name} className="flex items-center gap-2">
            <span className={`text-[9.5px] font-black w-4 shrink-0 tabular-nums ${idx < 3 ? 'text-[#94600f]' : 'text-neutral-300'}`}>{idx + 1}</span>
            <span className="text-[10.5px] font-bold text-neutral-700 w-[76px] shrink-0 truncate flex items-center gap-0.5">
              {item.name}
              {tab === 'author' && idx === 0 && <BadgeCheck className="w-3 h-3 text-[#185fa5] shrink-0" />}
            </span>
            <div className="flex-1 h-1.5 bg-[#faf6ec] rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${(item.value / max) * 100}%`, background: item.color }} />
            </div>
            <span className="text-[10px] font-bold text-neutral-500 tabular-nums w-[42px] text-right">{item.value.toLocaleString('zh-CN')}</span>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-neutral-400 mt-2.5">
        {tab === 'platform'
          ? `TOP10 合计 ${actors.platforms.reduce((s, p) => s + p.value, 0).toLocaleString('zh-CN')} 条`
            : `TOP10 账号合计 ${actors.authorTotal.toLocaleString('zh-CN')} 条`}
      </p>
    </Card>
  );
}

/** 13 重点媒体 */
export function TopicKeyMediaCard({ actors }: { actors: TopicActors }) {
  const rank = actors.mediaRank.slice(0, 10);
  const max = rank[0]?.value || 1;
  const restCount = Math.max(0, actors.mediaOutlets - rank.length);
  const restValue = Math.max(0, actors.mediaLevels.reduce((s, l) => s + l.count, 0) - actors.mediaRankTotal);

  return (
    <Card title="重点媒体">
      <div className="grid grid-cols-3 gap-1.5">
        {actors.mediaLevels.map(l => (
          <div key={l.level} className="rounded-xl bg-[#faf6ec] px-2 pt-2 pb-1.5 overflow-hidden">
            <div className="h-[3px] rounded-full mb-1.5 -mx-2" style={{ background: l.color }} />
            <p className="text-[10px] font-bold text-neutral-500 truncate">{l.level}</p>
            <p className="text-[13px] font-black text-neutral-900 tabular-nums leading-tight">
              {l.outlets}<span className="text-[9px] font-bold text-neutral-400 ml-0.5">家</span>
            </p>
            <p className="text-[9.5px] font-bold tabular-nums" style={{ color: l.color }}>{l.count.toLocaleString('zh-CN')} 条</p>
          </div>
        ))}
      </div>

      <div className="mt-3 pt-3 border-t border-neutral-100">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-[11px] font-black text-neutral-700">媒体榜 TOP {rank.length}</span>
        </div>
        <div className="space-y-2">
          {rank.map((m, idx) => (
            <div key={m.name} className="flex items-center gap-2">
              <span className={`text-[9.5px] font-black w-4 shrink-0 tabular-nums ${idx < 3 ? 'text-[#94600f]' : 'text-neutral-300'}`}>{idx + 1}</span>
              <span className="text-[10.5px] font-bold text-neutral-700 w-[86px] shrink-0 truncate">{m.name}</span>
              <span className="text-[9px] font-bold text-neutral-400 px-1 rounded bg-neutral-100 shrink-0">{m.region}</span>
              <div className="flex-1 h-1.5 bg-[#faf6ec] rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-[#b3771c]" style={{ width: `${(m.value / max) * 100}%` }} />
              </div>
              <span className="text-[10px] font-bold text-neutral-500 tabular-nums w-[34px] text-right">{m.value}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
