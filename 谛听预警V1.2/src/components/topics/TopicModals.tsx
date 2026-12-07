import React from "react";
import {
  X,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Sparkles,
  Calendar,
  TrendingUp,
  Layers,
  Loader2,
  Briefcase,
} from "lucide-react";
import { Topic, EventReportType } from "../../types/topic";

export interface QuotaModalContext {
  kind: "create" | "reopen" | "convert";
  topic?: Topic;
}

interface TopicModalsProps {
  // Delete Modal
  deleteConfirmTopic: Topic | null;
  onCloseDeleteConfirm: () => void;
  onConfirmDelete: (topic: Topic) => void;

  // Close Modal
  closeConfirmTopic: Topic | null;
  onCloseCloseConfirm: () => void;
  onConfirmClose: (topic: Topic) => void;

  // Open Modal (with date picker)
  openConfirmTopic: Topic | null;
  openEndDate: string;
  openEndDateError: string | null;
  onCloseOpenConfirm: () => void;
  onOpenEndDateChange: (val: string) => void;
  onConfirmOpen: () => void;
  minDate: string;
  maxDate: string;

  // New Topic Option overlay
  topicModalOpen: boolean;
  onCloseTopicModal: () => void;
  onAttemptCreateSelfTopic: () => void;
  onOpenContactModal: () => void;

  // Contact modal
  showContactModal: boolean;
  onCloseContactModal: () => void;

  // Report config modal
  showConfigReportModal: boolean;
  reportType: "express" | "daily" | "weekly" | "monthly";
  onCloseConfigReportModal: () => void;
  onReportTypeChange: (type: "express" | "daily" | "weekly" | "monthly") => void;
  onConfirmGenerateReport: (mappedType: EventReportType) => void;

  // Report generating progress modal
  showReportModal: boolean;
  reportStatus: "generating" | "success";
  onCloseReportModal: () => void;

  // Quota modal
  quotaModalContext: QuotaModalContext | null;
  topicsList: Topic[];
  selfUpdatingCount: number;
  selfUpdatingLimit: number;
  selectedCloseTopicIds: string[];
  closedInQuotaModalIds: string[];
  onCloseQuotaModal: () => void;
  onToggleQuotaTopicCheckbox: (id: string) => void;
  onInlineCloseInQuotaModal: (id: string) => void;
  onConfirmQuotaModalProceed: () => void;
}

export const TopicModals: React.FC<TopicModalsProps> = ({
  deleteConfirmTopic,
  onCloseDeleteConfirm,
  onConfirmDelete,
  closeConfirmTopic,
  onCloseCloseConfirm,
  onConfirmClose,
  openConfirmTopic,
  openEndDate,
  openEndDateError,
  onCloseOpenConfirm,
  onOpenEndDateChange,
  onConfirmOpen,
  minDate,
  maxDate,
  topicModalOpen,
  onCloseTopicModal,
  onAttemptCreateSelfTopic,
  onOpenContactModal,
  showContactModal,
  onCloseContactModal,
  showConfigReportModal,
  reportType,
  onCloseConfigReportModal,
  onReportTypeChange,
  onConfirmGenerateReport,
  showReportModal,
  reportStatus,
  onCloseReportModal,
  quotaModalContext,
  topicsList,
  selfUpdatingCount,
  selfUpdatingLimit,
  selectedCloseTopicIds,
  closedInQuotaModalIds,
  onCloseQuotaModal,
  onToggleQuotaTopicCheckbox,
  onInlineCloseInQuotaModal,
  onConfirmQuotaModalProceed,
}) => {
  return (
    <>
      {/* 1. NEW TOPIC OPTIONS OVERLAY */}
      {topicModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={onCloseTopicModal}
          />
          <div className="relative z-10 w-full max-w-[740px] flex flex-col gap-3 animate-fadeIn my-auto">
            {/* 上方双栏选择卡片：自建汇总 / 双智慧专家服务 */}
            <div className="relative bg-white rounded-xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 min-h-[340px]">
              <button
                type="button"
                onClick={onCloseTopicModal}
                aria-label="关闭弹窗"
                className="absolute top-3.5 right-3.5 z-20 p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>

              {/* Left Panel: 自建汇总 */}
              <div className="flex flex-col justify-between p-8 relative bg-gradient-to-br from-white via-white to-[#F5F1FF] overflow-hidden group">
                <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-purple-100/45 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col gap-3">
                  <h3 className="font-bold text-[19px] text-gray-900 tracking-tight">
                    自建汇总
                  </h3>
                  <p className="text-[13px] text-gray-600 leading-relaxed">
                    以核心主题为导向，对多元来源信息进行筛选、分类、提炼，最终形成结构化集合，实现信息聚合与高效呈现。
                  </p>
                  <div className="mt-5 flex flex-col gap-2.5">
                    <div className="flex items-center gap-2 text-[13px] text-gray-800 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-white fill-[#593E1A] shrink-0" />
                      <span>支持AI智能提取全文关键字</span>
                    </div>
                    <div className="flex items-center gap-2 text-[13px] text-gray-800 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-white fill-[#593E1A] shrink-0" />
                      <span>多维度交叉筛选信息流</span>
                    </div>
                  </div>
                </div>
                <div className="relative z-10 mt-8">
                  <button
                    type="button"
                    onClick={onAttemptCreateSelfTopic}
                    className="bg-[#593E1A] hover:bg-[#3E2A11] text-white text-[13px] px-5 py-2.5 rounded-md flex items-center gap-2 cursor-pointer shadow-xs transition-colors font-semibold"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                    <span>点击创建</span>
                  </button>
                </div>
              </div>

              {/* Right Panel: 双智慧专家服务 */}
              <div className="flex flex-col justify-between p-8 relative bg-gradient-to-br from-[#FFFCF5] via-[#FFF9EE] to-[#FFF2DB] overflow-hidden group border-t md:border-t-0 md:border-l border-[#F3ECE0]">
                <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-[#FFDFB0]/45 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col gap-3">
                  <h3 className="font-bold text-[19px] text-gray-900 tracking-tight">
                    双智慧专家服务
                  </h3>
                  <p className="text-[13px] text-gray-600 leading-relaxed">
                    国内顶尖行业研究室专家为您提供保障。5分钟极速响应，深度定制分析图表及专业应对建议。
                  </p>
                  <div className="mt-5 flex flex-col gap-2.5">
                    <div className="flex items-center gap-2 text-[13px] text-gray-800 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-white fill-[#ECAF49] shrink-0" />
                      <span>10+人核心专家团队，实时在线保障</span>
                    </div>
                    <div className="flex items-center gap-2 text-[13px] text-gray-800 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-white fill-[#ECAF49] shrink-0" />
                      <span>全天候一站式舆情顾问服务</span>
                    </div>
                  </div>
                </div>
                <div className="relative z-10 mt-8">
                  <button
                    type="button"
                    onClick={onOpenContactModal}
                    className={`bg-[#FFE18C] hover:bg-[#F7D26C] text-[#4A2F10] text-[13px] px-5 py-2.5 rounded-md flex items-center gap-2 cursor-pointer shadow-xs transition-all font-semibold ${
                      showContactModal ? "ring-2 ring-[#D4972A]/60" : ""
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5 text-[#593E1A]" />
                    <span>申请服务</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 下方联系客户经理面板：仅在点击「申请服务」选择专家服务后展开显示 */}
            {showContactModal && (
              <div className="bg-[#E8E8E8] text-gray-800 rounded-xl shadow-2xl px-7 py-5 border border-white/50 animate-in fade-in slide-in-from-top-2 duration-200">
                <h4 className="text-[15px] font-bold text-gray-900 mb-4 text-left">
                  联系客户经理
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-gray-300/90 gap-5 md:gap-0">
                  {/* 客户经理 1：穆猛强 */}
                  <div className="flex items-center justify-between md:pr-6">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-lg bg-[#F5B06B] flex items-end justify-center overflow-hidden shrink-0 border border-[#E59E56]/40">
                        <svg viewBox="0 0 64 64" className="w-13 h-13">
                          <circle cx="32" cy="24" r="11" fill="#4A2E1B" />
                          <circle cx="32" cy="26" r="9.5" fill="#FDE1C6" />
                          <path d="M22.5 23c1-6 18-6 19 0-2-3-5-4-9.5-4s-7.5 1-9.5 4z" fill="#4A2E1B" />
                          <path d="M16 56c1-11 7-16 16-16s15 5 16 16H16z" fill="#59351C" />
                          <path d="M28 40l4 8 4-8h-8z" fill="#FFFFFF" />
                        </svg>
                      </div>
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[15px] text-gray-900 whitespace-nowrap">
                            穆猛强
                          </span>
                          <span className="inline-flex items-center gap-1 bg-[#D6C3A5]/60 text-[#6A471C] px-1.5 py-0.5 rounded text-[10.5px] font-semibold whitespace-nowrap">
                            <Briefcase className="w-2.5 h-2.5" />
                            专员
                          </span>
                        </div>
                        <span className="text-[12.5px] text-gray-600 font-mono tabular-nums whitespace-nowrap">
                          电话：131-7063-3110
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 shrink-0 ml-3">
                      <div className="w-12 h-12 bg-white p-1 border border-gray-300 rounded flex items-center justify-center">
                        <QrCode className="w-10 h-10 text-gray-800" />
                      </div>
                      <span className="text-[9.5px] bg-[#D9C7AE]/70 text-[#5C3D18] px-1.5 py-0.5 rounded font-medium whitespace-nowrap">
                        扫码添加微信
                      </span>
                    </div>
                  </div>

                  {/* 客户经理 2：冯晓宇 */}
                  <div className="flex items-center justify-between md:pl-6">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-lg bg-[#F5B06B] flex items-end justify-center overflow-hidden shrink-0 border border-[#E59E56]/40">
                        <svg viewBox="0 0 64 64" className="w-13 h-13">
                          <circle cx="32" cy="24" r="11" fill="#4A2E1B" />
                          <circle cx="32" cy="26" r="9.5" fill="#FDE1C6" />
                          <path d="M22.5 23c1-6 18-6 19 0-2-3-5-4-9.5-4s-7.5 1-9.5 4z" fill="#4A2E1B" />
                          <path d="M16 56c1-11 7-16 16-16s15 5 16 16H16z" fill="#59351C" />
                          <path d="M28 40l4 8 4-8h-8z" fill="#FFFFFF" />
                        </svg>
                      </div>
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[15px] text-gray-900 whitespace-nowrap">
                            冯晓宇
                          </span>
                          <span className="inline-flex items-center gap-1 bg-[#D6C3A5]/60 text-[#6A471C] px-1.5 py-0.5 rounded text-[10.5px] font-semibold whitespace-nowrap">
                            <Briefcase className="w-2.5 h-2.5" />
                            经理
                          </span>
                        </div>
                        <span className="text-[12.5px] text-gray-600 font-mono tabular-nums whitespace-nowrap">
                          电话：153-3905-0757
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 shrink-0 ml-3">
                      <div className="w-12 h-12 bg-white p-1 border border-gray-300 rounded flex items-center justify-center">
                        <QrCode className="w-10 h-10 text-gray-800" />
                      </div>
                      <span className="text-[9.5px] bg-[#D9C7AE]/70 text-[#5C3D18] px-1.5 py-0.5 rounded font-medium whitespace-nowrap">
                        扫码添加微信
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. DELETE CONFIRMATION MODAL */}
      {deleteConfirmTopic && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/45 transition-opacity backdrop-blur-3xs"
            onClick={onCloseDeleteConfirm}
          />
          <div className="relative bg-white rounded shadow-md border border-gray-100 max-w-[480px] w-full p-6 animate-fadeIn select-none">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-[22px] h-[22px] rounded-full bg-[#D68F45] text-white flex items-center justify-center font-serif text-[13px] font-black italic">
                i
              </div>
              <h3 className="font-bold text-[16px] text-gray-950 font-sans tracking-wide">提示</h3>
            </div>
            <div className="pl-[34px] pr-2 mb-6">
              <p className="text-[13px] text-gray-600 font-sans leading-relaxed">
                确定删除 <span className="font-semibold text-gray-900">{deleteConfirmTopic.name}</span> 话题吗？
              </p>
            </div>
            <div className="flex justify-end gap-3.5 pl-[34px]">
              <button
                onClick={onCloseDeleteConfirm}
                className="bg-[#E5E5E5] hover:bg-gray-300 text-gray-800 text-[12px] font-medium px-5 py-1.5 rounded transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => onConfirmDelete(deleteConfirmTopic)}
                className="bg-[#593E1A] hover:bg-[#342411] text-white text-[12px] font-bold px-5 py-1.5 rounded shadow transition-all cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. CLOSE CONFIRMATION MODAL */}
      {closeConfirmTopic && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/45 transition-opacity backdrop-blur-3xs"
            onClick={onCloseCloseConfirm}
          />
          <div className="relative bg-white rounded shadow-md border border-gray-100 max-w-[480px] w-full p-6 animate-fadeIn select-none">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-[22px] h-[22px] rounded-full bg-[#D68F45] text-white flex items-center justify-center font-serif text-[13px] font-black italic">
                i
              </div>
              <h3 className="font-bold text-[16px] text-gray-950 font-sans tracking-wide">提示</h3>
            </div>
            <div className="pl-[34px] pr-2 mb-6">
              <p className="text-[13px] text-gray-600 font-sans leading-relaxed">
                确定关闭 <span className="font-semibold text-gray-900">{closeConfirmTopic.name}</span> 话题吗？
              </p>
            </div>
            <div className="flex justify-end gap-3.5 pl-[34px]">
              <button
                onClick={onCloseCloseConfirm}
                className="bg-[#E5E5E5] hover:bg-gray-300 text-gray-800 text-[12px] font-medium px-5 py-1.5 rounded transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => onConfirmClose(closeConfirmTopic)}
                className="bg-[#593E1A] hover:bg-[#342411] text-white text-[12px] font-bold px-5 py-1.5 rounded shadow transition-all cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. OPEN CONFIRMATION MODAL */}
      {openConfirmTopic && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/45 transition-opacity backdrop-blur-3xs"
            onClick={onCloseOpenConfirm}
          />
          <div className="relative bg-white rounded-lg shadow-xl border border-[#E2DCCE] max-w-[460px] w-full p-6 animate-fadeIn select-none font-sans">
            <div className="flex items-center justify-between border-b border-[#ECE6DB] pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-[20px] h-[20px] rounded-full bg-[#D68F45] text-white flex items-center justify-center font-serif text-[12px] font-black italic">
                  i
                </div>
                <h3 className="font-bold text-[15px] text-[#2C2218]">
                  开启话题设置
                </h3>
              </div>
              <button
                type="button"
                onClick={onCloseOpenConfirm}
                className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4 mb-6">
              <p className="text-[13px] text-gray-600 leading-relaxed">
                即将开启 <span className="font-semibold text-[#2C2218]">{openConfirmTopic.name}</span>，请选择本次监测的截止日期：
              </p>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-semibold text-[#2C2218] flex items-center justify-between">
                  <span>
                    <span className="text-[#C44536] mr-1">*</span>
                    话题结束时间
                  </span>
                  <span className="text-[11px] font-normal text-gray-500 font-mono tabular-nums">
                    可选上限：{maxDate}
                  </span>
                </label>
                <div
                  className={`relative flex items-center border rounded-md bg-white h-[38px] overflow-hidden transition-colors ${
                    openEndDateError
                      ? "border-[#C44536]"
                      : "border-[#DED6C6] focus-within:border-[#8C6B39]"
                  }`}
                >
                  <input
                    type="date"
                    value={openEndDate}
                    min={minDate}
                    max={maxDate}
                    onChange={(e) => onOpenEndDateChange(e.target.value)}
                    className="flex-1 px-3 h-full text-[13px] font-mono tabular-nums focus:outline-none bg-transparent cursor-pointer text-[#2C2218]"
                  />
                </div>
                {openEndDateError ? (
                  <span className="text-[11.5px] text-[#C44536] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {openEndDateError}
                  </span>
                ) : (
                  <span className="text-[11px] text-gray-400">
                    最晚不可超过今天之后 1 个月（{maxDate}）
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#ECE6DB]">
              <button
                type="button"
                onClick={onCloseOpenConfirm}
                className="bg-white hover:bg-[#FAF7F0] text-gray-700 border border-[#DED6C6] text-xs font-medium px-4 py-1.5 rounded-md transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={onConfirmOpen}
                className="bg-[#593E1A] hover:bg-[#342411] text-white text-xs font-semibold px-4 py-1.5 rounded-md shadow-2xs transition-colors cursor-pointer"
              >
                确定开启
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. CONTACT CLIENT MANAGERS MODAL (仅当独立触发且未打开新建选择弹窗时展示) */}
      {showContactModal && !topicModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-[250] flex items-center justify-center font-sans text-slate-800"
          onClick={onCloseContactModal}
        >
          <div
            className="bg-[#E5E5E5] text-gray-800 rounded-xl shadow-2xl p-7 max-w-[760px] w-full relative animate-in zoom-in-95 duration-150 border border-gray-400/30"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onCloseContactModal}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-[18px] font-bold text-gray-900 mb-6 text-left pl-3">
              联系客户经理
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
              <div className="bg-[#EAEAEA]/80 rounded-lg p-5 flex items-center justify-between border border-gray-300 shadow-sm relative">
                <div className="flex items-center gap-3">
                  <img
                    src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80"
                    alt="齐杰"
                    className="w-16 h-16 object-cover rounded-md border border-gray-300"
                  />
                  <div className="flex flex-col gap-1.5 text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[16px] text-gray-900">齐杰</span>
                      <span className="bg-[#DEC8A5]/30 text-[#8C6B39] px-2 py-0.5 rounded text-[10px] font-bold border border-[#DEC8A5]/50 flex items-center gap-0.5 scale-90 origin-left">
                        💼 专员
                      </span>
                    </div>
                    <span className="text-[12.5px] text-gray-600 font-medium">电话：159-3484-3696</span>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1 shrink-0 ml-2">
                  <div className="w-12 h-12 bg-white p-0.5 border border-gray-300 rounded flex items-center justify-center">
                    <QrCode className="w-10 h-10 text-gray-800" />
                  </div>
                  <span className="text-[9px] bg-[#E9A13A]/20 text-[#8C5D1E] px-1 rounded font-bold scale-95 border border-[#E9A13A]/30">
                    扫码添加微信
                  </span>
                </div>
              </div>

              <div className="bg-[#EAEAEA]/80 rounded-lg p-5 flex items-center justify-between border border-gray-300 shadow-sm relative">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-[#F6B26B] rounded-md flex items-center justify-center text-white shrink-0 border border-gray-300">
                    <div className="w-12 h-12 rounded-full bg-white/40 border border-white/50 relative overflow-hidden flex flex-col items-center pt-2">
                      <div className="w-4 h-4 rounded-full bg-[#715033]" />
                      <div className="w-10 h-6 rounded-t-full bg-[#715533]/80 mt-1" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[16px] text-gray-900">穆猛强</span>
                      <span className="bg-[#DEC8A5]/30 text-[#8C6B39] px-2 py-0.5 rounded text-[10px] font-bold border border-[#DEC8A5]/50 flex items-center gap-0.5 scale-90 origin-left">
                        💼 主管
                      </span>
                    </div>
                    <span className="text-[12.5px] text-gray-600 font-medium">电话：131-7063-3110</span>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1 shrink-0 ml-2">
                  <div className="w-12 h-12 bg-white p-0.5 border border-gray-300 rounded flex items-center justify-center">
                    <QrCode className="w-10 h-10 text-gray-800" />
                  </div>
                  <span className="text-[9px] bg-[#E9A13A]/20 text-[#8C5D1E] px-1 rounded font-bold scale-95 border border-[#E9A13A]/30">
                    扫码添加微信
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. CONFIGURE REPORT MODAL */}
      {showConfigReportModal && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg flex flex-col p-6 relative animate-in zoom-in-95 duration-200 border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-5">
              <h3 className="text-[16px] font-bold text-gray-900 font-sans">生成报告</h3>
              <button
                onClick={onCloseConfigReportModal}
                className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer p-0.5 rounded-full hover:bg-gray-100"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 font-sans text-[14px]">
              {[
                {
                  id: "express" as const,
                  title: "快报",
                  desc: "帮助您快速了解事件概况，包含传播情况、简要分析及处置建议。",
                  icon: <Sparkles className="w-5 h-5 text-amber-600" />,
                },
                {
                  id: "daily" as const,
                  title: "速报",
                  desc: "帮助您及时掌握事件发展及舆论动态，包含传播情况、舆论观点及简要分析。",
                  icon: <Calendar className="w-5 h-5 text-blue-600" />,
                },
                {
                  id: "weekly" as const,
                  title: "简析",
                  desc: "帮助您全面分析事件传播情况，包含传播情况、舆论观点及研判建议。",
                  icon: <TrendingUp className="w-5 h-5 text-emerald-600" />,
                },
                {
                  id: "monthly" as const,
                  title: "专报",
                  desc: "帮助您深度分析事件整体情况，包含舆情概述、传播情况、舆论观点及研判建议。",
                  icon: <Layers className="w-5 h-5 text-purple-600" />,
                },
              ].map((item) => {
                const isSelected = reportType === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => onReportTypeChange(item.id)}
                    className={`flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? "border-[#8C6B39] bg-[#FAF9F5] shadow-xs"
                        : "border-gray-200 bg-white hover:bg-gray-50/50 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-center h-5 shrink-0 mt-0.5">
                      <div
                        className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-all ${
                          isSelected ? "border-[#8C6B39] bg-[#8C6B39]" : "border-gray-300 bg-white"
                        }`}
                      >
                        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                    </div>
                    <div className={`p-2 rounded-md shrink-0 ${isSelected ? "bg-[#8C6B39]/10" : "bg-gray-100"}`}>
                      {item.icon}
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="font-bold text-gray-900 text-[14.5px] leading-tight">
                        {item.title}
                      </span>
                      <span className="text-gray-500 text-xs leading-relaxed">
                        {item.desc}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 mt-6">
              <button
                onClick={onCloseConfigReportModal}
                className="bg-[#E5E5E5] hover:bg-gray-300 text-gray-800 text-[13px] font-medium px-5 py-2 rounded transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => {
                  const mappedType: EventReportType =
                    reportType === "daily"
                      ? "速报"
                      : reportType === "weekly"
                      ? "简析"
                      : reportType === "monthly"
                      ? "专报"
                      : "快报";
                  onConfirmGenerateReport(mappedType);
                }}
                className="bg-[#593E1A] hover:bg-[#342411] text-white text-[13px] font-bold px-5 py-2 rounded shadow transition-all cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. REPORT GENERATING PROGRESS MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm flex flex-col items-center justify-center p-8 relative animate-in zoom-in-95 duration-200">
            <button
              onClick={onCloseReportModal}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            {reportStatus === "generating" ? (
              <>
                <Loader2 className="w-12 h-12 text-[#8C6B39] animate-spin mb-4" />
                <h3 className="text-[16px] font-bold text-gray-900 mb-1">报告生成中，请稍后</h3>
                <button
                  onClick={onCloseReportModal}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-2 rounded-[3px] text-[13px] font-medium transition-colors mt-5"
                >
                  关闭后台运行
                </button>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-4 animate-in scale-in-90 duration-300" />
                <h3 className="text-[16px] font-bold text-gray-900 mb-6">报告已生成</h3>
                <button
                  onClick={onCloseReportModal}
                  className="bg-[#8C6B39] hover:bg-[#A9844A] text-white px-6 py-2 rounded-[3px] text-[13px] font-bold shadow-2xs transition-colors"
                >
                  点击查看
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 8. QUOTA LIMIT MANAGEMENT MODAL */}
      {quotaModalContext && (() => {
        const modalDisplayTopics = topicsList.filter(
          (t) =>
            !t.isExpert &&
            !t.isPropagation &&
            (t.status === "updating" || closedInQuotaModalIds.includes(t.id))
        );
        const activeSelectedCount = selectedCloseTopicIds.filter((id) =>
          topicsList.some((t) => t.id === id && t.status === "updating")
        ).length;
        const remainingAfterSelected = selfUpdatingCount - activeSelectedCount;
        const canProceed =
          selfUpdatingCount < selfUpdatingLimit ||
          remainingAfterSelected < selfUpdatingLimit;

        const targetVerb =
          quotaModalContext.kind === "reopen"
            ? "开启话题"
            : quotaModalContext.kind === "convert"
            ? "转为自建话题"
            : "新建话题汇总";

        const primaryBtnLabel =
          selfUpdatingCount < selfUpdatingLimit
            ? activeSelectedCount > 0
              ? `关闭选中并继续${targetVerb} (${activeSelectedCount})`
              : `继续${targetVerb}`
            : activeSelectedCount > 0
            ? `关闭选中并去${targetVerb} (${activeSelectedCount})`
            : `继续${targetVerb}`;

        return (
          <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-in fade-in duration-150 font-sans">
            <div className="bg-white border border-[#E2DCCE] rounded-lg shadow-xl w-full max-w-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
              <div className="px-5 py-3.5 border-b border-[#ECE6DB] bg-[#FCFBF8] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-1 h-4 bg-[#8C6B39] rounded-sm inline-block" />
                  <h3 className="text-[15px] font-bold text-[#2C2218]">
                    自建话题启用配额管理
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold px-2.5 py-0.5 rounded border ${
                      selfUpdatingCount >= selfUpdatingLimit
                        ? "bg-red-50 border-red-200 text-[#C44536]"
                        : "bg-emerald-50 border-emerald-200 text-[#2E7D5B]"
                    }`}
                  >
                    已启用 {selfUpdatingCount} / {selfUpdatingLimit}
                  </span>
                  <button
                    type="button"
                    onClick={onCloseQuotaModal}
                    className="text-gray-400 hover:text-[#2C2218] p-1 rounded transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-5 pt-4 pb-3">
                {selfUpdatingCount >= selfUpdatingLimit ? (
                  <div className="bg-red-50/90 border border-red-200/90 rounded-md px-3.5 py-2.5 flex items-center gap-2 text-[#9E2A1F]">
                    <AlertCircle className="w-4 h-4 shrink-0 text-[#C44536]" />
                    <span className="font-semibold text-[13px]">
                      启用数量已达上限，请关闭话题。
                    </span>
                  </div>
                ) : (
                  <div className="bg-emerald-50/90 border border-emerald-200 rounded-md px-3.5 py-2.5 flex items-center gap-2 text-[#1F5F44]">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E7D5B]" />
                    <span className="font-semibold text-[13px]">
                      已释放可用名额，可继续{targetVerb}。
                    </span>
                  </div>
                )}
              </div>

              <div className="px-5 pb-4">
                <div className="border border-[#E2DCCE] rounded-lg overflow-hidden max-h-[280px] overflow-y-auto divide-y divide-[#F0EBE0] bg-white">
                  {modalDisplayTopics.length === 0 ? (
                    <div className="py-10 text-center text-xs text-gray-400">
                      暂无开启中的自建话题
                    </div>
                  ) : (
                    modalDisplayTopics.map((topic) => {
                      const isUpdating = topic.status === "updating";
                      const isChecked =
                        isUpdating && selectedCloseTopicIds.includes(topic.id);

                      return (
                        <div
                          key={topic.id}
                          onClick={() => {
                            if (isUpdating) onToggleQuotaTopicCheckbox(topic.id);
                          }}
                          className={`px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
                            isUpdating
                              ? isChecked
                                ? "bg-[#FAF6EE] cursor-pointer"
                                : "hover:bg-[#FAF7F0]/70 cursor-pointer"
                              : "bg-[#F9F8F5] opacity-75"
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={!isUpdating}
                              onChange={() => {}}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isUpdating) onToggleQuotaTopicCheckbox(topic.id);
                              }}
                              className="mt-1 h-4 w-4 rounded border-[#C8BCAA] accent-[#593E1A] cursor-pointer disabled:cursor-not-allowed shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-[13.5px] font-semibold truncate ${
                                    isUpdating ? "text-[#2C2218]" : "text-gray-400 line-through"
                                  }`}
                                  title={topic.name}
                                >
                                  {topic.name}
                                </span>
                                {isUpdating ? (
                                  <span className="inline-flex items-center text-[10.5px] font-semibold text-[#2E7D5B] bg-[#2E7D5B]/10 border border-[#2E7D5B]/20 px-1.5 py-0.5 rounded shrink-0">
                                    更新中
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center text-[10.5px] font-semibold text-[#8C6B39] bg-[#FAF6EE] border border-[#E2DCCE] px-1.5 py-0.5 rounded shrink-0">
                                    已关闭
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-gray-500 font-mono tabular-nums">
                                <span>{topic.startDate} ~ {topic.endDate}</span>
                                <span>{topic.totalCount.toLocaleString()} 条</span>
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                            {isUpdating ? (
                              <button
                                type="button"
                                onClick={() => onInlineCloseInQuotaModal(topic.id)}
                                className="px-3 py-1.5 rounded-md border border-[#E6B8B3] bg-red-50/70 hover:bg-[#C44536] text-[#C44536] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                关闭话题
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400 font-medium px-2">
                                已关闭
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#ECE6DB] bg-[#FCFBF8] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onCloseQuotaModal}
                  className="bg-white hover:bg-[#FAF7F0] text-gray-700 border border-[#DED6C6] text-xs font-medium px-4 py-2 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={onConfirmQuotaModalProceed}
                  className={`text-xs font-semibold px-4 py-2 rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                    canProceed
                      ? "bg-[#593E1A] hover:bg-[#342411] text-white cursor-pointer shadow-2xs"
                      : "bg-[#D2C9BA] text-white cursor-not-allowed"
                  }`}
                >
                  <span>{primaryBtnLabel}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};
