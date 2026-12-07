import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  MessageSquareText,
  Settings,
  Activity,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  RotateCcw,
  ArrowLeft,
  X,
  Database,
  Server,
  Layers,
  Flame,
  CheckCircle2,
  PauseCircle,
  AppWindow,
  Clock,
  Sliders,
} from "lucide-react";
import "./mt-admin/mtAdmin.css";
import {
  INITIAL_MT_TOPICS,
  INITIAL_MT_SYSTEM_PARAMS,
  INITIAL_MT_ORG_TEMPLATES,
  INITIAL_MT_WORKORDERS,
  MT_BUSINESS_APPS,
  MtTopicItem,
  MtSystemParam,
  MtOrgTemplate,
  formatDuration,
} from "./mt-admin/mtMockData";
import { MtTopicCreateView } from "./mt-admin/MtTopicCreateView";
import { MtTopicDetailView } from "./mt-admin/MtTopicDetailView";
import { MtTopicTaskDrawer } from "./mt-admin/MtTopicTaskDrawer";

type MtRoute =
  | "dashboard"
  | "business-apps"
  | "topics"
  | "topic-create"
  | "topic-detail"
  | "workorders"
  | "org-templates"
  | "system-params"
  | "es-monitor"
  | "mq-monitor";

export const MtAdminView: React.FC = () => {
  const navigate = useNavigate();

  // Navigation state (default to 话题列表)
  const [activeRoute, setActiveRoute] = useState<MtRoute>("topics");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    workorders: false,
    topics: true,
    config: true,
    monitor: false,
  });

  // Data state
  const [topics, setTopics] = useState<MtTopicItem[]>(INITIAL_MT_TOPICS);
  const [systemParams, setSystemParams] = useState<MtSystemParam[]>(INITIAL_MT_SYSTEM_PARAMS);
  const [orgTemplates, setOrgTemplates] = useState<MtOrgTemplate[]>(INITIAL_MT_ORG_TEMPLATES);

  // Selected topic for edit / detail / task drawer / duration modal
  const [editingTopic, setEditingTopic] = useState<MtTopicItem | null>(null);
  const [detailTopic, setDetailTopic] = useState<MtTopicItem | null>(null);
  const [taskDrawerTopicId, setTaskDrawerTopicId] = useState<string | null>(null);
  const [durationModalTopicId, setDurationModalTopicId] = useState<string | null>(null);

  // V8 详情页内部切换状态（MT 端复用 V8 话题汇总页面，不接入数解Aistudio）
  const [mtDetailSubMode, setMtDetailSubMode] = useState<"propagation" | "all-info" | "comments">("propagation");
  const [mtDetailTab, setMtDetailTab] = useState("summary");

  // MT 专属创建配置（机构编辑、数据裂变、定时汇总）
  const [mtCreateOrg, setMtCreateOrg] = useState("中共陕西省委网络安全和信息化委员会办公室");
  const [mtCreateOrgEditable, setMtCreateOrgEditable] = useState(true);
  const [mtCreateDataFission, setMtCreateDataFission] = useState(true);
  const [mtCreateScheduledSummary, setMtCreateScheduledSummary] = useState(false);
  const [mtCreateScheduleTime, setMtCreateScheduleTime] = useState("2026-12-08T09:00");

  const toV8Topic = (mt: MtTopicItem): Topic => ({
    id: mt.id,
    name: mt.name,
    status: mt.status === "已关闭" ? "closed" : "updating",
    totalCount: mt.dataCount,
    startDate: mt.startTime.slice(0, 10),
    endDate: mt.endTime.slice(0, 10),
    updateTime: mt.operateTime,
    createdAt: mt.operateTime,
    isPropagation: false,
    isExpert: mt.creatorType === "MT创建",
    keywords: mt.keywords,
    excludeKeywords: mt.excludeKeywords,
    excludePlatforms: mt.excludePlatforms,
    sourceBreakdown: {
      app: 756,
      social: 484,
      web: 184,
      video: 26,
      longVideo: 4,
      interaction: 2,
    },
  });

  // 话题列表 query state
  const [topicTab, setTopicTab] = useState<"active" | "recycle">("active");
  const [qTopicName, setQTopicName] = useState("");
  const [qTopicApp, setQTopicApp] = useState("");
  const [qTopicOrg, setQTopicOrg] = useState("");
  const [qTopicStatus, setQTopicStatus] = useState("");
  const [qCreatorType, setQCreatorType] = useState("");
  const [qTopicOperator, setQTopicOperator] = useState("");

  // 系统参数 query & edit modal
  const [qParamName, setQParamName] = useState("");
  const [qParamCode, setQParamCode] = useState("");
  const [editingParam, setEditingParam] = useState<MtSystemParam | null>(null);
  const [paramDraftValue, setParamDraftValue] = useState("");

  // 机构模板 edit modal
  const [editingTemplate, setEditingTemplate] = useState<MtOrgTemplate | null>(null);
  const [tplDraftLimit, setTplDraftLimit] = useState("50");
  const [tplDraftRunning, setTplDraftRunning] = useState("10");

  // 转交 modal
  const [transferTopic, setTransferTopic] = useState<MtTopicItem | null>(null);
  const [transferTarget, setTransferTarget] = useState("郭树祺");

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Filtered topics
  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      if (topicTab === "active" && t.isRecycled) return false;
      if (topicTab === "recycle" && !t.isRecycled) return false;
      if (qTopicName.trim() && !t.name.toLowerCase().includes(qTopicName.trim().toLowerCase())) {
        return false;
      }
      if (qTopicApp && t.appSystem !== qTopicApp) return false;
      if (qTopicOrg && t.org !== qTopicOrg) return false;
      if (qTopicStatus && t.status !== qTopicStatus) return false;
      if (qCreatorType && t.creatorType !== qCreatorType) return false;
      if (
        qTopicOperator.trim() &&
        !`${t.creatorName} ${t.operator}`.toLowerCase().includes(qTopicOperator.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [topics, topicTab, qTopicName, qTopicApp, qTopicOrg, qTopicStatus, qCreatorType, qTopicOperator]);

  const taskDrawerTopic = useMemo(
    () => topics.find((t) => t.id === taskDrawerTopicId) || null,
    [topics, taskDrawerTopicId]
  );

  const durationModalTopic = useMemo(
    () => topics.find((t) => t.id === durationModalTopicId) || null,
    [topics, durationModalTopicId]
  );

  // Filtered system params
  const filteredParams = useMemo(() => {
    return systemParams.filter((p) => {
      if (qParamName.trim() && !p.name.toLowerCase().includes(qParamName.trim().toLowerCase())) {
        return false;
      }
      if (qParamCode.trim() && !p.code.toLowerCase().includes(qParamCode.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [systemParams, qParamName, qParamCode]);

  const uniqueOrgs = useMemo(
    () => Array.from(new Set(topics.map((t) => t.org))),
    [topics]
  );

  const handleSaveTopic = (saved: MtTopicItem) => {
    setTopics((prev) => {
      const exists = prev.some((t) => t.id === saved.id);
      if (exists) {
        return prev.map((t) => (t.id === saved.id ? saved : t));
      }
      return [saved, ...prev];
    });
    setEditingTopic(null);
    setActiveRoute("topics");
    showToast(`话题「${saved.name}」已保存`);
  };

  const handleToggleTopicStatus = (t: MtTopicItem) => {
    const nextStatus = t.status === "深度更新中" ? "已关闭" : "深度更新中";
    setTopics((prev) =>
      prev.map((item) => (item.id === t.id ? { ...item, status: nextStatus } : item))
    );
    showToast(`话题「${t.name}」已${nextStatus === "已关闭" ? "关闭" : "重新开启"}`);
  };

  const handleDeleteOrRestoreTopic = (t: MtTopicItem) => {
    if (t.isRecycled) {
      setTopics((prev) =>
        prev.map((item) => (item.id === t.id ? { ...item, isRecycled: false } : item))
      );
      showToast(`已从回收站恢复话题「${t.name}」`);
    } else {
      setTopics((prev) =>
        prev.map((item) => (item.id === t.id ? { ...item, isRecycled: true } : item))
      );
      showToast(`话题「${t.name}」已移入话题回收站`);
    }
  };

  const handleSaveParam = () => {
    if (!editingParam) return;
    if (!paramDraftValue.trim()) {
      showToast("参数值不能为空");
      return;
    }
    setSystemParams((prev) =>
      prev.map((p) =>
        p.id === editingParam.id ? { ...p, value: paramDraftValue.trim() } : p
      )
    );
    showToast(`系统参数「${editingParam.name}」已更新为 ${paramDraftValue.trim()} ${editingParam.unit}`);
    setEditingParam(null);
  };

  const handleSaveTemplate = () => {
    if (!editingTemplate) return;
    const tl = Math.max(1, Number(tplDraftLimit) || 30);
    const rl = Math.max(1, Number(tplDraftRunning) || 5);
    setOrgTemplates((prev) =>
      prev.map((tpl) =>
        tpl.id === editingTemplate.id
          ? {
              ...tpl,
              topicLimit: tl,
              runningLimit: rl,
              updatedBy: "马言言",
              updatedAt: new Date().toISOString().replace("T", " ").slice(0, 19),
            }
          : tpl
      )
    );
    showToast(`机构模板「${editingTemplate.templateName}」配额已更新`);
    setEditingTemplate(null);
  };

  const handleConfirmTransfer = () => {
    if (!transferTopic) return;
    setTopics((prev) =>
      prev.map((t) =>
        t.id === transferTopic.id ? { ...t, operator: transferTarget } : t
      )
    );
    showToast(`话题「${transferTopic.name}」已转交给 ${transferTarget}`);
    setTransferTopic(null);
  };

  return (
    <div className="mt-admin-root">
      {/* 72px MT Global Top Header */}
      <header className="mt-global-header">
        <button
          type="button"
          className="mt-brand"
          onClick={() => setActiveRoute("topics")}
          title="返回话题列表"
        >
          <span className="mt-brand-logo">KN</span>
          <span className="mt-brand-copy">
            <strong>康奈网络</strong>
            <small>knwl.cn</small>
          </span>
          <em>MT</em>
        </button>

        <div className="mt-product-title">
          <strong>数据传播力分析系统（汇总）</strong>
        </div>

        <div className="mt-header-user">
          <div className="mt-header-user-info">
            <strong>马言言</strong>
            <small>研发部</small>
          </div>
          <span className="mt-header-avatar">马</span>
          <button
            type="button"
            className="mt-exit-btn"
            onClick={() => navigate("/")}
            title="返回全端原型集成入口"
          >
            <ArrowLeft size={14} />
            <span>返回集成入口</span>
          </button>
        </div>
      </header>

      {/* Main Shell: 216px Left Nav + Workspace */}
      <div className="mt-app-shell">
        <aside className="mt-side-nav">
          <nav aria-label="MT 管理端主导航">
            {/* 工作台 */}
            <div className="mt-nav-group">
              <button
                type="button"
                className={`mt-nav-item ${activeRoute === "dashboard" ? "active" : ""}`}
                onClick={() => setActiveRoute("dashboard")}
              >
                <span className="mt-nav-item-left">
                  <LayoutDashboard size={16} />
                  <span>工作台</span>
                </span>
              </button>
            </div>

            {/* 工单管理 */}
            <div className="mt-nav-group">
              <button
                type="button"
                className="mt-nav-item"
                onClick={() => toggleGroup("workorders")}
              >
                <span className="mt-nav-item-left">
                  <ClipboardList size={16} />
                  <span>工单管理</span>
                </span>
                {expandedGroups.workorders ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
              {expandedGroups.workorders && (
                <div className="mt-nav-sublist">
                  <button
                    type="button"
                    className={`mt-nav-subitem ${activeRoute === "workorders" ? "active" : ""}`}
                    onClick={() => setActiveRoute("workorders")}
                  >
                    <span>工单列表</span>
                  </button>
                </div>
              )}
            </div>

            {/* 业务与机构管理 */}
            <div className="mt-nav-group">
              <button
                type="button"
                className={`mt-nav-item ${activeRoute === "business-apps" ? "active" : ""}`}
                onClick={() => setActiveRoute("business-apps")}
              >
                <span className="mt-nav-item-left">
                  <AppWindow size={16} />
                  <span>业务与机构管理</span>
                </span>
              </button>
            </div>

            {/* 话题管理 */}
            <div className="mt-nav-group">
              <button
                type="button"
                className="mt-nav-item"
                onClick={() => toggleGroup("topics")}
              >
                <span className="mt-nav-item-left">
                  <MessageSquareText size={16} />
                  <span>话题管理</span>
                </span>
                {expandedGroups.topics ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
              {expandedGroups.topics && (
                <div className="mt-nav-sublist">
                  <button
                    type="button"
                    className={`mt-nav-subitem ${
                      activeRoute === "topics" ||
                      activeRoute === "topic-create" ||
                      activeRoute === "topic-detail"
                        ? "active"
                        : ""
                    }`}
                    onClick={() => setActiveRoute("topics")}
                  >
                    <span>话题列表</span>
                  </button>
                </div>
              )}
            </div>

            {/* 配置管理 */}
            <div className="mt-nav-group">
              <button
                type="button"
                className="mt-nav-item"
                onClick={() => toggleGroup("config")}
              >
                <span className="mt-nav-item-left">
                  <Settings size={16} />
                  <span>配置管理</span>
                </span>
                {expandedGroups.config ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
              {expandedGroups.config && (
                <div className="mt-nav-sublist">
                  <button
                    type="button"
                    className={`mt-nav-subitem ${activeRoute === "org-templates" ? "active" : ""}`}
                    onClick={() => setActiveRoute("org-templates")}
                  >
                    <span>机构模板</span>
                  </button>
                  <button
                    type="button"
                    className={`mt-nav-subitem ${activeRoute === "system-params" ? "active" : ""}`}
                    onClick={() => setActiveRoute("system-params")}
                  >
                    <span>系统参数</span>
                  </button>
                </div>
              )}
            </div>

            {/* 服务监控 */}
            <div className="mt-nav-group">
              <button
                type="button"
                className="mt-nav-item"
                onClick={() => toggleGroup("monitor")}
              >
                <span className="mt-nav-item-left">
                  <Activity size={16} />
                  <span>服务监控</span>
                </span>
                {expandedGroups.monitor ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
              {expandedGroups.monitor && (
                <div className="mt-nav-sublist">
                  <button
                    type="button"
                    className={`mt-nav-subitem ${activeRoute === "es-monitor" ? "active" : ""}`}
                    onClick={() => setActiveRoute("es-monitor")}
                  >
                    <span>ES监控</span>
                  </button>
                  <button
                    type="button"
                    className={`mt-nav-subitem ${activeRoute === "mq-monitor" ? "active" : ""}`}
                    onClick={() => setActiveRoute("mq-monitor")}
                  >
                    <span>MQ监控</span>
                  </button>
                </div>
              )}
            </div>
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="mt-workspace">
          {/* 1. 工作台 */}
          {activeRoute === "dashboard" && (
            <div>
              <header className="mt-page-head">
                <div className="mt-title-line">
                  <h1>工作台</h1>
                  <span className="mt-help-dot">i</span>
                  <p className="mt-title-desc">
                    数据传播力分析系统全局运行态势、话题汇总总量与工单调度总览。
                  </p>
                </div>
                <button
                  type="button"
                  className="mt-btn primary"
                  onClick={() => {
                    setEditingTopic(null);
                    setActiveRoute("topic-create");
                  }}
                >
                  <Plus size={14} />
                  <span>创建话题</span>
                </button>
              </header>

              <section className="mt-home-stat-strip">
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon blue">
                    <Layers size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>全部话题数</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      276,780
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon cyan">
                    <Flame size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>动态话题</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      189,353
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon purple">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>静态话题</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      87,427
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon orange">
                    <PauseCircle size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>待处理工单</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      {INITIAL_MT_WORKORDERS.filter((w) => w.status === "处理中").length}
                    </div>
                  </div>
                </div>
              </section>

              <section className="mt-content-section">
                <div className="mt-table-banner">
                  <strong style={{ color: "var(--mt-text-title)" }}>最近深度更新话题</strong>
                  <button
                    type="button"
                    className="mt-btn text"
                    onClick={() => setActiveRoute("topics")}
                  >
                    查看全部话题 →
                  </button>
                </div>
                <div className="mt-table-wrap">
                  <table className="mt-table">
                    <thead>
                      <tr>
                        <th>话题名称</th>
                        <th>归属机构</th>
                        <th>话题来源</th>
                        <th>状态</th>
                        <th>数据量</th>
                        <th>操作时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topics.slice(0, 6).map((t) => (
                        <tr key={t.id}>
                          <td>
                            <button
                              type="button"
                              className="mt-btn text"
                              onClick={() => {
                                setDetailTopic(t);
                                setActiveRoute("topic-detail");
                              }}
                            >
                              {t.name}
                            </button>
                          </td>
                          <td>{t.org}</td>
                          <td>
                            <span className="mt-tag">{t.source}</span>
                          </td>
                          <td>
                            <span
                              className={`mt-tag ${
                                t.status === "深度更新中"
                                  ? "progress"
                                  : t.status === "已完成"
                                    ? "success"
                                    : "warning"
                              }`}
                            >
                              {t.status}
                            </span>
                          </td>
                          <td style={{ fontFamily: "monospace", fontWeight: 600 }}>
                            {t.dataCount.toLocaleString()}
                          </td>
                          <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                            {t.operateTime}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 1.5 业务与机构管理 */}
          {activeRoute === "business-apps" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <header className="mt-page-head">
                <div className="mt-title-line">
                  <h1>业务系统与机构管理</h1>
                  <span className="mt-help-dot">i</span>
                  <p className="mt-title-desc">
                    统一管理接入通用话题组件的各业务系统应用（谛听预警 V8 / H5 / 工单 / 热榜 / 全球眼）及各用户机构配额。
                  </p>
                </div>
              </header>

              <section className="mt-home-stat-strip" style={{ margin: 0 }}>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon blue">
                    <AppWindow size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>已接入业务系统</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      {MT_BUSINESS_APPS.length}
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon cyan">
                    <Layers size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>覆盖用户机构</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      482
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon purple">
                    <Flame size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>累计接入话题</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      276,780
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon orange">
                    <Clock size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>今日新增接入</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      609
                    </div>
                  </div>
                </div>
              </section>

              {/* 接入业务系统列表 */}
              <section className="mt-content-section" style={{ marginTop: 0 }}>
                <div className="mt-table-banner">
                  <strong style={{ color: "var(--mt-text-title)" }}>
                    已接入业务系统应用（按系统维度管理话题）
                  </strong>
                </div>
                <div className="mt-table-wrap">
                  <table className="mt-table" style={{ minWidth: 960 }}>
                    <thead>
                      <tr>
                        <th>应用编码</th>
                        <th>业务系统名称</th>
                        <th>终端形态</th>
                        <th>组件版本</th>
                        <th style={{ textAlign: "right" }}>接入机构数</th>
                        <th style={{ textAlign: "right" }}>累计话题数</th>
                        <th style={{ textAlign: "right" }}>今日新增</th>
                        <th>接入状态</th>
                        <th className="sticky-right">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {MT_BUSINESS_APPS.map((app) => (
                        <tr key={app.id}>
                          <td style={{ fontFamily: "monospace", color: "var(--mt-primary)" }}>
                            {app.appCode}
                          </td>
                          <td style={{ fontWeight: 700, color: "var(--mt-text-title)" }}>
                            {app.appName}
                          </td>
                          <td>
                            <span className="mt-tag">{app.terminal}</span>
                          </td>
                          <td style={{ fontFamily: "monospace" }}>{app.apiVersion}</td>
                          <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                            {app.connectedOrgs}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                            {app.totalTopics.toLocaleString()}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--mt-success)", fontWeight: 600 }}>
                            +{app.todayTopics}
                          </td>
                          <td>
                            <span className="mt-tag success">{app.status}</span>
                          </td>
                          <td className="sticky-right">
                            <button
                              type="button"
                              className="mt-btn text"
                              onClick={() => {
                                setQTopicApp(app.appName);
                                setQTopicOrg("");
                                setActiveRoute("topics");
                                showToast(`已筛选业务系统「${app.appName}」接入的话题`);
                              }}
                            >
                              查看该应用话题 →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 按用户机构维护 */}
              <section className="mt-content-section" style={{ marginTop: 0 }}>
                <div className="mt-table-banner">
                  <strong style={{ color: "var(--mt-text-title)" }}>
                    用户机构话题配额与维护
                  </strong>
                </div>
                <div className="mt-table-wrap">
                  <table className="mt-table" style={{ minWidth: 960 }}>
                    <thead>
                      <tr>
                        <th>机构编码</th>
                        <th>用户机构名称</th>
                        <th>主接入系统</th>
                        <th style={{ textAlign: "right" }}>当前话题数</th>
                        <th style={{ textAlign: "right" }}>话题上限</th>
                        <th style={{ textAlign: "right" }}>并发额度</th>
                        <th className="sticky-right">维护操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orgTemplates.map((tpl) => {
                        const orgTopicCount = topics.filter((t) => t.org === tpl.orgName && !t.isRecycled).length;
                        return (
                          <tr key={tpl.id}>
                            <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                              {tpl.orgId}
                            </td>
                            <td style={{ fontWeight: 600, color: "var(--mt-text-title)" }}>
                              {tpl.orgName}
                            </td>
                            <td>
                              <span className="mt-tag progress">{tpl.appSystem}</span>
                            </td>
                            <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                              {orgTopicCount}
                            </td>
                            <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                              {tpl.topicLimit}
                            </td>
                            <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                              {tpl.runningLimit}
                            </td>
                            <td className="sticky-right">
                              <div style={{ display: "flex", gap: 10 }}>
                                <button
                                  type="button"
                                  className="mt-btn text"
                                  onClick={() => {
                                    setQTopicOrg(tpl.orgName);
                                    setQTopicApp("");
                                    setActiveRoute("topics");
                                  }}
                                >
                                  查看话题
                                </button>
                                <button
                                  type="button"
                                  className="mt-btn text"
                                  onClick={() => {
                                    setEditingTemplate(tpl);
                                    setTplDraftLimit(String(tpl.topicLimit));
                                    setTplDraftRunning(String(tpl.runningLimit));
                                  }}
                                >
                                  配置配额
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 2. 话题列表 (Main Module) */}
          {activeRoute === "topics" && (
            <div>
              <header className="mt-page-head">
                <div className="mt-title-line">
                  <h1>话题列表</h1>
                  <span className="mt-help-dot">i</span>
                  <p className="mt-title-desc">
                    支持按归属机构、话题状态、来源渠道与操作人检索，点击话题名称可进入传播分析与话题整理。
                  </p>
                </div>
                <button
                  type="button"
                  className="mt-btn primary"
                  onClick={() => {
                    setEditingTopic(null);
                    setActiveRoute("topic-create");
                  }}
                >
                  <Plus size={14} />
                  <span>创建</span>
                </button>
              </header>

              {/* Tabs: 话题方案 / 话题回收站 */}
              <div className="mt-page-tabs">
                <button
                  type="button"
                  className={`mt-page-tab ${topicTab === "active" ? "active" : ""}`}
                  onClick={() => setTopicTab("active")}
                >
                  话题方案（{topics.filter((t) => !t.isRecycled).length}）
                </button>
                <button
                  type="button"
                  className={`mt-page-tab ${topicTab === "recycle" ? "active" : ""}`}
                  onClick={() => setTopicTab("recycle")}
                >
                  话题回收站（{topics.filter((t) => t.isRecycled).length}）
                </button>
              </div>

              {/* Query Panel */}
              <section className="mt-query-panel attached-top">
                <div className="mt-field">
                  <label>话题名称</label>
                  <input
                    type="text"
                    value={qTopicName}
                    onChange={(e) => setQTopicName(e.target.value)}
                    placeholder="请输入话题名称"
                  />
                </div>
                <div className="mt-field">
                  <label>话题来源</label>
                  <select value={qTopicApp} onChange={(e) => setQTopicApp(e.target.value)}>
                    <option value="">全部话题来源</option>
                    {MT_BUSINESS_APPS.map((a) => (
                      <option key={a.id} value={a.appName}>
                        {a.appName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-field">
                  <label>归属机构</label>
                  <select value={qTopicOrg} onChange={(e) => setQTopicOrg(e.target.value)}>
                    <option value="">请选择归属机构</option>
                    {uniqueOrgs.map((org) => (
                      <option key={org} value={org}>
                        {org}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-field">
                  <label>创建来源</label>
                  <select value={qCreatorType} onChange={(e) => setQCreatorType(e.target.value)}>
                    <option value="">全部来源</option>
                    <option value="客户自建">客户自建</option>
                    <option value="MT创建">MT创建</option>
                  </select>
                </div>
                <div className="mt-field">
                  <label>话题状态</label>
                  <select value={qTopicStatus} onChange={(e) => setQTopicStatus(e.target.value)}>
                    <option value="">请选择话题状态</option>
                    <option value="深度更新中">深度更新中</option>
                    <option value="已完成">已完成</option>
                    <option value="已关闭">已关闭</option>
                  </select>
                </div>
                <div className="mt-field">
                  <label>创建人</label>
                  <input
                    type="text"
                    value={qTopicOperator}
                    onChange={(e) => setQTopicOperator(e.target.value)}
                    placeholder="请输入创建人姓名"
                  />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="mt-btn primary"
                    style={{ height: 36 }}
                    onClick={() => showToast(`查询完成，共匹配 ${filteredTopics.length} 条话题`)}
                  >
                    <Search size={14} />
                    <span>查询</span>
                  </button>
                  <button
                    type="button"
                    className="mt-btn"
                    style={{ height: 36 }}
                    onClick={() => {
                      setQTopicName("");
                      setQTopicApp("");
                      setQTopicOrg("");
                      setQTopicStatus("");
                      setQCreatorType("");
                      setQTopicOperator("");
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>重置</span>
                  </button>
                </div>
              </section>

              {/* Table Section */}
              <section className="mt-content-section">
                <div className="mt-table-banner">
                  <div>
                    <strong style={{ color: "var(--mt-text-title)" }}>话题方案总量</strong>
                    <span style={{ marginLeft: 8, color: "var(--mt-text-muted)" }}>
                      （全部话题数{" "}
                      <strong style={{ color: "var(--mt-primary)", fontFamily: "monospace" }}>
                        276,780
                      </strong>{" "}
                      条，静态话题{" "}
                      <strong style={{ color: "var(--mt-text-title)", fontFamily: "monospace" }}>
                        87,427
                      </strong>{" "}
                      条，动态话题{" "}
                      <strong style={{ color: "var(--mt-success)", fontFamily: "monospace" }}>
                        189,353
                      </strong>{" "}
                      条）
                    </span>
                  </div>
                  <span style={{ fontSize: 12, color: "var(--mt-text-muted)" }}>
                    当前页展示 {filteredTopics.length} 条记录
                  </span>
                </div>

                <div className="mt-table-wrap">
                  <table className="mt-table" style={{ minWidth: 1320 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 54, textAlign: "center" }}>序号</th>
                        <th>话题名称</th>
                        <th>归属机构</th>
                        <th>创建人</th>
                        <th>创建来源</th>
                        <th>话题状态</th>
                        <th>话题来源</th>
                        <th>话题汇总时长</th>
                        <th style={{ textAlign: "right" }}>数据量</th>
                        <th>操作时间</th>
                        <th className="sticky-right" style={{ width: 200 }}>
                          操作
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTopics.map((t, idx) => {
                        const totalSec = t.executionTasks.reduce(
                          (s, x) => s + (x.durationSeconds || 0),
                          0
                        );
                        return (
                          <tr key={t.id}>
                            <td style={{ textAlign: "center", fontFamily: "monospace" }}>
                              {idx + 1}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="mt-btn text"
                                style={{ fontWeight: 600 }}
                                onClick={() => {
                                  setDetailTopic(t);
                                  setActiveRoute("topic-detail");
                                }}
                                title="点击进入传播分析与话题整理"
                              >
                                {t.name}
                              </button>
                            </td>
                            <td
                              style={{ maxWidth: 210, overflow: "hidden", textOverflow: "ellipsis" }}
                              title={`${t.org} (${t.orgId})`}
                            >
                              {t.org}
                            </td>
                            <td title={`${t.creatorName} · ${t.creatorDept}`}>
                              <span style={{ fontWeight: 600, color: "var(--mt-text-title)" }}>
                                {t.creatorName}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`mt-tag ${
                                  t.creatorType === "客户自建" ? "success" : "warning"
                                }`}
                              >
                                {t.creatorType}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`mt-tag ${
                                  t.status === "深度更新中"
                                    ? "progress"
                                    : t.status === "已完成"
                                      ? "success"
                                      : "warning"
                                }`}
                              >
                                {t.status}
                              </span>
                            </td>
                            <td>
                              <span className="mt-tag progress">
                                {t.appSystem.replace(/（[^）]*）|\([^)]*\)/g, "").trim()}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="mt-btn text"
                                style={{ fontFamily: "monospace", fontWeight: 600 }}
                                onClick={() => setDurationModalTopicId(t.id)}
                                title="点击查看各汇总模块开始执行时间、结束时间与耗时"
                              >
                                {formatDuration(totalSec)}
                              </button>
                            </td>
                            <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                              {t.dataCount.toLocaleString()}
                            </td>
                            <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                              {t.operateTime}
                            </td>
                            <td className="sticky-right">
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                {!t.isRecycled ? (
                                  <>
                                    <button
                                      type="button"
                                      className="mt-btn text"
                                      onClick={() => {
                                        setTransferTopic(t);
                                        setTransferTarget(t.operator);
                                      }}
                                    >
                                      转交
                                    </button>
                                    <button
                                      type="button"
                                      className="mt-btn text"
                                      onClick={() => {
                                        setEditingTopic(t);
                                        setActiveRoute("topic-create");
                                      }}
                                    >
                                      编辑
                                    </button>
                                    <button
                                      type="button"
                                      className="mt-btn text warning-text"
                                      onClick={() => handleToggleTopicStatus(t)}
                                    >
                                      {t.status === "深度更新中" ? "关闭" : "开启"}
                                    </button>
                                    <button
                                      type="button"
                                      className="mt-btn text danger-text"
                                      onClick={() => handleDeleteOrRestoreTopic(t)}
                                    >
                                      删除
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    className="mt-btn text"
                                    onClick={() => handleDeleteOrRestoreTopic(t)}
                                  >
                                    恢复话题
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredTopics.length === 0 && (
                        <tr>
                          <td colSpan={10} style={{ textAlign: "center", padding: 48, color: "var(--mt-text-muted)" }}>
                            当前条件下暂无话题记录
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <footer className="mt-pagination">
                  <span>共 {filteredTopics.length} 条</span>
                  <button type="button" className="mt-pager-btn" disabled>
                    ‹
                  </button>
                  <span>1 / 1</span>
                  <button type="button" className="mt-pager-btn" disabled>
                    ›
                  </button>
                  <span style={{ marginLeft: 6 }}>50条/页</span>
                </footer>
              </section>
            </div>
          )}

          {/* 3. 创建/编辑话题（MT 原生蓝白 UI 规范，功能对齐 V8，保留机构编辑/数据裂变/定时汇总） */}
          {activeRoute === "topic-create" && (
            <MtTopicCreateView
              initialTopic={editingTopic}
              onCancel={() => {
                setEditingTopic(null);
                setActiveRoute("topics");
              }}
              onSave={handleSaveTopic}
              onShowToast={showToast}
            />
          )}

          {/* 4. 话题详情（MT 原生蓝白 UI 规范，功能对齐 V8 与参考页面，不接入数解Aistudio） */}
          {activeRoute === "topic-detail" && detailTopic && (
            <MtTopicDetailView
              topic={detailTopic}
              onBack={() => setActiveRoute("topics")}
              onShowToast={showToast}
            />
          )}

          {/* 5. 系统参数 */}
          {activeRoute === "system-params" && (
            <div>
              <header className="mt-page-head">
                <div className="mt-title-line">
                  <h1>系统参数</h1>
                  <span className="mt-help-dot">i</span>
                  <p className="mt-title-desc">
                    控制话题导出数量、评论采集投入阈值、情感分析与数据清理周期等全局核心参数。
                  </p>
                </div>
              </header>

              <section className="mt-query-panel">
                <div className="mt-field">
                  <label>参数名称</label>
                  <input
                    type="text"
                    value={qParamName}
                    onChange={(e) => setQParamName(e.target.value)}
                    placeholder="请输入参数名称"
                  />
                </div>
                <div className="mt-field">
                  <label>参数编码</label>
                  <input
                    type="text"
                    value={qParamCode}
                    onChange={(e) => setQParamCode(e.target.value)}
                    placeholder="如：XB-HT-PL-1"
                  />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="mt-btn primary"
                    style={{ height: 36 }}
                    onClick={() => showToast(`匹配 ${filteredParams.length} 项系统参数`)}
                  >
                    <Search size={14} />
                    <span>查询</span>
                  </button>
                  <button
                    type="button"
                    className="mt-btn"
                    style={{ height: 36 }}
                    onClick={() => {
                      setQParamName("");
                      setQParamCode("");
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>重置</span>
                  </button>
                </div>
              </section>

              <section className="mt-content-section">
                <div className="mt-table-wrap">
                  <table className="mt-table" style={{ minWidth: 960 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 64, textAlign: "center" }}>序号</th>
                        <th>参数名称</th>
                        <th>编码</th>
                        <th style={{ textAlign: "right" }}>参数值</th>
                        <th>单位</th>
                        <th>用途</th>
                        <th className="sticky-right" style={{ width: 100 }}>
                          操作
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredParams.map((p, idx) => (
                        <tr key={p.id}>
                          <td style={{ textAlign: "center", fontFamily: "monospace" }}>
                            {idx + 1}
                          </td>
                          <td style={{ fontWeight: 600, color: "var(--mt-text-title)" }}>
                            {p.name}
                          </td>
                          <td style={{ fontFamily: "monospace", color: "var(--mt-primary)" }}>
                            {p.code}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                            {p.value}
                          </td>
                          <td>{p.unit}</td>
                          <td style={{ whiteSpace: "normal", minWidth: 320, color: "var(--mt-text-muted)" }}>
                            {p.usage}
                          </td>
                          <td className="sticky-right">
                            <button
                              type="button"
                              className="mt-btn text"
                              onClick={() => {
                                if (p.readonly) {
                                  showToast(`参数「${p.name}」为系统保护阈值，禁止修改`);
                                  return;
                                }
                                setEditingParam(p);
                                setParamDraftValue(p.value);
                              }}
                              style={{
                                color: p.readonly ? "#a0aec2" : "var(--mt-primary)",
                              }}
                            >
                              编辑
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <footer className="mt-pagination">
                  <span>共 {filteredParams.length} 条</span>
                  <button type="button" className="mt-pager-btn" disabled>
                    ‹
                  </button>
                  <span>1 / 1</span>
                  <button type="button" className="mt-pager-btn" disabled>
                    ›
                  </button>
                  <span style={{ marginLeft: 6 }}>50条/页</span>
                </footer>
              </section>
            </div>
          )}

          {/* 6. 机构模板 */}
          {activeRoute === "org-templates" && (
            <div>
              <header className="mt-page-head">
                <div className="mt-title-line">
                  <h1>机构模板</h1>
                  <span className="mt-help-dot">i</span>
                  <p className="mt-title-desc">
                    管理各接入机构的话题汇总默认模板、总量上限与并发汇总额度。
                  </p>
                </div>
              </header>

              <section className="mt-content-section">
                <div className="mt-table-wrap">
                  <table className="mt-table" style={{ minWidth: 960 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 64, textAlign: "center" }}>序号</th>
                        <th>机构名称</th>
                        <th>模板名称</th>
                        <th style={{ textAlign: "right" }}>话题总量上限</th>
                        <th style={{ textAlign: "right" }}>并发汇总额度</th>
                        <th>数据裂变</th>
                        <th>更新人</th>
                        <th>更新时间</th>
                        <th className="sticky-right" style={{ width: 100 }}>
                          操作
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {orgTemplates.map((tpl, idx) => (
                        <tr key={tpl.id}>
                          <td style={{ textAlign: "center", fontFamily: "monospace" }}>
                            {idx + 1}
                          </td>
                          <td style={{ fontWeight: 600, color: "var(--mt-text-title)" }}>
                            {tpl.orgName}
                          </td>
                          <td>{tpl.templateName}</td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                            {tpl.topicLimit}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                            {tpl.runningLimit}
                          </td>
                          <td>
                            <span className={`mt-tag ${tpl.fissionEnabled ? "success" : ""}`}>
                              {tpl.fissionEnabled ? "开启" : "关闭"}
                            </span>
                          </td>
                          <td>{tpl.updatedBy}</td>
                          <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                            {tpl.updatedAt}
                          </td>
                          <td className="sticky-right">
                            <button
                              type="button"
                              className="mt-btn text"
                              onClick={() => {
                                setEditingTemplate(tpl);
                                setTplDraftLimit(String(tpl.topicLimit));
                                setTplDraftRunning(String(tpl.runningLimit));
                              }}
                            >
                              配置额度
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 7. 工单列表 */}
          {activeRoute === "workorders" && (
            <div>
              <header className="mt-page-head">
                <div className="mt-title-line">
                  <h1>工单列表</h1>
                  <span className="mt-help-dot">i</span>
                  <p className="mt-title-desc">
                    受理并跟踪各机构提交的话题汇总专项工单与驳回明细。
                  </p>
                </div>
              </header>

              <section className="mt-content-section">
                <div className="mt-table-wrap">
                  <table className="mt-table">
                    <thead>
                      <tr>
                        <th>工单编号</th>
                        <th>关联话题</th>
                        <th>提交机构</th>
                        <th>申请人</th>
                        <th>优先级</th>
                        <th>工单状态</th>
                        <th>提交时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {INITIAL_MT_WORKORDERS.map((wo) => (
                        <tr key={wo.id}>
                          <td style={{ fontFamily: "monospace", color: "var(--mt-primary)" }}>
                            {wo.orderNo}
                          </td>
                          <td style={{ fontWeight: 600, color: "var(--mt-text-title)" }}>
                            {wo.topicName}
                          </td>
                          <td>{wo.org}</td>
                          <td>{wo.applicant}</td>
                          <td>
                            <span
                              className={`mt-tag ${
                                wo.priority === "紧急"
                                  ? "danger"
                                  : wo.priority === "高"
                                    ? "warning"
                                    : ""
                              }`}
                            >
                              {wo.priority}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`mt-tag ${
                                wo.status === "已完成"
                                  ? "success"
                                  : wo.status === "已驳回"
                                    ? "danger"
                                    : "progress"
                              }`}
                            >
                              {wo.status}
                            </span>
                          </td>
                          <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                            {wo.createdAt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 8. 服务监控（ES监控 / MQ监控） */}
          {(activeRoute === "es-monitor" || activeRoute === "mq-monitor") && (
            <div>
              <header className="mt-page-head">
                <div className="mt-title-line">
                  <h1>{activeRoute === "es-monitor" ? "ES 集群监控" : "MQ 消息队列监控"}</h1>
                  <span className="mt-help-dot">i</span>
                  <p className="mt-title-desc">
                    实时监测数据传播力分析系统底层检索引擎与异步汇总队列的健康状态。
                  </p>
                </div>
                <span className="mt-tag success">集群健康 · GREEN</span>
              </header>

              <section className="mt-home-stat-strip">
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon blue">
                    <Database size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>
                      {activeRoute === "es-monitor" ? "在线节点数" : "活跃队列数"}
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      {activeRoute === "es-monitor" ? "12 / 12" : "18"}
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon cyan">
                    <Server size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>
                      {activeRoute === "es-monitor" ? "索引总文档数" : "当前积压消息"}
                    </div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      {activeRoute === "es-monitor" ? "4.82 亿" : "142 条"}
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon purple">
                    <Activity size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>平均响应延迟</div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: "var(--mt-text-title)" }}>
                      {activeRoute === "es-monitor" ? "24 ms" : "11 ms"}
                    </div>
                  </div>
                </div>
                <div className="mt-home-stat-item">
                  <div className="mt-stat-icon orange">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: "var(--mt-text-muted)" }}>消费成功率</div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: "var(--mt-success)" }}>
                      99.98%
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Modal: 编辑系统参数 */}
      {editingParam && (
        <div className="mt-modal-mask" onClick={() => setEditingParam(null)}>
          <section className="mt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mt-modal-header">
              <strong style={{ fontSize: 15, color: "var(--mt-text-title)" }}>
                编辑系统参数
              </strong>
              <button
                type="button"
                className="mt-btn text"
                onClick={() => setEditingParam(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="mt-field" style={{ maxWidth: "none" }}>
                <label>参数名称</label>
                <input type="text" value={editingParam.name} readOnly />
              </div>
              <div className="mt-field" style={{ maxWidth: "none" }}>
                <label>参数编码</label>
                <input type="text" value={editingParam.code} readOnly />
              </div>
              <div className="mt-field" style={{ maxWidth: "none" }}>
                <label>
                  <span style={{ color: "var(--mt-danger)" }}>* </span>参数值（单位：{editingParam.unit}）
                </label>
                <input
                  type="text"
                  value={paramDraftValue}
                  onChange={(e) => setParamDraftValue(e.target.value)}
                />
              </div>
              <div style={{ fontSize: 12, color: "var(--mt-text-muted)" }}>
                用途说明：{editingParam.usage}
              </div>
            </div>
            <div className="mt-modal-footer">
              <button type="button" className="mt-btn" onClick={() => setEditingParam(null)}>
                取消
              </button>
              <button type="button" className="mt-btn primary" onClick={handleSaveParam}>
                保存
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Modal: 配置机构模板额度 */}
      {editingTemplate && (
        <div className="mt-modal-mask" onClick={() => setEditingTemplate(null)}>
          <section className="mt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mt-modal-header">
              <strong style={{ fontSize: 15, color: "var(--mt-text-title)" }}>
                配置机构模板额度
              </strong>
              <button
                type="button"
                className="mt-btn text"
                onClick={() => setEditingTemplate(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="mt-field" style={{ maxWidth: "none" }}>
                <label>机构名称</label>
                <input type="text" value={editingTemplate.orgName} readOnly />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="mt-field" style={{ maxWidth: "none" }}>
                  <label>话题总量上限</label>
                  <input
                    type="number"
                    value={tplDraftLimit}
                    onChange={(e) => setTplDraftLimit(e.target.value)}
                  />
                </div>
                <div className="mt-field" style={{ maxWidth: "none" }}>
                  <label>并发汇总额度</label>
                  <input
                    type="number"
                    value={tplDraftRunning}
                    onChange={(e) => setTplDraftRunning(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="mt-modal-footer">
              <button type="button" className="mt-btn" onClick={() => setEditingTemplate(null)}>
                取消
              </button>
              <button type="button" className="mt-btn primary" onClick={handleSaveTemplate}>
                确认保存
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Modal: 转交话题 */}
      {transferTopic && (
        <div className="mt-modal-mask" onClick={() => setTransferTopic(null)}>
          <section className="mt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mt-modal-header">
              <strong style={{ fontSize: 15, color: "var(--mt-text-title)" }}>
                转交话题负责人员
              </strong>
              <button
                type="button"
                className="mt-btn text"
                onClick={() => setTransferTopic(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontSize: 13, color: "var(--mt-text-body)" }}>
                当前话题：<strong style={{ color: "var(--mt-text-title)" }}>{transferTopic.name}</strong>
              </div>
              <div className="mt-field" style={{ maxWidth: "none" }}>
                <label>选择接收操作人</label>
                <select value={transferTarget} onChange={(e) => setTransferTarget(e.target.value)}>
                  <option value="马言言">马言言（研发部）</option>
                  <option value="郭树祺">郭树祺（运营支持）</option>
                  <option value="苏璇">苏璇（工单专员）</option>
                  <option value="王琳娜">王琳娜（数据分析）</option>
                  <option value="李雨">李雨（舆情研判）</option>
                </select>
              </div>
            </div>
            <div className="mt-modal-footer">
              <button type="button" className="mt-btn" onClick={() => setTransferTopic(null)}>
                取消
              </button>
              <button type="button" className="mt-btn primary" onClick={handleConfirmTransfer}>
                确认转交
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Modal: 话题汇总时长明细（仅展示各汇总模块的开始执行时间、结束时间、耗时） */}
      {durationModalTopic && (
        <div
          className="mt-modal-mask"
          onClick={() => setDurationModalTopicId(null)}
        >
          <section
            className="mt-modal"
            style={{ width: 680, maxWidth: "92vw" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mt-modal-header">
              <strong>话题汇总时长</strong>
              <button
                type="button"
                className="mt-btn text"
                onClick={() => setDurationModalTopicId(null)}
                aria-label="关闭弹窗"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-modal-body" style={{ padding: 16 }}>
              <div className="mt-table-wrap">
                <table className="mt-table">
                  <thead>
                    <tr>
                      <th>汇总模块</th>
                      <th>开始执行时间</th>
                      <th>结束时间</th>
                      <th style={{ textAlign: "right" }}>耗时</th>
                    </tr>
                  </thead>
                  <tbody>
                    {durationModalTopic.executionTasks.map((task) => (
                      <tr key={task.id}>
                        <td style={{ fontWeight: 500, color: "var(--mt-text-title)" }}>
                          {task.moduleName}
                        </td>
                        <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                          {task.startTime}
                        </td>
                        <td style={{ fontFamily: "monospace", color: "var(--mt-text-muted)" }}>
                          {task.endTime}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                          {formatDuration(task.durationSeconds)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Drawer: 参数逻辑与执行时间监控 */}
      {taskDrawerTopic && (
        <MtTopicTaskDrawer
          topic={taskDrawerTopic}
          onClose={() => setTaskDrawerTopicId(null)}
          onUpdateTopic={(updated) => {
            setTopics((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
          }}
          onShowToast={showToast}
        />
      )}

      {/* Toast */}
      {toastMsg && (
        <div
          style={{
            position: "fixed",
            top: 86,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 80,
            padding: "9px 18px",
            borderRadius: 8,
            background: "#082047",
            color: "#fff",
            fontSize: 13,
            fontWeight: 500,
            boxShadow: "0 10px 26px rgba(8, 32, 71, 0.22)",
          }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
