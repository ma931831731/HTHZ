import React, { useState, useMemo } from "react";
import {
  CheckCircle2,
  Clock,
  CheckSquare,
  Square,
  Search,
  UserCheck,
  UserX,
  Bell,
  X,
  Send,
  CheckCircle,
} from "lucide-react";

export interface WeChatOaUser {
  id: string;
  name: string;
  wxNickname: string;
  avatar: string;
  orgName: string;
  isFollowed: boolean; // true = 已关注; false = 未关注
  accountStatus: "active" | "stopped"; // active = 启用; stopped = 停止
}

export const MOCK_WECHAT_OA_USERS: WeChatOaUser[] = [
  // 1. 第一组：账号启用 且 公众号已关注的人员（排最上方）
  {
    id: "wx-oa-u1",
    name: "王骁",
    wxNickname: "Shawn_WX",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
    orgName: "宣传处 / 综合研判科",
    isFollowed: true,
    accountStatus: "active",
  },
  {
    id: "wx-oa-u2",
    name: "李婷",
    wxNickname: "Ting_Echo",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&auto=format&fit=crop&q=80",
    orgName: "融媒中心 / 舆情审核组",
    isFollowed: true,
    accountStatus: "active",
  },
  {
    id: "wx-oa-u3",
    name: "张建国",
    wxNickname: "JG_TechSafe",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    orgName: "技术运维科 / 安全监控室",
    isFollowed: true,
    accountStatus: "active",
  },
  {
    id: "wx-oa-u4",
    name: "赵云峰",
    wxNickname: "Yunfeng_Ops",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
    orgName: "直属应急机动队 / 处置专班",
    isFollowed: true,
    accountStatus: "active",
  },
  {
    id: "wx-oa-u5",
    name: "周晓薇",
    wxNickname: "Vivian_Zhou",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80",
    orgName: "成都市网络安全中心 / 预警研判室",
    isFollowed: true,
    accountStatus: "active",
  },

  // 2. 第二组：公众号已关注，但账号未启用（排中间）
  {
    id: "wx-oa-u6",
    name: "刘志强",
    wxNickname: "Zhiqiang_L",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
    orgName: "交警支队 / 指挥调度室",
    isFollowed: true,
    accountStatus: "stopped",
  },
  {
    id: "wx-oa-u7",
    name: "郭伟民",
    wxNickname: "Weimin_Guo",
    avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&auto=format&fit=crop&q=80",
    orgName: "高新区网宣大队 / 监测组",
    isFollowed: true,
    accountStatus: "stopped",
  },

  // 3. 第三组：公众号未关注人员（排最底部）
  {
    id: "wx-oa-u8",
    name: "孙雅琴",
    wxNickname: "Sunny_Auditor",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80",
    orgName: "审计合规处 / 风险合规科",
    isFollowed: false,
    accountStatus: "active",
  },
  {
    id: "wx-oa-u9",
    name: "韩雪菲",
    wxNickname: "Snow_Fei",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
    orgName: "锦江区网宣大队 / 采编室",
    isFollowed: false,
    accountStatus: "active",
  },
  {
    id: "wx-oa-u10",
    name: "陈思远",
    wxNickname: "Siyuan_Chen",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80",
    orgName: "四川省委网信办 / 应急指挥处",
    isFollowed: false,
    accountStatus: "stopped",
  },
];

interface WeChatOaPushConfigProps {
  selectedUserIds: string[];
  onToggleUser: (userId: string) => void;
  onSelectAllUsers: (userIds: string[], select: boolean) => void;
  isVerified?: boolean;
  onVerifySuccess?: () => void;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
  userAlertStatusMap?: Record<string, "已预警" | "未预警">;
  showAlertStatus?: boolean;
}

export const WeChatOaPushConfig: React.FC<WeChatOaPushConfigProps> = ({
  selectedUserIds,
  onToggleUser,
  onSelectAllUsers,
  showToast,
  userAlertStatusMap,
  showAlertStatus = false,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Filtered & sorted users
  // 规则：
  // 1. 账号启用 且 公众号已关注 (group 1)
  // 2. 公众号已关注，但账号未启用 (group 2)
  // 3. 公众号未关注人员 (group 3)
  const sortedUsers = useMemo(() => {
    const list = [...MOCK_WECHAT_OA_USERS];
    return list.sort((a, b) => {
      const getPriority = (u: WeChatOaUser) => {
        if (u.accountStatus === "active" && u.isFollowed) return 1;
        if (u.accountStatus === "stopped" && u.isFollowed) return 2;
        return 3;
      };
      return getPriority(a) - getPriority(b);
    });
  }, []);

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return sortedUsers;
    const q = searchQuery.toLowerCase().trim();
    return sortedUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.wxNickname.toLowerCase().includes(q) ||
        u.orgName.toLowerCase().includes(q)
    );
  }, [sortedUsers, searchQuery]);

  // Selectable users: 仅同时满足【账号启用 + 公众号已关注】
  const validSelectableUsers = useMemo(() => {
    return MOCK_WECHAT_OA_USERS.filter(
      (u) => u.accountStatus === "active" && u.isFollowed
    );
  }, []);

  const isAllValidSelected =
    validSelectableUsers.length > 0 &&
    validSelectableUsers.every((u) => selectedUserIds.includes(u.id));

  // Handle 全选 action: 仅自动勾选同时满足 账号启用 + 公众号已关注 的人员
  const handleToggleSelectAll = () => {
    const validIds = validSelectableUsers.map((u) => u.id);
    onSelectAllUsers(validIds, !isAllValidSelected);
    if (showToast) {
      if (!isAllValidSelected) {
        showToast(
          `已一键勾选 ${validIds.length} 位符合条件（账号启用且已关注）的人员`,
          "success"
        );
      } else {
        showToast("已取消全选人员", "success");
      }
    }
  };

  return (
    <div className="flex flex-col">
      {/* 1. 渠道适用场景与限制说明 Banner */}
      <div className="pb-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-amber-50 text-[#593E1A] shrink-0 border border-amber-200">
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xs text-gray-700 leading-relaxed">
            <strong className="text-[#593E1A]">渠道适用场景说明：</strong>
            <span>1、使用微信公众号推送，该用户必须关注</span>
            <strong className="text-[#593E1A] font-bold">【陕西康奈网络】</strong>
            <span>微信公众号；2、微信公众号推送渠道只支持</span>
            <strong className="text-amber-800 font-bold">精准舆情数据</strong>
            <span>。</span>
          </div>
        </div>
      </div>

      {/* Horizontal Divider */}
      <div className="border-t border-[#E2DCCE] my-2"></div>

      {/* 2. 配置容器 - 人员列表 */}
      <div className="bg-white overflow-hidden pt-2">
        {/* Table Header Row */}
        <div className="pb-3.5 bg-white flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#593E1A]"></div>
              <h3 className="text-[13.5px] font-bold text-gray-900">
                人员列表
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200 font-medium">
                共 {MOCK_WECHAT_OA_USERS.length} 人（已勾选 {selectedUserIds.length} 人）
              </span>
            </div>

            {/* 全选按钮（移动到人员列表标题后方，仅自动勾选：账号启用 + 公众号已关注） */}
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="flex items-center gap-1.5 text-xs font-bold text-[#593E1A] hover:text-[#422e14] px-2.5 py-1 rounded-md bg-white hover:bg-gray-50 border border-[#E2DCCE] transition cursor-pointer shadow-3xs"
              title="全选逻辑：仅自动勾选同时满足账号启用且公众号已关注的人员"
            >
              {isAllValidSelected ? (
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
                placeholder="搜索姓名 / 微信昵称 / 组织..."
                className="w-52 pl-7 pr-2.5 py-1 text-xs rounded-md border border-[#E2DCCE] bg-white focus:outline-none focus:ring-1 focus:ring-[#593E1A] focus:border-[#593E1A]"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-2" />
            </div>
          </div>
        </div>

        {/* Table Head & Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-[#E2DCCE] bg-gray-50/70 text-gray-500">
                <th className="py-2.5 px-3 w-10 text-center font-medium">选择</th>
                <th className="py-2.5 px-3 font-medium">微信信息</th>
                <th className="py-2.5 px-3 font-medium w-24">姓名</th>
                <th className="py-2.5 px-3 font-medium w-48">所在组织</th>
                {showAlertStatus && (
                  <th className="py-2.5 px-3 font-medium text-center">预警状态</th>
                )}
                <th className="py-2.5 px-3 font-medium text-center">关注状态</th>
                <th className="py-2.5 px-3 font-medium text-right pr-4">账号状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={showAlertStatus ? 7 : 6}
                    className="py-8 text-center text-gray-400"
                  >
                    未检索到匹配的微信公众号人员
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isChecked = selectedUserIds.includes(user.id);
                  const isEligible = user.accountStatus === "active" && user.isFollowed;
                  const pushStatus = userAlertStatusMap?.[user.id] ?? (
                    user.id === "wx-oa-u1" || user.id === "wx-oa-u3" || user.id === "wx-oa-u5" ? "已预警" : "未预警"
                  );

                  return (
                    <tr
                      key={user.id}
                      onClick={() => {
                        if (!isEligible) {
                          if (showToast) {
                            if (!user.isFollowed && user.accountStatus !== "active") {
                              showToast(`${user.name} 未关注公众号且账号已停止，不可选择`, "error");
                            } else if (!user.isFollowed) {
                              showToast(`${user.name} 尚未关注【陕西康奈网络】公众号，不可选择`, "error");
                            } else {
                              showToast(`${user.name} 账号已停止，不可选择`, "error");
                            }
                          }
                          return;
                        }
                        onToggleUser(user.id);
                      }}
                      className={`transition ${
                        !isEligible
                          ? "bg-gray-50/60 opacity-60 cursor-not-allowed select-none"
                          : isChecked
                          ? "bg-[#FAF8F3]/60 hover:bg-[#FAF8F3]/80 cursor-pointer"
                          : "hover:bg-[#FAF8F3]/40 cursor-pointer"
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={!isEligible}
                          onChange={() => {}}
                          className={`w-4 h-4 rounded text-[#593E1A] focus:ring-[#593E1A] accent-[#593E1A] ${
                            !isEligible ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                          }`}
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className={`w-7 h-7 rounded-full object-cover border border-gray-200 shadow-3xs shrink-0 transition ${
                              !isEligible ? "grayscale opacity-50 contrast-75" : ""
                            }`}
                          />
                          <span
                            className={`font-medium truncate ${
                              !isEligible ? "text-gray-400" : "text-gray-700"
                            }`}
                            title={user.wxNickname}
                          >
                            {user.wxNickname}
                          </span>
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-3 font-bold whitespace-nowrap ${
                          !isEligible ? "text-gray-400 font-normal" : "text-gray-900"
                        }`}
                      >
                        {user.name}
                      </td>
                      <td className="py-2.5 px-3 max-w-[170px]">
                        <span
                          title={user.orgName}
                          className={`inline-block max-w-full truncate px-2 py-0.5 rounded border text-[11.5px] align-middle ${
                            !isEligible
                              ? "bg-gray-100/70 border-gray-200 text-gray-400"
                              : "bg-gray-100 border-gray-200/80 text-gray-600"
                          }`}
                        >
                          {user.orgName}
                        </span>
                      </td>
                      {showAlertStatus && (
                        <td className="py-2.5 px-3 text-center">
                          {pushStatus === "已预警" ? (
                            <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-300 shadow-3xs">
                              <Bell className="w-3.5 h-3.5 text-amber-600" />
                              已预警
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-medium bg-gray-100 text-gray-500 border border-gray-200">
                              未预警
                            </span>
                          )}
                        </td>
                      )}
                    <td className="py-2.5 px-3 text-center">
                      {user.isFollowed ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full ${
                            !isEligible
                              ? "bg-gray-100 text-gray-400 border border-gray-200 font-normal"
                              : "font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-3xs"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已关注
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-medium bg-gray-100 text-gray-400 border border-gray-200">
                          <UserX className="w-3.5 h-3.5" />
                          未关注
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right pr-4">
                      {user.accountStatus === "active" ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full ${
                            !isEligible
                              ? "bg-gray-100 text-gray-400 border border-gray-200 font-normal"
                              : "font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          启用
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-medium bg-gray-100 text-gray-400 border border-gray-200">
                          停止
                        </span>
                      )}
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const getWeChatOaUsersByIds = (userIds: string[]): WeChatOaUser[] =>
  MOCK_WECHAT_OA_USERS.filter((u) => userIds.includes(u.id));

interface WeChatOaRecipientPickerModalProps {
  open: boolean;
  onClose: () => void;
  selectedUserIds: string[];
  onChangeSelectedUserIds: (userIds: string[]) => void;
  title?: string;
  subtitle?: string;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
}

export const WeChatOaRecipientPickerModal: React.FC<
  WeChatOaRecipientPickerModalProps
> = ({
  open,
  onClose,
  selectedUserIds,
  onChangeSelectedUserIds,
  title = "选择微信公众号推送接收人",
  subtitle = "全局统一公众号关注成员与账号状态校验",
  showToast,
}) => {
  const [draftIds, setDraftIds] = useState<string[]>(selectedUserIds);

  React.useEffect(() => {
    if (open) {
      setDraftIds(selectedUserIds);
    }
  }, [open, selectedUserIds]);

  if (!open) return null;

  const selectedNames = getWeChatOaUsersByIds(draftIds).map((u) => u.name);

  return (
    <div
      className="fixed inset-0 z-[250] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#D8D0C0] shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#FAF8F4] border-b border-[#E5DFD3] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#593E1A]/10 text-[#593E1A] flex items-center justify-center shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#2C2218]">{title}</h3>
              <p className="text-xs text-gray-500 truncate mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1 rounded cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <WeChatOaPushConfig
            selectedUserIds={draftIds}
            onToggleUser={(userId) =>
              setDraftIds((prev) =>
                prev.includes(userId)
                  ? prev.filter((id) => id !== userId)
                  : [...prev, userId]
              )
            }
            onSelectAllUsers={(userIds, select) =>
              setDraftIds((prev) =>
                select
                  ? Array.from(new Set([...prev, ...userIds]))
                  : prev.filter((id) => !userIds.includes(id))
              )
            }
            showToast={showToast}
            showAlertStatus={false}
          />
        </div>

        <div className="px-6 py-3.5 bg-[#FAF8F4] border-t border-[#E5DFD3] flex items-center justify-between gap-4 shrink-0 flex-wrap">
          <span className="text-xs text-gray-500">
            已选{" "}
            <strong className="text-[#593E1A] font-mono">
              {draftIds.length}
            </strong>{" "}
            位接收人
            {selectedNames.length > 0 &&
              `（${selectedNames.slice(0, 4).join("、")}${
                selectedNames.length > 4 ? " 等" : ""
              }）`}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-4 bg-white hover:bg-gray-50 text-gray-700 border border-[#D8D0C0] rounded-md text-xs font-medium cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeSelectedUserIds(draftIds);
                onClose();
              }}
              className="h-8 px-4 bg-[#593E1A] hover:bg-[#3E2B12] text-white rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>确认选择 ({draftIds.length} 人)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

