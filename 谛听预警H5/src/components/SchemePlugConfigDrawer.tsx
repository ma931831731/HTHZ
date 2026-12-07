import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, SlidersHorizontal, Check, Zap, MapPin, Building2, LayoutGrid, RotateCcw } from 'lucide-react';
import { SchemeFeatureConfig } from '../types';
import { useEscapeClose, useDialogFocus } from '../utils/a11y';

interface SchemePlugConfigDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  schemeTitle: string;
  config: SchemeFeatureConfig;
  onSaveConfig: (newConfig: SchemeFeatureConfig) => void;
}

export default function SchemePlugConfigDrawer({
  isOpen,
  onClose,
  schemeTitle,
  config,
  onSaveConfig,
}: SchemePlugConfigDrawerProps) {
  /** 无障碍：Esc 关闭 + 焦点管理（微信外接键盘 / PC 微信可用） */
  useEscapeClose(onClose, isOpen);
  const dialogRef = useDialogFocus(isOpen);
  const [localConfig, setLocalConfig] = useState<SchemeFeatureConfig>(config);

  useEffect(() => {
    setLocalConfig(config);
  }, [config, isOpen]);

  if (!isOpen) return null;

  const handleToggle = (key: keyof SchemeFeatureConfig) => {
    setLocalConfig((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleApplyPreset = (type: 'all' | 'none') => {
    if (type === 'all') {
      setLocalConfig({
        hasCategoryStats: true,
        hasUnitStats: true,
        hasAreaStats: true,
      });
    } else {
      setLocalConfig({
        hasCategoryStats: false,
        hasUnitStats: false,
        hasAreaStats: false,
      });
    }
  };

  const handleSave = () => {
    onSaveConfig(localConfig);
    onClose();
  };

  const enabledCount =
    (localConfig.hasCategoryStats ? 1 : 0) +
    (localConfig.hasUnitStats ? 1 : 0) +
    (localConfig.hasAreaStats ? 1 : 0);

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="功能开关配置" className="absolute inset-0 bg-black/60 z-50 flex flex-col justify-end">
      {/* Backdrop */}
      <div className="absolute inset-x-0 top-0 bottom-[55%]" onClick={onClose} />

      {/* Drawer content */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 220 }}
        className="w-full bg-white rounded-t-[26px] overflow-hidden flex flex-col select-none border-t border-neutral-150 shadow-2xl z-50 max-h-[88%] text-left"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-[#b3771c] flex items-center justify-center border border-amber-200/80">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-extrabold text-neutral-900 leading-tight">
                方案模块插销与属性配置
              </h3>
              <p className="text-[10.5px] text-neutral-400 mt-0.5">
                可自由拔插开启或关闭该方案的舆情分类、涉事单位、涉事区域统计属性
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tap-44 w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-500 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Target Scheme Card */}
          <div className="bg-[#faf6ec] border border-amber-200/60 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-400">当前方案</span>
              <span
                className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                  enabledCount > 0
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
                }`}
              >
                {enabledCount > 0 ? `⚡ 已接入 ${enabledCount}/3 个属性插销` : '未配置涉事与分类归口属性'}
              </span>
            </div>
            <h4 className="text-[14px] font-black text-neutral-900">{schemeTitle}</h4>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleApplyPreset('all')}
                className="text-[10.5px] font-bold text-[#b3771c] bg-rose-50 hover:bg-rose-100/70 border border-rose-200/80 px-2.5 py-1 rounded-lg cursor-pointer transition-colors"
              >
                一键开启全部属性 (方案1形态)
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('none')}
                className="text-[10.5px] font-bold text-neutral-600 bg-neutral-100 hover:bg-neutral-200/80 border border-neutral-200 px-2.5 py-1 rounded-lg cursor-pointer transition-colors"
              >
                一键拔除全部属性 (方案2形态)
              </button>
            </div>
          </div>

          {/* 3 Core Module Plug Switchers */}
          <div className="space-y-3">
            <span className="text-[11.5px] font-extrabold text-neutral-800 block">
              业务属性统计插销列表 (动态插拔)
            </span>

            {/* 插销 1：舆情分类统计 */}
            <div
              onClick={() => handleToggle('hasCategoryStats')}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                localConfig.hasCategoryStats
                  ? 'border-amber-400/90 bg-amber-50/30 ring-1 ring-amber-400/30'
                  : 'border-neutral-200/80 bg-white hover:bg-neutral-50/50'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    localConfig.hasCategoryStats
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-400'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-neutral-900">
                      舆情分类统计
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded ${
                        localConfig.hasCategoryStats
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-neutral-100 text-neutral-400'
                      }`}
                    >
                      {localConfig.hasCategoryStats ? '插销已插入 (生效)' : '插销已拔除 (隐藏)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                    将方案采集的全部舆情归集至民生服务、生态环保、社会治安、政务作风等 8 大业务归口并支持穿透下钻。
                  </p>
                </div>
              </div>

              {/* Toggle switch slider */}
              <div
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 flex items-center cursor-pointer ${
                  localConfig.hasCategoryStats ? 'bg-[#b3771c]' : 'bg-neutral-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                    localConfig.hasCategoryStats ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>

            {/* 插销 2：涉事单位统计 */}
            <div
              onClick={() => handleToggle('hasUnitStats')}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                localConfig.hasUnitStats
                  ? 'border-rose-400/90 bg-rose-50/30 ring-1 ring-rose-400/30'
                  : 'border-neutral-200/80 bg-white hover:bg-neutral-50/50'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    localConfig.hasUnitStats
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-400'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-neutral-900">
                      涉事单位统计
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded ${
                        localConfig.hasUnitStats
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-neutral-100 text-neutral-400'
                      }`}
                    >
                      {localConfig.hasUnitStats ? '插销已插入 (生效)' : '插销已拔除 (隐藏)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                    对涉及的具体涉事责任单位（如农业农村局、文旅局、应急管理局、市场监管局等）进行归集统计与工单穿透。
                  </p>
                </div>
              </div>

              {/* Toggle switch slider */}
              <div
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 flex items-center cursor-pointer ${
                  localConfig.hasUnitStats ? 'bg-[#b3771c]' : 'bg-neutral-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                    localConfig.hasUnitStats ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>

            {/* 插销 3：涉事区域统计 */}
            <div
              onClick={() => handleToggle('hasAreaStats')}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                localConfig.hasAreaStats
                  ? 'border-indigo-400/90 bg-indigo-50/30 ring-1 ring-indigo-400/30'
                  : 'border-neutral-200/80 bg-white hover:bg-neutral-50/50'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    localConfig.hasAreaStats
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-400'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-neutral-900">
                      涉事区域统计
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded ${
                        localConfig.hasAreaStats
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-neutral-100 text-neutral-400'
                      }`}
                    >
                      {localConfig.hasAreaStats ? '插销已插入 (生效)' : '插销已拔除 (隐藏)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                    针对区县辖区与涉事网格（如临泽县、甘州区、民乐县、高台县等）进行空间地域舆情热度分布统计。
                  </p>
                </div>
              </div>

              {/* Toggle switch slider */}
              <div
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 flex items-center cursor-pointer ${
                  localConfig.hasAreaStats ? 'bg-[#b3771c]' : 'bg-neutral-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                    localConfig.hasAreaStats ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-neutral-100 bg-white grid grid-cols-2 gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700 font-bold text-xs cursor-pointer transition-colors"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="py-2.5 rounded-xl bg-[#b3771c] hover:bg-red-800 text-white font-extrabold text-xs shadow-md shadow-red-900/15 cursor-pointer transition-colors"
          >
            保存插销配置
          </button>
        </div>
      </motion.div>
    </div>
  );
}
