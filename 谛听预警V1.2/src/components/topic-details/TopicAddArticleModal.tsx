import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Info,
  Calendar,
  ChevronDown,
  Loader2,
  Link2,
  Check,
  Sparkles,
} from "lucide-react";
import { Article } from "../../types";

interface TopicAddArticleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmAdd: (article: Article) => void;
}

const CHANNEL_OPTIONS = [
  "社交媒体",
  "短视频",
  "长视频",
  "APP",
  "网站",
  "互动栏目",
  "问政平台",
  "纸媒",
  "电视直播",
  "广播直播",
];

type TonalValue = "" | "positive" | "neutral" | "negative";

interface AddInfoFormState {
  originalUrl: string;
  domain: string;
  title: string;
  timestamp: string;
  author: string;
  platformName: string;
  tonal: TonalValue;
  sourceTag: string;
  snippet: string;
  mediaAttribute: string;
  mediaLevel: string;
  keywords: string[];
}

type FieldErrorKey =
  | "originalUrl"
  | "title"
  | "timestamp"
  | "author"
  | "platformName"
  | "tonal"
  | "sourceTag"
  | "snippet";

function createInitialFormState(): AddInfoFormState {
  return {
    originalUrl: "",
    domain: "",
    title: "",
    timestamp: "",
    author: "",
    platformName: "",
    tonal: "",
    sourceTag: "社交媒体",
    snippet: "",
    mediaAttribute: "",
    mediaLevel: "",
    keywords: [],
  };
}

function formatDateTimeNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatDateTimeLocalToDisplay(val: string): string {
  if (!val) return "";
  const replaced = val.replace("T", " ");
  return replaced.length === 16 ? `${replaced}:00` : replaced.slice(0, 19);
}

function formatDisplayToDateTimeLocal(val: string): string {
  const match = val
    .trim()
    .match(/^(\d{4}-\d{2}-\d{2})[\sT](\d{2}:\d{2})(?::(\d{2}))?/);
  if (!match) return "";
  return `${match[1]}T${match[2]}:${match[3] || "00"}`;
}

function inferLocalPlatformByUrl(rawUrl: string): {
  domain: string;
  platformName: string;
  sourceTag: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { domain: "", platformName: "", sourceTag: "" };
  const normalized = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const host = new URL(normalized).hostname.toLowerCase().replace(/^www\./, "");
    if (host.includes("douyin") || host.includes("iesdouyin")) {
      return { domain: host, platformName: "抖音", sourceTag: "短视频" };
    }
    if (host.includes("kuaishou") || host.includes("chenzhongtech")) {
      return { domain: host, platformName: "快手", sourceTag: "短视频" };
    }
    if (host.includes("weixin.qq.com")) {
      return { domain: host, platformName: "微信", sourceTag: "社交媒体" };
    }
    if (host.includes("xiaohongshu") || host.includes("xhslink")) {
      return { domain: host, platformName: "小红书", sourceTag: "社交媒体" };
    }
    if (host.includes("weibo")) {
      return { domain: host, platformName: "新浪微博", sourceTag: "社交媒体" };
    }
    if (host.includes("bilibili") || host.includes("b23.tv")) {
      return { domain: host, platformName: "哔哩哔哩", sourceTag: "长视频" };
    }
    if (host.includes("zhihu")) {
      return { domain: host, platformName: "知乎", sourceTag: "互动栏目" };
    }
    if (host.includes("toutiao")) {
      return { domain: host, platformName: "今日头条", sourceTag: "APP" };
    }
    if (host.includes("thepaper.cn")) {
      return { domain: host, platformName: "澎湃新闻", sourceTag: "APP" };
    }
    return { domain: host, platformName: "", sourceTag: "网站" };
  } catch {
    return { domain: "", platformName: "", sourceTag: "" };
  }
}

export const TopicAddArticleModal: React.FC<TopicAddArticleModalProps> = ({
  isOpen,
  onClose,
  onConfirmAdd,
}) => {
  const [form, setForm] = useState<AddInfoFormState>(createInitialFormState);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FieldErrorKey, string>>
  >({});
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractFeedback, setExtractFeedback] = useState<{
    type: "success" | "notice";
    text: string;
  } | null>(null);

  const urlInputRef = useRef<HTMLInputElement>(null);
  const datePickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(createInitialFormState());
      setFieldErrors({});
      setIsExtracting(false);
      setExtractFeedback(null);
      setTimeout(() => urlInputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const clearError = (key: FieldErrorKey) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleExtractUrl = async () => {
    const trimmed = form.originalUrl.trim();
    if (!trimmed) {
      setExtractFeedback(null);
      setFieldErrors((prev) => ({
        ...prev,
        originalUrl: "请输入原文地址链接",
      }));
      urlInputRef.current?.focus();
      return;
    }

    clearError("originalUrl");
    setExtractFeedback(null);
    setIsExtracting(true);

    const localHint = inferLocalPlatformByUrl(trimmed);

    try {
      const resp = await fetch("/api/topics/parse-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await resp.json();
      const pf = data?.parsedFields || {};

      setForm((prev) => {
        const nextTitle = (pf.title || "").trim() || prev.title;
        const nextSnippet =
          (pf.snippet || "").trim().slice(0, 5000) || prev.snippet;
        const nextTimestamp = (pf.timestamp || "").trim() || prev.timestamp;
        const nextAuthor = (pf.author || "").trim() || prev.author;
        const nextPlatform =
          (pf.platformName || "").trim() ||
          localHint.platformName ||
          prev.platformName;
        const nextSourceTag =
          (pf.sourceTag || "").trim() || localHint.sourceTag || prev.sourceTag;
        const nextTonal: TonalValue =
          pf.tonal === "positive" ||
          pf.tonal === "neutral" ||
          pf.tonal === "negative"
            ? data?.supported
              ? pf.tonal
              : prev.tonal
            : prev.tonal;

        return {
          ...prev,
          originalUrl: pf.originalUrl || trimmed,
          domain: pf.domain || localHint.domain || prev.domain,
          title: nextTitle,
          snippet: nextSnippet,
          timestamp: nextTimestamp,
          author: nextAuthor,
          platformName: nextPlatform,
          sourceTag: CHANNEL_OPTIONS.includes(nextSourceTag)
            ? nextSourceTag
            : prev.sourceTag,
          tonal: nextTonal,
          mediaAttribute: pf.mediaAttribute || prev.mediaAttribute,
          mediaLevel: pf.mediaLevel || prev.mediaLevel,
          keywords: Array.isArray(pf.involvedKeywords)
            ? pf.involvedKeywords
            : prev.keywords,
        };
      });

      setFieldErrors((prev) => {
        const next = { ...prev };
        if (pf.title) delete next.title;
        if (pf.snippet) delete next.snippet;
        if (pf.timestamp) delete next.timestamp;
        if (pf.author) delete next.author;
        if (pf.platformName || localHint.platformName) delete next.platformName;
        if (pf.sourceTag || localHint.sourceTag) delete next.sourceTag;
        if (
          data?.supported &&
          (pf.tonal === "positive" ||
            pf.tonal === "neutral" ||
            pf.tonal === "negative")
        ) {
          delete next.tonal;
        }
        return next;
      });

      if (resp.ok && data?.ok && data?.supported) {
        setExtractFeedback({
          type: "success",
          text:
            data.notice ||
            "已自动提取链接内容并填充下方字段，未填充项请手动补充。",
        });
      } else {
        setExtractFeedback({
          type: "notice",
          text: data?.errorTitle
            ? `${data.errorTitle}，已为您预填基础平台信息，其余字段请手动输入`
            : "暂无法完整提取该链接正文，请手动输入下方未填充字段",
        });
      }
    } catch {
      if (localHint.platformName || localHint.sourceTag) {
        setForm((prev) => ({
          ...prev,
          domain: localHint.domain || prev.domain,
          platformName: localHint.platformName || prev.platformName,
          sourceTag:
            localHint.sourceTag && CHANNEL_OPTIONS.includes(localHint.sourceTag)
              ? localHint.sourceTag
              : prev.sourceTag,
        }));
      }
      setExtractFeedback({
        type: "notice",
        text: "自动提取服务暂不可用，请直接在下方手动补充信息字段",
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleOpenDatePicker = () => {
    const picker = datePickerRef.current;
    if (picker) {
      try {
        if (typeof picker.showPicker === "function") {
          picker.showPicker();
          return;
        }
      } catch {
        // Fallback when showPicker is blocked in sandboxed iframe
      }
    }
    setForm((prev) => ({
      ...prev,
      timestamp: formatDateTimeNow(),
    }));
    clearError("timestamp");
  };

  const validateAllFields = (): boolean => {
    const nextErrors: Partial<Record<FieldErrorKey, string>> = {};
    if (!form.originalUrl.trim()) {
      nextErrors.originalUrl = "请输入原文地址链接";
    }
    if (!form.title.trim()) {
      nextErrors.title = "请输入文章标题";
    }
    if (!form.timestamp.trim()) {
      nextErrors.timestamp = "请输入发布时间";
    }
    if (!form.author.trim()) {
      nextErrors.author = "请输入发布作者";
    }
    if (!form.platformName.trim()) {
      nextErrors.platformName = "请输入发布平台";
    }
    if (!form.tonal) {
      nextErrors.tonal = "请选择信息调性";
    }
    if (!form.sourceTag.trim()) {
      nextErrors.sourceTag = "请选择媒体环节";
    }
    if (!form.snippet.trim()) {
      nextErrors.snippet = "请输入文章正文";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveAndAdd = () => {
    if (!validateAllFields()) return;

    const rawUrl = form.originalUrl.trim();
    const normalizedUrl =
      rawUrl && !/^https?:\/\//i.test(rawUrl) && rawUrl.includes(".")
        ? `https://${rawUrl}`
        : rawUrl;
    const platform = form.platformName.trim();
    const author = form.author.trim();
    const publisher = author ? `${platform} · ${author}` : platform;

    let domain = form.domain.trim();
    if (!domain && normalizedUrl) {
      try {
        domain = new URL(normalizedUrl).hostname
          .toLowerCase()
          .replace(/^www\./, "");
      } catch {
        domain = "";
      }
    }

    const newArticle: Article = {
      id: `manual-add-${Date.now()}`,
      tonal: form.tonal as "positive" | "neutral" | "negative",
      sourceTag: form.sourceTag,
      mediaAttribute: form.mediaAttribute || undefined,
      mediaLevel: form.mediaLevel || undefined,
      sourceTypeTag:
        form.mediaLevel && form.mediaAttribute
          ? `${form.mediaLevel} ${form.mediaAttribute}`
          : undefined,
      publicationType: "原创",
      isOriginal: true,
      title: form.title.trim(),
      snippet: form.snippet.trim(),
      timestamp: form.timestamp.trim(),
      publisher,
      author,
      authorId: author || `user_${Date.now().toString().slice(-6)}`,
      originalUrl: normalizedUrl,
      url: normalizedUrl,
      domain: domain || undefined,
      keyword: form.keywords[0],
      involvedKeywords: form.keywords.length > 0 ? form.keywords : undefined,
      commentsList: [],
    };

    onConfirmAdd(newArticle);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 p-4 font-sans"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#E2DCCE] shadow-2xl w-[840px] max-w-[94vw] h-[680px] max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#FAF6EE] to-[#F3ECE0] px-6 py-4 border-b border-[#E5DEC9] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs">
              <Link2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-[#2D1810]">添加信息</h3>
              <p className="text-[11.5px] text-gray-500">
                填入原文链接自动提取或手动补充信息字段后加入列表
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1 rounded-md hover:bg-black/5 transition-colors cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 flex-1 overflow-y-auto space-y-4">
          {/* Top URL Extraction Box */}
          <div className="bg-[#FAF7F0] rounded-lg px-5 py-4 border border-[#E5DEC9]">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="font-semibold text-[#2D1810] flex items-center">
                <span className="text-rose-500 mr-1">*</span>原文地址链接
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                <Info className="w-3.5 h-3.5 text-[#8C6B39] shrink-0" />
                <span>
                  填入链接信息后点击提取，我们可以尝试为您自动填充下方的字段，若未填充还需手动输入
                </span>
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-3">
              <input
                ref={urlInputRef}
                type="text"
                value={form.originalUrl}
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    originalUrl: e.target.value,
                  }));
                  clearError("originalUrl");
                  if (extractFeedback) setExtractFeedback(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isExtracting) {
                    e.preventDefault();
                    handleExtractUrl();
                  }
                }}
                placeholder="请输入原文地址链接"
                className={`flex-1 h-9 px-3 text-[13px] rounded-md border bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none transition-colors ${
                  fieldErrors.originalUrl
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-[#D8CEBC] focus:border-[#8C6B39]"
                }`}
              />

              <button
                type="button"
                disabled={isExtracting}
                onClick={handleExtractUrl}
                className={`h-9 px-4 rounded-md text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-2xs ${
                  isExtracting
                    ? "bg-[#8C6B39]/70 cursor-wait"
                    : "bg-[#8C6B39] hover:bg-[#72542B] cursor-pointer"
                }`}
              >
                {isExtracting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{isExtracting ? "提取中..." : "提取链接内容"}</span>
              </button>
            </div>

            {fieldErrors.originalUrl ? (
              <p className="mt-1.5 text-xs text-rose-600">
                {fieldErrors.originalUrl}
              </p>
            ) : extractFeedback ? (
              <p
                className={`mt-1.5 text-xs ${
                  extractFeedback.type === "success"
                    ? "text-emerald-700"
                    : "text-amber-700"
                }`}
              >
                {extractFeedback.text}
              </p>
            ) : null}
          </div>

          {/* Horizontal Form Fields */}
          <div className="space-y-3.5 px-1">
            {/* 1. 文章标题 */}
            <div className="flex items-start gap-4">
              <label className="w-[92px] shrink-0 pt-2 text-[13px] font-medium text-[#3A281A] flex items-center">
                <span className="text-rose-500 mr-1">*</span>文章标题
              </label>
              <div className="flex-1 min-w-0">
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, title: e.target.value }));
                    clearError("title");
                  }}
                  placeholder="例：【自动提取】关于该品牌市场表现的最新深度观察"
                  className={`w-full h-9 px-3 text-[13px] rounded-md border bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none transition-colors ${
                    fieldErrors.title
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-[#D8CEBC] focus:border-[#8C6B39]"
                  }`}
                />
                {fieldErrors.title && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.title}
                  </p>
                )}
              </div>
            </div>

            {/* 2. 发布时间 */}
            <div className="flex items-start gap-4">
              <label className="w-[92px] shrink-0 pt-2 text-[13px] font-medium text-[#3A281A] flex items-center">
                <span className="text-rose-500 mr-1">*</span>发布时间
              </label>
              <div className="flex-1 min-w-0">
                <div className="relative w-[390px] max-w-full">
                  <input
                    type="text"
                    value={form.timestamp}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        timestamp: e.target.value,
                      }));
                      clearError("timestamp");
                    }}
                    placeholder="例：2026-02-02 02:19:22"
                    className={`w-full h-9 pl-3 pr-9 text-[13px] rounded-md border bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none transition-colors font-mono ${
                      fieldErrors.timestamp
                        ? "border-rose-500 focus:border-rose-500"
                        : "border-[#D8CEBC] focus:border-[#8C6B39]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleOpenDatePicker}
                    title="选择日期时间或填入当前时间"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6B39]/75 hover:text-[#6A471C] cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                  </button>
                  <input
                    ref={datePickerRef}
                    type="datetime-local"
                    step="1"
                    value={formatDisplayToDateTimeLocal(form.timestamp)}
                    onChange={(e) => {
                      const formatted = formatDateTimeLocalToDisplay(
                        e.target.value,
                      );
                      if (formatted) {
                        setForm((prev) => ({
                          ...prev,
                          timestamp: formatted,
                        }));
                        clearError("timestamp");
                      }
                    }}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                </div>
                {fieldErrors.timestamp && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.timestamp}
                  </p>
                )}
              </div>
            </div>

            {/* 3. 发布作者 */}
            <div className="flex items-start gap-4">
              <label className="w-[92px] shrink-0 pt-2 text-[13px] font-medium text-[#3A281A] flex items-center">
                <span className="text-rose-500 mr-1">*</span>发布作者
              </label>
              <div className="flex-1 min-w-0">
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, author: e.target.value }));
                    clearError("author");
                  }}
                  placeholder="例：张三"
                  className={`w-[390px] max-w-full h-9 px-3 text-[13px] rounded-md border bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none transition-colors ${
                    fieldErrors.author
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-[#D8CEBC] focus:border-[#8C6B39]"
                  }`}
                />
                {fieldErrors.author && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.author}
                  </p>
                )}
              </div>
            </div>

            {/* 4. 发布平台 */}
            <div className="flex items-start gap-4">
              <label className="w-[92px] shrink-0 pt-2 text-[13px] font-medium text-[#3A281A] flex items-center">
                <span className="text-rose-500 mr-1">*</span>发布平台
              </label>
              <div className="flex-1 min-w-0">
                <input
                  type="text"
                  value={form.platformName}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      platformName: e.target.value,
                    }));
                    clearError("platformName");
                  }}
                  placeholder="例：抖音"
                  className={`w-[390px] max-w-full h-9 px-3 text-[13px] rounded-md border bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none transition-colors ${
                    fieldErrors.platformName
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-[#D8CEBC] focus:border-[#8C6B39]"
                  }`}
                />
                {fieldErrors.platformName && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.platformName}
                  </p>
                )}
              </div>
            </div>

            {/* 5. 信息调性 */}
            <div className="flex items-start gap-4">
              <label className="w-[92px] shrink-0 pt-2 text-[13px] font-medium text-[#3A281A] flex items-center">
                <span className="text-rose-500 mr-1">*</span>信息调性
              </label>
              <div className="flex-1 min-w-0">
                <div className="relative w-[390px] max-w-full">
                  <select
                    value={form.tonal}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        tonal: e.target.value as TonalValue,
                      }));
                      clearError("tonal");
                    }}
                    className={`w-full h-9 pl-3 pr-9 text-[13px] rounded-md border bg-white appearance-none focus:outline-none transition-colors cursor-pointer ${
                      form.tonal === "" ? "text-gray-400" : "text-gray-800"
                    } ${
                      fieldErrors.tonal
                        ? "border-rose-500 focus:border-rose-500"
                        : "border-[#D8CEBC] focus:border-[#8C6B39]"
                    }`}
                  >
                    <option value="">请选择信息调性</option>
                    <option value="positive">正面</option>
                    <option value="neutral">中性</option>
                    <option value="negative">负面</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#8C6B39]/70 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                {fieldErrors.tonal && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.tonal}
                  </p>
                )}
              </div>
            </div>

            {/* 6. 媒体环节 */}
            <div className="flex items-start gap-4">
              <label className="w-[92px] shrink-0 pt-2 text-[13px] font-medium text-[#3A281A] flex items-center">
                <span className="text-rose-500 mr-1">*</span>媒体环节
              </label>
              <div className="flex-1 min-w-0">
                <div className="relative w-[390px] max-w-full">
                  <select
                    value={form.sourceTag}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        sourceTag: e.target.value,
                      }));
                      clearError("sourceTag");
                    }}
                    className={`w-full h-9 pl-3 pr-9 text-[13px] rounded-md border bg-white text-gray-800 appearance-none focus:outline-none transition-colors cursor-pointer ${
                      fieldErrors.sourceTag
                        ? "border-rose-500 focus:border-rose-500"
                        : "border-[#D8CEBC] focus:border-[#8C6B39]"
                    }`}
                  >
                    {CHANNEL_OPTIONS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#8C6B39]/70 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                {fieldErrors.sourceTag && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.sourceTag}
                  </p>
                )}
              </div>
            </div>

            {/* 7. 文章正文 */}
            <div className="flex items-start gap-4">
              <label className="w-[92px] shrink-0 pt-2 text-[13px] font-medium text-[#3A281A] flex items-center">
                <span className="text-rose-500 mr-1">*</span>文章正文
              </label>
              <div className="flex-1 min-w-0">
                <div
                  className={`relative rounded-md border bg-white transition-colors ${
                    fieldErrors.snippet
                      ? "border-rose-500 focus-within:border-rose-500"
                      : "border-[#D8CEBC] focus-within:border-[#8C6B39]"
                  }`}
                >
                  <textarea
                    rows={4}
                    maxLength={5000}
                    value={form.snippet}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        snippet: e.target.value,
                      }));
                      clearError("snippet");
                    }}
                    placeholder="例：在太空探索的宏大叙事中，商业航天正从“辅助角色”跃升为“核心引擎”。2026年，全球商业航天市场规模预计突破5000亿美元，中国以年均25%的增速领跑，成为推动行业变革的关键力量。从可回收火箭技术的成熟，到太空旅游、在轨服务的商业化落地，商业航天正以“技术+资本+需求”的三重驱动，重塑人类探索宇宙的方式。"
                    className="w-full px-3 pt-2.5 pb-7 text-[13px] text-gray-800 placeholder:text-gray-400 bg-transparent focus:outline-none resize-none leading-relaxed"
                  />
                  <span className="absolute right-3 bottom-2 text-xs text-gray-400 pointer-events-none tabular-nums font-mono">
                    {form.snippet.length} / 5000
                  </span>
                </div>
                {fieldErrors.snippet && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.snippet}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#FAF8F5] border-t border-[#E5DEC9] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-gray-400">
            带 <span className="text-rose-500">*</span> 为必填字段，支持提取后二次编辑完善
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-md border border-[#D8CEBC] bg-white hover:bg-gray-50 text-xs font-medium text-gray-600 transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSaveAndAdd}
              className="px-5 py-1.5 rounded-md bg-[#8C6B39] hover:bg-[#72542B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>保存并加入列表</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
