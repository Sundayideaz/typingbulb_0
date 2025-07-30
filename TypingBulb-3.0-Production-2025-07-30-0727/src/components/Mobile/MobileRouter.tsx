import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MobileNetworkView from "./MobileNetworkView";
import MobileProjectsView from "./MobileProjectsView";
import MobileAnalyticsView from "./MobileAnalyticsView";
import MobileTutorialsView from "./MobileTutorialsView";
import MobileSettingsView from "./MobileSettingsView";
import MobileTabBar from "./MobileTabBar";

const MobileRouter: React.FC = () => {
  return (
    <div className="pb-16 min-h-screen bg-slate-50 dark:bg-slate-900">
      <Routes>
        <Route path="/network" element={<MobileNetworkView />} />
        <Route path="/projects" element={<MobileProjectsView />} />
        <Route path="/analytics" element={<MobileAnalyticsView />} />
        <Route path="/tutorials" element={<MobileTutorialsView />} />
        <Route path="/settings" element={<MobileSettingsView />} />
        <Route path="*" element={<Navigate to="/network" replace />} />
      </Routes>
      <MobileTabBar />
    </div>
  );
};

export default MobileRouter;
