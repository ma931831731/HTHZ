import React from 'react';
import { TopicContent } from '../../utils/topicStats';

/* ────────────────────────────────────────────────────────────────────────────
 * 话题「数据统计」页 · 观点与热词（v3.43）
 * 14 媒体观点 / 网民观点（tab） · 15 热词（排行 / 词云切换）
 * ──────────────────────────────────────────────────────────────────────────── */

const WORD_COLORS = ['#8c6a2f', '#b3771c', '#c9a961', '#94600f', '#a8873f'];

function Card({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-100">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-1.5 h-3.5 rounded-full bg-[#b3771c] shrink-0" />
          <h3 className="text-[13px] font-black text-neutral-900 truncate">{title}</h3>
        </div>
        {note && <span className="text-[10px] font-bold text-neutral-400 shrink-0">{note}</span>}
      </div>
      {children}
    </div>
  );
}

const OPINION_PERIODS = [
  { id: 'p4', label: '12-01 16:00~18:00', scale: 1.0 },
  { id: 'p3', label: '12-01 14:00~16:00', scale: 0.84 },
  { id: 'p2', label: '12-01 12:00~14:00', scale: 0.68 },
  { id: 'p1', label: '12-01 10:00~12:00', scale: 0.45 },
];

/** 14 观点分析（媒体观点与网民观点上下直接展示，右侧时间段下拉筛选并触发更新观点） */
export function TopicOpinionCard({ content }: { content: TopicContent }) {
  const [mediaPeriodId, setMediaPeriodId] = React.useState<string>(OPINION_PERIODS[0].id);
  const [netPeriodId, setNetPeriodId] = React.useState<string>(OPINION_PERIODS[0].id);
  const [refreshTick, setRefreshTick] = React.useState(0);

  const mediaPeriod = OPINION_PERIODS.find(p => p.id === mediaPeriodId) || OPINION_PERIODS[0];
  const netPeriod = OPINION_PERIODS.find(p => p.id === netPeriodId) || OPINION_PERIODS[0];

  const mediaBaseCounts = [186, 142, 98, 64, 41];
  const mediaTotal = Math.max(
    1,
    mediaBaseCounts
      .slice(0, Math.min(5, content.mediaOpinions.length))
      .reduce((s, n) => s + Math.round(n * mediaPeriod.scale), 0)
  );
  const netTotal = Math.max(
    1,
    content.netOpinions.reduce(
      (s, o) => s + Math.max(12, Math.round((o.share || 15) * 28 * netPeriod.scale)),
      0
    )
  );

  return (
    <div className="space-y-3">
      {/* 上：媒体观点 */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-100">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-1.5 h-3.5 rounded-full bg-[#b3771c] shrink-0" />
            <h3 className="text-[13px] font-black text-neutral-900 truncate">媒体观点</h3>
          </div>
          <select
            value={mediaPeriodId}
            onChange={(e) => {
              setMediaPeriodId(e.target.value);
              setRefreshTick((t) => t + 1);
            }}
            aria-label="媒体观点时间段筛选"
            className="h-7 px-2 rounded-lg bg-[#faf6ec] border border-[#eadfc8] text-[10.5px] font-mono font-bold text-[#854f0b] outline-none cursor-pointer"
          >
            {OPINION_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div key={`media-${mediaPeriodId}-${refreshTick}`} className="space-y-2.5">
          {content.mediaOpinions.slice(0, 5).map((o, idx) => {
            const count = Math.max(8, Math.round((mediaBaseCounts[idx] || 40) * mediaPeriod.scale));
            const shareNum = Number(((count / mediaTotal) * 100).toFixed(1));
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-bold text-neutral-800 truncate flex-1 min-w-0">
                    {o.text.slice(0, 20)}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-[#f5efe2] text-[#6d5f48] text-[10px] font-bold">
                      {count}篇
                    </span>
                    <span className="text-[11.5px] font-black text-[#94600f] w-10 text-right">
                      {shareNum}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-[#f5efe2] overflow-hidden">
                  <div className="h-full rounded-full bg-[#b3771c]" style={{ width: `${shareNum}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 下：网民观点 */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-100">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-1.5 h-3.5 rounded-full bg-[#b3771c] shrink-0" />
            <h3 className="text-[13px] font-black text-neutral-900 truncate">网民观点</h3>
          </div>
          <select
            value={netPeriodId}
            onChange={(e) => {
              setNetPeriodId(e.target.value);
              setRefreshTick((t) => t + 1);
            }}
            aria-label="网民观点时间段筛选"
            className="h-7 px-2 rounded-lg bg-[#faf6ec] border border-[#eadfc8] text-[10.5px] font-mono font-bold text-[#854f0b] outline-none cursor-pointer"
          >
            {OPINION_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div key={`net-${netPeriodId}-${refreshTick}`} className="space-y-2.5 max-h-[215px] overflow-y-auto pr-1">
          {content.netOpinions.slice(0, 20).map((o, idx) => {
            const count = Math.max(12, Math.round((o.share || 15) * 28 * netPeriod.scale));
            const shareNum = Number(((count / netTotal) * 100).toFixed(1));
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-bold text-neutral-800 truncate flex-1 min-w-0">
                    {o.text.slice(0, 20)}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-[#f5efe2] text-[#6d5f48] text-[10px] font-bold">
                      {count}条
                    </span>
                    <span className="text-[11.5px] font-black text-[#94600f] w-10 text-right">
                      {shareNum}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-[#f5efe2] overflow-hidden">
                  <div className="h-full rounded-full bg-[#b3771c]" style={{ width: `${shareNum}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 评论分布分析 */}
      <Card title="评论分布分析">
        <div className="space-y-2.5">
          {[
            { platform: '微博', count: 1420, pct: 39 },
            { platform: '抖音', count: 1095, pct: 30 },
            { platform: '今日头条', count: 658, pct: 18 },
            { platform: '小红书', count: 472, pct: 13 },
          ].map((row) => (
            <div key={row.platform} className="space-y-1">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-bold text-neutral-800">{row.platform}</span>
                <span className="font-mono tabular-nums text-[#6d5f48]">
                  {row.count.toLocaleString()}条 · <b className="text-[#94600f]">{row.pct}%</b>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#f5efe2] overflow-hidden">
                <div className="h-full rounded-full bg-[#b3771c]" style={{ width: `${row.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 评论情感分析 */}
      <Card title="评论情感分析">
        <div className="h-2.5 rounded-full overflow-hidden flex mb-3">
          <div className="bg-[#2e9e5f]" style={{ width: '26%' }} />
          <div className="bg-[#a89b84]" style={{ width: '42%' }} />
          <div className="bg-[#d8432f]" style={{ width: '32%' }} />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: '积极', pct: '26%', color: 'text-[#2e9e5f]', bg: 'bg-[#eef8f2]' },
            { label: '中立', pct: '42%', color: 'text-[#6d5f48]', bg: 'bg-[#f7f3ea]' },
            { label: '消极', pct: '32%', color: 'text-[#d8432f]', bg: 'bg-[#fdf0ee]' },
          ].map((item) => (
            <div key={item.label} className={`rounded-xl py-2 ${item.bg}`}>
              <div className="text-[11px] font-bold text-[#6d5f48]">{item.label}</div>
              <div className={`text-[14px] font-black font-mono tabular-nums mt-0.5 ${item.color}`}>
                {item.pct}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 转发量排名分析 */}
      <Card title="转发量排名分析">
        <div className="space-y-2.5">
          {[
            { title: '华商网：警方通报高陵路段行车纠纷处理进展', reposts: 3420 },
            { title: '陕西都市快报：现场目击者还原事发经过', reposts: 2180 },
            { title: '人民网陕西频道：文明行车莫冲动，依法理性维权', reposts: 1640 },
            { title: '西安交警：持续加强重点路段交通秩序疏导', reposts: 980 },
            { title: '本地资讯号：高陵行车纠纷后续跟进报道', reposts: 615 },
          ].map((item, idx) => (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-bold text-neutral-800 truncate flex-1 min-w-0">{item.title}</span>
                <span className="font-mono font-black text-[#94600f] tabular-nums shrink-0">
                  {item.reposts.toLocaleString()}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#f5efe2] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#c9881c]"
                  style={{ width: `${Math.round((item.reposts / 3420) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/** 14.5 热榜分布（对齐 V8 PC 端：标题改为「热榜分布」，去掉共XX条，展示完整上榜信息与 IP 属地） */
export function TopicHotListCard() {
  const hotItems = [
    { id: 'h1', platform: '微博热搜榜', title: '#高陵行车纠纷引发肢体冲突警方介入#', onTime: '12-01 10:15', offTime: '--', duration: '在榜中', rank: 'Top 3', heat: '142.8w+', ip: '陕西-西安市' },
    { id: 'h2', platform: '抖音热点榜', title: '西安高陵路段行车剐蹭纠纷 警方最新通报', onTime: '12-01 11:20', offTime: '12-01 18:30', duration: '7h10m', rank: 'Top 5', heat: '198.4w+', ip: '陕西-西安市' },
    { id: 'h3', platform: '今日头条热榜', title: '高陵警方通报行车纠纷：涉事双方已接受调查', onTime: '12-01 12:05', offTime: '12-01 16:40', duration: '4h35m', rank: 'Top 4', heat: '86.2w+', ip: '陕西-咸阳市' },
    { id: 'h4', platform: '百度热搜榜', title: '西安高陵行车冲突最新进展', onTime: '12-01 13:10', offTime: '12-01 16:25', duration: '3h15m', rank: 'Top 8', heat: '61.5w+', ip: '陕西-西安市' },
    { id: 'h5', platform: '网易新闻榜', title: '文明出行呼吁：遇剐蹭冷静处理切莫冲动', onTime: '12-01 14:00', offTime: '12-01 16:40', duration: '2h40m', rank: 'Top 10', heat: '43.9w+', ip: '陕西-西安市' },
  ];
  return (
    <Card title="热榜分布">
      <div className="space-y-2">
        {hotItems.map(item => (
          <div
            key={item.id}
            className="rounded-xl bg-[#faf6ec] border border-[#efe6d4] px-3 py-2 space-y-1"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#e6d4ae] text-[#94600f] shrink-0">
                  {item.platform}
                </span>
                <p className="text-[11.5px] font-bold text-neutral-800 truncate">{item.title}</p>
              </div>
              <span className="text-[10px] font-black text-[#b3771c] shrink-0">{item.rank}</span>
            </div>
            {/* 去除 IP 属地；两行清晰标注上榜时间、下榜时间与在榜时长 */}
            <div className="space-y-0.5 text-[10.5px] text-[#8c7d63] font-mono tabular-nums pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <span>上榜时间：{item.onTime}</span>
                <span className="font-bold text-[#94600f]">热度 {item.heat}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>
                  下榜时间：{item.offTime === '--' ? '仍在榜' : item.offTime}
                </span>
                <span className="text-[#6d5f48]">在榜时长：{item.duration}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** 15 热词分析（对齐 V8 PC 端：标题改为「热词分析」，去掉顶部总数与多余提示） */
export function TopicHotWordCard({ content }: { content: TopicContent }) {
  const words = content.hotWords;
  const top = words.slice(0, 10);
  const max = top[0]?.value || 1;
  const cloudMax = words[0]?.value || 1;
  const cloudMin = words[words.length - 1]?.value || 1;

  return (
    <Card title="热词分析">
      {/* 1. 词云 */}
      <div className="rounded-xl bg-[#faf6ec] border border-[#efe6d4] px-3 py-2.5 mb-3">
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          {words.slice(0, 30).map((w, idx) => {
            const t = cloudMax === cloudMin ? 1 : (w.value - cloudMin) / (cloudMax - cloudMin);
            const size = 11 + t * 9;
            return (
              <span
                key={w.word}
                className="font-black leading-none"
                style={{
                  fontSize: `${size.toFixed(1)}px`,
                  color: WORD_COLORS[idx % WORD_COLORS.length],
                  opacity: 0.6 + t * 0.4,
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      </div>

      {/* 2. 热词排行 */}
      <div className="space-y-2">
        {top.map((w, idx) => (
          <div key={w.word} className="flex items-center gap-2">
            <span className={`text-[9.5px] font-black w-4 shrink-0 tabular-nums ${idx < 3 ? 'text-[#94600f]' : 'text-neutral-300'}`}>{idx + 1}</span>
            <span className="text-[10.5px] font-bold text-neutral-700 w-[42px] shrink-0 truncate">{w.word}</span>
            <div className="flex-1 h-1.5 bg-[#faf6ec] rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-[#b3771c]" style={{ width: `${(w.value / max) * 100}%` }} />
            </div>
            <span className="text-[10px] font-bold text-neutral-500 tabular-nums w-[42px] text-right">{w.value.toLocaleString('zh-CN')}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
