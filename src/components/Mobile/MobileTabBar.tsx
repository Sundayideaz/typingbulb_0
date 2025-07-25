import React from "react";
import { useNavigate, useLocation } from "react-router-dom";

const tabs = [
  { label: "Network", path: "/network", icon: "🌐" },
  { label: "Projects", path: "/projects", icon: "📁" },
  { label: "Analytics", path: "/analytics", icon: "📊" },
  { label: "Tutorials", path: "/tutorials", icon: "📖" },
  { label: "Settings", path: "/settings", icon: "⚙️" },
];

const MobileTabBar: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex justify-around py-2 z-50">
      {tabs.map((tab) => (
        <button
          key={tab.path}
          className={`flex flex-col items-center text-xs px-2 py-1 focus:outline-none ${pathname === tab.path ? "text-blue-600 dark:text-blue-400 font-bold" : "text-slate-500 dark:text-slate-300"}`}
          onClick={() => navigate(tab.path)}
        >
          <span className="text-lg mb-0.5">{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </nav>
  );
};

export default MobileTabBar;
