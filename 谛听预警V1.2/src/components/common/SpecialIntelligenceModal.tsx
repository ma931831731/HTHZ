import React, { useState, useMemo } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  X,
  Clock,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Layers,
  Send,
  FileText,
  UserCheck,
  Search,
  History,
  Check,
  ArrowRight,
  ArrowLeft,
  Info,
  Radio,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  Eye,
  Shield,
  HelpCircle,
} from "lucide-react";
import { Article } from "../../types";

interface SpecialIntelligenceModalProps {
  article: Article | null;
  onClose: () => void;
  onSuccess?: (ticketId: string) => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

// 5 个特情指令流转模板 (包含模板名称、简介和需填充字段)
export interface SpecialTemplate {
  id: string;
  name: string;
  desc: string;
  badge: string;
  requiredFields: ("title" | "url" | "publisher" | "platform" | "authorUid" | "ipRegion" | "extraMemo")[];
  defaultMemoTemplate: (info: {
    title: string;
    url: string;
    publisher: string;
    platform: string;
    authorUid: string;
    ipRegion: string;
  }) => string;
}

export const SPECIAL_FLOW_TEMPLATES: SpecialTemplate[] = [
  {
    id: "person_monitor",
    name: "网上重点人侦控与身份溯源",
    badge: "身份溯源·重点布控",
    desc: "针对涉案核心发布者、重点账号实施网上身份穿透溯源，排查实名信息、注册信息、登录IP及关联活动轨迹。",
    requiredFields: ["title", "publisher", "platform", "authorUid", "url", "ipRegion", "extraMemo"],
    defaultMemoTemplate: (info) =>
      `【重点人侦控指令】针对在「${info.platform}」平台发布涉案信息的账号「${info.publisher}」（UID: ${info.authorUid || "待核查"}），开展深度网上溯源，重点核实真实身份信息与属地IP（${info.ipRegion}），密切布控该账号后续发文动向。`,
  },
  {
    id: "stability_threat",
    name: "网络涉稳特情与风险阻断",
    badge: "涉稳预防·聚集阻断",
    desc: "针对群体性诉求、网上煽动串联、敏感舆论发酵及可能引发线下聚集的涉稳苗头线索处置。",
    requiredFields: ["title", "platform", "publisher", "url", "ipRegion", "extraMemo"],
    defaultMemoTemplate: (info) =>
      `【网络涉稳处置指令】监测发现「${info.platform}」平台文章《${info.title}》存在涉稳炒作与煽动倾向。请治安、网安部门密切关注人员串联动向，阻断煽动性信息蔓延，落实源头化解措施。`,
  },
  {
    id: "clue_investigation",
    name: "涉案违法犯罪线索深挖核查",
    badge: "案件线索·证据固定",
    desc: "针对网络谣言造谣传谣、涉枪涉爆、涉黄赌毒、网络黑产及侵害公民个人信息等违法犯罪线索核查固定证据。",
    requiredFields: ["title", "url", "publisher", "platform", "extraMemo"],
    defaultMemoTemplate: (info) =>
      `【案线深挖核查指令】涉事发布者「${info.publisher}」在「${info.platform}」发布的内容涉嫌编造虚假信息或违法犯罪。请刑侦、网安部门依法固定电子数据证据，查清造谣传播链条，依法传唤相关人员。`,
  },
  {
    id: "offline_verification",
    name: "属地落地查证与线下接触稳控",
    badge: "实体查证·线下稳控",
    desc: "推送至涉事人员属地公安机关分县局及派出所，开展实体身份敲门查证、面对面法制教育及现实接触稳控。",
    requiredFields: ["title", "publisher", "ipRegion", "platform", "url", "extraMemo"],
    defaultMemoTemplate: (info) =>
      `【落地查证指令】根据IP属地研判（${info.ipRegion}），请属地分县局立即组织警力开展当事人线下落地查证，核实其发文动机与现实诉求，开展法制教育宣讲，形成落地处置闭环。`,
  },
  {
    id: "cross_region_joint",
    name: "跨区域协同作战与联合研判",
    badge: "警种协同·合成作战",
    desc: "发起跨区域、跨分县局或多警种联合作战支援，实现情报资源共享、案件线索移交与合成研判处置。",
    requiredFields: ["title", "platform", "publisher", "url", "extraMemo"],
    defaultMemoTemplate: (info) =>
      `【跨域协同研判指令】鉴于该舆情事件跨越多个辖区，请相关分县局与市局业务支队启动跨域合成研判机制，统一处置口径，协同开展网上查控与线下处置工作。`,
  },
];

// 吴忠市公安局下属局机关与分县局部门架构
export interface WuzhongDeptGroup {
  groupName: string;
  badge: string;
  depts: {
    id: string;
    name: string;
    duty: string;
  }[];
}

export const WUZHONG_POLICE_DEPTS: WuzhongDeptGroup[] = [
  {
    groupName: "吴忠市公安局·局机关各部门",
    badge: "市局直属",
    depts: [
      { id: "wz_qzh", name: "市局情报指挥中心 (情指行一体化中心)", duty: "指挥调度 / 统筹研判" },
      { id: "wz_waza", name: "市局网络安全保卫支队 (网安支队)", duty: "网络溯源 / 电子取证" },
      { id: "wz_za", name: "市局治安警察支队 (治安支队)", duty: "涉稳预防 / 线下稳控" },
      { id: "wz_xz", name: "市局刑事侦查支队 (刑侦支队)", duty: "大要案攻坚 / 案件侦办" },
      { id: "wz_fz", name: "市局法制支队", duty: "法律审核 / 执法监督" },
      { id: "wz_jjs", name: "市局警务督察支队", duty: "督导督办 / 闭环评估" },
    ],
  },
  {
    groupName: "吴忠市公安局·下属各分县局",
    badge: "属地公安",
    depts: [
      { id: "wz_lt", name: "利通区分局 (吴忠市公安局利通区分局)", duty: "利通区辖区落地查证" },
      { id: "wz_htx", name: "红寺堡区分局 (吴忠市公安局红寺堡区分局)", duty: "红寺堡区辖区落地查证" },
      { id: "wz_qt", name: "青铜峡市公安局", duty: "青铜峡市辖区落地查证" },
      { id: "wz_yc", name: "盐池县公安局", duty: "盐池县辖区落地查证" },
      { id: "wz_tx", name: "同心县公安局", duty: "同心县辖区落地查证" },
      { id: "wz_ty", name: "太阳山公安分局", duty: "太阳山工业园区及周边落地查证" },
    ],
  },
];

// 可选处置时限清单 (1小时、2小时、3小时、4小时、5小时、6小时、12小时、24小时、48小时)
export const DEADLINE_OPTIONS = [
  { value: "1", label: "1 小时", hint: "特急 · 立即核处", badgeColor: "bg-red-50 text-red-600 border-red-200" },
  { value: "2", label: "2 小时", hint: "紧急 · 快速反馈", badgeColor: "bg-orange-50 text-orange-600 border-orange-200" },
  { value: "3", label: "3 小时", hint: "紧要 · 限时办结", badgeColor: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "4", label: "4 小时", hint: "快办 · 当班核查", badgeColor: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "5", label: "5 小时", hint: "关注 · 重点督办", badgeColor: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "6", label: "6 小时", hint: "常规 · 半日办结", badgeColor: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "12", label: "12 小时", hint: "次日 · 跨班流转", badgeColor: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { value: "24", label: "24 小时", hint: "标准 · 24小时内", badgeColor: "bg-gray-50 text-gray-700 border-gray-200" },
  { value: "48", label: "48 小时", hint: "深化 · 两日内核结", badgeColor: "bg-gray-50 text-gray-700 border-gray-200" },
];

export const SpecialIntelligenceModal: React.FC<SpecialIntelligenceModalProps> = ({
  article,
  onClose,
  onSuccess,
  showToast,
}) => {
  // 当前步骤：step1 (模板选择、信息录入与处置时限) -> step2 (选择流转部门与下发)
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [activeTab, setActiveTab] = useState<"dispatch" | "records">("dispatch");

  // 1. 选定的模板（默认为空，必须点击选择上面模板后才会显示下方的录入信息与线索要素）
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  // 2. 录入信息字段（从舆情数据自动带过来，可在下方各输入框中直接编辑）
  const initialData = useMemo(() => {
    return {
      title: article?.title || "关于重点网络舆情线索的核查指令",
      url: article?.url || "https://weibo.com/detail/5078129038472910",
      publisher: article?.publisher || "热点观察员",
      platform: article?.sourceTag || article?.mediaType || "微博",
      authorUid: article?.authorUid || article?.authorId || "384910284",
      ipRegion: article?.ipRegion || article?.ipAddressDesc || "宁夏回族自治区吴忠市利通区",
    };
  }, [article]);

  const [formData, setFormData] = useState({
    title: initialData.title,
    url: initialData.url,
    publisher: initialData.publisher,
    platform: initialData.platform,
    authorUid: initialData.authorUid,
    ipRegion: initialData.ipRegion,
    extraMemo: "",
  });

  // 3. 处置时限配置
  const [needDeadline, setNeedDeadline] = useState<boolean>(true);
  const [selectedDeadline, setSelectedDeadline] = useState<string>("2"); // 默认 2 小时

  // 4. 选择流转部门（吴忠市公安局机关与分县局，支持多选或单选）
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>([
    "wz_waza",
    "wz_lt",
  ]);

  // 5. 下发状态与弹窗反馈
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [dispatchSuccessModalOpen, setDispatchSuccessModalOpen] = useState<boolean>(false);
  const [generatedTicketId, setGeneratedTicketId] = useState<string>("");

  // 流转台账
  const [records, setRecords] = useState([
    {
      id: "WZ-TQ-202609-0082",
      title: "关于某社交账号散布涉稳不实言论的特情核查指令",
      templateName: "网上重点人侦控与身份溯源",
      targetDepts: "吴忠市公安局网安支队、利通区分局",
      deadline: "2小时",
      status: "专网流转中",
      issuer: "指挥中心值班长 (警号 030812)",
      createTime: "2026-09-15 14:10:00",
      feedback: "公网已成功下发至网安与利通分局专网网关，正在开展落地查证。",
    },
    {
      id: "WZ-TQ-202609-0079",
      title: "关于青铜峡市某工程纠纷煽动性贴文的涉稳特情指令",
      templateName: "网络涉稳特情与风险阻断",
      targetDepts: "青铜峡市公安局、市局治安支队",
      deadline: "4小时",
      status: "专网已办结",
      issuer: "网安支队值班员 (警号 030955)",
      createTime: "2026-09-15 09:30:15",
      feedback: "青铜峡市局已落地接触发帖当事人，经宣讲法制已主动删除不实言论，专网回传结案报告。",
    },
  ]);

  // 当前选中的模板对象
  const activeTemplate = useMemo(() => {
    return (
      SPECIAL_FLOW_TEMPLATES.find((t) => t.id === selectedTemplateId) || null
    );
  }, [selectedTemplateId]);

  // 当模板切换时，自动根据模板生成指令内容
  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = SPECIAL_FLOW_TEMPLATES.find((t) => t.id === templateId);
    if (tpl) {
      setFormData((prev) => ({
        ...prev,
        extraMemo: tpl.defaultMemoTemplate(prev),
      }));
    }
  };

  // 部门切换多选
  const handleToggleDept = (deptId: string) => {
    setSelectedDeptIds((prev) =>
      prev.includes(deptId)
        ? prev.filter((id) => id !== deptId)
        : [...prev, deptId],
    );
  };

  // 全选某个分组的部门
  const handleSelectAllGroupDepts = (depts: { id: string }[]) => {
    const ids = depts.map((d) => d.id);
    const allSelected = ids.every((id) => selectedDeptIds.includes(id));
    if (allSelected) {
      setSelectedDeptIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedDeptIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  // 步骤 1 校验并进入步骤 2
  const handleGoToStep2 = () => {
    if (!selectedTemplateId) {
      showToast("请先选择上方的特勤指令流转模板", "error");
      return;
    }
    if (!formData.title.trim()) {
      showToast("信息标题不能为空，请检查录入信息", "error");
      return;
    }
    setCurrentStep(2);
  };

  // 步骤 2 执行下发指令
  const handleDispatch = () => {
    if (selectedDeptIds.length === 0) {
      showToast("请至少选择一个流转部门（局机关或分县局）", "error");
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const ticketId = `WZ-TQ-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
      
      // 收集部门名称
      const deptNames: string[] = [];
      WUZHONG_POLICE_DEPTS.forEach((g) => {
        g.depts.forEach((d) => {
          if (selectedDeptIds.includes(d.id)) {
            deptNames.push(d.name.split(" ")[0]);
          }
        });
      });

      const newRecord = {
        id: ticketId,
        title: formData.title,
        templateName: activeTemplate?.name || "特勤指令",
        targetDepts: deptNames.join("、"),
        deadline: needDeadline ? `${selectedDeadline}小时` : "不设限",
        status: "专网流转中",
        issuer: "情指行一体化中心 (警号 030812)",
        createTime: new Date().toLocaleString("zh-CN", { hour12: false }),
        feedback: "指令已由公网安全加密隧道成功下发，专网网关接收后正在分发至各警种及分县局。",
      };

      setRecords((prev) => [newRecord, ...prev]);
      setIsSubmitting(false);
      setGeneratedTicketId(ticketId);
      setDispatchSuccessModalOpen(true);

      if (onSuccess) {
        onSuccess(ticketId);
      }
    }, 600);
  };

  return (
    <>
      <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 font-sans animate-in fade-in duration-150">
        <div
          className="relative flex flex-col w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-[#D5CBB9] overflow-hidden text-gray-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 模态框顶部 Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#1E293B] via-[#0F172A] to-[#1E293B] text-white shrink-0 border-b border-gray-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#3B82F6]/20 border border-[#60A5FA]/40 flex items-center justify-center text-[#60A5FA] shadow-xs">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-bold tracking-tight text-white flex items-center gap-2">
                    <span>公安特勤处置协同</span>
                  </h3>
                  <span className="bg-[#3B82F6]/25 text-[#93C5FD] border border-[#3B82F6]/40 text-[10.5px] font-bold px-2 py-0.5 rounded-full leading-tight">
                    吴忠市公安局·公网转专网通道
                  </span>
                </div>
                <p className="text-[11.5px] text-gray-400 mt-0.5">
                  涉案线索快速重组、指令流转模板匹配、处置时限定制及吴忠市局机关与分县局一键下发
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* 顶部 Tab 切换 */}
              <div className="flex items-center bg-white/10 p-0.5 rounded-lg text-xs font-medium">
                <button
                  onClick={() => setActiveTab("dispatch")}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                    activeTab === "dispatch"
                      ? "bg-[#3B82F6] text-white font-bold shadow-xs"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  特勤指令流转
                </button>
                <button
                  onClick={() => setActiveTab("records")}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === "records"
                      ? "bg-[#3B82F6] text-white font-bold shadow-xs"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>流转台账 ({records.length})</span>
                </button>
              </div>

              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
                title="关闭"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 步骤条指示器 (仅在 dispatch tab 显示) */}
          {activeTab === "dispatch" && (
            <div className="bg-[#FAF8F3] px-6 py-2.5 border-b border-[#EAE4D6] flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <div
                  className={`flex items-center gap-1.5 font-bold ${
                    currentStep === 1 ? "text-[#593E1A]" : "text-emerald-700"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                      currentStep === 1
                        ? "bg-[#593E1A] text-white"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {currentStep > 1 ? "✓" : "1"}
                  </span>
                  <span>步骤 1: 关联线索、选择模板与处置时间</span>
                </div>

                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />

                <div
                  className={`flex items-center gap-1.5 font-bold ${
                    currentStep === 2 ? "text-[#593E1A]" : "text-gray-400"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                      currentStep === 2
                        ? "bg-[#593E1A] text-white"
                        : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    2
                  </span>
                  <span>步骤 2: 选择流转部门并下发指令</span>
                </div>
              </div>

              <div className="text-[11px] text-[#8C6B39] font-medium flex items-center gap-1">
                <Info className="w-3.5 h-3.5" />
                <span>下发后指令结果将通过公安专网安全回传</span>
              </div>
            </div>
          )}

          {/* 模态框主体内容区 */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6 bg-white space-y-5 scrollbar-thin">
            {activeTab === "dispatch" ? (
              currentStep === 1 ? (
                /* ================= 步骤 1: 关联涉案线索、选择特勤模板、录入信息与处置时间 ================= */
                <>
                  {/* 1. 顶部关联的涉案线索信息 (保持不变) */}
                  <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E9E4DB]">
                    <div className="flex items-center justify-between gap-3 text-xs mb-2">
                      <span className="font-bold text-gray-800 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#8C6B39]" />
                        <span>关联涉案线索信息（保持不变）</span>
                      </span>
                      <div className="flex items-center gap-2 text-gray-500 font-mono text-[11.5px] flex-wrap">
                        <span className="bg-white px-2 py-0.5 rounded border border-[#E4DCB9]">
                          所在平台: <strong>{formData.platform}</strong>
                        </span>
                        <span className="bg-white px-2 py-0.5 rounded border border-[#E4DCB9]">
                          账号名称: <strong>{formData.publisher}</strong>
                        </span>
                        <span className="bg-white px-2 py-0.5 rounded border border-[#E4DCB9]">
                          IP属地: <strong>{formData.ipRegion}</strong>
                        </span>
                        <span className="bg-white px-2 py-0.5 rounded border border-[#E4DCB9]">
                          发布时间: <strong>{article?.timestamp || "2026-09-15 14:28:10"}</strong>
                        </span>
                      </div>
                    </div>

                    <h4 className="text-sm font-bold text-gray-900 leading-snug">
                      {formData.title}
                    </h4>

                    <p className="text-xs text-gray-600 mt-2 leading-relaxed bg-white p-2.5 rounded-lg border border-[#EBE5D8] line-clamp-2">
                      {article?.snippet ||
                        "涉事发布者在社交媒体发布涉案言论与敏感短视频，引发网络关注。需迅速开展网上落地溯源与身份查证..."}
                    </p>
                  </div>

                  {/* 2. 选择特勤指令流转模板 (5个模板，带名称与简介) */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-[#3B82F6]" />
                        <span>2. 选择特勤指令流转模板 (包含模板名称与简介)</span>
                      </label>
                      <span className="text-[11px] text-gray-500">
                        {selectedTemplateId ? "已选中模板，下方已展示录入信息要素" : "请先选择一个模板以展示录入信息与线索要素"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {SPECIAL_FLOW_TEMPLATES.map((tpl) => {
                        const isSelected = selectedTemplateId === tpl.id;
                        return (
                          <div
                            key={tpl.id}
                            onClick={() => handleSelectTemplate(tpl.id)}
                            className={`p-3 rounded-xl border text-left cursor-pointer transition-all relative ${
                              isSelected
                                ? "bg-[#EFF6FF] border-[#3B82F6] text-[#1D4ED8] ring-1 ring-[#3B82F6] shadow-3xs"
                                : "bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-[#FAFAF8]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5 mb-1">
                              <span className="font-bold text-xs leading-tight text-gray-900">
                                {tpl.name}
                              </span>
                              {isSelected ? (
                                <CheckCircle2 className="w-4 h-4 text-[#3B82F6] shrink-0" />
                              ) : (
                                <span className="text-[10px] text-gray-400 px-1.5 py-0.2 rounded bg-gray-100 shrink-0">
                                  点击选择
                                </span>
                              )}
                            </div>

                            <span className="inline-block text-[10px] font-medium text-[#3B82F6] bg-blue-50 px-1.5 py-0.2 rounded border border-blue-100 mb-1.5">
                              {tpl.badge}
                            </span>

                            <p className="text-[11px] text-gray-500 leading-relaxed line-clamp-2">
                              {tpl.desc}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. 录入信息与线索要素 (只有选择了上面的模板才会显示) */}
                  {selectedTemplateId && activeTemplate ? (
                    <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-3xs space-y-3 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-[#8C6B39]" />
                          <span>3. 录入信息与线索要素</span>
                        </label>
                        <span className="text-[11px] text-gray-500">
                          当前应用模板：{activeTemplate.name}
                        </span>
                      </div>

                      {/* 字段内容直接展示与编辑表单 */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-gray-600 font-medium mb-1">
                            信息标题
                          </label>
                          <input
                            type="text"
                            value={formData.title}
                            onChange={(e) =>
                              setFormData((prev) => ({ ...prev, title: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] outline-none text-xs transition bg-white"
                            placeholder="请输入信息标题"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-600 font-medium mb-1">
                            涉案原文网址 (URL)
                          </label>
                          <input
                            type="text"
                            value={formData.url}
                            onChange={(e) =>
                              setFormData((prev) => ({ ...prev, url: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] outline-none text-xs transition bg-white"
                            placeholder="请输入涉案网址"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-600 font-medium mb-1">
                            账号名称 (发布者)
                          </label>
                          <input
                            type="text"
                            value={formData.publisher}
                            onChange={(e) =>
                              setFormData((prev) => ({ ...prev, publisher: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] outline-none text-xs transition bg-white"
                            placeholder="发布账号名称"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-600 font-medium mb-1">
                            所在平台
                          </label>
                          <input
                            type="text"
                            value={formData.platform}
                            onChange={(e) =>
                              setFormData((prev) => ({ ...prev, platform: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] outline-none text-xs transition bg-white"
                            placeholder="如：微博、抖音、微信公众号、快手"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-600 font-medium mb-1">
                            账号 UID / 主页唯一 ID
                          </label>
                          <input
                            type="text"
                            value={formData.authorUid}
                            onChange={(e) =>
                              setFormData((prev) => ({ ...prev, authorUid: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] outline-none text-xs transition font-mono bg-white"
                            placeholder="如：384910284"
                          />
                        </div>

                        <div>
                          <label className="block text-gray-600 font-medium mb-1">
                            IP 属地 (省市县区)
                          </label>
                          <input
                            type="text"
                            value={formData.ipRegion}
                            onChange={(e) =>
                              setFormData((prev) => ({ ...prev, ipRegion: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] outline-none text-xs transition bg-white"
                            placeholder="如：宁夏回族自治区吴忠市利通区"
                          />
                        </div>
                      </div>

                      {/* 指令处置正文 */}
                      <div className="pt-2">
                        <label className="block text-gray-600 font-medium mb-1 flex items-center justify-between">
                          <span>指令要求与特情处置内容</span>
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                extraMemo: activeTemplate.defaultMemoTemplate(prev),
                              }))
                            }
                            className="text-[11px] text-[#3B82F6] hover:underline cursor-pointer"
                          >
                            恢复模板默认描述
                          </button>
                        </label>
                        <textarea
                          rows={3}
                          value={formData.extraMemo}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, extraMemo: e.target.value }))
                          }
                          className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:border-[#593E1A] focus:ring-1 focus:ring-[#593E1A] outline-none text-xs leading-relaxed transition resize-none bg-white"
                          placeholder="请输入特情处置要求、落地核查要点及协同规范..."
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-gray-50 border border-dashed border-gray-300 text-center text-xs text-gray-400 py-6">
                      💡 请先点击上方选择一个特勤指令流转模板，选定后系统将自动呈现对应的录入信息与线索要素。
                    </div>
                  )}

                  {/* 4. 选择处置时间 (可选 1小时、2小时、一直到 6小时、12小时、24小时、48小时) */}
                  <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-3xs space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#D97706]" />
                        <span>4. 选择处置时间 (是否需要处置时间及限时要求)</span>
                      </label>

                      {/* 开关：是否需要处置时间 */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600">
                          {needDeadline ? "已开启限时要求" : "不设具体时限"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setNeedDeadline(!needDeadline)}
                          className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer relative ${
                            needDeadline ? "bg-[#D97706]" : "bg-gray-300"
                          }`}
                        >
                          <div
                            className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                              needDeadline ? "translate-x-4.5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {needDeadline ? (
                      <div>
                        <p className="text-[11.5px] text-gray-500 mb-2">
                          请选择下发单位的核查与反馈时限（自公网下发并到达专网起计算）：
                        </p>
                        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
                          {DEADLINE_OPTIONS.map((opt) => {
                            const isSelected = selectedDeadline === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setSelectedDeadline(opt.value)}
                                className={`p-2 rounded-lg border text-center transition cursor-pointer flex flex-col items-center justify-center ${
                                  isSelected
                                    ? "bg-[#FFFBEB] border-[#F59E0B] text-[#B45309] ring-1 ring-[#F59E0B] font-bold shadow-3xs"
                                    : "bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                                }`}
                              >
                                <span className="text-xs">{opt.label}</span>
                                <span className="text-[10px] text-gray-400 mt-0.5 scale-90 whitespace-nowrap">
                                  {opt.hint.split(" ")[0]}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-lg bg-gray-50 text-gray-500 text-xs">
                        已关闭限时要求，下发后将按日常特情排查流转机制由接收部门自主排期办结。
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* ================= 步骤 2: 选择流转部门（吴忠市公安局机关与分县局）并下发 ================= */
                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#3B82F6] text-white flex items-center justify-center font-bold">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-gray-900">
                          选择流转部门（吴忠市公安局局机关与分县局清单）
                        </h4>
                        <p className="text-[11px] text-gray-600 mt-0.5">
                          勾选需要协同处置的市局直属支队或属地分县局，支持跨部门多选下发
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-bold text-[#1D4ED8] bg-white px-3 py-1 rounded-full border border-blue-200 shadow-3xs">
                      已选择 {selectedDeptIds.length} 个协同部门
                    </span>
                  </div>

                  {/* 两大部门分组：局机关直属 + 下属分县局 */}
                  {WUZHONG_POLICE_DEPTS.map((group, gIdx) => {
                    const groupAllSelected = group.depts.every((d) =>
                      selectedDeptIds.includes(d.id),
                    );

                    return (
                      <div
                        key={gIdx}
                        className="p-4 rounded-xl bg-white border border-gray-200 shadow-3xs space-y-3"
                      >
                        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-gray-900">
                              {group.groupName}
                            </span>
                            <span className="text-[10px] bg-amber-50 text-[#8C6B39] border border-amber-200 px-1.5 py-0.2 rounded font-medium">
                              {group.badge}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectAllGroupDepts(group.depts)}
                            className="text-xs text-[#3B82F6] hover:underline cursor-pointer"
                          >
                            {groupAllSelected ? "取消全选" : "全选本组"}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {group.depts.map((dept) => {
                            const isSelected = selectedDeptIds.includes(dept.id);
                            return (
                              <div
                                key={dept.id}
                                onClick={() => handleToggleDept(dept.id)}
                                className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-start justify-between gap-2.5 ${
                                  isSelected
                                    ? "bg-[#F0FDF4] border-emerald-500 text-emerald-950 ring-1 ring-emerald-500 shadow-3xs"
                                    : "bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                                }`}
                              >
                                <div>
                                  <div className="flex items-center gap-1.5 font-bold text-xs">
                                    <Building2 className="w-3.5 h-3.5 text-gray-500" />
                                    <span>{dept.name}</span>
                                  </div>
                                  <p className="text-[11px] text-gray-500 mt-1 pl-5">
                                    职能: {dept.duty}
                                  </p>
                                </div>

                                <div
                                  className={`w-4.5 h-4.5 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                                    isSelected
                                      ? "bg-emerald-600 border-emerald-600 text-white"
                                      : "border-gray-300 bg-white"
                                  }`}
                                >
                                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* 待下发指令摘要确认卡片 */}
                  <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#EAE4D6] text-xs space-y-2">
                    <span className="font-bold text-gray-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#8C6B39]" />
                      <span>待下发特勤指令配置确认</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-gray-600 pt-1">
                      <div>
                        <span className="text-gray-400">应用模板：</span>
                        <strong className="text-gray-900">{activeTemplate?.name || "特勤模板"}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400">处置时限：</span>
                        <strong className="text-[#D97706]">
                          {needDeadline ? `${selectedDeadline} 小时内响应核处` : "不设限"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-400">下发通道：</span>
                        <strong className="text-[#1D4ED8]">
                          公网加密隧道 ➔ 吴忠公安专网
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              )
            ) : (
              /* ================= 流转台账 TAB ================= */
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                  <span>共记录 {records.length} 条特勤指令流转台账</span>
                  <span className="text-emerald-600 font-medium">
                    ● 专网结果回传服务运行正常
                  </span>
                </div>

                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white p-4 rounded-xl border border-gray-200 shadow-3xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          {rec.id}
                        </span>
                        <span className="text-xs font-bold text-gray-900">
                          {rec.title}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                          rec.status.includes("办结")
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-gray-500 bg-[#FAF9F7] p-2.5 rounded-lg">
                      <div>
                        <span className="text-gray-400">特情模板: </span>
                        <span className="text-gray-800 font-medium">{rec.templateName}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">处置时限: </span>
                        <span className="text-red-600 font-bold">{rec.deadline}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">流转部门: </span>
                        <span className="text-gray-800 font-medium">{rec.targetDepts}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">下发时间: </span>
                        <span className="text-gray-600 font-mono">{rec.createTime}</span>
                      </div>
                    </div>

                    <div className="text-xs text-gray-700 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                      <span className="font-bold text-gray-800">最新办结与流转反馈: </span>
                      <span>{rec.feedback}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 模态框底部 Footer */}
          <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-gray-200 shrink-0">
            <div className="text-xs text-gray-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>
                公网安全认证完成，流转过程自动记录于吴忠市公安局特情专网台账
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs hover:bg-gray-50 cursor-pointer font-medium transition"
              >
                取消
              </button>

              {activeTab === "dispatch" ? (
                currentStep === 1 ? (
                  <button
                    type="button"
                    onClick={handleGoToStep2}
                    className="flex items-center gap-1.5 px-6 py-2 bg-[#593E1A] hover:bg-[#432E13] text-white rounded-lg text-xs font-bold cursor-pointer transition shadow-sm"
                  >
                    <span>下一步: 选择流转部门</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="flex items-center gap-1 px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg text-xs font-medium cursor-pointer transition"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>上一步</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDispatch}
                      disabled={isSubmitting}
                      className="flex items-center gap-1.5 px-6 py-2 bg-[#1E293B] hover:bg-[#0F172A] text-white rounded-lg text-xs font-bold cursor-pointer transition shadow-sm"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>正在下发至专网...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5 text-[#60A5FA]" />
                          <span>立即下发特勤指令</span>
                        </>
                      )}
                    </button>
                  </div>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("dispatch");
                    setCurrentStep(1);
                  }}
                  className="px-5 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-lg text-xs font-bold cursor-pointer transition"
                >
                  新建特勤指令
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 下发成功后的提示弹窗 (满足第5点提示要求：“公网已经下发，回传的指令结果要在专网查看。”) */}
      {dispatchSuccessModalOpen && (
        <div className="fixed inset-0 z-[280] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#D5CBB9] overflow-hidden text-gray-800 text-center animate-in zoom-in-95 duration-200 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto border-2 border-emerald-200">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                特勤指令下发成功！
              </h3>
              <p className="text-xs font-mono text-gray-500">
                工单编号: <strong className="text-[#1D4ED8]">{generatedTicketId}</strong>
              </p>
            </div>

            {/* 核心规范提示条 */}
            <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#EAE4D6] text-xs text-left space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-[#593E1A]">
                <ShieldAlert className="w-4 h-4 text-[#593E1A] shrink-0" />
                <span>重要流转提示：</span>
              </div>
              <p className="text-gray-800 font-bold leading-relaxed">
                公网已经下发，回传的指令结果要在专网查看。
              </p>
              <p className="text-[11px] text-gray-500 leading-normal">
                指令已安全加密投递至吴忠市公安局下属相关局机关及分县局专网接收终端，请登录公安内网研判处置系统查阅实时办结报告。
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setDispatchSuccessModalOpen(false);
                  onClose();
                }}
                className="w-full py-2.5 bg-[#593E1A] hover:bg-[#432E13] text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-sm"
              >
                我知道了，完成下发
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
