import React, { useState } from "react";
import {
  Monitor,
  Volume2,
  VolumeX,
  Play,
  CheckCircle2,
  Check,
  Info,
  Clock,
  Sparkles,
  Music,
} from "lucide-react";

export interface WdgSoundTone {
  id: string;
  name: string;
  desc: string;
  tag: string;
}

export const WDG_SOUND_TONES: WdgSoundTone[] = [
  {
    id: "tone-1",
    name: "经典清脆提示",
    desc: "高频明快双泛音，适合高频日常预警",
    tag: "明快清脆",
  },
  {
    id: "tone-2",
    name: "紧急警戒雷达",
    desc: "双音阶警示脉冲，突发事件加急触达",
    tag: "加急警戒",
  },
  {
    id: "tone-3",
    name: "科技水滴泛音",
    desc: "柔和三阶水滴琶音，舒缓科技感",
    tag: "科技舒缓",
  },
  {
    id: "tone-4",
    name: "晨曦风铃和弦",
    desc: "晶莹风铃长泛音，清澈优雅易辨识",
    tag: "优雅和弦",
  },
  {
    id: "tone-5",
    name: "庄重指挥号音",
    desc: "大厅级和弦鸣响，适合领导大屏呈现",
    tag: "庄重大气",
  },
];

export interface WdgDirectConfig {
  name: string;
  isMuted: boolean;
  soundToneId: string;
}

export const DEFAULT_WDG_CONFIG: WdgDirectConfig = {
  name: "指挥大厅主监控大屏推送",
  isMuted: false,
  soundToneId: "tone-1",
};

// Web Audio API Synth Tone Player for realistic sound preview
export const playWdgSoundTone = (toneId: string) => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (toneId === "tone-1") {
      // 经典清脆提示 (880Hz -> 1320Hz)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(1320, now);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.4);
      osc2.stop(now + 0.4);
    } else if (toneId === "tone-2") {
      // 紧急警戒雷达 (750Hz / 950Hz alternating pulse)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(750, now);
      osc.frequency.setValueAtTime(1000, now + 0.08);
      osc.frequency.setValueAtTime(750, now + 0.16);
      osc.frequency.setValueAtTime(1000, now + 0.24);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (toneId === "tone-3") {
      // 科技水滴泛音 (523Hz -> 659Hz -> 784Hz)
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.22, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.3);
      });
    } else if (toneId === "tone-4") {
      // 晨曦风铃和弦 (987Hz -> 1318Hz -> 1760Hz -> 2093Hz)
      [987.77, 1318.51, 1760.0, 2093.0].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.18, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.45);
      });
    } else if (toneId === "tone-5") {
      // 庄重指挥号音 (440Hz -> 554Hz -> 659Hz)
      [440, 554.37, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.22, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.5);
      });
    }
  } catch (e) {
    console.error("Audio playback error", e);
  }
};

interface WdgWebPushConfigProps {
  config: WdgDirectConfig;
  onChangeConfig: (updated: Partial<WdgDirectConfig>) => void;
  isEnabled?: boolean;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
}

export const WdgWebPushConfig: React.FC<WdgWebPushConfigProps> = ({
  config,
  onChangeConfig,
  isEnabled = false,
  showToast,
}) => {
  const [playingToneId, setPlayingToneId] = useState<string | null>(null);

  // Play and preview tone
  const handlePreviewTone = (toneId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setPlayingToneId(toneId);
    playWdgSoundTone(toneId);
    setTimeout(() => {
      setPlayingToneId(null);
    }, 600);
  };

  const selectedToneObj =
    WDG_SOUND_TONES.find((t) => t.id === config.soundToneId) ||
    WDG_SOUND_TONES[0];

  return (
    <div className="flex flex-col">
      {/* 1. 业务场景与说明 Banner */}
      <div className="pb-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-amber-50 text-[#593E1A] shrink-0 border border-amber-200">
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xs text-gray-700 leading-relaxed">
            <strong className="text-[#593E1A]">5道杠专网系统推送：</strong>
            <span>
              支持向五道杠专网指挥大厅监控大屏与终端下发实时告警，支持自定义推送名称、静音模式与
            </span>
            <strong className="text-amber-800 font-bold"> 5 种不同音色</strong>
            <span>的提示声音（无需校验码，直接配置即用）。</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 px-3 py-1 rounded-lg border border-gray-200">
          <Info className="w-3.5 h-3.5 text-[#593E1A]" />
          <span>单方案单推送 · 免校验码即刻生效</span>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 2. 直接平铺的五道杠系统推送配置表单 */}
      <div className="bg-white py-3 flex flex-col gap-5">
        {/* 表单头部 */}
        <div className="flex items-center justify-between pb-3.5 flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#593E1A] text-white shadow-3xs shrink-0">
              <Monitor className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                五道杠系统推送配置
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                直接配置本方案在五道杠专网中接收推送的名称、声音模式与提示音色
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isEnabled ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-3xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>当前通道已启用</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500 border border-gray-200">
                <span>未启用（完成下方设置后点击【选择并启用】）</span>
              </span>
            )}
          </div>
        </div>

        {/* 字段 1: 推送名称 */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
              <span>5道杠系统推送名称</span>
              <span className="text-rose-500 font-bold">*</span>
            </label>
            <span className="text-[11px] text-gray-400">
              用于五道杠专网指挥大屏与终端标题展示
            </span>
          </div>

          <div className="relative">
            <input
              type="text"
              value={config.name}
              onChange={(e) => onChangeConfig({ name: e.target.value })}
              placeholder="例如：指挥大厅主监控大屏推送、应急研判调度屏"
              className="w-full pl-8 pr-3 py-2.5 text-xs rounded-lg border border-[#E2DCCE] bg-white focus:outline-none focus:ring-2 focus:ring-[#593E1A]/20 focus:border-[#593E1A] shadow-3xs transition"
            />
            <Monitor className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
          </div>
        </div>

        {/* 字段 2: 声音模式选择 (静音 / 非静音) */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
            <span>声音模式选择</span>
            <span className="text-rose-500 font-bold">*</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 非静音 */}
            <div
              onClick={() => onChangeConfig({ isMuted: false })}
              className={`p-3.5 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                !config.isMuted
                  ? "bg-[#FAF8F3] border-[#593E1A] ring-1 ring-[#593E1A] shadow-3xs"
                  : "bg-white border-[#E2DCCE] hover:border-gray-400"
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  !config.isMuted
                    ? "bg-[#593E1A] text-white"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                <Volume2 className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900">
                    非静音模式（播放声音提醒）
                  </span>
                  {!config.isMuted && (
                    <Check className="w-4 h-4 text-[#593E1A] stroke-[3]" />
                  )}
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  收到舆情预警时，在屏幕弹出通知的同时播放选定的提示音色
                </p>
              </div>
            </div>

            {/* 静音 */}
            <div
              onClick={() => onChangeConfig({ isMuted: true })}
              className={`p-3.5 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                config.isMuted
                  ? "bg-[#FAF8F3] border-[#593E1A] ring-1 ring-[#593E1A] shadow-3xs"
                  : "bg-white border-[#E2DCCE] hover:border-gray-400"
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  config.isMuted
                    ? "bg-[#593E1A] text-white"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                <VolumeX className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900">
                    静音模式（仅屏幕弹窗）
                  </span>
                  {config.isMuted && (
                    <Check className="w-4 h-4 text-[#593E1A] stroke-[3]" />
                  )}
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  收到舆情预警时仅在大屏显示弹窗与高亮，不发出任何声音
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 字段 3: 5个不同音乐音色选择 (横排 5 款卡片) */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-[#593E1A]" />
              <span>选择预警提示音色（一排 5 种不同风格音色）</span>
              <span className="text-rose-500 font-bold">*</span>
            </label>
            <span className="text-[11px] text-gray-500">
              点击【试听音色】可实时播放音乐旋律
            </span>
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-5 gap-2.5 ${
              config.isMuted ? "opacity-40 pointer-events-none" : ""
            }`}
          >
            {WDG_SOUND_TONES.map((tone) => {
              const isSelected = config.soundToneId === tone.id;
              const isPlaying = playingToneId === tone.id;

              return (
                <div
                  key={tone.id}
                  onClick={() => {
                    onChangeConfig({ soundToneId: tone.id });
                    handlePreviewTone(tone.id);
                  }}
                  className={`p-3 rounded-xl border transition flex flex-col justify-between gap-2.5 cursor-pointer relative ${
                    isSelected && !config.isMuted
                      ? "bg-[#FAF8F3] border-[#593E1A] ring-1 ring-[#593E1A] shadow-3xs"
                      : "bg-white border-[#E2DCCE] hover:border-gray-400"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EFE9DC] text-[#593E1A]">
                        {tone.tag}
                      </span>
                      {isSelected && !config.isMuted && (
                        <Check className="w-3.5 h-3.5 text-[#593E1A] stroke-[3]" />
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-gray-900 leading-snug">
                      {tone.name}
                    </h4>
                    <p className="text-[10.5px] text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                      {tone.desc}
                    </p>
                  </div>

                  {/* 试听按钮 */}
                  <button
                    type="button"
                    onClick={(e) => handlePreviewTone(tone.id, e)}
                    className={`w-full py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 shadow-3xs cursor-pointer ${
                      isPlaying
                        ? "bg-[#593E1A] text-white animate-pulse"
                        : "bg-white text-[#593E1A] hover:bg-[#EFE9DC] border border-[#E2DCCE]"
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{isPlaying ? "播放中..." : "试听音色"}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {config.isMuted && (
            <p className="text-[11px] text-gray-400 italic">
              * 当前已选择「静音模式」，系统不会播放上述音色。如需开启提示音，请切换为「非静音模式」。
            </p>
          )}
        </div>

        {/* 实时配置确认预览卡片 */}
        <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-3 text-xs flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#593E1A] shrink-0" />
            <div className="text-gray-700">
              <span>当前配置：</span>
              <strong className="text-gray-900 font-bold">
                {config.name.trim() || "未命名推送"}
              </strong>
              <span className="mx-1.5 text-gray-300">|</span>
              <span>模式：</span>
              <strong className="text-[#593E1A]">
                {config.isMuted
                  ? "静音模式 (仅屏幕弹窗)"
                  : `非静音 (${selectedToneObj.name})`}
              </strong>
            </div>
          </div>

          {!config.isMuted && (
            <button
              type="button"
              onClick={() => handlePreviewTone(config.soundToneId)}
              className="px-2.5 py-1 text-[11px] font-bold text-[#593E1A] bg-white rounded border border-[#E2DCCE] hover:bg-gray-50 flex items-center gap-1 cursor-pointer shadow-3xs"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>试听当前音色</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
