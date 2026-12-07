import React, { createContext, useContext, useState, useCallback } from "react";
import * as XLSX from "xlsx";

export interface FailedImportRow {
  rowNumber: number;
  reason: string;
  rawRow?: Record<string, string | number>;
}

export interface ImportSummaryMeta {
  topicName: string;
  targetLabel?: string;
  filename: string;
  totalRows: number;
  successCount: number;
  failedCount: number;
  failedRows: FailedImportRow[];
}

export interface SystemNotification {
  id: string;
  title: string;
  scheme: string;
  time: string;
  level: string;
  unread: boolean;
  targetView: string;
  importSummary?: ImportSummaryMeta;
}

interface NotificationContextType {
  notifications: SystemNotification[];
  unreadCount: number;
  addNotification: (
    item: Omit<SystemNotification, "id" | "unread" | "time"> & { time?: string }
  ) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
}

const INITIAL_NOTIFICATIONS: SystemNotification[] = [
  {
    id: "notif-1",
    title: "【高敏预警】西安市长安区某路段夜间施工噪音引发网民集中投诉",
    scheme: "陕西省精准舆情",
    time: "10分钟前",
    level: "高危",
    unread: true,
    targetView: "monitor",
  },
  {
    id: "notif-2",
    title: "【异动提醒】“全省文旅消费季惠民联票”话题声量1小时内激增 240%",
    scheme: "全省文旅高热话题追踪",
    time: "35分钟前",
    level: "关注",
    unread: true,
    targetView: "topics",
  },
  {
    id: "notif-3",
    title: "【指令回执】咸阳市网信办已反馈《数字化医疗专项核查》处置报告",
    scheme: "协同督办中心",
    time: "2小时前",
    level: "通报",
    unread: true,
    targetView: "reports",
  },
];

function formatNowTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function downloadFailedImportExcel(
  filename: string,
  failedRows: FailedImportRow[]
): void {
  if (!failedRows || failedRows.length === 0) return;

  const exportRows = failedRows.map((item) => ({
    原Excel行号: item.rowNumber,
    失败原因: item.reason,
    ...(item.rawRow || {}),
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "导入失败数据明细");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const baseName = (filename || "导入文件").replace(/\.(xlsx|xls|csv)$/i, "");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `导入失败数据_${baseName}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [notifications, setNotifications] = useState<SystemNotification[]>(
    INITIAL_NOTIFICATIONS
  );

  const addNotification = useCallback(
    (
      item: Omit<SystemNotification, "id" | "unread" | "time"> & {
        time?: string;
      }
    ) => {
      const next: SystemNotification = {
        ...item,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: item.time || `刚刚 (${formatNowTime()})`,
        unread: true,
      };
      setNotifications((prev) => [next, ...prev]);
    },
    []
  );

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    return {
      notifications: INITIAL_NOTIFICATIONS,
      unreadCount: INITIAL_NOTIFICATIONS.filter((n) => n.unread).length,
      addNotification: () => {},
      markAsRead: () => {},
      markAllAsRead: () => {},
    };
  }
  return ctx;
};
