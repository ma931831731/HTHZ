import React, { useState } from 'react';
import { ChevronRight, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { distribute } from '../utils/feed';

export interface ProvinceHeatItem {
  name: string;
  short: string;
  cx: number;
  cy: number;
  d: string;
  pubCount: number; // 发布区域数据量
  ipCount: number;  // IP属地数据量
}

// 完整的中国主要省市简化地理网格（紧凑贴合中国版图轮廓）
export const CHINA_HEATMAP_PROVINCES: ProvinceHeatItem[] = [
  { name: '新疆', short: '新', cx: 88, cy: 96, d: 'M38,56 L128,62 L138,118 L52,128 L34,96 Z', pubCount: 420, ipCount: 610 },
  { name: '西藏', short: '藏', cx: 98, cy: 162, d: 'M52,130 L136,136 L144,186 L64,184 L48,158 Z', pubCount: 180, ipCount: 240 },
  { name: '青海', short: '青', cx: 148, cy: 132, d: 'M130,110 L178,114 L176,152 L136,148 Z', pubCount: 310, ipCount: 390 },
  { name: '甘肃', short: '甘', cx: 174, cy: 118, d: 'M130,78 L168,86 L202,126 L186,144 L168,116 L136,108 Z', pubCount: 1640, ipCount: 1480 },
  { name: '内蒙古', short: '蒙', cx: 218, cy: 82, d: 'M136,62 L248,54 L286,32 L302,56 L262,96 L196,102 L166,84 Z', pubCount: 580, ipCount: 790 },
  { name: '宁夏', short: '宁', cx: 198, cy: 116, d: 'M190,104 L208,104 L206,126 L190,126 Z', pubCount: 490, ipCount: 530 },
  { name: '陕西', short: '陕', cx: 216, cy: 136, d: 'M204,106 L228,106 L230,158 L202,158 Z', pubCount: 4820, ipCount: 4210 },
  { name: '四川', short: '川', cx: 178, cy: 170, d: 'M146,150 L204,152 L202,192 L152,190 Z', pubCount: 1890, ipCount: 2610 },
  { name: '重庆', short: '渝', cx: 212, cy: 174, d: 'M202,160 L224,160 L222,184 L202,184 Z', pubCount: 1320, ipCount: 1750 },
  { name: '云南', short: '滇', cx: 174, cy: 214, d: 'M148,192 L198,194 L192,236 L150,232 Z', pubCount: 680, ipCount: 940 },
  { name: '贵州', short: '黔', cx: 212, cy: 202, d: 'M198,186 L228,186 L226,214 L196,214 Z', pubCount: 610, ipCount: 880 },
  { name: '广西', short: '桂', cx: 226, cy: 228, d: 'M196,216 L244,216 L240,242 L198,238 Z', pubCount: 740, ipCount: 1120 },
  { name: '黑龙江', short: '黑', cx: 318, cy: 46, d: 'M288,24 L346,28 L342,66 L296,64 Z', pubCount: 720, ipCount: 980 },
  { name: '吉林', short: '吉', cx: 314, cy: 72, d: 'M292,64 L338,66 L334,84 L290,82 Z', pubCount: 590, ipCount: 810 },
  { name: '辽宁', short: '辽', cx: 296, cy: 90, d: 'M278,80 L316,82 L310,104 L278,100 Z', pubCount: 960, ipCount: 1340 },
  { name: '北京', short: '京', cx: 262, cy: 96, d: 'M252,88 L272,88 L272,104 L252,104 Z', pubCount: 3940, ipCount: 2390 },
  { name: '天津', short: '津', cx: 274, cy: 104, d: 'M268,98 L282,98 L282,110 L268,110 Z', pubCount: 890, ipCount: 920 },
  { name: '河北', short: '冀', cx: 256, cy: 110, d: 'M244,94 L276,94 L274,124 L244,124 Z', pubCount: 1420, ipCount: 1960 },
  { name: '山西', short: '晋', cx: 236, cy: 118, d: 'M228,98 L244,98 L244,134 L228,134 Z', pubCount: 980, ipCount: 1280 },
  { name: '山东', short: '鲁', cx: 278, cy: 124, d: 'M260,114 L298,114 L296,134 L260,134 Z', pubCount: 1760, ipCount: 2850 },
  { name: '河南', short: '豫', cx: 248, cy: 144, d: 'M230,134 L264,134 L264,156 L230,156 Z', pubCount: 1680, ipCount: 2420 },
  { name: '江苏', short: '苏', cx: 288, cy: 146, d: 'M274,134 L302,134 L302,156 L274,156 Z', pubCount: 2040, ipCount: 3480 },
  { name: '上海', short: '沪', cx: 306, cy: 158, d: 'M298,152 L314,152 L314,166 L298,166 Z', pubCount: 2680, ipCount: 2150 },
  { name: '安徽', short: '皖', cx: 274, cy: 158, d: 'M264,144 L284,144 L284,172 L264,172 Z', pubCount: 1080, ipCount: 1540 },
  { name: '湖北', short: '鄂', cx: 246, cy: 168, d: 'M224,156 L264,156 L264,178 L224,178 Z', pubCount: 1520, ipCount: 1980 },
  { name: '浙江', short: '浙', cx: 294, cy: 176, d: 'M284,164 L308,164 L306,188 L284,188 Z', pubCount: 2150, ipCount: 3190 },
  { name: '江西', short: '赣', cx: 270, cy: 190, d: 'M258,176 L282,176 L280,206 L258,206 Z', pubCount: 840, ipCount: 1180 },
  { name: '湖南', short: '湘', cx: 242, cy: 194, d: 'M228,178 L258,178 L256,210 L228,210 Z', pubCount: 1380, ipCount: 1860 },
  { name: '福建', short: '闽', cx: 288, cy: 202, d: 'M278,188 L302,188 L298,216 L276,216 Z', pubCount: 1120, ipCount: 1620 },
  { name: '广东', short: '粤', cx: 260, cy: 226, d: 'M242,212 L282,212 L276,240 L242,238 Z', pubCount: 3120, ipCount: 5640 },
  { name: '海南', short: '琼', cx: 238, cy: 254, d: 'M230,248 L246,248 L246,260 L230,260 Z', pubCount: 340, ipCount: 460 }
];

interface RegionalHeatmapCardProps {
  multiplier?: number;
  /** v3.41：目标总量 —— 提供时按各省权重 distribute，合计严格等于该值（与页面锚点对齐） */
  target?: number;
  onSelectProvince?: (type: '发布区域' | 'IP属地', provinceName: string, count: number) => void;
}

export default function RegionalHeatmapCard({
  multiplier = 1,
  target,
  onSelectProvince
}: RegionalHeatmapCardProps) {
  // 'pub' = 发布区域, 'ip' = IP属地
  const [mapMode, setMapMode] = useState<'pub' | 'ip'>('pub');
  const [selectedProvName, setSelectedProvName] = useState<string>('陕西');
  const [scale, setScale] = useState<number>(1);

  const isPub = mapMode === 'pub';
  const themeColor = isPub ? '#b3771c' : '#23814c';

  // Compute scaled data and sort
  // v3.41：优先走 target 派生 —— 各省权重分配后合计严格等于 target；
  // 未提供 target 时回退旧 multiplier 缩放（multiplier 为 0 表示本窗口没有数据，
  // 此时不能兜底成 1，否则地图合计会凭空多出几十条）
  const rawCounts = CHINA_HEATMAP_PROVINCES.map(p => (isPub ? p.pubCount : p.ipCount));
  const scaledCounts =
    target != null
      ? distribute(target, rawCounts)
      : rawCounts.map(raw => (multiplier === 0 ? 0 : Math.max(1, Math.round(raw * multiplier))));
  const computedProvinces = CHINA_HEATMAP_PROVINCES.map((p, i) => ({
    ...p,
    count: scaledCounts[i]
  }));

  const sortedProvinces = [...computedProvinces].sort((a, b) => b.count - a.count);
  const maxCount = sortedProvinces[0]?.count || 1;
  const totalCount = sortedProvinces.reduce((acc, cur) => acc + cur.count, 0) || 1;
  const top5Names = new Set(sortedProvinces.slice(0, 5).map(p => p.name));

  const selectedProv =
    computedProvinces.find(p => p.name === selectedProvName) || sortedProvinces[0];
  const selectedRank = sortedProvinces.findIndex(p => p.name === selectedProv?.name) + 1;
  const selectedPercent = selectedProv
    ? ((selectedProv.count / totalCount) * 100).toFixed(1)
    : '0.0';

  // Color interpolation for heat levels
  const getProvinceFill = (count: number, isSelected: boolean) => {
    const ratio = count / maxCount;
    if (isPub) {
      if (isSelected) return '#6e1f14';
      if (ratio > 0.75) return '#8f2718';
      if (ratio > 0.5) return '#d8432f';
      if (ratio > 0.3) return '#c9881c';
      if (ratio > 0.15) return '#e8c274';
      return '#f9ecd0';
    } else {
      if (isSelected) return '#14512f';
      if (ratio > 0.75) return '#1b673d';
      if (ratio > 0.5) return '#23814c';
      if (ratio > 0.3) return '#2e9e5f';
      if (ratio > 0.15) return '#d3eddc';
      return '#e9f6ee';
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-100 space-y-3.5">
      {/* Header Row with Segmented Switcher */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-4 rounded-full transition-colors"
            style={{ backgroundColor: themeColor }}
          />
          <h3 className="text-xs font-bold text-neutral-800">
            {isPub ? '发布区域热力分布' : 'IP属地热力分布'}
          </h3>
        </div>

        {/* Segmented Control: 发布区域 vs IP属地 */}
        <div className="bg-neutral-100 p-0.5 rounded-xl flex items-center border border-neutral-200/60">
          <button
            type="button"
            onClick={() => {
              setMapMode('pub');
              setSelectedProvName('陕西');
            }}
            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
              isPub
                ? 'bg-white text-[#b3771c] shadow-2xs font-extrabold'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            发布区域
          </button>
          <button
            type="button"
            onClick={() => {
              setMapMode('ip');
              setSelectedProvName('广东');
            }}
            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
              !isPub
                ? 'bg-white text-teal-700 shadow-2xs font-extrabold'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            IP属地
          </button>
        </div>
      </div>

      {/* GIS Map Canvas */}
      <div
        className={`relative rounded-xl border overflow-hidden h-[215px] flex items-center justify-center transition-colors ${
          isPub
            ? 'bg-[#faf6ec] border-amber-200/60'
            : 'bg-[#e9f6ee] border-teal-200/60'
        }`}
      >
        {/* Zoom Controls */}
        <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setScale(s => Math.min(1.45, +(s + 0.15).toFixed(2)))}
            className="w-6 h-6 rounded-lg bg-white/90 border border-neutral-200/80 shadow-2xs flex items-center justify-center text-neutral-600 hover:text-neutral-900 cursor-pointer"
            title="放大"
            aria-label="放大地图"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setScale(s => Math.max(0.85, +(s - 0.15).toFixed(2)))}
            className="w-6 h-6 rounded-lg bg-white/90 border border-neutral-200/80 shadow-2xs flex items-center justify-center text-neutral-600 hover:text-neutral-900 cursor-pointer"
            title="缩小"
            aria-label="缩小地图"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          {scale !== 1 && (
            <button
              type="button"
              onClick={() => setScale(1)}
              className="w-6 h-6 rounded-lg bg-white/90 border border-neutral-200/80 shadow-2xs flex items-center justify-center text-neutral-600 hover:text-neutral-900 cursor-pointer"
              title="复位"
              aria-label="地图复位"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Top-left subtle mode subtitle */}
        <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
          <span className="text-[9.5px] font-bold text-neutral-400 bg-white/80 backdrop-blur-xs px-2 py-0.5 rounded-md border border-neutral-200/60">
            {isPub ? '按信源媒体发布地域统计' : '按发帖账号真实IP属地统计'}
          </span>
        </div>

        {/* China Map SVG */}
        <svg
          viewBox="25 18 330 248"
          className="w-full h-full transition-transform duration-200"
          style={{ transform: `scale(${scale})` }}
        >
          {computedProvinces.map(prov => {
            const isSelected = selectedProv?.name === prov.name;
            const isTop5 = top5Names.has(prov.name);
            const fill = getProvinceFill(prov.count, isSelected);
            const ratio = prov.count / maxCount;

            return (
              <g
                key={prov.name}
                onClick={() => setSelectedProvName(prov.name)}
                className="cursor-pointer transition-opacity hover:opacity-90"
              >
                <path
                  d={prov.d}
                  fill={fill}
                  stroke={isSelected ? '#1f1810' : '#fffdf8'}
                  strokeWidth={isSelected ? 1.6 : 0.9}
                  strokeLinejoin="round"
                />
                {isTop5 && (
                  <>
                    <circle
                      cx={prov.cx}
                      cy={prov.cy}
                      r="6"
                      fill={isPub ? '#d8432f' : '#23814c'}
                      fillOpacity="0.3"
                    >
                      <animate
                        attributeName="r"
                        values="2.5;8;2.5"
                        dur="2.2s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="fill-opacity"
                        values="0.55;0.05;0.55"
                        dur="2.2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    <circle
                      cx={prov.cx}
                      cy={prov.cy}
                      r="2.2"
                      fill={isPub ? '#d8432f' : '#1b673d'}
                    />
                  </>
                )}
                <text
                  x={prov.cx}
                  y={prov.cy + 2.5}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="700"
                  fill={ratio > 0.45 || isSelected ? '#fffdf8' : '#3a2c1a'}
                  className="pointer-events-none select-none"
                >
                  {prov.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Bottom-left Heat Legend */}
        <div className="absolute bottom-2.5 left-2.5 bg-white/90 backdrop-blur-xs px-2 py-1 rounded-lg border border-neutral-200/70 flex items-center gap-1.5 text-[9px] text-neutral-500 font-bold">
          <span>低</span>
          <span
            className={`w-12 h-1.5 rounded-full ${
              isPub
                ? 'bg-gradient-to-r from-amber-100 via-amber-400 to-[#b3771c]'
                : 'bg-gradient-to-r from-teal-100 via-teal-400 to-teal-800'
            }`}
          />
          <span>高</span>
        </div>

        {/* Bottom-right Selected Province Floating Badge */}
        {selectedProv && (
          <div
            onClick={() => {
              if (onSelectProvince) {
                onSelectProvince(isPub ? '发布区域' : 'IP属地', selectedProv.name, selectedProv.count);
              }
            }}
            className={`absolute bottom-2.5 right-2.5 bg-white/95 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border shadow-xs flex items-center gap-2 ${
              onSelectProvince ? 'cursor-pointer hover:bg-white active:scale-95 transition-all' : ''
            } ${isPub ? 'border-red-200' : 'border-teal-200'}`}
          >
            <div className="text-left">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-black text-neutral-900">{selectedProv.name}</span>
                <span
                  className={`text-[9px] font-bold px-1 rounded ${
                    isPub ? 'bg-red-50 text-[#b3771c]' : 'bg-teal-50 text-teal-700'
                  }`}
                >
                  TOP {selectedRank}
                </span>
              </div>
              <div className="text-[9.5px] text-neutral-500 font-bold">
                {selectedProv.count.toLocaleString()} 条 ({selectedPercent}%)
              </div>
            </div>
            {onSelectProvince && (
              <ChevronRight className={`w-3.5 h-3.5 ${isPub ? 'text-[#b3771c]' : 'text-teal-700'}`} />
            )}
          </div>
        )}
      </div>

      {/* Top 6 Provinces Compact Ranking Grid */}
      <div className="space-y-2 pt-0.5">
        <div className="flex items-center justify-between text-[10.5px] text-neutral-400 font-bold">
          <span>{isPub ? '发布区域排行 TOP 6' : '活跃 IP 属地排行 TOP 6'}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {sortedProvinces.slice(0, 6).map((prov, idx) => {
            const isSelected = selectedProv?.name === prov.name;
            const pct = Math.round((prov.count / maxCount) * 100);
            const sharePct = ((prov.count / totalCount) * 100).toFixed(1);

            return (
              <div
                key={prov.name}
                onClick={() => {
                  setSelectedProvName(prov.name);
                  if (onSelectProvince) {
                    onSelectProvince(isPub ? '发布区域' : 'IP属地', prov.name, prov.count);
                  }
                }}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? isPub
                      ? 'bg-red-50/40 border-red-200'
                      : 'bg-teal-50/40 border-teal-200'
                    : 'bg-[#faf6ec] border-neutral-100 hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-4 h-4 rounded text-[9px] font-black flex items-center justify-center ${
                        idx < 3
                          ? isPub
                            ? 'bg-[#b3771c] text-white'
                            : 'bg-teal-600 text-white'
                          : 'bg-neutral-200/80 text-neutral-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-extrabold text-neutral-800">{prov.name}</span>
                  </div>
                  <span className="text-[10.5px] font-bold text-neutral-600 flex items-center gap-0.5">
                    {prov.count.toLocaleString()}
                    <span className="text-[9px] text-neutral-400">({sharePct}%)</span>
                    <ChevronRight className="w-3 h-3 text-neutral-400 shrink-0" />
                  </span>
                </div>
                <div className="w-full h-1 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isPub ? '#b3771c' : '#23814c'
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
