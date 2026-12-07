import React, { useState, useMemo } from "react";
import {
  ChevronLeft,
  Plus,
  ArrowUp,
  ArrowDown,
  FileEdit,
  Trash2,
  History,
  Info,
  Users,
  Lock,
  Globe,
  Check,
  AlertTriangle,
  X,
  Search,
  Layers,
  Activity,
  Calendar,
  UserCheck,
  CheckCircle2,
  Clock,
  User,
  Database,
  AlertCircle,
  TrendingUp,
  PauseCircle,
} from "lucide-react";

import { useToast } from "../common/Toast";
import {
  SchemeItem,
  SchemeType,
  SchemeDataType,
  AssignedUser,
  SchemeLog,
  MOCK_ORG_USERS,
} from "../../types/scheme";
import { DEFAULT_SCHEMES_DATA } from "./defaultSchemes";
import { MonitorSchemeDataView } from "./MonitorSchemeDataView";

export type { SchemeItem, SchemeType, SchemeDataType, AssignedUser, SchemeLog };
export { MOCK_ORG_USERS };

interface MonitorSchemeListViewProps {
  schemes?: SchemeItem[];
  onUpdateSchemes?: (updated: SchemeItem[]) => void;
  onNavigateBack?: () => void;
  onCreateScheme?: () => void;
  onSelectScheme?: (schemeName: string) => void;
  onOpenWizardEdit?: (scheme: SchemeItem) => void;
  showToast?: (msg: string) => void;
}

export const MonitorSchemeListView: React.FC<MonitorSchemeListViewProps> = ({
  schemes: externalSchemes,
  onUpdateSchemes: externalOnUpdateSchemes,
  onNavigateBack,
  onCreateScheme,
  onSelectScheme,
  onOpenWizardEdit,
  showToast: externalShowToast,
}) => {
  const { success, info } = useToast();
  const showToast = externalShowToast || ((msg: string) => success("提示", msg));

  const [internalSchemes, setInternalSchemes] = useState<SchemeItem[]>(() => {
    try {
      const saved = localStorage.getItem("diting_synced_schemes_v1");
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_SCHEMES_DATA;
  });

  const schemes = externalSchemes || internalSchemes;
  const onUpdateSchemes = (updated: SchemeItem[]) => {
    if (externalOnUpdateSchemes) {
      externalOnUpdateSchemes(updated);
    } else {
      setInternalSchemes(updated);
      try {
        localStorage.setItem("diting_synced_schemes_v1", JSON.stringify(updated));
      } catch {}
    }
  };
  // Constant institution quotas
  const MAX_RUNNING_QUOTA = 10;
  const MAX_TOTAL_QUOTA = 30;

  // Modals state
  const [viewingDataScheme, setViewingDataScheme] = useState<SchemeItem | null>(null);
  const [editingScheme, setEditingScheme] = useState<SchemeItem | null>(null);
  const [visibilityModalScheme, setVisibilityModalScheme] = useState<SchemeItem | null>(null);
  const [tempVisibility, setTempVisibility] = useState<"all" | "private" | "custom">("all");
  const [tempAssignedUserIds, setTempAssignedUserIds] = useState<string[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState("");

  const [logModalScheme, setLogModalScheme] = useState<SchemeItem | null>(null);
  const [deleteModalScheme, setDeleteModalScheme] = useState<SchemeItem | null>(null);

  // Edit Modal Form State
  const [editFormName, setEditFormName] = useState("");
  const [editFormType, setEditFormType] = useState<SchemeType>("实时方案");
  const [editFormDataType, setEditFormDataType] = useState<SchemeDataType>("实时");
  const [editFormKeywords, setEditFormKeywords] = useState("");
  const [editFormDesc, setEditFormDesc] = useState("");
  const [editFormVisibility, setEditFormVisibility] = useState<"all" | "private" | "custom">("all");

  // 统一梳理为 4 种标准方案类型：精准方案、实时方案、定向方案、定位方案
  const getNormalizedSchemeType = (type?: string, dataType?: string): SchemeType => {
    const combined = `${type || ""} ${dataType || ""}`;
    if (combined.includes("定位")) return "定位方案";
    if (combined.includes("定向")) return "定向方案";
    if (combined.includes("精准")) return "精准方案";
    return "实时方案";
  };

  const renderSchemeTypeBadge = (type?: string, dataType?: string) => {
    const norm = getNormalizedSchemeType(type, dataType);
    switch (norm) {
      case "精准方案":
        return (
          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 shadow-3xs">
            精准方案
          </span>
        );
      case "定向方案":
        return (
          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded text-xs font-semibold bg-[#FAF4E8] text-[#7A5427] border border-[#E4D5BC] shadow-3xs">
            定向方案
          </span>
        );
      case "定位方案":
        return (
          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 shadow-3xs">
            定位方案
          </span>
        );
      case "实时方案":
      default:
        return (
          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 shadow-3xs">
            实时方案
          </span>
        );
    }
  };

  const renderDataTypeBadge = (dataType?: SchemeDataType) => {
    switch (dataType) {
      case "精准":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
            精准
          </span>
        );
      case "精选":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            精选
          </span>
        );
      case "优选":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
            优选
          </span>
        );
      case "AI":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
            AI
          </span>
        );
      case "实时":
      case "实时全量":
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
            实时
          </span>
        );
    }
  };

  // Helper for visibility display: 统一为指定人员可见
  const getCustomVisibilityText = (count: number) => {
    return `指定人员可见 (${count}人)`;
  };

  // Hover Popover States
  const [hoveredDaySchemeId, setHoveredDaySchemeId] = useState<string | null>(null);
  const [hoveredUsersSchemeId, setHoveredUsersSchemeId] = useState<string | null>(null);

  // Card Filter State: 全部、运行中、已关停、我可见的方案与专家方案
  const [activeCardFilter, setActiveCardFilter] = useState<
    "all" | "running" | "stopped" | "visible" | "expert"
  >("all");

  // Computed statistics
  const currentRunningCount = useMemo(() => schemes.filter((s) => s.enabled).length, [schemes]);
  const currentTotalCount = schemes.length;
  const currentStoppedCount = currentTotalCount - currentRunningCount;
  const expertSchemeCount = useMemo(
    () =>
      schemes.filter(
        (s) => getNormalizedSchemeType(s.type, s.dataType) === "精准方案" || s.editStatus === "只读"
      ).length,
    [schemes]
  );

  // Maximum daily organization data volume (5万条)
  const MAX_DAILY_DATA_LIMIT = 50000;

  // Dynamic daily data usage computation across schemes
  const dailyUsageStats = useMemo(() => {
    let runningTodaySum = 0;
    let stoppedTodaySum = 0;

    schemes.forEach((s) => {
      const baseToday = s.todayCount !== undefined ? s.todayCount : (s.enabled ? Math.round(s.count * 0.08) : 0);
      if (s.enabled) {
        runningTodaySum += baseToday;
      } else {
        stoppedTodaySum += baseToday;
      }
    });

    const rawSum = runningTodaySum + stoppedTodaySum;
    const factor = rawSum > 0 ? (rawSum < 1000 ? 32 : 1) : 32;

    const scaledRunning = Math.round(runningTodaySum * factor) || 14820;
    const scaledStopped = Math.round(stoppedTodaySum * factor) || 3630;
    const totalUsed = scaledRunning + scaledStopped;

    const totalUsedPct = Number(((totalUsed / MAX_DAILY_DATA_LIMIT) * 100).toFixed(1));
    const runningPct = Number(((scaledRunning / MAX_DAILY_DATA_LIMIT) * 100).toFixed(1));
    const stoppedPct = Number(((scaledStopped / MAX_DAILY_DATA_LIMIT) * 100).toFixed(1));
    const remaining = Math.max(0, MAX_DAILY_DATA_LIMIT - totalUsed);

    return {
      limit: MAX_DAILY_DATA_LIMIT,
      used: totalUsed,
      remaining,
      usedPct: totalUsedPct,
      running: { count: scaledRunning, pct: runningPct },
      stopped: { count: scaledStopped, pct: stoppedPct },
    };
  }, [schemes]);

  // Filtered schemes for table display based on card selection
  const displaySchemes = useMemo(() => {
    switch (activeCardFilter) {
      case "running":
        return schemes.filter((s) => s.enabled);
      case "stopped":
        return schemes.filter((s) => !s.enabled);
      case "expert":
        return schemes.filter(
          (s) => getNormalizedSchemeType(s.type, s.dataType) === "精准方案" || s.editStatus === "只读"
        );
      case "visible":
      case "all":
      default:
        return schemes;
    }
  }, [schemes, activeCardFilter]);

  // Reorder helper: ensures stopped schemes are ALWAYS placed at the bottom
  const sortAndCommit = (updatedList: SchemeItem[]) => {
    const running = updatedList.filter((s) => s.enabled);
    const stopped = updatedList.filter((s) => !s.enabled);
    const normalized = [...running, ...stopped];
    onUpdateSchemes(normalized);
  };

  // Toggle enable/disable
  const handleToggleScheme = (scheme: SchemeItem) => {
    if (scheme.editStatus === "只读") {
      showToast("该方案为只读方案，不允许启动或终止");
      return;
    }

    const nextEnabled = !scheme.enabled;
    if (nextEnabled && currentRunningCount >= MAX_RUNNING_QUOTA) {
      showToast(`已达到机构最大同时运行方案数量上限 (${MAX_RUNNING_QUOTA}个)，请先暂停其他方案`);
      return;
    }

    const updatedList = schemes.map((s) => {
      if (s.id === scheme.id) {
        const nowStr = new Date().toLocaleString("zh-CN", { hour12: false });
        const newLog: SchemeLog = {
          id: "log-" + Date.now(),
          operator: "罗啸",
          time: nowStr,
          action: nextEnabled ? "启动方案运行" : "暂停方案运行",
          details: nextEnabled ? "方案状态调整为：运行中" : "方案状态调整为：已暂停",
        };
        return {
          ...s,
          enabled: nextEnabled,
          logs: [newLog, ...(s.logs || [])],
        };
      }
      return s;
    });

    sortAndCommit(updatedList);
    showToast(nextEnabled ? `方案「${scheme.name}」已启动` : `方案「${scheme.name}」已停止，已自动置底`);
  };

  // Move up/down within respective section (running or stopped)
  const handleMove = (schemeId: string, direction: "up" | "down") => {
    const currentItem = schemes.find((s) => s.id === schemeId);
    if (!currentItem) return;

    if (currentItem.enabled) {
      // Find within running subset
      const runningSchemes = schemes.filter((s) => s.enabled);
      const runningIdx = runningSchemes.findIndex((s) => s.id === currentItem.id);
      const targetIdx = direction === "up" ? runningIdx - 1 : runningIdx + 1;
      if (targetIdx < 0 || targetIdx >= runningSchemes.length) return;

      const newRunning = [...runningSchemes];
      const temp = newRunning[runningIdx];
      newRunning[runningIdx] = newRunning[targetIdx];
      newRunning[targetIdx] = temp;

      const stoppedSchemes = schemes.filter((s) => !s.enabled);
      onUpdateSchemes([...newRunning, ...stoppedSchemes]);
      showToast("方案排序已更新");
    } else {
      // Move within stopped subset
      const stoppedSchemes = schemes.filter((s) => !s.enabled);
      const stoppedIdx = stoppedSchemes.findIndex((s) => s.id === currentItem.id);
      const targetIdx = direction === "up" ? stoppedIdx - 1 : stoppedIdx + 1;
      if (targetIdx < 0 || targetIdx >= stoppedSchemes.length) return;

      const newStopped = [...stoppedSchemes];
      const temp = newStopped[stoppedIdx];
      newStopped[stoppedIdx] = newStopped[targetIdx];
      newStopped[targetIdx] = temp;

      const runningSchemes = schemes.filter((s) => s.enabled);
      onUpdateSchemes([...runningSchemes, ...newStopped]);
      showToast("方案排序已更新");
    }
  };

  // Delete scheme handling
  const handleDeleteClick = (scheme: SchemeItem) => {
    if (scheme.editStatus === "只读") {
      showToast("该方案为只读方案，不允许删除");
      return;
    }
    if (scheme.enabled) {
      showToast("方案正在运行中，必须先停止方案才可执行删除");
      return;
    }
    setDeleteModalScheme(scheme);
  };

  const handleConfirmDelete = () => {
    if (!deleteModalScheme) return;
    const updated = schemes.filter((s) => s.id !== deleteModalScheme.id);
    onUpdateSchemes(updated);
    showToast(`方案「${deleteModalScheme.name}」已删除`);
    setDeleteModalScheme(null);
  };

  // Visibility edit (支持 全机构可见、指定人员可见、仅自己可见)
  const handleOpenVisibilityModal = (scheme: SchemeItem) => {
    setVisibilityModalScheme(scheme);
    setTempVisibility(scheme.visibility || "all");
    const currentIds = (scheme.assignedUsers && scheme.assignedUsers.length > 0)
      ? scheme.assignedUsers.map((u) => u.id)
      : [MOCK_ORG_USERS[0].id, MOCK_ORG_USERS[1].id];
    setTempAssignedUserIds(currentIds);
    setUserSearchTerm("");
  };

  const handleSaveVisibility = () => {
    if (!visibilityModalScheme) return;
    let assigned: AssignedUser[] = [];
    let visibilityLabel = "";

    if (tempVisibility === "all") {
      visibilityLabel = "全机构可见";
      assigned = [];
    } else if (tempVisibility === "private") {
      visibilityLabel = "仅自己可见";
      assigned = [MOCK_ORG_USERS[0]];
    } else {
      assigned = MOCK_ORG_USERS.filter((u) => tempAssignedUserIds.includes(u.id));
      if (assigned.length === 0) {
        showToast("请至少勾选一位指定人员");
        return;
      }
      const assignedNames = assigned.map((u) => u.name).join("、");
      visibilityLabel = `指定人员可见：${assignedNames}（共 ${assigned.length} 人）`;
    }

    const nowStr = new Date().toLocaleString("zh-CN", { hour12: false });

    const updated = schemes.map((s) => {
      if (s.id === visibilityModalScheme.id) {
        const newLog: SchemeLog = {
          id: "log-" + Date.now(),
          operator: "罗啸",
          time: nowStr,
          action: "修改可见范围",
          details: `可见范围调整为：${visibilityLabel}`,
          snapshot: {
            name: s.name,
            type: s.type,
            dataType: s.dataType,
            visibility: tempVisibility,
            keywords: s.keywords,
            description: s.description,
          },
        };
        return {
          ...s,
          visibility: tempVisibility,
          assignedUsers: assigned,
          logs: [newLog, ...(s.logs || [])],
        };
      }
      return s;
    });

    onUpdateSchemes(updated);
    showToast(`方案「${visibilityModalScheme.name}」已调整为：${tempVisibility === "all" ? "全机构可见" : tempVisibility === "private" ? "仅自己可见" : `指定人员可见 (${assigned.length}人)`}`);
    setVisibilityModalScheme(null);
  };

  // Edit Scheme Modal
  const handleOpenEditModal = (scheme: SchemeItem) => {
    if (scheme.editStatus === "只读") {
      showToast("该方案处于只读保护状态，无法直接编辑");
      return;
    }
    if (onOpenWizardEdit) {
      onOpenWizardEdit(scheme);
      return;
    }
    setEditingScheme(scheme);
    setEditFormName(scheme.name);
    setEditFormType(getNormalizedSchemeType(scheme.type, scheme.dataType));
    setEditFormDataType(scheme.dataType || "实时全量");
    setEditFormKeywords(scheme.keywords || "陕西, 安全, 交通, 舆情, 应急");
    setEditFormDesc(scheme.description || "全网实时舆情监测采集方案");
    setEditFormVisibility(scheme.visibility || "all");
  };

  const handleSaveEdit = () => {
    if (!editingScheme) return;
    const trimmedEditName = editFormName.trim();
    if (!trimmedEditName) {
      showToast("方案名称不能为空");
      return;
    }
    if (trimmedEditName.length < 2 || trimmedEditName.length > 20) {
      showToast("方案名称长度需限制在 2~20 个字之间");
      return;
    }

    const nowStr = new Date().toLocaleString("zh-CN", { hour12: false });
    const newLog: SchemeLog = {
      id: "log-" + Date.now(),
      operator: "罗啸",
      time: nowStr,
      action: "修改方案配置",
      details: `修改方案名称为「${editFormName}」，类型：${editFormType}，数据类型：${editFormDataType}`,
      snapshot: {
        name: editFormName,
        type: editFormType,
        dataType: editFormDataType,
        visibility: editFormVisibility,
        keywords: editFormKeywords,
        description: editFormDesc,
      },
    };

    const updated = schemes.map((s) => {
      if (s.id === editingScheme.id) {
        return {
          ...s,
          name: editFormName.trim(),
          type: editFormType,
          dataType: editFormDataType,
          keywords: editFormKeywords,
          description: editFormDesc,
          visibility: editFormVisibility,
          logs: [newLog, ...(s.logs || [])],
        };
      }
      return s;
    });

    onUpdateSchemes(updated);
    showToast("方案信息修改成功");
    setEditingScheme(null);
  };

  if (viewingDataScheme) {
    return (
      <MonitorSchemeDataView
        scheme={viewingDataScheme}
        onBack={() => setViewingDataScheme(null)}
      />
    );
  }

  return (
    <div className="w-full min-h-full flex-1 flex flex-col items-center font-sans bg-[#F8F6F0]/50 select-text overflow-y-auto">
      {/* Centered layout with generous whitespace and margins */}
      <div className="w-full max-w-[1440px] px-6 sm:px-8 lg:px-12 py-6 md:py-8 pb-24 flex flex-col gap-6">
        {/* Header Bar */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-end justify-between border-b border-[#E2DCCE] pb-4 flex-wrap gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-5 bg-[#593E1A] rounded-full"></div>
                <h1 className="text-[22px] font-bold text-gray-900 tracking-tight">
                  方案管理
                </h1>
                <span className="text-xs bg-[#F2DFBA]/70 text-[#6A471C] font-semibold px-2.5 py-0.5 rounded-full border border-[#D4C3A3]">
                  我的方案专区
                </span>
              </div>
              <p className="text-[13px] text-gray-500">
                用户可以对所有我的方案进行编辑、启停、可见范围与权限管控，已停止方案将自动置底
              </p>
            </div>

            <div className="flex items-center gap-3">
              {schemes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setViewingDataScheme(schemes[0])}
                  className="flex items-center gap-1.5 text-xs text-[#6A471C] hover:text-[#48331C] bg-[#FAF3E4] hover:bg-[#F2DFBA] border border-[#D9C6A3] px-3.5 py-2 rounded-lg shadow-2xs font-semibold cursor-pointer transition-colors"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>查看监测列表数据</span>
                </button>
              )}
              {onNavigateBack && (
                <button
                  onClick={onNavigateBack}
                  className="flex items-center gap-1.5 text-xs text-[#5C4124] hover:text-[#48331C] bg-white border border-[#5C4124]/30 px-3.5 py-2 rounded-lg shadow-2xs font-medium cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>返回监测</span>
                </button>
              )}
              <button
                onClick={onCreateScheme}
                className="bg-[#593E1A] text-white px-4 py-2 rounded-lg text-[13px] hover:bg-[#4a3416] transition flex items-center gap-1.5 cursor-pointer font-semibold shadow-xs"
              >
                <Plus className="w-4 h-4" /> 新建方案
              </button>
            </div>
          </div>
        </div>

        {/* 今日数据用量统计 (横向多色拼接进度条与用量监控) */}
        <div className="bg-white border border-[#E2DCCE] rounded-xl p-5 shadow-3xs flex flex-col gap-3.5 transition-all">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* 标题与基准信息 */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#FAF5EC] border border-[#EADBCA] flex items-center justify-center text-[#8C6B39] shrink-0">
                <Database className="w-4 h-4 text-[#8C6B39]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-gray-900 tracking-tight">今日数据用量统计</h3>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                    实时采集中
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  当前机构今日最大监测可用数据量为 <span className="font-bold text-gray-800 font-mono">50,000</span> 条 (5万条)
                </p>
              </div>
            </div>

            {/* 用量指标总览 */}
            <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
              <div className="flex items-baseline gap-1.5 bg-[#FAF8F5] px-3.5 py-1.5 rounded-lg border border-[#E8DFD1]">
                <span className="text-xs text-gray-500">今日已使用:</span>
                <span className="font-mono text-sm font-bold text-gray-900">
                  {dailyUsageStats.used.toLocaleString()}
                </span>
                <span className="text-xs text-gray-400 font-mono">/ 50,000 条</span>
                <span className="ml-1 text-xs font-bold text-[#8C6B39]">
                  ({dailyUsageStats.usedPct}%)
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 bg-emerald-50/70 px-3 py-1.5 rounded-lg border border-emerald-200/70">
                <span className="text-xs text-emerald-800">今日剩余可用:</span>
                <span className="font-mono text-sm font-bold text-emerald-700">
                  {dailyUsageStats.remaining.toLocaleString()}
                </span>
                <span className="text-xs text-emerald-600">条</span>
              </div>
            </div>
          </div>

          {/* 彩色进度条 (总用量与运行占用) */}
          <div className="flex flex-col gap-2">
            <div className="w-full h-3 bg-gray-100/90 rounded-full overflow-hidden flex p-0.5 shadow-inner border border-gray-200/50">
              <div
                style={{ width: `${Math.min(100, dailyUsageStats.usedPct)}%` }}
                className={`h-full rounded-full transition-all duration-500 hover:brightness-95 cursor-pointer relative ${
                  dailyUsageStats.usedPct >= 100
                    ? "bg-gradient-to-r from-red-600 via-rose-600 to-purple-600 shadow-[0_0_10px_rgba(220,38,38,0.6)]"
                    : dailyUsageStats.usedPct >= 75
                      ? "bg-gradient-to-r from-rose-500 via-red-500 to-red-600"
                      : dailyUsageStats.usedPct >= 50
                        ? "bg-gradient-to-r from-amber-400 to-orange-500"
                        : "bg-gradient-to-r from-emerald-400 to-emerald-600"
                }`}
                title={`今日总数据量已用: ${dailyUsageStats.used.toLocaleString()} 条 (${dailyUsageStats.usedPct}%)`}
              />
            </div>

            {/* 进度条图例与系统提示文案 */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs pt-0.5">
              <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                  <span className="text-gray-600">运行方案用量：</span>
                  <span className="font-mono font-bold text-gray-900">
                    {dailyUsageStats.running.count.toLocaleString()} 条
                  </span>
                  <span className="text-gray-400 text-[11px] font-mono">({dailyUsageStats.running.pct}%)</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0"></span>
                  <span className="text-gray-600">已停止方案历史：</span>
                  <span className="font-mono font-bold text-gray-900">
                    {dailyUsageStats.stopped.count.toLocaleString()} 条
                  </span>
                  <span className="text-gray-400 text-[11px] font-mono">({dailyUsageStats.stopped.pct}%)</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0"></span>
                  <span className="text-gray-600">可见范围模式：</span>
                  <span className="font-semibold text-blue-700">统一指定人员可见</span>
                </div>
              </div>

              {/* 优化后的系统提示性文字 */}
              <div className="flex items-center gap-1.5 text-[11.5px] text-amber-800 bg-amber-50/90 px-3 py-1.5 rounded-lg border border-amber-200/70 shrink-0">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  <strong>温馨提示：</strong>当日机构数据用量达 50,000 条上限后，所有运行中的监测方案将暂停新数据入库，次日 00:00 自动重置并恢复采集。
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Top Summary Statistics Dashboard Cards (6张卡片) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Card 1: 授权方案额度 */}
          <button
            type="button"
            onClick={() => setActiveCardFilter("all")}
            className={`text-left bg-white border rounded-lg p-3.5 flex flex-col justify-between shadow-3xs transition-all cursor-pointer ${
              activeCardFilter === "all"
                ? "border-[#593E1A] ring-2 ring-[#593E1A]/20 bg-[#FAF6EE]/70"
                : "border-[#E2DCCE] hover:border-[#C4AC93] hover:bg-[#FAF8F5]/60"
            }`}
            title="点击查看所有方案"
          >
            <div className="flex items-center justify-between text-gray-500 text-xs mb-1.5 w-full">
              <span>授权方案额度</span>
              <Layers className="w-3.5 h-3.5 text-[#593E1A]" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-gray-900 font-mono tracking-tight">
                {MAX_TOTAL_QUOTA}
              </span>
              <span className="text-xs text-gray-400">个方案</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
              <span>剩余可建 {Math.max(0, MAX_TOTAL_QUOTA - currentTotalCount)} 个方案</span>
            </div>
          </button>

          {/* Card 2: 已使用额度 */}
          <button
            type="button"
            onClick={() => setActiveCardFilter("all")}
            className={`text-left bg-white border rounded-lg p-3.5 flex flex-col justify-between shadow-3xs transition-all cursor-pointer ${
              activeCardFilter === "all"
                ? "border-[#593E1A] ring-2 ring-[#593E1A]/20 bg-[#FAF6EE]"
                : "border-[#E2DCCE] hover:border-[#8C6B39] hover:bg-[#FAF6EE]/50"
            }`}
            title="点击查看已创建的全部方案"
          >
            <div className="flex items-center justify-between text-[#593E1A] text-xs mb-1.5 font-semibold w-full">
              <span>已使用额度</span>
              <Database className="w-3.5 h-3.5 text-[#593E1A]" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-[#593E1A] font-mono tracking-tight">
                {currentTotalCount}
              </span>
              <span className="text-xs text-[#8C6B39]">个方案</span>
            </div>
            <div className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
              <span>已占用 {((currentTotalCount / MAX_TOTAL_QUOTA) * 100).toFixed(0)}% 授权额度</span>
            </div>
          </button>

          {/* Card 3: 可同时运行方案 */}
          <button
            type="button"
            onClick={() => setActiveCardFilter("all")}
            className={`text-left bg-white border rounded-lg p-3.5 flex flex-col justify-between shadow-3xs transition-all cursor-pointer ${
              activeCardFilter === "all"
                ? "border-[#C4AC93] bg-[#FAF8F5]/80"
                : "border-[#E2DCCE] hover:border-[#C4AC93] hover:bg-[#FAF8F5]/60"
            }`}
            title="点击查看所有方案"
          >
            <div className="flex items-center justify-between text-gray-500 text-xs mb-1.5 w-full">
              <span>可同时运行方案</span>
              <Activity className="w-3.5 h-3.5 text-[#8C6B39]" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-gray-900 font-mono tracking-tight">
                {MAX_RUNNING_QUOTA}
              </span>
              <span className="text-xs text-gray-400">个方案</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
              <span>并发运行额度上限</span>
            </div>
          </button>

          {/* Card 4: 当前启用中 */}
          <button
            type="button"
            onClick={() => setActiveCardFilter(activeCardFilter === "running" ? "all" : "running")}
            className={`text-left bg-white border rounded-lg p-3.5 flex flex-col justify-between shadow-3xs transition-all cursor-pointer bg-gradient-to-br from-white to-emerald-50/20 ${
              activeCardFilter === "running"
                ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/50"
                : "border-emerald-200/80 hover:border-emerald-300"
            }`}
            title={activeCardFilter === "running" ? "点击取消筛选" : "点击仅查看已启用的方案"}
          >
            <div className="flex items-center justify-between text-emerald-800 text-xs mb-1.5 w-full">
              <span className="font-semibold">当前启用中</span>
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </div>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-emerald-600 font-mono tracking-tight">
                {currentRunningCount}
              </span>
              <span className="text-xs text-emerald-700">个方案</span>
            </div>
            <div className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 truncate">
              <span>剩余可启 {Math.max(0, MAX_RUNNING_QUOTA - currentRunningCount)} 个 · 已停 {currentStoppedCount} 个</span>
            </div>
          </button>

          {/* Card 5: 我可见的方案 */}
          <button
            type="button"
            onClick={() => setActiveCardFilter(activeCardFilter === "visible" ? "all" : "visible")}
            className={`text-left bg-white border rounded-lg p-3.5 flex flex-col justify-between shadow-3xs transition-all cursor-pointer ${
              activeCardFilter === "visible"
                ? "border-sky-500 ring-2 ring-sky-500/20 bg-sky-50/40"
                : "border-[#E2DCCE] hover:border-sky-300 hover:bg-sky-50/20"
            }`}
            title={activeCardFilter === "visible" ? "点击取消筛选" : "点击查看我可见的全部方案"}
          >
            <div className="flex items-center justify-between text-gray-600 text-xs mb-1.5 w-full">
              <span className={activeCardFilter === "visible" ? "text-sky-900 font-semibold" : ""}>我可见的方案</span>
              <UserCheck className="w-3.5 h-3.5 text-sky-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-sky-700 font-mono tracking-tight">
                {currentTotalCount}
              </span>
              <span className="text-xs text-gray-400">个方案</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1 truncate">
              <span>
                全员 {schemes.filter((s) => s.visibility === "all").length} · 指定 {schemes.filter((s) => s.visibility === "custom").length} · 个人 {schemes.filter((s) => s.visibility === "private").length}
              </span>
            </div>
          </button>

          {/* Card 6: 专家方案 */}
          <button
            type="button"
            onClick={() => setActiveCardFilter(activeCardFilter === "expert" ? "all" : "expert")}
            className={`text-left bg-white border rounded-lg p-3.5 flex flex-col justify-between shadow-3xs transition-all cursor-pointer ${
              activeCardFilter === "expert"
                ? "border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/50"
                : "border-[#E2DCCE] hover:border-amber-300 hover:bg-amber-50/20"
            }`}
            title={activeCardFilter === "expert" ? "点击取消筛选" : "点击仅查看专家方案"}
          >
            <div className="flex items-center justify-between text-gray-600 text-xs mb-1.5 w-full">
              <span className={activeCardFilter === "expert" ? "text-amber-800 font-semibold" : ""}>专家方案</span>
              <Users className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-amber-600 font-mono tracking-tight">
                {expertSchemeCount}
              </span>
              <span className="text-xs text-gray-400">个方案</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1 truncate">
              <span>专家人工定制与精准监测</span>
            </div>
          </button>
        </div>

        {/* Scheme Management Main Table Card */}
        <div className="bg-white rounded-xl shadow-xs border border-[#E2DCCE] overflow-hidden flex flex-col">
          {/* Table Header Bar */}
          <div className="px-6 py-4 bg-gradient-to-r from-[#FAF8F5] to-white border-b border-[#E2DCCE] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[14px] text-gray-900">
                方案清单
              </span>
              {activeCardFilter === "all" ? (
                <span className="text-xs text-gray-500 font-normal">
                  (已停止的方案将自动沉降至列表最底部，支持自由调整排序)
                </span>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FAF6EE] text-[#593E1A] font-medium border border-[#E2DCCE]">
                    {activeCardFilter === "running" && `当前启用中方案 (共 ${displaySchemes.length} 个)`}
                    {activeCardFilter === "stopped" && `已停止方案 (共 ${displaySchemes.length} 个)`}
                    {activeCardFilter === "visible" && `我可见的方案 (共 ${displaySchemes.length} 个)`}
                    {activeCardFilter === "expert" && `专家方案 (共 ${displaySchemes.length} 个)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCardFilter("all")}
                    className="text-xs text-[#593E1A] hover:underline cursor-pointer font-medium"
                  >
                    清除筛选
                  </button>
                </div>
              )}
            </div>
            <div className="text-xs text-gray-500 flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
                运行中 ({currentRunningCount})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-gray-400"></span>
                已暂停 ({schemes.length - currentRunningCount})
              </span>
            </div>
          </div>

          {/* Table Scroll Area */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr className="bg-[#FAF7F0]/80 text-gray-600 border-b border-[#E8E2D5] font-semibold">
                  <th className="px-3 py-3 w-12 text-center">序号</th>
                  <th className="px-4 py-3 w-36">可见范围</th>
                  <th className="px-4 py-3 min-w-[200px]">方案名称</th>
                  <th className="px-3 py-3 w-24">方案类型</th>
                  <th className="px-3 py-3 w-20">数据类型</th>
                  <th className="px-4 py-3 w-[110px] text-right" style={{ width: "110px" }}>今日数据量</th>
                  <th className="px-4 py-3 w-24 text-right">数据总量</th>
                  <th className="px-3 py-3 w-24 text-center">已运行天数</th>
                  <th className="px-4 py-3 w-24 text-center">启停开关</th>
                  <th className="px-4 py-3 w-36 text-center">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {displaySchemes.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-12 text-center text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <span className="text-sm">暂无符合当前筛选条件的方案</span>
                        <button
                          type="button"
                          onClick={() => setActiveCardFilter("all")}
                          className="text-xs text-[#593E1A] font-medium underline cursor-pointer"
                        >
                          查看所有方案
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  displaySchemes.map((scheme, index) => {
                    const isRunning = scheme.enabled;
                    const runningList = schemes.filter((s) => s.enabled);
                    const stoppedList = schemes.filter((s) => !s.enabled);

                    const isFirstInGroup = isRunning
                      ? runningList[0]?.id === scheme.id
                      : stoppedList[0]?.id === scheme.id;
                    const isLastInGroup = isRunning
                      ? runningList[runningList.length - 1]?.id === scheme.id
                      : stoppedList[stoppedList.length - 1]?.id === scheme.id;

                    const todayCountValue = scheme.todayCount !== undefined
                      ? scheme.todayCount
                      : isRunning
                      ? (scheme.count > 0 ? Math.max(1, Math.round((scheme.count / (scheme.runningDays || 30)) * 1.2)) : 0)
                      : 0;

                    return (
                      <tr
                        key={scheme.id}
                        className={`hover:bg-[#FAF8F5]/80 transition-colors ${
                          !isRunning ? "bg-gray-50/60 opacity-80" : ""
                        }`}
                      >
                        {/* 1. 序号 */}
                        <td className="px-3 py-3.5 text-center text-gray-400 font-mono text-xs">
                          {index + 1}
                        </td>

                        {/* 2. 可见范围 (支持全机构可见、指定人员可见、仅自己可见) */}
                        <td className="px-4 py-3.5 relative">
                          <div
                            className="relative inline-block"
                            onMouseEnter={() => {
                              if (scheme.visibility === "custom") {
                                setHoveredUsersSchemeId(scheme.id);
                              }
                            }}
                            onMouseLeave={() => setHoveredUsersSchemeId(null)}
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenVisibilityModal(scheme)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-all border shadow-3xs ${
                                scheme.visibility === "all"
                                  ? "bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100"
                                  : scheme.visibility === "private"
                                    ? "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
                                    : "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                              }`}
                              title="点击调整方案可见范围（全机构可见 / 指定人员可见 / 仅自己可见）"
                            >
                              {scheme.visibility === "all" ? (
                                <>
                                  <Globe className="w-3 h-3 text-sky-600" />
                                  <span>全机构可见</span>
                                </>
                              ) : scheme.visibility === "private" ? (
                                <>
                                  <User className="w-3 h-3 text-gray-500" />
                                  <span>仅自己可见</span>
                                </>
                              ) : (
                                <>
                                  <Users className="w-3 h-3 text-amber-600" />
                                  <span>
                                    指定人员可见 ({scheme.assignedUsers?.length || 2}人)
                                  </span>
                                </>
                              )}
                            </button>

                            {/* Hover Card for Custom Assigned Users */}
                            {scheme.visibility === "custom" && hoveredUsersSchemeId === scheme.id && (
                              <div className="absolute z-50 left-0 top-full mt-1.5 w-64 bg-white border border-[#D4C3A3] rounded-lg shadow-xl p-3 text-left flex flex-col gap-2 animate-in fade-in duration-150">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                                  <span className="font-bold text-gray-800 text-xs flex items-center gap-1">
                                    <Users className="w-3.5 h-3.5 text-amber-600" />
                                    已授权指定人员列表
                                  </span>
                                  <span className="text-[11px] text-gray-400 font-mono">
                                    共 {scheme.assignedUsers?.length || 2} 人
                                  </span>
                                </div>
                                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto scrollbar-thin pr-1">
                                  {(scheme.assignedUsers && scheme.assignedUsers.length > 0
                                    ? scheme.assignedUsers
                                    : [MOCK_ORG_USERS[0], MOCK_ORG_USERS[1]]
                                  ).map((user) => (
                                    <div
                                      key={user.id}
                                      className="flex items-center gap-2.5 p-1.5 rounded hover:bg-gray-50 transition-colors"
                                    >
                                      <img
                                        src={user.avatar}
                                        alt={user.nickname}
                                        className="w-7 h-7 rounded-full object-cover border border-gray-200 shrink-0"
                                        referrerPolicy="no-referrer"
                                      />
                                      <div className="flex flex-col min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                          <span className="font-semibold text-gray-800 text-xs truncate">
                                            {user.name}
                                          </span>
                                          <span className="text-[10px] text-gray-400 shrink-0">
                                            {user.department}
                                          </span>
                                        </div>
                                        <div className="text-[11px] text-gray-500 truncate">
                                          微信号/昵称: {user.nickname}
                                        </div>
                                        <div className="text-[10px] text-amber-700 bg-amber-50 px-1 rounded inline-block mt-0.5">
                                          备注: {user.remarkName}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div className="text-[10px] text-gray-400 bg-gray-50 p-1.5 rounded text-center">
                                  点击标签可调整可见范围或指定人员
                                </div>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* 3. 方案名称 + 上下排序箭头 */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            {/* Sort Arrows */}
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <button
                                type="button"
                                disabled={isFirstInGroup}
                                onClick={() => handleMove(scheme.id, "up")}
                                className={`p-0.5 rounded text-gray-400 hover:text-[#593E1A] hover:bg-[#F2DFBA]/50 transition-colors cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed`}
                                title="上移方案"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isLastInGroup}
                                onClick={() => handleMove(scheme.id, "down")}
                                className={`p-0.5 rounded text-gray-400 hover:text-[#593E1A] hover:bg-[#F2DFBA]/50 transition-colors cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed`}
                                title="下移方案"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>

                            <div
                              onClick={() => {
                                if (onSelectScheme) {
                                  onSelectScheme(scheme.name);
                                } else {
                                  setViewingDataScheme(scheme);
                                }
                              }}
                              className="flex flex-col min-w-0 cursor-pointer group/name hover:opacity-90 transition-all text-left"
                              title={`点击跳转查看「${scheme.name}」全部监测数据`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-gray-900 text-[13px] group-hover/name:text-[#8C6B39] group-hover/name:underline decoration-[#8C6B39]/50 underline-offset-2 transition-colors">
                                  {scheme.name}
                                </span>
                              </div>
                              <span className="text-[11px] text-gray-400 group-hover/name:text-gray-600 truncate mt-0.5 max-w-[280px] transition-colors">
                                {scheme.description || (scheme as any).desc || scheme.keywords || "全省各城市级政务民生基础实时信息流全网监测"}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 4. 方案类型 */}
                        <td className="px-3 py-3.5 text-center">
                          {renderSchemeTypeBadge(scheme.type, scheme.dataType)}
                        </td>

                        {/* 5. 数据类型 (精准 / 精选 / 优选 / 实时 / AI) */}
                        <td className="px-3 py-3.5">
                          {renderDataTypeBadge(scheme.dataType)}
                        </td>

                        {/* 6. 今日数据量 (替换原方案状态) */}
                        <td className="px-4 py-3.5 text-right font-mono text-gray-700 font-medium">
                          {todayCountValue.toLocaleString()} 条
                        </td>

                        {/* 7. 数据总量 */}
                        <td className="px-4 py-3.5 text-right font-mono text-gray-700 font-medium">
                          {(scheme.count || 0).toLocaleString()} 条
                        </td>

                        {/* 8. 已运行天数 (悬浮展示创建时间) */}
                        <td className="px-3 py-3.5 text-center relative">
                          <div
                            className="inline-flex items-center justify-center gap-1 text-gray-700 hover:text-[#593E1A] cursor-help font-mono bg-gray-50 hover:bg-[#F2DFBA]/40 px-2 py-0.5 rounded transition-colors w-[70px]"
                            style={{ width: "70px" }}
                            onMouseEnter={() => setHoveredDaySchemeId(scheme.id)}
                            onMouseLeave={() => setHoveredDaySchemeId(null)}
                          >
                            <Calendar className="w-3 h-3 text-gray-400" />
                            <span className="w-[60px] inline-block text-center" style={{ width: "60px" }}>
                              {scheme.runningDays || 30} 天
                            </span>
                          </div>

                        {/* Hover Tooltip for Creation Time */}
                        {hoveredDaySchemeId === scheme.id && (
                          <div className="absolute z-50 bottom-full left-1/2 transform -translate-x-1/2 mb-1.5 w-48 bg-gray-900 text-white text-xs rounded-md py-1.5 px-2.5 shadow-xl pointer-events-none text-left flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-150">
                            <div className="text-gray-400 text-[10px]">创建时间</div>
                            <div className="font-mono text-emerald-300 font-medium">
                              {scheme.createdAt || "2025-10-15 09:30:00"}
                            </div>
                            <div className="text-[10px] text-gray-400 mt-0.5">
                              已累计稳定监测 {scheme.runningDays || 30} 个自然日
                            </div>
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                          </div>
                        )}
                      </td>

                      {/* 9. 启停开关 (标注启动/停止，只读方案不允许启停) */}
                      <td className="px-4 py-3.5 text-center">
                        {scheme.editStatus === "只读" ? (
                          <button
                            type="button"
                            disabled
                            className={`group relative inline-flex h-6 w-16 shrink-0 cursor-not-allowed items-center rounded-full p-0.5 opacity-50 transition-opacity ${
                              isRunning ? "bg-emerald-600" : "bg-gray-300"
                            }`}
                            title="只读方案不允许启动和终止"
                          >
                            <span
                              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                                isRunning ? "translate-x-10" : "translate-x-0"
                              }`}
                            />
                            <span
                              className={`absolute text-[10px] font-bold text-white tracking-wider select-none ${
                                isRunning ? "left-2" : "right-2"
                              }`}
                            >
                              {isRunning ? "启动" : "停止"}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleScheme(scheme)}
                            className={`group relative inline-flex h-6 w-16 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 ease-in-out focus:outline-none ${
                              isRunning ? "bg-emerald-600" : "bg-gray-300 hover:bg-gray-400"
                            }`}
                            title={isRunning ? "点击停止该方案" : "点击启动该方案"}
                          >
                            <span
                              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                                isRunning ? "translate-x-10" : "translate-x-0"
                              }`}
                            />
                            <span
                              className={`absolute text-[10px] font-bold text-white tracking-wider select-none ${
                                isRunning ? "left-2" : "right-2"
                              }`}
                            >
                              {isRunning ? "启动" : "停止"}
                            </span>
                          </button>
                        )}
                      </td>

                      {/* 10. 操作按钮: 创建人小人图标(悬浮展示名称)、日志(时钟)、编辑(只读灰色禁用)、删除(只读灰色禁用) */}
                      <td className="px-4 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* 创建人小人图标 (悬浮展示创建人姓名) */}
                          <div className="relative group inline-flex">
                            <button
                              type="button"
                              className="p-1.5 rounded text-gray-500 hover:text-[#593E1A] hover:bg-[#F2DFBA]/40 transition-colors cursor-pointer"
                              title={`创建人：${scheme.creator || "罗啸"}`}
                            >
                              <User className="w-4 h-4" />
                            </button>
                            {/* Hover Tooltip for Creator Name */}
                            <div className="absolute z-50 bottom-full left-1/2 transform -translate-x-1/2 mb-1.5 hidden group-hover:flex flex-col items-center pointer-events-none whitespace-nowrap">
                              <div className="bg-gray-900 text-white text-[11px] font-medium rounded py-1 px-2.5 shadow-lg">
                                创建人：{scheme.creator || "罗啸"}
                              </div>
                              <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-900"></div>
                            </div>
                          </div>

                          {/* 查看操作时间 (时钟图标，无点击效果，移入显示最后操作时间) */}
                          <div className="relative group inline-flex">
                            <div className="p-1.5 rounded text-gray-500 hover:text-[#593E1A] hover:bg-[#F2DFBA]/40 transition-colors cursor-default">
                              <History className="w-4 h-4" />
                            </div>
                            {/* Hover Tooltip for Last Operation Time */}
                            <div className="absolute z-50 bottom-full left-1/2 transform -translate-x-1/2 mb-1.5 hidden group-hover:flex flex-col items-center pointer-events-none whitespace-nowrap">
                              <div className="bg-gray-900 text-white text-[11px] font-medium rounded py-1 px-2.5 shadow-lg">
                                最后操作时间：{scheme.logs?.[0]?.time || scheme.createdAt || "2026-08-28 16:45:12"}
                              </div>
                              <div className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-900"></div>
                            </div>
                          </div>

                          {/* 编辑按钮: 若为可编辑则可用，若为只读则灰色禁用不可点击 */}
                          {scheme.editStatus === "只读" ? (
                            <button
                              type="button"
                              disabled
                              className="p-1.5 rounded text-gray-300 cursor-not-allowed transition-colors"
                              title="只读方案不允许编辑"
                            >
                              <FileEdit className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(scheme)}
                              className="p-1.5 rounded text-gray-500 hover:text-[#593E1A] hover:bg-[#F2DFBA]/40 transition-colors cursor-pointer"
                              title="编辑方案配置"
                            >
                              <FileEdit className="w-4 h-4" />
                            </button>
                          )}

                          {/* 删除按钮: 若为只读则灰色禁用不可点击 */}
                          {scheme.editStatus === "只读" ? (
                            <button
                              type="button"
                              disabled
                              className="p-1.5 rounded text-gray-300 cursor-not-allowed transition-colors"
                              title="只读方案不允许删除"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(scheme)}
                              className={`p-1.5 rounded transition-colors cursor-pointer ${
                                isRunning
                                  ? "text-gray-300 hover:text-red-400"
                                  : "text-gray-400 hover:text-red-600 hover:bg-red-50"
                              }`}
                              title={isRunning ? "需先停止方案才可删除" : "删除方案"}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>

          {/* Table Footer Summary */}
          <div className="px-5 py-3 bg-[#FAF8F5] border-t border-[#E2DCCE] flex items-center justify-between text-xs text-gray-500">
            <div>
              共展示 <span className="font-bold text-gray-800">{schemes.length}</span> 个我的方案，
              其中 <span className="font-bold text-emerald-600">{currentRunningCount}</span> 个处于运行中，
              <span className="font-bold text-gray-600">{schemes.length - currentRunningCount}</span> 个已暂停。
            </div>
            <div className="text-gray-400">
              * 提示：已暂停方案始终固定置底，点击开关即可随时调整运行状态。
            </div>
          </div>
        </div>
      </div>

      {/* ===================== MODAL 1: 可见范围设置浮窗 ===================== */}
      {visibilityModalScheme && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-[#D4C3A3] w-full max-w-[620px] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#FAF7F0] border-b border-[#E8E2D5] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#593E1A]" />
                <h3 className="font-bold text-gray-900 text-[15px]">
                  设置可见范围 -「{visibilityModalScheme.name}」
                </h3>
              </div>
              <button
                onClick={() => setVisibilityModalScheme(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col gap-4">
              {/* 可见范围三选一选项卡 */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-gray-800">
                  选择可见范围类型
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {/* 选项 1: 全机构可见 */}
                  <div
                    onClick={() => setTempVisibility("all")}
                    className={`flex flex-col gap-1 p-3 rounded-lg border cursor-pointer transition-all ${
                      tempVisibility === "all"
                        ? "bg-sky-50/70 border-sky-500 ring-2 ring-sky-500/20 shadow-3xs"
                        : "bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-sky-900">
                        <Globe className="w-4 h-4 text-sky-600" />
                        <span>全机构可见</span>
                      </div>
                      <input
                        type="radio"
                        name="scheme-visibility"
                        checked={tempVisibility === "all"}
                        onChange={() => setTempVisibility("all")}
                        className="accent-sky-600 cursor-pointer"
                      />
                    </div>
                    <p className="text-[11px] text-gray-500 leading-tight mt-0.5">
                      全机构所有成员均可查阅该方案与数据
                    </p>
                  </div>

                  {/* 选项 2: 指定人员可见 */}
                  <div
                    onClick={() => setTempVisibility("custom")}
                    className={`flex flex-col gap-1 p-3 rounded-lg border cursor-pointer transition-all ${
                      tempVisibility === "custom"
                        ? "bg-amber-50/80 border-amber-500 ring-2 ring-amber-500/20 shadow-3xs"
                        : "bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-amber-900">
                        <Users className="w-4 h-4 text-amber-600" />
                        <span>指定人员可见</span>
                      </div>
                      <input
                        type="radio"
                        name="scheme-visibility"
                        checked={tempVisibility === "custom"}
                        onChange={() => setTempVisibility("custom")}
                        className="accent-amber-600 cursor-pointer"
                      />
                    </div>
                    <p className="text-[11px] text-gray-500 leading-tight mt-0.5">
                      仅勾选授权的特定协作人员可见
                    </p>
                  </div>

                  {/* 选项 3: 仅自己可见 */}
                  <div
                    onClick={() => setTempVisibility("private")}
                    className={`flex flex-col gap-1 p-3 rounded-lg border cursor-pointer transition-all ${
                      tempVisibility === "private"
                        ? "bg-gray-100 border-gray-600 ring-2 ring-gray-600/20 shadow-3xs"
                        : "bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-gray-800">
                        <Lock className="w-4 h-4 text-gray-600" />
                        <span>仅自己可见</span>
                      </div>
                      <input
                        type="radio"
                        name="scheme-visibility"
                        checked={tempVisibility === "private"}
                        onChange={() => setTempVisibility("private")}
                        className="accent-gray-700 cursor-pointer"
                      />
                    </div>
                    <p className="text-[11px] text-gray-500 leading-tight mt-0.5">
                      仅创建者自己可见，私密隔离
                    </p>
                  </div>
                </div>
              </div>

              {/* 针对不同选项的具体配置区域 */}
              {tempVisibility === "custom" && (
                <div className="flex flex-col gap-3">
                  {/* 快捷批量操作工具条 */}
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTempAssignedUserIds([MOCK_ORG_USERS[0].id]);
                        }}
                        className="px-2.5 py-1 text-xs bg-white border border-[#D5CBB9] hover:bg-[#FAF6EE] text-[#593E1A] rounded font-medium transition cursor-pointer shadow-3xs"
                      >
                        设为仅本人
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTempAssignedUserIds(MOCK_ORG_USERS.map((u) => u.id));
                        }}
                        className="px-2.5 py-1 text-xs bg-white border border-[#D5CBB9] hover:bg-[#FAF6EE] text-[#593E1A] rounded font-medium transition cursor-pointer shadow-3xs"
                      >
                        全员授权 ({MOCK_ORG_USERS.length}人)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTempAssignedUserIds([])}
                        className="px-2.5 py-1 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                      >
                        清空已选
                      </button>
                    </div>

                    <span className="text-xs text-gray-500 font-mono">
                      已指定 <strong className="text-amber-800 font-bold">{tempAssignedUserIds.length}</strong> / {MOCK_ORG_USERS.length} 人
                    </span>
                  </div>

                  {/* 已选人员标签列表预览 */}
                  {tempAssignedUserIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 rounded-lg border border-gray-100 max-h-24 overflow-y-auto">
                      {tempAssignedUserIds.map((uid) => {
                        const u = MOCK_ORG_USERS.find((usr) => usr.id === uid);
                        if (!u) return null;
                        return (
                          <span
                            key={uid}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-white border border-amber-300 text-amber-900 shadow-3xs"
                          >
                            <span className="font-semibold">{u.name}</span>
                            <span className="text-[10px] text-gray-400">({u.department})</span>
                            <button
                              type="button"
                              onClick={() => setTempAssignedUserIds((prev) => prev.filter((id) => id !== uid))}
                              className="hover:text-red-600 cursor-pointer text-gray-400 ml-0.5"
                            >
                              ×
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* 机构人员勾选区域 */}
                  <div className="flex flex-col gap-2 border border-gray-200 rounded-lg p-3 bg-gray-50/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-gray-800">
                        选择指定人员名单
                      </span>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-gray-400" />
                        <input
                          type="text"
                          value={userSearchTerm}
                          onChange={(e) => setUserSearchTerm(e.target.value)}
                          placeholder="搜索姓名、昵称、部门..."
                          className="pl-7 pr-2.5 py-1 text-xs border border-gray-200 rounded bg-white w-48 outline-none focus:border-[#593E1A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                      {MOCK_ORG_USERS.filter(
                        (u) =>
                          u.name.includes(userSearchTerm) ||
                          u.nickname.includes(userSearchTerm) ||
                          u.department.includes(userSearchTerm)
                      ).map((user) => {
                        const isSelected = tempAssignedUserIds.includes(user.id);
                        return (
                          <div
                            key={user.id}
                            onClick={() => {
                              if (isSelected) {
                                setTempAssignedUserIds((prev) => prev.filter((id) => id !== user.id));
                              } else {
                                setTempAssignedUserIds((prev) => [...prev, user.id]);
                              }
                            }}
                            className={`flex items-center gap-2.5 p-2 rounded-md border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-white border-[#8C6B39] shadow-3xs"
                                : "bg-white/80 border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="w-3.5 h-3.5 text-[#593E1A] rounded border-gray-300 cursor-pointer"
                            />
                            <img
                              src={user.avatar}
                              alt={user.nickname}
                              className="w-7 h-7 rounded-full object-cover border border-gray-200"
                              referrerPolicy="no-referrer"
                            />
                            <div className="flex flex-col min-w-0 flex-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-gray-800 truncate">
                                  {user.name}
                                </span>
                                <span className="text-[10px] text-gray-400 truncate">
                                  {user.department}
                                </span>
                              </div>
                              <span className="text-[10px] text-gray-500 truncate">
                                @{user.nickname}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setVisibilityModalScheme(null)}
                className="px-4 py-1.5 text-xs text-gray-600 hover:bg-gray-200/60 rounded transition cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveVisibility}
                className="px-4 py-1.5 text-xs bg-[#593E1A] hover:bg-[#4a3416] text-white font-semibold rounded shadow-3xs transition cursor-pointer"
              >
                {tempVisibility === "all"
                  ? "确定设为全机构可见"
                  : tempVisibility === "private"
                    ? "确定设为仅自己可见"
                    : `保存指定人员设置 (${tempAssignedUserIds.length}人)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL 2: 方案日志与回滚弹窗 ===================== */}
      {logModalScheme && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-[#D4C3A3] w-full max-w-[680px] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200 max-h-[85vh]">
            {/* Header */}
            <div className="px-6 py-4 bg-[#FAF7F0] border-b border-[#E8E2D5] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#593E1A]" />
                <h3 className="font-bold text-gray-900 text-[15px]">
                  方案操作日志 -「{logModalScheme.name}」
                </h3>
              </div>
              <button
                onClick={() => setLogModalScheme(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Timeline */}
            <div className="p-6 overflow-y-auto scrollbar-thin flex flex-col gap-4">
              <div className="relative pl-6 border-l-2 border-[#E2DCCE] flex flex-col gap-6 ml-2 my-2">
                {(logModalScheme.logs && logModalScheme.logs.length > 0
                  ? logModalScheme.logs
                  : [
                      {
                        id: "default-log-1",
                        operator: "罗啸",
                        time: "2026-08-28 16:45:12",
                        action: "调整关键词与数据类型",
                        details: "关键词追加「陕西应急, 文旅突发」，数据类型调整为「精准」",
                        snapshot: {
                          name: logModalScheme.name,
                          type: logModalScheme.type,
                          dataType: logModalScheme.dataType,
                          visibility: logModalScheme.visibility,
                          keywords: logModalScheme.keywords || "陕西, 安全, 交通",
                          description: logModalScheme.description,
                        },
                      },
                      {
                        id: "default-log-2",
                        operator: "罗啸",
                        time: "2026-08-25 10:20:00",
                        action: "修改可见范围为指定人员",
                        details: "授权舆情研判部成员（罗啸、王晓明）访问权限",
                        snapshot: {
                          name: logModalScheme.name,
                          type: logModalScheme.type,
                          dataType: "实时全量",
                          visibility: "custom",
                          keywords: "陕西, 安全",
                          description: logModalScheme.description,
                        },
                      },
                      {
                        id: "default-log-3",
                        operator: "罗啸",
                        time: logModalScheme.createdAt || "2025-10-15 09:30:00",
                        action: "创建方案",
                        details: `初始化创建「${logModalScheme.name}」，类型：${logModalScheme.type}`,
                        snapshot: {
                          name: logModalScheme.name,
                          type: logModalScheme.type,
                          dataType: "实时全量",
                          visibility: "all",
                          keywords: "陕西",
                          description: logModalScheme.description,
                        },
                      },
                    ]
                ).map((log) => (
                  <div key={log.id} className="relative group">
                    {/* Node indicator */}
                    <div className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-[#8C6B39] border-2 border-white ring-2 ring-[#FAF6EE]"></div>

                    <div className="bg-gray-50 hover:bg-[#FAF8F5] border border-gray-200 rounded-lg p-3.5 transition-colors flex flex-col gap-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-800 text-xs">
                            {log.action}
                          </span>
                          <span className="text-[11px] bg-[#F2DFBA]/60 text-[#6A471C] px-1.5 py-0.5 rounded font-medium">
                            操作人: {log.operator}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-gray-400 font-mono flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {log.time}
                          </span>
                        </div>
                      </div>

                      {log.details && (
                        <div className="text-xs text-gray-600 leading-relaxed bg-white p-2 rounded border border-gray-100">
                          {log.details}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setLogModalScheme(null)}
                className="px-4 py-1.5 text-xs bg-gray-200 hover:bg-gray-300 text-gray-800 rounded font-medium transition cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL 3: 编辑方案浮窗 ===================== */}
      {editingScheme && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-[#D4C3A3] w-full max-w-[560px] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4 bg-[#FAF7F0] border-b border-[#E8E2D5] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileEdit className="w-4 h-4 text-[#593E1A]" />
                <h3 className="font-bold text-gray-900 text-[15px]">
                  编辑方案 -「{editingScheme.name}」
                </h3>
              </div>
              <button
                onClick={() => setEditingScheme(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Fields */}
            <div className="p-6 flex flex-col gap-4 max-h-[75vh] overflow-y-auto scrollbar-thin">
              {/* Field 1: 方案名称（限 2~20 个字） */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                  <span>方案名称</span>
                  <span className="text-red-500">*</span>
                  <span className="text-[11px] font-normal text-gray-400">（限 2~20 个字）</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={20}
                    value={editFormName}
                    onChange={(e) => setEditFormName(e.target.value)}
                    placeholder="请输入方案名称"
                    className="w-full px-3 py-2 pr-12 text-xs border border-gray-200 rounded-lg outline-none focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] bg-white"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-gray-400 font-mono tabular-nums">
                    {editFormName.trim().length}/20
                  </span>
                </div>
              </div>

              {/* Field 2 & 3: 方案类型 & 数据类型 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-800">
                    方案类型
                  </label>
                  <select
                    value={editFormType}
                    onChange={(e) => setEditFormType(e.target.value as any)}
                    className="px-3 py-2 text-xs border border-gray-200 rounded-lg outline-none focus:border-[#593E1A] bg-white cursor-pointer"
                  >
                    <option value="精准方案">精准方案</option>
                    <option value="实时方案">实时方案</option>
                    <option value="定向方案">定向方案</option>
                    <option value="定位方案">定位方案</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-800">
                    数据类型
                  </label>
                  <select
                    value={editFormDataType}
                    onChange={(e) => setEditFormDataType(e.target.value as any)}
                    className="px-3 py-2 text-xs border border-gray-200 rounded-lg outline-none focus:border-[#593E1A] bg-white cursor-pointer"
                  >
                    <option value="精准">精准</option>
                    <option value="精选">精选</option>
                    <option value="优选">优选</option>
                    <option value="实时">实时</option>
                    <option value="AI">AI</option>
                  </select>
                </div>
              </div>

              {/* Field 4: 监测关键词 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-800">
                  监测关键词配置 (以逗号分隔)
                </label>
                <textarea
                  value={editFormKeywords}
                  onChange={(e) => setEditFormKeywords(e.target.value)}
                  rows={2}
                  placeholder="例如：陕西, 安全, 交通, 事故, 舆情"
                  className="px-3 py-2 text-xs border border-gray-200 rounded-lg outline-none focus:border-[#593E1A] bg-white resize-none"
                />
              </div>

              {/* Field 5: 方案描述 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-800">
                  方案备注描述
                </label>
                <input
                  type="text"
                  value={editFormDesc}
                  onChange={(e) => setEditFormDesc(e.target.value)}
                  placeholder="简述方案的监测目的及关注范围..."
                  className="px-3 py-2 text-xs border border-gray-200 rounded-lg outline-none focus:border-[#593E1A] bg-white"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2.5">
              {onOpenWizardEdit ? (
                <button
                  type="button"
                  onClick={() => {
                    const sc = editingScheme;
                    setEditingScheme(null);
                    onOpenWizardEdit(sc);
                  }}
                  className="px-3 py-1.5 text-xs text-[#00897B] hover:bg-teal-50 border border-[#00897B]/40 rounded font-medium transition cursor-pointer"
                  title="使用向导配置关键词组、方案类型与高级推送"
                >
                  🚀 进入高级向导配置
                </button>
              ) : <div />}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingScheme(null)}
                  className="px-4 py-1.5 text-xs text-gray-600 hover:bg-gray-200/60 rounded transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-4 py-1.5 text-xs bg-[#593E1A] hover:bg-[#4a3416] text-white font-semibold rounded shadow-3xs transition cursor-pointer"
                >
                  保存修改
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL 4: 删除二次确认弹窗 ===================== */}
      {deleteModalScheme && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-red-200 w-full max-w-[440px] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-100">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <h3 className="font-bold text-gray-900 text-[15px]">
                    确认删除此方案？
                  </h3>
                  <span className="text-xs text-gray-500">
                    方案名称：「{deleteModalScheme.name}」
                  </span>
                </div>
              </div>

              <div className="text-xs text-gray-600 leading-relaxed bg-red-50/50 p-3 rounded-lg border border-red-100">
                <p className="font-semibold text-red-800 mb-1">
                  注意：此删除操作不可逆！
                </p>
                <p>
                  删除后该方案的所有历史关键词配置、监测规则及日志记录将被永久清除，且不可恢复。
                </p>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteModalScheme(null)}
                className="px-4 py-1.5 text-xs text-gray-600 hover:bg-gray-200/60 rounded transition cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 text-xs bg-red-600 hover:bg-red-700 text-white font-semibold rounded shadow-3xs transition cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
