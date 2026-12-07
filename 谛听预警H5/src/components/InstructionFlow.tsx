import { initialsAvatar } from '../data';
import React, { useState } from 'react';
import { X, Search, ChevronRight, ArrowLeft, Check, Calendar, ArrowUpRight, BookOpen, Plus, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InstructionFlowProps {
  isOpen: boolean;
  onClose: () => void;
  triggerToast: (msg: string) => void;
}

interface Contact {
  id: string;
  name: string;
  isInternal: boolean;
  group: string;
  note: string;
  avatarBg: string;
}

// Mock database matching screenshots exactly
const MOCK_CONTACTS: Contact[] = [
  { id: 'int1', name: '张三', isInternal: true, group: '未分组', note: '备注信息备注信息', avatarBg: 'bg-rose-100 text-rose-600' },
  { id: 'int2', name: '张三', isInternal: true, group: '分组1', note: '备注信息备注信息', avatarBg: 'bg-emerald-100 text-emerald-600' },
  { id: 'int3', name: '张三白', isInternal: true, group: '分组1', note: '备注信息备注信息', avatarBg: 'bg-indigo-100 text-indigo-600' },
  { id: 'int4', name: '张三', isInternal: true, group: '分组2', note: '备注信息备注信息', avatarBg: 'bg-amber-100 text-amber-600' },
  { id: 'int5', name: '张三丰', isInternal: true, group: '分组2', note: '备注信息备注信息', avatarBg: 'bg-teal-100 text-teal-600' },
  { id: 'ext1', name: '张三', isInternal: false, group: '未分组', note: '备注信息备注信息', avatarBg: 'bg-purple-100 text-purple-600' },
  { id: 'ext2', name: '张三', isInternal: false, group: '分组1', note: '备注信息备注信息', avatarBg: 'bg-pink-100 text-pink-600' },
  { id: 'ext3', name: '张三', isInternal: false, group: '分组1', note: '备注信息备注信息', avatarBg: 'bg-cyan-100 text-cyan-600' },
  { id: 'ext4', name: '张三', isInternal: false, group: '分组2', note: '备注信息备注信息', avatarBg: 'bg-rose-100 text-rose-600' },
  { id: 'ext5', name: '张三', isInternal: false, group: '分组3', note: '备注信息备注信息', avatarBg: 'bg-orange-100 text-orange-600' },
];

const TEMPLATE_CATEGORIES = ['限时回执', '回执', '阅读'] as const;
const PICKER_TEMPLATES = ['模板1', '模板2', '模板3'] as const;

export default function InstructionFlow({ isOpen, onClose, triggerToast }: InstructionFlowProps) {
  // Main form states
  const [selectedTemplate, setSelectedTemplate] = useState<string>('默认模板');
  const [selectedReceivers, setSelectedReceivers] = useState<Contact[]>([]);
  const [deadlineTime, setDeadlineTime] = useState<string>('请选择 >');
  const [notes, setNotes] = useState<string>('');
  const [instructionDesc, setInstructionDesc] = useState<string>('');
  const [receiptDesc, setReceiptDesc] = useState<string>('指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执指令回执');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  // Modal active states
  const [activeModal, setActiveModal] = useState<'none' | 'receiver' | 'template' | 'datetime'>('none');

  // Multi-step Receiver selection states
  const [receiverTab, setReceiverTab] = useState<'internal' | 'external'>('external');
  const [activeGroup, setActiveGroup] = useState<string>('分组1');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tempCheckedReceivers, setTempCheckedReceivers] = useState<Contact[]>([]);

  // Template Modal selection states
  const [activeTemplateCategory, setActiveTemplateCategory] = useState<typeof TEMPLATE_CATEGORIES[number]>('限时回执');
  const [tempSelectedTemplate, setTempSelectedTemplate] = useState<string>('模板1');

  // Date Time Picker states
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number>(5);
  const [selectedDay, setSelectedDay] = useState<number>(10);
  const [selectedHour, setSelectedHour] = useState<number>(12);
  const [selectedMinute, setSelectedMinute] = useState<number>(0);

  if (!isOpen) return null;

  const showDeadline = selectedTemplate.includes('限时回执');
  const isTemplateCompleted = selectedTemplate !== '请选择 >' && selectedTemplate !== '';
  const isReceiversCompleted = selectedReceivers.length > 0;
  const isDeadlineCompleted = !showDeadline || (deadlineTime !== '请选择 >' && deadlineTime !== '');
  const isDescCompleted = instructionDesc.trim() !== '';

  const isAllRequiredFieldsCompleted = isTemplateCompleted && isReceiversCompleted && isDeadlineCompleted && isDescCompleted;

  // Handle Dispatch Instruction
  const handleDispatch = () => {
    if (!isAllRequiredFieldsCompleted) {
      triggerToast('请先完善红色星号 (*) 的必填信息');
      return;
    }
    triggerToast(`指令下发成功，指令名称：${selectedTemplate}`);
    onClose();
  };

  // Toggle selection in receiver modal
  const handleToggleReceiver = (contact: Contact) => {
    const exists = tempCheckedReceivers.some((r) => r.id === contact.id);
    if (exists) {
      setTempCheckedReceivers(tempCheckedReceivers.filter((r) => r.id !== contact.id));
    } else {
      setTempCheckedReceivers([...tempCheckedReceivers, contact]);
    }
  };

  const handleConfirmReceivers = () => {
    setSelectedReceivers(tempCheckedReceivers);
    setActiveModal('none');
  };

  const handleOpenReceiverModal = () => {
    setTempCheckedReceivers(selectedReceivers);
    setSearchQuery('');
    setActiveModal('receiver');
  };

  return (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 220 }}
      className="absolute inset-0 bg-neutral-50 z-[100] flex flex-col overflow-hidden text-neutral-800"
    >
      
      {/* 1. Header Toolbar (Image 1 top header match) */}
      <div className="h-[48px] border-b border-neutral-100 bg-white px-4 flex items-center justify-between shrink-0 relative">
        <button 
          onClick={onClose} 
          className="tap-44 w-8 h-8 rounded-full flex items-center justify-center active:bg-neutral-100 text-neutral-600"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>
        <span className="font-bold text-[16px] text-neutral-900 absolute left-1/2 -translate-x-1/2">指令流转</span>
        <div className="w-8 h-8 flex items-center justify-center text-neutral-400">
          <span className="font-bold text-[18px]">···</span>
        </div>
      </div>

      {/* Main Page Scrollable Area (Scroll view containing everything) */}
      <div className="flex-1 overflow-y-auto pb-10 space-y-3 px-3.5 pt-3">
        
        {/* 2. Top Sand/Sunset Gradient Banner matching screenshot */}
        <div className="rounded-2xl bg-gradient-to-br from-[#faf1dc] to-[#f1e2c8] p-4 relative overflow-hidden shadow-sm border border-[#e8dcc2]/60">
          <div className="flex items-start gap-3">
            {/* Back button representation instead of static target icon */}
            <button 
              onClick={onClose}
              className="tap-44 w-7 h-7 rounded-full bg-[#dca94b] flex items-center justify-center text-white shrink-0 mt-0.5 active:scale-95 transition-transform hover:opacity-90"
              title="返回详情"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            </button>
            
            <div className="flex-1 min-w-0 z-10">
              <h3 className="text-sm font-black text-[#3a2c1a] tracking-wide flex items-center gap-1.5">
                指令流转
              </h3>
              <p className="text-[10.5px] text-[#754b0c] font-semibold mt-1 tracking-tight flex items-center gap-1">
                选择下发模版 <span className="opacity-65">&gt;&gt;</span> 选择接收人 <span className="opacity-65">&gt;&gt;</span> 完善指令信息
              </p>
            </div>
          </div>
          
          {/* Scroll Paper Illustration overlay (matching screenshot) */}
          <div className="absolute right-2 bottom-0.5 w-[75px] h-[75px] opacity-25 select-none pointer-events-none flex items-center justify-center">
            <span className="text-[44px]">📜</span>
            <ArrowUpRight className="w-5 h-5 text-emerald-600 absolute bottom-3 left-4 transform rotate-6" />
          </div>
        </div>

        {/* 3. Card 1: 基础信息 (Basic Info) */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-150">
          <div className="flex items-center gap-1.5 pb-3 border-b border-neutral-100 mb-3.5">
            <span className="text-[15px]">📋</span>
            <h4 className="text-xs font-bold text-neutral-900">基础信息</h4>
          </div>

          <div className="space-y-4 text-xs font-medium">
            
            {/* Field A: 指令模板 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <span className="text-red-500 font-bold mr-0.5">*</span>
                <span className="text-neutral-500">指令模板</span>
              </div>
              <button 
                onClick={() => setActiveModal('template')}
                className="text-neutral-700 font-bold py-1 px-1.5 rounded active:bg-neutral-50 flex items-center gap-1"
              >
                <span>{selectedTemplate}</span>
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              </button>
            </div>

            {/* Field B: 接收人 */}
            <div className="border-t border-neutral-50 pt-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center">
                  <span className="text-red-500 font-bold mr-0.5">*</span>
                  <span className="text-neutral-500">接收人</span>
                </div>
                <button 
                  onClick={handleOpenReceiverModal}
                  className="text-neutral-700 font-bold py-1 px-1.5 rounded active:bg-neutral-50 flex items-center gap-1"
                >
                  {selectedReceivers.length === 0 ? (
                    <span className="text-neutral-400">请选择 &gt;</span>
                  ) : (
                    <span className="text-[#b3771c] font-black text-xs">重新选择 &gt;</span>
                  )}
                </button>
              </div>

              {/* Badges display (matching Screenshot 7 badge styles with 内/外 badges) */}
              {selectedReceivers.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mt-1 pt-1 pb-2">
                  {selectedReceivers.map((rec) => (
                    <span 
                      key={rec.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-55 border border-neutral-100 rounded-full text-[10.5px] font-bold text-neutral-800"
                    >
                      {rec.isInternal ? (
                        <span className="w-3.5 h-3.5 rounded-full bg-[#b3771c]/10 text-[#b3771c] flex items-center justify-center font-black text-[8px] shrink-0">内</span>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full bg-[#c9881c]/10 text-[#c9881c] flex items-center justify-center font-black text-[8px] shrink-0">外</span>
                      )}
                      <span>{rec.name}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <div onClick={handleOpenReceiverModal} className="h-10 border border-dashed border-neutral-200 rounded-xl flex items-center justify-center text-[10.5px] text-neutral-400 hover:bg-neutral-50 cursor-pointer">
                  选择接收人员
                </div>
              )}
            </div>

            {/* Field C: 限时时间 (Only shown for '限时回执' models/templates) */}
            {selectedTemplate.includes('限时回执') && (
              <div className="flex items-center justify-between border-t border-neutral-50 pt-3 animate-fadeIn">
                <div className="flex items-center">
                  <span className="text-red-500 font-bold mr-0.5">*</span>
                  <span className="text-neutral-500">限时时间</span>
                </div>
                <button 
                  onClick={() => setActiveModal('datetime')}
                  className="text-neutral-700 font-bold py-1 px-1.5 rounded active:bg-neutral-50 flex items-center gap-1"
                >
                  <span className={deadlineTime === '请选择 >' ? 'text-neutral-400' : 'text-neutral-800'}>
                    {deadlineTime}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                </button>
              </div>
            )}

            {/* Field D: 备注 */}
            <div className="border-t border-neutral-50 pt-3 flex flex-col gap-1.5">
              <span className="text-neutral-500">备注</span>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="请输入"
                className="w-full text-[11px] text-neutral-800 placeholder-neutral-300 border border-neutral-150 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-neutral-300 bg-neutral-50 min-h-[64px]"
              />
            </div>

          </div>
        </div>

        {/* 4. Card 2: 指令下发内容 */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-150">
          <div className="flex items-center gap-1.5 pb-3 border-b border-neutral-100 mb-3.5">
            <span className="text-[15px]">🚀</span>
            <h4 className="text-xs font-bold text-neutral-900">指令下发内容</h4>
          </div>

          <div className="space-y-2 text-xs font-medium">
            <div className="flex items-center mb-1">
              <span className="text-red-500 font-bold mr-0.5">*</span>
              <span className="text-neutral-500">指令说明</span>
            </div>
            <textarea 
              value={instructionDesc}
              onChange={(e) => setInstructionDesc(e.target.value)}
              placeholder="请输入指令说明"
              aria-label="请输入指令说明"
              className="w-full text-[11px] text-neutral-800 placeholder-neutral-300 border border-neutral-150 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-neutral-300 min-h-[90px]"
            />
          </div>
        </div>

        {/* 5. Card 3: 指令回执内容 */}
        <div className="bg-white rounded-2xl p-4 shadow-xs border border-neutral-150 opacity-80">
          <div className="flex items-center gap-1.5 pb-3 border-b border-neutral-100 mb-3.5">
            <span className="text-[15px]">📥</span>
            <h4 className="text-xs font-bold text-neutral-900">指令回执内容 <span className="text-[10.5px] text-neutral-450 font-normal ml-1">（仅作展示，不可编辑）</span></h4>
          </div>

          <div className="space-y-4 text-xs font-medium">
            
            {/* Field: 回执说明 */}
            <div className="flex flex-col gap-1.5">
              <span className="text-neutral-500">回执说明</span>
              <textarea 
                value={receiptDesc}
                readOnly
                placeholder="请输入回执说明..."
                aria-label="请输入回执说明..."
                className="w-full text-[11px] text-neutral-500 border border-neutral-150 rounded-xl p-2.5 focus:outline-none bg-neutral-50 cursor-not-allowed select-none"
              />
            </div>

            {/* Field: 图片 (Image selection slot matching Screen 7/8 with small golden tag) */}
            <div className="flex flex-col gap-1.5">
              <span className="text-neutral-500">图片</span>
              <div className="relative w-20 h-20 bg-neutral-50 border border-dashed border-neutral-200 rounded-xl flex items-center justify-center cursor-not-allowed select-none">
                
                {/* Micro golden tag '必须上传' */}
                <div className="absolute -top-1.5 -left-1.5 px-1 py-0.5 bg-[#faf1dc] border border-[#e8dcc2] rounded text-[8px] text-[#94600f] font-black scale-90 opacity-60">
                  必须上传
                </div>

                <div className="flex flex-col items-center justify-center text-neutral-300 font-bold">
                  <Plus className="w-5 h-5 text-neutral-200 mb-0.5" />
                  <span className="text-[9px]">图片附件</span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* 6. Form Footer Buttons (Cancel / Dispatch) */}
      <div className="h-[74px] border-t border-neutral-100 bg-white px-4 flex items-center justify-between gap-3 select-none">
        <button 
          onClick={onClose}
          className="flex-1 py-3 text-xs font-black rounded-xl bg-neutral-50 text-neutral-600 hover:bg-neutral-100 active:scale-98 transition-all duration-150 border border-neutral-200"
        >
          取消
        </button>
        <button 
          onClick={handleDispatch}
          disabled={!isAllRequiredFieldsCompleted}
          className={`flex-1 py-3 text-xs font-black rounded-xl transition-all duration-150 border select-none ${
            isAllRequiredFieldsCompleted 
              ? 'bg-[#2c2012] text-white hover:bg-[#2c2012] active:scale-98 border-transparent shadow-md shadow-[#2c2012]/25 cursor-pointer'
              : 'bg-neutral-100 text-neutral-400 border-neutral-200 cursor-not-allowed opacity-60'
          }`}
        >
          指令下发
        </button>
      </div>

      {/* ======================= OVERLAY DIALOGS & SHEET MODALS ======================= */}
      <AnimatePresence>
        
        {/* ================= SHEET 1: SELECT RECEIVERS (MODAL POPUP) ================= */}
        {activeModal === 'receiver' && (
          <div className="absolute inset-0 bg-black/50 z-50 flex flex-col justify-end">
            {/* Dark background click handler */}
            <div className="absolute inset-0 -z-1" onClick={() => setActiveModal('none')} />
            
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 24, stiffness: 220 }}
              className="w-full bg-white rounded-t-[26px] flex flex-col h-[82%] relative"
            >
              {/* Top Drag Line handle */}
              <div className="w-10 h-1 bg-neutral-200 rounded-full mx-auto my-3 shrink-0" />

              {/* Close Button top-right & Heading */}
              <div className="flex items-center justify-between px-5 pb-2">
                <span className="w-5 h-5" />
                <h3 className="text-sm font-black text-neutral-900 tracking-wide text-center">选择接收人</h3>
                <button 
                  onClick={() => setActiveModal('none')}
                  className="w-6 h-6 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center text-neutral-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step A: Search Box with Clear Button */}
              <div className="px-5 py-2.5 shrink-0">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3" />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="请输入人员姓名"
                    aria-label="请输入人员姓名"
                    className="w-full text-[11px] text-neutral-800 placeholder-neutral-300 bg-neutral-50 border border-neutral-150 rounded-xl pl-9 pr-8 py-2.5 focus:outline-none focus:ring-1 focus:ring-neutral-200"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 text-neutral-400 hover:text-neutral-600 bg-neutral-200/60 rounded-full w-4 h-4 flex items-center justify-center text-[10.5px]"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Step B: Category Tabs ("内部用户" and "外部联系人") */}
              <div className="px-5 shrink-0 flex items-center justify-around border-b border-neutral-100">
                <button 
                  onClick={() => setReceiverTab('internal')}
                  className={`py-3 text-xs font-extrabold relative transition-colors ${receiverTab === 'internal' ? 'text-[#2c2012]' : 'text-neutral-400'}`}
                >
                  内部用户
                  {receiverTab === 'internal' && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#2c2012] rounded-full" />
                  )}
                </button>
                <button 
                  onClick={() => setReceiverTab('external')}
                  className={`py-3 text-xs font-extrabold relative transition-colors ${receiverTab === 'external' ? 'text-[#2c2012]' : 'text-neutral-400'}`}
                >
                  外部联系人
                  {receiverTab === 'external' && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#2c2012] rounded-full" />
                  )}
                </button>
              </div>

              {/* Step C: Contacts Display Area (Empty search state vs lists) */}
              <div className="flex-1 overflow-hidden flex min-h-0 bg-neutral-50">
                {searchQuery.trim() === 'XXXXXXX' ? (
                  /* Screen 1 Search Empty results layout (Poodle clipboard artwork) */
                  <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white select-none">
                    <div className="relative w-36 h-36 flex items-center justify-center text-center">
                      <span className="text-[72px] opacity-75">📋</span>
                      <span className="text-[44px] absolute -bottom-1 -left-2 transform -rotate-12 animate-bounce">🐶</span>
                      <Search className="w-7 h-7 text-neutral-800 stroke-[3] absolute bottom-8 right-6" />
                    </div>
                    <p className="text-[11px] font-black text-neutral-500 tracking-wider">抱歉！暂无搜索结果...</p>
                  </div>
                ) : (
                  /* Tab Content Lists */
                  <>
                    {/* Left Group Accordion Sidebar (ONLY FOR "外部联系人" image 4) */}
                    {receiverTab === 'external' && (
                      <div className="w-[84px] bg-neutral-50 border-r border-neutral-100 flex flex-col pt-2 shrink-0">
                        {['未分组', '分组1', '分组2', '分组3'].map((group) => (
                          <button 
                            key={group}
                            onClick={() => setActiveGroup(group)}
                            className={`py-3.5 text-[11px] font-black tracking-wide border-l-3 transition-colors ${activeGroup === group ? 'bg-white text-neutral-900 border-[#2c2012]' : 'text-neutral-400 border-transparent'}`}
                          >
                            {group}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Right side check list split */}
                    <div className="flex-1 overflow-y-auto bg-white p-3.5 space-y-3.5">
                      {MOCK_CONTACTS
                        .filter((c) => {
                          const matchTab = receiverTab === 'internal' ? c.isInternal : !c.isInternal;
                          const matchGroup = receiverTab === 'external' ? c.group === activeGroup : true;
                          const matchSearch = searchQuery.trim() 
                            ? c.name.toLowerCase().includes(searchQuery.toLowerCase())
                            : true;
                          return matchTab && matchGroup && matchSearch;
                        })
                        .map((contact) => {
                          const isChecked = tempCheckedReceivers.some((r) => r.id === contact.id);
                          return (
                            <div 
                              key={contact.id} 
                              onClick={() => handleToggleReceiver(contact)}
                              className="flex items-center justify-between active:bg-neutral-50 p-1.5 rounded-xl cursor-pointer select-none"
                            >
                              <div className="flex items-center gap-3">
                                {/* Representative Avatar placeholder mockup */}
                                {contact.id === 'int5' ? (
                                  <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-600 border border-neutral-200">
                                    <span className="text-[18px]">👩‍💼</span>
                                  </div>
                                ) : (
                                  <div className="relative w-10 h-10 rounded-full overflow-hidden shadow-xs border border-neutral-100 shrink-0">
                                    <img 
                                      src={initialsAvatar(contact.name)} 
                                      alt={contact.name} 
                                      className="w-full h-full object-cover" 
                                      referrerPolicy="no-referrer"
                                    />
                                  </div>
                                )}
                                <div className="text-left">
                                  <h4 className="text-xs font-bold text-neutral-800">{contact.name}</h4>
                                  <p className="text-[9px] text-[#b3a488] font-medium leading-none mt-1">{contact.note}</p>
                                </div>
                              </div>
                              {/* Solid brown check option button match Screen 4/5 */}
                              <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-all ${isChecked ? 'bg-[#3a2c1a] border-[#3a2c1a] text-white' : 'border-neutral-200 text-transparent'}`}>
                                <Check className="w-3 h-3 stroke-[2.5]" />
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </>
                )}
              </div>

              {/* Step D: Selected bottom counter footer */}
              <div className="h-[74px] border-t border-neutral-100 bg-white px-5 flex items-center justify-between shrink-0 mb-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-[11px] text-[#754b0c] font-bold">已选择</span>
                  <span className="text-[17px] font-black text-[#3a2c1a] animate-pulse">{tempCheckedReceivers.length}</span>
                  <span className="text-[11px] text-[#754b0c] font-bold">人</span>
                </div>
                <button 
                  onClick={handleConfirmReceivers}
                  className="px-6 py-2.5 rounded-xl bg-[#2c2012] hover:bg-[#2c2012] text-xs font-black text-white"
                >
                  确定
                </button>
              </div>

            </motion.div>
          </div>
        )}

        {/* ================= SHEET 2: SELECT TEMPLATE (IMAGE 6) ================= */}
        {activeModal === 'template' && (
          <div className="absolute inset-0 bg-black/50 z-50 flex flex-col justify-end">
            <div className="absolute inset-0 -z-1" onClick={() => setActiveModal('none')} />
            
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 240 }}
              className="w-full bg-white rounded-t-[26px] p-5 flex flex-col max-h-[50%] relative"
            >
              {/* Cancel / Confirm Top Header Row */}
              <div className="flex items-center justify-between pb-3.5 border-b border-neutral-50 shrink-0 select-none">
                <button 
                  onClick={() => setActiveModal('none')} 
                  className="text-neutral-400 font-bold text-xs hover:text-neutral-600"
                >
                  取消
                </button>
                <h3 className="text-xs font-black text-neutral-800 tracking-wide">指令模板</h3>
                <button 
                  onClick={() => {
                    setSelectedTemplate(`${activeTemplateCategory} - ${tempSelectedTemplate}`);
                    setActiveModal('none');
                  }} 
                  className="text-[#3a2c1a] font-black text-xs hover:text-[#2c2012]"
                >
                  确定
                </button>
              </div>

              {/* Sub tabs matching '限时回执', '回执', '阅读' with selectors */}
              <div className="flex justify-around items-center pt-2.5 pb-1 border-b border-neutral-100 shrink-0">
                {TEMPLATE_CATEGORIES.map((tab) => (
                  <button 
                    key={tab}
                    onClick={() => setActiveTemplateCategory(tab)}
                    className={`py-2 px-1 text-[11px] font-black tracking-wide relative ${activeTemplateCategory === tab ? 'text-[#b3771c]' : 'text-neutral-400'}`}
                  >
                    {tab}
                    {activeTemplateCategory === tab && (
                      <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#b3771c] rounded-full" />
                    )}
                  </button>
                ))}
              </div>

              {/* Scroll Picker List Wheel Simulation */}
              <div className="flex-1 overflow-y-auto py-5 relative select-none">
                <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-10 border-y border-neutral-100 bg-neutral-50/50 -z-10" />
                <div className="flex flex-col items-center gap-4 text-center">
                  {PICKER_TEMPLATES.map((tpl) => (
                    <button 
                      key={tpl}
                      onClick={() => setTempSelectedTemplate(tpl)}
                      className={`py-1 w-full text-center text-xs transition-colors duration-150 ${tempSelectedTemplate === tpl ? 'text-[#3a2c1a] font-black scale-110' : 'text-neutral-300 font-bold'}`}
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              </div>

            </motion.div>
          </div>
        )}

        {/* ================= SHEET 3: CHINESE DATE-TIME PICKER DIALOG (IMAGE 2) ================= */}
        {activeModal === 'datetime' && (
          <div className="absolute inset-0 bg-black/50 z-50 flex flex-col justify-end">
            <div className="absolute inset-0 -z-1" onClick={() => setActiveModal('none')} />
            
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 240 }}
              className="w-full bg-white rounded-t-[26px] p-5 flex flex-col relative"
            >
              {/* Header row Cancel/Confirm matching image */}
              <div className="flex items-center justify-between pb-4 border-b border-neutral-50 shrink-0 select-none">
                <button 
                  onClick={() => setActiveModal('none')} 
                  className="text-neutral-400 font-bold text-xs hover:text-neutral-600"
                >
                  取消
                </button>
                <h3 className="text-xs font-black text-neutral-800 tracking-wide">选择日期时间</h3>
                <button 
                  onClick={() => {
                    setDeadlineTime(`${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')} ${String(selectedHour).padStart(2, '0')}:${String(selectedMinute).padStart(2, '0')}:00`);
                    setActiveModal('none');
                  }} 
                  className="text-[#3a2c1a] font-black text-xs"
                >
                  确定
                </button>
              </div>

              {/* Chinese scrolling wheels columns */}
              <div className="relative flex justify-between gap-1 py-8 h-64 select-none">
                {/* Horizontal highlit frame line in center */}
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 border-y border-neutral-100 bg-neutral-50/40 pointer-events-none -z-10" />

                {/* Y Wheel */}
                <div className="flex-1 flex flex-col items-center overflow-y-auto no-scrollbar scroll-smooth text-center">
                  <span className="text-[9px] text-neutral-400 font-extrabold pb-2">年</span>
                  {[2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028].map((y) => (
                    <button 
                      key={y} 
                      onClick={() => setSelectedYear(y)}
                      className={`py-1 text-xs w-full ${selectedYear === y ? 'text-[#3a2c1a] font-black scale-110' : 'text-neutral-300 font-bold'}`}
                    >
                      {y}
                    </button>
                  ))}
                </div>

                {/* M Wheel */}
                <div className="flex-1 flex flex-col items-center overflow-y-auto no-scrollbar scroll-smooth text-center">
                  <span className="text-[9px] text-neutral-400 font-extrabold pb-2">月</span>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                    <button 
                      key={m} 
                      onClick={() => setSelectedMonth(m)}
                      className={`py-1 text-xs w-full ${selectedMonth === m ? 'text-[#3a2c1a] font-black scale-110' : 'text-neutral-300 font-bold'}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                {/* D Wheel */}
                <div className="flex-1 flex flex-col items-center overflow-y-auto no-scrollbar scroll-smooth text-center">
                  <span className="text-[9px] text-neutral-400 font-extrabold pb-2">日</span>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <button 
                      key={d} 
                      onClick={() => setSelectedDay(d)}
                      className={`py-1 text-xs w-full ${selectedDay === d ? 'text-[#3a2c1a] font-black scale-110' : 'text-neutral-300 font-bold'}`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                {/* H Wheel */}
                <div className="flex-1 flex flex-col items-center overflow-y-auto no-scrollbar scroll-smooth text-center">
                  <span className="text-[9px] text-neutral-400 font-extrabold pb-2">时</span>
                  {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                    <button 
                      key={h} 
                      onClick={() => setSelectedHour(h)}
                      className={`py-1 text-xs w-full ${selectedHour === h ? 'text-[#3a2c1a] font-black scale-110' : 'text-neutral-300 font-bold'}`}
                    >
                      {String(h).padStart(2, '0')}
                    </button>
                  ))}
                </div>

                {/* Min Wheel */}
                <div className="flex-1 flex flex-col items-center overflow-y-auto no-scrollbar scroll-smooth text-center">
                  <span className="text-[9px] text-neutral-400 font-extrabold pb-2">分</span>
                  {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                    <button 
                      key={m} 
                      onClick={() => setSelectedMinute(m)}
                      className={`py-1 text-xs w-full ${selectedMinute === m ? 'text-[#3a2c1a] font-black scale-110' : 'text-neutral-300 font-bold'}`}
                    >
                      {String(m).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

            </motion.div>
          </div>
        )}

      </AnimatePresence>

    </motion.div>
  );
}
