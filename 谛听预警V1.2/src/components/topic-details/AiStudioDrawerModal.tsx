import React, { useEffect, useRef, useState } from "react";
import {
  Plus,
  Settings,
  Zap,
  History,
  Search,
  ChevronDown,
  X,
  ArrowUp,
  Globe,
  Sparkles,
  Brain,
  SlidersHorizontal,
  Loader2,
} from "lucide-react";

interface AiStudioChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  contextTag?: string;
}

interface AiStudioHistorySession {
  id: string;
  title: string;
  updatedAt: string;
  messages: AiStudioChatMsg[];
}

export interface AiStudioDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  topicName?: string;
}

const MODELS = ["Qwen 4", "Qwen 3.5 Max", "DeepSeek R1", "GLM-4.5", "豆包 Pro"];
const THINK_DEPTHS = ["思考深度低", "思考深度中", "思考深度高"];
const QUICK_PROMPTS = [
  "现在有哪些热榜",
  "看一下抖音热榜",
  "舆情处置的研判要点",
];

export const AiStudioDrawerModal: React.FC<AiStudioDrawerModalProps> = ({
  isOpen,
  onClose,
  topicName = "西安舆情分析",
}) => {
  const [selectedModel, setSelectedModel] = useState("Qwen 4");
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [showBottomModelDropdown, setShowBottomModelDropdown] = useState(false);
  const [thinkDepth, setThinkDepth] = useState("思考深度中");
  const [showThinkDropdown, setShowThinkDropdown] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(true);
  const [historySearch, setHistorySearch] = useState("");
  const [sessions, setSessions] = useState<AiStudioHistorySession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [contextChip, setContextChip] = useState<string | null>(topicName);
  const [inputText, setInputText] = useState("帮我分析一下这条数据");
  const [messages, setMessages] = useState<AiStudioChatMsg[]>([]);
  const [isReplying, setIsReplying] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setContextChip(topicName);
      if (messages.length === 0) {
        setInputText("帮我分析一下这条数据");
      }
    }
  }, [isOpen, topicName]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isReplying]);

  if (!isOpen) return null;

  const shortContextLabel = contextChip
    ? contextChip.length > 5
      ? `${contextChip.slice(0, 4)}...`
      : contextChip
    : "";

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "早上好，有什么我能帮你？";
    if (h < 18) return "下午好，有什么我能帮你？";
    return "晚上好，有什么我能帮你？";
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setContextChip(topicName);
    setInputText("帮我分析一下这条数据");
  };

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text || isReplying) return;

    const userMsg: AiStudioChatMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      contextTag: contextChip || undefined,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputText("");
    setIsReplying(true);

    const sessionId = activeSessionId || `sess-${Date.now()}`;
    if (!activeSessionId) {
      setActiveSessionId(sessionId);
    }

    window.setTimeout(() => {
      const replyContent = `基于「${contextChip || topicName}」当前全网传播数据与 ${selectedModel}（${thinkDepth}${
        webSearchEnabled ? " · 已开启联网检索" : ""
      }）综合研判：\n\n1. 声量与走势：事件整体呈现「首发起量—多平台发酵—逐步回落」特征，短视频与社交媒体贡献超 82% 传播声量，需重点关注二次传播节点。\n2. 情感与舆论焦点：全网正面与中性信息占主体（78.0%），负面及质疑声音主要集中在处置效率、排查明细与长效机制落地。\n3. 处置建议：建议持续跟踪权威通报与核心热词变化，针对高频关切点及时发布阶段性进展回应，稳步引导正向舆论预期。`;

      const aiMsg: AiStudioChatMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: replyContent,
      };

      const updatedMsgs = [...nextMessages, aiMsg];
      setMessages(updatedMsgs);
      setIsReplying(false);

      setSessions((prev) => {
        const exists = prev.some((s) => s.id === sessionId);
        const title = text.length > 16 ? `${text.slice(0, 16)}...` : text;
        const nowStr = new Date().toTimeString().slice(0, 5);
        if (exists) {
          return prev.map((s) =>
            s.id === sessionId
              ? { ...s, messages: updatedMsgs, updatedAt: nowStr }
              : s
          );
        }
        return [
          {
            id: sessionId,
            title,
            updatedAt: nowStr,
            messages: updatedMsgs,
          },
          ...prev,
        ];
      });
    }, 900);
  };

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(historySearch.trim().toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-[280] bg-black/35 backdrop-blur-[1px] flex justify-end"
      onClick={onClose}
    >
      {/* 右侧推入占整体页面 70% 宽度 */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[70vw] min-w-[780px] max-w-[1400px] h-full bg-white shadow-[-12px_0_40px_rgba(44,34,24,0.18)] flex overflow-hidden animate-in slide-in-from-right duration-200"
      >
        {/* 左侧浅米色导航栏（与图1保持一致） */}
        <aside className="w-[228px] shrink-0 bg-[#F5F1E8] border-r border-[#E6DFD3] flex flex-col select-none">
          {/* Brand */}
          <div className="px-4 pt-4 pb-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#5C3A21] text-[#F5EFE6] flex items-center justify-center font-black text-sm tracking-tighter shrink-0 shadow-2xs">
              AI
            </div>
            <div className="flex flex-col leading-tight min-w-0">
              <span className="text-[14px] font-bold text-[#2C2218] truncate">
                数解 AI Studio
              </span>
              <span className="text-[10.5px] text-[#8C7A65]">AI+智能协同</span>
            </div>
          </div>

          {/* + 新的对话 */}
          <div className="px-3.5 pb-3">
            <button
              type="button"
              onClick={handleNewChat}
              className="w-full h-9 rounded-lg bg-[#5C3A21] hover:bg-[#472C18] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>新的对话</span>
            </button>
          </div>

          {/* 模型广场 & 技能 */}
          <div className="px-3.5 pb-3 border-b border-[#E6DFD3] flex flex-col gap-1 text-[13px] text-[#3F342A]">
            <button
              type="button"
              className="w-full px-2.5 py-2 rounded-lg hover:bg-[#EAE3D5]/70 flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#6B5B47]" />
                <span>模型广场</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#E5DDD0] text-[10.5px] font-mono text-[#6B5B47] leading-none">
                5
              </span>
            </button>
            <button
              type="button"
              className="w-full px-2.5 py-2 rounded-lg hover:bg-[#EAE3D5]/70 flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#6B5B47]" />
                <span>技能</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#E5DDD0] text-[10.5px] font-mono text-[#6B5B47] leading-none">
                0
              </span>
            </button>
          </div>

          {/* 历史对话 */}
          <div className="flex-1 min-h-0 flex flex-col px-3.5 pt-3 overflow-hidden">
            <div className="flex items-center justify-between text-[11.5px] text-[#7D6D5A] mb-2">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <History className="w-3.5 h-3.5" />
                <span>历史对话</span>
              </span>
              <span className="font-mono">共 {sessions.length} 条</span>
            </div>

            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="搜索历史对话"
                className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-white border border-[#E6DFD3] focus:border-[#8C6B39] text-xs text-[#2C2218] placeholder:text-gray-400 outline-none"
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1">
              {filteredSessions.length === 0 ? (
                <div className="text-center text-xs text-[#9C8D7B] py-6">
                  还没有历史对话
                </div>
              ) : (
                filteredSessions.map((sess) => (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => {
                      setActiveSessionId(sess.id);
                      setMessages(sess.messages);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      activeSessionId === sess.id
                        ? "bg-white border border-[#DFD5C3] text-[#2C2218] font-semibold shadow-2xs"
                        : "text-[#574939] hover:bg-[#EAE3D5]/70"
                    }`}
                  >
                    <span className="truncate">{sess.title}</span>
                    <span className="text-[10px] text-gray-400 font-mono shrink-0">
                      {sess.updatedAt}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* 底部用户信息 */}
          <div className="px-3.5 py-3 border-t border-[#E6DFD3] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#8C6B39] to-[#5C3A21] text-white text-xs font-bold flex items-center justify-center shrink-0">
                马
              </div>
              <span className="text-xs font-medium text-[#2C2218] truncate">
                马yanyan
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F6EC] text-[#1E8E4E] text-[10.5px] font-medium shrink-0">
              额度充足
            </span>
          </div>
        </aside>

        {/* 右侧主对话窗口 */}
        <main className="flex-1 min-w-0 flex flex-col bg-white relative">
          {/* 顶部栏 */}
          <header className="h-[52px] px-5 border-b border-[#F2EDE4] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-[14px] font-bold text-[#2C2218]">
                AI 对话窗口
              </span>
              <span className="text-gray-300">|</span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowModelDropdown((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F1E8] hover:bg-[#EDE6D8] border border-[#E6DFD3] text-xs font-semibold text-[#5C3A21] cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#8C6B39]" />
                  <span>{selectedModel}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8C6B39]" />
                </button>
                {showModelDropdown && (
                  <div className="absolute left-0 top-full mt-1.5 w-40 bg-white rounded-lg border border-[#E2DCCE] shadow-lg py-1 z-30">
                    {MODELS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setSelectedModel(m);
                          setShowModelDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-xs hover:bg-[#FAF7F0] cursor-pointer ${
                          selectedModel === m
                            ? "font-bold text-[#5C3A21] bg-[#FAF7F0]"
                            : "text-gray-700"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              title="关闭数解 AI Studio"
              aria-label="关闭数解 AI Studio"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          {/* 中央欢迎区或对话流 */}
          <div className="flex-1 min-h-0 overflow-y-auto px-8 py-6 flex flex-col">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center pb-12">
                <h2 className="text-[28px] font-extrabold text-[#2C2218] tracking-tight">
                  {getGreeting()}
                </h2>
                <p className="text-xs text-[#9C8D7B] mt-2">
                  点一下放进输入框，可以改完再发
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setInputText(prompt)}
                      className="px-4 py-2 rounded-full bg-white hover:bg-[#FAF7F0] border border-[#E6DFD3] hover:border-[#C9B38C] text-xs font-medium text-[#3F342A] shadow-3xs transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-[780px] w-full mx-auto flex flex-col gap-5 py-2">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-line ${
                        msg.role === "user"
                          ? "bg-[#5C3A21] text-white"
                          : "bg-[#FAF7F0] border border-[#ECE6DB] text-[#2C2218]"
                      }`}
                    >
                      {msg.contextTag && (
                        <div className="mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 text-[11px] text-[#F5EFE6]">
                          <span>引用：{msg.contextTag}</span>
                        </div>
                      )}
                      <div>{msg.content}</div>
                    </div>
                  </div>
                ))}
                {isReplying && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl px-4 py-3 bg-[#FAF7F0] border border-[#ECE6DB] text-xs text-[#6A471C] inline-flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C6B39]" />
                      <span>{selectedModel} 正在结合话题数据进行深度思考...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* 底部输入卡片（与图1保持一致） */}
          <div className="px-6 pb-5 pt-2 shrink-0">
            <div className="max-w-[880px] mx-auto rounded-2xl border border-[#E6DFD3] bg-white shadow-[0_4px_20px_rgba(44,34,24,0.06)] p-3 flex flex-col gap-2.5">
              {/* 输入框上方控制胶囊栏 */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-5 h-5 rounded-full border border-[#D8CFC0] inline-flex items-center justify-center text-[#8C6B39] shrink-0" />

                  {/* 模型下拉 */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowBottomModelDropdown((p) => !p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F1E8] hover:bg-[#EDE6D8] text-xs font-medium text-[#3F342A] cursor-pointer"
                    >
                      <Brain className="w-3.5 h-3.5 text-[#8C6B39]" />
                      <span>{selectedModel.split(" ")[0]}</span>
                      <ChevronDown className="w-3 h-3 text-gray-500" />
                    </button>
                    {showBottomModelDropdown && (
                      <div className="absolute left-0 bottom-full mb-1.5 w-36 bg-white rounded-lg border border-[#E2DCCE] shadow-lg py-1 z-30">
                        {MODELS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              setSelectedModel(m);
                              setShowBottomModelDropdown(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#FAF7F0] text-gray-700 cursor-pointer"
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 思考深度 */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowThinkDropdown((p) => !p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F1E8] hover:bg-[#EDE6D8] text-xs font-medium text-[#3F342A] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#8C6B39]" />
                      <span>{thinkDepth}</span>
                      <ChevronDown className="w-3 h-3 text-gray-500" />
                    </button>
                    {showThinkDropdown && (
                      <div className="absolute left-0 bottom-full mb-1.5 w-32 bg-white rounded-lg border border-[#E2DCCE] shadow-lg py-1 z-30">
                        {THINK_DEPTHS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              setThinkDepth(d);
                              setShowThinkDropdown(false);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#FAF7F0] text-gray-700 cursor-pointer"
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 技能 */}
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F1E8] hover:bg-[#EDE6D8] text-xs font-medium text-[#3F342A] cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#8C6B39]" />
                    <span>技能</span>
                    <ChevronDown className="w-3 h-3 text-gray-500" />
                  </button>

                  {/* + */}
                  <button
                    type="button"
                    onClick={() => setContextChip(topicName)}
                    title="引用当前话题数据"
                    className="w-7 h-7 rounded-lg bg-[#F5F1E8] hover:bg-[#EDE6D8] text-[#5C3A21] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 右侧：联网检索 */}
                <button
                  type="button"
                  onClick={() => setWebSearchEnabled((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    webSearchEnabled
                      ? "bg-[#F5F1E8] text-[#5C3A21] border border-[#DFD5C3]"
                      : "bg-gray-50 text-gray-400 border border-gray-200"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>联网检索</span>
                </button>
              </div>

              {/* 文本输入 + 引用标签 + 发送按钮 */}
              <div className="flex items-end gap-2.5 pt-0.5">
                <div className="flex-1 flex flex-wrap items-center gap-2 min-h-[54px] content-start">
                  {contextChip && (
                    <span
                      title={contextChip}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F2ECE2] text-[#3F342A] text-xs font-medium shrink-0"
                    >
                      <span>{shortContextLabel}</span>
                      <button
                        type="button"
                        onClick={() => setContextChip(null)}
                        className="text-gray-400 hover:text-gray-700 cursor-pointer"
                        aria-label="移除引用"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="输入您想分析的问题，按 Enter 发送..."
                    className="flex-1 min-w-[180px] py-1 text-[13.5px] text-[#2C2218] placeholder:text-gray-400 outline-none bg-transparent"
                  />
                </div>

                <button
                  type="button"
                  disabled={!inputText.trim() || isReplying}
                  onClick={() => handleSend()}
                  className="w-8 h-8 rounded-full bg-[#5C3A21] hover:bg-[#472C18] disabled:bg-[#C8BCAA] text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-xs"
                  title="发送"
                  aria-label="发送"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
