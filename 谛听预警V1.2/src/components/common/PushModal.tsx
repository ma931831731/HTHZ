import React, { useState } from "react";
import {
  X,
  Send,
  MessageSquare,
  Shield,
  Users,
  Layers,
  Monitor,
  Sparkles,
  Mail,
  CheckCircle2,
  Bell,
  Clock,
  History,
  Info,
} from "lucide-react";
import { DdmxUserPushConfig } from "./push-config/DdmxUserPushConfig";
import {
  DdmxGroupPushConfig,
  DdmxGroup,
  INITIAL_DDMX_GROUPS,
} from "./push-config/DdmxGroupPushConfig";
import { WeChatOaPushConfig } from "./push-config/WeChatOaPushConfig";
import {
  WeChatGroupPushConfig,
  WeChatGroup,
  INITIAL_WECHAT_GROUPS,
} from "./push-config/WeChatGroupPushConfig";
import {
  QywxGroupPushConfig,
  QywxGroup,
  INITIAL_QYWX_GROUPS,
} from "./push-config/QywxGroupPushConfig";
import {
  DingTalkGroupPushConfig,
  DingTalkGroup,
  INITIAL_DINGTALK_GROUPS,
} from "./push-config/DingTalkGroupPushConfig";
import {
  FeishuGroupPushConfig,
  FeishuGroup,
  INITIAL_FEISHU_GROUPS,
} from "./push-config/FeishuGroupPushConfig";
import {
  EmailPushConfig,
  VerifiedEmail,
  INITIAL_VERIFIED_EMAILS,
} from "./push-config/EmailPushConfig";
import {
  WdgWebPushConfig,
  WdgDirectConfig,
  DEFAULT_WDG_CONFIG,
} from "./push-config/WdgWebPushConfig";
import {
  PushTemplateModal,
  PushTemplateSelectorBlock,
  PushTemplate,
  PUSH_TEMPLATES,
} from "./push-config/PushTemplateModal";

export interface PushModalProps {
  onClose: () => void;
  articleTitle?: string;
  articleId?: string;
  isAlerted?: boolean;
  onSuccess?: () => void;
}

interface ChannelDef {
  id: string;
  name: string;
  shortName: string;
  desc: string;
  icon: React.ElementType;
  tag: string;
}

const PUSH_CHANNELS: ChannelDef[] = [
  {
    id: "wechat_oa",
    name: "微信公众号 推送",
    shortName: "微信公众号",
    desc: "向关注公众号的责任人员分发预警卡片与简报",
    icon: MessageSquare,
    tag: "移动便捷",
  },
  {
    id: "ddmx_user",
    name: "点点密信 私信个人",
    shortName: "密信个人",
    desc: "高安全加密通道，向指定责任人私信直发预警",
    icon: Shield,
    tag: "加密私信",
  },
  {
    id: "ddmx_group",
    name: "点点密信 群推送",
    shortName: "密信群",
    desc: "高安全加密群聊通道，群内发送预警通知",
    icon: Users,
    tag: "加密群组",
  },
  {
    id: "wechat_group",
    name: "微信群 推送",
    shortName: "微信群",
    desc: "自动将突发告警推送至指定微信工作群",
    icon: MessageSquare,
    tag: "微信群聊",
  },
  {
    id: "qywx_group",
    name: "企业微信群 推送",
    shortName: "企业微信群",
    desc: "支持 Markdown 富文本卡片分发与流转",
    icon: Layers,
    tag: "办公集成",
  },
  {
    id: "wdg_web",
    name: "五道杠Web 推送",
    shortName: "五道杠Web",
    desc: "专网五道杠集成终端与指挥大厅卡片分发",
    icon: Monitor,
    tag: "专网终端",
  },
  {
    id: "dingtalk_group",
    name: "钉钉群 推送",
    shortName: "钉钉群",
    desc: "下发结构化预警卡片与加急 @ 提醒",
    icon: Send,
    tag: "企业协同",
  },
  {
    id: "feishu_group",
    name: "飞书群 推送",
    shortName: "飞书群",
    desc: "交互卡片消息，高亮图文与快速响应",
    icon: Sparkles,
    tag: "互动卡片",
  },
  {
    id: "email",
    name: "电子邮件 推送",
    shortName: "电子邮件",
    desc: "HTML 预警快报及附件简报邮件发送",
    icon: Mail,
    tag: "正式呈报",
  },
];

const RECORD_USERS = [
  { name: "王骁", alias: "Shawn_WX", avatar: "👨‍💼", status: "成功", time: "2026-10-15 11:20:15", channel: "微信公众号" },
  { name: "张建国", alias: "JG_TechSafe", avatar: "👨", status: "成功", time: "2026-10-15 11:18:42", channel: "微信公众号" },
  { name: "穆猛强", alias: "猛强哥", avatar: "🧑‍🚀", status: "成功", time: "2026-10-15 10:00:00", channel: "点点密信" },
];

const RECORD_GROUPS = [
  { name: "舆情应急响应大组", status: "成功", time: "2026-10-15 11:20:15", channel: "微信群" },
  { name: "专网指挥中心轮播群", status: "成功", time: "2026-10-15 10:45:30", channel: "五道杠Web" },
];

export function PushModal({
  onClose,
  articleTitle,
  articleId,
  isAlerted = false,
  onSuccess,
}: PushModalProps) {
  const [activeTab, setActiveTab] = useState<"channels" | "records">("channels");
  const [activeChannelId, setActiveChannelId] = useState<string>("wechat_oa");
  const [toastMsg, setToastMsg] = useState<{ text: string; type: "success" | "error" | "loading" } | null>(null);

  // Push Template Selection
  const [selectedTemplate, setSelectedTemplate] = useState<PushTemplate>(PUSH_TEMPLATES[0]);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  // Relationship status map for WeChat OA users
  const [userAlertStatusMap, setUserAlertStatusMap] = useState<Record<string, "已预警" | "未预警">>({
    "wx-oa-u1": "已预警",
    "wx-oa-u3": "已预警",
    "wx-oa-u5": "已预警",
  });

  // Channel States
  const [wechatOaSelectedUserIds, setWechatOaSelectedUserIds] = useState<string[]>([
    "wx-oa-u1",
    "wx-oa-u2",
    "wx-oa-u3",
  ]);

  const [ddmxSelectedUserIds, setDdmxSelectedUserIds] = useState<string[]>(["ddmx-u1"]);
  const [ddmxGroupsList, setDdmxGroupsList] = useState<DdmxGroup[]>(INITIAL_DDMX_GROUPS);
  const [ddmxSelectedGroupIds, setDdmxSelectedGroupIds] = useState<string[]>(["ddmx-g1"]);

  const [wechatGroupsList, setWechatGroupsList] = useState<WeChatGroup[]>(INITIAL_WECHAT_GROUPS);
  const [wechatSelectedGroupIds, setWechatSelectedGroupIds] = useState<string[]>(["wx-g1"]);

  const [qywxGroupsList, setQywxGroupsList] = useState<QywxGroup[]>(INITIAL_QYWX_GROUPS);
  const [qywxSelectedGroupIds, setQywxSelectedGroupIds] = useState<string[]>(["qywx-g1"]);

  const [dingtalkGroupsList, setDingtalkGroupsList] = useState<DingTalkGroup[]>(INITIAL_DINGTALK_GROUPS);
  const [dingtalkSelectedGroupIds, setDingtalkSelectedGroupIds] = useState<string[]>(["ding-g1"]);

  const [feishuGroupsList, setFeishuGroupsList] = useState<FeishuGroup[]>(INITIAL_FEISHU_GROUPS);
  const [feishuSelectedGroupIds, setFeishuSelectedGroupIds] = useState<string[]>(["feishu-g1"]);

  const [emailList, setEmailList] = useState<VerifiedEmail[]>(INITIAL_VERIFIED_EMAILS);
  const [emailSelectedIds, setEmailSelectedIds] = useState<string[]>(["email-1"]);

  const [wdgConfig, setWdgConfig] = useState<WdgDirectConfig>(DEFAULT_WDG_CONFIG);

  const showToast = (msg: string, type: "success" | "loading" | "error" = "success") => {
    setToastMsg({ text: msg, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleSendPush = () => {
    showToast("预警数据推送中...", "loading");

    // Mark current selected WeChat OA and DDMX users as "已预警"
    setUserAlertStatusMap((prev) => {
      const next = { ...prev };
      wechatOaSelectedUserIds.forEach((id) => {
        next[id] = "已预警";
      });
      ddmxSelectedUserIds.forEach((id) => {
        next[id] = "已预警";
      });
      return next;
    });

    setTimeout(() => {
      showToast(`已成功将数据【${articleTitle ? articleTitle.slice(0, 16) + "..." : "当前预警信息"}】通过已选通道推送！`, "success");
      onSuccess?.();
      setTimeout(() => {
        onClose();
      }, 1200);
    }, 800);
  };

  const currentChannel = PUSH_CHANNELS.find((c) => c.id === activeChannelId) || PUSH_CHANNELS[0];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4 sm:p-6 backdrop-blur-xs">
      <section className="relative flex h-[780px] w-[1120px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-32px)] flex-col overflow-hidden rounded-2xl bg-white font-sans shadow-2xl border border-[#E2DCCE]">
        {/* Toast Notification Banner */}
        {toastMsg && (
          <div
            className={`absolute top-4 left-1/2 -translate-x-1/2 z-[250] px-5 py-2.5 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 animate-bounce ${
              toastMsg.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                : toastMsg.type === "error"
                ? "bg-rose-50 text-rose-800 border-rose-300"
                : "bg-amber-50 text-amber-800 border-amber-300"
            }`}
          >
            <Bell className="w-4 h-4 text-amber-600 animate-spin" />
            <span>{toastMsg.text}</span>
          </div>
        )}

        {/* Modal Header */}
        <header className="flex items-center justify-between border-b border-[#EEEAE3] bg-[#FAF8F5] px-6 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#593E1A] text-white shadow-3xs">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-[#2B251F]">数据预警推送</h2>
                <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 text-xs font-semibold text-[#593E1A] border border-amber-200">
                  推送通道配置
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#7A746E] truncate max-w-[650px]">
                {articleTitle ? (
                  <>
                    当前数据：<strong className="text-gray-900 font-bold">《{articleTitle}》</strong>
                  </>
                ) : (
                  "复用监测方案推送通道组件，支持精准派发与推送状态追溯"
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Nav Tabs: 通道配置 | 推送记录 */}
            <div className="flex rounded-lg bg-[#EFECE6] p-1 border border-[#DFD9CE]">
              <button
                onClick={() => setActiveTab("channels")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  activeTab === "channels"
                    ? "bg-white text-[#593E1A] shadow-3xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>配置推送通道</span>
              </button>
              <button
                onClick={() => setActiveTab("records")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  activeTab === "records"
                    ? "bg-white text-[#593E1A] shadow-3xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>推送历史记录</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="rounded-lg p-2 text-[#9B958D] hover:bg-[#EFECE6] hover:text-[#593E1A] transition cursor-pointer"
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Modal Main Area */}
        {activeTab === "channels" ? (
          <main className="flex flex-1 min-h-0 overflow-hidden">
            {/* Left Column: Channel Selector Sidebar */}
            <aside className="w-64 border-r border-[#EEEAE3] bg-[#FAF8F5] flex flex-col shrink-0 overflow-y-auto">
              <div className="p-3 border-b border-[#EEEAE3] bg-[#F4F1EA]">
                <h3 className="text-xs font-bold text-gray-700 flex items-center justify-between">
                  <span>推送通道列表</span>
                  <span className="text-[11px] text-gray-500 font-normal">
                    {PUSH_CHANNELS.length} 个通道
                  </span>
                </h3>
              </div>

              <nav className="p-2 space-y-1">
                {PUSH_CHANNELS.map((channel) => {
                  const Icon = channel.icon;
                  const isActive = activeChannelId === channel.id;

                  return (
                    <button
                      key={channel.id}
                      onClick={() => setActiveChannelId(channel.id)}
                      className={`w-full text-left p-2.5 rounded-xl transition cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? "bg-white border border-[#D9C5A9] shadow-3xs text-[#593E1A]"
                          : "hover:bg-white/60 text-gray-700 border border-transparent"
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          isActive
                            ? "bg-[#593E1A] text-white"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-xs font-bold truncate ${
                              isActive ? "text-[#593E1A]" : "text-gray-900"
                            }`}
                          >
                            {channel.shortName}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200/80 font-medium shrink-0">
                            {channel.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">
                          {channel.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Right Column: Active Channel Configuration & Template */}
            <section className="flex-1 flex flex-col min-h-0 bg-white overflow-hidden">
              {/* Top Template Selector Bar */}
              <div className="px-6 py-3 border-b border-[#EEEAE3] bg-[#FAF8F5]">
                <PushTemplateSelectorBlock
                  selectedTemplate={selectedTemplate}
                  onOpenModal={() => setIsTemplateModalOpen(true)}
                />
              </div>

              {/* Active Channel Config Detail */}
              <div className="flex-1 overflow-y-auto p-6">
                {activeChannelId === "wechat_oa" && (
                  <WeChatOaPushConfig
                    selectedUserIds={wechatOaSelectedUserIds}
                    onToggleUser={(id) =>
                      setWechatOaSelectedUserIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllUsers={(ids, select) =>
                      setWechatOaSelectedUserIds(select ? ids : [])
                    }
                    showToast={showToast}
                    userAlertStatusMap={userAlertStatusMap}
                    showAlertStatus={false}
                  />
                )}

                {activeChannelId === "ddmx_user" && (
                  <DdmxUserPushConfig
                    selectedUserIds={ddmxSelectedUserIds}
                    onToggleUser={(id) =>
                      setDdmxSelectedUserIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllUsers={(ids, select) =>
                      setDdmxSelectedUserIds(select ? ids : [])
                    }
                    showToast={showToast}
                    userAlertStatusMap={userAlertStatusMap}
                    showAlertStatus={false}
                  />
                )}

                {activeChannelId === "ddmx_group" && (
                  <DdmxGroupPushConfig
                    groupsList={ddmxGroupsList}
                    selectedGroupIds={ddmxSelectedGroupIds}
                    onToggleGroup={(id) =>
                      setDdmxSelectedGroupIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllGroups={(ids, select) =>
                      setDdmxSelectedGroupIds(select ? ids : [])
                    }
                    onAddGroup={(g) => setDdmxGroupsList((prev) => [g, ...prev])}
                    showToast={showToast}
                  />
                )}

                {activeChannelId === "wechat_group" && (
                  <WeChatGroupPushConfig
                    groupsList={wechatGroupsList}
                    selectedGroupIds={wechatSelectedGroupIds}
                    onToggleGroup={(id) =>
                      setWechatSelectedGroupIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllGroups={(ids, select) =>
                      setWechatSelectedGroupIds(select ? ids : [])
                    }
                    onAddGroup={(g) => setWechatGroupsList((prev) => [g, ...prev])}
                    showToast={showToast}
                  />
                )}

                {activeChannelId === "qywx_group" && (
                  <QywxGroupPushConfig
                    groupsList={qywxGroupsList}
                    selectedGroupIds={qywxSelectedGroupIds}
                    onToggleGroup={(id) =>
                      setQywxSelectedGroupIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllGroups={(ids, select) =>
                      setQywxSelectedGroupIds(select ? ids : [])
                    }
                    onAddGroup={(g) => setQywxGroupsList((prev) => [g, ...prev])}
                    showToast={showToast}
                  />
                )}

                {activeChannelId === "wdg_web" && (
                  <WdgWebPushConfig
                    config={wdgConfig}
                    onChangeConfig={(updated) => setWdgConfig((prev) => ({ ...prev, ...updated }))}
                    showToast={showToast}
                  />
                )}

                {activeChannelId === "dingtalk_group" && (
                  <DingTalkGroupPushConfig
                    groupsList={dingtalkGroupsList}
                    selectedGroupIds={dingtalkSelectedGroupIds}
                    onToggleGroup={(id) =>
                      setDingtalkSelectedGroupIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllGroups={(ids, select) =>
                      setDingtalkSelectedGroupIds(select ? ids : [])
                    }
                    onAddGroup={(g) => setDingtalkGroupsList((prev) => [g, ...prev])}
                    showToast={showToast}
                  />
                )}

                {activeChannelId === "feishu_group" && (
                  <FeishuGroupPushConfig
                    groupsList={feishuGroupsList}
                    selectedGroupIds={feishuSelectedGroupIds}
                    onToggleGroup={(id) =>
                      setFeishuSelectedGroupIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllGroups={(ids, select) =>
                      setFeishuSelectedGroupIds(select ? ids : [])
                    }
                    onAddGroup={(g) => setFeishuGroupsList((prev) => [g, ...prev])}
                    showToast={showToast}
                  />
                )}

                {activeChannelId === "email" && (
                  <EmailPushConfig
                    emailList={emailList}
                    selectedEmailIds={emailSelectedIds}
                    onToggleEmail={(id) =>
                      setEmailSelectedIds((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    onSelectAllEmails={(ids, select) =>
                      setEmailSelectedIds(select ? ids : [])
                    }
                    onAddEmail={(e) => setEmailList((prev) => [e, ...prev])}
                    showToast={showToast}
                  />
                )}
              </div>
            </section>
          </main>
        ) : (
          /* Records View */
          <main className="flex-1 overflow-y-auto p-6 bg-white">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-amber-700" />
                  <div>
                    <h4 className="text-sm font-bold text-amber-900">预警数据推送历史与派发日志</h4>
                    <p className="text-xs text-amber-700 mt-0.5">
                      显示近期针对该预警信息以及系统各推送通道的分发状态记录
                    </p>
                  </div>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-white text-amber-800 border border-amber-300 font-bold">
                  实时记录
                </span>
              </div>

              {/* User Push Records */}
              <div className="border border-[#E2DCCE] rounded-xl overflow-hidden bg-white shadow-3xs">
                <div className="px-5 py-3 bg-gray-50 border-b border-[#E2DCCE] font-bold text-xs text-gray-800">
                  个人推送派发记录 (公众号 / 密信)
                </div>
                <div className="divide-y divide-gray-100">
                  {RECORD_USERS.map((user) => (
                    <div key={user.name} className="px-5 py-3.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-sm">
                          {user.avatar}
                        </span>
                        <div>
                          <b className="font-bold text-gray-900">{user.name}</b>
                          <p className="text-gray-500 text-[11px]">通道：{user.channel} · 微信：{user.alias}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          {user.status}
                        </span>
                        <span className="text-gray-400 text-[11px]">{user.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Group Push Records */}
              <div className="border border-[#E2DCCE] rounded-xl overflow-hidden bg-white shadow-3xs">
                <div className="px-5 py-3 bg-gray-50 border-b border-[#E2DCCE] font-bold text-xs text-gray-800">
                  群组与专网终端推送派发记录
                </div>
                <div className="divide-y divide-gray-100">
                  {RECORD_GROUPS.map((group) => (
                    <div key={group.name} className="px-5 py-3.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold">
                          群
                        </span>
                        <div>
                          <b className="font-bold text-gray-900">{group.name}</b>
                          <p className="text-gray-500 text-[11px]">通道：{group.channel}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          {group.status}
                        </span>
                        <span className="text-gray-400 text-[11px]">{group.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* Modal Footer */}
        {activeTab === "channels" && (
          <footer className="flex items-center justify-between border-t border-[#EEEAE3] bg-[#FAF8F5] px-6 py-3.5 shrink-0">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Info className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                已选择当前通道：
                <strong className="text-[#593E1A] font-bold">{currentChannel.name}</strong>
                ，使用模板：
                <strong className="text-gray-900 font-bold">【{selectedTemplate.name}】</strong>
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#D9D3CA] bg-white px-5 py-2 text-xs text-gray-700 hover:bg-gray-50 transition cursor-pointer font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSendPush}
                className="flex items-center gap-2 rounded-lg bg-[#593E1A] px-6 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#422e14] transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>确认并立即推送</span>
              </button>
            </div>
          </footer>
        )}
      </section>

      {/* Push Template Selector Modal */}
      {isTemplateModalOpen && (
        <PushTemplateModal
          selectedTemplateId={selectedTemplate.id}
          onSelectTemplate={(tpl) => setSelectedTemplate(tpl)}
          onClose={() => setIsTemplateModalOpen(false)}
        />
      )}
    </div>
  );
}
