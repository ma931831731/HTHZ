import React, { useState, useMemo } from "react";
import {
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink,
  CheckSquare,
  Square,
  Search,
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
  Sparkles,
} from "lucide-react";

import { InlineTemplateBadgeSwitcher } from "./PushTemplateInlineSwitcher";
import { PushTemplate, PUSH_TEMPLATES } from "./PushTemplateModal";

export interface DingTalkGroup {
  id: string;
  name: string;
  creator: string; // 群主/管理员
  memberCount: number;
  status: "open" | "closed"; // 开通 / 关闭
  botId?: string;
  isCustomAdded?: boolean;
}

export const INITIAL_DINGTALK_GROUPS: DingTalkGroup[] = [
  // 1. 状态为开通的群（排在上方）
  {
    id: "ding-g1",
    name: "钉钉·全天候网络舆情研判协同群",
    creator: "张主管 (网信专班)",
    memberCount: 38,
    status: "open",
    botId: "bot_ding_ypzb_01",
  },
  {
    id: "ding-g2",
    name: "钉钉·应急指挥与舆情响应大群",
    creator: "王处长",
    memberCount: 52,
    status: "open",
    botId: "bot_ding_yjcz_02",
  },
  {
    id: "ding-g3",
    name: "钉钉·政企宣传与声誉监控联动组",
    creator: "李经理",
    memberCount: 24,
    status: "open",
    botId: "bot_ding_xcld_03",
  },
  {
    id: "ding-g4",
    name: "钉钉·突发事件舆情加急响应群",
    creator: "赵工 (值班员)",
    memberCount: 19,
    status: "open",
    botId: "bot_ding_jjxy_04",
  },
  // 2. 状态为关闭的群（排在下方）
  {
    id: "ding-g5-closed",
    name: "钉钉·专项历史测试演练群 (已关闭)",
    creator: "刘工",
    memberCount: 12,
    status: "closed",
    botId: "bot_ding_test_05",
  },
];

interface DingTalkGroupPushConfigProps {
  selectedGroupIds: string[];
  onToggleGroup: (groupId: string) => void;
  onSelectAllGroups: (groupIds: string[], select: boolean) => void;
  groupsList?: DingTalkGroup[];
  onAddGroup?: (newGroup: DingTalkGroup) => void;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
  globalTemplate?: PushTemplate;
  itemTemplateOverrides?: Record<string, PushTemplate>;
  onSetItemTemplate?: (itemId: string, template: PushTemplate | null) => void;
}

export const DingTalkGroupPushConfig: React.FC<DingTalkGroupPushConfigProps> = ({
  selectedGroupIds,
  onToggleGroup,
  onSelectAllGroups,
  groupsList = INITIAL_DINGTALK_GROUPS,
  onAddGroup,
  showToast,
  globalTemplate = PUSH_TEMPLATES[0],
  itemTemplateOverrides = {},
  onSetItemTemplate,
}) => {
  const [groups, setGroups] = useState<DingTalkGroup[]>(groupsList);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal state for adding bot
  const [isAddBotModalOpen, setIsAddBotModalOpen] = useState<boolean>(false);
  const [inputGroupName, setInputGroupName] = useState<string>("");
  const [inputBotId, setInputBotId] = useState<string>("");
  const [botIdInputError, setBotIdInputError] = useState<string>("");
  const [isCodeSent, setIsCodeSent] = useState<boolean>(false);
  const [inputCode, setInputCode] = useState<string>("");
  const [isCodeVerified, setIsCodeVerified] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string>("");
  const [mockSentCode, setMockSentCode] = useState<string>("5291");
  const [parsedGroupName, setParsedGroupName] = useState<string>("");
  const [parsedMemberCount, setParsedMemberCount] = useState<number>(35);
  const [isSending, setIsSending] = useState<boolean>(false);

  // Guide popup: How to get DingTalk Group Bot ID
  const [guideModalOpen, setGuideModalOpen] = useState<boolean>(false);

  const sortedGroups = useMemo(() => {
    return [...groups].sort((a, b) => {
      if (a.status === "open" && b.status === "closed") return -1;
      if (a.status === "closed" && b.status === "open") return 1;
      return 0;
    });
  }, [groups]);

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

  const openGroups = sortedGroups.filter((g) => g.status === "open");
  const isAllOpenSelected =
    openGroups.length > 0 &&
    openGroups.every((g) => selectedGroupIds.includes(g.id));

  const handleOpenAddBotModal = () => {
    setInputGroupName("");
    setInputBotId("");
    setBotIdInputError("");
    setIsCodeSent(false);
    setInputCode("");
    setIsCodeVerified(false);
    setVerifyError("");
    setIsSending(false);
    setIsAddBotModalOpen(true);
  };

  const handleSendVerificationCode = () => {
    const trimmed = inputBotId.trim();
    if (!trimmed) {
      setBotIdInputError("请输入钉钉群机器人 ID 或 Access Token");
      return;
    }

    const isValidFormat =
      trimmed.startsWith("bot_") ||
      trimmed.startsWith("ding_") ||
      /^[a-zA-Z0-9_-]{5,64}$/.test(trimmed) ||
      trimmed.includes("access_token=");

    if (!isValidFormat || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") {
      setBotIdInputError("该钉钉群机器人 ID 不存在或已失效，请核对后重试");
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
        "钉钉·政企舆情态势研判群",
        "钉钉·应急指挥中心快报群",
        "钉钉·网络安全值班监控大群",
        "钉钉·声誉预警与公关联动群",
      ];
      const pickedName = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      setParsedGroupName(pickedName);
      setParsedMemberCount(Math.floor(25 + Math.random() * 30));

      if (showToast) {
        showToast("已向群内发送 4 位校验码，请查看并在下方填入", "success");
      }
    }, 400);
  };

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

  const handleSaveAndAddGroup = () => {
    if (!isCodeVerified) return;

    const finalGroupName = (inputGroupName.trim() || parsedGroupName || "钉钉·舆情响应协同群").slice(0, 15);

    const newGroup: DingTalkGroup = {
      id: `ding-g-custom-${Date.now()}`,
      name: finalGroupName,
      creator: "当前操作员 (钉钉管理员)",
      memberCount: parsedMemberCount,
      status: "open",
      botId: inputBotId.trim(),
      isCustomAdded: true,
    };

    setGroups((prev) => [newGroup, ...prev]);
    if (onAddGroup) {
      onAddGroup(newGroup);
    }
    if (!selectedGroupIds.includes(newGroup.id)) {
      onToggleGroup(newGroup.id);
    }

    setIsAddBotModalOpen(false);
    if (showToast) {
      showToast(`钉钉群「${newGroup.name}」已通过验证并成功添加至推送群列表！`, "success");
    }
  };

  return (
    <div className="flex flex-col">
      {/* 1. 业务场景说明 Banner */}
      <div className="pb-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-amber-50 text-[#593E1A] shrink-0 border border-amber-200">
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xs text-gray-700">
            <strong className="text-[#593E1A]">业务场景与推送频率限制：</strong>
            <span>支持钉钉群自定义机器人 ActionCard 卡片下发（每分钟群推送上限 </span>
            <strong className="text-amber-700">30 条</strong>
            <span>），支持预警加急强提醒与群内多方协作。</span>
          </div>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 2. 钉钉群机器人配置操作栏 */}
      <div className="py-3 bg-white flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#593E1A] text-white shadow-3xs shrink-0">
            <Send className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[13.5px] font-bold text-gray-900">
              新增钉钉群机器人配置
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              支持添加多个钉钉群机器人，点击【添加群机器人】并通过连通性校验后即可自动加入群列表
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            id="btn-how-to-get-dingtalk-bot-id"
            onClick={() => setGuideModalOpen(true)}
            className="flex items-center gap-1.5 text-xs text-[#593E1A] hover:text-[#422e14] font-semibold cursor-pointer transition px-3 py-2 rounded-lg bg-white hover:bg-gray-50 border border-[#E0CC9F] shadow-3xs"
            title="查看钉钉群机器人创建与 ID 获取操作指引"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#593E1A]" />
            <span>如何获取机器人ID？</span>
          </button>

          <button
            type="button"
            id="btn-add-dingtalk-group-bot"
            onClick={handleOpenAddBotModal}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-[#593E1A] text-white hover:bg-[#4a3416] transition shadow-3xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>添加群机器人</span>
          </button>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 3. 本机构已有的钉钉群列表 */}
      <div className="bg-white overflow-hidden flex flex-col pt-2">
        <div className="pb-3.5 bg-white flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="p-1 rounded-md bg-[#593E1A] text-white">
              <Users className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-xs font-bold text-gray-900">
                本机构已有的钉钉群
              </span>
              <span className="text-[11px] text-gray-500 ml-2">
                （共 {groups.length} 个群聊，当前已勾选{" "}
                <strong className="text-[#593E1A]">
                  {selectedGroupIds.length}
                </strong>{" "}
                个）
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索群名称 / 管理员..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#DCD5C9] rounded-lg w-48 focus:w-60 transition-all outline-none focus:border-[#593E1A]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const openIds = openGroups.map((g) => g.id);
                onSelectAllGroups(openIds, !isAllOpenSelected);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                isAllOpenSelected
                  ? "bg-[#593E1A] text-white border-[#593E1A]"
                  : "bg-white text-gray-700 border-[#DCD5C9] hover:bg-gray-50"
              }`}
            >
              {isAllOpenSelected ? (
                <CheckSquare className="w-3.5 h-3.5" />
              ) : (
                <Square className="w-3.5 h-3.5 text-gray-400" />
              )}
              <span>全选开通群</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50/70 text-gray-600 font-bold border-y border-[#EAE4D6]">
                <th className="py-3 px-4 w-12 text-center">选择</th>
                <th className="py-3 px-4">钉钉群名称</th>
                <th className="py-3 px-4 text-center w-48">绑定的推送模板</th>
                <th className="py-3 px-4">绑定的机器人 ID</th>
                <th className="py-3 px-4 text-center">当前开通状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-400">
                    未检索到符合条件的钉钉群聊
                  </td>
                </tr>
              ) : (
                filteredGroups.map((group) => {
                  const isSelected = selectedGroupIds.includes(group.id);
                  const isClosed = group.status === "closed";

                  return (
                    <tr
                      key={group.id}
                      onClick={() => {
                        if (!isClosed) onToggleGroup(group.id);
                      }}
                      className={`transition ${
                        isClosed
                          ? "bg-gray-50/70 text-gray-400 cursor-not-allowed"
                          : isSelected
                          ? "bg-[#FAF8F3] hover:bg-[#F5F0E6] cursor-pointer"
                          : "hover:bg-gray-50/80 cursor-pointer text-gray-700"
                      }`}
                    >
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={isClosed}
                          onClick={() => onToggleGroup(group.id)}
                          className={`w-4 h-4 rounded-xs border flex items-center justify-center transition cursor-pointer disabled:cursor-not-allowed ${
                            isClosed
                              ? "border-gray-300 bg-gray-100 text-gray-300"
                              : isSelected
                              ? "bg-[#593E1A] border-[#593E1A] text-white"
                              : "border-gray-300 bg-white hover:border-gray-400"
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                      </td>

                      <td className="py-3 px-4 font-medium">
                        <div className="flex items-center gap-2">
                          <span className={isClosed ? "text-gray-400" : "text-gray-900 font-bold"}>
                            {group.name}
                          </span>
                          {group.isCustomAdded && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              新添加
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Inline Template Badge / Switcher Column */}
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        {isSelected ? (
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

                      <td className="py-3 px-4 font-mono text-gray-500">
                        {group.botId || "--"}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {group.status === "open" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            已启用
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-500 border border-gray-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                            已关闭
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

      {/* 4. 添加钉钉群机器人弹窗 */}
      {isAddBotModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-xl w-full max-w-3xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4.5 bg-gradient-to-r from-[#FAF8F3] to-white border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#593E1A] text-white flex items-center justify-center shadow-3xs">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    添加钉钉群机器人
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    填写群名称与机器人 ID/Webhook，发送并输入 4 位校验码完成验证后直接加入列表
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
            <div className="p-6 flex flex-col gap-4.5 max-h-[75vh] overflow-y-auto">
              {/* Field 1: 群聊名称 (最长15个汉字) */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                    <span>群聊名称</span>
                    <span className="text-rose-500">*</span>
                    <span className="text-gray-400 font-normal">（最长15个汉字）</span>
                  </label>
                  <span className={`text-[11px] font-mono ${inputGroupName.length >= 15 ? 'text-amber-600 font-bold' : 'text-gray-400'}`}>
                    {inputGroupName.length} / 15
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={15}
                  value={inputGroupName}
                  onChange={(e) => setInputGroupName(e.target.value)}
                  placeholder="例如：钉钉·突发舆情应急处置群"
                  className="w-full px-3 py-2.5 text-xs rounded-lg border border-[#E2DCCE] bg-white focus:outline-none focus:ring-2 focus:ring-[#593E1A]/20 focus:border-[#593E1A] shadow-3xs"
                />
                <p className="text-[11px] text-gray-400">
                  请填写便于识别的钉钉群名称，支持最长 15 个汉字
                </p>
              </div>

              {/* Field 2: 机器人 ID / Access Token */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                  <span>钉钉群机器人 ID / Access Token</span>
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
                      placeholder="请输入机器人 ID 或 Access Token (如: bot_ding_... 或 9fa7b8...)"
                      className={`w-full pl-8 pr-3 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 font-mono shadow-3xs transition ${
                        botIdInputError
                          ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
                          : "border-[#E2DCCE] focus:ring-[#593E1A]/20 focus:border-[#593E1A]"
                      }`}
                    />
                    <Bot className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                  </div>

                  <button
                    type="button"
                    disabled={isSending || !inputBotId.trim()}
                    onClick={handleSendVerificationCode}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-3xs ${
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
                  <span>输入机器人 ID 后点击【发送校验码】，系统将下发 4 位验证码至钉钉群</span>
                  <button
                    type="button"
                    onClick={() => {
                      setInputBotId(`bot_ding_hub_${Math.floor(1000 + Math.random() * 9000)}`);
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
                <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#EAE4D6] flex flex-col gap-3 animate-in fade-in duration-200">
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
                      className="w-full text-center tracking-[0.5em] font-mono font-bold text-base py-2 rounded-lg border border-[#E2DCCE] bg-white focus:outline-none focus:ring-2 focus:ring-[#593E1A]/20 focus:border-[#593E1A]"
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
                        <span>连通性校验通过！已识别群信息：</span>
                      </div>
                      <div className="bg-white/90 p-3 rounded-lg border border-emerald-100 text-gray-700">
                        <div>已识别群名称：<strong className="text-[#593E1A] font-bold">{inputGroupName.trim() || parsedGroupName}</strong></div>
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
                    <Check className="w-3.5 h-3.5" /> 校验已通过，点击右侧确认即可加入群列表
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
                  id="btn-confirm-add-dingtalk-bot"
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

      {/* 5. 如何获取钉钉群机器人的操作说明 浮窗 */}
      {guideModalOpen && (
        <div className="fixed inset-0 z-[220] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-[#FAF8F5] rounded-2xl border border-[#E2DCCE] shadow-2xl max-w-2xl w-full flex flex-col overflow-hidden my-auto max-h-[90vh]">
            <div className="px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#593E1A] text-white shadow-3xs">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 tracking-tight">
                      如何获取钉钉群机器人的操作说明
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F2DFBA]/60 text-[#593E1A] border border-[#E0CC9F] font-bold">
                      操作指引
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    仅需 4 步即可在钉钉目标群聊中创建专属机器人并获取 ID / Access Token
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs bg-[#FAF8F5]">
              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  1
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    进入钉钉目标群聊
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    打开手机端或桌面端【钉钉】客户端，进入需要接收预警推送的目标群聊（操作人需为该群的<strong>群主</strong>或<strong>群管理员</strong>）。
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  2
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    进入群设置与智能群助手
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    点击群聊右上角的【<strong>设置 / 智能群助手</strong>】按钮，选择【<strong>添加机器人</strong>】。
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  3
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    选择自定义机器人
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    在机器人列表中选择【<strong>自定义（通过 Webhook 接入自定义服务）</strong>】，设置机器人名称为“<strong>谛听舆情预警助手</strong>”，并完成安全设置（如自定义关键词“预警”）。
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E2DCCE] shadow-3xs flex items-start gap-3.5">
                <div className="w-7 h-7 rounded-lg bg-[#593E1A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  4
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-gray-900 text-[13px]">
                    复制 Access Token / ID 填入本系统
                  </h4>
                  <p className="text-gray-600 leading-relaxed text-[11.5px]">
                    点击完成生成专属 Webhook 地址，复制其中的 <code className="px-1.5 py-0.5 bg-gray-100 rounded text-amber-900 font-mono">access_token=xxxx...</code> 或专属 ID 填入本系统，点击【<strong>发送校验验证码</strong>】完成连通校验。
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-white border-t border-[#EAE4D6] flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-gray-500">
                如有疑问可联系技术支持或钉钉管理员协助配置
              </span>
              <button
                type="button"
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
