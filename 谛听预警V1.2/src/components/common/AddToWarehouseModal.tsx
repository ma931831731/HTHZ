import React, { useState } from "react";
import { X, PlusCircle, Check, CheckSquare, Square, Building2, Eye, ShieldCheck, Globe } from "lucide-react";
import { Article } from "../../types";

export interface AddToWarehouseModalProps {
  article: Article | { id: string; title: string; [key: string]: any };
  onClose: () => void;
  onSuccess?: (selectedWarehouseNames: string[]) => void;
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

export interface WarehouseCategory {
  id: string;
  name: string;
}

export interface WarehouseItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  visibility: "全机构可见" | "指定人员可见" | "仅本人可见";
}

const CATEGORIES: WarehouseCategory[] = [
  { id: "舆情类", name: "舆情类" },
  { id: "融媒体类", name: "融媒体类" },
  { id: "境外类", name: "境外类" },
];

const INITIAL_WAREHOUSES: WarehouseItem[] = [
  // 舆情类
  {
    id: "wh-yq-1",
    categoryId: "舆情类",
    name: "突发舆情应急干预归档库",
    description: "实时沉淀各渠道突发舆情处置案卷与全网研判干预素材，供应急指挥决策调阅。",
    visibility: "全机构可见",
  },
  {
    id: "wh-yq-2",
    categoryId: "舆情类",
    name: "高风险声量追踪分析数据库",
    description: "持续监控高风险话题敏感词传播增量，自动比对重点博主观点，提供衍生风险预警。",
    visibility: "全机构可见",
  },
  {
    id: "wh-yq-3",
    categoryId: "舆情类",
    name: "重点事件舆论发展脉络库",
    description: "全周期记录重大热点舆情起因、发酵、峰值及平息阶段全景图谱，沉淀复盘案例。",
    visibility: "指定人员可见",
  },

  // 融媒体类 (精确匹配截图)
  {
    id: "wh-[#1]",
    categoryId: "融媒体类",
    name: "宝岛欢度国庆正向库",
    description: "监测广播节目中宝岛欢度国庆相关正向表述，抓取台胞共庆国庆内容，统计播出频次，沉淀家国认同类正向素材入库。",
    visibility: "全机构可见",
  },
  {
    id: "wh-[#2]",
    categoryId: "融媒体类",
    name: "两岸一家亲正向数据库",
    description: "监测全网及广播媒体中“两岸一家亲”相关正向内容，统计正面声量、传播渠道与受众认同观点，追踪正向话题传播脉络。",
    visibility: "全机构可见",
  },
  {
    id: "wh-[#3]",
    categoryId: "融媒体类",
    name: "和平统一预警库",
    description: "监测坚持和平统一主题舆情，跟踪声量变化、观点立场及衍生风险言论。",
    visibility: "全机构可见",
  },
  {
    id: "wh-[#4]",
    categoryId: "融媒体类",
    name: "一国两制正向数据库",
    description: "监测广播节目内“一国两制”相关表述，统计提及频次，抓取节目观点，捕捉负面解读、争议性表述等潜在舆情风险。",
    visibility: "全机构可见",
  },

  // 境外类
  {
    id: "wh-jw-1",
    categoryId: "境外类",
    name: "涉外媒体关注与编译数据库",
    description: "自动抓取并编译境外主流通讯社及外媒对我国核心议题报道，积累多语种语料。",
    visibility: "全机构可见",
  },
  {
    id: "wh-jw-2",
    categoryId: "境外类",
    name: "境外社交平台热点监测库",
    description: "重点跟进 Twitter/X、YouTube 等平台上高影响号主动态及叙事演变特征。",
    visibility: "指定人员可见",
  },
];

const PLATFORM_OPTIONS = [
  { id: "all", name: "全平台（全域）" },
  { id: "v8", name: "全球眼V8" },
  { id: "xishuju", name: "新数解舆情" },
  { id: "quanwangsou", name: "全网搜" },
  { id: "diting", name: "谛听预警" },
  { id: "hetu", name: "河图融媒体" },
];

export function AddToWarehouseModal({
  article,
  onClose,
  onSuccess,
  showToast,
}: AddToWarehouseModalProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("融媒体类");
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>(INITIAL_WAREHOUSES);
  const [selectedWarehouseIds, setSelectedWarehouseIds] = useState<string[]>([]);

  // Inline "新建数据仓库" Form State
  const [isCreatingInline, setIsCreatingInline] = useState<boolean>(false);
  const [newWhName, setNewWhName] = useState<string>("");
  const [newWhDesc, setNewWhDesc] = useState<string>("");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [newWhVisibility, setNewWhVisibility] = useState<"全机构可见" | "指定人员可见" | "仅本人可见">(
    "全机构可见"
  );
  const [createFormError, setCreateFormError] = useState<string>("");

  // Current category warehouses
  const currentCategoryWarehouses = warehouses.filter((w) => w.categoryId === activeCategoryId);

  // Check if all in current category selected
  const isAllCurrentSelected =
    currentCategoryWarehouses.length > 0 &&
    currentCategoryWarehouses.every((w) => selectedWarehouseIds.includes(w.id));

  // Toggle select all in current category
  const handleToggleSelectAll = () => {
    const currentIds = currentCategoryWarehouses.map((w) => w.id);
    if (isAllCurrentSelected) {
      setSelectedWarehouseIds((prev) => prev.filter((id) => !currentIds.includes(id)));
    } else {
      setSelectedWarehouseIds((prev) => Array.from(new Set([...prev, ...currentIds])));
    }
  };

  // Toggle single warehouse selection
  const handleToggleItem = (id: string) => {
    setSelectedWarehouseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Handle inline creation of new warehouse
  const handleCreateWarehouse = () => {
    if (!newWhName.trim()) {
      setCreateFormError("请输入数据仓库名称");
      return;
    }
    if (newWhName.trim().length > 15) {
      setCreateFormError("数据仓库名称最多 15 个字");
      return;
    }

    const newWh: WarehouseItem = {
      id: `wh-custom-${Date.now()}`,
      categoryId: activeCategoryId,
      name: newWhName.trim(),
      description: newWhDesc.trim() || "暂无备注说明",
      visibility: newWhVisibility,
    };

    setWarehouses((prev) => [newWh, ...prev]);
    setSelectedWarehouseIds((prev) => [...prev, newWh.id]); // auto check newly created
    setIsCreatingInline(false);
    setNewWhName("");
    setNewWhDesc("");
    setCreateFormError("");

    if (showToast) {
      showToast(`已成功新建数据仓库「${newWh.name}」并已自动勾选！`, "success");
    }
  };

  // Handle Confirm Add to Warehouses
  const handleConfirmSubmit = () => {
    if (selectedWarehouseIds.length === 0) return;

    const selectedItems = warehouses.filter((w) => selectedWarehouseIds.includes(w.id));
    const names = selectedItems.map((w) => w.name);

    if (showToast) {
      showToast(
        `已成功将《${article.title ? article.title.slice(0, 12) + "..." : "选定内容"}》收藏加入 ${
          selectedWarehouseIds.length
        } 个数据仓库！`,
        "success"
      );
    }

    if (onSuccess) {
      onSuccess(names);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative flex h-[700px] w-[880px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-32px)] flex-col overflow-hidden rounded-2xl bg-white font-sans shadow-2xl border border-[#E2DCCE]">
        {/* Modal Header */}
        <header className="flex items-center justify-between border-b border-[#EEEAE3] bg-white px-6 py-4 shrink-0">
          <div className="flex flex-col gap-1 min-w-0 pr-4">
            <h2 className="text-lg font-bold text-[#1E1B18]">加入数据仓库</h2>
            <p className="text-xs text-[#7A746E] truncate max-w-[750px]">
              <span className="font-semibold text-gray-700">已选对象：</span>
              <span>{article.title || "去中国最窄“一线城市”看看，为何一县建三城？在四川盆地和云贵高原..."}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#9B958D] hover:bg-[#FAF8F5] hover:text-[#593E1A] transition cursor-pointer shrink-0"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Modal Main Area */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
          {/* Section 1: 数据仓库主分类 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-1 h-3.5 bg-rose-600 rounded-full inline-block"></span>
              <h3 className="text-sm font-bold text-[#2B251F]">数据仓库主分类</h3>
              <span className="text-xs text-[#9B958D]">（已开启主分类，点击快速切换）</span>
            </div>

            <div className="flex items-center gap-3">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    className={`px-6 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                      isActive
                        ? "border-2 border-rose-500 bg-white text-rose-600 shadow-3xs"
                        : "border-gray-200 bg-[#FAF8F5]/80 text-gray-700 hover:bg-white hover:border-gray-300"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 2: 数据仓库列表 */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-1 h-3.5 bg-rose-600 rounded-full inline-block"></span>
                <h3 className="text-sm font-bold text-[#2B251F]">数据仓库列表</h3>
                <span className="text-xs text-[#9B958D]">
                  （{currentCategoryWarehouses.length}个可用）
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="text-xs font-bold text-rose-600 hover:text-rose-700 transition cursor-pointer"
              >
                {isAllCurrentSelected ? "取消全选" : "选择全部"}
              </button>
            </div>

            {/* Warehouse Cards Container */}
            <div className="space-y-3">
              {currentCategoryWarehouses.map((wh) => {
                const isChecked = selectedWarehouseIds.includes(wh.id);
                return (
                  <div
                    key={wh.id}
                    onClick={() => handleToggleItem(wh.id)}
                    className={`relative rounded-xl p-4 transition cursor-pointer border ${
                      isChecked
                        ? "border-2 border-rose-400 bg-rose-50/30 shadow-2xs"
                        : "border-gray-200 bg-white hover:border-rose-300 hover:bg-rose-50/10 shadow-3xs"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="pt-0.5 shrink-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 accent-rose-600 cursor-pointer"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-[#2B251F]">{wh.name}</h4>
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-medium bg-rose-50 text-rose-600 border border-rose-200/80 shrink-0">
                            {wh.visibility}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#6B655E] leading-relaxed">
                          {wh.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Section 3: Inline Creation Form OR Dashed Button */}
            {!isCreatingInline ? (
              <button
                type="button"
                onClick={() => {
                  setIsCreatingInline(true);
                  setCreateFormError("");
                }}
                className="w-full py-3.5 rounded-xl border-2 border-dashed border-rose-300 bg-rose-50/20 hover:bg-rose-50/50 transition cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold text-rose-600 shadow-3xs"
              >
                <PlusCircle className="w-4 h-4 text-rose-600" />
                <span>新建数据仓库</span>
              </button>
            ) : (
              /* Inline Creation Form Card (Matching Screenshot 2) */
              <div className="rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50/20 p-5 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-rose-200/60">
                  <h4 className="text-sm font-bold text-[#2B251F]">
                    新建【{activeCategoryId}】数据仓库
                  </h4>
                  {createFormError && (
                    <span className="text-xs font-bold text-rose-600">{createFormError}</span>
                  )}
                </div>

                {/* Field 1: 数据仓库名称 */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                    <span className="text-rose-500 font-bold">*</span>
                    <span>数据仓库名称</span>
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={newWhName}
                    onChange={(e) => {
                      setNewWhName(e.target.value);
                      if (createFormError) setCreateFormError("");
                    }}
                    placeholder="请输入数据仓库名称（最多 15 个字）"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-rose-500 shadow-3xs"
                  />
                </div>

                {/* Field 2: 仓库备注说明 */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-800">仓库备注说明</label>
                  <textarea
                    rows={3}
                    value={newWhDesc}
                    onChange={(e) => setNewWhDesc(e.target.value)}
                    placeholder="请输入数据仓库备注，以便其他人员清晰理解范畴..."
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-rose-500 shadow-3xs resize-none"
                  />
                </div>

                {/* Field 3: 应用可见范围 */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-rose-500 font-bold text-xs">*</span>
                    <span className="text-xs font-bold text-gray-800">应用可见范围</span>
                    <span className="text-xs text-rose-600 font-medium ml-2">
                      已选{" "}
                      <strong>
                        {PLATFORM_OPTIONS.find((p) => p.id === selectedPlatform)?.name ||
                          "全平台（全域）"}
                      </strong>{" "}
                      业务系统：所有子系统均可见并共享
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    {PLATFORM_OPTIONS.map((plat) => {
                      const isPlatActive = selectedPlatform === plat.id;
                      return (
                        <button
                          key={plat.id}
                          type="button"
                          onClick={() => setSelectedPlatform(plat.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
                            isPlatActive
                              ? "border-2 border-rose-500 bg-white text-rose-600 font-bold shadow-3xs"
                              : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {isPlatActive && <Check className="w-3.5 h-3.5 text-rose-600" />}
                          <span>{plat.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Field 4: 系统共享授权 */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1">
                    <span className="text-rose-500 font-bold text-xs">*</span>
                    <span className="text-xs font-bold text-gray-800">系统共享授权</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setNewWhVisibility("全机构可见")}
                      className={`p-3 rounded-xl text-left transition cursor-pointer border ${
                        newWhVisibility === "全机构可见"
                          ? "border-2 border-rose-500 bg-white shadow-3xs"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-gray-900">
                        <input
                          type="radio"
                          checked={newWhVisibility === "全机构可见"}
                          onChange={() => {}}
                          className="text-rose-600 accent-rose-600"
                        />
                        <span>全机构可见</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-1 pl-5">全机构内人员均可见</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setNewWhVisibility("指定人员可见")}
                      className={`p-3 rounded-xl text-left transition cursor-pointer border ${
                        newWhVisibility === "指定人员可见"
                          ? "border-2 border-rose-500 bg-white shadow-3xs"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-gray-900">
                        <input
                          type="radio"
                          checked={newWhVisibility === "指定人员可见"}
                          onChange={() => {}}
                          className="text-rose-600 accent-rose-600"
                        />
                        <span>指定人员可见</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-1 pl-5">多选本机构人员</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setNewWhVisibility("仅本人可见")}
                      className={`p-3 rounded-xl text-left transition cursor-pointer border ${
                        newWhVisibility === "仅本人可见"
                          ? "border-2 border-rose-500 bg-white shadow-3xs"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-gray-900">
                        <input
                          type="radio"
                          checked={newWhVisibility === "仅本人可见"}
                          onChange={() => {}}
                          className="text-rose-600 accent-rose-600"
                        />
                        <span>仅本人可见</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-1 pl-5">当前仓库仅本人可见</p>
                    </button>
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingInline(false);
                      setNewWhName("");
                      setNewWhDesc("");
                      setCreateFormError("");
                    }}
                    className="px-4 py-1.5 rounded-xl border border-gray-300 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                  >
                    取消新建
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateWarehouse}
                    className="px-5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white transition shadow-3xs cursor-pointer"
                  >
                    确认创建
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>

        {/* Modal Footer */}
        <footer className="flex items-center justify-between border-t border-[#EEEAE3] bg-white px-6 py-3.5 shrink-0">
          <div className="text-xs text-gray-500">
            {selectedWarehouseIds.length === 0 ? (
              <span>未勾选任何仓库（请勾选需要加入的数据仓库）</span>
            ) : (
              <span>
                已选 <strong className="text-rose-600 font-bold">{selectedWarehouseIds.length}</strong>{" "}
                个数据仓库
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-300 bg-white px-5 py-2 text-xs text-gray-700 hover:bg-gray-50 transition cursor-pointer font-bold"
            >
              取消
            </button>
            <button
              type="button"
              disabled={selectedWarehouseIds.length === 0}
              onClick={handleConfirmSubmit}
              className={`rounded-xl px-6 py-2 text-xs font-bold transition ${
                selectedWarehouseIds.length === 0
                  ? "bg-rose-300 text-white cursor-not-allowed"
                  : "bg-rose-600 hover:bg-rose-700 text-white shadow-sm cursor-pointer"
              }`}
            >
              确认
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
