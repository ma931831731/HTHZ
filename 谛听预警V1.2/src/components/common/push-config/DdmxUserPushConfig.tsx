import React, { useState } from "react";
import {
  Shield,
  Download,
  CheckCircle2,
  CheckSquare,
  Square,
  Search,
  X,
  Smartphone,
  QrCode,
  UserX,
  Bell,
} from "lucide-react";

export interface DdmxPersonnel {
  id: string;
  name: string;
  wxNickname: string;
  avatar: string;
  orgName: string;
  isActivated: boolean; // true = 已下载并激活; false = 未激活
}

export const MOCK_DDMX_USERS: DdmxPersonnel[] = [
  // 1. 机构内已经开通点点密信的人员清单
  {
    id: "ddmx-u1",
    name: "王骁",
    wxNickname: "Shawn_WX",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
    orgName: "宣传处 / 综合研判科",
    isActivated: true,
  },
  {
    id: "ddmx-u2",
    name: "李婷",
    wxNickname: "Ting_Echo",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&auto=format&fit=crop&q=80",
    orgName: "融媒中心 / 舆情审核组",
    isActivated: true,
  },
  {
    id: "ddmx-u3",
    name: "张建国",
    wxNickname: "JG_TechSafe",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    orgName: "技术运维科 / 安全监控室",
    isActivated: true,
  },
  {
    id: "ddmx-u4",
    name: "赵云峰",
    wxNickname: "Yunfeng_Ops",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
    orgName: "直属应急机动队 / 处置专班",
    isActivated: true,
  },
  {
    id: "ddmx-u5",
    name: "陈思远",
    wxNickname: "Siyuan_Chen",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80",
    orgName: "四川省委网信办 / 应急指挥处",
    isActivated: true,
  },
  {
    id: "ddmx-u6",
    name: "周晓薇",
    wxNickname: "Vivian_Zhou",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80",
    orgName: "成都市网络安全中心 / 预警研判室",
    isActivated: true,
  },

  // 2. 机构已启用，但未开通点点密信的人员清单
  {
    id: "ddmx-u7",
    name: "刘志强",
    wxNickname: "Zhiqiang_L",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
    orgName: "交警支队 / 指挥调度室",
    isActivated: false,
  },
  {
    id: "ddmx-u8",
    name: "孙雅琴",
    wxNickname: "Sunny_Auditor",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80",
    orgName: "审计合规处 / 风险合规科",
    isActivated: false,
  },
  {
    id: "ddmx-u9",
    name: "郭伟民",
    wxNickname: "Weimin_Guo",
    avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&auto=format&fit=crop&q=80",
    orgName: "高新区网宣大队 / 监测组",
    isActivated: false,
  },
  {
    id: "ddmx-u10",
    name: "韩雪菲",
    wxNickname: "Snow_Fei",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
    orgName: "锦江区网宣大队 / 采编室",
    isActivated: false,
  },
];

interface DdmxUserPushConfigProps {
  selectedUserIds: string[];
  onToggleUser: (userId: string) => void;
  onSelectAllUsers: (userIds: string[], select: boolean) => void;
  showToast?: (msg: string, type?: "success" | "loading" | "error") => void;
  userAlertStatusMap?: Record<string, "已预警" | "未预警">;
  showAlertStatus?: boolean;
}

export const DdmxUserPushConfig: React.FC<DdmxUserPushConfigProps> = ({
  selectedUserIds,
  onToggleUser,
  onSelectAllUsers,
  showToast,
  userAlertStatusMap,
  showAlertStatus = false,
}) => {
  const [downloadModalOpen, setDownloadModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Filter users
  const activatedUsers = MOCK_DDMX_USERS.filter((u) => u.isActivated);
  const unactivatedUsers = MOCK_DDMX_USERS.filter((u) => !u.isActivated);

  const filteredUsers = MOCK_DDMX_USERS.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      u.name.toLowerCase().includes(q) ||
      u.wxNickname.toLowerCase().includes(q) ||
      u.orgName.toLowerCase().includes(q)
    );
  });

  // Check if all selectable (activated) users are selected
  const isAllSelectableSelected =
    activatedUsers.length > 0 &&
    activatedUsers.every((u) => selectedUserIds.includes(u.id));

  return (
    <div className="flex flex-col">
      {/* 1. Unified Table: 机构人员清单与点点密信接收配置 */}
      <div className="bg-white overflow-hidden">
        {/* Table Header Row */}
        <div className="pb-3.5 bg-white flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-2 h-2 rounded-full bg-[#593E1A]"></div>
            <h3 className="text-[13.5px] font-bold text-gray-900">
              机构人员清单与点点密信接收配置
            </h3>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200 font-medium">
              共 {MOCK_DDMX_USERS.length} 人（已勾选 {selectedUserIds.length} 人）
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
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

            {/* Select All Action (only targets activated users) */}
            <button
              type="button"
              onClick={() => {
                const targetIds = activatedUsers.map((u) => u.id);
                onSelectAllUsers(targetIds, !isAllSelectableSelected);
                if (showToast) {
                  if (!isAllSelectableSelected) {
                    showToast(`已一键勾选 ${targetIds.length} 位已激活人员`, "success");
                  } else {
                    showToast("已取消全选人员", "success");
                  }
                }
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-[#593E1A] hover:text-[#422e14] px-2.5 py-1 rounded-md bg-white hover:bg-gray-50 border border-[#E2DCCE] transition cursor-pointer shadow-3xs"
              title="选择或取消全部已激活人员"
            >
              {isAllSelectableSelected ? (
                <CheckSquare className="w-4 h-4 text-[#593E1A]" />
              ) : (
                <Square className="w-4 h-4 text-gray-400" />
              )}
              <span>【全选】</span>
            </button>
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
                <th className="py-2.5 px-3 font-medium text-right pr-4">账号状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={showAlertStatus ? 6 : 5}
                    className="py-8 text-center text-gray-400"
                  >
                    未检索到匹配的密信人员
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isActivated = user.isActivated;
                  const isChecked = isActivated && selectedUserIds.includes(user.id);
                  const pushStatus = userAlertStatusMap?.[user.id] ?? (
                    user.id === "ddmx-u1" || user.id === "ddmx-u3" ? "已预警" : "未预警"
                  );

                  return (
                    <tr
                      key={user.id}
                      onClick={() => {
                        if (!isActivated) {
                          if (showToast) {
                            showToast(`「${user.name}」尚未激活点点密信账号，不可选择`, "error");
                          }
                          return;
                        }
                        onToggleUser(user.id);
                      }}
                      className={`transition ${
                        !isActivated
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
                          disabled={!isActivated}
                          onChange={() => {}}
                          className={`w-4 h-4 rounded text-[#593E1A] focus:ring-[#593E1A] accent-[#593E1A] ${
                            !isActivated ? "cursor-not-allowed opacity-40" : "cursor-pointer"
                          }`}
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className={`w-7 h-7 rounded-full object-cover border border-gray-200 shadow-3xs shrink-0 transition ${
                              !isActivated ? "grayscale opacity-50 contrast-75" : ""
                            }`}
                          />
                          <span
                            className={`font-medium truncate ${
                              !isActivated ? "text-gray-400" : "text-gray-700"
                            }`}
                            title={user.wxNickname}
                          >
                            {user.wxNickname}
                          </span>
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-3 font-bold whitespace-nowrap ${
                          !isActivated ? "text-gray-400 font-normal" : "text-gray-900"
                        }`}
                      >
                        {user.name}
                      </td>
                      <td className="py-2.5 px-3 max-w-[170px]">
                        <span
                          title={user.orgName}
                          className={`inline-block max-w-full truncate px-2 py-0.5 rounded border text-[11.5px] align-middle ${
                            !isActivated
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
                    <td className="py-2.5 px-3 text-right pr-4">
                      {isActivated ? (
                        <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已激活
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11.5px] px-2.5 py-0.5 rounded-full font-medium bg-gray-100 text-gray-400 border border-gray-200">
                          <UserX className="w-3.5 h-3.5" />
                          未激活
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

      {/* MODAL: APP Download Modal (点击这里下载) */}
      {downloadModalOpen && (
        <div className="fixed inset-0 z-[220] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2DCCE] shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#593E1A] text-white">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    下载「点点密信」高安全加密客户端
                  </h3>
                  <p className="text-xs text-gray-500">
                    端到端国密加密 · 敏感舆情专用私密通道
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDownloadModalOpen(false)}
                className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-6 flex flex-col items-center text-center">
              <div className="p-3 bg-white border-2 border-[#593E1A]/20 rounded-2xl shadow-3xs mb-4">
                {/* Simulated QR Code */}
                <div className="w-44 h-44 bg-[#FAF8F3] border border-[#E2DCCE] rounded-xl flex flex-col items-center justify-center p-3 relative group">
                  <QrCode className="w-32 h-32 text-[#593E1A]" />
                  <span className="text-[10px] font-bold text-[#593E1A] mt-1 bg-white px-2 py-0.5 rounded border border-[#E2DCCE]">
                    扫码极速下载 APP
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 max-w-xs text-xs text-gray-600">
                <p className="font-bold text-gray-900">
                  支持 iOS 与 Android 双平台系统
                </p>
                <p className="text-gray-500 text-[11px] leading-relaxed">
                  请使用手机自带浏览器或微信扫码下载并完成机构账号激活与手机号实名绑定。
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full mt-5">
                <a
                  href="#download-ios"
                  onClick={(e) => {
                    e.preventDefault();
                    if (showToast) showToast("已启动 iOS App Store 安装引导", "success");
                  }}
                  className="px-3 py-2 rounded-lg bg-[#FAF8F3] hover:bg-[#F2DFBA]/40 border border-[#E2DCCE] text-xs font-bold text-[#593E1A] flex items-center justify-center gap-1.5 transition"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>iOS 客户端</span>
                </a>
                <a
                  href="#download-android"
                  onClick={(e) => {
                    e.preventDefault();
                    if (showToast) showToast("已启动 Android APK 安装包下载", "success");
                  }}
                  className="px-3 py-2 rounded-lg bg-[#FAF8F3] hover:bg-[#F2DFBA]/40 border border-[#E2DCCE] text-xs font-bold text-[#593E1A] flex items-center justify-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Android 客户端</span>
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => setDownloadModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition cursor-pointer"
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
