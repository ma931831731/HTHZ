import React, { useState, useMemo } from "react";
import {
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  Download,
  ExternalLink,
  CheckSquare,
  Square,
  Search,
  KeyRound,
  Send,
  X,
  Plus,
  RefreshCw,
  Info,
  Shield,
  Bot,
  Check,
  Building2,
  Trash2,
  Lock,
  HelpCircle,
  BookOpen,
  Copy,
  Sparkles,
  ChevronRight,
  FileText,
} from "lucide-react";
import { InlineTemplateBadgeSwitcher } from "./PushTemplateInlineSwitcher";
import { PushTemplate, PUSH_TEMPLATES } from "./PushTemplateModal";

export interface DdmxGroup {
  id: string;
  name: string;
  creator: string; // 群主
  memberCount: number;
  status: "open" | "closed"; // 开通 / 关闭
  botId?: string;
  isCustomAdded?: boolean;
}

export const INITIAL_DDMX_GROUPS: DdmxGroup[] = [
  // 1. 状态为开通的群（排在上方）
  {
    id: "ddmx-g1",
    name: "全媒体舆情应急处置专班群",
    creator: "王骁",
    memberCount: 28,
    status: "open",
    botId: "bot_ddmx_yjcz_01",
  },
  {
    id: "ddmx-g2",
    name: "网信值班调度核心加密群",
    creator: "李婷",
    memberCount: 16,
    status: "open",
    botId: "bot_ddmx_zbdd_02",
  },
  {
    id: "ddmx-g3",
    name: "网络安全突发事件联合研判群",
    creator: "赵云峰",
    memberCount: 35,
    status: "open",
    botId: "bot_ddmx_ypzb_03",
  },
  {
    id: "ddmx-g4",
    name: "成都市属单位舆情直通加密群",
    creator: "周晓薇",
    memberCount: 42,
    status: "open",
    botId: "bot_ddmx_ztjm_04",
  },
  {
    id: "ddmx-g5-open",
    name: "全媒体安全调度直通群",
    creator: "王骁",
    memberCount: 41,
    status: "open",
    botId: "bot_ddmx_hub_6496",
    isCustomAdded: true,
  },
  {
    id: "ddmx-g6-open",
    name: "重大专项涉密联动调度群",
    creator: "刘志强",
    memberCount: 23,
    status: "open",
    botId: "bot_ddmx_zdxm_07",
  },
  {
    id: "ddmx-g7-open",
    name: "网络舆情值班研判专班",
    creator: "陈思捷",
    memberCount: 18,
    status: "open",
    botId: "bot_ddmx_ypzb_08",
  },

  // 2. 状态为关闭的群（排在下方）
  {
    id: "ddmx-g8-closed",
    name: "重大专项联合指挥2群 (已结项)",
    creator: "张建国",
    memberCount: 19,
    status: "closed",
    botId: "bot_ddmx_history_05",
  },
  {
    id: "ddmx-g9-closed",
    name: "历史演练临时测试群 (已关闭)",
    creator: "刘志强",
    memberCount: 8,
    status: "closed",
    botId: "bot_ddmx_test_06",
  },
];

interface DdmxGroupPushConfigProps {
  selectedGroupIds: string[];
  onToggleGroup: (groupId: string) => void;
  onSelectAllGroups: (groupIds: string[], select: boolean) => void;
  groupsList?: DdmxGroup[];
  onAddGroup?: (newGroup: DdmxGroup) => void;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
  globalTemplate?: PushTemplate;
  itemTemplateOverrides?: Record<string, PushTemplate>;
  onSetItemTemplate?: (itemId: string, template: PushTemplate | null) => void;
}

export const DdmxGroupPushConfig: React.FC<DdmxGroupPushConfigProps> = ({
  selectedGroupIds,
  onToggleGroup,
  onSelectAllGroups,
  groupsList = INITIAL_DDMX_GROUPS,
  onAddGroup,
  showToast,
  globalTemplate = PUSH_TEMPLATES[0],
  itemTemplateOverrides = {},
  onSetItemTemplate,
}) => {
  // Local groups list (allows user to dynamically add new verified bot groups)
  const [groups, setGroups] = useState<DdmxGroup[]>(groupsList);

  // Search keyword inside table
  const [searchQuery, setSearchQuery] = useState<string>("");

  // New Bot Modal State
  const [isAddBotModalOpen, setIsAddBotModalOpen] = useState<boolean>(false);
  const [inputBotId, setInputBotId] = useState<string>("");
  const [botIdInputError, setBotIdInputError] = useState<string>("");
  const [isCodeSent, setIsCodeSent] = useState<boolean>(false);
  const [inputCode, setInputCode] = useState<string>("");
  const [isCodeVerified, setIsCodeVerified] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string>("");
  const [mockSentCode, setMockSentCode] = useState<string>("6829");
  const [parsedGroupName, setParsedGroupName] = useState<string>("");
  const [parsedMemberCount, setParsedMemberCount] = useState<number>(26);
  const [isSending, setIsSending] = useState<boolean>(false);

  // App download popup
  const [downloadModalOpen, setDownloadModalOpen] = useState<boolean>(false);
  // Guide popup: How to get Ddmx Group Bot ID
  const [guideModalOpen, setGuideModalOpen] = useState<boolean>(false);

  // Sort groups: open first, closed last
  const sortedGroups = useMemo(() => {
    return [...groups].sort((a, b) => {
      if (a.status === "open" && b.status === "closed") return -1;
      if (a.status === "closed" && b.status === "open") return 1;
      return 0;
    });
  }, [groups]);

  // Filter by search query
  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return sortedGroups;
    const q = searchQuery.toLowerCase();
    return sortedGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.creator.toLowerCase().includes(q) ||
        (g.botId && g.botId.toLowerCase().includes(q))
    );
  }, [sortedGroups, searchQuery]);

  // Open & closed counts
  const openGroups = sortedGroups.filter((g) => g.status === "open");
  const closedGroups = sortedGroups.filter((g) => g.status === "closed");

  // Check if all selectable (open) groups are selected
  const isAllOpenSelected =
    openGroups.length > 0 &&
    openGroups.every((g) => selectedGroupIds.includes(g.id));

  // Open modal to add bot
  const handleOpenAddBotModal = () => {
    setInputBotId("");
    setBotIdInputError("");
    setIsCodeSent(false);
    setInputCode("");
    setIsCodeVerified(false);
    setVerifyError("");
    setIsSending(false);
    setIsAddBotModalOpen(true);
  };

  // Handle send code verification inside modal
  const handleSendVerificationCode = () => {
    const trimmed = inputBotId.trim();
    if (!trimmed) {
      setBotIdInputError("请输入点点密信群机器人 ID");
      return;
    }

    const isValidFormat =
      (trimmed.startsWith("bot_") && trimmed.length >= 6) ||
      /^[a-zA-Z0-9_-]{5,32}$/.test(trimmed);

    if (!isValidFormat || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") {
      setBotIdInputError("该机器人 ID 不存在或已失效，请检查后重新输入有效的群机器人 ID");
      return;
    }

    setBotIdInputError("");
    setIsSending(true);

    setTimeout(() => {
      setIsSending(false);
      setIsCodeSent(true);
      const generatedCode = String(Math.floor(1000 + Math.random() * 9000));
      setMockSentCode(generatedCode);
      setInputCode("");
      setIsCodeVerified(false);
      setVerifyError("");

      const sampleNames = [
        "点点密信·涉密舆情联合专班群",
        "点点密信·应急处置保密联动群",
        "点点密信·重大舆情研判指挥群",
        "点点密信·全天候应急响应直通群",
      ];
      const randomBase = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      setParsedGroupName(randomBase);
      setParsedMemberCount(Math.floor(15 + Math.random() * 30));

      if (showToast) {
        showToast("已向点点密信群下发 4 位校验码，请查看并在下方填入", "success");
      }
    }, 400);
  };

  // Handle verify 4-digit code
  const handleCheckCode = (codeToCheck: string) => {
    setInputCode(codeToCheck);
    setVerifyError("");

    if (codeToCheck.length === 4) {
      if (codeToCheck === mockSentCode || codeToCheck === "8888") {
        setIsCodeVerified(true);
        setVerifyError("");
      } else {
        setIsCodeVerified(false);
        setVerifyError("校验码无效或已失效，请核对群内测试消息后重新输入");
      }
    } else {
      setIsCodeVerified(false);
    }
  };

  // Handle save and add new verified group bot
  const handleSaveAndAddGroup = () => {
    if (!isCodeVerified) return;

    // Automatically brought out group name from verification
    const finalGroupName = parsedGroupName || "点点密信·涉密舆情联合专班群";

    const newGroup: DdmxGroup = {
      id: `ddmx-g-custom-${Date.now()}`,
      name: finalGroupName,
      creator: "当前操作员 (王骁)",
      memberCount: parsedMemberCount,
      status: "open",
      botId: inputBotId.trim(),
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

    setIsAddBotModalOpen(false);
    if (showToast) {
      showToast(
        `群机器人「${newGroup.name}」已通过验证并成功添加至推送群列表！`,
        "success"
      );
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. 业务场景与推送频率限制与下载提示 Banner (置于标题下方、表格上方) */}
      <div className="bg-[#FAF8F3] border border-[#EAE4D6] rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap shadow-3xs">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-[#EFE9DC] text-[#593E1A] shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xs text-gray-700">
            <strong className="text-[#593E1A]">业务场景与推送频率限制：</strong>
            <span>与点点密信私信个人推送保持一致（每分钟群推送上限 </span>
            <strong className="text-amber-700">30 条</strong>
            <span>），支持涉密专班群应急处置与广播同步。</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDownloadModalOpen(true)}
          className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-[#593E1A] bg-white hover:bg-[#F2DFBA]/40 border border-[#E2DCCE] transition flex items-center gap-1.5 shadow-3xs cursor-pointer group"
        >
          <Download className="w-3.5 h-3.5 text-[#593E1A] group-hover:-translate-y-0.5 transition-transform" />
          <span>【点击这里下载】点点密信 APP</span>
          <ExternalLink className="w-3 h-3 opacity-60" />
        </button>
      </div>

      {/* 2. 点点密信群机器人配置操作栏 */}
      <div className="border border-[#E2DCCE] rounded-xl bg-[#FAF8F3]/60 p-4 shadow-3xs flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#593E1A] text-white shadow-3xs shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[13.5px] font-bold text-gray-900">
              新增点点密信群机器人配置
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              支持添加多个点点密信群机器人，点击【添加机器人】并通过连通性校验后即可自动加入群列表
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            id="btn-how-to-get-bot-id"
            onClick={() => setGuideModalOpen(true)}
            className="flex items-center gap-1.5 text-xs text-[#593E1A] hover:text-[#422e14] font-semibold cursor-pointer transition px-3 py-2 rounded-lg bg-white hover:bg-[#F2DFBA]/40 border border-[#E0CC9F] shadow-3xs"
            title="查看点点密信群机器人创建与 ID 获取操作指引"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#593E1A]" />
            <span>如何获取机器人ID？</span>
          </button>

          <button
            type="button"
            id="btn-add-ddmx-group-bot"
            onClick={handleOpenAddBotModal}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-[#593E1A] text-white hover:bg-[#4a3416] transition shadow-3xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>添加群机器人</span>
          </button>
        </div>
      </div>

      {/* 3. 选择已存在密信群列表 (放置在下方) */}
      <div className="border border-[#E2DCCE] rounded-xl bg-white shadow-3xs overflow-hidden">
        {/* Table Header Row */}
        <div className="px-4 py-3 bg-[#FAF8F3]/80 border-b border-[#E2DCCE] flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-2 h-2 rounded-full bg-[#593E1A]"></div>
            <h3 className="text-[13.5px] font-bold text-gray-900">
              选择已存在密信群列表
            </h3>
          </div>

          {/* Right Controls: Search */}
          <div className="flex items-center gap-3">
            {/* Quick search */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索群名称 / 群主..."
                className="w-48 pl-7 pr-2.5 py-1 text-xs rounded-md border border-[#E2DCCE] bg-white focus:outline-none focus:ring-1 focus:ring-[#593E1A] focus:border-[#593E1A]"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-2" />
            </div>
          </div>
        </div>

        {/* Table Head & Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2DCCE] bg-gray-50/70 text-gray-500">
                <th className="py-2.5 px-3 w-10 text-center font-medium">选择</th>
                <th className="py-2.5 px-3 font-medium">群名称</th>
                <th className="py-2.5 px-3 font-medium">群主</th>
                <th className="py-2.5 px-3 font-medium text-center">群当前人数</th>
                <th className="py-2.5 px-3 font-medium text-center">推送模板</th>
                <th className="py-2.5 px-3 font-medium">机器人 ID / 标识</th>
                <th className="py-2.5 px-3 font-medium text-right pr-4">群状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    未检索到匹配的密信群
                  </td>
                </tr>
              ) : (
                filteredGroups.map((group) => {
                  const isOpen = group.status === "open";
                  const isChecked = isOpen && selectedGroupIds.includes(group.id);

                  if (isOpen) {
                    return (
                      <tr
                        key={group.id}
                        onClick={() => onToggleGroup(group.id)}
                        className={`hover:bg-[#FAF8F3]/50 transition cursor-pointer ${
                          isChecked ? "bg-[#FAF8F3]/40" : ""
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="w-4 h-4 rounded text-[#593E1A] focus:ring-[#593E1A] accent-[#593E1A] cursor-pointer"
                          />
                        </td>
                        <td className="py-2.5 px-3 font-bold text-gray-900 flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-[#F2DFBA]/40 border border-[#E0CC9F] text-[#593E1A] flex items-center justify-center shrink-0">
                            <Users className="w-3.5 h-3.5" />
                          </div>
                          <span>{group.name}</span>
                          {group.isCustomAdded && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200">
                              新绑定
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-gray-700 font-medium">
                          {group.creator}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200 font-mono text-gray-800 font-semibold">
                            {group.memberCount}
                          </span>
                        </td>
                        {/* Inline Template Badge / Switcher Column */}
                        <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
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
                        <td className="py-2.5 px-3 font-mono text-gray-500 text-[11px]">
                          {group.botId || "—"}
                        </td>
                        <td className="py-2.5 px-3 text-right pr-4">
                          <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-3xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            开通
                          </span>
                        </td>
                      </tr>
                    );
                  }

                  // Closed row: Disabled selection
                  return (
                    <tr
                      key={group.id}
                      onClick={() => {
                        if (showToast) {
                          showToast(
                            `「${group.name}」群状态当前为已关闭，无法选择启用`,
                            "error"
                          );
                        }
                      }}
                      className="bg-gray-50/60 hover:bg-gray-100/60 transition cursor-not-allowed text-gray-400 select-none"
                      title="该群已关闭，不可选择启用"
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          disabled
                          checked={false}
                          readOnly
                          className="w-4 h-4 rounded text-gray-300 border-gray-200 bg-gray-100 cursor-not-allowed opacity-40"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-medium text-gray-500 flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-gray-100 border border-gray-200 text-gray-400 flex items-center justify-center shrink-0">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                        <span className="line-through opacity-75">{group.name}</span>
                      </td>
                      <td className="py-2.5 px-3 text-gray-400">
                        {group.creator}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-gray-100/70 border border-gray-200 text-gray-400 font-mono">
                          {group.memberCount}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-gray-400 text-[11px]">
                        {group.botId || "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right pr-4">
                        <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-medium bg-gray-100 text-gray-500 border border-gray-200">
                          <X className="w-3.5 h-3.5 text-gray-400" />
                          关闭 (不可选)
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================== 添加点点密信群机器人弹窗 ===================== */}
      {isAddBotModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-xl w-full max-w-3xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4.5 bg-gradient-to-r from-[#FAF8F3] to-white border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#593E1A] text-white flex items-center justify-center shadow-3xs">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    添加点点密信群机器人
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    填写点点密信群机器人 ID，发送并输入 4 位校验码完成验证后直接识别群名称并加入列表
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAddBotModalOpen(false)}
                className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col gap-5 max-h-[75vh] overflow-y-auto">
              {/* Field: 机器人 ID */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                  <span>点点密信群机器人 ID</span>
                  <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-stretch gap-2">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={inputBotId}
                      onChange={(e) => {
                        setInputBotId(e.target.value);
                        if (botIdInputError) setBotIdInputError("");
                      }}
                      placeholder="请输入群机器人 ID (例如: bot_ddmx_8a7b9c...)"
                      className={`w-full pl-8 pr-3 py-2.5 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 font-mono shadow-3xs transition ${
                        botIdInputError
                          ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
                          : "border-[#E2DCCE] focus:ring-[#593E1A]/20 focus:border-[#593E1A]"
                      }`}
                    />
                    <KeyRound className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
                  </div>

                  <button
                    type="button"
                    disabled={isSending || !inputBotId.trim()}
                    onClick={handleSendVerificationCode}
                    className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-3xs ${
                      isSending || !inputBotId.trim()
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

                {botIdInputError && (
                  <div className="text-xs text-rose-600 flex items-center gap-1 mt-0.5 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{botIdInputError}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-gray-400 pt-0.5">
                  <span>输入群机器人 ID 后点击【发送校验码】，系统将下发 4 位验证码至该群</span>
                  <button
                    type="button"
                    onClick={() => {
                      setInputBotId(`bot_ddmx_hub_${Math.floor(1000 + Math.random() * 9000)}`);
                      setBotIdInputError("");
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
                      群内模拟收到的验证码：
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

                  {/* 校验通过回显卡片 */}
                  {isCodeVerified && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col gap-2 text-xs animate-in fade-in duration-150">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>连通性校验通过！已自动获取并带出群信息：</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 bg-white/90 p-3 rounded-lg border border-emerald-100 text-gray-700">
                        <div>已识别群名称：<strong className="text-[#593E1A] font-bold">{parsedGroupName}</strong></div>
                        <div>当前群人数：<strong className="text-emerald-700 font-mono font-bold">{parsedMemberCount} 人</strong></div>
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
                  onClick={() => setIsAddBotModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-200 border border-gray-300 transition cursor-pointer"
                >
                  取消
                </button>

                <button
                  type="button"
                  id="btn-confirm-add-ddmx-bot"
                  disabled={!isCodeVerified}
                  onClick={handleSaveAndAddGroup}
                  className={`px-5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-3xs ${
                    isCodeVerified
                      ? "bg-[#593E1A] text-white hover:bg-[#4a3416] cursor-pointer"
                      : "bg-gray-200 text-gray-400 border border-gray-300 cursor-not-allowed opacity-70"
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

      {/* ===================== 下载点点密信 APP 弹窗 ===================== */}
      {downloadModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-xl w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gradient-to-r from-[#FAF8F3] to-white border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#593E1A] text-white flex items-center justify-center shadow-3xs">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    下载点点密信 APP
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    端到端高安全加密移动即时通讯平台
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDownloadModalOpen(false)}
                className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 flex flex-col items-center text-center gap-4">
              <div className="p-3 bg-white rounded-2xl border-2 border-dashed border-[#593E1A]/40 shadow-sm flex flex-col items-center">
                <div className="w-44 h-44 bg-[#FAF8F3] rounded-xl flex items-center justify-center border border-[#E2DCCE] relative overflow-hidden">
                  <img
                    src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https://yuqing.cn/download/ddmx"
                    alt="点点密信下载二维码"
                    className="w-40 h-40 object-contain mix-blend-multiply"
                  />
                </div>
                <span className="text-[11px] text-gray-500 mt-2 font-medium">
                  使用手机微信或浏览器扫码直达下载
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full text-left">
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-gray-900 text-white flex items-center justify-center text-xs font-bold">
                    iOS
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-gray-800">App Store</span>
                    <span className="text-[10px] text-gray-400">搜索「点点密信」</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                    APK
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-gray-800">Android 安卓版</span>
                    <span className="text-[10px] text-gray-400">官方高安全安装包</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[#FAF8F3] border-t border-[#E2DCCE] flex items-center justify-between text-xs text-gray-500">
              <span>支持 iOS 13+ 及 Android 8.0+ 系统</span>
              <button
                type="button"
                onClick={() => setDownloadModalOpen(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#593E1A] text-white hover:bg-[#422e14] transition cursor-pointer"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. 如何获取点点密信群机器人的操作说明 浮窗 */}
      {guideModalOpen && (
        <div
          id="modal-how-to-get-bot-id"
          className="fixed inset-0 z-[220] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto animate-in fade-in duration-200"
        >
          <div className="bg-[#FAF8F5] rounded-2xl border border-[#E2DCCE] shadow-2xl max-w-2xl w-full flex flex-col overflow-hidden my-auto max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#593E1A] text-white shadow-3xs">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 tracking-tight">
                      如何获取点点密信群机器人的操作说明
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F2DFBA]/60 text-[#593E1A] border border-[#E0CC9F] font-bold">
                      操作指引
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    仅需 4 步即可在点点密信目标群聊中创建专属机器人并获取 ID
                  </p>
                </div>
              </div>

              <button
                type="button"
                id="btn-close-bot-guide-top"
                onClick={() => setGuideModalOpen(false)}
                className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center cursor-pointer transition"
                title="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs bg-[#FAF8F5]">
              {/* Step 1 */}
              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  1
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    进入点点密信目标群聊
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    打开手机端或桌面端【点点密信】客户端，进入需要接收预警推送的目标群聊（操作人需为该群的<strong>群主</strong>或<strong>群管理员</strong>）。
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  2
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    进入群设置与群管理
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    点击群聊界面右上角的【<strong>···</strong>】进入【群聊信息】页面，下滑找到并点击【<strong>群管理</strong>】或【<strong>智能助理 / 群机器人</strong>】。
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  3
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    添加自定义群机器人
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    点击【<strong>添加机器人</strong>】按钮，选择【<strong>自定义机器人</strong>】，设置机器人名称（建议命名为“<strong>谛听舆情预警助手</strong>”），点击确认生成。
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  4
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    复制机器人 ID 并填入本系统
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    添加成功后，系统将展示该机器人的专属【<strong>机器人 ID / Webhook 标识符</strong>】（格式形如 <code className="px-1.5 py-0.5 bg-gray-100 rounded text-amber-900 font-mono">bot_ddmx_8a7b9c...</code>）。复制该 ID 粘贴至本系统的「群机器人 ID」输入框中，并点击【<strong>发送校验验证码</strong>】完成联通校验即可。
                  </p>
                </div>
              </div>

              {/* Tips Callout */}
              <div className="p-3.5 rounded-xl bg-[#F2EDE4] border border-[#E2DCCE] space-y-1.5 text-[11.5px] text-gray-700">
                <div className="flex items-center gap-1.5 font-bold text-[#593E1A]">
                  <Sparkles className="w-4 h-4 text-[#593E1A]" />
                  <span>温馨提示与常见问题</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-gray-600 pl-1 leading-relaxed">
                  <li>
                    若在群管理中未找到「机器人」入口，请联系贵单位的点点密信机构超级管理员开通群机器人配置权限。
                  </li>
                  <li>
                    单个群聊支持配置多个不同业务的机器人，本系统支持批量添加并管理多个不同密信群的推送机器人。
                  </li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-white border-t border-[#EAE4D6] flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-gray-500">
                如有疑问可联系技术支持或客户经理协助配置
              </span>
              <button
                type="button"
                id="btn-close-bot-guide-bottom"
                onClick={() => setGuideModalOpen(false)}
                className="px-6 py-2 rounded-lg text-xs font-bold text-white bg-[#593E1A] hover:bg-[#422e14] transition cursor-pointer shadow-xs"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
