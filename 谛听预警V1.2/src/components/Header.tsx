import React, { useState, useRef, useEffect } from "react";
import {
  Headset,
  Bell,
  ChevronDown,
  LayoutDashboard,
  User,
  ArrowRightLeft,
  LogOut,
  Database,
  SlidersHorizontal,
  Info,
  X,
  Sparkles,
  PlusCircle,
  Layers,
  Globe,
  Trash2,
  MessageSquareText,
  FolderPlus,
  Tag,
  Flame,
  History,
  Inbox,
  FileText,
  Building2,
  Users,
  Shield,
  Lock,
  Send,
  Copy,
  ScrollText,
  Download,
  BarChart3,
  CalendarClock,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { useToast } from "./common/Toast";
import { DitingLogo } from "./DitingLogo";
import { useLicense } from "../context/LicenseContext";
import {
  useNotifications,
  downloadFailedImportExcel,
} from "../context/NotificationContext";

interface HeaderProps {
  currentView: string;
  onViewChange: (view: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onViewChange,
}) => {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [showWarehouseNoticeModal, setShowWarehouseNoticeModal] = useState(false);
  const [showLicenseSwitcher, setShowLicenseSwitcher] = useState(false);
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isPackaging, setIsPackaging] = useState<"zip" | "html" | null>(null);
  const notificationPanelRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const { info, success, error: showError } = useToast();
  const { licenseStatus, setLicenseStatus, expiredDaysLeft } = useLicense();

  useEffect(() => {
    if (!showNotificationPanel) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        notificationPanelRef.current &&
        !notificationPanelRef.current.contains(e.target as Node)
      ) {
        setShowNotificationPanel(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showNotificationPanel]);

  useEffect(() => {
    if (!showExportMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showExportMenu]);

  const triggerFileDownload = (url: string, filename: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatByteSize = (bytes?: number): string => {
    if (!bytes || bytes <= 0) return "";
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${Math.round(bytes / 1024)} KB`;
  };

  const handleTriggerPackageExport = async (format: "zip" | "html") => {
    if (isPackaging) return;
    setShowExportMenu(false);
    setIsPackaging(format);
    info(
      "正在打包最新 index 源码",
      "正在将最新功能编译内联为独立单文件源码包，请稍候..."
    );

    try {
      const resp = await fetch("/api/export-index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const contentType = resp.headers.get("content-type") || "";
      if (resp.ok && contentType.includes("application/json")) {
        const data = (await resp.json()) as {
          ok?: boolean;
          zipSizeBytes?: number;
          htmlSizeBytes?: number;
          zipDownloadUrl?: string;
          htmlDownloadUrl?: string;
          error?: string;
        };

        if (data.ok) {
          const downloadUrl =
            format === "zip"
              ? data.zipDownloadUrl || "./1020DTYJv1.2.zip"
              : data.htmlDownloadUrl || "./index-source.html";
          const filename = format === "zip" ? "1020DTYJv1.2.zip" : "index.html";
          const sizeLabel = formatByteSize(
            format === "zip" ? data.zipSizeBytes : data.htmlSizeBytes
          );

          triggerFileDownload(downloadUrl, filename);
          success(
            format === "zip"
              ? "已打包并开始下载 1020DTYJv1.2.zip"
              : "已打包并开始下载单文件 index.html",
            sizeLabel
              ? `最新源码打包完成（文件大小 ${sizeLabel}），可直接上传部署`
              : "最新源码打包完成，可直接上传部署"
          );
          return;
        }
        throw new Error(data.error || "打包接口返回失败");
      }

      // 纯静态环境（无后端 API）降级走预打包静态产物或单页源码导出
      if (format === "html" && window.location.protocol === "file:") {
        const htmlSource = `<!DOCTYPE html>\n${document.documentElement.outerHTML}`;
        const blob = new Blob([htmlSource], { type: "text/html;charset=utf-8" });
        const blobUrl = URL.createObjectURL(blob);
        triggerFileDownload(blobUrl, "index.html");
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        success("已导出当前单文件 index.html", "所有样式与脚本均已内联至单个 index.html 文件中");
        return;
      }

      triggerFileDownload(
        format === "zip" ? "./1020DTYJv1.2.zip" : "./index-source.html",
        format === "zip" ? "1020DTYJv1.2.zip" : "index.html"
      );
      success(
        format === "zip" ? "开始下载静态部署压缩包" : "开始下载单文件 index.html",
        "已触发预打包静态源码下载"
      );
    } catch (err) {
      // 网络异常或离线静态预览下尝试降级下载本地静态产物
      if (window.location.protocol === "file:" && format === "html") {
        const htmlSource = `<!DOCTYPE html>\n${document.documentElement.outerHTML}`;
        const blob = new Blob([htmlSource], { type: "text/html;charset=utf-8" });
        const blobUrl = URL.createObjectURL(blob);
        triggerFileDownload(blobUrl, "index.html");
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        success("已导出当前单文件 index.html", "所有样式与脚本均已内联至单个 index.html 文件中");
      } else if (err instanceof TypeError) {
        triggerFileDownload(
          format === "zip" ? "./1020DTYJv1.2.zip" : "./index-source.html",
          format === "zip" ? "1020DTYJv1.2.zip" : "index.html"
        );
        success(
          format === "zip" ? "开始下载静态部署压缩包" : "开始下载单文件 index.html",
          "已切换至静态源码包下载"
        );
      } else {
        showError(
          "打包导出失败",
          err instanceof Error ? err.message : "构建过程发生异常，请稍后重试"
        );
      }
    } finally {
      setIsPackaging(null);
    }
  };

  const handleWarehouseManagementClick = () => {
    setActiveDropdown(null);
    setShowWarehouseNoticeModal(true);
  };

  // Helper to determine active state of top-level menus
  const isHomeActive =
    currentView === "home" || currentView === "" || currentView === "/";
  const isMonitorActive =
    currentView === "monitor" || currentView.startsWith("monitor/");
  const isTopicsActive =
    currentView === "topics" ||
    currentView.startsWith("topics/") ||
    currentView === "topic-detail";
  const isWarehouseActive =
    currentView === "warehouse" || currentView.startsWith("warehouse/");
  const isHotRankActive =
    currentView === "hotrank" || currentView.startsWith("hotrank/");
  const isSmartActive =
    currentView === "smart" || currentView.startsWith("smart/");
  const isReportsActive =
    currentView === "reports" || currentView.startsWith("reports/");
  const isSettingsActive =
    currentView === "settings" ||
    currentView.startsWith("settings/") ||
    currentView === "tags" ||
    currentView.startsWith("tags/");

  return (
    <header className="w-full flex flex-col select-none bg-white border-b border-[#e5dfd5] z-50">
      {/* Upper branding bar */}
      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
        {/* Logo and system title */}
        <div className="flex items-center gap-4 min-w-0 shrink-0">
          {/* Diting V8 Logo (谛听预警) */}
          <DitingLogo onClick={() => onViewChange("home")} />

          {/* Vertical Divider */}
          <div className="h-8 w-[1px] bg-gray-200"></div>

          {/* System Title & Badges */}
          <div className="flex items-center gap-2.5">
            <h1
              className="text-xl font-bold font-sans tracking-tight text-[#1a1105] cursor-pointer hover:text-[#4a2e16] transition-colors whitespace-nowrap"
              onClick={() => onViewChange("home")}
            >
              双智协同全媒体态势感知预警系统
            </h1>
            
            {/* Institution Badge */}
            <span className="text-xs bg-[#f4f1ea] border border-[#dcd6cd] text-[#6d5135] px-2.5 py-0.5 rounded font-medium whitespace-nowrap">
              陕西省网信办
            </span>

            {/* System Edition Status Tag (试用版 / 正式版 / 已到期) */}
            <div className="relative inline-flex items-center">
              <button
                type="button"
                onClick={() => setShowLicenseSwitcher(!showLicenseSwitcher)}
                className={`text-xs px-2.5 py-0.5 rounded font-medium inline-flex items-center gap-1 transition-all cursor-pointer select-none whitespace-nowrap ${
                  licenseStatus === "trial"
                    ? "bg-[#E8FBF4] border border-[#A5E9D2] text-[#0D9468] hover:bg-[#D9F7EB]"
                    : licenseStatus === "official"
                    ? "bg-[#2D1810] border border-[#8C6B39] text-[#F5BE6B] hover:bg-[#3D2217] shadow-3xs"
                    : "bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] hover:bg-[#FEE2E2]"
                }`}
                title="点击可切换系统版本状态（试用版 / 正式版 / 已到期）"
              >
                <span>
                  {licenseStatus === "trial" && "试用版"}
                  {licenseStatus === "official" && "正式版"}
                  {licenseStatus === "expired" && `已到期（距离停用还有${expiredDaysLeft}天）`}
                </span>
                <ChevronDown className="w-3 h-3 opacity-60 ml-0.5" />
              </button>

              {/* Version Status Switcher Dropdown */}
              {showLicenseSwitcher && (
                <div
                  className="absolute top-full left-0 mt-1.5 w-64 bg-white border border-[#E2DCCE] rounded-xl shadow-xl py-2 z-[60] animate-in fade-in zoom-in-95 duration-100"
                  onMouseLeave={() => setShowLicenseSwitcher(false)}
                >
                  <div className="px-3 py-1.5 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center justify-between">
                    <span>切换版本状态预览</span>
                    <span className="text-[10px] text-gray-400 font-normal">实时生效</span>
                  </div>

                  {/* Option 1: 试用版 (绿色标签) */}
                  <button
                    type="button"
                    onClick={() => {
                      setLicenseStatus("trial");
                      setShowLicenseSwitcher(false);
                      success("已切换为试用版", "系统标签已更新为绿色试用版状态");
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-gray-50 transition-colors ${
                      licenseStatus === "trial" ? "bg-emerald-50/60 font-bold" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-[#E8FBF4] border border-[#A5E9D2] text-[#0D9468] px-2 py-0.5 rounded font-medium">
                        试用版
                      </span>
                      <span className="text-gray-500 text-[11px]">绿色标签</span>
                    </div>
                    {licenseStatus === "trial" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D9468]"></span>
                    )}
                  </button>

                  {/* Option 2: 正式版 (系统主导航同色标签) */}
                  <button
                    type="button"
                    onClick={() => {
                      setLicenseStatus("official");
                      setShowLicenseSwitcher(false);
                      success("已切换为正式版", "系统标签已更新为深咖啡金正式版状态");
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-gray-50 transition-colors ${
                      licenseStatus === "official" ? "bg-[#2D1810]/5 font-bold" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-[#2D1810] border border-[#8C6B39] text-[#F5BE6B] px-2 py-0.5 rounded font-medium shadow-3xs">
                        正式版
                      </span>
                      <span className="text-gray-500 text-[11px]">主导航同色</span>
                    </div>
                    {licenseStatus === "official" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8C6B39]"></span>
                    )}
                  </button>

                  {/* Option 3: 已到期 (红色标签) */}
                  <button
                    type="button"
                    onClick={() => {
                      setLicenseStatus("expired");
                      setShowLicenseSwitcher(false);
                      info("已切换为到期状态", `系统标签已更新为：已到期（距离停用还有${expiredDaysLeft}天）`);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-gray-50 transition-colors ${
                      licenseStatus === "expired" ? "bg-rose-50/60 font-bold" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] px-2 py-0.5 rounded font-medium">
                        已到期（距离停用还有{expiredDaysLeft}天）
                      </span>
                    </div>
                    {licenseStatus === "expired" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right side profiling and status */}
        <div className="flex items-center gap-3">
          {/* Return to Integrated Portal Button */}
          <button
            type="button"
            onClick={() => onViewChange("portal")}
            className="h-9 px-3.5 rounded-full border border-[#8C6B39]/45 bg-[#FAF6EE] hover:bg-[#F2E9D8] flex items-center gap-1.5 text-xs font-semibold text-[#593E1A] transition-all cursor-pointer shadow-2xs whitespace-nowrap"
            title="返回全端原型集成入口"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#8C6B39]" />
            <span>返回集成入口</span>
          </button>

          {/* Export Packaged Index Source Button */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              disabled={isPackaging !== null}
              onClick={() => setShowExportMenu((prev) => !prev)}
              className={`h-9 px-3 rounded-full border border-[#8C6B39]/40 bg-[#FBF9F5] hover:bg-[#F3EFE6] flex items-center gap-1.5 text-xs font-semibold text-[#5C3D1E] transition-all cursor-pointer shadow-2xs whitespace-nowrap ${
                isPackaging ? "opacity-80 cursor-wait" : ""
              }`}
              title="点击实时打包最新代码并导出独立的 index.html 静态源码包"
            >
              {isPackaging ? (
                <Loader2 className="w-3.5 h-3.5 text-[#8C6B39] animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#8C6B39]" />
              )}
              <span>{isPackaging ? "正在打包..." : "打包导出 index 源码"}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {showExportMenu && (
              <div className="absolute right-0 top-full mt-2 w-76 bg-white border border-[#E2DCCE] rounded-xl shadow-2xl py-2 z-[130] animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3.5 py-1.5 border-b border-gray-100 text-[11px] font-bold text-gray-500 flex items-center justify-between">
                  <span>实时触发打包并导出（免手动构建）</span>
                  <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-medium">Hash 路由</span>
                </div>
                <button
                  type="button"
                  disabled={isPackaging !== null}
                  onClick={() => handleTriggerPackageExport("zip")}
                  className="w-full text-left px-3.5 py-2.5 text-xs flex flex-col gap-0.5 hover:bg-[#FBF9F5] transition-colors border-b border-gray-50 cursor-pointer disabled:opacity-50"
                >
                  <span className="font-bold text-[#2D1810] flex items-center justify-between">
                    <span>1. 打包并下载 1020DTYJv1.2.zip（推荐）</span>
                    <Download className="w-3.5 h-3.5 text-[#8C6B39]" />
                  </span>
                  <span className="text-[11px] text-gray-500">
                    触发全量打包，生成仅含单文件 index.html 的压缩包（不含 package.json）
                  </span>
                </button>
                <button
                  type="button"
                  disabled={isPackaging !== null}
                  onClick={() => handleTriggerPackageExport("html")}
                  className="w-full text-left px-3.5 py-2.5 text-xs flex flex-col gap-0.5 hover:bg-[#FBF9F5] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span className="font-bold text-[#2D1810] flex items-center justify-between">
                    <span>2. 打包并下载独立单文件 index.html</span>
                    <Download className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                  <span className="text-[11px] text-gray-500">
                    触发全量打包，将全部 CSS/JS 内联为单个纯静态 index.html 源码
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Support Tool */}
          <button
            onClick={() => info("在线客服", "在线技术支持专家为您服务，服务热线：400-800-9801")}
            className="w-9 h-9 rounded-full border border-gray-300 hover:bg-gray-50 flex items-center justify-center text-gray-700 transition-all cursor-pointer"
            title="在线客服"
          >
            <Headset className="w-5 h-5 stroke-[1.5]" />
          </button>

          {/* Notifications Tool */}
          <div className="relative" ref={notificationPanelRef}>
            <button
              onClick={() => setShowNotificationPanel((prev) => !prev)}
              className="w-9 h-9 rounded-full border border-gray-300 hover:bg-gray-50 flex items-center justify-center text-gray-700 transition-all cursor-pointer relative"
              title="实时预警与调度通知"
            >
              <Bell className="w-5 h-5 stroke-[1.5]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-2xs">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotificationPanel && (
              <div className="absolute right-0 top-full mt-2 w-[420px] max-w-[92vw] bg-white border border-[#E2DCCE] rounded-xl shadow-2xl z-[120] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-3 bg-[#FAF8F4] border-b border-[#E2DCCE] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#8C6B39]" />
                    <span className="text-xs font-bold text-gray-900">
                      实时预警与调度通知
                    </span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold">
                        {unreadCount} 条未读
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          markAllAsRead();
                          success("已全部标为已读", "所有未读通知状态已更新");
                        }}
                        className="text-[11px] text-[#8C6B39] hover:underline cursor-pointer font-medium"
                      >
                        全部已读
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotificationPanel(false)}
                      className="text-gray-400 hover:text-gray-700 p-0.5 rounded cursor-pointer"
                      aria-label="关闭通知面板"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-gray-100 max-h-[420px] overflow-y-auto">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        markAsRead(item.id);
                        setShowNotificationPanel(false);
                        onViewChange(item.targetView);
                      }}
                      className={`p-3.5 hover:bg-[#FAF7F0] transition-colors cursor-pointer flex flex-col gap-1.5 ${
                        item.unread ? "bg-amber-50/20" : "bg-white opacity-80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10.5px] px-1.5 py-0.2 rounded font-bold border ${
                            item.level === "高危" || item.level === "导入失败"
                              ? "bg-rose-50 text-rose-600 border-rose-200"
                              : item.level === "关注" || item.level === "部分成功"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : item.level === "导入成功"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-sky-50 text-sky-700 border-sky-200"
                          }`}
                        >
                          {item.level}
                        </span>
                        <span className="text-[11px] text-gray-400 font-mono">
                          {item.time}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-gray-900 leading-snug line-clamp-2">
                        {item.title}
                      </p>

                      {item.importSummary ? (
                        <div className="mt-0.5 space-y-2">
                          <div className="text-[11.5px] text-gray-600 flex flex-wrap items-center gap-x-2 gap-y-1 bg-[#FAF8F4] border border-[#EFE8DC] rounded-md px-2.5 py-1.5">
                            <span>
                              原始数据{" "}
                              <strong className="font-mono text-gray-900">
                                {item.importSummary.totalRows}
                              </strong>{" "}
                              条
                            </span>
                            <span className="text-gray-300">|</span>
                            <span className="text-emerald-700">
                              成功{" "}
                              <strong className="font-mono">
                                {item.importSummary.successCount}
                              </strong>{" "}
                              条
                            </span>
                            <span className="text-gray-300">|</span>
                            <span
                              className={
                                item.importSummary.failedCount > 0
                                  ? "text-rose-600"
                                  : "text-gray-500"
                              }
                            >
                              失败{" "}
                              <strong className="font-mono">
                                {item.importSummary.failedCount}
                              </strong>{" "}
                              条
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500">
                            <span className="truncate">
                              {item.importSummary.targetLabel || "话题"}：{item.importSummary.topicName}
                            </span>

                            {item.importSummary.failedCount > 0 &&
                              item.importSummary.failedRows.length > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    markAsRead(item.id);
                                    downloadFailedImportExcel(
                                      item.importSummary!.filename,
                                      item.importSummary!.failedRows
                                    );
                                    success(
                                      "开始下载失败数据文件",
                                      `共包含 ${item.importSummary!.failedRows.length} 条失败记录及原因`
                                    );
                                  }}
                                  className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-semibold transition-colors cursor-pointer"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>下载失败文件</span>
                                </button>
                              )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-[11px] text-gray-500">
                          <span>来源：{item.scheme}</span>
                          <span className="text-[#8C6B39] font-medium">
                            前往查看 →
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Vertical Divider */}
          <div className="h-5 w-[1px] bg-gray-200 mx-2"></div>

          {/* User profile dropdown drawer */}
          <div
            className="flex items-center gap-3 cursor-pointer group relative h-[40px] px-2"
            tabIndex={0}
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border border-gray-200 bg-gradient-to-tr from-[#6d5135] to-[#ac8859] flex items-center justify-center text-white font-bold text-sm shadow-sm flex-shrink-0">
              <img
                src="https://images.unsplash.com/photo-1517849845537-4d257902454a?w=100&auto=format&fit=crop&q=80"
                alt="杨福宾"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex flex-col shrink-0">
              <span className="text-[14px] text-gray-800 flex items-center gap-1 whitespace-nowrap">
                杨福宾{" "}
                <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors shrink-0" />
              </span>
            </div>

            {/* User Dropdown Menu */}
            <div className="absolute top-[100%] right-0 pt-2 hidden group-hover:block z-50">
              <div className="w-[140px] bg-white border border-gray-100 rounded shadow-lg py-1.5 flex flex-col">
                <button
                  onClick={() => onViewChange("settings/tags")}
                  className="w-full text-left px-5 py-2.5 text-[14px] text-gray-700 hover:bg-gray-50 hover:text-[#8c6b39] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  个人中心
                </button>
                <button
                  onClick={() => info("切换机构", "当前为主机构：台湾省网信办（TW-GOV-9801），暂无其他下属委派机构")}
                  className="w-full text-left px-5 py-2.5 text-[14px] text-gray-700 hover:bg-gray-50 hover:text-[#8c6b39] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  切换机构
                </button>
                <button
                  onClick={() => success("系统提示", "当前处于受控运维安全审计会话中")}
                  className="w-full text-left px-5 py-2.5 text-[14px] text-gray-700 hover:bg-gray-50 hover:text-[#8c6b39] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  退出登录
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar (深咖啡色偏金色 / 深玫瑰金色背景) */}
      <div className="w-full bg-gradient-to-r from-[#382015] via-[#2d1810] to-[#22120b] border-b border-[#a8865c]/35 shadow-md">
        <div className="w-full max-w-[1320px] mx-auto px-4 md:px-6 h-12 flex items-center justify-between">
          <div className="flex items-center h-full">
            {/* Left Grid Switch icon -> Return to Integrated Portal */}
            <div
              onClick={() => onViewChange("portal")}
              className="h-full flex items-center justify-center px-4 border-r border-[#a8865c]/25 text-[#d8b486] hover:text-[#f8d79b] transition-colors cursor-pointer bg-black/15"
              title="返回集成入口"
            >
              <LayoutDashboard className="w-5 h-5" />
            </div>

            {/* Menu navigation items: 监测方案 与 话题汇总 */}
            <nav className="flex items-center h-full">

              {/* 1. 监测方案 */}
              <div
                className="relative h-full"
                onMouseEnter={() => setActiveDropdown("monitor")}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button
                  onClick={() => {
                    onViewChange("monitor/all");
                    setActiveDropdown(null);
                  }}
                  className={`h-full px-5 flex items-center justify-center font-medium text-[14px] tracking-wide transition-all duration-150 cursor-pointer ${
                    isMonitorActive
                      ? "text-[#f5be6b] font-semibold bg-white/10 border-b-2 border-[#d4af37]"
                      : "text-[#ded0c5] hover:text-[#fff3e2] hover:bg-white/5"
                  }`}
                >
                  <span>监测方案</span>
                  <ChevronDown className="w-3.5 h-3.5 ml-1 opacity-70" />
                </button>

                {activeDropdown === "monitor" && (
                  <div className="absolute top-12 left-0 w-52 bg-[#2b160e] border border-[#a8865c]/40 rounded-b-md shadow-2xl py-1.5 z-50 animate-in fade-in duration-100">
                    <button
                      onClick={() => {
                        onViewChange("monitor/create");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "monitor/create"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <PlusCircle className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>新建监测方案</span>
                      </span>
                      {currentView === "monitor/create" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>

                    <div className="my-1 border-t border-[#a8865c]/20" />

                    <button
                      onClick={() => {
                        onViewChange("monitor/all");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "monitor/all" || currentView === "monitor"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Layers className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>全部方案</span>
                      </span>
                      {(currentView === "monitor/all" || currentView === "monitor") && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        onViewChange("monitor/my");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "monitor/my"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <User className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>我的方案</span>
                      </span>
                      {currentView === "monitor/my" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        onViewChange("monitor/public");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "monitor/public"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Globe className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>公共方案</span>
                      </span>
                      {currentView === "monitor/public" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        onViewChange("monitor/manage");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "monitor/manage"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <SlidersHorizontal className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>方案管理</span>
                      </span>
                      {currentView === "monitor/manage" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        onViewChange("monitor/recycle");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "monitor/recycle"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Trash2 className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>数据回收站</span>
                      </span>
                      {currentView === "monitor/recycle" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* 2. 话题汇总 */}
              <div
                className="relative h-full"
                onMouseEnter={() => setActiveDropdown("topics")}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button
                  onClick={() => {
                    onViewChange("topics");
                    setActiveDropdown(null);
                  }}
                  className={`h-full px-5 flex items-center justify-center font-medium text-[14px] tracking-wide transition-all duration-150 cursor-pointer ${
                    isTopicsActive
                      ? "text-[#f5be6b] font-semibold bg-white/10 border-b-2 border-[#d4af37]"
                      : "text-[#ded0c5] hover:text-[#fff3e2] hover:bg-white/5"
                  }`}
                >
                  <span>话题汇总</span>
                  <ChevronDown className="w-3.5 h-3.5 ml-1 opacity-70" />
                </button>

                {activeDropdown === "topics" && (
                  <div className="absolute top-12 left-0 w-48 bg-[#2b160e] border border-[#a8865c]/40 rounded-b-md shadow-2xl py-1.5 z-50 animate-in fade-in duration-100">
                    <button
                      onClick={() => {
                        onViewChange("topics");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "topics"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <MessageSquareText className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>话题汇总</span>
                      </span>
                      {currentView === "topics" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        onViewChange("topics/create");
                        setActiveDropdown(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-[14px] font-medium transition-colors flex items-center justify-between group ${
                        currentView === "topics/create"
                          ? "bg-[#48281a] text-[#f5be6b]"
                          : "text-[#eadfd5] hover:bg-[#48281a] hover:text-[#f8d79b]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <FolderPlus className="w-4 h-4 text-[#d8b486] group-hover:text-[#f5be6b]" />
                        <span>新建汇总</span>
                      </span>
                      {currentView === "topics/create" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f5be6b]"></span>
                      )}
                    </button>
                  </div>
                )}
              </div>



            </nav>
          </div>
        </div>
      </div>

      {/* Warehouse Management Overview Modal */}
      {showWarehouseNoticeModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-[#D4C3A3] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#FAF6EE] via-[#F5EFE0] to-[#FAF6EE] border-b border-[#E2DCCE] px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#593E1A]/10 text-[#593E1A] flex items-center justify-center border border-[#593E1A]/20 shadow-3xs">
                  <Database className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900">
                      统一数据仓库 · 资产分类与权限治理
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#593E1A] text-white font-medium">
                      全网归档中心
                    </span>
                  </div>
                  <span className="text-xs text-gray-500 mt-0.5">
                    跨方案、跨话题重点舆情入库与团队共享权限管理
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowWarehouseNoticeModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 bg-[#FAF9F5]/40 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 bg-white border border-[#E2DCCE] rounded-xl">
                  <span className="text-[11px] text-gray-400 block">公共与专有分类库</span>
                  <span className="text-lg font-bold text-[#593E1A] font-mono mt-0.5 block">
                    4 大核心分类库
                  </span>
                  <span className="text-[11px] text-gray-500 mt-1 block">
                    重大舆情 / 敏感舆情 / 媒体报道 / 视频信息
                  </span>
                </div>
                <div className="p-3.5 bg-white border border-[#E2DCCE] rounded-xl">
                  <span className="text-[11px] text-gray-400 block">多级可见性控制</span>
                  <span className="text-lg font-bold text-[#8C6B39] font-mono mt-0.5 block">
                    3 级权限体系
                  </span>
                  <span className="text-[11px] text-gray-500 mt-1 block">
                    机构全员可见 / 指定人员可见 / 仅本人私密
                  </span>
                </div>
              </div>

              <div className="p-4 bg-white border border-[#E2DCCE] rounded-xl shadow-3xs flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200 mt-0.5">
                  <Info className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-1 flex-1">
                  <span className="text-xs font-bold text-gray-800">
                    跨模块联动归档机制
                  </span>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    在「监测中心」或「话题追踪」中点击单条或批量「入库」，数据将实时归档至所选数据仓库，并支持在「综合分析」中直接勾选仓库生成专题研判报告。
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-white border-t border-gray-100 px-6 py-3.5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowWarehouseNoticeModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50 transition cursor-pointer"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWarehouseNoticeModal(false);
                  onViewChange("warehouse");
                }}
                className="px-5 py-2 bg-[#593E1A] text-white rounded-lg text-xs font-bold hover:bg-[#4a3416] transition cursor-pointer shadow-xs"
              >
                进入数据仓库工作台
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
