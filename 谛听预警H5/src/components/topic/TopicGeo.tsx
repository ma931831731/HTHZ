import React from 'react';
import { X, MapPin, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { computeProvinceBreakdown } from '../../utils/topicStats';

/* ────────────────────────────────────────────────────────────────────────────
 * 话题「数据统计」页 · 08 地域（v3.43）
 * 地图卡沿用 RegionalHeatmapCard（发布区域 / IP 属地双模，target 派生合计 = 总量），
 * 本文件只补两件它没有的东西：
 *   省份明细抽屉 —— 点省份后看该省平台构成与代表信息（v3.44：差异洞察条已随需求下线）
 * ──────────────────────────────────────────────────────────────────────────── */

const PUB_COLOR = '#b3771c';
const IP_COLOR = '#23814c';

export interface ProvinceSelection {
  mode: '发布区域' | 'IP属地';
  name: string;
  count: number;
  percent: number;
}

export function TopicProvinceSheet({
  selection,
  total,
  records,
  onClose,
}: {
  selection: ProvinceSelection | null;
  total: number;
  records: { id: string; title: string; platform: string }[];
  onClose: () => void;
}) {
  const breakdown = React.useMemo(
    () => (selection ? computeProvinceBreakdown(selection.count) : { platforms: [] }),
    [selection],
  );
  const topSum = breakdown.platforms.reduce((s, p) => s + p.value, 0);
  const otherValue = Math.max(0, (selection?.count ?? 0) - topSum);
  const maxValue = breakdown.platforms[0]?.value || 1;

  return (
    <AnimatePresence>
      {selection && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={`${selection.name}地域明细`}>
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 240 }}
            className="relative bg-[#f7f1e3] rounded-t-[22px] max-h-[72%] flex flex-col overflow-hidden"
          >
            <div className="bg-white px-4 pt-2.5 pb-3 border-b border-neutral-100 shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-neutral-300 mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: selection.mode === '发布区域' ? PUB_COLOR : IP_COLOR }} />
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-black text-neutral-900 leading-tight">
                      {selection.name}
                      <span className="ml-1.5 text-[10px] font-bold text-neutral-400">{selection.mode}</span>
                    </h3>
                    <p className="text-[10.5px] font-bold text-neutral-400 tabular-nums mt-0.5">
                      {selection.count.toLocaleString('zh-CN')} 条 · 占总量 {selection.percent.toFixed(1)}%
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="tap-44 w-7 h-7 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-500 active:scale-95"
                  aria-label="关闭"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
              <div>
                <p className="text-[11px] font-black text-neutral-500 mb-2">该省平台构成</p>
                <div className="bg-white rounded-2xl p-3.5 border border-neutral-100 space-y-2.5">
                  {breakdown.platforms.map(p => (
                    <div key={p.name} className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-neutral-700 w-[68px] shrink-0 truncate">{p.name}</span>
                      <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${(p.value / maxValue) * 100}%`, background: p.color }} />
                      </div>
                      <span className="text-[10.5px] font-bold text-neutral-500 tabular-nums w-[38px] text-right">{p.value.toLocaleString('zh-CN')}</span>
                    </div>
                  ))}
                  {otherValue > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-neutral-500 w-[68px] shrink-0 truncate">其他平台</span>
                      <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-[#d8cdb6]" style={{ width: `${(otherValue / maxValue) * 100}%` }} />
                      </div>
                      <span className="text-[10.5px] font-bold text-neutral-400 tabular-nums w-[38px] text-right">{otherValue.toLocaleString('zh-CN')}</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-black text-neutral-500 mb-2">该省代表信息</p>
                <div className="bg-white rounded-2xl border border-neutral-100 divide-y divide-neutral-50">
                  {records.slice(0, 3).map(r => (
                    <div key={r.id} className="px-3.5 py-2.5">
                      <p className="text-[11.5px] font-bold text-neutral-800 leading-snug line-clamp-2">{r.title}</p>
                      <p className="text-[10px] font-bold text-neutral-400 mt-1 flex items-center gap-1">
                        {r.platform}
                        <ChevronRight className="w-3 h-3" />
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[10px] text-neutral-400 text-center pb-2">话题总量 {total.toLocaleString('zh-CN')} 条</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
