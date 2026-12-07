import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  Smartphone,
  Maximize2,
  Monitor,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

export const H5PreviewView: React.FC = () => {
  const navigate = useNavigate();
  const [frameMode, setFrameMode] = useState<"phone" | "full">("phone");
  const [iframeKey, setIframeKey] = useState(0);

  return (
    <div className="h-screen max-h-screen w-full bg-[#F4F0E8] flex flex-col overflow-hidden">
      {/* Slim Portal Top Bar */}
      <header className="h-12 bg-gradient-to-r from-[#382015] via-[#2d1810] to-[#22120b] border-b border-[#a8865c]/35 px-4 flex items-center justify-between gap-3 shrink-0 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[#f5be6b] text-xs font-medium transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回集成入口</span>
          </button>
          <div className="h-4 w-px bg-[#a8865c]/35" />
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone className="w-4 h-4 text-[#f5be6b] shrink-0" />
            <span className="text-[13px] font-semibold truncate">
              H5 谛听预警原型
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Device frame toggle */}
          <div className="hidden sm:flex items-center bg-black/25 border border-[#a8865c]/30 rounded-md p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setFrameMode("phone")}
              className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer ${
                frameMode === "phone"
                  ? "bg-[#8C6B39] text-white font-semibold"
                  : "text-[#ded0c5] hover:text-white"
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>手机框</span>
            </button>
            <button
              type="button"
              onClick={() => setFrameMode("full")}
              className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer ${
                frameMode === "full"
                  ? "bg-[#8C6B39] text-white font-semibold"
                  : "text-[#ded0c5] hover:text-white"
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              <span>全屏铺满</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIframeKey((k) => k + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[#eadfd5] text-xs transition-colors cursor-pointer"
            title="刷新 H5 原型"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <a
            href="/h5-app/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[#eadfd5] text-xs transition-colors"
            title="新窗口独立打开"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden md:inline">新窗口打开</span>
          </a>

          <div className="hidden md:block h-4 w-px bg-[#a8865c]/35" />

          <button
            type="button"
            onClick={() => navigate("/topics")}
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[#eadfd5] text-xs transition-colors cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5 text-[#f5be6b]" />
            <span>V8 PC 端</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/mt")}
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[#eadfd5] text-xs transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#f5be6b]" />
            <span>MT 管理端</span>
          </button>
        </div>
      </header>

      {/* Main Preview Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-auto">
        {frameMode === "phone" ? (
          <div className="w-[398px] h-[min(852px,calc(100vh-80px))] bg-[#1F1A17] rounded-[42px] p-[10px] shadow-2xl border-[3px] border-[#3E352F] flex flex-col shrink-0">
            {/* Phone notch */}
            <div className="w-full h-full bg-white rounded-[32px] overflow-hidden relative flex flex-col">
              <iframe
                key={iframeKey}
                src="/h5-app/index.html"
                title="H5 谛听预警原型"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        ) : (
          <div className="w-full h-full bg-white rounded-xl border border-[#E2DCCE] shadow-sm overflow-hidden">
            <iframe
              key={iframeKey}
              src="/h5-app/index.html"
              title="H5 谛听预警原型"
              className="w-full h-full border-0"
            />
          </div>
        )}
      </div>
    </div>
  );
};
