import React, { useState, useEffect } from "react";
import { X, Trash2, Plus } from "lucide-react";

interface AnalysisResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  inputLines: string[];
  onConfirm: (results: any[]) => void;
}

interface MatchAccount {
  id: string;
  name: string;
  platform: string;
  accountId: string;
  url: string;
}

interface MatchWebsite {
  id: string;
  domain: string;
  platformName: string;
}

interface Unmatched {
  id: string;
  platformName: string;
  authorNickname: string;
  domain: string;
}

export function AnalysisResultModal({ isOpen, onClose, inputLines, onConfirm }: AnalysisResultModalProps) {
  const [items, setItems] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Mock data for the selected item
  const [accounts, setAccounts] = useState<MatchAccount[]>([]);
  const [websites, setWebsites] = useState<MatchWebsite[]>([]);
  const [unmatched, setUnmatched] = useState<Unmatched[]>([]);

  // Selection state for batch delete
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [selectedWebsites, setSelectedWebsites] = useState<string[]>([]);
  const [selectedUnmatched, setSelectedUnmatched] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setItems([...inputLines]);
      setSelectedIndex(0);
    }
  }, [isOpen, inputLines]);

  useEffect(() => {
    // Generate mock data when selected index changes
    if (items.length > 0 && selectedIndex >= 0 && selectedIndex < items.length) {
      const selectedText = items[selectedIndex];
      
      // Mock accounts
      setAccounts([
        { id: "1", name: selectedText || "风轻云淡", platform: "抖音", accountId: "12316545848", url: "https://www.douyin.com/user545818" },
        { id: "2", name: selectedText || "风轻云淡", platform: "抖音", accountId: "12316545848", url: "https://www.douyin.com/user545818" },
        { id: "3", name: selectedText || "风轻云淡", platform: "抖音", accountId: "12316545848", url: "https://www.douyin.com/user545818" },
        { id: "4", name: selectedText || "风轻云淡", platform: "抖音", accountId: "12316545848", url: "https://www.douyin.com/user545818" },
      ]);
      setSelectedAccounts([]);

      // Mock websites
      setWebsites([
        { id: "w1", domain: "https://km-baidu.com", platformName: "创网（百度营销服务中心）" },
        { id: "w2", domain: "https://yn-baidu.com", platformName: "营销知识" },
        { id: "w3", domain: "https://onlinebaidu.com", platformName: "黎嵩" },
        { id: "w4", domain: "https://wyzbaidu.com", platformName: "徐协谟" },
        { id: "w5", domain: "https://110baidu.com", platformName: "上海航长信息科技有限公司" },
      ]);
      setSelectedWebsites([]);
      
      setUnmatched([
        { id: "u1", platformName: "www.wxb.cn/xa", authorNickname: "", domain: "" },
        { id: "u2", platformName: "www.wxb.cn/xa", authorNickname: "", domain: "" }
      ]);
      setSelectedUnmatched([]);
    } else {
      setAccounts([]);
      setWebsites([]);
      setUnmatched([]);
    }
  }, [selectedIndex, items]);

  if (!isOpen) return null;

  const handleDeleteItem = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
    if (selectedIndex === index) {
      setSelectedIndex(Math.max(0, index - 1));
    } else if (selectedIndex > index) {
      setSelectedIndex(selectedIndex - 1);
    }
  };

  const handleAddItem = () => {
    const newItems = [...items, ""];
    setItems(newItems);
    setSelectedIndex(newItems.length - 1);
  };

  // Checkbox handlers
  const handleToggleAccount = (id: string) => {
    setSelectedAccounts(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const handleToggleAllAccounts = () => {
    if (selectedAccounts.length === accounts.length && accounts.length > 0) setSelectedAccounts([]);
    else setSelectedAccounts(accounts.map(a => a.id));
  };
  const handleDeleteAccount = (id: string) => {
    setAccounts(prev => prev.filter(a => a.id !== id));
    setSelectedAccounts(prev => prev.filter(x => x !== id));
  };
  const handleBatchDeleteAccounts = () => {
    setAccounts(prev => prev.filter(a => !selectedAccounts.includes(a.id)));
    setSelectedAccounts([]);
  };

  const handleToggleWebsite = (id: string) => {
    setSelectedWebsites(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const handleToggleAllWebsites = () => {
    if (selectedWebsites.length === websites.length && websites.length > 0) setSelectedWebsites([]);
    else setSelectedWebsites(websites.map(w => w.id));
  };
  const handleDeleteWebsite = (id: string) => {
    setWebsites(prev => prev.filter(w => w.id !== id));
    setSelectedWebsites(prev => prev.filter(x => x !== id));
  };
  const handleBatchDeleteWebsites = () => {
    setWebsites(prev => prev.filter(w => !selectedWebsites.includes(w.id)));
    setSelectedWebsites([]);
  };

  const handleToggleUnmatched = (id: string) => {
    setSelectedUnmatched(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const handleToggleAllUnmatched = () => {
    if (selectedUnmatched.length === unmatched.length && unmatched.length > 0) setSelectedUnmatched([]);
    else setSelectedUnmatched(unmatched.map(w => w.id));
  };
  const handleDeleteUnmatched = (id: string) => {
    setUnmatched(prev => prev.filter(w => w.id !== id));
    setSelectedUnmatched(prev => prev.filter(x => x !== id));
  };
  const handleBatchDeleteUnmatched = () => {
    setUnmatched(prev => prev.filter(w => !selectedUnmatched.includes(w.id)));
    setSelectedUnmatched([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded shadow-xl w-full max-w-[1400px] h-[85vh] flex flex-col overflow-hidden font-sans">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white z-10">
          <h2 className="text-[16px] font-bold text-gray-800">内容分析器</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden bg-[#F8F9FA]">
          {/* Left Panel */}
          <div className="w-[320px] bg-white border-r border-gray-200 flex flex-col h-full overflow-hidden">
            <div className="px-4 py-3 text-[14px] font-bold text-gray-800 border-b border-gray-100 bg-[#FAF8F5] shrink-0">已输入的网站、账号链接内容</div>
            <div className="flex-1 p-4 flex flex-col">
              <textarea
                value={items.join("\n")}
                onChange={(e) => setItems(e.target.value.split("\n"))}
                className="flex-1 w-full h-full resize-none outline-none border border-gray-200 rounded p-3 text-[13px] text-gray-800 focus:border-[#8C6B39] focus:ring-1 focus:ring-[#8C6B39]/20 transition-all font-sans leading-relaxed placeholder:text-gray-400"
                placeholder="请输入链接或内容..."
              />
            </div>
            
            {/* Start Analysis Button */}
            <div className="p-4 border-t border-gray-100 bg-white shrink-0">
              <button className="w-full bg-[#593E1A] hover:bg-[#432E13] text-white py-2 rounded-[3px] text-[13px] font-bold shadow-sm transition-colors">
                开始分析
              </button>
            </div>
          </div>

          {/* Right Panel */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-8 bg-[#F8F9FA]">
            {/* Table 1 */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-[3px] h-3.5 bg-[#B85C38]"></div>
                  <span className="text-[14px] font-bold text-gray-800">匹配成功的账号信息</span>
                </div>
                
              </div>
              <div className="bg-white border border-[#ECE8DE] rounded">
                <div className="grid grid-cols-[40px_1fr_1.5fr] bg-[#FAF8F5] border-b border-[#ECE8DE] px-4 py-3 text-[13px] text-gray-800 font-bold gap-4">
                  <div className="flex items-center">
                    <input type="checkbox" checked={accounts.length > 0 && selectedAccounts.length === accounts.length} onChange={handleToggleAllAccounts} className="w-3.5 h-3.5 rounded border-gray-300 cursor-pointer" />
                  </div>
                  <div>监测目标</div>
                  <div>账号主页url</div>
                </div>
                <div className="flex flex-col">
                  {accounts.map((acc, idx) => (
                    <div key={acc.id} className={`grid grid-cols-[40px_1fr_1.5fr] px-4 py-3.5 text-[13px] items-center ${idx !== accounts.length - 1 ? 'border-b border-[#ECE8DE]' : ''} gap-4`}>
                      <div className="flex items-center">
                        <input type="checkbox" checked={selectedAccounts.includes(acc.id)} onChange={() => handleToggleAccount(acc.id)} className="w-3.5 h-3.5 rounded border-gray-300 cursor-pointer" />
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden shrink-0">
                          {/* Placeholder avatar */}
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${acc.id}`} alt="avatar" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-800">{acc.name}</span>
                            <span className="bg-[#Fdf3e7] text-[#D48B47] text-[10px] px-1.5 py-[1px] rounded">{acc.platform}</span>
                          </div>
                          <span className="text-gray-400 text-[12px]">账号ID: {acc.accountId}</span>
                        </div>
                      </div>
                      <div className="text-[#B85C38]">{acc.url}</div>
                      
                    </div>
                  ))}
                  {accounts.length === 0 && <div className="py-8 text-center text-gray-400 text-[13px]">暂无数据</div>}
                </div>
              </div>
            </div>

            {/* Table 2 */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-[3px] h-3.5 bg-[#1890FF]"></div>
                  <span className="text-[14px] font-bold text-gray-800">匹配成功的网站信息</span>
                </div>
                
              </div>
              <div className="bg-white border border-[#ECE8DE] rounded">
                <div className="grid grid-cols-[40px_1.5fr_1.5fr] bg-[#F7F8FA] border-b border-[#ECE8DE] px-4 py-3 text-[13px] text-gray-800 font-bold items-center gap-4">
                  <div className="flex items-center">
                    <input type="checkbox" checked={websites.length > 0 && selectedWebsites.length === websites.length} onChange={handleToggleAllWebsites} className="w-3.5 h-3.5 rounded border-gray-300 cursor-pointer" />
                  </div>
                  <div>平台域名</div>
                  <div>平台名称</div>
                </div>
                <div className="flex flex-col bg-white">
                  {websites.map((web, idx) => (
                    <div key={web.id} className={`grid grid-cols-[40px_1.5fr_1.5fr] px-4 py-3 text-[13px] items-center gap-4 ${idx !== websites.length - 1 ? 'border-b border-[#ECE8DE]' : ''}`}>
                      <div className="flex items-center">
                        <input type="checkbox" checked={selectedWebsites.includes(web.id)} onChange={() => handleToggleWebsite(web.id)} className="w-3.5 h-3.5 rounded border-gray-300 cursor-pointer" />
                      </div>
                      <div className="text-gray-500">
                        {web.domain}
                      </div>
                      <div className="text-gray-600">
                        {web.platformName}
                      </div>
                      
                    </div>
                  ))}
                  {websites.length === 0 && <div className="py-8 text-center text-gray-400 text-[13px]">暂无数据</div>}
                </div>
              </div>
            </div>

            {/* Table 3 */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-[3px] h-3.5 bg-[#1890FF]"></div>
                  <span className="text-[14px] font-bold text-gray-800">未匹配成功的信息</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      const newId = `u${Date.now()}`;
                      setUnmatched([{ id: newId, platformName: "www.wxb.cn/xa", authorNickname: "", domain: "" }, ...unmatched]);
                    }}
                    className="flex items-center gap-1 text-[13px] text-[#1890FF] hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    添加
                  </button>
                  <button 
                    onClick={handleBatchDeleteUnmatched}
                    disabled={selectedUnmatched.length === 0}
                    className={`flex items-center gap-1 text-[13px] transition-colors ${selectedUnmatched.length > 0 ? 'text-red-500 hover:text-red-600 cursor-pointer' : 'text-gray-300 cursor-not-allowed'}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    批量删除
                  </button>
                </div>
              </div>
              <div className="bg-white border border-[#ECE8DE] rounded">
                <div className="grid grid-cols-[40px_1fr_1.5fr_1.5fr_60px] bg-[#F7F8FA] border-b border-[#ECE8DE] px-4 py-3 text-[13px] text-gray-800 font-bold">
                  <div className="flex items-center">
                    <input type="checkbox" checked={unmatched.length > 0 && selectedUnmatched.length === unmatched.length} onChange={handleToggleAllUnmatched} className="w-3.5 h-3.5 rounded border-gray-300 cursor-pointer" />
                  </div>
                  <div>平台名称</div>
                  <div>作者昵称/网站名称</div>
                  <div>账号主页url/ 平台域名</div>
                  <div>操作</div>
                </div>
                <div className="flex flex-col bg-white">
                  {unmatched.map((u, idx) => (
                    <div key={u.id} className={`grid grid-cols-[40px_1fr_1.5fr_1.5fr_60px] px-4 py-3 text-[13px] items-center gap-4 ${idx !== unmatched.length - 1 ? 'border-b border-[#ECE8DE]' : ''}`}>
                      <div className="flex items-center">
                        <input type="checkbox" checked={selectedUnmatched.includes(u.id)} onChange={() => handleToggleUnmatched(u.id)} className="w-3.5 h-3.5 rounded border-gray-300 cursor-pointer" />
                      </div>
                      <div>
                        <select 
                          className="w-full border border-gray-200 rounded px-2 py-1.5 text-[13px] outline-none text-gray-700 bg-white focus:border-[#1890FF]" 
                          value={u.platformName}
                          onChange={(e) => {
                            const newUnmatched = [...unmatched];
                            newUnmatched[idx].platformName = e.target.value;
                            setUnmatched(newUnmatched);
                          }}
                        >
                          <option value="www.wxb.cn/xa">www.wxb.cn/xa</option>
                          <option value="other">其他</option>
                        </select>
                      </div>
                      <div>
                        <input 
                          type="text" 
                          className="w-full border border-gray-200 rounded px-3 py-1.5 text-[13px] outline-none text-gray-700 placeholder-gray-400 focus:border-[#1890FF]" 
                          value={u.authorNickname} 
                          onChange={(e) => {
                            const newUnmatched = [...unmatched];
                            newUnmatched[idx].authorNickname = e.target.value;
                            setUnmatched(newUnmatched);
                          }}
                          placeholder="请输入作者昵称/网站名称"
                        />
                      </div>
                      <div>
                        <input 
                          type="text" 
                          className="w-full border border-gray-200 rounded px-3 py-1.5 text-[13px] outline-none text-gray-700 placeholder-gray-400 focus:border-[#1890FF]" 
                          value={u.domain} 
                          onChange={(e) => {
                            const newUnmatched = [...unmatched];
                            newUnmatched[idx].domain = e.target.value;
                            setUnmatched(newUnmatched);
                          }}
                          placeholder="请输入url/域名"
                        />
                      </div>
                      <div className="text-right">
                        <button onClick={() => handleDeleteUnmatched(u.id)} className="text-red-500 hover:text-red-600 text-[13px]">删除</button>
                      </div>
                    </div>
                  ))}
                  {unmatched.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 bg-white">
                      <div className="w-[120px] h-[100px] mb-2 text-gray-200 flex justify-center">
                        <svg width="120" height="100" viewBox="0 0 120 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M40 30L55 30L65 40H90C95.5 40 100 44.5 100 50V80C100 85.5 95.5 90 90 90H30C24.5 90 20 85.5 20 80V40C20 34.5 24.5 30 30 30H40Z" fill="#E5E7EB"/>
                          <path d="M25 45H95V85H25V45Z" fill="#F3F4F6"/>
                          <circle cx="60" cy="55" r="10" fill="white"/>
                          <circle cx="56" cy="53" r="2" fill="#9CA3AF"/>
                          <circle cx="64" cy="53" r="2" fill="#9CA3AF"/>
                          <path d="M58 58Q60 60 62 58" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      </div>
                      <span className="text-[13px] text-gray-400">抱歉！暂无数据</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-white border-t border-gray-200 z-10">
          <button onClick={onClose} className="px-6 py-1.5 rounded text-[14px] text-gray-600 bg-white border border-gray-300 hover:bg-gray-50 transition-colors">
            取消
          </button>
          <button 
            onClick={() => {
              onConfirm(items);
              onClose();
            }} 
            className="px-6 py-1.5 rounded text-[14px] text-white bg-[#593E1A] hover:bg-[#432E13] transition-colors font-medium"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}
