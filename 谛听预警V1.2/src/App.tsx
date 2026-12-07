import { useEffect } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Header } from "./components/Header";
import { MonitorSchemeListView } from "./components/monitor/MonitorSchemeListView";
import { TopicView } from "./components/TopicView";
import { PortalEntryView } from "./components/PortalEntryView";
import { H5PreviewView } from "./components/H5PreviewView";
import { WeComH5View } from "./components/WeComH5View";
import { MtAdminView } from "./components/MtAdminView";
import { ToastProvider } from "./components/common/Toast";
import { LicenseProvider } from "./context/LicenseContext";
import { NotificationProvider } from "./context/NotificationContext";

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const isPortalOrStandalone =
    location.pathname === "/" ||
    location.pathname === "/portal" ||
    location.pathname.startsWith("/h5") ||
    location.pathname.startsWith("/wecom") ||
    location.pathname.startsWith("/mt");

  const getNormalizedCurrentView = () => {
    const path = location.pathname;
    if (path.startsWith("/monitor")) return "monitor";
    if (path.startsWith("/topics/create")) return "topics/create";
    if (path.startsWith("/topics")) return "topics";
    return "topics";
  };

  const currentView = getNormalizedCurrentView();

  // Auto scroll to top & ensure body overflow is unlocked when changing primary channels
  useEffect(() => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentView, location.pathname]);

  const isTopicsRoute = currentView.startsWith("topics");

  return (
    <LicenseProvider>
      <NotificationProvider>
        <ToastProvider>
          {isPortalOrStandalone ? (
            <Routes>
              <Route path="/" element={<PortalEntryView />} />
              <Route path="/portal" element={<PortalEntryView />} />
              <Route path="/h5" element={<H5PreviewView />} />
              <Route path="/h5/*" element={<H5PreviewView />} />
              <Route path="/wecom" element={<WeComH5View />} />
              <Route path="/wecom/*" element={<WeComH5View />} />
              <Route path="/mt" element={<MtAdminView />} />
              <Route path="/mt/*" element={<MtAdminView />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          ) : (
            <div
              className={`${
                isTopicsRoute
                  ? "min-h-screen"
                  : "h-screen max-h-screen overflow-hidden"
              } bg-[#F8F6F0] flex flex-col text-gray-800 antialiased selection:bg-[#ac8859]/30 selection:text-[#593E1A]`}
            >
              {/* Universal header navigation */}
              <Header
                currentView={currentView}
                onViewChange={(view) => {
                  if (view === "portal") navigate("/");
                  else if (view === "home" || view === "topics") navigate("/topics");
                  else if (view.startsWith("monitor")) navigate("/monitor");
                  else navigate(`/${view}`);
                }}
              />

              {/* Primary content router */}
              <div
                className={`flex-1 flex flex-col min-h-0 ${
                  isTopicsRoute ? "" : "overflow-hidden"
                }`}
              >
                <Routes>
                  <Route path="/home" element={<Navigate to="/topics" replace />} />
                  <Route path="/monitor" element={<MonitorSchemeListView />} />
                  <Route path="/monitor/*" element={<MonitorSchemeListView />} />
                  <Route path="/topics" element={<TopicView />} />
                  <Route path="/topics/*" element={<TopicView />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
            </div>
          )}
        </ToastProvider>
      </NotificationProvider>
    </LicenseProvider>
  );
}
