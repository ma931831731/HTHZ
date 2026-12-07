import React, { useState, useMemo } from "react";
import {
  Mail,
  CheckCircle2,
  AlertCircle,
  Clock,
  CheckSquare,
  Square,
  Search,
  Send,
  X,
  Plus,
  RefreshCw,
  Info,
  Check,
  Inbox,
  AtSign,
  User,
  KeyRound,
} from "lucide-react";

import { InlineTemplateBadgeSwitcher } from "./PushTemplateInlineSwitcher";
import { PushTemplate, PUSH_TEMPLATES } from "./PushTemplateModal";

export interface VerifiedEmail {
  id: string;
  email: string;
  recipientName: string;
  department?: string;
  status: "verified" | "unverified";
  isCustomAdded?: boolean;
}

export const INITIAL_VERIFIED_EMAILS: VerifiedEmail[] = [
  {
    id: "email-1",
    email: "yuqing_duty@organization.gov.cn",
    recipientName: "网信总值班室",
    department: "网信综合值班处",
    status: "verified",
  },
  {
    id: "email-2",
    email: "yjcz_leader@organization.gov.cn",
    recipientName: "应急处置专项领导组",
    department: "网络舆情应急处置专班",
    status: "verified",
  },
  {
    id: "email-3",
    email: "propaganda_press@organization.gov.cn",
    recipientName: "新闻宣传外联处",
    department: "宣传与融媒体中心",
    status: "verified",
  },
];

interface EmailPushConfigProps {
  selectedEmailIds: string[];
  onToggleEmail: (emailId: string) => void;
  onSelectAllEmails: (emailIds: string[], select: boolean) => void;
  emailsList?: VerifiedEmail[];
  emailList?: VerifiedEmail[];
  onAddEmail?: (newEmail: VerifiedEmail) => void;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
  globalTemplate?: PushTemplate;
  itemTemplateOverrides?: Record<string, PushTemplate>;
  onSetItemTemplate?: (itemId: string, template: PushTemplate | null) => void;
}

export const EmailPushConfig: React.FC<EmailPushConfigProps> = ({
  selectedEmailIds,
  onToggleEmail,
  onSelectAllEmails,
  emailsList: propEmailsList,
  emailList,
  onAddEmail,
  showToast,
  globalTemplate = PUSH_TEMPLATES[0],
  itemTemplateOverrides = {},
  onSetItemTemplate,
}) => {
  const emailsList = propEmailsList || emailList || INITIAL_VERIFIED_EMAILS;
  const [emails, setEmails] = useState<VerifiedEmail[]>(emailsList);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Add Email Modal states
  const [isAddEmailModalOpen, setIsAddEmailModalOpen] = useState<boolean>(false);
  const [inputEmail, setInputEmail] = useState<string>("");
  const [inputRecipientName, setInputRecipientName] = useState<string>("");
  const [emailInputError, setEmailInputError] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isCodeSent, setIsCodeSent] = useState<boolean>(false);
  const [mockSentCode, setMockSentCode] = useState<string>("4826");
  const [inputCode, setInputCode] = useState<string>("");
  const [isCodeVerified, setIsCodeVerified] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string>("");

  const filteredEmails = useMemo(() => {
    if (!searchQuery.trim()) return emails;
    const q = searchQuery.toLowerCase().trim();
    return emails.filter(
      (item) =>
        item.email.toLowerCase().includes(q) ||
        item.recipientName.toLowerCase().includes(q)
    );
  }, [emails, searchQuery]);

  const verifiedEmails = emails.filter((e) => e.status === "verified");
  const isAllVerifiedSelected =
    verifiedEmails.length > 0 &&
    verifiedEmails.every((e) => selectedEmailIds.includes(e.id));

  // Email format validator
  const validateEmailFormat = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Open modal
  const handleOpenAddEmailModal = () => {
    setInputEmail("");
    setInputRecipientName("");
    setEmailInputError("");
    setIsCodeSent(false);
    setInputCode("");
    setIsCodeVerified(false);
    setVerifyError("");
    setIsAddEmailModalOpen(true);
  };

  // Send Verification Email
  const handleSendVerificationEmail = () => {
    const trimmed = inputEmail.trim();
    if (!trimmed) {
      setEmailInputError("请输入用于接收舆情推送的电子邮箱地址");
      if (showToast) showToast("请输入电子邮箱地址", "error");
      return;
    }

    if (!validateEmailFormat(trimmed)) {
      setEmailInputError("请输入合法的电子邮件格式（如: user@organization.gov.cn）");
      if (showToast) showToast("电子邮件格式不正确", "error");
      return;
    }

    // Check if email already exists
    if (emails.some((e) => e.email.toLowerCase() === trimmed.toLowerCase())) {
      setEmailInputError("该电子邮箱地址已在配置列表中，请直接勾选使用");
      if (showToast) showToast("该电子邮箱已存在，请直接勾选", "error");
      return;
    }

    setIsSending(true);
    setEmailInputError("");

    setTimeout(() => {
      setIsSending(false);
      setIsCodeSent(true);
      const generatedCode = String(Math.floor(1000 + Math.random() * 9000));
      setMockSentCode(generatedCode);
      setInputCode("");
      setIsCodeVerified(false);
      setVerifyError("");

      if (showToast) {
        showToast("已向电子邮箱下发 4 位校验码，请查看并在下方填入", "success");
      }
    }, 500);
  };

  // Check code
  const handleCheckCode = (codeToCheck: string) => {
    setInputCode(codeToCheck);
    setVerifyError("");

    if (codeToCheck.length === 4) {
      if (codeToCheck === mockSentCode || codeToCheck === "8888" || codeToCheck === "6688") {
        setIsCodeVerified(true);
        setVerifyError("");
      } else {
        setIsCodeVerified(false);
        setVerifyError("验证码错误或已失效，请核对邮箱收件箱或垃圾箱后重试");
      }
    } else {
      setIsCodeVerified(false);
    }
  };

  // Save and add new email
  const handleSaveAndAddEmail = () => {
    if (!isCodeVerified) return;

    const trimmedEmail = inputEmail.trim();
    const finalRecipient = inputRecipientName.trim() || trimmedEmail.split("@")[0];

    const newEmailItem: VerifiedEmail = {
      id: `email-custom-${Date.now()}`,
      email: trimmedEmail,
      recipientName: finalRecipient,
      status: "verified",
      isCustomAdded: true,
    };

    setEmails((prev) => [newEmailItem, ...prev]);
    if (onAddEmail) {
      onAddEmail(newEmailItem);
    }
    if (!selectedEmailIds.includes(newEmailItem.id)) {
      onToggleEmail(newEmailItem.id);
    }

    setIsAddEmailModalOpen(false);
    if (showToast) {
      showToast(`电子邮箱「${newEmailItem.email}」已通过校验并成功加入推送列表！`, "success");
    }
  };

  return (
    <div className="flex flex-col">
      {/* 1. 业务场景与推送限制 Banner */}
      <div className="pb-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-amber-50 text-[#593E1A] shrink-0 border border-amber-200">
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xs text-gray-700 leading-relaxed">
            <strong className="text-[#593E1A]">业务场景与邮件频次：</strong>
            <span>支持向经安全校验的企业/机关电子邮箱投递 HTML 格式舆情快报与研判通报（每分钟上限 </span>
            <strong className="text-amber-700 font-bold">20 封</strong>
            <span>），便于归档留存与正式呈报。</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 px-3 py-1 rounded-lg border border-gray-200">
          <Info className="w-3.5 h-3.5 text-[#593E1A]" />
          <span>需完成邮箱安全验证后方可推送</span>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 2. 新增电子邮箱配置操作栏 */}
      <div className="py-3 bg-white flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#593E1A] text-white shadow-3xs shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[13.5px] font-bold text-gray-900">
              新增电子邮箱配置
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              支持绑定多个收件电子邮箱，点击【添加电子邮箱】并通过 4 位安全验证码校验后即可自动加入列表
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            id="btn-add-email-config"
            onClick={handleOpenAddEmailModal}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-[#593E1A] text-white hover:bg-[#4a3416] transition flex items-center gap-1.5 shadow-3xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>添加电子邮箱</span>
          </button>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 3. 已验证的接收电子邮箱列表 */}
      <div className="bg-white overflow-hidden flex flex-col pt-2">
        <div className="pb-3.5 bg-white flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="p-1 rounded-md bg-[#593E1A] text-white">
              <Inbox className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-xs font-bold text-gray-900">
                已验证的电子邮箱列表
              </span>
              <span className="text-[11px] text-gray-500 ml-2">
                （共 {emails.length} 个邮箱，当前已勾选{" "}
                <strong className="text-[#593E1A]">
                  {selectedEmailIds.length}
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
                placeholder="搜索邮箱 / 收件人备注..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#DCD5C9] rounded-lg w-48 focus:w-60 transition-all outline-none focus:border-[#593E1A]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const verifiedIds = verifiedEmails.map((e) => e.id);
                onSelectAllEmails(verifiedIds, !isAllVerifiedSelected);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                isAllVerifiedSelected
                  ? "bg-[#593E1A] text-white border-[#593E1A]"
                  : "bg-white text-gray-700 border-[#DCD5C9] hover:bg-gray-50"
              }`}
            >
              {isAllVerifiedSelected ? (
                <CheckSquare className="w-3.5 h-3.5" />
              ) : (
                <Square className="w-3.5 h-3.5 text-gray-400" />
              )}
              <span>全选已验证邮箱</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50/70 text-gray-600 font-bold border-y border-[#EAE4D6]">
                <th className="py-3 px-4 w-12 text-center">选择</th>
                <th className="py-3 px-4">电子邮箱地址</th>
                <th className="py-3 px-4">收件人备注</th>
                <th className="py-3 px-4 text-center w-48">绑定的推送模板</th>
                <th className="py-3 px-4 text-center">安全验证状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredEmails.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-400">
                    未检索到符合条件的电子邮箱
                  </td>
                </tr>
              ) : (
                filteredEmails.map((item) => {
                  const isSelected = selectedEmailIds.includes(item.id);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => onToggleEmail(item.id)}
                      className={`transition cursor-pointer ${
                        isSelected
                          ? "bg-[#FAF8F3] hover:bg-[#F5F0E6]"
                          : "hover:bg-gray-50/80 text-gray-700"
                      }`}
                    >
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onToggleEmail(item.id)}
                          className={`w-4 h-4 rounded-xs border flex items-center justify-center transition cursor-pointer ${
                            isSelected
                              ? "bg-[#593E1A] border-[#593E1A] text-white"
                              : "border-gray-300 bg-white hover:border-gray-400"
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                      </td>

                      <td className="py-3 px-4 font-mono font-medium text-gray-900">
                        <div className="flex items-center gap-2">
                          <span>{item.email}</span>
                          {item.isCustomAdded && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                              新验证
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 收件人备注：只显示粗体文字部分 */}
                      <td className="py-3 px-4 text-gray-800 font-bold">
                        <span>{item.recipientName}</span>
                      </td>

                      {/* Inline Template Badge / Switcher Column */}
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        {isSelected ? (
                          <InlineTemplateBadgeSwitcher
                            currentTemplate={itemTemplateOverrides[item.id] || globalTemplate}
                            globalTemplate={globalTemplate}
                            itemCustomTemplate={itemTemplateOverrides[item.id] || null}
                            onSelectTemplate={(tpl) => {
                              if (onSetItemTemplate) onSetItemTemplate(item.id, tpl);
                            }}
                            itemName={item.recipientName || item.email}
                            showToast={showToast}
                            compact
                          />
                        ) : (
                          <span className="text-gray-400 text-[11px]">未勾选</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center justify-center gap-1 w-[130px] py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-3xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>已完成邮件验证</span>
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

      {/* ===================== 添加电子邮箱弹窗 (max-w-3xl) ===================== */}
      {isAddEmailModalOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-xl w-full max-w-3xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4.5 bg-gradient-to-r from-[#FAF8F3] to-white border-b border-[#E2DCCE] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#593E1A] text-white flex items-center justify-center shadow-3xs">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    添加接收电子邮箱
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    填写电子邮箱地址与收件人备注，发送并输入 4 位安全验证码完成验证后直接加入列表
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAddEmailModalOpen(false)}
                className="w-7 h-7 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col gap-5 max-h-[75vh] overflow-y-auto">
              {/* Field 1: 电子邮箱地址 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                  <span>电子邮箱地址</span>
                  <span className="text-rose-500 font-bold">*</span>
                </label>

                <div className="flex items-center gap-2">
                  <div className="flex-1 relative">
                    <input
                      type="email"
                      value={inputEmail}
                      onChange={(e) => {
                        setInputEmail(e.target.value);
                        if (emailInputError) setEmailInputError("");
                      }}
                      placeholder="请输入接收电子邮箱 (例如: duty_officer@gov.cn)"
                      className={`w-full pl-8 pr-3 py-2.5 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 font-mono shadow-3xs transition ${
                        emailInputError
                          ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
                          : "border-[#E2DCCE] focus:ring-[#593E1A]/20 focus:border-[#593E1A]"
                      }`}
                    />
                    <AtSign className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
                  </div>

                  <button
                    type="button"
                    disabled={isSending || !inputEmail.trim()}
                    onClick={handleSendVerificationEmail}
                    className={`px-4 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-3xs ${
                      isSending || !inputEmail.trim()
                        ? "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                        : "bg-[#593E1A] text-white hover:bg-[#4a3416] cursor-pointer"
                    }`}
                  >
                    {isSending ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{isCodeSent ? "重新发送" : "发送校验邮件"}</span>
                  </button>
                </div>

                {emailInputError && (
                  <div className="text-xs text-rose-600 flex items-center gap-1 mt-0.5 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{emailInputError}</span>
                  </div>
                )}
              </div>

              {/* Field 2: 收件人备注 (选填) */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                    <span>收件人备注</span>
                    <span className="text-gray-400 font-normal">（选填）</span>
                  </label>
                  <span className="text-[11px] text-gray-400">
                    例如：网信值班专员、应急研判处
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={inputRecipientName}
                    onChange={(e) => setInputRecipientName(e.target.value)}
                    placeholder="请输入收件人或部门备注信息"
                    className="w-full pl-8 pr-3 py-2.5 text-xs rounded-lg border border-[#E2DCCE] bg-white focus:outline-none focus:ring-2 focus:ring-[#593E1A]/20 focus:border-[#593E1A] shadow-3xs"
                  />
                  <User className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
                </div>
              </div>

              {/* Step 2: 校验码输入区域 (发送后展示) */}
              {isCodeSent && (
                <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#EAE4D6] flex flex-col gap-3.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                      目标邮箱已接收到验证码：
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
                        <span>邮箱安全验证通过！已确认具备接收推送权限：</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 bg-white/90 p-3 rounded-lg border border-emerald-100 text-gray-700">
                        <div>邮箱地址：<strong className="font-mono text-gray-900">{inputEmail.trim()}</strong></div>
                        <div>收件人备注：<strong className="text-[#593E1A]">{inputRecipientName.trim() || inputEmail.trim().split("@")[0]}</strong></div>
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
                    <Check className="w-3.5 h-3.5" /> 校验已通过，点击右侧确认即可加入邮箱列表
                  </span>
                ) : (
                  <span>需完成 4 位数字校验码验证方可添加</span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddEmailModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-200 border border-gray-300 transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={!isCodeVerified}
                  onClick={handleSaveAndAddEmail}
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
    </div>
  );
};
