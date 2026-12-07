import React, { useState } from "react";
import {
  X,
  Play,
  RotateCcw,
  Copy,
  Clock,
  Sliders,
  UserCheck,
  Building2,
  AppWindow,
  CheckCircle2,
  PauseCircle,
} from "lucide-react";
import {
  MtTopicItem,
  MtExecutionTask,
  MtTopicCreationParams,
  formatDuration,
} from "./mtMockData";

interface MtTopicTaskDrawerProps {
  topic: MtTopicItem;
  onClose: () => void;
  onUpdateTopic: (updated: MtTopicItem) => void;
  onShowToast: (msg: string) => void;
}

export const MtTopicTaskDrawer: React.FC<MtTopicTaskDrawerProps> = ({
  topic,
  onClose,
  onUpdateTopic,
  onShowToast,
}) => {
  const [tab, setTab] = useState<"tasks" | "params">("tasks");

  const totalDurationSec = topic.executionTasks.reduce(
    (sum, t) => sum + (t.durationSeconds || 0),
    0
  );
  const completedCount = topic.executionTasks.filter((t) => t.status === "已完成").length;
  const runningCount = topic.executionTasks.filter((t) => t.status === "执行中").length;
  const skippedCount = topic.executionTasks.filter((t) => t.status === "已跳过").length;

  const nowStr = () => new Date().toISOString().replace("T", " ").slice(0, 19);

  const handleRerunTask = (taskId: string) => {
    const start = nowStr();
    const simSec = 18 + Math.floor(Math.random() * 45);
    const endDate = new Date(Date.now() + simSec * 1000)
      .toISOString()
      .replace("T", " ")
      .slice(0, 19);

    const nextTasks: MtExecutionTask[] = topic.executionTasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            startTime: start,
            endTime: endDate,
            durationSeconds: simSec,
            status: "已完成",
            processedCount: Math.max(t.processedCount, 120),
          }
        : t
    );
    onUpdateTopic({ ...topic, executionTasks: nextTasks });
    const target = topic.executionTasks.find((t) => t.id === taskId);
    onShowToast(`模块「${target?.moduleName}」已重新执行完成（耗时 ${formatDuration(simSec)}）`);
  };

  const handleRerunAll = () => {
    const start = nowStr();
    const nextTasks: MtExecutionTask[] = topic.executionTasks.map((t, idx) => {
      if (t.status === "已跳过") return t;
      const simSec = 24 + idx * 11;
      const endDate = new Date(Date.now() + (idx + 1) * 32000)
        .toISOString()
        .replace("T", " ")
        .slice(0, 19);
      return {
        ...t,
        startTime: start,
        endTime: endDate,
        durationSeconds: simSec,
        status: "已完成",
      };
    });
    onUpdateTopic({ ...topic, executionTasks: nextTasks, status: "已完成" });
    onShowToast(`已重跑话题「${topic.name}」全部已启用统计任务`);
  };

  const handleToggleParamTask = (
    key: keyof Pick<
      MtTopicCreationParams,
      | "enableDataFission"
      | "enableFirstRelease"
      | "enableTrendAnalysis"
      | "enableMediaAnalysis"
      | "enableSentimentAndOpinion"
      | "enableAiReport"
    >
  ) => {
    const nextVal = !topic.creationParams[key];
    const nextParams: MtTopicCreationParams = {
      ...topic.creationParams,
      [key]: nextVal,
    };
    const nextTasks: MtExecutionTask[] = topic.executionTasks.map((t) => {
      if (t.paramKey !== key) return t;
      if (!nextVal) {
        return {
          ...t,
          triggerParam: `${key} = false`,
          startTime: "-",
          endTime: "-",
          durationSeconds: 0,
          status: "已跳过",
          processedCount: 0,
        };
      }
      const start = nowStr();
      const simSec = 36;
      const end = new Date(Date.now() + simSec * 1000)
        .toISOString()
        .replace("T", " ")
        .slice(0, 19);
      return {
        ...t,
        triggerParam: `${key} = true`,
        startTime: start,
        endTime: end,
        durationSeconds: simSec,
        status: "已完成",
        processedCount: Math.max(topic.dataCount, 50),
      };
    });
    onUpdateTopic({
      ...topic,
      dataFission: key === "enableDataFission" ? nextVal : topic.dataFission,
      creationParams: nextParams,
      executionTasks: nextTasks,
    });
    onShowToast(
      nextVal
        ? `已启用参数 ${key}，对应统计任务已执行完成`
        : `已关闭参数 ${key}，对应统计任务已标记为跳过`
    );
  };

  const paramToggleRows: Array<{
    key:
      | "enableDataFission"
      | "enableFirstRelease"
      | "enableTrendAnalysis"
      | "enableMediaAnalysis"
      | "enableSentimentAndOpinion"
      | "enableAiReport";
    label: string;
    taskName: string;
  }> = [
    { key: "enableDataFission", label: "enableDataFission", taskName: "数据裂变扩散采集" },
    { key: "enableFirstRelease", label: "enableFirstRelease", taskName: "媒体首发溯源定位" },
    { key: "enableTrendAnalysis", label: "enableTrendAnalysis", taskName: "事件趋势（全量/增量）建模" },
    { key: "enableMediaAnalysis", label: "enableMediaAnalysis", taskName: "媒体矩阵与全网热榜分布" },
    { key: "enableSentimentAndOpinion", label: "enableSentimentAndOpinion", taskName: "网民评论采集与情感聚类" },
    { key: "enableAiReport", label: "enableAiReport", taskName: "AI 事件概述与观点研判" },
  ];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(15, 29, 58, 0.35)",
        display: "flex",
        justifyContent: "flex-end",
      }}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="话题参数与执行任务管理"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(960px, 88vw)",
          height: "100%",
          background: "#fff",
          display: "flex",
          flexDirection: "column",
          boxShadow: "-12px 0 40px rgba(8, 32, 71, 0.18)",
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: "16px 22px",
            borderBottom: "1px solid var(--mt-border-light)",
            background: "#f8fbff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 16, color: "var(--mt-text-title)" }}>
                参数逻辑与模块执行监控：{topic.name}
              </strong>
              <span
                className={`mt-tag ${
                  topic.creatorType === "客户自建" ? "success" : "warning"
                }`}
              >
                {topic.creatorType}
              </span>
              <span className="mt-tag progress">{topic.appSystem}</span>
            </div>
            <div
              style={{
                fontSize: 12,
                color: "var(--mt-text-muted)",
                marginTop: 4,
                display: "flex",
                gap: 14,
                flexWrap: "wrap",
              }}
            >
              <span>归属机构：{topic.org}（{topic.orgId}）</span>
              <span>创建人：{topic.creatorName}（{topic.creatorDept}）</span>
            </div>
          </div>
          <button type="button" className="mt-btn" onClick={onClose}>
            <X size={15} />
            <span>关闭</span>
          </button>
        </div>

        {/* Drawer Tabs */}
        <div
          style={{
            padding: "0 22px",
            borderBottom: "1px solid var(--mt-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#fff",
          }}
        >
          <div style={{ display: "flex", gap: 4 }}>
            <button
              type="button"
              className={`mt-page-tab ${tab === "tasks" ? "active" : ""}`}
              onClick={() => setTab("tasks")}
            >
              <Clock size={14} style={{ display: "inline", marginRight: 6, verticalAlign: -2 }} />
              执行时间统计与任务管理
            </button>
            <button
              type="button"
              className={`mt-page-tab ${tab === "params" ? "active" : ""}`}
              onClick={() => setTab("params")}
            >
              <Sliders size={14} style={{ display: "inline", marginRight: 6, verticalAlign: -2 }} />
              创建传递参数与逻辑配置
            </button>
          </div>
          {tab === "tasks" && (
            <button
              type="button"
              className="mt-btn primary"
              style={{ height: 30, fontSize: 12 }}
              onClick={handleRerunAll}
            >
              <RotateCcw size={13} />
              <span>一键重跑全部</span>
            </button>
          )}
        </div>

        {/* Drawer Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: 22, display: "flex", flexDirection: "column", gap: 18 }}>
          {/* 创建人追溯与接入来源卡片 */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 12,
              padding: 14,
              borderRadius: 10,
              border: "1px solid var(--mt-border)",
              background: "#f8fbff",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <AppWindow size={18} color="#145bff" />
              <div>
                <div style={{ fontSize: 11.5, color: "var(--mt-text-muted)" }}>接入业务系统</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--mt-text-title)" }}>
                  {topic.appSystem}
                </div>
                <div style={{ fontSize: 11, fontFamily: "monospace", color: "var(--mt-primary)" }}>
                  {topic.creationParams.appId}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Building2 size={18} color="#0fb4ab" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11.5, color: "var(--mt-text-muted)" }}>用户归属机构</div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: "var(--mt-text-title)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={topic.org}
                >
                  {topic.org}
                </div>
                <div style={{ fontSize: 11, fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                  {topic.orgId}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <UserCheck size={18} color="#7238f2" />
              <div>
                <div style={{ fontSize: 11.5, color: "var(--mt-text-muted)" }}>创建人追溯</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--mt-text-title)" }}>
                  {topic.creatorName}（{topic.creatorType}）
                </div>
                <div style={{ fontSize: 11, color: "var(--mt-text-muted)" }}>
                  {topic.creatorDept}
                </div>
              </div>
            </div>
          </div>

          {tab === "tasks" ? (
            <>
              {/* Execution summary strip */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 8,
                    border: "1px solid var(--mt-border-light)",
                    background: "#fff",
                  }}
                >
                  <div style={{ fontSize: 12, color: "var(--mt-text-muted)" }}>累计执行总耗时</div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 700,
                      color: "var(--mt-primary)",
                      fontFamily: "monospace",
                      marginTop: 4,
                    }}
                  >
                    {formatDuration(totalDurationSec)}
                  </div>
                </div>
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 8,
                    border: "1px solid var(--mt-border-light)",
                    background: "#fff",
                  }}
                >
                  <div style={{ fontSize: 12, color: "var(--mt-text-muted)" }}>已完成模块</div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 700,
                      color: "var(--mt-success)",
                      fontFamily: "monospace",
                      marginTop: 4,
                    }}
                  >
                    {completedCount} / {topic.executionTasks.length}
                  </div>
                </div>
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 8,
                    border: "1px solid var(--mt-border-light)",
                    background: "#fff",
                  }}
                >
                  <div style={{ fontSize: 12, color: "var(--mt-text-muted)" }}>执行中模块</div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 700,
                      color: "var(--mt-warning)",
                      fontFamily: "monospace",
                      marginTop: 4,
                    }}
                  >
                    {runningCount}
                  </div>
                </div>
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 8,
                    border: "1px solid var(--mt-border-light)",
                    background: "#fff",
                  }}
                >
                  <div style={{ fontSize: 12, color: "var(--mt-text-muted)" }}>参数跳过模块</div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 700,
                      color: "var(--mt-text-muted)",
                      fontFamily: "monospace",
                      marginTop: 4,
                    }}
                  >
                    {skippedCount}
                  </div>
                </div>
              </div>

              {/* Execution timing table */}
              <div
                style={{
                  border: "1px solid var(--mt-border)",
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                <div className="mt-table-wrap">
                  <table className="mt-table" style={{ minWidth: 820 }}>
                    <thead>
                      <tr>
                        <th>统计汇总模块</th>
                        <th>对应触发参数</th>
                        <th>开始执行时间</th>
                        <th>执行结束时间</th>
                        <th>耗时统计</th>
                        <th>状态</th>
                        <th className="sticky-right">任务维护</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topic.executionTasks.map((task) => (
                        <tr key={task.id}>
                          <td style={{ fontWeight: 600, color: "var(--mt-text-title)" }}>
                            {task.moduleName}
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--mt-primary)" }}>
                            {task.triggerParam}
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--mt-text-muted)" }}>
                            {task.startTime}
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--mt-text-muted)" }}>
                            {task.endTime}
                          </td>
                          <td style={{ fontFamily: "monospace", fontWeight: 600, fontSize: 12.5 }}>
                            {formatDuration(task.durationSeconds)}
                          </td>
                            <td>
                              <span
                                className={`mt-tag ${
                                  task.status === "已完成"
                                    ? "success"
                                    : task.status === "执行中"
                                      ? "progress"
                                      : task.status === "失败"
                                        ? "danger"
                                        : ""
                                }`}
                              >
                                {task.status}
                              </span>
                            </td>
                            <td className="sticky-right">
                              <button
                                type="button"
                                className="mt-btn text"
                                onClick={() => handleRerunTask(task.id)}
                              >
                                <Play size={12} />
                                <span>{task.status === "已跳过" ? "立即执行" : "重跑"}</span>
                              </button>
                            </td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Parameter-to-Task toggle mapping */}
              <div
                style={{
                  border: "1px solid var(--mt-border)",
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                <div className="mt-table-banner">
                  <strong style={{ color: "var(--mt-text-title)" }}>
                    任务开关参数管理（修改后实时联动右侧统计模块任务）
                  </strong>
                </div>
                <table className="mt-table">
                  <thead>
                    <tr>
                      <th>入参字段</th>
                      <th>对应统计汇总任务</th>
                      <th>当前参数值</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paramToggleRows.map((row) => {
                      const enabled = topic.creationParams[row.key];
                      return (
                        <tr key={row.key}>
                          <td style={{ fontFamily: "monospace", color: "var(--mt-primary)", fontWeight: 600 }}>
                            {row.label}
                          </td>
                          <td style={{ fontWeight: 600, color: "var(--mt-text-title)" }}>
                            {row.taskName}
                          </td>
                          <td>
                            <span className={`mt-tag ${enabled ? "success" : ""}`}>
                              {enabled ? "true（执行）" : "false（跳过）"}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="mt-btn text"
                              onClick={() => handleToggleParamTask(row.key)}
                            >
                              {enabled ? (
                                <>
                                  <PauseCircle size={13} />
                                  <span>停用该任务</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 size={13} />
                                  <span>启用并执行</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Raw Creation Payload JSON */}
              <div
                style={{
                  border: "1px solid var(--mt-border)",
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                <div className="mt-table-banner">
                  <strong style={{ color: "var(--mt-text-title)" }}>
                    话题创建完整入参报文（JSON）
                  </strong>
                  <button
                    type="button"
                    className="mt-btn"
                    style={{ height: 28, fontSize: 12 }}
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(JSON.stringify(topic.creationParams, null, 2))
                        .catch(() => {});
                      onShowToast("已复制话题创建入参 JSON");
                    }}
                  >
                    <Copy size={13} />
                    <span>复制 JSON</span>
                  </button>
                </div>
                <pre
                  style={{
                    margin: 0,
                    padding: 16,
                    background: "#0b1730",
                    color: "#d7ecff",
                    fontSize: 12,
                    fontFamily: "monospace",
                    lineHeight: 1.6,
                    overflowX: "auto",
                  }}
                >
                  {JSON.stringify(topic.creationParams, null, 2)}
                </pre>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
