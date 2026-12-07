import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  Loader2,
  Check,
  AlertCircle,
  RefreshCw,
  Bell,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Article } from "../../types";

export interface SkippedRowItem {
  rowNumber: number;
  reason: string;
  rawRow?: Record<string, string | number>;
}

export interface ParsedRowMetaItem {
  rowNumber: number;
  rawRow: Record<string, string | number>;
}

export interface ImportParseResponse {
  ok: boolean;
  filename: string;
  sheetName: string;
  totalRows: number;
  validCount: number;
  skippedCount: number;
  skippedDetails: SkippedRowItem[];
  parsedRowMeta?: ParsedRowMetaItem[];
  articles: Article[];
  error?: string;
}

interface TopicImportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartBackgroundImport: (parseResult: ImportParseResponse) => void;
}

export const TopicImportExcelModal: React.FC<TopicImportExcelModalProps> = ({
  isOpen,
  onClose,
  onStartBackgroundImport,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ImportParseResponse | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setIsDragging(false);
      setIsParsing(false);
      setErrorMessage(null);
      setParseResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        标题: "某市推进城市更新与老旧小区改造便民举措引发热议",
        正文: "近日，相关部门公布老旧小区管网改造及便民配套提升计划，多位居民点赞社区服务效率提升。",
        原文链接: "https://example.com/news/1001",
        发布时间: "2026-11-18 10:30:00",
        平台分类: "网站",
        来源平台: "新华网",
        发布账号: "地方民生观察",
        账号UID: "xh_102839",
        情感调性: "正面",
        媒体属性: "新闻媒体",
        媒体级别: "中央级",
        发文类型: "原创",
        IP属地: "陕西",
        阅读量: 12800,
        转发数: 145,
        点赞数: 420,
        评论数: 68,
        关键词: "城市更新、便民举措",
      },
      {
        标题: "网友反映早高峰部分路口交通信号灯配时需优化",
        正文: "早高峰时段主干道车流密集，部分市民建议根据潮汐车流动态调整信号灯放行时长。",
        原文链接: "https://weibo.com/example/2002",
        发布时间: "2026-11-18 09:15:00",
        平台分类: "社交媒体",
        来源平台: "新浪微博",
        发布账号: "长安出行君",
        账号UID: "wb_889201",
        情感调性: "中性",
        媒体属性: "商业媒体",
        媒体级别: "商业媒体",
        发文类型: "原创",
        IP属地: "陕西",
        阅读量: 5600,
        转发数: 32,
        点赞数: 96,
        评论数: 24,
        关键词: "交通信号灯、早高峰",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "舆情信息导入模板");
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "话题舆情信息导入模板.xlsx");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const processSelectedFile = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    if (
      !lowerName.endsWith(".xlsx") &&
      !lowerName.endsWith(".xls") &&
      !lowerName.endsWith(".csv")
    ) {
      setErrorMessage("请上传 .xlsx、.xls 或 .csv 格式的表格文件");
      return;
    }

    setErrorMessage(null);
    setIsParsing(true);

    try {
      const fileBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("读取文件失败"));
        reader.readAsDataURL(file);
      });

      const resp = await fetch("/api/topics/import-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          fileBase64,
        }),
      });
      const data = (await resp.json()) as ImportParseResponse;
      if (!resp.ok || !data.ok) {
        setErrorMessage(data?.error || "Excel 文件解析失败，请检查文件内容");
        setIsParsing(false);
        return;
      }

      setParseResult(data);
    } catch {
      setErrorMessage("上传或解析过程发生异常，请重试");
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirm = () => {
    if (!parseResult || parseResult.totalRows === 0) return;
    onStartBackgroundImport(parseResult);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 p-4 font-sans"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-[#E2DCCE] shadow-2xl w-[560px] max-w-[92vw] h-[400px] max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#FAF6EE] to-[#F3ECE0] px-6 py-4 border-b border-[#E5DEC9] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#8C6B39] text-white flex items-center justify-center shadow-2xs">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-[#2D1810]">
                导入数据（Excel 批量导入）
              </h3>
              <p className="text-[11.5px] text-gray-500">
                {parseResult
                  ? "文件已解析完成，确认后将在后台自动执行导入"
                  : "上传 Excel / CSV 文件，系统将自动解析数据条数"}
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
        {!parseResult ? (
          <div className="p-6 flex-1 overflow-y-auto flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between shrink-0">
              <span className="text-xs font-medium text-gray-600">
                支持{" "}
                <span className="font-mono text-gray-800">
                  .xlsx / .xls / .csv
                </span>{" "}
                格式文件
              </span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6B39] hover:text-[#6A471C] bg-[#FAF6EE] hover:bg-[#F2E9D8] border border-[#E5D7BC] px-2.5 py-1 rounded-md transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下载导入模板</span>
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) processSelectedFile(dropped);
              }}
              onClick={() => {
                if (!isParsing) fileInputRef.current?.click();
              }}
              className={`flex-1 border-2 border-dashed rounded-xl px-6 py-5 flex flex-col items-center justify-center gap-3 text-center transition-colors cursor-pointer ${
                isDragging
                  ? "border-[#8C6B39] bg-[#FAF6EE]"
                  : "border-[#D8CEBC] bg-[#FAF8F5]/70 hover:border-[#8C6B39] hover:bg-[#FAF6EE]/60"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  if (picked) processSelectedFile(picked);
                  e.target.value = "";
                }}
              />

              {isParsing ? (
                <>
                  <Loader2 className="w-8 h-8 text-[#8C6B39] animate-spin" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#2D1810]">
                      正在解析文件数据...
                    </p>
                    <p className="text-xs text-gray-500">
                      正在读取表格数据条数，请稍候
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-full bg-[#FAF6EE] border border-[#EADFCB] flex items-center justify-center text-[#8C6B39]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[13.5px] font-semibold text-[#2D1810]">
                      点击选择或拖拽 Excel 文件到此区域
                    </p>
                    <p className="text-xs text-gray-400">
                      解析后将显示数据条数，确认后直接于后台执行导入
                    </p>
                  </div>
                </>
              )}
            </div>

            {errorMessage && (
              <div className="px-3.5 py-2 rounded-md bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 shrink-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-6 flex-1 overflow-y-auto flex flex-col justify-center gap-4">
            <div className="px-5 py-5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] flex items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="text-xs text-gray-500">已解析文件</div>
                <div
                  className="text-sm font-semibold text-gray-900 truncate"
                  title={parseResult.filename}
                >
                  {parseResult.filename}
                </div>
                <div className="text-xs text-gray-500 pt-0.5">
                  本次共解析到{" "}
                  <span className="font-bold text-[#8C6B39] font-mono">
                    {parseResult.totalRows}
                  </span>{" "}
                  条原始数据
                </div>
              </div>

              <div className="shrink-0 text-right pl-4 border-l border-[#E5DEC9]">
                <div className="text-[11px] text-gray-500">解析条数</div>
                <div className="mt-0.5 text-3xl font-bold text-[#8C6B39] font-mono tabular-nums">
                  {parseResult.totalRows}
                  <span className="text-xs font-normal text-gray-600 ml-1">
                    条
                  </span>
                </div>
              </div>
            </div>

            {parseResult.totalRows === 0 ? (
              <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  当前文件中未检测到有效数据行，请重新选择包含数据的 Excel 文件。
                </span>
              </div>
            ) : (
              <div className="px-4 py-3 rounded-lg bg-[#FAF6EE]/80 border border-[#EADFCB] flex items-start gap-2.5 text-xs text-[#6A471C]">
                <Bell className="w-4 h-4 text-[#8C6B39] shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  点击「确认导入」后将在后台自动执行导入与查重处理；完成后系统会通过右上角「铃铛」通知您导入话题、原始/成功/失败条数及失败数据下载入口。
                </span>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#FAF8F5] border-t border-[#E5DEC9] flex items-center justify-between shrink-0">
          {parseResult ? (
            <button
              type="button"
              onClick={() => {
                setParseResult(null);
                setErrorMessage(null);
              }}
              className="px-3.5 py-1.5 rounded-md border border-[#D8CEBC] bg-white hover:bg-[#FAF6EE] text-xs font-medium text-gray-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>重新选择文件</span>
            </button>
          ) : (
            <span className="text-[11px] text-gray-400">
              支持自动匹配中英文表头字段
            </span>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-md border border-[#D8CEBC] bg-white hover:bg-gray-50 text-xs font-medium text-gray-600 transition-colors cursor-pointer"
            >
              取消
            </button>

            {parseResult && (
              <button
                type="button"
                disabled={parseResult.totalRows === 0}
                onClick={handleConfirm}
                className={`px-5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  parseResult.totalRows === 0
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-[#8C6B39] hover:bg-[#72542B] text-white cursor-pointer shadow-2xs"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>确认导入</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
