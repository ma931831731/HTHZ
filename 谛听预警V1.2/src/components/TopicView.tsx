import React, { useState, useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { initialTopics } from "../data";
import { Topic, EventReportType } from "../types/topic";
import { TopicListView, TopicTypeFilter } from "./topics/TopicListView";
import { TopicDetailView } from "./topics/TopicDetailView";
import { TopicCreateView } from "./TopicCreateView";
import { TopicEditView } from "./TopicEditView";
import { TopicModals, QuotaModalContext } from "./topics/TopicModals";
import { ScrollToTopButton } from "./ScrollToTopButton";

interface TopicViewProps {
  onBackToHome?: () => void;
}

export const TopicView: React.FC<TopicViewProps> = ({ onBackToHome }) => {
  const location = useLocation();
  const autoOpenTopicId = (location.state as any)?.autoOpenTopicId;
  const startAggregatingFromRoute = Boolean(
    (location.state as any)?.startAggregating
  );

  // View state: list | detail | create | edit
  const [activeSubview, setActiveSubview] = useState<"list" | "detail" | "create" | "edit">("list");
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [editFromDetail, setEditFromDetail] = useState(false);

  // Topics dataset
  const [topicsList, setTopicsList] = useState<Topic[]>(() => {
    try {
      const saved = localStorage.getItem("diting_topics_list_v1");
      if (saved) return JSON.parse(saved);
    } catch {}
    return initialTopics;
  });

  useEffect(() => {
    try {
      localStorage.setItem("diting_topics_list_v1", JSON.stringify(topicsList));
    } catch {}
  }, [topicsList]);

  // Quota constants
  const SELF_UPDATING_LIMIT = 3;
  const SELF_TOTAL_LIMIT = 30;
  const ALL_UPDATING_LIMIT = 10;

  // Aggregate counters
  const selfTopics = useMemo(
    () => topicsList.filter((t) => !t.isExpert && !t.isPropagation),
    [topicsList]
  );
  const selfTotalCount = selfTopics.length;
  const selfUpdatingCount = selfTopics.filter((t) => t.status === "updating").length;

  const allTotalCount = topicsList.length;
  const allUpdatingCount = topicsList.filter((t) => t.status === "updating").length;
  const allStoppedCount = topicsList.filter((t) => t.status !== "updating").length;

  // List filters & view mode
  const [topicTypeFilter, setTopicTypeFilter] = useState<TopicTypeFilter>("all");
  const [topicStatusFilter, setTopicStatusFilter] = useState<"all" | "updating" | "historical">("all");
  const [topicNameFilter, setTopicNameFilter] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [listPage, setListPage] = useState(1);
  const [listPageSize, setListPageSize] = useState(12);

  // Detail view state
  const [detailSubMode, setDetailSubMode] = useState<"propagation" | "all-info" | "comments">("propagation");
  const [detailTab, setDetailTab] = useState("summary");
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [isAggregating, setIsAggregating] = useState(false);
  const [currentAggStep, setCurrentAggStep] = useState(35);

  // Toast message
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Auto open from router state (支持从监测方案列表发起 AI 分析后直接跳转进入话题分析页)
  useEffect(() => {
    if (!autoOpenTopicId) return;
    let match = topicsList.find((t) => t.id === autoOpenTopicId);
    if (!match) {
      try {
        const saved = localStorage.getItem("diting_topics_list_v1");
        if (saved) {
          const parsed: Topic[] = JSON.parse(saved);
          const found = parsed.find((t) => t.id === autoOpenTopicId);
          if (found) {
            setTopicsList(parsed);
            match = found;
          }
        }
      } catch {}
    }
    if (match) {
      setSelectedTopic(match);
      setDetailSubMode("propagation");
      setActiveSubview("detail");
      if (startAggregatingFromRoute) {
        setCurrentAggStep(1);
        setIsAggregating(true);
        setIsAiPanelOpen(true);
      }
    }
  }, [autoOpenTopicId, startAggregatingFromRoute]);

  // Modals state
  const [deleteConfirmTopic, setDeleteConfirmTopic] = useState<Topic | null>(null);
  const [closeConfirmTopic, setCloseConfirmTopic] = useState<Topic | null>(null);
  const [openConfirmTopic, setOpenConfirmTopic] = useState<Topic | null>(null);
  const [openEndDate, setOpenEndDate] = useState("");
  const [openEndDateError, setOpenEndDateError] = useState<string | null>(null);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showConfigReportModal, setShowConfigReportModal] = useState(false);
  const [reportType, setReportType] = useState<"express" | "daily" | "weekly" | "monthly">("express");
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportStatus, setReportStatus] = useState<"generating" | "success">("generating");

  // Quota modal state
  const [quotaModalContext, setQuotaModalContext] = useState<QuotaModalContext | null>(null);
  const [selectedCloseTopicIds, setSelectedCloseTopicIds] = useState<string[]>([]);
  const [closedInQuotaModalIds, setClosedInQuotaModalIds] = useState<string[]>([]);

  // Open topic date calculation
  const getOpenTopicDateBounds = () => {
    const today = new Date();
    const minDate = today.toISOString().slice(0, 10);
    const maxDateObj = new Date(today);
    maxDateObj.setMonth(maxDateObj.getMonth() + 1);
    const maxDate = maxDateObj.toISOString().slice(0, 10);
    return { minDate, maxDate };
  };
  const { minDate, maxDate } = getOpenTopicDateBounds();

  // Create topic attempt
  const handleAttemptCreateSelfTopic = () => {
    setTopicModalOpen(false);
    setShowContactModal(false);
    if (selfTotalCount >= SELF_TOTAL_LIMIT) {
      showToast(`自建话题已达到 ${SELF_TOTAL_LIMIT} 个上限，请先删除部分历史话题后再新建`);
      return;
    }
    if (selfUpdatingCount >= SELF_UPDATING_LIMIT) {
      setSelectedCloseTopicIds([]);
      setClosedInQuotaModalIds([]);
      setQuotaModalContext({ kind: "create" });
      return;
    }
    setActiveSubview("create");
  };

  const handleAttemptCreateFromToolbar = () => {
    if (selfTotalCount >= SELF_TOTAL_LIMIT) {
      showToast(`自建话题已达到 ${SELF_TOTAL_LIMIT} 个上限，请先删除部分历史话题后再新建`);
      return;
    }
    if (selfUpdatingCount >= SELF_UPDATING_LIMIT) {
      setSelectedCloseTopicIds([]);
      setClosedInQuotaModalIds([]);
      setQuotaModalContext({ kind: "create" });
      return;
    }
    setActiveSubview("create");
  };

  // Open topic attempt
  const handleAttemptOpenTopic = (topic: Topic) => {
    if (selfUpdatingCount >= SELF_UPDATING_LIMIT) {
      setSelectedCloseTopicIds([]);
      setClosedInQuotaModalIds([]);
      setQuotaModalContext({ kind: "reopen", topic });
      return;
    }
    const { maxDate: nextMonthDate } = getOpenTopicDateBounds();
    setOpenEndDate(nextMonthDate);
    setOpenEndDateError(null);
    setOpenConfirmTopic(topic);
  };

  const handleConfirmOpen = () => {
    if (!openConfirmTopic) return;
    if (!openEndDate) {
      setOpenEndDateError("请选择话题结束时间（截止日期）");
      return;
    }
    if (openEndDate < minDate) {
      setOpenEndDateError(`话题结束时间不可早于今天（${minDate}）`);
      return;
    }
    if (openEndDate > maxDate) {
      setOpenEndDateError(`话题结束时间不可超过今天起一个月后（${maxDate}）`);
      return;
    }

    setTopicsList((prev) =>
      prev.map((t) =>
        t.id === openConfirmTopic.id
          ? { ...t, status: "updating", endDate: openEndDate }
          : t
      )
    );
    if (selectedTopic && selectedTopic.id === openConfirmTopic.id) {
      setSelectedTopic({
        ...selectedTopic,
        status: "updating",
        endDate: openEndDate,
      });
    }
    const reopenedName = openConfirmTopic.name;
    setOpenConfirmTopic(null);
    setOpenEndDateError(null);
    showToast(`话题「${reopenedName}」已开启，截止至 ${openEndDate}`);
  };

  // Quota modal actions
  const handleToggleQuotaTopicCheckbox = (id: string) => {
    setSelectedCloseTopicIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleInlineCloseInQuotaModal = (topicId: string) => {
    setTopicsList((prev) =>
      prev.map((t) => (t.id === topicId ? { ...t, status: "closed" } : t))
    );
    if (selectedTopic && selectedTopic.id === topicId) {
      setSelectedTopic({ ...selectedTopic, status: "closed" });
    }
    setSelectedCloseTopicIds((prev) => prev.filter((id) => id !== topicId));
    setClosedInQuotaModalIds((prev) =>
      prev.includes(topicId) ? prev : [...prev, topicId]
    );
    showToast("已成功关闭该自建话题，释放 1 个启用名额");
  };

  const handleConfirmQuotaModalProceed = () => {
    if (!quotaModalContext) return;
    if (selectedCloseTopicIds.length > 0) {
      setTopicsList((prev) =>
        prev.map((t) =>
          selectedCloseTopicIds.includes(t.id) ? { ...t, status: "closed" } : t
        )
      );
      if (selectedTopic && selectedCloseTopicIds.includes(selectedTopic.id)) {
        setSelectedTopic({ ...selectedTopic, status: "closed" });
      }
    }
    const currentKind = quotaModalContext.kind;
    const targetTopic = quotaModalContext.topic;
    setQuotaModalContext(null);
    setSelectedCloseTopicIds([]);
    setClosedInQuotaModalIds([]);

    if (currentKind === "create") {
      setActiveSubview("create");
    } else if (currentKind === "reopen" && targetTopic) {
      const { maxDate: nextMonthDate } = getOpenTopicDateBounds();
      setOpenEndDate(nextMonthDate);
      setOpenEndDateError(null);
      setOpenConfirmTopic(targetTopic);
    }
  };

  // Report generation helper
  const handleConfirmGenerateReport = (mappedType: EventReportType) => {
    const topicName = selectedTopic?.name || "热点话题";
    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);

    setShowConfigReportModal(false);
    setShowReportModal(true);
    setReportStatus("generating");

    setTimeout(() => {
      try {
        const raw = localStorage.getItem("diting_reports_v1");
        const arr = raw ? JSON.parse(raw) : [];
        arr.unshift({
          id: `rep-topic-${Date.now()}`,
          title: `《关于“${topicName}”的舆情${mappedType}》`,
          type: mappedType,
          sourceType: "topic",
          sourceId: selectedTopic ? String(selectedTopic.id) : undefined,
          sourceName: topicName,
          periodText: `${selectedTopic?.startDate || "2026-10-12"} ~ ${selectedTopic?.endDate || "2026-10-22"}`,
          generatedTime: nowStr,
          creator: "话题分析生成",
          fileSize: `${(Math.random() * 2.1 + 1.1).toFixed(1)} MB`,
          downloads: 0,
        });
        localStorage.setItem("diting_reports_v1", JSON.stringify(arr));
      } catch {}

      setReportStatus("success");
      showToast("报告生成成功，已同步归档至「报告库」");
    }, 1800);
  };

  const handleCopyEventDescription = (customText?: string) => {
    const textToCopy =
      customText ||
      `近期，针对陕西省高质量发展及重大民生基础设施建设的讨论持续升温。全网多平台对重点项目推进、文旅融合创新及政务数字化服务转型展开广泛传播与深入研判。主流媒体强化政策解读与正面宣传，网民互动积极，整体舆情态势平稳可控，正向引导成效显著。`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    }
    showToast("事件概述已复制到剪贴板");
  };

  const scrollToSection = (sectionId: string) => {
    setDetailTab(sectionId);
    const targetElement = document.getElementById(sectionId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 font-sans select-none relative bg-[#F8F6F0] w-full">
      {/* 1. TOPIC LIST VIEW */}
      {activeSubview === "list" && (
        <TopicListView
          topicsList={topicsList}
          selfTotalLimit={SELF_TOTAL_LIMIT}
          selfUpdatingLimit={ALL_UPDATING_LIMIT}
          selfTotalCount={allTotalCount}
          selfUpdatingCount={allUpdatingCount}
          selfHistoricalCount={allStoppedCount}
          topicTypeFilter={topicTypeFilter}
          topicStatusFilter={topicStatusFilter}
          topicNameFilter={topicNameFilter}
          listPage={listPage}
          listPageSize={listPageSize}
          viewMode={viewMode}
          onSetTypeFilter={setTopicTypeFilter}
          onSetStatusFilter={setTopicStatusFilter}
          onSetNameFilter={setTopicNameFilter}
          onSetListPage={setListPage}
          onSetListPageSize={setListPageSize}
          onSetViewMode={setViewMode}
          onSelectTopic={(topic) => {
            setSelectedTopic(topic);
            setDetailSubMode("propagation");
            setCurrentAggStep(35);
            setIsAggregating(false);
            setActiveSubview("detail");
          }}
          onOpenCreate={() => {
            setShowContactModal(false);
            handleAttemptCreateSelfTopic();
          }}
          onEditTopic={(topic) => {
            setSelectedTopic(topic);
            setEditFromDetail(false);
            setActiveSubview("edit");
          }}
          onAttemptOpenTopic={handleAttemptOpenTopic}
          onCloseTopic={(topic) => setCloseConfirmTopic(topic)}
          onDeleteTopic={(topic) => setDeleteConfirmTopic(topic)}
        />
      )}

      {/* 2. TOPIC DETAIL VIEW */}
      {activeSubview === "detail" && selectedTopic && (
        <TopicDetailView
          selectedTopic={selectedTopic}
          detailSubMode={detailSubMode}
          detailTab={detailTab}
          currentAggStep={currentAggStep}
          isAggregating={isAggregating}
          isAiPanelOpen={isAiPanelOpen}
          onBackToList={() => setActiveSubview("list")}
          onChangeSubMode={setDetailSubMode}
          onTabClick={scrollToSection}
          onEditTopic={() => {
            setEditFromDetail(true);
            setActiveSubview("edit");
          }}
          onAttemptOpenTopic={() => handleAttemptOpenTopic(selectedTopic)}
          onCloseTopic={() => setCloseConfirmTopic(selectedTopic)}
          onDeleteTopic={() => setDeleteConfirmTopic(selectedTopic)}
          onConvertAiToHub={() => {
            const converted: Topic = {
              ...selectedTopic,
              isPropagation: false,
              isExpert: false,
            };
            setTopicsList((prev) =>
              prev.map((t) => (t.id === converted.id ? converted : t))
            );
            setSelectedTopic(converted);
            showToast("已一键转为话题汇总，已解锁媒体观点、网民观点、评论与转发分析");
          }}
          onToggleAiPanel={() => setIsAiPanelOpen(!isAiPanelOpen)}
          onStartAggregation={() => {
            setIsAiPanelOpen(true);
            setIsAggregating(true);
            setCurrentAggStep(1);
            showToast("已启动全网 8 大步骤 34 项深度汇总工作流...");
          }}
          onStepComplete={(s) => setCurrentAggStep(s)}
          onFinishAggregation={() => {
            setIsAggregating(false);
            setCurrentAggStep(35);
            showToast("全网 8 大步骤 34 项深度汇总已全部完成！");
          }}
          onOpenReportModal={() => setShowConfigReportModal(true)}
          onCopyEventDescription={handleCopyEventDescription}
          onShowToast={showToast}
        />
      )}

      {/* 3. CREATE TOPIC WORKBENCH */}
      {activeSubview === "create" && (
        <TopicCreateView
          onBack={() => setActiveSubview("list")}
          existingTopics={topicsList}
          selfUpdatingCount={selfUpdatingCount}
          onSaveTopic={(newTopic) => {
            setTopicsList((prev) => [newTopic, ...prev]);
            setSelectedTopic(newTopic);
            setDetailSubMode("propagation");
            setCurrentAggStep(1);
            setIsAggregating(true);
            setIsAiPanelOpen(true);
            setActiveSubview("detail");
            showToast(`话题汇总「${newTopic.name}」已创建并开始深度汇总`);
          }}
        />
      )}

      {/* 4. EDIT TOPIC WORKBENCH */}
      {activeSubview === "edit" && (
        <TopicEditView
          onBack={() => setActiveSubview(editFromDetail ? "detail" : "list")}
          topic={selectedTopic}
          mode="edit"
          existingTopics={topicsList}
          selfUpdatingCount={selfUpdatingCount}
          onSaveTopic={(updatedTopic) => {
            setTopicsList((prev) =>
              prev.map((t) => (t.id === updatedTopic.id ? updatedTopic : t))
            );
            setSelectedTopic(updatedTopic);
            setActiveSubview(editFromDetail ? "detail" : "list");
            showToast(`话题「${updatedTopic.name}」配置已更新保存`);
          }}
        />
      )}

      {/* 5. MODALS & OVERLAYS */}
      <TopicModals
        deleteConfirmTopic={deleteConfirmTopic}
        onCloseDeleteConfirm={() => setDeleteConfirmTopic(null)}
        onConfirmDelete={(topic) => {
          setTopicsList((prev) => prev.filter((t) => t.id !== topic.id));
          if (selectedTopic && selectedTopic.id === topic.id) {
            setActiveSubview("list");
            setSelectedTopic(null);
          }
          setDeleteConfirmTopic(null);
          showToast(`话题「${topic.name}」已删除`);
        }}
        closeConfirmTopic={closeConfirmTopic}
        onCloseCloseConfirm={() => setCloseConfirmTopic(null)}
        onConfirmClose={(topic) => {
          setTopicsList((prev) =>
            prev.map((t) => (t.id === topic.id ? { ...t, status: "closed" } : t))
          );
          if (selectedTopic && selectedTopic.id === topic.id) {
            setSelectedTopic({ ...selectedTopic, status: "closed" });
            setDetailSubMode("propagation");
          }
          setCloseConfirmTopic(null);
          showToast(`话题「${topic.name}」已关闭`);
        }}
        openConfirmTopic={openConfirmTopic}
        openEndDate={openEndDate}
        openEndDateError={openEndDateError}
        onCloseOpenConfirm={() => {
          setOpenConfirmTopic(null);
          setOpenEndDateError(null);
        }}
        onOpenEndDateChange={(val) => {
          setOpenEndDate(val);
          if (openEndDateError) setOpenEndDateError(null);
        }}
        onConfirmOpen={handleConfirmOpen}
        minDate={minDate}
        maxDate={maxDate}
        topicModalOpen={topicModalOpen}
        onCloseTopicModal={() => {
          setTopicModalOpen(false);
          setShowContactModal(false);
        }}
        onAttemptCreateSelfTopic={handleAttemptCreateSelfTopic}
        onOpenContactModal={() => setShowContactModal(true)}
        showContactModal={showContactModal}
        onCloseContactModal={() => setShowContactModal(false)}
        showConfigReportModal={showConfigReportModal}
        reportType={reportType}
        onCloseConfigReportModal={() => setShowConfigReportModal(false)}
        onReportTypeChange={setReportType}
        onConfirmGenerateReport={handleConfirmGenerateReport}
        showReportModal={showReportModal}
        reportStatus={reportStatus}
        onCloseReportModal={() => setShowReportModal(false)}
        quotaModalContext={quotaModalContext}
        topicsList={topicsList}
        selfUpdatingCount={selfUpdatingCount}
        selfUpdatingLimit={SELF_UPDATING_LIMIT}
        selectedCloseTopicIds={selectedCloseTopicIds}
        closedInQuotaModalIds={closedInQuotaModalIds}
        onCloseQuotaModal={() => setQuotaModalContext(null)}
        onToggleQuotaTopicCheckbox={handleToggleQuotaTopicCheckbox}
        onInlineCloseInQuotaModal={handleInlineCloseInQuotaModal}
        onConfirmQuotaModalProceed={handleConfirmQuotaModalProceed}
      />

      {/* Global Toast */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-white border border-[#E2DCCE] text-gray-800 px-5 py-2.5 rounded-lg shadow-lg flex items-center gap-2.5 z-[300] animate-in fade-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 text-[#8C6B39] shrink-0" />
          <span className="font-semibold text-[13px]">{toastMessage}</span>
        </div>
      )}

      <ScrollToTopButton />
    </div>
  );
};
