import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "warning" | "error" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextValue {
  showToast: (type: ToastType, title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type: ToastType, title: string, message?: string) => {
    const id = "toast-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
    const newToast: ToastMessage = { id, type, title, message };
    setToasts((prev) => [newToast, ...prev].slice(0, 5));

    setTimeout(() => {
      removeToast(id);
    }, 3500);
  }, [removeToast]);

  const success = useCallback((title: string, message?: string) => showToast("success", title, message), [showToast]);
  const warning = useCallback((title: string, message?: string) => showToast("warning", title, message), [showToast]);
  const error = useCallback((title: string, message?: string) => showToast("error", title, message), [showToast]);
  const info = useCallback((title: string, message?: string) => showToast("info", title, message), [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, warning, error, info }}>
      {children}
      {/* Fixed top-right Toast container */}
      <div className="fixed top-20 right-6 z-[9999] flex flex-col gap-2.5 pointer-events-none max-w-md w-full">
        {toasts.map((toast) => {
          let bg = "bg-white border-[#C8E6C9] text-[#1B5E20]";
          let Icon = CheckCircle2;
          let iconColor = "text-[#1B5E20]";

          if (toast.type === "warning") {
            bg = "bg-white border-[#FFE082] text-[#B78103]";
            Icon = AlertTriangle;
            iconColor = "text-[#F59E0B]";
          } else if (toast.type === "error") {
            bg = "bg-white border-[#FFCDD2] text-[#C62828]";
            Icon = XCircle;
            iconColor = "text-[#E53E3E]";
          } else if (toast.type === "info") {
            bg = "bg-white border-[#BBDEFB] text-[#1565C0]";
            Icon = Info;
            iconColor = "text-[#2563EB]";
          }

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md transition-all duration-300 animate-fadeIn ${bg}`}
            >
              <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${iconColor}`} />
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-gray-900 leading-tight">{toast.title}</h4>
                {toast.message && (
                  <p className="mt-1 text-xs text-gray-600 leading-relaxed break-words">{toast.message}</p>
                )}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-gray-400 hover:text-gray-600 p-1 transition-colors rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Fallback if not inside provider
    return {
      showToast: console.log,
      success: console.log,
      warning: console.warn,
      error: console.error,
      info: console.info,
    };
  }
  return ctx;
}
