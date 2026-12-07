import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Smartphone,
  Monitor,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Layers,
  Sparkles,
  Briefcase,
} from "lucide-react";
import { DitingLogo } from "./DitingLogo";

export const PortalEntryView: React.FC = () => {
  const navigate = useNavigate();

  const entries = [
    {
      id: "h5",
      badge: "移动端原型",
      badgeClass: "bg-[#2E7D5B]/10 text-[#2E7D5B] border-[#2E7D5B]/25",
      title: "H5 谛听预警原型",
      subtitle: "Mobile H5 Prototype",
      description:
        "移动端全媒体舆情监测与实时预警原型，覆盖掌上简报、预警推送、热点速览与移动研判处置流程。",
      features: ["移动预警", "掌上研判", "实时推送"],
      icon: Smartphone,
      iconWrapClass: "bg-[#2E7D5B]/10 text-[#2E7D5B] border-[#2E7D5B]/20",
      actionLabel: "进入 H5 原型",
      actionClass: "bg-[#2E7D5B] hover:bg-[#236247] text-white",
      onEnter: () => navigate("/h5"),
      externalHref: "/h5-app/index.html",
    },
    {
      id: "wecom-h5",
      badge: "企微销售端",
      badgeClass: "bg-[#EBF4FF] text-[#2F7DCD] border-[#C8E1FF]",
      title: "企微 H5 话题助手",
      subtitle: "WeCom Sales H5 (WeUI)",
      description:
        "面向销售用户的企业微信移动端工作台，基于 WeUI Work 风格，支持我的话题、工单列表、AI/专家建题、修改与汇总数据速览。",
      features: ["我的话题", "工单列表", "汇总简报"],
      icon: Briefcase,
      iconWrapClass: "bg-[#EBF4FF] text-[#2F7DCD] border-[#C8E1FF]",
      actionLabel: "进入企微 H5",
      actionClass: "bg-[#2F7DCD] hover:bg-[#2567AA] text-white",
      onEnter: () => navigate("/wecom"),
    },
    {
      id: "pc-v8",
      badge: "PC 端主系统",
      badgeClass: "bg-[#FAF6EE] text-[#8C6B39] border-[#EADFCB]",
      title: "V8 谛听预警",
      subtitle: "PC Desktop Platform V8",
      description:
        "桌面端双智协同全媒体态势感知预警系统，提供监测方案管理、AI 提词话题汇总、全网传播脉络与舆情 AIstudio。",
      features: ["监测方案", "话题汇总", "舆情 AIstudio"],
      icon: Monitor,
      iconWrapClass: "bg-[#FAF6EE] text-[#8C6B39] border-[#EADFCB]",
      actionLabel: "进入 V8 谛听预警",
      actionClass: "bg-[#593E1A] hover:bg-[#3B2810] text-white",
      onEnter: () => navigate("/topics"),
    },
    {
      id: "mt-admin",
      badge: "运营管理端",
      badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
      title: "MT 管理端",
      subtitle: "MT Management Console",
      description:
        "面向平台运维与业务管理的 MT 后台管理入口，支持租户管理、角色权限配置、配额管控与系统参数治理。",
      features: ["租户管理", "权限配置", "配额管控"],
      icon: ShieldCheck,
      iconWrapClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
      actionLabel: "进入 MT 管理端",
      actionClass: "bg-indigo-600 hover:bg-indigo-700 text-white",
      onEnter: () => navigate("/mt"),
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#F8F6F0] flex flex-col text-[#2C2218] overflow-y-auto">
      {/* Top Brand Bar */}
      <header className="w-full bg-white/95 backdrop-blur border-b border-[#E2DCCE] sticky top-0 z-20">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <DitingLogo />
            <div className="h-6 w-px bg-[#E2DCCE]" />
            <div className="flex flex-col">
              <span className="text-[15px] font-bold text-[#2C2218] tracking-tight leading-tight">
                谛听预警 · 全端原型集成入口
              </span>
              <span className="text-[11px] text-gray-400 leading-tight mt-0.5">
                双智协同全媒体态势感知预警系统
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-[#8C6B39] bg-[#FAF6EE] border border-[#EADFCB] px-3 py-1.5 rounded-full font-medium">
            <Layers className="w-3.5 h-3.5" />
            <span>4 大端入口已集成</span>
          </div>
        </div>
      </header>

      {/* Hero & Entry Cards */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[1320px] mx-auto flex flex-col items-center">
          {/* Hero Title */}
          <div className="text-center max-w-[680px] mb-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EADFCB] text-[#8C6B39] text-xs font-semibold mb-4 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>统一原型导航中心</span>
            </div>
            <h1 className="text-3xl sm:text-[34px] font-bold text-[#2C2218] tracking-tight">
              请选择要进入的业务端
            </h1>
            <p className="text-sm text-gray-500 mt-2.5 leading-relaxed">
              集成移动端 H5 原型、企微 H5 销售话题助手、V8 PC 端谛听预警系统及 MT 后台管理端，点击下方卡片即可快速进入对应工作台。
            </p>
          </div>

          {/* 4 Entry Cards */}
          <div className="w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {entries.map((entry) => {
              const Icon = entry.icon;
              return (
                <div
                  key={entry.id}
                  onClick={entry.onEnter}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      entry.onEnter();
                    }
                  }}
                  className="group bg-white border border-[#E2DCCE] hover:border-[#8C6B39] rounded-2xl p-6 flex flex-col justify-between shadow-xs hover:shadow-lg transition-all duration-200 cursor-pointer relative overflow-hidden"
                >
                  {/* Top decorative accent bar */}
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#8C6B39]/0 via-[#8C6B39]/60 to-[#8C6B39]/0 opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="flex flex-col">
                    <div className="flex items-start justify-between gap-3 mb-5">
                      <div
                        className={`w-13 h-13 rounded-xl border flex items-center justify-center shrink-0 ${entry.iconWrapClass}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${entry.badgeClass}`}
                        >
                          {entry.badge}
                        </span>
                        {entry.externalHref && (
                          <a
                            href={entry.externalHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title="新窗口独立打开 H5 原型"
                            className="p-1.5 rounded-md border border-[#E2DCCE] bg-[#FAF7F0] text-gray-500 hover:text-[#593E1A] hover:border-[#8C6B39] transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <h2 className="text-[20px] font-bold text-[#2C2218] group-hover:text-[#593E1A] transition-colors">
                      {entry.title}
                    </h2>
                    <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider mt-0.5">
                      {entry.subtitle}
                    </span>

                    <p className="text-[13px] text-gray-600 leading-relaxed mt-3.5 min-h-[64px]">
                      {entry.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-dashed border-[#ECE6DB]">
                      {entry.features.map((feat) => (
                        <span
                          key={feat}
                          className="text-[11px] px-2 py-0.5 rounded bg-[#FAF7F0] border border-[#ECE6DB] text-[#6A471C] font-medium"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6">
                    <div
                      className={`w-full h-10 rounded-lg font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors ${entry.actionClass}`}
                    >
                      <span>{entry.actionLabel}</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-4 text-center text-[11.5px] text-gray-400 border-t border-[#ECE6DB]/70 bg-white/50">
        谛听预警原型集成平台 · 支持 H5 移动端 / 企微 H5 销售端 / V8 PC 端 / MT 管理端一键切换
      </footer>
    </div>
  );
};
