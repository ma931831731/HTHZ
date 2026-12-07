import React, { useState, useMemo } from "react";
import {
  MessageSquare,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  CheckSquare,
  Square,
  Search,
  KeyRound,
  Send,
  X,
  RefreshCw,
  Info,
  Check,
  ShieldCheck,
  Plus,
  HelpCircle,
  Shield,
  Building2,
  FileText,
} from "lucide-react";
import { InlineTemplateBadgeSwitcher } from "./PushTemplateInlineSwitcher";
import { PushTemplate, PUSH_TEMPLATES } from "./PushTemplateModal";

export interface WeChatGroup {
  id: string;
  name: string;
  createdAt: string; // 群推送创建时间
  status: "enabled" | "disabled"; // 启用 / 关停
  uniqueId?: string; // 微信群唯一 ID
  isCustomAdded?: boolean;
}

export const INITIAL_WECHAT_GROUPS: WeChatGroup[] = [
  // 1. 启用状态的群（排在上方）
  {
    id: "wx-g1",
    name: "全媒体舆情预警应急联动群",
    createdAt: "2026-08-12 09:30",
    status: "enabled",
    uniqueId: "wx_grp_yqyj_8801",
  },
  {
    id: "wx-g2",
    name: "网信宣传与导控指挥工作群",
    createdAt: "2026-08-18 16:45",
    status: "enabled",
    uniqueId: "wx_grp_wxcb_8802",
  },
  {
    id: "wx-g3",
    name: "突发网络安全事件响应大群",
    createdAt: "2026-08-20 11:20",
    status: "enabled",
    uniqueId: "wx_grp_aqxy_8803",
  },
  {
    id: "wx-g4",
    name: "省市联合监测研判协作群",
    createdAt: "2026-08-25 10:15",
    status: "enabled",
    uniqueId: "wx_grp_jcyp_8804",
  },

  // 2. 关停状态的群（排在下方）
  {
    id: "wx-g5",
    name: "春季专项行动临时通报群 (已结项)",
    createdAt: "2026-03-01 14:00",
    status: "disabled",
    uniqueId: "wx_grp_ls_7701",
  },
  {
    id: "wx-g6",
    name: "2025年度网络安全演练保障群 (已关停)",
    createdAt: "2025-11-10 08:30",
    status: "disabled",
    uniqueId: "wx_grp_yl_7702",
  },
];

interface WeChatGroupPushConfigProps {
  groupsList?: WeChatGroup[];
  groups?: WeChatGroup[];
  selectedGroupIds: string[];
  onToggleGroup: (groupId: string) => void;
  onSelectAllGroups: (groupIds: string[], select: boolean) => void;
  onAddGroup?: (newGroup: WeChatGroup) => void;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
  globalTemplate?: PushTemplate;
  itemTemplateOverrides?: Record<string, PushTemplate>;
  onSetItemTemplate?: (itemId: string, template: PushTemplate | null) => void;
}

export const WeChatGroupPushConfig: React.FC<WeChatGroupPushConfigProps> = ({
  groupsList,
  groups: initialGroupsProp,
  selectedGroupIds,
  onToggleGroup,
  onSelectAllGroups,
  onAddGroup,
  showToast,
  globalTemplate = PUSH_TEMPLATES[0],
  itemTemplateOverrides = {},
  onSetItemTemplate,
}) => {
  const initialGroups = groupsList || initialGroupsProp || INITIAL_WECHAT_GROUPS;
  const [groups, setGroups] = useState<WeChatGroup[]>(initialGroups);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal states for adding WeChat Group
  const [isAddGroupModalOpen, setIsAddGroupModalOpen] = useState<boolean>(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState<boolean>(false);
  const [inputUniqueId, setInputUniqueId] = useState<string>("");
  const [uniqueIdError, setUniqueIdError] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isCodeSent, setIsCodeSent] = useState<boolean>(false);
  const [mockSentCode, setMockSentCode] = useState<string>("8899");
  const [inputCode, setInputCode] = useState<string>("");
  const [isCodeVerified, setIsCodeVerified] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string>("");
  const [parsedGroupName, setParsedGroupName] = useState<string>("");

  // Filter groups based on search
  const safeGroups = groups || INITIAL_WECHAT_GROUPS;

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return safeGroups;
    const q = searchQuery.toLowerCase().trim();
    return safeGroups.filter((g) => g.name.toLowerCase().includes(q));
  }, [safeGroups, searchQuery]);

  // Group division: enabled vs disabled
  const enabledGroups = useMemo(
    () => safeGroups.filter((g) => g.status === "enabled"),
    [safeGroups]
  );
  const disabledGroups = useMemo(
    () => safeGroups.filter((g) => g.status === "disabled"),
    [safeGroups]
  );

  const isAllEnabledSelected =
    enabledGroups.length > 0 &&
    enabledGroups.every((g) => selectedGroupIds.includes(g.id));

  // Toggle select all enabled groups
  const handleToggleSelectAll = () => {
    const enabledIds = enabledGroups.map((g) => g.id);
    onSelectAllGroups(enabledIds, !isAllEnabledSelected);
    if (showToast) {
      if (!isAllEnabledSelected) {
        showToast(
          `已一键勾选 ${enabledIds.length} 个启用状态的微信群`,
          "success"
        );
      } else {
        showToast("已取消全选微信群", "success");
      }
    }
  };

  // Open add group modal
  const handleOpenAddGroupModal = () => {
    setInputUniqueId("");
    setUniqueIdError("");
    setIsCodeSent(false);
    setInputCode("");
    setIsCodeVerified(false);
    setVerifyError("");
    setParsedGroupName("");
    setIsAddGroupModalOpen(true);
  };

  // Send Verification Code
  const handleSendVerificationCode = () => {
    const rawId = inputUniqueId.trim();
    if (!rawId) {
      setUniqueIdError("请输入微信群唯一 ID（该唯一 ID 请联系客户经理为您提供）");
      return;
    }

    if (rawId.length < 5) {
      setUniqueIdError("微信群唯一 ID 格式无效，请检查后重新输入");
      return;
    }

    // Check if duplicate
    const exists = groups.find((g) => g.uniqueId === rawId);
    if (exists) {
      setUniqueIdError(`该微信群唯一 ID 已存在于列表中（群名：${exists.name}）`);
      return;
    }

    setIsSending(true);
    setUniqueIdError("");

    setTimeout(() => {
      setIsSending(false);
      setIsCodeSent(true);
      const randomCode = Math.floor(1000 + Math.random() * 9000).toString();
      setMockSentCode(randomCode);
      setInputCode("");
      setIsCodeVerified(false);
      setVerifyError("");

      const sampleNames = [
        `微信·重点舆情快报推送协作群-${rawId.slice(-4).toUpperCase()}`,
        `微信·全天候舆情应急处置联动群-${rawId.slice(-4).toUpperCase()}`,
        `微信·重大态势研判与直通群-${rawId.slice(-4).toUpperCase()}`,
      ];
      const randomBase = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      setParsedGroupName(randomBase);

      if (showToast) {
        showToast("已向微信群下发 4 位校验码，请查看并在下方填入", "success");
      }
    }, 400);
  };

  // Handle checking verification code
  const handleCheckCode = (code: string) => {
    setInputCode(code);
    if (code.length === 4) {
      if (code === mockSentCode || code === "8899" || code === "6688") {
        setIsCodeVerified(true);
        setVerifyError("");
      } else {
        setIsCodeVerified(false);
        setVerifyError("验证码错误，请输入微信群中收到的正确 4 位校验码");
      }
    } else {
      setIsCodeVerified(false);
    }
  };

  // Handle save and add new verified WeChat group
  const handleSaveAndAddGroup = () => {
    if (!isCodeVerified) return;

    const now = new Date();
    const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const newGroup: WeChatGroup = {
      id: `wx-g-custom-${Date.now()}`,
      name: parsedGroupName || `重点舆情快报推送协作群-${inputUniqueId.trim().slice(-4).toUpperCase()}`,
      createdAt: timeStr,
      status: "enabled",
      uniqueId: inputUniqueId.trim(),
      isCustomAdded: true,
    };

    setGroups((prev) => [newGroup, ...prev]);
    if (onAddGroup) {
      onAddGroup(newGroup);
    }

    // Automatically select the newly created group
    if (!selectedGroupIds.includes(newGroup.id)) {
      onToggleGroup(newGroup.id);
    }

    setIsAddGroupModalOpen(false);
    if (showToast) {
      showToast(
        `微信群「${newGroup.name}」已通过验证并成功添加至推送群列表！`,
        "success"
      );
    }
  };

  return (
    <div className="flex flex-col">
      {/* 渠道适用场景说明 Banner */}
      <div className="pb-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-amber-50 text-[#593E1A] shrink-0 border border-amber-200">
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xs text-gray-700 leading-relaxed">
            <strong className="text-[#593E1A]">渠道适用场景说明：</strong>
            <span>微信外部群请联系您的 </span>
            <strong className="text-amber-800 font-bold">客户经理</strong>
            <span> 为您开通。</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 px-3 py-1 rounded-lg border border-gray-200">
          <Info className="w-3.5 h-3.5 text-[#593E1A]" />
          <span>群唯一 ID 需通过开通审批后下发</span>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 1. 微信群配置操作栏 */}
      <div className="py-3 bg-white flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#593E1A] text-white shadow-3xs shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[13.5px] font-bold text-gray-900">
              新增微信群配置
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              支持绑定多个微信群，点击【添加微信群ID】并通过 4 位连通性校验码验证后即可自动加入群列表
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            id="btn-how-to-get-wechat-group-id"
            onClick={() => setIsGuideModalOpen(true)}
            className="flex items-center gap-1.5 text-xs text-[#593E1A] hover:text-[#422e14] font-semibold cursor-pointer transition px-3 py-2 rounded-lg bg-white hover:bg-gray-50 border border-[#E0CC9F] shadow-3xs"
            title="查看微信群唯一 ID 获取操作指引"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#593E1A]" />
            <span>如何获取群ID？</span>
          </button>

          <button
            type="button"
            id="btn-add-wechat-group-id"
            onClick={handleOpenAddGroupModal}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-[#593E1A] text-white hover:bg-[#4a3416] transition flex items-center gap-1.5 shadow-3xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>添加微信群ID</span>
          </button>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 2. 本机构已有的微信群列表 */}
      <div className="bg-white overflow-hidden pt-2">
        {/* Table Header Row */}
        <div className="pb-3.5 bg-white flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#593E1A]"></div>
              <h3 className="text-[13.5px] font-bold text-gray-900">
                本机构已有的微信群列表
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200 font-medium">
                共 {groups.length} 个群（已勾选 {selectedGroupIds.length} 个）
              </span>
            </div>

            {/* 全选按钮（位于标题后方，仅勾选启用状态的群） */}
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="flex items-center gap-1.5 text-xs font-bold text-[#593E1A] hover:text-[#422e14] px-2.5 py-1 rounded-md bg-white hover:bg-gray-50 border border-[#E2DCCE] transition cursor-pointer shadow-3xs"
              title="一键选择全部处于启用状态的微信群"
            >
              {isAllEnabledSelected ? (
                <CheckSquare className="w-4 h-4 text-[#593E1A]" />
              ) : (
                <Square className="w-4 h-4 text-gray-400" />
              )}
              <span>【全选】</span>
            </button>
          </div>

          {/* Right Controls: Search */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索微信群名称 / ID..."
                className="w-52 pl-7 pr-2.5 py-1 text-xs rounded-md border border-[#E2DCCE] bg-white focus:outline-none focus:ring-1 focus:ring-[#593E1A] focus:border-[#593E1A]"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-2" />
            </div>
          </div>
        </div>

        {/* Table Body (严格不展示群成员数量) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-[#E2DCCE] bg-gray-50/70 text-gray-500">
                <th className="py-2.5 px-3 w-10 text-center font-medium">选择</th>
                <th className="py-2.5 px-4 font-medium">群名称</th>
                <th className="py-2.5 px-4 font-medium text-center w-36">推送模板</th>
                <th className="py-2.5 px-4 font-medium">群推送创建时间</th>
                <th className="py-2.5 px-4 font-medium text-right pr-6">启用 / 关停状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    未检索到匹配的微信群
                  </td>
                </tr>
              ) : (
                filteredGroups.map((group) => {
                  const isChecked = selectedGroupIds.includes(group.id);
                  const isEnabled = group.status === "enabled";

                  return (
                    <tr
                      key={group.id}
                      onClick={() => {
                        if (!isEnabled) {
                          if (showToast) {
                            showToast(`微信群「${group.name}」已关停，不可勾选`, "error");
                          }
                          return;
                        }
                        onToggleGroup(group.id);
                      }}
                      className={`transition ${
                        !isEnabled
                          ? "bg-gray-50/60 opacity-60 cursor-not-allowed select-none"
                          : isChecked
                          ? "bg-[#FAF8F3]/60 hover:bg-[#FAF8F3]/80 cursor-pointer"
                          : "hover:bg-[#FAF8F3]/40 cursor-pointer"
                      }`}
                    >
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={!isEnabled}
                          onChange={() => {}}
                          className={`w-4 h-4 rounded text-[#593E1A] focus:ring-[#593E1A] accent-[#593E1A] ${
                            !isEnabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                          }`}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isEnabled
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-gray-100 text-gray-400 border border-gray-200"
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-bold ${
                                  isEnabled ? "text-gray-900" : "text-gray-400 font-normal"
                                }`}
                              >
                                {group.name}
                              </span>
                              {group.isCustomAdded && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                                  新增
                                </span>
                              )}
                            </div>
                            {group.uniqueId && (
                              <span className="text-[10.5px] font-mono text-gray-400">
                                唯一ID: {group.uniqueId}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      {/* Inline Template Badge / Switcher Column */}
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        {isChecked ? (
                          <InlineTemplateBadgeSwitcher
                            currentTemplate={itemTemplateOverrides[group.id] || globalTemplate}
                            globalTemplate={globalTemplate}
                            itemCustomTemplate={itemTemplateOverrides[group.id] || null}
                            onSelectTemplate={(tpl) => {
                              if (onSetItemTemplate) onSetItemTemplate(group.id, tpl);
                            }}
                            itemName={group.name}
                            showToast={showToast}
                            compact
                          />
                        ) : (
                          <span className="text-gray-400 text-[11px]">未勾选</span>
                        )}
                      </td>
                      <td
                        className={`py-3 px-4 font-mono text-[11.5px] ${
                          isEnabled ? "text-gray-600" : "text-gray-400"
                        }`}
                      >
                        {group.createdAt}
                      </td>
                      <td className="py-3 px-4 text-right pr-6">
                        {isEnabled ? (
                          <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-3xs">
                            <Check className="w-3.5 h-3.5" />
                            启用
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-medium bg-gray-100 text-gray-400 border border-gray-200">
                            关停
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================== 添加微信群ID 弹窗 (max-w-3xl) ===================== */}
      {isAddGroupModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-xl w-full max-w-3xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4.5 bg-gradient-to-r from-[#FAF8F3] to-white border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#593E1A] text-white flex items-center justify-center shadow-3xs">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    添加微信群
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    填写微信群唯一 ID，发送并输入 4 位校验码完成验证后直接识别群名称并加入列表
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAddGroupModalOpen(false)}
                className="w-7 h-7 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col gap-5 max-h-[75vh] overflow-y-auto">
              {/* Field: 微信群唯一 ID */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                  <span>微信群唯一 ID</span>
                  <span className="text-rose-500 font-bold">*</span>
                  <span className="text-gray-400 font-normal ml-1">（该唯一 ID 请联系客户经理为您提供）</span>
                </label>

                <div className="flex items-center gap-2">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={inputUniqueId}
                      onChange={(e) => {
                        setInputUniqueId(e.target.value);
                        if (uniqueIdError) setUniqueIdError("");
                      }}
                      placeholder="请输入微信群唯一 ID (例如: wx_grp_sync_9901)"
                      className={`w-full pl-8 pr-3 py-2.5 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 font-mono shadow-3xs transition ${
                        uniqueIdError
                          ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
                          : "border-[#E2DCCE] focus:ring-[#593E1A]/20 focus:border-[#593E1A]"
                      }`}
                    />
                    <KeyRound className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
                  </div>

                  <button
                    type="button"
                    disabled={isSending || !inputUniqueId.trim()}
                    onClick={handleSendVerificationCode}
                    className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-3xs ${
                      isSending || !inputUniqueId.trim()
                        ? "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                        : "bg-[#593E1A] text-white hover:bg-[#4a3416] cursor-pointer"
                    }`}
                  >
                    {isSending ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{isCodeSent ? "重新发送" : "发送校验码"}</span>
                  </button>
                </div>

                {uniqueIdError && (
                  <div className="text-xs text-rose-600 flex items-center gap-1 mt-0.5 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{uniqueIdError}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-gray-400 pt-0.5">
                  <span>输入微信群唯一 ID 后点击【发送校验码】，系统将下发 4 位验证码至该微信群</span>
                  <button
                    type="button"
                    onClick={() => {
                      setInputUniqueId(`wx_grp_sync_${Math.floor(1000 + Math.random() * 9000)}`);
                      setUniqueIdError("");
                    }}
                    className="text-[#593E1A] hover:underline font-medium cursor-pointer"
                  >
                    填入示例 ID
                  </button>
                </div>
              </div>

              {/* Step 2: 校验码输入区域 (发送后展示) */}
              {isCodeSent && (
                <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#EAE4D6] flex flex-col gap-3.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                      微信群内模拟收到的验证码：
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#593E1A] bg-white px-2 py-0.5 rounded border border-[#E2DCCE]">
                        {mockSentCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCheckCode(mockSentCode)}
                        className="text-[11px] font-bold text-[#593E1A] hover:underline cursor-pointer"
                      >
                        一键填入
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-gray-800">
                      请输入 4 位数字校验码：
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={inputCode}
                      onChange={(e) => handleCheckCode(e.target.value.trim())}
                      placeholder="请输入 4 位校验码"
                      className="w-full text-center tracking-[0.5em] font-mono font-bold text-base py-2.5 rounded-lg border border-[#E2DCCE] bg-white focus:outline-none focus:ring-2 focus:ring-[#593E1A]/20 focus:border-[#593E1A]"
                      autoFocus
                    />
                    {verifyError && (
                      <div className="text-xs text-rose-600 flex items-center gap-1 font-medium">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{verifyError}</span>
                      </div>
                    )}
                  </div>

                  {/* 校验通过回显卡片（严格不显示群人数） */}
                  {isCodeVerified && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col gap-2 text-xs animate-in fade-in duration-150">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>连通性校验通过！已自动获取并识别群信息：</span>
                      </div>
                      <div className="bg-white/90 p-3 rounded-lg border border-emerald-100 text-gray-700">
                        <div>已识别群名称：<strong className="text-[#593E1A] font-bold">{parsedGroupName}</strong></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-[#E2DCCE] flex items-center justify-between">
              <div className="text-[11.5px] text-gray-500">
                {isCodeVerified ? (
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> 校验已通过并识别群信息，点击右侧确认即可加入群列表
                  </span>
                ) : (
                  <span>需完成 4 位数字校验码验证方可添加</span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddGroupModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-200 border border-gray-300 transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={!isCodeVerified}
                  onClick={handleSaveAndAddGroup}
                  className={`px-5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-3xs ${
                    isCodeVerified
                      ? "bg-[#593E1A] text-white hover:bg-[#4a3416] cursor-pointer"
                      : "bg-gray-200 text-gray-400 border border-gray-300 cursor-not-allowed"
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>确认添加并加入列表</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== 如何获取微信群唯一 ID 指引弹窗 ===================== */}
      {isGuideModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-[#FAF8F3] to-white border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center shadow-3xs">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">
                  如何获取微信群唯一 ID？
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(false)}
                className="w-7 h-7 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 flex flex-col gap-4 text-xs leading-relaxed text-gray-700 max-h-[70vh] overflow-y-auto">
              <div className="bg-[#FAF8F3] p-3.5 rounded-xl border border-[#EAE4D6] flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-[#593E1A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-gray-900 mb-1">
                    微信群专属认证通道说明
                  </div>
                  <div className="text-gray-600 text-[11.5px]">
                    因微信外部群推送涉及专属企业认证与合规下发通道，每个微信推送群均拥有唯一的专属识别 ID（形如：<span className="font-mono text-[#593E1A]">wx_grp_xxxx</span>）。
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#593E1A] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    1
                  </div>
                  <div>
                    <strong className="text-gray-900 block mb-0.5">联系您的专属客户经理</strong>
                    <span className="text-gray-500 text-[11.5px]">
                      向您的专属商务或客户经理提交需要配置接收舆情预警推送的微信群信息与机构凭证。
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#593E1A] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    2
                  </div>
                  <div>
                    <strong className="text-gray-900 block mb-0.5">完成企业资质审核与白名单开通</strong>
                    <span className="text-gray-500 text-[11.5px]">
                      运营后台完成安全审计核验后，将为该目标微信群生成官方下发通道及唯一接入 ID。
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#593E1A] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    3
                  </div>
                  <div>
                    <strong className="text-gray-900 block mb-0.5">获取唯一 ID 并填入系统发送校验码</strong>
                    <span className="text-gray-500 text-[11.5px]">
                      获取唯一 ID 后在此处输入，点击【发送校验码】，系统将自动向群内下发 4 位连通性校验码。
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#593E1A] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    4
                  </div>
                  <div>
                    <strong className="text-gray-900 block mb-0.5">填入校验码完成绑定</strong>
                    <span className="text-gray-500 text-[11.5px]">
                      输入 4 位校验码验证成功后，即可将微信群加入本机构群列表并自由勾选推送。
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 bg-gray-50 border-t border-[#E2DCCE] flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-[#593E1A] hover:bg-[#4a3416] transition cursor-pointer"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
