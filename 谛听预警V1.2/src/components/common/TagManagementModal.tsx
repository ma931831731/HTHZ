import React, { useEffect, useState } from "react";
import { X, Plus, Sparkles } from "lucide-react";
import { Article } from "../../types";

export type PlatformScopeId =
  | "all"
  | "quanqiuyan"
  | "hetu"
  | "quanwangsou"
  | "xishuju";

export interface SharedTagItem {
  id: string;
  name: string;
  description: string;
  count: number;
  time: string;
  enabled: boolean;
}

export interface SharedTagGroup {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  onlySelfVisible: boolean;
  platforms: PlatformScopeId[];
  tags: SharedTagItem[];
}

export const DEFAULT_SHARED_TAG_GROUPS: SharedTagGroup[] = [
  {
    id: "group-region",
    name: "区域标签",
    description: "山西各市",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [
      {
        id: "tag-reg-1",
        name: "太原",
        description: "涉及太原市主城区及下辖区县政务民生舆情",
        count: 142,
        time: "2026-11-17 16:40:12",
        enabled: true,
      },
      {
        id: "tag-reg-2",
        name: "大同",
        description: "涉及大同市能源转型、文旅产业及民生动态",
        count: 68,
        time: "2026-11-16 11:15:30",
        enabled: true,
      },
    ],
  },
  {
    id: "group-unit",
    name: "单位标签",
    description: "暂无分组说明",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [
      {
        id: "tag-unit-1",
        name: "涉政",
        description: "涉及政务服务窗口、公职人员作风及政策执行",
        count: 19,
        time: "2026-11-15 09:58:55",
        enabled: true,
      },
      {
        id: "tag-unit-2",
        name: "涉交通",
        description: "涉及公路桥梁、高铁站房建设及城乡客运管理",
        count: 31,
        time: "2026-11-14 15:12:09",
        enabled: true,
      },
    ],
  },
  {
    id: "group-police",
    name: "涉警",
    description: "暂无分组说明",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["xishuju", "quanqiuyan", "hetu"],
    tags: [],
  },
  {
    id: "group-1",
    name: "一国两制标签组",
    description: "暂无分组说明",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all", "xishuju", "hetu"],
    tags: [
      {
        id: "tag-1-1",
        name: "热点事件",
        description: "重大社会关注与跨境热点事件打标",
        count: 46,
        time: "2026-11-17 10:20:00",
        enabled: true,
      },
    ],
  },
  {
    id: "group-2",
    name: "非标违约风险排查",
    description: "个人跟踪关注的城投债务展期、非标定融涉诉维权事件",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [
      {
        id: "tag-2-1",
        name: "双节",
        description: "重要节假日期间消费与出行风险监测",
        count: 18,
        time: "2026-11-16 14:12:00",
        enabled: true,
      },
      {
        id: "tag-2-2",
        name: "传统节日",
        description: "民俗文化活动与公共安全保障打标",
        count: 12,
        time: "2026-11-15 09:30:00",
        enabled: true,
      },
      {
        id: "tag-2-3",
        name: "技能型独家",
        description: "深度财经调查与独家风险穿透报道",
        count: 9,
        time: "2026-11-14 17:45:00",
        enabled: true,
      },
    ],
  },
  {
    id: "group-3",
    name: "城投债务与金融穿透风控组",
    description: "地方城投债券及融资平台展期兑付风控监测",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [],
  },
  {
    id: "group-4",
    name: "高原交通与地质灾害预警组",
    description: "高原极端天气、交通管制与地质灾害应急响应监测",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [
      {
        id: "tag-4-1",
        name: "应急救援",
        description: "突发灾害现场抢险与应急救援进展",
        count: 34,
        time: "2026-11-17 08:15:22",
        enabled: true,
      },
      {
        id: "tag-4-2",
        name: "地质塌方",
        description: "公路边坡滑坡、泥石流及塌方险情预警",
        count: 21,
        time: "2026-11-16 19:05:11",
        enabled: true,
      },
    ],
  },
  {
    id: "group-5",
    name: "新媒体矩阵与热搜切片组",
    description: "政务新媒体矩阵传播与全网热搜榜单切片归档",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [
      {
        id: "tag-5-1",
        name: "政务发布",
        description: "权威部门官方通报与政策解读",
        count: 85,
        time: "2026-11-17 11:30:00",
        enabled: true,
      },
      {
        id: "tag-5-2",
        name: "文旅宣传",
        description: "地方文旅推介与城市形象正面传播",
        count: 63,
        time: "2026-11-16 15:40:00",
        enabled: true,
      },
    ],
  },
  {
    id: "group-6",
    name: "台海两岸舆情态势研判组",
    description: "台海局势、两岸民生交流与外媒报道专项监测",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [
      {
        id: "tag-6-1",
        name: "民生热点",
        description: "社会民生关切与公共服务讨论",
        count: 112,
        time: "2026-11-17 12:10:00",
        enabled: true,
      },
      {
        id: "tag-6-2",
        name: "外媒报道",
        description: "境外媒体关注议题与跨语种传播监测",
        count: 47,
        time: "2026-11-16 20:18:00",
        enabled: true,
      },
    ],
  },
  {
    id: "group-7",
    name: "涉政敏感与突发响应组",
    description: "突发公共事件与涉政敏感言论快速响应打标",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [
      {
        id: "tag-7-1",
        name: "涉政言论",
        description: "重点涉政议题与敏感舆论苗头",
        count: 29,
        time: "2026-11-17 09:05:00",
        enabled: true,
      },
      {
        id: "tag-7-2",
        name: "突发事件",
        description: "突发公共安全与社会面紧急事件",
        count: 54,
        time: "2026-11-17 14:22:00",
        enabled: true,
      },
    ],
  },
  {
    id: "group-negative",
    name: "涉及负面标签组",
    description: "暂无分组说明",
    enabled: false,
    onlySelfVisible: false,
    platforms: ["all"],
    tags: [],
  },
  {
    id: "group-livelihood",
    name: "民生领域标签组",
    description: "医疗、教育、人口、消费维权等重点民生领域",
    enabled: true,
    onlySelfVisible: false,
    platforms: ["xishuju"],
    tags: [
      {
        id: "tag-live-1",
        name: "涉医疗",
        description: "医院就诊体验、医保报销及公共卫生服务",
        count: 14,
        time: "2026-11-13 09:59:06",
        enabled: true,
      },
      {
        id: "tag-live-2",
        name: "涉教育",
        description: "中小学招生划片、校园安全与师德师风",
        count: 13,
        time: "2026-11-12 23:31:30",
        enabled: true,
      },
    ],
  },
];

const STORAGE_KEY = "diting_shared_tag_groups_v2";

export function loadSharedTagGroups(): SharedTagGroup[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SHARED_TAG_GROUPS;
}

export function saveSharedTagGroups(groups: SharedTagGroup[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
    window.dispatchEvent(new CustomEvent("diting-tag-groups-updated"));
  } catch {
    // ignore storage errors
  }
}

export interface TagManagementModalProps {
  article: Article | { id: string; title: string; [key: string]: any };
  initialTags?: string[];
  onClose: () => void;
  onSaveTags: (tags: string[]) => void;
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

export function TagManagementModal({
  article,
  initialTags = [],
  onClose,
  onSaveTags,
  showToast,
}: TagManagementModalProps) {
  const [tagGroups, setTagGroups] = useState<SharedTagGroup[]>(() =>
    loadSharedTagGroups()
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);

  // Inline "Add tag to group" state
  const [addingTagGroupId, setAddingTagGroupId] = useState<string | null>(null);
  const [newTagInput, setNewTagInput] = useState<string>("");

  useEffect(() => {
    const handleSync = () => {
      setTagGroups(loadSharedTagGroups());
    };
    window.addEventListener("diting-tag-groups-updated", handleSync);
    return () =>
      window.removeEventListener("diting-tag-groups-updated", handleSync);
  }, []);

  // Toggle tag selection
  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Clear all selected tags
  const handleClearAll = () => {
    setSelectedTags([]);
  };

  // Add tag to specific group
  const handleAddTagToGroup = (groupId: string) => {
    const rawTag = newTagInput.trim();
    if (!rawTag) {
      setAddingTagGroupId(null);
      return;
    }

    const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const nextGroups = tagGroups.map((g) => {
      if (g.id === groupId) {
        const exists = g.tags.some((t) => t.name === rawTag);
        if (!exists) {
          return {
            ...g,
            tags: [
              ...g.tags,
              {
                id: `tag-${Date.now()}`,
                name: rawTag,
                description: "",
                count: 1,
                time: nowStr,
                enabled: true,
              },
            ],
          };
        }
      }
      return g;
    });

    setTagGroups(nextGroups);
    saveSharedTagGroups(nextGroups);

    // Automatically select the newly created tag
    if (!selectedTags.includes(rawTag)) {
      setSelectedTags((prev) => [...prev, rawTag]);
    }

    setAddingTagGroupId(null);
    setNewTagInput("");

    if (showToast) {
      showToast(`已成功新增标签「${rawTag}」并选中`, "success");
    }
  };

  // Confirm and Save
  const handleConfirmSave = () => {
    onSaveTags(selectedTags);
    if (showToast) {
      showToast(
        `已为《${
          article.title ? article.title.slice(0, 14) + "..." : "选定数据"
        }》保存 ${selectedTags.length} 个标签`,
        "success"
      );
    }
    onClose();
  };

  const visibleGroups = tagGroups.filter((g) => g.enabled);

  return (
    <div
      className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px] animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative flex h-[760px] w-[680px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-24px)] flex-col overflow-hidden rounded-xl bg-white font-sans shadow-2xl border border-[#E2DCCE]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <header className="flex items-start justify-between bg-white px-6 pt-5 pb-3 border-b border-[#F1EDE4] shrink-0">
          <div className="flex flex-col gap-1.5 min-w-0 pr-4">
            <h2 className="text-[18px] font-bold text-[#2C2218] leading-tight">
              添加与调整标签
            </h2>
            <p className="text-[13px] text-[#7A7062] truncate max-w-[580px]">
              <span className="font-bold text-[#593E1A]">已选对象：</span>{" "}
              <span>
                {article.title ||
                  "老外彻底懵圈！深圳一条马路，直接吊打欧美一线城市"}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9B9080] hover:bg-[#FAF8F4] hover:text-[#593E1A] transition cursor-pointer shrink-0"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Modal Main Scrollable Area */}
        <main className="flex-1 overflow-y-auto px-6 py-4 space-y-5 bg-white">
          {visibleGroups.map((group) => {
            const enabledTags = group.tags.filter((t) => t.enabled);
            return (
              <div key={group.id} className="space-y-3">
                {/* Group Title Row */}
                <div className="flex items-center gap-2">
                  <span className="w-1 h-3.5 bg-[#8C6B39] rounded-xs inline-block shrink-0" />
                  <h4 className="text-[14px] font-bold text-[#2C2218]">
                    {group.name}
                  </h4>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-medium border ${
                      group.onlySelfVisible
                        ? "bg-[#F5EFE2] text-[#593E1A] border-[#DFD2BC]"
                        : "bg-[#FAF6EE] text-[#8C6B39] border-[#EADFCB]"
                    }`}
                  >
                    {group.onlySelfVisible ? "仅本人可见" : "全员可见"}
                  </span>
                  <span className="text-[12.5px] text-[#8E8374]">
                    （{enabledTags.length}个可用）
                  </span>
                </div>

                {/* Tags Flex Row */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  {enabledTags.map((tagItem) => {
                    const isSelected = selectedTags.includes(tagItem.name);
                    return (
                      <button
                        key={tagItem.id}
                        type="button"
                        onClick={() => handleToggleTag(tagItem.name)}
                        className={`px-4 py-1.5 rounded text-[13px] transition cursor-pointer ${
                          isSelected
                            ? "border border-dashed border-[#8C6B39] bg-[#FAF6EE] text-[#593E1A] font-medium"
                            : "border border-[#E5DFD3] bg-[#FAF8F4] text-[#2C2218] hover:border-[#C5B396] hover:text-[#8C6B39]"
                        }`}
                      >
                        {tagItem.name}
                      </button>
                    );
                  })}

                  {/* Add Tag to Group Inline Button */}
                  {addingTagGroupId === group.id ? (
                    <div className="inline-flex items-center gap-1.5 bg-[#FAF6EE] px-2 py-1 rounded border border-[#EADFCB]">
                      <input
                        type="text"
                        autoFocus
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        placeholder="输入标签名"
                        className="w-24 px-2 py-0.5 text-xs rounded border border-[#D8CBB8] bg-white text-[#2C2218] focus:outline-none focus:border-[#8C6B39]"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddTagToGroup(group.id);
                          if (e.key === "Escape") setAddingTagGroupId(null);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddTagToGroup(group.id)}
                        className="px-2 py-0.5 text-xs font-medium bg-[#8C6B39] text-white rounded hover:bg-[#72542B] cursor-pointer"
                      >
                        确定
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingTagGroupId(null)}
                        className="p-0.5 text-[#9B9080] hover:text-[#593E1A] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingTagGroupId(group.id);
                        setNewTagInput("");
                      }}
                      className="w-8 h-8 rounded bg-[#FAF6EE] hover:bg-[#F2E9D8] text-[#8C6B39] border border-[#EADFCB] flex items-center justify-center transition cursor-pointer"
                      title="在此标签组下新增标签"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </main>

        {/* Bottom Selected Tags Summary Box */}
        <div className="mx-6 my-3 rounded-lg border border-[#ECE6DB] bg-[#FAF8F4] px-4 py-3 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[#593E1A]">
              当前已选：{" "}
              <strong className="text-[#8C6B39] font-bold mx-0.5">
                {selectedTags.length}
              </strong>{" "}
              个标签
            </span>

            <button
              type="button"
              onClick={handleClearAll}
              disabled={selectedTags.length === 0}
              className="flex items-center gap-1 text-xs text-[#8E8374] hover:text-[#593E1A] disabled:opacity-40 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>一键清空</span>
            </button>
          </div>

          {selectedTags.length === 0 ? (
            <p className="text-xs text-[#9B9080] py-0.5">暂未选择任何标签</p>
          ) : (
            <div className="flex items-center gap-2 flex-wrap max-h-24 overflow-y-auto pt-0.5">
              {selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 bg-[#FAF6EE] text-[#8C6B39] border border-[#EADFCB] px-2.5 py-1 rounded text-xs font-medium transition-all"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className="text-[#A88B5C] hover:text-[#593E1A] cursor-pointer leading-none"
                    title="移除此标签"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <footer className="flex items-center justify-end gap-2.5 border-t border-[#F1EDE4] bg-white px-6 py-3.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#F4F1EA] hover:bg-[#EAE4D7] px-5 py-1.5 text-[13px] font-medium text-[#593E1A] transition cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleConfirmSave}
            className="rounded-md bg-[#8C6B39] hover:bg-[#72542B] px-5 py-1.5 text-[13px] font-medium text-white shadow-2xs transition cursor-pointer"
          >
            确认
          </button>
        </footer>
      </div>
    </div>
  );
}
