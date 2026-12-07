import React, { useState, useRef, useEffect } from "react";
import {
  Calendar,
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  RotateCcw,
  Sparkles,
} from "lucide-react";

export interface MonitorScopeDateTimePickerProps {
  startTime: string; // "YYYY-MM-DD HH:mm:ss" or ""
  endTime: string;   // "YYYY-MM-DD HH:mm:ss" or ""
  onChange: (startTime: string, endTime: string) => void;
  className?: string;
  totalPoolCount?: number;
  label?: string;
}

// Format date to YYYY-MM-DD
function formatDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Format full datetime to YYYY-MM-DD HH:mm:ss
function formatDateTime(d: Date): string {
  const dateStr = formatDate(d);
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");
  return `${dateStr} ${hours}:${minutes}:${seconds}`;
}

// Parse YYYY-MM-DD HH:mm:ss
function parseDateTimeString(str: string): {
  year: number;
  month: number; // 0-indexed
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
} | null {
  if (!str || !str.trim()) return null;
  const parts = str.trim().split(" ");
  if (parts.length < 2) return null;
  const dateParts = parts[0].split("-").map(Number);
  const timeParts = parts[1].split(":").map(Number);
  if (dateParts.length !== 3 || timeParts.length !== 3) return null;
  if (isNaN(dateParts[0]) || isNaN(dateParts[1]) || isNaN(dateParts[2])) return null;
  return {
    year: dateParts[0],
    month: dateParts[1] - 1,
    day: dateParts[2],
    hours: isNaN(timeParts[0]) ? 0 : timeParts[0],
    minutes: isNaN(timeParts[1]) ? 0 : timeParts[1],
    seconds: isNaN(timeParts[2]) ? 0 : timeParts[2],
  };
}

export const MonitorScopeDateTimePicker: React.FC<MonitorScopeDateTimePickerProps> = ({
  startTime,
  endTime,
  onChange,
  className = "",
  totalPoolCount = 10000,
  label = "监测信息范围",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Temporary staging values in popover before clicking "确定"
  const [tempStart, setTempStart] = useState<string>(startTime);
  const [tempEnd, setTempEnd] = useState<string>(endTime);

  // Calendar views navigation (Year & Month) for start and end
  const initialStartDate = parseDateTimeString(startTime) || {
    year: 2026,
    month: 7, // August (0-indexed)
    day: 24,
    hours: 0,
    minutes: 0,
    seconds: 0,
  };
  const initialEndDate = parseDateTimeString(endTime) || {
    year: 2026,
    month: 7,
    day: 24,
    hours: 23,
    minutes: 59,
    seconds: 59,
  };

  const [startNavYear, setStartNavYear] = useState(initialStartDate.year);
  const [startNavMonth, setStartNavMonth] = useState(initialStartDate.month);

  const [endNavYear, setEndNavYear] = useState(initialEndDate.year);
  const [endNavMonth, setEndNavMonth] = useState(initialEndDate.month);

  // Synced with props when popup opens
  useEffect(() => {
    if (isOpen) {
      setTempStart(startTime);
      setTempEnd(endTime);
      const parsedS = parseDateTimeString(startTime);
      if (parsedS) {
        setStartNavYear(parsedS.year);
        setStartNavMonth(parsedS.month);
      }
      const parsedE = parseDateTimeString(endTime);
      if (parsedE) {
        setEndNavYear(parsedE.year);
        setEndNavMonth(parsedE.month);
      }
    }
  }, [isOpen, startTime, endTime]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const hasValue = Boolean(startTime || endTime);

  // Handle direct clear
  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("", "");
    setTempStart("");
    setTempEnd("");
    setIsOpen(false);
  };

  // Helper to get days in month
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Helper to get first day of month (0 = Sun, 1 = Mon...)
  const getFirstDayOfWeek = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  // Quick preset shortcuts
  const applyPreset = (type: "today" | "24h" | "3d" | "7d" | "30d" | "clear") => {
    if (type === "clear") {
      setTempStart("");
      setTempEnd("");
      onChange("", "");
      setIsOpen(false);
      return;
    }

    // Anchor time: 2026-08-24 12:00:00 (aligning with platform mock timeline)
    const baseDate = new Date(2026, 7, 24, 12, 0, 0);

    let start = "";
    let end = "";

    if (type === "today") {
      start = "2026-08-24 00:00:00";
      end = "2026-08-24 23:59:59";
    } else if (type === "24h") {
      start = "2026-08-23 12:00:00";
      end = "2026-08-24 12:00:00";
    } else if (type === "3d") {
      start = "2026-08-21 00:00:00";
      end = "2026-08-24 23:59:59";
    } else if (type === "7d") {
      start = "2026-08-18 00:00:00";
      end = "2026-08-24 23:59:59";
    } else if (type === "30d") {
      start = "2026-07-26 00:00:00";
      end = "2026-08-24 23:59:59";
    }

    setTempStart(start);
    setTempEnd(end);
    onChange(start, end);
    setIsOpen(false);
  };

  // Select day on calendar for Start Date
  const handleSelectStartDay = (day: number) => {
    const parsed = parseDateTimeString(tempStart);
    const timePart = parsed
      ? `${String(parsed.hours).padStart(2, "0")}:${String(parsed.minutes).padStart(2, "0")}:${String(parsed.seconds).padStart(2, "0")}`
      : "00:00:00";
    const dateStr = `${startNavYear}-${String(startNavMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setTempStart(`${dateStr} ${timePart}`);
  };

  // Select day on calendar for End Date
  const handleSelectEndDay = (day: number) => {
    const parsed = parseDateTimeString(tempEnd);
    const timePart = parsed
      ? `${String(parsed.hours).padStart(2, "0")}:${String(parsed.minutes).padStart(2, "0")}:${String(parsed.seconds).padStart(2, "0")}`
      : "23:59:59";
    const dateStr = `${endNavYear}-${String(endNavMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setTempEnd(`${dateStr} ${timePart}`);
  };

  // Update time portion for Start
  const handleUpdateTime = (
    target: "start" | "end",
    field: "hours" | "minutes" | "seconds",
    value: number
  ) => {
    const currentStr = target === "start" ? tempStart : tempEnd;
    const parsed = parseDateTimeString(currentStr);
    const defaultDate = "2026-08-24";
    const year = parsed ? parsed.year : 2026;
    const month = parsed ? parsed.month + 1 : 8;
    const day = parsed ? parsed.day : 24;
    let h = parsed ? parsed.hours : target === "start" ? 0 : 23;
    let m = parsed ? parsed.minutes : target === "start" ? 0 : 59;
    let s = parsed ? parsed.seconds : target === "start" ? 0 : 59;

    if (field === "hours") h = Math.max(0, Math.min(23, value));
    if (field === "minutes") m = Math.max(0, Math.min(59, value));
    if (field === "seconds") s = Math.max(0, Math.min(59, value));

    const newStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

    if (target === "start") setTempStart(newStr);
    else setTempEnd(newStr);
  };

  // Confirm selection
  const handleConfirm = () => {
    onChange(tempStart, tempEnd);
    setIsOpen(false);
  };

  // Reset to empty
  const handleResetToDefault = () => {
    setTempStart("");
    setTempEnd("");
    onChange("", "");
    setIsOpen(false);
  };

  const parsedStart = parseDateTimeString(tempStart);
  const parsedEnd = parseDateTimeString(tempEnd);

  // Render Calendar Grid Helper
  const renderCalendar = (
    navYear: number,
    navMonth: number,
    onPrevMonth: () => void,
    onNextMonth: () => void,
    selectedDay: number | null,
    onSelectDay: (day: number) => void
  ) => {
    const daysInMonth = getDaysInMonth(navYear, navMonth);
    const firstDay = getFirstDayOfWeek(navYear, navMonth);
    const dayNames = ["日", "一", "二", "三", "四", "五", "六"];

    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(d);
    }

    return (
      <div className="flex flex-col gap-1.5 p-2 bg-white rounded border border-[#EBE4D8]">
        {/* Month Navigation */}
        <div className="flex items-center justify-between text-xs font-bold text-gray-700 px-1 py-1 border-b border-[#F2ECE1]">
          <button
            type="button"
            onClick={onPrevMonth}
            className="p-1 rounded hover:bg-[#FAF6EE] text-gray-500 hover:text-gray-800 transition cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono">
            {navYear} 年 {navMonth + 1} 月
          </span>
          <button
            type="button"
            onClick={onNextMonth}
            className="p-1 rounded hover:bg-[#FAF6EE] text-gray-500 hover:text-gray-800 transition cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Days Header */}
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-gray-400 font-medium py-0.5">
          {dayNames.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {days.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="h-6 w-6" />;
            }
            const isSelected = selectedDay === day;
            return (
              <button
                key={`day-${day}`}
                type="button"
                onClick={() => onSelectDay(day)}
                className={`h-6 w-6 rounded text-[11px] font-mono transition flex items-center justify-center cursor-pointer ${
                  isSelected
                    ? "bg-[#8C6B39] text-white font-bold shadow-xs"
                    : "hover:bg-[#F6EFE3] text-gray-700"
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {/* Trigger Row: Label + Combined Start/End Display */}
      <div className="flex items-center gap-1.5 text-xs">
        <label className="text-gray-600 font-medium shrink-0 flex items-center gap-1 select-none">
          <Calendar className="w-3.5 h-3.5 text-[#8C6B39]" />
          <span>{label}:</span>
        </label>

        <div
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border transition-all cursor-pointer select-none bg-white min-w-[270px] max-w-[390px] ${
            isOpen
              ? "border-[#8C6B39] ring-2 ring-[#8C6B39]/20 shadow-xs"
              : hasValue
              ? "border-[#8C6B39]/60 hover:border-[#8C6B39]"
              : "border-[#D5CBB9] hover:border-[#8C6B39] bg-[#FAF8F5]/80"
          }`}
          title={
            hasValue
              ? `已设定时间范围: ${startTime} 至 ${endTime}`
              : `默认值为空，按 ${totalPoolCount.toLocaleString()} 条数据去查询`
          }
        >
          {hasValue ? (
            <div className="flex items-center gap-1 text-[11px] font-mono text-gray-800 flex-1 min-w-0">
              <span className="truncate max-w-[125px] font-semibold text-[#8C6B39]">
                {startTime || "不限"}
              </span>
              <span className="text-gray-400 shrink-0">至</span>
              <span className="truncate max-w-[125px] font-semibold text-[#8C6B39]">
                {endTime || "不限"}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-gray-400 text-xs flex-1 min-w-0">
              <span className="truncate">开始时间 ~ 结束时间</span>
            </div>
          )}

          {/* Clear or Calendar Icon */}
          {hasValue ? (
            <button
              type="button"
              onClick={handleClear}
              className="text-gray-400 hover:text-red-500 p-0.5 rounded transition shrink-0 cursor-pointer ml-1"
              title="清空时间范围"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0 ml-1" />
          )}
        </div>
      </div>

      {/* Floating Popover: 年月日时分秒选择器 */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 z-50 w-[640px] max-w-[95vw] bg-white rounded-lg border border-[#D5CBB9] shadow-xl p-4 font-sans text-xs text-gray-700 animate-in fade-in-50 zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#EAE3D5] mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-3.5 bg-[#8C6B39] rounded-full" />
              <span className="font-bold text-sm text-[#4A3215]">
                {label}筛选 · 年月日时分秒
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-gray-500">
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF6EE] text-[#8C6B39] border border-[#E9DFCF]">
                <Sparkles className="w-3 h-3 text-[#8C6B39]" />
                <span>
                  {tempStart || tempEnd
                    ? "已配置时间范围（精准检索）"
                    : "未设置时间范围"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Dual Date-Time Picker Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-3 border-b border-[#EAE3D5]">
            {/* COLUMN 1: 开始时间 */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-[#5C2B1D] flex items-center gap-1">
                  <span>开始时间 (年月日时分秒)</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const datePart = tempStart ? tempStart.split(" ")[0] : "2026-08-24";
                    setTempStart(`${datePart} 00:00:00`);
                  }}
                  className="text-[10px] text-[#8C6B39] hover:underline cursor-pointer"
                >
                  设为 00:00:00
                </button>
              </div>

              {/* Direct text input */}
              <input
                type="text"
                value={tempStart}
                onChange={(e) => setTempStart(e.target.value)}
                placeholder="YYYY-MM-DD HH:mm:ss"
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[#D5CBB9] bg-[#FAF8F5] focus:bg-white focus:border-[#8C6B39] outline-none"
              />

              {/* Calendar Grid */}
              {renderCalendar(
                startNavYear,
                startNavMonth,
                () => {
                  if (startNavMonth === 0) {
                    setStartNavYear((y) => y - 1);
                    setStartNavMonth(11);
                  } else {
                    setStartNavMonth((m) => m - 1);
                  }
                },
                () => {
                  if (startNavMonth === 11) {
                    setStartNavYear((y) => y + 1);
                    setStartNavMonth(0);
                  } else {
                    setStartNavMonth((m) => m + 1);
                  }
                },
                parsedStart &&
                  parsedStart.year === startNavYear &&
                  parsedStart.month === startNavMonth
                  ? parsedStart.day
                  : null,
                handleSelectStartDay
              )}

              {/* Time Pickers (时 分 秒) */}
              <div className="flex items-center justify-between gap-1 p-2 bg-[#FAF8F5] rounded border border-[#EAE3D5] text-[11px]">
                <span className="text-gray-500 font-medium">时间:</span>
                <div className="flex items-center gap-1 font-mono">
                  {/* Hours */}
                  <div className="flex items-center border border-[#D5CBB9] rounded bg-white px-1 py-0.5">
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={parsedStart ? parsedStart.hours : 0}
                      onChange={(e) =>
                        handleUpdateTime("start", "hours", parseInt(e.target.value) || 0)
                      }
                      className="w-7 text-center outline-none"
                    />
                    <span className="text-[10px] text-gray-400">时</span>
                  </div>
                  <span>:</span>
                  {/* Minutes */}
                  <div className="flex items-center border border-[#D5CBB9] rounded bg-white px-1 py-0.5">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={parsedStart ? parsedStart.minutes : 0}
                      onChange={(e) =>
                        handleUpdateTime("start", "minutes", parseInt(e.target.value) || 0)
                      }
                      className="w-7 text-center outline-none"
                    />
                    <span className="text-[10px] text-gray-400">分</span>
                  </div>
                  <span>:</span>
                  {/* Seconds */}
                  <div className="flex items-center border border-[#D5CBB9] rounded bg-white px-1 py-0.5">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={parsedStart ? parsedStart.seconds : 0}
                      onChange={(e) =>
                        handleUpdateTime("start", "seconds", parseInt(e.target.value) || 0)
                      }
                      className="w-7 text-center outline-none"
                    />
                    <span className="text-[10px] text-gray-400">秒</span>
                  </div>
                </div>
              </div>
            </div>

            {/* COLUMN 2: 结束时间 */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-[#5C2B1D] flex items-center gap-1">
                  <span>结束时间 (年月日时分秒)</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const datePart = tempEnd ? tempEnd.split(" ")[0] : "2026-08-24";
                      setTempEnd(`${datePart} 23:59:59`);
                    }}
                    className="text-[10px] text-[#8C6B39] hover:underline cursor-pointer"
                  >
                    设为 23:59:59
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTempEnd(formatDateTime(new Date()));
                    }}
                    className="text-[10px] text-[#8C6B39] hover:underline cursor-pointer"
                  >
                    当前时间
                  </button>
                </div>
              </div>

              {/* Direct text input */}
              <input
                type="text"
                value={tempEnd}
                onChange={(e) => setTempEnd(e.target.value)}
                placeholder="YYYY-MM-DD HH:mm:ss"
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[#D5CBB9] bg-[#FAF8F5] focus:bg-white focus:border-[#8C6B39] outline-none"
              />

              {/* Calendar Grid */}
              {renderCalendar(
                endNavYear,
                endNavMonth,
                () => {
                  if (endNavMonth === 0) {
                    setEndNavYear((y) => y - 1);
                    setEndNavMonth(11);
                  } else {
                    setEndNavMonth((m) => m - 1);
                  }
                },
                () => {
                  if (endNavMonth === 11) {
                    setEndNavYear((y) => y + 1);
                    setEndNavMonth(0);
                  } else {
                    setEndNavMonth((m) => m + 1);
                  }
                },
                parsedEnd &&
                  parsedEnd.year === endNavYear &&
                  parsedEnd.month === endNavMonth
                  ? parsedEnd.day
                  : null,
                handleSelectEndDay
              )}

              {/* Time Pickers (时 分 秒) */}
              <div className="flex items-center justify-between gap-1 p-2 bg-[#FAF8F5] rounded border border-[#EAE3D5] text-[11px]">
                <span className="text-gray-500 font-medium">时间:</span>
                <div className="flex items-center gap-1 font-mono">
                  {/* Hours */}
                  <div className="flex items-center border border-[#D5CBB9] rounded bg-white px-1 py-0.5">
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={parsedEnd ? parsedEnd.hours : 23}
                      onChange={(e) =>
                        handleUpdateTime("end", "hours", parseInt(e.target.value) || 0)
                      }
                      className="w-7 text-center outline-none"
                    />
                    <span className="text-[10px] text-gray-400">时</span>
                  </div>
                  <span>:</span>
                  {/* Minutes */}
                  <div className="flex items-center border border-[#D5CBB9] rounded bg-white px-1 py-0.5">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={parsedEnd ? parsedEnd.minutes : 59}
                      onChange={(e) =>
                        handleUpdateTime("end", "minutes", parseInt(e.target.value) || 0)
                      }
                      className="w-7 text-center outline-none"
                    />
                    <span className="text-[10px] text-gray-400">分</span>
                  </div>
                  <span>:</span>
                  {/* Seconds */}
                  <div className="flex items-center border border-[#D5CBB9] rounded bg-white px-1 py-0.5">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={parsedEnd ? parsedEnd.seconds : 59}
                      onChange={(e) =>
                        handleUpdateTime("end", "seconds", parseInt(e.target.value) || 0)
                      }
                      className="w-7 text-center outline-none"
                    />
                    <span className="text-[10px] text-gray-400">秒</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Presets & Bottom Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3">
            {/* Quick Preset Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
              <span className="text-gray-400 text-[10px]">快捷:</span>
              <button
                type="button"
                onClick={() => applyPreset("clear")}
                className="px-2 py-1 rounded bg-amber-50 text-[#8C6B39] font-medium border border-amber-200/80 hover:bg-amber-100 transition cursor-pointer"
                title="清空已选时间范围"
              >
                清空
              </button>
              <button
                type="button"
                onClick={() => applyPreset("today")}
                className="px-2 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
              >
                今天
              </button>
              <button
                type="button"
                onClick={() => applyPreset("24h")}
                className="px-2 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
              >
                近 24 小时
              </button>
              <button
                type="button"
                onClick={() => applyPreset("3d")}
                className="px-2 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
              >
                近 3 天
              </button>
              <button
                type="button"
                onClick={() => applyPreset("7d")}
                className="px-2 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
              >
                近 7 天
              </button>
              <button
                type="button"
                onClick={() => applyPreset("30d")}
                className="px-2 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
              >
                近 30 天
              </button>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button
                type="button"
                onClick={handleResetToDefault}
                className="flex items-center gap-1 px-3 py-1.5 rounded border border-[#D5CBB9] text-gray-600 hover:bg-gray-100 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                <span>清空重置</span>
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="flex items-center gap-1 px-4 py-1.5 rounded bg-[#8C6B39] hover:bg-[#72542B] text-white font-medium shadow-xs transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>确定查询</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
